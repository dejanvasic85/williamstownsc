import * as Sentry from '@sentry/nextjs';
import 'server-only';
import type { z } from 'zod';
import logger from '@/lib/logger';
import { type Result, fail, ok } from '@/lib/result';
import { type StadlyResource, buildStadlyCacheTag } from '@/lib/stadly/stadlyCacheService';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getOptionalTenantSecret } from '@/tenants/secrets/tenantSecrets';

const log = logger.child({ module: 'stadly-client' });

const apiUrl = 'https://www.stadly.com.au/api';
const requestTimeoutMs = 5000;

export type StadlyReadError = 'no-api-key' | 'refused' | 'unknown-shape' | 'unavailable';

export type StadlyRead<TSchema extends z.ZodType> = {
	tenant: Tenant;
	resource: StadlyResource;
	/** Where the list lives, when that is not the resource's own name. */
	path?: string;
	schema: TSchema;
	revalidateSeconds: number;
};

/** Reads one of the club's lists from Stadly. Logs every failure, so callers only choose a fallback. */
export async function readFromStadly<TSchema extends z.ZodType>({
	tenant,
	resource,
	path = resource,
	schema,
	revalidateSeconds
}: StadlyRead<TSchema>): Promise<Result<z.infer<TSchema>, StadlyReadError>> {
	const context = { tenant: tenant.slug, path };
	const apiKey = getOptionalTenantSecret('stadlyApiKey', tenant);
	if (!apiKey) {
		log.warn(context, 'no stadly API key set');
		return fail('no-api-key');
	}

	try {
		const response = await fetch(`${apiUrl}/${path}`, {
			headers: { authorization: `Bearer ${apiKey}` },
			signal: AbortSignal.timeout(requestTimeoutMs),
			next: { revalidate: revalidateSeconds, tags: [buildStadlyCacheTag(tenant, resource)] }
		});
		if (!response.ok) {
			log.error({ ...context, status: response.status }, 'stadly refused the request');
			return fail('refused');
		}

		const parsed = schema.safeParse(await response.json());
		if (!parsed.success) {
			log.error({ ...context, err: parsed.error }, 'stadly sent an unknown shape');
			return fail('unknown-shape');
		}

		return ok(parsed.data);
	} catch (error) {
		Sentry.captureException(error);
		log.error({ ...context, err: error }, 'failed to read from stadly');
		return fail('unavailable');
	}
}
