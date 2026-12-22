import { describe, expect, it } from 'vitest';
import { type MatchdayWebhookDependencies, handleMatchdayWebhook } from './matchdayWebhookService';

const webhookSecret = 'whsec_test';
const changedBody = JSON.stringify({
	leagueId: 'lea_abc123',
	hasChanges: true,
	crawledAt: '2026-08-29T12:00:00.000Z'
});

async function createSignatureHeader(body: string): Promise<string> {
	const key = await crypto.subtle.importKey(
		'raw',
		new TextEncoder().encode(webhookSecret),
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
	const signatureHex = Array.from(new Uint8Array(signature), (byte) =>
		byte.toString(16).padStart(2, '0')
	).join('');
	return `sha256=${signatureHex}`;
}

function createDependencies(revalidatedLeagues: string[]): MatchdayWebhookDependencies {
	return {
		webhookSecret,
		revalidateLeague: (leagueId) => revalidatedLeagues.push(leagueId)
	};
}

describe('Matchday webhook delivery', () => {
	it('revalidates the posted league when authenticated changes exist', async () => {
		const revalidatedLeagues: string[] = [];
		const result = await handleMatchdayWebhook(createDependencies(revalidatedLeagues), {
			rawBody: changedBody,
			signatureHeader: await createSignatureHeader(changedBody)
		});

		expect(result).toEqual({
			ok: true,
			value: { payload: JSON.parse(changedBody), revalidated: true }
		});
		expect(revalidatedLeagues).toEqual(['lea_abc123']);
	});

	it('accepts an unchanged league without revalidation', async () => {
		const revalidatedLeagues: string[] = [];
		const body = JSON.stringify({
			leagueId: 'lea_abc123',
			hasChanges: false,
			crawledAt: '2026-08-29T12:00:00.000Z'
		});
		const result = await handleMatchdayWebhook(createDependencies(revalidatedLeagues), {
			rawBody: body,
			signatureHeader: await createSignatureHeader(body)
		});

		expect(result).toMatchObject({ ok: true, value: { revalidated: false } });
		expect(revalidatedLeagues).toEqual([]);
	});

	it('rejects an invalid signature before revalidation', async () => {
		const revalidatedLeagues: string[] = [];
		const result = await handleMatchdayWebhook(createDependencies(revalidatedLeagues), {
			rawBody: changedBody,
			signatureHeader: 'sha256=00'
		});

		expect(result).toEqual({ ok: false, error: 'unauthorized' });
		expect(revalidatedLeagues).toEqual([]);
	});

	it('rejects a signed malformed payload before revalidation', async () => {
		const revalidatedLeagues: string[] = [];
		const body = JSON.stringify({ leagueId: 'lea_abc123', hasChanges: 'yes' });
		const result = await handleMatchdayWebhook(createDependencies(revalidatedLeagues), {
			rawBody: body,
			signatureHeader: await createSignatureHeader(body)
		});

		expect(result).toEqual({ ok: false, error: 'invalid-payload' });
		expect(revalidatedLeagues).toEqual([]);
	});

	it('rejects a signed body that is not JSON', async () => {
		const body = 'not json';
		const result = await handleMatchdayWebhook(createDependencies([]), {
			rawBody: body,
			signatureHeader: await createSignatureHeader(body)
		});

		expect(result).toEqual({ ok: false, error: 'invalid-payload' });
	});
});
