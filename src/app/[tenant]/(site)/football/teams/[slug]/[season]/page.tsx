import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { LeagueTable } from '@/components/teams/LeagueTable';
import { PastSeasonNav } from '@/components/teams/PastSeasonNav';
import { SeasonSummary } from '@/components/teams/SeasonSummary';
import { TeamPageShell } from '@/components/teams/TeamPageShell';
import { TeamResults } from '@/components/teams/TeamResults';
import { getSiteSettings } from '@/lib/content';
import { withClubSuffix } from '@/lib/metadata/clubText';
import { routes } from '@/lib/routes';
import { type PastSeason, getPastSeason } from '@/lib/teams/pastSeasonService';
import { getCurrentTenant } from '@/tenants/current';
import type { Tenant } from '@/tenants/schema/tenantSchema';

export const revalidate = 86400;

type PastSeasonParams = { slug: string; season: string };
type PastSeasonPageProps = { params: Promise<PastSeasonParams> };

// Built when someone first opens one, then kept.
export function generateStaticParams(): PastSeasonParams[] {
	return [];
}

/** Throws when Stadly or Matchday is down, so Next.js keeps the last good page. */
async function requirePastSeason(tenant: Tenant, params: PastSeasonParams): Promise<PastSeason> {
	const result = await getPastSeason(tenant, {
		teamSlug: params.slug,
		seasonSlug: params.season
	});
	if (result.ok) {
		return result.value;
	}

	switch (result.error) {
		case 'not-found':
			return notFound();
		case 'current-season':
			return redirect(routes.team(params.slug));
		default:
			throw new Error(`Failed to load a past season: ${result.error}`);
	}
}

export async function generateMetadata({ params }: PastSeasonPageProps): Promise<Metadata> {
	const tenant = await getCurrentTenant();
	const [{ team, season, table }, siteSettings] = await Promise.all([
		requirePastSeason(tenant, await params),
		getSiteSettings(tenant)
	]);
	const title = withClubSuffix(`${team.name} ${season.name}`, siteSettings?.clubName);
	const description = `${team.name} results${table ? ' and table' : ''} from the ${season.name} season.`;

	return { title, description, openGraph: { title, description } };
}

export default async function PastSeasonPage({ params }: PastSeasonPageProps) {
	const tenant = await getCurrentTenant();
	const past = await requirePastSeason(tenant, await params);
	const { team, season, competition, table, results } = past;
	const teamRef = competition.matchdayTeamRef;
	const ourEntry = table?.entries.find(({ teamId }) => teamId === teamRef);

	return (
		<TeamPageShell
			tenant={tenant}
			teamName={team.name}
			seasonName={season.name}
			seasonOptions={past.seasonOptions}
			intro={`${competition.competitionName} ${season.name}`}
			nav={<PastSeasonNav currentOption={past.currentOption} />}
		>
			{table && ourEntry && (
				<SeasonSummary
					seasonName={season.name}
					entry={ourEntry}
					teamCount={table.entries.length}
					isFinished={past.isFinished}
				/>
			)}
			<div className="mt-10 grid grid-cols-1 items-start gap-x-14 gap-y-10 xl:grid-cols-[1.45fr_1fr]">
				{table && (
					<section className="min-w-0">
						<h2 className="mb-4 text-xl font-bold">{past.isFinished ? 'Final table' : 'Table'}</h2>
						<LeagueTable entries={table.entries} teamRef={teamRef} />
					</section>
				)}
				<section className="min-w-0">
					<h2 className="text-xl font-bold">Results</h2>
					<p className="mb-2 text-(--color-base-content-secondary)">
						Latest first, our goals first
					</p>
					<TeamResults results={results} />
				</section>
			</div>
		</TeamPageShell>
	);
}
