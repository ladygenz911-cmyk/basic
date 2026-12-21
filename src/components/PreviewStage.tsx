import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Repeat,
  Grid,
  Frame,
  Layers,
  ChevronUp,
  ChevronDown,
  Download,
  Upload,
  Camera,
} from 'lucide-react';
import {
  extractMediaShots,
  inspectLayers,
  renderPrism,
  sharedMediaRegistry,
  type PrismProgram,
} from '../prism';
import { ShotPromptsModal } from './ShotPromptsModal';

interface PreviewStageProps {
  program: PrismProgram;
  currentTime: number;
  onTimeChange: (t: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  loopEnabled: boolean;
  onToggleLoop: () => void;
  onQuickSavePng: () => void;
  onAttachMedia: (file: File) => void;
}

function formatTimecode(sec: number): string {
  const s = Math.max(0, sec);
  const mins = Math.floor(s / 60);
  const rem = s - mins * 60;
  return `${String(mins).padStart(2, '0')}:${rem.toFixed(2).padStart(5, '0')}`;
}

export function PreviewStage({
  program,
  currentTime,
  onTimeChange,
  isPlaying,
  onTogglePlay,
  loopEnabled,
  onToggleLoop,
  onQuickSavePng,
  onAttachMedia,
}: PreviewStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [showSafe, setShowSafe] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [layersOpen, setLayersOpen] = useState(false);
  const [shotsOpen, setShotsOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [mediaVersion, setMediaVersion] = useState(0);

  const timeRef = useRef(currentTime);
  timeRef.current = currentTime;

  const layers = useMemo(() => inspectLayers(program), [program]);
  const mediaShots = useMemo(() => extractMediaShots(program), [program]);
  const isVideo = program.mode === 'video';
  const duration = Math.max(0.2, program.duration);

  // Re-render whenever a real photo/video finishes loading or seeking
  useEffect(() => {
    return sharedMediaRegistry.subscribe(() => {
      setMediaVersion((v) => v + 1);
    });
  }, []);

  // Render whenever program, time, media, or overlays change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderPrism(canvas, program, {
      time: isVideo ? currentTime : 0,
      width: program.width,
      height: program.height,
      showGrid,
      showSafeGuides: showSafe,
      mediaRegistry: sharedMediaRegistry,
    });
  }, [program, currentTime, isVideo, showGrid, showSafe, mediaVersion]);

  // Playback loop (only active in video mode)
  useEffect(() => {
    if (!isPlaying || !isVideo) return;
    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000) * speed;
      last = now;
      let next = timeRef.current + dt;
      if (next >= duration) {
        if (loopEnabled) {
          next = next % duration;
        } else {
          onTimeChange(duration);
          onTogglePlay();
          return;
        }
      }
      timeRef.current = next;
      onTimeChange(next);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isVideo, duration, loopEnabled, speed, onTimeChange, onTogglePlay]);

  const stepFrame = (dir: -1 | 1) => {
    const step = 1 / Math.max(1, program.fps);
    const next = Math.max(0, Math.min(duration, currentTime + dir * step));
    onTimeChange(next);
  };

  return (
    <section
      aria-label="Live render preview"
      className="flex flex-col h-full min-h-[380px] bg-[#0B0D12]"
    >
      {/* Stage toolbar */}
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-white/[0.08] bg-[#151821] shrink-0">
        <div className="flex items-center gap-2 text-xs font-mono text-[#94A3B8] tabular-nums min-w-0 truncate">
          <span className="text-[#E2E8F0] font-medium truncate">{program.title}</span>
          <span aria-hidden="true">·</span>
          <span>
            {program.width}×{program.height}
          </span>
          {isVideo && (
            <>
              <span aria-hidden="true">·</span>
              <span>{duration.toFixed(1)}s</span>
              <span aria-hidden="true">·</span>
              <span>{program.fps} fps</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onAttachMedia(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Add real photo or video"
            title="Attach real photo or video"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Upload className="w-3.5 h-3.5 text-[#F5A524]" aria-hidden="true" />
            <span className="hidden sm:inline">Add Media</span>
          </button>
          {mediaShots.length > 0 && (
            <button
              type="button"
              onClick={() => setShotsOpen(true)}
              aria-label="View shot prompts and manifest"
              title="Shot prompts & JSON manifest"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Camera className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Prompts</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            aria-pressed={showGrid}
            aria-label="Toggle rule of thirds grid"
            title="Rule of thirds grid"
            className={`p-1.5 rounded-md transition-colors ${
              showGrid
                ? 'bg-[#F5A524]/20 text-[#F5A524]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.06]'
            }`}
          >
            <Grid className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowSafe((v) => !v)}
            aria-pressed={showSafe}
            aria-label="Toggle safe area guides"
            title="Safe area guides"
            className={`p-1.5 rounded-md transition-colors ${
              showSafe
                ? 'bg-[#F5A524]/20 text-[#F5A524]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9] hover:bg-white/[0.06]'
            }`}
          >
            <Frame className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onQuickSavePng}
            aria-label="Save current frame as PNG"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Save PNG
          </button>
        </div>
      </div>

      {/* Centered canvas frame with drag-and-drop media support */}
      <div
        className="relative flex-1 min-h-0 flex items-center justify-center p-5 lg:p-7 overflow-hidden"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files?.[0];
          if (file && (file.type.startsWith('image/') || file.type.startsWith('video/'))) {
            onAttachMedia(file);
          }
        }}
      >
        <div
          className="relative max-w-full max-h-full flex items-center justify-center rounded-md overflow-hidden border border-white/[0.1] shadow-2xl"
          style={{ aspectRatio: `${program.width} / ${program.height}` }}
        >
          <canvas
            ref={canvasRef}
            data-testid="prism-canvas"
            data-mode={program.mode}
            data-time={currentTime.toFixed(2)}
            className="block max-w-full max-h-[calc(100vh-230px)] w-auto h-auto"
          />
          {dragging && (
            <div className="absolute inset-0 bg-[#0E1015]/80 border-2 border-dashed border-[#F5A524] flex flex-col items-center justify-center gap-2 text-[#F8FAFC] pointer-events-none">
              <Upload className="w-7 h-7 text-[#F5A524]" aria-hidden="true" />
              <span className="text-sm font-semibold">Drop real photo or video</span>
              <span className="text-xs text-[#94A3B8]">PNG, JPG, WebP, MP4, or WebM</span>
            </div>
          )}
        </div>
      </div>

      {/* Timeline Transport (Video) or clean status footer (Image) */}
      {isVideo ? (
        <div className="border-t border-white/[0.08] bg-[#151821] px-4 py-3 space-y-2.5 shrink-0">
          {/* Scene markers + scrub bar */}
          <div className="space-y-1">
            {program.scenes.length > 0 && (
              <div className="relative h-5 w-full">
                {program.scenes.map((sc) => {
                  const leftPct = (sc.start / duration) * 100;
                  const widthPct = ((sc.end - sc.start) / duration) * 100;
                  const active = currentTime >= sc.start && currentTime <= sc.end;
                  return (
                    <button
                      key={`${sc.name}-${sc.start}`}
                      type="button"
                      onClick={() => onTimeChange(sc.start)}
                      style={{ left: `${leftPct}%`, width: `${Math.max(4, widthPct)}%` }}
                      className={`absolute top-0 bottom-0 px-1.5 text-left text-[11px] truncate rounded border transition-colors ${
                        active
                          ? 'bg-[#F5A524]/20 border-[#F5A524]/60 text-[#FDE68A]'
                          : 'bg-white/[0.04] border-white/[0.08] text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {sc.name}
                    </button>
                  );
                })}
              </div>
            )}

            <label htmlFor="timeline-scrubber" className="sr-only">
              Timeline position in seconds
            </label>
            <input
              id="timeline-scrubber"
              type="range"
              min={0}
              max={duration}
              step={0.01}
              value={Math.min(currentTime, duration)}
              onChange={(e) => onTimeChange(parseFloat(e.target.value))}
              className="w-full h-1.5 accent-[#F5A524] bg-white/10 rounded-full cursor-pointer"
            />
          </div>

          {/* Transport controls */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? 'Pause video' : 'Play video'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#F5A524] text-[#0E1015] hover:bg-[#FFB840] transition-colors whitespace-nowrap shrink-0"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" aria-hidden="true" /> : <Play className="w-3.5 h-3.5" aria-hidden="true" />}
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() => onTimeChange(0)}
                aria-label="Restart video"
                className="p-1.5 rounded-md text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepFrame(-1)}
                aria-label="Previous frame"
                className="p-1.5 rounded-md text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
              >
                <SkipBack className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => stepFrame(1)}
                aria-label="Next frame"
                className="p-1.5 rounded-md text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
              >
                <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onToggleLoop}
                aria-pressed={loopEnabled}
                aria-label="Toggle loop playback"
                className={`p-1.5 rounded-md transition-colors ${
                  loopEnabled
                    ? 'text-[#F5A524] bg-[#F5A524]/15'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06]'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-[#94A3B8]">
              <span data-testid="timecode" className="whitespace-nowrap shrink-0">
                {formatTimecode(currentTime)}
                <span className="hidden sm:inline"> / {formatTimecode(duration)}</span>
              </span>
              <label htmlFor="speed-select" className="sr-only">
                Playback speed
              </label>
              <select
                id="speed-select"
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                className="bg-[#0E1015] border border-white/[0.12] rounded px-1.5 py-0.5 text-xs text-[#E2E8F0] focus:outline-none"
              >
                <option value={0.5}>0.5×</option>
                <option value={1}>1×</option>
                <option value={2}>2×</option>
              </select>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-t border-white/[0.08] bg-[#151821] px-4 py-2.5 flex items-center justify-between text-xs font-mono text-[#94A3B8] shrink-0">
          <span>Static image · {program.width}×{program.height}</span>
          <span>Click Export for PNG 2× or JPG</span>
        </div>
      )}

      {/* Collapsible Layers Inspector */}
      <div className="border-t border-white/[0.08] bg-[#13161E] shrink-0">
        <button
          type="button"
          onClick={() => setLayersOpen((v) => !v)}
          aria-expanded={layersOpen}
          className="w-full flex items-center justify-between px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.03] transition-colors"
        >
          <span className="inline-flex items-center gap-2">
            <Layers className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
            Layers ({layers.length})
          </span>
          {layersOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
          )}
        </button>

        {layersOpen && (
          <div className="max-h-36 overflow-y-auto px-4 pb-2.5 space-y-1 border-t border-white/[0.06]">
            {layers.length === 0 ? (
              <p className="text-xs text-[#64748B] py-2">No layers defined yet.</p>
            ) : (
              layers.map((layer) => (
                <div
                  key={layer.id}
                  className="flex items-center justify-between py-1 text-xs font-mono text-[#CBD5E1]"
                >
                  <span className="truncate">
                    {layer.label}
                    {layer.scene ? (
                      <span className="text-[#64748B] ml-2">· {layer.scene}</span>
                    ) : null}
                  </span>
                  <span className="text-[#64748B] tabular-nums shrink-0 ml-3">
                    Ln {layer.line}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <ShotPromptsModal
        isOpen={shotsOpen}
        onClose={() => setShotsOpen(false)}
        program={program}
      />
    </section>
  );
}
