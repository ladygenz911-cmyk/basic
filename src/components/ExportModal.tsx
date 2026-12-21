import React, { useState } from 'react';
import { X, Download, Film, Image as ImageIcon, LayoutGrid, FileCode, Link2, Check, Globe } from 'lucide-react';
import {
  buildLiveRenderUrl,
  canRecordVideo,
  downloadImage,
  downloadSourceFile,
  downloadStandaloneHtml,
  exportStoryboardSheet,
  exportWebMVideo,
  type PrismProgram,
} from '../prism';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  program: PrismProgram;
  code: string;
  currentTime: number;
}

export function ExportModal({ isOpen, onClose, program, code, currentTime }: ExportModalProps) {
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyRenderLink = async () => {
    try {
      const shareUrl = buildLiveRenderUrl(code, { play: program.mode === 'video' });
      await navigator.clipboard.writeText(shareUrl);
      setLinkCopied(true);
      setStatus('Live render link copied — anyone opening it sees the rendered result immediately.');
      setTimeout(() => setLinkCopied(false), 2000);
      setTimeout(() => setStatus(null), 3200);
    } catch {
      setError('Could not copy link to clipboard.');
    }
  };

  const videoSupported = canRecordVideo();

  const runAction = async (label: string, fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    setStatus(label);
    setProgress(null);
    try {
      await fn();
      setStatus('Download started.');
      setTimeout(() => setStatus(null), 2200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
      setStatus(null);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl bg-[#151821] border border-white/[0.12] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div>
            <h2 id="export-dialog-title" className="text-base font-semibold text-[#F8FAFC]">
              Export Render
            </h2>
            <p className="text-xs font-mono text-[#94A3B8] mt-0.5 tabular-nums">
              {program.title} · {program.width}×{program.height}
              {program.mode === 'video' ? ` · ${program.duration.toFixed(1)}s` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            aria-label="Close export dialog"
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors disabled:opacity-50"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          {/* PNG 1x & 2x */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction('Rendering PNG…', () => downloadImage(program, 'png', currentTime, 1))
              }
              className="flex items-center gap-3 p-3.5 rounded-lg bg-[#0E1015] border border-white/[0.08] hover:border-[#F5A524]/60 text-left transition-colors disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4 text-[#F5A524] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-[#F8FAFC]">PNG Image (1×)</div>
                <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                  {program.width}×{program.height}
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction('Rendering 2× PNG…', () => downloadImage(program, 'png', currentTime, 2))
              }
              className="flex items-center gap-3 p-3.5 rounded-lg bg-[#0E1015] border border-white/[0.08] hover:border-[#F5A524]/60 text-left transition-colors disabled:opacity-50"
            >
              <ImageIcon className="w-4 h-4 text-[#F5A524] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-[#F8FAFC]">PNG Retina (2×)</div>
                <div className="text-[11px] text-[#64748B] font-mono tabular-nums">
                  {program.width * 2}×{program.height * 2}
                </div>
              </div>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction('Rendering JPG…', () => downloadImage(program, 'jpeg', currentTime, 1))
              }
              className="flex items-center gap-3 p-3.5 rounded-lg bg-[#0E1015] border border-white/[0.08] hover:border-white/[0.22] text-left transition-colors disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#CBD5E1] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-[#F8FAFC]">JPG Image</div>
                <div className="text-[11px] text-[#64748B]">Compact web file</div>
              </div>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction('Building storyboard…', () => exportStoryboardSheet(program, 6))
              }
              className="flex items-center gap-3 p-3.5 rounded-lg bg-[#0E1015] border border-white/[0.08] hover:border-white/[0.22] text-left transition-colors disabled:opacity-50"
            >
              <LayoutGrid className="w-4 h-4 text-[#CBD5E1] shrink-0" aria-hidden="true" />
              <div>
                <div className="text-xs font-semibold text-[#F8FAFC]">Storyboard PNG</div>
                <div className="text-[11px] text-[#64748B]">6-frame contact sheet</div>
              </div>
            </button>
          </div>

          {/* WebM Video */}
          {program.mode === 'video' && (
            <button
              type="button"
              disabled={busy || !videoSupported}
              onClick={() =>
                runAction('Recording WebM video…', () =>
                  exportWebMVideo(program, (pct) => setProgress(pct))
                )
              }
              className="w-full flex items-center justify-between gap-3 p-4 rounded-lg bg-[#F5A524] text-[#0E1015] hover:bg-[#FFB840] transition-colors disabled:opacity-50"
            >
              <div className="flex items-center gap-3 text-left">
                <Film className="w-4 h-4 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-xs font-semibold">
                    {busy && progress !== null
                      ? `Rendering WebM Video (${progress}%)`
                      : 'Export WebM Video'}
                  </div>
                  <div className="text-[11px] opacity-80 font-mono tabular-nums">
                    {program.duration.toFixed(1)}s · {program.fps} fps · VP9/VP8
                  </div>
                </div>
              </div>
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          )}

          {progress !== null && (
            <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
              <div
                className="h-full bg-[#F5A524] transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {/* Direct Share & Offline HTML */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={handleCopyRenderLink}
              className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-white/[0.1] bg-[#0E1015] text-xs font-medium text-[#F8FAFC] hover:border-[#F5A524]/60 transition-colors disabled:opacity-50"
            >
              {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Link2 className="w-3.5 h-3.5 text-[#F5A524]" aria-hidden="true" />}
              {linkCopied ? 'Link Copied' : 'Copy Live Render Link'}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                runAction('Packaging HTML…', () => downloadStandaloneHtml(program, currentTime, 1))
              }
              className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border border-white/[0.1] bg-[#0E1015] text-xs font-medium text-[#CBD5E1] hover:border-white/[0.25] transition-colors disabled:opacity-50"
            >
              <Globe className="w-3.5 h-3.5 text-[#CBD5E1]" aria-hidden="true" />
              Standalone HTML
            </button>
          </div>

          {/* Download Source */}
          <button
            type="button"
            disabled={busy}
            onClick={() => downloadSourceFile(program.title, code)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-white/[0.08] text-xs font-medium text-[#CBD5E1] hover:bg-white/[0.05] transition-colors disabled:opacity-50"
          >
            <span className="inline-flex items-center gap-2">
              <FileCode className="w-3.5 h-3.5" aria-hidden="true" />
              Download .prism source file
            </span>
            <Download className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
          </button>

          {status && (
            <p className="text-xs text-emerald-400 font-medium pt-1">{status}</p>
          )}
          {error && (
            <p role="alert" className="text-xs text-rose-400 font-medium pt-1">
              {error}
            </p>
          )}
          {!videoSupported && program.mode === 'video' && (
            <p className="text-xs text-[#94A3B8]">
              WebM recording requires MediaRecorder support (Chrome, Edge, or Firefox).
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
