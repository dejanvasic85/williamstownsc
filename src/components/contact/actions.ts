'use server';

import { headers } from 'next/headers';
import * as Sentry from '@sentry/nextjs';
import {
	type ContactFormError,
	type SubmissionMetadata,
	submitEnquiry
} from '@/lib/contact/contactFormService';
import logger from '@/lib/logger';
import { getTenantFromHeaders } from '@/tenants/request';

const log = logger.child({ module: 'contact-form' });

export type FormState = {
	success: boolean;
	message: string;
};

const successMessage =
	'Thank you for your message! We have received your enquiry and will get back to you soon.';
const unexpectedErrorMessage = 'Something went wrong. Please try again later.';

const failureMessages: Record<ContactFormError, string> = {
	'invalid-form': 'Please check your form and try again.',
	'recaptcha-failed': 'Security verification failed. Please try again.',
	'email-settings-missing': 'Email configuration not found. Please contact the administrator.',
	'recipient-missing': 'Recipient email not configured. Please contact the administrator.',
	'sender-missing': 'Sender email not configured. Please contact the administrator.',
	'email-failed': unexpectedErrorMessage,
	'queue-failed': 'We could not send your message. Please try again.'
};

async function getSubmissionMetadata(): Promise<SubmissionMetadata> {
	const requestHeaders = await headers();
	return {
		userAgent: requestHeaders.get('user-agent') ?? undefined,
		ipAddress:
			requestHeaders.get('x-forwarded-for')?.split(',')[0] ??
			requestHeaders.get('x-real-ip') ??
			undefined
	};
}

export async function submitContactForm(
	_prevState: FormState | null,
	formData: FormData
): Promise<FormState> {
	try {
		const tenant = await getTenantFromHeaders();
		if (!tenant) {
			log.warn('contact form sent for an unknown club');
			return { success: false, message: unexpectedErrorMessage };
		}

		const result = await submitEnquiry({
			fields: Object.fromEntries(formData),
			metadata: await getSubmissionMetadata(),
			tenant
		});

		if (!result.ok) {
			log.warn({ error: result.error, tenant: tenant.slug }, 'contact form not submitted');
			return { success: false, message: failureMessages[result.error] };
		}

		return { success: true, message: successMessage };
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'contact form submission error');
		return { success: false, message: unexpectedErrorMessage };
	}
}
