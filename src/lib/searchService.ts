import { type SearchResult, searchContent } from '@/lib/content/search';
import { routes } from '@/lib/routes';
import type { StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';
import { searchTeams } from '@/lib/teams/currentTeamService';
import type { Tenant } from '@/tenants/schema/tenantSchema';

function toSearchResult({ id, name, slug }: StadlyTeam): SearchResult {
	return { _id: id, _type: 'team', title: name, url: routes.team(slug) };
}

/** Teams come first, because a search for a team's name is almost always for its page. */
export async function searchSite(tenant: Tenant, searchTerm: string): Promise<SearchResult[]> {
	const [teams, content] = await Promise.all([
		searchTeams(tenant, searchTerm),
		searchContent(tenant, searchTerm)
	]);
	return [...teams.map(toSearchResult), ...content];
}
