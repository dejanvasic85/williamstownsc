import * as Sentry from '@sentry/nextjs';
import logger from '@/lib/logger';
import { type Result, fail, ok } from '@/lib/result';

const log = logger.child({ module: 'meta-api' });

const metaApiBaseUrl = 'https://graph.facebook.com/v22.0';

type MetaErrorBody = { error?: { message?: string } };

export type MetaApiError = 'meta-rejected' | 'meta-unreachable';

async function readErrorMessage(response: Response): Promise<string> {
	try {
		const body = (await response.json()) as MetaErrorBody;
		return body.error?.message || response.statusText;
	} catch {
		// Not JSON, such as an HTML error page.
		return response.statusText;
	}
}

async function callMetaApi<T>(
	endpoint: string,
	accessToken: string,
	options: RequestInit
): Promise<Result<T, MetaApiError>> {
	try {
		const response = await fetch(`${metaApiBaseUrl}${endpoint}`, {
			...options,
			headers: { Authorization: `Bearer ${accessToken}` }
		});

		if (!response.ok) {
			const reason = await readErrorMessage(response);
			log.error({ endpoint, status: response.status, reason }, 'Meta API rejected the request');
			return fail('meta-rejected');
		}

		return ok(await response.json());
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error, endpoint }, 'failed to call the Meta API');
		return fail('meta-unreachable');
	}
}

export function getFromMeta<T>(
	endpoint: string,
	accessToken: string
): Promise<Result<T, MetaApiError>> {
	return callMetaApi<T>(endpoint, accessToken, { method: 'GET' });
}

/** Posts the fields as a form. `fetch` sets the content type from `URLSearchParams`. */
export function postToMeta<T>(
	endpoint: string,
	accessToken: string,
	fields: Record<string, string>
): Promise<Result<T, MetaApiError>> {
	return callMetaApi<T>(endpoint, accessToken, {
		method: 'POST',
		body: new URLSearchParams(fields)
	});
}
