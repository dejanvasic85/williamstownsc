import type { NextRequest } from 'next/server';
import { defineEnableDraftMode } from 'next-sanity/draft-mode';
import { type Result, fail, ok } from '@/lib/result';
import { getSanityPreviewClient } from '@/sanity/lib/previewClient';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type DraftPreviewError = 'not-configured';

/**
 * Turns on draft mode when the request carries a secret the club's Studio just made. next-sanity
 * checks the secret against the club's Sanity project, then throws a Next.js redirect to the page.
 */
export async function enableDraftPreview(
	tenant: Tenant,
	request: NextRequest
): Promise<Result<Response, DraftPreviewError>> {
	const client = getSanityPreviewClient(tenant);
	if (!client) {
		return fail('not-configured');
	}

	return ok(await defineEnableDraftMode({ client }).GET(request));
}
