import React, { useRef, useState } from 'react';
import { FlipHorizontal2, Pipette, Upload, X, ZoomIn, ZoomOut } from 'lucide-react';
import { rgbToHex } from '../lib/color';

interface ReferenceWindowProps {
  imageUrl: string | null;
  onChangeImage: (url: string) => void;
  onPickColor: (hex: string) => void;
  onClose: () => void;
}

export function ReferenceWindow({
  imageUrl,
  onChangeImage,
  onPickColor,
  onClose,
}: ReferenceWindowProps) {
  const [pos, setPos] = useState({ x: 84, y: 98 });
  const [zoom, setZoom] = useState(1);
  const [flipped, setFlipped] = useState(false);
  const [pickMode, setPickMode] = useState(false);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const handleHeaderDown = (e: React.PointerEvent) => {
    dragRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleHeaderMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    setPos({
      x: Math.max(8, Math.min(window.innerWidth - 260, e.clientX - dragRef.current.dx)),
      y: Math.max(48, Math.min(window.innerHeight - 160, e.clientY - dragRef.current.dy)),
    });
  };

  const handleHeaderUp = () => {
    dragRef.current = null;
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onChangeImage(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleImageClick = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!pickMode || !imgRef.current) return;
    const img = imgRef.current;
    const rect = img.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * img.naturalWidth;
    const y = ((e.clientY - rect.top) / rect.height) * img.naturalHeight;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    try {
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(
        Math.max(0, Math.min(img.naturalWidth - 1, Math.floor(flipped ? img.naturalWidth - x : x))),
        Math.max(0, Math.min(img.naturalHeight - 1, Math.floor(y))),
        1,
        1
      ).data;
      onPickColor(rgbToHex({ r: px[0], g: px[1], b: px[2] }));
      setPickMode(false);
    } catch {
      // Cross-origin guard if external URL
    }
  };

  return (
    <div
      style={{ left: pos.x, top: pos.y }}
      className="fixed z-40 w-[264px] rounded-xl bg-[#121426]/95 border border-[#2E3545] shadow-2xl overflow-hidden flex flex-col"
    >
      <div
        onPointerDown={handleHeaderDown}
        onPointerMove={handleHeaderMove}
        onPointerUp={handleHeaderUp}
        className="px-2.5 py-2 bg-[#1A1D36] border-b border-[#272C4F] flex items-center justify-between cursor-move select-none"
      >
        <span className="text-[11px] font-medium text-[#E2E8F0]">Reference</span>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            title="Upload reference image"
            className="p-1 rounded text-[#A4A9CC] hover:text-white"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setPickMode((p) => !p)}
            title="Sample color from reference"
            className={`p-1 rounded ${pickMode ? 'bg-[#2A2156] text-[#93C5FD]' : 'text-[#A4A9CC] hover:text-white'}`}
          >
            <Pipette className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            title="Flip horizontally"
            className="p-1 rounded text-[#A4A9CC] hover:text-white"
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))}
            title="Zoom out"
            className="p-1 rounded text-[#A4A9CC] hover:text-white"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
            title="Zoom in"
            className="p-1 rounded text-[#A4A9CC] hover:text-white"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Close reference window"
            className="p-1 rounded text-[#A4A9CC] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />

      <div className="h-[210px] bg-[#0A0B14] overflow-auto studio-scroll flex items-center justify-center p-2">
        {imageUrl ? (
          <img
            ref={imgRef}
            src={imageUrl}
            alt="Reference study"
            onClick={handleImageClick}
            className={`max-w-none transition-transform duration-150 select-none ${
              pickMode ? 'cursor-crosshair' : 'cursor-default'
            }`}
            style={{
              width: `${Math.round(zoom * 100)}%`,
              transform: flipped ? 'scaleX(-1)' : undefined,
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="px-3 py-2 text-xs rounded-lg bg-[#1A1D36] border border-[#2B3240] text-[#A1AAB8] hover:text-white flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            Load Reference Image
          </button>
        )}
      </div>
    </div>
  );
}
