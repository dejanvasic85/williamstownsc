import { describe, expect, expectTypeOf, it } from 'vitest';
import { type Failure, type Result, fail, ok } from './result';

describe('Result builders', () => {
	it('wraps a value in a success', () => {
		expect(ok({ name: 'Williamstown' })).toEqual({ ok: true, value: { name: 'Williamstown' } });
	});

	it('builds a success with no value', () => {
		expect(ok()).toEqual({ ok: true, value: undefined });
	});

	it('keeps the literal failure code', () => {
		const result = fail('not-found');

		expect(result).toEqual({ ok: false, error: 'not-found' });
		expectTypeOf(result).toEqualTypeOf<Failure<'not-found'>>();
	});

	it('narrows to the value or the declared codes', () => {
		function read(result: Result<number, 'too-low' | 'too-high'>) {
			if (result.ok) {
				return result.value;
			}
			expectTypeOf(result.error).toEqualTypeOf<'too-low' | 'too-high'>();
			return result.error;
		}

		expect(read(ok(1))).toBe(1);
		expect(read(fail('too-low'))).toBe('too-low');
	});
});
