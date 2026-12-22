import * as Sentry from '@sentry/nextjs';
import 'server-only';
import logger from '@/lib/logger';
import { type StadlyForm, stadlyFormsResponseSchema } from '@/lib/stadly/stadlyFormSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getOptionalTenantSecret } from '@/tenants/secrets/tenantSecrets';

const log = logger.child({ module: 'stadly-forms' });

const formsUrl = 'https://www.stadly.com.au/api/forms';
const requestTimeoutMs = 5000;
// Matches the API's own private, max-age=60 and stays well under its 60 a minute limit.
const formsRevalidateSeconds = 60;

async function requestForms(apiKey: string, tenant: Tenant): Promise<StadlyForm[]> {
	const response = await fetch(formsUrl, {
		headers: { authorization: `Bearer ${apiKey}` },
		signal: AbortSignal.timeout(requestTimeoutMs),
		next: { revalidate: formsRevalidateSeconds }
	});

	if (!response.ok) {
		log.error({ status: response.status, tenant: tenant.slug }, 'stadly refused the forms request');
		return [];
	}

	const parsed = stadlyFormsResponseSchema.safeParse(await response.json());
	if (!parsed.success) {
		log.error({ err: parsed.error, tenant: tenant.slug }, 'stadly sent forms in an unknown shape');
		return [];
	}

	return parsed.data.forms;
}

/**
 * The club's open stadly forms. A club with no API key gets none, and any failure is logged,
 * never thrown, so the contact page still renders.
 */
export async function getOpenStadlyForms(tenant: Tenant): Promise<StadlyForm[]> {
	const apiKey = getOptionalTenantSecret('stadlyApiKey', tenant);
	if (!apiKey) {
		log.warn({ tenant: tenant.slug }, 'no stadly API key set, showing no open forms');
		return [];
	}

	try {
		return await requestForms(apiKey, tenant);
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error, tenant: tenant.slug }, 'failed to load the stadly forms');
		return [];
	}
}
