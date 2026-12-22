import * as Sentry from '@sentry/nextjs';
import { send } from '@vercel/queue';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fail, ok } from '@/lib/result';
import { getTenantBySlug } from '@/tenants';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import type { ContactFormData } from './contactFormSchema';
import { deliverQueuedEnquiry, getRetryDelaySeconds, queueEnquiry } from './enquiryQueue';
import { deliverEnquiryToStadly, hasStadlyIntake, toStadlyEnquiry } from './stadlyEnquiry';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn(), captureMessage: vi.fn() }));
vi.mock('@vercel/queue', () => ({ send: vi.fn() }));
vi.mock('@/tenants', () => ({ getTenantBySlug: vi.fn() }));
vi.mock('./stadlyEnquiry', async (importOriginal) => ({
	...(await importOriginal<typeof import('./stadlyEnquiry')>()),
	deliverEnquiryToStadly: vi.fn(),
	hasStadlyIntake: vi.fn()
}));

const dayInMs = 24 * 60 * 60 * 1000;
const tenantValue = { slug: 'williamstown' } as Tenant;
const enquiryData: ContactFormData = {
	contactType: 'general',
	name: 'Sam Okafor',
	email: 'sam@example.com',
	message: 'When does training start?',
	subject: 'Training',
	recaptchaToken: 'token'
};
const messageValue = {
	idempotencyKey: 'key-1',
	tenantSlug: 'williamstown',
	enquiry: toStadlyEnquiry(enquiryData)
};

function makeAttempt(deliveryCount = 1, msLeft = 6 * dayInMs) {
	return { messageId: 'message-1', deliveryCount, expiresAt: new Date(Date.now() + msLeft) };
}

beforeEach(() => {
	vi.resetAllMocks();
	vi.mocked(hasStadlyIntake).mockReturnValue(true);
	vi.mocked(getTenantBySlug).mockReturnValue(tenantValue);
	vi.mocked(deliverEnquiryToStadly).mockResolvedValue(ok());
});

describe('queueEnquiry', () => {
	it('publishes the enquiry for 7 days, keyed by submission', async () => {
		await expect(queueEnquiry(enquiryData, tenantValue)).resolves.toEqual(ok('queued'));

		const [topic, message, options] = vi.mocked(send).mock.calls[0];
		const { idempotencyKey } = message as typeof messageValue;
		expect(topic).toBe('contact-enquiries');
		expect(message).toEqual({ ...messageValue, idempotencyKey });
		expect(options).toEqual({ idempotencyKey, retentionSeconds: 604800 });
	});

	it('uses a new key for each submission', async () => {
		await queueEnquiry(enquiryData, tenantValue);
		await queueEnquiry(enquiryData, tenantValue);

		const [first, second] = vi.mocked(send).mock.calls.map(([, , options]) => options);
		expect(first?.idempotencyKey).not.toBe(second?.idempotencyKey);
	});

	it('skips a club with no intake endpoint', async () => {
		vi.mocked(hasStadlyIntake).mockReturnValue(false);

		await expect(queueEnquiry(enquiryData, tenantValue)).resolves.toEqual(ok('skipped'));
		expect(send).not.toHaveBeenCalled();
	});

	it('fails with queue-failed when the publish fails', async () => {
		const error = new Error('queue down');
		vi.mocked(send).mockRejectedValue(error);

		await expect(queueEnquiry(enquiryData, tenantValue)).resolves.toEqual(fail('queue-failed'));
		expect(Sentry.captureException).toHaveBeenCalledWith(error);
	});
});

describe('deliverQueuedEnquiry', () => {
	it('delivers to the club named in the message', async () => {
		await deliverQueuedEnquiry(messageValue, makeAttempt());

		expect(getTenantBySlug).toHaveBeenCalledWith('williamstown');
		expect(deliverEnquiryToStadly).toHaveBeenCalledWith({
			enquiry: messageValue.enquiry,
			idempotencyKey: 'key-1',
			tenant: tenantValue
		});
		expect(Sentry.captureMessage).not.toHaveBeenCalled();
	});

	it.each(['rejected', 'intake-not-set'] as const)(
		'reports and drops an enquiry that fails with %s',
		async (error) => {
			vi.mocked(deliverEnquiryToStadly).mockResolvedValue(fail(error));

			await expect(deliverQueuedEnquiry(messageValue, makeAttempt())).resolves.toBeUndefined();
			expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
		}
	);

	it('drops a message it cannot read', async () => {
		await expect(
			deliverQueuedEnquiry({ tenantSlug: 'williamstown' }, makeAttempt())
		).resolves.toBeUndefined();
		expect(deliverEnquiryToStadly).not.toHaveBeenCalled();
		expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
	});

	it('drops a message for an unknown club', async () => {
		vi.mocked(getTenantBySlug).mockReturnValue(null);

		await expect(deliverQueuedEnquiry(messageValue, makeAttempt())).resolves.toBeUndefined();
		expect(deliverEnquiryToStadly).not.toHaveBeenCalled();
		expect(Sentry.captureMessage).toHaveBeenCalledTimes(1);
	});

	it.each([
		['the first try', makeAttempt(1), 0],
		['the fifth try', makeAttempt(5), 1],
		['a try in the last day', makeAttempt(100, dayInMs / 2), 1]
	])('throws so the queue tries again: %s', async (_name, attempt, reports) => {
		vi.mocked(deliverEnquiryToStadly).mockResolvedValue(fail('unavailable'));

		await expect(deliverQueuedEnquiry(messageValue, attempt)).rejects.toThrow('stays in the queue');
		expect(Sentry.captureMessage).toHaveBeenCalledTimes(reports);
	});

	it('keeps personal details out of Sentry', async () => {
		vi.mocked(deliverEnquiryToStadly).mockResolvedValue(fail('rejected'));

		await deliverQueuedEnquiry(messageValue, makeAttempt());

		const report = JSON.stringify(vi.mocked(Sentry.captureMessage).mock.calls);
		expect(report).not.toContain(enquiryData.name);
		expect(report).not.toContain(enquiryData.email);
		expect(report).not.toContain(enquiryData.message);
	});
});

describe('getRetryDelaySeconds', () => {
	it('doubles from a minute and stops at an hour', () => {
		expect([1, 2, 3, 6, 7, 50].map(getRetryDelaySeconds)).toEqual([60, 120, 240, 1920, 3600, 3600]);
	});
});
