/**
 * Generates the 1200x630 Open Graph social preview card (`assets/img/og-card.png`)
 * featuring our genuine Blender 5.3 Cycles 3D Snowball & Ginger mascots, 3D logo,
 * 3D mistletoe, 3D baubles, and 3D gift box!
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

const [mascot, logo, mistletoe, bauble3, bauble1, giftBase, giftLid, heartFull] = await Promise.all([
  dataUri(path.join(DIR_3D, 'mascot-wave.png')),
  dataUri(path.join(DIR_3D, 'brand-logo.png')),
  dataUri(path.join(DIR_3D, 'mistletoe.png')),
  dataUri(path.join(DIR_3D, 'bauble-3.png')),
  dataUri(path.join(DIR_3D, 'bauble-1.png')),
  dataUri(path.join(DIR_3D, 'gift-base.png')),
  dataUri(path.join(DIR_3D, 'gift-lid.png')),
  dataUri(path.join(DIR_3D, 'heart-full.png')),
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
      radial-gradient(circle at 16% 20%, rgba(255, 211, 220, 0.8), transparent 46%),
      radial-gradient(circle at 86% 24%, rgba(191, 232, 210, 0.78), transparent 48%),
      radial-gradient(circle at 52% 90%, rgba(255, 201, 74, 0.34), transparent 50%),
      linear-gradient(155deg, #FFF7EA 0%, #FFEFF3 52%, #EAF9F1 100%);
  }
  .frame-border {
    position: absolute;
    inset: 22px;
    border-radius: 38px;
    border: 6px dashed rgba(255, 253, 248, 0.92);
    pointer-events: none;
  }
  .left {
    position: absolute;
    left: 72px;
    top: 72px;
    width: 640px;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    background: rgba(255, 253, 248, 0.94);
    border: 3px solid #FFFDF8;
    border-radius: 999px;
    padding: 8px 24px 8px 12px;
    box-shadow: 0 10px 24px rgba(59, 34, 48, 0.12);
    font-weight: 800;
    font-size: 26px;
    color: #3B2230;
  }
  .pill img { width: 42px; height: 42px; }
  .mascot {
    position: absolute;
    left: 300px;
    top: -12px;
    width: 245px;
    filter: drop-shadow(0 12px 18px rgba(59, 34, 48, 0.2));
  }
  h1 {
    margin-top: 38px;
    font-size: 74px;
    line-height: 0.98;
    font-weight: 900;
    letter-spacing: -0.025em;
    color: #3B2230;
  }
  h1 span { color: #B5242F; display: block; }
  p {
    margin-top: 22px;
    font-size: 27px;
    font-weight: 600;
    color: #634353;
  }
  .cta {
    margin-top: 34px;
    display: inline-flex;
    align-items: center;
    gap: 14px;
    padding: 16px 34px;
    border-radius: 999px;
    background: linear-gradient(180deg, #F2554C 0%, #B5242F 100%);
    color: #FFFDF8;
    font-size: 28px;
    font-weight: 800;
    border: 4px solid #FFFDF8;
    box-shadow: 0 8px 0 #8E1A23, 0 18px 30px rgba(181, 36, 47, 0.28);
  }
  .gift-mini {
    position: relative;
    width: 46px;
    height: 46px;
  }
  .gift-mini img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
  .strip-stage {
    position: absolute;
    right: 92px;
    top: 76px;
    width: 296px;
    height: 478px;
    border-radius: 30px;
    padding: 18px;
    background: repeating-linear-gradient(90deg, #B5242F 0 18px, #D23238 18px 34px, #9B1924 34px 44px);
    border: 5px solid #FFFDF8;
    transform: rotate(-4.5deg);
    box-shadow: 0 26px 48px rgba(59, 34, 48, 0.26);
  }
  .mistletoe {
    position: absolute;
    top: -42px;
    left: 50%;
    transform: translateX(-50%);
    width: 136px;
    filter: drop-shadow(0 8px 12px rgba(59, 34, 48, 0.24));
  }
  .paper {
    width: 100%;
    height: 100%;
    background: #FFFDF8;
    border-radius: 18px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .slot {
    flex: 1;
    border-radius: 10px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    overflow: hidden;
    position: relative;
    border: 2px solid rgba(59, 34, 48, 0.14);
  }
  .slot .l { background: #FFE3EA; }
  .slot .r { background: #E3F6EC; }
  .slot.alt .l { background: #FFF0CC; }
  .slot.alt .r { background: #FFE3EA; }
  .slot-heart {
    position: absolute;
    left: 50%;
    top: 52%;
    transform: translate(-50%, -50%);
    width: 64px;
    filter: drop-shadow(0 6px 10px rgba(59, 34, 48, 0.25));
  }
  .paper-foot {
    text-align: center;
    font-weight: 800;
    font-size: 18px;
    color: #B5242F;
    padding-top: 2px;
  }
  .bauble-a {
    position: absolute;
    right: 360px;
    top: 44px;
    width: 96px;
    transform: rotate(-14deg);
    filter: drop-shadow(0 12px 16px rgba(59, 34, 48, 0.22));
  }
  .bauble-b {
    position: absolute;
    right: 26px;
    bottom: 42px;
    width: 108px;
    transform: rotate(12deg);
    filter: drop-shadow(0 12px 18px rgba(59, 34, 48, 0.24));
  }
</style>
</head>
<body>
  <div class="frame-border"></div>
  <div class="left">
    <div class="pill"><img src="${logo}" /><span>other half</span></div>
    <img class="mascot" src="${mascot}" />
    <h1>i wrapped half<span>a photo for you</span></h1>
    <p>4 cozy holiday poses · 1 festive jingle · 2 halves</p>
    <div class="cta">
      <span>unwrap &amp; finish it</span>
      <span class="gift-mini"><img src="${giftBase}" /><img src="${giftLid}" /></span>
    </div>
  </div>
  <img class="bauble-a" src="${bauble3}" />
  <div class="strip-stage">
    <img class="mistletoe" src="${mistletoe}" />
    <div class="paper">
      <div class="slot"><div class="l"></div><div class="r"></div><img class="slot-heart" src="${heartFull}" /></div>
      <div class="slot alt"><div class="l"></div><div class="r"></div></div>
      <div class="slot"><div class="l"></div><div class="r"></div></div>
      <div class="slot alt"><div class="l"></div><div class="r"></div></div>
      <div class="paper-foot">christmas memories ♥</div>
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
  console.log('Generated 3D Blender-powered og-card.png (1200x630)');
} finally {
  await browser.close();
}
