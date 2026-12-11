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
  ctx.fillStyle = '#3B2230';
  ctx.textBaseline = 'middle';

  if (nameLine) {
    ctx.font = '700 46px "Caveat", cursive, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(nameLine, BORDER + 16, centerY - 14);
    ctx.fillStyle = '#634353';
    ctx.font = '600 24px "Fredoka", system-ui, sans-serif';
    ctx.fillText(formatDate(), BORDER + 16, centerY + 28);
  } else {
    ctx.font = '700 40px "Caveat", cursive, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`christmas memories · ${formatDate()}`, BORDER + 16, centerY + 2);
  }

  // Cute tilted "other half ♥" rubber stamp on the right
  ctx.save();
  ctx.translate(W - BORDER - 165, centerY + 2);
  ctx.rotate(-0.045);
  ctx.fillStyle = theme.accentSoft;
  ctx.strokeStyle = theme.accent;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.roundRect(-130, -32, 260, 64, 32);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.id === 'holly' ? '#FFFDF8' : '#3B2230';
  ctx.font = '700 28px "Fredoka", system-ui, sans-serif';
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

  // Cozy pastel radial gradient backdrop
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFF6E8');
  bg.addColorStop(0.55, '#FFE8EE');
  bg.addColorStop(1, '#E6F5EC');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);

  // Subtle felt texture speckles
  for (let k = 0; k < 4200; k++) {
    x.fillStyle = `rgba(99, 67, 83, ${0.015 + rnd() * 0.035})`;
    x.fillRect(rnd() * W, rnd() * H, 1.8, 1.8);
  }

  // Scattered snowflakes in background
  for (let k = 0; k < 18; k++) {
    drawSnowflakeIcon(x, 60 + rnd() * (W - 120), 120 + rnd() * (H - 240), 14 + rnd() * 18, 'rgba(255, 253, 248, 0.72)');
  }

  // Cozy fairy light garland draping across top
  x.save();
  x.strokeStyle = '#3B2230';
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(-10, 48);
  x.quadraticCurveTo(W * 0.25, 110, W * 0.5, 68);
  x.quadraticCurveTo(W * 0.75, 110, W + 10, 48);
  x.stroke();

  const bulbColors = ['#E8453C', '#FFC94A', '#BFE8D2', '#FFD3DC', '#FFC94A', '#E8453C', '#BFE8D2'];
  for (let i = 0; i < bulbColors.length; i++) {
    const t = (i + 0.5) / bulbColors.length;
    const bx = t * W;
    const by = 64 + Math.sin(t * Math.PI * 2) * 20 + (i % 2 ? 12 : 4);
    const glow = x.createRadialGradient(bx, by + 16, 2, bx, by + 16, 36);
    glow.addColorStop(0, bulbColors[i] + '99');
    glow.addColorStop(1, bulbColors[i] + '00');
    x.fillStyle = glow;
    x.beginPath();
    x.arc(bx, by + 16, 36, 0, Math.PI * 2);
    x.fill();

    x.fillStyle = bulbColors[i];
    x.strokeStyle = '#3B2230';
    x.lineWidth = 2.5;
    x.beginPath();
    x.ellipse(bx, by + 16, 11, 15, 0, 0, Math.PI * 2);
    x.fill();
    x.stroke();
  }
  x.restore();

  // Header badge & title
  x.save();
  x.translate(106, 174);
  x.scale(26, 26);
  x.fillStyle = '#E8453C';
  x.fill(createHeartPath(1));
  x.restore();

  x.fillStyle = '#3B2230';
  x.font = '700 68px "Fredoka", system-ui, sans-serif';
  x.textAlign = 'left';
  x.fillText('our holiday strip', 152, 196);

  const names = [from, to].map((s) => (s || '').trim()).filter(Boolean);
  if (names.length) {
    x.fillStyle = '#B5242F';
    x.font = '700 46px "Caveat", cursive, sans-serif';
    x.fillText(names.length === 2 ? `from ${names[0]} + ${names[1]} ♥` : `made with love by ${names[0]} ♥`, 82, 260);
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

  // Bottom footer
  x.fillStyle = '#634353';
  x.font = '600 30px "Fredoka", system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText(`${CONFIG.brand} · ${theme.label.toLowerCase()} · ${formatDate()}`, W / 2, H - 64);

  return c;
}

/**
 * Optional 2x2 cozy holiday grid card (1440x1440 PNG) for Instagram / group chat sharing!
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

  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FFF6E8');
  bg.addColorStop(1, '#FFE8EE');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);

  // Inner themed scrapbook card
  const pad = 42;
  x.save();
  x.shadowColor = 'rgba(59, 34, 48, 0.16)';
  x.shadowBlur = 28;
  x.shadowOffsetY = 10;
  x.fillStyle = theme.paperBg;
  x.beginPath();
  x.roundRect(pad, pad, W - pad * 2, H - pad * 2, 34);
  x.fill();
  x.restore();

  x.save();
  x.beginPath();
  x.roundRect(pad, pad, W - pad * 2, H - pad * 2, 34);
  x.clip();
  decorateThemeFrame(x, W, H, theme, rnd);

  // Header
  x.fillStyle = '#3B2230';
  x.font = '700 48px "Fredoka", system-ui, sans-serif';
  x.textAlign = 'center';
  const names = [from, to].map((s) => (s || '').trim()).filter(Boolean);
  const heading = names.length === 2 ? `${names[0]} + ${names[1]} · ${CONFIG.brand} ♥` : `${CONFIG.brand} · holiday booth ♥`;
  x.fillText(heading, W / 2, pad + 78);

  // 2x2 grid of 2:1 joined photos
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
    x.roundRect(px, py, cellW, cellH, 16);
    x.clip();
    x.fillStyle = '#23161D';
    x.fillRect(px, py, cellW, cellH);
    if (hostFrames[i]) x.drawImage(hostFrames[i], px, py, cellW / 2, cellH);
    if (guestFrames[i]) x.drawImage(guestFrames[i], px + cellW / 2, py, cellW / 2, cellH);
    x.fillStyle = 'rgba(255, 246, 232, 0.45)';
    x.fillRect(px + cellW / 2 - 1, py, 2, cellH);
    if (i === CONFIG.heart.frameIndex && heart) {
      heartAnimator.drawSticker(x, px + cellW / 2, py, cellH, heart);
    }
    x.restore();

    x.strokeStyle = 'rgba(59, 34, 48, 0.2)';
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(px, py, cellW, cellH, 16);
    x.stroke();
  }

  // Captions strip footer
  x.fillStyle = '#634353';
  x.font = '700 36px "Caveat", cursive, sans-serif';
  x.textAlign = 'center';
  x.fillText(`${formatDate()} · 4 poses, 2 cozy halves`, W / 2, H - pad - 54);
  x.restore();

  drawGoldStarSticker(x, W - pad - 52, pad + 56, 40, 0.25);
  return c;
}
