import * as Sentry from '@sentry/nextjs';
import { defineQuery } from 'next-sanity';
import logger from '@/lib/logger';
import { filterPresent } from '@/lib/transformers/listTransformer';
import { type NullToUndefined, nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getPageClient } from '@/sanity/lib/pageClient';
import type { HomepageTeamsQueryResult } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const log = logger.child({ module: 'homepage-teams' });

const homepageTeamsQuery = defineQuery(`
  *[_type == "team" && showOnHomepage == true] | order(order asc) {
    _id,
    name,
    "slug": slug.current,
    photo {
      asset-> {
        _ref,
        url
      },
      alt
    },
    description
  }
`);

type HomepageTeamRow = NullToUndefined<HomepageTeamsQueryResult[number]>;

export type HomepageTeam = Omit<HomepageTeamRow, 'name' | 'slug'> & {
	name: string;
	slug: string;
};

function toHomepageTeam(row: HomepageTeamRow): HomepageTeam | null {
	if (!row.name || !row.slug) {
		return null;
	}

	return { ...row, name: row.name, slug: row.slug };
}

/** Teams shown in the homepage football section. Returns an empty list on failure. */
export async function getHomepageTeams(tenant: Tenant): Promise<HomepageTeam[]> {
	try {
		const client = await getPageClient(tenant);
		const rows = nullToUndefined(
			await client.fetch(
				homepageTeamsQuery,
				{},
				{ next: { tags: [buildTenantCacheTag(tenant, 'team')] } }
			)
		);
		return filterPresent(rows.map(toHomepageTeam));
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'error fetching homepage teams');
		return [];
	}
}
