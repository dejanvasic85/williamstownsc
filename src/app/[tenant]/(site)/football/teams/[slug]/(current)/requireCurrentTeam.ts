import { redirect } from 'next/navigation';
import { type CurrentTeam, getCurrentTeam } from '@/lib/teams/currentTeamService';
import { findMovedTeamHref } from '@/lib/teams/pastSeasonService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

/** The team at this address. Sends an address from an earlier season to where that team is now.
 * The redirect is temporary, because a later season can use the same name again.
 * Throws when Stadly is down, so Next.js keeps the last good page. */
export async function requireCurrentTeam(tenant: Tenant, slug: string): Promise<CurrentTeam> {
	const current = await getCurrentTeam(tenant, slug);
	if (current.ok) {
		return current.value;
	}
	if (current.error !== 'not-found') {
		throw new Error(`Failed to load the team from Stadly: ${current.error}`);
	}

	const moved = await findMovedTeamHref(tenant, slug);
	if (!moved.ok) {
		throw new Error(`Failed to load past teams from Stadly: ${moved.error}`);
	}
	redirect(moved.value);
}
