import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  downloadImage,
  parsePrism,
  PRISM_EXAMPLES,
  readPrismCodeFromUrl,
  type PrismExample,
} from './prism';
import { PrismEditor } from './components/PrismEditor';
import { PreviewStage } from './components/PreviewStage';
import { SidebarRail, type SavedScript } from './components/SidebarRail';
import { ExamplesView } from './components/ExamplesView';
import { LanguageView } from './components/LanguageView';
import { GitHubKitView } from './components/GitHubKitView';
import { ExportModal } from './components/ExportModal';

type AppView = 'studio' | 'examples' | 'language' | 'github';

const STORAGE_KEY = 'prism_saved_scripts_v1';

const NEW_SCRIPT_TEMPLATE = `video "Untitled Scene" 1280x720 6s 30fps loop

background linear(top -> bottom, #0f172a, #1e293b)
stars count: 80 height: 60% twinkle: 1.2 seed: 7

sun at (50%, 56%) r: 58 color: #ffd166 glow: 0.85
mountains layers: 2 base: 78% height: 150 color: #111827 fog: #f59e0b seed: 4

text "NEW PRISM" at (50%, 36%) size: 64 weight: 700 tracking: 8 color: #f8fafc {
  fade: in 0.3s..1.2s
  moveY: 20 -> 0 over 0.3s..1.2s ease outCubic
}

effect vignette strength: 0.38`;

