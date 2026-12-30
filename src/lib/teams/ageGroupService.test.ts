import { expect, it } from 'vitest';
import { isJuniorAgeGroup, mayShowPlayers, mustHidePlayers } from './ageGroupService';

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

it.each([
	['Under 6', true],
	['Under 14', true],
	['Under 15', false],
	['Under 16', false],
	['Seniors', false],
	[null, false]
])('%s: must hide players %s', (ageGroup, hidesPlayers) => {
	expect(mustHidePlayers(ageGroup)).toBe(hidesPlayers);
});
