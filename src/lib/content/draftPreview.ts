import { isRedirectError } from 'next/dist/client/components/redirect-error';
import type { NextRequest } from 'next/server';
import { defineEnableDraftMode } from 'next-sanity/draft-mode';
import { type Result, fail, ok } from '@/lib/result';
import { startClubPreview } from '@/sanity/lib/draftPreviewCookie';
import { getSanityPreviewClient } from '@/sanity/lib/previewClient';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export type DraftPreviewError = 'not-configured';

/**
 * Turns on draft mode for one club when the request carries a secret the club's Studio just made. next-sanity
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

	try {
		return ok(await defineEnableDraftMode({ client }).GET(request));
	} catch (error) {
		// Only the redirect means the secret was accepted. Any other error must not start a preview.
		if (isRedirectError(error)) {
			await startClubPreview(tenant);
		}
		throw error;
	}
}
