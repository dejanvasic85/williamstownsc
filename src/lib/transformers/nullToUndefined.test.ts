import { describe, expect, it } from 'vitest';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';

describe('nullToUndefined', () => {
	it('turns a top-level null into undefined', () => {
		expect(nullToUndefined<string | null>(null)).toBeUndefined();
	});

	it('turns nested nulls into undefined and keeps other values', () => {
		const input = {
			title: 'Seniors',
			order: 0,
			active: false,
			photo: { alt: null, asset: { url: 'https://cdn.sanity.io/a.png' } },
			tags: ['a', null]
		};

		expect(nullToUndefined(input)).toEqual({
			title: 'Seniors',
			order: 0,
			active: false,
			photo: { alt: undefined, asset: { url: 'https://cdn.sanity.io/a.png' } },
			tags: ['a', undefined]
		});
	});

	it('maps every item of an array of objects', () => {
		expect(nullToUndefined([{ name: null }, { name: 'Kate' }])).toEqual([
			{ name: undefined },
			{ name: 'Kate' }
		]);
	});
});
