import clsx from 'clsx';
import { PersonCard } from '@/components/PersonCard';

type PlayerCardProps = {
	firstName: string;
	lastName: string;
	squadNumber: number | null;
	position: string | null;
	photoUrl: string;
	photoAlt: string;
	isCaptain?: boolean;
	isViceCaptain?: boolean;
};

export function PlayerCard({
	firstName,
	lastName,
	squadNumber,
	position,
	photoUrl,
	photoAlt,
	isCaptain = false,
	isViceCaptain = false
}: PlayerCardProps) {
	const secondaryTextClass = isCaptain
		? 'text-primary-content opacity-70'
		: 'text-(--color-base-content-secondary)';

	return (
		<PersonCard
			photoUrl={photoUrl}
			photoAlt={photoAlt}
			variant={isCaptain ? 'highlighted' : 'standard'}
		>
			<div className="space-y-3 p-4">
				<div className="flex items-center justify-between gap-4">
					<div className="min-w-0 flex-1 space-y-1">
						<div
							className={clsx(
								'text-sm font-medium uppercase',
								isCaptain
									? 'text-primary-content opacity-80'
									: 'text-(--color-base-content-secondary)'
							)}
						>
							{firstName}
						</div>
						<div className="truncate text-2xl leading-tight font-black uppercase">{lastName}</div>
						{position && <div className={clsx('text-sm', secondaryTextClass)}>{position}</div>}
					</div>
					<div className="flex shrink-0 flex-col items-end gap-2">
						{isCaptain && (
							<div className="bg-primary-content text-primary rounded px-3 py-1 text-xs font-bold tracking-wide uppercase">
								Captain
							</div>
						)}
						{isViceCaptain && !isCaptain && (
							<div className="bg-base-100 text-base-content rounded px-3 py-1 text-xs font-bold tracking-wide uppercase">
								Vice Captain
							</div>
						)}
						{squadNumber !== null && (
							<div
								className={clsx(
									'text-5xl font-black opacity-50 dark:opacity-100',
									isCaptain ? 'text-secondary' : 'text-primary'
								)}
							>
								{squadNumber}
							</div>
						)}
					</div>
				</div>
			</div>
		</PersonCard>
	);
}
