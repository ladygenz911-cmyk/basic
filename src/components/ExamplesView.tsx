import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { parsePrism, PRISM_EXAMPLES, renderPrism, sharedMediaRegistry, type PrismExample } from '../prism';

interface ExamplesViewProps {
  onOpenExample: (example: PrismExample) => void;
}

function ExampleThumbnail({ example }: { example: PrismExample }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mediaVersion, setMediaVersion] = useState(0);

  useEffect(() => {
    return sharedMediaRegistry.subscribe(() => {
      setMediaVersion((v) => v + 1);
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const program = parsePrism(example.code);
    const thumbW = 640;
    const thumbH = Math.round((example.height / Math.max(1, example.width)) * thumbW);
    renderPrism(canvas, program, {
      time: example.thumbnailTime,
      width: thumbW,
      height: thumbH,
      mediaRegistry: sharedMediaRegistry,
    });
  }, [example, mediaVersion]);

  return (
    <div className="relative aspect-[16/10] w-full bg-[#090B10] overflow-hidden border-b border-white/[0.08] flex items-center justify-center">
      <canvas
        ref={canvasRef}
        className="max-w-full max-h-full w-auto h-auto transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}

export function ExamplesView({ onOpenExample }: ExamplesViewProps) {
  const [filter, setFilter] = useState<'all' | 'video' | 'image'>('all');

  const filtered = useMemo(() => {
    if (filter === 'all') return PRISM_EXAMPLES;
    return PRISM_EXAMPLES.filter((ex) => ex.mode === filter);
  }, [filter]);

  return (
    <main className="flex-1 overflow-y-auto bg-[#0E1015]">
      <div className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-9">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
              Examples Gallery
            </h1>
            <p className="mt-2 text-sm text-[#94A3B8] max-w-xl leading-relaxed">
              Every preview below is compiled and rendered live by the Prism engine. Open any preset to inspect or remix its source code.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter examples by media type"
            className="inline-flex items-center gap-1 p-1 bg-[#151821] border border-white/[0.08] rounded-lg self-start"
          >
            {(['all', 'video', 'image'] as const).map((tab) => {
              const active = filter === tab;
              const label = tab === 'all' ? 'All' : tab === 'video' ? 'Video' : 'Image';
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#F5A524] text-[#0E1015]'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((ex) => (
            <button
              key={ex.id}
              type="button"
              onClick={() => onOpenExample(ex)}
              className="group text-left bg-[#141720] border border-white/[0.08] rounded-xl overflow-hidden hover:border-[#F5A524]/50 transition-colors flex flex-col"
            >
              <ExampleThumbnail example={ex} />
              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-semibold text-[#F8FAFC] group-hover:text-[#FDE68A] transition-colors">
                    {ex.title}
                  </h2>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#64748B] group-hover:text-[#F5A524] shrink-0 mt-0.5 transition-colors"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 text-xs text-[#94A3B8] leading-relaxed flex-1">
                  {ex.subtitle}
                </p>
                <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center gap-2 text-xs font-mono text-[#64748B] tabular-nums">
                  <span>{ex.mode === 'video' ? 'Video' : 'Image'}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ex.width}×{ex.height}
                  </span>
                  {ex.mode === 'video' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{ex.duration}s</span>
                    </>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
