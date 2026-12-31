import Link from 'next/link';
import type { MatchdayRow as Row } from '@/lib/matches/matchdayRowsService';
import { routes } from '@/lib/routes';
import { MatchdayRow } from './MatchdayRow';

type MatchdaySectionProps = { rows: Row[] };

/** Before any fixtures arrive there are no rows, so only the link to the teams shows. */
export function MatchdaySection({ rows }: MatchdaySectionProps) {
	const hasRows = rows.length > 0;
	const hasLastGame = rows.some(({ lastGame }) => lastGame !== null);

	return (
		<section className="border-base-300 dark:border-primary bg-surface border p-6 [--matchday-columns:13rem_minmax(0,1fr)_minmax(0,1fr)_12rem] md:rounded-2xl md:p-8">
			<div className="flex flex-wrap items-center justify-between gap-4">
				<div>
					<h2 className="text-2xl font-bold md:text-3xl">{hasRows ? 'Match Day' : 'Our Teams'}</h2>
					{!hasRows && (
						<p className="text-base-content/70 mt-1 text-base md:text-lg">
							Meet the coaches and see last season&apos;s results.
						</p>
					)}
				</div>
				<Link href={routes.teams()} className="btn btn-primary btn-outline shrink-0">
					View all teams
				</Link>
			</div>
			{hasRows && (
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
			)}
		</section>
	);
}
