import { expect, it } from 'vitest';
import { isJuniorAgeGroup, mayShowPlayers } from './ageGroupService';

it.each([
	['Under 6', true, false],
	['Under 15', true, false],
	['Under 16', true, true],
	['Under 18', true, true],
	['Under 21', false, true],
	['Seniors', false, true],
	['Over 35s', false, true],
	[null, false, false]
])('%s: junior %s, may show players %s', (ageGroup, isJunior, showsPlayers) => {
	expect(isJuniorAgeGroup(ageGroup)).toBe(isJunior);
	expect(mayShowPlayers(ageGroup)).toBe(showsPlayers);
});
