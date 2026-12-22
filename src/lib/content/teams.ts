import * as Sentry from '@sentry/nextjs';
import { defineQuery } from 'next-sanity';
import logger from '@/lib/logger';
import { filterPresent } from '@/lib/transformers/listTransformer';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { toTeamBase } from '@/lib/transformers/teamTransformer';
import { getSanityClient } from '@/sanity/lib/client';
import { getPageClient } from '@/sanity/lib/pageClient';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import type { TeamBase } from '@/types/team';

const log = logger.child({ module: 'teams-content' });

const teamsDirectoryQuery = defineQuery(`
  *[_type == "team"] | order(ageGroup asc, order asc) {
    _id,
    name,
    "slug": slug.current,
    ageGroup,
    gender,
    order
  }
`);

/** The team directory. Returns an empty list on failure so the page still renders. */
export async function getTeamsDirectory(tenant: Tenant): Promise<TeamBase[]> {
	try {
		const client = await getPageClient(tenant);
		const rows = nullToUndefined(
			await client.fetch(
				teamsDirectoryQuery,
				{},
				{ next: { tags: [buildTenantCacheTag(tenant, 'team')] } }
			)
		);
		return filterPresent(rows.map(toTeamBase));
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'error fetching teams');
		return [];
	}
}

const allTeamsQuery = defineQuery(`
	*[_type == "team" && defined(slug.current) && defined(name) && defined(ageGroup)] {
		"slug": slug.current
	}
`);

export async function getAllTeamsForSitemap(tenant: Tenant) {
	const teams = nullToUndefined(
		await getSanityClient(tenant).fetch(
			allTeamsQuery,
			{},
			{ next: { tags: [buildTenantCacheTag(tenant, 'team')] } }
		)
	);

	return teams
		.filter((team) => team.slug)
		.map((team) => ({
			slug: team.slug
		}));
}
