import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { endDraftPreview, isDraftPreview, startClubPreview } from './draftPreviewCookie';

const { cookieJar, cookiesMock, disableMock, draftModeMock } = vi.hoisted(() => ({
	cookieJar: new Map<string, string>(),
	cookiesMock: vi.fn(),
	disableMock: vi.fn(),
	draftModeMock: vi.fn()
}));

vi.mock('server-only', () => ({}));
vi.mock('next/headers', () => ({ cookies: cookiesMock, draftMode: draftModeMock }));

const clubCookieName = 'club_draft_preview';
const draftModeCookieName = '__prerender_bypass';

function makeTenant(slug: string, tokenKey = 'COOKIE_TEST_VIEWER_TOKEN'): Tenant {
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

const clubOne = makeTenant('club-one');

beforeEach(() => {
	vi.clearAllMocks();
	vi.stubEnv('COOKIE_TEST_VIEWER_TOKEN', 'viewer-token');
	cookieJar.clear();
	cookieJar.set(draftModeCookieName, 'draft-mode-id');
	draftModeMock.mockResolvedValue({ isEnabled: true, disable: disableMock });
	cookiesMock.mockResolvedValue({
		get: (name: string) => (cookieJar.has(name) ? { value: cookieJar.get(name) } : undefined),
		set: (name: string, value: string) => cookieJar.set(name, value),
		delete: (name: string) => cookieJar.delete(name)
	});
});

describe('isDraftPreview', () => {
	it('is true on the club the preview was started for', async () => {
		await startClubPreview(clubOne);

		expect(await isDraftPreview(clubOne)).toBe(true);
	});

	it('is false on another club, even with the same viewer token', async () => {
		await startClubPreview(clubOne);

		expect(await isDraftPreview(makeTenant('club-two'))).toBe(false);
	});

	it('is false with the draft mode cookie alone', async () => {
		expect(await isDraftPreview(clubOne)).toBe(false);
	});

	it.each(['', 'club-one', 'a'.repeat(64), 'é'.repeat(64)])(
		'ignores the made-up club cookie %j',
		async (value) => {
			cookieJar.set(clubCookieName, value);

			expect(await isDraftPreview(clubOne)).toBe(false);
		}
	);

	it('ends when Next.js changes its draft mode cookie', async () => {
		await startClubPreview(clubOne);
		cookieJar.set(draftModeCookieName, 'next-deploy-id');

		expect(await isDraftPreview(clubOne)).toBe(false);
	});

	it.each([undefined, ''])('is false when the viewer token becomes %j', async (token) => {
		await startClubPreview(clubOne);
		vi.stubEnv('COOKIE_TEST_VIEWER_TOKEN', token);

		expect(await isDraftPreview(clubOne)).toBe(false);
	});

	it('never reads cookies for a visitor, so pages stay cached', async () => {
		draftModeMock.mockResolvedValue({ isEnabled: false });

		expect(await isDraftPreview(clubOne)).toBe(false);
		expect(cookiesMock).not.toHaveBeenCalled();
	});
});

describe('startClubPreview', () => {
	it('throws when the club has no viewer token', async () => {
		await expect(startClubPreview(makeTenant('club-one', 'NOT_SET'))).rejects.toThrow('club-one');
		expect(cookieJar.has(clubCookieName)).toBe(false);
	});
});

describe('endDraftPreview', () => {
	it('clears both cookies', async () => {
		await startClubPreview(clubOne);

		await endDraftPreview();

		expect(disableMock).toHaveBeenCalledOnce();
		expect(cookieJar.has(clubCookieName)).toBe(false);
	});
});
