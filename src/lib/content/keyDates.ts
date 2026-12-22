import { format } from 'date-fns';
import { defineQuery } from 'next-sanity';
import { filterPresent } from '@/lib/transformers/listTransformer';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { urlFor } from '@/sanity/lib/image';
import { getPageClient } from '@/sanity/lib/pageClient';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type KeyDateItem = {
	title: string;
	date: string;
	description?: string;
};

type KeyDateRow = {
	title?: string;
	date?: string;
	description?: string;
};

function toKeyDateItem(row: KeyDateRow | undefined): KeyDateItem | null {
	if (!row?.title || !row.date) {
		return null;
	}

	return { title: row.title, date: row.date, description: row.description };
}

type KeyDatesPageData = {
	heading?: string;
	introduction?: unknown[];
	body?: unknown[];
	featuredImage?: {
		url: string;
		alt?: string;
	};
	keyDates?: KeyDateItem[];
	seo?: {
		metaTitle?: string;
		metaDescription?: string;
		keywords?: string[];
		ogTitle?: string;
		ogDescription?: string;
		ogImage?: {
			url: string;
			alt?: string;
		};
		noIndex?: boolean;
	};
};

const nextKeyDateQuery =
	defineQuery(`*[_type == "keyDatesPage" && _id == "keyDatesPage"][0].keyDates[date >= $today] | order(date asc)[0]{
	title,
	date,
	description
}`);

const keyDatesPageQuery = defineQuery(`*[_type == "keyDatesPage" && _id == "keyDatesPage"][0]{
	heading,
	introduction,
	body,
	featuredImage {
		...,
		alt
	},
	keyDates[] | order(date asc) {
		title,
		date,
		description
	},
	seo {
		...,
		ogImage {
			...,
			alt
		}
	}
}`);

export async function getNextKeyDate(tenant: Tenant): Promise<KeyDateItem | null> {
	const today = format(new Date(), 'yyyy-MM-dd');

	const client = await getPageClient(tenant);
	const data = nullToUndefined(
		await client.fetch(
			nextKeyDateQuery,
			{ today },
			{
				next: {
					tags: [buildTenantCacheTag(tenant, 'page'), buildTenantCacheTag(tenant, 'keyDatesPage')]
				}
			}
		)
	);

	return toKeyDateItem(data);
}

export async function getKeyDatesPageData(tenant: Tenant): Promise<KeyDatesPageData | null> {
	const client = await getPageClient(tenant);
	const data = nullToUndefined(
		await client.fetch(
			keyDatesPageQuery,
			{},
			{
				next: {
					tags: [buildTenantCacheTag(tenant, 'page'), buildTenantCacheTag(tenant, 'keyDatesPage')]
				}
			}
		)
	);

	if (!data) {
		return null;
	}

	return {
		heading: data.heading || '',
		introduction: data.introduction,
		body: data.body,
		featuredImage: data.featuredImage
			? {
					url: urlFor(tenant.sanity, data.featuredImage).width(1200).height(600).fit('crop').url(),
					alt: data.featuredImage.alt || ''
				}
			: undefined,
		keyDates: filterPresent((data.keyDates ?? []).map(toKeyDateItem)),
		seo: data.seo
			? {
					metaTitle: data.seo.metaTitle || undefined,
					metaDescription: data.seo.metaDescription || undefined,
					keywords: data.seo.keywords || undefined,
					ogTitle: data.seo.ogTitle || undefined,
					ogDescription: data.seo.ogDescription || undefined,
					ogImage: data.seo.ogImage
						? {
								url: urlFor(tenant.sanity, data.seo.ogImage)
									.width(1200)
									.height(630)
									.fit('crop')
									.url(),
								alt: data.seo.ogImage.alt || ''
							}
						: undefined,
					noIndex: data.seo.noIndex || false
				}
			: undefined
	};
}
