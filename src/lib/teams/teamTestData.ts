import type { StadlySeason, StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';

export function buildSeason(name: string, current = false): StadlySeason {
	return { slug: name, name, current };
}

/** A made-up team for tests. */
export function buildTeam(changes: Partial<StadlyTeam> = {}): StadlyTeam {
	return {
		id: 'team-1',
		slug: 'under-16-girls',
		name: 'Under 16 Girls',
		ageGroup: 'Under 16',
		gender: 'Female',
		status: 'forming',
		photoUrl: null,
		primaryCompetition: null,
		history: [],
		coaches: [],
		players: [],
		...changes
	};
}
