import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { LeagueTable } from '@/components/teams/LeagueTable';
import { getSiteSettings } from '@/lib/content';
import { getTeamTable } from '@/lib/matches/tableService';
import { atClub, withClubSuffix } from '@/lib/metadata/clubText';
import { routes } from '@/lib/routes';
import { getCurrentTenant } from '@/tenants/current';
import { requireCurrentTeam } from '../requireCurrentTeam';

// The ladder comes from the live matchday API; results land during a match day.
export const revalidate = 3600;

type TeamTablePageProps = {
	params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: TeamTablePageProps): Promise<Metadata> {
	const { slug } = await params;
	const tenant = await getCurrentTenant();
	const [{ team }, siteSettings] = await Promise.all([
		requireCurrentTeam(tenant, slug),
		getSiteSettings(tenant)
	]);

	const tableData = await getTeamTable(team.primaryCompetition);
	const description = tableData
		? `${team.name} league standings in the ${tableData.competition} ${tableData.season} season.`
		: `League table for ${team.name}${atClub(siteSettings?.clubName)}.`;

	return {
		title: withClubSuffix(`${team.name} - League Table`, siteSettings?.clubName),
		description,
		openGraph: {
			title: withClubSuffix(`${team.name} - League Table`, siteSettings?.clubName),
			description
		}
	};
}

export default async function TeamTablePage({ params }: TeamTablePageProps) {
	const { slug } = await params;
	const tenant = await getCurrentTenant();

	const { team } = await requireCurrentTeam(tenant, slug);
	const tableData = await getTeamTable(team.primaryCompetition);

	if (!tableData) {
		redirect(routes.team(team.slug));
	}

	return (
		<div className="mx-auto max-w-4xl">
			<h2 className="mt-4 mb-2 text-xl font-bold">League Table</h2>
			<p className="text-base-content/60 mb-6 text-lg">
				{tableData.competition} {tableData.season}
			</p>
			<LeagueTable
				entries={tableData.entries}
				teamRef={team.primaryCompetition?.matchdayTeamRef ?? null}
			/>
		</div>
	);
}
