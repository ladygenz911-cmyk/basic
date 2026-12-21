import React, { useMemo, useState } from 'react';
import { Search, Play } from 'lucide-react';
import { highlightPrismCode, LANGUAGE_REFERENCE } from '../prism';

interface LanguageViewProps {
  onTrySnippet: (code: string, title: string) => void;
}

export function LanguageView({ onTrySnippet }: LanguageViewProps) {
  const [query, setQuery] = useState('');

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return LANGUAGE_REFERENCE;
    return LANGUAGE_REFERENCE.filter(
      (sec) =>
        sec.title.toLowerCase().includes(q) ||
        sec.description.toLowerCase().includes(q) ||
        sec.items.some(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.signature.toLowerCase().includes(q) ||
            item.note.toLowerCase().includes(q)
        )
    );
  }, [query]);

  return (
    <main className="flex-1 overflow-y-auto bg-[#0E1015]">
      <div className="max-w-5xl mx-auto px-6 py-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pb-8 border-b border-white/[0.08]">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#F8FAFC] text-balance">
              Language Reference
            </h1>
            <p className="mt-2 text-sm text-[#94A3B8] max-w-xl leading-relaxed">
              Prism replaces verbose Canvas and video boilerplate with concise visual declarations. Zero imports, zero semicolons, safe deterministic execution.
            </p>
          </div>

          <div className="relative w-full sm:w-64 shrink-0">
            <label htmlFor="ref-search" className="sr-only">
              Search language reference
            </label>
            <Search
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="ref-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search layers or effects..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#151821] border border-white/[0.1] rounded-lg text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#F5A524]"
            />
          </div>
        </div>

        {sections.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm text-[#94A3B8]">No reference entries match "{query}".</p>
            <button
              type="button"
              onClick={() => setQuery('')}
              className="mt-3 text-xs font-medium text-[#F5A524] hover:underline"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.08]">
            {sections.map((sec, idx) => (
              <section key={sec.id} className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-5">
                  <div>
                    <h2 className="text-xl font-semibold text-[#F8FAFC]">
                      0{idx + 1}. {sec.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-[#94A3B8] leading-relaxed">
                      {sec.description}
                    </p>
                  </div>

                  <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {sec.items.map((item) => (
                      <div key={item.name} className="py-3">
                        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
                          <span className="text-sm font-medium text-[#E2E8F0]">
                            {item.name}
                          </span>
                          <span className="text-xs text-[#64748B]">{item.note}</span>
                        </div>
                        <code className="mt-1.5 block font-mono text-xs text-[#7DD3FC] break-all">
                          {item.signature}
                        </code>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 flex flex-col">
                  <div className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#12151E] flex flex-col flex-1">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.08] bg-[#151821]">
                      <span className="text-xs font-mono text-[#94A3B8]">Example</span>
                      <button
                        type="button"
                        onClick={() => onTrySnippet(sec.example, sec.title)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5A524] hover:text-[#FDE68A] transition-colors whitespace-nowrap shrink-0"
                      >
                        <Play className="w-3 h-3" aria-hidden="true" />
                        Try in Studio
                      </button>
                    </div>
                    <pre
                      className="p-4 text-xs font-mono leading-relaxed text-[#E2E8F0] whitespace-pre-wrap break-words flex-1"
                      dangerouslySetInnerHTML={{ __html: highlightPrismCode(sec.example) }}
                    />
                  </div>
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
