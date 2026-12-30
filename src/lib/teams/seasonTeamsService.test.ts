import { beforeEach, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { findTeamFollowing, getCurrentTeam, searchTeams } from './currentTeamService';
import { getCurrentSeasonTeams } from './seasonTeamsService';
import { buildSeason, buildTeam } from './teamTestData';

const { readMock } = vi.hoisted(() => ({ readMock: vi.fn() }));

vi.mock('@/lib/stadly/stadlyClient', () => ({ readFromStadly: readMock }));

const tenantValue = { slug: 'williamstown' } as Tenant;
const seasonValue = buildSeason('2027', true);
const teamValue = buildTeam({
	history: [{ season: '2026', id: 'team-0', slug: 'under-15-girls' }]
});

type StadlyReply = { seasons?: object; teams?: object };

function replyWith({ seasons, teams }: StadlyReply) {
	readMock.mockImplementation(({ path }: { path: string }) =>
		Promise.resolve(path === 'seasons' ? seasons : teams)
	);
}

beforeEach(() => {
	replyWith({
		seasons: { ok: true, value: { seasons: [seasonValue, buildSeason('2026')] } },
		teams: { ok: true, value: { season: seasonValue, teams: [teamValue] } }
	});
});

it("reads the teams of the club's current season", async () => {
	await expect(getCurrentSeasonTeams(tenantValue)).resolves.toEqual({
		ok: true,
		value: { season: seasonValue, teams: [teamValue] }
	});
	expect(readMock).toHaveBeenLastCalledWith(
		expect.objectContaining({ resource: 'teams', path: 'seasons/2027/teams' })
	);
});

it('has no teams until the club picks a season', async () => {
	replyWith({ seasons: { ok: true, value: { seasons: [] } } });

	await expect(getCurrentSeasonTeams(tenantValue)).resolves.toEqual({
		ok: true,
		value: { season: null, teams: [] }
	});
});

it.each(['no-api-key', 'refused', 'unknown-shape', 'unavailable'])(
	'passes on a %s failure from either list',
	async (error) => {
		replyWith({ seasons: { ok: false, error } });
		await expect(getCurrentTeam(tenantValue, teamValue.slug)).resolves.toEqual({
			ok: false,
			error
		});

		replyWith({
			seasons: { ok: true, value: { seasons: [seasonValue] } },
			teams: { ok: false, error }
		});
		await expect(getCurrentTeam(tenantValue, teamValue.slug)).resolves.toEqual({
			ok: false,
			error
		});
		await expect(findTeamFollowing(tenantValue, teamValue.slug)).resolves.toBeNull();
	}
);

it('finds a team by its address this season only', async () => {
	await expect(getCurrentTeam(tenantValue, 'under-16-girls')).resolves.toEqual({
		ok: true,
		value: { season: seasonValue, team: teamValue }
	});
	await expect(getCurrentTeam(tenantValue, 'under-15-girls')).resolves.toEqual({
		ok: false,
		error: 'not-found'
	});
});

it('follows a squad from the name it used last season', async () => {
	await expect(findTeamFollowing(tenantValue, 'under-15-girls')).resolves.toBe(teamValue);
	await expect(findTeamFollowing(tenantValue, 'under-9-girls')).resolves.toBeNull();
});

it('searches team names by every word', async () => {
	await expect(searchTeams(tenantValue, 'girls 16')).resolves.toEqual([teamValue]);
	await expect(searchTeams(tenantValue, 'boys 16')).resolves.toEqual([]);
});
