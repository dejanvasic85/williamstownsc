import { addMinutes, isBefore } from 'date-fns';
import { matchDurationMinutes, parseFixtureDateTime } from '@/lib/matches/fixtureDateTimeService';
import {
	isFixtureCancelled,
	isFixtureComplete,
	isFixturePostponed
} from '@/lib/matches/fixtureStatusService';
import { isTeamFixture } from '@/lib/matches/teamResultsService';
import type { EnrichedFixture } from '@/types/matches';

function isMatchToPlay({ status }: EnrichedFixture): boolean {
	return !isFixtureComplete(status) && !isFixtureCancelled(status) && !isFixturePostponed(status);
}

/** Soonest fixture for `teamRef` that is still on and hasn't finished yet (kickoff plus match
 * duration). */
export function resolveMatchdayNextMatch(
	fixtures: EnrichedFixture[],
	teamRef: string
): EnrichedFixture | null {
	const now = new Date();
	const upcoming = fixtures
		.filter((fixture) => isMatchToPlay(fixture) && isTeamFixture(fixture, teamRef))
		.map((fixture) => ({
			fixture,
			matchDateTime: parseFixtureDateTime(fixture.date, fixture.time)
		}))
		.filter(({ matchDateTime }) => isBefore(now, addMinutes(matchDateTime, matchDurationMinutes)));

	if (upcoming.length === 0) {
		return null;
	}

	upcoming.sort((a, b) => a.matchDateTime.getTime() - b.matchDateTime.getTime());
	return upcoming[0].fixture;
}

/** Most recent completed fixture for `teamRef`. */
export function resolveMatchdayPreviousMatch(
	fixtures: EnrichedFixture[],
	teamRef: string
): EnrichedFixture | null {
	const now = new Date();
	const completed = fixtures
		.filter((fixture) => isFixtureComplete(fixture.status) && isTeamFixture(fixture, teamRef))
		.map((fixture) => ({
			fixture,
			matchDateTime: parseFixtureDateTime(fixture.date, fixture.time)
		}))
		.filter(({ matchDateTime }) => isBefore(matchDateTime, now));

	if (completed.length === 0) {
		return null;
	}

	completed.sort((a, b) => b.matchDateTime.getTime() - a.matchDateTime.getTime());
	return completed[0].fixture;
}
