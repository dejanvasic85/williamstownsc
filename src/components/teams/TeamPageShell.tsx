import type { ReactNode } from 'react';
import clsx from 'clsx';
import type { SeasonOption } from '@/lib/teams/pastSeasonService';
import { SeasonPicker } from './SeasonPicker';

type TeamPageShellProps = {
	/** The closure banner pushes the page down. */
	hasBanner: boolean;
	teamName: string;
	seasonName: string;
	seasonOptions: SeasonOption[];
	/** Such as the league a past season was in. */
	intro?: string;
	nav: ReactNode;
	children: ReactNode;
};

/** The heading, season picker and tabs that every season of a team shares. */
export function TeamPageShell({
	hasBanner,
	teamName,
	seasonName,
	seasonOptions,
	intro,
	nav,
	children
}: TeamPageShellProps) {
	return (
		<div
			className={clsx(
				'bg-base-100 min-h-screen',
				'py-6 pb-36',
				hasBanner ? 'lg:pt-(--navbar-with-banner-height)' : 'lg:pt-(--navbar-with-offset)'
			)}
		>
			<div className="container mx-auto px-4">
				<div className="mb-6">
					<div className="border-secondary mb-4 flex flex-col items-start justify-between gap-3 border-b-4 pb-4 sm:flex-row sm:items-center">
						<h1 className="text-2xl font-bold lg:text-3xl" data-team-heading>
							{teamName}
						</h1>
						<SeasonPicker selectedName={seasonName} options={seasonOptions} />
					</div>
					{intro && <p className="text-lg">{intro}</p>}
				</div>

				{nav}

				<main className="py-3">{children}</main>
			</div>
		</div>
	);
}
