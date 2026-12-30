import type { Club, EnrichedFixture } from '@/types/matches';

function buildClub(name: string): Club {
	return { externalId: name, name, displayName: name, logoUrl: 'https://example.com/logo.png' };
}

/** A made-up finished match for tests. */
export function buildFixture(changes: Partial<EnrichedFixture> = {}): EnrichedFixture {
	return {
		id: 'fixture-1',
		round: 1,
		date: '2026-04-11',
		day: 'Saturday',
		time: '15:00',
		homeTeamId: 'us',
		awayTeamId: 'them',
		homeTeam: buildClub('Home Club'),
		awayTeam: buildClub('Away Club'),
		homeTeamDisplayName: 'Home Club',
		awayTeamDisplayName: 'Away Club',
		address: '',
		coordinates: '',
		homeScore: 2,
		awayScore: 1,
		status: 'complete',
		...changes
	};
}
