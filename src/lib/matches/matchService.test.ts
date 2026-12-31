import { addHours } from 'date-fns';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { parseFixtureDateTime } from '@/lib/matches/fixtureDateTimeService';
import type { StadlyCompetition } from '@/lib/stadly/stadlyTeamSchema';
import { buildFixture } from './fixtureTestData';
import { getSeasonResults, getTeamFixtures, getTeamMatches } from './matchService';

const { fixturesMock, metaMock } = vi.hoisted(() => ({ fixturesMock: vi.fn(), metaMock: vi.fn() }));

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/matchday/matchdayMatchService', () => ({
	getMatchdayFixturesForLeague: fixturesMock
}));
vi.mock('@/lib/matchday/matchdayLeagueMetaService', () => ({ getLeagueMeta: metaMock }));

const competitionValue: StadlyCompetition = {
	matchdayLeagueRef: 'league-1',
	matchdayTeamRef: 'us',
	leagueName: 'League',
	competitionName: 'Competition'
};
const playedValue = buildFixture({ id: 'played', date: '2026-04-11' });
const upcomingValue = buildFixture({
	id: 'upcoming',
	date: '2026-05-09',
	status: 'scheduled',
	homeScore: undefined,
	awayScore: undefined
});
const otherSideValue = { ...upcomingValue, id: 'other-side', date: '2026-05-02', homeTeamId: 'b' };

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-05-01T00:00:00Z') });
	fixturesMock.mockResolvedValue([playedValue, otherSideValue, upcomingValue]);
});

afterEach(() => {
	vi.useRealTimers();
	vi.clearAllMocks();
});

it("finds this side's own next and last match", async () => {
	await expect(getTeamMatches(competitionValue)).resolves.toEqual({
		hasFixtures: true,
		nextMatch: upcomingValue,
		previousMatch: playedValue
	});
});

it.each(['cancelled', 'postponed', 'complete'])('skips a %s match', async (status) => {
	const skipped = { ...upcomingValue, id: 'skipped', date: '2026-05-02', status };
	fixturesMock.mockResolvedValue([skipped, upcomingValue]);

	await expect(getTeamMatches(competitionValue)).resolves.toMatchObject({
		nextMatch: upcomingValue
	});
});

it('does not guess which side is ours', async () => {
	const competition = { ...competitionValue, matchdayTeamRef: null };

	await expect(getTeamMatches(competition)).resolves.toEqual({
		hasFixtures: true,
		nextMatch: null,
		previousMatch: null
	});
	await expect(getSeasonResults(competition)).resolves.toEqual({
		ok: true,
		value: { results: [], isFinished: false }
	});
});

it('shows no matches for a team without a league', async () => {
	await expect(getTeamMatches(null)).resolves.toMatchObject({ hasFixtures: false });
	await expect(getTeamFixtures(null)).resolves.toBeNull();
	expect(fixturesMock).not.toHaveBeenCalled();
});

it('knows when the season is over', async () => {
	await expect(getSeasonResults(competitionValue)).resolves.toMatchObject({
		value: { isFinished: false }
	});

	const hourAfterLastKickoff = addHours(
		parseFixtureDateTime(upcomingValue.date, upcomingValue.time),
		1
	);
	vi.setSystemTime(hourAfterLastKickoff);

	await expect(getSeasonResults(competitionValue)).resolves.toMatchObject({
		value: { isFinished: false }
	});

	vi.setSystemTime(new Date('2026-10-01T00:00:00Z'));

	await expect(getSeasonResults(competitionValue)).resolves.toMatchObject({
		value: { isFinished: true }
	});
});

it('tells an outage from a season with no results', async () => {
	fixturesMock.mockRejectedValue(new Error('matchday down'));

	await expect(getSeasonResults(competitionValue)).resolves.toEqual({
		ok: false,
		error: 'unavailable'
	});
	await expect(getTeamMatches(competitionValue)).resolves.toMatchObject({ hasFixtures: false });
	await expect(getTeamFixtures(competitionValue)).resolves.toBeNull();
});
