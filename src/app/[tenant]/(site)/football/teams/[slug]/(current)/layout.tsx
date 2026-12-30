import type { ReactNode } from 'react';
import { PortableTextContent } from '@/components/content/PortableTextContent';
import { TeamDetailNav } from '@/components/teams/TeamDetailNav';
import { TeamPageShell } from '@/components/teams/TeamPageShell';
import { getClosureNotices } from '@/lib/closures/closureNoticesService';
import { getTeamDescription } from '@/lib/content/teamDescription';
import { getTeamMatches } from '@/lib/matches/matchService';
import { getTeamTable } from '@/lib/matches/tableService';
import { getPastSeasonOptions, toCurrentOption } from '@/lib/teams/pastSeasonService';
import { getCurrentSeasonTeams } from '@/lib/teams/seasonTeamsService';
import { getCurrentTenant } from '@/tenants/current';
import { requireCurrentTeam } from './requireCurrentTeam';

export const revalidate = 86400;

export async function generateStaticParams() {
	const tenant = await getCurrentTenant();
	const current = await getCurrentSeasonTeams(tenant);
	return current.ok ? current.value.teams.map(({ slug }) => ({ slug })) : [];
}

type TeamDetailLayoutProps = {
	children: ReactNode;
	params: Promise<{ slug: string }>;
};

export default async function TeamDetailLayout({ children, params }: TeamDetailLayoutProps) {
	const { slug } = await params;
	const tenant = await getCurrentTenant();
	const { season, team } = await requireCurrentTeam(tenant, slug);

	const [matches, table, description, pastOptions, closureNotices] = await Promise.all([
		getTeamMatches(team.primaryCompetition),
		getTeamTable(team.primaryCompetition),
		getTeamDescription(tenant, team),
		getPastSeasonOptions(tenant, team.history),
		getClosureNotices(tenant)
	]);

	return (
		<TeamPageShell
			hasBanner={closureNotices.length > 0}
			teamName={team.name}
			seasonName={season.name}
			seasonOptions={[toCurrentOption(season, team), ...pastOptions]}
			intro={description && <PortableTextContent blocks={description} sanity={tenant.sanity} />}
			nav={
				<TeamDetailNav
					teamSlug={team.slug}
					teamName={team.name}
					hasFixtures={matches.hasFixtures}
					hasTable={table !== null}
					hasCalendar={matches.hasFixtures && team.primaryCompetition?.matchdayTeamRef != null}
				/>
			}
		>
			{children}
		</TeamPageShell>
	);
}
