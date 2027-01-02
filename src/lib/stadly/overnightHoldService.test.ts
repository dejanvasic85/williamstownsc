import { expect, it } from 'vitest';
import { getOvernightHold } from './overnightHoldService';

const hourSeconds = 60 * 60;

it.each([
	['just before midnight', '2027-01-01T23:59:59+11:00'],
	['at 7 AM', '2027-01-02T07:00:00+11:00'],
	['in the afternoon', '2027-01-02T15:00:00+11:00'],
	['at 7 AM after daylight saving starts', '2027-10-03T07:00:00+11:00'],
	['at 7 AM after daylight saving ends', '2027-04-04T07:00:00+10:00']
])('has no hold %s', (_, now) => {
	expect(getOvernightHold(new Date(now))).toBeNull();
});

it.each([
	['at midnight', '2027-01-02T00:00:00+11:00', 7 * hourSeconds],
	['at 6:50 AM', '2027-01-02T06:50:00+11:00', 600],
	['in the last half second', '2027-01-02T06:59:59.500+11:00', 1],
	['in winter', '2027-07-01T00:00:00+10:00', 7 * hourSeconds],
	['on the short night daylight saving starts', '2027-10-03T00:00:00+10:00', 6 * hourSeconds],
	['on the long night daylight saving ends', '2027-04-04T00:00:00+11:00', 8 * hourSeconds],
	['after the clock goes back', '2027-04-04T02:30:00+10:00', 4.5 * hourSeconds]
])('holds pages until 7 AM %s', (_, now, pageSeconds) => {
	expect(getOvernightHold(new Date(now))?.pageSeconds).toBe(pageSeconds);
});

it('keeps the list limit the same all night', () => {
	const midnight = getOvernightHold(new Date('2027-01-02T00:00:00+11:00'));
	const morning = getOvernightHold(new Date('2027-01-02T06:59:00+11:00'));

	expect(midnight?.listSeconds).toBe(8 * hourSeconds);
	expect(morning?.listSeconds).toBe(8 * hourSeconds);
});
