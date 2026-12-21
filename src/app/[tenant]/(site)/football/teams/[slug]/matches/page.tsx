import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { FixtureAutoScroll } from '@/components/matches/FixtureAutoScroll';
import { MatchList } from '@/components/matches/MatchList';
import { getSiteSettings } from '@/lib/content';
import { getTeamBySlug } from '@/lib/content/teamDetail';
import { getFixturesForTeam } from '@/lib/matches/matchService';
import { atClub, withClubSuffix } from '@/lib/metadata/clubText';
import { getCurrentTenant } from '@/tenants/current';
import type { EnrichedFixture } from '@/types/matches';

// Fixtures come from the live matchday API; results land during a match day.
export const revalidate = 3600;

function findCurrentRound(fixtures: EnrichedFixture[]): number {
	const today = new Date().toISOString().split('T')[0];
	const sorted = [...fixtures].sort((a, b) => a.date.localeCompare(b.date));
	const upcoming = sorted.find((f) => f.date >= today);
	if (upcoming) return upcoming.round;
	return sorted[sorted.length - 1]?.round ?? 1;
}

type TeamMatchesPageProps = {
	params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: TeamMatchesPageProps): Promise<Metadata> {
	const { slug } = await params;
	const tenant = await getCurrentTenant();
	const team = await getTeamBySlug(tenant, slug);
	const siteSettings = await getSiteSettings(tenant);

	if (!team) {
		return {
			title: withClubSuffix('Team Not Found', siteSettings?.clubName)
		};
	}

	const fixtureData = await getFixturesForTeam(tenant, slug);

	return {
		title: withClubSuffix(`${team.name} - Matches`, siteSettings?.clubName),
		description: fixtureData
			? `View upcoming fixtures and match schedule for ${team.name} in the ${fixtureData.competition} ${fixtureData.season} season.`
			: `View match information for ${team.name}${atClub(siteSettings?.clubName)}.`,
		openGraph: {
			title: withClubSuffix(`${team.name} - Matches`, siteSettings?.clubName),
			description: fixtureData
				? `View upcoming fixtures and match schedule for ${team.name} in the ${fixtureData.competition} ${fixtureData.season} season.`
				: `View match information for ${team.name}${atClub(siteSettings?.clubName)}.`
		}
	};
}

export default async function TeamMatchesPage({ params }: TeamMatchesPageProps) {
	const { slug } = await params;
	const tenant = await getCurrentTenant();
	const team = await getTeamBySlug(tenant, slug);

	if (!team) {
		notFound();
	}

	const fixtureData = await getFixturesForTeam(tenant, slug);

	if (!fixtureData) {
		notFound();
	}

	const currentRound = findCurrentRound(fixtureData.fixtures);

	return (
		<div className="mx-auto max-w-4xl">
			<h2 className="mt-4 mb-2 text-xl font-bold">Fixtures &amp; Results</h2>
			<p className="text-base-content/60 mb-6 text-lg">
				{fixtureData.competition} {fixtureData.season}
			</p>
			<FixtureAutoScroll currentRound={currentRound} />
			<MatchList fixtures={fixtureData.fixtures} />
		</div>
	);
}
