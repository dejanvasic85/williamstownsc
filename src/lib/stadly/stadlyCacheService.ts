import { revalidateTag } from 'next/cache';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type StadlyResource = 'forms' | 'events' | 'closures' | 'committee' | 'teams';

// Nobody sees an old copy of these: an old closure could send someone to a closed ground, and
// Stadly closes a person's photo link as soon as the photo changes. A hidden player goes at once.
const refreshedAtOnce: StadlyResource[] = ['closures', 'committee', 'teams'];

/** The tag on one of the club's stadly lists. */
export function buildStadlyCacheTag(tenant: Tenant, resource: StadlyResource): string {
	return buildTenantCacheTag(tenant, `stadly-${resource}`);
}

/** Clears one of the club's lists. */
export function refreshStadlyList(tenant: Tenant, resource: StadlyResource): void {
	revalidateTag(
		buildStadlyCacheTag(tenant, resource),
		refreshedAtOnce.includes(resource) ? { expire: 0 } : 'max'
	);
}
