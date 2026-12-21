import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, FilePlus2, ChevronDown, AlertCircle } from 'lucide-react';
import { highlightPrismCode, type Diagnostic } from '../prism';

const SNIPPETS: Array<{ label: string; code: string }> = [
  {
    label: 'Anime Fighter',
    code: `\nfighter "Azure" at (26%, 62%) pose: dash facing: right color: #0f172a accent: #38bdf8 hair: #f8fafc scarf: true aura: 1.3 trail: 3 scale: 1.18`,
  },
  {
    label: 'Beam Clash + Orb',
    code: `\nbeam from: (24%, 56%) to: (50%, 54%) width: 46 color: #38bdf8 core: #ffffff\nbeam from: (76%, 56%) to: (50%, 54%) width: 46 color: #ef4444 core: #fef08a\nenergyOrb at (50%, 54%) r: 68 color: #a855f7 core: #ffffff glow: 1.6 tendrils: 8`,
  },
  {
    label: 'Domain Expansion',
    code: `\ndomain void color: #050814 accent: #38bdf8 speed: 1.2\nspeedlines at center count: 72 inner: 190 color: #ffffff @ 0.24 speed: 20`,
  },
  {
    label: 'Impact Effects',
    code: `\neffect chromatic amount: 10\neffect invert at: 0.75s duration: 0.08s\neffect impactFlash at: 0.85s duration: 0.14s color: #ffffff`,
  },
  {
    label: 'Sunset Sky + Sun',
    code: `\nsky top: #091124 mid: #1e3557 bottom: #f48c5f sun: (50%, 60%) sunSize: 64 glow: 0.9`,
  },
  {
    label: 'Mountains + Water',
    code: `\nmountains layers: 3 base: 72% height: 190 color: #16223b fog: #f48c5f snow: true seed: 7\nwater y: 74% color: #0c172e shimmer: #ffd166 speed: 1.2`,
  },
  {
    label: 'Particles (Rain)',
    code: `\nparticles rain count: 140 color: #bae6fd @ 0.55 speed: 500 seed: 9`,
  },
  {
    label: 'Particles (Fireflies)',
    code: `\nparticles fireflies count: 28 color: #ffd166 @ 0.8 size: 3.4 speed: 14 seed: 12`,
  },
  {
    label: 'Animated Title Text',
    code: `\ntext "YOUR TITLE" at (50%, 42%) size: 68 weight: 700 tracking: 8 color: #f8fafc {\n  fade: in 0.4s..1.4s\n  moveY: 24 -> 0 over 0.4s..1.4s ease outCubic\n}`,
  },
  {
    label: 'New Scene Block',
    code: `\nscene "Next Scene" 3s..6s transition slideLeft 0.5s {\n  background linear(top -> bottom, #0f172a, #1e293b)\n  text "SCENE TWO" at center size: 64 weight: 700 color: #f5a524\n}`,
  },
  {
    label: 'Bar Chart',
    code: `\nbarChart at center w: 680 h: 320 values: [32, 58, 49, 86] labels: ["Q1", "Q2", "Q3", "Q4"] color: #f5a524 progress: clamp(t / 2, 0, 1)`,
  },
  {
    label: 'Cinematic Effects',
    code: `\neffect vignette strength: 0.42\neffect letterbox ratio: 2.35\neffect grain amount: 0.025`,
  },
];

interface PrismEditorProps {
  scriptName: string;
  onRenameScript: (name: string) => void;
  code: string;
  onChangeCode: (next: string) => void;
  onNewScript: () => void;
  diagnostics: Diagnostic[];
  layerCount: number;
  sceneCount: number;
  mode: 'image' | 'video';
}

