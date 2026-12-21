import { expect, test } from '@playwright/test';

test.describe('Contact page', () => {
	test('shows the join the club section and the three message types', async ({ page }) => {
		await page.goto('/contact');

		await expect(page.getByRole('heading', { name: 'Join the club', level: 2 })).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Send us a message', level: 2 })).toBeVisible();

		const tabs = page.getByRole('tab');
		await expect(tabs).toHaveText(['General', 'Sponsor', 'Program']);
	});

	test('selects the message type from an old link', async ({ page }) => {
		await page.goto('/contact?type=sponsor');

		await expect(page.getByRole('tab', { name: 'Sponsor' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
	});

	test('falls back to general for an old player link', async ({ page }) => {
		await page.goto('/contact?type=player');

		await expect(page.getByRole('tab', { name: 'General' })).toHaveAttribute(
			'aria-selected',
			'true'
		);
	});
});
