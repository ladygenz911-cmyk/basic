import React from 'react';
import { Trash2, Plus, Film, Image as ImageIcon } from 'lucide-react';
import { PRISM_EXAMPLES } from '../prism';

export interface SavedScript {
  id: string;
  name: string;
  code: string;
  mode: 'image' | 'video';
  updatedAt: number;
}

interface SidebarRailProps {
  savedScripts: SavedScript[];
  activeId: string;
  onSelectSaved: (script: SavedScript) => void;
  onDeleteSaved: (id: string) => void;
  onCreateNew: () => void;
  onSelectPreset: (exampleId: string) => void;
}

export function SidebarRail({
  savedScripts,
  activeId,
  onSelectSaved,
  onDeleteSaved,
  onCreateNew,
  onSelectPreset,
}: SidebarRailProps) {
  return (
    <aside
      aria-label="Scripts and presets"
      className="hidden xl:flex flex-col w-56 shrink-0 bg-[#12151C] border-r border-white/[0.08] h-full overflow-y-auto"
    >
      <div className="p-3.5 border-b border-white/[0.08]">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-semibold text-[#94A3B8]">Saved Scripts</h2>
          <button
            type="button"
            onClick={onCreateNew}
            aria-label="Create new script"
            className="p-1 rounded text-[#94A3B8] hover:text-[#F5A524] hover:bg-white/[0.06] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>

        {savedScripts.length === 0 ? (
          <p className="text-xs text-[#64748B] leading-relaxed">
            Paste code from an AI or edit a preset to save your own scripts.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {savedScripts.map((s) => {
              const isActive = s.id === activeId;
              return (
                <li key={s.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onSelectSaved(s)}
                    className={`flex-1 min-w-0 flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-[#F5A524]/15 text-[#FDE68A] font-medium'
                        : 'text-[#CBD5E1] hover:bg-white/[0.05]'
                    }`}
                  >
                    {s.mode === 'video' ? (
                      <Film className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
                    ) : (
                      <ImageIcon className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
                    )}
                    <span className="truncate">{s.name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteSaved(s.id)}
                    aria-label={`Delete ${s.name}`}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded text-[#64748B] hover:text-rose-400 transition-all shrink-0"
                  >
                    <Trash2 className="w-3 h-3" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="p-3.5 flex-1">
        <h2 className="text-xs font-semibold text-[#94A3B8] mb-2">Presets</h2>
        <ul className="space-y-0.5">
          {PRISM_EXAMPLES.map((ex) => {
            const isActive = ex.id === activeId;
            return (
              <li key={ex.id}>
                <button
                  type="button"
                  onClick={() => onSelectPreset(ex.id)}
                  className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-left text-xs transition-colors ${
                    isActive
                      ? 'bg-[#F5A524]/15 text-[#FDE68A] font-medium'
                      : 'text-[#CBD5E1] hover:bg-white/[0.05]'
                  }`}
                >
                  {ex.mode === 'video' ? (
                    <Film className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="w-3 h-3 shrink-0 opacity-75" aria-hidden="true" />
                  )}
                  <span className="truncate">{ex.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}
