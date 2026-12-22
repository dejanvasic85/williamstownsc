import { defineQuery } from 'next-sanity';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getPageClient } from '@/sanity/lib/pageClient';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export interface NavigationVisibility {
	programs: boolean;
	merchandise: boolean;
	about: boolean;
	committee: boolean;
	policies: boolean;
	locations: boolean;
	sponsors: boolean;
	contact: boolean;
	keyDates: boolean;
}

const navigationSettingsQuery = defineQuery(`*[_type == "navigationSettings"][0]{
	programs,
	merchandise,
	about,
	committee,
	policies,
	locations,
	sponsors,
	contact,
	keyDates
}`);

export async function getNavigationVisibility(tenant: Tenant): Promise<NavigationVisibility> {
	const client = await getPageClient(tenant);
	const settings = nullToUndefined(
		await client.fetch(
			navigationSettingsQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'navigationSettings')] } }
		)
	);

	// Default all to true if settings don't exist yet
	return {
		programs: settings?.programs ?? true,
		merchandise: settings?.merchandise ?? true,
		about: settings?.about ?? true,
		committee: settings?.committee ?? true,
		policies: settings?.policies ?? true,
		locations: settings?.locations ?? true,
		sponsors: settings?.sponsors ?? true,
		contact: settings?.contact ?? true,
		keyDates: settings?.keyDates ?? true
	};
}
