import { test, expect } from '@playwright/test';

test.describe('other half — Analog B&W Christmas Studio Web App E2E', () => {
  test('full host (B&W locked, no host frame) -> side lyrics -> QR pass -> guest scan -> guest frame studio -> print -> host auto-unwrap', async ({ browser }) => {
    const hostErrors = [];
    const guestErrors = [];

    // Context 1: Host device (Desktop 1280x820)
    const hostCtx = await browser.newContext({
      viewport: { width: 1280, height: 820 },
      permissions: ['camera'],
      acceptDownloads: true,
    });
    const hostPage = await hostCtx.newPage();
    hostPage.on('pageerror', (e) => hostErrors.push(e.message));

    await hostPage.goto('/?fast=1');

    // Verify B&W locked (no film selector), no host frame selector, no raw URL box, API active
    await expect(hostPage.locator('#demoBanner')).toBeHidden();
    await expect(hostPage.locator('#linkTxt')).toHaveCount(0);
    await expect(hostPage.locator('#copyLinkBtn')).toHaveCount(0);
    await expect(hostPage.locator('[data-filter]')).toHaveCount(0);
    await expect(hostPage.locator('#frameStudioCard')).toBeHidden();

    // Optional print inscription
    await hostPage.fill('#fromNameInput', 'Clara');
    await hostPage.fill('#toNameInput', 'Leo');
    await expect(hostPage.locator('#halfL')).toHaveClass(/live/);

    // Host shoots 4 B&W poses -> Animated Side Lyrics appear strictly BESIDE photobooth!
    await hostPage.click('#startBtn');
    await expect(hostPage.locator('#lyricsStage')).toBeVisible();
    await expect(hostPage.locator('#lyricsList .lyric-line')).toHaveCount(4);

    const [boothBox, lyricsBox] = await Promise.all([
      hostPage.locator('#boothCabinet').boundingBox(),
      hostPage.locator('#lyricsStage').boundingBox(),
    ]);
    expect(boothBox).not.toBeNull();
    expect(lyricsBox).not.toBeNull();
    expect(lyricsBox.x).toBeGreaterThanOrEqual(boothBox.x + boothBox.width - 2);

    // Wait for upload -> Cute Christmas QR Gift Pass + Waiting 3D Keepsake Box appear
    await expect(hostPage.locator('#shareCard')).toBeVisible({ timeout: 20_000 });
    await expect(hostPage.locator('#giftCard')).toBeVisible();
    await expect(hostPage.locator('#shareQrBtn')).toBeVisible();
    await expect(hostPage.locator('#downloadQrBtn')).toBeVisible();

    // Verify 900x1120 Christmas QR Pass canvas rendered dark spruce QR modules
    await expect
      .poll(async () =>
        hostPage.evaluate(() => {
          const c = document.getElementById('qrCardCanvas');
          if (!c || c.width !== 900 || c.height !== 1120) return false;
          const d = c.getContext('2d').getImageData(250, 350, 400, 400).data;
          let dark = 0;
          for (let i = 0; i < d.length; i += 16) {
            if (d[i] < 60 && d[i + 1] < 90 && d[i + 2] < 80) dark++;
          }
          return dark > 200;
        })
      )
      .toBe(true);

    // Verify Studio Archive Drawer records the newly created session
    await expect(hostPage.locator('#archiveCount')).toHaveText('1');
    await hostPage.click('#archiveBtn');
    await expect(hostPage.locator('#archiveDrawer')).toBeVisible();
    await expect(hostPage.locator('#archiveList .archive-item')).toHaveCount(1);
    await hostPage.click('#archiveCloseBtn');
    await expect(hostPage.locator('#archiveDrawer')).toBeHidden();

    // Verify Download QR saves the PNG card
    const downloadPromise = hostPage.waitForEvent('download');
    await hostPage.click('#downloadQrBtn');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('other-half-christmas-qr.png');

    const shareLink = await hostPage.evaluate(() => window.__b.st.link);
    expect(shareLink).toMatch(/\?b=[A-Za-z0-9_-]{16,40}$/);

    // Context 2: Second half (guest phone scanning the QR pass)
    const guestCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      permissions: ['camera'],
    });
    const guestPage = await guestCtx.newPage();
    guestPage.on('pageerror', (e) => guestErrors.push(e.message));

    await guestPage.goto(`${shareLink}&fast=1`);

    await expect(guestPage.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(guestPage.locator('#halfL')).toHaveClass(/has-still/);
    await expect(guestPage.locator('#halfR')).toHaveClass(/live/);
    await expect(guestPage.locator('#startBtnLabel')).toHaveText(/finish the poses/i);

    // Guest completes the 4 B&W poses
    await guestPage.click('#startBtn');
    await expect(guestPage.locator('#lyricsStage')).toBeVisible();

    // After finishing photos, Second Half enters the Strip Frame Studio to choose the Christmas frame!
    await expect(guestPage.locator('#frameStudioCard')).toBeVisible({ timeout: 22_000 });
    await guestPage.locator('#framePickerList [data-theme="candycane"]').click();
    await expect(guestPage.locator('#bstrip')).toHaveAttribute('data-theme', 'candycane');

    // Guest confirms frame -> prints & sends strip!
    await guestPage.click('#confirmFrameBtn');

    await expect(guestPage.locator('#results')).toHaveClass(/printed/, { timeout: 22_000 });
    await expect(guestPage.locator('#stripBow')).toHaveClass(/tied/);

    // Live frame switcher on results works cleanly
    await guestPage.locator('#resultThemeChips [data-result-theme="gingerbread"]').click();
    await expect(guestPage.locator('#bstrip')).toHaveAttribute('data-theme', 'gingerbread');

    // Verify 1080x1920 vertical composite PNG dimensions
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

    // Switch to 2x2 contact sheet and back
    await guestPage.click('#layoutGridBtn');
    await expect(guestPage.locator('#gridPreviewWrap')).toBeVisible();
    await guestPage.click('#layoutStripBtn');
    await expect(guestPage.locator('#stage')).toBeVisible();

    // Lightbox & Replay modals
    await guestPage.locator('#feed canvas.landed').click();
    await expect(guestPage.locator('#lightModal')).toBeVisible();
    await guestPage.keyboard.press('Escape');
    await expect(guestPage.locator('#lightModal')).toBeHidden();

    await guestPage.click('#replayBtn');
    await expect(guestPage.locator('#replayModal')).toBeVisible();
    await guestPage.click('#replayCloseBtn');
    await expect(guestPage.locator('#replayModal')).toBeHidden();

    // Host auto-polls, unwraps 3D keepsake box with Guest's chosen 'candycane' theme & prints!
    await expect(hostPage.locator('#results')).toHaveClass(/printed/, { timeout: 22_000 });
    await expect(hostPage.locator('#stripBow')).toHaveClass(/tied/);
    const hostTheme = await hostPage.evaluate(() => window.__b.st.theme);
    expect(hostTheme).toBe('candycane');

    // Double-finish returns 409 Conflict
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

  test('cam-less PC automatically uses Virtual Studio Cam and completes full booth without a webcam', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 820 },
    });
    const page = await ctx.newPage();
    // Simulate a desktop PC with NO camera hardware (NotFoundError)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'mediaDevices', {
        value: {
          getUserMedia: () => Promise.reject(Object.assign(new Error('No webcam found'), { name: 'NotFoundError' })),
        },
        configurable: true,
      });
    });

    await page.goto('/?fast=1');

    // Automatically switches to Virtual Studio Cam cleanly!
    await expect(page.locator('#camModeBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#halfL')).toHaveClass(/live/);

    // Complete full host shoot without any hardware webcam -> QR Pass + Test Second Half button appear!
    await page.click('#startBtn');
    await expect(page.locator('#shareCard')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#simGuestBtn')).toBeVisible();

    await ctx.close();
  });

  test('camera permission denied shows friendly recovery bar with one-click Virtual Studio Cam fallback', async ({ browser }) => {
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
    await expect(page.locator('#useVirtualCamBtn')).toBeVisible();

    // Clicking "virtual cam" immediately recovers without needing a webcam
    await page.click('#useVirtualCamBtn');
    await expect(page.locator('#camModeBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#halfL')).toHaveClass(/live/);
    await ctx.close();
  });

  test('missing QR, mute persistence, reduced-motion & zero horizontal overflow across viewports', async ({ browser }) => {
    const ctx = await browser.newContext({
      viewport: { width: 360, height: 640 },
      reducedMotion: 'reduce',
      permissions: ['camera'],
    });
    const page = await ctx.newPage();
    await page.goto('/?fast=1');

    await expect(page.locator('#curtain')).toBeHidden();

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

    await expect(page.locator('#muteBtn')).toHaveAttribute('aria-pressed', 'false');
    await page.click('#muteBtn');
    await expect(page.locator('#muteBtn')).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(page.locator('#muteBtn')).toHaveAttribute('aria-pressed', 'true');

    // Missing / expired booth QR check
    await page.goto('/?b=expiredBoothIdThatDoesNotExist12');
    await expect(page.locator('#title')).toContainText(/expired/i, { timeout: 22_000 });
    await expect(page.locator('#newBtn')).toBeVisible();

    await ctx.close();
  });
});
