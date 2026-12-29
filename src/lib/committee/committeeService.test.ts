import { expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getCommittee } from './committeeService';

const { readMock } = vi.hoisted(() => ({ readMock: vi.fn() }));

vi.mock('@/lib/stadly/stadlyClient', () => ({ readFromStadly: readMock }));

const tenantValue = { slug: 'williamstown' } as Tenant;

it('keeps the order the club chose', async () => {
	const committee = ['Treasurer', 'President'].map((title) => ({
		id: title,
		name: 'Sam Example',
		title,
		photoUrl: null
	}));
	readMock.mockResolvedValue({ ok: true, value: { committee } });

	await expect(getCommittee(tenantValue)).resolves.toEqual({ ok: true, value: committee });
});

it.each(['no-api-key', 'refused', 'unknown-shape', 'unavailable'])(
	'passes on a %s failure',
	async (error) => {
		readMock.mockResolvedValue({ ok: false, error });

		await expect(getCommittee(tenantValue)).resolves.toEqual({ ok: false, error });
	}
);
