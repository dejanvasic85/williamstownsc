import * as Sentry from '@sentry/nextjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { type SocialPublishArticle, publishArticleToSocials } from './metaPublishService';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

const articleValue: SocialPublishArticle = {
	title: 'Match report',
	excerpt: 'A short excerpt',
	imageUrl: 'https://example.com/image.jpg',
	articleUrl: 'https://example.com/news/match-report',
	// Both platforms off, so a configured club stops before any network call.
	publishToFacebook: false,
	publishToInstagram: false
};

const baseTenantValue: Tenant = {
	slug: 'williamstown',
	domains: ['williamstownsc.com'],
	sanity: { projectId: '1ougwkz1', dataset: 'production' },
	secrets: {
		sanityWriteToken: { from: 'env', key: 'WILLIAMSTOWN_SANITY_WRITE_TOKEN' },
		revalidateSecret: { from: 'env', key: 'WILLIAMSTOWN_REVALIDATE_SECRET' }
	},
	theme: {
		light: { primary: '#1a4ba6', secondary: '#c9a900', brand: '#1a4ba6' },
		dark: { primary: 'oklch(72% 0.18 260)', secondary: '#c9a900', brand: '#1a4ba6' }
	}
};

const socialTenantValue: Tenant = {
	...baseTenantValue,
	socialPublishing: {
		metaPageAccessToken: { from: 'env', key: 'WILLIAMSTOWN_META_PAGE_ACCESS_TOKEN' },
		metaFacebookPageId: { from: 'env', key: 'WILLIAMSTOWN_META_FACEBOOK_PAGE_ID' },
		metaInstagramAccountId: { from: 'env', key: 'WILLIAMSTOWN_META_INSTAGRAM_ACCOUNT_ID' }
	}
};

beforeEach(() => {
	delete process.env.NEXT_PUBLIC_ENV;
	delete process.env.WILLIAMSTOWN_META_PAGE_ACCESS_TOKEN;
	delete process.env.WILLIAMSTOWN_META_FACEBOOK_PAGE_ID;
	delete process.env.WILLIAMSTOWN_META_INSTAGRAM_ACCOUNT_ID;
});

describe('publishArticleToSocials', () => {
	it('publishes nothing when the club omits the socialPublishing group', async () => {
		await expect(publishArticleToSocials(articleValue, baseTenantValue)).resolves.toEqual([]);
	});

	it('fails naming the club, secret and key when the group is declared but a value is missing', async () => {
		await expect(publishArticleToSocials(articleValue, socialTenantValue)).rejects.toThrow(
			/Missing secret "metaPageAccessToken" for tenant "williamstown"[\s\S]*WILLIAMSTOWN_META_PAGE_ACCESS_TOKEN/
		);
	});

	it('reads the group when it is declared and every value is set', async () => {
		process.env.WILLIAMSTOWN_META_PAGE_ACCESS_TOKEN = 'page-token';
		process.env.WILLIAMSTOWN_META_FACEBOOK_PAGE_ID = 'page-id';
		process.env.WILLIAMSTOWN_META_INSTAGRAM_ACCOUNT_ID = 'instagram-id';

		await expect(publishArticleToSocials(articleValue, socialTenantValue)).resolves.toEqual([]);
	});
});

const instagramOnlyValue = { ...articleValue, publishToInstagram: true };
const facebookOnlyValue = { ...articleValue, publishToFacebook: true };
const fetchMock = vi.fn();

function mockMetaResponses(...bodies: unknown[]): void {
	bodies.forEach((body) => fetchMock.mockResolvedValueOnce(Response.json(body)));
}

