import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';
import clsx from 'clsx';
import { PortableTextContent } from '@/components/content/PortableTextContent';
import { TeamDetailNav } from '@/components/teams/TeamDetailNav';
import { getClosureNotices } from '@/lib/closures/closureNoticesService';
import { getTeamBySlug } from '@/lib/content/teamDetail';
import { getAllTeamsForSitemap } from '@/lib/content/teams';
import { getTeamMatches } from '@/lib/matches/matchService';
import { getTableForTeam } from '@/lib/matches/tableService';
import { getCurrentTenant } from '@/tenants/current';

export const revalidate = 86400;

export async function generateStaticParams() {
	const tenant = await getCurrentTenant();
	const teams = await getAllTeamsForSitemap(tenant);
	return teams.map((team) => ({ slug: team.slug }));
}

type TeamDetailLayoutProps = {
	children: ReactNode;
	params: Promise<{ slug: string }>;
};

export default async function TeamDetailLayout({ children, params }: TeamDetailLayoutProps) {
	const { slug } = await params;
	const tenant = await getCurrentTenant();

	const [team, teamMatches, closureNotices, tableData] = await Promise.all([
		getTeamBySlug(tenant, slug),
		getTeamMatches(tenant, slug),
		getClosureNotices(tenant),
		getTableForTeam(tenant, slug)
	]);

	if (!team) {
		notFound();
	}

	const hasBanner = closureNotices.length > 0;

	return (
		<div
			className={clsx(
				'bg-base-100 min-h-screen',
				'py-6 pb-36',
				hasBanner ? 'lg:pt-(--navbar-with-banner-height)' : 'lg:pt-(--navbar-with-offset)'
			)}
		>
			<div className="container mx-auto px-4">
				<div className="mb-6">
					<div className="border-secondary mb-4 flex items-center gap-3 border-b-4 pb-4">
						<h1 className="text-2xl font-bold lg:text-3xl" data-team-heading>
							{team.name}
						</h1>
					</div>
					{team.description && (
						<div className="text-lg">
							<PortableTextContent blocks={team.description} sanity={tenant.sanity} />
						</div>
					)}
				</div>

				<TeamDetailNav
					teamSlug={slug}
					teamName={team.name}
					hasFixtures={teamMatches.hasFixtures}
					hasTable={!!tableData}
					fixturesUrl={team.fixturesUrl}
				/>

				<main className="py-3">{children}</main>
			</div>
		</div>
	);
}
