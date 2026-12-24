import { ColorTint } from '../types/store';

/**
 * In-memory cache of processed foreground-only recolored product images.
 * Keyed by `${src}__${tint}` so switching swatches is instantaneous after first pass.
 */
const recolorCache = new Map<string, string>();
const inFlight = new Map<string, Promise<string | null>>();

const MAX_DIM = 1200;

interface RGB {
  r: number;
  g: number;
  b: number;
}

const TARGET_RGB: Record<Exclude<ColorTint, 'none' | 'white' | 'grey' | 'silver' | 'obsidian'>, RGB> = {
  navy: { r: 28, g: 58, b: 138 },      // Deep retail navy
  tan: { r: 160, g: 102, b: 60 },      // Warm cognac leather
  olive: { r: 62, g: 92, b: 68 },      // Forest olive
  burgundy: { r: 132, g: 28, b: 50 },  // Rich oxblood burgundy
};

function clamp(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function luminance(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function colorDist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Sample the average color of the 4 outer corners to identify the studio backdrop
 * (works automatically for both pure-white studio photos and dark hero shots).
 */
function sampleBorderBackground(data: Uint8ClampedArray, w: number, h: number): {
  bg: RGB;
  isLightBg: boolean;
  isDarkBg: boolean;
} {
  let sr = 0;
  let sg = 0;
  let sb = 0;
  let count = 0;

  const samplePoint = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 20) return;
    sr += data[idx];
    sg += data[idx + 1];
    sb += data[idx + 2];
    count += 1;
  };

  const margin = 3;
  for (let i = 0; i < margin; i++) {
    samplePoint(i, i);
    samplePoint(w - 1 - i, i);
    samplePoint(i, h - 1 - i);
    samplePoint(w - 1 - i, h - 1 - i);
    samplePoint(Math.floor(w / 2), i);
    samplePoint(Math.floor(w / 2), h - 1 - i);
  }

  if (count === 0) {
    return { bg: { r: 255, g: 255, b: 255 }, isLightBg: true, isDarkBg: false };
  }

  const bg = {
    r: sr / count,
    g: sg / count,
    b: sb / count,
  };
  const bgLum = luminance(bg.r, bg.g, bg.b);
  return {
    bg,
    isLightBg: bgLum >= 210,
    isDarkBg: bgLum <= 55,
  };
}

/**
 * Flood-fills from all four image borders to build a mask of background pixels
 * connected to the edges. Interior pixels (e.g., white screen highlights, stitching,
 * logos) remain protected inside the foreground mask.
 */
function buildBackgroundMask(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  bg: RGB,
  isLightBg: boolean,
  isDarkBg: boolean
): Uint8Array {
  const total = w * h;
  const mask = new Uint8Array(total); // 1 = background, 0 = foreground
  const stack = new Int32Array(total);
  let sp = 0;

  // Threshold tuned so studio white gradients & subtle JPEG noise stay untouched
  // while dark/colored objects and their crisp silhouettes stay foreground.
  const hardDist = isLightBg ? 38 : isDarkBg ? 40 : 30;
  const minWhiteLum = 212;
  const maxDarkLum = 56;

  const isBgPixel = (pIdx: number): boolean => {
    const i = pIdx * 4;
    const a = data[i + 3];
    if (a < 30) return true; // Transparent PNG background
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const d = colorDist(r, g, b, bg.r, bg.g, bg.b);
    if (d > hardDist) return false;
    const lum = luminance(r, g, b);
    if (isLightBg && lum < minWhiteLum) return false;
    if (isDarkBg && lum > maxDarkLum) return false;
    // Also reject pixels with noticeable saturation when background is neutral
    const bgSat = Math.max(bg.r, bg.g, bg.b) - Math.min(bg.r, bg.g, bg.b);
    if (bgSat < 14) {
      const sat = Math.max(r, g, b) - Math.min(r, g, b);
      if (sat > 22) return false;
    }
    return true;
  };

  const tryPush = (x: number, y: number) => {
    const pIdx = y * w + x;
    if (mask[pIdx] === 1) return;
    if (isBgPixel(pIdx)) {
      mask[pIdx] = 1;
      stack[sp++] = pIdx;
    }
  };

  // Seed all 4 outer borders
  for (let x = 0; x < w; x++) {
    tryPush(x, 0);
    tryPush(x, h - 1);
  }
  for (let y = 1; y < h - 1; y++) {
    tryPush(0, y);
    tryPush(w - 1, y);
  }

  // Iterative DFS flood-fill
  while (sp > 0) {
    const curr = stack[--sp];
    const cx = curr % w;
    const cy = (curr - cx) / w;

    if (cx > 0) tryPush(cx - 1, cy);
    if (cx < w - 1) tryPush(cx + 1, cy);
    if (cy > 0) tryPush(cx, cy - 1);
    if (cy < h - 1) tryPush(cx, cy + 1);
  }

  return mask;
}

/**
 * Compute recolored foreground RGB preserving texture, highlights, shadows & reflections.
 */
