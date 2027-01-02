import * as Sentry from '@sentry/nextjs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { z } from 'zod';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { readFromStadly } from './stadlyClient';

const { getSecretMock, limitPageTimerMock } = vi.hoisted(() => ({
	getSecretMock: vi.fn(),
	limitPageTimerMock: vi.fn()
}));

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/pageTimerService', () => ({ limitPageTimer: limitPageTimerMock }));
vi.mock('@/tenants/secrets/tenantSecrets', () => ({ getOptionalTenantSecret: getSecretMock }));

const requestValue = {
	tenant: { slug: 'williamstown' } as Tenant,
	resource: 'events' as const,
	schema: z.object({ events: z.array(z.string()) })
};
const fetchMock = vi.fn();
const middayValue = new Date('2027-01-02T12:00:00+11:00');
const twoAmValue = new Date('2027-01-02T02:00:00+11:00');
const oneHourSeconds = 60 * 60;
const retrySeconds = 5 * 60;
const fiveHoursSeconds = 5 * 60 * 60;
const eightHoursSeconds = 8 * 60 * 60;

beforeEach(() => {
	vi.useFakeTimers({ now: middayValue, toFake: ['Date'] });
	getSecretMock.mockReturnValue('api-key');
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.useRealTimers();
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
			next: { revalidate: oneHourSeconds, tags: ['williamstown:stadly-events'] }
		})
	);
});

it('reads a list from another path under the same tag, on its own timer', async () => {
	fetchMock.mockResolvedValue(Response.json({ events: [] }));

	await readFromStadly({ ...requestValue, path: 'seasons/2027/events', revalidateSeconds: 60 });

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

it.each([
	['a shape it does not know', () => Response.json({ events: 'none' })],
	['a body that is not JSON', () => new Response('<html>')]
])('fails on %s, and lets that saved reply last minutes only', async (_, respond) => {
	fetchMock.mockImplementation(() => Promise.resolve(respond()));

	await expect(readFromStadly(requestValue)).resolves.toEqual({
		ok: false,
		error: 'unknown-shape'
	});
	expect(fetchMock).toHaveBeenLastCalledWith(
		'https://www.stadly.com.au/api/events',
		expect.objectContaining({ next: expect.objectContaining({ revalidate: retrySeconds }) })
	);
	expect(limitPageTimerMock).toHaveBeenCalledExactlyOnceWith(retrySeconds);
});

it('uses the good list when the second read finds one', async () => {
	fetchMock
		.mockResolvedValueOnce(Response.json({ events: 'none' }))
		.mockResolvedValueOnce(Response.json({ events: ['Big Draw'] }));

	await expect(readFromStadly(requestValue)).resolves.toEqual({
		ok: true,
		value: { events: ['Big Draw'] }
	});
});

it('reports a failed request', async () => {
	const error = new Error('network down');
	fetchMock.mockRejectedValue(error);

	await expect(readFromStadly(requestValue)).resolves.toEqual({ ok: false, error: 'unavailable' });
	expect(Sentry.captureException).toHaveBeenCalledWith(error);
});

it('leaves the page timer alone by day', async () => {
	fetchMock.mockResolvedValue(Response.json({ events: [] }));

	await readFromStadly(requestValue);

	expect(limitPageTimerMock).not.toHaveBeenCalled();
});

it('holds every list overnight, and the page until 7 AM', async () => {
	vi.setSystemTime(twoAmValue);
	fetchMock.mockResolvedValue(Response.json({ events: [] }));

	await readFromStadly({ ...requestValue, path: 'seasons/2026/teams' });

	expect(fetchMock).toHaveBeenCalledWith(
		'https://www.stadly.com.au/api/seasons/2026/teams',
		expect.objectContaining({
			next: { revalidate: eightHoursSeconds, tags: ['williamstown:stadly-events'] }
		})
	);
	expect(limitPageTimerMock).toHaveBeenCalledExactlyOnceWith(fiveHoursSeconds);
});

it.each([
	['a failed request by day', middayValue, () => Promise.reject(new Error('network down'))],
	['a failed request overnight', twoAmValue, () => Promise.reject(new Error('network down'))],
	['a refused request', twoAmValue, () => Promise.resolve(new Response(null, { status: 503 }))]
])('tries again within minutes after %s', async (_, now, respond) => {
	vi.setSystemTime(now);
	fetchMock.mockImplementation(respond);

	const result = await readFromStadly(requestValue);

	expect(result.ok).toBe(false);
	expect(limitPageTimerMock).toHaveBeenCalledExactlyOnceWith(retrySeconds);
});
