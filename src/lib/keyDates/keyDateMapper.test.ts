import { describe, expect, it } from 'vitest';
import { filterShownKeyDates, findNextKeyDate, toKeyDate } from './keyDateMapper';

const eventValue = {
	title: 'Big Draw',
	date: '2026-04-11',
	startsAt: '18:00',
	endsAt: '21:30',
	place: 'JT Gray Reserve',
	description: null,
	linkUrl: null,
	cancelled: false
};
// 10am on 28 December in Melbourne, still 27 December in UTC.
const nowValue = new Date('2026-12-27T23:00:00Z');

function toItem(date: string, cancelled = false) {
	return { title: date, date, cancelled };
}

describe('toKeyDate', () => {
	it('writes the times for people to read', () => {
		expect(toKeyDate(eventValue)).toMatchObject({
			time: '6:00pm to 9:30pm',
			place: 'JT Gray Reserve'
		});
	});

	it('leaves the time out when none is set', () => {
		expect(toKeyDate({ ...eventValue, startsAt: null, endsAt: null }).time).toBeUndefined();
	});
});

describe('filterShownKeyDates', () => {
	it('keeps a year of past dates and every upcoming one', () => {
		const items = ['2025-12-27', '2025-12-28', '2026-03-21', '2028-01-01'].map((date) =>
			toItem(date)
		);

		expect(filterShownKeyDates(items, nowValue).map((item) => item.date)).toEqual([
			'2025-12-28',
			'2026-03-21',
			'2028-01-01'
		]);
	});
});

describe('findNextKeyDate', () => {
	it('uses the Melbourne day and skips cancelled dates', () => {
		const items = [toItem('2026-12-27'), toItem('2026-12-28', true), toItem('2026-12-28')];

		expect(findNextKeyDate(items, nowValue)).toBe(items[2]);
	});

	it('finds nothing when every date has passed', () => {
		expect(findNextKeyDate([toItem('2026-11-12')], nowValue)).toBeNull();
	});
});
