import 'server-only';
import { type SeasonResults, getSeasonResults } from '@/lib/matches/matchService';
import { getTeamTable } from '@/lib/matches/tableService';
import { type Result, fail, ok } from '@/lib/result';
import { routes } from '@/lib/routes';
import type { StadlyReadError } from '@/lib/stadly/stadlyClient';
import type {
	StadlyCompetition,
	StadlySeason,
	StadlyTeam,
	StadlyTeamHistory
} from '@/lib/stadly/stadlyTeamSchema';
import { getCurrentSeasonTeams, getSeasonTeams, getSeasons } from '@/lib/teams/seasonTeamsService';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import type { TableData } from '@/types/table';

export type SeasonOption = {
	name: string;
	href: string;
	detail: string;
};

export type PastSeason = SeasonResults & {
	season: StadlySeason;
	team: StadlyTeam;
	competition: StadlyCompetition;
	table: TableData | null;
	/** Where the squad is now. Null when it did not carry on. */
	currentOption: SeasonOption | null;
	/** Every season to pick from, newest first. */
	seasonOptions: SeasonOption[];
};

export type PastSeasonAddress = { teamSlug: string; seasonSlug: string };
export type PastSeasonError = StadlyReadError | 'not-found' | 'current-season';

export function toCurrentOption(season: StadlySeason, team: StadlyTeam): SeasonOption {
	return { name: season.name, href: routes.team(team.slug), detail: 'Current season' };
}

function toPastOption(season: StadlySeason, team: StadlyTeam, hasTable: boolean): SeasonOption {
	return {
		name: season.name,
		href: routes.teamSeason(team.slug, season.slug),
		detail: hasTable ? 'Results and table' : 'Results'
	};
}

/** Null when the team has no results that season. */
async function getPastOption(
	tenant: Tenant,
	season: StadlySeason,
	teamId: string
): Promise<Result<SeasonOption | null, StadlyReadError>> {
	const teams = await getSeasonTeams(tenant, season.slug);
	if (!teams.ok) {
		return teams;
	}

	const team = teams.value.find(({ id }) => id === teamId);
	if (!team?.primaryCompetition) {
		return ok(null);
	}

	const [played, table] = await Promise.all([
		getSeasonResults(team.primaryCompetition),
		getTeamTable(team.primaryCompetition)
	]);
	if (!played.ok) {
		return played;
	}
	return ok(played.value.results.length > 0 ? toPastOption(season, team, table !== null) : null);
}

/** The squad's earlier seasons that have results to show, newest first. Leaves out a season that
 * can't be read, so the rest of the page still shows. */
export async function getPastSeasonOptions(
	tenant: Tenant,
	history: StadlyTeamHistory[]
): Promise<SeasonOption[]> {
	const seasons = await getSeasons(tenant);
	if (!seasons.ok) {
		return [];
	}

	const options = await Promise.all(
		history.map(async (past) => {
			const season = seasons.value.find(({ slug }) => slug === past.season);
			const option = season ? await getPastOption(tenant, season, past.id) : null;
			return option?.ok ? option.value : null;
		})
	);
	return options.filter((option) => option !== null);
}

export async function getPastSeason(
	tenant: Tenant,
	{ teamSlug, seasonSlug }: PastSeasonAddress
): Promise<Result<PastSeason, PastSeasonError>> {
	const [seasons, current] = await Promise.all([getSeasons(tenant), getCurrentSeasonTeams(tenant)]);
	if (!seasons.ok) {
		return seasons;
	}
	if (!current.ok) {
		return current;
	}

	const season = seasons.value.find(({ slug }) => slug === seasonSlug);
	if (!season) {
		return fail('not-found');
	}
	if (season.current) {
		return fail('current-season');
	}

	const teams = await getSeasonTeams(tenant, season.slug);
	if (!teams.ok) {
		return teams;
	}

	const team = teams.value.find(({ slug }) => slug === teamSlug);
	if (!team?.primaryCompetition) {
		return fail('not-found');
	}

	const [played, table] = await Promise.all([
		getSeasonResults(team.primaryCompetition),
		getTeamTable(team.primaryCompetition)
	]);
	if (!played.ok) {
		return played;
	}
	if (played.value.results.length === 0) {
		return fail('not-found');
	}

	const currentTeam = current.value.teams.find(({ history }) =>
		history.some(({ id }) => id === team.id)
	);
	const currentOption =
		currentTeam && current.value.season ? toCurrentOption(current.value.season, currentTeam) : null;
	const pastOptions = await getPastSeasonOptions(
		tenant,
		currentTeam ? currentTeam.history : team.history
	);

	return ok({
		...played.value,
		season,
		team,
		competition: team.primaryCompetition,
		table,
		currentOption,
		seasonOptions: [currentOption ?? toPastOption(season, team, table !== null), ...pastOptions]
	});
}

/** Where an address that no current team uses should go: the latest season that has results under
 * that name, or the list of teams. Fails in an outage, because a guess would go to the wrong place. */
export async function findMovedTeamHref(
	tenant: Tenant,
	slug: string
): Promise<Result<string, StadlyReadError>> {
	const seasons = await getSeasons(tenant);
	if (!seasons.ok) {
		return seasons;
	}

	for (const season of seasons.value.filter(({ current }) => !current)) {
		const teams = await getSeasonTeams(tenant, season.slug);
		if (!teams.ok) {
			return teams;
		}

		const team = teams.value.find((candidate) => candidate.slug === slug);
		const option = team ? await getPastOption(tenant, season, team.id) : ok(null);
		if (!option.ok) {
			return option;
		}
		if (option.value) {
			return ok(option.value.href);
		}
	}

	return ok(routes.teams());
}
