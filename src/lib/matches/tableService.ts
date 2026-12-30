import * as Sentry from '@sentry/nextjs';
import logger from '@/lib/logger';
import { getMatchdayTableForLeague } from '@/lib/matchday/matchdayTableService';
import type { StadlyCompetition } from '@/lib/stadly/stadlyTeamSchema';
import type { TableData } from '@/types/table';

const log = logger.child({ service: 'tableService' });

/** Null when the team has no league yet, its league has no table, or Matchday is down. */
export async function getTeamTable(
	competition: StadlyCompetition | null
): Promise<TableData | null> {
	if (!competition) {
		return null;
	}

	const leagueId = competition.matchdayLeagueRef;
	try {
		return await getMatchdayTableForLeague(leagueId);
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error, leagueId }, 'failed to load matchday table');
		return null;
	}
}
