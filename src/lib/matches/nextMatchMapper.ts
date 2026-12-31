import { parseFixtureDateTime } from '@/lib/matches/fixtureDateTimeService';
import type { EnrichedFixture } from '@/types/matches';

export type NextMatch = {
	opponentName: string;
	opponentLogoUrl: string;
	isHome: boolean;
	date: string;
	time: string;
	/** Milliseconds, so a browser in any time zone counts down to the same moment. */
	kickoffAt: number;
	/** When the server read the match, so the first render in a browser matches the page. */
	readAt: number;
};

/** One side's view of a match to play. */
export function toNextMatch(fixture: EnrichedFixture, teamRef: string): NextMatch {
	const { date, time } = fixture;
	const isHome = fixture.homeTeamId === teamRef;
	return {
		opponentName: isHome ? fixture.awayTeamDisplayName : fixture.homeTeamDisplayName,
		opponentLogoUrl: isHome ? fixture.awayTeam.logoUrl : fixture.homeTeam.logoUrl,
		isHome,
		date,
		time,
		kickoffAt: parseFixtureDateTime(date, time).getTime(),
		readAt: Date.now()
	};
}
