import type { SanityClient } from 'next-sanity';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getSanityClient } from './client';
import { isDraftPreview } from './draftPreviewCookie';
import { getSanityPreviewClient } from './previewClient';

/**
 * Get the client for content shown on a page: drafts for an editor previewing this club,
 * published content for everyone else. Feeds, search and social posts use getSanityClient instead, so
 * they never see a draft.
 */
export async function getPageClient(tenant: Tenant): Promise<SanityClient> {
	const previewClient = (await isDraftPreview(tenant)) ? getSanityPreviewClient(tenant) : null;
	return previewClient ?? getSanityClient(tenant);
}
