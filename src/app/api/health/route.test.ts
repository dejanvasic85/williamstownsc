import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fail, ok } from '@/lib/result';
import { GET } from './route';

const checkSanityHealthMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/content/health', () => ({ checkSanityHealth: checkSanityHealthMock }));
vi.mock('@/tenants', () => ({
	getAllTenants: () => [{ slug: 'williamstown' }, { slug: 'altona-city' }]
}));

beforeEach(() => {
	checkSanityHealthMock.mockReset();
});

describe('GET /api/health', () => {
	it('returns 200 when Sanity answers for every club', async () => {
		checkSanityHealthMock.mockResolvedValue(ok());

		const response = await GET();

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ status: 'ok', sanity: 'ok' });
		expect(checkSanityHealthMock).toHaveBeenCalledTimes(2);
	});

	it('returns 503 when Sanity does not answer for one club', async () => {
		checkSanityHealthMock.mockResolvedValueOnce(ok()).mockResolvedValueOnce(fail('unreachable'));

		const response = await GET();

		expect(response.status).toBe(503);
		expect(await response.json()).toEqual({ status: 'error', sanity: 'unreachable' });
	});
});
