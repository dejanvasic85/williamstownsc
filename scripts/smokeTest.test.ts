import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { waitUntilHealthy } from './smokeTest.ts';

const retryOptionsValue = { attempts: 3, retryDelayMs: 0 };
const fetchMock = vi.fn();

function healthy(): Response {
	return Response.json({ status: 'ok', sanity: 'ok' });
}

function unhealthy(): Response {
	return Response.json({ status: 'error', sanity: 'unreachable' }, { status: 503 });
}

beforeEach(() => {
	fetchMock.mockReset();
	vi.stubGlobal('fetch', fetchMock);
	vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe('waitUntilHealthy', () => {
	it('passes on the first healthy answer', async () => {
		fetchMock.mockResolvedValue(healthy());

		expect(await waitUntilHealthy('https://example.com/', retryOptionsValue)).toBe(true);
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock.mock.calls[0][0]).toBe('https://example.com/api/health');
	});

	it('retries after an error status or a failed request', async () => {
		fetchMock
			.mockResolvedValueOnce(unhealthy())
			.mockRejectedValueOnce(new Error('no connection'))
			.mockResolvedValueOnce(healthy());

		expect(await waitUntilHealthy('https://example.com', retryOptionsValue)).toBe(true);
	});

	it('fails when the site never becomes healthy', async () => {
		fetchMock.mockImplementation(() => Promise.resolve(unhealthy()));

		expect(await waitUntilHealthy('https://example.com', retryOptionsValue)).toBe(false);
		expect(fetchMock).toHaveBeenCalledTimes(3);
	});

	it('does not accept a 200 from a page that is not the health route', async () => {
		fetchMock.mockImplementation(() => Promise.resolve(new Response('<html></html>')));

		expect(await waitUntilHealthy('https://example.com', retryOptionsValue)).toBe(false);
	});
});
