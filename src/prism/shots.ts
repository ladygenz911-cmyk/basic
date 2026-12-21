/**
 * Pure, DOM-free helpers for extracting structured photorealistic shots
 * (`photo`, `shot`, `portrait`, `clip`, `videoShot`) from a Prism AST,
 * compiling model-ready prompts, and building provider-agnostic manifests.
 */
import type { Expr, PrismProgram, Statement } from './types';

export interface MediaShotSpec {
  id: string;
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
  aspect?: string;
  motion?: string;
  negative?: string;
  compiledPrompt: string;
  hash: string;
  scene?: string;
  line: number;
}

export interface ShotManifest {
  version: '4.0';
  title: string;
  mode: 'image' | 'video';
  width: number;
  height: number;
  duration: number;
  fps: number;
  shots: MediaShotSpec[];
}

export const MEDIA_LAYER_NAMES = new Set([
  'photo',
  'shot',
  'portrait',
  'clip',
  'videoshot',
]);

function readStaticString(expr?: Expr): string | undefined {
  if (!expr) return undefined;
  if (expr.kind === 'string') return expr.value;
  if (expr.kind === 'ident') return expr.name;
  if (expr.kind === 'color') return expr.value;
  if (expr.kind === 'number') return expr.unit ? `${expr.value}${expr.unit}` : String(expr.value);
  return undefined;
}

/**
 * Deterministic 32-bit FNV-1a hash formatted as 8 lowercase hex chars.
 */
export function hashShotSpec(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function compileShotPrompt(shot: {
  subject?: string;
  setting?: string;
  lighting?: string;
  camera?: string;
  lens?: string;
  mood?: string;
  style?: string;
  motion?: string;
  kind?: string;
}): string {
  const parts: string[] = [];
  if (shot.style) parts.push(shot.style);
  if (shot.subject) parts.push(shot.subject);
  if (shot.setting) parts.push(`in ${shot.setting}`);
  if (shot.lighting) parts.push(`lighting: ${shot.lighting}`);
  if (shot.camera) parts.push(shot.camera);
  if (shot.lens && (!shot.camera || !shot.camera.toLowerCase().includes(shot.lens.toLowerCase()))) {
    parts.push(`${shot.lens} lens`);
  }
  if (shot.mood) parts.push(`${shot.mood} mood`);
  if (shot.motion && (shot.kind === 'clip' || shot.kind === 'videoShot')) {
    parts.push(`camera motion: ${shot.motion}`);
  }
  if (parts.length === 0) return '';
  return parts.join(', ').replace(/\s+/g, ' ').trim();
}

export function inferAspectLabel(width: number, height: number): string {
  const ratio = width / Math.max(1, height);
  if (Math.abs(ratio - 16 / 9) < 0.08) return '16:9';
  if (Math.abs(ratio - 9 / 16) < 0.08) return '9:16';
  if (Math.abs(ratio - 4 / 5) < 0.06) return '4:5';
  if (Math.abs(ratio - 3 / 4) < 0.06) return '3:4';
  if (Math.abs(ratio - 4 / 3) < 0.06) return '4:3';
  if (Math.abs(ratio - 3 / 2) < 0.06) return '3:2';
  if (Math.abs(ratio - 1) < 0.05) return '1:1';
  if (Math.abs(ratio - 21 / 9) < 0.12) return '21:9';
  return `${width}:${height}`;
}

export function extractMediaShots(program: PrismProgram): MediaShotSpec[] {
  const shots: MediaShotSpec[] = [];
  let seq = 0;

  const walk = (stmts: Statement[], sceneName?: string) => {
    for (const s of stmts) {
      if (s.kind === 'scene') {
        walk(s.body, s.name);
      } else if (s.kind === 'repeat' || s.kind === 'for' || s.kind === 'group') {
        walk(s.body, sceneName);
      } else if (s.kind === 'if') {
        walk(s.thenBody, sceneName);
        if (s.elseBody) walk(s.elseBody, sceneName);
      } else if (s.kind === 'layer' && MEDIA_LAYER_NAMES.has(s.layerType.toLowerCase())) {
        const lt = s.layerType.toLowerCase();
        const kind: MediaShotSpec['kind'] =
          lt === 'videoshot'
            ? 'videoShot'
            : (lt as MediaShotSpec['kind']);
        const p = s.props;
        const primary = readStaticString(s.primaryArg);
        const looksLikeUrl =
          primary !== undefined &&
          (/^(https?:\/\/|\/|data:|blob:|\.\.?\/)/i.test(primary) ||
            /\.(png|jpe?g|webp|gif|mp4|webm|mov)(\?.*)?$/i.test(primary));

        const src = readStaticString(p.src ?? p.url ?? p.file) ?? (looksLikeUrl ? primary : undefined);
        const name =
          readStaticString(p.name ?? p.title) ??
          (!looksLikeUrl && primary ? primary : undefined) ??
          `Shot ${seq + 1}`;
        const subject = readStaticString(p.subject ?? p.prompt);
        const setting = readStaticString(p.setting ?? p.location ?? p.background);
        const lighting = readStaticString(p.lighting ?? p.light);
        const camera = readStaticString(p.camera);
        const lens = readStaticString(p.lens);
        const mood = readStaticString(p.mood);
        const style = readStaticString(p.style ?? p.quality) ?? (lt === 'portrait' ? 'photorealistic editorial portrait' : undefined);
        const aspect = readStaticString(p.aspect) ?? inferAspectLabel(program.width, program.height);
        const motion = readStaticString(p.motion ?? p.kenBurns);
        const negative = readStaticString(p.negative);

        const compiledPrompt = compileShotPrompt({
          subject,
          setting,
          lighting,
          camera,
          lens,
          mood,
          style,
          motion,
          kind,
        });
        const hash = hashShotSpec(
          JSON.stringify({ kind, src, compiledPrompt, aspect, negative })
        );

        shots.push({
          id: `shot-${seq++}`,
          kind,
          name,
          src,
          subject,
          setting,
          lighting,
          camera,
          lens,
          mood,
          style,
          aspect,
          motion,
          negative,
          compiledPrompt,
          hash,
          scene: sceneName,
          line: s.line,
        });
      }
    }
  };

  walk(program.statements);
  return shots;
}

export function buildShotManifest(program: PrismProgram): ShotManifest {
  return {
    version: '4.0',
    title: program.title,
    mode: program.mode,
    width: program.width,
    height: program.height,
    duration: program.duration,
    fps: program.fps,
    shots: extractMediaShots(program),
  };
}
