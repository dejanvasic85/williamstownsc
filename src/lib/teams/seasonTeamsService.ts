import { cache } from 'react';
import 'server-only';
import { type Result, ok } from '@/lib/result';
import { type StadlyReadError, readFromStadly } from '@/lib/stadly/stadlyClient';
import {
	type StadlySeason,
	type StadlyTeam,
	stadlySeasonTeamsResponseSchema,
	stadlySeasonsResponseSchema
} from '@/lib/stadly/stadlyTeamSchema';
import { mustHidePlayers } from '@/lib/teams/ageGroupService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const teamsRevalidateSeconds = 300;

export type CurrentSeasonTeams = {
	/** Null while the club shows no season. */
	season: StadlySeason | null;
	teams: StadlyTeam[];
};

/** Stadly leaves these players out already. This is a second check, so a slip there names no child. */
function hideYoungPlayers(team: StadlyTeam): StadlyTeam {
	return mustHidePlayers(team.ageGroup) ? { ...team, players: [] } : team;
}

/** The seasons the club shows, newest first. A year can be missing, and the list can be empty. */
export const getSeasons = cache(async function getSeasons(
	tenant: Tenant
): Promise<Result<StadlySeason[], StadlyReadError>> {
	const result = await readFromStadly({
		tenant,
		resource: 'teams',
		path: 'seasons',
		schema: stadlySeasonsResponseSchema,
		revalidateSeconds: teamsRevalidateSeconds
	});

	return result.ok ? ok(result.value.seasons) : result;
});

/** Every team in one season. Only pass a slug that came from `getSeasons`. */
export const getSeasonTeams = cache(async function getSeasonTeams(
	tenant: Tenant,
	seasonSlug: string
): Promise<Result<StadlyTeam[], StadlyReadError>> {
	const result = await readFromStadly({
		tenant,
		resource: 'teams',
		path: `seasons/${seasonSlug}/teams`,
		schema: stadlySeasonTeamsResponseSchema,
		revalidateSeconds: teamsRevalidateSeconds
	});

	return result.ok ? ok(result.value.teams.map(hideYoungPlayers)) : result;
});

export const getCurrentSeasonTeams = cache(async function getCurrentSeasonTeams(
	tenant: Tenant
): Promise<Result<CurrentSeasonTeams, StadlyReadError>> {
	const seasons = await getSeasons(tenant);
	if (!seasons.ok) {
		return seasons;
	}

	const season = seasons.value.find(({ current }) => current) ?? null;
	if (!season) {
		return ok({ season, teams: [] });
	}

	const teams = await getSeasonTeams(tenant, season.slug);
	return teams.ok ? ok({ season, teams: teams.value }) : teams;
});