function recolorForegroundPixel(
  r: number,
  g: number,
  b: number,
  tint: Exclude<ColorTint, 'none'>
): RGB {
  const lum = luminance(r, g, b); // 0..255
  const norm = lum / 255;

  if (tint === 'white') {
    // Map dark leather/metal cleanly to realistic Chalk White while keeping shadows & seams crisp
    const mapped = 166 + Math.pow(norm, 0.72) * 82;
    return {
      r: clamp(mapped - 1),
      g: clamp(mapped),
      b: clamp(mapped + 2),
    };
  }

  if (tint === 'silver') {
    // Cool brushed metallic silver with bright specular highlights
    const mapped = 122 + Math.pow(norm, 0.78) * 124;
    return {
      r: clamp(mapped - 2),
      g: clamp(mapped),
      b: clamp(mapped + 5),
    };
  }

  if (tint === 'grey') {
    // Clean neutral slate grey with rich depth across leather/fabric folds
    const mapped = 68 + Math.pow(norm, 0.85) * 138;
    return {
      r: clamp(mapped - 2),
      g: clamp(mapped + 1),
      b: clamp(mapped + 6),
    };
  }

  if (tint === 'obsidian') {
    // Deep matte jet black for lighter items while preserving creases and texture
    const mapped = 16 + Math.pow(norm, 1.35) * 128;
    return {
      r: clamp(mapped),
      g: clamp(mapped + 1),
      b: clamp(mapped + 3),
    };
  }

  // Chromatic colorize presets (navy, tan, olive, burgundy)
  const target = TARGET_RGB[tint];
  // Gently lift deep blacks so dark products clearly display their new hue
  const baseStrength = 0.28 + Math.pow(norm, 0.72) * 0.92;
  const specBoost = norm > 0.78 ? (norm - 0.78) / 0.22 : 0; // preserve bright highlights

  const tr = target.r * baseStrength * 1.48;
  const tg = target.g * baseStrength * 1.48;
  const tb = target.b * baseStrength * 1.48;

  // Blend in pure specular white on metallic hardware/screen reflections
  const fr = tr * (1 - specBoost * 0.75) + 245 * (specBoost * 0.75);
  const fg = tg * (1 - specBoost * 0.75) + 245 * (specBoost * 0.75);
  const fb = tb * (1 - specBoost * 0.75) + 248 * (specBoost * 0.75);

  return { r: clamp(fr), g: clamp(fg), b: clamp(fb) };
}

/**
 * Generates (and caches) a foreground-only recolored image data URL where the
 * surrounding background stays 100% untouched.
 */
export async function getRecoloredImageUrl(
  src: string,
  tint: ColorTint
): Promise<string | null> {
  if (!src || tint === 'none') return null;

  const key = `${src}__${tint}`;
  const cached = recolorCache.get(key);
  if (cached) return cached;

  const pending = inFlight.get(key);
  if (pending) return pending;

  const job = new Promise<string | null>((resolve) => {
    const img = new Image();
    if (/^https?:\/\//i.test(src)) {
      img.crossOrigin = 'anonymous';
    }

    img.onload = () => {
      try {
        const scale = Math.min(1, MAX_DIM / Math.max(img.naturalWidth, img.naturalHeight));
        const w = Math.max(1, Math.round(img.naturalWidth * scale));
        const h = Math.max(1, Math.round(img.naturalHeight * scale));

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }

        ctx.drawImage(img, 0, 0, w, h);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        const { bg, isLightBg, isDarkBg } = sampleBorderBackground(data, w, h);
        const bgMask = buildBackgroundMask(data, w, h, bg, isLightBg, isDarkBg);

        // Build soft edge weight map (1px feathering right on silhouette boundary)
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const pIdx = y * w + x;
            // Background pixels stay 100.0% UNTOUCHED!
            if (bgMask[pIdx] === 1) continue;

            const i = pIdx * 4;
            const r = data[i];
            const g = data[i + 1];
            const b = data[i + 2];

            // Softly blend 1px boundary pixels next to background for anti-aliased edges
            let bgNeighbors = 0;
            if (x > 0 && bgMask[pIdx - 1] === 1) bgNeighbors++;
            if (x < w - 1 && bgMask[pIdx + 1] === 1) bgNeighbors++;
            if (y > 0 && bgMask[pIdx - w] === 1) bgNeighbors++;
            if (y < h - 1 && bgMask[pIdx + w] === 1) bgNeighbors++;

            const origLum = luminance(r, g, b);
            // On light studio backgrounds, also protect ultra-bright pure-white pixels on edge (soft anti-alias)
            if (isLightBg && bgNeighbors > 0 && origLum > 205) {
              continue;
            }
            if (isDarkBg && bgNeighbors > 0 && origLum < 52) {
              continue;
            }

            const weight = bgNeighbors === 0 ? 1 : bgNeighbors === 1 ? 0.85 : 0.6;
            const next = recolorForegroundPixel(r, g, b, tint);

            data[i] = clamp(r * (1 - weight) + next.r * weight);
            data[i + 1] = clamp(g * (1 - weight) + next.g * weight);
            data[i + 2] = clamp(b * (1 - weight) + next.b * weight);
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const outUrl = canvas.toDataURL('image/png');
        recolorCache.set(key, outUrl);
        resolve(outUrl);
      } catch {
        // Likely tainted cross-origin image — gracefully leave original untouched
        resolve(null);
      }
    };

    img.onerror = () => resolve(null);
    img.src = src;
  });

  inFlight.set(key, job);
  const result = await job;
  inFlight.delete(key);
  return result;
}
