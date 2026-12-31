import { expect, it } from 'vitest';
import type { StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';
import { pickSeniorTeams } from './seniorTeamService';
import { buildTeam } from './teamTestData';

function buildSenior(name: string, changes: Partial<StadlyTeam> = {}) {
	return buildTeam({ name, gender: null, ageGroup: 'Seniors', ...changes });
}

it('picks the top team and the reserves for men, then women', () => {
	const teams = [
		buildSenior("Women's Community", { gender: 'Female' }),
		buildSenior("State League 1 Women's - Reserves"),
		buildSenior("State League 1 Women's", { gender: 'Female' }),
		buildSenior("State League 2 Men's Development Squad", { ageGroup: 'Reserves' }),
		buildSenior("State League 2 Men's", { gender: 'Male' }),
		buildSenior('Masters', { ageGroup: 'Over 35s' })
	];

	expect(pickSeniorTeams(teams).map(({ label, team }) => [label, team.name])).toEqual([
		["Senior Men's", "State League 2 Men's"],
		["Men's Reserves", "State League 2 Men's Development Squad"],
		["Senior Women's", "State League 1 Women's"],
		["Women's Reserves", "State League 1 Women's - Reserves"]
	]);
});

it('picks the higher league, by number', () => {
	const higher = buildSenior("State League 2 Women's");

	expect(pickSeniorTeams([buildSenior("State League 10 Women's"), higher])).toEqual([
		{ label: "Senior Women's", team: higher }
	]);
});

it.each([
	['has no gender in Stadly or in its name', buildSenior('Community')],
	['is mixed', buildSenior("Men's and Women's Social", { gender: 'Mixed' })],
	['is not a senior team', buildTeam({ ageGroup: 'Under 18' })]
])('leaves out a team that %s', (_reason, team) => {
	expect(pickSeniorTeams([team])).toEqual([]);
});
