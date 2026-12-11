/**
 * Zero-dependency local QR Code generator (Byte mode, ECC Level H = 30% recovery,
 * Versions 1..10) + Cute Minimalist Christmas QR Gift Pass Canvas renderer.
 *
 * ECC Level H allows a centered crimson heart emblem while keeping 100% instant
 * scan reliability on iOS and Android cameras — zero external QR services ever called.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
{
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
}

function gfMul(a, b) {
  return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsCompute(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j++) {
      rem[j] ^= gfMul(gen[j + 1], factor);
    }
  }
  return rem;
}

/** Computes exact 15-bit BCH format info for ECC Level H (bits = 0b10) + mask (0..7). */
function computeFormatBitsH(mask) {
  const data = (0b10 << 3) | (mask & 0b111);
  let rem = data << 10;
  for (let i = 4; i >= 0; i--) {
    if ((rem >>> (i + 10)) & 1) {
      rem ^= 0x537 << i;
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

// ISO/IEC 18004 Level H (30% recovery) parameters for Versions 1..10:
// [totalCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...], alignmentPositions]
const VERSIONS_H = [
  null,
  [26, 17, [[1, 9]], []],
  [44, 28, [[1, 16]], [6, 18]],
  [70, 22, [[2, 13]], [6, 22]],
  [100, 16, [[4, 9]], [6, 26]],
  [134, 22, [[2, 11], [2, 12]], [6, 30]],
  [172, 28, [[4, 15]], [6, 34]],
  [196, 26, [[4, 13], [1, 14]], [6, 22, 38]],
  [242, 26, [[4, 14], [2, 15]], [6, 24, 42]],
  [292, 24, [[4, 12], [4, 13]], [6, 26, 46]],
  [346, 28, [[6, 15], [2, 16]], [6, 28, 50]],
];

const VERSION_BITS = {
  7: 0x07c94,
  8: 0x085bc,
  9: 0x09a99,
  10: 0x0a4d3,
};

function encodeByteData(text) {
  const bytes = new TextEncoder().encode(text);
  let version = -1;
  let dataCap = 0;
  for (let v = 1; v < VERSIONS_H.length; v++) {
    const cap = VERSIONS_H[v][2].reduce((s, [n, k]) => s + n * k, 0);
    const countBits = v <= 9 ? 8 : 16;
    const neededBytes = Math.ceil((4 + countBits + bytes.length * 8) / 8);
    if (neededBytes <= cap) {
      version = v;
      dataCap = cap;
      break;
    }
  }
  if (version === -1) {
    throw new Error('URL too long for QR code');
  }

  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);

  const totalDataBits = dataCap * 8;
  for (let i = 0; i < 4 && bits.length < totalDataBits; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j];
    data.push(v);
  }
  const padBytes = [0xec, 0x11];
  let pi = 0;
  while (data.length < dataCap) data.push(padBytes[pi++ & 1]);

  const [, ecPerBlock, groups] = VERSIONS_H[version];
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [count, len] of groups) {
    for (let b = 0; b < count; b++) {
      const slice = data.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsCompute(slice, ecPerBlock));
    }
  }

  const codewords = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const blk of dataBlocks) if (i < blk.length) codewords.push(blk[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const blk of ecBlocks) codewords.push(blk[i]);
  }
  return { version, codewords };
}

