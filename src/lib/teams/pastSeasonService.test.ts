import { beforeEach, expect, it, vi } from 'vitest';
import { fail, ok } from '@/lib/result';
import type { StadlySeason, StadlyTeam } from '@/lib/stadly/stadlyTeamSchema';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { findMovedTeamHref, getPastSeason, getPastSeasonOptions } from './pastSeasonService';
import { buildSeason, buildTeam } from './teamTestData';

const { readMock, resultsMock, tableMock } = vi.hoisted(() => ({
	readMock: vi.fn(),
	resultsMock: vi.fn(),
	tableMock: vi.fn()
}));

vi.mock('@/lib/stadly/stadlyClient', () => ({ readFromStadly: readMock }));
vi.mock('@/lib/matches/matchService', () => ({ getSeasonResults: resultsMock }));
vi.mock('@/lib/matches/tableService', () => ({ getTeamTable: tableMock }));

const tenantValue = { slug: 'williamstown' } as Tenant;
const seasonsValue = [buildSeason('2027', true), buildSeason('2026'), buildSeason('2025')];
const gapSeasonsValue = seasonsValue.filter(({ name }) => name !== '2026');
const playedValue = ok({ results: [{ id: 'result' }], isFinished: true });
const unplayedValue = ok({ results: [], isFinished: true });

function buildPastTeam(changes: Partial<StadlyTeam>): StadlyTeam {
	return buildTeam({
		status: 'past',
		primaryCompetition: {
			matchdayLeagueRef: 'league-1',
			matchdayTeamRef: 'us',
			leagueName: 'League',
			competitionName: 'Competition'
		},
		...changes
	});
}

const teamsBySeasonValue: Record<string, StadlyTeam[]> = {
	'2027': [
		buildTeam({
			id: 'now',
			slug: 'under-17-girls',
			history: [
				{ season: '2026', id: 'last', slug: 'under-16-girls' },
				{ season: '2025', id: 'before', slug: 'under-15-girls' }
			]
		})
	],
	'2026': [
		buildPastTeam({ id: 'last', slug: 'under-16-girls' }),
		buildPastTeam({ id: 'folded', slug: 'thirds' }),
		buildPastTeam({ id: 'no-league', slug: 'under-6', primaryCompetition: null })
	],
	'2025': [
		buildPastTeam({ id: 'before', slug: 'under-15-girls' }),
		buildPastTeam({ id: 'older-thirds', slug: 'thirds' })
	]
};

const currentOptionValue = {
	name: '2027',
	href: '/football/teams/under-17-girls',
	detail: 'Current season'
};
const lastOptionValue = {
	name: '2026',
	href: '/football/teams/under-16-girls/2026',
	detail: 'Results and table'
};

/** Stadly answers 404 for the teams of a season the club does not show. */
function showSeasons(seasons: StadlySeason[]) {
	readMock.mockImplementation(({ path }: { path: string }) => {
		const slug = path.split('/')[1];
		if (!slug) {
			return Promise.resolve(ok({ seasons }));
		}
		const isPublic = seasons.some((season) => season.slug === slug);
		return Promise.resolve(isPublic ? ok({ teams: teamsBySeasonValue[slug] }) : fail('refused'));
	});
}

beforeEach(() => {
	showSeasons(seasonsValue);
	resultsMock.mockResolvedValue(playedValue);
	tableMock.mockResolvedValue({ entries: [] });
});

it('lists the current season, then each earlier one under the name it had then', async () => {
	const past = await getPastSeason(tenantValue, {
		teamSlug: 'under-16-girls',
		seasonSlug: '2026'
	});

	expect(past).toMatchObject({
		ok: true,
		value: {
			currentOption: currentOptionValue,
			seasonOptions: [
				currentOptionValue,
				lastOptionValue,
				{ name: '2025', href: '/football/teams/under-15-girls/2025' }
			]
		}
	});
});

it('still shows the past of a squad that did not carry on', async () => {
	const past = await getPastSeason(tenantValue, { teamSlug: 'thirds', seasonSlug: '2026' });

	expect(past).toMatchObject({
		ok: true,
		value: { currentOption: null, seasonOptions: [{ name: '2026' }] }
	});
});

