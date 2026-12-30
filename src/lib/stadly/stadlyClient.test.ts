import * as Sentry from '@sentry/nextjs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { readFromStadly } from './stadlyClient';

const { getSecretMock } = vi.hoisted(() => ({ getSecretMock: vi.fn() }));

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));
vi.mock('@/tenants/secrets/tenantSecrets', () => ({ getOptionalTenantSecret: getSecretMock }));

const requestValue = {
	tenant: { slug: 'williamstown' } as Tenant,
	resource: 'events' as const,
	schema: z.object({ events: z.array(z.string()) }),
	revalidateSeconds: 60
};
const fetchMock = vi.fn();

beforeEach(() => {
	getSecretMock.mockReturnValue('api-key');
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

it('sends the club key and returns the list', async () => {
	fetchMock.mockResolvedValue(Response.json({ events: ['Big Draw'] }));

	await expect(readFromStadly(requestValue)).resolves.toEqual({
		ok: true,
		value: { events: ['Big Draw'] }
	});
	expect(fetchMock).toHaveBeenCalledWith(
		'https://www.stadly.com.au/api/events',
		expect.objectContaining({
			headers: { authorization: 'Bearer api-key' },
			next: { revalidate: 60, tags: ['williamstown:stadly-events'] }
		})
	);
});

it('reads a list from another path under the same tag', async () => {
	fetchMock.mockResolvedValue(Response.json({ events: [] }));

	await readFromStadly({ ...requestValue, path: 'seasons/2027/events' });

	expect(fetchMock).toHaveBeenCalledWith(
		'https://www.stadly.com.au/api/seasons/2027/events',
		expect.objectContaining({
			next: { revalidate: 60, tags: ['williamstown:stadly-events'] }
		})
	);
});

it('makes no request without a key', async () => {
	getSecretMock.mockReturnValue(undefined);

	await expect(readFromStadly(requestValue)).resolves.toEqual({ ok: false, error: 'no-api-key' });
	expect(fetchMock).not.toHaveBeenCalled();
});

it('fails when stadly refuses the key', async () => {
	fetchMock.mockResolvedValue(Response.json({ error: 'unknown-key' }, { status: 401 }));

	await expect(readFromStadly(requestValue)).resolves.toEqual({ ok: false, error: 'refused' });
});

it('fails on a shape it does not know', async () => {
	fetchMock.mockResolvedValue(Response.json({ events: 'none' }));

	await expect(readFromStadly(requestValue)).resolves.toEqual({
		ok: false,
		error: 'unknown-shape'
	});
});

it('reports a failed request', async () => {
	const error = new Error('network down');
	fetchMock.mockRejectedValue(error);

	await expect(readFromStadly(requestValue)).resolves.toEqual({ ok: false, error: 'unavailable' });
	expect(Sentry.captureException).toHaveBeenCalledWith(error);
});
