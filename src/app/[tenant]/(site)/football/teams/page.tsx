import type { Metadata } from 'next';
import { PageContainer } from '@/components/layout';
import { TeamsDirectory } from '@/components/teams/TeamsDirectory';
import { getPageMetadata } from '@/lib/content/page';
import { getCurrentSeasonTeams } from '@/lib/teams/seasonTeamsService';
import { groupTeams } from '@/lib/teams/teamGroupService';
import { getCurrentTenant } from '@/tenants/current';

const unavailableMessage = "We can't load the teams right now. Please try again soon.";

export async function generateMetadata(): Promise<Metadata> {
	const tenant = await getCurrentTenant();
	return getPageMetadata(tenant, 'teamsPage');
}

export default async function FootballTeamsPage() {
	const tenant = await getCurrentTenant();
	const current = await getCurrentSeasonTeams(tenant);

	return (
		<PageContainer tenant={tenant} heading="Football Teams" layout="article">
			{current.ok ? (
				<TeamsDirectory groups={groupTeams(current.value.teams)} />
			) : (
				<p className="text-base-content/70 text-center text-lg">{unavailableMessage}</p>
			)}
		</PageContainer>
	);
}
