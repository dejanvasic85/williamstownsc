import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getKeyDates, getNextKeyDate } from './keyDatesService';

const { readMock } = vi.hoisted(() => ({ readMock: vi.fn() }));

vi.mock('@/lib/stadly/stadlyClient', () => ({ readFromStadly: readMock }));

const tenantValue = { slug: 'williamstown' } as Tenant;

function toEvent(date: string) {
	return {
		title: date,
		date,
		startsAt: null,
		endsAt: null,
		place: null,
		description: null,
		linkUrl: null,
		cancelled: false
	};
}

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-12-28T00:00:00Z') });
});

afterEach(() => {
	vi.useRealTimers();
});

it('keeps past events on the page and picks the next one for the homepage', async () => {
	const events = ['2025-01-01', '2026-11-12', '2027-03-20'].map(toEvent);
	readMock.mockResolvedValue({ ok: true, value: { events } });

	const keyDates = await getKeyDates(tenantValue);
	expect(keyDates.ok && keyDates.value.map((item) => item.date)).toEqual([
		'2026-11-12',
		'2027-03-20'
	]);
	await expect(getNextKeyDate(tenantValue)).resolves.toMatchObject({ date: '2027-03-20' });
});

it('passes on a failed read, and shows no next date', async () => {
	const failure = { ok: false, error: 'unavailable' };
	readMock.mockResolvedValue(failure);

	await expect(getKeyDates(tenantValue)).resolves.toEqual(failure);
	await expect(getNextKeyDate(tenantValue)).resolves.toBeNull();
});