it('leaves out a season with no results', async () => {
	resultsMock.mockResolvedValue(unplayedValue);

	await expect(
		getPastSeasonOptions(tenantValue, teamsBySeasonValue['2027'][0].history)
	).resolves.toEqual([]);
	await expect(
		getPastSeason(tenantValue, { teamSlug: 'under-16-girls', seasonSlug: '2026' })
	).resolves.toEqual(fail('not-found'));
});

it.each([
	['a season that is not public', 'under-16-girls', '2028', 'not-found'],
	['a name that season did not use', 'under-17-girls', '2026', 'not-found'],
	['a team without a league', 'under-6', '2026', 'not-found'],
	['the current season', 'under-17-girls', '2027', 'current-season']
])('refuses %s', async (_case, teamSlug, seasonSlug, error) => {
	await expect(getPastSeason(tenantValue, { teamSlug, seasonSlug })).resolves.toEqual(fail(error));
});

it('never reads a season Stadly did not list', async () => {
	readMock.mockClear();

	await getPastSeason(tenantValue, { teamSlug: 'x', seasonSlug: '../forms' });

	expect(readMock.mock.calls.map(([{ path }]) => path as string)).not.toContain(
		'seasons/../forms/teams'
	);
});

it('tells an outage from a missing season', async () => {
	resultsMock.mockResolvedValue(fail('unavailable'));

	await expect(
		getPastSeason(tenantValue, { teamSlug: 'under-16-girls', seasonSlug: '2026' })
	).resolves.toEqual(fail('unavailable'));
	await expect(findMovedTeamHref(tenantValue, 'thirds')).resolves.toEqual(fail('unavailable'));
	await expect(
		getPastSeasonOptions(tenantValue, teamsBySeasonValue['2027'][0].history)
	).resolves.toEqual([]);
});

it.each(['no-api-key', 'refused', 'unknown-shape', 'unavailable'])(
	'passes on a %s failure from Stadly',
	async (error) => {
		readMock.mockResolvedValue(fail(error));

		await expect(
			getPastSeason(tenantValue, { teamSlug: 'thirds', seasonSlug: '2026' })
		).resolves.toEqual(fail(error));
		await expect(findMovedTeamHref(tenantValue, 'thirds')).resolves.toEqual(fail(error));
		await expect(
			getPastSeasonOptions(tenantValue, teamsBySeasonValue['2027'][0].history)
		).resolves.toEqual([]);
	}
);

it.each([
	['thirds', '/football/teams/thirds/2026'],
	['under-15-girls', '/football/teams/under-15-girls/2025'],
	['under-6', '/football/teams'],
	['never-existed', '/football/teams']
])('sends the old address %s to %s', async (slug, href) => {
	await expect(findMovedTeamHref(tenantValue, slug)).resolves.toEqual(ok(href));
});

it('leaves out a season the club turned off, and keeps the ones around it', async () => {
	showSeasons(gapSeasonsValue);

	const past = await getPastSeason(tenantValue, {
		teamSlug: 'under-15-girls',
		seasonSlug: '2025'
	});

	expect(past).toMatchObject({
		ok: true,
		value: {
			currentOption: currentOptionValue,
			seasonOptions: [{ name: '2027' }, { name: '2025' }]
		}
	});
	await expect(
		getPastSeason(tenantValue, { teamSlug: 'under-16-girls', seasonSlug: '2026' })
	).resolves.toEqual(fail('not-found'));
	await expect(findMovedTeamHref(tenantValue, 'thirds')).resolves.toEqual(
		ok('/football/teams/thirds/2025')
	);
});

it('moves a team to its past season once a newer season is on', async () => {
	showSeasons([buildSeason('2026', true)]);
	await expect(
		getPastSeason(tenantValue, { teamSlug: 'thirds', seasonSlug: '2026' })
	).resolves.toEqual(fail('current-season'));

	showSeasons(seasonsValue);
	await expect(findMovedTeamHref(tenantValue, 'thirds')).resolves.toEqual(
		ok('/football/teams/thirds/2026')
	);
});

it('has no past seasons while the club shows none', async () => {
	showSeasons([]);

	await expect(
		getPastSeason(tenantValue, { teamSlug: 'thirds', seasonSlug: '2026' })
	).resolves.toEqual(fail('not-found'));
	await expect(findMovedTeamHref(tenantValue, 'thirds')).resolves.toEqual(ok('/football/teams'));
});
