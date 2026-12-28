import type { Metadata } from 'next';
import type { SanityImageSource } from '@sanity/image-url';
import { defineQuery } from 'next-sanity';
import { buildMetadata } from '@/lib/metadata/buildMetadata';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { type SanityImageProject, urlFor } from '@/sanity/lib/image';
import { getPageClient } from '@/sanity/lib/pageClient';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { type SiteSettingsData, getSiteSettings } from './siteSettings';

export type PageName =
	| 'aboutPage'
	| 'accessibilityPage'
	| 'committeePage'
	| 'contactPage'
	| 'homePage'
	| 'locationsPage'
	| 'merchandisePage'
	| 'newsPage'
	| 'policiesPage'
	| 'privacyPage'
	| 'programsPage'
	| 'sponsorsPage'
	| 'teamsPage'
	| 'termsPage';

export type PageData = {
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

export type EditablePageData = PageData & {
	heading?: string;
	introduction?: unknown[];
	body?: unknown[];
	featuredImage?: {
		url: string;
		alt?: string;
	};
	lastUpdated?: string;
};

const editablePageQuery = defineQuery(`*[_type == $pageName && _id == $pageId][0]{
	heading,
	introduction,
	body,
	featuredImage {
		...,
		alt
	},
	seo {
		...,
		ogImage {
			...,
			alt
		}
	},
	lastUpdated
}`);

const contactPageQuery = defineQuery(`*[_type == "contactPage" && _id == "contactPage"][0]{
	heading,
	seo {
		...,
		ogImage { ..., alt }
	}
}`);

const pageSeoQuery = defineQuery(`*[_type == $pageName && _id == $pageId][0]{
	seo {
		...,
		ogImage { ..., alt }
	}
}`);

const editablePageMetadataQuery = defineQuery(`*[_type == $pageName && _id == $pageId][0]{
	heading,
	featuredImage { ..., alt },
	seo {
		...,
		ogImage { ..., alt }
	}
}`);

export async function getPageData(
	tenant: Tenant,
	pageName: PageName
): Promise<EditablePageData | null> {
	const client = await getPageClient(tenant);
	const data = nullToUndefined(
		await client.fetch(
			editablePageQuery,
			{ pageName, pageId: pageName },
			{
				next: { tags: [buildTenantCacheTag(tenant, 'page'), buildTenantCacheTag(tenant, pageName)] }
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
			? processImage(tenant.sanity, data.featuredImage, 1200, 600)
			: undefined,
		seo: data.seo
			? {
					metaTitle: data.seo.metaTitle || undefined,
					metaDescription: data.seo.metaDescription || undefined,
					keywords: data.seo.keywords || undefined,
					ogTitle: data.seo.ogTitle || undefined,
					ogDescription: data.seo.ogDescription || undefined,
					ogImage: data.seo.ogImage
						? processImage(tenant.sanity, data.seo.ogImage, 1200, 630)
						: undefined,
					noIndex: data.seo.noIndex || false
				}
			: undefined,
		lastUpdated: data.lastUpdated
	};
}

export async function getContactPageData(tenant: Tenant) {
	const client = await getPageClient(tenant);
	const data = nullToUndefined(
		await client.fetch(
			contactPageQuery,
			{},
			{
				next: {
					tags: [buildTenantCacheTag(tenant, 'page'), buildTenantCacheTag(tenant, 'contactPage')]
				}
			}
		)
	);

	if (!data) {
		return null;
	}

	return data;
}

function processImage(
	sanity: SanityImageProject,
	image: SanityImageSource & { alt?: string },
	width: number,
	height: number
) {
	return {
		url: urlFor(sanity, image).width(width).height(height).fit('crop').url(),
		alt: image.alt
	};
}

type SeoSource = Omit<NonNullable<PageData['seo']>, 'ogImage'> & {
	ogImage?: SanityImageSource & { alt?: string };
};

function processSeoWithOgImage(
	sanity: SanityImageProject,
	seo: SeoSource | undefined
): PageData['seo'] {
	if (!seo) {
		return undefined;
	}

	return {
		...seo,
		ogImage: seo.ogImage ? processImage(sanity, seo.ogImage, 1200, 630) : undefined
	};
}

function buildPageMetadata(
	pageData: PageData | EditablePageData | null,
	siteSettings: SiteSettingsData | undefined,
	pageName: string,
	sanity: SanityImageProject
): Metadata {
	if (!pageData) {
		return {
			title: pageName.charAt(0).toUpperCase() + pageName.slice(1),
			description: `${pageName} page`
		};
	}

	const titleSuffix = siteSettings?.seoDefaults?.titleSuffix || siteSettings?.clubName || '';
	const editablePageData = pageData as EditablePageData;
	const title = pageData.seo?.metaTitle || editablePageData.heading || pageName;
	const description = pageData.seo?.metaDescription || siteSettings?.seoDefaults?.siteDescription;

	const ogImage = pageData.seo?.ogImage
		? { url: pageData.seo.ogImage.url, alt: pageData.seo.ogImage.alt }
		: editablePageData.featuredImage
			? { url: editablePageData.featuredImage.url, alt: editablePageData.featuredImage.alt }
			: siteSettings?.seoDefaults?.ogImage
				? {
						url: urlFor(sanity, siteSettings.seoDefaults.ogImage)
							.width(1200)
							.height(630)
							.fit('crop')
							.url(),
						alt: ''
					}
				: undefined;

	return buildMetadata({
		title,
		description,
		ogImage,
		titleSuffix,
		robots: {
			index: !pageData.seo?.noIndex,
			follow: !pageData.seo?.noIndex
		}
	});
}

type FixedPage = {
	title: string;
	description: string;
};

/** Metadata for a page whose words live in the code. The share image still comes from site settings. */
export async function getFixedPageMetadata(
	tenant: Tenant,
	{ title, description }: FixedPage
): Promise<Metadata> {
	const pageData = { seo: { metaTitle: title, metaDescription: description } };
	return buildPageMetadata(pageData, await getSiteSettings(tenant), title, tenant.sanity);
}

export async function getPageMetadata(tenant: Tenant, pageName: PageName): Promise<Metadata> {
	const client = await getPageClient(tenant);
	const [pageData, siteSettings] = await Promise.all([
		client.fetch(pageSeoQuery, { pageName, pageId: pageName }).then(nullToUndefined),
		getSiteSettings(tenant)
	]);

	const processedPageData: PageData | null = pageData
		? { ...pageData, seo: processSeoWithOgImage(tenant.sanity, pageData.seo) }
		: null;

	return buildPageMetadata(processedPageData, siteSettings, pageName, tenant.sanity);
}

export async function getEditablePageMetadata(
	tenant: Tenant,
	pageName: PageName
): Promise<Metadata> {
	const client = await getPageClient(tenant);
	const [pageData, siteSettings] = await Promise.all([
		client
			.fetch(
				editablePageMetadataQuery,
				{ pageName, pageId: pageName },
				{
					next: {
						tags: [buildTenantCacheTag(tenant, 'page'), buildTenantCacheTag(tenant, pageName)]
					}
				}
			)
			.then(nullToUndefined),
		getSiteSettings(tenant)
	]);

	const processedPageData: EditablePageData | null = pageData
		? {
				...pageData,
				featuredImage: pageData.featuredImage
					? processImage(tenant.sanity, pageData.featuredImage, 1200, 630)
					: undefined,
				seo: processSeoWithOgImage(tenant.sanity, pageData.seo)
			}
		: null;

	return buildPageMetadata(processedPageData, siteSettings, pageName, tenant.sanity);
}
