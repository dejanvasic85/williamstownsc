const ordinalRules = new Intl.PluralRules('en-AU', { type: 'ordinal' });

const ordinalSuffixValue: Record<Intl.LDMLPluralRule, string> = {
	zero: 'th',
	one: 'st',
	two: 'nd',
	few: 'rd',
	many: 'th',
	other: 'th'
};

export function formatOrdinal(value: number): string {
	return `${value}${ordinalSuffixValue[ordinalRules.select(value)]}`;
}
