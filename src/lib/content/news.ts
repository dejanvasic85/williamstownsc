import { defineQuery } from 'next-sanity';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getSanityClient } from '@/sanity/lib/client';
import { isDraftPreview } from '@/sanity/lib/draftPreviewCookie';
import { urlFor } from '@/sanity/lib/image';
import { getPageClient } from '@/sanity/lib/pageClient';
import type { NewsArticle } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type TransformedNewsArticle = Pick<NewsArticle, '_id' | 'featured'> & {
	title: string;
	slug: string;
	publishedAt: string;
	featuredImage: {
		url: string;
		alt?: string;
	};
	mobileImage?: {
		url: string;
		alt?: string;
	};
	excerpt: string;
};

export type NewsFilters = {
	limit?: number;
	featured?: boolean | 'exclude';
	imageSize?: 'small' | 'large';
};

const imageSizeConfigValue = {
	small: { width: 800, height: 600 },
	large: { width: 1920, height: 1080 }
};

type FeaturedMode = 'all' | 'only' | 'exclude';

const publishedArticleFilter =
	'_type == "newsArticle" && publishedAt <= now() && (!defined(expiryDate) || expiryDate > now())';

const newsArticlesQuery = defineQuery(`*[${publishedArticleFilter}
	&& ($featuredMode == "all"
		|| ($featuredMode == "only" && featured == true)
		|| ($featuredMode == "exclude" && featured != true))
] | order(publishedAt desc) [0...$limit] {
	_id,
	title,
	slug,
	publishedAt,
	featuredImage,
	mobileImage,
	excerpt,
	featured
}`);

// Editors may preview an article that is not dated yet, is scheduled or has expired.
const articleBySlugQuery = defineQuery(`*[_type == "newsArticle" && slug.current == $slug
	&& ($ignoreDates || (publishedAt <= now() && (!defined(expiryDate) || expiryDate > now())))
][0] {
	_id,
	title,
	slug,
	publishedAt,
	featuredImage,
	excerpt,
	content,
	featured
}`);

const allArticlesQuery = defineQuery(`*[${publishedArticleFilter}] | order(publishedAt desc) {
	slug,
	publishedAt
}`);

const feedArticlesQuery =
	defineQuery(`*[${publishedArticleFilter}] | order(publishedAt desc) [0...50] {
	_id,
	title,
	slug,
	publishedAt,
	excerpt,
	featuredImage {
		...,
		asset-> {
			_id,
			extension,
			mimeType
		}
	}
}`);

const articleForSocialPublishQuery = defineQuery(`*[${publishedArticleFilter} && _id == $_id][0] {
	_id,
	title,
	slug,
	excerpt,
	featuredImage,
	publishToFacebook,
	publishToInstagram
}`);

function toFeaturedMode(featured: NewsFilters['featured']): FeaturedMode {
	switch (featured) {
		case true:
			return 'only';
		case 'exclude':
			return 'exclude';
		default:
			return 'all';
	}
}

export async function getNewsArticles(
	tenant: Tenant,
	filters: NewsFilters = {}
): Promise<TransformedNewsArticle[]> {
	const { limit = 20, featured, imageSize = 'small' } = filters;

	const client = await getPageClient(tenant);
	const articles = nullToUndefined(
		await client.fetch(
			newsArticlesQuery,
			{ limit, featuredMode: toFeaturedMode(featured) },
			{ next: { tags: [buildTenantCacheTag(tenant, 'newsArticle')] } }
		)
	);

	const { width, height } = imageSizeConfigValue[imageSize];

	return articles.map((article): TransformedNewsArticle => ({
		_id: article._id,
		title: article.title || '',
		slug: article.slug?.current || '',
		publishedAt: article.publishedAt || '',
		featuredImage: {
			url: article.featuredImage
				? urlFor(tenant.sanity, article.featuredImage)
						.width(width)
						.height(height)
						.fit('crop')
						.quality(90)
						.format('webp')
						.url()
				: '',
			alt: article.featuredImage?.alt
		},
		mobileImage:
			imageSize === 'large' && article.mobileImage
				? {
						url: urlFor(tenant.sanity, article.mobileImage)
							.width(1080)
							.height(1080)
							.fit('crop')
							.quality(90)
							.format('webp')
							.url(),
						alt: article.mobileImage.alt
					}
				: undefined,
		excerpt: article.excerpt || '',
		featured: article.featured || false
	}));
}

export async function getArticleBySlug(tenant: Tenant, slug: string) {
	const isPreview = await isDraftPreview(tenant);
	const client = await getPageClient(tenant);
	const article = nullToUndefined(
		await client.fetch(
			articleBySlugQuery,
			{ slug, ignoreDates: isPreview },
			{ next: { tags: [buildTenantCacheTag(tenant, 'newsArticle')] } }
		)
	);

	if (!article) {
		return null;
	}

	return {
		_id: article._id,
		title: article.title || '',
		slug: article.slug?.current || '',
		// Only a preview can lack a date, and the page needs a valid one.
		publishedAt: article.publishedAt || new Date().toISOString(),
		featuredImage: {
			url: article.featuredImage
				? urlFor(tenant.sanity, article.featuredImage)
						.width(1920)
						.height(1080)
						.fit('crop')
						.quality(90)
						.format('webp')
						.url()
				: '',
			alt: article.featuredImage?.alt
		},
		excerpt: article.excerpt || '',
		content: article.content,
		featured: article.featured || false
	};
}

export async function getAllArticlesForSitemap(tenant: Tenant) {
	const articles = nullToUndefined(
		await getSanityClient(tenant).fetch(
			allArticlesQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'newsArticle')] } }
		)
	);

	return articles.flatMap((article) =>
		article.slug?.current
			? [{ slug: article.slug.current, publishedAt: article.publishedAt || '' }]
			: []
	);
}

export async function getAllArticlesForFeed(tenant: Tenant) {
	const articles = nullToUndefined(
		await getSanityClient(tenant).fetch(
			feedArticlesQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'newsArticle')] } }
		)
	);

	return articles.flatMap((article) => {
		const slug = article.slug?.current;
		if (!slug) {
			return [];
		}

		return [
			{
				_id: article._id,
				title: article.title || '',
				slug,
				publishedAt: article.publishedAt || '',
				excerpt: article.excerpt || '',
				featuredImage: article.featuredImage
					? {
							url: urlFor(tenant.sanity, article.featuredImage)
								.width(1200)
								.height(630)
								.fit('crop')
								.url(),
							alt: article.featuredImage.alt,
							mimeType: article.featuredImage.asset?.mimeType
						}
					: undefined
			}
		];
	});
}

export async function getArticleForSocialPublish(tenant: Tenant, _id: string) {
	const article = nullToUndefined(
		await getSanityClient(tenant).fetch(
			articleForSocialPublishQuery,
			{ _id },
			{ next: { tags: [buildTenantCacheTag(tenant, 'newsArticle')] } }
		)
	);

	if (!article) {
		return null;
	}

	return {
		_id: article._id,
		title: article.title || '',
		slug: article.slug?.current || '',
		excerpt: article.excerpt || '',
		featuredImage: article.featuredImage
			? {
					url: urlFor(tenant.sanity, article.featuredImage)
						.width(1200)
						.height(630)
						.fit('crop')
						.quality(90)
						.format('jpg')
						.url(),
					alt: article.featuredImage.alt
				}
			: null,
		publishToFacebook: article.publishToFacebook ?? true,
		publishToInstagram: article.publishToInstagram ?? true
	};
}
