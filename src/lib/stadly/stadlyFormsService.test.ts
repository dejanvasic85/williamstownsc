import * as Sentry from '@sentry/nextjs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { Tenant } from '@/tenants/schema/tenantSchema';
import { getOpenStadlyForms } from './stadlyFormsService';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));
vi.mock('@/tenants/secrets/tenantSecrets', () => ({ getOptionalTenantSecret: () => 'api-key' }));

const tenantValue = { slug: 'williamstown' } as Tenant;
const fetchMock = vi.fn();

beforeEach(() => {
	vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

it('reports a failed request and shows no forms', async () => {
	const error = new Error('network down');
	fetchMock.mockRejectedValue(error);

	await expect(getOpenStadlyForms(tenantValue)).resolves.toEqual([]);
	expect(Sentry.captureException).toHaveBeenCalledWith(error);
});
