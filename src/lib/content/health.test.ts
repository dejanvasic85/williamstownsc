import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAllTenants } from '@/tenants';
import { checkSanityHealth } from './health';

const { fetchMock, getSanityClientMock } = vi.hoisted(() => {
	const fetchMock = vi.fn();
	return { fetchMock, getSanityClientMock: vi.fn(() => ({ fetch: fetchMock })) };
});

vi.mock('@/sanity/lib/client', () => ({ getSanityClient: getSanityClientMock }));
vi.mock('@/lib/logger', () => ({ default: { error: vi.fn() } }));

const [tenantValue] = getAllTenants();

beforeEach(() => {
	fetchMock.mockReset();
});

describe('checkSanityHealth', () => {
	it('passes when the club project answers, without using the cache', async () => {
		fetchMock.mockResolvedValue(1);

		expect(await checkSanityHealth(tenantValue)).toEqual({ ok: true });
		expect(getSanityClientMock).toHaveBeenCalledWith(tenantValue);
		expect(fetchMock).toHaveBeenCalledWith(
			expect.any(String),
			{},
			expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) })
		);
	});

	it('fails as unreachable when the request fails', async () => {
		fetchMock.mockRejectedValue(new Error('timed out'));

		expect(await checkSanityHealth(tenantValue)).toEqual({ ok: false, error: 'unreachable' });
	});
});
