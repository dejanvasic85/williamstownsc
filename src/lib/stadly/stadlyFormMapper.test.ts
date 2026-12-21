import { describe, expect, it } from 'vitest';
import {
	formAccentValues,
	groupForms,
	toFormAccent,
	toFormAccents,
	toTeamSummary
} from '@/lib/stadly/stadlyFormMapper';
import type { StadlyForm } from '@/lib/stadly/stadlyFormSchema';

function buildForm(overrides: Partial<StadlyForm> = {}): StadlyForm {
	return {
		name: 'Junior Players',
		kind: 'player',
		teams: [],
		url: 'https://www.stadly.com.au/williamstown/forms/juniors',
		...overrides
	};
}

function buildTeams(count: number): StadlyForm['teams'] {
	return Array.from({ length: count }, (_, index) => ({ name: `U${index + 6}` }));
}

describe('toTeamSummary', () => {
	it('lists up to four teams', () => {
		expect(toTeamSummary(buildForm({ teams: buildTeams(3) }))).toBe('U6, U7, U8');
	});

	it('adds a count of the teams past four', () => {
		expect(toTeamSummary(buildForm({ teams: buildTeams(18) }))).toBe('U6, U7, U8, U9 and 14 more');
	});

	it('falls back to the kind when a form has no teams', () => {
		expect(toTeamSummary(buildForm({ kind: 'coach' }))).toBe('Coaches and volunteers');
	});
});

describe('toFormAccent', () => {
	it('gives the same accent for the same name', () => {
		expect(toFormAccent('Summer futsal')).toBe(toFormAccent('Summer futsal'));
	});

	it('always picks from the palette', () => {
		expect(formAccentValues).toContain(toFormAccent('Women’s Community'));
	});
});

describe('toFormAccents', () => {
	it('never gives two cards in a row the same accent', () => {
		const forms = ['2027 Junior Players', "Women's Community", 'Coaches and managers 2027'].map(
			(name) => buildForm({ name })
		);

		const accents = toFormAccents(forms);

		expect(accents[0]).not.toBe(accents[1]);
		expect(accents[1]).not.toBe(accents[2]);
	});
});

describe('groupForms', () => {
	it('does not group four forms or fewer', () => {
		expect(groupForms([buildForm(), buildForm({ kind: 'coach' })])).toBeNull();
	});

	it('groups more than four forms by kind, in a fixed order, skipping empty kinds', () => {
		const forms = [
			buildForm({ name: 'Volunteers', kind: 'coach' }),
			buildForm({ name: 'A' }),
			buildForm({ name: 'B' }),
			buildForm({ name: 'C' }),
			buildForm({ name: 'Coaches', kind: 'coach' })
		];

		const groups = groupForms(forms);

		expect(groups?.map((group) => group.heading)).toEqual(['Players', 'Coaches and volunteers']);
		expect(groups?.[1].forms.map((form) => form.name)).toEqual(['Volunteers', 'Coaches']);
	});
});
