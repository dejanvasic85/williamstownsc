import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getKeyDates } from './keyDatesService';

const { readMock, sanityMock } = vi.hoisted(() => ({ readMock: vi.fn(), sanityMock: vi.fn() }));

vi.mock('@/lib/stadly/stadlyClient', () => ({ readFromStadly: readMock }));
vi.mock('@/lib/content/keyDates', () => ({ getSanityKeyDates: sanityMock }));

const tenantValue = { slug: 'williamstown' } as Tenant;
const sanityDateValue = { title: 'From Sanity', date: '2026-11-12' };
const stadlyEventValue = {
	title: 'From Stadly',
	date: '2027-03-20',
	startsAt: null,
	endsAt: null,
	place: null,
	description: null,
	linkUrl: null,
	cancelled: false
};

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-12-28T00:00:00Z') });
	sanityMock.mockResolvedValue([sanityDateValue]);
});

afterEach(() => {
	vi.useRealTimers();
});

it('shows Stadly events once there are some', async () => {
	readMock.mockResolvedValue({ ok: true, value: { events: [stadlyEventValue] } });

	const keyDates = await getKeyDates(tenantValue);
	expect(keyDates.map((item) => item.title)).toEqual(['From Stadly']);
});

it.each([
	['Stadly has none yet', { ok: true, value: { events: [] } }],
	['Stadly cannot be read', { ok: false, error: 'unavailable' }]
])('shows the Sanity dates when %s', async (_reason, result) => {
	readMock.mockResolvedValue(result);

	await expect(getKeyDates(tenantValue)).resolves.toEqual([sanityDateValue]);
});
