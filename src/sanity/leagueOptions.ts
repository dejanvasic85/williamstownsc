import { getStudioConfig } from '@/lib/config';
import type { LeagueOption } from '@/types/matchday';

type LeaguesResponse = { options: LeagueOption[] };

/** Loads the leagues a team can be linked to. The Studio at /studio asks its own site. */
export async function fetchLeagueOptions(): Promise<LeagueOption[]> {
	const { siteUrl } = getStudioConfig();
	const leaguesEndpoint = `${siteUrl ?? ''}/api/studio/leagues`;
	const response = await fetch(leaguesEndpoint);
	if (!response.ok) {
		throw new Error(`Request failed with status ${response.status}`);
	}
	const body = (await response.json()) as LeaguesResponse;
	return body.options;
}
