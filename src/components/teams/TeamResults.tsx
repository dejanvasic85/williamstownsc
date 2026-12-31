import Image from 'next/image';
import { format, parseISO } from 'date-fns';
import { OutcomeBadge } from '@/components/teams/OutcomeBadge';
import type { TeamResult } from '@/lib/matches/teamResultsService';

type TeamResultsProps = {
	results: TeamResult[];
};

type TeamResultRowProps = { result: TeamResult };

function TeamResultRow({ result }: TeamResultRowProps) {
	return (
		<div className="flex items-center gap-3">
			<OutcomeBadge outcome={result.outcome} />
			<Image
				src={result.opponentLogoUrl}
				alt=""
				width={36}
				height={36}
				className="h-9 w-9 shrink-0 object-contain"
				unoptimized
			/>
			<div className="min-w-0 flex-1">
				<div className="leading-snug font-medium">{result.opponentName}</div>
				<div className="text-sm text-(--color-base-content-secondary)">
					Round {result.round} ·{' '}
					<time dateTime={result.date}>{format(parseISO(result.date), 'EEE d MMM')}</time> ·{' '}
					{result.isHome ? 'Home' : 'Away'}
				</div>
			</div>
			<span className="text-xl font-bold whitespace-nowrap tabular-nums">
				{result.goalsFor} - {result.goalsAgainst}
			</span>
		</div>
	);
}

type MonthResults = { month: string; results: TeamResult[] };

function groupByMonth(results: TeamResult[]): MonthResults[] {
	const months = Map.groupBy(results, ({ date }) => format(parseISO(date), 'MMMM'));
	return Array.from(months, ([month, monthResults]) => ({ month, results: monthResults }));
}

export function TeamResults({ results }: TeamResultsProps) {
	return (
		<div className="gap-5 md:columns-2 xl:columns-3">
			{groupByMonth(results).map(({ month, results: monthResults }) => (
				<section
					key={month}
					className="bg-surface mb-5 break-inside-avoid rounded-xl px-5 pt-4 pb-1"
				>
					<h3 className="border-secondary border-b-2 pb-2 text-lg font-bold">{month}</h3>
					<ul className="divide-base-content/15 divide-y">
						{monthResults.map((result) => (
							<li key={result.id} className="py-3">
								<TeamResultRow result={result} />
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
}
