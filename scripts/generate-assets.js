/**
 * Generates the 1200x630 Monocle Editorial Open Graph Card (`assets/img/og-card.png`)
 * featuring Nori & Kip (heirloom ceramic & turned-wood Blender 3D figurines) and B&W film strip.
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
    font-family: Georgia, "Times New Roman", serif;
    background: #F2EFE7;
  }
  .rule-frame {
    position: absolute;
    inset: 24px;
    border: 1.5px solid #CFC9BA;
    pointer-events: none;
  }
  .left {
    position: absolute;
    left: 78px;
    top: 70px;
    width: 650px;
  }
  .brand-row {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    padding-bottom: 14px;
    border-bottom: 1.5px solid #CFC9BA;
  }
  .brand-row img { width: 38px; height: 38px; }
  .brand-row span {
    font-size: 28px;
    font-weight: 700;
    color: #1A1918;
    letter-spacing: -0.02em;
  }
  .spec {
    margin-left: 10px;
    font-family: ui-monospace, Consolas, monospace;
    font-size: 14px;
    color: #66625B;
    border: 1px solid #B5AE9D;
    padding: 3px 9px;
  }
  .mascot {
    position: absolute;
    left: 345px;
    top: -12px;
    width: 240px;
    filter: drop-shadow(0 12px 18px rgba(26, 25, 24, 0.16));
  }
  .kicker {
    margin-top: 34px;
    font-family: ui-monospace, Consolas, monospace;
    font-size: 14px;
    letter-spacing: 0.14em;
    color: #B82924;
  }
  h1 {
    margin-top: 12px;
    font-size: 76px;
    line-height: 0.94;
    font-weight: 600;
    letter-spacing: -0.025em;
    color: #1A1918;
  }
  h1 span { color: #B82924; font-style: italic; display: block; }
  p {
    margin-top: 22px;
    font-family: "Segoe UI", system-ui, sans-serif;
    font-size: 22px;
    color: #66625B;
  }
  .cta {
    margin-top: 30px;
    display: inline-flex;
    align-items: center;
    gap: 14px;
    padding: 15px 30px;
    background: #B82924;
    color: #FAF8F2;
    font-family: "Segoe UI", system-ui, sans-serif;
    font-size: 20px;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .cta img { width: 32px; height: 32px; }
  .strip-stage {
    position: absolute;
    right: 92px;
    top: 74px;
    width: 292px;
    height: 482px;
    border-radius: 10px;
    padding: 18px;
    background: linear-gradient(162deg, #B82924 0%, #941E1A 56%, #741512 100%);
    border: 4px solid #FAF8F2;
    transform: rotate(-3deg);
    box-shadow: 0 28px 54px rgba(26, 25, 24, 0.22), inset 0 0 0 1.5px rgba(184, 147, 71, 0.55);
  }
  .mistletoe {
    position: absolute;
    top: -36px;
    left: 50%;
    transform: translateX(-50%);
    width: 132px;
    filter: drop-shadow(0 8px 12px rgba(26, 25, 24, 0.22));
  }
  .paper {
    width: 100%;
    height: 100%;
    background: #FAF8F2;
    border-radius: 4px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .slot {
    flex: 1;
    border-radius: 2px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    overflow: hidden;
    position: relative;
    border: 1px solid rgba(26, 25, 24, 0.14);
  }
  .slot .l { background: #2D2C2A; }
  .slot .r { background: #52504C; }
  .slot.alt .l { background: #44423F; }
  .slot.alt .r { background: #252422; }
  .slot-heart {
    position: absolute;
    left: 50%;
    top: 52%;
    transform: translate(-50%, -50%);
    width: 60px;
    filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.3));
  }
  .paper-foot {
    text-align: center;
    font-family: ui-monospace, Consolas, monospace;
    font-size: 13px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #1A1918;
    padding-top: 2px;
  }
  .bauble-b {
    position: absolute;
    right: 28px;
    bottom: 36px;
    width: 96px;
    transform: rotate(8deg);
    filter: drop-shadow(0 12px 18px rgba(26, 25, 24, 0.2));
  }
</style>
</head>
<body>
  <div class="rule-frame"></div>
  <div class="left">
    <div class="brand-row">
      <img src="${logo}" />
      <span>other half</span>
      <span class="spec">B&amp;W 400</span>
    </div>
    <img class="mascot" src="${mascot}" />
    <div class="kicker">EDITION NO. 25 · ANALOG PRINT ATELIER</div>
    <h1>Four poses.<span>Two halves.</span></h1>
    <p>Silver B&amp;W film · Christmas QR pass · Second half chooses the frame</p>
    <div class="cta">
      <img src="${qrIco}" />
      <span>scan christmas qr</span>
    </div>
  </div>
  <div class="strip-stage">
    <img class="mistletoe" src="${mistletoe}" />
    <div class="paper">
      <div class="slot"><div class="l"></div><div class="r"></div><img class="slot-heart" src="${heartFull}" /></div>
      <div class="slot alt"><div class="l"></div><div class="r"></div></div>
      <div class="slot"><div class="l"></div><div class="r"></div></div>
      <div class="slot alt"><div class="l"></div><div class="r"></div></div>
      <div class="paper-foot">other half · b&amp;w 400</div>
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
  console.log('Generated editorial atelier og-card.png (1200x630)');
} finally {
  await browser.close();
}
