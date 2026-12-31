import { beforeEach, expect, it, vi } from 'vitest';
import type { StadlyCompetition } from '@/lib/stadly/stadlyTeamSchema';
import { buildSeason, buildTeam } from '@/lib/teams/teamTestData';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { buildFixture } from './fixtureTestData';
import { getMatchdayRows } from './matchdayRowsService';

const { matchesMock, tableMock, teamsMock } = vi.hoisted(() => ({
	matchesMock: vi.fn(),
	tableMock: vi.fn(),
	teamsMock: vi.fn()
}));

vi.mock('@/lib/matches/matchService', () => ({ getTeamMatches: matchesMock }));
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

type Matches = { nextMatch?: object | null; previousMatch?: object | null };

function replyWith({ nextMatch = null, previousMatch = null }: Matches) {
	matchesMock.mockImplementation((competition: StadlyCompetition | null) =>
		Promise.resolve(
			competition ? { nextMatch, previousMatch } : { nextMatch: null, previousMatch: null }
		)
	);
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
	replyWith({ nextMatch: upcomingValue, previousMatch: buildFixture() });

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

it('has no rows until a team has a match', async () => {
	replyWith({});

	await expect(getMatchdayRows(tenantValue)).resolves.toEqual([]);
});

it('has no rows when Stadly is down', async () => {
	teamsMock.mockResolvedValue({ ok: false, error: 'unavailable' });

	await expect(getMatchdayRows(tenantValue)).resolves.toEqual([]);
});
