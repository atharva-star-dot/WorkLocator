import { expect, test } from '@playwright/test';

test.describe('Phase 5: Login-Free Verification & Impact Dashboard', () => {
  test('E2E-7: Worker requests verification -> unauthenticated customer confirms -> reuse rejected', async ({
    browser,
    page,
  }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /One-tap Demo Worker Login/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/worker/);

    const jobTitle = `E2E Bathroom Valve ${Date.now()}`;
    await page.locator('#verify-job-title').fill(jobTitle);
    await page.locator('#verify-customer').fill('Sneha');
    await page.getByRole('button', { name: /Create Verification Link/ }).click();

    const urlLocator = page.getByTestId('generated-verify-url');
    await expect(urlLocator).toBeVisible();
    const fullUrl = (await urlLocator.innerText()).trim();
    const tokenPath = new URL(fullUrl).pathname;

    // Open in fresh unauthenticated browser context
    const guestContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const guestPage = await guestContext.newPage();
    await guestPage.goto(tokenPath);
    await expect(guestPage.getByText(jobTitle)).toBeVisible();

    await guestPage.getByRole('radio', { name: '5 stars' }).click();
    await guestPage.locator('#verify-comment').fill('Super clean repair!');
    await guestPage.getByRole('button', { name: /Submit Verification/ }).click();

    await expect(guestPage.getByRole('heading', { name: /Thank you! Work verified/ })).toBeVisible();

    // Reopening link shows already confirmed
    await guestPage.goto(tokenPath);
    await expect(guestPage.getByRole('heading', { name: /Thanks, already confirmed/ })).toBeVisible();

    // Profile shows verified job
    await guestPage.goto('/w/WL-PN-0101');
    await expect(guestPage.getByText(jobTitle)).toBeVisible();

    await guestContext.close();
  });

  test('E2E-9: Impact dashboard displays non-zero seeded metrics and trade chart', async ({
    page,
  }) => {
    await page.goto('/impact');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Impact Dashboard');
    await expect(page.getByText('Workers by Trade')).toBeVisible();
    await expect(page.getByText('Languages Used')).toBeVisible();
    await expect(page.getByText('Plumber')).toBeVisible();
  });
});
