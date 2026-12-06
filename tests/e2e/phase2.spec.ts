import { expect, test } from '@playwright/test';

test.describe('Phase 2: Landing, Onboarding, Public Profile, QR Card', () => {
  test('E2E-1: Landing loads, language toggles to Hindi, CTAs navigate', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Find the skill');

    await page.getByRole('button', { name: /भाषा हिंदी में बदलें/ }).click();
    await expect(page.getByRole('link', { name: /मैं कारीगर हूँ/ })).toBeVisible();

    await page.getByRole('button', { name: /Switch language to English/ }).click();
    await page.getByRole('link', { name: /I am a worker/ }).click();
    await expect(page).toHaveURL(/\/onboard/);
  });

  test('E2E-2: Worker onboarding manual path end to end shows Worker ID and QR', async ({ page }) => {
    await page.goto('/onboard');
    await page.getByRole('button', { name: /Speak or type in English/ }).click();
    await page.getByRole('button', { name: /Type manually instead/ }).click();

    const unique = Date.now();
    await page.getByLabel(/Full Name/).fill(`Kiran Manual ${unique}`);
    await page.getByLabel(/Trade/).selectOption('electrician');
    await page.getByLabel(/Years of Experience/).fill('7');
    await page.getByLabel(/Skills/).fill('house wiring, inverter');
    await page.getByLabel(/Pune Area/).selectOption('Baner');
    await page.getByLabel(/Email or 10-digit Mobile/).fill(`manual.${unique}@test.app`);
    await page.getByLabel(/Create Password/).fill('Test@1234');

    await page.getByRole('button', { name: /Save & Get My Worker ID/ }).click();

    await expect(page.getByRole('heading', { name: /Your Worker ID is ready/ })).toBeVisible();
    const codeText = await page.locator('p.font-mono').innerText();
    expect(codeText).toMatch(/^WL-PN-\d{4,}$/);
    await expect(page.locator(`img[alt="QR code for ${codeText}"]`)).toBeVisible();

    await page.getByRole('link', { name: /View Public Profile/ }).click();
    await expect(page).toHaveURL(new RegExp(`/w/${codeText}`));
    await expect(page.getByRole('heading', { level: 1 })).toContainText(`Kiran Manual ${unique}`);
  });

  test('E2E-3: Worker onboarding voice path prefills review form from mocked AI route', async ({
    page,
  }) => {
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
            this.ondataavailable({ data: new Blob(['fake-audio'], { type: 'audio/webm' }) });
          }
          if (this.onstop) this.onstop();
        }
      }
      // @ts-expect-error mock browser API for test
      window.MediaRecorder = FakeMediaRecorder;
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: async () => ({
            getTracks: () => [{ stop: () => undefined }],
          }),
        },
        configurable: true,
      });
    });

    await page.route('**/api/ai/profile-from-voice', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            name: 'Sunil Voice Test',
            trade: 'carpenter',
            skills: ['wardrobe', 'door lock'],
            years_experience: 10,
            area: 'Aundh',
            availability: 'available',
            language: 'en',
            bio_local: 'Carpenter in Aundh.',
            bio_en: 'Carpenter in Aundh with 10 years experience.',
          },
          meta: { fallback: false },
        }),
      });
    });

    await page.goto('/onboard');
    await page.getByRole('button', { name: /Speak or type in English/ }).click();
    await page.getByRole('button', { name: /Tap to Speak/ }).click();
    await page.getByRole('button', { name: /Stop Recording/ }).click();

    await expect(page.getByLabel(/Full Name/)).toHaveValue('Sunil Voice Test');
    await expect(page.getByLabel(/Trade/)).toHaveValue('carpenter');
    await expect(page.getByLabel(/Pune Area/)).toHaveValue('Aundh');
  });

  test('E2E-8: Printable QR card renders data URL QR and hides nav in print media', async ({
    page,
  }) => {
    await page.goto('/card/WL-PN-0101');
    const qrImg = page.locator('img[alt="QR code for WL-PN-0101"]');
    await expect(qrImg).toBeVisible();
    const src = await qrImg.getAttribute('src');
    expect(src).toMatch(/^data:image\/png;base64,/);

    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('nav[aria-label="Primary bottom navigation"]')).toBeHidden();
  });
});
