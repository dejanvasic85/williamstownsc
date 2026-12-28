import { expect, it } from 'vitest';
import { stadlyEventsResponseSchema } from './stadlyEventSchema';

const eventValue = {
	title: 'Big Draw',
	date: '2026-04-11',
	startsAt: '18:00',
	endsAt: '21:30',
	place: null,
	description: null,
	linkUrl: null,
	cancelled: false
};

function accepts(changes: object): boolean {
	return stadlyEventsResponseSchema.safeParse({ events: [{ ...eventValue, ...changes }] }).success;
}

it('takes hours and minutes, or no time', () => {
	expect(accepts({})).toBe(true);
	expect(accepts({ startsAt: null, endsAt: null })).toBe(true);
});

it.each([{ startsAt: '18:00:00' }, { startsAt: '6pm' }, { linkUrl: 'javascript:alert(1)' }])(
	'refuses %o',
	(changes) => {
		expect(accepts(changes)).toBe(false);
	}
);
