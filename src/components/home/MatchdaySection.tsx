import Link from 'next/link';
import type { MatchdayRow as Row } from '@/lib/matches/matchdayRowsService';
import { routes } from '@/lib/routes';
import { MatchdayRow } from './MatchdayRow';
import { TeamLinkCard } from './TeamLinkCard';

type MatchdaySectionProps = { rows: Row[] };

function TeamLinks({ rows }: MatchdaySectionProps) {
	return (
		<ul className="mt-6 grid gap-4 md:grid-cols-2">
			{rows.map(({ label, teamSlug, leagueName }) => (
				<li key={label}>
					<TeamLinkCard teamSlug={teamSlug} title={label} detail={leagueName} />
				</li>
			))}
		</ul>
	);
}

function MatchRows({ rows }: MatchdaySectionProps) {
	const hasLastGame = rows.some(({ lastGame }) => lastGame !== null);
	return (
		<>
			<div
				aria-hidden="true"
				className="mt-6 hidden gap-x-8 text-sm font-semibold text-(--color-base-content-secondary) lg:grid lg:grid-cols-(--matchday-columns)"
			>
				<span>Team</span>
				<span>{hasLastGame ? 'Last game' : 'Squad'}</span>
				<span>Next match</span>
			</div>
			<ul className="divide-base-content/15 -mb-5 divide-y">
				{rows.map((row) => (
					<MatchdayRow key={row.label} row={row} />
				))}
			</ul>
		</>
	);
}

/** Lists the teams as links until one of them has a match. Hidden when there are no teams. */
export function MatchdaySection({ rows }: MatchdaySectionProps) {
	if (rows.length === 0) {
		return null;
	}
	const hasMatches = rows.some(({ lastGame, nextMatch }) => lastGame || nextMatch);

	return (
		<section className="border-base-300 dark:border-primary bg-surface border p-6 [--matchday-columns:13rem_minmax(0,1fr)_minmax(0,1fr)_12rem] md:rounded-2xl md:p-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<h2 className="text-2xl font-bold md:text-3xl">
					{hasMatches ? 'Match Day' : 'Senior Teams'}
				</h2>
				<Link href={routes.teams()} className="btn btn-primary btn-outline shrink-0">
					View all teams
				</Link>
			</div>
			{hasMatches ? <MatchRows rows={rows} /> : <TeamLinks rows={rows} />}
		</section>
	);
}
