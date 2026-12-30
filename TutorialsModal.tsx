import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { DRAWING_TUTORIALS } from '../lib/templates';

interface TutorialsModalProps {
  onClose: () => void;
  onSelectBrushByName: (brushName: string) => void;
}

export function TutorialsModal({ onClose, onSelectBrushByName }: TutorialsModalProps) {
  const [selectedId, setSelectedId] = useState(DRAWING_TUTORIALS[0].id);
  const current = DRAWING_TUTORIALS.find((t) => t.id === selectedId) ?? DRAWING_TUTORIALS[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-3xl max-h-[82vh] rounded-2xl bg-[#121426] border border-[#272D39] shadow-2xl overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#272C4F]">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#60A5FA]" />
            <h2 className="font-display text-base font-semibold text-[#F4F5FF]">
              Drawing Tutorials
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A4A9CC] hover:text-white hover:bg-[#232833]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#272C4F] overflow-y-auto studio-scroll p-3 space-y-1.5">
            {DRAWING_TUTORIALS.map((tut) => {
              const active = tut.id === selectedId;
              return (
                <button
                  key={tut.id}
                  type="button"
                  onClick={() => setSelectedId(tut.id)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    active ? 'bg-[#2A2156] text-white' : 'text-[#C6CDD8] hover:bg-[#1A1D36]'
                  }`}
                >
                  <div className="text-xs font-semibold">{tut.title}</div>
                  <div className="text-[11px] text-[#A4A9CC] mt-0.5">
                    {tut.level} · {tut.duration}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-7 overflow-y-auto studio-scroll p-5 space-y-4">
            <div>
              <div className="text-xs text-[#A4A9CC]">
                {current.level} · {current.duration}
              </div>
              <h3 className="font-display text-xl font-semibold text-[#F4F5FF] mt-1">
                {current.title}
              </h3>
              <p className="text-sm text-[#A1AAB8] mt-2 leading-relaxed">{current.summary}</p>
            </div>

            <ol className="space-y-2.5">
              {current.steps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 p-3 rounded-lg bg-[#1A1D36] border border-[#272C4F] text-xs text-[#D7DDE8] leading-relaxed"
                >
                  <span className="font-mono text-[#60A5FA] font-semibold shrink-0">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="pt-2 flex items-center justify-between gap-3">
              <span className="text-xs text-[#A4A9CC]">
                Recommended brush: <strong className="text-[#F4F5FF]">{current.recommendedBrush}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  onSelectBrushByName(current.recommendedBrush);
                  onClose();
                }}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
              >
                Select {current.recommendedBrush}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
