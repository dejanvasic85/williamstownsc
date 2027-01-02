import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { sendContactFormEmails } from './contactEmail';
import type { ContactFormData } from './contactFormSchema';

const sendMock = vi.hoisted(() => vi.fn());

vi.mock('@aws-sdk/client-ses', () => ({
	SESClient: class {
		send = sendMock;
	},
	SendEmailCommand: class {
		constructor(readonly input: unknown) {}
	}
}));
vi.mock('@/lib/config', () => ({ getAwsConfig: () => ({}), isLocal: () => false }));
vi.mock('@/lib/content', () => ({
	getPublishedSiteSettings: () => Promise.resolve({ clubName: 'Club One' })
}));

const enquiryValue: ContactFormData = {
	contactType: 'general',
	name: 'Sam Example',
	email: 'sam@example.com',
	phone: '0400000000',
	subject: 'Training times',
	message: 'When does training start?'
};

const clubEmail = 'general@club-one.example.com';

beforeEach(() => {
	vi.clearAllMocks();
});

describe('sendContactFormEmails', () => {
	it('sends the enquiry to the club only and the confirmation to the sender only', async () => {
		await sendContactFormEmails(enquiryValue, 'noreply@club-one.example.com', clubEmail, {
			slug: 'club-one'
		} as Tenant);

		const addressesBySubject = Object.fromEntries(
			sendMock.mock.calls.map(([{ input }]) => [
				input.Message.Subject.Data,
				Object.values(input.Destination).flat().filter(Boolean)
			])
		);

		expect(addressesBySubject).toEqual({
			'New General Enquiry - Sam Example': [clubEmail],
			'Thank you for contacting Club One': ['sam@example.com']
		});
	});
});
