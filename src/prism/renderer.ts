import { resolveColorName, withAlpha } from './colors';
import {
  drawDebrisField,
  drawDomainExpansion,
  drawEnergyAura,
  drawEnergyBeam,
  drawEnergyOrb,
  drawExplosion,
  drawFighter,
  drawLensFlare,
  drawLightningBolt,
  drawMangaCallout,
  drawRealityCracks,
  drawShockwave,
  drawSlashArc,
  drawSpeedlines,
} from './animeVfx';
import {
  drawAmvCaption,
  drawAnimeCloseup,
  drawCelSmoke,
  drawCity3D,
  drawCleaveGrid,
  drawCrosshatch,
  drawCube3D,
  drawDharmaWheel,
  drawHollowPurpleVortex,
  drawInkSplatter,
  drawMalevolentShrine,
  drawSplitFace,
} from './animeCinema';
import {
  applyColorGrade,
  applyDepthBlur,
  applyGlitchSlices,
  applyHalation,
  applyHalftone,
  applyImpactFrame,
  applyInkFrame,
  applyRealBloom,
  applyRgbSplit,
  applyZoomBlur,
} from './postFx';
import { drawMediaLayer } from './photoLayer';
import { MEDIA_LAYER_NAMES } from './shots';
import { sharedMediaRegistry, type PrismMediaRegistry } from './media';
import { createEnv, evalExpr, isGradient, lookupVar, setVar, toBool, toColorString, toNumber, type Env } from './evaluator';
import { applyEase, clamp, fbm2D, lerp, mulberry32, valueNoise2D } from './noise';
import type {
  AnimDirective,
  CompiledLayerSummary,
  DefStmt,
  EffectStmt,
  Expr,
  GradientValue,
  GroupStmt,
  LayerStmt,
  PrismProgram,
  RenderContextState,
  RuntimeValue,
  SceneStmt,
  Statement,
} from './types';

export interface RenderOptions {
  time?: number;
  width?: number;
  height?: number;
  showGrid?: boolean;
  showSafeGuides?: boolean;
  mediaRegistry?: PrismMediaRegistry;
}

let activeMediaRegistry: PrismMediaRegistry = sharedMediaRegistry;

interface TransformMod {
  dx: number;
  dy: number;
  scaleX: number;
  scaleY: number;
  rotateDeg: number;
  opacity: number;
  typewriterProgress?: number;
  orbitOverride?: { x: number; y: number };
}

function makeCanvasGradient(
  ctx: CanvasRenderingContext2D,
  grad: GradientValue,
  x0: number,
  y0: number,
  w: number,
  h: number
): CanvasGradient {
  let g: CanvasGradient;
  if (grad.style === 'radial') {
    const cx = x0 + w / 2;
    const cy = y0 + h / 2;
    const r = Math.max(w, h) * 0.55;
    g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r));
  } else if (grad.style === 'conic' && typeof ctx.createConicGradient === 'function') {
    const angleRad = ((grad.angle ?? 0) * Math.PI) / 180;
    g = ctx.createConicGradient(angleRad, x0 + w / 2, y0 + h / 2);
  } else {
    let sx = x0;
    let sy = y0;
    let ex = x0;
    let ey = y0 + h;

    if (grad.direction) {
      const [from, to] = grad.direction.split('->');
      if (from === 'left' && to === 'right') {
        sx = x0; sy = y0 + h / 2; ex = x0 + w; ey = y0 + h / 2;
      } else if (from === 'right' && to === 'left') {
        sx = x0 + w; sy = y0 + h / 2; ex = x0; ey = y0 + h / 2;
      } else if (from === 'bottom' && to === 'top') {
        sx = x0; sy = y0 + h; ex = x0; ey = y0;
      } else if (from === 'top' && to === 'bottom') {
        sx = x0; sy = y0; ex = x0; ey = y0 + h;
      }
    } else if (grad.angle !== undefined) {
      const rad = ((grad.angle - 90) * Math.PI) / 180;
      const dx = Math.cos(rad) * w * 0.5;
      const dy = Math.sin(rad) * h * 0.5;
      sx = x0 + w / 2 - dx;
      sy = y0 + h / 2 - dy;
      ex = x0 + w / 2 + dx;
      ey = y0 + h / 2 + dy;
    }

    g = ctx.createLinearGradient(sx, sy, ex, ey);
  }

  const count = grad.stops.length;
  grad.stops.forEach((stop, idx) => {
    const pos = count === 1 ? 0 : idx / (count - 1);
    g.addColorStop(pos, resolveColorName(stop));
  });
  return g;
}

function resolveFill(
  ctx: CanvasRenderingContext2D,
  val: RuntimeValue | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  fallback = '#f5a524'
): string | CanvasGradient {
  if (val === undefined || val === null) return fallback;
  if (isGradient(val)) {
    return makeCanvasGradient(ctx, val, x, y, w, h);
  }
  return toColorString(val, fallback);
}

function evalAnimModifiers(
  anims: AnimDirective[],
  env: Env,
  state: RenderContextState
): TransformMod {
  const mod: TransformMod = {
    dx: 0,
    dy: 0,
    scaleX: 1,
    scaleY: 1,
    rotateDeg: 0,
    opacity: 1,
  };

  for (const a of anims) {
    if (a.kind === 'fade' && a.fade) {
      let op = 1;
      const easeName = a.fade.ease ?? 'inOutSine';
      if (a.fade.inEnd) {
        const s = a.fade.inStart ? toNumber(evalExpr(a.fade.inStart, env, state)) : 0;
        const e = toNumber(evalExpr(a.fade.inEnd, env, state));
        if (e > s) {
          const k = clamp((state.sceneT - s) / (e - s), 0, 1);
          op *= applyEase(easeName, k);
        }
      }
      if (a.fade.outStart) {
        const s = toNumber(evalExpr(a.fade.outStart, env, state));
        const e = a.fade.outEnd ? toNumber(evalExpr(a.fade.outEnd, env, state)) : state.sceneDuration;
        if (e > s && state.sceneT >= s) {
          const k = clamp((state.sceneT - s) / (e - s), 0, 1);
          op *= 1 - applyEase(easeName, k);
        }
      }
      mod.opacity *= op;
    } else if (a.kind === 'move' && a.props.value) {
      const v = evalExpr(a.props.value, env, state);
      if (Array.isArray(v) && v.length >= 2) {
        mod.dx += toNumber(v[0]);
        mod.dy += toNumber(v[1]);
      }
    } else if (a.kind === 'moveX' && a.props.value) {
      const v = evalExpr(a.props.value, env, state, 'x');
      mod.dx += toNumber(v);
    } else if (a.kind === 'moveY' && a.props.value) {
      const v = evalExpr(a.props.value, env, state, 'y');
      mod.dy += toNumber(v);
    } else if (a.kind === 'scale' && a.props.value) {
      const v = evalExpr(a.props.value, env, state);
      const s = toNumber(v, 1);
      mod.scaleX *= s;
      mod.scaleY *= s;
    } else if (a.kind === 'spin' && a.props.value) {
      const v = evalExpr(a.props.value, env, state);
      mod.rotateDeg += toNumber(v);
    } else if (a.kind === 'rotate' && a.props.value) {
      const v = evalExpr(a.props.value, env, state);
      mod.rotateDeg += toNumber(v);
    } else if (a.kind === 'pulse' && a.props.value) {
      const range = evalExpr(a.props.value, env, state);
      const every = a.props.every ? Math.max(0.2, toNumber(evalExpr(a.props.every, env, state), 2)) : 2;
      const minS = Array.isArray(range) ? toNumber(range[0], 0.94) : 0.94;
      const maxS = Array.isArray(range) ? toNumber(range[1], 1.06) : toNumber(range, 1.06);
      const s = lerp(minS, maxS, (Math.sin((state.sceneT / every) * Math.PI * 2 - Math.PI / 2) + 1) / 2);
      mod.scaleX *= s;
      mod.scaleY *= s;
    } else if (a.kind === 'bob' && a.props.value) {
      const amp = toNumber(evalExpr(a.props.value, env, state), 12);
      const every = a.props.every ? Math.max(0.2, toNumber(evalExpr(a.props.every, env, state), 3)) : 3;
      mod.dy += Math.sin((state.sceneT / every) * Math.PI * 2) * amp;
    } else if (a.kind === 'orbit') {
      let cx = state.w / 2;
      let cy = state.h / 2;
      if (a.props.center) {
        const cVal = evalExpr(a.props.center, env, state);
        if (Array.isArray(cVal) && cVal.length >= 2) {
          cx = toNumber(cVal[0], cx);
          cy = toNumber(cVal[1], cy);
        }
      } else {
        if (a.props.cx) cx = toNumber(evalExpr(a.props.cx, env, state, 'x'), cx);
        if (a.props.cy) cy = toNumber(evalExpr(a.props.cy, env, state, 'y'), cy);
      }
      const radius = a.props.radius ? toNumber(evalExpr(a.props.radius, env, state), 120) : 120;
      const speed = a.props.speed ? toNumber(evalExpr(a.props.speed, env, state), 0.5) : 0.5;
      const offset = a.props.offset ? toNumber(evalExpr(a.props.offset, env, state), 0) : 0;
      const ang = state.sceneT * speed * Math.PI * 2 + (offset * Math.PI) / 180;
      mod.orbitOverride = { x: cx + Math.cos(ang) * radius, y: cy + Math.sin(ang) * radius };
    } else if (a.kind === 'typewriter' && a.props.value) {
      const r = a.props.value;
      if (r.kind === 'range') {
        const s = toNumber(evalExpr(r.start, env, state));
        const e = toNumber(evalExpr(r.end, env, state));
        mod.typewriterProgress = clamp((state.sceneT - s) / Math.max(0.01, e - s), 0, 1);
      } else {
        const dur = Math.max(0.05, toNumber(evalExpr(r, env, state)));
        mod.typewriterProgress = clamp(state.sceneT / dur, 0, 1);
      }
    }
  }

  return mod;
}

function getProp(
  props: Record<string, Expr>,
  keys: string[],
  env: Env,
  state: RenderContextState,
  axis: 'x' | 'y' | 'none' = 'none'
): RuntimeValue | undefined {
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(props, k)) {
      return evalExpr(props[k], env, state, axis);
    }
  }
  return undefined;
}

function evalNumProp(
  props: Record<string, Expr>,
  keys: string[],
  fallback: number,
  env: Env,
  state: RenderContextState,
  axis: 'x' | 'y' | 'none' = 'none'
): number {
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(props, k)) {
      const expr = props[k];
      const v = evalExpr(expr, env, state, axis);
      const num = toNumber(v, fallback);
      // Gracefully interpret bare unitless normalized fractions (e.g. `at (0.5, 0.48)`, `y 0.72`)
      if (
        axis !== 'none' &&
        expr.kind === 'number' &&
        expr.unit === undefined &&
        num > 0 &&
        num < 1
      ) {
        return axis === 'x' ? num * state.w : num * state.h;
      }
      return num;
    }
  }
  return fallback;
}

function evalUnitSizeProp(
  props: Record<string, Expr>,
  keys: string[],
  fallback: number,
  env: Env,
  state: RenderContextState,
  basis: 'min' | 'w' | 'h' = 'min'
): number {
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(props, k)) {
      const expr = props[k];
      const v = evalExpr(expr, env, state);
      const num = toNumber(v, fallback);
      if (expr.kind === 'number' && expr.unit === undefined && num > 0 && num < 1) {
        if (basis === 'w') return num * state.w;
        if (basis === 'h') return num * state.h;
        return num * Math.min(state.w, state.h);
      }
      return num;
    }
  }
  return fallback;
}

function evalColorProp(
  props: Record<string, Expr>,
  keys: string[],
  fallback: string,
  env: Env,
  state: RenderContextState
): string {
  const v = getProp(props, keys, env, state);
  return v !== undefined ? toColorString(v, fallback) : fallback;
}

