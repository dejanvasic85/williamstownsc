import { isFixtureComplete } from '@/lib/matches/fixtureStatusService';
import type { EnrichedFixture } from '@/types/matches';

export type TeamResult = {
	id: string;
	round: number;
	date: string;
	opponentName: string;
	opponentLogoUrl: string;
	isHome: boolean;
	goalsFor: number;
	goalsAgainst: number;
	outcome: 'won' | 'drew' | 'lost';
};

function getOutcome(goalsFor: number, goalsAgainst: number): TeamResult['outcome'] {
	if (goalsFor === goalsAgainst) {
		return 'drew';
	}
	return goalsFor > goalsAgainst ? 'won' : 'lost';
}

function toTeamResult(fixture: EnrichedFixture, teamRef: string): TeamResult | null {
	const { homeScore, awayScore } = fixture;
	if (!isFixtureComplete(fixture.status) || homeScore === undefined || awayScore === undefined) {
		return null;
	}

	const isHome = fixture.homeTeamId === teamRef;
	const [goalsFor, goalsAgainst] = isHome ? [homeScore, awayScore] : [awayScore, homeScore];

	return {
		id: fixture.id,
		round: fixture.round,
		date: fixture.date,
		opponentName: isHome ? fixture.awayTeamDisplayName : fixture.homeTeamDisplayName,
		opponentLogoUrl: isHome ? fixture.awayTeam.logoUrl : fixture.homeTeam.logoUrl,
		isHome,
		goalsFor,
		goalsAgainst,
		outcome: getOutcome(goalsFor, goalsAgainst)
	};
}

export function isTeamFixture(fixture: EnrichedFixture, teamRef: string): boolean {
	return fixture.homeTeamId === teamRef || fixture.awayTeamId === teamRef;
}

/** One side's published scores, latest first. MiniRoos games have no scores, so none come back. */
export function toTeamResults(fixtures: EnrichedFixture[], teamRef: string): TeamResult[] {
	return fixtures
		.filter((fixture) => isTeamFixture(fixture, teamRef))
		.map((fixture) => toTeamResult(fixture, teamRef))
		.filter((result) => result !== null)
		.sort((a, b) => b.date.localeCompare(a.date) || b.round - a.round);
}
