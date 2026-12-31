import { getSeasonResults, getTeamMatches } from '@/lib/matches/matchService';
import { type NextMatch, toNextMatch } from '@/lib/matches/nextMatchMapper';
import { getTeamTable } from '@/lib/matches/tableService';
import type { TeamResult } from '@/lib/matches/teamResultsService';
import type { StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';
import { getCurrentSeasonTeams } from '@/lib/teams/seasonTeamsService';
import { type SeniorTeam, pickSeniorTeams } from '@/lib/teams/seniorTeamService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type TeamPlace = { position: number; teamCount: number; points: number };

export type MatchdayRow = {
	label: string;
	teamSlug: string;
	leagueName: string;
	/** What a visitor finds on the team page before there is a last game to show. */
	people: 'squad' | 'coaches' | 'none';
	/** Null until a round is played. */
	place: TeamPlace | null;
	lastGame: TeamResult | null;
	nextMatch: NextMatch | null;
};

function getPeople({ players, coaches }: StadlyTeam): MatchdayRow['people'] {
	if (players.length > 0) {
		return 'squad';
	}
	return coaches.length > 0 ? 'coaches' : 'none';
}

async function getPlace({ primaryCompetition }: StadlyTeam): Promise<TeamPlace | null> {
	const table = await getTeamTable(primaryCompetition);
	const entry = table?.entries.find(({ teamId }) => teamId === primaryCompetition?.matchdayTeamRef);
	return table && entry && entry.played > 0
		? { position: entry.position, teamCount: table.entries.length, points: entry.points }
		: null;
}

/** The latest match with a score. Some finish without one. */
async function getLastGame({ primaryCompetition }: StadlyTeam): Promise<TeamResult | null> {
	const played = primaryCompetition && (await getSeasonResults(primaryCompetition));
	return played?.ok ? (played.value.results[0] ?? null) : null;
}

async function buildRow({ label, team }: SeniorTeam): Promise<MatchdayRow> {
	const { primaryCompetition } = team;
	const [{ nextMatch }, lastGame, place] = await Promise.all([
		getTeamMatches(primaryCompetition),
		getLastGame(team),
		getPlace(team)
	]);
	const teamRef = primaryCompetition?.matchdayTeamRef;

	return {
		label,
		teamSlug: team.slug,
		leagueName: primaryCompetition?.leagueName ?? team.name,
		people: getPeople(team),
		place,
		lastGame,
		nextMatch: nextMatch && teamRef ? toNextMatch(nextMatch, teamRef) : null
	};
}

/** A row for each senior and reserves team. Empty until one of them has a match, and when Stadly is
 * down. */
export async function getMatchdayRows(tenant: Tenant): Promise<MatchdayRow[]> {
	const current = await getCurrentSeasonTeams(tenant);
	const seniorTeams = pickSeniorTeams(current.ok ? current.value.teams : []);
	const rows = await Promise.all(seniorTeams.map(buildRow));

	return rows.some(({ lastGame, nextMatch }) => lastGame || nextMatch) ? rows : [];
}
