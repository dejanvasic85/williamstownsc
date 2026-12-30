import { expect, it } from 'vitest';
import { type TeamListItem, groupTeams } from './teamGroupService';

function buildTeam(
	name: string,
	ageGroup: string | null,
	gender: TeamListItem['gender'] = null
): TeamListItem {
	return { id: name, slug: 'team', name, ageGroup, gender };
}

it('groups teams, keeps their order and leaves out empty groups', () => {
	const groups = groupTeams([
		buildTeam('State League', 'Seniors', 'Male'),
		buildTeam('Under 17 Girls', 'Under 17'),
		buildTeam('Under 16 Blue', 'Under 16', 'Female'),
		buildTeam('Under 9 Boys', 'Under 9'),
		buildTeam('Veterans', 'Over 45s'),
		buildTeam('Walking Football', null)
	]);

	expect(groups.map(({ label, teams }) => [label, teams.map(({ name }) => name)])).toEqual([
		['Seniors', ['State League']],
		['Junior Girls', ['Under 17 Girls', 'Under 16 Blue']],
		['Junior Boys', ['Under 9 Boys']],
		['Masters', ['Veterans']],
		['Other teams', ['Walking Football']]
	]);
});
