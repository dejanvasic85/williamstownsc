import { expect, test } from '@playwright/test';

test.describe('Key Dates Page', () => {
	test('renders without client-side navigation errors', async ({ page }) => {
		const pageErrors: string[] = [];

		page.on('pageerror', (error) => {
			pageErrors.push(error.message);
		});

		await page.goto('/key-dates');

		await expect(page).toHaveTitle(/Williamstown/i);
		await expect(page.getByRole('heading', { name: /key dates/i })).toBeVisible();

		// The dates come from Stadly, and CI has no key for it, so either outcome is right.
		const firstKeyDate = page.locator('article[id^="key-date-"]').first();
		const emptyMessage = page.getByText(/announced soon|can't load the key dates/);
		await expect(firstKeyDate.or(emptyMessage)).toBeVisible();

		expect(pageErrors).toEqual([]);
	});
});
