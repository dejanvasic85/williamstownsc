import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { routes } from '@/lib/routes';
import type { TeamGroup } from '@/lib/teams/teamGroupService';

type TeamsDirectoryProps = {
	groups: TeamGroup[];
};

export function TeamsDirectory({ groups }: TeamsDirectoryProps) {
	if (groups.length === 0) {
		return (
			<div className="bg-base-200 text-base-content/70 rounded-2xl px-5 py-6">
				No teams are available right now. Please check back soon.
			</div>
		);
	}

	return (
		<div className="space-y-6">
			{groups.map(({ label, teams }, groupIndex) => (
				<section
					key={label}
					style={{ animationDelay: `${groupIndex * 80}ms` }}
					className="animate-[fade-slide-in_0.4s_ease_both] overflow-hidden rounded-2xl"
				>
					<div className="bg-secondary/10 border-secondary/30 border-b-4 px-5 py-3">
						<h2 className="text-base font-bold tracking-widest uppercase">{label}</h2>
					</div>
					<ul className="bg-base-200">
						{teams.map((team) => (
							<li key={team.id}>
								<Link
									href={routes.team(team.slug)}
									className="group text-base-content hover:bg-base-300 flex items-center justify-between px-5 py-4 transition-colors duration-150"
								>
									<span className="text-base font-medium lg:text-lg">{team.name}</span>
									<ArrowRight
										className="text-base-content/20 group-hover:text-secondary h-4 w-4 shrink-0 transition-all duration-200 group-hover:translate-x-1"
										aria-hidden="true"
									/>
								</Link>
							</li>
						))}
					</ul>
				</section>
			))}
		</div>
	);
}
