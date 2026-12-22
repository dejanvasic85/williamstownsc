import { type SanityClient, createClient } from 'next-sanity';
import 'server-only';
import { getSanityConfig } from '@/lib/config';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getOptionalTenantSecret } from '@/tenants/secrets/tenantSecrets';

const sanityPreviewClientByTenantValue = new Map<string, SanityClient>();

/**
 * Get a client that reads a club's drafts, or null when the club has no viewer token.
 * Server only: the token must never reach the browser.
 */
export function getSanityPreviewClient(tenant: Tenant): SanityClient | null {
	const cached = sanityPreviewClientByTenantValue.get(tenant.slug);
	if (cached) {
		return cached;
	}

	const token = getOptionalTenantSecret('sanityViewerToken', tenant);
	if (!token) {
		return null;
	}

	const { apiVersion } = getSanityConfig();
	const tenantPreviewClient = createClient({
		projectId: tenant.sanity.projectId,
		dataset: tenant.sanity.dataset,
		apiVersion,
		useCdn: false, // The CDN does not serve drafts
		token,
		perspective: 'drafts'
	});

	sanityPreviewClientByTenantValue.set(tenant.slug, tenantPreviewClient);
	return tenantPreviewClient;
}
