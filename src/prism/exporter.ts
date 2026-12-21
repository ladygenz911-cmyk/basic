import { renderPrism } from './renderer';
import { sharedMediaRegistry, type PrismMediaRegistry } from './media';
import type { PrismProgram } from './types';

function slugify(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'prism-render';
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportImageBlob(
  program: PrismProgram,
  format: 'png' | 'jpeg',
  time = 0,
  scale = 1,
  mediaRegistry: PrismMediaRegistry = sharedMediaRegistry
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  const w = Math.round(program.width * scale);
  const h = Math.round(program.height * scale);
  renderPrism(canvas, program, { time, width: w, height: h, mediaRegistry });

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode image.'));
      },
      format === 'jpeg' ? 'image/jpeg' : 'image/png',
      format === 'jpeg' ? 0.94 : undefined
    );
  });
}

export async function downloadImage(
  program: PrismProgram,
  format: 'png' | 'jpeg',
  time = 0,
  scale = 1,
  mediaRegistry: PrismMediaRegistry = sharedMediaRegistry
): Promise<void> {
  const blob = await exportImageBlob(program, format, time, scale, mediaRegistry);
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  triggerDownload(blob, `${slugify(program.title)}.${ext}`);
}

export function downloadSourceFile(title: string, code: string): void {
  const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
  triggerDownload(blob, `${slugify(title)}.prism`);
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, filename);
}

export async function downloadStandaloneHtml(
  program: PrismProgram,
  time = 0,
  scale = 1,
  mediaRegistry: PrismMediaRegistry = sharedMediaRegistry
): Promise<void> {
  const canvas = document.createElement('canvas');
  const w = Math.round(program.width * scale);
  const h = Math.round(program.height * scale);
  renderPrism(canvas, program, { time, width: w, height: h, mediaRegistry });
  const dataUrl = canvas.toDataURL('image/png');
  const safeTitle = program.title.replace(/[&<>"']/g, (ch) =>
    ch === '&' ? '&amp;' : ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '"' ? '&quot;' : '&#39;'
  );
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${safeTitle} — Prism Render</title>
<style>
  body { margin:0; min-height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:16px; background:#0e1015; color:#f8fafc; font-family:system-ui,-apple-system,sans-serif; padding:24px; box-sizing:border-box; }
  img { max-width:100%; max-height:78vh; border-radius:10px; box-shadow:0 24px 64px rgba(0,0,0,0.55); border:1px solid rgba(255,255,255,0.1); }
  .bar { display:flex; align-items:center; gap:14px; font-size:13px; color:#94a3b8; }
  a { background:#f5a524; color:#0e1015; text-decoration:none; font-weight:600; padding:8px 16px; border-radius:6px; font-size:12px; }
</style>
</head>
<body>
  <img src="${dataUrl}" alt="${safeTitle}" />
  <div class="bar">
    <span>${safeTitle} · ${w}×${h}</span>
    <a href="${dataUrl}" download="${slugify(program.title)}.png">Save PNG</a>
  </div>
</body>
</html>`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerDownload(blob, `${slugify(program.title)}.html`);
}

export async function exportStoryboardSheet(
  program: PrismProgram,
  frames = 6,
  mediaRegistry: PrismMediaRegistry = sharedMediaRegistry
): Promise<void> {
  const cols = 3;
  const rows = Math.ceil(frames / cols);
  const pad = 28;
  const headerH = 64;
  const thumbW = 480;
  const thumbH = Math.round((program.height / Math.max(1, program.width)) * thumbW);

  const sheet = document.createElement('canvas');
  sheet.width = cols * thumbW + (cols + 1) * pad;
  sheet.height = headerH + rows * (thumbH + 34) + (rows + 1) * pad;
  const ctx = sheet.getContext('2d');
  if (!ctx) throw new Error('Canvas context unavailable.');

  ctx.fillStyle = '#0e1015';
  ctx.fillRect(0, 0, sheet.width, sheet.height);

  ctx.fillStyle = '#f1f5f9';
  ctx.font = '600 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(program.title, pad, 42);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 14px "JetBrains Mono", monospace';
  ctx.fillText(`${program.width}×${program.height} · ${program.duration.toFixed(1)}s · ${program.fps} fps`, pad + 260, 42);

  const frameCanvas = document.createElement('canvas');
  for (let i = 0; i < frames; i++) {
    const t = frames === 1 ? 0 : (i / (frames - 1)) * Math.max(0.01, program.duration - 0.05);
    renderPrism(frameCanvas, program, { time: t, width: thumbW, height: thumbH, mediaRegistry });
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = pad + col * (thumbW + pad);
    const y = headerH + pad + row * (thumbH + 34 + pad);

    ctx.drawImage(frameCanvas, x, y);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, thumbW, thumbH);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 13px "JetBrains Mono", monospace';
    ctx.fillText(`Frame ${i + 1} · ${t.toFixed(2)}s`, x, y + thumbH + 22);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    sheet.toBlob((b) => (b ? resolve(b) : reject(new Error('Failed to export storyboard.'))), 'image/png');
  });
  triggerDownload(blob, `${slugify(program.title)}-storyboard.png`);
}

export function canRecordVideo(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof MediaRecorder !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function'
  );
}

export async function exportWebMVideo(
  program: PrismProgram,
  onProgress?: (pct: number) => void,
  mediaRegistry: PrismMediaRegistry = sharedMediaRegistry
): Promise<void> {
  if (!canRecordVideo()) {
    throw new Error('WebM recording is not supported in this browser. Try Chrome, Edge, or Firefox, or export a Storyboard Sheet.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = program.width;
  canvas.height = program.height;

  const fps = Math.min(60, Math.max(12, program.fps));
  const duration = Math.max(0.5, program.duration);
  const totalFrames = Math.ceil(duration * fps);
  const stream = canvas.captureStream(fps);

  const mimeCandidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? '';

  const recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 6_000_000 } : undefined);
  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const finished = new Promise<Blob>((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Video recording encountered an error.'));
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType || 'video/webm' }));
  });

  // Render first frame before starting recorder
  renderPrism(canvas, program, { time: 0, width: program.width, height: program.height, mediaRegistry });
  recorder.start();

  const frameDelayMs = Math.max(16, Math.round(1000 / fps));
  for (let i = 0; i < totalFrames; i++) {
    const t = Math.min(duration, (i / fps));
    renderPrism(canvas, program, { time: t, width: program.width, height: program.height, mediaRegistry });
    onProgress?.(Math.round(((i + 1) / totalFrames) * 100));
    await new Promise((r) => setTimeout(r, frameDelayMs));
  }

  recorder.stop();
  const blob = await finished;
  stream.getTracks().forEach((tr) => tr.stop());
  triggerDownload(blob, `${slugify(program.title)}.webm`);
}
