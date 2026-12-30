import 'server-only';
import { type Result, fail, ok } from '@/lib/result';
import type { StadlyReadError } from '@/lib/stadly/stadlyClient';
import type { StadlySeason, StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';
import { getCurrentSeasonTeams } from '@/lib/teams/seasonTeamsService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type CurrentTeam = { season: StadlySeason; team: StadlyTeam };

/** The team at an address this season. */
export async function getCurrentTeam(
	tenant: Tenant,
	slug: string
): Promise<Result<CurrentTeam, StadlyReadError | 'not-found'>> {
	const current = await getCurrentSeasonTeams(tenant);
	if (!current.ok) {
		return current;
	}

	const { season, teams } = current.value;
	const team = teams.find((candidate) => candidate.slug === slug);
	return season && team ? ok({ season, team }) : fail('not-found');
}

/** The team at an address, or the team that squad has become since. For links kept in Sanity,
 * which still use last season's names. Null when there is none, or Stadly is down. */
export async function findTeamFollowing(tenant: Tenant, slug: string): Promise<StadlyTeam | null> {
	const current = await getCurrentSeasonTeams(tenant);
	const teams = current.ok ? current.value.teams : [];
	return (
		teams.find((team) => team.slug === slug) ??
		teams.find((team) => team.history.some((past) => past.slug === slug)) ??
		null
	);
}

/** This season's teams whose name has every word of the search. */
export async function searchTeams(tenant: Tenant, searchTerm: string): Promise<StadlyTeam[]> {
	const words = searchTerm.toLowerCase().split(/\s+/).filter(Boolean);
	const current = await getCurrentSeasonTeams(tenant);
	const teams = current.ok ? current.value.teams : [];
	return teams.filter(({ name }) => words.every((word) => name.toLowerCase().includes(word)));
}
