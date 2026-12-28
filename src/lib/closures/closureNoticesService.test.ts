import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getClosureNotices } from './closureNoticesService';

const { readMock } = vi.hoisted(() => ({ readMock: vi.fn() }));

vi.mock('@/lib/stadly/stadlyClient', () => ({ readFromStadly: readMock }));

const tenantValue = { slug: 'williamstown' } as Tenant;

beforeEach(() => {
	vi.useFakeTimers({ now: new Date('2026-07-04T00:30:00Z') });
});

afterEach(() => {
	vi.useRealTimers();
});

it('turns the closures into notices', async () => {
	const closure = {
		id: 'gcl_1',
		ground: 'JT Gray Reserve',
		pitches: [],
		startsOn: '2026-07-04',
		endsOn: '2026-07-04',
		reason: 'Waterlogged'
	};
	readMock.mockResolvedValue({ ok: true, value: { closures: [closure] } });

	await expect(getClosureNotices(tenantValue)).resolves.toMatchObject([
		{ message: 'JT Gray Reserve closed Sat 4 Jul: Waterlogged', type: 'alert' }
	]);
});

it('shows no notice when stadly cannot be read', async () => {
	readMock.mockResolvedValue({ ok: false, error: 'unavailable' });

	await expect(getClosureNotices(tenantValue)).resolves.toEqual([]);
});
