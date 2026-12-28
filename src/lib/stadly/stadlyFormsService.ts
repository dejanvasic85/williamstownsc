import 'server-only';
import { readFromStadly } from '@/lib/stadly/stadlyClient';
import { type StadlyForm, stadlyFormsResponseSchema } from '@/lib/stadly/stadlyFormSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';

// Matches the API's own private, max-age=60 and stays well under its 60 a minute limit.
const formsRevalidateSeconds = 60;

/** The club's open stadly forms. None when they cannot be read, so the contact page still renders. */
export async function getOpenStadlyForms(tenant: Tenant): Promise<StadlyForm[]> {
	const result = await readFromStadly({
		tenant,
		resource: 'forms',
		schema: stadlyFormsResponseSchema,
		revalidateSeconds: formsRevalidateSeconds
	});

	return result.ok ? result.value.forms : [];
}
