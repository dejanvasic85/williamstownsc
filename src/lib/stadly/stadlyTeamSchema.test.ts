import { expect, it } from 'vitest';
import { stadlySeasonTeamsResponseSchema, stadlySeasonsResponseSchema } from './stadlyTeamSchema';

const seasonValue = { slug: '2027', name: '2027', current: true };
const teamValue = {
	id: 'team-1',
	slug: 'under-16-girls',
	name: 'Under 16 Girls',
	ageGroup: 'Under 16',
	gender: 'Female',
	status: 'published',
	photoUrl: null,
	competitions: [
		{
			matchdayLeagueRef: 'league-1',
			matchdayTeamRef: null,
			leagueName: 'Girls 16A',
			competitionName: 'Junior Girls',
			isPrimary: true
		}
	],
	history: [{ season: '2026', id: 'team-0', slug: 'under-15-girls' }],
	coaches: [{ name: 'Sam Example', title: 'Head Coach', photoUrl: null }],
	players: [
		{
			name: 'Alex Example',
			position: 'Defender',
			squadNumber: 4,
			captaincy: 'vice_captain',
			photoUrl: null
		}
	]
};

function acceptsTeam(changes: object): boolean {
	return stadlySeasonTeamsResponseSchema.safeParse({
		season: seasonValue,
		teams: [{ ...teamValue, ...changes }]
	}).success;
}

it('takes a full team, and one with nothing filled in', () => {
	expect(acceptsTeam({})).toBe(true);
	expect(
		acceptsTeam({
			ageGroup: null,
			gender: null,
			competitions: [],
			history: [],
			coaches: [],
			players: []
		})
	).toBe(true);
});

it.each([
	{ slug: '../admin' },
	{ slug: 'Under 16' },
	{ status: 'draft' },
	{ photoUrl: 'http://example.com/a.jpg' },
	{ photoUrl: 'javascript:alert(1)' },
	{ history: [{ season: '2026/teams', id: 'team-0', slug: 'under-15-girls' }] }
])('refuses %o', (changes) => {
	expect(acceptsTeam(changes)).toBe(false);
});

it('refuses a season slug that could change the address it is read from', () => {
	expect(
		stadlySeasonsResponseSchema.safeParse({ seasons: [{ ...seasonValue, slug: '../forms' }] })
			.success
	).toBe(false);
});

const cupValue = {
	matchdayLeagueRef: 'cup-1',
	matchdayTeamRef: null,
	leagueName: null,
	competitionName: null,
	isPrimary: false
};

it.each([
	{ competitions: [cupValue, ...teamValue.competitions], expected: 'league-1' },
	{ competitions: [cupValue], expected: undefined },
	{ competitions: [], expected: undefined }
])('keeps only the main competition: $expected', ({ competitions, expected }) => {
	const { teams } = stadlySeasonTeamsResponseSchema.parse({
		season: seasonValue,
		teams: [{ ...teamValue, competitions }]
	});
	expect(teams[0].primaryCompetition?.matchdayLeagueRef).toBe(expected);
});