export function PrismEditor({
  scriptName,
  onRenameScript,
  code,
  onChangeCode,
  onNewScript,
  diagnostics,
  layerCount,
  sceneCount,
  mode,
}: PrismEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const [snippetsOpen, setSnippetsOpen] = useState(false);

  const lines = useMemo(() => code.split('\n'), [code]);
  const highlightedHtml = useMemo(() => highlightPrismCode(code) + '\n', [code]);
  const errorLines = useMemo(() => {
    const s = new Set<number>();
    diagnostics.forEach((d) => s.add(d.line));
    return s;
  }, [diagnostics]);

  const handleScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      onChangeCode(next);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 2;
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleInsertSnippet = (snippet: string) => {
    const ta = textareaRef.current;
    if (ta) {
      const pos = ta.selectionStart ?? code.length;
      const next = code.slice(0, pos) + snippet + code.slice(pos);
      onChangeCode(next);
      setSnippetsOpen(false);
      requestAnimationFrame(() => {
        ta.focus();
        ta.selectionStart = ta.selectionEnd = pos + snippet.length;
      });
    } else {
      onChangeCode(code + snippet);
      setSnippetsOpen(false);
    }
  };

  const jumpToLine = (lineNum: number) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const allLines = code.split('\n');
    let offset = 0;
    for (let i = 0; i < Math.min(lineNum - 1, allLines.length); i++) {
      offset += allLines[i].length + 1;
    }
    ta.focus();
    ta.setSelectionRange(offset, offset + (allLines[lineNum - 1]?.length ?? 0));
    ta.scrollTop = Math.max(0, (lineNum - 4) * 22);
    handleScroll();
  };

  return (
    <section
      aria-label="Prism code editor"
      className="flex flex-col h-full min-h-[380px] bg-[#13161E] border-r border-white/[0.08]"
    >
      {/* Editor toolbar */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/[0.08] bg-[#151821] shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <label htmlFor="script-title-input" className="sr-only">
            Script name
          </label>
          <input
            id="script-title-input"
            type="text"
            value={scriptName}
            onChange={(e) => onRenameScript(e.target.value)}
            className="bg-transparent text-sm font-medium text-[#F1F5F9] min-w-0 flex-1 truncate rounded px-1.5 py-0.5 hover:bg-white/[0.04] focus:bg-white/[0.06] outline-none"
          />
          <span className="text-xs font-mono text-[#64748B] whitespace-nowrap shrink-0">
            .prism
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 relative">
          <button
            type="button"
            onClick={() => setSnippetsOpen((v) => !v)}
            aria-expanded={snippetsOpen}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            Insert
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          </button>

          {snippetsOpen && (
            <div
              role="menu"
              aria-label="Insert Prism snippet"
              className="absolute right-0 top-full mt-1.5 w-52 bg-[#1A1E29] border border-white/[0.12] rounded-lg shadow-xl py-1 z-30"
            >
              {SNIPPETS.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  role="menuitem"
                  onClick={() => handleInsertSnippet(s.code)}
                  className="w-full text-left px-3 py-1.5 text-xs text-[#E2E8F0] hover:bg-white/[0.08] transition-colors"
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            aria-label="Copy code"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
            {copied ? 'Copied' : 'Copy'}
          </button>

          <button
            type="button"
            onClick={onNewScript}
            aria-label="New script"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.06] rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            New
          </button>
        </div>
      </div>

      {/* Synchronized code editor */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden bg-[#10131A]">
        {/* Line number gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-11 py-4 pr-3 text-right font-mono text-[12.5px] leading-[22px] text-[#475569] select-none overflow-hidden bg-[#12151D] border-r border-white/[0.06] shrink-0 tabular-nums"
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const isErr = errorLines.has(lineNum);
            return (
              <div
                key={lineNum}
                className={isErr ? 'text-rose-400 font-semibold' : undefined}
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Highlighted overlay + transparent textarea */}
        <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-0 p-4 font-mono text-[13px] leading-[22px] whitespace-pre overflow-hidden text-[#E2E8F0]"
            dangerouslySetInnerHTML={{ __html: highlightedHtml }}
          />
          <textarea
            ref={textareaRef}
            aria-label="Prism source code"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            value={code}
            onChange={(e) => onChangeCode(e.target.value)}
            onScroll={handleScroll}
            onKeyDown={handleKeyDown}
            className="absolute inset-0 w-full h-full m-0 p-4 font-mono text-[13px] leading-[22px] whitespace-pre overflow-auto resize-none bg-transparent text-transparent caret-[#F5A524] selection:bg-[#F5A524]/25 focus:outline-none"
          />
        </div>
      </div>

      {/* Diagnostics panel (quiet single line when clean; actionable list on errors) */}
      {diagnostics.length > 0 ? (
        <div
          role="alert"
          aria-label="Syntax diagnostics"
          className="border-t border-rose-500/30 bg-rose-950/35 px-4 py-2.5 max-h-36 overflow-y-auto shrink-0"
        >
          <div className="space-y-1.5">
            {diagnostics.slice(0, 5).map((d, idx) => (
              <button
                key={`${d.line}-${d.column}-${idx}`}
                type="button"
                onClick={() => jumpToLine(d.line)}
                className="w-full text-left flex items-start gap-2 text-xs hover:bg-white/[0.04] rounded px-1 py-0.5 transition-colors"
              >
                <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="text-rose-200">
                  <span className="font-mono text-rose-300 tabular-nums mr-1.5">
                    Ln {d.line}:{d.column}
                  </span>
                  {d.message}
                  {d.hint ? (
                    <span className="block text-rose-200/70 mt-0.5">{d.hint}</span>
                  ) : null}
                </span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="border-t border-white/[0.08] bg-[#151821] px-4 py-2 flex items-center justify-between gap-4 text-xs text-[#94A3B8] shrink-0 font-mono tabular-nums">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span>Ready</span>
            <span aria-hidden="true">·</span>
            <span>{mode === 'video' ? 'Video' : 'Image'}</span>
            <span aria-hidden="true">·</span>
            <span>{layerCount} layers</span>
            {sceneCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{sceneCount} scenes</span>
              </>
            )}
          </div>
          <span className="text-[#64748B] whitespace-nowrap shrink-0">
            {lines.length} lines
          </span>
        </div>
      )}
    </section>
  );
}
