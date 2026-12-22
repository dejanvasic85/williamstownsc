import { cache } from 'react';
import { defineQuery } from 'next-sanity';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getPageClient } from '@/sanity/lib/pageClient';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const siteSettingsQuery = defineQuery(`*[_type == "siteSettings"][0]{
	_id,
	clubName,
	tagline,
	description,
	logo,
	seoDefaults,
	socials,
	footerText,
	analytics,
	locations,
	contactEmails,
	canonicalUrl,
	foundingDate,
	contact,
	matchday
}`);

/** Read the club's site settings from that club's own Sanity project. */
export async function getSiteSettings(tenant: Tenant) {
	const client = await getPageClient(tenant);
	const siteSettings = nullToUndefined(
		await client.fetch(
			siteSettingsQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'siteSettings')] } }
		)
	);

	return siteSettings;
}

export type SiteSettingsData = NonNullable<Awaited<ReturnType<typeof getSiteSettings>>>;

/** The matchday club id fixture/table code compares against to identify "our" side. */
export const getMatchdayClubId = cache(async function getMatchdayClubId(
	tenant: Tenant
): Promise<string | null> {
	const siteSettings = await getSiteSettings(tenant);
	return siteSettings?.matchday?.clubId ?? null;
});
