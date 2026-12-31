import type { StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';

type Side = 'mens' | 'womens';

type SeniorSlot = { label: string; side: Side; isReserves: boolean };

export type SeniorTeam = { label: string; team: StadlyTeam };

const seniorSlots: SeniorSlot[] = [
	{ label: "Senior Men's", side: 'mens', isReserves: false },
	{ label: "Men's Reserves", side: 'mens', isReserves: true },
	{ label: "Senior Women's", side: 'womens', isReserves: false },
	{ label: "Women's Reserves", side: 'womens', isReserves: true }
];

/** Some teams have no gender set in Stadly, so the name decides for those. */
function getSide({ gender, name }: StadlyTeam): Side | null {
	switch (gender) {
		case 'Male':
			return 'mens';
		case 'Female':
			return 'womens';
		case 'Mixed':
			return null;
		default:
			if (/\bwomen/i.test(name)) return 'womens';
			return /\bmen/i.test(name) ? 'mens' : null;
	}
}

/** Stadly has some reserves teams in its Seniors age group. */
function isReservesTeam({ ageGroup, name }: StadlyTeam): boolean {
	return ageGroup === 'Reserves' || /\breserves?\b/i.test(name);
}

function isSeniorTeam({ ageGroup }: StadlyTeam): boolean {
	return ageGroup === 'Seniors' || ageGroup === 'Reserves';
}

/** The club's top men's and women's teams and their reserves. The first by name wins, so State
 * League 1 comes before State League 5. */
export function pickSeniorTeams(teams: StadlyTeam[]): SeniorTeam[] {
	const byName = teams
		.filter(isSeniorTeam)
		.toSorted((a, b) => a.name.localeCompare(b.name, 'en-AU', { numeric: true }));

	return seniorSlots.flatMap(({ label, side, isReserves }) => {
		const team = byName.find(
			(candidate) => getSide(candidate) === side && isReservesTeam(candidate) === isReserves
		);
		return team ? [{ label, team }] : [];
	});
}
