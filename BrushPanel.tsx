import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  Download,
  Eraser,
  Plus,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BLEND_MODE_OPTIONS,
  type BlendMode,
  type BrushCategory,
  type BrushPreset,
  type BrushSettings,
  type BrushTexture,
} from '../types/studio';
import { BUILT_IN_BRUSHES, drawBrushPreview, renderBrushDab } from '../lib/brushes';

interface BrushPanelProps {
  brush: BrushSettings;
  customBrushes: BrushPreset[];
  onChangeBrush: (next: Partial<BrushSettings>) => void;
  onSelectPreset: (preset: BrushPreset) => void;
  onSaveCustomBrush: (preset: BrushPreset) => void;
  onDeleteCustomBrush: (id: string) => void;
}

const CATEGORIES: Array<'All' | BrushCategory> = [
  'All',
  'Pencil',
  'Pen',
  'Paint',
  'Special',
  'Custom',
];

const CATEGORY_LABELS: Record<'All' | BrushCategory, string> = {
  All: 'Hamısı',
  Pencil: 'Qələm',
  Pen: 'Mürəkkəb',
  Paint: 'Boya',
  Special: 'Xüsusi',
  Custom: 'Fərdi',
};

const TEXTURE_OPTIONS: Array<{ value: BrushTexture; label: string }> = [
  { value: 'smooth', label: 'Smooth' },
  { value: 'grain', label: 'Graphite Grain' },
  { value: 'paper', label: 'Cold Press Paper' },
  { value: 'canvas', label: 'Canvas Weave' },
  { value: 'charcoal', label: 'Charcoal Tooth' },
  { value: 'crosshatch', label: 'Crosshatch' },
  { value: 'stipple', label: 'Stipple' },
  { value: 'bristle', label: 'Bristle' },
  { value: 'watercolor', label: 'Watercolor Bloom' },
  { value: 'spray', label: 'Spray Noise' },
  { value: 'soft', label: 'Soft Mist' },
  { value: 'pixel', label: 'Pixel Grid' },
];

