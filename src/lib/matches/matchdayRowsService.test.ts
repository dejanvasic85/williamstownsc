import { beforeEach, expect, it, vi } from 'vitest';
import type { StadlyCompetition } from '@/lib/stadly/stadlyTeamSchema';
import { buildSeason, buildTeam } from '@/lib/teams/teamTestData';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import type { EnrichedFixture } from '@/types/matches';
import { buildFixture } from './fixtureTestData';
import { getMatchdayRows } from './matchdayRowsService';
import { toTeamResults } from './teamResultsService';

const { matchesMock, resultsMock, tableMock, teamsMock } = vi.hoisted(() => ({
	resultsMock: vi.fn(),
	matchesMock: vi.fn(),
	tableMock: vi.fn(),
	teamsMock: vi.fn()
}));

vi.mock('@/lib/matches/matchService', () => ({
	getSeasonResults: resultsMock,
	getTeamMatches: matchesMock
}));
vi.mock('@/lib/matches/tableService', () => ({ getTeamTable: tableMock }));
vi.mock('@/lib/teams/seasonTeamsService', () => ({ getCurrentSeasonTeams: teamsMock }));

const tenantValue = { slug: 'williamstown' } as Tenant;
const competitionValue: StadlyCompetition = {
	matchdayLeagueRef: 'league-1',
	matchdayTeamRef: 'us',
	leagueName: 'League 2',
	competitionName: 'Competition'
};
const menValue = buildTeam({
	slug: 'men',
	name: "State League 2 Men's",
	ageGroup: 'Seniors',
	gender: 'Male',
	primaryCompetition: competitionValue,
	coaches: [{ name: 'Alex Example', title: 'Head coach', photoUrl: null }]
});
const womenValue = buildTeam({
	slug: 'women',
	name: "State League 1 Women's",
	ageGroup: 'Seniors'
});
const upcomingValue = buildFixture({
	date: '2027-05-08',
	homeTeamId: 'them',
	awayTeamId: 'us',
	status: 'scheduled',
	homeScore: undefined,
	awayScore: undefined
});

const unscoredValue = buildFixture({
	id: 'unscored',
	date: '2026-04-18',
	homeScore: undefined,
	awayScore: undefined
});

type Matches = { nextMatch?: EnrichedFixture; played?: EnrichedFixture[] };

function replyWith({ nextMatch, played = [] }: Matches) {
	matchesMock.mockImplementation((competition: StadlyCompetition | null) =>
		Promise.resolve({ nextMatch: (competition && nextMatch) ?? null })
	);
	resultsMock.mockResolvedValue({ ok: true, value: { results: toTeamResults(played, 'us') } });
}

function replyWithTable(played: number) {
	tableMock.mockImplementation((competition: StadlyCompetition | null) =>
		Promise.resolve(
			competition && {
				entries: [
					{ teamId: 'them', position: 1, played, points: 9 },
					{ teamId: 'us', position: 2, played, points: 6 }
				]
			}
		)
	);
}

beforeEach(() => {
	teamsMock.mockResolvedValue({
		ok: true,
		value: { season: buildSeason('2027', true), teams: [womenValue, menValue] }
	});
	replyWithTable(3);
});

it("shows our side's last game, next match and place", async () => {
	replyWith({ nextMatch: upcomingValue, played: [buildFixture(), unscoredValue] });

	const [men, women] = await getMatchdayRows(tenantValue);

	expect(men).toMatchObject({
		label: "Senior Men's",
		teamSlug: 'men',
		leagueName: 'League 2',
		people: 'coaches',
		place: { position: 2, teamCount: 2, points: 6 },
		lastGame: { opponentName: 'Away Club', goalsFor: 2, goalsAgainst: 1, outcome: 'won' },
		nextMatch: { opponentName: 'Home Club', isHome: false }
	});
	expect(women).toMatchObject({
		leagueName: "State League 1 Women's",
		people: 'none',
		place: null,
		lastGame: null,
		nextMatch: null
	});
});

it('has no place before the first round', async () => {
	replyWith({ nextMatch: upcomingValue });
	replyWithTable(0);

	const [men] = await getMatchdayRows(tenantValue);

	expect(men).toMatchObject({ place: null, lastGame: null });
});

it('still lists the teams before any of them has a match', async () => {
	replyWith({});

	await expect(getMatchdayRows(tenantValue)).resolves.toMatchObject([
		{ teamSlug: 'men', lastGame: null, nextMatch: null },
		{ teamSlug: 'women', lastGame: null, nextMatch: null }
	]);
});

it('still shows the next match when results fail to load', async () => {
	replyWith({ nextMatch: upcomingValue });
	resultsMock.mockResolvedValue({ ok: false, error: 'unavailable' });

	const [men] = await getMatchdayRows(tenantValue);

	expect(men).toMatchObject({ lastGame: null, nextMatch: { opponentName: 'Home Club' } });
});

it('has no rows when Stadly is down', async () => {
	teamsMock.mockResolvedValue({ ok: false, error: 'unavailable' });

	await expect(getMatchdayRows(tenantValue)).resolves.toEqual([]);
});
