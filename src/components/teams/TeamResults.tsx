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

export function TeamResults({ results }: TeamResultsProps) {
	return (
		<ul>
			{results.map((result) => {
				const { letter, label, className } = outcomeStyleValue[result.outcome];
				return (
					<li
						key={result.id}
						className="border-base-content/20 flex items-center gap-3 border-b py-2.5"
					>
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
							width={28}
							height={28}
							className="h-7 w-7 shrink-0 object-contain"
							unoptimized
						/>
						<div className="min-w-0 flex-1">
							<div className="font-medium">{result.opponentName}</div>
							<div className="text-sm text-(--color-base-content-secondary)">
								Round {result.round} ·{' '}
								<time dateTime={result.date}>{format(parseISO(result.date), 'EEE d MMM')}</time> ·{' '}
								{result.isHome ? 'Home' : 'Away'}
							</div>
						</div>
						<span className="text-lg font-bold whitespace-nowrap tabular-nums">
							{result.goalsFor} - {result.goalsAgainst}
						</span>
					</li>
				);
			})}
		</ul>
	);
}
