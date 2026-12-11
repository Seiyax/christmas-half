import { test, expect } from '@playwright/test';

test.describe('other half — Cozy Christmas Booth E2E', () => {
  test('full host -> share link -> guest -> heart -> printed strip & 2x2 grid flow', async ({ browser }) => {
    const hostErrors = [];
    const guestErrors = [];

    // Context 1: Host device
    const hostCtx = await browser.newContext({
      viewport: { width: 1280, height: 820 },
      permissions: ['camera', 'clipboard-read', 'clipboard-write'],
    });
    const hostPage = await hostCtx.newPage();
    hostPage.on('pageerror', (e) => hostErrors.push(e.message));

    await hostPage.goto('/?fast=1');

    // Verify onboarding + pre-shoot setup UI + live API detection (not demo mode)
    await expect(hostPage.locator('#onboarding .step-card')).toHaveCount(3);
    await expect(hostPage.locator('#demoBanner')).toBeHidden();

    // Pick Rosy film look + Candy Cane strip theme + names
    await hostPage.locator('[data-filter="rosy"]').click();
    await hostPage.locator('[data-theme="candycane"]').click();
    await expect(hostPage.locator('#bstrip')).toHaveAttribute('data-theme', 'candycane');
    await hostPage.fill('#fromNameInput', 'Alice');
    await hostPage.fill('#toNameInput', 'Bob');

    // Wait for fake camera preview to activate
    await expect(hostPage.locator('#halfL')).toHaveClass(/live/);

    // Host shoots 4 halves on the beat
    await hostPage.click('#startBtn');
    await expect(hostPage.locator('#cueWrap')).toBeVisible();

    // Wait for upload to complete and share card to appear
    await expect(hostPage.locator('#shareCard')).toBeVisible({ timeout: 20_000 });
    const shareLink = (await hostPage.locator('#linkTxt').textContent()).trim();
    expect(shareLink).toMatch(/\?b=[A-Za-z0-9_-]{16,40}$/);

    // Verify local QR drawer renders non-empty pixels
    await hostPage.click('#qrToggleBtn');
    await expect(hostPage.locator('#qrDrawer')).toBeVisible();
    await expect
      .poll(async () =>
        hostPage.evaluate(() => {
          const c = document.getElementById('qrCanvas');
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          return d.some((v, idx) => idx % 4 === 0 && v < 100);
        })
      )
      .toBe(true);

    // Host copies link -> transitions to Waiting screen with wrapped gift box
    await hostPage.click('#copyLinkBtn');
    await expect(hostPage.locator('#giftCard')).toBeVisible();

    // Context 2: Guest device in another city (completely separate browser storage!)
    const guestCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: ['camera'],
    });
    const guestPage = await guestCtx.newPage();
    guestPage.on('pageerror', (e) => guestErrors.push(e.message));

    const guestUrl = `${shareLink}&fast=1`;
    await guestPage.goto(guestUrl);

    // Verify private booth link adds noindex robots meta tag
    await expect(guestPage.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    // Verify host's chosen theme & left-half photo loaded for guest
    await expect(guestPage.locator('#bstrip')).toHaveAttribute('data-theme', 'candycane');
    await expect(guestPage.locator('#halfL')).toHaveClass(/has-still/);
    await expect(guestPage.locator('#halfR')).toHaveClass(/live/);
    await expect(guestPage.locator('#startBtnLabel')).toHaveText(/finish the poses/i);

    // Guest completes the 4 poses
    await guestPage.click('#startBtn');

    // Guest sees printed results with ribbon bow tied!
    await expect(guestPage.locator('#results')).toHaveClass(/printed/, { timeout: 22_000 });
    await expect(guestPage.locator('#stripBow')).toHaveClass(/tied/);

    // Verify 1080x1920 composite PNG export dimensions
    const compDims = await guestPage.evaluate(async () => {
      const { compositeVerticalPng } = await window.__b.loadStripModule();
      const c = compositeVerticalPng(window.__b.st.stripCanvas, {
        themeId: window.__b.st.theme,
        from: window.__b.st.fromName,
        to: window.__b.st.toName,
      });
      return { w: c.width, h: c.height };
    });
    expect(compDims).toEqual({ w: 1080, h: 1920 });

    // Switch to 2x2 grid view and back
    await guestPage.click('#layoutGridBtn');
    await expect(guestPage.locator('#gridPreviewWrap')).toBeVisible();
    await guestPage.click('#layoutStripBtn');
    await expect(guestPage.locator('#stage')).toBeVisible();

    // Tap printed strip -> Lightbox opens & closes with Escape
    await guestPage.locator('#feed canvas.landed').click();
    await expect(guestPage.locator('#lightModal')).toBeVisible();
    await guestPage.keyboard.press('Escape');
    await expect(guestPage.locator('#lightModal')).toBeHidden();

    // Open Replay modal and close it
    await guestPage.click('#replayBtn');
    await expect(guestPage.locator('#replayModal')).toBeVisible();
    await guestPage.click('#replayCloseBtn');
    await expect(guestPage.locator('#replayModal')).toBeHidden();

    // Host's waiting page polls, unwraps gift, reveals frames, and prints strip automatically!
    await expect(hostPage.locator('#results')).toHaveClass(/printed/, { timeout: 22_000 });
    await expect(hostPage.locator('#stripBow')).toHaveClass(/tied/);

    // Verify double-finish against API returns 409 Conflict
    const boothId = new URL(shareLink).searchParams.get('b');
    const tinyJpeg =
      'data:image/jpeg;base64,' +
      Buffer.from([
        0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00,
        0x01, 0x00, 0x01, 0x00, 0x00, 0xff, 0xd9,
      ]).toString('base64');
    const doubleRes = await guestPage.request.post('/api/booth', {
      data: { role: 'guest', id: boothId, frames: [tinyJpeg, tinyJpeg, tinyJpeg, tinyJpeg], heart: null },
    });
    expect(doubleRes.status()).toBe(409);

    expect(hostErrors).toEqual([]);
    expect(guestErrors).toEqual([]);

    await hostCtx.close();
    await guestCtx.close();
  });

  test('missing or expired booth link shows friendly error state', async ({ page }) => {
    await page.goto('/?b=expiredBoothIdThatDoesNotExist12');
    await expect(page.locator('#title')).toContainText(/melted away/i, { timeout: 22_000 });
    await expect(page.locator('#newBtn')).toBeVisible();
  });

  test('mute button persists across reloads and reduced-motion works cleanly', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 360, height: 640 },
      reducedMotion: 'reduce',
      permissions: ['camera'],
    });
    const page = await ctx.newPage();
    await page.goto('/?fast=1');

    // Curtain is immediately hidden under prefers-reduced-motion
    await expect(page.locator('#curtain')).toBeHidden();

    // No horizontal overflow on tiny 320px portrait phone & 667x375 landscape phone
    for (const vp of [
      { width: 320, height: 568 },
      { width: 360, height: 640 },
      { width: 667, height: 375 },
    ]) {
      await page.setViewportSize(vp);
      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(hasOverflow, `Overflow at ${vp.width}x${vp.height}`).toBe(false);
    }
    await page.setViewportSize({ width: 360, height: 640 });

    // Mute toggle persists across reload
    await expect(page.locator('#muteBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.click('#muteBtn');
    await expect(page.locator('#muteBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(page.locator('#muteBtn')).toHaveAttribute('aria-pressed', 'true');

    await ctx.close();
  });

  test('camera permission denied shows friendly recovery bar instead of crashing', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 412, height: 915 },
    });
    const page = await ctx.newPage();
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: () => Promise.reject(Object.assign(new Error('Permission denied'), { name: 'NotAllowedError' })),
        },
        configurable: true,
      });
    });

    await page.goto('/');
    await expect(page.locator('#camCheckBar')).toHaveClass(/err/);
    await expect(page.locator('#retryCamBtn')).toBeVisible();
    await ctx.close();
  });
});
