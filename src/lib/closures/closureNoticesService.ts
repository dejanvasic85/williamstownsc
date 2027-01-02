import 'server-only';
import { type ClosureNotice, toClosureNotices } from '@/lib/closures/closureNoticeMapper';
import { readFromStadly } from '@/lib/stadly/stadlyClient';
import { stadlyClosuresResponseSchema } from '@/lib/stadly/stadlyClosureSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';

/** Ground closures for the banner. None when Stadly cannot be read, so the page still renders. */
export async function getClosureNotices(tenant: Tenant): Promise<ClosureNotice[]> {
	const result = await readFromStadly({
		tenant,
		resource: 'closures',
		schema: stadlyClosuresResponseSchema
	});

	return result.ok ? toClosureNotices(result.value.closures, new Date()) : [];
}
