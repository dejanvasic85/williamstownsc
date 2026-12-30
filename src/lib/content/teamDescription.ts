import * as Sentry from '@sentry/nextjs';
import { defineQuery } from 'next-sanity';
import logger from '@/lib/logger';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { getPageClient } from '@/sanity/lib/pageClient';
import type { TeamDescriptionQueryResult } from '@/sanity/sanity.types';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

const log = logger.child({ module: 'team-description' });

const teamDescriptionQuery = defineQuery(`
  *[_type == "team" && defined(description) && (slug.current == $slug || name == $name)][0].description
`);

export type TeamDescription = NonNullable<TeamDescriptionQueryResult>;
type DescribedTeam = { slug: string; name: string };

/** The club's own words about a team, the one part of a team page still in Sanity. */
export async function getTeamDescription(
	tenant: Tenant,
	{ slug, name }: DescribedTeam
): Promise<TeamDescription | undefined> {
	try {
		const client = await getPageClient(tenant);
		return nullToUndefined(
			await client.fetch(
				teamDescriptionQuery,
				{ slug, name },
				{ next: { tags: [buildTenantCacheTag(tenant, 'team')] } }
			)
		);
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error, slug }, 'error fetching team description');
		return undefined;
	}
}
