import { describe, expect, it } from 'vitest';
import { atClub, withClubSuffix } from '@/lib/metadata/clubText';

describe('withClubSuffix', () => {
	it('adds the club name when there is one', () => {
		expect(withClubSuffix('Seniors', 'Williamstown SC')).toBe('Seniors | Williamstown SC');
	});

	it('keeps the title alone when there is no club name', () => {
		expect(withClubSuffix('Seniors', undefined)).toBe('Seniors');
	});
});

describe('atClub', () => {
	it('returns an empty string when there is no club name', () => {
		expect(atClub(undefined)).toBe('');
		expect(atClub('Williamstown SC')).toBe(' at Williamstown SC');
	});
});
