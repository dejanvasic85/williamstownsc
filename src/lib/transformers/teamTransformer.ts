import type { NullToUndefined } from '@/lib/transformers/nullToUndefined';
import type { HomepageNextMatchTeamsQueryResult } from '@/sanity/sanity.types';

type NextMatchTeamRow = NullToUndefined<HomepageNextMatchTeamsQueryResult[number]>;

export type HomepageNextMatchTeam = {
	slug: string;
	displayName: string;
};

export function toHomepageNextMatchTeam(row: NextMatchTeamRow): HomepageNextMatchTeam | null {
	if (!row.slug || !row.displayName) {
		return null;
	}

	return { slug: row.slug, displayName: row.displayName };
}
