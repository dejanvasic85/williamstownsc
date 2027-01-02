import { beforeEach, describe, expect, it, vi } from 'vitest';
import StudioPage from './page';

const getTenantFromHeadersMock = vi.hoisted(() => vi.fn());
const getPublishedSiteSettingsMock = vi.hoisted(() => vi.fn());

vi.mock('@/components/studio/ContentStudio', () => ({ ContentStudio: () => null }));
vi.mock('@/lib/content', () => ({ getPublishedSiteSettings: getPublishedSiteSettingsMock }));
vi.mock('@/tenants/request', () => ({ getTenantFromHeaders: getTenantFromHeadersMock }));
vi.mock('next/navigation', () => ({
	notFound: () => {
		throw new Error('not found');
	}
}));

beforeEach(() => {
	vi.clearAllMocks();
	getPublishedSiteSettingsMock.mockResolvedValue({ clubName: 'Mock Rovers' });
});

describe('StudioPage', () => {
	it.each(['projectone', 'projecttwo'])(
		'opens the project of the club being visited: %s',
		async (projectId) => {
			const tenant = { slug: 'mock', sanity: { projectId, dataset: 'production' } };
			getTenantFromHeadersMock.mockResolvedValue(tenant);

			const studio = await StudioPage();

			expect(studio.props).toEqual({ projectId, dataset: 'production', title: 'Mock Rovers' });
			expect(getPublishedSiteSettingsMock).toHaveBeenCalledWith(tenant);
		}
	);

	it('falls back to a plain title for a new project with no site settings', async () => {
		getPublishedSiteSettingsMock.mockResolvedValue(undefined);
		getTenantFromHeadersMock.mockResolvedValue({
			slug: 'mock',
			sanity: { projectId: 'projectone', dataset: 'production' }
		});

		expect((await StudioPage()).props.title).toBe('Content Studio');
	});

	it('is not found when no club resolves', async () => {
		getTenantFromHeadersMock.mockResolvedValue(null);

		await expect(StudioPage()).rejects.toThrow('not found');
		expect(getPublishedSiteSettingsMock).not.toHaveBeenCalled();
	});
});
