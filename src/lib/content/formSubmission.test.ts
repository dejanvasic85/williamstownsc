import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CoachFormData } from '@/lib/contact/contactFormSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { saveFormSubmission } from './formSubmission';

const { createMock, getSanityWriteClientMock } = vi.hoisted(() => {
	const createMock = vi.fn();
	return { createMock, getSanityWriteClientMock: vi.fn(() => ({ create: createMock })) };
});

vi.mock('@/sanity/lib/writeClient', () => ({ getSanityWriteClient: getSanityWriteClientMock }));

const tenantValue: Tenant = {
	slug: 'williamstown',
	domains: ['williamstown.example.com'],
	sanity: { projectId: 'project-one', dataset: 'production' },
	secrets: {
		sanityWriteToken: { from: 'env', key: 'WILLIAMSTOWN_SANITY_WRITE_TOKEN' },
		revalidateSecret: { from: 'env', key: 'WILLIAMSTOWN_REVALIDATE_SECRET' }
	},
	theme: {
		light: { primary: '#1a4ba6', secondary: '#c9a900', brand: '#1a4ba6' },
		dark: { primary: 'oklch(72% 0.18 260)', secondary: '#c9a900', brand: '#1a4ba6' }
	}
};

const coachValue: CoachFormData = {
	contactType: 'coach',
	name: 'Sam Okafor',
	email: 'sam@example.com',
	phone: '',
	message: 'Keen to coach the Under 13s.',
	qualifications: '',
	experience: 'Five seasons',
	recaptchaToken: 'token'
};

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-12-22T00:00:00.000Z') });
	createMock.mockReset();
});

afterEach(() => {
	vi.useRealTimers();
});

describe('saveFormSubmission', () => {
	it('saves the enquiry to that club, with blanks left out', async () => {
		await saveFormSubmission(coachValue, { userAgent: 'test-agent' }, tenantValue);

		expect(getSanityWriteClientMock).toHaveBeenCalledWith(tenantValue);
		expect(createMock).toHaveBeenCalledWith({
			_type: 'formSubmission',
			contactType: 'coach',
			submittedAt: '2026-12-22T00:00:00.000Z',
			status: 'new',
			name: 'Sam Okafor',
			email: 'sam@example.com',
			message: 'Keen to coach the Under 13s.',
			metadata: { userAgent: 'test-agent' },
			coachExperience: 'Five seasons'
		});
	});
});
