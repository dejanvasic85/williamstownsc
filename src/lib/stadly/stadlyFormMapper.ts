import type { StadlyForm, StadlyFormKind } from '@/lib/stadly/stadlyFormSchema';

export const formAccentValues = ['primary', 'secondary', 'accent'] as const;
export type FormAccent = (typeof formAccentValues)[number];

export type FormGroup = {
	kind: StadlyFormKind;
	heading: string;
	forms: StadlyForm[];
};

const shownTeamCount = 4;
const groupingThreshold = 4;
const hashMultiplier = 31;

const kindHeadingValue: Record<StadlyFormKind, string> = {
	player: 'Players',
	coach: 'Coaches and volunteers',
	general: 'Other'
};

const kindFallbackValue: Record<StadlyFormKind, string> = {
	player: 'Player registration',
	coach: 'Coaches and volunteers',
	general: 'Registration'
};

const kindOrder: StadlyFormKind[] = ['player', 'coach', 'general'];

function hashText(text: string): number {
	let hash = 0;
	for (const character of text) {
		hash = (hash * hashMultiplier + character.charCodeAt(0)) >>> 0;
	}
	return hash;
}

/** A stable accent per form name, so a card keeps its colour across renders. */
export function toFormAccent(formName: string): FormAccent {
	return formAccentValues[hashText(formName) % formAccentValues.length];
}

/** Accents for a row of cards: each from its name, moved on one if it matches the card before. */
export function toFormAccents(forms: StadlyForm[]): FormAccent[] {
	return forms.reduce<FormAccent[]>((accents, form) => {
		const accent = toFormAccent(form.name);
		const previous = accents.at(-1);
		if (accent !== previous) {
			return [...accents, accent];
		}
		const nextIndex = (formAccentValues.indexOf(accent) + 1) % formAccentValues.length;
		return [...accents, formAccentValues[nextIndex]];
	}, []);
}

/** The first few team names, then a count of the rest. Falls back to the form kind. */
export function toTeamSummary(form: StadlyForm): string {
	const names = form.teams.map((team) => team.name).filter(Boolean);
	if (names.length === 0) {
		return kindFallbackValue[form.kind];
	}

	const shown = names.slice(0, shownTeamCount).join(', ');
	const hiddenCount = names.length - shownTeamCount;
	return hiddenCount > 0 ? `${shown} and ${hiddenCount} more` : shown;
}

/** One ungrouped list for a few forms, or groups by kind once there are more. */
export function groupForms(forms: StadlyForm[]): FormGroup[] | null {
	if (forms.length <= groupingThreshold) {
		return null;
	}

	return kindOrder
		.map((kind) => ({
			kind,
			heading: kindHeadingValue[kind],
			forms: forms.filter((form) => form.kind === kind)
		}))
		.filter((group) => group.forms.length > 0);
}
