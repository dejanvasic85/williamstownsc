import * as Sentry from '@sentry/nextjs';
import { getClientConfig } from '@/lib/config';
import { type SubmissionMetadata, saveFormSubmission } from '@/lib/content/formSubmission';
import { getPublishedSiteSettings } from '@/lib/content/siteSettings';
import logger from '@/lib/logger';
import { recaptchaAction } from '@/lib/recaptcha/constants';
import { verifyRecaptchaToken } from '@/lib/recaptcha/verifyToken';
import { type Result, fail, ok } from '@/lib/result';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { sendContactFormEmails } from './contactEmail';
import { type ContactFormData, contactFormSchema } from './contactFormSchema';
import { sendEnquiryToStadly } from './stadlyEnquiry';

const log = logger.child({ module: 'contact-form' });

export type ContactFormSubmission = {
	fields: Record<string, unknown>;
	metadata: SubmissionMetadata;
	tenant: Tenant;
};

type EmailAddresses = { from: string; recipient: string };

type EmailAddressError = 'email-settings-missing' | 'recipient-missing' | 'sender-missing';

export type ContactFormError =
	'invalid-form' | 'recaptcha-failed' | EmailAddressError | 'email-failed';

async function checkRecaptcha(
	token: string | undefined,
	{ userAgent, ipAddress }: SubmissionMetadata
): Promise<Result<void, 'recaptcha-failed'>> {
	if (!getClientConfig().recaptchaSiteKey) {
		return ok();
	}

	if (!token) {
		log.warn('contact form sent without a reCAPTCHA token');
		return fail('recaptcha-failed');
	}

	const verification = await verifyRecaptchaToken(token, recaptchaAction, userAgent, ipAddress);
	return verification.ok ? ok() : fail('recaptcha-failed');
}

async function getEmailAddresses(
	contactType: ContactFormData['contactType'],
	tenant: Tenant
): Promise<Result<EmailAddresses, EmailAddressError>> {
	const contactEmails = (await getPublishedSiteSettings(tenant))?.contactEmails;
	if (!contactEmails) {
		return fail('email-settings-missing');
	}

	const recipient = contactEmails[contactType] || contactEmails.general;
	if (!recipient) {
		return fail('recipient-missing');
	}

	if (!contactEmails.from) {
		return fail('sender-missing');
	}

	return ok({ from: contactEmails.from, recipient });
}

/** A failed save is reported, not returned, because the enquiry still reaches the club by email. */
async function saveSubmission(
	data: ContactFormData,
	{ metadata, tenant }: ContactFormSubmission
): Promise<void> {
	try {
		await saveFormSubmission(tenant, data, metadata);
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'failed to save submission to Sanity');
	}
}

async function sendEmails(
	data: ContactFormData,
	{ from, recipient }: EmailAddresses,
	tenant: Tenant
): Promise<Result<void, 'email-failed'>> {
	try {
		await sendContactFormEmails(data, from, recipient, tenant);
		return ok();
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'failed to send the contact form emails');
		return fail('email-failed');
	}
}

export async function submitEnquiry(
	submission: ContactFormSubmission
): Promise<Result<void, ContactFormError>> {
	const { fields, metadata, tenant } = submission;

	const parsed = contactFormSchema.safeParse(fields);
	if (!parsed.success) {
		return fail('invalid-form');
	}
	const { data } = parsed;

	const recaptcha = await checkRecaptcha(data.recaptchaToken, metadata);
	if (!recaptcha.ok) {
		return recaptcha;
	}

	const addresses = await getEmailAddresses(data.contactType, tenant);
	if (!addresses.ok) {
		return addresses;
	}

	await saveSubmission(data, submission);

	const emails = await sendEmails(data, addresses.value, tenant);
	if (!emails.ok) {
		return emails;
	}

	// Last, because a failure here is logged and never fatal.
	await sendEnquiryToStadly(data, tenant);

	return ok();
}
