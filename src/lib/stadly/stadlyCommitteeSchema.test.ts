import { expect, it } from 'vitest';
import { stadlyCommitteeResponseSchema } from './stadlyCommitteeSchema';

const memberValue = {
	id: 'member-1',
	name: 'Sam Example',
	title: 'President',
	photoUrl: 'https://www.stadly.com.au/api/public/website-photos/key'
};

function accepts(changes: object): boolean {
	return stadlyCommitteeResponseSchema.safeParse({ committee: [{ ...memberValue, ...changes }] })
		.success;
}

it('takes a photo link, or no photo', () => {
	expect(accepts({})).toBe(true);
	expect(accepts({ photoUrl: null })).toBe(true);
});

it.each([
	{ photoUrl: 'http://example.com/a.jpg' },
	{ photoUrl: 'javascript:alert(1)' },
	{ name: '' }
])('refuses %o', (changes) => {
	expect(accepts(changes)).toBe(false);
});
