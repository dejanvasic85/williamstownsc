import type { Metadata } from 'next';
import { CoachGrid } from '@/components/teams/CoachGrid';
import { FormingBand } from '@/components/teams/FormingBand';
import { PlayerGrid } from '@/components/teams/PlayerGrid';
import { TeamMatchesPreview } from '@/components/teams/TeamMatchesPreview';
import { getSiteSettings } from '@/lib/content';
import { getTeamMatches } from '@/lib/matches/matchService';
import { atClub, withClubSuffix } from '@/lib/metadata/clubText';
import { mayShowPlayers } from '@/lib/teams/ageGroupService';
import { getPastSeasonOptions } from '@/lib/teams/pastSeasonService';
import { urlFor } from '@/sanity/lib/image';
import { getCurrentTenant } from '@/tenants/current';
import { requireCurrentTeam } from './requireCurrentTeam';

// Next/previous match come from the live matchday API, not the layout's 86400 Sanity content.
export const revalidate = 3600;

const logoWidth = 400;

type TeamDetailPageProps = {
	params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: TeamDetailPageProps): Promise<Metadata> {
	const { slug } = await params;
	const tenant = await getCurrentTenant();
	const [{ season, team }, siteSettings] = await Promise.all([
		requireCurrentTeam(tenant, slug),
		getSiteSettings(tenant)
	]);
	const title = withClubSuffix(team.name, siteSettings?.clubName);
	const description = `${team.name}${atClub(siteSettings?.clubName)}: ${team.players.length > 0 ? 'players, ' : ''}coaches, matches and results for the ${season.name} season.`;

	return {
		title,
		description,
		openGraph: { title, description, images: team.photoUrl ? [{ url: team.photoUrl }] : [] }
	};
}

export default async function TeamDetailPage({ params }: TeamDetailPageProps) {
	const { slug } = await params;
	const tenant = await getCurrentTenant();
	const { season, team } = await requireCurrentTeam(tenant, slug);

	const [{ nextMatch, previousMatch }, pastOptions, siteSettings] = await Promise.all([
		getTeamMatches(team.primaryCompetition),
		getPastSeasonOptions(tenant, team.history),
		getSiteSettings(tenant)
	]);

	return (
		<>
			{team.status === 'forming' && (
				<FormingBand
					seasonName={season.name}
					willNamePlayers={mayShowPlayers(team.ageGroup)}
					hasCoaches={team.coaches.length > 0}
					logoUrl={
						siteSettings?.logo
							? urlFor(tenant.sanity, siteSettings.logo).width(logoWidth).url()
							: null
					}
					latestResults={pastOptions[0] ?? null}
				/>
			)}
			<TeamMatchesPreview
				teamName={team.name}
				photoUrl={team.photoUrl}
				nextMatch={nextMatch}
				previousMatch={previousMatch}
			/>
			{team.coaches.length > 0 && <CoachGrid coaches={team.coaches} />}
			{team.players.length > 0 && <PlayerGrid players={team.players} />}
		</>
	);
}
