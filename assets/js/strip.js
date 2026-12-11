import CONFIG from '../../config.js';
import { createHeartPath, heartAnimator } from './heart.js';

const { halfWidth: HW, halfHeight: HH, shotsCount: N } = CONFIG.geometry;
const FW = HW * 2;
const FH = HH;

// Strip canvas geometry — preserves exact 1440x720 photo frames + festive footer
const BORDER = 38;
const GAP = 22;
const FOOTER_H = 128;
export const STRIP_W = FW + BORDER * 2;
export const STRIP_H = BORDER * 2 + N * FH + (N - 1) * GAP + FOOTER_H;

function getTheme(themeId) {
  return CONFIG.themes.find((t) => t.id === themeId) || CONFIG.themes[0];
}

function makeSeededRand(seedInit) {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function formatDate() {
  return new Date()
    .toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
    .toLowerCase();
}

/**
 * Draws either a ragged torn paper edge or a cozy scalloped lace/doily edge path.
 */
function paperEdgePath(ctx, W, H, style, rnd) {
  ctx.beginPath();
  if (style === 'editorial' || style === 'stitched') {
    // Crisp archival darkroom cut paper edge (zero jagged clutter)
    ctx.roundRect(2, 2, W - 4, H - 4, 8);
    return;
  }
  if (style === 'scalloped' || style === 'candy') {
    const r = 14;
    const step = r * 2;
    ctx.moveTo(r, r * 0.45);
    for (let x = r; x < W - r; x += step) {
      ctx.arc(Math.min(x + r, W - r), r * 0.45, r * 0.58, Math.PI, 0, false);
    }
    for (let y = r; y < H - r; y += step) {
      ctx.arc(W - r * 0.45, Math.min(y + r, H - r), r * 0.58, -Math.PI / 2, Math.PI / 2, false);
    }
    for (let x = W - r; x > r; x -= step) {
      ctx.arc(Math.max(x - r, r), H - r * 0.45, r * 0.58, 0, Math.PI, false);
    }
    for (let y = H - r; y > r; y -= step) {
      ctx.arc(r * 0.45, Math.max(y - r, r), r * 0.58, Math.PI / 2, -Math.PI / 2, false);
    }
    ctx.closePath();
    return;
  }

  // Handmade torn paper deckle edge
  const amp = 8;
  const jag = () => rnd() * amp + (rnd() < 0.12 ? 1 + rnd() * amp : 0);
  ctx.moveTo(0, jag());
  for (let px = 0; px <= W; px += 10) ctx.lineTo(Math.min(px, W), jag());
  for (let py = 0; py <= H; py += 10) ctx.lineTo(W - jag(), Math.min(py, H));
  for (let px = W; px >= 0; px -= 10) ctx.lineTo(Math.max(px, 0), H - jag());
  for (let py = H; py >= 0; py -= 10) ctx.lineTo(jag(), Math.max(py, 0));
  ctx.closePath();
}

function drawSnowflakeIcon(ctx, cx, cy, R, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, R * 0.13);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 3) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -R);
    ctx.moveTo(0, -R * 0.55);
    ctx.lineTo(-R * 0.28, -R * 0.8);
    ctx.moveTo(0, -R * 0.55);
    ctx.lineTo(R * 0.28, -R * 0.8);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawHollyCorner(ctx, cx, cy, scale = 1, flipX = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale * flipX, scale);
  // Two pine leaves
  ctx.fillStyle = '#1F5E4B';
  ctx.strokeStyle = '#3B2230';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(-26, -6, 26, 12, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#2B7A61';
  ctx.beginPath();
  ctx.ellipse(24, -10, 25, 11, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Three shiny ruby berries
  for (const [bx, by] of [
    [-8, 6],
    [8, 6],
    [0, -4],
  ]) {
    ctx.fillStyle = '#E8453C';
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.arc(bx - 3, by - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGoldStarSticker(ctx, cx, cy, R, rot = 0.28) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);

  const p = new Path2D();
  for (let k = 0; k < 10; k++) {
    const r = k % 2 ? R * 0.48 : R;
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    k ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  p.closePath();

  ctx.shadowColor = 'rgba(59, 34, 48, 0.3)';
  ctx.shadowBlur = R * 0.25;
  ctx.shadowOffsetY = R * 0.1;
  ctx.lineJoin = 'round';
  ctx.lineWidth = R * 0.22;
  ctx.strokeStyle = '#FFFDF8';
  ctx.stroke(p);
  ctx.shadowColor = 'transparent';

  const gr = ctx.createLinearGradient(-R, -R, R, R);
  gr.addColorStop(0, '#FFE27A');
  gr.addColorStop(0.5, '#FFC94A');
  gr.addColorStop(1, '#F2A51A');
  ctx.fillStyle = gr;
  ctx.fill(p);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = R * 0.06;
  ctx.scale(0.68, 0.68);
  ctx.stroke(p);
  ctx.restore();
}

function decorateThemeFrame(ctx, W, H, theme, rnd) {
  // Subtle paper felt speckles
  for (let k = 0; k < 1100; k++) {
    ctx.fillStyle =
      theme.id === 'gingerbread'
        ? `rgba(120, 72, 34, ${0.03 + rnd() * 0.06})`
        : `rgba(110, 88, 92, ${0.025 + rnd() * 0.045})`;
    ctx.fillRect(rnd() * W, rnd() * H, 2, 2);
  }

  if (theme.id === 'candycane') {
    // Festive diagonal peppermint border frame
    ctx.save();
    ctx.lineWidth = 22;
    const stripeCanvas = document.createElement('canvas');
    stripeCanvas.width = 48;
    stripeCanvas.height = 48;
    const sx = stripeCanvas.getContext('2d');
    sx.fillStyle = '#FFFDFB';
    sx.fillRect(0, 0, 48, 48);
    sx.strokeStyle = '#E8453C';
    sx.lineWidth = 14;
    sx.beginPath();
    sx.moveTo(-12, 48);
    sx.lineTo(48, -12);
    sx.moveTo(12, 72);
    sx.lineTo(72, 12);
    sx.stroke();
    const pat = ctx.createPattern(stripeCanvas, 'repeat');
    ctx.strokeStyle = pat;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.restore();
  } else if (theme.id === 'gingerbread') {
    // Royal icing dashed stitching around border
    ctx.save();
    ctx.strokeStyle = '#FFFDF8';
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 12]);
    ctx.lineCap = 'round';
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.restore();
  } else if (theme.id === 'snowflakes') {
    // Icy corner snowflakes
    drawSnowflakeIcon(ctx, 48, 48, 22, 'rgba(45, 107, 130, 0.35)');
    drawSnowflakeIcon(ctx, W - 48, 48, 22, 'rgba(45, 107, 130, 0.35)');
    drawSnowflakeIcon(ctx, 56, H - 64, 24, 'rgba(45, 107, 130, 0.35)');
    drawSnowflakeIcon(ctx, W - 56, H - 64, 24, 'rgba(45, 107, 130, 0.35)');
  } else if (theme.id === 'holly') {
    // Soft stitched pine line
    ctx.save();
    ctx.strokeStyle = 'rgba(31, 94, 75, 0.25)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 10]);
    ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.restore();
  }
}

function drawFooterStamp(ctx, W, footerTop, { from = '', to = '', theme }) {
  const centerY = footerTop + FOOTER_H * 0.52;

  // Optional handwritten "from [name] + [name]"
  const names = [from, to].map((s) => (s || '').trim()).filter(Boolean);
  const nameLine = names.length === 2 ? `from ${names[0]} + ${names[1]}` : names.length === 1 ? `with love, ${names[0]}` : '';

  ctx.save();
  ctx.fillStyle = '#1A1918';
  ctx.textBaseline = 'middle';

  if (nameLine) {
    ctx.font = 'italic 600 48px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(nameLine, BORDER + 16, centerY - 14);
    ctx.fillStyle = '#66625B';
    ctx.font = '500 20px "IBM Plex Mono", monospace';
    ctx.fillText(formatDate().toUpperCase(), BORDER + 16, centerY + 30);
  } else {
    ctx.font = 'italic 600 42px "Cormorant Garamond", Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`christmas edition · ${formatDate()}`, BORDER + 16, centerY + 2);
  }

  // Editorial embossed atelier stamp on right
  ctx.save();
  ctx.translate(W - BORDER - 156, centerY + 2);
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 2.5;
  ctx.fillStyle = theme.id === 'holly' ? '#1E3F32' : theme.accentSoft;
  ctx.beginPath();
  ctx.roundRect(-126, -28, 252, 56, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.id === 'holly' ? '#FAF8F2' : '#1A1918';
  ctx.font = '600 24px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${CONFIG.brand} ♥`, 0, 2);
  ctx.restore();

  ctx.restore();
}

/**
 * Builds the full-resolution vertical 4-photo strip canvas with themed paper edge,
 * heart sticker, gold star, and holiday footer.
 */
export function buildStripCanvas(hostFrames, guestFrames, { heart = null, themeId = CONFIG.defaultTheme, from = '', to = '' } = {}) {
  const theme = getTheme(themeId);
  const rnd = makeSeededRand(20261225 + theme.id.length * 997);

  const c = document.createElement('canvas');
  c.width = STRIP_W;
  c.height = STRIP_H;
  const x = c.getContext('2d');

  paperEdgePath(x, STRIP_W, STRIP_H, theme.borderStyle, rnd);
  x.fillStyle = theme.paperBg;
  x.fill();

  x.save();
  x.clip();
  decorateThemeFrame(x, STRIP_W, STRIP_H, theme, rnd);

  for (let k = 0; k < N; k++) {
    const y = BORDER + k * (FH + GAP);
    x.save();
    x.translate(BORDER + FW / 2 + (rnd() - 0.5) * 3, y + FH / 2 + (rnd() - 0.5) * 2.5);
    x.rotate((rnd() - 0.5) * 0.005);

    // Frame drop mat
    x.fillStyle = '#23161D';
    x.fillRect(-FW / 2, -FH / 2, FW, FH);

    if (hostFrames[k]) x.drawImage(hostFrames[k], -FW / 2, -FH / 2, HW, HH);
    if (guestFrames[k]) x.drawImage(guestFrames[k], 0, -FH / 2, HW, HH);

    // Soft center seam crease
    x.fillStyle = 'rgba(255, 246, 232, 0.42)';
    x.fillRect(-1.5, -FH / 2, 3, FH);

    // Warm crisp border around photo
    x.strokeStyle = 'rgba(59, 34, 48, 0.28)';
    x.lineWidth = 2;
    x.strokeRect(-FW / 2 + 1, -FH / 2 + 1, FW - 2, FH - 2);
    x.restore();
  }

  const footerTop = BORDER + N * FH + (N - 1) * GAP + 6;
  drawFooterStamp(x, STRIP_W, footerTop, { from, to, theme });
  x.restore();

  // Subtle paper contour stroke
  x.strokeStyle = 'rgba(59, 34, 48, 0.18)';
  x.lineWidth = 2;
  x.stroke();

  // Heart sticker on the heart frame
  if (heart) {
    const hf = CONFIG.heart.frameIndex;
    heartAnimator.drawSticker(x, BORDER + FW / 2, BORDER + hf * (FH + GAP), FH, heart);
  }

  // Festive corner stickers
  if (theme.id === 'holly') {
    drawHollyCorner(x, BORDER + 34, BORDER + 22, 1.05, 1);
  }
  drawGoldStarSticker(x, BORDER + FW - 44, BORDER + 3 * (FH + GAP) + 46, 56, 0.28);

  return c;
}

/**
 * Composites the iconic 1080x1920 vertical story/share PNG featuring the strip
 * taped onto a cozy Christmas scrapbook page with fairy lights & snowflakes.
 */
export function compositeVerticalPng(stripCanvas, { themeId = CONFIG.defaultTheme, from = '', to = '' } = {}) {
  const W = CONFIG.geometry.compositeWidth;
  const H = CONFIG.geometry.compositeHeight;
  const theme = getTheme(themeId);
  const rnd = makeSeededRand(12252026);

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');

  // Archival warm paper editorial backdrop
  x.fillStyle = '#F2EFE7';
  x.fillRect(0, 0, W, H);

  // Subtle architectural double hairline frame on story card
  x.strokeStyle = 'rgba(207, 201, 186, 0.9)';
  x.lineWidth = 2;
  x.strokeRect(44, 44, W - 88, H - 88);

  // Subtle paper fibers
  for (let k = 0; k < 2800; k++) {
    x.fillStyle = `rgba(26, 25, 24, ${0.012 + rnd() * 0.024})`;
    x.fillRect(rnd() * W, rnd() * H, 1.8, 1.8);
  }

  // Editorial header
  x.fillStyle = '#B82924';
  x.font = '500 22px "IBM Plex Mono", monospace';
  x.textAlign = 'left';
  x.fillText('EDITION NO. 25 · B&W 400 ISO', 84, 128);

  x.fillStyle = '#1A1918';
  x.font = '600 78px "Cormorant Garamond", Georgia, serif';
  x.fillText('Our Christmas strip.', 84, 204);

  const names = [from, to].map((s) => (s || '').trim()).filter(Boolean);
  if (names.length) {
    x.fillStyle = '#B82924';
    x.font = 'italic 600 44px "Cormorant Garamond", Georgia, serif';
    x.fillText(names.length === 2 ? `from ${names[0]} + ${names[1]}` : `with love, ${names[0]}`, 84, 258);
  }

  // Tilted printed strip centered in the scrapbook page
  const targetH = 1410;
  const scale = targetH / stripCanvas.height;
  const dw = stripCanvas.width * scale;
  const dh = stripCanvas.height * scale;
  const cx = W * 0.51;
  const cy = 1040;

  x.save();
  x.translate(cx, cy);
  x.rotate(-0.028);
  x.shadowColor = 'rgba(59, 34, 48, 0.24)';
  x.shadowBlur = 42;
  x.shadowOffsetY = 18;
  x.drawImage(stripCanvas, -dw / 2, -dh / 2, dw, dh);
  x.shadowColor = 'transparent';

  // Washi tape piece sticking the top edge
  x.save();
  x.translate(0, -dh / 2 - 4);
  x.rotate(0.05);
  x.fillStyle = 'rgba(191, 232, 210, 0.86)';
  x.strokeStyle = 'rgba(31, 94, 75, 0.32)';
  x.lineWidth = 2;
  x.fillRect(-105, -24, 210, 48);
  x.strokeRect(-105, -24, 210, 48);
  x.restore();
  x.restore();

  // Bottom archival mono stamp
  x.fillStyle = '#66625B';
  x.font = '500 22px "IBM Plex Mono", monospace';
  x.textAlign = 'center';
  x.fillText(`${CONFIG.brand.toUpperCase()} · ${theme.label.toUpperCase()} · ${formatDate().toUpperCase()}`, W / 2, H - 72);

  return c;
}

/**
 * Editorial 2x2 B&W Christmas Contact Sheet (1440x960 PNG)
 */
export function compositeGridPng(hostFrames, guestFrames, { heart = null, themeId = CONFIG.defaultTheme, from = '', to = '' } = {}) {
  const W = 1440;
  const H = 960;
  const theme = getTheme(themeId);
  const rnd = makeSeededRand(772026);

  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d');

  x.fillStyle = '#F2EFE7';
  x.fillRect(0, 0, W, H);

  // Inner archival print sheet
  const pad = 42;
  x.save();
  x.shadowColor = 'rgba(26, 25, 24, 0.14)';
  x.shadowBlur = 32;
  x.shadowOffsetY = 12;
  x.fillStyle = theme.paperBg;
  x.beginPath();
  x.roundRect(pad, pad, W - pad * 2, H - pad * 2, 6);
  x.fill();
  x.restore();

  x.save();
  x.beginPath();
  x.roundRect(pad, pad, W - pad * 2, H - pad * 2, 6);
  x.clip();
  decorateThemeFrame(x, W, H, theme, rnd);

  // Editorial Serif Contact Sheet Header
  x.fillStyle = '#1A1918';
  x.font = '600 46px "Cormorant Garamond", Georgia, serif';
  x.textAlign = 'center';
  const names = [from, to].map((s) => (s || '').trim()).filter(Boolean);
  const heading = names.length === 2 ? `${names[0]} + ${names[1]} · ${CONFIG.brand}` : `${CONFIG.brand} · christmas contact sheet`;
  x.fillText(heading, W / 2, pad + 78);

  // 2x2 grid of 2:1 joined B&W photos
  const cellW = 610;
  const cellH = 305;
  const colGap = 28;
  const rowGap = 28;
  const gridW = cellW * 2 + colGap;
  const startX = (W - gridW) / 2;
  const startY = pad + 118;

  for (let i = 0; i < N; i++) {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const px = startX + col * (cellW + colGap);
    const py = startY + row * (cellH + rowGap);

    x.save();
    x.beginPath();
    x.roundRect(px, py, cellW, cellH, 3);
    x.clip();
    x.fillStyle = '#1A1918';
    x.fillRect(px, py, cellW, cellH);
    if (hostFrames[i]) x.drawImage(hostFrames[i], px, py, cellW / 2, cellH);
    if (guestFrames[i]) x.drawImage(guestFrames[i], px + cellW / 2, py, cellW / 2, cellH);
    x.fillStyle = 'rgba(250, 248, 242, 0.45)';
    x.fillRect(px + cellW / 2 - 1, py, 2, cellH);
    if (i === CONFIG.heart.frameIndex && heart) {
      heartAnimator.drawSticker(x, px + cellW / 2, py, cellH, heart);
    }
    x.restore();

    x.strokeStyle = 'rgba(26, 25, 24, 0.22)';
    x.lineWidth = 2;
    x.strokeRect(px, py, cellW, cellH);
  }

  // Contact Sheet Mono Footer
  x.fillStyle = '#66625B';
  x.font = '500 20px "IBM Plex Mono", monospace';
  x.textAlign = 'center';
  x.fillText(`${formatDate().toUpperCase()} · B&W 400 ISO · ${theme.label.toUpperCase()}`, W / 2, H - pad - 48);
  x.restore();

  drawGoldStarSticker(x, W - pad - 52, pad + 56, 36, 0.25);
  return c;
}
