import { resolvePersonPhoto, splitPersonName } from '@/lib/transformers/personTransformer';
import { type SanityImageProject, urlFor } from '@/sanity/lib/image';
import type { Player } from '@/types/team';
import { PlayerCard } from './PlayerCard';

interface PlayerGridProps {
	players: Player[];
	sanity: SanityImageProject;
}

type AreaOfPitch = 'goalkeeper' | 'defender' | 'midfielder' | 'forward';

const positionLabels: Record<AreaOfPitch, string> = {
	goalkeeper: 'Goalkeepers',
	defender: 'Defenders',
	midfielder: 'Midfielders',
	forward: 'Forwards'
};

const positionOrder: AreaOfPitch[] = ['goalkeeper', 'defender', 'midfielder', 'forward'];

export function PlayerGrid({ players, sanity }: PlayerGridProps) {
	const positionGroups = positionOrder
		.map((position) => ({
			position,
			positionPlayers: players
				.filter((player) => player.areaOfPitch === position)
				.sort((a, b) => (a.shirtNumber || 0) - (b.shirtNumber || 0))
		}))
		.filter(({ positionPlayers }) => positionPlayers.length > 0);

	return (
		<div className="space-y-16">
			{positionGroups.map(({ position, positionPlayers }) => {
				return (
					<section key={position} className="space-y-8">
						<h2 className="text-2xl font-black tracking-wide uppercase">
							{positionLabels[position]}
						</h2>
						<div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
							{positionPlayers.map((player) => {
								const { firstName, lastName } = splitPersonName(player.person.name);
								const photo = resolvePersonPhoto(player.photo, player.person.photo);
								return (
									<PlayerCard
										key={player.person._id}
										firstName={firstName}
										lastName={lastName}
										shirtNumber={player.shirtNumber || 0}
										position={player.position || ''}
										photoUrl={
											photo?.asset ? urlFor(sanity, photo).width(512).url() : '/img/player-alt.webp'
										}
										photoAlt={photo?.alt || player.person.name}
										isCaptain={player.isCaptain || false}
										isViceCaptain={player.isViceCaptain || false}
										intro={player.intro}
									/>
								);
							})}
						</div>
					</section>
				);
			})}
		</div>
	);
}