export function BrushPanel({
  brush,
  customBrushes,
  onChangeBrush,
  onSelectPreset,
  onSaveCustomBrush,
  onDeleteCustomBrush,
}: BrushPanelProps) {
  const [panelView, setPanelView] = useState<'library' | 'settings'>('library');
  const [category, setCategory] = useState<'All' | BrushCategory>('All');
  const [query, setQuery] = useState('');
  const [showSaveForm, setShowSaveForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [isScratchActive, setIsScratchActive] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);

  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const scratchStateRef = useRef<{
    drawing: boolean;
    x: number;
    y: number;
    seed: number;
    carry: HTMLCanvasElement | null;
  }>({ drawing: false, x: 0, y: 0, seed: 1, carry: null });

  const allBrushes = useMemo(
    () => [...BUILT_IN_BRUSHES, ...customBrushes],
    [customBrushes]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allBrushes.filter((b) => {
      if (category === 'Custom' && !b.isCustom) return false;
      if (category !== 'All' && category !== 'Custom' && b.category !== category) return false;
      if (q) {
        const catAz = CATEGORY_LABELS[b.category] ?? '';
        const hay = `${b.name} ${b.category} ${catAz} ${b.texture} ${b.description ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allBrushes, category, query]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: allBrushes.length, Custom: customBrushes.length };
    for (const b of allBrushes) {
      if (!b.isCustom) map[b.category] = (map[b.category] || 0) + 1;
    }
    return map;
  }, [allBrushes, customBrushes.length]);

  const renderAutoPreview = () => {
    if (!previewRef.current) return;
    // Choose a high-contrast ink tint on the dark pad if the user picked pure black
    const previewColor =
      isVeryDarkColor(brush.color) && brush.engine !== 'blur' && brush.engine !== 'smudge'
        ? '#E2E8F0'
        : brush.color;
    drawBrushPreview(previewRef.current, { ...brush, color: previewColor });
  };

  useEffect(() => {
    if (!isScratchActive) {
      renderAutoPreview();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [brush, isScratchActive]);

  const handlePadPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!isScratchActive) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (brush.engine === 'blur' || brush.engine === 'smudge') {
        const g = ctx.createLinearGradient(0, 0, canvas.width, 0);
        g.addColorStop(0, '#1E293B');
        g.addColorStop(0.3, '#3B82F6');
        g.addColorStop(0.6, '#F59E0B');
        g.addColorStop(0.9, '#EC4899');
        ctx.fillStyle = g;
        ctx.fillRect(8, 12, canvas.width - 16, canvas.height - 24);
      }
      setIsScratchActive(true);
    }

    let carry: HTMLCanvasElement | null = null;
    const previewSize = Math.max(2, Math.min(34, brush.size * 0.72));
    if (brush.engine === 'smudge') {
      const b = Math.max(8, Math.ceil(previewSize));
      carry = document.createElement('canvas');
      carry.width = b;
      carry.height = b;
      carry.getContext('2d')?.drawImage(canvas, x - b / 2, y - b / 2, b, b, 0, 0, b, b);
    }

    scratchStateRef.current = { drawing: true, x, y, seed: scratchStateRef.current.seed + 1, carry };
    const testColor = isVeryDarkColor(brush.color) ? '#F1F3F5' : brush.color;
    renderBrushDab({
      ctx,
      x,
      y,
      prevX: x,
      prevY: y,
      pressure: e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.78,
      tilt: e.pointerType === 'pen' ? Math.min(1, Math.hypot(e.tiltX || 0, e.tiltY || 0) / 70) : 0,
      brush: { ...brush, size: previewSize, color: testColor },
      isEraser: false,
      seed: scratchStateRef.current.seed,
      smudgeBuffer: carry,
    });
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePadPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = scratchStateRef.current;
    if (!st.drawing || !previewRef.current) return;
    const canvas = previewRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const ny = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const dist = Math.hypot(nx - st.x, ny - st.y);
    const previewSize = Math.max(2, Math.min(34, brush.size * 0.72));
    const step = Math.max(1, previewSize * Math.max(0.04, brush.spacing));
    const steps = Math.max(1, Math.floor(dist / step));
    const testColor = isVeryDarkColor(brush.color) ? '#F1F3F5' : brush.color;
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.78;
    const angle = Math.atan2(ny - st.y, nx - st.x);

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = st.x + (nx - st.x) * t;
      const py = st.y + (ny - st.y) * t;
      renderBrushDab({
        ctx,
        x: px,
        y: py,
        prevX: st.x,
        prevY: st.y,
        pressure,
        tilt: e.pointerType === 'pen' ? Math.min(1, Math.hypot(e.tiltX || 0, e.tiltY || 0) / 70) : 0,
        brush: { ...brush, size: previewSize, color: testColor },
        isEraser: false,
        seed: st.seed++,
        smudgeBuffer: st.carry,
        strokeAngle: angle,
      });
    }
    st.x = nx;
    st.y = ny;
  };

  const handlePadPointerUp = () => {
    scratchStateRef.current.drawing = false;
    scratchStateRef.current.carry = null;
  };

  const handleCreateCustom = () => {
    const name = customName.trim() || `${brush.name} Copy`;
    const newPreset: BrushPreset = {
      id: `custom-${Date.now()}`,
      name,
      category: 'Custom',
      engine: brush.engine,
      size: brush.size,
      opacity: brush.opacity,
      hardness: brush.hardness,
      spacing: brush.spacing,
      stabilization: brush.stabilization,
      smoothing: brush.smoothing ?? 0.35,
      pressureSensitivity: brush.pressureSensitivity,
      pressureAmount: brush.pressureAmount ?? 0.75,
      tiltSensitivity: brush.tiltSensitivity ?? false,
      texture: brush.texture,
      textureStrength: brush.textureStrength ?? 0.5,
      textureScale: brush.textureScale ?? 1,
      blendMode: brush.blendMode,
      angle: brush.angle ?? 0,
      followStroke: brush.followStroke ?? false,
      scatter: brush.scatter ?? 0,
      smudgeStrength: brush.smudgeStrength ?? 0.65,
      description: brush.description || `Custom preset based on ${brush.name}.`,
      isCustom: true,
    };
    onSaveCustomBrush(newPreset);
    onSelectPreset(newPreset);
    setCustomName('');
    setShowSaveForm(false);
    setCategory('Custom');
    setPanelView('library');
  };

  const handleDuplicatePreset = (source: BrushPreset) => {
    const dup: BrushPreset = {
      ...source,
      id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: `${source.name} Copy`,
      category: 'Custom',
      isCustom: true,
      description: source.description || `Duplicate of ${source.name}.`,
    };
    onSaveCustomBrush(dup);
    onSelectPreset(dup);
    setCategory('Custom');
    setIsScratchActive(false);
  };

  const handleExportActive = () => {
    const exportPayload: BrushPreset = {
      id: brush.id,
      name: brush.name,
      category: brush.isCustom ? 'Custom' : brush.category,
      engine: brush.engine,
      size: brush.size,
      opacity: brush.opacity,
      hardness: brush.hardness,
      spacing: brush.spacing,
      stabilization: brush.stabilization,
      smoothing: brush.smoothing ?? 0.35,
      pressureSensitivity: brush.pressureSensitivity,
      pressureAmount: brush.pressureAmount ?? 0.75,
      tiltSensitivity: brush.tiltSensitivity ?? false,
      texture: brush.texture,
      textureStrength: brush.textureStrength ?? 0.5,
      textureScale: brush.textureScale ?? 1,
      blendMode: brush.blendMode,
      angle: brush.angle ?? 0,
      followStroke: brush.followStroke ?? false,
      scatter: brush.scatter ?? 0,
      smudgeStrength: brush.smudgeStrength ?? 0.65,
      description: brush.description,
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brush.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'brush'}.mosunus-brush.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const items = Array.isArray(parsed) ? parsed : [parsed];
      let importedCount = 0;
      let lastImported: BrushPreset | null = null;
      for (const item of items) {
        if (!item || typeof item !== 'object' || typeof item.name !== 'string' || typeof item.engine !== 'string') {
          continue;
        }
        const safePreset: BrushPreset = {
          id: `custom-${Date.now()}-${importedCount}`,
          name: item.name.slice(0, 60),
          category: 'Custom',
          engine: item.engine,
          size: Math.max(0.5, Math.min(250, Number(item.size) || 12)),
          opacity: Math.max(0.01, Math.min(1, Number(item.opacity) || 0.85)),
          hardness: Math.max(0, Math.min(1, Number(item.hardness ?? 0.5))),
          spacing: Math.max(0.02, Math.min(1.5, Number(item.spacing) || 0.08)),
          stabilization: Math.max(0, Math.min(0.95, Number(item.stabilization ?? 0.2))),
          smoothing: Math.max(0, Math.min(1, Number(item.smoothing ?? 0.35))),
          pressureSensitivity: Boolean(item.pressureSensitivity ?? true),
          pressureAmount: Math.max(0, Math.min(1, Number(item.pressureAmount ?? 0.78))),
          tiltSensitivity: Boolean(item.tiltSensitivity ?? false),
          texture: item.texture || 'smooth',
          textureStrength: Math.max(0, Math.min(1, Number(item.textureStrength ?? 0.4))),
          textureScale: Math.max(0.5, Math.min(3, Number(item.textureScale ?? 1))),
          blendMode: item.blendMode || 'source-over',
          angle: Math.max(0, Math.min(360, Number(item.angle ?? 0))),
          followStroke: Boolean(item.followStroke ?? false),
          scatter: Math.max(0, Math.min(2, Number(item.scatter ?? 0))),
          smudgeStrength: Math.max(0, Math.min(1, Number(item.smudgeStrength ?? 0.65))),
          description: typeof item.description === 'string' ? item.description.slice(0, 180) : 'Imported custom brush.',
          isCustom: true,
        };
        onSaveCustomBrush(safePreset);
        lastImported = safePreset;
        importedCount++;
      }
      if (importedCount > 0 && lastImported) {
        onSelectPreset(lastImported);
        setCategory('Custom');
        setPanelView('library');
        setImportStatus(`${importedCount} fırça əlavə edildi`);
        setTimeout(() => setImportStatus(null), 2600);
      } else {
        setImportStatus('Yanlış fırça faylı');
        setTimeout(() => setImportStatus(null), 2600);
      }
    } catch {
      setImportStatus('Fayl oxunmadı');
      setTimeout(() => setImportStatus(null), 2600);
    }
  };

  const handleResetActive = () => {
    const base = allBrushes.find((b) => b.id === brush.id);
    if (base) onSelectPreset(base);
    setIsScratchActive(false);
  };

  const showScatter =
    brush.engine === 'spray' ||
    brush.engine === 'texture' ||
    brush.engine === 'dry-brush' ||
    brush.engine === 'pencil-4b' ||
    brush.engine === 'pencil-6b' ||
    brush.engine === 'charcoal' ||
    brush.engine === 'crayon' ||
    brush.engine === 'smoke' ||
    brush.engine === 'cloud' ||
    brush.engine === 'fur';

  const showSmudge = brush.engine === 'smudge' || brush.engine === 'blur';

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Live Interactive Preview Pad */}
      <div className="p-3 border-b border-[#272C4F] shrink-0">
        <div className="flex items-start justify-between mb-1.5 gap-2">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#F4F5FF] truncate">{brush.name}</div>
            <div className="text-[10px] text-[#6E7499] truncate tabular-nums">
              {CATEGORY_LABELS[brush.category]} · {brush.size < 10 ? brush.size.toFixed(1) : Math.round(brush.size)}px · {Math.round(brush.opacity * 100)}%
            </div>
            {brush.description && (
              <div className="text-[10px] text-[#94A3B8] truncate mt-0.5" title={brush.description}>
                {brush.description}
              </div>
            )}
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            {isScratchActive && (
              <button
                type="button"
                onClick={() => setIsScratchActive(false)}
                title="Clear test stroke & restore preview curve"
                className="p-1.5 rounded-md text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#232833] transition-colors"
              >
                <Eraser className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => handleDuplicatePreset(brush)}
              title="Duplicate brush"
              className="p-1.5 rounded-md text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#232833] transition-colors"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              title="Import brush (.json)"
              className="p-1.5 rounded-md text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#232833] transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleExportActive}
              title="Export brush (.json)"
              className="p-1.5 rounded-md text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#232833] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetActive}
              title="Reset brush to preset defaults"
              className="p-1.5 rounded-md text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#232833] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setCustomName(`${brush.name} Custom`);
                setShowSaveForm((s) => !s);
              }}
              title="Save as custom brush"
              className={`p-1.5 rounded-md transition-colors ${
                showSaveForm
                  ? 'bg-[#2A2156] text-[#60A5FA]'
                  : 'text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#232833]'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        {importStatus && (
          <div className="mb-1.5 text-[10px] text-[#A78BFA] font-medium truncate">
            {importStatus}
          </div>
        )}

        <div className="relative rounded-lg bg-[#0A0B14] border border-[#272C4F] overflow-hidden group">
          <canvas
            ref={previewRef}
            width={280}
            height={68}
            onPointerDown={handlePadPointerDown}
            onPointerMove={handlePadPointerMove}
            onPointerUp={handlePadPointerUp}
            onPointerCancel={handlePadPointerUp}
            className="w-full h-[68px] block cursor-crosshair touch-none"
          />
          {!isScratchActive && (
            <span className="pointer-events-none absolute right-2 bottom-1 text-[9px] text-[#5D6676] group-hover:text-[#94A3B8] transition-colors">
              Test stroke here
            </span>
          )}
        </div>

        {showSaveForm && (
          <div className="mt-2.5 flex items-center gap-1.5">
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateCustom()}
              placeholder="Custom brush name"
              className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-md bg-[#0A0B14] border border-[#2D3545] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={handleCreateCustom}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white whitespace-nowrap shrink-0"
            >
              <Save className="w-3.5 h-3.5" />
              Save
            </button>
          </div>
        )}

        {/* Always-visible Line / Brush Thickness Quick Bar */}
        <div className="mt-2.5 p-2 rounded-lg bg-[#0F1122] border border-[#272C4F] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium text-[#A4A9CC] uppercase tracking-wider">
              Thickness
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  onChangeBrush({
                    size: Math.max(0.5, Number((brush.size - (brush.size <= 5 ? 0.5 : brush.size <= 20 ? 1 : 4)).toFixed(1))),
                  })
                }
                title="Thinner line"
                className="w-5 h-5 rounded bg-[#1A1D36] hover:bg-[#252C38] text-[#C6CDD8] text-xs font-semibold flex items-center justify-center"
              >
                -
              </button>
              <div className="flex items-center bg-[#0A0B14] border border-[#3B4170] rounded px-1.5 py-0.5">
                <input
                  type="number"
                  min={0.5}
                  max={250}
                  step={0.5}
                  value={brush.size < 10 ? Number(brush.size.toFixed(1)) : Math.round(brush.size)}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (!Number.isNaN(n)) {
                      onChangeBrush({ size: Math.max(0.5, Math.min(250, n)) });
                    }
                  }}
                  className="w-10 bg-transparent text-right font-mono text-[11px] text-[#F4F5FF] focus:outline-none tabular-nums"
                />
                <span className="text-[10px] text-[#6E7499] ml-0.5">px</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onChangeBrush({
                    size: Math.min(250, Number((brush.size + (brush.size < 5 ? 0.5 : brush.size < 20 ? 1 : 4)).toFixed(1))),
                  })
                }
                title="Thicker line"
                className="w-5 h-5 rounded bg-[#1A1D36] hover:bg-[#252C38] text-[#C6CDD8] text-xs font-semibold flex items-center justify-center"
              >
                +
              </button>
            </div>
          </div>
          <input
            type="range"
            min={0.5}
            max={250}
            step={0.5}
            value={brush.size}
            onChange={(e) => onChangeBrush({ size: Number(e.target.value) })}
            className="studio-slider"
          />
          <div className="grid grid-cols-6 gap-1">
            {[1, 2, 4, 8, 16, 32].map((preset) => {
              const active = Math.abs(brush.size - preset) < 0.3;
              const dotSize = Math.min(13, Math.max(2, Math.sqrt(preset) * 2.2));
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeBrush({ size: preset })}
                  title={`${preset}px line thickness`}
                  className={`h-6 rounded flex flex-col items-center justify-center transition-colors border ${
                    active
                      ? 'bg-[#2A2156] border-[var(--accent)] text-white'
                      : 'bg-[#161A22] border-[#272C4F] text-[#94A3B8] hover:bg-[#1E2430]'
                  }`}
                >
                  <span
                    className="rounded-full bg-current block"
                    style={{ width: `${dotSize}px`, height: `${dotSize}px` }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-view switcher */}
        <div className="grid grid-cols-2 gap-1 mt-2.5 p-0.5 rounded-lg bg-[#0F1122] border border-[#272C4F]">
          <button
            type="button"
            onClick={() => setPanelView('library')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium rounded-md transition-colors ${
              panelView === 'library'
                ? 'bg-[#222836] text-[#F4F5FF]'
                : 'text-[#A4A9CC] hover:text-[#F4F5FF]'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            Library ({allBrushes.length})
          </button>
          <button
            type="button"
            onClick={() => setPanelView('settings')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-medium rounded-md transition-colors ${
              panelView === 'settings'
                ? 'bg-[#222836] text-[#F4F5FF]'
                : 'text-[#A4A9CC] hover:text-[#F4F5FF]'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3" />
            Dynamics
          </button>
        </div>
      </div>

      {panelView === 'library' ? (
        <>
          {/* Search + Category Pills */}
          <div className="p-3 pb-2 space-y-2 border-b border-[#272C4F] shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6E7499] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search brushes, texture, style..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] placeholder-[#6E7499] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto studio-scroll pb-0.5">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                    category === cat
                      ? 'bg-[#2A2156] text-[#F4F5FF]'
                      : 'text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#1A1D36]'
                  }`}
                >
                  {CATEGORY_LABELS[cat]}{' '}
                  <span className="text-[10px] opacity-65 tabular-nums">{counts[cat] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Mini-Preview Brush Library */}
          <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-2 space-y-1">
            {filtered.length === 0 ? (
              <p className="text-xs text-[#6E7499] text-center py-8 px-4">
                {category === 'Custom'
                  ? 'No custom brushes saved yet. Tune any brush in Dynamics and click + above to save it.'
                  : 'No matching brushes found.'}
              </p>
            ) : (
              filtered.map((preset) => {
                const active = brush.id === preset.id;
                return (
                  <div
                    key={preset.id}
                    onClick={() => {
                      onSelectPreset(preset);
                      setIsScratchActive(false);
                    }}
                    title={preset.description}
                    className={`group flex items-center gap-2.5 px-2 py-1.5 rounded-lg transition-colors cursor-pointer border ${
                      active
                        ? 'bg-[#1D2D47] border-[var(--accent)]/50 text-[#F4F5FF]'
                        : 'border-transparent text-[#C6CDD8] hover:bg-[#1A1D36]'
                    }`}
                  >
                    <BrushThumbnail preset={preset} active={active} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-medium truncate">{preset.name}</span>
                        <span className="text-[10px] text-[#6E7499] tabular-nums shrink-0">
                          {Math.round(preset.size)}px
                        </span>
                      </div>
                      <div className="text-[10px] text-[#6E7499] truncate">
                        {CATEGORY_LABELS[preset.category]} · {preset.texture}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicatePreset(preset);
                        }}
                        title="Duplicate brush"
                        className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#232833] transition-all"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      {preset.isCustom && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteCustomBrush(preset.id);
                          }}
                          title="Delete custom brush"
                          className="opacity-0 group-hover:opacity-100 p-1 rounded text-[#A4A9CC] hover:text-[#F87171] hover:bg-[#2A2024] transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Complete Brush Settings Panel */
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-3 space-y-3.5">
          {/* Core Stroke */}
          <section className="space-y-2.5">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[#6E7499]">
              Stroke
            </h4>
            <SliderRow
              label="Brush Size"
              value={brush.size}
              min={0.5}
              max={250}
              step={0.5}
              display={`${brush.size < 10 ? brush.size.toFixed(1) : Math.round(brush.size)} px`}
              onChange={(v) => onChangeBrush({ size: v })}
            />
            <SliderRow
              label="Opacity"
              value={Math.round(brush.opacity * 100)}
              min={1}
              max={100}
              step={1}
              display={`${Math.round(brush.opacity * 100)}%`}
              onChange={(v) => onChangeBrush({ opacity: v / 100 })}
            />
            <SliderRow
              label="Hardness"
              value={Math.round(brush.hardness * 100)}
              min={0}
              max={100}
              step={1}
              display={`${Math.round(brush.hardness * 100)}%`}
              onChange={(v) => onChangeBrush({ hardness: v / 100 })}
            />
            <SliderRow
              label="Spacing"
              value={Math.round(brush.spacing * 100)}
              min={3}
              max={150}
              step={1}
              display={`${Math.round(brush.spacing * 100)}%`}
              onChange={(v) => onChangeBrush({ spacing: v / 100 })}
            />
          </section>

          {/* Stabilization & Smoothing */}
          <section className="space-y-2.5 pt-2.5 border-t border-[#272C4F]">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[#6E7499]">
              Stabilizer & Curve
            </h4>
            <SliderRow
              label="Stabilization"
              value={Math.round(brush.stabilization * 100)}
              min={0}
              max={95}
              step={1}
              display={`${Math.round(brush.stabilization * 100)}%`}
              onChange={(v) => onChangeBrush({ stabilization: v / 100 })}
            />
            <SliderRow
              label="Smoothing"
              value={Math.round((brush.smoothing ?? 0.35) * 100)}
              min={0}
              max={100}
              step={1}
              display={`${Math.round((brush.smoothing ?? 0.35) * 100)}%`}
              onChange={(v) => onChangeBrush({ smoothing: v / 100 })}
            />
          </section>

          {/* Rotation & Nib Orientation */}
          <section className="space-y-2.5 pt-2.5 border-t border-[#272C4F]">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[#6E7499]">
              Rotation & Dynamics
            </h4>
            <SliderRow
              label="Rotation"
              value={Math.round(brush.angle ?? 0)}
              min={0}
              max={360}
              step={1}
              display={`${Math.round(brush.angle ?? 0)}°`}
              onChange={(v) => onChangeBrush({ angle: v })}
            />
            <label className="flex items-center justify-between cursor-pointer select-none">
              <span className="text-[11px] text-[#A1AAB8]">Follow stroke direction</span>
              <input
                type="checkbox"
                checked={brush.followStroke ?? false}
                onChange={(e) => onChangeBrush({ followStroke: e.target.checked })}
                className="w-3.5 h-3.5 accent-[#3B82F6] rounded cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer select-none">
              <span className="text-[11px] text-[#A1AAB8]">Pressure sensitivity</span>
              <input
                type="checkbox"
                checked={brush.pressureSensitivity}
                onChange={(e) => onChangeBrush({ pressureSensitivity: e.target.checked })}
                className="w-3.5 h-3.5 accent-[#3B82F6] rounded cursor-pointer"
              />
            </label>
            {brush.pressureSensitivity && (
              <SliderRow
                label="Pressure Response"
                value={Math.round((brush.pressureAmount ?? 0.78) * 100)}
                min={10}
                max={100}
                step={1}
                display={`${Math.round((brush.pressureAmount ?? 0.78) * 100)}%`}
                onChange={(v) => onChangeBrush({ pressureAmount: v / 100 })}
              />
            )}
            <label className="flex items-center justify-between cursor-pointer select-none">
              <span className="text-[11px] text-[#A1AAB8]">Tilt sensitivity (stylus)</span>
              <input
                type="checkbox"
                checked={brush.tiltSensitivity ?? false}
                onChange={(e) => onChangeBrush({ tiltSensitivity: e.target.checked })}
                className="w-3.5 h-3.5 accent-[#3B82F6] rounded cursor-pointer"
              />
            </label>
            {showScatter && (
              <SliderRow
                label="Scatter"
                value={Math.round((brush.scatter ?? 0) * 100)}
                min={0}
                max={200}
                step={5}
                display={`${Math.round((brush.scatter ?? 0) * 100)}%`}
                onChange={(v) => onChangeBrush({ scatter: v / 100 })}
              />
            )}
            {showSmudge && (
              <SliderRow
                label={brush.engine === 'blur' ? 'Blur Strength' : 'Smudge Pull'}
                value={Math.round((brush.smudgeStrength ?? 0.65) * 100)}
                min={5}
                max={100}
                step={1}
                display={`${Math.round((brush.smudgeStrength ?? 0.65) * 100)}%`}
                onChange={(v) => onChangeBrush({ smudgeStrength: v / 100 })}
              />
            )}
          </section>

          {/* Texture Settings */}
          <section className="space-y-2.5 pt-2.5 border-t border-[#272C4F]">
            <h4 className="text-[10px] font-semibold uppercase tracking-wider text-[#6E7499]">
              Texture & Blending
            </h4>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[11px] text-[#A4A9CC] mb-1">Texture</span>
                <select
                  value={brush.texture}
                  onChange={(e) => onChangeBrush({ texture: e.target.value as BrushTexture })}
                  className="w-full px-2 py-1 text-[11px] rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
                >
                  {TEXTURE_OPTIONS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="block text-[11px] text-[#A4A9CC] mb-1">Blend Mode</span>
                <select
                  value={
                    brush.blendMode === ('lighter' as unknown as BlendMode)
                      ? 'screen'
                      : brush.blendMode
                  }
                  onChange={(e) => onChangeBrush({ blendMode: e.target.value as BlendMode })}
                  className="w-full px-2 py-1 text-[11px] rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
                >
                  {BLEND_MODE_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <SliderRow
              label="Texture Strength"
              value={Math.round((brush.textureStrength ?? 0) * 100)}
              min={0}
              max={100}
              step={1}
              display={`${Math.round((brush.textureStrength ?? 0) * 100)}%`}
              onChange={(v) => onChangeBrush({ textureStrength: v / 100 })}
            />
            <SliderRow
              label="Texture Scale"
              value={Math.round((brush.textureScale ?? 1) * 100)}
              min={50}
              max={250}
              step={5}
              display={`${(brush.textureScale ?? 1).toFixed(2)}×`}
              onChange={(v) => onChangeBrush({ textureScale: v / 100 })}
            />
          </section>

          <button
            type="button"
            onClick={() => {
              setCustomName(`${brush.name} Custom`);
              setShowSaveForm(true);
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#2A2156] hover:bg-[#342869] text-[#93C5FD] text-xs font-medium transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Save as Custom Brush
          </button>
        </div>
      )}
    </div>
  );
}

function BrushThumbnail({ preset, active }: { preset: BrushPreset; active: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const strokeColor =
      preset.engine === 'neon'
        ? '#38BDF8'
        : preset.engine === 'glow'
        ? '#FBBF24'
        : preset.engine === 'watercolor'
        ? '#60A5FA'
        : preset.engine === 'crayon'
        ? '#FB7185'
        : preset.engine === 'charcoal'
        ? '#E2E8F0'
        : preset.engine === 'smoke'
        ? '#CBD5E1'
        : preset.engine === 'cloud'
        ? '#E0F2FE'
        : preset.engine === 'fur'
        ? '#F59E0B'
        : active
        ? '#FFFFFF'
        : '#CBD5E1';
    drawBrushPreview(ref.current, { ...preset, color: strokeColor }, true);
  }, [preset, active]);

  return (
    <div className="w-[72px] h-[30px] rounded-md bg-[#0A0B14] border border-[#272C4F] overflow-hidden shrink-0">
      <canvas ref={ref} width={72} height={30} className="w-full h-full block" />
    </div>
  );
}

function isVeryDarkColor(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum < 42;
}

interface SliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}

function SliderRow({ label, value, min, max, step, display, onChange }: SliderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#A1AAB8]">{label}</span>
        <span className="font-mono text-[#E2E8F0] tabular-nums">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="studio-slider"
      />
    </div>
  );
}
