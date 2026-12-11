/**
 * Generates the 1200x630 Minimalist Christmas Open Graph preview card (`assets/img/og-card.png`)
 * featuring our Blender 5.3 Cycles porcelain & champagne-gold 3D assets.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const IMG_DIR = path.join(ROOT, 'assets', 'img');
const DIR_3D = path.join(IMG_DIR, '3d');

async function dataUri(filePath) {
  const buf = await fs.readFile(filePath);
  return `data:image/png;base64,${buf.toString('base64')}`;
}

const [mascot, logo, mistletoe, qrIco, heartFull, bauble1] = await Promise.all([
  dataUri(path.join(DIR_3D, 'mascot-wave.png')),
  dataUri(path.join(DIR_3D, 'brand-logo.png')),
  dataUri(path.join(DIR_3D, 'mistletoe.png')),
  dataUri(path.join(DIR_3D, 'ico-qr.png')),
  dataUri(path.join(DIR_3D, 'heart-full.png')),
  dataUri(path.join(DIR_3D, 'bauble-1.png')),
]);

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    width: 1200px;
    height: 630px;
    overflow: hidden;
    position: relative;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    background:
      radial-gradient(ellipse 60% 55% at 14% 18%, rgba(247, 213, 220, 0.45), transparent 72%),
      radial-gradient(ellipse 56% 52% at 86% 24%, rgba(207, 230, 219, 0.55), transparent 70%),
      linear-gradient(164deg, #FDFBF7 0%, #FAF5F2 55%, #F2F8F4 100%);
  }
  .gold-frame {
    position: absolute;
    inset: 24px;
    border-radius: 34px;
    border: 2px solid rgba(212, 161, 56, 0.4);
    pointer-events: none;
  }
  .left {
    position: absolute;
    left: 78px;
    top: 72px;
    width: 650px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    background: rgba(255, 255, 255, 0.92);
    border: 1.5px solid rgba(31, 24, 28, 0.09);
    border-radius: 999px;
    padding: 8px 24px 8px 12px;
    box-shadow: 0 10px 26px rgba(31, 24, 28, 0.08);
    font-weight: 700;
    font-size: 25px;
    color: #1F181C;
  }
  .pill img { width: 40px; height: 40px; }
  .mascot {
    position: absolute;
    left: 292px;
    top: -16px;
    width: 230px;
    filter: drop-shadow(0 12px 18px rgba(31, 24, 28, 0.16));
  }
  h1 {
    margin-top: 44px;
    font-size: 72px;
    line-height: 1.0;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #1F181C;
  }
  h1 span { color: #9E1B26; display: block; }
  p {
    margin-top: 22px;
    font-size: 25px;
    font-weight: 500;
    color: #6B5C63;
  }
  .cta {
    margin-top: 34px;
    display: inline-flex;
    align-items: center;
    gap: 14px;
    padding: 16px 34px;
    border-radius: 999px;
    background: linear-gradient(135deg, #D12C38 0%, #9E1B26 100%);
    color: #FFFFFF;
    font-size: 26px;
    font-weight: 700;
    box-shadow: 0 16px 32px rgba(158, 27, 38, 0.28);
  }
  .cta img { width: 38px; height: 38px; }
  .strip-stage {
    position: absolute;
    right: 92px;
    top: 76px;
    width: 292px;
    height: 478px;
    border-radius: 30px;
    padding: 18px;
    background: linear-gradient(158deg, #BC2430 0%, #9E1B26 55%, #7D131D 100%);
    border: 4px solid #FFFFFF;
    transform: rotate(-3.5deg);
    box-shadow: 0 28px 54px rgba(31, 24, 28, 0.22), inset 0 0 0 1.5px rgba(212, 161, 56, 0.45);
  }
  .mistletoe {
    position: absolute;
    top: -40px;
    left: 50%;
    transform: translateX(-50%);
    width: 132px;
    filter: drop-shadow(0 8px 12px rgba(31, 24, 28, 0.2));
  }
  .paper {
    width: 100%;
    height: 100%;
    background: #FFFFFF;
    border-radius: 16px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .slot {
    flex: 1;
    border-radius: 9px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    overflow: hidden;
    position: relative;
    border: 1.5px solid rgba(31, 24, 28, 0.1);
  }
  .slot .l { background: #F7DFE4; }
  .slot .r { background: #E3F0E9; }
  .slot.alt .l { background: #F8EFE0; }
  .slot.alt .r { background: #F7DFE4; }
  .slot-heart {
    position: absolute;
    left: 50%;
    top: 52%;
    transform: translate(-50%, -50%);
    width: 62px;
    filter: drop-shadow(0 6px 10px rgba(31, 24, 28, 0.22));
  }
  .paper-foot {
    text-align: center;
    font-weight: 700;
    font-size: 17px;
    color: #164234;
    padding-top: 2px;
  }
  .bauble-b {
    position: absolute;
    right: 30px;
    bottom: 38px;
    width: 98px;
    transform: rotate(10deg);
    filter: drop-shadow(0 12px 18px rgba(31, 24, 28, 0.2));
  }
</style>
</head>
<body>
  <div class="gold-frame"></div>
  <div class="left">
    <div class="pill"><img src="${logo}" /><span>other half</span></div>
    <img class="mascot" src="${mascot}" />
    <h1>i wrapped half<span>a christmas strip</span></h1>
    <p>4 poses · 1 christmas song · 2 halves</p>
    <div class="cta">
      <img src="${qrIco}" />
      <span>scan the christmas qr</span>
    </div>
  </div>
  <div class="strip-stage">
    <img class="mistletoe" src="${mistletoe}" />
    <div class="paper">
      <div class="slot"><div class="l"></div><div class="r"></div><img class="slot-heart" src="${heartFull}" /></div>
      <div class="slot alt"><div class="l"></div><div class="r"></div></div>
      <div class="slot"><div class="l"></div><div class="r"></div></div>
      <div class="slot alt"><div class="l"></div><div class="r"></div></div>
      <div class="paper-foot">other half ♥</div>
    </div>
  </div>
  <img class="bauble-b" src="${bauble1}" />
</body>
</html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: path.join(IMG_DIR, 'og-card.png'), type: 'png' });
  console.log('Generated minimalist Christmas 3D og-card.png (1200x630)');
} finally {
  await browser.close();
}
