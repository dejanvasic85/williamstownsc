import { describe, expect, it } from 'vitest';
import { filterPresent } from '@/lib/transformers/listTransformer';

describe('filterPresent', () => {
	it('drops nulls and keeps the order', () => {
		expect(filterPresent(['a', null, 'b', null])).toEqual(['a', 'b']);
	});

	it('keeps other falsy values', () => {
		expect(filterPresent([0, null, '', false])).toEqual([0, '', false]);
	});
});
