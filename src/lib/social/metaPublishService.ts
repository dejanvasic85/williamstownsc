import { isLocal } from '@/lib/config';
import logger from '@/lib/logger';
import { type Result, fail, ok } from '@/lib/result';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getTenantSecret } from '@/tenants/secrets/tenantSecrets';
import { type MetaApiError, getFromMeta, postToMeta } from './metaApiClient';

const log = logger.child({ module: 'social-publish' });

export type MetaConfig = {
	metaPageAccessToken: string;
	metaFacebookPageId: string;
	metaInstagramAccountId: string;
};

export type SocialPlatform = 'facebook' | 'instagram';

export type InstagramContainerError =
	'instagram-container-error' | 'instagram-container-expired' | 'instagram-container-timeout';

export type PublishError = MetaApiError | InstagramContainerError;

export type PublishResult = {
	platform: SocialPlatform;
	/** The id of the new post, or why it was not published. */
	result: Result<string, PublishError>;
};

export type SocialPublishArticle = {
	title: string;
	excerpt: string;
	imageUrl: string;
	articleUrl: string;
	publishToFacebook?: boolean;
	publishToInstagram?: boolean;
};

type FacebookPhotoResponse = {
	id: string;
	post_id: string;
};

type InstagramContainerResponse = {
	id: string;
};

type InstagramContainerStatusResponse = {
	status_code: 'EXPIRED' | 'ERROR' | 'FINISHED' | 'IN_PROGRESS' | 'PUBLISHED';
	id: string;
};

type InstagramPublishResponse = {
	id: string;
};

const maxInstagramCaptionLength = 2200;
const instagramPollIntervalMs = 2000;
const instagramMaxPollAttempts = 30;
const defaultHashtags = '#WilliamstownSC #WeAreWilliamstown';

function buildCaption(article: SocialPublishArticle): string {
	const parts = [article.title];

	if (article.excerpt) {
		parts.push('', article.excerpt);
	}

	parts.push('', `Read more: ${article.articleUrl}`, '', defaultHashtags);

	return parts.join('\n');
}

function truncateCaption(caption: string, maxLength: number): string {
	if (caption.length <= maxLength) {
		return caption;
	}

	const truncated = caption.slice(0, maxLength - 3);
	return `${truncated}...`;
}

async function waitForInstagramContainer(
	containerId: string,
	accessToken: string
): Promise<Result<void, MetaApiError | InstagramContainerError>> {
	for (let attempt = 0; attempt < instagramMaxPollAttempts; attempt++) {
		const status = await getFromMeta<InstagramContainerStatusResponse>(
			`/${containerId}?fields=status_code`,
			accessToken
		);

		if (!status.ok) {
			return status;
		}

		switch (status.value.status_code) {
			case 'FINISHED':
				return ok();
			case 'ERROR':
				return fail('instagram-container-error');
			case 'EXPIRED':
				return fail('instagram-container-expired');
		}

		await new Promise((resolve) => setTimeout(resolve, instagramPollIntervalMs));
	}

	return fail('instagram-container-timeout');
}

async function publishToFacebook(
	article: SocialPublishArticle,
	config: MetaConfig
): Promise<Result<string, MetaApiError>> {
	const photo = await postToMeta<FacebookPhotoResponse>(
		`/${config.metaFacebookPageId}/photos`,
		config.metaPageAccessToken,
		{ url: article.imageUrl, message: buildCaption(article) }
	);

	return photo.ok ? ok(photo.value.post_id || photo.value.id) : photo;
}

async function publishToInstagram(
	article: SocialPublishArticle,
	config: MetaConfig
): Promise<Result<string, PublishError>> {
	const { metaInstagramAccountId, metaPageAccessToken } = config;

	const container = await postToMeta<InstagramContainerResponse>(
		`/${metaInstagramAccountId}/media`,
		metaPageAccessToken,
		{
			image_url: article.imageUrl,
			caption: truncateCaption(buildCaption(article), maxInstagramCaptionLength)
		}
	);
	if (!container.ok) {
		return container;
	}

	const ready = await waitForInstagramContainer(container.value.id, metaPageAccessToken);
	if (!ready.ok) {
		return ready;
	}

	const post = await postToMeta<InstagramPublishResponse>(
		`/${metaInstagramAccountId}/media_publish`,
		metaPageAccessToken,
		{ creation_id: container.value.id }
	);

	return post.ok ? ok(post.value.id) : post;
}

/**
 * Read a club's Meta credentials. Returns null when the club omits the socialPublishing group,
 * which turns social publishing off for that club. A declared group with a missing value throws.
 */
function resolveMetaConfig(tenant: Tenant): MetaConfig | null {
	if (!tenant.socialPublishing) {
		return null;
	}

	return {
		metaPageAccessToken: getTenantSecret('metaPageAccessToken', tenant),
		metaFacebookPageId: getTenantSecret('metaFacebookPageId', tenant),
		metaInstagramAccountId: getTenantSecret('metaInstagramAccountId', tenant)
	};
}

async function toPublishResult(
	platform: SocialPlatform,
	publishing: Promise<Result<string, PublishError>>
): Promise<PublishResult> {
	const result = await publishing;
	if (!result.ok) {
		log.error({ platform, error: result.error }, 'failed to publish article');
	}
	return { platform, result };
}

export async function publishArticleToSocials(
	article: SocialPublishArticle,
	tenant: Tenant
): Promise<PublishResult[]> {
	if (isLocal()) {
		log.debug('skipping social media publishing in local environment');
		return [];
	}

	const config = resolveMetaConfig(tenant);
	if (!config) {
		log.debug({ tenant: tenant.slug }, 'social publishing not configured for club');
		return [];
	}

	const tasks: Promise<PublishResult>[] = [];

	if (article.publishToFacebook ?? true) {
		tasks.push(toPublishResult('facebook', publishToFacebook(article, config)));
	}

	if (article.publishToInstagram ?? true) {
		tasks.push(toPublishResult('instagram', publishToInstagram(article, config)));
	}

	return Promise.all(tasks);
}
