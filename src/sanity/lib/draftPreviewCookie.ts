import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies, draftMode } from 'next/headers';
import 'server-only';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getOptionalTenantSecret } from '@/tenants/secrets/tenantSecrets';

const draftModeCookieName = '__prerender_bypass';
const clubPreviewCookieName = 'club_draft_preview';

/**
 * Next.js uses one draft mode cookie for every club, so a second cookie names the club. It is
 * signed with the club's own viewer token, and covers the draft mode cookie so both end together.
 */
async function signClubPreview(tenant: Tenant): Promise<string | null> {
	const token = getOptionalTenantSecret('sanityViewerToken', tenant);
	const draftModeId = (await cookies()).get(draftModeCookieName)?.value;
	if (!token || !draftModeId) {
		return null;
	}

	return createHmac('sha256', token)
		.update(`draft-preview:${tenant.slug}:${draftModeId}`)
		.digest('hex');
}

function isSameSignature(actual: string, expected: string): boolean {
	const actualBytes = Buffer.from(actual);
	const expectedBytes = Buffer.from(expected);
	return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

/** Whether this visitor is an editor previewing this club's drafts. */
export async function isDraftPreview(tenant: Tenant): Promise<boolean> {
	// Reading a cookie stops a page being cached, so check draft mode first.
	if (!(await draftMode()).isEnabled) {
		return false;
	}

	const actual = (await cookies()).get(clubPreviewCookieName)?.value;
	const expected = await signClubPreview(tenant);
	return Boolean(actual && expected && isSameSignature(actual, expected));
}

/** Ties the preview to a club. Call only after draft mode is on and the Studio's secret is checked. */
export async function startClubPreview(tenant: Tenant): Promise<void> {
	const signature = await signClubPreview(tenant);
	if (!signature) {
		throw new Error(`Cannot start a draft preview for ${tenant.slug}`);
	}

	(await cookies()).set(clubPreviewCookieName, signature, {
		httpOnly: true,
		path: '/',
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production'
	});
}

export async function endDraftPreview(): Promise<void> {
	(await draftMode()).disable();
	(await cookies()).delete(clubPreviewCookieName);
}
