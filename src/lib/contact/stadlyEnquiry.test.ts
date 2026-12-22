import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fail } from '@/lib/result';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import type { ContactFormData, PlayerFormData } from './contactFormSchema';
import { deliverEnquiryToStadly, toStadlyEnquiry } from './stadlyEnquiry';

const envKey = 'WILLIAMSTOWN_STADLY_ENQUIRY_URL';
const endpointValue = 'https://www.stadly.com.au/api/public/enquiries/wf_test';

const tenantValue: Tenant = {
	slug: 'williamstown',
	domains: ['williamstownsc.com'],
	sanity: { projectId: '1ougwkz1', dataset: 'production' },
	secrets: {
		sanityWriteToken: { from: 'env', key: 'WILLIAMSTOWN_SANITY_WRITE_TOKEN' },
		revalidateSecret: { from: 'env', key: 'WILLIAMSTOWN_REVALIDATE_SECRET' },
		enquiryIntakeUrl: { from: 'env', key: envKey }
	},
	theme: {
		light: { primary: '#1a4ba6', secondary: '#c9a900', brand: '#1a4ba6' },
		dark: { primary: 'oklch(72% 0.18 260)', secondary: '#c9a900', brand: '#1a4ba6' }
	}
};

const playerValue: PlayerFormData = {
	contactType: 'player',
	name: 'Sam Okafor',
	email: 'sam@example.com',
	phone: '0400 000 000',
	message: 'Keen to join the Under 13s.',
	ageGroup: 'Under 13',
	position: 'midfield'
};

const contactValue = {
	name: 'Sam Okafor',
	email: 'sam@example.com',
	message: 'Keen to help the club.'
};

const enquiriesByType: [ContactFormData, Record<string, string>][] = [
	[playerValue, { ageGroup: 'Under 13', position: 'midfield' }],
	[
		{ ...contactValue, contactType: 'coach', qualifications: 'Level 2', experience: '5 years' },
		{ qualifications: 'Level 2', experience: '5 years' }
	],
	[
		{ ...contactValue, contactType: 'sponsor', organization: 'Acme', sponsorshipTier: 'Gold' },
		{ organization: 'Acme', sponsorshipTier: 'Gold' }
	],
	[
		{ ...contactValue, contactType: 'program', programId: 'p1', programName: 'Holiday clinic' },
		{ programId: 'p1', programName: 'Holiday clinic' }
	],
	[{ ...contactValue, contactType: 'general', subject: 'Kit' }, { subject: 'Kit' }]
];

const fetchMock = vi.fn();

function deliver(data: ContactFormData = playerValue) {
	return deliverEnquiryToStadly({
		enquiry: toStadlyEnquiry(data),
		idempotencyKey: 'key-1',
		tenant: tenantValue
	});
}

beforeEach(() => {
	vi.stubGlobal('fetch', fetchMock);
	fetchMock.mockReset();
	fetchMock.mockResolvedValue({ ok: true, status: 202 });
	process.env[envKey] = endpointValue;
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('deliverEnquiryToStadly', () => {
	it('posts the enquiry with its contact details and idempotency key', async () => {
		await expect(deliver()).resolves.toMatchObject({ ok: true });

		expect(fetchMock).toHaveBeenCalledTimes(1);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe(endpointValue);
		expect(init.method).toBe('POST');
		expect(init.headers['idempotency-key']).toBe('key-1');
		expect(JSON.parse(init.body)).toEqual({
			kind: 'player',
			contactName: 'Sam Okafor',
			contactEmail: 'sam@example.com',
			contactPhone: '0400 000 000',
			message: 'Keen to join the Under 13s.',
			source: 'website',
			details: { ageGroup: 'Under 13', position: 'midfield' }
		});
	});

	it.each(enquiriesByType)('sends the extra fields for enquiry %#', async (data, details) => {
		await deliver(data);

		expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({
			kind: data.contactType,
			details
		});
	});

	it('fails with intake-not-set when the club has no intake endpoint', async () => {
		delete process.env.WILLIAMSTOWN_STADLY_ENQUIRY_URL;

		await expect(deliver()).resolves.toEqual(fail('intake-not-set'));
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('fails with unavailable on a network failure', async () => {
		fetchMock.mockRejectedValue(new Error('network down'));

		await expect(deliver()).resolves.toEqual(fail('unavailable'));
	});

	it.each([
		[400, 'rejected'],
		[404, 'rejected'],
		[422, 'rejected'],
		[408, 'unavailable'],
		[429, 'unavailable'],
		[500, 'unavailable'],
		[503, 'unavailable']
	] as const)('maps status %i to %s', async (status, error) => {
		fetchMock.mockResolvedValue({ ok: false, status });

		await expect(deliver()).resolves.toEqual(fail(error));
	});
});
