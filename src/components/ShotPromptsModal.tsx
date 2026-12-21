import React, { useMemo, useState } from 'react';
import { X, Copy, Check, Download, Camera } from 'lucide-react';
import { buildShotManifest, downloadTextFile, extractMediaShots, type PrismProgram } from '../prism';

interface ShotPromptsModalProps {
  isOpen: boolean;
  onClose: () => void;
  program: PrismProgram;
}

export function ShotPromptsModal({ isOpen, onClose, program }: ShotPromptsModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const shots = useMemo(() => extractMediaShots(program), [program]);
  const manifestJson = useMemo(() => JSON.stringify(buildShotManifest(program), null, 2), [program]);

  if (!isOpen) return null;

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard may be restricted in some contexts
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="shot-prompts-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-xl bg-[#151821] border border-white/[0.12] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08] shrink-0">
          <div className="flex items-center gap-2.5">
            <Camera className="w-4 h-4 text-[#F5A524]" aria-hidden="true" />
            <div>
              <h2 id="shot-prompts-title" className="text-base font-semibold text-[#F8FAFC]">
                Shot Prompts & Manifest
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Copy compiled photorealistic prompts for Flux, ComfyUI, Midjourney, Veo, or any image/video generator.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shot prompts dialog"
            className="p-1.5 rounded-md text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-white/[0.06] transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {shots.length === 0 ? (
            <p className="text-sm text-[#94A3B8]">
              No <code className="text-[#FDE68A]">photo</code>, <code className="text-[#FDE68A]">portrait</code>, <code className="text-[#FDE68A]">shot</code>, or <code className="text-[#FDE68A]">clip</code> declarations found in this script.
            </p>
          ) : (
            shots.map((shot) => (
              <div
                key={shot.id}
                className="rounded-lg border border-white/[0.08] bg-[#0E1015] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-mono text-[#F5A524]">
                      <span>{shot.kind}</span>
                      <span aria-hidden="true">·</span>
                      <span>{shot.aspect}</span>
                      {shot.scene ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#94A3B8]">{shot.scene}</span>
                        </>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-semibold text-[#F8FAFC] mt-0.5 truncate">
                      {shot.name}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(shot.id, shot.compiledPrompt || shot.name)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-white/[0.1] text-[#E2E8F0] hover:border-[#F5A524]/60 transition-colors whitespace-nowrap shrink-0"
                  >
                    {copiedId === shot.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy Prompt
                      </>
                    )}
                  </button>
                </div>

                {shot.compiledPrompt ? (
                  <p className="text-xs leading-relaxed text-[#CBD5E1] bg-[#151821] border border-white/[0.06] rounded-md p-3 font-mono">
                    {shot.compiledPrompt}
                  </p>
                ) : (
                  <p className="text-xs text-[#64748B]">
                    Add <code className="text-[#94A3B8]">subject:</code>, <code className="text-[#94A3B8]">setting:</code>, <code className="text-[#94A3B8]">lighting:</code>, and <code className="text-[#94A3B8]">camera:</code> properties to compile a photorealistic prompt.
                  </p>
                )}

                <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                  <span className="truncate">
                    {shot.src ? `Source: ${shot.src}` : 'No local photo/video attached yet'}
                  </span>
                  <span className="shrink-0 ml-3">Ln {shot.line}</span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-3.5 border-t border-white/[0.08] bg-[#12151C] shrink-0">
          <button
            type="button"
            onClick={() => downloadTextFile('prism-shots-manifest.json', manifestJson)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-white/[0.1] text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.05] transition-colors"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Download JSON Manifest
          </button>
          <button
            type="button"
            onClick={() => copyText('manifest', manifestJson)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#F5A524] text-[#0E1015] hover:bg-[#FFB840] transition-colors"
          >
            {copiedId === 'manifest' ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                Manifest Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Manifest JSON
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
