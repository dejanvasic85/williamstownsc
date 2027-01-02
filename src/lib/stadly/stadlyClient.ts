import * as Sentry from '@sentry/nextjs';
import 'server-only';
import type { z } from 'zod';
import logger from '@/lib/logger';
import { limitPageTimer } from '@/lib/pageTimerService';
import { type Result, fail, ok } from '@/lib/result';
import { getOvernightHold } from '@/lib/stadly/overnightHoldService';
import { type StadlyResource, buildStadlyCacheTag } from '@/lib/stadly/stadlyCacheService';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getOptionalTenantSecret } from '@/tenants/secrets/tenantSecrets';

const log = logger.child({ module: 'stadly-client' });

const apiUrl = 'https://www.stadly.com.au/api';
const requestTimeoutMs = 5000;
// Stadly says when a list changes, so this only covers a lost message.
const listSeconds = 60 * 60;
const retrySeconds = 5 * 60;

export type StadlyReadError = 'no-api-key' | 'refused' | 'unknown-shape' | 'unavailable';

export type StadlyRead<TSchema extends z.ZodType> = {
	tenant: Tenant;
	resource: StadlyResource;
	/** Where the list lives, when that is not the resource's own name. */
	path?: string;
	schema: TSchema;
	/** A shorter daytime timer, for a list Stadly does not send every change for. */
	revalidateSeconds?: number;
};

type StadlyRequest<TSchema extends z.ZodType> = StadlyRead<TSchema> & {
	apiKey: string;
	revalidateSeconds: number;
};

/** Null for a body that is not JSON, so the schema rejects it. */
async function readJson(response: Response): Promise<unknown> {
	try {
		return await response.json();
	} catch {
		return null;
	}
}

async function fetchList<TSchema extends z.ZodType>({
	tenant,
	resource,
	path = resource,
	schema,
	revalidateSeconds,
	apiKey
}: StadlyRequest<TSchema>): Promise<Result<z.infer<TSchema>, StadlyReadError>> {
	const context = { tenant: tenant.slug, path };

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

		const parsed = schema.safeParse(await readJson(response));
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

/** Reads one of the club's lists from Stadly. Logs every failure, so callers only choose a fallback. */
export async function readFromStadly<TSchema extends z.ZodType>(
	read: StadlyRead<TSchema>
): Promise<Result<z.infer<TSchema>, StadlyReadError>> {
	const { tenant, resource, path = resource, revalidateSeconds = listSeconds } = read;
	const apiKey = getOptionalTenantSecret('stadlyApiKey', tenant);
	if (!apiKey) {
		log.warn({ tenant: tenant.slug, path }, 'no stadly API key set');
		return fail('no-api-key');
	}

	const hold = getOvernightHold(new Date());
	const result = await fetchList({
		...read,
		apiKey,
		revalidateSeconds: hold?.listSeconds ?? revalidateSeconds
	});

	if (!result.ok) {
		await limitPageTimer(retrySeconds);
		// Next.js saves every 200, even a bad one. A shorter timer makes it replace an old bad reply.
		return result.error === 'unknown-shape'
			? fetchList({ ...read, apiKey, revalidateSeconds: retrySeconds })
			: result;
	}

	if (hold) {
		await limitPageTimer(hold.pageSeconds);
	}
	return result;
}
