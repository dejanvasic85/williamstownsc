import { filterPresent } from '@/lib/transformers/listTransformer';
import type { NullToUndefined } from '@/lib/transformers/nullToUndefined';
import type {
	HomepageNextMatchTeamsQueryResult,
	TeamDetailQueryResult,
	TeamsDirectoryQueryResult
} from '@/sanity/sanity.types';
import type { Coach, Person, PersonPhoto, Player, Team, TeamBase } from '@/types/team';

type TeamDetailRow = NullToUndefined<NonNullable<TeamDetailQueryResult>>;
type CoachRow = NonNullable<TeamDetailRow['coachingStaff']>[number];
type PlayerRow = NonNullable<TeamDetailRow['players']>[number];
type TeamsDirectoryRow = NullToUndefined<TeamsDirectoryQueryResult[number]>;
type NextMatchTeamRow = NullToUndefined<HomepageNextMatchTeamsQueryResult[number]>;

export type PersonSource = {
	_id: string;
	name?: string;
	photo?: PersonPhoto;
	dateOfBirth?: string;
};

export type HomepageNextMatchTeam = {
	slug: string;
	displayName: string;
};

const defaultTeamOrder = 0;

/** People without a name are drafts or broken references, so they are left out. */
export function toPerson(person: PersonSource | undefined): Person | null {
	if (!person?.name) {
		return null;
	}

	return {
		_id: person._id,
		name: person.name,
		photo: person.photo,
		dateOfBirth: person.dateOfBirth
	};
}

function toCoach(coach: CoachRow): Coach | null {
	const person = toPerson(coach.person);
	if (!person) {
		return null;
	}

	return { person, photo: coach.photo, title: coach.title ?? '' };
}

function toPlayer(player: PlayerRow): Player | null {
	const person = toPerson(player.person);
	if (!person) {
		return null;
	}

	return {
		person,
		photo: player.photo,
		shirtNumber: player.shirtNumber,
		position: player.position,
		areaOfPitch: player.areaOfPitch,
		isCaptain: player.isCaptain,
		isViceCaptain: player.isViceCaptain,
		intro: player.intro
	};
}

/** A team needs a name, slug and age group to be shown or linked to. */
export function toTeamBase(row: TeamsDirectoryRow): TeamBase | null {
	if (!row.name || !row.slug || !row.ageGroup) {
		return null;
	}

	return {
		_id: row._id,
		name: row.name,
		slug: row.slug,
		ageGroup: row.ageGroup,
		gender: row.gender,
		order: row.order ?? defaultTeamOrder
	};
}

export function toTeam(row: TeamDetailRow): Team | null {
	const base = toTeamBase(row);
	if (!base) {
		return null;
	}

	return {
		...base,
		photo: row.photo,
		description: row.description,
		coachingStaff: filterPresent((row.coachingStaff ?? []).map(toCoach)),
		players: filterPresent((row.players ?? []).map(toPlayer)),
		fixturesUrl: row.fixturesUrl,
		matchday: row.matchday
	};
}

export function toHomepageNextMatchTeam(row: NextMatchTeamRow): HomepageNextMatchTeam | null {
	if (!row.slug || !row.displayName) {
		return null;
	}

	return { slug: row.slug, displayName: row.displayName };
}
