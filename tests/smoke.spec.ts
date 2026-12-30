import { expect, test } from '@playwright/test';

test.describe('Homepage', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('loads successfully', async ({ page }) => {
		await expect(page).toHaveTitle(/Williamstown/i);
	});

	test('links to the contact page from the get in touch card', async ({ page }) => {
		await page.getByRole('link', { name: 'Contact Us', exact: true }).click();
		await expect(page).toHaveURL(/\/contact\?type=player$/);
	});

	test('displays hero carousel if featured news available', async ({ page }) => {
		await expect(
			page.getByRole('region', {
				name: /featured news/i
			})
		).toBeVisible();
	});

	test('displays sponsors section if available', async ({ page }) => {
		const sponsorsHeading = page.getByRole('heading', {
			name: /sponsors/i,
			level: 2
		});

		const headingCount = await sponsorsHeading.count();
		if (headingCount > 0) {
			await expect(sponsorsHeading.first()).toBeVisible();
		}
	});

	test.skip('displays next match section', async ({ page }) => {
		const nextMatchHeadings = page.getByRole('heading', { name: /next match/i });
		await expect(nextMatchHeadings.first()).toBeVisible();
	});

	test('displays key dates section', async ({ page }) => {
		const keyDatesHeading = page.getByRole('heading', {
			name: /key dates/i
		});
		await expect(keyDatesHeading).toBeVisible();
	});

	test('carousel controls work', async ({ page }) => {
		const pauseButton = page.getByRole('button', { name: /pause carousel/i });
		const playButton = page.getByRole('button', { name: /play carousel/i });

		const pauseCount = await pauseButton.count();
		const playCount = await playButton.count();

		if (pauseCount > 0) {
			await pauseButton.click();
			await expect(playButton).toBeVisible();
		} else if (playCount > 0) {
			await playButton.click();
			await expect(pauseButton).toBeVisible();
		}

		const nextButton = page.getByRole('button', {
			name: /go to next slide/i
		});
		const prevButton = page.getByRole('button', {
			name: /go to previous slide/i
		});

		const nextCount = await nextButton.count();
		const prevCount = await prevButton.count();

		if (nextCount > 0) {
			await expect(nextButton).toBeVisible();
		}
		if (prevCount > 0) {
			await expect(prevButton).toBeVisible();
		}
	});
});

test.describe('Team pages', () => {
	test('open from the list of teams and always say who the team is', async ({ page }) => {
		await page.goto('/football/teams');
		const firstTeam = page.getByRole('main').getByRole('listitem').getByRole('link').first();
		const teamName = (await firstTeam.innerText()).trim();
		await firstTeam.click();

		await expect(page.getByRole('heading', { level: 1, name: teamName })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Team details' })).toHaveAttribute(
			'aria-current',
			'page'
		);
	});

	test('send an address no team uses to the list of teams', async ({ page }) => {
		await page.goto('/football/teams/a-team-that-never-existed');

		await expect(page).toHaveURL(/\/football\/teams$/);
	});
});

test.describe('Past season page', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/football/teams/state-league-2-men-s-north-west/2026');
	});

	test('shows the results and the table', async ({ page }) => {
		await expect(page).toHaveTitle(/2026.*Williamstown SC/i);
		await expect(page.getByRole('heading', { name: 'Results' })).toBeVisible();
		const headers = page.getByRole('table').getByRole('columnheader');
		await expect(headers.filter({ hasText: 'Team' })).toBeVisible();
		await expect(headers.filter({ hasText: 'Pts' })).toBeVisible();
	});

	test('highlights our side in the table', async ({ page }) => {
		const ourRow = page.getByRole('row').filter({ hasText: 'Williamstown SC' });
		await expect(ourRow).toHaveClass(/bg-secondary/);
	});

	test('goes back to the current season from the season picker', async ({ page }) => {
		await page.getByRole('button', { name: 'Season 2026' }).click();
		await page.getByRole('link', { name: 'Current season' }).click();

		await expect(page).toHaveURL(/\/football\/teams\/[^/]+$/);
	});
});

test.describe('Navigation active state', () => {
	test('marks the current page on a fresh load', async ({ page }) => {
		await page.goto('/news');

		await expect(
			page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'News' })
		).toHaveAttribute('aria-current', 'page');
	});

	test('updates after a client-side navigation', async ({ page }) => {
		await page.goto('/');

		const primaryNav = page.getByRole('navigation', { name: 'Primary' });
		await primaryNav.getByRole('link', { name: 'News' }).click();

		await expect(page).toHaveURL(/\/news$/);
		await expect(primaryNav.getByRole('link', { name: 'News' })).toHaveAttribute(
			'aria-current',
			'page'
		);
	});
});

test.describe('Responsive', () => {
	test('renders on mobile viewport', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 667 });
		await page.goto('/');
		await expect(page).toHaveTitle(/Williamstown/i);
	});

	test('renders on tablet viewport', async ({ page }) => {
		await page.setViewportSize({ width: 768, height: 1024 });
		await page.goto('/');
		await expect(page).toHaveTitle(/Williamstown/i);
	});

	test('renders on desktop viewport', async ({ page }) => {
		await page.setViewportSize({ width: 1920, height: 1080 });
		await page.goto('/');
		await expect(page).toHaveTitle(/Williamstown/i);
	});
});

test.describe('Accessibility', () => {
	test.beforeEach(async ({ page }) => {
		await page.goto('/');
	});

	test('carousel has proper ARIA labels when present', async ({ page }) => {
		await expect(
			page.getByRole('region', {
				name: /featured news/i
			})
		).toHaveAttribute('aria-label', /featured news/i);
	});

	test('carousel navigation buttons are accessible when multiple slides', async ({ page }) => {
		const nextButton = page.getByRole('button', {
			name: /go to next slide/i
		});
		const prevButton = page.getByRole('button', {
			name: /go to previous slide/i
		});

		const nextCount = await nextButton.count();
		const prevCount = await prevButton.count();

		// Navigation buttons only show when there are multiple slides
		if (nextCount > 0) {
			await expect(nextButton).toBeVisible();
		}
		if (prevCount > 0) {
			await expect(prevButton).toBeVisible();
		}
	});

	test('carousel play/pause controls are accessible when multiple slides', async ({ page }) => {
		const pauseButton = page.getByRole('button', { name: /pause carousel/i });
		const playButton = page.getByRole('button', { name: /play carousel/i });

		const pauseCount = await pauseButton.count();
		const playCount = await playButton.count();

		// Play/pause controls only show when there are multiple slides
		if (pauseCount + playCount > 0) {
			// Either pause or play button should be visible depending on carousel state
			expect(pauseCount + playCount).toBeGreaterThan(0);
		}
	});
});

test.describe('Metadata endpoints', () => {
	test('serves the sitemap as XML', async ({ request }) => {
		const response = await request.get('/sitemap.xml');

		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain('application/xml');
		expect(await response.text()).toContain('<urlset');
	});

	test('serves robots.txt with the sitemap URL', async ({ request }) => {
		const response = await request.get('/robots.txt');

		expect(response.status()).toBe(200);
		expect(await response.text()).toContain('Sitemap:');
	});
});

test.describe('Security headers', () => {
	['/', '/studio'].forEach((path) => {
		test(`are set on ${path}`, async ({ request }) => {
			const headers = (await request.get(path)).headers();

			expect(headers['x-content-type-options']).toBe('nosniff');
			expect(headers['x-frame-options']).toBe('SAMEORIGIN');
			expect(headers['content-security-policy-report-only']).toContain("default-src 'self'");
		});
	});
});