describe('publishing to Meta', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.stubGlobal('fetch', fetchMock);
		fetchMock.mockReset();
		process.env.WILLIAMSTOWN_META_PAGE_ACCESS_TOKEN = 'page-token';
		process.env.WILLIAMSTOWN_META_FACEBOOK_PAGE_ID = 'page-id';
		process.env.WILLIAMSTOWN_META_INSTAGRAM_ACCOUNT_ID = 'instagram-id';
	});

	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	async function publish(article: SocialPublishArticle) {
		const publishing = publishArticleToSocials(article, socialTenantValue);
		await vi.runAllTimersAsync();
		return publishing;
	}

	it('returns the Facebook post id', async () => {
		mockMetaResponses({ id: 'photo-id', post_id: 'post-id' });

		await expect(publish(facebookOnlyValue)).resolves.toEqual([
			{ platform: 'facebook', result: { ok: true, value: 'post-id' } }
		]);
		const [url, init] = fetchMock.mock.calls[0];
		expect(url).toBe('https://graph.facebook.com/v22.0/page-id/photos');
		expect(init.headers.Authorization).toBe('Bearer page-token');
		expect(new URLSearchParams(init.body).get('url')).toBe(articleValue.imageUrl);
	});

	it('waits for the Instagram container, then returns the post id', async () => {
		mockMetaResponses(
			{ id: 'container-id' },
			{ status_code: 'IN_PROGRESS' },
			{ status_code: 'FINISHED' },
			{ id: 'post-id' }
		);

		await expect(publish(instagramOnlyValue)).resolves.toEqual([
			{ platform: 'instagram', result: { ok: true, value: 'post-id' } }
		]);
		expect(new URLSearchParams(fetchMock.mock.calls[3][1].body).get('creation_id')).toBe(
			'container-id'
		);
	});

	it('fails with meta-rejected when Meta returns an error', async () => {
		fetchMock.mockResolvedValue(
			Response.json({ error: { message: 'Token expired' } }, { status: 400 })
		);

		await expect(publish(facebookOnlyValue)).resolves.toEqual([
			{ platform: 'facebook', result: { ok: false, error: 'meta-rejected' } }
		]);
	});

	it('fails with meta-rejected when the error is not JSON', async () => {
		fetchMock.mockResolvedValue(new Response('<html>', { status: 502 }));

		await expect(publish(facebookOnlyValue)).resolves.toEqual([
			{ platform: 'facebook', result: { ok: false, error: 'meta-rejected' } }
		]);
	});

	it('fails with meta-unreachable when the request cannot be sent', async () => {
		const error = new Error('network down');
		fetchMock.mockRejectedValue(error);

		await expect(publish(facebookOnlyValue)).resolves.toEqual([
			{ platform: 'facebook', result: { ok: false, error: 'meta-unreachable' } }
		]);
		expect(Sentry.captureException).toHaveBeenCalledWith(error);
	});

	it.each([
		['instagram-container-error', 'ERROR'],
		['instagram-container-expired', 'EXPIRED']
	])('fails with %s when the container status is %s', async (error, status_code) => {
		mockMetaResponses({ id: 'container-id' }, { status_code });

		await expect(publish(instagramOnlyValue)).resolves.toEqual([
			{ platform: 'instagram', result: { ok: false, error } }
		]);
	});

	it('fails with instagram-container-timeout when the container never finishes', async () => {
		fetchMock.mockImplementation(() =>
			Promise.resolve(Response.json({ id: 'container-id', status_code: 'IN_PROGRESS' }))
		);

		await expect(publish(instagramOnlyValue)).resolves.toEqual([
			{ platform: 'instagram', result: { ok: false, error: 'instagram-container-timeout' } }
		]);
	});

	it('reports each platform on its own', async () => {
		fetchMock.mockImplementation((url: string) =>
			Promise.resolve(
				url.includes('/photos')
					? Response.json({ id: 'photo-id', post_id: 'post-id' })
					: new Response(null, { status: 500 })
			)
		);

		await expect(
			publish({ ...articleValue, publishToFacebook: true, publishToInstagram: true })
		).resolves.toEqual([
			{ platform: 'facebook', result: { ok: true, value: 'post-id' } },
			{ platform: 'instagram', result: { ok: false, error: 'meta-rejected' } }
		]);
	});
});
