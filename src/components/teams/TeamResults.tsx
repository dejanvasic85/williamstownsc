import Image from 'next/image';
import clsx from 'clsx';
import { format, parseISO } from 'date-fns';
import type { TeamResult } from '@/lib/matches/teamResultsService';

type TeamResultsProps = {
	results: TeamResult[];
};

type OutcomeStyle = { letter: string; label: string; className: string };

const outcomeStyleValue: Record<TeamResult['outcome'], OutcomeStyle> = {
	won: { letter: 'W', label: 'Won', className: 'bg-brand border-brand text-white' },
	drew: { letter: 'D', label: 'Drew', className: 'bg-base-300 border-base-300' },
	lost: { letter: 'L', label: 'Lost', className: 'bg-surface border-base-content/40' }
};

type TeamResultRowProps = { result: TeamResult };

function TeamResultRow({ result }: TeamResultRowProps) {
	const { letter, label, className } = outcomeStyleValue[result.outcome];
	return (
		<div className="flex items-center gap-3">
			<span
				role="img"
				aria-label={label}
				className={clsx(
					'grid h-7 w-7 shrink-0 place-items-center rounded-lg border text-sm font-bold',
					className
				)}
			>
				{letter}
			</span>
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

export function TeamResults({ results }: TeamResultsProps) {
	return (
		<ul className="grid gap-3 md:grid-cols-2 md:gap-4 xl:grid-cols-3">
			{results.map((result) => (
				<li key={result.id} className="bg-surface grid items-center rounded-xl px-4 py-3.5">
					<TeamResultRow result={result} />
				</li>
			))}
		</ul>
	);
}
