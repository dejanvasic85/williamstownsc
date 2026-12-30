import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import type { SeasonOption } from '@/lib/teams/pastSeasonService';
import { AllTeamsLink } from './AllTeamsLink';

type PastSeasonNavProps = {
	currentOption: SeasonOption | null;
};

export function PastSeasonNav({ currentOption }: PastSeasonNavProps) {
	return (
		<nav
			aria-label="Team navigation"
			className="border-base-200 flex items-center justify-between border-b py-2.5 lg:py-3"
		>
			{currentOption && (
				<Link
					href={currentOption.href}
					className="hover:bg-base-200 -ml-2 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-all lg:py-2"
				>
					<ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
					Back to {currentOption.name}
				</Link>
			)}
			<div className="ml-auto">
				<AllTeamsLink />
			</div>
		</nav>
	);
}
