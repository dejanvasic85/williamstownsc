import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const { revalidateTagMock, getTenantMock, getSecretMock } = vi.hoisted(() => ({
	revalidateTagMock: vi.fn(),
	getTenantMock: vi.fn(),
	getSecretMock: vi.fn()
}));

vi.mock('next/cache', () => ({ revalidateTag: revalidateTagMock }));
vi.mock('@/tenants/request', () => ({ getTenantFromHeaders: getTenantMock }));
vi.mock('@/tenants/secrets/tenantSecrets', () => ({ getOptionalTenantSecret: getSecretMock }));
vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));

const validSecret = 'correct-secret';
const eventChangeValue = { type: 'events.changed', id: 'cev_trivia00001', action: 'updated' };

function makeRequest(query: string, body: string): NextRequest {
	return new NextRequest(`http://localhost/api/webhooks/stadly${query}`, { method: 'POST', body });
}

function sendChange(change: unknown): Promise<Response> {
	return POST(makeRequest(`?secret=${validSecret}`, JSON.stringify(change)));
}

beforeEach(() => {
	vi.clearAllMocks();
	getTenantMock.mockResolvedValue({ slug: 'williamstown' });
	getSecretMock.mockReturnValue(validSecret);
});

describe('POST /api/webhooks/stadly', () => {
	it.each([
		['events.changed', 'williamstown:stadly-events', 'max'],
		['forms.changed', 'williamstown:stadly-forms', 'max'],
		['closures.changed', 'williamstown:stadly-closures', { expire: 0 }],
		['committee.changed', 'williamstown:stadly-committee', { expire: 0 }],
		['teams.changed', 'williamstown:stadly-teams', { expire: 0 }],
		['seasons.changed', 'williamstown:stadly-teams', { expire: 0 }]
	])('refreshes the club list for %s', async (type, tag, profile) => {
		const response = await sendChange({ ...eventChangeValue, type });

		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({ accepted: true, revalidated: true });
		expect(revalidateTagMock).toHaveBeenCalledExactlyOnceWith(tag, profile);
	});

	it.each([
		{ ...eventChangeValue, type: 'sponsors.changed' },
		{ type: 'sponsors.changed', action: 'renamed' }
	])('accepts the unknown type in %j and refreshes nothing', async (body) => {
		const response = await sendChange(body);

		expect(response.status).toBe(200);
		await expect(response.json()).resolves.toEqual({ accepted: true, revalidated: false });
		expect(revalidateTagMock).not.toHaveBeenCalled();
	});

	it('rejects an unknown type without the secret', async () => {
		const response = await POST(makeRequest('', JSON.stringify({ type: 'sponsors.changed' })));

		expect(response.status).toBe(401);
	});

	it.each(['', '?secret=', '?secret=wrong-secret'])('rejects the query "%s"', async (query) => {
		const response = await POST(makeRequest(query, JSON.stringify(eventChangeValue)));

		expect(response.status).toBe(401);
		expect(revalidateTagMock).not.toHaveBeenCalled();
	});

	it.each([null, ''])('rejects every call when the club secret is %j', async (secret) => {
		getSecretMock.mockReturnValue(secret);

		const responses = await Promise.all(
			['', '?secret='].map((query) => POST(makeRequest(query, JSON.stringify(eventChangeValue))))
		);

		expect(responses.map(({ status }) => status)).toEqual([401, 401]);
		expect(revalidateTagMock).not.toHaveBeenCalled();
	});

	it('returns 400 when no club resolves', async () => {
		getTenantMock.mockResolvedValue(null);

		const response = await sendChange(eventChangeValue);

		expect(response.status).toBe(400);
		expect(revalidateTagMock).not.toHaveBeenCalled();
	});

	it.each([
		null,
		{},
		{ ...eventChangeValue, type: '' },
		{ ...eventChangeValue, type: 7 },
		{ ...eventChangeValue, action: 'renamed' },
		{ ...eventChangeValue, id: '' }
	])('returns 400 for the body %j', async (body) => {
		const response = await sendChange(body);

		expect(response.status).toBe(400);
		expect(revalidateTagMock).not.toHaveBeenCalled();
	});

	it('returns 400 for a body that is not JSON', async () => {
		const response = await POST(makeRequest(`?secret=${validSecret}`, 'not json'));

		expect(response.status).toBe(400);
	});
});
