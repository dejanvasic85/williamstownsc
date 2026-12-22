import { cache } from 'react';
import * as Sentry from '@sentry/nextjs';
import { defineQuery } from 'next-sanity';
import logger from '@/lib/logger';
import { nullToUndefined } from '@/lib/transformers/nullToUndefined';
import { toTeam } from '@/lib/transformers/teamTransformer';
import { getPageClient } from '@/sanity/lib/pageClient';
import { buildTenantCacheTag } from '@/tenants/cacheTagService';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import type { Team } from '@/types/team';

const log = logger.child({ module: 'team-detail' });

const teamDetailQuery = defineQuery(`
  *[_type == "team" && slug.current == $slug][0] {
    _id,
    name,
    "slug": slug.current,
    photo {
      asset-> {
        _ref,
        url
      },
      alt,
      crop,
      hotspot
    },
    gender,
    ageGroup,
    order,
    fixturesUrl,
    matchday,
    description,
    coachingStaff[] {
      photo {
        asset-> { _ref, url },
        alt,
        crop,
        hotspot
      },
      person-> {
        _id,
        name,
        photo {
          asset-> {
            _ref,
            url
          },
          alt,
          crop,
          hotspot
        },
        dateOfBirth
      },
      title
    },
    players[] {
      photo {
        asset-> { _ref, url },
        alt,
        crop,
        hotspot
      },
      person-> {
        _id,
        name,
        photo {
          asset-> {
            _ref,
            url
          },
          alt,
          crop,
          hotspot
        },
        dateOfBirth
      },
      shirtNumber,
      position,
      areaOfPitch,
      isCaptain,
      isViceCaptain,
      intro
    }
  }
`);

export async function getTeamBySlug(tenant: Tenant, slug: string): Promise<Team | null> {
	try {
		const client = await getPageClient(tenant);
		const row = nullToUndefined(
			await client.fetch(
				teamDetailQuery,
				{ slug },
				{ next: { tags: [buildTenantCacheTag(tenant, 'team')] } }
			)
		);
		return row ? toTeam(row) : null;
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error, slug }, 'error fetching team');
		return null;
	}
}

const teamLeagueIdQuery = defineQuery(`
  *[_type == "team" && slug.current == $slug][0].matchday.leagueId
`);

/** Throws rather than returning null on failure: a Sanity outage must not read as "no leagueId"
 * and silently fall back to a matchday-backed team's stale local JSON. */
export const getTeamLeagueId = cache(async function getTeamLeagueId(
	tenant: Tenant,
	slug: string
): Promise<string | null> {
	const client = await getPageClient(tenant);
	const leagueId = nullToUndefined(
		await client.fetch(
			teamLeagueIdQuery,
			{ slug },
			{ next: { tags: [buildTenantCacheTag(tenant, 'team')] } }
		)
	);
	return leagueId ?? null;
});
