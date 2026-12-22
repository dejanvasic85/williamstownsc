import { describe, expect, it } from 'vitest';
import { resolvePersonPhoto, splitPersonName } from '@/lib/transformers/personTransformer';

const rolePhoto = { alt: 'In club kit' };
const personPhoto = { alt: 'Portrait' };

describe('resolvePersonPhoto', () => {
	it('prefers the photo set for the role', () => {
		expect(resolvePersonPhoto(rolePhoto, personPhoto)).toBe(rolePhoto);
	});

	it.each([null, undefined])(
		'falls back to the person photo when the role photo is %s',
		(photo) => {
			expect(resolvePersonPhoto(photo, personPhoto)).toBe(personPhoto);
		}
	);
});

describe('splitPersonName', () => {
	it('treats a single name as the last name', () => {
		expect(splitPersonName('Pele')).toEqual({ firstName: '', lastName: 'Pele' });
	});

	it('keeps middle names with the first name', () => {
		expect(splitPersonName('Mary Jane Smith')).toEqual({
			firstName: 'Mary Jane',
			lastName: 'Smith'
		});
	});

	it('ignores spaces around the name', () => {
		expect(splitPersonName('  Kate Smith ')).toEqual({ firstName: 'Kate', lastName: 'Smith' });
	});
});
