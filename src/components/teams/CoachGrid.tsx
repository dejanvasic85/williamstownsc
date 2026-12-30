import type { StadlyCoach } from '@/lib/stadly/stadlyTeamSchema';
import { placeholderPhotoUrl, splitPersonName } from '@/lib/transformers/personTransformer';
import { CoachCard } from './CoachCard';

type CoachGridProps = {
	coaches: StadlyCoach[];
};

export function CoachGrid({ coaches }: CoachGridProps) {
	return (
		<section className="mt-10 space-y-8">
			<h2 className="text-2xl font-black tracking-wide uppercase">Coaching Staff</h2>
			<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
				{coaches.map(({ name, title, photoUrl }) => {
					const { firstName, lastName } = splitPersonName(name);
					return (
						<CoachCard
							key={`${name}-${title}`}
							firstName={firstName}
							lastName={lastName}
							role={title}
							photoUrl={photoUrl ?? placeholderPhotoUrl}
							photoAlt={name}
						/>
					);
				})}
			</div>
		</section>
	);
}
