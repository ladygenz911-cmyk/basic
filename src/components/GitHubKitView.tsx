import React, { useMemo, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  buildAiPrompt,
  downloadTextFile,
  LLM_SPEC_MARKDOWN,
  README_MARKDOWN,
} from '../prism';

type KitTab = 'prompt' | 'spec' | 'readme';

export function GitHubKitView() {
  const [tab, setTab] = useState<KitTab>('prompt');
  const [repoUrl, setRepoUrl] = useState('https://github.com/YOUR_USERNAME/prism');
  const [goal, setGoal] = useState(
    'A calm golden-hour ocean horizon with glowing sun rays, drifting clouds, gentle camera push-in, and an animated title reveal'
  );
  const [mode, setMode] = useState<'video' | 'image'>('video');
  const [resolution, setResolution] = useState('1280x720');
  const [durationSec, setDurationSec] = useState(8);
  const [styleNotes, setStyleNotes] = useState('Minimalist cinema palette, subtle grain, smooth easing');
  const [outputFormat, setOutputFormat] = useState<'instant-html' | 'prism'>('instant-html');
  const [includeInlineSpec, setIncludeInlineSpec] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const generatedPrompt = useMemo(
    () =>
      buildAiPrompt({
        repoUrl,
        goal,
        mode,
        resolution,
        durationSec,
        styleNotes,
        includeInlineSpec,
        outputFormat,
      }),
    [repoUrl, goal, mode, resolution, durationSec, styleNotes, includeInlineSpec, outputFormat]
  );

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard ignored
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[#0E1015]">
      <div className="max-w-5xl mx-auto px-6 py-10 space-y-8">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
            GitHub &amp; AI Workflow Kit
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8] max-w-2xl leading-relaxed">
            Push this project to GitHub, then share your repository link (or the generated prompt below) with DeepSeek, ChatGPT, Claude, or Gemini to generate ready-to-render Prism images and videos.
          </p>
        </div>

        {/* 3-step reality-based workflow strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 py-6 border-y border-white/[0.08]">
          {[
            ['Why Chat AIs Reply with Code', 'DeepSeek cannot generate PNG/MP4 binaries inside chat from a GitHub link alone — it can only output text/code.'],
            ['Instant Visual (Zero Setup)', 'Pick "Instant HTML Preview" below. DeepSeek outputs one self-contained HTML file with Play/Pause & Save PNG — open with 1 click, no npm install.'],
            ['Studio & Share Links', 'Or pick "Prism (.prism)", paste into Studio, and export PNG/WebM or a Live Render Link (#prism=...) that auto-plays on open.'],
          ].map(([heading, body]) => (
            <div key={heading}>
              <h2 className="text-sm font-semibold text-[#F8FAFC]">{heading}</h2>
              <p className="mt-1.5 text-xs text-[#94A3B8] leading-relaxed">{body}</p>
            </div>
          ))}
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div
            role="tablist"
            aria-label="GitHub Kit sections"
            className="inline-flex items-center gap-1 p-1 bg-[#151821] border border-white/[0.08] rounded-lg"
          >
            {(
              [
                ['prompt', 'Prompt Builder'],
                ['spec', 'LLM_SPEC.md'],
                ['readme', 'README.md'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === id
                    ? 'bg-[#F5A524] text-[#0E1015]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => downloadTextFile('LLM_SPEC.md', LLM_SPEC_MARKDOWN)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#151821] border border-white/[0.1] rounded-md hover:border-white/[0.22] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              LLM_SPEC.md
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('README.md', README_MARKDOWN)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#CBD5E1] bg-[#151821] border border-white/[0.1] rounded-md hover:border-white/[0.22] transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              README.md
            </button>
          </div>
        </div>

        {tab === 'prompt' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-4">
              <div>
                <label htmlFor="kit-repo" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Your GitHub repository link
                </label>
                <input
                  id="kit-repo"
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-[#151821] border border-white/[0.1] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#F5A524]"
                />
              </div>

              <div>
                <label htmlFor="kit-goal" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  What image or video should the AI create?
                </label>
                <textarea
                  id="kit-goal"
                  rows={4}
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full px-3 py-2 text-xs leading-relaxed bg-[#151821] border border-white/[0.1] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#F5A524]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="kit-mode" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Format
                  </label>
                  <select
                    id="kit-mode"
                    value={mode}
                    onChange={(e) => setMode(e.target.value as 'video' | 'image')}
                    className="w-full px-3 py-2 text-xs bg-[#151821] border border-white/[0.1] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#F5A524]"
                  >
                    <option value="video">Video</option>
                    <option value="image">Image</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="kit-res" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Resolution
                  </label>
                  <select
                    id="kit-res"
                    value={resolution}
                    onChange={(e) => setResolution(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#151821] border border-white/[0.1] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#F5A524]"
                  >
                    <option value="1280x720">1280×720 (16:9)</option>
                    <option value="1920x1080">1920×1080 (HD)</option>
                    <option value="1080x1350">1080×1350 (Poster)</option>
                    <option value="1080x1080">1080×1080 (Square)</option>
                    <option value="1080x1920">1080×1920 (Vertical)</option>
                  </select>
                </div>
              </div>

              {mode === 'video' && (
                <div>
                  <label htmlFor="kit-dur" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                    Duration ({durationSec}s)
                  </label>
                  <input
                    id="kit-dur"
                    type="range"
                    min={2}
                    max={20}
                    value={durationSec}
                    onChange={(e) => setDurationSec(parseInt(e.target.value, 10))}
                    className="w-full accent-[#F5A524]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="kit-style" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  Visual style notes
                </label>
                <input
                  id="kit-style"
                  type="text"
                  value={styleNotes}
                  onChange={(e) => setStyleNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-[#151821] border border-white/[0.1] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#F5A524]"
                />
              </div>

              <div>
                <label htmlFor="kit-output" className="block text-xs font-medium text-[#CBD5E1] mb-1.5">
                  AI output mode
                </label>
                <select
                  id="kit-output"
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value as 'instant-html' | 'prism')}
                  className="w-full px-3 py-2 text-xs bg-[#151821] border border-white/[0.1] rounded-lg text-[#F1F5F9] focus:outline-none focus:border-[#F5A524]"
                >
                  <option value="instant-html">Instant HTML Preview (no Studio needed)</option>
                  <option value="prism">Prism (.prism) for Studio &amp; WebM export</option>
                </select>
              </div>

              {outputFormat === 'prism' && (
                <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={includeInlineSpec}
                    onChange={(e) => setIncludeInlineSpec(e.target.checked)}
                    className="mt-0.5 accent-[#F5A524]"
                  />
                  <span className="text-xs text-[#94A3B8] leading-relaxed">
                    Include full language spec inline (best for AI chats that cannot fetch GitHub links automatically).
                  </span>
                </label>
              )}
            </div>

            <div className="lg:col-span-7 flex flex-col">
              <div className="flex-1 rounded-xl border border-white/[0.08] bg-[#12151E] overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-[#151821]">
                  <span className="text-xs font-medium text-[#CBD5E1]">Ready-to-paste AI prompt</span>
                  <button
                    type="button"
                    onClick={() => copyText('prompt', generatedPrompt)}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md bg-[#F5A524] text-[#0E1015] hover:bg-[#FFB840] transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedKey === 'prompt' ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                    {copiedKey === 'prompt' ? 'Copied' : 'Copy Prompt'}
                  </button>
                </div>
                <pre className="p-4 text-xs font-mono leading-relaxed text-[#CBD5E1] overflow-auto max-h-[460px] whitespace-pre-wrap">
                  {generatedPrompt}
                </pre>
              </div>
            </div>
          </div>
        )}

        {tab === 'spec' && (
          <div className="rounded-xl border border-white/[0.08] bg-[#12151E] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-[#151821]">
              <span className="text-xs font-mono text-[#CBD5E1]">docs/LLM_SPEC.md</span>
              <button
                type="button"
                onClick={() => copyText('spec', LLM_SPEC_MARKDOWN)}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md bg-white/[0.08] text-[#F1F5F9] hover:bg-white/[0.14] transition-colors"
              >
                {copiedKey === 'spec' ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                {copiedKey === 'spec' ? 'Copied' : 'Copy Spec'}
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed text-[#CBD5E1] overflow-auto max-h-[560px] whitespace-pre-wrap">
              {LLM_SPEC_MARKDOWN}
            </pre>
          </div>
        )}

        {tab === 'readme' && (
          <div className="rounded-xl border border-white/[0.08] bg-[#12151E] overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-[#151821]">
              <span className="text-xs font-mono text-[#CBD5E1]">README.md</span>
              <button
                type="button"
                onClick={() => copyText('readme', README_MARKDOWN)}
                className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md bg-white/[0.08] text-[#F1F5F9] hover:bg-white/[0.14] transition-colors"
              >
                {copiedKey === 'readme' ? <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
                {copiedKey === 'readme' ? 'Copied' : 'Copy README'}
              </button>
            </div>
            <pre className="p-5 text-xs font-mono leading-relaxed text-[#CBD5E1] overflow-auto max-h-[560px] whitespace-pre-wrap">
              {README_MARKDOWN}
            </pre>
          </div>
        )}
      </div>
    </main>
  );
}
