import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy, PaintBucket, Pipette, Plus, Trash2 } from 'lucide-react';
import type { GradientConfig, PaletteGroup } from '../types/studio';
import {
  getHarmonies,
  gradientToCss,
  hexToHsv,
  hexToRgb,
  hsvToHex,
  normalizeHex,
  rgbToHex,
} from '../lib/color';

interface ColorPanelProps {
  color: string;
  recentColors: string[];
  palettes: PaletteGroup[];
  onChangeColor: (hex: string, recordHistory?: boolean) => void;
  onPickEyedropper: () => void;
  onSavePalette: (palette: PaletteGroup) => void;
  onDeletePalette: (id: string) => void;
  onApplyGradient: (gradient: GradientConfig) => void;
}

const BASIC_SWATCHES = [
  '#0D0F12',
  '#FFFFFF',
  '#64748B',
  '#EF4444',
  '#F97316',
  '#FACC15',
  '#22C55E',
  '#06B6D4',
  '#3B82F6',
  '#A855F7',
];

function safeCapture(el: Element | null, id: number): void {
  if (!el || typeof el.setPointerCapture !== 'function') return;
  try {
    el.setPointerCapture(id);
  } catch {
    // ignore cancelled/rapid touch pointers
  }
}

function safeRelease(el: Element | null, id: number): void {
  if (!el || typeof el.releasePointerCapture !== 'function') return;
  try {
    el.releasePointerCapture(id);
  } catch {
    // ignore
  }
}

