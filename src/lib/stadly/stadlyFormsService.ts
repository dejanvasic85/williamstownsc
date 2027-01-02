import 'server-only';
import { readFromStadly } from '@/lib/stadly/stadlyClient';
import { type StadlyForm, stadlyFormsResponseSchema } from '@/lib/stadly/stadlyFormSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';

/** The club's open stadly forms. None when they cannot be read, so the contact page still renders. */
export async function getOpenStadlyForms(tenant: Tenant): Promise<StadlyForm[]> {
	const result = await readFromStadly({
		tenant,
		resource: 'forms',
		schema: stadlyFormsResponseSchema
	});

	return result.ok ? result.value.forms : [];
}
