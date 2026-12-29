import { z } from 'zod';
import { type Result, fail, ok } from '@/lib/result';
import type { StadlyResource } from '@/lib/stadly/stadlyCacheService';

const maximumIdLength = 200;

const stadlyChangeSchema = z.object({
	type: z.enum([
		'teams.changed',
		'committee.changed',
		'events.changed',
		'closures.changed',
		'forms.changed'
	]),
	id: z.string().min(1).max(maximumIdLength),
	action: z.enum(['created', 'updated', 'deleted'])
});

export type StadlyChange = z.infer<typeof stadlyChangeSchema>;

export type StadlyWebhookInput = {
	/** The club's own secret. Null or empty turns the webhook off. */
	expectedSecret: string | null;
	givenSecret: string | null;
	rawBody: string;
};

export type AcceptedStadlyWebhook = {
	change: StadlyChange;
	/** The list to refresh. Null when the site does not read that list from stadly. */
	resource: StadlyResource | null;
};

export type StadlyWebhookError = 'unauthorized' | 'invalid-payload';

function parseChange(rawBody: string): StadlyChange | null {
	try {
		const result = stadlyChangeSchema.safeParse(JSON.parse(rawBody));
		return result.success ? result.data : null;
	} catch {
		return null;
	}
}

function findChangedResource(type: StadlyChange['type']): StadlyResource | null {
	switch (type) {
		case 'events.changed':
			return 'events';
		case 'forms.changed':
			return 'forms';
		case 'closures.changed':
			return 'closures';
		case 'committee.changed':
			return 'committee';
		case 'teams.changed':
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

	const change = parseChange(rawBody);
	return change
		? ok({ change, resource: findChangedResource(change.type) })
		: fail('invalid-payload');
}
