import { expect, test } from '@playwright/test';

test.describe('Phase 4: Discovery, Near Me, Map & Guest Job Match', () => {
  test('E2E-5: Workers search, trade filter, geolocation Near me sorted ascending, map toggle', async ({
    context,
    page,
  }) => {
    await context.grantPermissions(['geolocation']);
    // Kothrud coordinates
    await context.setGeolocation({ latitude: 18.5074, longitude: 73.8077 });

    await page.goto('/workers');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Find Skilled Workers');

    await page.getByRole('button', { name: 'Near me' }).click();
    await expect(page.getByText(/km away/).first()).toBeVisible();

    const distances = await page.getByText(/km away/).allInnerTexts();
    const numeric = distances.map((txt) => parseFloat(txt));
    for (let i = 1; i < numeric.length; i += 1) {
      expect(numeric[i]).toBeGreaterThanOrEqual(numeric[i - 1]);
    }

    await page.getByRole('button', { name: 'Plumber', exact: true }).click();
    await expect(page.getByText('Ramesh Shinde')).toBeVisible();

    await page.getByRole('button', { name: 'Map' }).click();
    await expect(page.getByTestId('workers-map')).toBeVisible();
  });

  test('E2E-6: Guest job post returns 5 ranked match cards with reasons', async ({ page }) => {
    await page.goto('/jobs/new');
    await page.getByLabel(/What work needs to be done/).fill(
      'Need plumber in Kothrud for kitchen sink pipe leakage and mixer tap install'
    );
    await page.getByLabel(/Pune Area/).selectOption('Kothrud');
    await page.getByLabel(/Estimated Budget/).fill('1500');
    await page.getByLabel(/Your Name/).fill('Sneha');

    await page.getByRole('button', { name: /Post Job & Find Best Workers/ }).click();

    await expect(page.getByRole('heading', { name: /Top Matched Workers/ })).toBeVisible();
    const cards = page.getByTestId('match-card');
    await expect(cards).toHaveCount(5);
    await expect(cards.first()).toContainText('Match');
  });
});
