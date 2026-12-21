import { describe, expect, it } from 'vitest';
import {
	toHomepageNextMatchTeam,
	toPerson,
	toTeam,
	toTeamBase
} from '@/lib/transformers/teamTransformer';

const teamRowValue = {
	_id: 'team-1',
	name: 'Seniors',
	slug: 'seniors',
	ageGroup: 'seniors' as const,
	gender: 'male' as const,
	order: undefined,
	photo: undefined,
	description: undefined,
	fixturesUrl: undefined,
	matchday: undefined,
	coachingStaff: [
		{
			person: { _id: 'p-1', name: 'Kate Smith', photo: undefined, dateOfBirth: undefined },
			photo: undefined,
			title: 'Head Coach' as const
		},
		{ person: undefined, photo: undefined, title: 'Physio' as const }
	],
	players: [
		{
			person: { _id: 'p-2', name: undefined, photo: undefined, dateOfBirth: undefined },
			photo: undefined,
			shirtNumber: 9,
			position: undefined,
			areaOfPitch: undefined,
			isCaptain: undefined,
			isViceCaptain: undefined,
			intro: undefined
		}
	]
};

describe('toPerson', () => {
	it('returns null when the person has no name', () => {
		expect(toPerson({ _id: 'p-1' })).toBeNull();
		expect(toPerson(undefined)).toBeNull();
	});
});

describe('toTeamBase', () => {
	it('defaults a missing order to 0', () => {
		expect(toTeamBase(teamRowValue)?.order).toBe(0);
	});

	it('returns null when the slug is missing', () => {
		expect(toTeamBase({ ...teamRowValue, slug: undefined })).toBeNull();
	});
});

describe('toTeam', () => {
	it('drops coaches and players without a named person', () => {
		const team = toTeam(teamRowValue);

		expect(team?.coachingStaff).toEqual([
			{
				person: { _id: 'p-1', name: 'Kate Smith', photo: undefined, dateOfBirth: undefined },
				photo: undefined,
				title: 'Head Coach'
			}
		]);
		expect(team?.players).toEqual([]);
	});
});

describe('toHomepageNextMatchTeam', () => {
	it('returns null when the display name is missing', () => {
		expect(toHomepageNextMatchTeam({ slug: 'seniors', displayName: undefined })).toBeNull();
	});
});
