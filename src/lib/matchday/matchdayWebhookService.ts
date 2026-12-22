import { verifyWebhookSignature } from 'matchday-sdk';
import { z } from 'zod';
import { type Result, fail, ok } from '@/lib/result';

const leagueIdPattern = /^lea_[A-Za-z0-9_-]+$/;
const maximumLeagueIdLength = 200;

const matchdayWebhookPayloadSchema = z.object({
	leagueId: z
		.string()
		.max(maximumLeagueIdLength)
		.regex(leagueIdPattern, 'League ID must be a Matchday league ID'),
	hasChanges: z.boolean(),
	crawledAt: z.iso.datetime({ offset: true })
});

export type MatchdayWebhookPayload = z.infer<typeof matchdayWebhookPayloadSchema>;

export type MatchdayWebhookDependencies = {
	webhookSecret: string;
	revalidateLeague: (leagueId: string) => void;
};

export type MatchdayWebhookInput = {
	rawBody: string;
	signatureHeader: string | null;
};

export type AcceptedMatchdayWebhook = {
	payload: MatchdayWebhookPayload;
	revalidated: boolean;
};

export type MatchdayWebhookError = 'unauthorized' | 'invalid-payload';

export type MatchdayWebhookResult = Result<AcceptedMatchdayWebhook, MatchdayWebhookError>;

function parseWebhookPayload(rawBody: string): MatchdayWebhookPayload | null {
	try {
		const result = matchdayWebhookPayloadSchema.safeParse(JSON.parse(rawBody));
		return result.success ? result.data : null;
	} catch {
		return null;
	}
}

export async function handleMatchdayWebhook(
	dependencies: MatchdayWebhookDependencies,
	input: MatchdayWebhookInput
): Promise<MatchdayWebhookResult> {
	const isValidSignature = await verifyWebhookSignature(
		input.rawBody,
		input.signatureHeader,
		dependencies.webhookSecret
	);

	if (!isValidSignature) {
		return fail('unauthorized');
	}

	const payload = parseWebhookPayload(input.rawBody);
	if (!payload) {
		return fail('invalid-payload');
	}

	if (payload.hasChanges) {
		dependencies.revalidateLeague(payload.leagueId);
	}

	return ok({ payload, revalidated: payload.hasChanges });
}
