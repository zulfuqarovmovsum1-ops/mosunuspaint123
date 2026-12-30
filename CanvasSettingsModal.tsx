import React, { useState } from 'react';
import { Lock, Unlock, X } from 'lucide-react';
import type { BackgroundType } from '../types/studio';
import { CANVAS_SIZE_PRESETS } from '../lib/templates';

interface CanvasSettingsModalProps {
  width: number;
  height: number;
  backgroundType: BackgroundType;
  backgroundColor: string;
  onClose: () => void;
  onApply: (opts: {
    width: number;
    height: number;
    scaleContent: boolean;
    backgroundType: BackgroundType;
    backgroundColor: string;
  }) => void;
}

export function CanvasSettingsModal({
  width: initialWidth,
  height: initialHeight,
  backgroundType: initialBgType,
  backgroundColor: initialBgColor,
  onClose,
  onApply,
}: CanvasSettingsModalProps) {
  const [width, setWidth] = useState(initialWidth);
  const [height, setHeight] = useState(initialHeight);
  const [aspectLocked, setAspectLocked] = useState(true);
  const [scaleContent, setScaleContent] = useState(true);
  const [backgroundType, setBackgroundType] = useState<BackgroundType>(initialBgType);
  const [backgroundColor, setBackgroundColor] = useState(initialBgColor || '#1E222A');

  const aspect = initialHeight > 0 ? initialWidth / initialHeight : 1;

  const handleWidthChange = (nextW: number) => {
    setWidth(nextW);
    if (aspectLocked && nextW > 0) {
      setHeight(Math.max(64, Math.min(4096, Math.round(nextW / aspect))));
    }
  };

  const handleHeightChange = (nextH: number) => {
    setHeight(nextH);
    if (aspectLocked && nextH > 0) {
      setWidth(Math.max(64, Math.min(4096, Math.round(nextH * aspect))));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = Math.max(64, Math.min(4096, Math.round(width) || initialWidth));
    const h = Math.max(64, Math.min(4096, Math.round(height) || initialHeight));
    const bgHex =
      backgroundType === 'white'
        ? '#FFFFFF'
        : backgroundType === 'dark'
        ? '#15181E'
        : backgroundColor;
    onApply({ width: w, height: h, scaleContent, backgroundType, backgroundColor: bgHex });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl bg-[#121426] border border-[#272D39] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#272C4F]">
          <h2 className="font-display text-base font-semibold text-[#F4F5FF]">
            Canvas Size & Background
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A4A9CC] hover:text-white hover:bg-[#232833]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <span className="block text-xs font-medium text-[#A1AAB8] mb-2">Canvas Presets</span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CANVAS_SIZE_PRESETS.map((preset) => {
                const selected = width === preset.width && height === preset.height;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setAspectLocked(false);
                      setWidth(preset.width);
                      setHeight(preset.height);
                    }}
                    className={`p-2 rounded-lg border text-left transition-colors ${
                      selected
                        ? 'bg-[#1D2A42] border-[var(--accent)] text-white'
                        : 'bg-[#0F1122] border-[#272C4F] text-[#C6CDD8] hover:border-[#3A4354]'
                    }`}
                  >
                    <div className="text-xs font-mono font-medium tabular-nums">{preset.label}</div>
                    <div className="text-[10px] text-[#6E7499]">{preset.note}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-end gap-2.5">
            <label className="flex-1 block">
              <span className="block text-xs font-medium text-[#A1AAB8] mb-1.5">Width (px)</span>
              <input
                type="number"
                min={64}
                max={4096}
                value={width}
                onChange={(e) => handleWidthChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>
            <button
              type="button"
              onClick={() => setAspectLocked((a) => !a)}
              title={aspectLocked ? 'Unlock aspect ratio' : 'Lock aspect ratio'}
              className={`p-2.5 rounded-lg border transition-colors shrink-0 ${
                aspectLocked
                  ? 'bg-[#1D2A42] border-[var(--accent)] text-[#93C5FD]'
                  : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
              }`}
            >
              {aspectLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
            <label className="flex-1 block">
              <span className="block text-xs font-medium text-[#A1AAB8] mb-1.5">Height (px)</span>
              <input
                type="number"
                min={64}
                max={4096}
                value={height}
                onChange={(e) => handleHeightChange(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setScaleContent(true)}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                scaleContent
                  ? 'bg-[#1D2A42] border-[var(--accent)] text-white'
                  : 'bg-[#0F1122] border-[#272C4F] text-[#A1AAB8] hover:text-white'
              }`}
            >
              Scale artwork to fit
            </button>
            <button
              type="button"
              onClick={() => setScaleContent(false)}
              className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                !scaleContent
                  ? 'bg-[#1D2A42] border-[var(--accent)] text-white'
                  : 'bg-[#0F1122] border-[#272C4F] text-[#A1AAB8] hover:text-white'
              }`}
            >
              Crop / pad from center
            </button>
          </div>

          <div>
            <span className="block text-xs font-medium text-[#A1AAB8] mb-2">Background</span>
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { id: 'white', label: 'White', swatch: '#FFFFFF' },
                  { id: 'dark', label: 'Dark', swatch: '#15181E' },
                  { id: 'transparent', label: 'Transparent', swatch: '' },
                  { id: 'custom', label: 'Custom', swatch: backgroundColor },
                ] as const
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBackgroundType(bg.id)}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs transition-colors ${
                    backgroundType === bg.id
                      ? 'bg-[#1D2A42] border-[var(--accent)] text-white'
                      : 'bg-[#0F1122] border-[#272C4F] text-[#C6CDD8] hover:border-[#3A4354]'
                  }`}
                >
                  <span
                    className={`w-4 h-4 rounded border border-white/20 shrink-0 ${
                      bg.id === 'transparent' ? 'checkerboard-sm' : ''
                    }`}
                    style={bg.swatch ? { backgroundColor: bg.swatch } : undefined}
                  />
                  <span className="truncate">{bg.label}</span>
                </button>
              ))}
            </div>
            {backgroundType === 'custom' && (
              <div className="mt-2.5 flex items-center gap-2">
                <input
                  type="color"
                  value={backgroundColor}
                  onChange={(e) => setBackgroundColor(e.target.value)}
                  className="w-8 h-8 rounded border border-[#3B4170] bg-transparent cursor-pointer"
                />
                <span className="text-xs font-mono text-[#C6CDD8] uppercase">{backgroundColor}</span>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#11141A] border-t border-[#272C4F] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium rounded-lg text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 text-xs font-semibold rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
          >
            Apply Changes
          </button>
        </div>
      </form>
    </div>
  );
}