function renderLayer(
  ctx: CanvasRenderingContext2D,
  stmt: LayerStmt,
  env: Env,
  state: RenderContextState
): void {
  const p = stmt.props;
  const mod = evalAnimModifiers(stmt.anims, env, state);

  const staticOpacity = evalNumProp(p, ['opacity', 'alpha'], 1, env, state);
  const totalOpacity = clamp(staticOpacity * mod.opacity, 0, 1);
  if (totalOpacity <= 0.002) return;

  const baseX = mod.orbitOverride
    ? mod.orbitOverride.x
    : evalNumProp(p, ['x'], state.w / 2, env, state, 'x');
  const baseY = mod.orbitOverride
    ? mod.orbitOverride.y
    : evalNumProp(p, ['y'], state.h / 2, env, state, 'y');

  const x = baseX + mod.dx;
  const y = baseY + mod.dy;
  const staticRotate = evalNumProp(p, ['rotate', 'rotation', 'angle'], 0, env, state);
  const rotateRad = ((staticRotate + mod.rotateDeg) * Math.PI) / 180;
  const staticScale = evalNumProp(p, ['scale'], 1, env, state);
  const sx = staticScale * mod.scaleX;
  const sy = staticScale * mod.scaleY;

  const blend = getProp(p, ['blend', 'composite'], env, state);
  const shadow = evalNumProp(p, ['shadow', 'glow'], 0, env, state);
  const shadowColor = evalColorProp(p, ['shadowColor', 'glowColor'], '#000000', env, state);
  const blur = evalNumProp(p, ['blur'], 0, env, state);

  ctx.save();
  ctx.globalAlpha *= totalOpacity;

  if (typeof blend === 'string' && blend) {
    try {
      ctx.globalCompositeOperation = blend as GlobalCompositeOperation;
    } catch {
      // Ignore invalid blend mode
    }
  }

  if (blur > 0 && typeof ctx.filter === 'string') {
    ctx.filter = `blur(${blur}px)`;
  }

  if (shadow > 0) {
    ctx.shadowBlur = shadow;
    ctx.shadowColor = shadowColor;
  }

  const lt = stmt.layerType.toLowerCase();

  // Prism v4 Photorealistic Photo / Shot / Portrait / Video Clip layers
  if (MEDIA_LAYER_NAMES.has(lt)) {
    const primaryStr = stmt.primaryArg ? String(evalExpr(stmt.primaryArg, env, state) ?? '') : undefined;
    const looksLikeSrc =
      primaryStr !== undefined &&
      (/^(https?:\/\/|\/|data:|blob:|\.\.?\/)/i.test(primaryStr) ||
        /\.(png|jpe?g|webp|gif|mp4|webm|mov)(\?.*)?$/i.test(primaryStr));
    const explicitSrc = getProp(p, ['src', 'url', 'file'], env, state);
    const src =
      typeof explicitSrc === 'string' && explicitSrc.trim()
        ? explicitSrc.trim()
        : looksLikeSrc
        ? primaryStr
        : undefined;
    const explicitName = getProp(p, ['name', 'title'], env, state);
    const name =
      typeof explicitName === 'string' && explicitName.trim()
        ? explicitName.trim()
        : !looksLikeSrc && primaryStr
        ? primaryStr
        : 'Portrait Shot';

    const hasExplicitSize = p.w !== undefined || p.width !== undefined || p.h !== undefined || p.height !== undefined;
    const boxW = evalNumProp(p, ['w', 'width'], state.w, env, state, 'x');
    const boxH = evalNumProp(p, ['h', 'height'], state.h, env, state, 'y');
    const hasExplicitPos = p.x !== undefined || p.y !== undefined;
    const fullFrame = !hasExplicitSize && !hasExplicitPos;

    const rawFit = String(getProp(p, ['fit'], env, state) ?? 'cover').toLowerCase();
    const fit: 'cover' | 'contain' | 'fill' =
      rawFit === 'contain' ? 'contain' : rawFit === 'fill' ? 'fill' : 'cover';

    let focusX = 0.5;
    let focusY = lt === 'portrait' ? 0.35 : 0.45;
    const focusVal = getProp(p, ['focus', 'anchor'], env, state);
    if (Array.isArray(focusVal) && focusVal.length >= 2) {
      focusX = clamp(toNumber(focusVal[0]) > 1 ? toNumber(focusVal[0]) / state.w : toNumber(focusVal[0]), 0, 1);
      focusY = clamp(toNumber(focusVal[1]) > 1 ? toNumber(focusVal[1]) / state.h : toNumber(focusVal[1]), 0, 1);
    } else if (p.focusX !== undefined || p.focusY !== undefined) {
      focusX = clamp(evalNumProp(p, ['focusX'], focusX, env, state), 0, 1);
      focusY = clamp(evalNumProp(p, ['focusY'], focusY, env, state), 0, 1);
    }

    const kind: 'photo' | 'shot' | 'portrait' | 'clip' | 'videoShot' =
      lt === 'videoshot' ? 'videoShot' : (lt as 'photo' | 'shot' | 'portrait' | 'clip');

    const strProp = (keys: string[]) => {
      const v = getProp(p, keys, env, state);
      return v !== undefined && v !== null ? String(v) : undefined;
    };

    const borderRaw = getProp(p, ['border', 'stroke'], env, state);
    const borderColor = borderRaw !== undefined ? toColorString(borderRaw, '#ffffff') : undefined;
    const borderWidth = borderColor ? evalNumProp(p, ['borderWidth', 'strokeWidth'], 2, env, state) : 0;

    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= totalOpacity;
    if (typeof blend === 'string' && blend) {
      try {
        ctx.globalCompositeOperation = blend as GlobalCompositeOperation;
      } catch {
        // ignore invalid blend
      }
    }

    drawMediaLayer(
      ctx,
      {
        kind,
        name,
        src,
        subject: strProp(['subject', 'prompt']),
        setting: strProp(['setting', 'location', 'background']),
        lighting: strProp(['lighting', 'light']),
        camera: strProp(['camera']),
        lens: strProp(['lens']),
        mood: strProp(['mood']),
        style: strProp(['style', 'quality']),
        x: fullFrame ? state.w / 2 : x,
        y: fullFrame ? state.h / 2 : y,
        w: boxW,
        h: boxH,
        fit,
        focusX,
        focusY,
        zoom: evalNumProp(p, ['zoom'], staticScale, env, state),
        panX: evalNumProp(p, ['panX'], 0, env, state, 'x'),
        panY: evalNumProp(p, ['panY'], 0, env, state, 'y'),
        motion: String(getProp(p, ['motion', 'kenBurns'], env, state) ?? 'none'),
        brightness: evalNumProp(p, ['exposure', 'brightness'], 1, env, state),
        contrast: evalNumProp(p, ['contrast'], 1, env, state),
        saturation: evalNumProp(p, ['saturation', 'saturate'], 1, env, state),
        blur,
        sepia: evalNumProp(p, ['sepia'], 0, env, state),
        grayscale: evalNumProp(p, ['grayscale', 'bw'], 0, env, state),
        hue: evalNumProp(p, ['hue', 'hueRotate'], 0, env, state),
        warmth: evalNumProp(p, ['warmth', 'temperature', 'temp'], 0, env, state),
        radius: evalNumProp(p, ['radius', 'rounded'], 0, env, state),
        borderColor,
        borderWidth,
        videoOffset: evalNumProp(p, ['offset', 'start'], 0, env, state),
        videoRate: evalNumProp(p, ['rate', 'speed', 'playbackRate'], 1, env, state),
        shadowStrength: shadow,
        fullFrame,
      },
      state,
      activeMediaRegistry
    );

    ctx.restore();
    return;
  }

  // Environment / Procedural full-canvas layers (ignore origin transform unless explicitly scaled)
  if (['sky', 'stars', 'clouds', 'aurora', 'mountains', 'water', 'pinerow', 'cityline', 'particles', 'grid', 'dots', 'domain', 'speedlines', 'splitface', 'versus', 'city3d', 'skyline3d', 'shrine', 'malevolentshrine', 'crosshatch', 'hatch', 'cleavegrid', 'mangaslash'].includes(lt)) {
    drawProceduralLayer(ctx, lt, p, env, state, stmt.primaryArg);
    ctx.restore();
    return;
  }

  // Transformable layers
  ctx.translate(x, y);
  if (rotateRad !== 0) ctx.rotate(rotateRad);
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

  switch (lt) {
    case 'circle': {
      const r = evalNumProp(p, ['r', 'radius'], 60, env, state);
      const fillVal = getProp(p, ['fill', 'color'], env, state);
      const strokeVal = getProp(p, ['stroke', 'border'], env, state);
      const strokeW = evalNumProp(p, ['strokeWidth', 'lineWidth', 'width'], 2, env, state);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(0.5, r), 0, Math.PI * 2);
      if (fillVal !== undefined || strokeVal === undefined) {
        if (fillVal !== 'none' && fillVal !== 'transparent') {
          ctx.fillStyle = resolveFill(ctx, fillVal, -r, -r, r * 2, r * 2, '#f5a524');
          ctx.fill();
        }
      }
      if (strokeVal !== undefined && strokeVal !== 'none') {
        ctx.strokeStyle = resolveFill(ctx, strokeVal, -r, -r, r * 2, r * 2, '#ffffff');
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
      break;
    }

    case 'ellipse': {
      const rx = evalNumProp(p, ['rx', 'w', 'width'], 90, env, state);
      const ry = evalNumProp(p, ['ry', 'h', 'height'], 55, env, state);
      const fillVal = getProp(p, ['fill', 'color'], env, state);
      const strokeVal = getProp(p, ['stroke', 'border'], env, state);
      const strokeW = evalNumProp(p, ['strokeWidth', 'lineWidth'], 2, env, state);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
      if (fillVal !== 'none') {
        ctx.fillStyle = resolveFill(ctx, fillVal, -rx, -ry, rx * 2, ry * 2, '#f5a524');
        ctx.fill();
      }
      if (strokeVal !== undefined && strokeVal !== 'none') {
        ctx.strokeStyle = toColorString(strokeVal);
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
      break;
    }

    case 'rect':
    case 'rounded':
    case 'square': {
      const rw = evalNumProp(p, ['w', 'width', 'size'], 140, env, state, 'x');
      const rh = lt === 'square' ? rw : evalNumProp(p, ['h', 'height', 'size'], 90, env, state, 'y');
      const rad = lt === 'rounded'
        ? evalNumProp(p, ['radius', 'r', 'round'], 16, env, state)
        : evalNumProp(p, ['radius', 'r', 'round'], 0, env, state);
      const fillVal = getProp(p, ['fill', 'color'], env, state);
      const strokeVal = getProp(p, ['stroke', 'border'], env, state);
      const strokeW = evalNumProp(p, ['strokeWidth', 'lineWidth'], 2, env, state);

      drawRoundedRectPath(ctx, -rw / 2, -rh / 2, rw, rh, rad);
      if (fillVal !== 'none' && (fillVal !== undefined || strokeVal === undefined)) {
        ctx.fillStyle = resolveFill(ctx, fillVal, -rw / 2, -rh / 2, rw, rh, '#334155');
        ctx.fill();
      }
      if (strokeVal !== undefined && strokeVal !== 'none') {
        ctx.strokeStyle = resolveFill(ctx, strokeVal, -rw / 2, -rh / 2, rw, rh, '#f8fafc');
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
      break;
    }

    case 'ring': {
      const r = evalNumProp(p, ['r', 'radius'], 90, env, state);
      const strokeW = evalNumProp(p, ['strokeWidth', 'thickness', 'width'], 6, env, state);
      const colorVal = getProp(p, ['color', 'stroke', 'fill'], env, state);
      const dash = getProp(p, ['dash'], env, state);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, r), 0, Math.PI * 2);
      if (Array.isArray(dash)) ctx.setLineDash(dash.map((d) => toNumber(d)));
      ctx.strokeStyle = resolveFill(ctx, colorVal, -r, -r, r * 2, r * 2, '#f5a524');
      ctx.lineWidth = strokeW;
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'arc': {
      const r = evalNumProp(p, ['r', 'radius'], 90, env, state);
      const startDeg = evalNumProp(p, ['start', 'from'], 0, env, state);
      const endDeg = evalNumProp(p, ['end', 'to'], 220, env, state);
      const strokeW = evalNumProp(p, ['strokeWidth', 'thickness', 'width'], 8, env, state);
      const colorVal = getProp(p, ['color', 'stroke', 'fill'], env, state);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, r), ((startDeg - 90) * Math.PI) / 180, ((endDeg - 90) * Math.PI) / 180);
      ctx.strokeStyle = resolveFill(ctx, colorVal, -r, -r, r * 2, r * 2, '#f5a524');
      ctx.lineWidth = strokeW;
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }

    case 'polygon': {
      const sides = Math.max(3, Math.round(evalNumProp(p, ['sides', 'n'], 6, env, state)));
      const r = evalNumProp(p, ['r', 'radius', 'size'], 70, env, state);
      const fillVal = getProp(p, ['fill', 'color'], env, state);
      const strokeVal = getProp(p, ['stroke'], env, state);
      const strokeW = evalNumProp(p, ['strokeWidth'], 2, env, state);
      ctx.beginPath();
      for (let i = 0; i < sides; i++) {
        const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (fillVal !== 'none' && (fillVal !== undefined || strokeVal === undefined)) {
        ctx.fillStyle = resolveFill(ctx, fillVal, -r, -r, r * 2, r * 2, '#f5a524');
        ctx.fill();
      }
      if (strokeVal !== undefined && strokeVal !== 'none') {
        ctx.strokeStyle = toColorString(strokeVal);
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
      break;
    }

    case 'star': {
      const points = Math.max(3, Math.round(evalNumProp(p, ['points', 'n'], 5, env, state)));
      const outerR = evalNumProp(p, ['r', 'outer', 'radius', 'size'], 70, env, state);
      const innerR = evalNumProp(p, ['inner', 'innerRadius'], outerR * 0.45, env, state);
      const fillVal = getProp(p, ['fill', 'color'], env, state);
      const strokeVal = getProp(p, ['stroke'], env, state);
      const strokeW = evalNumProp(p, ['strokeWidth'], 2, env, state);
      ctx.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const rad = i % 2 === 0 ? outerR : innerR;
        const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      if (fillVal !== 'none' && (fillVal !== undefined || strokeVal === undefined)) {
        ctx.fillStyle = resolveFill(ctx, fillVal, -outerR, -outerR, outerR * 2, outerR * 2, '#ffd166');
        ctx.fill();
      }
      if (strokeVal !== undefined && strokeVal !== 'none') {
        ctx.strokeStyle = toColorString(strokeVal);
        ctx.lineWidth = strokeW;
        ctx.stroke();
      }
      break;
    }

    case 'line': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const fromVal = getProp(p, ['from', 'start'], env, state);
      const toVal = getProp(p, ['to', 'end'], env, state);
      const x1 =
        Array.isArray(fromVal) && fromVal.length >= 2
          ? toNumber(fromVal[0])
          : evalNumProp(p, ['x1', 'x'], state.w * 0.2, env, state, 'x');
      const y1 =
        Array.isArray(fromVal) && fromVal.length >= 2
          ? toNumber(fromVal[1])
          : evalNumProp(p, ['y1', 'y'], state.h * 0.5, env, state, 'y');
      const x2 =
        Array.isArray(toVal) && toVal.length >= 2
          ? toNumber(toVal[0])
          : evalNumProp(p, ['x2'], state.w * 0.8, env, state, 'x');
      const y2 =
        Array.isArray(toVal) && toVal.length >= 2
          ? toNumber(toVal[1])
          : evalNumProp(p, ['y2'], state.h * 0.5, env, state, 'y');
      const strokeVal = getProp(p, ['color', 'stroke'], env, state);
      const lw = evalNumProp(p, ['width', 'strokeWidth', 'thickness'], 2, env, state);
      const dash = getProp(p, ['dash'], env, state);
      ctx.beginPath();
      ctx.moveTo(x1 + mod.dx, y1 + mod.dy);
      ctx.lineTo(x2 + mod.dx, y2 + mod.dy);
      if (Array.isArray(dash)) ctx.setLineDash(dash.map((d) => toNumber(d)));
      ctx.strokeStyle = resolveFill(ctx, strokeVal, Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1) || 1, Math.abs(y2 - y1) || 1, '#f8fafc');
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'wave': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const wy = evalNumProp(p, ['y'], state.h * 0.5, env, state, 'y') + mod.dy;
      const amp = evalNumProp(p, ['amp', 'amplitude'], 40, env, state);
      const freq = evalNumProp(p, ['freq', 'frequency'], 2.5, env, state);
      const speed = evalNumProp(p, ['speed'], 1.2, env, state);
      const phase = evalNumProp(p, ['phase'], 0, env, state);
      const lw = evalNumProp(p, ['width', 'strokeWidth', 'thickness'], 3, env, state);
      const fillBelow = toBool(getProp(p, ['fillBelow'], env, state));
      const colorVal = getProp(p, ['color', 'stroke', 'fill'], env, state);

      ctx.beginPath();
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const px = u * state.w;
        const py = wy + Math.sin(u * Math.PI * 2 * freq + state.t * speed + phase) * amp
          + Math.sin(u * Math.PI * freq * 1.9 - state.t * speed * 0.6 + phase) * (amp * 0.25);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      if (fillBelow) {
        ctx.lineTo(state.w, state.h);
        ctx.lineTo(0, state.h);
        ctx.closePath();
        ctx.fillStyle = resolveFill(ctx, colorVal, 0, wy - amp, state.w, state.h - wy + amp, 'rgba(56,189,248,0.25)');
        ctx.fill();
      } else {
        ctx.strokeStyle = resolveFill(ctx, colorVal, 0, wy - amp, state.w, amp * 2, '#f5a524');
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      break;
    }

    case 'bezier':
    case 'path': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const d = getProp(p, ['d', 'data'], env, state);
      const colorVal = getProp(p, ['stroke', 'color'], env, state);
      const fillVal = getProp(p, ['fill'], env, state);
      const lw = evalNumProp(p, ['width', 'strokeWidth'], 3, env, state);
      if (typeof d === 'string' && typeof Path2D !== 'undefined') {
        const path = new Path2D(d);
        if (fillVal !== undefined && fillVal !== 'none') {
          ctx.fillStyle = resolveFill(ctx, fillVal, 0, 0, state.w, state.h, '#f5a524');
          ctx.fill(path);
        }
        if (colorVal !== undefined && colorVal !== 'none') {
          ctx.strokeStyle = toColorString(colorVal);
          ctx.lineWidth = lw;
          ctx.stroke(path);
        }
      } else {
        const x1 = evalNumProp(p, ['x1'], state.w * 0.15, env, state, 'x');
        const y1 = evalNumProp(p, ['y1'], state.h * 0.7, env, state, 'y');
        const cx1 = evalNumProp(p, ['cx1'], state.w * 0.35, env, state, 'x');
        const cy1 = evalNumProp(p, ['cy1'], state.h * 0.15, env, state, 'y');
        const cx2 = evalNumProp(p, ['cx2'], state.w * 0.65, env, state, 'x');
        const cy2 = evalNumProp(p, ['cy2'], state.h * 0.85, env, state, 'y');
        const x2 = evalNumProp(p, ['x2'], state.w * 0.85, env, state, 'x');
        const y2 = evalNumProp(p, ['y2'], state.h * 0.3, env, state, 'y');
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2);
        ctx.strokeStyle = toColorString(colorVal, '#f5a524');
        ctx.lineWidth = lw;
        ctx.stroke();
      }
      break;
    }

    case 'sun':
    case 'moon': {
      const r = evalUnitSizeProp(p, ['r', 'radius', 'size'], lt === 'sun' ? 68 : 54, env, state, 'min');
      const col = evalColorProp(p, ['color', 'fill'], lt === 'sun' ? '#ffe082' : '#e2e8f0', env, state);
      const glowAmt = evalNumProp(p, ['glow'], lt === 'sun' ? 0.9 : 0.65, env, state);

      const halo = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * (3.2 + glowAmt));
      halo.addColorStop(0, withAlpha(col, 0.55 * glowAmt));
      halo.addColorStop(0.35, withAlpha(col, 0.2 * glowAmt));
      halo.addColorStop(1, withAlpha(col, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * (3.2 + glowAmt), 0, Math.PI * 2);
      ctx.fill();

      const body = ctx.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
      body.addColorStop(0, lt === 'sun' ? '#fffdf0' : '#f8fafc');
      body.addColorStop(1, col);
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      if (lt === 'moon') {
        const phase = evalNumProp(p, ['phase'], 0.0, env, state);
        if (Math.abs(phase) > 0.02) {
          ctx.fillStyle = evalColorProp(p, ['skyColor'], '#0f172a', env, state);
          ctx.beginPath();
          ctx.arc(r * phase * 0.9, -r * 0.1, r * 0.88, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'lantern': {
      const s = evalNumProp(p, ['size', 'r'], 22, env, state);
      const col = evalColorProp(p, ['color', 'fill'], '#ffb703', env, state);
      const halo = ctx.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 3.1);
      halo.addColorStop(0, withAlpha(col, 0.65));
      halo.addColorStop(0.45, withAlpha(col, 0.18));
      halo.addColorStop(1, withAlpha(col, 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, s * 3.1, 0, Math.PI * 2);
      ctx.fill();

      const bodyGrad = ctx.createLinearGradient(0, -s * 0.8, 0, s * 0.8);
      bodyGrad.addColorStop(0, '#fff7d6');
      bodyGrad.addColorStop(0.65, col);
      bodyGrad.addColorStop(1, '#c2410c');
      drawRoundedRectPath(ctx, -s * 0.55, -s * 0.72, s * 1.1, s * 1.44, s * 0.35);
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath();
      ctx.arc(0, s * 0.52, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'rays': {
      const count = Math.max(3, Math.round(evalNumProp(p, ['count'], 14, env, state)));
      const length = evalNumProp(p, ['length', 'r'], Math.max(state.w, state.h) * 0.7, env, state);
      const col = evalColorProp(p, ['color'], 'rgba(255,209,102,0.16)', env, state);
      const speed = evalNumProp(p, ['speed'], 0.08, env, state);
      const spread = evalNumProp(p, ['spread'], 0.07, env, state);
      const baseAngle = state.t * speed;

      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < count; i++) {
        const a = baseAngle + (i / count) * Math.PI * 2;
        const grad = ctx.createLinearGradient(0, 0, Math.cos(a) * length, Math.sin(a) * length);
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a - spread) * length, Math.sin(a - spread) * length);
        ctx.lineTo(Math.cos(a + spread) * length, Math.sin(a + spread) * length);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'burst': {
      const count = Math.max(4, Math.round(evalNumProp(p, ['count'], 24, env, state)));
      const innerR = evalNumProp(p, ['inner'], 40, env, state);
      const outerR = evalNumProp(p, ['outer', 'r', 'radius'], 200, env, state);
      const col = evalColorProp(p, ['color', 'stroke'], '#f5a524', env, state);
      const lw = evalNumProp(p, ['width', 'strokeWidth'], 2, env, state);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.lineCap = 'round';
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const wobble = Math.sin(i * 3.1 + state.t * 2) * (outerR * 0.06);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * innerR, Math.sin(a) * innerR);
        ctx.lineTo(Math.cos(a) * (outerR + wobble), Math.sin(a) * (outerR + wobble));
        ctx.stroke();
      }
      break;
    }

    case 'crosshair': {
      const r = evalNumProp(p, ['r', 'size'], 48, env, state);
      const col = evalColorProp(p, ['color', 'stroke'], 'rgba(255,255,255,0.4)', env, state);
      const lw = evalNumProp(p, ['width', 'strokeWidth'], 1.5, env, state);
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
      ctx.moveTo(-r, 0); ctx.lineTo(-r * 0.25, 0);
      ctx.moveTo(r * 0.25, 0); ctx.lineTo(r, 0);
      ctx.moveTo(0, -r); ctx.lineTo(0, -r * 0.25);
      ctx.moveTo(0, r * 0.25); ctx.lineTo(0, r);
      ctx.stroke();
      break;
    }

    case 'badge': {
      const label = String(getProp(p, ['text', 'label'], env, state) ?? 'LABEL');
      const fontSize = evalNumProp(p, ['size', 'fontSize'], 16, env, state);
      const font = String(getProp(p, ['font'], env, state) ?? 'Plus Jakarta Sans');
      ctx.font = `600 ${fontSize}px "${font}", sans-serif`;
      const metrics = ctx.measureText(label);
      const bw = metrics.width + fontSize * 2;
      const bh = fontSize * 2.1;
      const bg = getProp(p, ['fill', 'bg'], env, state);
      const col = evalColorProp(p, ['color'], '#ffffff', env, state);
      drawRoundedRectPath(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
      ctx.fillStyle = resolveFill(ctx, bg, -bw / 2, -bh / 2, bw, bh, 'rgba(245,165,36,0.2)');
      ctx.fill();
      ctx.strokeStyle = evalColorProp(p, ['stroke'], 'rgba(255,255,255,0.25)', env, state);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = col;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 1);
      break;
    }

    case 'barchart':
    case 'chart': {
      const valuesRaw = getProp(p, ['values', 'data'], env, state);
      const labelsRaw = getProp(p, ['labels'], env, state);
      const values = Array.isArray(valuesRaw) ? valuesRaw.map((v) => toNumber(v)) : [40, 65, 52, 84, 70, 96];
      const labels = Array.isArray(labelsRaw) ? labelsRaw.map((l) => String(l)) : values.map((_, i) => `Q${i + 1}`);
      const cw = evalNumProp(p, ['w', 'width'], state.w * 0.68, env, state, 'x');
      const ch = evalNumProp(p, ['h', 'height'], state.h * 0.45, env, state, 'y');
      const maxVal = evalNumProp(p, ['max'], Math.max(...values, 1), env, state);
      const colorVal = getProp(p, ['color', 'fill'], env, state);
      const textColor = evalColorProp(p, ['textColor'], '#cbd5e1', env, state);
      const gridColor = evalColorProp(p, ['gridColor'], 'rgba(255,255,255,0.08)', env, state);
      const grow = clamp(evalNumProp(p, ['progress', 'grow'], 1, env, state), 0, 1);

      const x0 = -cw / 2;
      const y0 = -ch / 2;

      // Grid lines
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      for (let g = 0; g <= 4; g++) {
        const gy = y0 + (g / 4) * ch;
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        ctx.lineTo(x0 + cw, gy);
        ctx.stroke();
      }

      const slotW = cw / Math.max(1, values.length);
      const barW = slotW * 0.56;
      values.forEach((v, i) => {
        const stagger = clamp(grow * 1.4 - i * 0.08, 0, 1);
        const eased = applyEase('outCubic', stagger);
        const bh = clamp((v / (maxVal || 1)) * ch * eased, 0, ch);
        const bx = x0 + i * slotW + (slotW - barW) / 2;
        const by = y0 + ch - bh;
        drawRoundedRectPath(ctx, bx, by, barW, bh, 8);
        ctx.fillStyle = resolveFill(ctx, colorVal, bx, by, barW, Math.max(1, bh), '#f5a524');
        ctx.fill();

        ctx.fillStyle = textColor;
        ctx.font = '500 16px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(labels[i] ?? '', bx + barW / 2, y0 + ch + 14);
        if (bh > 24) {
          ctx.fillStyle = '#ffffff';
          ctx.textBaseline = 'bottom';
          ctx.fillText(String(Math.round(v * eased)), bx + barW / 2, by - 8);
        }
      });
      break;
    }

    case 'linechart': {
      const valuesRaw = getProp(p, ['values', 'data'], env, state);
      const values = Array.isArray(valuesRaw) ? valuesRaw.map((v) => toNumber(v)) : [22, 38, 34, 58, 51, 79, 94];
      const cw = evalNumProp(p, ['w', 'width'], state.w * 0.68, env, state, 'x');
      const ch = evalNumProp(p, ['h', 'height'], state.h * 0.42, env, state, 'y');
      const maxVal = evalNumProp(p, ['max'], Math.max(...values, 1), env, state);
      const colorVal = evalColorProp(p, ['color', 'stroke'], '#f5a524', env, state);
      const lw = evalNumProp(p, ['strokeWidth', 'width'], 4, env, state);
      const prog = clamp(evalNumProp(p, ['progress', 'grow'], 1, env, state), 0, 1);

      const x0 = -cw / 2;
      const y0 = -ch / 2;
      const count = values.length;
      if (count >= 2) {
        const pts = values.map((v, i) => ({
          x: x0 + (i / (count - 1)) * cw,
          y: y0 + ch - clamp(v / (maxVal || 1), 0, 1) * ch,
        }));

        ctx.save();
        ctx.beginPath();
        ctx.rect(x0 - 10, y0 - 20, (cw + 20) * prog, ch + 40);
        ctx.clip();

        // Area fill
        ctx.beginPath();
        ctx.moveTo(pts[0].x, y0 + ch);
        pts.forEach((pt) => ctx.lineTo(pt.x, pt.y));
        ctx.lineTo(pts[pts.length - 1].x, y0 + ch);
        ctx.closePath();
        const areaGrad = ctx.createLinearGradient(0, y0, 0, y0 + ch);
        areaGrad.addColorStop(0, withAlpha(colorVal, 0.28));
        areaGrad.addColorStop(1, withAlpha(colorVal, 0.0));
        ctx.fillStyle = areaGrad;
        ctx.fill();

        // Line
        ctx.beginPath();
        pts.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
        ctx.strokeStyle = colorVal;
        ctx.lineWidth = lw;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.stroke();

        // Dots
        pts.forEach((pt) => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, lw * 1.4, 0, Math.PI * 2);
          ctx.fillStyle = '#0e1015';
          ctx.fill();
          ctx.strokeStyle = colorVal;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        });
        ctx.restore();
      }
      break;
    }

    case 'ringchart': {
      const r = evalNumProp(p, ['r', 'radius'], 90, env, state);
      const value = clamp(evalNumProp(p, ['value', 'percent'], 72, env, state), 0, 100);
      const strokeW = evalNumProp(p, ['strokeWidth', 'thickness'], 16, env, state);
      const col = evalColorProp(p, ['color'], '#f5a524', env, state);
      const trackCol = evalColorProp(p, ['track'], 'rgba(255,255,255,0.1)', env, state);
      const endAng = -Math.PI / 2 + (value / 100) * Math.PI * 2;

      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = trackCol;
      ctx.lineWidth = strokeW;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, r, -Math.PI / 2, endAng);
      ctx.strokeStyle = col;
      ctx.lineWidth = strokeW;
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }

    case 'text': {
      const rawText = stmt.primaryArg
        ? String(evalExpr(stmt.primaryArg, env, state) ?? '')
        : String(getProp(p, ['content', 'value', 'label', 'text'], env, state) ?? '');
      const visibleText =
        mod.typewriterProgress !== undefined
          ? rawText.slice(0, Math.round(rawText.length * mod.typewriterProgress))
          : rawText;

      const size = evalNumProp(p, ['size', 'fontSize'], 48, env, state);
      const weight = String(getProp(p, ['weight', 'fontWeight'], env, state) ?? '600');
      const family = String(getProp(p, ['font', 'family'], env, state) ?? 'Plus Jakarta Sans');
      const align = String(getProp(p, ['align'], env, state) ?? 'center') as CanvasTextAlign;
      const tracking = evalNumProp(p, ['tracking', 'letterSpacing'], 0, env, state);
      const lineHeight = evalNumProp(p, ['lineHeight'], 1.2, env, state);
      const fillVal = getProp(p, ['color', 'fill'], env, state);
      const strokeVal = getProp(p, ['stroke'], env, state);
      const strokeW = evalNumProp(p, ['strokeWidth'], 2, env, state);

      const fontStack = family === 'mono' || family === 'JetBrains Mono'
        ? '"JetBrains Mono", monospace'
        : `"${family}", "Plus Jakarta Sans", sans-serif`;

      ctx.font = `${weight} ${size}px ${fontStack}`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';

      const lines = visibleText.split('\n');
      const totalH = lines.length * size * lineHeight;
      const maxW = Math.max(100, size * 10);

      ctx.fillStyle = resolveFill(ctx, fillVal, -maxW / 2, -totalH / 2, maxW, totalH, '#ffffff');
      if (strokeVal !== undefined && strokeVal !== 'none') {
        ctx.strokeStyle = toColorString(strokeVal);
        ctx.lineWidth = strokeW;
      }

      lines.forEach((line, idx) => {
        const ly = (idx - (lines.length - 1) / 2) * size * lineHeight;
        if (tracking !== 0) {
          drawTrackedText(ctx, line, 0, ly, tracking, align, strokeVal !== undefined && strokeVal !== 'none');
        } else {
          if (strokeVal !== undefined && strokeVal !== 'none') ctx.strokeText(line, 0, ly);
          ctx.fillText(line, 0, ly);
        }
      });
      break;
    }

    case 'fighter': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      drawFighter(ctx, {
        x,
        y,
        pose: String(getProp(p, ['pose', 'action'], env, state) ?? 'stance'),
        facing: String(getProp(p, ['facing', 'dir'], env, state) ?? 'right').toLowerCase() === 'left' ? 'left' : 'right',
        scale: evalNumProp(p, ['scale'], 1.15, env, state) * mod.scaleX,
        color: evalColorProp(p, ['color', 'suit'], '#111827', env, state),
        accent: evalColorProp(p, ['accent', 'energy'], '#38bdf8', env, state),
        hair: evalColorProp(p, ['hair'], '#f8fafc', env, state),
        eyes: evalColorProp(p, ['eyes'], evalColorProp(p, ['accent'], '#7dd3fc', env, state), env, state),
        skin: evalColorProp(p, ['skin'], '#f1d5c4', env, state),
        scarf: p.scarf ? toBool(evalExpr(p.scarf, env, state)) : false,
        aura: evalNumProp(p, ['aura'], 0.85, env, state),
        trail: evalNumProp(p, ['trail', 'afterimage'], 0, env, state),
        blade: p.blade ? toBool(evalExpr(p.blade, env, state)) : false,
        t: state.t,
        opacity: 1,
      });
      break;
    }

    case 'aura': {
      const r = evalNumProp(p, ['r', 'radius'], 90, env, state);
      const ah = evalNumProp(p, ['height', 'h'], 220, env, state);
      const col = evalColorProp(p, ['color'], '#38bdf8', env, state);
      const intensity = evalNumProp(p, ['intensity', 'strength'], 1.0, env, state);
      drawEnergyAura(ctx, 0, 0, r, ah, col, intensity, state.t);
      break;
    }

    case 'lightning': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const fromRaw = getProp(p, ['from'], env, state);
      const toRaw = getProp(p, ['to'], env, state);
      const x1 = Array.isArray(fromRaw) ? toNumber(fromRaw[0], state.w * 0.25) : evalNumProp(p, ['x1', 'x'], state.w * 0.25, env, state, 'x');
      const y1 = Array.isArray(fromRaw) ? toNumber(fromRaw[1], state.h * 0.3) : evalNumProp(p, ['y1', 'y'], state.h * 0.3, env, state, 'y');
      const x2 = Array.isArray(toRaw) ? toNumber(toRaw[0], state.w * 0.75) : evalNumProp(p, ['x2'], state.w * 0.75, env, state, 'x');
      const y2 = Array.isArray(toRaw) ? toNumber(toRaw[1], state.h * 0.7) : evalNumProp(p, ['y2'], state.h * 0.7, env, state, 'y');
      const col = evalColorProp(p, ['color'], '#38bdf8', env, state);
      const lw = evalNumProp(p, ['width', 'thickness'], 4, env, state);
      const jitter = evalNumProp(p, ['jitter', 'amp'], 32, env, state);
      const branches = Math.max(0, Math.round(evalNumProp(p, ['branches'], 3, env, state)));
      const seed = Math.round(evalNumProp(p, ['seed'], 17, env, state));
      drawLightningBolt(ctx, x1, y1, x2, y2, col, lw, jitter, branches, seed, state.t);
      break;
    }

    case 'energyorb':
    case 'orb': {
      const r = evalNumProp(p, ['r', 'radius', 'size'], 52, env, state);
      const col = evalColorProp(p, ['color', 'fill'], '#38bdf8', env, state);
      const core = evalColorProp(p, ['core'], '#ffffff', env, state);
      const glowAmt = evalNumProp(p, ['glow'], 1.2, env, state);
      const tendrils = Math.max(0, Math.round(evalNumProp(p, ['tendrils', 'rings'], 6, env, state)));
      drawEnergyOrb(ctx, 0, 0, r, col, core, glowAmt, tendrils, state.t);
      break;
    }

    case 'beam': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const fromRaw = getProp(p, ['from'], env, state);
      const toRaw = getProp(p, ['to'], env, state);
      const x1 = Array.isArray(fromRaw) ? toNumber(fromRaw[0], state.w * 0.25) : evalNumProp(p, ['x1', 'x'], state.w * 0.25, env, state, 'x');
      const y1 = Array.isArray(fromRaw) ? toNumber(fromRaw[1], state.h * 0.5) : evalNumProp(p, ['y1', 'y'], state.h * 0.5, env, state, 'y');
      const x2 = Array.isArray(toRaw) ? toNumber(toRaw[0], state.w * 0.75) : evalNumProp(p, ['x2'], state.w * 0.75, env, state, 'x');
      const y2 = Array.isArray(toRaw) ? toNumber(toRaw[1], state.h * 0.5) : evalNumProp(p, ['y2'], state.h * 0.5, env, state, 'y');
      const bw = evalNumProp(p, ['width', 'thickness', 'w'], 44, env, state);
      const col = evalColorProp(p, ['color'], '#38bdf8', env, state);
      const core = evalColorProp(p, ['core'], '#ffffff', env, state);
      const flare = evalNumProp(p, ['flare'], 1.1, env, state);
      drawEnergyBeam(ctx, x1, y1, x2, y2, bw, col, core, flare, state.t);
      break;
    }

    case 'slash': {
      const ang = evalNumProp(p, ['angle', 'rotate'], -28, env, state);
      const len = evalNumProp(p, ['length', 'w'], 620, env, state);
      const sw = evalNumProp(p, ['width', 'thickness'], 18, env, state);
      const col = evalColorProp(p, ['color'], '#ef4444', env, state);
      const core = evalColorProp(p, ['core'], '#ffffff', env, state);
      const prog = clamp(evalNumProp(p, ['progress', 'p'], state.sceneProgress, env, state), 0, 1);
      drawSlashArc(ctx, 0, 0, ang, len, sw, col, core, prog);
      break;
    }

    case 'shockwave': {
      const r = evalNumProp(p, ['r', 'radius'], 380, env, state);
      const sw = evalNumProp(p, ['width', 'strokeWidth'], 14, env, state);
      const col = evalColorProp(p, ['color'], '#f8fafc', env, state);
      const count = Math.max(1, Math.round(evalNumProp(p, ['count'], 3, env, state)));
      const prog = clamp(evalNumProp(p, ['progress', 'p'], state.sceneProgress, env, state), 0, 1);
      drawShockwave(ctx, 0, 0, r, sw, col, count, prog);
      break;
    }

    case 'explosion': {
      const r = evalNumProp(p, ['r', 'radius', 'size'], 240, env, state);
      const col = evalColorProp(p, ['color'], '#f97316', env, state);
      const core = evalColorProp(p, ['core'], '#fef08a', env, state);
      const prog = clamp(evalNumProp(p, ['progress', 'p'], state.sceneProgress, env, state), 0, 1);
      const seed = Math.round(evalNumProp(p, ['seed'], 9, env, state));
      drawExplosion(ctx, 0, 0, r, col, core, prog, seed);
      break;
    }

    case 'debris': {
      const count = Math.min(120, Math.max(4, Math.round(evalNumProp(p, ['count'], 32, env, state))));
      const spread = evalNumProp(p, ['spread', 'r'], 380, env, state);
      const col = evalColorProp(p, ['color'], '#1e293b', env, state);
      const accent = evalColorProp(p, ['accent'], '#94a3b8', env, state);
      const prog = clamp(evalNumProp(p, ['progress', 'p'], state.sceneProgress, env, state), 0, 1);
      const gravity = evalNumProp(p, ['gravity'], 220, env, state);
      const seed = Math.round(evalNumProp(p, ['seed'], 5, env, state));
      drawDebrisField(ctx, 0, 0, count, spread, col, accent, prog, gravity, seed);
      break;
    }

    case 'crack': {
      const r = evalNumProp(p, ['r', 'radius'], 220, env, state);
      const branches = Math.max(3, Math.round(evalNumProp(p, ['branches', 'count'], 10, env, state)));
      const col = evalColorProp(p, ['color'], '#f8fafc', env, state);
      const lw = evalNumProp(p, ['width', 'strokeWidth'], 2.5, env, state);
      const seed = Math.round(evalNumProp(p, ['seed'], 4, env, state));
      drawRealityCracks(ctx, 0, 0, r, branches, col, lw, seed);
      break;
    }

    case 'lensflare': {
      const size = evalNumProp(p, ['size', 'r'], 190, env, state);
      const col = evalColorProp(p, ['color'], '#38bdf8', env, state);
      drawLensFlare(ctx, 0, 0, size, col);
      break;
    }

    case 'callout': {
      const label = stmt.primaryArg
        ? String(evalExpr(stmt.primaryArg, env, state) ?? '')
        : String(getProp(p, ['text', 'label'], env, state) ?? 'IMPACT');
      const size = evalNumProp(p, ['size', 'fontSize'], 92, env, state);
      const col = evalColorProp(p, ['color', 'fill'], '#fef08a', env, state);
      const stroke = evalColorProp(p, ['stroke'], '#090b10', env, state);
      const angle = evalNumProp(p, ['angle', 'rotate'], -6, env, state);
      const shake = evalNumProp(p, ['shake'], 4, env, state);
      drawMangaCallout(ctx, label, 0, 0, size, col, stroke, angle, shake, state.t);
      break;
    }

    case 'closeup':
    case 'animeface':
    case 'face': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const charRaw = stmt.primaryArg
        ? String(evalExpr(stmt.primaryArg, env, state) ?? 'gojo').toLowerCase()
        : String(getProp(p, ['character', 'char', 'type'], env, state) ?? 'gojo').toLowerCase();
      const char: 'gojo' | 'sukuna' | 'custom' =
        charRaw.includes('sukuna') ? 'sukuna' : charRaw.includes('custom') ? 'custom' : 'gojo';
      const moodRaw = String(getProp(p, ['mood', 'expr'], env, state) ?? (char === 'sukuna' ? 'smirk' : 'calm')).toLowerCase();
      const mood: 'calm' | 'smirk' | 'fierce' =
        moodRaw === 'fierce' ? 'fierce' : moodRaw === 'smirk' ? 'smirk' : 'calm';
      const facingRaw = String(getProp(p, ['facing'], env, state) ?? 'center').toLowerCase();
      drawAnimeCloseup(ctx, {
        character: char,
        x,
        y,
        scale: evalNumProp(p, ['scale'], 1.15, env, state) * mod.scaleX,
        facing: facingRaw === 'left' ? 'left' : facingRaw === 'right' ? 'right' : 'center',
        accent: evalColorProp(p, ['accent', 'eyes', 'color'], char === 'sukuna' ? '#ef4444' : '#38bdf8', env, state),
        secondary: evalColorProp(p, ['secondary'], char === 'sukuna' ? '#7f1d1d' : '#a855f7', env, state),
        hair: evalColorProp(p, ['hair'], char === 'sukuna' ? '#14090d' : '#f8fafc', env, state),
        skin: evalColorProp(p, ['skin'], char === 'sukuna' ? '#d2aba0' : '#f6e7df', env, state),
        bgTint: evalColorProp(p, ['bg'], '#050814', env, state),
        aura: evalNumProp(p, ['aura'], 1.1, env, state),
        intensity: evalNumProp(p, ['intensity', 'glow'], 1.1, env, state),
        t: state.t,
        beatPulse: state.beatPulse,
        mood,
        blindfold: p.blindfold ? toBool(evalExpr(p.blindfold, env, state)) : false,
        marks: p.marks ? toBool(evalExpr(p.marks, env, state)) : char === 'sukuna',
        opacity: 1,
      });
      break;
    }

    case 'cube3d':
    case 'prisoncube': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const sz = evalUnitSizeProp(p, ['size', 'r', 'radius'], 95, env, state, 'min');
      const col = evalColorProp(p, ['color', 'fill'], '#2e1065', env, state);
      const acc = evalColorProp(p, ['accent'], '#a855f7', env, state);
      const spin = evalNumProp(p, ['spin', 'speed'], 0.85, env, state);
      const eyes = p.eyes !== undefined ? toBool(evalExpr(p.eyes, env, state)) : true;
      drawCube3D(ctx, x, y, sz, col, acc, state.t, spin, eyes);
      break;
    }

    case 'dharmawheel':
    case 'wheel': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const rad = evalUnitSizeProp(p, ['r', 'radius', 'size'], 150, env, state, 'min');
      const tilt = evalNumProp(p, ['tilt', 'angle'], 38, env, state);
      const col = evalColorProp(p, ['color', 'accent'], '#fbbf24', env, state);
      const spokes = evalNumProp(p, ['spokes', 'count'], 8, env, state);
      const spin = evalNumProp(p, ['spin', 'speed'], 0.65, env, state);
      const glow = evalNumProp(p, ['glow'], 1.15, env, state);
      drawDharmaWheel(ctx, x, y, rad, tilt, col, spokes, spin, glow, state.t);
      break;
    }

    case 'vortex':
    case 'hollowpurple': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const rad = evalUnitSizeProp(p, ['r', 'radius', 'size'], 92, env, state, 'min');
      const prog = clamp(evalNumProp(p, ['progress', 'p'], state.sceneProgress, env, state), 0, 1);
      drawHollowPurpleVortex(ctx, x, y, rad, prog, state.t);
      break;
    }

    case 'smoke':
    case 'smokecloud': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const sz = evalUnitSizeProp(p, ['size', 'r', 'radius'], 120, env, state, 'min');
      const col = evalColorProp(p, ['color'], '#b47448', env, state);
      const shCol = evalColorProp(p, ['shadow', 'shadowColor'], '#5c331c', env, state);
      const acc = evalColorProp(p, ['accent'], '#fdba74', env, state);
      const count = Math.max(4, Math.min(36, Math.round(evalNumProp(p, ['count'], 14, env, state))));
      const seed = Math.round(evalNumProp(p, ['seed'], 17, env, state));
      const prog = clamp(evalNumProp(p, ['progress', 'p'], state.sceneProgress, env, state), 0, 1);
      drawCelSmoke(ctx, x, y, sz, col, shCol, acc, count, seed, prog);
      break;
    }

    case 'inksplatter':
    case 'splatter': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const rad = evalUnitSizeProp(p, ['r', 'radius', 'size'], 280, env, state, 'min');
      const col = evalColorProp(p, ['color'], '#07070b', env, state);
      const count = Math.max(8, Math.min(80, Math.round(evalNumProp(p, ['count'], 34, env, state))));
      const seed = Math.round(evalNumProp(p, ['seed'], 31, env, state));
      drawInkSplatter(ctx, x, y, rad, col, count, seed);
      break;
    }

    case 'caption':
    case 'subtitle': {
      ctx.restore();
      ctx.save();
      ctx.globalAlpha *= totalOpacity;
      const startAt = p.at !== undefined ? evalNumProp(p, ['at'], 0, env, state) : -1;
      const endAt = p.end !== undefined ? evalNumProp(p, ['end'], 9999, env, state) : 9999;
      if (startAt >= 0 && (state.sceneT < startAt || state.sceneT > endAt)) {
        break;
      }
      const label = stmt.primaryArg
        ? String(evalExpr(stmt.primaryArg, env, state) ?? '')
        : String(getProp(p, ['text', 'label'], env, state) ?? '');
      const size = evalNumProp(p, ['size', 'fontSize'], 52, env, state);
      const col = evalColorProp(p, ['color', 'fill'], '#ffffff', env, state);
      const acc = evalColorProp(p, ['accent', 'glow'], '#38bdf8', env, state);
      const stroke = evalColorProp(p, ['stroke'], '#05060b', env, state);
      const weight = String(getProp(p, ['weight'], env, state) ?? '800');
      const tracking = evalNumProp(p, ['tracking'], 2, env, state);
      drawAmvCaption(ctx, label, x, y, size, col, acc, stroke, weight, state.beatPulse, tracking);
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: CanvasTextAlign,
  doStroke: boolean
): void {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalW = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * tracking;

  let curX = x;
  if (align === 'center') curX = x - totalW / 2;
  else if (align === 'right' || align === 'end') curX = x - totalW;

  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  chars.forEach((ch, i) => {
    if (doStroke) ctx.strokeText(ch, curX, y);
    ctx.fillText(ch, curX, y);
    curX += widths[i] + tracking;
  });
  ctx.textAlign = prevAlign;
}

