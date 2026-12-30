import * as Sentry from '@sentry/nextjs';
import { subDays } from 'date-fns';
import logger from '@/lib/logger';
import { getLeagueMeta } from '@/lib/matchday/matchdayLeagueMetaService';
import { getMatchdayFixturesForLeague } from '@/lib/matchday/matchdayMatchService';
import { parseFixtureDateTime } from '@/lib/matches/fixtureDateTimeService';
import { isFixtureCancelled, isFixtureComplete } from '@/lib/matches/fixtureStatusService';
import {
	resolveMatchdayNextMatch,
	resolveMatchdayPreviousMatch
} from '@/lib/matches/matchResolverService';
import { type TeamResult, toTeamResults } from '@/lib/matches/teamResultsService';
import { type Result, fail, ok } from '@/lib/result';
import type { StadlyCompetition } from '@/lib/stadly/stadlyTeamSchema';
import type { EnrichedFixture } from '@/types/matches';

const log = logger.child({ service: 'matchService' });

export type TeamFixtures = {
	/** Every match in the league, not only this team's. */
	fixtures: EnrichedFixture[];
	competition: string;
	season: number;
};

export type TeamMatches = {
	hasFixtures: boolean;
	nextMatch: EnrichedFixture | null;
	previousMatch: EnrichedFixture | null;
};

export type SeasonResults = {
	results: TeamResult[];
	/** False while the league still has a match to play. */
	isFinished: boolean;
};

const noMatchesValue: TeamMatches = { hasFixtures: false, nextMatch: null, previousMatch: null };

/** Long enough for a match under way to finish and its score to arrive. A match older than this that
 * was never played does not keep a season open. */
const scoreWaitDays = 1;

function hasMatchToPlay(fixtures: EnrichedFixture[]): boolean {
	const oldestWaiting = subDays(new Date(), scoreWaitDays);
	return fixtures.some(
		({ date, time, status }) =>
			!isFixtureComplete(status) &&
			!isFixtureCancelled(status) &&
			parseFixtureDateTime(date, time) > oldestWaiting
	);
}

function reportMatchdayFailure(error: unknown, leagueId: string): void {
	Sentry.captureException(error);
	log.error({ err: error, leagueId }, 'failed to load matchday fixtures');
}

/** Null when the team has no league yet, or Matchday is down. */
export async function getTeamFixtures(
	competition: StadlyCompetition | null
): Promise<TeamFixtures | null> {
	if (!competition) {
		return null;
	}

	const leagueId = competition.matchdayLeagueRef;
	try {
		const [fixtures, meta] = await Promise.all([
			getMatchdayFixturesForLeague(leagueId),
			getLeagueMeta(leagueId)
		]);
		return { fixtures, competition: meta.competition, season: meta.season };
	} catch (error) {
		reportMatchdayFailure(error, leagueId);
		return null;
	}
}

/** An outage reads as "no matches", so the rest of the team page still shows. */
export async function getTeamMatches(competition: StadlyCompetition | null): Promise<TeamMatches> {
	if (!competition) {
		return noMatchesValue;
	}

	const { matchdayLeagueRef, matchdayTeamRef } = competition;
	try {
		const fixtures = await getMatchdayFixturesForLeague(matchdayLeagueRef);
		return {
			hasFixtures: fixtures.length > 0,
			nextMatch: matchdayTeamRef ? resolveMatchdayNextMatch(fixtures, matchdayTeamRef) : null,
			previousMatch: matchdayTeamRef
				? resolveMatchdayPreviousMatch(fixtures, matchdayTeamRef)
				: null
		};
	} catch (error) {
		reportMatchdayFailure(error, matchdayLeagueRef);
		return noMatchesValue;
	}
}

/** One side's scores in a league. Empty when Stadly does not know which side is ours: the club can
 * have several in one league, so a guess could show another team's results. */
export async function getSeasonResults({
	matchdayLeagueRef,
	matchdayTeamRef
}: StadlyCompetition): Promise<Result<SeasonResults, 'unavailable'>> {
	if (!matchdayTeamRef) {
		return ok({ results: [], isFinished: false });
	}

	try {
		const fixtures = await getMatchdayFixturesForLeague(matchdayLeagueRef);
		return ok({
			results: toTeamResults(fixtures, matchdayTeamRef),
			isFinished: !hasMatchToPlay(fixtures)
		});
	} catch (error) {
		reportMatchdayFailure(error, matchdayLeagueRef);
		return fail('unavailable');
	}
}