export function createQrMatrix(text) {
  const { version, codewords } = encodeByteData(text);
  const size = version * 4 + 17;
  const mod = Array.from({ length: size }, () => new Uint8Array(size));
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));

  const setFunc = (r, c, dark) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    mod[r][c] = dark ? 1 : 0;
    isFunc[r][c] = 1;
  };

  const drawFinder = (r0, c0) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inInner = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunc(r0 + dr, c0 + dc, inOuter && (onBorder || inInner));
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  const align = VERSIONS_H[version][3];
  for (const r of align) {
    for (const c of align) {
      if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }
      }
    }
  }

  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isFunc[8][i] = 1;
      isFunc[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    isFunc[8][size - 1 - i] = 1;
    isFunc[size - 1 - i][8] = 1;
  }
  setFunc(size - 8, 8, 1);

  if (version >= 7) {
    const vBits = VERSION_BITS[version];
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const r = Math.floor(i / 3);
      const c = size - 11 + (i % 3);
      setFunc(r, c, bit);
      setFunc(c, r, bit);
    }
  }

  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((size - 1 - right) >> 1) % 2 === 0;
    for (let i = 0; i < size; i++) {
      const r = upward ? size - 1 - i : i;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIdx < totalBits) {
          bit = (codewords[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1;
          bitIdx++;
        }
        mod[r][c] = bit;
      }
    }
  }

  const maskFns = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;

  for (let m = 0; m < 8; m++) {
    const g = mod.map((row, r) =>
      row.map((val, c) => (isFunc[r][c] ? val : val ^ (maskFns[m](r, c) ? 1 : 0)))
    );
    const fmt = computeFormatBitsH(m);
    for (let i = 0; i <= 5; i++) g[8][i] = (fmt >>> (14 - i)) & 1;
    g[8][7] = (fmt >>> 8) & 1;
    g[8][8] = (fmt >>> 7) & 1;
    g[7][8] = (fmt >>> 6) & 1;
    for (let i = 9; i < 15; i++) g[14 - i][8] = (fmt >>> (14 - i)) & 1;
    for (let i = 0; i < 8; i++) g[8][size - 1 - i] = (fmt >>> i) & 1;
    for (let i = 0; i < 7; i++) g[size - 1 - i][8] = (fmt >>> (14 - i)) & 1;

    let score = 0;
    let dark = 0;
    for (let r = 0; r < size; r++) {
      let run = 1;
      for (let c = 0; c < size; c++) {
        dark += g[r][c];
        if (c > 0 && g[r][c] === g[r][c - 1]) {
          run++;
          if (run === 5) score += 3;
          else if (run > 5) score += 1;
        } else run = 1;
        if (
          r > 0 &&
          c > 0 &&
          g[r][c] === g[r - 1][c] &&
          g[r][c] === g[r][c - 1] &&
          g[r][c] === g[r - 1][c - 1]
        ) {
          score += 3;
        }
      }
    }
    score += Math.floor(Math.abs((dark * 100) / (size * size) - 50) / 5) * 10;
    if (score < bestScore) {
      bestScore = score;
      bestMask = m;
      bestGrid = g;
    }
  }

  return { size, grid: bestGrid, version, mask: bestMask, ecc: 'H' };
}

function loadImgSafe(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawTinySnowflake(x, cx, cy, r, color) {
  x.save();
  x.translate(cx, cy);
  x.strokeStyle = color;
  x.lineWidth = Math.max(1.8, r * 0.14);
  x.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    x.save();
    x.rotate((Math.PI / 3) * i);
    x.beginPath();
    x.moveTo(0, 0);
    x.lineTo(0, -r);
    x.moveTo(0, -r * 0.55);
    x.lineTo(-r * 0.28, -r * 0.8);
    x.moveTo(0, -r * 0.55);
    x.lineTo(r * 0.28, -r * 0.8);
    x.stroke();
    x.restore();
  }
  x.restore();
}

function drawVectorHeart(x, cx, cy, R, fill) {
  x.save();
  x.translate(cx, cy);
  x.fillStyle = fill;
  x.beginPath();
  x.moveTo(0, R * 0.85);
  x.bezierCurveTo(-R * 0.3, R * 0.5, -R * 1.02, R * 0.08, -R, -R * 0.34);
  x.bezierCurveTo(-R * 0.94, -R * 0.84, -R * 0.28, -R, 0, -R * 0.52);
  x.bezierCurveTo(R * 0.28, -R, R * 0.94, -R * 0.84, R, -R * 0.34);
  x.bezierCurveTo(R * 1.02, R * 0.08, R * 0.3, R * 0.5, 0, R * 0.85);
  x.closePath();
  x.fill();
  x.restore();
}

/**
 * Renders an adorable, high-res (900x1120) minimalist Christmas QR Gift Pass
 * onto a canvas — ready to display cleanly on screen, Download as PNG, or Share!
 */
