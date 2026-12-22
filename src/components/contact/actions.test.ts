import * as Sentry from '@sentry/nextjs';
import { beforeEach, expect, it, vi } from 'vitest';
import { getTenantFromHeaders } from '@/tenants/request';
import { submitContactForm } from './actions';

vi.mock('@sentry/nextjs', () => ({ captureException: vi.fn() }));
vi.mock('@/lib/contact/contactFormService', () => ({ submitEnquiry: vi.fn() }));
vi.mock('@/tenants/request', () => ({ getTenantFromHeaders: vi.fn() }));

beforeEach(() => {
	vi.resetAllMocks();
});

it('reports an unexpected error and shows a general message', async () => {
	const error = new Error('config missing');
	vi.mocked(getTenantFromHeaders).mockRejectedValue(error);

	await expect(submitContactForm(null, new FormData())).resolves.toEqual({
		success: false,
		message: 'Something went wrong. Please try again later.'
	});
	expect(Sentry.captureException).toHaveBeenCalledWith(error);
});
