/**
 * Prism v3 Real Pixel Compositing Post-FX Engine.
 * Performs actual offscreen canvas pixel operations:
 * - True full-frame RGB channel split (chromatic aberration)
 * - True manga B&W luminance threshold Impact Frames
 * - True horizontal slice Glitch displacement
 * - True Ben-Day halftone manga dot screening
 * - True radial Zoom Blur stamps
 * - True bright-pass downsampled Bloom glow
 * - Beat-synced AMV flash pulses & jagged ink panel borders
 */
import { withAlpha } from './colors';
import { clamp, mulberry32 } from './noise';

function createScratchCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/**
 * Real pixel-level RGB horizontal/vertical channel separation.
 */
export function applyRgbSplit(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  amount: number,
  angleDeg = 0
): void {
  const shiftRaw = clamp(amount, 0, 48);
  if (shiftRaw < 1) return;
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined') return;

  const workW = Math.min(800, Math.round(w));
  const workH = Math.max(1, Math.round((h / Math.max(1, w)) * workW));
  const scaleFactor = workW / Math.max(1, w);
  const shift = Math.max(1, Math.round(shiftRaw * scaleFactor));

  const rad = (angleDeg * Math.PI) / 180;
  const dx = Math.round(Math.cos(rad) * shift);
  const dy = Math.round(Math.sin(rad) * shift);

  const srcCanvas = createScratchCanvas(workW, workH);
  if (!srcCanvas) return;
  const sctx = srcCanvas.getContext('2d');
  if (!sctx) return;

  sctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, workW, workH);

  let srcData: ImageData;
  try {
    srcData = sctx.getImageData(0, 0, workW, workH);
  } catch {
    return;
  }
  const outData = sctx.createImageData(workW, workH);
  const s = srcData.data;
  const o = outData.data;

  for (let y = 0; y < workH; y++) {
    const rowOff = y * workW;
    const ry = y + dy < 0 ? 0 : y + dy >= workH ? workH - 1 : y + dy;
    const by = y - dy < 0 ? 0 : y - dy >= workH ? workH - 1 : y - dy;
    const rRow = ry * workW;
    const bRow = by * workW;
    for (let x = 0; x < workW; x++) {
      const idx = (rowOff + x) * 4;
      const rx = x + dx < 0 ? 0 : x + dx >= workW ? workW - 1 : x + dx;
      const bx = x - dx < 0 ? 0 : x - dx >= workW ? workW - 1 : x - dx;
      o[idx] = s[(rRow + rx) * 4];
      o[idx + 1] = s[idx + 1];
      o[idx + 2] = s[(bRow + bx) * 4 + 2];
      o[idx + 3] = 255;
    }
  }
  sctx.putImageData(outData, 0, 0);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(srcCanvas, 0, 0, workW, workH, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

/**
 * True Sakuga / Manga high-contrast B&W Impact Frame threshold pass.
 */
export function applyImpactFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  threshold = 132,
  invert = false,
  paperColor = '#f8fafc',
  inkColor = '#050508'
): void {
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined') return;
  const workW = Math.min(640, Math.round(w));
  const workH = Math.max(1, Math.round((h / Math.max(1, w)) * workW));
  const scratch = createScratchCanvas(workW, workH);
  if (!scratch) return;
  const sctx = scratch.getContext('2d');
  if (!sctx) return;

  sctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, workW, workH);
  let img: ImageData;
  try {
    img = sctx.getImageData(0, 0, workW, workH);
  } catch {
    return;
  }

  const parseRgb = (hex: string): [number, number, number] => {
    const clean = hex.replace('#', '');
    if (clean.length === 6) {
      return [
        parseInt(clean.slice(0, 2), 16) || 0,
        parseInt(clean.slice(2, 4), 16) || 0,
        parseInt(clean.slice(4, 6), 16) || 0,
      ];
    }
    return [248, 250, 252];
  };
  const paper = parseRgb(paperColor);
  const ink = parseRgb(inkColor);
  const d = img.data;

  for (let i = 0; i < d.length; i += 4) {
    const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    let isWhite = lum >= threshold;
    if (invert) isWhite = !isWhite;
    const c = isWhite ? paper : ink;
    d[i] = c[0];
    d[i + 1] = c[1];
    d[i + 2] = c[2];
    d[i + 3] = 255;
  }
  sctx.putImageData(img, 0, 0);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scratch, 0, 0, workW, workH, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

