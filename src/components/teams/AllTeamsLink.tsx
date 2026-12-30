import Link from 'next/link';
import { LayoutList } from 'lucide-react';
import { routes } from '@/lib/routes';

export function AllTeamsLink() {
	return (
		<Link
			href={routes.teams()}
			className="text-base-content/70 hover:text-base-content hover:bg-base-200 flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-all lg:px-4 lg:py-2"
			aria-label="All teams"
		>
			<LayoutList className="h-4 w-4 shrink-0" aria-hidden="true" />
			<span className="hidden sm:inline">All Teams</span>
		</Link>
	);
}
