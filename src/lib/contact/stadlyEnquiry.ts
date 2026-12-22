import 'server-only';
import { z } from 'zod';
import logger from '@/lib/logger';
import { type Result, fail, ok } from '@/lib/result';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getOptionalTenantSecret } from '@/tenants/secrets/tenantSecrets';
import { toEnquiryDetails } from './contactFormMapper';
import type { ContactFormData } from './contactFormSchema';

const log = logger.child({ module: 'stadly-enquiry' });

const sourceValue = 'website';
const requestTimeoutMs = 5000;
const idempotencyHeader = 'idempotency-key';
const requestTimeoutStatus = 408;
const tooManyRequestsStatus = 429;
const serverErrorStatus = 500;

export const stadlyEnquirySchema = z.object({
	kind: z.enum(['player', 'coach', 'sponsor', 'program', 'general']),
	contactName: z.string(),
	contactEmail: z.string(),
	contactPhone: z.string().optional(),
	message: z.string(),
	source: z.string(),
	details: z.record(z.string(), z.string())
});

export type StadlyEnquiry = z.infer<typeof stadlyEnquirySchema>;

/** Only `unavailable` is worth another try. */
export type StadlyDeliveryError = 'intake-not-set' | 'rejected' | 'unavailable';

export type StadlyDelivery = {
	enquiry: StadlyEnquiry;
	idempotencyKey: string;
	tenant: Tenant;
};

export function toStadlyEnquiry(data: ContactFormData): StadlyEnquiry {
	return {
		kind: data.contactType,
		contactName: data.name,
		contactEmail: data.email,
		contactPhone: data.phone,
		message: data.message,
		source: sourceValue,
		details: toEnquiryDetails(data)
	};
}

export function hasStadlyIntake(tenant: Tenant): boolean {
	return Boolean(getOptionalTenantSecret('enquiryIntakeUrl', tenant));
}

function isRetryableStatus(status: number): boolean {
	return (
		status >= serverErrorStatus ||
		status === requestTimeoutStatus ||
		status === tooManyRequestsStatus
	);
}

/** Post an enquiry to the club's Stadly intake endpoint. */
export async function deliverEnquiryToStadly({
	enquiry,
	idempotencyKey,
	tenant
}: StadlyDelivery): Promise<Result<void, StadlyDeliveryError>> {
	const endpoint = getOptionalTenantSecret('enquiryIntakeUrl', tenant);
	if (!endpoint) {
		return fail('intake-not-set');
	}

	try {
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: { 'content-type': 'application/json', [idempotencyHeader]: idempotencyKey },
			body: JSON.stringify(enquiry),
			signal: AbortSignal.timeout(requestTimeoutMs)
		});

		if (response.ok) {
			return ok();
		}

		log.error({ status: response.status, tenant: tenant.slug }, 'stadly did not take the enquiry');
		return fail(isRetryableStatus(response.status) ? 'unavailable' : 'rejected');
	} catch (error) {
		log.error({ err: error, tenant: tenant.slug }, 'failed to reach stadly');
		return fail('unavailable');
	}
}
