import type { StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';
import { isJuniorAgeGroup } from '@/lib/teams/ageGroupService';

export type TeamListItem = Pick<StadlyTeam, 'id' | 'slug' | 'name' | 'ageGroup' | 'gender'>;

const teamGroupLabelValue = {
	seniors: 'Seniors',
	reserves: 'Reserves',
	juniorGirls: 'Junior Girls',
	juniorBoys: 'Junior Boys',
	masters: 'Masters',
	metros: 'Metros',
	other: 'Other teams'
} as const;

type TeamGroupKey = keyof typeof teamGroupLabelValue;

export type TeamGroup = {
	label: string;
	teams: TeamListItem[];
};

const groupOrder = Object.keys(teamGroupLabelValue) as TeamGroupKey[];

/** Many teams have no gender set in Stadly, so the name decides for those. */
function isGirlsTeam({ gender, name }: TeamListItem): boolean {
	return gender === null ? /\bgirls\b/i.test(name) : gender === 'Female';
}

function getGroupKey(team: TeamListItem): TeamGroupKey {
	if (isJuniorAgeGroup(team.ageGroup)) {
		return isGirlsTeam(team) ? 'juniorGirls' : 'juniorBoys';
	}

	switch (team.ageGroup) {
		case 'Seniors':
			return 'seniors';
		case 'Reserves':
			return 'reserves';
		case 'Over 35s':
		case 'Over 45s':
			return 'masters';
		case 'Metros':
			return 'metros';
		default:
			return 'other';
	}
}

/** The groups that have teams. Teams keep Stadly's order, oldest age group first. */
export function groupTeams(teams: TeamListItem[]): TeamGroup[] {
	return groupOrder
		.map((key) => ({
			label: teamGroupLabelValue[key],
			teams: teams.filter((team) => getGroupKey(team) === key)
		}))
		.filter((group) => group.teams.length > 0);
}
