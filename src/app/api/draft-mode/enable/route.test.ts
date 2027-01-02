import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET } from './route';

const {
	getTenantFromHeadersMock,
	getSanityPreviewClientMock,
	fetchMock,
	enableMock,
	startClubPreviewMock
} = vi.hoisted(() => ({
	getTenantFromHeadersMock: vi.fn(),
	getSanityPreviewClientMock: vi.fn(),
	fetchMock: vi.fn(),
	enableMock: vi.fn(),
	startClubPreviewMock: vi.fn()
}));

vi.mock('@/tenants/request', () => ({ getTenantFromHeaders: getTenantFromHeadersMock }));
vi.mock('@/sanity/lib/previewClient', () => ({
	getSanityPreviewClient: getSanityPreviewClientMock
}));
vi.mock('@/sanity/lib/draftPreviewCookie', () => ({ startClubPreview: startClubPreviewMock }));
vi.mock('next/headers', () => ({
	draftMode: () => Promise.resolve({ isEnabled: false, enable: enableMock }),
	cookies: () => Promise.resolve({ get: () => undefined, set: vi.fn(), delete: vi.fn() })
}));

const enableUrl = 'https://williamstown.example.com/api/draft-mode/enable';

function requestWithSecret(secret?: string) {
	const query = new URLSearchParams({ 'sanity-preview-pathname': '/news/trials-open' });
	if (secret !== undefined) {
		query.set('sanity-preview-secret', secret);
	}
	return new NextRequest(`${enableUrl}?${query}`);
}

function storedSecret(secret: string | null) {
	return {
		private: secret && { _id: 'secret-id', _updatedAt: '2026-01-01T00:00:00Z', secret },
		public: null
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	const client = {
		config: () => ({ token: 'viewer-token' }),
		withConfig: () => client,
		fetch: fetchMock
	};
	getTenantFromHeadersMock.mockResolvedValue({ slug: 'williamstown' });
	getSanityPreviewClientMock.mockReturnValue(client);
});

describe('GET /api/draft-mode/enable', () => {
	it('returns 400 for an unknown club', async () => {
		getTenantFromHeadersMock.mockResolvedValue(null);

		expect((await GET(requestWithSecret('good'))).status).toBe(400);
		expect(enableMock).not.toHaveBeenCalled();
	});

	it('returns 503 when the club has no viewer token', async () => {
		getSanityPreviewClientMock.mockReturnValue(null);

		expect((await GET(requestWithSecret('good'))).status).toBe(503);
		expect(enableMock).not.toHaveBeenCalled();
	});

	it.each([undefined, '', 'wrong'])('rejects the secret %j', async (secret) => {
		fetchMock.mockResolvedValue(storedSecret(null));

		expect((await GET(requestWithSecret(secret))).status).toBe(401);
		expect(enableMock).not.toHaveBeenCalled();
		expect(startClubPreviewMock).not.toHaveBeenCalled();
	});

	it('does not start a preview when Sanity cannot check the secret', async () => {
		fetchMock.mockRejectedValue(new Error('Sanity is down'));

		await expect(GET(requestWithSecret('good'))).rejects.toThrow('Sanity is down');
		expect(startClubPreviewMock).not.toHaveBeenCalled();
	});

	it('ties draft mode to the club and opens the page for a secret the Studio made', async () => {
		fetchMock.mockResolvedValue(storedSecret('good'));

		await expect(GET(requestWithSecret('good'))).rejects.toMatchObject({
			digest: expect.stringContaining('/news/trials-open')
		});
		expect(enableMock).toHaveBeenCalledOnce();
		expect(startClubPreviewMock).toHaveBeenCalledExactlyOnceWith({ slug: 'williamstown' });
	});
});
