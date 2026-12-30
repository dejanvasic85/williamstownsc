import { expect, it } from 'vitest';
import { buildFixture } from './fixtureTestData';
import { toTeamResults } from './teamResultsService';

it('puts our goals first, home or away, latest match first', () => {
	const results = toTeamResults(
		[
			buildFixture({ id: 'home-win', date: '2026-04-11' }),
			buildFixture({
				id: 'away-loss',
				date: '2026-04-18',
				homeTeamId: 'them',
				awayTeamId: 'us',
				homeScore: 3,
				awayScore: 0
			}),
			buildFixture({ id: 'draw', date: '2026-04-04', homeScore: 0, awayScore: 0 })
		],
		'us'
	);

	expect(
		results.map(({ id, outcome, isHome, goalsFor, goalsAgainst, opponentName }) => [
			id,
			outcome,
			isHome,
			goalsFor,
			goalsAgainst,
			opponentName
		])
	).toEqual([
		['away-loss', 'lost', false, 0, 3, 'Home Club'],
		['home-win', 'won', true, 2, 1, 'Away Club'],
		['draw', 'drew', true, 0, 0, 'Away Club']
	]);
});

it("leaves out the club's other side in the same league", () => {
	expect(toTeamResults([buildFixture({ homeTeamId: 'our-other-side' })], 'us')).toEqual([]);
});

it.each([
	{ homeScore: undefined, awayScore: undefined },
	{ status: 'scheduled' },
	{ status: 'postponed' }
])('leaves out a match without a published score: %o', (changes) => {
	expect(toTeamResults([buildFixture(changes)], 'us')).toEqual([]);
});