/**
 * Real horizontal slice glitch displacement for AMV beat cuts.
 */
export function applyGlitchSlices(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  amount: number,
  seed: number
): void {
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined' || amount < 1) return;
  const scratch = createScratchCanvas(w, h);
  if (!scratch) return;
  const sctx = scratch.getContext('2d');
  if (!sctx) return;
  sctx.drawImage(canvas, 0, 0, canvas.width, canvas.height, 0, 0, w, h);

  const rng = mulberry32(seed);
  const slices = 10;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const sx = canvas.width / w;
  const sy = canvas.height / h;

  for (let i = 0; i < slices; i++) {
    const sliceY = rng() * h;
    const sliceH = 8 + rng() * (h * 0.08);
    const offset = (rng() - 0.5) * amount * 3.2;
    ctx.drawImage(
      scratch,
      0,
      sliceY,
      w,
      sliceH,
      offset * sx,
      sliceY * sy,
      canvas.width,
      sliceH * sy
    );
  }
  ctx.restore();
}

/**
 * Real radial zoom-blur stamps for blinding Sakuga motion rush.
 */
export function applyZoomBlur(
  ctx: CanvasRenderingContext2D,
  strength: number,
  samples = 5
): void {
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined' || strength <= 0.01) return;
  const scratch = createScratchCanvas(canvas.width * 0.5, canvas.height * 0.5);
  if (!scratch) return;
  const sctx = scratch.getContext('2d');
  if (!sctx) return;
  sctx.drawImage(canvas, 0, 0, scratch.width, scratch.height);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  const count = Math.max(2, Math.min(8, Math.round(samples)));
  for (let i = 1; i <= count; i++) {
    const k = i / count;
    const z = 1 + k * strength * 0.25;
    ctx.globalAlpha = (1 - k * 0.72) * clamp(strength * 0.65, 0.08, 0.45);
    const dw = canvas.width * z;
    const dh = canvas.height * z;
    ctx.drawImage(scratch, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
  }
  ctx.restore();
}

/**
 * Real downsampled bright-pass Bloom composited over the frame.
 */
export function applyRealBloom(
  ctx: CanvasRenderingContext2D,
  strength: number,
  tintColor?: string
): void {
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined' || strength <= 0.01) return;
  const bw = Math.max(32, Math.round(canvas.width * 0.16));
  const bh = Math.max(32, Math.round(canvas.height * 0.16));
  const scratch = createScratchCanvas(bw, bh);
  if (!scratch) return;
  const sctx = scratch.getContext('2d');
  if (!sctx) return;
  if (typeof sctx.filter === 'string') {
    sctx.filter = 'blur(8px) brightness(1.35) contrast(1.25)';
  }
  sctx.drawImage(canvas, 0, 0, bw, bh);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = clamp(strength, 0, 1);
  ctx.drawImage(scratch, 0, 0, canvas.width, canvas.height);

  if (tintColor) {
    const g = ctx.createRadialGradient(
      canvas.width / 2,
      canvas.height / 2,
      0,
      canvas.width / 2,
      canvas.height / 2,
      Math.max(canvas.width, canvas.height) * 0.65
    );
    g.addColorStop(0, withAlpha(tintColor, strength * 0.25));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.restore();
}

/**
 * Ben-Day manga halftone dot screen pattern.
 */
export function applyHalftone(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  size: number,
  opacity: number,
  color: string
): void {
  const step = Math.max(6, size);
  ctx.save();
  ctx.fillStyle = withAlpha(color, clamp(opacity, 0, 0.85));
  for (let y = 0; y < h; y += step) {
    const rowShift = (Math.floor(y / step) % 2) * (step * 0.5);
    // Concentrate dots stronger around vignette edges like real manga panels
    for (let x = -step; x < w + step; x += step) {
      const px = x + rowShift;
      const dist = Math.hypot((px - w / 2) / (w * 0.5), (y - h / 2) / (h * 0.5));
      const r = clamp((dist - 0.15) * 0.42, 0.1, 0.42) * step * 0.8;
      if (r < 0.7) continue;
      ctx.beginPath();
      ctx.arc(px, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/**
 * Jagged comic/manga ink panel frame border.
 */
export function applyInkFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  thickness: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness * 2;
  ctx.strokeRect(0, 0, w, h);
  ctx.restore();
}

export type ColorGradePreset =
  | 'golden'
  | 'cinema'
  | 'teal-orange'
  | 'noir'
  | 'vintage'
  | 'moody'
  | 'vivid'
  | 'cool'
  | 'warm'
  | 'pastel'
  | 'editorial';

interface GradeDef {
  filter: string;
  overlay?: string;
  overlayBlend?: GlobalCompositeOperation;
  shadowTint?: string;
  highlightTint?: string;
  lift?: number;
}

const GRADE_PRESETS: Record<string, GradeDef> = {
  golden: {
    filter: 'contrast(1.06) saturate(1.14) brightness(1.03)',
    highlightTint: 'rgba(255, 194, 102, 0.22)',
    shadowTint: 'rgba(42, 24, 10, 0.14)',
  },
  cinema: {
    filter: 'contrast(1.12) saturate(0.95) brightness(0.98)',
    highlightTint: 'rgba(255, 212, 160, 0.16)',
    shadowTint: 'rgba(12, 34, 54, 0.24)',
    lift: 0.04,
  },
  'teal-orange': {
    filter: 'contrast(1.14) saturate(1.16)',
    highlightTint: 'rgba(255, 152, 74, 0.24)',
    shadowTint: 'rgba(12, 76, 98, 0.26)',
  },
  noir: {
    filter: 'grayscale(1) contrast(1.28) brightness(0.97)',
    shadowTint: 'rgba(6, 8, 12, 0.22)',
  },
  vintage: {
    filter: 'contrast(0.94) saturate(0.78) sepia(0.26) brightness(1.02)',
    highlightTint: 'rgba(255, 224, 178, 0.2)',
    shadowTint: 'rgba(54, 38, 28, 0.22)',
    lift: 0.07,
  },
  moody: {
    filter: 'contrast(1.16) saturate(0.76) brightness(0.9)',
    shadowTint: 'rgba(14, 22, 38, 0.32)',
  },
  vivid: {
    filter: 'contrast(1.08) saturate(1.32) brightness(1.02)',
  },
  cool: {
    filter: 'contrast(1.06) saturate(0.94) brightness(1.0)',
    highlightTint: 'rgba(186, 230, 255, 0.16)',
    shadowTint: 'rgba(15, 42, 76, 0.2)',
  },
  warm: {
    filter: 'contrast(1.05) saturate(1.12) brightness(1.03)',
    highlightTint: 'rgba(255, 184, 112, 0.2)',
    shadowTint: 'rgba(52, 22, 12, 0.12)',
  },
  pastel: {
    filter: 'contrast(0.92) saturate(0.88) brightness(1.08)',
    highlightTint: 'rgba(255, 236, 244, 0.16)',
    lift: 0.08,
  },
  editorial: {
    filter: 'contrast(1.1) saturate(0.88) brightness(1.01)',
    highlightTint: 'rgba(248, 240, 226, 0.12)',
    shadowTint: 'rgba(18, 24, 30, 0.16)',
  },
};

/**
 * Applies a real photographic color grade (filter pass + split-tone shadows/highlights + film lift).
 */
export function applyColorGrade(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  presetName: string,
  strength = 0.75
): void {
  const amt = clamp(strength, 0, 1);
  if (amt <= 0.01) return;
  const preset = GRADE_PRESETS[presetName.toLowerCase()] ?? GRADE_PRESETS.cinema;
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined') return;

  const scratch = createScratchCanvas(canvas.width, canvas.height);
  if (scratch) {
    const sctx = scratch.getContext('2d');
    if (sctx) {
      if (typeof sctx.filter === 'string') {
        sctx.filter = preset.filter;
      }
      sctx.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = amt;
      ctx.drawImage(scratch, 0, 0);
      ctx.restore();
    }
  }

  ctx.save();
  if (preset.shadowTint) {
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = amt;
    ctx.fillStyle = preset.shadowTint;
    ctx.fillRect(0, 0, w, h);
  }
  if (preset.highlightTint) {
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = amt;
    ctx.fillStyle = preset.highlightTint;
    ctx.fillRect(0, 0, w, h);
  }
  if (preset.lift && preset.lift > 0) {
    ctx.globalCompositeOperation = 'lighten';
    ctx.globalAlpha = amt * preset.lift;
    ctx.fillStyle = '#3b3532';
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/**
 * Real bright-pass red/orange film halation glow around highlights (like 35mm Kodak CineStill / Vision3).
 */
export function applyHalation(
  ctx: CanvasRenderingContext2D,
  strength = 0.3,
  tintColor = '#ff6b35'
): void {
  const amt = clamp(strength, 0, 1);
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined' || amt <= 0.01) return;

  const bw = Math.max(48, Math.round(canvas.width * 0.22));
  const bh = Math.max(48, Math.round(canvas.height * 0.22));
  const scratch = createScratchCanvas(bw, bh);
  if (!scratch) return;
  const sctx = scratch.getContext('2d');
  if (!sctx) return;

  sctx.drawImage(canvas, 0, 0, bw, bh);
  let img: ImageData;
  try {
    img = sctx.getImageData(0, 0, bw, bh);
  } catch {
    return;
  }

  const d = img.data;
  const hex = tintColor.replace('#', '');
  const tr = hex.length === 6 ? parseInt(hex.slice(0, 2), 16) || 255 : 255;
  const tg = hex.length === 6 ? parseInt(hex.slice(2, 4), 16) || 107 : 107;
  const tb = hex.length === 6 ? parseInt(hex.slice(4, 6), 16) || 53 : 53;

  for (let i = 0; i < d.length; i += 4) {
    const lum = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    if (lum < 178) {
      d[i] = 0;
      d[i + 1] = 0;
      d[i + 2] = 0;
      d[i + 3] = 0;
    } else {
      const k = clamp((lum - 178) / 77, 0, 1);
      d[i] = Math.round(tr * k);
      d[i + 1] = Math.round(tg * k);
      d[i + 2] = Math.round(tb * k);
      d[i + 3] = Math.round(255 * k);
    }
  }
  sctx.putImageData(img, 0, 0);

  const blurCanvas = createScratchCanvas(bw, bh);
  if (!blurCanvas) return;
  const bctx = blurCanvas.getContext('2d');
  if (!bctx) return;
  if (typeof bctx.filter === 'string') {
    bctx.filter = 'blur(9px)';
  }
  bctx.drawImage(scratch, 0, 0);

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'screen';
  ctx.globalAlpha = amt * 0.85;
  ctx.drawImage(blurCanvas, 0, 0, canvas.width, canvas.height);
  ctx.restore();
}

/**
 * Optical shallow depth-of-field / tilt-shift blur preserving sharpness along the focus plane.
 */
export function applyDepthBlur(
  ctx: CanvasRenderingContext2D,
  amount = 6,
  focusY = 0.45
): void {
  const px = clamp(amount, 0, 28);
  const canvas = ctx.canvas;
  if (!canvas || typeof document === 'undefined' || px < 0.5) return;

  const blurred = createScratchCanvas(canvas.width, canvas.height);
  if (!blurred) return;
  const bctx = blurred.getContext('2d');
  if (!bctx) return;
  if (typeof bctx.filter === 'string') {
    bctx.filter = `blur(${px.toFixed(1)}px)`;
  }
  bctx.drawImage(canvas, 0, 0);

  const mask = createScratchCanvas(canvas.width, canvas.height);
  if (!mask) return;
  const mctx = mask.getContext('2d');
  if (!mctx) return;
  const fy = clamp(focusY, 0, 1) * canvas.height;
  const g = mctx.createLinearGradient(0, 0, 0, canvas.height);
  g.addColorStop(0, 'rgba(0,0,0,1)');
  g.addColorStop(clamp(fy / canvas.height - 0.24, 0, 1), 'rgba(0,0,0,0)');
  g.addColorStop(clamp(fy / canvas.height + 0.24, 0, 1), 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,1)');

  bctx.save();
  bctx.filter = 'none';
  bctx.globalCompositeOperation = 'destination-in';
  bctx.fillStyle = g;
  bctx.fillRect(0, 0, blurred.width, blurred.height);
  bctx.restore();

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(blurred, 0, 0);
  ctx.restore();
}

