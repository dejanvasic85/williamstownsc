import { expect, it } from 'vitest';
import type { StadlyPlayer } from '@/lib/stadly/stadlyTeamSchema';
import { groupPlayers } from './playerGroupService';

function buildPlayer(
	name: string,
	position: StadlyPlayer['position'],
	squadNumber: number | null
): StadlyPlayer {
	return { name, position, squadNumber, captaincy: null, photoUrl: null };
}

it('orders by position then number, and never drops a player', () => {
	const groups = groupPlayers([
		buildPlayer('No position', null, 7),
		buildPlayer('No number', 'Defender', null),
		buildPlayer('Five', 'Defender', 5),
		buildPlayer('Two', 'Defender', 2),
		buildPlayer('Keeper', 'Goalkeeper', 1)
	]);

	expect(groups.map(({ label, players }) => [label, players.map(({ name }) => name)])).toEqual([
		['Goalkeepers', ['Keeper']],
		['Defenders', ['Two', 'Five', 'No number']],
		['Players', ['No position']]
	]);
});
