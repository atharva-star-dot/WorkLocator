import { expect, test } from '@playwright/test';

test.describe('Authentication: Demo Login, Error Surfacing & Onboard Auto-Sign-In', () => {
  test('E2E-13: Login with demo account credentials signs in and loads worker dashboard', async ({
    page,
  }) => {
    await page.goto('/login');

    // First verify invalid password surfaces error code + message
    await page.locator('#login-email').fill('demo.worker@worklocator.app');
    await page.locator('#login-password').fill('WrongPass123');
    await page.getByRole('button', { name: 'Sign In' }).click();

    const errBox = page.getByTestId('login-error');
    await expect(errBox).toBeVisible();
    await expect(errBox).toContainText(/invalid_credentials/i);

    // Now log in with the seeded demo credentials
    await page.locator('#login-email').fill('demo.worker@worklocator.app');
    await page.locator('#login-password').fill('Demo@1234');
    await page.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/dashboard\/worker/);
    await expect(page.getByText('Ramesh Shinde')).toBeVisible();
    await expect(page.getByText('WL-PN-0101')).toBeVisible();
  });

  test('E2E-14: Signup in /onboard signs the user in immediately for dashboard access', async ({
    page,
  }) => {
    await page.goto('/onboard');
    await page.getByRole('button', { name: /Speak or type in English/ }).click();
    await page.getByRole('button', { name: /Type manually instead/ }).click();

    const unique = Date.now();
    await page.getByLabel(/Full Name/).fill(`AutoSession ${unique}`);
    await page.getByLabel(/Trade/).selectOption('plumber');
    await page.getByLabel(/Years of Experience/).fill('5');
    await page.getByLabel(/Skills/).fill('pipe fitting');
    await page.getByLabel(/Pune Area/).selectOption('Kothrud');
    await page.getByLabel(/Email or 10-digit Mobile/).fill(`autosess.${unique}@test.app`);
    await page.getByLabel(/Create Password/).fill('Test@1234');

    await page.getByRole('button', { name: /Save & Get My Worker ID/ }).click();
    await expect(page.getByRole('heading', { name: /Your Worker ID is ready/ })).toBeVisible();

    await page.getByRole('link', { name: /Add your first work photo/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/worker/);
    await expect(page.getByText(`AutoSession ${unique}`)).toBeVisible();
  });
});
