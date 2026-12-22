import { cache } from 'react';
import { type SanityClient, defineQuery } from 'next-sanity';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getSanityClient } from '@/sanity/lib/client';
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

async function fetchSiteSettings(client: SanityClient, tenant: Tenant) {
	return nullToUndefined(
		await client.fetch(
			siteSettingsQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'siteSettings')] } }
		)
	);
}

/** Read the club's site settings for a page. An editor in draft mode sees their draft. */
export async function getSiteSettings(tenant: Tenant) {
	return fetchSiteSettings(await getPageClient(tenant), tenant);
}

/** Read the published site settings, for emails, social posts and feeds. Never a draft. */
export async function getPublishedSiteSettings(tenant: Tenant) {
	return fetchSiteSettings(getSanityClient(tenant), tenant);
}

export type SiteSettingsData = NonNullable<Awaited<ReturnType<typeof getSiteSettings>>>;

/** The matchday club id fixture/table code compares against to identify "our" side. */
export const getMatchdayClubId = cache(async function getMatchdayClubId(
	tenant: Tenant
): Promise<string | null> {
	const siteSettings = await getSiteSettings(tenant);
	return siteSettings?.matchday?.clubId ?? null;
});
