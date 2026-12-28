import { expect, it } from 'vitest';
import { toClosureNotices } from './closureNoticeMapper';

// 10:30am on Saturday 4 July 2026 in Melbourne.
// 10:30am on Saturday 4 July 2026 in Melbourne.
const now = new Date('2026-07-04T00:30:00Z');
const closureValue = {
	id: 'gcl_1',
	ground: 'JT Gray Reserve',
	pitches: [],
	startsOn: '2026-07-04',
	endsOn: '2026-07-04',
	reason: 'Waterlogged'
};

function toMessages(changes: object, at = now): string[] {
	return toClosureNotices([{ ...closureValue, ...changes }], at).map(({ message }) => message);
}

it.each([
	[{}, 'JT Gray Reserve closed Sat 4 Jul: Waterlogged'],
	[
		{ startsOn: '2026-07-01', endsOn: '2026-07-13' },
		'JT Gray Reserve closed until Mon 13 Jul: Waterlogged'
	],
	[
		{ startsOn: '2026-07-06', endsOn: '2026-07-08' },
		'JT Gray Reserve closed Mon 6 Jul to Wed 8 Jul: Waterlogged'
	],
	[
		{ pitches: ['Pitch 1', 'Pitch 2'] },
		'JT Gray Reserve (Pitch 1, Pitch 2) closed Sat 4 Jul: Waterlogged'
	]
])('words %o', (changes, message) => {
	expect(toMessages(changes)).toEqual([message]);
});

it('is an alert once it has started, and a warning before', () => {
	const upcoming = { ...closureValue, id: 'gcl_2', startsOn: '2026-07-05', endsOn: '2026-07-05' };

	expect(toClosureNotices([closureValue, upcoming], now).map(({ type }) => type)).toEqual([
		'alert',
		'warning'
	]);
});

it('goes up a week before and comes down after the last day', () => {
	expect(toMessages({ startsOn: '2026-07-11', endsOn: '2026-07-11' })).toHaveLength(1);
	expect(toMessages({ startsOn: '2026-07-12', endsOn: '2026-07-12' })).toEqual([]);
	expect(toMessages({ startsOn: '2026-07-01', endsOn: '2026-07-03' })).toEqual([]);
});

it('uses the day in Melbourne, not UTC', () => {
	const justAfterMidnight = new Date('2026-07-04T14:30:00Z');

	expect(toMessages({}, justAfterMidnight)).toEqual([]);
});

it('gets a new id when the details change, so a dismissed notice comes back', () => {
	const [before] = toClosureNotices([closureValue], now);
	const [after] = toClosureNotices([{ ...closureValue, endsOn: '2026-07-06' }], now);

	expect(after.id).not.toBe(before.id);
});
