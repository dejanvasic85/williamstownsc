import Image from 'next/image';
import { TZDate } from '@date-fns/tz';
import { format } from 'date-fns';
import { MapPin } from 'lucide-react';
import { buildAddressDirectionsUrl } from '@/lib/address';
import type { EnrichedFixture } from '@/types/matches';

type TeamMatchesPreviewProps = {
	teamName: string;
	/** The photo sits beside the matches. Without one, the matches stand alone. */
	photoUrl: string | null;
	nextMatch: EnrichedFixture | null;
	previousMatch: EnrichedFixture | null;
};

type MatchPreviewCardProps = {
	title: string;
	fixture: EnrichedFixture;
	showScore?: boolean;
};

function MatchTeamRow({
	logoUrl,
	displayName,
	score
}: {
	logoUrl: string;
	displayName: string;
	score?: number | null;
}) {
	return (
		<div className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
			<Image
				src={logoUrl}
				alt={displayName}
				width={36}
				height={36}
				className="h-9 w-9 object-contain"
				unoptimized
			/>
			<span className="text-sm font-medium">{displayName}</span>
			{score != null && <span className="text-lg font-bold tabular-nums">{score}</span>}
		</div>
	);
}

const melbourneTimezone = 'Australia/Melbourne';
const teamPhotoWidth = 1200;
const teamPhotoHeight = 750;

function MatchPreviewCard({ title, fixture, showScore = false }: MatchPreviewCardProps) {
	const [year, month, day] = fixture.date.split('-').map(Number);
	const [hour, minute] = fixture.time.split(':').map(Number);
	const matchDateTime = new TZDate(year, month - 1, day, hour, minute, melbourneTimezone);
	const formattedDate = format(matchDateTime, 'EEE d MMM yyyy');
	const formattedTime = format(matchDateTime, 'h:mm a');

	return (
		<div className="border-base-300 flex flex-col gap-4 rounded-xl border p-5">
			<h3 className="text-base font-bold tracking-wide uppercase">{title}</h3>

			<time dateTime={`${fixture.date}T${fixture.time}`} className="text-base-content/60 text-sm">
				{formattedDate} · {formattedTime}
			</time>

			<div className="flex flex-col gap-2">
				<MatchTeamRow
					logoUrl={fixture.homeTeam.logoUrl}
					displayName={fixture.homeTeamDisplayName}
					score={showScore ? fixture.homeScore : undefined}
				/>
				<MatchTeamRow
					logoUrl={fixture.awayTeam.logoUrl}
					displayName={fixture.awayTeamDisplayName}
					score={showScore ? fixture.awayScore : undefined}
				/>
			</div>

			{fixture.address && (
				<a
					href={buildAddressDirectionsUrl(fixture.address)}
					target="_blank"
					rel="noopener noreferrer"
					className="text-base-content/60 hover:text-base-content flex items-start gap-1.5 text-sm transition-colors"
				>
					<MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
					<span>{fixture.address}</span>
				</a>
			)}
		</div>
	);
}

export function TeamMatchesPreview({
	teamName,
	photoUrl,
	nextMatch,
	previousMatch
}: TeamMatchesPreviewProps) {
	const hasMatches = nextMatch !== null || previousMatch !== null;

	if (photoUrl) {
		return (
			<div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.4fr_1fr]">
				<Image
					src={photoUrl}
					alt={`${teamName} team photo`}
					width={teamPhotoWidth}
					height={teamPhotoHeight}
					className="aspect-[16/10] w-full rounded-xl object-cover"
					priority
					unoptimized
				/>
				{hasMatches && (
					<div className="grid grid-cols-1 gap-4">
						{nextMatch && <MatchPreviewCard title="Next Match" fixture={nextMatch} />}
						{previousMatch && (
							<MatchPreviewCard title="Last Result" fixture={previousMatch} showScore />
						)}
					</div>
				)}
			</div>
		);
	}

	if (!hasMatches) {
		return null;
	}

	return (
		<div className="mt-8 space-y-4">
			<h2 className="text-2xl font-black tracking-wide uppercase">Matches</h2>

			<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
				{previousMatch && (
					<MatchPreviewCard title="Last Result" fixture={previousMatch} showScore />
				)}
				{nextMatch && <MatchPreviewCard title="Next Match" fixture={nextMatch} />}
			</div>
		</div>
	);
}
