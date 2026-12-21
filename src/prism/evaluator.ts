import { hslColor, isColorLike, mixColors, resolveColorName, withAlpha } from './colors';
import { applyEase, clamp, fbm2D, lerp, seededRand, smoothstep, valueNoise2D } from './noise';
import type { Expr, GradientValue, RenderContextState, RuntimeValue } from './types';

export interface Env {
  vars: Record<string, RuntimeValue>;
  parent?: Env;
}

export function createEnv(vars: Record<string, RuntimeValue> = {}, parent?: Env): Env {
  return { vars, parent };
}

export function lookupVar(env: Env, name: string): RuntimeValue | undefined {
  if (Object.prototype.hasOwnProperty.call(env.vars, name)) {
    return env.vars[name];
  }
  return env.parent ? lookupVar(env.parent, name) : undefined;
}

export function setVar(env: Env, name: string, value: RuntimeValue): void {
  env.vars[name] = value;
}

export function isGradient(val: RuntimeValue): val is GradientValue {
  return typeof val === 'object' && val !== null && !Array.isArray(val) && '__type' in val && val.__type === 'gradient';
}

export function toNumber(val: RuntimeValue | undefined, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'string') {
    const n = parseFloat(val);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

export function toColorString(val: RuntimeValue | undefined, fallback = '#ffffff'): string {
  if (typeof val === 'string') return resolveColorName(val);
  return fallback;
}

export function toBool(val: RuntimeValue | undefined): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') return val.length > 0 && val !== 'false' && val !== '0';
  if (Array.isArray(val)) return val.length > 0;
  return val !== null && val !== undefined;
}

