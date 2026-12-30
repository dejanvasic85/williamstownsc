import { expect, it } from 'vitest';
import { formatOrdinal } from './formatOrdinal';

it.each([
	[1, '1st'],
	[2, '2nd'],
	[3, '3rd'],
	[5, '5th'],
	[11, '11th'],
	[12, '12th'],
	[21, '21st']
])('writes %i as %s', (value, expected) => {
	expect(formatOrdinal(value)).toBe(expected);
});
