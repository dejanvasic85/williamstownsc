import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type StadlyResource = 'forms' | 'events';

/** The tag on one of the club's stadly lists. The client sets it and the webhook clears it. */
export function buildStadlyCacheTag(tenant: Tenant, resource: StadlyResource): string {
	return buildTenantCacheTag(tenant, `stadly-${resource}`);
}
