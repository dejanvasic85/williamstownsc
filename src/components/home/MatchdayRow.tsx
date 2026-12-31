import Image from 'next/image';
import Link from 'next/link';
import { format, parseISO } from 'date-fns';
import { ArrowRight, CalendarDays, Users } from 'lucide-react';
import { OutcomeBadge } from '@/components/teams/OutcomeBadge';
import { formatOrdinal } from '@/lib/formatOrdinal';
import type { MatchdayRow as Row, TeamPlace } from '@/lib/matches/matchdayRowsService';
import type { NextMatch } from '@/lib/matches/nextMatchMapper';
import type { TeamResult } from '@/lib/matches/teamResultsService';
import { routes } from '@/lib/routes';
import { KickoffCountdown } from './KickoffCountdown';

type MatchdayRowProps = { row: Row };
type SquadLinkProps = Pick<Row, 'teamSlug' | 'people'>;
type LastGameProps = { result: TeamResult };
type UpcomingMatchProps = { match: NextMatch };
type NoMatchProps = { hasPlayed: boolean };
type PhoneLabelProps = { children: string };

const mutedClass = 'text-(--color-base-content-secondary)';

const squadTextValue: Record<Row['people'], { title: string; detail: string }> = {
	squad: { title: 'Meet the squad', detail: 'Players and coaches' },
	coaches: { title: 'Meet the coaches', detail: 'Squad coming soon' },
	none: { title: 'See the team', detail: 'Squad coming soon' }
};

function formatPlace({ position, teamCount, points }: TeamPlace): string {
	return `${formatOrdinal(position)} of ${teamCount} · ${points} ${points === 1 ? 'point' : 'points'}`;
}

/** Stands in for the column headings, which only show on a wide screen. Screen readers always get it. */
function PhoneLabel({ children }: PhoneLabelProps) {
	return (
		<span className={`w-9 shrink-0 text-sm font-semibold lg:sr-only ${mutedClass}`}>
			{children}
		</span>
	);
}

function SquadLink({ teamSlug, people }: SquadLinkProps) {
	const { title, detail } = squadTextValue[people];
	return (
		<Link
			href={routes.team(teamSlug)}
			className="bg-primary/10 hover:bg-primary/15 flex items-center gap-4 rounded-xl px-4 py-3 transition-colors"
		>
			<span className="bg-primary/15 text-primary grid h-10 w-10 shrink-0 place-items-center rounded-full">
				<Users className="h-5 w-5" aria-hidden="true" />
			</span>
			<span className="min-w-0 flex-1">
				<span className="block font-bold">{title}</span>
				<span className={`block text-sm ${mutedClass}`}>{detail}</span>
			</span>
			<ArrowRight className="text-primary h-5 w-5 shrink-0" aria-hidden="true" />
		</Link>
	);
}

function LastGame({ result }: LastGameProps) {
	return (
		<div className="flex items-center gap-3">
			<PhoneLabel>Last</PhoneLabel>
			<OutcomeBadge outcome={result.outcome} />
			<span className="text-xl font-bold whitespace-nowrap tabular-nums">
				{result.goalsFor} - {result.goalsAgainst}
			</span>
			<div className="min-w-0">
				<div className="leading-snug font-medium">{result.opponentName}</div>
				<div className={`text-sm ${mutedClass}`}>
					<time dateTime={result.date}>{format(parseISO(result.date), 'EEE d MMM')}</time> ·{' '}
					{result.isHome ? 'Home' : 'Away'}
				</div>
			</div>
		</div>
	);
}

function UpcomingMatch({ match }: UpcomingMatchProps) {
	const { opponentName, opponentLogoUrl, isHome, date, time, kickoffAt, readAt } = match;
	return (
		<>
			<div className="flex items-center gap-3">
				<PhoneLabel>Next</PhoneLabel>
				<Image
					src={opponentLogoUrl}
					alt=""
					width={44}
					height={44}
					className="h-9 w-9 shrink-0 object-contain lg:h-11 lg:w-11"
					unoptimized
				/>
				<div className="min-w-0">
					<div className="leading-snug font-bold">{opponentName}</div>
					<div className={`text-sm ${mutedClass}`}>
						<time dateTime={new Date(kickoffAt).toISOString()}>
							{format(parseISO(`${date}T${time}`), 'EEE d MMM, h:mm a')}
						</time>{' '}
						· {isHome ? 'Home' : 'Away'}
					</div>
				</div>
			</div>
			<div className="lg:text-right">
				<KickoffCountdown kickoffAt={kickoffAt} readAt={readAt} />
			</div>
		</>
	);
}

function NoMatch({ hasPlayed }: NoMatchProps) {
	return (
		<div className={`flex items-center gap-3 lg:col-span-2 ${mutedClass}`}>
			<CalendarDays className="h-6 w-6 shrink-0" aria-hidden="true" />
			{hasPlayed ? 'No more matches scheduled' : 'Fixtures coming soon'}
		</div>
	);
}

export function MatchdayRow({ row }: MatchdayRowProps) {
	const { label, teamSlug, leagueName, people, place, lastGame, nextMatch } = row;
	return (
		<li className="grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-3 py-5 lg:grid-cols-(--matchday-columns) lg:items-center">
			<div>
				<h3 className="text-xl font-bold">
					<Link href={routes.team(teamSlug)} className="hover:underline">
						{label}
					</Link>
				</h3>
				<p className={`text-sm ${mutedClass}`}>{place ? formatPlace(place) : leagueName}</p>
			</div>
			{lastGame ? (
				<LastGame result={lastGame} />
			) : (
				<SquadLink teamSlug={teamSlug} people={people} />
			)}
			{nextMatch ? <UpcomingMatch match={nextMatch} /> : <NoMatch hasPlayed={lastGame !== null} />}
		</li>
	);
}
