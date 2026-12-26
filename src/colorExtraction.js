// Finds the dominant colors on an item sprite by grouping every pixel that
// shares a quantized color — wherever it appears on the sprite, not just one
// connected patch — so masking a color hides *all* of it (e.g. both eyes,
// not just one), purely from pixel data with no hand-curated data per item.

const GRID = 64; // resolution used for both detection and on-screen masking
const QUANTIZE_STEP = 28;
const ALPHA_THRESHOLD = 128;
const MIN_REGION_PIXELS = 8; // ignore single stray pixels / anti-aliasing noise
// Shades this close (RGB distance) to the hidden color are hidden with it;
// left visible, they would give the answer away.
const SHADE_MERGE_DISTANCE = 40;
// Prefer a hidden area of at least 6 sprite pixels (each is 2x2 on the grid).
const PREFERRED_REGION_PIXELS = 24;
// Max-min channel spread below which a color reads as plain gray.
const MIN_CHROMA = 40;
// Pixel-art sprites almost always have a dark outline tracing the whole
// silhouette, and because it's one long connected stroke, it's frequently
// the single largest region by pixel count — which made nearly every item
// "resolve" to black. Excluding near-black/near-white regions first means
// the largest *actual color* region wins instead.
const MIN_LUMINANCE = 35;
const MAX_LUMINANCE = 235;

function luminance({ r, g, b }) {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

function chroma({ r, g, b }) {
  return Math.max(r, g, b) - Math.min(r, g, b);
}

function groupByColor(data) {
  const buckets = new Map(); // quantized key -> { r, g, b, pixels: [] }

  for (let i = 0; i < GRID * GRID; i++) {
    const pi = i * 4;
    if (data[pi + 3] < ALPHA_THRESHOLD) continue;
    const r = data[pi], g = data[pi + 1], b = data[pi + 2];
    const qr = Math.round(r / QUANTIZE_STEP);
    const qg = Math.round(g / QUANTIZE_STEP);
    const qb = Math.round(b / QUANTIZE_STEP);
    const key = (qr << 16) | (qg << 8) | qb;

    const entry = buckets.get(key);
    if (entry) {
      entry.pixels.push(i);
      entry.sumR += r; entry.sumG += g; entry.sumB += b;
    } else {
      buckets.set(key, { pixels: [i], sumR: r, sumG: g, sumB: b });
    }
  }

  const regions = [];
  for (const entry of buckets.values()) {
    if (entry.pixels.length < MIN_REGION_PIXELS) continue;
    const n = entry.pixels.length;
    regions.push({
      r: Math.round(entry.sumR / n),
      g: Math.round(entry.sumG / n),
      b: Math.round(entry.sumB / n),
      pixels: entry.pixels,
      size: n,
    });
  }

  return regions;
}

// Picks the color to hide: the largest region that is an actual color, falling
// back to grays, then to anything at all, for sprites that have nothing better.
function pickRegion(regions) {
  const bySize = [...regions].sort((a, b) => b.size - a.size);
  const midTone = bySize.filter(r => {
    const lum = luminance(r);
    return lum >= MIN_LUMINANCE && lum <= MAX_LUMINANCE;
  });
  const colorful = midTone.filter(r => chroma(r) >= MIN_CHROMA);
  return colorful.find(r => r.size >= PREFERRED_REGION_PIXELS)
    ?? midTone.find(r => r.size >= PREFERRED_REGION_PIXELS)
    ?? colorful[0] ?? midTone[0] ?? bySize[0];
}

// Square crop around the visible sprite, so small items still fill the frame.
function findCrop(data) {
  let minX = GRID, minY = GRID, maxX = 0, maxY = 0;
  for (let i = 0; i < GRID * GRID; i++) {
    if (data[i * 4 + 3] < ALPHA_THRESHOLD) continue;
    const x = i % GRID, y = Math.floor(i / GRID);
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  const size = Math.min(GRID, Math.max(maxX - minX, maxY - minY) + 1 + 4);
  const place = (min, max) =>
    Math.max(0, Math.min(GRID - size, Math.round((min + max + 1 - size) / 2)));
  return { x: place(minX, maxX), y: place(minY, maxY), size };
}

// Resolves to { color, pixels, imageData, crop }: the true color, every grid
// pixel hidden with it, the untouched sprite, and the area worth showing.
export function loadColorPuzzle(imageSrc) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = GRID;
        canvas.height = GRID;
        const ctx = canvas.getContext('2d');
        // No smoothing: blended pixels would add colors the sprite doesn't have.
        ctx.imageSmoothingEnabled = false;
        // Square source so a wide animation strip shows its first frame
        // instead of being squashed.
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        ctx.drawImage(img, 0, 0, side, side, 0, 0, GRID, GRID);
        const imageData = ctx.getImageData(0, 0, GRID, GRID);

        const regions = groupByColor(imageData.data);
        if (regions.length === 0) {
          reject(new Error('No usable color regions found'));
          return;
        }
        const { r, g, b } = pickRegion(regions);
        const color = { r, g, b };

        const pixels = [];
        const d = imageData.data;
        for (let i = 0; i < GRID * GRID; i++) {
          const pi = i * 4;
          if (d[pi + 3] < ALPHA_THRESHOLD) continue;
          const shade = { r: d[pi], g: d[pi + 1], b: d[pi + 2] };
          if (colorDistance(color, shade) < SHADE_MERGE_DISTANCE) pixels.push(i);
        }

        resolve({ color, pixels, imageData, crop: findCrop(d) });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Failed to load sprite'));
    img.src = imageSrc;
  });
}

