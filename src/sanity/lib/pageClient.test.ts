import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getPageClient } from './pageClient';

const draftModeMock = vi.hoisted(() => vi.fn());

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ draftMode: draftModeMock }));

const tokenKey = 'PAGE_CLIENT_TEST_VIEWER_TOKEN';

function makeTenant(slug: string): Tenant {
	return {
		slug,
		domains: [`${slug}.example.com`],
		sanity: { projectId: 'project-one', dataset: 'production' },
		secrets: {
			sanityWriteToken: { from: 'env', key: 'UNUSED_WRITE_TOKEN' },
			revalidateSecret: { from: 'env', key: 'UNUSED_REVALIDATE_SECRET' },
			sanityViewerToken: { from: 'env', key: tokenKey }
		},
		theme: {
			light: { primary: '#1a4ba6', secondary: '#c9a900', brand: '#1a4ba6' },
			dark: { primary: 'oklch(72% 0.18 260)', secondary: '#c9a900', brand: '#1a4ba6' }
		}
	};
}

beforeEach(() => {
	delete process.env[tokenKey];
});

describe('getPageClient', () => {
	it('reads published content without a token for a visitor', async () => {
		process.env[tokenKey] = 'viewer-token';
		draftModeMock.mockResolvedValue({ isEnabled: false });

		const { perspective, token } = (await getPageClient(makeTenant('visitor'))).config();

		expect(perspective).toBe('published');
		expect(token).toBeUndefined();
	});

	it('reads drafts, skipping the CDN, in draft mode', async () => {
		process.env[tokenKey] = 'viewer-token';
		draftModeMock.mockResolvedValue({ isEnabled: true });

		const { perspective, token, useCdn } = (await getPageClient(makeTenant('editor'))).config();

		expect(perspective).toBe('drafts');
		expect(token).toBe('viewer-token');
		expect(useCdn).toBe(false);
	});

	it.each([undefined, ''])('reads published content when the token is %j', async (tokenValue) => {
		if (tokenValue !== undefined) {
			process.env[tokenKey] = tokenValue;
		}
		draftModeMock.mockResolvedValue({ isEnabled: true });

		const client = await getPageClient(makeTenant('no-token'));

		expect(client.config().perspective).toBe('published');
	});
});