function drawProceduralLayer(
  ctx: CanvasRenderingContext2D,
  lt: string,
  p: Record<string, Expr>,
  env: Env,
  state: RenderContextState,
  primaryArg?: Expr
): void {
  const { w, h, t } = state;

  if (lt === 'sky') {
    const top = evalColorProp(p, ['top'], '#0b132b', env, state);
    const mid = evalColorProp(p, ['mid'], '#1e3557', env, state);
    const bottom = evalColorProp(p, ['bottom'], '#f48c5f', env, state);
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, top);
    grad.addColorStop(0.55, mid);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Optional built-in sun disc
    const sunRaw = getProp(p, ['sun'], env, state);
    if (Array.isArray(sunRaw) && sunRaw.length >= 2) {
      const sx = toNumber(sunRaw[0], w * 0.5);
      const sy = toNumber(sunRaw[1], h * 0.58);
      const sr = evalNumProp(p, ['sunSize', 'r'], Math.min(w, h) * 0.085, env, state);
      const glow = evalNumProp(p, ['glow'], 0.85, env, state);
      const sg = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * (4.8 * glow + 1));
      sg.addColorStop(0, 'rgba(255, 248, 220, 0.95)');
      sg.addColorStop(0.18, 'rgba(255, 214, 122, 0.55)');
      sg.addColorStop(0.5, 'rgba(244, 140, 95, 0.18)');
      sg.addColorStop(1, 'rgba(244, 140, 95, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(sx, sy, sr * (4.8 * glow + 1), 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fff9e6';
      ctx.beginPath();
      ctx.arc(sx, sy, sr * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (lt === 'stars') {
    const count = Math.min(400, Math.max(10, Math.round(evalNumProp(p, ['count'], 100, env, state))));
    const seed = Math.round(evalNumProp(p, ['seed'], 42, env, state));
    const col = evalColorProp(p, ['color'], '#ffffff', env, state);
    const twinkle = evalNumProp(p, ['twinkle'], 1.4, env, state);
    const maxY = evalNumProp(p, ['height', 'maxY'], h * 0.65, env, state, 'y');
    const rng = mulberry32(seed);
    for (let i = 0; i < count; i++) {
      const sx = rng() * w;
      const sy = rng() * maxY;
      const sr = 0.7 + rng() * 1.9;
      const phase = rng() * Math.PI * 2;
      const alpha = 0.35 + 0.65 * Math.pow((Math.sin(t * twinkle + phase) + 1) / 2, 1.5);
      ctx.fillStyle = withAlpha(col, alpha);
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (lt === 'aurora') {
    const colorA = evalColorProp(p, ['color', 'color1'], '#34d399', env, state);
    const colorB = evalColorProp(p, ['color2'], '#60a5fa', env, state);
    const baseY = evalNumProp(p, ['y'], h * 0.25, env, state, 'y');
    const bandH = evalNumProp(p, ['height', 'h'], h * 0.24, env, state, 'y');
    const speed = evalNumProp(p, ['speed'], 0.6, env, state);
    const layers = Math.max(1, Math.min(5, Math.round(evalNumProp(p, ['layers'], 3, env, state))));

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let l = 0; l < layers; l++) {
      const stepX = 16;
      const grad = ctx.createLinearGradient(0, baseY - bandH * 0.8, 0, baseY + bandH * 0.6);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(0.5, l % 2 === 0 ? withAlpha(colorA, 0.36) : withAlpha(colorB, 0.28));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      for (let x = 0; x <= w + stepX; x += stepX) {
        const n = fbm2D(x * 0.0028 + l * 2.1, t * speed * 0.12 + l * 0.7, 3, 99 + l);
        const y = baseY + (n - 0.5) * bandH * 0.9 + Math.sin(x * 0.005 + t * speed * 0.5 + l) * 26;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(w, baseY + bandH);
      ctx.lineTo(0, baseY + bandH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (lt === 'clouds') {
    const count = Math.max(1, Math.min(20, Math.round(evalNumProp(p, ['count'], 6, env, state))));
    const baseY = evalNumProp(p, ['y'], h * 0.32, env, state, 'y');
    const speed = evalNumProp(p, ['speed'], 14, env, state);
    const col = evalColorProp(p, ['color'], 'rgba(255,255,255,0.22)', env, state);
    const seed = Math.round(evalNumProp(p, ['seed'], 17, env, state));
    const rng = mulberry32(seed);

    for (let i = 0; i < count; i++) {
      const cw = 180 + rng() * 240;
      const ch = 26 + rng() * 42;
      const cy = baseY + (rng() - 0.5) * (h * 0.18);
      const startX = rng() * (w + cw * 2);
      const cx = ((startX + t * speed * (0.6 + rng() * 0.8)) % (w + cw * 2)) - cw;

      const grad = ctx.createRadialGradient(cx, cy, ch * 0.2, cx, cy, cw * 0.55);
      grad.addColorStop(0, col);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw * 0.6, ch, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }

  if (lt === 'mountains') {
    const layers = Math.max(1, Math.min(6, Math.round(evalNumProp(p, ['layers'], 3, env, state))));
    const baseY = evalNumProp(p, ['base', 'y'], h * 0.72, env, state, 'y');
    const col = evalColorProp(p, ['color'], '#162038', env, state);
    const fog = evalColorProp(p, ['fog'], '#f48c5f', env, state);
    const snow = toBool(getProp(p, ['snow'], env, state));
    const seed = Math.round(evalNumProp(p, ['seed'], 7, env, state));
    const ampScale = evalUnitSizeProp(p, ['height', 'amp'], h * 0.26, env, state, 'h');

    for (let l = 0; l < layers; l++) {
      const depth = layers === 1 ? 1 : l / (layers - 1);
      const ly = baseY - (1 - depth) * h * 0.13;
      const layerAmp = ampScale * (1 - depth * 0.35);
      const step = 10;

      const layerGrad = ctx.createLinearGradient(0, ly - layerAmp, 0, ly + 80);
      const topMix = mixWithFog(col, fog, (1 - depth) * 0.58);
      const botMix = mixWithFog(col, '#050811', depth * 0.45);
      layerGrad.addColorStop(0, topMix);
      layerGrad.addColorStop(1, botMix);

      ctx.beginPath();
      ctx.moveTo(0, h);
      const ridgePts: Array<{ x: number; y: number }> = [];
      for (let x = 0; x <= w + step; x += step) {
        const n = fbm2D(x * (0.0024 + l * 0.0011) + l * 13.7, l * 3.9, 4, seed + l * 41);
        const ridge = 1 - Math.abs(n * 2 - 1);
        const y = ly - ridge * layerAmp;
        ctx.lineTo(x, y);
        ridgePts.push({ x, y });
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fillStyle = layerGrad;
      ctx.fill();

      // Subtle snow highlight along tallest ridges
      if (snow && l < 2) {
        ctx.beginPath();
        ridgePts.forEach((pt, idx) => {
          const threshold = ly - layerAmp * 0.58;
          if (pt.y < threshold) {
            if (idx === 0 || ridgePts[idx - 1].y >= threshold) ctx.moveTo(pt.x, pt.y);
            else ctx.lineTo(pt.x, pt.y);
          }
        });
        ctx.strokeStyle = withAlpha('#f8fafc', 0.32 - l * 0.1);
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    }
    return;
  }

  if (lt === 'water') {
    const wy = evalNumProp(p, ['y'], h * 0.72, env, state, 'y');
    const col = evalColorProp(p, ['color'], '#0f1b33', env, state);
    const shimmer = evalColorProp(p, ['shimmer', 'highlight'], '#ffd166', env, state);
    const speed = evalNumProp(p, ['speed'], 1.2, env, state);
    const waterH = h - wy;

    const grad = ctx.createLinearGradient(0, wy, 0, h);
    grad.addColorStop(0, mixWithFog(col, shimmer, 0.24));
    grad.addColorStop(0.3, col);
    grad.addColorStop(1, mixWithFog(col, '#03050a', 0.55));
    ctx.fillStyle = grad;
    ctx.fillRect(0, wy, w, waterH);

    // Shimmer reflection bars
    const rows = 26;
    for (let r = 0; r < rows; r++) {
      const u = r / rows;
      const ry = wy + Math.pow(u, 1.35) * waterH;
      const rw = (0.14 + u * 0.34) * w * (0.7 + 0.3 * Math.sin(t * speed * 1.4 + r * 1.9));
      const rx = w * 0.5 + Math.sin(t * speed * 0.9 + r * 0.7) * (16 + u * 30);
      ctx.fillStyle = withAlpha(shimmer, (1 - u * 0.65) * 0.28);
      ctx.fillRect(rx - rw / 2, ry, rw, 1.4 + u * 2.2);
    }
    return;
  }

  if (lt === 'pinerow') {
    const baseY = evalNumProp(p, ['y'], h * 0.73, env, state, 'y');
    const count = Math.max(4, Math.min(80, Math.round(evalNumProp(p, ['count'], 26, env, state))));
    const treeH = evalNumProp(p, ['height', 'size'], 72, env, state);
    const col = evalColorProp(p, ['color'], '#0a101d', env, state);
    const seed = Math.round(evalNumProp(p, ['seed'], 11, env, state));
    const rng = mulberry32(seed);

    ctx.fillStyle = col;
    for (let i = 0; i < count; i++) {
      const tx = (i / Math.max(1, count - 1)) * w + (rng() - 0.5) * 28;
      const th = treeH * (0.55 + rng() * 0.75);
      const tw = th * 0.42;

      for (let tier = 0; tier < 3; tier++) {
        const ty = baseY - th * (0.35 + tier * 0.28);
        const tierW = tw * (1 - tier * 0.24);
        ctx.beginPath();
        ctx.moveTo(tx, ty - th * 0.34);
        ctx.lineTo(tx - tierW, ty + th * 0.14);
        ctx.lineTo(tx + tierW, ty + th * 0.14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(tx - tw * 0.1, baseY - th * 0.12, tw * 0.2, th * 0.16);
    }
    return;
  }

  if (lt === 'cityline') {
    const baseY = evalNumProp(p, ['y'], h * 0.78, env, state, 'y');
    const col = evalColorProp(p, ['color'], '#0f1626', env, state);
    const winCol = evalColorProp(p, ['windowColor', 'lights'], '#fcd34d', env, state);
    const count = Math.max(6, Math.min(48, Math.round(evalNumProp(p, ['count'], 22, env, state))));
    const maxH = evalNumProp(p, ['height'], h * 0.42, env, state);
    const seed = Math.round(evalNumProp(p, ['seed'], 23, env, state));
    const rng = mulberry32(seed);

    let bx = -10;
    const avgW = (w + 20) / count;
    for (let i = 0; i < count; i++) {
      const bw = avgW * (0.72 + rng() * 0.6);
      const bh = maxH * (0.28 + rng() * 0.75);
      const by = baseY - bh;

      ctx.fillStyle = col;
      ctx.fillRect(bx, by, bw + 1, bh + (h - baseY));

      // Lit windows
      const cols = Math.max(2, Math.floor((bw - 12) / 14));
      const rows = Math.max(2, Math.floor((bh - 18) / 18));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (rng() > 0.62) {
            const flicker = 0.7 + 0.3 * Math.sin(t * 2 + r * 3 + c * 7 + i);
            ctx.fillStyle = withAlpha(winCol, 0.55 * flicker);
            ctx.fillRect(bx + 8 + c * 14, by + 12 + r * 18, 6, 9);
          }
        }
      }
      bx += bw * 0.92;
    }
    return;
  }

  if (lt === 'particles') {
    const primaryType = primaryArg ? evalExpr(primaryArg, env, state) : undefined;
    const pType = String(primaryType ?? getProp(p, ['type', 'kind'], env, state) ?? 'dust').toLowerCase();
    const count = Math.min(350, Math.max(5, Math.round(evalNumProp(p, ['count'], 60, env, state))));
    const col = evalColorProp(p, ['color'], pType === 'rain' ? '#93c5fd' : pType === 'embers' ? '#fb923c' : '#ffffff', env, state);
    const speed = evalNumProp(p, ['speed'], pType === 'rain' ? 460 : pType === 'snow' ? 42 : 28, env, state);
    const sizeBase = evalNumProp(p, ['size'], pType === 'bokeh' ? 28 : pType === 'mist' ? 75 : 3.2, env, state);
    const seed = Math.round(evalNumProp(p, ['seed'], 101, env, state));
    const rng = mulberry32(seed);

    for (let i = 0; i < count; i++) {
      const rx = rng();
      const ry = rng();
      const rs = 0.5 + rng();
      const phase = rng() * Math.PI * 2;

      if (pType === 'rain') {
        const px = ((rx * w + t * speed * 0.16) % (w + 40)) - 20;
        const py = ((ry * h + t * speed * rs) % (h + 60)) - 30;
        const len = 18 + rs * 16;
        ctx.strokeStyle = withAlpha(col, 0.35 + 0.35 * rs * 0.5);
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + len * 0.18, py + len);
        ctx.stroke();
      } else if (pType === 'snow') {
        const px = ((rx * w + Math.sin(t * 0.9 + phase) * 28) + w) % w;
        const py = (ry * h + t * speed * rs) % h;
        ctx.fillStyle = withAlpha(col, 0.5 + rng() * 0.4);
        ctx.beginPath();
        ctx.arc(px, py, sizeBase * rs * 0.6, 0, Math.PI * 2);
        ctx.fill();
      } else if (pType === 'embers' || pType === 'sparks' || pType === 'bubbles') {
        const px = (rx * w + Math.sin(t * 1.4 + phase) * 22 + w) % w;
        const py = h - ((ry * h + t * speed * rs) % h);
        const a = 0.35 + 0.65 * Math.sin(t * 3 + phase) ** 2;
        ctx.fillStyle = withAlpha(col, a);
        ctx.beginPath();
        ctx.arc(px, py, sizeBase * rs * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else if (pType === 'mist') {
        const px = (rx * w + t * speed * (0.35 + rng() * 0.45)) % (w + sizeBase * 4) - sizeBase * 2;
        const py = h * 0.56 + ry * h * 0.28 + Math.sin(t * 0.4 + phase) * 10;
        const rxRad = sizeBase * (1.8 + rs * 1.4);
        const ryRad = sizeBase * (0.32 + rs * 0.22);
        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, ryRad / rxRad);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rxRad);
        g.addColorStop(0, withAlpha(col, 0.35));
        g.addColorStop(0.55, withAlpha(col, 0.14));
        g.addColorStop(1, withAlpha(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rxRad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (pType === 'bokeh') {
        const px = (rx * w + t * speed * (0.3 + rng() * 0.5)) % (w + sizeBase * 2) - sizeBase;
        const py = ry * h + Math.sin(t * 0.5 + phase) * 18;
        const rad = sizeBase * rs;
        const g = ctx.createRadialGradient(px, py, 0, px, py, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, withAlpha(col, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // fireflies / dust / orbs
        const px = (rx * w + valueNoise2D(i * 1.3, t * 0.25) * 60 - 30 + w) % w;
        const py = (ry * h + valueNoise2D(i * 2.1, t * 0.22 + 5) * 60 - 30 + h) % h;
        const a = 0.25 + 0.75 * Math.pow((Math.sin(t * 2.2 + phase) + 1) / 2, 2);
        ctx.fillStyle = withAlpha(col, a);
        ctx.beginPath();
        ctx.arc(px, py, sizeBase * rs * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  if (lt === 'grid') {
    const step = Math.max(12, evalNumProp(p, ['size', 'step', 'gap'], 60, env, state));
    const col = evalColorProp(p, ['color', 'stroke'], 'rgba(255,255,255,0.08)', env, state);
    const lw = evalNumProp(p, ['width', 'strokeWidth'], 1, env, state);
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.beginPath();
    for (let x = 0; x <= w; x += step) {
      ctx.moveTo(x, 0); ctx.lineTo(x, h);
    }
    for (let y = 0; y <= h; y += step) {
      ctx.moveTo(0, y); ctx.lineTo(w, y);
    }
    ctx.stroke();
    return;
  }

  if (lt === 'dots') {
    const step = Math.max(10, evalNumProp(p, ['size', 'step', 'gap'], 32, env, state));
    const r = evalNumProp(p, ['r', 'radius'], 2, env, state);
    const col = evalColorProp(p, ['color', 'fill'], 'rgba(255,255,255,0.18)', env, state);
    ctx.fillStyle = col;
    for (let x = step / 2; x < w; x += step) {
      for (let y = step / 2; y < h; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return;
  }

  if (lt === 'domain') {
    const styleArg = primaryArg ? evalExpr(primaryArg, env, state) : undefined;
    const style = String(styleArg ?? getProp(p, ['style', 'type'], env, state) ?? 'void');
    const col = evalColorProp(p, ['color'], style === 'shrine' ? '#2d0a10' : '#050814', env, state);
    const accent = evalColorProp(p, ['accent'], style === 'shrine' ? '#ef4444' : '#38bdf8', env, state);
    const radius = evalNumProp(p, ['radius', 'r'], Math.min(w, h) * 0.65, env, state);
    const speed = evalNumProp(p, ['speed'], 1.2, env, state);
    const dcx = evalNumProp(p, ['x'], w * 0.5, env, state, 'x');
    const dcy = evalNumProp(p, ['y'], h * 0.5, env, state, 'y');
    drawDomainExpansion(ctx, w, h, dcx, dcy, style, col, accent, radius, speed, t);
    return;
  }

  if (lt === 'speedlines') {
    const scx = evalNumProp(p, ['x'], w * 0.5, env, state, 'x');
    const scy = evalNumProp(p, ['y'], h * 0.5, env, state, 'y');
    const count = Math.min(140, Math.max(12, Math.round(evalNumProp(p, ['count'], 64, env, state))));
    const innerR = evalNumProp(p, ['inner', 'r'], Math.min(w, h) * 0.24, env, state);
    const col = evalColorProp(p, ['color'], 'rgba(255,255,255,0.45)', env, state);
    const speed = evalNumProp(p, ['speed'], 18, env, state);
    const style = String(getProp(p, ['style', 'type'], env, state) ?? 'radial');
    drawSpeedlines(ctx, w, h, scx, scy, count, innerR, col, speed, style, t);
  }

  if (lt === 'splitface' || lt === 'versus') {
    const lc = evalColorProp(p, ['left', 'color'], '#ef4444', env, state);
    const rc = evalColorProp(p, ['right', 'accent'], '#38bdf8', env, state);
    drawSplitFace(ctx, w, h, lc, rc, t, state.beatPulse, 1);
  }

  if (lt === 'city3d' || lt === 'skyline3d') {
    const skyTop = evalColorProp(p, ['top', 'sky'], '#070a18', env, state);
    const skyBottom = evalColorProp(p, ['bottom', 'fog'], '#2b1348', env, state);
    const accent = evalColorProp(p, ['accent', 'color'], '#a855f7', env, state);
    const tower = evalColorProp(p, ['tower', 'building'], '#0f172a', env, state);
    const speed = evalNumProp(p, ['speed'], 1.2, env, state);
    const ruins = p.ruins !== undefined ? toBool(evalExpr(p.ruins, env, state)) : true;
    const tilt = evalNumProp(p, ['tilt', 'dutch'], 0, env, state);
    drawCity3D(ctx, w, h, skyTop, skyBottom, accent, tower, speed, ruins, tilt, t);
  }

  if (lt === 'shrine' || lt === 'malevolentshrine') {
    const cx = evalNumProp(p, ['x'], w * 0.5, env, state, 'x');
    const cy = evalNumProp(p, ['y'], h * 0.5, env, state, 'y');
    const acc = evalColorProp(p, ['accent', 'color'], '#ef4444', env, state);
    const dark = evalColorProp(p, ['dark', 'bg'], '#2a060b', env, state);
    const sc = evalNumProp(p, ['scale'], 1.0, env, state);
    drawMalevolentShrine(ctx, w, h, cx, cy, acc, dark, sc, t);
  }

  if (lt === 'crosshatch' || lt === 'hatch') {
    const col = evalColorProp(p, ['color'], '#09090d', env, state);
    const spacing = evalNumProp(p, ['spacing', 'gap'], 16, env, state);
    const angle = evalNumProp(p, ['angle'], -35, env, state);
    const opacity = evalNumProp(p, ['opacity'], 0.22, env, state);
    drawCrosshatch(ctx, w, h, col, spacing, angle, opacity);
  }

  if (lt === 'cleavegrid' || lt === 'mangaslash') {
    const count = Math.max(4, Math.min(48, Math.round(evalNumProp(p, ['count'], 16, env, state))));
    const col = evalColorProp(p, ['color'], '#ef4444', env, state);
    const core = evalColorProp(p, ['core'], '#ffffff', env, state);
    const seed = Math.round(evalNumProp(p, ['seed'], 13, env, state));
    drawCleaveGrid(ctx, w, h, count, col, core, seed, t);
  }
}

function mixWithFog(base: string, fog: string, amount: number): string {
  const k = clamp(amount, 0, 1);
  // Simple hex parse fallback
  const parseHex = (h: string): [number, number, number] => {
    const clean = resolveColorName(h).replace('#', '');
    if (clean.length === 3) {
      return [
        parseInt(clean[0] + clean[0], 16),
        parseInt(clean[1] + clean[1], 16),
        parseInt(clean[2] + clean[2], 16),
      ];
    }
    if (clean.length >= 6) {
      return [
        parseInt(clean.slice(0, 2), 16) || 0,
        parseInt(clean.slice(2, 4), 16) || 0,
        parseInt(clean.slice(4, 6), 16) || 0,
      ];
    }
    return [24, 32, 52];
  };
  const a = parseHex(base);
  const b = parseHex(fog);
  return `rgb(${Math.round(lerp(a[0], b[0], k))}, ${Math.round(lerp(a[1], b[1], k))}, ${Math.round(lerp(a[2], b[2], k))})`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
  ctx.beginPath();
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

function applyPostEffects(
  ctx: CanvasRenderingContext2D,
  effects: EffectStmt[],
  env: Env,
  state: RenderContextState
): void {
  const { w, h, frame } = state;

  for (const eff of effects) {
    const et = eff.effectType.toLowerCase();
    const p = eff.props;

    if (et === 'vignette') {
      const strength = clamp(evalNumProp(p, ['strength', 'amount', 'intensity'], 0.45, env, state), 0, 1);
      const col = evalColorProp(p, ['color'], '#000000', env, state);
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.72);
      g.addColorStop(0, withAlpha(col, 0));
      g.addColorStop(1, withAlpha(col, strength));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (et === 'grain') {
      const amount = clamp(evalNumProp(p, ['amount', 'strength'], 0.04, env, state), 0, 0.25);
      const rng = mulberry32(frame * 13 + 7);
      const dots = Math.min(3500, Math.round(amount * 55000));
      for (let i = 0; i < dots; i++) {
        const gx = rng() * w;
        const gy = rng() * h;
        const light = rng() > 0.5;
        ctx.fillStyle = light ? `rgba(255,255,255,${amount * 1.4})` : `rgba(0,0,0,${amount * 1.6})`;
        ctx.fillRect(gx, gy, 1.8, 1.8);
      }
    } else if (et === 'letterbox') {
      const ratio = evalNumProp(p, ['ratio'], 2.35, env, state);
      const col = evalColorProp(p, ['color'], '#000000', env, state);
      const targetH = w / Math.max(1, ratio);
      const barH = Math.max(0, (h - targetH) / 2);
      if (barH > 0) {
        ctx.fillStyle = col;
        ctx.fillRect(0, 0, w, barH);
        ctx.fillRect(0, h - barH, w, barH);
      }
    } else if (et === 'scanlines') {
      const opacity = clamp(evalNumProp(p, ['opacity', 'amount'], 0.14, env, state), 0, 0.6);
      const gap = Math.max(2, Math.round(evalNumProp(p, ['gap', 'spacing'], 4, env, state)));
      ctx.fillStyle = `rgba(0,0,0,${opacity})`;
      for (let y = 0; y < h; y += gap) {
        ctx.fillRect(0, y, w, 1);
      }
    } else if (et === 'tint') {
      const col = evalColorProp(p, ['color'], '#f5a524', env, state);
      const amt = clamp(evalNumProp(p, ['amount', 'opacity', 'strength'], 0.12, env, state), 0, 1);
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = withAlpha(col, amt);
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (et === 'border') {
      const size = evalNumProp(p, ['size', 'width'], 24, env, state);
      const col = evalColorProp(p, ['color'], '#ffffff', env, state);
      ctx.strokeStyle = col;
      ctx.lineWidth = size;
      ctx.strokeRect(size / 2, size / 2, w - size, h - size);
    } else if (et === 'impactflash' || et === 'flash') {
      const atT = evalNumProp(p, ['at', 'time'], 0, env, state);
      const dur = Math.max(0.04, evalNumProp(p, ['duration', 'dur'], 0.16, env, state));
      const dt = state.sceneT - atT;
      if (dt >= 0 && dt <= dur) {
        const strength = (1 - dt / dur) * evalNumProp(p, ['strength', 'amount'], 0.92, env, state);
        const col = evalColorProp(p, ['color'], '#ffffff', env, state);
        ctx.fillStyle = withAlpha(col, strength);
        ctx.fillRect(0, 0, w, h);
      }
    } else if (et === 'invert') {
      const atT = p.at !== undefined ? evalNumProp(p, ['at'], 0, env, state) : -1;
      const dur = Math.max(0.04, evalNumProp(p, ['duration', 'dur'], 0.09, env, state));
      const active = atT < 0 || (state.sceneT >= atT && state.sceneT <= atT + dur);
      if (active) {
        ctx.save();
        ctx.globalCompositeOperation = 'difference';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    } else if (et === 'bloom') {
      const strength = clamp(evalNumProp(p, ['strength', 'amount'], 0.35, env, state), 0, 1);
      const col = getProp(p, ['color'], env, state);
      applyRealBloom(ctx, strength, col !== undefined ? toColorString(col) : undefined);
    } else if (et === 'chromatic' || et === 'rgbsplit') {
      const amt = evalNumProp(p, ['amount', 'strength'], 8, env, state);
      const angle = evalNumProp(p, ['angle'], 0, env, state);
      const beatBoost = p.beat !== undefined && toBool(evalExpr(p.beat, env, state)) ? state.beatPulse * 6 : 0;
      applyRgbSplit(ctx, w, h, amt + beatBoost, angle);
    } else if (et === 'impactframe' || et === 'manga') {
      const atT = p.at !== undefined ? evalNumProp(p, ['at'], 0, env, state) : -1;
      const dur = Math.max(0.04, evalNumProp(p, ['duration', 'dur'], 0.14, env, state));
      const active = atT < 0 || (state.sceneT >= atT && state.sceneT <= atT + dur);
      if (active) {
        const thresh = evalNumProp(p, ['threshold'], 128, env, state);
        const inv = p.invert !== undefined ? toBool(evalExpr(p.invert, env, state)) : false;
        const paper = evalColorProp(p, ['color', 'paper'], '#f8fafc', env, state);
        const ink = evalColorProp(p, ['ink'], '#050508', env, state);
        applyImpactFrame(ctx, w, h, thresh, inv, paper, ink);
      }
    } else if (et === 'glitch') {
      const atT = p.at !== undefined ? evalNumProp(p, ['at'], 0, env, state) : -1;
      const dur = Math.max(0.04, evalNumProp(p, ['duration', 'dur'], 0.18, env, state));
      const active = atT < 0 || (state.sceneT >= atT && state.sceneT <= atT + dur);
      if (active) {
        const amt = evalNumProp(p, ['amount', 'strength'], 14, env, state);
        applyGlitchSlices(ctx, w, h, amt, frame * 19 + 5);
      }
    } else if (et === 'halftone') {
      const size = evalNumProp(p, ['size', 'gap'], 10, env, state);
      const op = evalNumProp(p, ['opacity', 'strength'], 0.24, env, state);
      const col = evalColorProp(p, ['color'], '#000000', env, state);
      applyHalftone(ctx, w, h, size, op, col);
    } else if (et === 'zoomblur') {
      const strength = evalNumProp(p, ['strength', 'amount'], 0.22, env, state);
      const samples = evalNumProp(p, ['samples'], 4, env, state);
      applyZoomBlur(ctx, strength, samples);
    } else if (et === 'beatflash') {
      const strength = clamp(evalNumProp(p, ['strength', 'amount'], 0.28, env, state), 0, 1);
      const col = evalColorProp(p, ['color'], '#ffffff', env, state);
      const a = state.beatPulse * strength;
      if (a > 0.01) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = withAlpha(col, a);
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
    } else if (et === 'inkframe') {
      const thick = evalNumProp(p, ['thickness', 'size'], 12, env, state);
      const col = evalColorProp(p, ['color'], '#050508', env, state);
      applyInkFrame(ctx, w, h, thick, col);
    } else if (et === 'grade' || et === 'lut' || et === 'colorgrade') {
      const preset = String(getProp(p, ['preset', 'style', 'look', 'name'], env, state) ?? 'cinema');
      const strength = clamp(evalNumProp(p, ['strength', 'amount', 'intensity'], 0.72, env, state), 0, 1);
      applyColorGrade(ctx, w, h, preset, strength);
    } else if (et === 'halation') {
      const strength = clamp(evalNumProp(p, ['strength', 'amount', 'intensity'], 0.28, env, state), 0, 1);
      const col = evalColorProp(p, ['color', 'tint'], '#ff6b35', env, state);
      applyHalation(ctx, strength, col);
    } else if (et === 'dof' || et === 'tiltshift' || et === 'depthblur') {
      const amount = evalNumProp(p, ['amount', 'blur', 'strength'], 6, env, state);
      const focusY = evalNumProp(p, ['focusY', 'focus'], 0.44, env, state);
      applyDepthBlur(ctx, amount, focusY > 1 ? focusY / h : focusY);
    }
  }
}

function executeStatements(
  ctx: CanvasRenderingContext2D,
  statements: Statement[],
  env: Env,
  defs: Record<string, DefStmt>,
  effects: EffectStmt[],
  state: RenderContextState,
  depth = 0
): void {
  if (depth > 8) return;

  for (const stmt of statements) {
    switch (stmt.kind) {
      case 'header':
        break;
      case 'let':
        setVar(env, stmt.name, evalExpr(stmt.value, env, state));
        break;
      case 'background': {
        const bgVal = evalExpr(stmt.value, env, state);
        ctx.fillStyle = resolveFill(ctx, bgVal, 0, 0, state.w, state.h, '#0e1015');
        ctx.fillRect(0, 0, state.w, state.h);
        break;
      }
      case 'def':
        defs[stmt.name] = stmt;
        break;
      case 'camera':
        // Handled before body execution at scene/root level
        break;
      case 'repeat': {
        const count = Math.min(200, Math.max(0, Math.floor(toNumber(evalExpr(stmt.count, env, state)))));
        const prevI = lookupVar(env, 'i');
        const prevN = lookupVar(env, 'n');
        for (let idx = 0; idx < count; idx++) {
          const childEnv = createEnv({}, env);
          setVar(childEnv, stmt.asVar ?? 'i', idx);
          setVar(childEnv, 'n', count);
          executeStatements(ctx, stmt.body, childEnv, defs, effects, state, depth + 1);
        }
        if (prevI !== undefined) setVar(env, 'i', prevI);
        if (prevN !== undefined) setVar(env, 'n', prevN);
        break;
      }
      case 'for': {
        const start = toNumber(evalExpr(stmt.start, env, state));
        const end = toNumber(evalExpr(stmt.end, env, state));
        const step = stmt.step ? toNumber(evalExpr(stmt.step, env, state), 1) : start <= end ? 1 : -1;
        if (Math.abs(step) < 1e-6) break;
        let guard = 0;
        for (let val = start; (step > 0 ? val <= end : val >= end) && guard < 200; val += step, guard++) {
          const childEnv = createEnv({}, env);
          setVar(childEnv, stmt.varName, val);
          executeStatements(ctx, stmt.body, childEnv, defs, effects, state, depth + 1);
        }
        break;
      }
      case 'if': {
        if (toBool(evalExpr(stmt.cond, env, state))) {
          executeStatements(ctx, stmt.thenBody, createEnv({}, env), defs, effects, state, depth + 1);
        } else if (stmt.elseBody) {
          executeStatements(ctx, stmt.elseBody, createEnv({}, env), defs, effects, state, depth + 1);
        }
        break;
      }
      case 'group':
        renderGroup(ctx, stmt, env, defs, effects, state, depth);
        break;
      case 'layer':
        renderLayer(ctx, stmt, env, state);
        break;
      case 'effect':
        effects.push(stmt);
        break;
      case 'call': {
        const def = defs[stmt.name];
        if (!def) break;
        const childEnv = createEnv({}, env);
        def.params.forEach((param, idx) => {
          const argExpr = stmt.args[idx];
          if (argExpr) setVar(childEnv, param, evalExpr(argExpr, env, state));
        });
        executeStatements(ctx, def.body, childEnv, defs, effects, state, depth + 1);
        break;
      }
      case 'scene':
        // Handled by top-level scene compositor
        break;
    }
  }
}

function renderGroup(
  ctx: CanvasRenderingContext2D,
  stmt: GroupStmt,
  env: Env,
  defs: Record<string, DefStmt>,
  effects: EffectStmt[],
  state: RenderContextState,
  depth: number
): void {
  const mod = evalAnimModifiers(stmt.anims, env, state);
  const opacity = clamp(evalNumProp(stmt.props, ['opacity', 'alpha'], 1, env, state) * mod.opacity, 0, 1);
  if (opacity <= 0.002) return;

  const gx = evalNumProp(stmt.props, ['x'], 0, env, state, 'x') + mod.dx;
  const gy = evalNumProp(stmt.props, ['y'], 0, env, state, 'y') + mod.dy;
  const sc = evalNumProp(stmt.props, ['scale'], 1, env, state);
  const rot = ((evalNumProp(stmt.props, ['rotate', 'angle'], 0, env, state) + mod.rotateDeg) * Math.PI) / 180;

  ctx.save();
  ctx.globalAlpha *= opacity;
  ctx.translate(gx, gy);
  if (rot !== 0) ctx.rotate(rot);
  if (sc !== 1 || mod.scaleX !== 1 || mod.scaleY !== 1) ctx.scale(sc * mod.scaleX, sc * mod.scaleY);
  executeStatements(ctx, stmt.body, createEnv({}, env), defs, effects, state, depth + 1);
  ctx.restore();
}

function applyCameraTransform(
  ctx: CanvasRenderingContext2D,
  statements: Statement[],
  env: Env,
  state: RenderContextState
): void {
  const cam = statements.find((s) => s.kind === 'camera');
  if (!cam || cam.kind !== 'camera') return;
  let zoom = Math.max(0.2, evalNumProp(cam.props, ['zoom', 'scale'], 1, env, state));
  const panX = evalNumProp(cam.props, ['panX', 'x'], 0, env, state, 'x');
  const panY = evalNumProp(cam.props, ['panY', 'y'], 0, env, state, 'y');
  const dutch = evalNumProp(cam.props, ['dutch', 'rotate', 'angle'], 0, env, state);
  let shake = evalNumProp(cam.props, ['shake'], 0, env, state);

  // Impact-triggered camera shake & zoom punch (`punch: 0.16 shakeAt: 0.9s`)
  if (cam.props.punch !== undefined || cam.props.shakeAt !== undefined) {
    const hitT = evalNumProp(cam.props, ['shakeAt', 'at'], 0, env, state);
    const hitDur = Math.max(0.08, evalNumProp(cam.props, ['duration', 'shakeDur'], 0.45, env, state));
    const dt = state.sceneT - hitT;
    if (dt >= 0 && dt <= hitDur) {
      const decay = Math.pow(1 - dt / hitDur, 2);
      if (cam.props.punch !== undefined) {
        zoom += evalNumProp(cam.props, ['punch'], 0, env, state) * decay;
      }
      if (cam.props.shakeAt !== undefined) {
        shake = Math.max(shake, 22 * decay);
      }
    }
  }

  const sx = shake > 0 ? Math.sin(state.sceneT * 68.3) * shake : 0;
  const sy = shake > 0 ? Math.cos(state.sceneT * 77.7) * shake : 0;

  ctx.translate(state.w / 2, state.h / 2);
  ctx.scale(zoom, zoom);
  if (dutch !== 0) ctx.rotate((dutch * Math.PI) / 180);
  ctx.translate(-state.w / 2 + panX + sx, -state.h / 2 + panY + sy);
}

function renderSceneToCanvas(
  ctx: CanvasRenderingContext2D,
  scene: SceneStmt,
  sharedStatements: Statement[],
  defs: Record<string, DefStmt>,
  globalEffects: EffectStmt[],
  baseState: RenderContextState,
  w: number,
  h: number
): void {
  const sceneDur = Math.max(0.01, scene.end - scene.start);
  const sceneT = clamp(baseState.t - scene.start, 0, sceneDur);
  const sceneState: RenderContextState = {
    ...baseState,
    sceneT,
    sceneDuration: sceneDur,
    sceneProgress: clamp(sceneT / sceneDur, 0, 1),
  };

  const env = createEnv({});
  const sceneEffects: EffectStmt[] = [];

  // Shared definitions & variables first (without drawing layers from shared twice)
  for (const s of sharedStatements) {
    if (s.kind === 'let') setVar(env, s.name, evalExpr(s.value, env, sceneState));
    if (s.kind === 'def') defs[s.name] = s;
    if (s.kind === 'background') {
      const bgVal = evalExpr(s.value, env, sceneState);
      ctx.fillStyle = resolveFill(ctx, bgVal, 0, 0, w, h, '#0e1015');
      ctx.fillRect(0, 0, w, h);
    }
  }

  ctx.save();
  applyCameraTransform(ctx, [...scene.body, ...sharedStatements], env, sceneState);
  executeStatements(ctx, scene.body, env, defs, sceneEffects, sceneState);
  ctx.restore();

  applyPostEffects(ctx, [...sceneEffects, ...globalEffects], env, sceneState);
}

export function renderPrism(
  canvas: HTMLCanvasElement,
  program: PrismProgram,
  options: RenderOptions = {}
): void {
  const prevRegistry = activeMediaRegistry;
  activeMediaRegistry = options.mediaRegistry ?? sharedMediaRegistry;
  const outW = options.width ?? program.width;
  const outH = options.height ?? program.height;
  if (canvas.width !== outW) canvas.width = outW;
  if (canvas.height !== outH) canvas.height = outH;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    activeMediaRegistry = prevRegistry;
    return;
  }

  // Logical coordinate system always matches authored program resolution
  const w = program.width;
  const h = program.height;
  const scaleX = outW / Math.max(1, w);
  const scaleY = outH / Math.max(1, h);

  const dur = Math.max(0.01, program.duration);
  const rawT = options.time ?? 0;
  const t = program.loop && program.mode === 'video' ? ((rawT % dur) + dur) % dur : clamp(rawT, 0, dur);

  const bpm = Math.max(30, program.bpm || 120);
  const beat = t * (bpm / 60);
  const beatIndex = Math.floor(beat);
  const beatPhase = beat - beatIndex;
  const beatPulse = Math.pow(1 - beatPhase, 3);

  const state: RenderContextState = {
    t,
    progress: clamp(t / dur, 0, 1),
    frame: Math.floor(t * program.fps),
    w,
    h,
    fps: program.fps,
    bpm,
    beat,
    beatIndex,
    beatPhase,
    beatPulse,
    duration: dur,
    sceneT: t,
    sceneProgress: clamp(t / dur, 0, 1),
    sceneDuration: dur,
  };

  // Clear base frame and apply logical-to-output scale
  ctx.save();
  ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#0e1015';
  ctx.fillRect(0, 0, w, h);

  const sceneStmts = program.statements.filter((s): s is SceneStmt => s.kind === 'scene');
  const sharedStmts = program.statements.filter((s) => s.kind !== 'scene');
  const defs: Record<string, DefStmt> = {};
  const globalEffects = sharedStmts.filter((s): s is EffectStmt => s.kind === 'effect');

  if (sceneStmts.length > 0) {
    // Multi-scene compositor with smooth transitions
    const sorted = [...sceneStmts].sort((a, b) => a.start - b.start);
    let activeIdx = sorted.findIndex((s) => t >= s.start && t <= s.end);
    if (activeIdx === -1) activeIdx = t < sorted[0].start ? 0 : sorted.length - 1;
    const active = sorted[activeIdx];
    const prev = activeIdx > 0 ? sorted[activeIdx - 1] : null;
    const transDur = Math.max(0, Math.min(active.transitionDuration, (active.end - active.start) * 0.6));
    const inTrans = prev && transDur > 0 && active.transition !== 'none' && t < active.start + transDur;

    if (inTrans && prev) {
      const k = applyEase('inOutCubic', clamp((t - active.start) / transDur, 0, 1));
      const tr = active.transition;

      // Render previous scene at its end frame
      ctx.save();
      if (tr === 'slideLeft') ctx.translate(-k * w, 0);
      else if (tr === 'slideRight') ctx.translate(k * w, 0);
      else if (tr === 'slideUp') ctx.translate(0, -k * h);
      renderSceneToCanvas(ctx, prev, sharedStmts, { ...defs }, [], { ...state, t: prev.end }, w, h);
      ctx.restore();

      // Render incoming scene with transition effect
      ctx.save();
      if (tr === 'fade') {
        ctx.globalAlpha = k;
      } else if (tr === 'slideLeft') {
        ctx.translate((1 - k) * w, 0);
      } else if (tr === 'slideRight') {
        ctx.translate(-(1 - k) * w, 0);
      } else if (tr === 'slideUp') {
        ctx.translate(0, (1 - k) * h);
      } else if (tr === 'zoom') {
        const z = lerp(1.12, 1, k);
        ctx.globalAlpha = k;
        ctx.translate(w / 2, h / 2);
        ctx.scale(z, z);
        ctx.translate(-w / 2, -h / 2);
      } else if (tr === 'wipe') {
        ctx.beginPath();
        ctx.rect(0, 0, w * k, h);
        ctx.clip();
      } else if (tr === 'slash') {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(w * (k * 1.4), 0);
        ctx.lineTo(w * (k * 1.4 - 0.35), h);
        ctx.lineTo(0, h);
        ctx.closePath();
        ctx.clip();
      } else if (tr === 'cut') {
        ctx.globalAlpha = 1;
      } else if (tr === 'glitch' || tr === 'flash') {
        ctx.globalAlpha = k > 0.35 ? 1 : k / 0.35;
      }
      renderSceneToCanvas(ctx, active, sharedStmts, { ...defs }, [], state, w, h);
      if (tr === 'flash') {
        const fl = 1 - Math.abs(k - 0.5) * 2;
        ctx.fillStyle = withAlpha('#ffffff', fl * 0.9);
        ctx.fillRect(0, 0, w, h);
      } else if (tr === 'glitch') {
        applyGlitchSlices(ctx, w, h, (1 - Math.abs(k - 0.5) * 2) * 22, state.frame * 13);
      }
      ctx.restore();

      // Apply global post-effects once on top
      applyPostEffects(ctx, globalEffects, createEnv({}), state);
    } else {
      renderSceneToCanvas(ctx, active, sharedStmts, defs, globalEffects, state, w, h);
    }
  } else {
    // Single-scene direct script
    const env = createEnv({});
    const effects: EffectStmt[] = [];

    // Execute background first outside camera transform so background always fills frame
    const bgStmts = sharedStmts.filter((s) => s.kind === 'background');
    const otherStmts = sharedStmts.filter((s) => s.kind !== 'background' && s.kind !== 'effect');

    for (const s of sharedStmts) {
      if (s.kind === 'let') setVar(env, s.name, evalExpr(s.value, env, state));
    }
    for (const bg of bgStmts) {
      if (bg.kind === 'background') {
        const bgVal = evalExpr(bg.value, env, state);
        ctx.fillStyle = resolveFill(ctx, bgVal, 0, 0, w, h, '#0e1015');
        ctx.fillRect(0, 0, w, h);
      }
    }

    ctx.save();
    applyCameraTransform(ctx, sharedStmts, env, state);
    executeStatements(ctx, otherStmts, env, defs, effects, state);
    ctx.restore();

    applyPostEffects(ctx, [...effects, ...globalEffects], env, state);
  }

  // Optional studio overlays (never included in exports unless requested)
  if (options.showGrid) {
    drawStudioGrid(ctx, w, h);
  }
  if (options.showSafeGuides) {
    drawSafeGuides(ctx, w, h);
  }

  ctx.restore();
  activeMediaRegistry = prevRegistry;
}

function drawStudioGrid(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 6]);
  // Rule of thirds
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo((w * i) / 3, 0);
    ctx.lineTo((w * i) / 3, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, (h * i) / 3);
    ctx.lineTo(w, (h * i) / 3);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawSafeGuides(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(245,165,36,0.42)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9);
  ctx.strokeStyle = 'rgba(245,165,36,0.28)';
  ctx.strokeRect(w * 0.1, h * 0.1, w * 0.8, h * 0.8);
  ctx.setLineDash([]);
  ctx.restore();
}

export function inspectLayers(program: PrismProgram): CompiledLayerSummary[] {
  const result: CompiledLayerSummary[] = [];
  let seq = 0;

  const walk = (stmts: Statement[], sceneName?: string) => {
    for (const s of stmts) {
      if (s.kind === 'scene') {
        walk(s.body, s.name);
      } else if (s.kind === 'layer') {
        let label = s.layerType;
        if (s.primaryArg && s.primaryArg.kind === 'string') {
          label = `${s.layerType} "${s.primaryArg.value.slice(0, 24)}"`;
        }
        result.push({
          id: `layer-${seq++}`,
          type: s.layerType,
          label,
          scene: sceneName,
          line: s.line,
        });
      } else if (s.kind === 'effect') {
        result.push({
          id: `effect-${seq++}`,
          type: `effect:${s.effectType}`,
          label: `effect ${s.effectType}`,
          scene: sceneName,
          line: s.line,
        });
      } else if (s.kind === 'repeat' || s.kind === 'for' || s.kind === 'group') {
        walk(s.body, sceneName);
      } else if (s.kind === 'if') {
        walk(s.thenBody, sceneName);
        if (s.elseBody) walk(s.elseBody, sceneName);
      }
    }
  };

  walk(program.statements);
  return result;
}
