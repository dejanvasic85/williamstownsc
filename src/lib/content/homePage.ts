import { defineQuery } from 'next-sanity';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getPageClient } from '@/sanity/lib/pageClient';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const homePageQuery = defineQuery(`*[_type == "homePage" && _id == "homePage"][0]{
	keyDatesSection
}`);

export async function getHomePageData(tenant: Tenant) {
	const client = await getPageClient(tenant);
	const data = nullToUndefined(
		await client.fetch(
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
