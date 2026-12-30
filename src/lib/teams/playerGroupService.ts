import type { StadlyPlayer } from '@/lib/stadly/stadlyTeamSchema';

export type PlayerGroup = {
	label: string;
	players: StadlyPlayer[];
};

type PositionGroup = { position: StadlyPlayer['position']; label: string };

const positionGroups: PositionGroup[] = [
	{ position: 'Goalkeeper', label: 'Goalkeepers' },
	{ position: 'Defender', label: 'Defenders' },
	{ position: 'Midfielder', label: 'Midfielders' },
	{ position: 'Forward', label: 'Forwards' },
	{ position: null, label: 'Players' }
];

function compareSquadNumbers(a: StadlyPlayer, b: StadlyPlayer): number {
	return (a.squadNumber ?? Infinity) - (b.squadNumber ?? Infinity) || 0;
}

/** Players by position, then squad number. Those with no position or number still show, last. */
export function groupPlayers(players: StadlyPlayer[]): PlayerGroup[] {
	return positionGroups
		.map(({ position, label }) => ({
			label,
			players: players
				.filter((player) => player.position === position)
				.toSorted(compareSquadNumbers)
		}))
		.filter((group) => group.players.length > 0);
}
