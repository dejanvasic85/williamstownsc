import { defineQuery } from 'next-sanity';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getSanityClient } from '@/sanity/lib/client';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const homePageQuery = defineQuery(`*[_type == "homePage" && _id == "homePage"][0]{
	keyDatesSection
}`);

export async function getHomePageData(tenant: Tenant) {
	const data = nullToUndefined(
		await getSanityClient(tenant).fetch(
			homePageQuery,
			{},
			{
				next: {
					tags: [buildTenantCacheTag(tenant, 'page'), buildTenantCacheTag(tenant, 'homePage')]
				}
			}
		)
	);

	return data;
}
