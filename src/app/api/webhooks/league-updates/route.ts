import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import * as Sentry from '@sentry/nextjs';
import { getMatchdayWebhookConfig } from '@/lib/config';
import logger from '@/lib/logger';
import { buildMatchdayLeagueCacheTag } from '@/lib/matchday/matchdayCacheService';
import {
	type AcceptedMatchdayWebhook,
	type MatchdayWebhookError,
	handleMatchdayWebhook
} from '@/lib/matchday/matchdayWebhookService';

const routePath = '/api/webhooks/league-updates';
const matchdaySignatureHeader = 'x-matchday-signature';
const log = logger.child({ route: routePath });

function revalidateLeague(leagueId: string): void {
	revalidateTag(buildMatchdayLeagueCacheTag(leagueId), { expire: 0 });
}

function createFailureResponse(error: MatchdayWebhookError): NextResponse {
	switch (error) {
		case 'unauthorized':
			log.warn('league update webhook signature rejected');
			return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
		case 'invalid-payload':
			log.warn('league update webhook payload rejected');
			return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
	}
}

function createAcceptedResponse({ payload, revalidated }: AcceptedMatchdayWebhook): NextResponse {
	const { leagueId, hasChanges, crawledAt } = payload;
	log.info({ leagueId, hasChanges, crawledAt, revalidated }, 'league update webhook accepted');
	return NextResponse.json({ accepted: true, leagueId, revalidated });
}

export async function POST(request: Request): Promise<NextResponse> {
	try {
		const rawBody = await request.text();
		const signatureHeader = request.headers.get(matchdaySignatureHeader);
		const { matchdayWebhookSecret } = getMatchdayWebhookConfig();
		const result = await handleMatchdayWebhook(
			{
				webhookSecret: matchdayWebhookSecret,
				revalidateLeague
			},
			{ rawBody, signatureHeader }
		);

		return result.ok ? createAcceptedResponse(result.value) : createFailureResponse(result.error);
	} catch (error) {
		Sentry.captureException(error);
		log.error({ err: error }, 'league update webhook failed');
		return NextResponse.json({ error: 'Failed to process webhook' }, { status: 500 });
	}
}