export function rgbToHex({ r, g, b }) {
  return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
}

export function hslToRgb(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60)       { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else              { r = c; g = 0; b = x; }
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

function colorDistance(a, b) {
  return Math.sqrt((a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2);
}

// OKLab spaces colors by how different they look, unlike RGB.
function toOklab({ r, g, b }) {
  const [lr, lg, lb] = [r, g, b].map(v => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  };
}

// Splits the gap between two colors into brightness, colorfulness and hue.
// The three add up like the sides of a box: distance² = light² + vivid² + hue².
function compareColors(actual, guess) {
  const a = toOklab(actual), g = toOklab(guess);
  const vividActual = Math.hypot(a.a, a.b), vividGuess = Math.hypot(g.a, g.b);
  const light = g.L - a.L;
  const vivid = vividGuess - vividActual;
  const hue = Math.sqrt(Math.max(0, (g.a - a.a) ** 2 + (g.b - a.b) ** 2 - vivid ** 2));
  return { light, vivid, hue, vividActual, distance: Math.hypot(light, vivid, hue) };
}

// OKLab distance that scores 0%. A 70% win allows 0.108, which is a little
// kinder than the RGB scoring it replaced (that matched about 0.09).
const SCORE_DISTANCE_CAP = 0.36;

export function scoreSingleGuess(actual, guess) {
  const { distance } = compareColors(actual, guess);
  return Math.round(Math.max(0, 1 - distance / SCORE_DISTANCE_CAP) * 100);
}

const NOTICEABLE = 0.04;   // smaller gaps are hard to see
const NEARLY_GRAY = 0.03;  // below this, hue is barely visible

// One or two short sentences on what was off, biggest gap first.
export function explainGuess(actual, guess) {
  const { light, vivid, hue, vividActual } = compareColors(actual, guess);
  const gaps = [
    [Math.abs(light), light > 0 ? 'too light' : 'too dark'],
    [Math.abs(vivid), vivid > 0 ? 'too colorful' : 'too gray'],
    [hue, 'the wrong hue'],
  ].filter(([size]) => size >= NOTICEABLE).sort((x, y) => y[0] - x[0]).slice(0, 2);
  const text = gaps.length
    ? `Your color was ${gaps.map(([, words]) => words).join(' and ')}.`
    : 'Hue, vivid and light were all close.';
  return vividActual < NEARLY_GRAY
    ? `${text} The real color is almost gray, so hue hardly counted.`
    : text;
}

export function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 };
}
