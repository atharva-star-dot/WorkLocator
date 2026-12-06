import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const TINY_JPEG_BASE64 =
  '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';

test.describe('Phase 6: Accessibility & AI Resilience', () => {
  test('E2E-10: Zero serious or critical axe-core a11y violations across primary routes', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    const routes = ['/', '/onboard', '/workers', '/w/WL-PN-0101', '/verify/seedver0101aabbccdd'];
    for (const route of routes) {
      await page.goto(route);
      await page.waitForLoadState('networkidle');
      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical'
      );
      expect(severe, `Severe a11y violations on ${route}: ${JSON.stringify(severe)}`).toEqual([]);
    }

    expect(consoleErrors).toEqual([]);
  });

  test('E2E-11: Aborting AI routes cleanly falls back to manual forms', async ({ page }) => {
    // 1. Voice onboarding abort fallback
    await page.addInitScript(() => {
      class FakeMediaRecorder {
        mimeType = 'audio/webm';
        state = 'inactive';
        ondataavailable: ((e: { data: Blob }) => void) | null = null;
        onstop: (() => void) | null = null;
        static isTypeSupported() {
          return true;
        }
        start() {
          this.state = 'recording';
        }
        stop() {
          this.state = 'inactive';
          if (this.ondataavailable) {
            this.ondataavailable({ data: new Blob(['fake'], { type: 'audio/webm' }) });
          }
          if (this.onstop) this.onstop();
        }
      }
      // @ts-expect-error test mock
      window.MediaRecorder = FakeMediaRecorder;
      Object.defineProperty(navigator, 'mediaDevices', {
        value: { getUserMedia: async () => ({ getTracks: () => [{ stop: () => undefined }] }) },
        configurable: true,
      });
    });

    await page.route('**/api/ai/profile-from-voice', (route) => route.abort());
    await page.goto('/onboard');
    await page.getByRole('button', { name: /Speak or type in English/ }).click();
    await page.getByRole('button', { name: /Tap to Speak/ }).click();
    await page.getByRole('button', { name: /Stop Recording/ }).click();

    await expect(page.getByText(/Could not process voice right now/)).toBeVisible();
    await expect(page.getByLabel(/Full Name/)).toBeVisible();

    // 2. Photo analyze abort fallback
    await page.route('**/api/ai/analyze-work-photo', (route) => route.abort());
    await page.goto('/login');
    await page.getByRole('button', { name: /One-tap Demo Worker Login/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/worker/);

    await page.locator('#after-photo-input').setInputFiles({
      name: 'work.jpg',
      mimeType: 'image/jpeg',
      buffer: Buffer.from(TINY_JPEG_BASE64, 'base64'),
    });

    await expect(page.getByText(/AI could not read photo right now/)).toBeVisible();
    await expect(page.locator('#port-title')).toBeVisible();
  });

  test('E2E-12: 360px layout has no horizontal overflow and empty state suggests clearing filters', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    for (const path of ['/', '/workers', '/w/WL-PN-0101', '/impact', '/about']) {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      );
      expect(overflow, `Horizontal overflow at 360px on ${path}`).toBe(false);
    }

    await page.goto('/workers');
    await page.getByPlaceholder(/Search skill/).fill('zzznonexistenttrade999');
    await expect(page.getByText(/No workers matched your filters/)).toBeVisible();
    await page.getByRole('button', { name: 'Clear Filters' }).click();
    await expect(page.getByText('Ramesh Shinde')).toBeVisible();
  });
});
