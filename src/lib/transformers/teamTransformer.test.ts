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

	it('keeps the squad details of a named player', () => {
		const [player] = teamRowValue.players;
		const team = toTeam({
			...teamRowValue,
			players: [
				{
					...player,
					person: { ...player.person, name: 'Alex Lee' },
					areaOfPitch: 'forward',
					isCaptain: true
				}
			]
		});

		expect(team?.players).toEqual([
			{
				person: { _id: 'p-2', name: 'Alex Lee', photo: undefined, dateOfBirth: undefined },
				photo: undefined,
				shirtNumber: 9,
				position: undefined,
				areaOfPitch: 'forward',
				isCaptain: true,
				isViceCaptain: undefined,
				intro: undefined
			}
		]);
	});

	it('gives empty lists when coaches and players are not set', () => {
		const team = toTeam({ ...teamRowValue, coachingStaff: undefined, players: undefined });

		expect(team).toMatchObject({ coachingStaff: [], players: [] });
	});

	it('gives a coach with no title an empty one', () => {
		const [coach] = teamRowValue.coachingStaff;
		const team = toTeam({ ...teamRowValue, coachingStaff: [{ ...coach, title: undefined }] });

		expect(team?.coachingStaff[0].title).toBe('');
	});

	it('returns null when the team has no age group', () => {
		expect(toTeam({ ...teamRowValue, ageGroup: undefined })).toBeNull();
	});
});

describe('toHomepageNextMatchTeam', () => {
	it('keeps the slug and display name', () => {
		expect(toHomepageNextMatchTeam({ slug: 'seniors', displayName: 'Senior Men' })).toEqual({
			slug: 'seniors',
			displayName: 'Senior Men'
		});
	});

	it('returns null when the display name is missing', () => {
		expect(toHomepageNextMatchTeam({ slug: 'seniors', displayName: undefined })).toBeNull();
	});
});
