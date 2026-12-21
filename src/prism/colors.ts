/**
 * Named color palette, alpha adjustment, and color interpolation utilities for Prism.
 */

export const NAMED_COLORS: Record<string, string> = {
  transparent: 'rgba(0,0,0,0)',
  black: '#000000',
  white: '#ffffff',
  ivory: '#faf8f2',
  cream: '#f5f0e6',
  obsidian: '#0e1015',
  charcoal: '#1c2028',
  midnight: '#0b132b',
  navy: '#14213d',
  slate: '#475569',
  silver: '#cbd5e1',
  gray: '#94a3b8',
  grey: '#94a3b8',
  red: '#ef4444',
  crimson: '#dc2626',
  coral: '#ff6b6b',
  rose: '#f43f5e',
  pink: '#ec4899',
  orange: '#f97316',
  sunset: '#f48c5f',
  amber: '#f5a524',
  gold: '#ffd166',
  yellow: '#facc15',
  lime: '#84cc16',
  green: '#22c55e',
  emerald: '#10b981',
  mint: '#6ee7b7',
  teal: '#14b8a6',
  cyan: '#06b6d4',
  sky: '#38bdf8',
  blue: '#3b82f6',
  royal: '#2563eb',
  indigo: '#6366f1',
  violet: '#8b5cf6',
  purple: '#a855f7',
  magenta: '#d946ef',
  brown: '#92400e',
  sand: '#e6d5b8',
};

export interface RGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

export function isNamedColor(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(NAMED_COLORS, name.toLowerCase());
}

export function resolveColorName(input: string): string {
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(NAMED_COLORS, lower)) {
    return NAMED_COLORS[lower];
  }
  return trimmed;
}

export function parseColorToRGBA(input: string): RGBA | null {
  const raw = resolveColorName(input);
  if (raw === 'rgba(0,0,0,0)') return { r: 0, g: 0, b: 0, a: 0 };

  if (raw.startsWith('#')) {
    let hex = raw.slice(1);
    if (hex.length === 3) {
      hex = hex.split('').map((c) => c + c).join('');
    } else if (hex.length === 4) {
      hex = hex.split('').map((c) => c + c).join('');
    }
    if (hex.length === 6) {
      const n = parseInt(hex, 16);
      if (Number.isNaN(n)) return null;
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
    }
    if (hex.length === 8) {
      const n = parseInt(hex, 16);
      if (Number.isNaN(n)) return null;
      return {
        r: (n >>> 24) & 255,
        g: (n >>> 16) & 255,
        b: (n >>> 8) & 255,
        a: (n & 255) / 255,
      };
    }
    return null;
  }

  const rgbMatch = raw.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (rgbMatch) {
    return {
      r: Math.max(0, Math.min(255, parseFloat(rgbMatch[1]))),
      g: Math.max(0, Math.min(255, parseFloat(rgbMatch[2]))),
      b: Math.max(0, Math.min(255, parseFloat(rgbMatch[3]))),
      a: rgbMatch[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(rgbMatch[4]))) : 1,
    };
  }

  const hslMatch = raw.match(/^hsla?\(\s*([-\d.]+)\s*,\s*([\d.]+)%?\s*,\s*([\d.]+)%?(?:\s*,\s*([\d.]+))?\s*\)$/i);
  if (hslMatch) {
    const h = (((parseFloat(hslMatch[1]) % 360) + 360) % 360) / 360;
    const s = Math.max(0, Math.min(100, parseFloat(hslMatch[2]))) / 100;
    const l = Math.max(0, Math.min(100, parseFloat(hslMatch[3]))) / 100;
    const a = hslMatch[4] !== undefined ? Math.max(0, Math.min(1, parseFloat(hslMatch[4]))) : 1;
    const { r, g, b } = hslToRgb(h, s, l);
    return { r, g, b, a };
  }

  return null;
}

function hslToRgb(h: number, s: number, l: number): { r: number; g: number; b: number } {
  if (s === 0) {
    const v = Math.round(l * 255);
    return { r: v, g: v, b: v };
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hue2rgb = (t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return {
    r: Math.round(hue2rgb(h + 1 / 3) * 255),
    g: Math.round(hue2rgb(h) * 255),
    b: Math.round(hue2rgb(h - 1 / 3) * 255),
  };
}

export function withAlpha(color: string, alpha: number): string {
  const rgba = parseColorToRGBA(color);
  if (!rgba) return color;
  const a = Math.max(0, Math.min(1, rgba.a * alpha));
  return `rgba(${Math.round(rgba.r)}, ${Math.round(rgba.g)}, ${Math.round(rgba.b)}, ${Number(a.toFixed(3))})`;
}

export function mixColors(c1: string, c2: string, t: number): string {
  const a = parseColorToRGBA(c1);
  const b = parseColorToRGBA(c2);
  if (!a || !b) return t < 0.5 ? resolveColorName(c1) : resolveColorName(c2);
  const k = Math.max(0, Math.min(1, t));
  const r = Math.round(a.r + (b.r - a.r) * k);
  const g = Math.round(a.g + (b.g - a.g) * k);
  const bl = Math.round(a.b + (b.b - a.b) * k);
  const al = Number((a.a + (b.a - a.a) * k).toFixed(3));
  return `rgba(${r}, ${g}, ${bl}, ${al})`;
}

export function hslColor(h: number, s: number, l: number, a = 1): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s));
  const lig = Math.max(0, Math.min(100, l));
  const al = Math.max(0, Math.min(1, a));
  return al < 1 ? `hsla(${hue.toFixed(1)}, ${sat.toFixed(1)}%, ${lig.toFixed(1)}%, ${al.toFixed(3)})` : `hsl(${hue.toFixed(1)}, ${sat.toFixed(1)}%, ${lig.toFixed(1)}%)`;
}

export function isColorLike(val: unknown): val is string {
  if (typeof val !== 'string') return false;
  const t = val.trim();
  if (t.startsWith('#')) return /^#([0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(t);
  if (/^(rgba?|hsla?)\(/i.test(t)) return true;
  return isNamedColor(t);
}
