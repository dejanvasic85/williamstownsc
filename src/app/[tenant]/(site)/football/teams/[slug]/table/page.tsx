import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LeagueTable } from '@/components/teams/LeagueTable';
import { getSiteSettings } from '@/lib/content';
import { getTeamBySlug } from '@/lib/content/teamDetail';
import { getTableForTeam } from '@/lib/matches/tableService';
import { atClub, withClubSuffix } from '@/lib/metadata/clubText';
import { getCurrentTenant } from '@/tenants/current';

// The ladder comes from the live matchday API; results land during a match day.
export const revalidate = 3600;

type TeamTablePageProps = {
	params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: TeamTablePageProps): Promise<Metadata> {
	const { slug } = await params;
	const tenant = await getCurrentTenant();
	const [team, siteSettings] = await Promise.all([
		getTeamBySlug(tenant, slug),
		getSiteSettings(tenant)
	]);

	if (!team) {
		return { title: withClubSuffix('Team Not Found', siteSettings?.clubName) };
	}

	const tableData = await getTableForTeam(tenant, slug);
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

	const [team, tableData] = await Promise.all([
		getTeamBySlug(tenant, slug),
		getTableForTeam(tenant, slug)
	]);

	if (!team || !tableData) {
		notFound();
	}

	return (
		<div className="mx-auto max-w-4xl">
			<h2 className="mt-4 mb-2 text-xl font-bold">League Table</h2>
			<p className="text-base-content/60 mb-6 text-lg">
				{tableData.competition} {tableData.season}
			</p>
			<LeagueTable entries={tableData.entries} />
		</div>
	);
}
