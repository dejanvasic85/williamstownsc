import { revalidateTag } from 'next/cache';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type StadlyResource = 'forms' | 'events' | 'closures';

/** The tag on one of the club's stadly lists. */
export function buildStadlyCacheTag(tenant: Tenant, resource: StadlyResource): string {
	return buildTenantCacheTag(tenant, `stadly-${resource}`);
}

/** Clears one of the club's lists. Nobody sees an old closure: they could drive to a closed ground. */
export function refreshStadlyList(tenant: Tenant, resource: StadlyResource): void {
	revalidateTag(
		buildStadlyCacheTag(tenant, resource),
		resource === 'closures' ? { expire: 0 } : 'max'
	);
}
