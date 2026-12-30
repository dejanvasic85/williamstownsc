import type { StadlyPlayer } from '@/lib/stadly/stadlyTeamSchema';
import { groupPlayers } from '@/lib/teams/playerGroupService';
import { placeholderPhotoUrl, splitPersonName } from '@/lib/transformers/personTransformer';
import { PlayerCard } from './PlayerCard';

type PlayerGridProps = {
	players: StadlyPlayer[];
};

export function PlayerGrid({ players }: PlayerGridProps) {
	return (
		<div className="mt-10 space-y-16">
			{groupPlayers(players).map((group) => (
				<section key={group.label} className="space-y-8">
					<h2 className="text-2xl font-black tracking-wide uppercase">{group.label}</h2>
					<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
						{group.players.map(({ name, position, squadNumber, captaincy, photoUrl }) => {
							const { firstName, lastName } = splitPersonName(name);
							return (
								<PlayerCard
									key={`${name}-${squadNumber ?? ''}`}
									firstName={firstName}
									lastName={lastName}
									squadNumber={squadNumber}
									position={position}
									photoUrl={photoUrl ?? placeholderPhotoUrl}
									photoAlt={name}
									isCaptain={captaincy === 'captain'}
									isViceCaptain={captaincy === 'vice_captain'}
								/>
							);
						})}
					</div>
				</section>
			))}
		</div>
	);
}
