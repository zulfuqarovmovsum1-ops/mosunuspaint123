import { useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { ImageAdjustments } from '../types/studio';
import { applyAdjustmentsToCanvas } from '../lib/imageFilters';

interface AdjustmentsModalProps {
  sourceCanvas: HTMLCanvasElement;
  onClose: () => void;
  onApply: (adjustments: ImageAdjustments) => void;
}

const DEFAULT_ADJ: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  hue: 0,
  saturation: 0,
  blur: 0,
};

export function AdjustmentsModal({ sourceCanvas, onClose, onApply }: AdjustmentsModalProps) {
  const [adj, setAdj] = useState<ImageAdjustments>(DEFAULT_ADJ);
  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const thumbSrcRef = useRef<HTMLCanvasElement | null>(null);

  // Build scaled copy for snappy live preview
  useEffect(() => {
    const maxDim = 480;
    const scale = Math.min(1, maxDim / Math.max(sourceCanvas.width, sourceCanvas.height));
    const sw = Math.max(1, Math.round(sourceCanvas.width * scale));
    const sh = Math.max(1, Math.round(sourceCanvas.height * scale));
    const off = document.createElement('canvas');
    off.width = sw;
    off.height = sh;
    const ctx = off.getContext('2d');
    if (ctx) ctx.drawImage(sourceCanvas, 0, 0, sw, sh);
    thumbSrcRef.current = off;
  }, [sourceCanvas]);

  useEffect(() => {
    if (!previewRef.current || !thumbSrcRef.current) return;
    applyAdjustmentsToCanvas(thumbSrcRef.current, previewRef.current, adj);
  }, [adj]);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl rounded-2xl bg-[#121426] border border-[#272D39] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#272C4F]">
          <h2 className="font-display text-base font-semibold text-[#F4F5FF]">
            Image Adjustments
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#A4A9CC] hover:text-white hover:bg-[#232833]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-5">
          <div className="rounded-xl overflow-hidden border border-[#272C4F] checkerboard flex items-center justify-center min-h-[220px] max-h-[300px]">
            <canvas ref={previewRef} className="max-w-full max-h-[296px] object-contain" />
          </div>

          <div className="space-y-3.5">
            {(
              [
                { key: 'brightness', label: 'Brightness', min: -100, max: 100, unit: '%' },
                { key: 'contrast', label: 'Contrast', min: -100, max: 100, unit: '%' },
                { key: 'hue', label: 'Hue', min: -180, max: 180, unit: '°' },
                { key: 'saturation', label: 'Saturation', min: -100, max: 100, unit: '%' },
                { key: 'blur', label: 'Gaussian Blur', min: 0, max: 20, unit: 'px' },
              ] as const
            ).map((ctrl) => (
              <div key={ctrl.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#A1AAB8]">{ctrl.label}</span>
                  <span className="font-mono text-[#E2E8F0] tabular-nums">
                    {adj[ctrl.key] > 0 && ctrl.min < 0 ? '+' : ''}
                    {adj[ctrl.key]}
                    {ctrl.unit}
                  </span>
                </div>
                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  value={adj[ctrl.key]}
                  onChange={(e) =>
                    setAdj((prev) => ({ ...prev, [ctrl.key]: Number(e.target.value) }))
                  }
                  className="studio-slider"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={() => setAdj(DEFAULT_ADJ)}
              className="inline-flex items-center gap-1.5 text-xs text-[#A4A9CC] hover:text-white pt-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Adjustments
            </button>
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
            type="button"
            onClick={() => onApply(adj)}
            className="px-5 py-2 text-xs font-semibold rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
          >
            Apply to Layer
          </button>
        </div>
      </div>
    </div>
  );
}
