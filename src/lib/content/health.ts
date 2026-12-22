import { defineQuery } from 'next-sanity';
import logger from '@/lib/logger';
import { type Result, fail, ok } from '@/lib/result';
import { getSanityClient } from '@/sanity/lib/client';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type SanityHealthError = 'unreachable';

const requestTimeoutMs = 5_000;

const healthQuery = defineQuery(`count(*[_type == "siteSettings"])`);

/** Checks that a club's Sanity project answers, with the same client its pages use. */
export async function checkSanityHealth(tenant: Tenant): Promise<Result<void, SanityHealthError>> {
	const client = getSanityClient(tenant);

	try {
		await client.fetch(
			healthQuery,
			{},
			{ cache: 'no-store', signal: AbortSignal.timeout(requestTimeoutMs) }
		);
		return ok();
	} catch (error) {
		logger.error({ err: error, tenant: tenant.slug }, 'sanity health check failed');
		return fail('unreachable');
	}
}
