import * as Sentry from '@sentry/nextjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { saveFormSubmission } from '@/lib/content/formSubmission';
import { getPublishedSiteSettings } from '@/lib/content/siteSettings';
import { verifyRecaptchaToken } from '@/lib/recaptcha/verifyToken';
import { fail, ok } from '@/lib/result';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { sendContactFormEmails } from './contactEmail';
import { submitEnquiry } from './contactFormService';
import { sendEnquiryToStadly } from './stadlyEnquiry';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/content/formSubmission', () => ({ saveFormSubmission: vi.fn() }));
vi.mock('@/lib/content/siteSettings', () => ({ getPublishedSiteSettings: vi.fn() }));
vi.mock('@/lib/recaptcha/verifyToken', () => ({ verifyRecaptchaToken: vi.fn() }));
vi.mock('./contactEmail', () => ({ sendContactFormEmails: vi.fn() }));
vi.mock('./stadlyEnquiry', () => ({ sendEnquiryToStadly: vi.fn() }));

type SiteSettings = Awaited<ReturnType<typeof getPublishedSiteSettings>>;

const tenantValue = { slug: 'williamstown' } as Tenant;
const metadataValue = { userAgent: 'test-agent', ipAddress: '203.0.113.1' };
const fieldsValue = {
	contactType: 'sponsor',
	name: 'Sam Okafor',
	email: 'sam@example.com',
	message: 'Keen to sponsor the club.',
	recaptchaToken: 'token'
};
const contactEmailsValue = {
	from: 'website@example.com',
	general: 'info@example.com',
	sponsor: 'sponsors@example.com'
};

function mockContactEmails(contactEmails: Partial<typeof contactEmailsValue> | undefined): void {
	vi.mocked(getPublishedSiteSettings).mockResolvedValue({ contactEmails } as SiteSettings);
}

function submit(fields: Record<string, unknown> = fieldsValue) {
	return submitEnquiry({ fields, metadata: metadataValue, tenant: tenantValue });
}

beforeEach(() => {
	vi.resetAllMocks();
	process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = 'site-key';
	vi.mocked(verifyRecaptchaToken).mockResolvedValue(ok(0.9));
	mockContactEmails(contactEmailsValue);
});

describe('submitEnquiry', () => {
	it('saves, emails and forwards a valid enquiry', async () => {
		await expect(submit()).resolves.toEqual({ ok: true, value: undefined });

		expect(saveFormSubmission).toHaveBeenCalledWith(tenantValue, fieldsValue, metadataValue);
		expect(sendContactFormEmails).toHaveBeenCalledWith(
			fieldsValue,
			contactEmailsValue.from,
			contactEmailsValue.sponsor,
			tenantValue
		);
		expect(sendEnquiryToStadly).toHaveBeenCalledWith(fieldsValue, tenantValue);
	});

	it('falls back to the general address', async () => {
		mockContactEmails({ from: contactEmailsValue.from, general: contactEmailsValue.general });

		await submit();

		expect(vi.mocked(sendContactFormEmails).mock.calls[0][2]).toBe(contactEmailsValue.general);
	});

	it('still emails the club when the save fails', async () => {
		const error = new Error('Sanity down');
		vi.mocked(saveFormSubmission).mockRejectedValue(error);

		await expect(submit()).resolves.toMatchObject({ ok: true });
		expect(sendContactFormEmails).toHaveBeenCalledTimes(1);
		expect(Sentry.captureException).toHaveBeenCalledWith(error);
	});

	it('skips reCAPTCHA when no site key is set', async () => {
		process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = '';

		await expect(submit()).resolves.toMatchObject({ ok: true });
		expect(verifyRecaptchaToken).not.toHaveBeenCalled();
	});

	it('fails with invalid-form before any other work', async () => {
		await expect(submit({ ...fieldsValue, email: 'nope' })).resolves.toEqual(fail('invalid-form'));
		expect(verifyRecaptchaToken).not.toHaveBeenCalled();
	});

	it('fails with recaptcha-failed when the token is missing', async () => {
		await expect(submit({ ...fieldsValue, recaptchaToken: undefined })).resolves.toEqual(
			fail('recaptcha-failed')
		);
	});

	it('fails with recaptcha-failed when the token is rejected', async () => {
		vi.mocked(verifyRecaptchaToken).mockResolvedValue(fail('low-score'));

		await expect(submit()).resolves.toEqual(fail('recaptcha-failed'));
		expect(saveFormSubmission).not.toHaveBeenCalled();
	});

	it.each([
		['email-settings-missing', undefined],
		['recipient-missing', { from: contactEmailsValue.from }],
		['sender-missing', { general: contactEmailsValue.general }]
	] as const)('fails with %s and saves nothing', async (error, contactEmails) => {
		mockContactEmails(contactEmails);

		await expect(submit()).resolves.toEqual(fail(error));
		expect(saveFormSubmission).not.toHaveBeenCalled();
	});

	it('fails with email-failed when the emails cannot be sent', async () => {
		const error = new Error('SES down');
		vi.mocked(sendContactFormEmails).mockRejectedValue(error);

		await expect(submit()).resolves.toEqual(fail('email-failed'));
		expect(sendEnquiryToStadly).not.toHaveBeenCalled();
		expect(Sentry.captureException).toHaveBeenCalledWith(error);
	});
});