function loadSavedScripts(): SavedScript[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const defaultExample = PRISM_EXAMPLES[0];

  const urlPayload = useMemo(() => readPrismCodeFromUrl(), []);
  const urlProgram = useMemo(
    () => (urlPayload ? parsePrism(urlPayload.code) : null),
    [urlPayload]
  );

  const [view, setView] = useState<AppView>('studio');
  const [savedScripts, setSavedScripts] = useState<SavedScript[]>(() => loadSavedScripts());
  const [activeId, setActiveId] = useState<string>(() =>
    urlPayload ? `shared-${Date.now()}` : defaultExample.id
  );
  const [scriptName, setScriptName] = useState<string>(() =>
    urlProgram ? urlProgram.title : defaultExample.title
  );
  const [code, setCode] = useState<string>(() =>
    urlPayload ? urlPayload.code : defaultExample.code
  );
  const [currentTime, setCurrentTime] = useState<number>(() => {
    if (urlProgram) {
      return urlProgram.mode === 'video' ? (urlPayload?.autoPlay ? 0 : Math.min(1.5, urlProgram.duration * 0.4)) : 0;
    }
    return defaultExample.thumbnailTime;
  });
  const [isPlaying, setIsPlaying] = useState<boolean>(() =>
    Boolean(urlPayload?.autoPlay && urlProgram?.mode === 'video')
  );
  const [loopEnabled, setLoopEnabled] = useState<boolean>(true);
  const [exportOpen, setExportOpen] = useState<boolean>(false);

  const program = useMemo(() => parsePrism(code), [code]);

  // Keep localStorage synced with saved scripts
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedScripts));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedScripts]);

  // Clamp currentTime if duration shrinks
  useEffect(() => {
    if (currentTime > program.duration) {
      setCurrentTime(Math.max(0, program.duration));
    }
  }, [program.duration, currentTime]);

  const persistCurrentEdit = useCallback(
    (id: string, name: string, nextCode: string, mode: 'image' | 'video') => {
      const isPreset = PRISM_EXAMPLES.some((ex) => ex.id === id);
      if (isPreset) {
        // Fork preset into a saved user script automatically on edit
        const newId = `custom-${Date.now()}`;
        const entry: SavedScript = {
          id: newId,
          name: `${name}`,
          code: nextCode,
          mode,
          updatedAt: Date.now(),
        };
        setSavedScripts((prev) => [entry, ...prev]);
        setActiveId(newId);
        return;
      }
      setSavedScripts((prev) => {
        const exists = prev.some((s) => s.id === id);
        if (!exists) {
          return [{ id, name, code: nextCode, mode, updatedAt: Date.now() }, ...prev];
        }
        return prev.map((s) =>
          s.id === id ? { ...s, name, code: nextCode, mode, updatedAt: Date.now() } : s
        );
      });
    },
    []
  );

  const handleChangeCode = useCallback(
    (next: string) => {
      setCode(next);
      const nextMode = /^\s*image\b/m.test(next) && !/^\s*video\b/m.test(next) ? 'image' : 'video';
      persistCurrentEdit(activeId, scriptName, next, nextMode);
    },
    [activeId, scriptName, persistCurrentEdit]
  );

  const handleRenameScript = useCallback(
    (nextName: string) => {
      setScriptName(nextName);
      if (!PRISM_EXAMPLES.some((ex) => ex.id === activeId)) {
        setSavedScripts((prev) =>
          prev.map((s) => (s.id === activeId ? { ...s, name: nextName, updatedAt: Date.now() } : s))
        );
      }
    },
    [activeId]
  );

  const handleCreateNew = useCallback(() => {
    const newId = `custom-${Date.now()}`;
    const entry: SavedScript = {
      id: newId,
      name: 'Untitled Scene',
      code: NEW_SCRIPT_TEMPLATE,
      mode: 'video',
      updatedAt: Date.now(),
    };
    setSavedScripts((prev) => [entry, ...prev]);
    setActiveId(newId);
    setScriptName(entry.name);
    setCode(entry.code);
    setCurrentTime(1.5);
    setIsPlaying(false);
    setView('studio');
  }, []);

  const handleSelectSaved = useCallback((script: SavedScript) => {
    setActiveId(script.id);
    setScriptName(script.name);
    setCode(script.code);
    setCurrentTime(0);
    setIsPlaying(false);
    setView('studio');
  }, []);

  const handleDeleteSaved = useCallback(
    (id: string) => {
      setSavedScripts((prev) => prev.filter((s) => s.id !== id));
      if (activeId === id) {
        setActiveId(defaultExample.id);
        setScriptName(defaultExample.title);
        setCode(defaultExample.code);
        setCurrentTime(defaultExample.thumbnailTime);
        setIsPlaying(false);
      }
    },
    [activeId, defaultExample]
  );

  const handleOpenExample = useCallback((example: PrismExample) => {
    setActiveId(example.id);
    setScriptName(example.title);
    setCode(example.code);
    setCurrentTime(example.thumbnailTime);
    setIsPlaying(false);
    setView('studio');
  }, []);

  const handleSelectPresetById = useCallback(
    (id: string) => {
      const found = PRISM_EXAMPLES.find((ex) => ex.id === id);
      if (found) handleOpenExample(found);
    },
    [handleOpenExample]
  );

  const handleTrySnippet = useCallback((snippetCode: string, title: string) => {
    const newId = `custom-${Date.now()}`;
    const mode = /^\s*image\b/m.test(snippetCode) ? 'image' : 'video';
    const entry: SavedScript = {
      id: newId,
      name: title,
      code: snippetCode,
      mode,
      updatedAt: Date.now(),
    };
    setSavedScripts((prev) => [entry, ...prev]);
    setActiveId(newId);
    setScriptName(title);
    setCode(snippetCode);
    setCurrentTime(mode === 'video' ? 1.5 : 0);
    setIsPlaying(false);
    setView('studio');
  }, []);

  const handleQuickSavePng = useCallback(() => {
    downloadImage(program, 'png', program.mode === 'video' ? currentTime : 0, 1).catch(() => {
      // Errors handled inside export modal for detailed feedback
    });
  }, [program, currentTime]);

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'studio', label: 'Studio' },
    { id: 'examples', label: 'Examples' },
    { id: 'language', label: 'Language' },
    { id: 'github', label: 'GitHub Kit' },
  ];

  return (
    <div
      className="flex flex-col h-screen w-full overflow-hidden bg-[#0E1015] text-[#F1F5F9]"
      data-view={view}
    >
      {/* Top Bar Contract: exactly 3 zones separated by gap-8 */}
      <header className="h-14 px-3 sm:px-5 flex items-center justify-between gap-3 sm:gap-8 border-b border-white/[0.08] bg-[#12151C] shrink-0">
        {/* Zone 1: Single wordmark */}
        <button
          type="button"
          onClick={() => setView('studio')}
          className="text-lg font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
        >
          Prism
        </button>

        {/* Zone 2: 4 single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar"
        >
          {navItems.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setView(item.id)}
                className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#F5A524]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setExportOpen(true)}
            className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#F5A524] text-[#0E1015] hover:bg-[#FFB840] transition-colors whitespace-nowrap shrink-0"
          >
            Export
          </button>
        </div>
      </header>

      {/* Main Content */}
      {view === 'studio' && (
        <main className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          <SidebarRail
            savedScripts={savedScripts}
            activeId={activeId}
            onSelectSaved={handleSelectSaved}
            onDeleteSaved={handleDeleteSaved}
            onCreateNew={handleCreateNew}
            onSelectPreset={handleSelectPresetById}
          />

          <div className="flex-1 min-h-0 min-w-0 grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 min-h-[420px] lg:h-full lg:min-h-0">
              <PrismEditor
                scriptName={scriptName}
                onRenameScript={handleRenameScript}
                code={code}
                onChangeCode={handleChangeCode}
                onNewScript={handleCreateNew}
                diagnostics={program.diagnostics}
                layerCount={program.layerCount}
                sceneCount={program.scenes.length}
                mode={program.mode}
              />
            </div>
            <div className="lg:col-span-7 min-h-[420px] lg:h-full lg:min-h-0">
              <PreviewStage
                program={program}
                currentTime={currentTime}
                onTimeChange={setCurrentTime}
                isPlaying={isPlaying}
                onTogglePlay={() => setIsPlaying((p) => !p)}
                loopEnabled={loopEnabled}
                onToggleLoop={() => setLoopEnabled((l) => !l)}
                onQuickSavePng={handleQuickSavePng}
              />
            </div>
          </div>
        </main>
      )}

      {view === 'examples' && <ExamplesView onOpenExample={handleOpenExample} />}
      {view === 'language' && <LanguageView onTrySnippet={handleTrySnippet} />}
      {view === 'github' && <GitHubKitView />}

      <ExportModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
        program={program}
        code={code}
        currentTime={program.mode === 'video' ? currentTime : 0}
      />
    </div>
  );
}
