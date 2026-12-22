import { draftMode } from 'next/headers';
import type { SanityClient } from 'next-sanity';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getSanityClient } from './client';
import { getSanityPreviewClient } from './previewClient';

/**
 * Get the client for content shown on a page: drafts for an editor in draft mode, published
 * content for everyone else. Feeds, search and social posts use getSanityClient instead, so
 * they never see a draft.
 */
export async function getPageClient(tenant: Tenant): Promise<SanityClient> {
	const { isEnabled } = await draftMode();
	const previewClient = isEnabled ? getSanityPreviewClient(tenant) : null;
	return previewClient ?? getSanityClient(tenant);
}
