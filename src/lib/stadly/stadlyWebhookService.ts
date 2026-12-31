import { z } from 'zod';
import { type Result, fail, ok } from '@/lib/result';
import type { StadlyResource } from '@/lib/stadly/stadlyCacheService';

const maximumTextLength = 200;
const shortTextSchema = z.string().min(1).max(maximumTextLength);

const stadlyChangeTypeSchema = z.enum([
	'seasons.changed',
	'teams.changed',
	'committee.changed',
	'events.changed',
	'closures.changed',
	'forms.changed'
]);

const stadlyChangeSchema = z.object({
	type: stadlyChangeTypeSchema,
	id: shortTextSchema,
	action: z.enum(['created', 'updated', 'deleted'])
});

/** A type Stadly added after this code was written. Nothing else in it is known. */
const newerChangeSchema = z.object({
	type: shortTextSchema.refine((type) => !stadlyChangeTypeSchema.safeParse(type).success)
});

const stadlyMessageSchema = z.union([stadlyChangeSchema, newerChangeSchema]);

type StadlyMessage = z.infer<typeof stadlyMessageSchema>;

export type StadlyWebhookInput = {
	/** The club's own secret. Null or empty turns the webhook off. */
	expectedSecret: string | null;
	givenSecret: string | null;
	rawBody: string;
};

export type AcceptedStadlyWebhook = {
	change: StadlyMessage;
	/** The list to refresh. Null for a type this site does not know. */
	resource: StadlyResource | null;
};

export type StadlyWebhookError = 'unauthorized' | 'invalid-payload';

function parseMessage(rawBody: string): StadlyMessage | null {
	try {
		const result = stadlyMessageSchema.safeParse(JSON.parse(rawBody));
		return result.success ? result.data : null;
	} catch {
		return null;
	}
}

function findChangedResource(type: StadlyMessage['type']): StadlyResource | null {
	switch (type) {
		case 'events.changed':
			return 'events';
		case 'forms.changed':
			return 'forms';
		case 'closures.changed':
			return 'closures';
		case 'committee.changed':
			return 'committee';
		// The season list and every season's teams share one tag, so this clears them all.
		case 'seasons.changed':
		case 'teams.changed':
			return 'teams';
		default:
			return null;
	}
}

export function readStadlyWebhook({
	expectedSecret,
	givenSecret,
	rawBody
}: StadlyWebhookInput): Result<AcceptedStadlyWebhook, StadlyWebhookError> {
	if (!expectedSecret || givenSecret !== expectedSecret) {
		return fail('unauthorized');
	}

	const change = parseMessage(rawBody);
	return change
		? ok({ change, resource: findChangedResource(change.type) })
		: fail('invalid-payload');
}
