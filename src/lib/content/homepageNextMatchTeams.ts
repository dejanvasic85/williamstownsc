import * as Sentry from '@sentry/nextjs';
import { defineQuery } from 'next-sanity';
import logger from '@/lib/logger';
import { filterPresent } from '@/lib/transformers/listTransformer';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import {
	type HomepageNextMatchTeam,
	toHomepageNextMatchTeam
} from '@/lib/transformers/teamTransformer';
import { getSanityClient } from '@/sanity/lib/client';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const log = logger.child({ module: 'homepage-next-match-teams' });
const maxHomepageNextMatchTeams = 2;

export const homepageNextMatchTeamsQuery = defineQuery(`
  *[_type == "team" && showNextMatchOnHomepage == true] {
    "slug": slug.current,
    "displayName": select(homepageDisplayName != null && homepageDisplayName != "" => homepageDisplayName, name),
    "sortOrder": coalesce(homepageNextMatchOrder, order)
  } | order(sortOrder asc) [0...${maxHomepageNextMatchTeams}] {
    slug,
    displayName
  }
`);

export type { HomepageNextMatchTeam };

/** Teams for the homepage next-match countdown. Capped at 2 in the query, so callers don't. */
export async function getHomepageNextMatchTeams(tenant: Tenant): Promise<HomepageNextMatchTeam[]> {
	try {
		const rows = nullToUndefined(
			await getSanityClient(tenant).fetch(
				homepageNextMatchTeamsQuery,
				{},
				{ next: { tags: [buildTenantCacheTag(tenant, 'team')] } }
			)
		);
		return filterPresent(rows.map(toHomepageNextMatchTeam));
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'error fetching homepage next-match teams');
		return [];
	}
}
