import { expect, test } from '@playwright/test';

// 1x1 JPEG base64 minimal valid fixture
const TINY_JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

test.describe('Phase 3: Portfolio & AI Photo', () => {
  test('E2E-4: Worker uploads work photo with mocked AI analyze and sees item on profile', async ({
    page,
  }) => {
    await page.route('**/api/ai/analyze-work-photo', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            title: 'E2E Copper Sink Valve',
            category: 'Plumbing',
            skill_tags: ['copper valve', 'leak proof'],
            description: 'Clean copper sink valve replacement tested for zero leaks.',
            quality_note: 'Neat sealant finish.',
          },
          meta: { fallback: false },
        }),
      });
    });

    await page.goto('/login');
    await page.getByRole('button', { name: /One-tap Demo Worker Login/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/worker/);

    await page.locator('#after-photo-input').setInputFiles({
      name: 'work.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from(TINY_JPEG_BASE64, 'base64'),
    });

    await expect(page.locator('#port-title')).toHaveValue('E2E Copper Sink Valve');
    await page.getByRole('button', { name: /Save to Portfolio/ }).click();

    await expect(page.getByText('E2E Copper Sink Valve').first()).toBeVisible();

    await page.goto('/w/WL-PN-0101');
    await expect(page.getByText('E2E Copper Sink Valve').first()).toBeVisible();
  });
});