export function evalExpr(
  expr: Expr,
  env: Env,
  ctx: RenderContextState,
  axis: 'x' | 'y' | 'none' = 'none'
): RuntimeValue {
  switch (expr.kind) {
    case 'number': {
      if (expr.unit === '%') {
        if (axis === 'x') return (expr.value / 100) * ctx.w;
        if (axis === 'y') return (expr.value / 100) * ctx.h;
        return expr.value;
      }
      return expr.value;
    }

    case 'string':
      return interpolateString(expr.value, env, ctx);

    case 'bool':
      return expr.value;

    case 'color':
      return expr.value;

    case 'ident': {
      const found = lookupVar(env, expr.name);
      if (found !== undefined) return found;
      // Built-in runtime context variables
      switch (expr.name) {
        case 't': return ctx.sceneT;
        case 'gt': return ctx.t;
        case 'progress': return ctx.sceneProgress;
        case 'p': return ctx.sceneProgress;
        case 'frame': return ctx.frame;
        case 'w':
        case 'width': return ctx.w;
        case 'h':
        case 'height': return ctx.h;
        case 'cx': return ctx.w / 2;
        case 'cy': return ctx.h / 2;
        case 'fps': return ctx.fps;
        case 'bpm': return ctx.bpm;
        case 'beat': return ctx.beat;
        case 'beatIndex': return ctx.beatIndex;
        case 'beatPhase': return ctx.beatPhase;
        case 'beatPulse': return ctx.beatPulse;
        case 'duration': return ctx.sceneDuration;
        case 'PI':
        case 'pi': return Math.PI;
        case 'TAU':
        case 'tau': return Math.PI * 2;
        default:
          if (isColorLike(expr.name)) return resolveColorName(expr.name);
          return expr.name;
      }
    }

    case 'tuple':
      return expr.items.map((item, idx) => evalExpr(item, env, ctx, idx === 0 ? 'x' : idx === 1 ? 'y' : 'none'));

    case 'array':
      return expr.items.map((item) => evalExpr(item, env, ctx, axis));

    case 'range':
      return [evalExpr(expr.start, env, ctx, axis), evalExpr(expr.end, env, ctx, axis)];

    case 'tween': {
      let startT = 0;
      let endT = Math.max(0.001, ctx.sceneDuration);
      if (expr.over) {
        if (expr.over.kind === 'range') {
          startT = toNumber(evalExpr(expr.over.start, env, ctx));
          endT = toNumber(evalExpr(expr.over.end, env, ctx));
        } else {
          endT = Math.max(0.001, toNumber(evalExpr(expr.over, env, ctx)));
        }
      }
      const rawP = clamp((ctx.sceneT - startT) / (endT - startT || 0.001), 0, 1);
      const eased = applyEase(expr.ease, rawP);
      const fromVal = evalExpr(expr.from, env, ctx, axis);
      const toVal = evalExpr(expr.to, env, ctx, axis);

      if (typeof fromVal === 'string' && typeof toVal === 'string' && isColorLike(fromVal) && isColorLike(toVal)) {
        return mixColors(fromVal, toVal, eased);
      }
      if (Array.isArray(fromVal) && Array.isArray(toVal)) {
        return fromVal.map((v, i) => lerp(toNumber(v), toNumber(toVal[i] ?? v), eased));
      }
      return lerp(toNumber(fromVal), toNumber(toVal), eased);
    }

    case 'alpha': {
      const col = toColorString(evalExpr(expr.color, env, ctx));
      const a = toNumber(evalExpr(expr.alpha, env, ctx), 1);
      return withAlpha(col, a);
    }

    case 'gradient': {
      const stops = expr.stops.map((s) => toColorString(evalExpr(s, env, ctx)));
      const angle = expr.angle ? toNumber(evalExpr(expr.angle, env, ctx)) : undefined;
      return {
        __type: 'gradient',
        style: expr.style,
        angle,
        direction: expr.direction,
        stops: stops.length >= 2 ? stops : stops.length === 1 ? [stops[0], stops[0]] : ['#000000', '#ffffff'],
      };
    }

    case 'unary': {
      const v = evalExpr(expr.expr, env, ctx, axis);
      if (expr.op === '-') return -toNumber(v);
      if (expr.op === '+') return +toNumber(v);
      if (expr.op === '!') return !toBool(v);
      return v;
    }

    case 'binary': {
      if (expr.op === '&&') return toBool(evalExpr(expr.left, env, ctx)) && toBool(evalExpr(expr.right, env, ctx));
      if (expr.op === '||') return toBool(evalExpr(expr.left, env, ctx)) || toBool(evalExpr(expr.right, env, ctx));

      const left = evalExpr(expr.left, env, ctx, axis);
      const right = evalExpr(expr.right, env, ctx, axis);

      if (expr.op === '+' && (typeof left === 'string' || typeof right === 'string')) {
        return String(left ?? '') + String(right ?? '');
      }

      const l = toNumber(left);
      const r = toNumber(right);

      switch (expr.op) {
        case '+': return l + r;
        case '-': return l - r;
        case '*': return l * r;
        case '/': return r === 0 ? 0 : l / r;
        case '%': return r === 0 ? 0 : l % r;
        case '^': return Math.pow(l, r);
        case '==': return left === right || l === r;
        case '!=': return left !== right;
        case '<': return l < r;
        case '<=': return l <= r;
        case '>': return l > r;
        case '>=': return l >= r;
        default: return l;
      }
    }

    case 'ternary':
      return toBool(evalExpr(expr.cond, env, ctx))
        ? evalExpr(expr.whenTrue, env, ctx, axis)
        : evalExpr(expr.whenFalse, env, ctx, axis);

    case 'index': {
      const target = evalExpr(expr.target, env, ctx);
      const idx = Math.floor(toNumber(evalExpr(expr.index, env, ctx)));
      if (Array.isArray(target)) return target[idx] ?? null;
      if (typeof target === 'string') return target[idx] ?? '';
      return null;
    }

    case 'call': {
      const args = expr.args.map((a) => evalExpr(a, env, ctx, axis));
      return callBuiltin(expr.name, args, ctx);
    }
  }
}

function interpolateString(template: string, env: Env, ctx: RenderContextState): string {
  if (!template.includes('{')) return template;
  return template.replace(/\{([^{}]+)\}/g, (_match, rawKey: string) => {
    const key = rawKey.trim();
    // Optional format specifier like {t:.1f}
    const fmtMatch = key.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*:\s*\.(\d+)f$/);
    if (fmtMatch) {
      const v = lookupVar(env, fmtMatch[1]) ?? ctxValueByName(fmtMatch[1], ctx);
      const num = toNumber(v);
      return num.toFixed(parseInt(fmtMatch[2], 10));
    }
    const v = lookupVar(env, key) ?? ctxValueByName(key, ctx);
    if (v === undefined || v === null) return '';
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : v.toFixed(2);
    return String(v);
  });
}

