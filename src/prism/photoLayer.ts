/**
 * Real photorealistic photo & video clip layer renderer for Prism v4.
 * Composites actual <img> and <video> pixels with cover/contain framing,
 * portrait focal point, Ken Burns motion presets, live color grading filters,
 * rounded framing, and honest dark-room slate cards for unattached AI shots.
 */
import { withAlpha } from './colors';
import { clamp, lerp } from './noise';
import type { PrismMediaRegistry } from './media';
import type { RenderContextState } from './types';

export interface MediaLayerDrawParams {
  kind: 'photo' | 'shot' | 'portrait' | 'clip' | 'videoShot';
  name: string;
  src?: string;
  subject?: string;
  setting?: string;
  lighting?: string;
  camera?: string;
  lens?: string;
  mood?: string;
  style?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fit: 'cover' | 'contain' | 'fill';
  focusX: number; // 0..1
  focusY: number; // 0..1
  zoom: number;
  panX: number;
  panY: number;
  motion: string;
  brightness: number;
  contrast: number;
  saturation: number;
  blur: number;
  sepia: number;
  grayscale: number;
  hue: number;
  warmth: number;
  radius: number;
  borderColor?: string;
  borderWidth: number;
  videoOffset: number;
  videoRate: number;
  shadowStrength: number;
  fullFrame: boolean;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = clamp(r, 0, Math.min(w, h) * 0.5);
  ctx.beginPath();
  if (rad <= 0.1) {
    ctx.rect(x, y, w, h);
    return;
  }
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function computeMotionTransform(
  motion: string,
  progress: number
): { scale: number; tx: number; ty: number } {
  const p = clamp(progress, 0, 1);
  // Smooth ease-in-out
  const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
  switch (motion.toLowerCase()) {
    case 'pushin':
    case 'zoomin':
      return { scale: lerp(1.0, 1.14, e), tx: 0, ty: 0 };
    case 'pullout':
    case 'zoomout':
      return { scale: lerp(1.16, 1.0, e), tx: 0, ty: 0 };
    case 'panleft':
      return { scale: 1.12, tx: lerp(0.05, -0.05, e), ty: 0 };
    case 'panright':
      return { scale: 1.12, tx: lerp(-0.05, 0.05, e), ty: 0 };
    case 'panup':
      return { scale: 1.12, tx: 0, ty: lerp(0.04, -0.04, e) };
    case 'pandown':
      return { scale: 1.12, tx: 0, ty: lerp(-0.04, 0.04, e) };
    case 'drift':
      return {
        scale: lerp(1.05, 1.13, e),
        tx: Math.sin(e * Math.PI) * 0.025,
        ty: lerp(0.015, -0.02, e),
      };
    case 'kenburns':
      return {
        scale: lerp(1.02, 1.15, e),
        tx: lerp(-0.025, 0.025, e),
        ty: lerp(0.01, -0.015, e),
      };
    default:
      return { scale: 1, tx: 0, ty: 0 };
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawShotSlate(
  ctx: CanvasRenderingContext2D,
  params: MediaLayerDrawParams,
  left: number,
  top: number,
  boxW: number,
  boxH: number,
  stateLabel: string,
  promptText: string
): void {
  // Deep cinema dark-room slate (never a fake cartoon/box-man)
  const bg = ctx.createLinearGradient(left, top, left + boxW, top + boxH);
  bg.addColorStop(0, '#0f131c');
  bg.addColorStop(0.5, '#131926');
  bg.addColorStop(1, '#0b0e14');
  ctx.fillStyle = bg;
  ctx.fillRect(left, top, boxW, boxH);

  // Subtle ambient warm rim gradient
  const glow = ctx.createRadialGradient(
    left + boxW * 0.5,
    top + boxH * 0.42,
    0,
    left + boxW * 0.5,
    top + boxH * 0.42,
    Math.max(boxW, boxH) * 0.55
  );
  glow.addColorStop(0, 'rgba(245, 165, 36, 0.08)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(left, top, boxW, boxH);

  // Crisp optical camera corner brackets
  const pad = Math.min(boxW, boxH) * 0.08;
  const arm = Math.min(boxW, boxH) * 0.055;
  ctx.strokeStyle = 'rgba(245, 165, 36, 0.42)';
  ctx.lineWidth = 2;
  const corners: Array<[number, number, number, number]> = [
    [left + pad, top + pad, 1, 1],
    [left + boxW - pad, top + pad, -1, 1],
    [left + pad, top + boxH - pad, 1, -1],
    [left + boxW - pad, top + boxH - pad, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + arm * dx, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + arm * dy);
    ctx.stroke();
  }

  // Center slate typography
  const cx = left + boxW / 2;
  const cy = top + boxH / 2;
  const scale = clamp(Math.min(boxW, boxH) / 720, 0.55, 1.35);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = `600 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#F5A524';
  ctx.fillText(stateLabel.toUpperCase(), cx, cy - 78 * scale);

  ctx.font = `700 ${Math.round(34 * scale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(params.name, cx, cy - 36 * scale);

  const metaParts: string[] = [];
  if (params.lens) metaParts.push(params.lens);
  if (params.camera && !metaParts.some((m) => params.camera!.toLowerCase().includes(m.toLowerCase()))) {
    metaParts.push(params.camera);
  } else if (params.camera) {
    metaParts.splice(0, metaParts.length, params.camera);
  }
  if (params.mood) metaParts.push(`${params.mood} mood`);
  let promptStartY = cy + 32 * scale;
  if (metaParts.length > 0) {
    ctx.font = `500 ${Math.round(15 * scale)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = '#94A3B8';
    const metaLines = wrapText(ctx, metaParts.join('  ·  '), boxW * 0.72, 2);
    metaLines.forEach((line, idx) => {
      ctx.fillText(line, cx, cy + (4 + idx * 22) * scale);
    });
    promptStartY = cy + (26 + metaLines.length * 22) * scale;
  }

  if (promptText) {
    ctx.font = `400 ${Math.round(18 * scale)}px "Plus Jakarta Sans", system-ui, sans-serif`;
    ctx.fillStyle = '#CBD5E1';
    const lines = wrapText(ctx, `"${promptText}"`, boxW * 0.68, 3);
    lines.forEach((line, idx) => {
      ctx.fillText(line, cx, promptStartY + idx * 26 * scale);
    });
  }

  ctx.font = `500 ${Math.round(14 * scale)}px "JetBrains Mono", monospace`;
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(
    'Drop a photo or video onto this canvas  ·  or click Prompts to copy spec',
    cx,
    top + boxH - pad - 16 * scale
  );
}

export function drawMediaLayer(
  ctx: CanvasRenderingContext2D,
  params: MediaLayerDrawParams,
  state: RenderContextState,
  registry?: PrismMediaRegistry
): void {
  const left = params.fullFrame ? 0 : params.x - params.w / 2;
  const top = params.fullFrame ? 0 : params.y - params.h / 2;
  const boxW = params.fullFrame ? state.w : params.w;
  const boxH = params.fullFrame ? state.h : params.h;

  const compiledParts: string[] = [];
  if (params.style) compiledParts.push(params.style);
  if (params.subject) compiledParts.push(params.subject);
  if (params.setting) compiledParts.push(`in ${params.setting}`);
  const promptPreview = compiledParts.join(', ');

  ctx.save();

  if (params.shadowStrength > 0.01 && !params.fullFrame) {
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${clamp(params.shadowStrength, 0, 0.9)})`;
    ctx.shadowBlur = 32 * params.shadowStrength;
    ctx.shadowOffsetY = 14 * params.shadowStrength;
    drawRoundedRectPath(ctx, left, top, boxW, boxH, params.radius);
    ctx.fillStyle = '#0e1015';
    ctx.fill();
    ctx.restore();
  }

  drawRoundedRectPath(ctx, left, top, boxW, boxH, params.radius);
  ctx.clip();

  const hintKind: 'image' | 'video' =
    params.kind === 'clip' || params.kind === 'videoShot' ? 'video' : 'image';
  const desiredVideoTime = Math.max(0, params.videoOffset + state.sceneT * params.videoRate);

  const drawable =
    params.src && registry
      ? registry.getDrawable(params.src, hintKind, desiredVideoTime)
      : undefined;

  if (!drawable || drawable.status !== 'ready' || !drawable.source || drawable.width <= 0 || drawable.height <= 0) {
    const label = !params.src
      ? `${params.kind} · awaiting real media`
      : drawable?.status === 'error'
      ? `${params.kind} · could not load media`
      : `${params.kind} · loading media…`;
    drawShotSlate(ctx, params, left, top, boxW, boxH, label, promptPreview);
  } else {
    const srcW = drawable.width;
    const srcH = drawable.height;
    const srcAspect = srcW / Math.max(1, srcH);
    const dstAspect = boxW / Math.max(1, boxH);

    // Base draw dimensions
    let dw = boxW;
    let dh = boxH;
    if (params.fit === 'cover') {
      if (srcAspect > dstAspect) {
        dh = boxH;
        dw = dh * srcAspect;
      } else {
        dw = boxW;
        dh = dw / srcAspect;
      }
    } else if (params.fit === 'contain') {
      // Matte dark fill behind contained photo
      ctx.fillStyle = '#090b10';
      ctx.fillRect(left, top, boxW, boxH);
      if (srcAspect > dstAspect) {
        dw = boxW;
        dh = dw / srcAspect;
      } else {
        dh = boxH;
        dw = dh * srcAspect;
      }
    }

    const motionT = computeMotionTransform(params.motion, state.sceneProgress);
    const totalZoom = Math.max(0.1, params.zoom * motionT.scale);
    dw *= totalZoom;
    dh *= totalZoom;

    // Position using focal point (0..1) clamped gently inside cover overflow
    let dx = left + (boxW - dw) * params.focusX;
    let dy = top + (boxH - dh) * params.focusY;
    dx += params.panX + motionT.tx * boxW;
    dy += params.panY + motionT.ty * boxH;

    if (params.fit === 'cover') {
      dx = clamp(dx, left + boxW - dw, left);
      dy = clamp(dy, top + boxH - dh, top);
    }

    // Per-media optical filter pass
    const filters: string[] = [];
    if (Math.abs(params.brightness - 1) > 0.005) filters.push(`brightness(${params.brightness.toFixed(3)})`);
    if (Math.abs(params.contrast - 1) > 0.005) filters.push(`contrast(${params.contrast.toFixed(3)})`);
    if (Math.abs(params.saturation - 1) > 0.005) filters.push(`saturate(${params.saturation.toFixed(3)})`);
    if (params.blur > 0.1) filters.push(`blur(${params.blur.toFixed(1)}px)`);
    if (params.sepia > 0.005) filters.push(`sepia(${clamp(params.sepia, 0, 1).toFixed(3)})`);
    if (params.grayscale > 0.005) filters.push(`grayscale(${clamp(params.grayscale, 0, 1).toFixed(3)})`);
    if (Math.abs(params.hue) > 0.5) filters.push(`hue-rotate(${params.hue.toFixed(1)}deg)`);

    ctx.save();
    if (typeof ctx.filter === 'string' && filters.length > 0) {
      ctx.filter = filters.join(' ');
    }
    ctx.drawImage(drawable.source, dx, dy, dw, dh);
    ctx.restore();

    // Subtle warmth / cool temperature shift
    if (Math.abs(params.warmth) > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle =
        params.warmth > 0
          ? withAlpha('#ff9e44', clamp(params.warmth * 0.65, 0, 0.55))
          : withAlpha('#52b4ff', clamp(-params.warmth * 0.65, 0, 0.55));
      ctx.fillRect(left, top, boxW, boxH);
      ctx.restore();
    }
  }

  ctx.restore();

  if (params.borderWidth > 0 && params.borderColor) {
    ctx.save();
    drawRoundedRectPath(ctx, left, top, boxW, boxH, params.radius);
    ctx.strokeStyle = params.borderColor;
    ctx.lineWidth = params.borderWidth;
    ctx.stroke();
    ctx.restore();
  }
}
