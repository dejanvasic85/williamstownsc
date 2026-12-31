import clsx from 'clsx';
import type { TeamResult } from '@/lib/matches/teamResultsService';

type OutcomeBadgeProps = { outcome: TeamResult['outcome'] };

type OutcomeStyle = { letter: string; label: string; className: string };

const outcomeStyleValue: Record<TeamResult['outcome'], OutcomeStyle> = {
	won: { letter: 'W', label: 'Won', className: 'bg-brand border-brand text-white' },
	drew: { letter: 'D', label: 'Drew', className: 'bg-base-300 border-base-300' },
	lost: { letter: 'L', label: 'Lost', className: 'bg-surface border-base-content/40' }
};

export function OutcomeBadge({ outcome }: OutcomeBadgeProps) {
	const { letter, label, className } = outcomeStyleValue[outcome];
	return (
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
	);
}