function ctxValueByName(name: string, ctx: RenderContextState): RuntimeValue | undefined {
  switch (name) {
    case 't': return ctx.sceneT;
    case 'gt': return ctx.t;
    case 'progress': return ctx.sceneProgress;
    case 'frame': return ctx.frame;
    case 'w': return ctx.w;
    case 'h': return ctx.h;
    case 'fps': return ctx.fps;
    case 'bpm': return ctx.bpm;
    case 'beat': return ctx.beat;
    case 'beatIndex': return ctx.beatIndex;
    case 'beatPhase': return ctx.beatPhase;
    case 'beatPulse': return ctx.beatPulse;
    case 'duration': return ctx.sceneDuration;
    default: return undefined;
  }
}

function callBuiltin(name: string, args: RuntimeValue[], ctx: RenderContextState): RuntimeValue {
  const n = (idx: number, fallback = 0) => toNumber(args[idx], fallback);

  switch (name) {
    case 'sin': return Math.sin(n(0));
    case 'cos': return Math.cos(n(0));
    case 'tan': return Math.tan(n(0));
    case 'asin': return Math.asin(clamp(n(0), -1, 1));
    case 'acos': return Math.acos(clamp(n(0), -1, 1));
    case 'atan': return Math.atan(n(0));
    case 'atan2': return Math.atan2(n(0), n(1));
    case 'abs': return Math.abs(n(0));
    case 'sqrt': return Math.sqrt(Math.max(0, n(0)));
    case 'pow': return Math.pow(n(0), n(1, 2));
    case 'floor': return Math.floor(n(0));
    case 'ceil': return Math.ceil(n(0));
    case 'round': return Math.round(n(0));
    case 'sign': return Math.sign(n(0));
    case 'hypot': return Math.hypot(n(0), n(1));
    case 'min': return Math.min(...args.map((a) => toNumber(a)));
    case 'max': return Math.max(...args.map((a) => toNumber(a)));
    case 'clamp': return clamp(n(0), n(1, 0), n(2, 1));
    case 'lerp': return lerp(n(0), n(1), n(2));
    case 'map': {
      const val = n(0);
      const inMin = n(1);
      const inMax = n(2, 1);
      const outMin = n(3);
      const outMax = n(4, 1);
      const k = (val - inMin) / (inMax - inMin || 1);
      return outMin + (outMax - outMin) * k;
    }
    case 'smoothstep': return smoothstep(n(0), n(1), n(2));
    case 'fract': {
      const v = n(0);
      return v - Math.floor(v);
    }
    case 'mod': {
      const a = n(0);
      const b = n(1, 1);
      return ((a % b) + b) % b;
    }
    case 'deg': return (n(0) * 180) / Math.PI;
    case 'rad': return (n(0) * Math.PI) / 180;
    case 'rand': return seededRand(n(0, ctx.frame + 1));
    case 'noise': return valueNoise2D(n(0), n(1, 0), n(2, 1337));
    case 'fbm': return fbm2D(n(0), n(1, 0), n(2, 4), n(3, 1337));
    case 'ease': {
      const easeName = typeof args[0] === 'string' ? args[0] : 'inOutCubic';
      return applyEase(easeName, n(1, ctx.sceneProgress));
    }
    case 'hsl':
    case 'hsla':
      return hslColor(n(0), n(1, 70), n(2, 55), args.length >= 4 ? n(3, 1) : 1);
    case 'rgb':
      return `rgb(${Math.round(n(0))}, ${Math.round(n(1))}, ${Math.round(n(2))})`;
    case 'rgba':
      return `rgba(${Math.round(n(0))}, ${Math.round(n(1))}, ${Math.round(n(2))}, ${clamp(n(3, 1), 0, 1)})`;
    case 'alpha':
      return withAlpha(toColorString(args[0]), n(1, 1));
    case 'mix':
      return mixColors(toColorString(args[0]), toColorString(args[1]), n(2, 0.5));
    case 'fmt': {
      const num = n(0);
      const digits = Math.max(0, Math.min(6, Math.round(n(1, 1))));
      return num.toFixed(digits);
    }
    case 'pad': {
      const str = String(Math.floor(n(0)));
      return str.padStart(Math.round(n(1, 2)), '0');
    }
    case 'len':
      return Array.isArray(args[0]) ? args[0].length : typeof args[0] === 'string' ? args[0].length : 0;
    default:
      return 0;
  }
}
