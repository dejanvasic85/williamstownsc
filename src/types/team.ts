import type {
	SanityImageCrop,
	SanityImageHotspot,
	TeamDetailQueryResult
} from '@/sanity/sanity.types';

/** Portable Text as Sanity typegen describes a team's description and a player's intro. */
export type RichText = NonNullable<NonNullable<TeamDetailQueryResult>['description']>;

export type TeamBase = {
	_id: string;
	name: string;
	slug: string;
	ageGroup: AgeGroup;
	gender?: 'male' | 'female' | 'mixed';
	order: number;
};

export type AgeGroup =
	| 'seniors'
	| 'reserves'
	| 'masters'
	| 'over45'
	| 'metros'
	| '6'
	| '7'
	| '8'
	| '9'
	| '10'
	| '11'
	| '12'
	| '13'
	| '14'
	| '15'
	| '16'
	| '17'
	| '18';

export type TabCategory =
	'seniors' | 'reserves' | 'juniorBoys' | 'juniorGirls' | 'masters' | 'metros';

export type PersonPhoto = {
	asset?: {
		url?: string;
	};
	alt?: string;
	crop?: SanityImageCrop;
	hotspot?: SanityImageHotspot;
};

export interface Person {
	_id: string;
	name: string;
	photo?: PersonPhoto;
	dateOfBirth?: string;
}

export interface Coach {
	person: Person;
	photo?: PersonPhoto;
	title: string;
}

export interface Player {
	person: Person;
	photo?: PersonPhoto;
	shirtNumber?: number;
	position?: string;
	areaOfPitch?: 'goalkeeper' | 'defender' | 'midfielder' | 'forward';
	isCaptain?: boolean;
	isViceCaptain?: boolean;
	intro?: RichText;
}

export interface Team {
	_id: string;
	name: string;
	slug: string;
	photo?: PersonPhoto;
	gender?: 'male' | 'female' | 'mixed';
	ageGroup: AgeGroup;
	order: number;
	description?: RichText;
	coachingStaff: Coach[];
	players?: Player[];
	fixturesUrl?: string;
	matchday?: {
		leagueId?: string;
	};
}

export type TeamsByTab<T extends TeamBase = Team> = {
	seniors: T[];
	reserves: T[];
	juniorBoys: T[];
	juniorGirls: T[];
	masters: T[];
	metros: T[];
};