export function ColorPanel({
  color,
  recentColors,
  palettes,
  onChangeColor,
  onPickEyedropper,
  onSavePalette,
  onDeletePalette,
  onApplyGradient,
}: ColorPanelProps) {
  const [hsv, setHsv] = useState(() => hexToHsv(color));
  const [hexDraft, setHexDraft] = useState(color.toUpperCase());
  const [previousColor, setPreviousColor] = useState(color);
  const [copiedHex, setCopiedHex] = useState(false);
  const [tab, setTab] = useState<'color' | 'palettes' | 'advanced'>('color');
  const [newPaletteName, setNewPaletteName] = useState('');
  const [showNewPalette, setShowNewPalette] = useState(false);
  const lastCommittedRef = useRef(color);

  const [gradient, setGradient] = useState<GradientConfig>({
    type: 'linear',
    angle: 135,
    stops: [
      { id: 'stop-1', color: '#214E8C', position: 0 },
      { id: 'stop-2', color: '#D9B166', position: 1 },
    ],
  });

  const wheelRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef<'ring' | 'sv' | null>(null);

  useEffect(() => {
    setHexDraft(color.toUpperCase());
    if (color.toUpperCase() !== lastCommittedRef.current.toUpperCase()) {
      setPreviousColor(lastCommittedRef.current);
      lastCommittedRef.current = color;
    }
    const next = hexToHsv(color);
    setHsv((prev) => ({
      h: next.s === 0 || next.v === 0 ? prev.h : next.h,
      s: next.s,
      v: next.v,
    }));
  }, [color]);

  const drawWheel = useCallback(() => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const outerR = size / 2 - 4;
    const innerR = outerR - 20;

    ctx.clearRect(0, 0, size, size);

    for (let deg = 0; deg < 360; deg += 1) {
      const start = ((deg - 0.7) * Math.PI) / 180;
      const end = ((deg + 0.7) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, outerR, start, end);
      ctx.arc(cx, cy, innerR, end, start, true);
      ctx.closePath();
      ctx.fillStyle = `hsl(${deg}, 100%, 50%)`;
      ctx.fill();
    }

    const sqSize = Math.floor((innerR - 9) * Math.SQRT2);
    const sx = cx - sqSize / 2;
    const sy = cy - sqSize / 2;

    ctx.fillStyle = `hsl(${hsv.h}, 100%, 50%)`;
    ctx.fillRect(sx, sy, sqSize, sqSize);

    const whiteGrad = ctx.createLinearGradient(sx, sy, sx + sqSize, sy);
    whiteGrad.addColorStop(0, '#FFFFFF');
    whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(sx, sy, sqSize, sqSize);

    const blackGrad = ctx.createLinearGradient(sx, sy, sx, sy + sqSize);
    blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
    blackGrad.addColorStop(1, '#000000');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(sx, sy, sqSize, sqSize);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx, sy, sqSize, sqSize);

    // Hue ring indicator
    const hRad = (hsv.h * Math.PI) / 180;
    const ringMid = (outerR + innerR) / 2;
    const hx = cx + Math.cos(hRad) * ringMid;
    const hy = cy + Math.sin(hRad) * ringMid;
    ctx.beginPath();
    ctx.arc(hx, hy, 7.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(hx, hy, 8.2, 0, Math.PI * 2);
    ctx.strokeStyle = '#0D0F12';
    ctx.lineWidth = 1;
    ctx.stroke();

    // SV square indicator
    const vx = sx + (hsv.s / 100) * sqSize;
    const vy = sy + (1 - hsv.v / 100) * sqSize;
    ctx.beginPath();
    ctx.arc(vx, vy, 6.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(vx, vy, 7.4, 0, Math.PI * 2);
    ctx.strokeStyle = '#0D0F12';
    ctx.lineWidth = 1;
    ctx.stroke();
  }, [hsv]);

  useEffect(() => {
    if (tab === 'color') drawWheel();
  }, [drawWheel, tab]);

  const updateFromPointer = (clientX: number, clientY: number, commit = false) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const scale = canvas.width / rect.width;
    const x = (clientX - rect.left) * scale;
    const y = (clientY - rect.top) * scale;
    const size = canvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const innerR = size / 2 - 24;
    const sqSize = Math.floor((innerR - 9) * Math.SQRT2);
    const sx = cx - sqSize / 2;
    const sy = cy - sqSize / 2;

    if (draggingRef.current === 'ring') {
      let deg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
      if (deg < 0) deg += 360;
      const next = { ...hsv, h: Math.round(deg) % 360 };
      setHsv(next);
      onChangeColor(hsvToHex(next), commit);
    } else if (draggingRef.current === 'sv') {
      const s = Math.max(0, Math.min(100, Math.round(((x - sx) / sqSize) * 100)));
      const v = Math.max(0, Math.min(100, Math.round((1 - (y - sy) / sqSize) * 100)));
      const next = { ...hsv, s, v };
      setHsv(next);
      onChangeColor(hsvToHex(next), commit);
    }
  };

  const handleWheelDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = wheelRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const scale = canvas.width / rect.width;
    const x = (e.clientX - rect.left) * scale;
    const y = (e.clientY - rect.top) * scale;
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const dist = Math.hypot(x - cx, y - cy);
    const innerR = canvas.width / 2 - 24;
    const outerR = canvas.width / 2 - 4;
    draggingRef.current = dist >= innerR - 8 && dist <= outerR + 10 ? 'ring' : 'sv';
    safeCapture(canvas, e.pointerId);
    updateFromPointer(e.clientX, e.clientY, false);
  };

  const handleWheelMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY, false);
  };

  const handleWheelUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draggingRef.current) return;
    updateFromPointer(e.clientX, e.clientY, true);
    draggingRef.current = null;
    safeRelease(e.currentTarget, e.pointerId);
  };

  const rgb = hexToRgb(color);
  const harmonies = getHarmonies(color);

  const handleHexCommit = () => {
    const norm = normalizeHex(hexDraft);
    if (norm) onChangeColor(norm, true);
    else setHexDraft(color.toUpperCase());
  };

  const handleCopyHex = async () => {
    try {
      await navigator.clipboard.writeText(color.toUpperCase());
      setCopiedHex(true);
      window.setTimeout(() => setCopiedHex(false), 1200);
    } catch {
      // ignore clipboard errors inside restricted iframes
    }
  };

  const handleAddPalette = () => {
    const name = newPaletteName.trim() || `Palitra ${palettes.length + 1}`;
    onSavePalette({
      id: `pal-${Date.now()}`,
      name,
      colors: [color.toUpperCase(), ...harmonies.analogous.slice(0, 2), ...harmonies.complementary.slice(1)],
      isCustom: true,
    });
    setNewPaletteName('');
    setShowNewPalette(false);
  };

  const handleAddColorToPalette = (pal: PaletteGroup) => {
    if (!pal.isCustom) return;
    const upper = color.toUpperCase();
    if (pal.colors.map((c) => c.toUpperCase()).includes(upper)) return;
    onSavePalette({ ...pal, colors: [...pal.colors, upper] });
  };

  const hueTrack =
    'linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)';
  const satStart = hsvToHex({ h: hsv.h, s: 0, v: hsv.v });
  const satEnd = hsvToHex({ h: hsv.h, s: 100, v: hsv.v });
  const valEnd = hsvToHex({ h: hsv.h, s: hsv.s, v: 100 });

  return (
    <div className="flex flex-col h-full min-h-0 overflow-y-auto studio-scroll p-2.5 space-y-2.5">
      {/* Compact Active Color Row (always visible) */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="flex h-8 w-11 rounded-lg overflow-hidden border border-[#3B4170] shrink-0">
          <button
            type="button"
            onClick={() => onChangeColor(previousColor, true)}
            title={`Əvvəlki: ${previousColor.toUpperCase()}`}
            className="w-1/2 h-full"
            style={{ backgroundColor: previousColor }}
          />
          <div
            title={`Aktiv: ${color.toUpperCase()}`}
            className="w-1/2 h-full"
            style={{ backgroundColor: color }}
          />
        </div>
        <input
          type="text"
          value={hexDraft}
          onChange={(e) => setHexDraft(e.target.value)}
          onBlur={handleHexCommit}
          onKeyDown={(e) => e.key === 'Enter' && handleHexCommit()}
          aria-label="HEX color code"
          className="flex-1 min-w-0 px-2 py-1.5 text-xs font-mono uppercase rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
        />
        <button
          type="button"
          onClick={handleCopyHex}
          title="HEX kopyala"
          className="p-1.5 rounded-lg bg-[#1A1D36] border border-[#272C4F] text-[#C6CDD8] hover:text-white shrink-0"
        >
          {copiedHex ? <Check className="w-3.5 h-3.5 text-[#34D399]" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          onClick={onPickEyedropper}
          title="Kətandan rəng götür (I)"
          className="p-1.5 rounded-lg bg-[#1A1D36] border border-[#272C4F] text-[#C6CDD8] hover:text-white shrink-0"
        >
          <Pipette className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Simple 3-Tab Switch */}
      <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#0F1122] border border-[#272C4F] shrink-0">
        {(
          [
            { id: 'color', label: 'Rəng' },
            { id: 'palettes', label: 'Palitra' },
            { id: 'advanced', label: 'RGB / Grad' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === item.id ? 'bg-[#2A2156] text-white' : 'text-[#A4A9CC] hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Simple View: Wheel + 3 Sliders + Basic 1-tap Colors — fits 1 screen */}
      {tab === 'color' && (
        <div className="space-y-2.5">
          <div className="flex justify-center">
            <canvas
              ref={wheelRef}
              width={200}
              height={200}
              onPointerDown={handleWheelDown}
              onPointerMove={handleWheelMove}
              onPointerUp={handleWheelUp}
              onPointerCancel={handleWheelUp}
              className="w-[172px] h-[172px] max-w-full cursor-crosshair touch-none select-none"
            />
          </div>

          <div className="space-y-2">
            <ColorChannel
              label="Ton"
              value={hsv.h}
              max={360}
              display={`${hsv.h}°`}
              trackBg={hueTrack}
              onChange={(h) => {
                const next = { ...hsv, h };
                setHsv(next);
                onChangeColor(hsvToHex(next), false);
              }}
              onCommit={() => onChangeColor(hsvToHex(hsv), true)}
            />
            <ColorChannel
              label="Doy"
              value={hsv.s}
              max={100}
              display={`${hsv.s}%`}
              trackBg={`linear-gradient(to right, ${satStart}, ${satEnd})`}
              onChange={(s) => {
                const next = { ...hsv, s };
                setHsv(next);
                onChangeColor(hsvToHex(next), false);
              }}
              onCommit={() => onChangeColor(hsvToHex(hsv), true)}
            />
            <ColorChannel
              label="Par"
              value={hsv.v}
              max={100}
              display={`${hsv.v}%`}
              trackBg={`linear-gradient(to right, #000000, ${valEnd})`}
              onChange={(v) => {
                const next = { ...hsv, v };
                setHsv(next);
                onChangeColor(hsvToHex(next), false);
              }}
              onCommit={() => onChangeColor(hsvToHex(hsv), true)}
            />
          </div>

          <div className="pt-2 border-t border-[#272C4F]">
            <div className="text-[10px] text-[#A4A9CC] mb-1.5">Əsas rənglər</div>
            <div className="grid grid-cols-5 gap-1.5">
              {BASIC_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeColor(hex, true)}
                  title={hex}
                  className={`h-7 rounded-md border transition-transform active:scale-95 ${
                    color.toUpperCase() === hex.toUpperCase()
                      ? 'border-white ring-1 ring-[var(--accent)]'
                      : 'border-white/15 hover:border-white/60'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          {recentColors.length > 0 && (
            <div>
              <div className="text-[10px] text-[#A4A9CC] mb-1">Son istifadə</div>
              <div className="grid grid-cols-8 gap-1">
                {recentColors.slice(0, 8).map((hex, i) => (
                  <button
                    key={`${hex}-${i}`}
                    type="button"
                    onClick={() => onChangeColor(hex, true)}
                    title={hex}
                    className="aspect-square rounded border border-white/15 hover:border-white/60"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Palettes & Harmonies Tab */}
      {tab === 'palettes' && (
        <div className="space-y-3">
          <div>
            <div className="text-[10px] text-[#A4A9CC] mb-1.5">Uyğun rənglər</div>
            <div className="flex items-center gap-1">
              {[...harmonies.analogous, harmonies.complementary[1]].map((hex, i) => (
                <button
                  key={`${hex}-${i}`}
                  type="button"
                  onClick={() => onChangeColor(hex, true)}
                  title={hex}
                  className="flex-1 h-7 rounded border border-white/10 hover:border-white/60"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-[#272C4F]">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#C6CDD8]">Palitralar</span>
              <button
                type="button"
                onClick={() => setShowNewPalette((s) => !s)}
                className="inline-flex items-center gap-1 text-[11px] text-[#60A5FA] hover:text-[#93C5FD]"
              >
                <Plus className="w-3 h-3" />
                Yeni
              </button>
            </div>

            {showNewPalette && (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newPaletteName}
                  onChange={(e) => setNewPaletteName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddPalette()}
                  placeholder="Palitra adı"
                  className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={handleAddPalette}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-[var(--accent)] text-white"
                >
                  Əlavə
                </button>
              </div>
            )}

            <div className="space-y-2 pb-1">
              {palettes.map((pal) => (
                <div key={pal.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#A1AAB8] truncate">{pal.name}</span>
                    {pal.isCustom && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAddColorToPalette(pal)}
                          title="Aktiv rəngi əlavə et"
                          className="text-[#A4A9CC] hover:text-white"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeletePalette(pal.id)}
                          title="Palitranı sil"
                          className="text-[#A4A9CC] hover:text-[#F87171]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {pal.colors.map((hex, idx) => (
                      <button
                        key={`${pal.id}-${hex}-${idx}`}
                        type="button"
                        onClick={() => onChangeColor(hex, true)}
                        title={hex}
                        className="w-6 h-6 rounded border border-white/15 hover:border-white/60"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RGB + Gradient Tab */}
      {tab === 'advanced' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="text-[10px] text-[#A4A9CC]">RGB dəyərləri</div>
            <ColorChannel
              label="R"
              value={rgb.r}
              max={255}
              display={String(rgb.r)}
              trackBg={`linear-gradient(to right, rgb(0,${rgb.g},${rgb.b}), rgb(255,${rgb.g},${rgb.b}))`}
              onChange={(r) => onChangeColor(rgbToHex({ ...rgb, r }), false)}
              onCommit={() => onChangeColor(color, true)}
            />
            <ColorChannel
              label="G"
              value={rgb.g}
              max={255}
              display={String(rgb.g)}
              trackBg={`linear-gradient(to right, rgb(${rgb.r},0,${rgb.b}), rgb(${rgb.r},255,${rgb.b}))`}
              onChange={(g) => onChangeColor(rgbToHex({ ...rgb, g }), false)}
              onCommit={() => onChangeColor(color, true)}
            />
            <ColorChannel
              label="B"
              value={rgb.b}
              max={255}
              display={String(rgb.b)}
              trackBg={`linear-gradient(to right, rgb(${rgb.r},${rgb.g},0), rgb(${rgb.r},${rgb.g},255))`}
              onChange={(b) => onChangeColor(rgbToHex({ ...rgb, b }), false)}
              onCommit={() => onChangeColor(color, true)}
            />
          </div>

          <div className="pt-2 border-t border-[#272C4F] space-y-2">
            <div className="text-[10px] text-[#A4A9CC]">Qradiyent doldurma</div>
            <div
              className="h-9 rounded-lg border border-[#3B4170]"
              style={{ background: gradientToCss(gradient) }}
            />
            <div className="flex items-center gap-2">
              <select
                value={gradient.type}
                onChange={(e) =>
                  setGradient((g) => ({ ...g, type: e.target.value as 'linear' | 'radial' }))
                }
                className="px-2 py-1 text-[11px] rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF]"
              >
                <option value="linear">Xətti</option>
                <option value="radial">Dairəvi</option>
              </select>
              {gradient.type === 'linear' && (
                <div className="flex-1 flex items-center gap-1.5">
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={gradient.angle}
                    onChange={(e) => setGradient((g) => ({ ...g, angle: Number(e.target.value) }))}
                    className="studio-slider flex-1"
                  />
                  <span className="text-[10px] font-mono text-[#C6CDD8] w-8 text-right tabular-nums">
                    {gradient.angle}°
                  </span>
                </div>
              )}
            </div>
            <div className="space-y-1.5">
              {gradient.stops.map((stop, idx) => (
                <div key={stop.id} className="flex items-center gap-2">
                  <input
                    type="color"
                    value={stop.color}
                    onChange={(e) =>
                      setGradient((g) => ({
                        ...g,
                        stops: g.stops.map((s) =>
                          s.id === stop.id ? { ...s, color: e.target.value } : s
                        ),
                      }))
                    }
                    className="w-7 h-7 rounded border border-[#3B4170] bg-transparent cursor-pointer shrink-0"
                  />
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(stop.position * 100)}
                    onChange={(e) =>
                      setGradient((g) => ({
                        ...g,
                        stops: g.stops.map((s) =>
                          s.id === stop.id ? { ...s, position: Number(e.target.value) / 100 } : s
                        ),
                      }))
                    }
                    className="studio-slider flex-1"
                  />
                  {gradient.stops.length > 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setGradient((g) => ({
                          ...g,
                          stops: g.stops.filter((s) => s.id !== stop.id),
                        }))
                      }
                      className="p-1 text-[#A4A9CC] hover:text-[#F87171]"
                      title={`Nöqtə ${idx + 1} sil`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setGradient((g) => ({
                    ...g,
                    stops: [
                      ...g.stops,
                      { id: `stop-${Date.now()}`, color, position: 0.5 },
                    ],
                  }))
                }
                className="px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#272C4F] text-[#C6CDD8] hover:text-white"
              >
                + Nöqtə
              </button>
              <button
                type="button"
                onClick={() => onApplyGradient(gradient)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
              >
                <PaintBucket className="w-3.5 h-3.5" />
                Qatı doldur
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ColorChannel({
  label,
  value,
  max,
  display,
  trackBg,
  onChange,
  onCommit,
}: {
  label: string;
  value: number;
  max: number;
  display: string;
  trackBg: string;
  onChange: (v: number) => void;
  onCommit: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] font-mono text-[#A4A9CC] w-6 shrink-0">{label}</span>
      <input
        type="range"
        min={0}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onTouchEnd={onCommit}
        className="studio-slider flex-1 rounded-full"
        style={{ background: trackBg, height: 8 }}
      />
      <span className="text-[10px] font-mono text-[#E2E8F0] w-9 text-right tabular-nums shrink-0">
        {display}
      </span>
    </div>
  );
}
