import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fetchLeagueOptions } from './leagueOptions';

const fetchMock = vi.fn();
const optionsValue = [{ leagueId: 'lea_abc123', label: 'State League 1' }];

beforeEach(() => {
	fetchMock.mockReset().mockResolvedValue(Response.json({ options: optionsValue }));
	vi.stubGlobal('fetch', fetchMock);
	delete process.env.SANITY_STUDIO_SITE_URL;
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('fetchLeagueOptions', () => {
	it('asks its own site when no site URL is set, as in /studio', async () => {
		expect(await fetchLeagueOptions()).toEqual(optionsValue);
		expect(fetchMock).toHaveBeenCalledWith('/api/studio/leagues');
	});

	it('asks the configured site, as in the standalone Studio', async () => {
		process.env.SANITY_STUDIO_SITE_URL = 'https://club.example.com';

		await fetchLeagueOptions();

		expect(fetchMock).toHaveBeenCalledWith('https://club.example.com/api/studio/leagues');
	});

	it('throws when the request fails, so the field can offer a retry', async () => {
		fetchMock.mockResolvedValue(new Response(null, { status: 500 }));

		await expect(fetchLeagueOptions()).rejects.toThrow('status 500');
	});
});