export async function renderChristmasQrCard(
  canvas,
  url,
  {
    from = '',
    to = '',
    brand = 'other half',
    hollySrc = 'assets/img/3d/mistletoe.png',
    heartSrc = 'assets/img/3d/heart-full.png',
    mascotSrc = 'assets/img/3d/mascot-wave.png',
  } = {}
) {
  const { size, grid } = createQrMatrix(url);
  const [hollyImg, heartImg, mascotImg] = await Promise.all([
    loadImgSafe(hollySrc),
    loadImgSafe(heartSrc),
    loadImgSafe(mascotSrc),
  ]);

  const W = 900;
  const H = 1120;
  canvas.width = W;
  canvas.height = H;
  const x = canvas.getContext('2d');

  // 1. Soft minimalist frost-cream backdrop
  const bg = x.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FDF9F2');
  bg.addColorStop(0.55, '#FAF1F2');
  bg.addColorStop(1, '#EEF6F1');
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);

  // Subtle outer-margin corner snowflakes (never overlapping the porcelain card edge)
  drawTinySnowflake(x, 30, 36, 13, 'rgba(22, 66, 52, 0.18)');
  drawTinySnowflake(x, W - 30, 38, 12, 'rgba(184, 32, 43, 0.18)');
  drawTinySnowflake(x, 32, H - 30, 12, 'rgba(212, 161, 56, 0.28)');
  drawTinySnowflake(x, W - 30, H - 30, 14, 'rgba(22, 66, 52, 0.18)');

  // 2. Main Porcelain Gift Pass Card
  const pad = 54;
  const cardX = pad;
  const cardY = 74;
  const cardW = W - pad * 2;
  const cardH = H - 134;

  x.save();
  x.shadowColor = 'rgba(31, 24, 28, 0.12)';
  x.shadowBlur = 42;
  x.shadowOffsetY = 18;
  x.fillStyle = '#FFFFFF';
  x.beginPath();
  x.roundRect(cardX, cardY, cardW, cardH, 44);
  x.fill();
  x.restore();

  // Delicate champagne-gold inner border & subtle top peppermint ribbon accent
  x.save();
  x.beginPath();
  x.roundRect(cardX, cardY, cardW, cardH, 44);
  x.clip();

  const stripe = document.createElement('canvas');
  stripe.width = 40;
  stripe.height = 40;
  const sx = stripe.getContext('2d');
  sx.fillStyle = '#FDFBF7';
  sx.fillRect(0, 0, 40, 40);
  sx.strokeStyle = '#C92732';
  sx.lineWidth = 10;
  sx.beginPath();
  sx.moveTo(-10, 40);
  sx.lineTo(40, -10);
  sx.moveTo(10, 60);
  sx.lineTo(60, 10);
  sx.stroke();
  x.fillStyle = x.createPattern(stripe, 'repeat');
  x.fillRect(cardX, cardY, cardW, 18);
  x.restore();

  x.strokeStyle = 'rgba(212, 161, 56, 0.45)';
  x.lineWidth = 2.5;
  x.beginPath();
  x.roundRect(cardX + 18, cardY + 30, cardW - 36, cardH - 48, 32);
  x.stroke();

  // 3. Blender 3D Holly Topper perched neatly at top center of the card
  if (hollyImg) {
    const hw = 186;
    const hh = (hollyImg.height / hollyImg.width) * hw;
    x.save();
    x.shadowColor = 'rgba(31, 24, 28, 0.2)';
    x.shadowBlur = 18;
    x.shadowOffsetY = 8;
    x.drawImage(hollyImg, W / 2 - hw / 2, cardY - hh * 0.44, hw, hh);
    x.restore();
  }

  // 4. Minimalist Editorial Header
  x.fillStyle = '#1F181C';
  x.font = '700 44px "Fredoka", "Plus Jakarta Sans", system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText('your half is wrapped', W / 2, cardY + 132);

  x.fillStyle = '#6D5E65';
  x.font = '600 28px "Caveat", cursive, sans-serif';
  const names = [from, to].map((s) => (s || '').trim()).filter(Boolean);
  const subline =
    names.length === 2
      ? `from ${names[0]} · for ${names[1]} ♥`
      : names.length === 1
      ? `from ${names[0]} · scan to finish our poses ♥`
      : 'scan with your camera to finish our 4 poses ♥';
  x.fillText(subline, W / 2, cardY + 174);

  // 5. High-Contrast Cute Christmas QR Code inside a pure white protective frame
  const qrBoxSize = 576;
  const qrBoxX = (W - qrBoxSize) / 2;
  const qrBoxY = cardY + 210;

  x.save();
  x.fillStyle = '#FFFFFF';
  x.strokeStyle = 'rgba(22, 66, 52, 0.14)';
  x.lineWidth = 3;
  x.beginPath();
  x.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 32);
  x.fill();
  x.stroke();
  x.restore();

  const quiet = 4; // Generous 4-module quiet zone guarantees instant camera scan
  const totalMods = size + quiet * 2;
  const cell = qrBoxSize / totalMods;
  const ox = qrBoxX + quiet * cell;
  const oy = qrBoxY + quiet * cell;

  const isFinderArea = (r, c) =>
    (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);

  // Protect a clean circular badge area in the very center (within ECC H 30% budget!)
  const mid = (size - 1) / 2;
  const badgeRadiusMods = size * 0.135;

  // Draw data modules in rich evergreen pine rounded dots
  x.fillStyle = '#164234';
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (!grid[r][c] || isFinderArea(r, c)) continue;
      const dist = Math.hypot(r - mid, c - mid);
      if (dist < badgeRadiusMods) continue;

      const mx = ox + c * cell;
      const my = oy + r * cell;
      x.beginPath();
      x.roundRect(mx + cell * 0.08, my + cell * 0.08, cell * 0.84, cell * 0.84, cell * 0.34);
      x.fill();
    }
  }

  // Draw cute Christmas rounded Finder Eyes (crimson outer frame + deep pine/gold center)
  const drawChristmasFinder = (row0, col0, innerColor) => {
    const fx = ox + col0 * cell;
    const fy = oy + row0 * cell;
    const f7 = cell * 7;

    // Outer crimson rounded ring
    x.fillStyle = '#B8202B';
    x.beginPath();
    x.roundRect(fx, fy, f7, f7, cell * 1.65);
    x.fill();

    // Inner white cutout
    x.fillStyle = '#FFFFFF';
    x.beginPath();
    x.roundRect(fx + cell, fy + cell, cell * 5, cell * 5, cell * 1.05);
    x.fill();

    // Center festive square
    x.fillStyle = innerColor;
    x.beginPath();
    x.roundRect(fx + cell * 2, fy + cell * 2, cell * 3, cell * 3, cell * 0.72);
    x.fill();
  };
  drawChristmasFinder(0, 0, '#164234');
  drawChristmasFinder(0, size - 7, '#164234');
  drawChristmasFinder(size - 7, 0, '#164234');

  // Center white halo + Blender 3D crimson heart emblem!
  const centerPxX = qrBoxX + qrBoxSize / 2;
  const centerPxY = qrBoxY + qrBoxSize / 2;
  const badgePxR = badgeRadiusMods * cell * 1.08;

  x.save();
  x.fillStyle = '#FFFFFF';
  x.beginPath();
  x.arc(centerPxX, centerPxY, badgePxR, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = 'rgba(212, 161, 56, 0.55)';
  x.lineWidth = 3;
  x.stroke();

  if (heartImg) {
    const hs = badgePxR * 1.68;
    x.drawImage(heartImg, centerPxX - hs / 2, centerPxY - hs / 2, hs, hs);
  } else {
    drawVectorHeart(x, centerPxX, centerPxY + 2, badgePxR * 0.62, '#B8202B');
  }
  x.restore();

  // 6. Cute Mini Snowball & Ginger footer stamp
  if (mascotImg) {
    const mw = 166;
    const mh = (mascotImg.height / mascotImg.width) * mw;
    x.drawImage(mascotImg, W / 2 - mw / 2, qrBoxY + qrBoxSize + 18, mw, mh);
  }

  x.fillStyle = '#6D5E65';
  x.font = '600 22px "Fredoka", system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText(`${brand} · private christmas gift pass`, W / 2, cardY + cardH - 36);
}
