import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Brush,
  Circle,
  CircleDot,
  Copy,
  Crop,
  Crosshair,
  Diamond,
  Download,
  Droplets,
  Eraser,
  Film,
  FlipHorizontal2,
  FlipVertical2,
  Grid,
  Hand,
  Heart,
  Hexagon,
  Home,
  ImagePlus,
  Lasso,
  Layers,
  Maximize2,
  MessageCircle,
  Minimize2,
  Minus,
  Move,
  MoveUpRight,
  PaintBucket,
  Palette,
  PanelLeft,
  PanelRight,
  PenTool,
  Pentagon,
  Pipette,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  Scissors,
  Settings,
  Shapes,
  Sliders,
  Sparkles,
  Square,
  SquareDashed,
  Star,
  Trash2,
  Triangle,
  Type,
  Undo2,
  X,
  ClipboardPaste,
  Scan,
  Compass,
  FlipHorizontal,
  ZoomIn,
  ZoomOut,
  Wand2,
} from 'lucide-react';
import type {
  AnimationFrame,
  BackgroundType,
  BrushPreset,
  BrushSettings,
  GradientConfig,
  GuidesState,
  ImageAdjustments,
  Layer,
  PaletteGroup,
  ProjectRecord,
  SelectionState,
  ShapeToolId,
  ToolId,
  WorkspacePrefs,
} from '../types/studio';
import {
  BUILT_IN_BRUSHES,
  findBrushByIdOrAlias,
  getSymmetryPoints,
  renderBrushDab,
  snapToRuler,
} from '../lib/brushes';
import {
  buildShapeSvgPath,
  detectQuickShape,
  drawShapeOnCanvas,
  isShapeTool,
  SHAPE_LIST,
  type DetectedQuickShape,
} from '../lib/shapes';
import { applyAdjustmentsToCanvas, floodFillCanvas, getSelectionPath } from '../lib/imageFilters';
import { rgbToHex } from '../lib/color';
import { exportProjectFile, formatDuration } from '../lib/db';
import { encodeAnimatedGif } from '../lib/gifEncoder';
import { BrushPanel } from './BrushPanel';
import { ColorPanel } from './ColorPanel';
import { LayersPanel } from './LayersPanel';
import { AIAssistantPanel } from './AIAssistantPanel';
import { TimelinePanel } from './TimelinePanel';
import { AdjustmentsModal } from './AdjustmentsModal';
import { ExportModal } from './ExportModal';
import { ReferenceWindow } from './ReferenceWindow';
import { TutorialsModal } from './TutorialsModal';
import { CanvasSettingsModal } from './CanvasSettingsModal';
import { OfflineIndicator } from './PWAInstallButton';

interface DrawingEditorProps {
  project: ProjectRecord;
  openTabs: Array<{ id: string; name: string }>;
  prefs: WorkspacePrefs;
  customBrushes: BrushPreset[];
  palettes: PaletteGroup[];
  onSaveProject: (project: ProjectRecord) => Promise<void>;
  onUpdatePrefs: (next: WorkspacePrefs) => void;
  onSaveCustomBrush: (preset: BrushPreset) => void;
  onDeleteCustomBrush: (id: string) => void;
  onSavePalette: (palette: PaletteGroup) => void;
  onDeletePalette: (id: string) => void;
  onGoHome: (latestProject: ProjectRecord) => void;
  onOpenSettings: (latestProject: ProjectRecord) => void;
  onSwitchTab: (targetId: string, latestProject: ProjectRecord) => void;
  onCloseTab: (tabId: string, latestProject: ProjectRecord) => void;
  onNewTab: (latestProject: ProjectRecord) => void;
}

interface HistoryEntry {
  layers: Layer[];
  activeLayerId: string;
  width: number;
  height: number;
  canvases: Map<string, HTMLCanvasElement>;
}

interface TransformState {
  layerId: string;
  sourceCanvas: HTMLCanvasElement;
  cx: number;
  cy: number;
  width: number;
  height: number;
  rotation: number; // radians
  flipX: boolean;
  flipY: boolean;
}

function releaseCanvas(c?: HTMLCanvasElement | null): void {
  if (!c) return;
  try {
    c.width = 0;
    c.height = 0;
  } catch {
    // ignore
  }
}

function releaseHistoryEntry(entry?: HistoryEntry | null): void {
  if (!entry) return;
  entry.canvases.forEach((c) => releaseCanvas(c));
  entry.canvases.clear();
}

function safeSetPointerCapture(el: EventTarget | null, pointerId: number): void {
  if (!el || typeof (el as Element).setPointerCapture !== 'function') return;
  try {
    (el as Element).setPointerCapture(pointerId);
  } catch {
    // ignore NotFoundError on cancelled/rapid touch or stylus pointers
  }
}

function safeReleasePointerCapture(el: EventTarget | null, pointerId: number): void {
  if (!el || typeof (el as Element).releasePointerCapture !== 'function') return;
  try {
    (el as Element).releasePointerCapture(pointerId);
  } catch {
    // ignore if already released
  }
}

function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext('2d');
  if (ctx) ctx.drawImage(src, 0, 0);
  return c;
}

function applyAlphaLockFromBase(
  target: HTMLCanvasElement,
  base: HTMLCanvasElement,
  stroke: HTMLCanvasElement
): void {
  const ctx = target.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, target.width, target.height);
  ctx.drawImage(base, 0, 0);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.drawImage(stroke, 0, 0);
  ctx.restore();
}

function renderTextLayerCanvas(canvas: HTMLCanvasElement, layer: Layer): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const content = layer.textContent ?? '';
  if (!content.trim()) return;
  const size = Math.max(8, Math.min(480, layer.textSize ?? 64));
  const font = layer.textFont ?? 'Inter, system-ui, sans-serif';
  const align = layer.textAlign ?? 'center';
  const color = layer.textColor ?? '#111827';
  const lines = content.split('\n');
  const lineHeight = size * 1.24;
  const totalHeight = lines.length * lineHeight;
  const x =
    layer.textX ??
    (align === 'left' ? canvas.width * 0.1 : align === 'right' ? canvas.width * 0.9 : canvas.width / 2);
  const startY = (layer.textY ?? canvas.height / 2) - totalHeight / 2 + lineHeight / 2;

  ctx.save();
  ctx.font = `600 ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => {
    ctx.fillText(line, x, startY + i * lineHeight);
  });
  ctx.restore();
}

function repaintBackgroundLayerCanvas(canvas: HTMLCanvasElement, bgColor?: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = bgColor || '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

function createBlankCanvas(w: number, h: number, fill?: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  if (fill) {
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, w, h);
    }
  }
  return c;
}

function loadImageToCanvas(src: string, w: number, h: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve) => {
    const c = createBlankCanvas(w, h);
    if (!src) {
      resolve(c);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = c.getContext('2d');
      if (ctx) ctx.drawImage(img, 0, 0);
      resolve(c);
    };
    img.onerror = () => resolve(c);
    img.src = src;
  });
}

function makeThumb(canvas: HTMLCanvasElement, maxSize = 64): string {
  const scale = Math.min(1, maxSize / Math.max(canvas.width, canvas.height));
  const tw = Math.max(1, Math.round(canvas.width * scale));
  const th = Math.max(1, Math.round(canvas.height * scale));
  const t = document.createElement('canvas');
  t.width = tw;
  t.height = th;
  const ctx = t.getContext('2d');
  if (ctx) ctx.drawImage(canvas, 0, 0, tw, th);
  return t.toDataURL('image/png');
}

export function DrawingEditor({
  project,
  openTabs,
  prefs,
  customBrushes,
  palettes,
  onSaveProject,
  onUpdatePrefs,
  onSaveCustomBrush,
  onDeleteCustomBrush,
  onSavePalette,
  onDeletePalette,
  onGoHome,
  onOpenSettings,
  onSwitchTab,
  onCloseTab,
  onNewTab,
}: DrawingEditorProps) {
  // Project document state
  const [docName, setDocName] = useState(project.name);
  const [canvasSize, setCanvasSize] = useState({ width: project.width, height: project.height });
  const [bgType, setBgType] = useState<BackgroundType>(project.backgroundType);
  const [bgColor, setBgColor] = useState(project.backgroundColor);
  const [layers, setLayers] = useState<Layer[]>(project.layers);
  const [activeLayerId, setActiveLayerId] = useState(project.activeLayerId);
  const [frames, setFrames] = useState<AnimationFrame[]>(project.frames);
  const [activeFrameId, setActiveFrameId] = useState(project.activeFrameId);
  const [guides, setGuides] = useState<GuidesState>(project.guides);
  const [timeSpent, setTimeSpent] = useState(project.timeSpentSeconds);
  const [isDirty, setIsDirty] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // Brush & Tool state
  const initialBrush = useMemo<BrushSettings>(() => {
    const found = findBrushByIdOrAlias(project.lastBrushId, customBrushes);
    return {
      ...found,
      opacity: 1,
      color: project.lastColor || '#15181E',
    };
  }, [project.lastBrushId, project.lastColor, customBrushes]);

  const [tool, setTool] = useState<ToolId>('brush');
  const [brush, setBrush] = useState<BrushSettings>(initialBrush);
  const [eraserSize, setEraserSize] = useState(28);
  const [eraserOpacity, setEraserOpacity] = useState(1);
  const [eraserHardness, setEraserHardness] = useState(0.9);
  const [shapeStrokeWidth, setShapeStrokeWidth] = useState(4);
  const [shapeFilled, setShapeFilled] = useState(false);
  const [fillTolerance, setFillTolerance] = useState(28);
  const [fillExpand, setFillExpand] = useState(1);
  const [fillSampleAll, setFillSampleAll] = useState(true);
  const [quickShapeEnabled, setQuickShapeEnabled] = useState(true);
  const [quickShapeNotice, setQuickShapeNotice] = useState<string | null>(null);

  // Viewport transform
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [rotation, setRotation] = useState(0); // degrees
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [spacePressed, setSpacePressed] = useState(false);

  // Selection, Clipboard, Transform, Crop
  const [selection, setSelection] = useState<SelectionState | null>(null);
  const [clipboardCanvas, setClipboardCanvas] = useState<HTMLCanvasElement | null>(null);
  const [transformState, setTransformState] = useState<TransformState | null>(null);
  const [cropRect, setCropRect] = useState<{ x: number; y: number; w: number; h: number } | null>(null);

  // Live overlays
  const [shapePreview, setShapePreview] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    kind?: ShapeToolId;
  } | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number; visible: boolean }>({
    x: 0,
    y: 0,
    visible: false,
  });
  const cursorCircleRef = useRef<SVGCircleElement | null>(null);
  const cursorCoordsRef = useRef<HTMLSpanElement | null>(null);

  // Animation
  const [isPlaying, setIsPlaying] = useState(false);
  const [fps, setFps] = useState(8);
  const [loop, setLoop] = useState(true);
  const [onionSkin, setOnionSkin] = useState(false);

  // Modals & Popovers
  const [showExport, setShowExport] = useState(false);
  const [showAdjustments, setShowAdjustments] = useState(false);
  const [showTutorials, setShowTutorials] = useState(false);
  const [showCanvasSettings, setShowCanvasSettings] = useState(false);
  const [showGuidesMenu, setShowGuidesMenu] = useState(false);
  const [showSymmetryMenu, setShowSymmetryMenu] = useState(false);
  const [showShapesMenu, setShowShapesMenu] = useState(false);
  const [showQuickColor, setShowQuickColor] = useState(false);
  const [confirmClearLayer, setConfirmClearLayer] = useState(false);
  const [refImageUrl, setRefImageUrl] = useState<string | null>(null);
  const [showTextModal, setShowTextModal] = useState(false);
  const [textDraft, setTextDraft] = useState('MOSUNUS');
  const [textFontSize, setTextFontSize] = useState(72);

  // Thumbnails cache
  const [layerThumbs, setLayerThumbs] = useState<Record<string, string>>({});
  const [undoCount, setUndoCount] = useState(0);
  const [redoCount, setRedoCount] = useState(0);

  // Refs
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const layerCanvasesRef = useRef<Map<string, HTMLCanvasElement>>(new Map());
  const onionCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<HistoryEntry[]>([]);
  const redoRef = useRef<HistoryEntry[]>([]);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const smudgeCarryRef = useRef<HTMLCanvasElement | null>(null);
  const rafCompositeRef = useRef<number | null>(null);
  const quickShapeTimerRef = useRef<number | null>(null);
  const quickShapeNoticeTimerRef = useRef<number | null>(null);
  const quickShapeBaseRef = useRef<HTMLCanvasElement | null>(null);
  const alphaLockBaseRef = useRef<HTMLCanvasElement | null>(null);
  const alphaLockStrokeRef = useRef<HTMLCanvasElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    active: boolean;
    startDist: number;
    startMid: { x: number; y: number };
    startAngle: number;
    startZoom: number;
    startPan: { x: number; y: number };
    startRotation: number;
    rotateUnlocked: boolean;
  } | null>(null);
  const lastPenBrushRef = useRef<BrushSettings | null>(null);
  const lastPaintBrushRef = useRef<BrushSettings | null>(null);

  useEffect(() => {
    if (brush.category === 'Pencil' || brush.category === 'Pen') {
      lastPenBrushRef.current = brush;
    } else {
      lastPaintBrushRef.current = brush;
    }
  }, [brush]);

  // Stroke tracking refs
  const strokeRef = useRef<{
    active: boolean;
    mode: 'draw' | 'quickshape' | 'pan' | 'shape' | 'select-rect' | 'select-lasso' | 'move' | 'crop' | 'transform' | 'vp1' | 'vp2' | 'horizon' | 'none';
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    smoothX: number;
    smoothY: number;
    remainder: number;
    lastAngle: number;
    lastPressure: number;
    pointHistory: Array<{ x: number; y: number }>;
    rawPoints: Array<{ x: number; y: number }>;
    holdClient: { x: number; y: number };
    snappedShape?: DetectedQuickShape | null;
    panStartClient: { x: number; y: number };
    panOrigin: { x: number; y: number };
    moveBaseCanvas?: HTMLCanvasElement;
    lassoPts?: Array<{ x: number; y: number }>;
    transformHandle?: 'body' | 'nw' | 'ne' | 'sw' | 'se' | 'rot';
    transformOrigin?: TransformState;
    seedCounter: number;
  }>({
    active: false,
    mode: 'none',
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    smoothX: 0,
    smoothY: 0,
    remainder: 0,
    lastAngle: 0,
    lastPressure: 0.94,
    pointHistory: [],
    rawPoints: [],
    holdClient: { x: 0, y: 0 },
    snappedShape: null,
    panStartClient: { x: 0, y: 0 },
    panOrigin: { x: 0, y: 0 },
    seedCounter: 1,
  });

  // Dedicated independent eraser settings so switching from a faint/tiny brush never breaks erasing
  const effectiveEraserBrush = useMemo<BrushSettings>(
    () => ({
      ...brush,
      size: eraserSize,
      opacity: eraserOpacity,
      hardness: eraserHardness,
      spacing: 0.08,
      stabilization: Math.min(0.35, brush.stabilization),
      smoothing: 0.25,
      pressureSensitivity: false,
      texture: 'smooth',
      textureStrength: 0,
    }),
    [brush, eraserHardness, eraserOpacity, eraserSize]
  );

  const clearQuickShapeTimer = useCallback(() => {
    if (quickShapeTimerRef.current !== null) {
      window.clearTimeout(quickShapeTimerRef.current);
      quickShapeTimerRef.current = null;
    }
  }, []);

  const flashQuickShapeNotice = useCallback((label: string) => {
    setQuickShapeNotice(label);
    if (quickShapeNoticeTimerRef.current !== null) {
      window.clearTimeout(quickShapeNoticeTimerRef.current);
    }
    quickShapeNoticeTimerRef.current = window.setTimeout(() => {
      setQuickShapeNotice(null);
      quickShapeNoticeTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      clearQuickShapeTimer();
      if (quickShapeNoticeTimerRef.current !== null) {
        window.clearTimeout(quickShapeNoticeTimerRef.current);
      }
    };
  }, [clearQuickShapeTimer]);

  // Fit canvas to viewport on load
  const fitToViewport = useCallback((w = canvasSize.width, h = canvasSize.height) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const pad = 64;
    const sx = (rect.width - pad) / w;
    const sy = (rect.height - pad) / h;
    const nextZoom = Math.max(0.1, Math.min(2, Math.min(sx, sy)));
    setZoom(nextZoom);
    setPan({ x: 0, y: 0 });
    setRotation(0);
  }, [canvasSize.width, canvasSize.height]);

  // Refresh onion skin buffer from previous frame
  const rebuildOnionSkin = useCallback(async (currentFrames: AnimationFrame[], currentId: string, w: number, h: number) => {
    const idx = currentFrames.findIndex((f) => f.id === currentId);
    if (idx <= 0) {
      onionCanvasRef.current = null;
      return;
    }
    const prev = currentFrames[idx - 1];
    const off = createBlankCanvas(w, h);
    const ctx = off.getContext('2d');
    if (!ctx) return;
    for (const l of prev.layers) {
      if (l.type === 'group' || !l.visible || !l.dataUrl) continue;
      const lc = await loadImageToCanvas(l.dataUrl, w, h);
      ctx.save();
      ctx.globalAlpha = l.opacity;
      ctx.drawImage(lc, 0, 0);
      ctx.restore();
    }
    onionCanvasRef.current = off;
  }, []);

  // Composite all visible layers + groups + clipping masks to display canvas
  const compositeDisplay = useCallback(
    (overrideTransform?: TransformState | null, overrideLayers?: Layer[]) => {
      const display = displayCanvasRef.current;
      if (!display) return;
      const w = canvasSize.width;
      const h = canvasSize.height;
      if (display.width !== w || display.height !== h) {
        display.width = w;
        display.height = h;
      }
      const ctx = display.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);

      // Background
      if (bgType !== 'transparent') {
        ctx.fillStyle = bgColor || '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      }

      // Onion skin preview
      if (onionSkin && onionCanvasRef.current && !isPlaying) {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.drawImage(onionCanvasRef.current, 0, 0);
        ctx.restore();
      }

      const list = overrideLayers ?? layers;
      const hiddenGroupIds = new Set(
        list.filter((l) => l.type === 'group' && !l.visible).map((l) => l.id)
      );

      const tState = overrideTransform !== undefined ? overrideTransform : transformState;

      // Render layers bottom-to-top with clipping mask groups
      let i = 0;
      while (i < list.length) {
        const layer = list[i];
        if (layer.type === 'group' || !layer.visible || (layer.parentId && hiddenGroupIds.has(layer.parentId))) {
          i++;
          continue;
        }

        // Gather consecutive clipped layers above this base layer
        const clippedChain: Layer[] = [];
        let j = i + 1;
        while (j < list.length && list[j].type !== 'group' && list[j].clipped) {
          clippedChain.push(list[j]);
          j++;
        }

        const getLayerSource = (l: Layer): HTMLCanvasElement | undefined => {
          if (tState && tState.layerId === l.id) {
            const temp = createBlankCanvas(w, h);
            const tc = temp.getContext('2d');
            if (tc) {
              tc.save();
              tc.translate(tState.cx, tState.cy);
              tc.rotate(tState.rotation);
              tc.scale(tState.flipX ? -1 : 1, tState.flipY ? -1 : 1);
              tc.drawImage(
                tState.sourceCanvas,
                -tState.width / 2,
                -tState.height / 2,
                tState.width,
                tState.height
              );
              tc.restore();
            }
            return temp;
          }
          return layerCanvasesRef.current.get(l.id);
        };

        const baseCanvas = getLayerSource(layer);
        if (!baseCanvas) {
          i = j;
          continue;
        }

        if (clippedChain.length === 0) {
          ctx.save();
          ctx.globalAlpha = layer.opacity;
          ctx.globalCompositeOperation = (layer.blendMode as GlobalCompositeOperation) || 'source-over';
          ctx.drawImage(baseCanvas, 0, 0);
          ctx.restore();
        } else {
          // Composite clipped stack into isolated buffer using source-atop
          const buf = createBlankCanvas(w, h);
          const bctx = buf.getContext('2d');
          if (bctx) {
            bctx.drawImage(baseCanvas, 0, 0);
            for (const child of clippedChain) {
              if (!child.visible || (child.parentId && hiddenGroupIds.has(child.parentId))) continue;
              const childCanvas = getLayerSource(child);
              if (!childCanvas) continue;
              bctx.save();
              bctx.globalCompositeOperation = 'source-atop';
              bctx.globalAlpha = child.opacity;
              bctx.drawImage(childCanvas, 0, 0);
              bctx.restore();
            }
          }
          ctx.save();
          ctx.globalAlpha = layer.opacity;
          ctx.globalCompositeOperation = (layer.blendMode as GlobalCompositeOperation) || 'source-over';
          ctx.drawImage(buf, 0, 0);
          ctx.restore();
        }

        i = j;
      }
    },
    [canvasSize, layers, onionSkin, isPlaying, bgColor, bgType, transformState]
  );

  // RequestAnimationFrame throttled compositor for locked 60+ FPS strokes on large canvases
  const scheduleComposite = useCallback(() => {
    if (rafCompositeRef.current !== null) return;
    rafCompositeRef.current = window.requestAnimationFrame(() => {
      rafCompositeRef.current = null;
      compositeDisplay();
    });
  }, [compositeDisplay]);

  useEffect(() => {
    return () => {
      if (rafCompositeRef.current !== null) {
        window.cancelAnimationFrame(rafCompositeRef.current);
      }
    };
  }, []);

  // Initialize canvases from project record
  useEffect(() => {
    let cancelled = false;
    setReady(false);
    (async () => {
      const map = new Map<string, HTMLCanvasElement>();
      const thumbs: Record<string, string> = {};
      for (const layer of project.layers) {
        if (layer.type === 'group') continue;
        let c: HTMLCanvasElement;
        if (layer.type === 'background') {
          c = createBlankCanvas(project.width, project.height, layer.bgColor || '#FFFFFF');
        } else if (layer.type === 'text' && !layer.dataUrl) {
          c = createBlankCanvas(project.width, project.height);
          renderTextLayerCanvas(c, layer);
        } else {
          c = await loadImageToCanvas(layer.dataUrl ?? '', project.width, project.height);
        }
        map.set(layer.id, c);
        thumbs[layer.id] = makeThumb(c, 56);
      }
      if (cancelled) return;
      layerCanvasesRef.current = map;
      setLayerThumbs(thumbs);
      setDocName(project.name);
      setCanvasSize({ width: project.width, height: project.height });
      setBgType(project.backgroundType);
      setBgColor(project.backgroundColor);
      setLayers(project.layers);
      setActiveLayerId(project.activeLayerId);
      setFrames(project.frames);
      setActiveFrameId(project.activeFrameId);
      setGuides(project.guides);
      setTimeSpent(project.timeSpentSeconds);
      historyRef.current.forEach((entry) => releaseHistoryEntry(entry));
      redoRef.current.forEach((entry) => releaseHistoryEntry(entry));
      historyRef.current = [];
      redoRef.current = [];
      activePointersRef.current.clear();
      pinchRef.current = null;
      setUndoCount(0);
      setRedoCount(0);
      setSelection(null);
      setTransformState(null);
      setCropRect(null);
      await rebuildOnionSkin(project.frames, project.activeFrameId, project.width, project.height);
      setReady(true);
      requestAnimationFrame(() => {
        fitToViewport(project.width, project.height);
      });
    })();
    return () => {
      cancelled = true;
    };
  }, [project.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-hide inspector drawer on small phones when first opening editor so canvas gets full width
  useEffect(() => {
    if (window.innerWidth < 768 && prefs.showRightDock) {
      onUpdatePrefs({ ...prefs, showRightDock: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Release temporary stroke canvases and history buffers on unmount
  useEffect(() => {
    return () => {
      clearQuickShapeTimer();
      releaseCanvas(quickShapeBaseRef.current);
      releaseCanvas(alphaLockBaseRef.current);
      releaseCanvas(alphaLockStrokeRef.current);
      releaseCanvas(smudgeCarryRef.current);
      quickShapeBaseRef.current = null;
      alphaLockBaseRef.current = null;
      alphaLockStrokeRef.current = null;
      smudgeCarryRef.current = null;
      historyRef.current.forEach((entry) => releaseHistoryEntry(entry));
      redoRef.current.forEach((entry) => releaseHistoryEntry(entry));
      historyRef.current = [];
      redoRef.current = [];
    };
  }, [clearQuickShapeTimer]);

  useEffect(() => {
    if (ready) compositeDisplay();
  }, [ready, compositeDisplay]);

  // Drawing time tracker (ticks every second while mounted & active)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setTimeSpent((t) => t + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Build full serializable ProjectRecord
  const buildProjectSnapshot = useCallback((): ProjectRecord => {
    const serializedLayers: Layer[] = layers.map((l) => {
      if (l.type === 'group') return l;
      const c = layerCanvasesRef.current.get(l.id);
      return {
        ...l,
        dataUrl: c ? c.toDataURL('image/png') : l.dataUrl,
      };
    });

    const display = displayCanvasRef.current;
    const thumb = display ? makeThumb(display, 320) : project.thumbnailDataUrl;

    const updatedFrames = frames.map((f) =>
      f.id === activeFrameId
        ? {
            ...f,
            layers: serializedLayers,
            thumbnailDataUrl: display ? makeThumb(display, 140) : f.thumbnailDataUrl,
          }
        : f
    );

    return {
      ...project,
      name: docName,
      width: canvasSize.width,
      height: canvasSize.height,
      backgroundType: bgType,
      backgroundColor: bgColor,
      updatedAt: Date.now(),
      timeSpentSeconds: timeSpent,
      layers: serializedLayers,
      activeLayerId,
      frames: updatedFrames,
      activeFrameId,
      thumbnailDataUrl: thumb,
      guides,
      lastBrushId: brush.id,
      lastColor: brush.color,
    };
  }, [
    activeFrameId,
    activeLayerId,
    bgColor,
    bgType,
    brush.color,
    brush.id,
    canvasSize.height,
    canvasSize.width,
    docName,
    frames,
    guides,
    layers,
    project,
    timeSpent,
  ]);

  const triggerManualSave = useCallback(async () => {
    try {
      const snap = buildProjectSnapshot();
      await onSaveProject(snap);
      setFrames(snap.frames);
      setIsDirty(false);
      setSaveNotice('Saved');
      window.setTimeout(() => setSaveNotice(null), 1600);
    } catch {
      setSaveNotice('Save error');
      window.setTimeout(() => setSaveNotice(null), 2200);
    }
  }, [buildProjectSnapshot, onSaveProject]);

  // Autosave interval
  useEffect(() => {
    if (!ready) return;
    const ms = Math.max(5, prefs.autosaveIntervalSec) * 1000;
    const id = window.setInterval(() => {
      if (isDirty) {
        void triggerManualSave();
      }
    }, ms);
    return () => window.clearInterval(id);
  }, [ready, isDirty, prefs.autosaveIntervalSec, triggerManualSave]);

  // Push Undo snapshot before mutating (memory-budgeted so mobile/tablet never OOMs)
  const pushUndo = useCallback(
    (targetLayerId?: string) => {
      try {
        const canvases = new Map<string, HTMLCanvasElement>();
        if (targetLayerId) {
          const c = layerCanvasesRef.current.get(targetLayerId);
          if (c) canvases.set(targetLayerId, cloneCanvas(c));
        } else {
          layerCanvasesRef.current.forEach((c, id) => {
            canvases.set(id, cloneCanvas(c));
          });
        }
        historyRef.current.push({
          layers: layers.map((l) => ({ ...l })),
          activeLayerId,
          width: canvasSize.width,
          height: canvasSize.height,
          canvases,
        });

        const isTouchDevice =
          typeof window !== 'undefined' &&
          (window.innerWidth < 1024 || navigator.maxTouchPoints > 0);
        const bytesPerPixel = 4;
        const maxBytes = isTouchDevice ? 180 * 1024 * 1024 : 320 * 1024 * 1024;
        const countLimit = Math.max(10, Math.min(isTouchDevice ? 24 : 50, prefs.undoLimit));

        while (historyRef.current.length > countLimit) {
          releaseHistoryEntry(historyRef.current.shift());
        }

        const totalBytes = () =>
          historyRef.current.reduce((acc, entry) => {
            let b = 0;
            entry.canvases.forEach((cv) => {
              b += cv.width * cv.height * bytesPerPixel;
            });
            return acc + b;
          }, 0);

        while (historyRef.current.length > 8 && totalBytes() > maxBytes) {
          releaseHistoryEntry(historyRef.current.shift());
        }

        redoRef.current.forEach((entry) => releaseHistoryEntry(entry));
        redoRef.current = [];
        setUndoCount(historyRef.current.length);
        setRedoCount(0);
      } catch {
        // Trim oldest history entry on memory pressure instead of crashing drawing
        releaseHistoryEntry(historyRef.current.shift());
        setUndoCount(historyRef.current.length);
      }
    },
    [activeLayerId, canvasSize.height, canvasSize.width, layers, prefs.undoLimit]
  );

  const handleUndo = useCallback(() => {
    const entry = historyRef.current.pop();
    if (!entry) return;

    const redoCanvases = new Map<string, HTMLCanvasElement>();
    entry.canvases.forEach((_, id) => {
      const cur = layerCanvasesRef.current.get(id);
      if (cur) redoCanvases.set(id, cloneCanvas(cur));
    });
    redoRef.current.push({
      layers: layers.map((l) => ({ ...l })),
      activeLayerId,
      width: canvasSize.width,
      height: canvasSize.height,
      canvases: redoCanvases,
    });

    const thumbs: Record<string, string> = {};
    entry.canvases.forEach((c, id) => {
      const cloned = cloneCanvas(c);
      layerCanvasesRef.current.set(id, cloned);
      thumbs[id] = makeThumb(cloned, 56);
    });
    setLayerThumbs((prev) => ({ ...prev, ...thumbs }));
    setCanvasSize({ width: entry.width, height: entry.height });
    setLayers(entry.layers);
    setActiveLayerId(entry.activeLayerId);
    setUndoCount(historyRef.current.length);
    setRedoCount(redoRef.current.length);
    setIsDirty(true);
    setTimeout(() => compositeDisplay(null, entry.layers), 0);
  }, [activeLayerId, canvasSize.height, canvasSize.width, compositeDisplay, layers]);

  const handleRedo = useCallback(() => {
    const entry = redoRef.current.pop();
    if (!entry) return;

    const undoCanvases = new Map<string, HTMLCanvasElement>();
    entry.canvases.forEach((_, id) => {
      const cur = layerCanvasesRef.current.get(id);
      if (cur) undoCanvases.set(id, cloneCanvas(cur));
    });
    historyRef.current.push({
      layers: layers.map((l) => ({ ...l })),
      activeLayerId,
      width: canvasSize.width,
      height: canvasSize.height,
      canvases: undoCanvases,
    });

    const thumbs: Record<string, string> = {};
    entry.canvases.forEach((c, id) => {
      const cloned = cloneCanvas(c);
      layerCanvasesRef.current.set(id, cloned);
      thumbs[id] = makeThumb(cloned, 56);
    });
    setLayerThumbs((prev) => ({ ...prev, ...thumbs }));
    setCanvasSize({ width: entry.width, height: entry.height });
    setLayers(entry.layers);
    setActiveLayerId(entry.activeLayerId);
    setUndoCount(historyRef.current.length);
    setRedoCount(redoRef.current.length);
    setIsDirty(true);
    setTimeout(() => compositeDisplay(null, entry.layers), 0);
  }, [activeLayerId, canvasSize.height, canvasSize.width, compositeDisplay, layers]);

  const updateLayerThumb = useCallback((id: string) => {
    const c = layerCanvasesRef.current.get(id);
    if (!c) return;
    setLayerThumbs((prev) => ({ ...prev, [id]: makeThumb(c, 56) }));
  }, []);

  // Color history updater
  const handleSelectColor = useCallback(
    (hex: string, recordHistory = true) => {
      const up = hex.toUpperCase();
      setBrush((b) => ({ ...b, color: up }));
      if (recordHistory) {
        const nextRecent = [up, ...prefs.recentColors.filter((c) => c.toUpperCase() !== up)].slice(0, 16);
        onUpdatePrefs({ ...prefs, recentColors: nextRecent });
      }
    },
    [onUpdatePrefs, prefs]
  );

  // Convert pointer event client coords -> document canvas coordinates
  const clientToCanvas = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const vp = viewportRef.current;
      if (!vp) return { x: 0, y: 0 };
      const rect = vp.getBoundingClientRect();
      const cx = rect.left + rect.width / 2 + pan.x;
      const cy = rect.top + rect.height / 2 + pan.y;
      let dx = clientX - cx;
      let dy = clientY - cy;
      // un-rotate
      const rad = (-rotation * Math.PI) / 180;
      const rx = dx * Math.cos(rad) - dy * Math.sin(rad);
      const ry = dx * Math.sin(rad) + dy * Math.cos(rad);
      return {
        x: rx / zoom + canvasSize.width / 2,
        y: ry / zoom + canvasSize.height / 2,
      };
    },
    [canvasSize.height, canvasSize.width, pan.x, pan.y, rotation, zoom]
  );

  // Active layer helper
  const getEditableLayerCanvas = useCallback((): HTMLCanvasElement | null => {
    const layer = layers.find((l) => l.id === activeLayerId);
    if (!layer || layer.type === 'group' || layer.type === 'text' || layer.locked) return null;
    return layerCanvasesRef.current.get(layer.id) ?? null;
  }, [activeLayerId, layers]);

  // Build combined visible reference canvas for smart multi-layer Fill Bucket
  const buildFillReferenceCanvas = useCallback(
    (excludeLayerId?: string): HTMLCanvasElement => {
      const ref = createBlankCanvas(canvasSize.width, canvasSize.height);
      const rctx = ref.getContext('2d');
      if (!rctx) return ref;
      if (bgType !== 'transparent') {
        rctx.fillStyle = bgColor || '#FFFFFF';
        rctx.fillRect(0, 0, canvasSize.width, canvasSize.height);
      }
      const hiddenGroupIds = new Set(
        layers.filter((l) => l.type === 'group' && !l.visible).map((l) => l.id)
      );
      for (const l of layers) {
        if (l.type === 'group' || !l.visible || (l.parentId && hiddenGroupIds.has(l.parentId))) {
          continue;
        }
        if (excludeLayerId && l.id === excludeLayerId) continue;
        const lc = layerCanvasesRef.current.get(l.id);
        if (!lc) continue;
        rctx.save();
        rctx.globalAlpha = l.opacity;
        rctx.globalCompositeOperation = (l.blendMode as GlobalCompositeOperation) || 'source-over';
        rctx.drawImage(lc, 0, 0);
        rctx.restore();
      }
      return ref;
    },
    [bgColor, bgType, canvasSize.height, canvasSize.width, layers]
  );

  // Apply selection clip onto a canvas context (supports normal & inverted selections)
  const applySelectionClip = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      if (!selection) return;
      getSelectionPath(ctx, selection, canvasSize.width, canvasSize.height);
      ctx.clip(selection.inverted ? 'evenodd' : 'nonzero');
    },
    [canvasSize.height, canvasSize.width, selection]
  );

  // Draw any supported vector shape onto canvas
  const commitShape = useCallback(
    (x1: number, y1: number, x2: number, y2: number, toolKind: ToolId, forceUnfilled = false) => {
      if (!isShapeTool(toolKind)) return;
      const c = getEditableLayerCanvas();
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;

      if (!forceUnfilled) {
        pushUndo(activeLayerId);
      }

      const activeObj = layers.find((l) => l.id === activeLayerId);
      const useAlphaLock = Boolean(activeObj?.alphaLock);
      const scratch = useAlphaLock ? createBlankCanvas(c.width, c.height) : null;
      const targetCtx = scratch ? scratch.getContext('2d') : ctx;
      if (!targetCtx) return;

      const drawSingle = (ax: number, ay: number, bx: number, by: number) => {
        targetCtx.save();
        applySelectionClip(targetCtx);
        targetCtx.globalAlpha = brush.opacity;
        targetCtx.strokeStyle = brush.color;
        targetCtx.fillStyle = brush.color;
        targetCtx.lineWidth = Math.max(0.5, shapeStrokeWidth);
        targetCtx.lineCap = 'round';
        targetCtx.lineJoin = 'round';
        targetCtx.globalCompositeOperation = scratch
          ? 'source-over'
          : (brush.blendMode as GlobalCompositeOperation) || 'source-over';
        drawShapeOnCanvas(
          targetCtx,
          ax,
          ay,
          bx,
          by,
          toolKind,
          forceUnfilled ? false : shapeFilled
        );
        targetCtx.restore();
      };

      const ptsA = getSymmetryPoints(x1, y1, canvasSize.width, canvasSize.height, guides);
      const ptsB = getSymmetryPoints(x2, y2, canvasSize.width, canvasSize.height, guides);
      for (let i = 0; i < ptsA.length; i++) {
        drawSingle(ptsA[i].x, ptsA[i].y, ptsB[i].x, ptsB[i].y);
      }

      if (scratch) {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.drawImage(scratch, 0, 0);
        ctx.restore();
      }

      updateLayerThumb(activeLayerId);
      compositeDisplay();
      setIsDirty(true);
    },
    [
      activeLayerId,
      applySelectionClip,
      brush.blendMode,
      brush.color,
      brush.opacity,
      brush.size,
      canvasSize.height,
      canvasSize.width,
      compositeDisplay,
      getEditableLayerCanvas,
      guides,
      layers,
      pushUndo,
      shapeFilled,
      shapeStrokeWidth,
      updateLayerThumb,
    ]
  );

  // Trigger hold-to-snap QuickShape conversion on current stroke
  const trySnapQuickShape = useCallback(() => {
    const s = strokeRef.current;
    if (!s.active || s.mode !== 'draw' || tool !== 'brush' || !quickShapeEnabled) return;
    if (brush.engine === 'blur' || brush.engine === 'smudge') return;
    const base = quickShapeBaseRef.current;
    const c = layerCanvasesRef.current.get(activeLayerId);
    if (!base || !c) return;

    const detected = detectQuickShape(s.rawPoints);
    if (!detected) return;

    const ctx = c.getContext('2d');
    if (!ctx) return;

    // Restore pre-stroke pixels and draw the clean detected shape (respecting Alpha Lock)
    const activeObj = layers.find((l) => l.id === activeLayerId);
    const useAlphaLock = Boolean(activeObj?.alphaLock);
    const scratch = useAlphaLock ? createBlankCanvas(c.width, c.height) : null;
    const drawCtx = scratch ? scratch.getContext('2d') : ctx;
    if (!drawCtx) return;

    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(base, 0, 0);

    const drawSingle = (ax: number, ay: number, bx: number, by: number) => {
      drawCtx.save();
      applySelectionClip(drawCtx);
      drawCtx.globalAlpha = Math.max(0.15, brush.opacity);
      drawCtx.strokeStyle = brush.color;
      drawCtx.fillStyle = brush.color;
      drawCtx.lineWidth = Math.max(1.5, brush.size);
      drawCtx.lineCap = 'round';
      drawCtx.lineJoin = 'round';
      drawCtx.globalCompositeOperation = scratch
        ? 'source-over'
        : (brush.blendMode as GlobalCompositeOperation) || 'source-over';
      drawShapeOnCanvas(drawCtx, ax, ay, bx, by, detected.kind, false);
      drawCtx.restore();
    };

    const ptsA = getSymmetryPoints(detected.x1, detected.y1, canvasSize.width, canvasSize.height, guides);
    const ptsB = getSymmetryPoints(detected.x2, detected.y2, canvasSize.width, canvasSize.height, guides);
    for (let i = 0; i < ptsA.length; i++) {
      drawSingle(ptsA[i].x, ptsA[i].y, ptsB[i].x, ptsB[i].y);
    }

    if (scratch) {
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.drawImage(scratch, 0, 0);
      ctx.restore();
      releaseCanvas(scratch);
    }

    s.mode = 'quickshape';
    s.snappedShape = detected;
    compositeDisplay();
    flashQuickShapeNotice(`Snapped · ${detected.label}`);
  }, [
    activeLayerId,
    applySelectionClip,
    brush.blendMode,
    brush.color,
    brush.engine,
    brush.opacity,
    brush.size,
    canvasSize.height,
    canvasSize.width,
    compositeDisplay,
    flashQuickShapeNotice,
    guides,
    quickShapeEnabled,
    tool,
  ]);

  // Transform tool start / apply / cancel
  const startTransform = useCallback(() => {
    const c = getEditableLayerCanvas();
    if (!c) return;
    setTransformState({
      layerId: activeLayerId,
      sourceCanvas: cloneCanvas(c),
      cx: canvasSize.width / 2,
      cy: canvasSize.height / 2,
      width: canvasSize.width,
      height: canvasSize.height,
      rotation: 0,
      flipX: false,
      flipY: false,
    });
    setTool('transform');
  }, [activeLayerId, canvasSize.height, canvasSize.width, getEditableLayerCanvas]);

  const applyTransform = useCallback(() => {
    if (!transformState) return;
    const c = layerCanvasesRef.current.get(transformState.layerId);
    if (!c) return;
    pushUndo(transformState.layerId);
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.save();
      ctx.translate(transformState.cx, transformState.cy);
      ctx.rotate(transformState.rotation);
      ctx.scale(transformState.flipX ? -1 : 1, transformState.flipY ? -1 : 1);
      ctx.drawImage(
        transformState.sourceCanvas,
        -transformState.width / 2,
        -transformState.height / 2,
        transformState.width,
        transformState.height
      );
      ctx.restore();
    }
    setTransformState(null);
    updateLayerThumb(transformState.layerId);
    compositeDisplay(null);
    setIsDirty(true);
  }, [compositeDisplay, pushUndo, transformState, updateLayerThumb]);

  const cancelTransform = useCallback(() => {
    setTransformState(null);
    compositeDisplay(null);
  }, [compositeDisplay]);

  // Quick flip active layer
  const flipActiveLayer = useCallback(
    (axis: 'h' | 'v') => {
      if (transformState) {
        const next = {
          ...transformState,
          flipX: axis === 'h' ? !transformState.flipX : transformState.flipX,
          flipY: axis === 'v' ? !transformState.flipY : transformState.flipY,
        };
        setTransformState(next);
        compositeDisplay(next);
        return;
      }
      const c = getEditableLayerCanvas();
      if (!c) return;
      pushUndo(activeLayerId);
      const copy = cloneCanvas(c);
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.save();
        if (axis === 'h') {
          ctx.translate(c.width, 0);
          ctx.scale(-1, 1);
        } else {
          ctx.translate(0, c.height);
          ctx.scale(1, -1);
        }
        ctx.drawImage(copy, 0, 0);
        ctx.restore();
      }
      updateLayerThumb(activeLayerId);
      compositeDisplay();
      setIsDirty(true);
    },
    [activeLayerId, compositeDisplay, getEditableLayerCanvas, pushUndo, transformState, updateLayerThumb]
  );

  // Crop canvas & all layers
  const applyCrop = useCallback(() => {
    if (!cropRect) return;
    const x = Math.max(0, Math.round(cropRect.x));
    const y = Math.max(0, Math.round(cropRect.y));
    const nw = Math.max(16, Math.min(canvasSize.width - x, Math.round(cropRect.w)));
    const nh = Math.max(16, Math.min(canvasSize.height - y, Math.round(cropRect.h)));
    pushUndo();
    const thumbs: Record<string, string> = {};
    layerCanvasesRef.current.forEach((c, id) => {
      const next = createBlankCanvas(nw, nh);
      const ctx = next.getContext('2d');
      if (ctx) ctx.drawImage(c, -x, -y);
      layerCanvasesRef.current.set(id, next);
      thumbs[id] = makeThumb(next, 56);
    });
    setLayerThumbs(thumbs);
    setCanvasSize({ width: nw, height: nh });
    setCropRect(null);
    setSelection(null);
    setIsDirty(true);
    requestAnimationFrame(() => fitToViewport(nw, nh));
  }, [canvasSize.height, canvasSize.width, cropRect, fitToViewport, pushUndo]);

  // Cut / Copy / Paste
  const handleCopy = useCallback(() => {
    const c = getEditableLayerCanvas();
    if (!c) return;
    const copy = createBlankCanvas(c.width, c.height);
    const ctx = copy.getContext('2d');
    if (ctx) {
      ctx.save();
      applySelectionClip(ctx);
      ctx.drawImage(c, 0, 0);
      ctx.restore();
    }
    setClipboardCanvas(copy);
    setSaveNotice('Copied');
    window.setTimeout(() => setSaveNotice(null), 1200);
  }, [applySelectionClip, getEditableLayerCanvas]);

  const handleClearSelectionOrLayer = useCallback(() => {
    const c = getEditableLayerCanvas();
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    pushUndo(activeLayerId);
    if (selection) {
      ctx.save();
      applySelectionClip(ctx);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.restore();
    } else {
      ctx.clearRect(0, 0, c.width, c.height);
    }
    updateLayerThumb(activeLayerId);
    compositeDisplay();
    setIsDirty(true);
    setConfirmClearLayer(false);
  }, [activeLayerId, applySelectionClip, compositeDisplay, getEditableLayerCanvas, pushUndo, selection, updateLayerThumb]);

  const handleSelectAll = useCallback(() => {
    setSelection({
      type: 'rect',
      rect: { x: 0, y: 0, w: canvasSize.width, h: canvasSize.height },
      inverted: false,
    });
  }, [canvasSize.height, canvasSize.width]);

  const handleInvertSelection = useCallback(() => {
    setSelection((prev) => (prev ? { ...prev, inverted: !prev.inverted } : prev));
  }, []);

  const handleFillSelection = useCallback(() => {
    const c = getEditableLayerCanvas();
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const activeObj = layers.find((l) => l.id === activeLayerId);
    pushUndo(activeLayerId);
    ctx.save();
    applySelectionClip(ctx);
    if (activeObj?.alphaLock) {
      ctx.globalCompositeOperation = 'source-atop';
    }
    ctx.globalAlpha = brush.opacity;
    ctx.fillStyle = brush.color;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.restore();
    updateLayerThumb(activeLayerId);
    compositeDisplay();
    setIsDirty(true);
  }, [activeLayerId, applySelectionClip, brush.color, brush.opacity, compositeDisplay, getEditableLayerCanvas, layers, pushUndo, updateLayerThumb]);

  const handleCut = useCallback(() => {
    handleCopy();
    handleClearSelectionOrLayer();
  }, [handleClearSelectionOrLayer, handleCopy]);

  const handlePaste = useCallback(() => {
    if (!clipboardCanvas) return;
    pushUndo();
    const id = `layer-${Date.now()}`;
    const nextCanvas = cloneCanvas(clipboardCanvas);
    layerCanvasesRef.current.set(id, nextCanvas);
    const newLayer: Layer = {
      id,
      name: `Pasted Layer`,
      type: 'layer',
      parentId: null,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      clipped: false,
    };
    const nextLayers = [...layers, newLayer];
    setLayers(nextLayers);
    setActiveLayerId(id);
    updateLayerThumb(id);
    compositeDisplay(null, nextLayers);
    setIsDirty(true);
  }, [clipboardCanvas, compositeDisplay, layers, pushUndo, updateLayerThumb]);

  // Apply gradient fill to active layer
  const handleApplyGradient = useCallback(
    (gradient: GradientConfig) => {
      const c = getEditableLayerCanvas();
      if (!c) return;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      pushUndo(activeLayerId);
      ctx.save();
      applySelectionClip(ctx);
      const w = c.width;
      const h = c.height;
      let fillGrad: CanvasGradient;
      if (gradient.type === 'radial') {
        fillGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65);
      } else {
        const rad = ((gradient.angle - 90) * Math.PI) / 180;
        const dx = Math.cos(rad) * w * 0.5;
        const dy = Math.sin(rad) * h * 0.5;
        fillGrad = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
      }
      const sorted = [...gradient.stops].sort((a, b) => a.position - b.position);
      sorted.forEach((s) => fillGrad.addColorStop(s.position, s.color));
      ctx.fillStyle = fillGrad;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      updateLayerThumb(activeLayerId);
      compositeDisplay();
      setIsDirty(true);
    },
    [activeLayerId, applySelectionClip, compositeDisplay, getEditableLayerCanvas, pushUndo, updateLayerThumb]
  );

  // Import image as new layer
  const importImageAsLayer = useCallback(
    (dataUrl: string, name = 'Imported Image') => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        pushUndo();
        const id = `layer-${Date.now()}`;
        const c = createBlankCanvas(canvasSize.width, canvasSize.height);
        const ctx = c.getContext('2d');
        if (ctx) {
          const scale = Math.min(canvasSize.width / img.naturalWidth, canvasSize.height / img.naturalHeight, 1);
          const dw = img.naturalWidth * scale;
          const dh = img.naturalHeight * scale;
          ctx.drawImage(img, (canvasSize.width - dw) / 2, (canvasSize.height - dh) / 2, dw, dh);
        }
        layerCanvasesRef.current.set(id, c);
        const newLayer: Layer = {
          id,
          name,
          type: 'image',
          parentId: null,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: 'source-over',
          clipped: false,
        };
        const nextLayers = [...layers, newLayer];
        setLayers(nextLayers);
        setActiveLayerId(id);
        updateLayerThumb(id);
        compositeDisplay(null, nextLayers);
        setIsDirty(true);
      };
      img.src = dataUrl;
    },
    [canvasSize.height, canvasSize.width, compositeDisplay, layers, pushUndo, updateLayerThumb]
  );

  // Helper to clean up temporary per-stroke canvases without leaking GPU memory
  const releaseStrokeTemps = useCallback(() => {
    clearQuickShapeTimer();
    releaseCanvas(quickShapeBaseRef.current);
    releaseCanvas(alphaLockBaseRef.current);
    releaseCanvas(alphaLockStrokeRef.current);
    releaseCanvas(smudgeCarryRef.current);
    quickShapeBaseRef.current = null;
    alphaLockBaseRef.current = null;
    alphaLockStrokeRef.current = null;
    smudgeCarryRef.current = null;
  }, [clearQuickShapeTimer]);

  // Safety net: if a touch/pen pointer ends outside the viewport, reset stuck states
  useEffect(() => {
    const resetStuck = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId);
      if (activePointersRef.current.size < 2 && pinchRef.current) {
        pinchRef.current = null;
      }
      if (strokeRef.current.active && activePointersRef.current.size === 0) {
        strokeRef.current.active = false;
        strokeRef.current.mode = 'none';
        strokeRef.current.snappedShape = null;
        strokeRef.current.rawPoints = [];
        strokeRef.current.pointHistory = [];
        releaseStrokeTemps();
      }
    };
    const onBlur = () => {
      activePointersRef.current.clear();
      pinchRef.current = null;
      strokeRef.current.active = false;
      strokeRef.current.mode = 'none';
      releaseStrokeTemps();
    };
    window.addEventListener('pointercancel', resetStuck);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('pointercancel', resetStuck);
      window.removeEventListener('blur', onBlur);
    };
  }, [releaseStrokeTemps]);

  // Pointer handlers for main viewport (with smooth two-finger pinch zoom/pan/rotate)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!ready) return;

    // A pen or mouse click clears any orphaned ghost touch entries so drawing never locks up
    if (e.pointerType !== 'touch' && activePointersRef.current.size > 0) {
      activePointersRef.current.clear();
      pinchRef.current = null;
    }

    if (e.pointerType === 'touch') {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointersRef.current.size === 2) {
        const pts = Array.from(activePointersRef.current.values());
        const p1 = pts[0];
        const p2 = pts[1];
        const startDist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
        const startMid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const startAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

        // Cancel accidental single-finger stroke triggered just before second finger landed
        releaseStrokeTemps();
        if (strokeRef.current.active && (strokeRef.current.mode === 'draw' || strokeRef.current.mode === 'quickshape')) {
          handleUndo();
          releaseHistoryEntry(redoRef.current.pop());
          setRedoCount(redoRef.current.length);
        }
        strokeRef.current.active = false;
        strokeRef.current.mode = 'none';
        strokeRef.current.snappedShape = null;
        setShapePreview(null);

        pinchRef.current = {
          active: true,
          startDist,
          startMid,
          startAngle,
          startZoom: zoom,
          startPan: { ...pan },
          startRotation: rotation,
          rotateUnlocked: false,
        };
        safeSetPointerCapture(e.currentTarget, e.pointerId);
        return;
      }
      if (activePointersRef.current.size > 2) {
        return;
      }
    }

    if (e.button === 1 || spacePressed) {
      strokeRef.current = {
        ...strokeRef.current,
        active: true,
        mode: 'pan',
        panStartClient: { x: e.clientX, y: e.clientY },
        panOrigin: { ...pan },
      };
      safeSetPointerCapture(e.currentTarget, e.pointerId);
      return;
    }
    if (e.button !== 0) return;

    const pt = clientToCanvas(e.clientX, e.clientY);

    // Drag perspective vanishing points if visible
    if (guides.perspective !== 'none') {
      const hy = guides.horizonY * canvasSize.height;
      const v1x = guides.vp1X * canvasSize.width;
      const v2x = guides.vp2X * canvasSize.width;
      const hitDist = 18 / zoom;
      if (Math.hypot(pt.x - v1x, pt.y - hy) < hitDist) {
        strokeRef.current = { ...strokeRef.current, active: true, mode: 'vp1' };
        safeSetPointerCapture(e.currentTarget, e.pointerId);
        return;
      }
      if (guides.perspective === '2-point' && Math.hypot(pt.x - v2x, pt.y - hy) < hitDist) {
        strokeRef.current = { ...strokeRef.current, active: true, mode: 'vp2' };
        safeSetPointerCapture(e.currentTarget, e.pointerId);
        return;
      }
    }

    // Active transform handle interaction
    if (tool === 'transform' && transformState) {
      const { cx, cy, width: tw, height: th } = transformState;
      const hit = 20 / zoom;
      const dx = pt.x - cx;
      const dy = pt.y - cy;
      let handle: 'body' | 'nw' | 'ne' | 'sw' | 'se' | 'rot' = 'body';
      if (Math.hypot(dx, dy + th / 2 + 28 / zoom) < hit) handle = 'rot';
      else if (Math.hypot(dx + tw / 2, dy + th / 2) < hit) handle = 'nw';
      else if (Math.hypot(dx - tw / 2, dy + th / 2) < hit) handle = 'ne';
      else if (Math.hypot(dx + tw / 2, dy - th / 2) < hit) handle = 'sw';
      else if (Math.hypot(dx - tw / 2, dy - th / 2) < hit) handle = 'se';

      strokeRef.current = {
        ...strokeRef.current,
        active: true,
        mode: 'transform',
        startX: pt.x,
        startY: pt.y,
        transformHandle: handle,
        transformOrigin: { ...transformState },
      };
      safeSetPointerCapture(e.currentTarget, e.pointerId);
      return;
    }

    if (tool === 'eyedropper') {
      const d = displayCanvasRef.current;
      const ctx = d?.getContext('2d');
      if (d && ctx) {
        try {
          const px = ctx.getImageData(
            Math.max(0, Math.min(d.width - 1, Math.floor(pt.x))),
            Math.max(0, Math.min(d.height - 1, Math.floor(pt.y))),
            1,
            1
          ).data;
          handleSelectColor(rgbToHex({ r: px[0], g: px[1], b: px[2] }), true);
        } catch {
          // ignore
        }
      }
      setTool('brush');
      return;
    }

    if (tool === 'fill') {
      const c = getEditableLayerCanvas();
      if (!c) {
        const l = layers.find((x) => x.id === activeLayerId);
        if (l?.locked) flashQuickShapeNotice('Qat kilidlidir');
        else if (l?.type === 'text') flashQuickShapeNotice('Mətn qatını əvvəlcə Rasterize edin');
        else if (l?.type === 'group') flashQuickShapeNotice('Əvvəlcə rəsm qatı seçin');
        return;
      }
      const activeObj = layers.find((l) => l.id === activeLayerId);
      pushUndo(activeLayerId);
      const refCanvas = fillSampleAll ? buildFillReferenceCanvas() : undefined;
      try {
        floodFillCanvas(c, pt.x, pt.y, brush.color, brush.opacity, fillTolerance, selection, {
          referenceCanvas: refCanvas,
          expandPx: fillExpand,
          alphaLock: Boolean(activeObj?.alphaLock),
        });
      } finally {
        releaseCanvas(refCanvas);
      }
      updateLayerThumb(activeLayerId);
      compositeDisplay();
      setIsDirty(true);
      return;
    }

    if (tool === 'select-rect') {
      strokeRef.current = {
        ...strokeRef.current,
        active: true,
        mode: 'select-rect',
        startX: pt.x,
        startY: pt.y,
      };
      setSelection({ type: 'rect', rect: { x: pt.x, y: pt.y, w: 0, h: 0 } });
      safeSetPointerCapture(e.currentTarget, e.pointerId);
      return;
    }

    if (tool === 'select-lasso') {
      const pts = [pt];
      strokeRef.current = {
        ...strokeRef.current,
        active: true,
        mode: 'select-lasso',
        lassoPts: pts,
      };
      setSelection({ type: 'lasso', points: pts });
      safeSetPointerCapture(e.currentTarget, e.pointerId);
      return;
    }

    if (tool === 'crop') {
      strokeRef.current = {
        ...strokeRef.current,
        active: true,
        mode: 'crop',
        startX: pt.x,
        startY: pt.y,
      };
      setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
      safeSetPointerCapture(e.currentTarget, e.pointerId);
      return;
    }

    if (tool === 'move') {
      const c = getEditableLayerCanvas();
      if (!c) {
        const l = layers.find((x) => x.id === activeLayerId);
        if (l?.locked) flashQuickShapeNotice('Qat kilidlidir');
        else if (l?.type === 'text') flashQuickShapeNotice('Mətn qatını əvvəlcə Rasterize edin');
        else if (l?.type === 'group') flashQuickShapeNotice('Əvvəlcə rəsm qatı seçin');
        return;
      }
      pushUndo(activeLayerId);
      strokeRef.current = {
        ...strokeRef.current,
        active: true,
        mode: 'move',
        startX: pt.x,
        startY: pt.y,
        moveBaseCanvas: cloneCanvas(c),
      };
      safeSetPointerCapture(e.currentTarget, e.pointerId);
      return;
    }

    if (isShapeTool(tool)) {
      setShowShapesMenu(false);
      strokeRef.current = {
        ...strokeRef.current,
        active: true,
        mode: 'shape',
        startX: pt.x,
        startY: pt.y,
      };
      setShapePreview({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y, kind: tool });
      safeSetPointerCapture(e.currentTarget, e.pointerId);
      return;
    }

    // Brush or Eraser
    const c = getEditableLayerCanvas();
    if (!c) {
      const l = layers.find((x) => x.id === activeLayerId);
      if (l?.locked) flashQuickShapeNotice('Qat kilidlidir — kilidi açın');
      else if (l?.type === 'text') flashQuickShapeNotice('Mətn qatını çəkmək üçün Rasterize edin');
      else if (l?.type === 'group') flashQuickShapeNotice('Qovluqda çəkmək olmaz — rəsm qatı seçin');
      return;
    }
    releaseStrokeTemps();
    pushUndo(activeLayerId);

    const activeObj = layers.find((l) => l.id === activeLayerId);
    const useAlphaLock =
      tool === 'brush' &&
      Boolean(activeObj?.alphaLock) &&
      brush.engine !== 'blur' &&
      brush.engine !== 'smudge';

    // Reuse a single pre-stroke base canvas for both Alpha Lock and QuickShape to halve GPU RAM usage
    const needQuickShapeBase =
      tool === 'brush' && quickShapeEnabled && brush.engine !== 'blur' && brush.engine !== 'smudge';
    if (useAlphaLock || needQuickShapeBase) {
      const baseSnap = cloneCanvas(c);
      if (useAlphaLock) {
        alphaLockBaseRef.current = baseSnap;
        alphaLockStrokeRef.current = createBlankCanvas(c.width, c.height);
      }
      if (needQuickShapeBase) {
        quickShapeBaseRef.current = baseSnap;
      }
    }

    // Initialize smudge carry buffer if using Smudge brush
    if (tool === 'brush' && brush.engine === 'smudge') {
      const box = Math.max(8, Math.min(256, Math.ceil(brush.size)));
      const carry = createBlankCanvas(box, box);
      const bctx = carry.getContext('2d');
      if (bctx) {
        try {
          bctx.drawImage(c, pt.x - box / 2, pt.y - box / 2, box, box, 0, 0, box, box);
        } catch {
          // ignore edge sampling errors
        }
      }
      smudgeCarryRef.current = carry;
    }

    const activeBrush = tool === 'eraser' ? effectiveEraserBrush : brush;
    const isNibEntry =
      tool !== 'eraser' &&
      e.pointerType !== 'pen' &&
      (activeBrush.engine === 'gpen' || activeBrush.engine === 'dip-pen');
    const pressure =
      tool === 'eraser'
        ? 1
        : e.pointerType === 'pen' && e.pressure > 0
        ? e.pressure
        : isNibEntry
        ? 0.42
        : 0.94;
    const targetCanvas = alphaLockStrokeRef.current || c;
    const ctx = targetCanvas.getContext('2d');
    if (ctx) {
      ctx.save();
      try {
        applySelectionClip(ctx);
        const downTilt =
          tool !== 'eraser' && e.pointerType === 'pen'
            ? Math.min(1, Math.hypot(e.tiltX || 0, e.tiltY || 0) / 70)
            : 0;
        const pts = getSymmetryPoints(pt.x, pt.y, canvasSize.width, canvasSize.height, guides);
        for (const sp of pts) {
          renderBrushDab({
            ctx,
            x: sp.x,
            y: sp.y,
            prevX: sp.x,
            prevY: sp.y,
            pressure,
            prevPressure: pressure,
            tilt: downTilt,
            brush: activeBrush,
            isEraser: tool === 'eraser',
            seed: strokeRef.current.seedCounter++,
            smudgeBuffer: smudgeCarryRef.current,
          });
        }
      } finally {
        ctx.restore();
      }
      if (alphaLockBaseRef.current && alphaLockStrokeRef.current) {
        applyAlphaLockFromBase(c, alphaLockBaseRef.current, alphaLockStrokeRef.current);
      }
      compositeDisplay();
    }

    strokeRef.current = {
      ...strokeRef.current,
      active: true,
      mode: 'draw',
      startX: pt.x,
      startY: pt.y,
      lastX: pt.x,
      lastY: pt.y,
      smoothX: pt.x,
      smoothY: pt.y,
      remainder: 0,
      lastAngle: ((activeBrush.angle ?? 0) * Math.PI) / 180,
      lastPressure: pressure,
      pointHistory: [{ x: pt.x, y: pt.y }],
      rawPoints: [{ x: pt.x, y: pt.y }],
      holdClient: { x: e.clientX, y: e.clientY },
      snappedShape: null,
    };
    setIsDirty(true);
    safeSetPointerCapture(e.currentTarget, e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' && activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinchRef.current?.active && activePointersRef.current.size >= 2) {
        const pts = Array.from(activePointersRef.current.values());
        const p1 = pts[0];
        const p2 = pts[1];
        const p = pinchRef.current;
        const dist = Math.max(10, Math.hypot(p2.x - p1.x, p2.y - p1.y));
        const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);

        const nextZoom = Math.max(0.08, Math.min(16, p.startZoom * (dist / p.startDist)));
        const vp = viewportRef.current;
        if (vp) {
          const rect = vp.getBoundingClientRect();
          const vcX = rect.left + rect.width / 2;
          const vcY = rect.top + rect.height / 2;
          const ratio = nextZoom / p.startZoom;
          const nextPanX = mid.x - vcX - (p.startMid.x - vcX - p.startPan.x) * ratio;
          const nextPanY = mid.y - vcY - (p.startMid.y - vcY - p.startPan.y) * ratio;
          setPan({ x: nextPanX, y: nextPanY });
        }
        setZoom(nextZoom);

        const deltaDeg = ((angle - p.startAngle) * 180) / Math.PI;
        if (p.rotateUnlocked || Math.abs(deltaDeg) > 10) {
          p.rotateUnlocked = true;
          const normalized = (((p.startRotation + deltaDeg) % 360) + 360) % 360;
          setRotation(normalized);
        }
        return;
      }
    }

    const ptRaw = clientToCanvas(e.clientX, e.clientY);
    if (cursorCoordsRef.current) {
      cursorCoordsRef.current.textContent = `X:${Math.round(ptRaw.x)} Y:${Math.round(ptRaw.y)}`;
    }
    if (cursorCircleRef.current) {
      cursorCircleRef.current.setAttribute('cx', String(ptRaw.x));
      cursorCircleRef.current.setAttribute('cy', String(ptRaw.y));
      cursorCircleRef.current.style.opacity =
        (tool === 'brush' || tool === 'eraser') && !spacePressed ? '1' : '0';
    }
    if (guides.rulerEnabled) {
      setCursorPos({ x: ptRaw.x, y: ptRaw.y, visible: true });
    }

    const s = strokeRef.current;
    if (!s.active) return;

    if (s.mode === 'pan') {
      setPan({
        x: s.panOrigin.x + (e.clientX - s.panStartClient.x),
        y: s.panOrigin.y + (e.clientY - s.panStartClient.y),
      });
      return;
    }

    if (s.mode === 'vp1') {
      setGuides((g) => ({
        ...g,
        vp1X: Math.max(-0.5, Math.min(1.5, ptRaw.x / canvasSize.width)),
        horizonY: Math.max(0.05, Math.min(0.95, ptRaw.y / canvasSize.height)),
      }));
      return;
    }

    if (s.mode === 'vp2') {
      setGuides((g) => ({
        ...g,
        vp2X: Math.max(-0.5, Math.min(1.5, ptRaw.x / canvasSize.width)),
        horizonY: Math.max(0.05, Math.min(0.95, ptRaw.y / canvasSize.height)),
      }));
      return;
    }

    if (s.mode === 'transform' && s.transformOrigin) {
      const o = s.transformOrigin;
      const dx = ptRaw.x - s.startX;
      const dy = ptRaw.y - s.startY;
      let next = { ...o };
      if (s.transformHandle === 'body') {
        next.cx = o.cx + dx;
        next.cy = o.cy + dy;
      } else if (s.transformHandle === 'rot') {
        next.rotation = Math.atan2(ptRaw.y - o.cy, ptRaw.x - o.cx) + Math.PI / 2;
      } else {
        const distNow = Math.hypot(ptRaw.x - o.cx, ptRaw.y - o.cy);
        const distStart = Math.max(10, Math.hypot(s.startX - o.cx, s.startY - o.cy));
        const scale = Math.max(0.1, distNow / distStart);
        next.width = o.width * scale;
        next.height = o.height * scale;
      }
      setTransformState(next);
      compositeDisplay(next);
      return;
    }

    if (s.mode === 'select-rect') {
      setSelection({
        type: 'rect',
        rect: {
          x: Math.min(s.startX, ptRaw.x),
          y: Math.min(s.startY, ptRaw.y),
          w: Math.abs(ptRaw.x - s.startX),
          h: Math.abs(ptRaw.y - s.startY),
        },
      });
      return;
    }

    if (s.mode === 'select-lasso' && s.lassoPts) {
      const last = s.lassoPts[s.lassoPts.length - 1];
      if (Math.hypot(ptRaw.x - last.x, ptRaw.y - last.y) > 4 / zoom) {
        s.lassoPts.push(ptRaw);
        setSelection({ type: 'lasso', points: [...s.lassoPts] });
      }
      return;
    }

    if (s.mode === 'crop') {
      setCropRect({
        x: Math.max(0, Math.min(s.startX, ptRaw.x)),
        y: Math.max(0, Math.min(s.startY, ptRaw.y)),
        w: Math.min(canvasSize.width, Math.abs(ptRaw.x - s.startX)),
        h: Math.min(canvasSize.height, Math.abs(ptRaw.y - s.startY)),
      });
      return;
    }

    if (s.mode === 'move' && s.moveBaseCanvas) {
      const c = layerCanvasesRef.current.get(activeLayerId);
      const ctx = c?.getContext('2d');
      if (c && ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(s.moveBaseCanvas, ptRaw.x - s.startX, ptRaw.y - s.startY);
        compositeDisplay();
        setIsDirty(true);
      }
      return;
    }

    if (s.mode === 'shape' && isShapeTool(tool)) {
      const snapped = snapToRuler(ptRaw.x, ptRaw.y, s.startX, s.startY, guides);
      setShapePreview({ x1: s.startX, y1: s.startY, x2: snapped.x, y2: snapped.y, kind: tool });
      return;
    }

    // Live adjust snapped QuickShape endpoint while holding down
    if (s.mode === 'quickshape' && s.snappedShape && quickShapeBaseRef.current) {
      const c = layerCanvasesRef.current.get(activeLayerId);
      const ctx = c?.getContext('2d');
      if (c && ctx) {
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.drawImage(quickShapeBaseRef.current, 0, 0);
        let nx1 = s.snappedShape.x1;
        let ny1 = s.snappedShape.y1;
        let nx2 = ptRaw.x;
        let ny2 = ptRaw.y;
        if (s.snappedShape.kind === 'line') {
          const ang = Math.abs(Math.atan2(ny2 - ny1, nx2 - nx1) * (180 / Math.PI));
          if (ang < 5 || ang > 175) ny2 = ny1;
          else if (Math.abs(ang - 90) < 5) nx2 = nx1;
        }
        const drawSingle = (ax: number, ay: number, bx: number, by: number) => {
          ctx.save();
          applySelectionClip(ctx);
          ctx.globalAlpha = Math.max(0.15, brush.opacity);
          ctx.strokeStyle = brush.color;
          ctx.fillStyle = brush.color;
          ctx.lineWidth = Math.max(1.5, brush.size);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.globalCompositeOperation = (brush.blendMode as GlobalCompositeOperation) || 'source-over';
          drawShapeOnCanvas(ctx, ax, ay, bx, by, s.snappedShape!.kind, false);
          ctx.restore();
        };
        const ptsA = getSymmetryPoints(nx1, ny1, canvasSize.width, canvasSize.height, guides);
        const ptsB = getSymmetryPoints(nx2, ny2, canvasSize.width, canvasSize.height, guides);
        for (let i = 0; i < ptsA.length; i++) {
          drawSingle(ptsA[i].x, ptsA[i].y, ptsB[i].x, ptsB[i].y);
        }
        scheduleComposite();
      }
      return;
    }

    if (s.mode === 'draw') {
      const c = layerCanvasesRef.current.get(activeLayerId);
      const drawCanvas = alphaLockStrokeRef.current || c;
      const ctx = drawCanvas?.getContext('2d');
      if (!c || !ctx) return;

      const activeBrush = tool === 'eraser' ? effectiveEraserBrush : brush;

      // Reset hold-to-snap timer whenever pointer moves meaningfully
      if (tool === 'brush' && quickShapeEnabled && brush.engine !== 'blur' && brush.engine !== 'smudge') {
        const moveFromHold = Math.hypot(e.clientX - s.holdClient.x, e.clientY - s.holdClient.y);
        if (moveFromHold > 7) {
          s.holdClient = { x: e.clientX, y: e.clientY };
          clearQuickShapeTimer();
          quickShapeTimerRef.current = window.setTimeout(() => {
            trySnapQuickShape();
          }, 520);
        }
      }

      // Consume coalesced high-frequency stylus/mouse events for silky curves
      const nativeEv = e.nativeEvent as PointerEvent;
      const coalesced =
        typeof nativeEv.getCoalescedEvents === 'function' ? nativeEv.getCoalescedEvents() : [];
      const events: Array<{ clientX: number; clientY: number; pointerType: string; pressure: number; tiltX: number; tiltY: number }> =
        coalesced.length > 0
          ? coalesced.map((ce) => ({
              clientX: ce.clientX,
              clientY: ce.clientY,
              pointerType: ce.pointerType,
              pressure: ce.pressure,
              tiltX: ce.tiltX || 0,
              tiltY: ce.tiltY || 0,
            }))
          : [
              {
                clientX: e.clientX,
                clientY: e.clientY,
                pointerType: e.pointerType,
                pressure: e.pressure,
                tiltX: e.tiltX || 0,
                tiltY: e.tiltY || 0,
              },
            ];

      const stab = Math.max(0, Math.min(0.95, activeBrush.stabilization));
      const lerp = 1 - stab * 0.85;
      const smoothAmt = Math.max(0, Math.min(1, activeBrush.smoothing ?? 0.3));
      const windowSize = Math.max(1, Math.round(1 + smoothAmt * 5));
      const step = Math.max(
        0.75,
        activeBrush.size * Math.max(0.03, tool === 'eraser' ? 0.08 : activeBrush.spacing)
      );
      let drewAny = false;

      ctx.save();
      applySelectionClip(ctx);

      for (const ev of events) {
        const ptEv = clientToCanvas(ev.clientX, ev.clientY);
        const target = snapToRuler(ptEv.x, ptEv.y, s.startX, s.startY, guides);

        // Track raw stroke points for QuickShape recognition
        const lastRaw = s.rawPoints[s.rawPoints.length - 1];
        if (!lastRaw || Math.hypot(target.x - lastRaw.x, target.y - lastRaw.y) > 3.5) {
          s.rawPoints.push({ x: target.x, y: target.y });
          if (s.rawPoints.length > 600) s.rawPoints.shift();
        }

        // Step 1: Lazy-string / jitter stabilization
        const stabX = s.smoothX + (target.x - s.smoothX) * lerp;
        const stabY = s.smoothY + (target.y - s.smoothY) * lerp;

        // Step 2: Weighted curve smoothing
        s.pointHistory.push({ x: stabX, y: stabY });
        if (s.pointHistory.length > windowSize) {
          s.pointHistory.shift();
        }
        let sx = 0;
        let sy = 0;
        let totalW = 0;
        for (let hi = 0; hi < s.pointHistory.length; hi++) {
          const w = hi + 1;
          sx += s.pointHistory[hi].x * w;
          sy += s.pointHistory[hi].y * w;
          totalW += w;
        }
        sx = totalW > 0 ? sx / totalW : stabX;
        sy = totalW > 0 ? sy / totalW : stabY;

        const dx = sx - s.lastX;
        const dy = sy - s.lastY;
        const dist = Math.hypot(dx, dy);

        // Smooth velocity-responsive pressure curve for seamless real-nib tapering
        const isPen = ev.pointerType === 'pen';
        let targetPressure = 0.94;
        if (tool === 'eraser') {
          targetPressure = 1;
        } else if (isPen && ev.pressure > 0) {
          targetPressure = ev.pressure;
        } else if (
          activeBrush.engine === 'gpen' ||
          activeBrush.engine === 'dip-pen' ||
          activeBrush.engine === 'calligraphy'
        ) {
          const speedRatio = Math.min(1, dist / 26);
          targetPressure = Math.max(0.28, 0.98 - speedRatio * 0.6);
        } else if (
          activeBrush.engine === 'pencil-hb' ||
          activeBrush.engine === 'pencil-2b' ||
          activeBrush.engine === 'pencil-4b' ||
          activeBrush.engine === 'pencil-6b' ||
          activeBrush.engine === 'watercolor'
        ) {
          const speedRatio = Math.min(1, dist / 32);
          targetPressure = Math.max(0.45, 0.94 - speedRatio * 0.42);
        }
        const prevP = s.lastPressure;
        const basePressure =
          tool === 'eraser' ? 1 : prevP + (targetPressure - prevP) * (isPen ? 0.68 : 0.42);
        const tiltMag = isPen ? Math.min(1, Math.hypot(ev.tiltX, ev.tiltY) / 70) : 0;
        const dabBrush = activeBrush;

        if (dist > 0.35) {
          const targetAngle = Math.atan2(dy, dx);
          let delta = targetAngle - s.lastAngle;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          s.lastAngle += delta * 0.45;
        }

        // Exact arc-length accumulator (never drops or skips dabs on slow strokes!)
        if (tool === 'eraser' && dist >= 0.5) {
          // Eraser uses seamless capsule segments for instant gap-free erasing
          drewAny = true;
          const pts = getSymmetryPoints(sx, sy, canvasSize.width, canvasSize.height, guides);
          const prevPts = getSymmetryPoints(s.lastX, s.lastY, canvasSize.width, canvasSize.height, guides);
          for (let i = 0; i < pts.length; i++) {
            renderBrushDab({
              ctx,
              x: pts[i].x,
              y: pts[i].y,
              prevX: prevPts[i].x,
              prevY: prevPts[i].y,
              pressure: 1,
              prevPressure: 1,
              brush: dabBrush,
              isEraser: true,
              seed: s.seedCounter++,
            });
          }
          s.lastX = sx;
          s.lastY = sy;
          s.lastPressure = 1;
          s.remainder = 0;
        } else if (dist >= step) {
          drewAny = true;
          const stepsCount = Math.max(1, Math.floor(dist / step));
          let prevX = s.lastX;
          let prevY = s.lastY;
          let stepPrevP = prevP;
          for (let k = 1; k <= stepsCount; k++) {
            const t = (k * step) / dist;
            const px = s.lastX + dx * t;
            const py = s.lastY + dy * t;
            const stepP = prevP + (basePressure - prevP) * t;
            const pts = getSymmetryPoints(px, py, canvasSize.width, canvasSize.height, guides);
            const prevPts = getSymmetryPoints(prevX, prevY, canvasSize.width, canvasSize.height, guides);
            for (let i = 0; i < pts.length; i++) {
              renderBrushDab({
                ctx,
                x: pts[i].x,
                y: pts[i].y,
                prevX: prevPts[i].x,
                prevY: prevPts[i].y,
                pressure: stepP,
                prevPressure: stepPrevP,
                tilt: tiltMag,
                brush: dabBrush,
                isEraser: false,
                seed: s.seedCounter++,
                smudgeBuffer: smudgeCarryRef.current,
                strokeAngle: s.lastAngle,
              });
            }
            prevX = px;
            prevY = py;
            stepPrevP = stepP;
          }
          // Anchor lastX/lastY & lastPressure to the exact last stamped dab
          s.lastX = prevX;
          s.lastY = prevY;
          s.lastPressure = stepPrevP;
        }

        s.smoothX = stabX;
        s.smoothY = stabY;
      }

      ctx.restore();
      if (drewAny) {
        if (alphaLockBaseRef.current && alphaLockStrokeRef.current) {
          applyAlphaLockFromBase(c, alphaLockBaseRef.current, alphaLockStrokeRef.current);
        }
        scheduleComposite();
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    clearQuickShapeTimer();

    // Remove pointerId for ALL pointer types so no ghost pointer ever gets stuck
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2 && pinchRef.current) {
      pinchRef.current = null;
      safeReleasePointerCapture(e.currentTarget, e.pointerId);
      if (!strokeRef.current.active) return;
    }

    const s = strokeRef.current;
    if (!s.active) {
      safeReleasePointerCapture(e.currentTarget, e.pointerId);
      return;
    }

    try {
      if (s.mode === 'shape' && shapePreview) {
        commitShape(shapePreview.x1, shapePreview.y1, shapePreview.x2, shapePreview.y2, shapePreview.kind ?? tool);
        setShapePreview(null);
      } else if (s.mode === 'quickshape') {
        updateLayerThumb(activeLayerId);
        setIsDirty(true);
      } else if (s.mode === 'draw') {
        // Flush final tail dab to exact cursor release point so stabilized strokes never stop short
        const c = layerCanvasesRef.current.get(activeLayerId);
        const drawCanvas = alphaLockStrokeRef.current || c;
        const ctx = drawCanvas?.getContext('2d');
        if (c && ctx) {
          const ptEnd = clientToCanvas(e.clientX, e.clientY);
          const end = snapToRuler(ptEnd.x, ptEnd.y, s.startX, s.startY, guides);
          const dTail = Math.hypot(end.x - s.lastX, end.y - s.lastY);
          if (dTail > 1) {
            const activeBrush = tool === 'eraser' ? effectiveEraserBrush : brush;
            const step = Math.max(1, activeBrush.size * Math.max(0.05, tool === 'eraser' ? 0.1 : activeBrush.spacing));
            const n = Math.min(24, Math.max(1, Math.ceil(dTail / step)));
            ctx.save();
            try {
              applySelectionClip(ctx);
              let px = s.lastX;
              let py = s.lastY;
              let prevTailP = s.lastPressure;
              const isNibExit =
                tool !== 'eraser' &&
                (activeBrush.engine === 'gpen' ||
                  activeBrush.engine === 'dip-pen' ||
                  activeBrush.engine === 'calligraphy');
              const endTailP = tool === 'eraser' ? 1 : isNibExit ? Math.min(0.22, s.lastPressure * 0.45) : Math.min(0.75, s.lastPressure);
              for (let i = 1; i <= n; i++) {
                const t = i / n;
                const nx = s.lastX + (end.x - s.lastX) * t;
                const ny = s.lastY + (end.y - s.lastY) * t;
                const curTailP = s.lastPressure + (endTailP - s.lastPressure) * t;
                const pts = getSymmetryPoints(nx, ny, canvasSize.width, canvasSize.height, guides);
                const prevPts = getSymmetryPoints(px, py, canvasSize.width, canvasSize.height, guides);
                for (let j = 0; j < pts.length; j++) {
                  renderBrushDab({
                    ctx,
                    x: pts[j].x,
                    y: pts[j].y,
                    prevX: prevPts[j].x,
                    prevY: prevPts[j].y,
                    pressure: curTailP,
                    prevPressure: prevTailP,
                    brush: activeBrush,
                    isEraser: tool === 'eraser',
                    seed: s.seedCounter++,
                    smudgeBuffer: smudgeCarryRef.current,
                    strokeAngle: s.lastAngle,
                  });
                }
                px = nx;
                py = ny;
                prevTailP = curTailP;
              }
            } finally {
              ctx.restore();
            }
            if (alphaLockBaseRef.current && alphaLockStrokeRef.current) {
              applyAlphaLockFromBase(c, alphaLockBaseRef.current, alphaLockStrokeRef.current);
            }
            compositeDisplay();
          }
        }
        updateLayerThumb(activeLayerId);
        setIsDirty(true);
      } else if (s.mode === 'move') {
        releaseCanvas(s.moveBaseCanvas);
        s.moveBaseCanvas = undefined;
        updateLayerThumb(activeLayerId);
        setIsDirty(true);
      } else if (s.mode === 'select-rect' && selection?.rect && (selection.rect.w < 3 || selection.rect.h < 3)) {
        setSelection(null);
      } else if (s.mode === 'select-lasso') {
        const pts = s.lassoPts ?? [];
        if (pts.length < 3) {
          setSelection(null);
        } else {
          let minX = Infinity;
          let minY = Infinity;
          let maxX = -Infinity;
          let maxY = -Infinity;
          for (const p of pts) {
            if (p.x < minX) minX = p.x;
            if (p.y < minY) minY = p.y;
            if (p.x > maxX) maxX = p.x;
            if (p.y > maxY) maxY = p.y;
          }
          if (Math.hypot(maxX - minX, maxY - minY) < 8) {
            setSelection(null);
          }
        }
      }
    } finally {
      s.active = false;
      s.mode = 'none';
      s.snappedShape = null;
      s.rawPoints = [];
      s.pointHistory = [];
      releaseCanvas(s.moveBaseCanvas);
      s.moveBaseCanvas = undefined;
      releaseStrokeTemps();
      safeReleasePointerCapture(e.currentTarget, e.pointerId);
    }
  };

  // Native non-passive wheel listener for smooth mouse-wheel & trackpad two-finger pinch zoom around cursor
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (e.shiftKey && !e.ctrlKey) {
        setRotation((r) => (((r + (e.deltaY > 0 ? 5 : -5)) % 360) + 360) % 360);
        return;
      }
      const rect = vp.getBoundingClientRect();
      const vcX = rect.left + rect.width / 2;
      const vcY = rect.top + rect.height / 2;
      const factor = e.ctrlKey ? Math.exp(-e.deltaY * 0.012) : e.deltaY < 0 ? 1.12 : 0.89;
      setZoom((prevZoom) => {
        const nextZoom = Math.max(0.08, Math.min(16, prevZoom * factor));
        const ratio = nextZoom / prevZoom;
        setPan((prevPan) => ({
          x: e.clientX - vcX - (e.clientX - vcX - prevPan.x) * ratio,
          y: e.clientY - vcY - (e.clientY - vcY - prevPan.y) * ratio,
        }));
        return nextZoom;
      });
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [ready]);

  // Layer Manager operations
  const handleAddTypedLayer = (kind: 'layer' | 'text' | 'background') => {
    pushUndo();
    const id = `${kind}-${Date.now()}`;
    const c = createBlankCanvas(canvasSize.width, canvasSize.height);
    const active = layers.find((l) => l.id === activeLayerId);
    let newLayer: Layer;

    if (kind === 'text') {
      newLayer = {
        id,
        name: `Text ${layers.filter((l) => l.type === 'text').length + 1}`,
        type: 'text',
        parentId: active?.type === 'group' ? active.id : active?.parentId ?? null,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'source-over',
        clipped: false,
        textContent: 'MOSUNUS',
        textColor: brush.color,
        textSize: Math.max(24, Math.round(Math.min(canvasSize.width, canvasSize.height) * 0.08)),
        textFont: 'Inter, system-ui, sans-serif',
        textAlign: 'center',
      };
      renderTextLayerCanvas(c, newLayer);
    } else if (kind === 'background') {
      const color = bgType === 'transparent' ? '#FFFFFF' : bgColor || '#FFFFFF';
      repaintBackgroundLayerCanvas(c, color);
      newLayer = {
        id,
        name: `Background ${layers.filter((l) => l.type === 'background').length + 1}`,
        type: 'background',
        parentId: null,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'source-over',
        clipped: false,
        bgColor: color,
      };
    } else {
      newLayer = {
        id,
        name: `Layer ${layers.filter((l) => l.type === 'layer').length + 1}`,
        type: 'layer',
        parentId: active?.type === 'group' ? active.id : active?.parentId ?? null,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'source-over',
        clipped: false,
      };
    }

    layerCanvasesRef.current.set(id, c);
    const next = kind === 'background' ? [newLayer, ...layers] : [...layers, newLayer];
    setLayers(next);
    setActiveLayerId(id);
    updateLayerThumb(id);
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleAddGroup = () => {
    pushUndo();
    const id = `group-${Date.now()}`;
    const newGroup: Layer = {
      id,
      name: `Group ${layers.filter((l) => l.type === 'group').length + 1}`,
      type: 'group',
      parentId: null,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      clipped: false,
      collapsed: false,
    };
    setLayers([...layers, newGroup]);
    setActiveLayerId(id);
    setIsDirty(true);
  };

  const handleUpdateLayer = (id: string, patch: Partial<Layer>) => {
    const next = layers.map((l) => {
      if (l.id !== id) return l;
      const updated = { ...l, ...patch };
      if (
        updated.type === 'text' &&
        (patch.textContent !== undefined ||
          patch.textColor !== undefined ||
          patch.textSize !== undefined ||
          patch.textFont !== undefined ||
          patch.textAlign !== undefined ||
          patch.textX !== undefined ||
          patch.textY !== undefined)
      ) {
        const c = layerCanvasesRef.current.get(id);
        if (c) {
          renderTextLayerCanvas(c, updated);
          updateLayerThumb(id);
        }
      }
      if (updated.type === 'background' && patch.bgColor !== undefined) {
        const c = layerCanvasesRef.current.get(id);
        if (c) {
          repaintBackgroundLayerCanvas(c, updated.bgColor);
          updateLayerThumb(id);
        }
      }
      return updated;
    });
    setLayers(next);
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleRasterizeText = (id: string) => {
    const target = layers.find((l) => l.id === id);
    if (!target || target.type !== 'text') return;
    pushUndo();
    const c = layerCanvasesRef.current.get(id);
    if (c) {
      renderTextLayerCanvas(c, target);
      updateLayerThumb(id);
    }
    const next = layers.map((l) => (l.id === id ? { ...l, type: 'layer' as const } : l));
    setLayers(next);
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleDuplicateLayer = (id: string) => {
    const src = layers.find((l) => l.id === id);
    if (!src) return;
    pushUndo();
    const newId = `${src.type}-${Date.now()}`;
    if (src.type !== 'group') {
      const c = layerCanvasesRef.current.get(src.id);
      layerCanvasesRef.current.set(newId, c ? cloneCanvas(c) : createBlankCanvas(canvasSize.width, canvasSize.height));
      updateLayerThumb(newId);
    }
    const idx = layers.findIndex((l) => l.id === id);
    const dup: Layer = { ...src, id: newId, name: `${src.name} Copy` };
    const next = [...layers];
    next.splice(idx + 1, 0, dup);
    setLayers(next);
    setActiveLayerId(newId);
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleDeleteLayer = (id: string) => {
    const drawableCount = layers.filter((l) => l.type !== 'group').length;
    const target = layers.find((l) => l.id === id);
    if (!target) return;
    if (target.type !== 'group' && drawableCount <= 1) {
      setConfirmClearLayer(true);
      return;
    }
    pushUndo();
    const next = layers.filter((l) => l.id !== id).map((l) => (l.parentId === id ? { ...l, parentId: null } : l));
    layerCanvasesRef.current.delete(id);
    setLayers(next);
    if (activeLayerId === id) {
      setActiveLayerId(next[next.length - 1]?.id ?? '');
    }
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleMoveLayer = (id: string, dir: 'up' | 'down') => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx < 0) return;
    const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= layers.length) return;
    pushUndo();
    const next = [...layers];
    const [item] = next.splice(idx, 1);
    next.splice(targetIdx, 0, item);
    setLayers(next);
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleReorderLayer = (sourceId: string, targetId: string) => {
    const from = layers.findIndex((l) => l.id === sourceId);
    const to = layers.findIndex((l) => l.id === targetId);
    if (from < 0 || to < 0 || from === to) return;
    const target = layers[to];
    pushUndo();
    const next = [...layers];
    const [item] = next.splice(from, 1);
    const updatedItem: Layer =
      item.type !== 'group' && target.type === 'group'
        ? { ...item, parentId: target.id }
        : item.type !== 'group'
        ? { ...item, parentId: target.parentId ?? null }
        : item;
    const insertIdx = next.findIndex((l) => l.id === targetId);
    next.splice(insertIdx >= 0 ? insertIdx : to, 0, updatedItem);
    setLayers(next);
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleMergeDown = (id: string) => {
    const idx = layers.findIndex((l) => l.id === id);
    if (idx <= 0) return;
    const upper = layers[idx];
    let lowerIdx = idx - 1;
    while (lowerIdx >= 0 && layers[lowerIdx].type === 'group') lowerIdx--;
    if (lowerIdx < 0 || upper.type === 'group') return;
    const lower = layers[lowerIdx];
    const upperC = layerCanvasesRef.current.get(upper.id);
    const lowerC = layerCanvasesRef.current.get(lower.id);
    if (!upperC || !lowerC) return;

    pushUndo();
    const ctx = lowerC.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.globalAlpha = upper.opacity;
      ctx.globalCompositeOperation = (upper.blendMode as GlobalCompositeOperation) || 'source-over';
      ctx.drawImage(upperC, 0, 0);
      ctx.restore();
    }
    layerCanvasesRef.current.delete(upper.id);
    const next = layers.filter((l) => l.id !== upper.id).map((l) =>
      l.id === lower.id && l.type === 'text' ? { ...l, type: 'layer' as const } : l
    );
    setLayers(next);
    setActiveLayerId(lower.id);
    updateLayerThumb(lower.id);
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleMergeVisible = () => {
    const hiddenGroupIds = new Set(
      layers.filter((l) => l.type === 'group' && !l.visible).map((l) => l.id)
    );
    const visibleDrawables = layers.filter(
      (l) => l.type !== 'group' && l.visible && !(l.parentId && hiddenGroupIds.has(l.parentId))
    );
    if (visibleDrawables.length < 2) return;

    pushUndo();
    const w = canvasSize.width;
    const h = canvasSize.height;
    const merged = createBlankCanvas(w, h);
    const mctx = merged.getContext('2d');
    if (mctx) {
      let i = 0;
      while (i < layers.length) {
        const layer = layers[i];
        if (layer.type === 'group' || !layer.visible || (layer.parentId && hiddenGroupIds.has(layer.parentId))) {
          i++;
          continue;
        }
        const clippedChain: Layer[] = [];
        let j = i + 1;
        while (j < layers.length && layers[j].type !== 'group' && layers[j].clipped) {
          clippedChain.push(layers[j]);
          j++;
        }
        const baseC = layerCanvasesRef.current.get(layer.id);
        if (!baseC) {
          i = j;
          continue;
        }
        if (clippedChain.length === 0) {
          mctx.save();
          mctx.globalAlpha = layer.opacity;
          mctx.globalCompositeOperation = (layer.blendMode as GlobalCompositeOperation) || 'source-over';
          mctx.drawImage(baseC, 0, 0);
          mctx.restore();
        } else {
          const buf = createBlankCanvas(w, h);
          const bctx = buf.getContext('2d');
          if (bctx) {
            bctx.drawImage(baseC, 0, 0);
            for (const child of clippedChain) {
              if (!child.visible || (child.parentId && hiddenGroupIds.has(child.parentId))) continue;
              const childC = layerCanvasesRef.current.get(child.id);
              if (!childC) continue;
              bctx.save();
              bctx.globalCompositeOperation = 'source-atop';
              bctx.globalAlpha = child.opacity;
              bctx.drawImage(childC, 0, 0);
              bctx.restore();
            }
          }
          mctx.save();
          mctx.globalAlpha = layer.opacity;
          mctx.globalCompositeOperation = (layer.blendMode as GlobalCompositeOperation) || 'source-over';
          mctx.drawImage(buf, 0, 0);
          mctx.restore();
        }
        i = j;
      }
    }

    const mergedIds = new Set(visibleDrawables.map((l) => l.id));
    for (const id of mergedIds) {
      layerCanvasesRef.current.delete(id);
    }
    const newId = `layer-${Date.now()}`;
    layerCanvasesRef.current.set(newId, merged);
    const mergedLayer: Layer = {
      id: newId,
      name: 'Merged Layer',
      type: 'layer',
      parentId: null,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      clipped: false,
    };
    const remaining = layers.filter((l) => !mergedIds.has(l.id));
    const next = [...remaining, mergedLayer];
    setLayers(next);
    setActiveLayerId(newId);
    setLayerThumbs((prev) => {
      const copy = { ...prev };
      mergedIds.forEach((id) => delete copy[id]);
      copy[newId] = makeThumb(merged, 56);
      return copy;
    });
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  const handleFlattenAll = () => {
    pushUndo();
    const w = canvasSize.width;
    const h = canvasSize.height;
    const flat = createBlankCanvas(w, h);
    const ctx = flat.getContext('2d');
    if (ctx) {
      const hiddenGroupIds = new Set(
        layers.filter((l) => l.type === 'group' && !l.visible).map((l) => l.id)
      );
      let i = 0;
      while (i < layers.length) {
        const l = layers[i];
        if (l.type === 'group' || !l.visible || (l.parentId && hiddenGroupIds.has(l.parentId))) {
          i++;
          continue;
        }
        const clippedChain: Layer[] = [];
        let j = i + 1;
        while (j < layers.length && layers[j].type !== 'group' && layers[j].clipped) {
          clippedChain.push(layers[j]);
          j++;
        }
        const c = layerCanvasesRef.current.get(l.id);
        if (!c) {
          i = j;
          continue;
        }
        if (clippedChain.length === 0) {
          ctx.save();
          ctx.globalAlpha = l.opacity;
          ctx.globalCompositeOperation = (l.blendMode as GlobalCompositeOperation) || 'source-over';
          ctx.drawImage(c, 0, 0);
          ctx.restore();
        } else {
          const buf = createBlankCanvas(w, h);
          const bctx = buf.getContext('2d');
          if (bctx) {
            bctx.drawImage(c, 0, 0);
            for (const child of clippedChain) {
              if (!child.visible || (child.parentId && hiddenGroupIds.has(child.parentId))) continue;
              const childC = layerCanvasesRef.current.get(child.id);
              if (!childC) continue;
              bctx.save();
              bctx.globalCompositeOperation = 'source-atop';
              bctx.globalAlpha = child.opacity;
              bctx.drawImage(childC, 0, 0);
              bctx.restore();
            }
          }
          ctx.save();
          ctx.globalAlpha = l.opacity;
          ctx.globalCompositeOperation = (l.blendMode as GlobalCompositeOperation) || 'source-over';
          ctx.drawImage(buf, 0, 0);
          ctx.restore();
        }
        i = j;
      }
    }
    const id = `layer-${Date.now()}`;
    layerCanvasesRef.current = new Map([[id, flat]]);
    const next: Layer[] = [
      {
        id,
        name: 'Flattened Layer',
        type: 'layer',
        parentId: null,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: 'source-over',
        clipped: false,
      },
    ];
    setLayers(next);
    setActiveLayerId(id);
    setLayerThumbs({ [id]: makeThumb(flat, 56) });
    compositeDisplay(null, next);
    setIsDirty(true);
  };

  // Animation frame switching
  const commitCurrentFrameToList = useCallback(
    (list: AnimationFrame[]): AnimationFrame[] => {
      const serialized = layers.map((l) => {
        if (l.type === 'group') return l;
        const c = layerCanvasesRef.current.get(l.id);
        return { ...l, dataUrl: c ? c.toDataURL('image/png') : l.dataUrl };
      });
      const display = displayCanvasRef.current;
      return list.map((f) =>
        f.id === activeFrameId
          ? {
              ...f,
              layers: serialized,
              thumbnailDataUrl: display ? makeThumb(display, 140) : f.thumbnailDataUrl,
            }
          : f
      );
    },
    [activeFrameId, layers]
  );

  const switchToFrame = useCallback(
    async (targetFrameId: string, sourceList?: AnimationFrame[]) => {
      const baseList = sourceList ?? commitCurrentFrameToList(frames);
      const target = baseList.find((f) => f.id === targetFrameId);
      if (!target) return;
      const map = new Map<string, HTMLCanvasElement>();
      const thumbs: Record<string, string> = {};
      for (const l of target.layers) {
        if (l.type === 'group') continue;
        const c = await loadImageToCanvas(l.dataUrl ?? '', canvasSize.width, canvasSize.height);
        map.set(l.id, c);
        thumbs[l.id] = makeThumb(c, 56);
      }
      layerCanvasesRef.current = map;
      setLayerThumbs(thumbs);
      setFrames(baseList);
      setLayers(target.layers);
      setActiveLayerId(target.layers.find((l) => l.type !== 'group')?.id ?? target.layers[0]?.id ?? '');
      setActiveFrameId(target.id);
      await rebuildOnionSkin(baseList, target.id, canvasSize.width, canvasSize.height);
      requestAnimationFrame(() => compositeDisplay(null, target.layers));
    },
    [canvasSize.height, canvasSize.width, commitCurrentFrameToList, compositeDisplay, frames, rebuildOnionSkin]
  );

  const handleAddFrame = () => {
    const savedList = commitCurrentFrameToList(frames);
    const layerId = `layer-${Date.now()}`;
    const frameId = `frame-${Date.now()}`;
    const newFrame: AnimationFrame = {
      id: frameId,
      name: `Frame ${savedList.length + 1}`,
      durationMs: Math.round(1000 / fps),
      layers: [
        {
          id: layerId,
          name: 'Layer 1',
          type: 'layer',
          parentId: null,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: 'source-over',
          clipped: false,
        },
      ],
    };
    const nextList = [...savedList, newFrame];
    setIsDirty(true);
    switchToFrame(frameId, nextList);
  };

  const handleDuplicateFrame = (id: string) => {
    const savedList = commitCurrentFrameToList(frames);
    const src = savedList.find((f) => f.id === id);
    if (!src) return;
    const newFrameId = `frame-${Date.now()}`;
    const clonedLayers = src.layers.map((l, idx) => ({
      ...l,
      id: `${l.type}-${Date.now()}-${idx}`,
    }));
    const dup: AnimationFrame = {
      id: newFrameId,
      name: `${src.name} Copy`,
      durationMs: src.durationMs,
      layers: clonedLayers,
      thumbnailDataUrl: src.thumbnailDataUrl,
    };
    const idx = savedList.findIndex((f) => f.id === id);
    const nextList = [...savedList];
    nextList.splice(idx + 1, 0, dup);
    setIsDirty(true);
    switchToFrame(newFrameId, nextList);
  };

  const handleDeleteFrame = (id: string) => {
    if (frames.length <= 1) return;
    const nextList = frames.filter((f) => f.id !== id);
    if (activeFrameId === id) {
      switchToFrame(nextList[0].id, nextList);
    } else {
      setFrames(nextList);
    }
    setIsDirty(true);
  };

  // Animation Playback Loop
  useEffect(() => {
    if (!isPlaying || frames.length <= 1) return;
    const interval = window.setInterval(() => {
      const idx = frames.findIndex((f) => f.id === activeFrameId);
      const nextIdx = idx + 1;
      if (nextIdx >= frames.length) {
        if (loop) switchToFrame(frames[0].id);
        else setIsPlaying(false);
      } else {
        switchToFrame(frames[nextIdx].id);
      }
    }, Math.max(40, Math.round(1000 / fps)));
    return () => window.clearInterval(interval);
  }, [activeFrameId, fps, frames, isPlaying, loop, switchToFrame]);

  // Export functions
  const handleExportImage = (
    format: 'png' | 'jpeg' | 'webp',
    transparent: boolean,
    quality: number,
    fileName: string
  ) => {
    const out = createBlankCanvas(canvasSize.width, canvasSize.height);
    const ctx = out.getContext('2d');
    if (!ctx) return;

    if (!transparent && (format === 'jpeg' || bgType !== 'transparent')) {
      ctx.fillStyle = bgType === 'transparent' ? '#FFFFFF' : bgColor || '#FFFFFF';
      ctx.fillRect(0, 0, out.width, out.height);
    }

    for (const l of layers) {
      if (l.type === 'group' || !l.visible) continue;
      const c = layerCanvasesRef.current.get(l.id);
      if (!c) continue;
      ctx.save();
      ctx.globalAlpha = l.opacity;
      ctx.globalCompositeOperation = (l.blendMode as GlobalCompositeOperation) || 'source-over';
      ctx.drawImage(c, 0, 0);
      ctx.restore();
    }

    const mime = format === 'jpeg' ? 'image/jpeg' : format === 'webp' ? 'image/webp' : 'image/png';
    const ext = format === 'jpeg' ? 'jpg' : format;
    const link = document.createElement('a');
    link.download = `${fileName.replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'artwork'}.${ext}`;
    link.href = out.toDataURL(mime, quality);
    link.click();
  };

  const handleExportSpriteStrip = async () => {
    const savedList = commitCurrentFrameToList(frames);
    const w = canvasSize.width;
    const h = canvasSize.height;
    const scale = Math.min(1, 512 / Math.max(w, h));
    const fw = Math.round(w * scale);
    const fh = Math.round(h * scale);
    const strip = createBlankCanvas(fw * savedList.length, fh);
    const sctx = strip.getContext('2d');
    if (!sctx) return;
    for (let i = 0; i < savedList.length; i++) {
      for (const l of savedList[i].layers) {
        if (l.type === 'group' || !l.visible || !l.dataUrl) continue;
        const lc = await loadImageToCanvas(l.dataUrl, w, h);
        sctx.save();
        sctx.globalAlpha = l.opacity;
        sctx.drawImage(lc, i * fw, 0, fw, fh);
        sctx.restore();
      }
    }
    const a = document.createElement('a');
    a.download = `${docName}-strip.png`;
    a.href = strip.toDataURL('image/png');
    a.click();
  };

  const handleReorderFrames = (fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= frames.length || toIndex >= frames.length) {
      return;
    }
    const savedList = commitCurrentFrameToList(frames);
    const next = [...savedList];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    setFrames(next);
    setIsDirty(true);
  };

  const handleExportGif = async () => {
    const savedList = commitCurrentFrameToList(frames);
    const w = canvasSize.width;
    const h = canvasSize.height;
    const inputs: Array<{ canvas: HTMLCanvasElement }> = [];
    for (const frame of savedList) {
      const c = createBlankCanvas(w, h, bgType === 'transparent' ? undefined : bgColor || '#FFFFFF');
      const ctx = c.getContext('2d');
      if (ctx) {
        for (const l of frame.layers) {
          if (l.type === 'group' || !l.visible) continue;
          const lc = l.dataUrl ? await loadImageToCanvas(l.dataUrl, w, h) : null;
          if (!lc) continue;
          ctx.save();
          ctx.globalAlpha = l.opacity;
          ctx.globalCompositeOperation = (l.blendMode as GlobalCompositeOperation) || 'source-over';
          ctx.drawImage(lc, 0, 0);
          ctx.restore();
        }
      }
      inputs.push({ canvas: c });
    }
    const blob = encodeAnimatedGif(inputs, fps, 640);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = `${docName.replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'animation'}.gif`;
    a.href = url;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    setSaveNotice('GIF ixrac olundu');
    window.setTimeout(() => setSaveNotice(null), 1800);
  };

  const handleAddTextLayer = () => {
    const clean = textDraft.trim();
    if (!clean) return;
    pushUndo('Add Text');
    const id = `text-${Date.now()}`;
    const newLayer: Layer = {
      id,
      name: clean.slice(0, 18),
      type: 'text',
      parentId: null,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: 'source-over',
      clipped: false,
      textContent: clean,
      textSize: Math.max(12, Math.min(320, textFontSize)),
      textFont: 'Outfit, sans-serif',
      textAlign: 'center',
      textColor: brush.color,
      textX: Math.round(canvasSize.width * 0.5),
      textY: Math.round(canvasSize.height * 0.5),
    };
    const c = createBlankCanvas(canvasSize.width, canvasSize.height);
    renderTextLayerCanvas(c, newLayer);
    layerCanvasesRef.current.set(id, c);
    setLayerThumbs((prev) => ({ ...prev, [id]: makeThumb(c, 56) }));
    const nextLayers = [...layers, newLayer];
    setLayers(nextLayers);
    setActiveLayerId(id);
    setIsDirty(true);
    setShowTextModal(false);
    setSaveNotice('Mətn əlavə olundu');
    window.setTimeout(() => setSaveNotice(null), 1400);
    requestAnimationFrame(() => compositeDisplay(null, nextLayers));
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        setSpacePressed(true);
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((mod && key === 'z' && e.shiftKey) || (mod && key === 'y')) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && key === 's') {
        e.preventDefault();
        triggerManualSave();
        return;
      }
      if (mod && key === 'c') {
        e.preventDefault();
        handleCopy();
        return;
      }
      if (mod && key === 'x') {
        e.preventDefault();
        handleCut();
        return;
      }
      if (mod && key === 'v') {
        e.preventDefault();
        handlePaste();
        return;
      }
      if (mod && key === 'd') {
        e.preventDefault();
        setSelection(null);
        return;
      }
      if (mod && key === 'a') {
        e.preventDefault();
        handleSelectAll();
        return;
      }

      if (mod) return;
      const sc = prefs.shortcuts;
      if (key === sc.brush) setTool('brush');
      else if (key === sc.eraser) setTool('eraser');
      else if (key === sc.fill) setTool('fill');
      else if (key === sc.eyedropper) setTool('eyedropper');
      else if (key === sc.selectRect) setTool('select-rect');
      else if (key === sc.selectLasso) setTool('select-lasso');
      else if (key === sc.move) setTool('move');
      else if (key === sc.transform) startTransform();
      else if (key === sc.line) setTool('line');
      else if (key === sc.rect) setTool('rect');
      else if (key === sc.ellipse) setTool('ellipse');
      else if (key === sc.crop) setTool('crop');
      else if (key === sc.brushSmaller) {
        if (isShapeTool(tool)) {
          setShapeStrokeWidth((w) => Math.max(0.5, Number((w - (w <= 5 ? 0.5 : w <= 16 ? 1 : 3)).toFixed(1))));
        } else {
          setBrush((b) => ({
            ...b,
            size: Math.max(0.5, Number((b.size - (b.size <= 5 ? 0.5 : b.size <= 16 ? 1 : 4)).toFixed(1))),
          }));
        }
      } else if (key === sc.brushLarger) {
        if (isShapeTool(tool)) {
          setShapeStrokeWidth((w) => Math.min(120, Number((w + (w < 5 ? 0.5 : w < 16 ? 1 : 3)).toFixed(1))));
        } else {
          setBrush((b) => ({
            ...b,
            size: Math.min(250, Number((b.size + (b.size < 5 ? 0.5 : b.size < 16 ? 1 : 4)).toFixed(1))),
          }));
        }
      }
      else if (key === sc.flipHorizontal) flipActiveLayer('h');
      else if (key === '0') fitToViewport();
      else if (key === 'escape') {
        setSelection(null);
        setCropRect(null);
        if (transformState) cancelTransform();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    cancelTransform,
    fitToViewport,
    flipActiveLayer,
    handleCopy,
    handleCut,
    handlePaste,
    handleRedo,
    handleSelectAll,
    handleUndo,
    prefs.shortcuts,
    startTransform,
    tool,
    transformState,
    triggerManualSave,
  ]);

  // Canvas snapshot helper for AI panel
  const getCanvasSnapshot = useCallback((): string => {
    const d = displayCanvasRef.current;
    if (!d) return '';
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(d.width, d.height));
    const off = createBlankCanvas(Math.round(d.width * scale), Math.round(d.height * scale));
    const ctx = off.getContext('2d');
    if (ctx) {
      if (bgType === 'transparent') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, off.width, off.height);
      }
      ctx.drawImage(d, 0, 0, off.width, off.height);
    }
    return off.toDataURL('image/jpeg', 0.86);
  }, [bgType]);

  const activeLayerCanvas = layerCanvasesRef.current.get(activeLayerId) ?? null;
  const activeLayerObj = layers.find((l) => l.id === activeLayerId);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const QUICK_SWATCHES = ['#0D0F12', '#FFFFFF', '#EF4444', '#F59E0B', '#22C55E', '#3B82F6', '#A855F7', '#EC4899'];

  const switchBrushMode = (mode: 'pen' | 'paint') => {
    const saved = mode === 'pen' ? lastPenBrushRef.current : lastPaintBrushRef.current;
    if (saved) {
      setBrush((b) => ({ ...saved, color: b.color }));
    } else {
      const targetId = mode === 'pen' ? 'g-pen' : 'watercolor';
      const fallback =
        BUILT_IN_BRUSHES.find((p) => p.id === targetId) ||
        BUILT_IN_BRUSHES.find((p) => (mode === 'pen' ? p.category === 'Pen' : p.category === 'Paint'));
      if (fallback) {
        setBrush((b) => ({ ...fallback, color: b.color }));
      }
    }
    setTool('brush');
  };

  const isPenActive = tool === 'brush' && (brush.category === 'Pencil' || brush.category === 'Pen');
  const isSmudgeActive = tool === 'brush' && brush.id === 'smudge-brush';
  const isPaintBrushActive =
    tool === 'brush' && !isSmudgeActive && (brush.category === 'Paint' || brush.category === 'Special');

  const handleActivateSmudge = () => {
    const found = findBrushByIdOrAlias('smudge-brush', customBrushes);
    setBrush((prev) => ({ ...found, color: prev.color }));
    setTool('brush');
  };

  const handleCyclePerspective = () => {
    setGuides((g) => ({
      ...g,
      perspective:
        g.perspective === 'none' ? '1-point' : g.perspective === '1-point' ? '2-point' : 'none',
    }));
  };

  const TOOLS: Array<{
    key: string;
    id: ToolId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    action?: () => void;
    isActive?: boolean;
  }> = [
    { key: 'pen', id: 'brush', label: 'Qələm (Karandaş / Pen)', icon: PenTool, action: () => switchBrushMode('pen'), isActive: isPenActive },
    { key: 'paint-brush', id: 'brush', label: 'Fırça (Boya / Xüsusi)', icon: Brush, action: () => switchBrushMode('paint'), isActive: isPaintBrushActive },
    { key: 'eraser', id: 'eraser', label: 'Pozan (Eraser)', icon: Eraser },
    { key: 'smudge', id: 'brush', label: 'Qarışdır (Smudge)', icon: Droplets, action: handleActivateSmudge, isActive: isSmudgeActive },
    { key: 'fill', id: 'fill', label: 'Boya Vedrəsi (Fill)', icon: PaintBucket },
    { key: 'eyedropper', id: 'eyedropper', label: 'Pipetka (Eyedropper)', icon: Pipette },
    { key: 'select-rect', id: 'select-rect', label: 'Seçim (Rect Select)', icon: SquareDashed },
    { key: 'select-lasso', id: 'select-lasso', label: 'Lasso Seçim', icon: Lasso },
    { key: 'move', id: 'move', label: 'Daşı (Move)', icon: Move },
    { key: 'transform', id: 'transform', label: 'Ölçü / Transform', icon: Scan, action: startTransform },
    { key: 'text', id: 'move', label: 'Mətn Əlavə Et (Text)', icon: Type, action: () => setShowTextModal(true), isActive: showTextModal },
    { key: 'image-import', id: 'move', label: 'Şəkil İdxal Et', icon: ImagePlus, action: () => importInputRef.current?.click(), isActive: false },
    { key: 'line', id: 'line', label: 'Xətt (Line)', icon: Minus },
    { key: 'rect', id: 'rect', label: 'Kvadrat (Rectangle)', icon: Square },
    { key: 'circle', id: 'circle', label: 'Dairə (Circle)', icon: Circle },
    { key: 'crop', id: 'crop', label: 'Kəs (Crop)', icon: Crop },
    { key: 'symmetry', id: 'move', label: 'Simmetriya / Güzgü', icon: FlipHorizontal, action: () => { setShowGuidesMenu(false); setShowSymmetryMenu((s) => !s); }, isActive: guides.symmetry !== 'none' || showSymmetryMenu },
    { key: 'perspective', id: 'move', label: `Perspektiv (${guides.perspective})`, icon: Compass, action: handleCyclePerspective, isActive: guides.perspective !== 'none' },
  ];

  const getShapeIcon = (shape: ShapeToolId) => {
    switch (shape) {
      case 'line': return Minus;
      case 'arrow': return MoveUpRight;
      case 'rect': return Square;
      case 'round-rect': return Square;
      case 'circle': return Circle;
      case 'ellipse': return CircleDot;
      case 'triangle': return Triangle;
      case 'diamond': return Diamond;
      case 'pentagon': return Pentagon;
      case 'hexagon': return Hexagon;
      case 'star': return Star;
      case 'heart': return Heart;
      case 'speech-bubble': return MessageCircle;
    }
  };

  return (
    <div className="h-[100dvh] w-full overflow-hidden bg-[#0A0B14] text-[#F4F5FF] flex flex-col select-none">
      <input
        ref={importInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          const r = new FileReader();
          r.onload = () => {
            if (typeof r.result === 'string') importImageAsLayer(r.result, f.name.replace(/\.[^.]+$/, ''));
          };
          r.readAsDataURL(f);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Studio Header */}
      <header className="h-11 bg-[#121426] border-b border-[#272C4F] px-2.5 flex items-center justify-between gap-2 shrink-0 z-30">
        {/* Left: Home + Open Document Tabs */}
        <div className="flex items-center gap-1 min-w-0">
          <button
            type="button"
            onClick={() => onGoHome(buildProjectSnapshot())}
            title="Back to Home Dashboard"
            className="p-1.5 rounded-md text-[#A1AAB8] hover:text-white hover:bg-[#232833] shrink-0"
          >
            <Home className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-[#272C4F] mx-1 shrink-0" />

          <div className="flex items-center gap-1 overflow-x-auto studio-scroll max-w-[24vw] sm:max-w-[34vw]">
            {openTabs.map((t) => {
              const active = t.id === project.id;
              return (
                <div
                  key={t.id}
                  onClick={() => !active && onSwitchTab(t.id, buildProjectSnapshot())}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#222834] text-[#F4F5FF] border border-[#323A4A]'
                      : 'text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]'
                  }`}
                >
                  <span className="max-w-[110px] truncate">{active ? docName : t.name}</span>
                  {openTabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCloseTab(t.id, buildProjectSnapshot());
                      }}
                      className="text-[#6E7499] hover:text-white"
                      title="Close tab"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => onNewTab(buildProjectSnapshot())}
              title="New Canvas Tab"
              className="p-1 rounded text-[#A4A9CC] hover:text-white hover:bg-[#232833] shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Center: Undo / Redo / Time Tracker / Save */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={undoCount === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-md text-[#C6CDD8] hover:text-white hover:bg-[#232833] disabled:opacity-30"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={redoCount === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Shift+Z)"
            className="p-1.5 rounded-md text-[#C6CDD8] hover:text-white hover:bg-[#232833] disabled:opacity-30"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <div className="h-4 w-px bg-[#272C4F] mx-1 hidden sm:block" />

          <span className="hidden md:inline-block font-mono text-[11px] text-[#A4A9CC] tabular-nums px-1.5">
            {formatDuration(timeSpent)}
          </span>
          {saveNotice && (
            <span className="text-[11px] text-[#86EFAC] px-1.5">{saveNotice}</span>
          )}
        </div>

        {/* Right: Actions & Panel Toggles */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowTutorials(true)}
            title="Drawing Tutorials"
            className="p-1.5 rounded-md text-[#A1AAB8] hover:text-white hover:bg-[#232833]"
          >
            <BookOpen className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onUpdatePrefs({ ...prefs, showReferenceWindow: !prefs.showReferenceWindow })}
            title="Toggle Reference Window"
            className={`px-2 py-1 text-[11px] font-medium rounded-md hidden lg:inline-flex ${
              prefs.showReferenceWindow
                ? 'bg-[#2A2156] text-[#93C5FD]'
                : 'text-[#A1AAB8] hover:text-white hover:bg-[#232833]'
            }`}
          >
            Ref
          </button>
          <button
            type="button"
            onClick={() => onUpdatePrefs({ ...prefs, showTimeline: !prefs.showTimeline })}
            title="Toggle Animation Timeline"
            className={`p-1.5 rounded-md ${
              prefs.showTimeline
                ? 'bg-[#2A2156] text-[#93C5FD]'
                : 'text-[#A1AAB8] hover:text-white hover:bg-[#232833]'
            }`}
          >
            <Film className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onUpdatePrefs({ ...prefs, showLeftDock: !prefs.showLeftDock })}
            title="Toggle Toolbar"
            className="p-1.5 rounded-md text-[#A1AAB8] hover:text-white hover:bg-[#232833]"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdatePrefs({
                ...prefs,
                showRightDock: !(prefs.showRightDock && prefs.rightTab === 'color'),
                rightTab: 'color',
              })
            }
            title="Rənglər (Color)"
            aria-label="Open Color Panel"
            className={`lg:hidden w-7 h-7 rounded-full border-2 shrink-0 flex items-center justify-center transition-transform active:scale-95 ${
              prefs.showRightDock && prefs.rightTab === 'color'
                ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40'
                : 'border-[#E2E8F0]'
            }`}
            style={{ backgroundColor: brush.color }}
          />
          <button
            type="button"
            onClick={() => onUpdatePrefs({ ...prefs, showRightDock: !prefs.showRightDock })}
            title="Toggle Inspector Panels"
            className="p-1.5 rounded-md text-[#A1AAB8] hover:text-white hover:bg-[#232833]"
          >
            <PanelRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenSettings(buildProjectSnapshot())}
            title="Settings"
            className="p-1.5 rounded-md text-[#A1AAB8] hover:text-white hover:bg-[#232833] transition-colors"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Fullscreen Mode"
            className="p-1.5 rounded-md text-[#A1AAB8] hover:text-white hover:bg-[#232833] transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={triggerManualSave}
            title="Save Project (Ctrl+S)"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-[#1A1D36] border border-[#3B4170] text-[#E2E8F0] hover:bg-[#252B36] ml-1"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Save</span>
          </button>
          <button
            type="button"
            onClick={() => setShowExport(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export</span>
          </button>
        </div>
      </header>

      {/* Secondary Contextual Tool Options Bar — Live settings for the active tool */}
      <div className="min-h-10 bg-[#0F1122] border-b border-[#272C4F] px-2.5 sm:px-3 py-1 flex items-center justify-between gap-2.5 shrink-0 z-20 overflow-x-auto studio-scroll">
        <div className="flex items-center gap-2.5 shrink-0">
          {/* Pinned Active Tool Indicator + Color Swatch */}
          <div className="flex items-center gap-1.5 pr-2 border-r border-[#272C4F] shrink-0">
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap ${
                tool === 'eraser'
                  ? 'bg-[#351F24] text-[#FCA5A5] border border-[#5B2D36]'
                  : 'bg-[#192438] text-[#93C5FD] border border-[#2C4268]'
              }`}
            >
              {tool === 'brush'
                ? brush.category === 'Pencil'
                  ? 'Karandaş'
                  : brush.category === 'Pen'
                  ? 'Qələm'
                  : brush.category === 'Paint'
                  ? 'Fırça'
                  : 'Xüsusi'
                : tool === 'eraser'
                ? 'Silgi'
                : tool === 'fill'
                ? 'Boyama'
                : tool === 'eyedropper'
                ? 'Pipetka'
                : tool === 'select-lasso'
                ? 'Lasso'
                : tool === 'select-rect'
                ? 'Seçim'
                : tool === 'move'
                ? 'Daşı'
                : tool === 'transform'
                ? 'Ölçü'
                : tool === 'crop'
                ? 'Kəs'
                : isShapeTool(tool)
                ? 'Fiqur'
                : tool}
            </span>
            <button
              type="button"
              onClick={() => setShowQuickColor((v) => !v)}
              title="Sürətli Rəng Seçimi (Color)"
              aria-label="Quick Color Picker"
              className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 active:scale-95 shrink-0 ${
                showQuickColor ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40' : 'border-[#E2E8F0]'
              }`}
              style={{ backgroundColor: brush.color }}
            />
          </div>

          {tool === 'eraser' ? (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Ölçü</span>
                <input
                  type="range"
                  min={2}
                  max={250}
                  value={eraserSize}
                  onChange={(e) => setEraserSize(Number(e.target.value))}
                  className="studio-slider w-20"
                />
                <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-9">
                  {Math.round(eraserSize)}px
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Şəffaflıq</span>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={Math.round(eraserOpacity * 100)}
                  onChange={(e) => setEraserOpacity(Number(e.target.value) / 100)}
                  className="studio-slider w-16"
                />
                <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-8">
                  {Math.round(eraserOpacity * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Sərtlik</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(eraserHardness * 100)}
                  onChange={(e) => setEraserHardness(Number(e.target.value) / 100)}
                  className="studio-slider w-16"
                />
                <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-8">
                  {Math.round(eraserHardness * 100)}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEraserHardness((h) => (h >= 0.5 ? 0.15 : 0.95))}
                className="px-2 py-0.5 text-[10px] font-medium rounded border bg-[#1A1D36] border-[#3B4170] text-[#E2E8F0] hover:border-[var(--accent)] whitespace-nowrap"
              >
                {eraserHardness >= 0.5 ? 'Sərt' : 'Yumşaq'}
              </button>
            </>
          ) : isShapeTool(tool) ? (
            <>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#93C5FD] font-medium">Qalınlıq</span>
                <button
                  type="button"
                  onClick={() => setShapeStrokeWidth((w) => Math.max(0.5, Number((w - (w <= 5 ? 0.5 : 1)).toFixed(1))))}
                  className="w-5 h-5 rounded bg-[#1A1D36] hover:bg-[#252C38] text-[#C6CDD8] text-xs font-semibold flex items-center justify-center"
                >
                  -
                </button>
                <input
                  type="range"
                  min={0.5}
                  max={120}
                  step={0.5}
                  value={shapeStrokeWidth}
                  onChange={(e) => setShapeStrokeWidth(Number(e.target.value))}
                  className="studio-slider w-20"
                />
                <button
                  type="button"
                  onClick={() => setShapeStrokeWidth((w) => Math.min(120, Number((w + (w < 5 ? 0.5 : 1)).toFixed(1))))}
                  className="w-5 h-5 rounded bg-[#1A1D36] hover:bg-[#252C38] text-[#C6CDD8] text-xs font-semibold flex items-center justify-center"
                >
                  +
                </button>
                <div className="flex items-center bg-[#0A0B14] border border-[#3B4170] rounded px-1 py-0.5">
                  <input
                    type="number"
                    min={0.5}
                    max={120}
                    step={0.5}
                    value={shapeStrokeWidth < 10 ? Number(shapeStrokeWidth.toFixed(1)) : Math.round(shapeStrokeWidth)}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isNaN(n)) setShapeStrokeWidth(Math.max(0.5, Math.min(120, n)));
                    }}
                    className="w-9 bg-transparent text-right font-mono text-[11px] text-[#F4F5FF] focus:outline-none tabular-nums"
                  />
                  <span className="text-[10px] text-[#6E7499] ml-0.5">px</span>
                </div>
                <div className="hidden lg:flex items-center gap-1 ml-1">
                  {[1, 3, 6, 12, 24].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setShapeStrokeWidth(p)}
                      className={`px-1.5 py-0.5 text-[10px] font-mono rounded border transition-colors ${
                        Math.abs(shapeStrokeWidth - p) < 0.3
                          ? 'bg-[#2A2156] border-[var(--accent)] text-white'
                          : 'bg-[#1A1D36] border-[#272C4F] text-[#94A3B8] hover:text-white'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Şəffaflıq</span>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={Math.round(brush.opacity * 100)}
                  onChange={(e) => setBrush((b) => ({ ...b, opacity: Number(e.target.value) / 100 }))}
                  className="studio-slider w-16"
                />
                <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-8">
                  {Math.round(brush.opacity * 100)}%
                </span>
              </div>
            </>
          ) : tool === 'brush' ? (
            <>
              {/* 1-tap Category Switcher: Pencil / Pen / Paint Brush / Special */}
              <div className="flex items-center gap-0.5 bg-[#0A0B14] border border-[#272C4F] rounded-md p-0.5 shrink-0">
                {(
                  [
                    { id: 'Pencil', label: 'Karandaş' },
                    { id: 'Pen', label: 'Qələm' },
                    { id: 'Paint', label: 'Fırça' },
                    { id: 'Special', label: 'Xüsusi' },
                  ] as const
                ).map((cat) => {
                  const activeCat = brush.category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        const first = BUILT_IN_BRUSHES.find((b) => b.category === cat.id);
                        if (first) {
                          setBrush((b) => ({ ...first, color: b.color }));
                          setTool('brush');
                        }
                      }}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-medium transition-colors whitespace-nowrap ${
                        activeCat
                          ? 'bg-[var(--accent)] text-white'
                          : 'text-[#A4A9CC] hover:text-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
              {/* Quick 1-click Pen / Brush Type Switcher */}
              <select
                value={brush.id}
                onChange={(e) => {
                  const all = [...BUILT_IN_BRUSHES, ...customBrushes];
                  const picked = all.find((p) => p.id === e.target.value);
                  if (picked) {
                    setBrush((b) => ({ ...picked, color: b.color }));
                    setTool('brush');
                  }
                }}
                title="Qələm / Fırça növü"
                className="px-2 py-1 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#3B4170] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)] max-w-[132px] cursor-pointer"
              >
                {(['Pencil', 'Pen', 'Paint', 'Special'] as const).map((cat) => (
                  <optgroup key={cat} label={cat} className="bg-[#121426] text-[#94A3B8]">
                    {BUILT_IN_BRUSHES.filter((b) => b.category === cat).map((b) => (
                      <option key={b.id} value={b.id} className="bg-[#121426] text-[#F4F5FF]">
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
                {customBrushes.length > 0 && (
                  <optgroup label="Custom" className="bg-[#121426] text-[#94A3B8]">
                    {customBrushes.map((b) => (
                      <option key={b.id} value={b.id} className="bg-[#121426] text-[#F4F5FF]">
                        {b.name}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Ölçü</span>
                <button
                  type="button"
                  onClick={() =>
                    setBrush((b) => ({
                      ...b,
                      size: Math.max(0.5, Number((b.size - (b.size <= 5 ? 0.5 : b.size <= 16 ? 1 : 4)).toFixed(1))),
                    }))
                  }
                  className="w-5 h-5 rounded bg-[#1A1D36] hover:bg-[#252C38] text-[#C6CDD8] text-xs font-semibold flex items-center justify-center"
                >
                  -
                </button>
                <input
                  type="range"
                  min={0.5}
                  max={250}
                  step={0.5}
                  value={brush.size}
                  onChange={(e) => setBrush((b) => ({ ...b, size: Number(e.target.value) }))}
                  className="studio-slider w-20"
                />
                <button
                  type="button"
                  onClick={() =>
                    setBrush((b) => ({
                      ...b,
                      size: Math.min(250, Number((b.size + (b.size < 5 ? 0.5 : b.size < 16 ? 1 : 4)).toFixed(1))),
                    }))
                  }
                  className="w-5 h-5 rounded bg-[#1A1D36] hover:bg-[#252C38] text-[#C6CDD8] text-xs font-semibold flex items-center justify-center"
                >
                  +
                </button>
                <div className="flex items-center bg-[#0A0B14] border border-[#3B4170] rounded px-1 py-0.5">
                  <input
                    type="number"
                    min={0.5}
                    max={250}
                    step={0.5}
                    value={brush.size < 10 ? Number(brush.size.toFixed(1)) : Math.round(brush.size)}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (!Number.isNaN(n)) setBrush((b) => ({ ...b, size: Math.max(0.5, Math.min(250, n)) }));
                    }}
                    className="w-9 bg-transparent text-right font-mono text-[11px] text-[#F4F5FF] focus:outline-none tabular-nums"
                  />
                  <span className="text-[10px] text-[#6E7499] ml-0.5">px</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Şəffaflıq</span>
                <input
                  type="range"
                  min={1}
                  max={100}
                  value={Math.round(brush.opacity * 100)}
                  onChange={(e) => setBrush((b) => ({ ...b, opacity: Number(e.target.value) / 100 }))}
                  className="studio-slider w-16"
                />
                <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-8">
                  {Math.round(brush.opacity * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Sərtlik</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(brush.hardness * 100)}
                  onChange={(e) => setBrush((b) => ({ ...b, hardness: Number(e.target.value) / 100 }))}
                  className="studio-slider w-14"
                />
                <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-8">
                  {Math.round(brush.hardness * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-[#A4A9CC]">Stabil</span>
                <input
                  type="range"
                  min={0}
                  max={95}
                  value={Math.round(brush.stabilization * 100)}
                  onChange={(e) => setBrush((b) => ({ ...b, stabilization: Number(e.target.value) / 100 }))}
                  className="studio-slider w-14"
                />
                <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-8">
                  {Math.round(brush.stabilization * 100)}%
                </span>
              </div>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ ...prefs, showRightDock: true, rightTab: 'brush' })}
                title="Bütün fırça ayarları"
                className="px-2 py-0.5 text-[10px] font-medium rounded border bg-[#1A1D36] border-[#3B4170] text-[#93C5FD] hover:border-[var(--accent)] whitespace-nowrap"
              >
                Ayarlar
              </button>
            </>
          ) : tool === 'eyedropper' ? (
            <div className="flex items-center gap-2 text-[11px] text-[#C6CDD8] whitespace-nowrap">
              <span className="font-mono text-white">{brush.color.toUpperCase()}</span>
              <span className="text-[#7D8593]">· Kətana toxunub rəng götürün</span>
            </div>
          ) : tool === 'move' ? (
            <div className="flex items-center gap-2 text-[11px] text-[#C6CDD8] whitespace-nowrap">
              <span>Aktiv qatı sürüşdürün</span>
              <span className="font-mono text-[#A4A9CC]">· {Math.round(zoom * 100)}%</span>
            </div>
          ) : tool === 'crop' && !cropRect ? (
            <span className="text-[11px] text-[#C6CDD8] whitespace-nowrap">
              Kəsmək istədiyiniz sahəni çəkin
            </span>
          ) : null}

          {/* Quick 1-Tap Color Swatches */}
          <div className="hidden md:flex items-center gap-1 pl-2 border-l border-[#272C4F]">
            {(prefs.recentColors.length >= 4 ? prefs.recentColors.slice(0, 6) : QUICK_SWATCHES.slice(0, 6)).map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  handleSelectColor(hex, false);
                  if (tool === 'eraser') setTool('brush');
                }}
                title={`Color ${hex}`}
                className={`w-4 h-4 rounded-full border transition-transform hover:scale-125 ${
                  brush.color.toUpperCase() === hex.toUpperCase()
                    ? 'border-white scale-110'
                    : 'border-[#3B4252]'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>

          {tool === 'brush' && (
            <button
              type="button"
              onClick={() => setQuickShapeEnabled((v) => !v)}
              title="Hold still while drawing to snap into a clean shape"
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border transition-colors ${
                quickShapeEnabled
                  ? 'bg-[#2A2156] border-[var(--accent)]/70 text-[#93C5FD]'
                  : 'bg-[#1A1D36] border-[#272C4F] text-[#A4A9CC]'
              }`}
            >
              <Wand2 className="w-3 h-3" />
              <span className="hidden sm:inline">Snap</span>
            </button>
          )}

          {isShapeTool(tool) && tool !== 'line' && tool !== 'arrow' && (
            <button
              type="button"
              onClick={() => setShapeFilled((f) => !f)}
              className={`px-2 py-1 text-[11px] rounded border ${
                shapeFilled
                  ? 'bg-[#2A2156] border-[var(--accent)] text-[#93C5FD]'
                  : 'bg-[#1A1D36] border-[#272C4F] text-[#A1AAB8]'
              }`}
            >
              {shapeFilled ? 'Filled' : 'Stroke'}
            </button>
          )}

          {tool === 'fill' && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#A4A9CC]">Tolerance</span>
              <input
                type="range"
                min={0}
                max={120}
                value={fillTolerance}
                onChange={(e) => setFillTolerance(Number(e.target.value))}
                className="studio-slider w-16"
              />
              <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums w-6">{fillTolerance}</span>
              <span className="text-[11px] text-[#A4A9CC]">Expand</span>
              <input
                type="range"
                min={0}
                max={3}
                step={1}
                value={fillExpand}
                onChange={(e) => setFillExpand(Number(e.target.value))}
                className="studio-slider w-12"
              />
              <span className="font-mono text-[11px] text-[#E2E8F0] tabular-nums">{fillExpand}px</span>
              <button
                type="button"
                onClick={() => setFillSampleAll((v) => !v)}
                title="Sample lineart across all visible layers"
                className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-colors whitespace-nowrap ${
                  fillSampleAll
                    ? 'bg-[#2A2156] border-[var(--accent)] text-[#93C5FD]'
                    : 'bg-[#1A1D36] border-[#3B4170] text-[#A4A9CC] hover:text-white'
                }`}
              >
                {fillSampleAll ? 'All Layers' : 'Active'}
              </button>
            </div>
          )}

          {(selection || tool === 'select-rect' || tool === 'select-lasso') && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleSelectAll}
                className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#1A1D36] border border-[#3B4170] text-[#C6CDD8] hover:text-white whitespace-nowrap"
              >
                All
              </button>
              {selection && (
                <>
                  <button
                    type="button"
                    onClick={handleFillSelection}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#1A1D36] border border-[#3B4170] text-[#C6CDD8] hover:text-white whitespace-nowrap"
                  >
                    Fill
                  </button>
                  <button
                    type="button"
                    onClick={handleClearSelectionOrLayer}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#1A1D36] border border-[#3B4170] text-[#C6CDD8] hover:text-white whitespace-nowrap"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={handleInvertSelection}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-colors whitespace-nowrap ${
                      selection.inverted
                        ? 'bg-[#2A2156] border-[var(--accent)] text-[#93C5FD]'
                        : 'bg-[#1A1D36] border-[#3B4170] text-[#C6CDD8] hover:text-white'
                    }`}
                  >
                    Invert
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelection(null)}
                    className="px-2 py-0.5 text-[10px] font-medium rounded bg-[#2A2024] border border-[#4C2A32] text-[#FCA5A5] hover:text-white whitespace-nowrap"
                  >
                    Deselect
                  </button>
                </>
              )}
            </div>
          )}

          {transformState && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={applyTransform}
                className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[var(--accent)] text-white"
              >
                Apply Transform
              </button>
              <button
                type="button"
                onClick={cancelTransform}
                className="px-2 py-1 text-[11px] rounded bg-[#1A1D36] border border-[#3B4170] text-[#C6CDD8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() =>
                  setTransformState((t) =>
                    t ? { ...t, rotation: t.rotation + Math.PI / 2 } : t
                  )
                }
                title="Rotate 90°"
                className="p-1 rounded bg-[#1A1D36] text-[#C6CDD8] hover:text-white"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {cropRect && tool === 'crop' && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={applyCrop}
                className="px-2.5 py-1 text-[11px] font-semibold rounded bg-[var(--accent)] text-white"
              >
                Apply Crop
              </button>
              <button
                type="button"
                onClick={() => setCropRect(null)}
                className="px-2 py-1 text-[11px] rounded bg-[#1A1D36] text-[#C6CDD8]"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Edit Actions */}
          <div className="h-4 w-px bg-[#272C4F]" />
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleCut}
              title="Cut (Ctrl+X)"
              className="p-1.5 rounded text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
            >
              <Scissors className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleCopy}
              title="Copy (Ctrl+C)"
              className="p-1.5 rounded text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!clipboardCanvas}
              onClick={handlePaste}
              title="Paste (Ctrl+V)"
              className="p-1.5 rounded text-[#A1AAB8] hover:text-white hover:bg-[#222646] disabled:opacity-30"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => flipActiveLayer('h')}
              title="Flip Layer Horizontally (H)"
              className="p-1.5 rounded text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => flipActiveLayer('v')}
              title="Flip Layer Vertically"
              className="p-1.5 rounded text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
            >
              <FlipVertical2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              title="Import Image as Layer"
              className="p-1.5 rounded text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
            >
              <ImagePlus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowAdjustments(true)}
              title="Image Adjustments (Brightness, Contrast, Hue, Saturation, Blur)"
              className="p-1.5 rounded text-[#A1AAB8] hover:text-white hover:bg-[#222646]"
            >
              <Sliders className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmClearLayer(true)}
              title={selection ? 'Clear selection' : 'Clear active layer'}
              className="p-1.5 rounded text-[#A1AAB8] hover:text-[#F87171] hover:bg-[#2A2024]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Symmetry + Guides + Zoom / Rotation */}
        <div className="flex items-center gap-2 shrink-0 relative">
          <button
            type="button"
            onClick={() => {
              setShowSymmetryMenu((s) => !s);
              setShowGuidesMenu(false);
            }}
            title="Simmetriya / Güzgü (2–16 xətt)"
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
              guides.symmetry !== 'none'
                ? 'bg-[#2A2156] border-[var(--accent)] text-[#93C5FD]'
                : 'bg-[#1A1D36] border-[#272C4F] text-[#A1AAB8] hover:text-white'
            }`}
          >
            <FlipHorizontal className="w-3.5 h-3.5" />
            {guides.symmetry === 'none'
              ? 'Güzgü'
              : guides.symmetry === 'vertical'
              ? '2x |'
              : guides.symmetry === 'horizontal'
              ? '2x —'
              : guides.symmetry === 'quad'
              ? '4x'
              : `${guides.radialCount}x`}
          </button>

          <button
            type="button"
            onClick={() => setGuides((g) => ({ ...g, gridEnabled: !g.gridEnabled }))}
            title="Şəbəkə (Grid)"
            className={`p-1 rounded border transition-colors ${
              guides.gridEnabled
                ? 'bg-[#2A2156] border-[var(--accent)] text-[#C4B5FD]'
                : 'bg-[#1A1D36] border-[#272C4F] text-[#A4A9CC] hover:text-white'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setGuides((g) => ({ ...g, rulerEnabled: !g.rulerEnabled }))}
            title="Xətkeş (Ruler)"
            className={`p-1 rounded border transition-colors ${
              guides.rulerEnabled
                ? 'bg-[#2A2156] border-[var(--accent)] text-[#C4B5FD]'
                : 'bg-[#1A1D36] border-[#272C4F] text-[#A4A9CC] hover:text-white'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCyclePerspective}
            title="Perspektiv bələdçisi (1P / 2P)"
            className={`px-1.5 py-1 text-[10.5px] font-semibold rounded border transition-colors whitespace-nowrap ${
              guides.perspective !== 'none'
                ? 'bg-[#2A2156] border-[var(--accent)] text-[#C4B5FD]'
                : 'bg-[#1A1D36] border-[#272C4F] text-[#A4A9CC] hover:text-white'
            }`}
          >
            {guides.perspective === 'none' ? 'Persp' : guides.perspective === '1-point' ? '1P' : '2P'}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowGuidesMenu((g) => !g);
              setShowSymmetryMenu(false);
            }}
            title="Bələdçilər (Guides)"
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors ${
              guides.gridEnabled || guides.rulerEnabled || guides.perspective !== 'none'
                ? 'bg-[#2A2156] border-[var(--accent)] text-[#C4B5FD]'
                : 'bg-[#1A1D36] border-[#272C4F] text-[#A4A9CC] hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Guides</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCanvasSettings(true)}
            title="Canvas Size, Presets & Background"
            className="px-2 py-1 text-[11px] font-medium rounded border bg-[#1A1D36] border-[#272C4F] text-[#A4A9CC] hover:text-white transition-colors whitespace-nowrap"
          >
            Canvas
          </button>

          <div className="h-4 w-px bg-[#272C4F]" />

          <button
            type="button"
            onClick={() => setSpacePressed((v) => !v)}
            title="Kətanı sürüşdür (Pan / Move Canvas)"
            className={`p-1 rounded border transition-colors ${
              spacePressed
                ? 'bg-[var(--accent)] border-[var(--accent)] text-white'
                : 'bg-[#1A1D36] border-[#272C4F] text-[#A4A9CC] hover:text-white'
            }`}
          >
            <Hand className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitToViewport()}
            title="Kətanı mərkəzlə və sığdır (0)"
            className="p-1 rounded text-[#A4A9CC] hover:text-white transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.08, z * 0.85))}
            title="Uzaqlaşdır (Zoom Out)"
            className="p-1 rounded text-[#A4A9CC] hover:text-white transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitToViewport()}
            title="Kətanı ekrana sığdır"
            className="font-mono text-[11px] text-[#F4F5FF] hover:text-[#C4B5FD] tabular-nums px-0.5"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(16, z * 1.18))}
            title="Yaxınlaşdır (Zoom In)"
            className="p-1 rounded text-[#A4A9CC] hover:text-white transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r - 15 + 360) % 360)}
            title="Sola çevir (-15°)"
            className="p-1 rounded text-[#A4A9CC] hover:text-white transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setRotation(0)}
            title="Fırlanmanı sıfırla (0°)"
            className="font-mono text-[11px] text-[#A4A9CC] hover:text-white tabular-nums w-8 text-center"
          >
            {Math.round(rotation)}°
          </button>
          <button
            type="button"
            onClick={() => setRotation((r) => (r + 15) % 360)}
            title="Sağa çevir (+15°)"
            className="p-1 rounded text-[#A4A9CC] hover:text-white transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Tam ekrandan çıx' : 'Tam ekran'}
            className="p-1 rounded text-[#A4A9CC] hover:text-white transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Symmetry / Mirror Popover (2–16 lines) */}
      {showSymmetryMenu && (
        <div className="fixed top-[88px] right-3 z-50 w-72 max-w-[calc(100vw-1.5rem)] max-h-[68dvh] overflow-y-auto studio-scroll rounded-xl bg-[#121426] border border-[#3B4170] shadow-2xl p-3 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <FlipHorizontal className="w-3.5 h-3.5 text-[#60A5FA]" />
              Simmetriya / Güzgü
            </span>
            <button
              type="button"
              onClick={() => setShowSymmetryMenu(false)}
              className="p-1 text-[#A4A9CC] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-5 gap-1">
            {(
              [
                { id: 'none', label: 'Bağlı' },
                { id: 'vertical', label: 'Şaquli' },
                { id: 'horizontal', label: 'Üfüqi' },
                { id: 'quad', label: '4-lü' },
                { id: 'radial', label: '16x' },
              ] as Array<{ id: GuidesState['symmetry']; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setGuides((g) => ({
                    ...g,
                    symmetry: opt.id,
                    radialMirror: opt.id === 'radial' ? (g.radialMirror ?? true) : g.radialMirror,
                  }))
                }
                className={`py-1.5 rounded border text-[10px] font-medium transition-colors ${
                  guides.symmetry === opt.id
                    ? 'bg-[#2A2156] border-[var(--accent)] text-white'
                    : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {guides.symmetry === 'radial' && (
            <div className="space-y-2.5 pt-2 border-t border-[#272C4F]">
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => setGuides((g) => ({ ...g, radialMirror: true }))}
                  className={`py-1.5 rounded border text-[11px] font-medium transition-colors ${
                    guides.radialMirror !== false
                      ? 'bg-[#2A2156] border-[var(--accent)] text-white'
                      : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                  }`}
                >
                  Güzgülü (Mirror)
                </button>
                <button
                  type="button"
                  onClick={() => setGuides((g) => ({ ...g, radialMirror: false }))}
                  className={`py-1.5 rounded border text-[11px] font-medium transition-colors ${
                    guides.radialMirror === false
                      ? 'bg-[#2A2156] border-[var(--accent)] text-white'
                      : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                  }`}
                >
                  Fırlatma (Rotate)
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#A1AAB8]">Xətt sayı (2–16)</span>
                  <span className="font-mono text-[#93C5FD] tabular-nums font-semibold">
                    {guides.radialCount} xətt
                    {guides.radialMirror !== false ? ` · ${guides.radialCount * 2} nüsxə` : ''}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setGuides((g) => ({ ...g, radialCount: Math.max(2, g.radialCount - 1) }))
                    }
                    className="w-7 h-7 rounded bg-[#0F1122] border border-[#272C4F] text-white hover:border-[var(--accent)] flex items-center justify-center font-mono text-sm"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={2}
                    max={16}
                    value={guides.radialCount}
                    onChange={(e) =>
                      setGuides((g) => ({ ...g, radialCount: Number(e.target.value) }))
                    }
                    className="studio-slider flex-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setGuides((g) => ({ ...g, radialCount: Math.min(16, g.radialCount + 1) }))
                    }
                    className="w-7 h-7 rounded bg-[#0F1122] border border-[#272C4F] text-white hover:border-[var(--accent)] flex items-center justify-center font-mono text-sm"
                  >
                    +
                  </button>
                </div>
                <div className="grid grid-cols-6 gap-1 pt-0.5">
                  {[2, 4, 6, 8, 12, 16].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setGuides((g) => ({ ...g, radialCount: n }))}
                      className={`py-1 rounded border font-mono text-[10px] transition-colors ${
                        guides.radialCount === n
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-white font-semibold'
                          : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {guides.symmetry === 'none' && (
            <p className="text-[11px] text-[#7D8593] leading-relaxed">
              Bir tərəfdə çəkdiyiniz xətt o biri tərəfə (16 xəttə qədər) avtomatik əks olunur.
            </p>
          )}
        </div>
      )}

      {/* Guides Popover */}
      {showGuidesMenu && (
        <div className="fixed top-[88px] right-3 z-50 w-64 max-w-[calc(100vw-1.5rem)] max-h-[68dvh] overflow-y-auto studio-scroll rounded-xl bg-[#121426] border border-[#3B4170] shadow-2xl p-3 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-white">Drawing Guides</span>
            <button type="button" onClick={() => setShowGuidesMenu(false)} className="text-[#A4A9CC] hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <label className="block space-y-1">
            <span className="text-[11px] text-[#A1AAB8] flex items-center gap-1.5">
              <FlipHorizontal className="w-3.5 h-3.5" /> Symmetry
            </span>
            <select
              value={guides.symmetry}
              onChange={(e) => setGuides((g) => ({ ...g, symmetry: e.target.value as GuidesState['symmetry'] }))}
              className="w-full px-2 py-1.5 rounded bg-[#0F1122] border border-[#272C4F] text-white"
            >
              <option value="none">Off</option>
              <option value="vertical">Vertical</option>
              <option value="horizontal">Horizontal</option>
              <option value="quad">Quadrant</option>
              <option value="radial">Radial (2–16 lines)</option>
            </select>
          </label>

          {guides.symmetry === 'radial' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#A1AAB8]">Lines</span>
                <input
                  type="range"
                  min={2}
                  max={16}
                  value={guides.radialCount}
                  onChange={(e) => setGuides((g) => ({ ...g, radialCount: Number(e.target.value) }))}
                  className="studio-slider flex-1"
                />
                <span className="font-mono text-[11px] text-white tabular-nums">{guides.radialCount}</span>
              </div>
              <label className="flex items-center justify-between cursor-pointer text-[11px] text-[#C6CDD8]">
                <span>Mirror (Kaleidoscope)</span>
                <input
                  type="checkbox"
                  checked={guides.radialMirror !== false}
                  onChange={(e) => setGuides((g) => ({ ...g, radialMirror: e.target.checked }))}
                  className="accent-[#3B82F6]"
                />
              </label>
            </div>
          )}

          <div className="space-y-1.5 pt-2 border-t border-[#272C4F]">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-1.5 text-[#C6CDD8]">
                <Grid className="w-3.5 h-3.5" /> Grid Overlay
              </span>
              <input
                type="checkbox"
                checked={guides.gridEnabled}
                onChange={(e) => setGuides((g) => ({ ...g, gridEnabled: e.target.checked }))}
                className="accent-[#3B82F6]"
              />
            </label>
            {guides.gridEnabled && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#A4A9CC]">Step</span>
                <input
                  type="range"
                  min={16}
                  max={256}
                  step={8}
                  value={guides.gridSize}
                  onChange={(e) => setGuides((g) => ({ ...g, gridSize: Number(e.target.value) }))}
                  className="studio-slider flex-1"
                />
                <span className="font-mono text-[10px] text-white tabular-nums">{guides.gridSize}px</span>
              </div>
            )}
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#272C4F]">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="flex items-center gap-1.5 text-[#C6CDD8]">
                <Ruler className="w-3.5 h-3.5" /> Straight Ruler Snap
              </span>
              <input
                type="checkbox"
                checked={guides.rulerEnabled}
                onChange={(e) => setGuides((g) => ({ ...g, rulerEnabled: e.target.checked }))}
                className="accent-[#3B82F6]"
              />
            </label>
            {guides.rulerEnabled && (
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-[#A4A9CC]">Angle</span>
                <input
                  type="range"
                  min={0}
                  max={180}
                  value={guides.rulerAngle}
                  onChange={(e) => setGuides((g) => ({ ...g, rulerAngle: Number(e.target.value) }))}
                  className="studio-slider flex-1"
                />
                <span className="font-mono text-[10px] text-white tabular-nums">{guides.rulerAngle}°</span>
              </div>
            )}
          </div>

          <label className="block space-y-1 pt-2 border-t border-[#272C4F]">
            <span className="text-[11px] text-[#A1AAB8]">Perspective Guides</span>
            <select
              value={guides.perspective}
              onChange={(e) => setGuides((g) => ({ ...g, perspective: e.target.value as GuidesState['perspective'] }))}
              className="w-full px-2 py-1.5 rounded bg-[#0F1122] border border-[#272C4F] text-white"
            >
              <option value="none">Off</option>
              <option value="1-point">1-Point Perspective</option>
              <option value="2-point">2-Point Perspective</option>
            </select>
          </label>
        </div>
      )}

      {/* Main Workspace Area */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Left Vertical Tool Dock (Tablet & Desktop) */}
        {prefs.showLeftDock && (
          <aside className="hidden md:flex w-[56px] bg-[#121426] border-r border-[#272C4F] flex-col items-center py-2 gap-1.5 overflow-y-auto studio-scroll shrink-0 z-10">
            {TOOLS.map(({ key, id, label, icon: Icon, action, isActive }) => {
              const active = isActive !== undefined ? isActive : tool === id;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setShowShapesMenu(false);
                    if (action) action();
                    else setTool(id);
                  }}
                  title={label}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-[0_0_12px_rgba(124,58,237,0.55)]'
                      : 'text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </button>
              );
            })}

            {/* More Shapes Menu Trigger */}
            <button
              type="button"
              onClick={() => {
                setShowQuickColor(false);
                setShowShapesMenu((v) => !v);
              }}
              title="More Shapes (13)"
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors shrink-0 ${
                showShapesMenu || (isShapeTool(tool) && tool !== 'line' && tool !== 'rect' && tool !== 'circle')
                  ? 'bg-[#2A2156] text-[#60A5FA] ring-1 ring-[var(--accent)]/60'
                  : 'text-[#A4A9CC] hover:text-white hover:bg-[#232833]'
              }`}
            >
              <Shapes className="w-4 h-4" />
            </button>

            <div className="mt-auto pt-2 flex flex-col items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setShowShapesMenu(false);
                  setShowQuickColor((v) => !v);
                }}
                title={`Quick Color (${brush.color})`}
                className={`w-7 h-7 rounded-full border-2 shadow transition-transform hover:scale-110 ${
                  showQuickColor ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40' : 'border-[#E2E8F0]'
                }`}
                style={{ backgroundColor: brush.color }}
              />
            </div>
          </aside>
        )}

        {/* Floating Shapes Picker Popover */}
        {showShapesMenu && (
          <div className="fixed md:absolute left-3 right-3 md:right-auto md:left-[58px] bottom-[84px] md:bottom-auto md:top-20 md:w-[232px] max-h-[65dvh] overflow-y-auto studio-scroll bg-[#15182B] border border-[#3B4170] rounded-xl shadow-2xl p-2.5 z-40">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-[#F4F5FF]">Shapes</span>
              <button
                type="button"
                onClick={() => setShowShapesMenu(false)}
                className="p-0.5 rounded text-[#A4A9CC] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {SHAPE_LIST.map((item) => {
                const Icon = getShapeIcon(item.id);
                const active = tool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTool(item.id);
                      setShowShapesMenu(false);
                    }}
                    className={`flex flex-col items-center gap-1 p-2 rounded-lg border text-[10px] transition-colors ${
                      active
                        ? 'bg-[#2A2156] border-[var(--accent)] text-white'
                        : 'bg-[#0F1122] border-[#272C4F] text-[#A1AAB8] hover:text-white hover:bg-[#1E2430]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span className="truncate w-full text-center">{item.label.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 pt-2 border-t border-[#272C4F] flex items-center justify-between">
              <span className="text-[11px] text-[#A4A9CC]">Mode</span>
              <button
                type="button"
                onClick={() => setShapeFilled((f) => !f)}
                className={`px-2 py-0.5 text-[11px] rounded border ${
                  shapeFilled
                    ? 'bg-[#2A2156] border-[var(--accent)] text-[#93C5FD]'
                    : 'bg-[#0F1122] border-[#272C4F] text-[#A1AAB8]'
                }`}
              >
                {shapeFilled ? 'Filled' : 'Outline'}
              </button>
            </div>
          </div>
        )}

        {/* Floating Quick Color Picker Popover */}
        {showQuickColor && (
          <div className="fixed md:absolute left-3 right-3 md:right-auto md:left-[58px] bottom-[84px] md:bottom-3 md:w-[244px] max-h-[68dvh] overflow-y-auto studio-scroll bg-[#15182B] border border-[#3B4170] rounded-xl shadow-2xl p-3 z-40 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#F4F5FF]">Qələm / Fırça rəngi</span>
              <button
                type="button"
                onClick={() => setShowQuickColor(false)}
                className="p-0.5 rounded text-[#A4A9CC] hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(brush.color) ? brush.color : '#3B82F6'}
                onChange={(e) => handleSelectColor(e.target.value, false)}
                className="w-9 h-9 rounded-lg border border-[#3B4170] bg-transparent cursor-pointer shrink-0"
              />
              <input
                type="text"
                value={brush.color}
                onChange={(e) => {
                  const val = e.target.value;
                  setBrush((b) => ({ ...b, color: val }));
                }}
                onBlur={() => {
                  if (/^#[0-9a-fA-F]{6}$/.test(brush.color)) handleSelectColor(brush.color, true);
                }}
                className="flex-1 min-w-0 px-2 py-1.5 text-xs font-mono rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <div className="text-[10px] text-[#6E7499] mb-1">Essentials</div>
              <div className="grid grid-cols-6 gap-1.5">
                {[
                  '#0D0F12', '#475569', '#94A3B8', '#FFFFFF', '#7F1D1D', '#EF4444',
                  '#F97316', '#F59E0B', '#FACC15', '#84CC16', '#22C55E', '#10B981',
                  '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#EC4899', '#F43F5E',
                ].map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => {
                      handleSelectColor(hex, true);
                      if (tool === 'eraser') setTool('brush');
                    }}
                    className={`w-7 h-7 rounded-md border transition-transform hover:scale-110 ${
                      brush.color.toUpperCase() === hex.toUpperCase()
                        ? 'border-white ring-1 ring-[var(--accent)]'
                        : 'border-[#3B4170]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
            {prefs.recentColors.length > 0 && (
              <div>
                <div className="text-[10px] text-[#6E7499] mb-1">Recent</div>
                <div className="flex flex-wrap gap-1.5">
                  {prefs.recentColors.slice(0, 10).map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => {
                        handleSelectColor(hex, false);
                        if (tool === 'eraser') setTool('brush');
                      }}
                      className="w-5 h-5 rounded-full border border-[#3B4252] hover:scale-110 transition-transform"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setShowQuickColor(false);
                onUpdatePrefs({ ...prefs, showRightDock: true, rightTab: 'color' });
              }}
              className="w-full py-1.5 text-[11px] font-medium rounded-lg bg-[#2A2156] hover:bg-[#342869] text-[#93C5FD] transition-colors"
            >
              Open Full Color Wheel
            </button>
          </div>
        )}

        {/* QuickShape Snap Notice Toast */}
        {quickShapeNotice && (
          <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-[#181C24]/95 border border-[var(--accent)]/60 text-[#93C5FD] text-xs font-medium shadow-xl flex items-center gap-1.5">
            <Wand2 className="w-3.5 h-3.5" />
            {quickShapeNotice}
          </div>
        )}

        {/* Central Canvas Viewport */}
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            if (cursorCircleRef.current) cursorCircleRef.current.style.opacity = '0';
            if (guides.rulerEnabled) setCursorPos((c) => ({ ...c, visible: false }));
          }}
          className={`flex-1 min-w-0 h-full bg-[#0A0B14] relative overflow-hidden touch-none flex items-center justify-center ${
            spacePressed
              ? 'cursor-grab active:cursor-grabbing'
              : tool === 'eyedropper' || tool === 'brush' || tool === 'eraser'
              ? 'cursor-crosshair'
              : 'cursor-default'
          }`}
        >
          {/* Transformed Document Stage (GPU isolated for zero flicker/tearing) */}
          <div
            style={{
              width: canvasSize.width,
              height: canvasSize.height,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) rotate(${rotation}deg) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="relative shrink-0 canvas-stage-gpu ring-1 ring-[#3B4170]/70 checkerboard"
          >
            <canvas
              ref={displayCanvasRef}
              width={canvasSize.width}
              height={canvasSize.height}
              className="block w-full h-full"
            />

            {/* Vector Overlay SVG for Guides, Selection, Shapes, Transform, Crop */}
            <svg
              viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`}
              className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
            >
              {/* Grid */}
              {guides.gridEnabled && (
                <g stroke="rgba(148,163,184,0.28)" strokeWidth={1 / zoom}>
                  {Array.from({ length: Math.floor(canvasSize.width / guides.gridSize) }).map((_, i) => (
                    <line
                      key={`gx-${i}`}
                      x1={(i + 1) * guides.gridSize}
                      y1={0}
                      x2={(i + 1) * guides.gridSize}
                      y2={canvasSize.height}
                    />
                  ))}
                  {Array.from({ length: Math.floor(canvasSize.height / guides.gridSize) }).map((_, i) => (
                    <line
                      key={`gy-${i}`}
                      x1={0}
                      y1={(i + 1) * guides.gridSize}
                      x2={canvasSize.width}
                      y2={(i + 1) * guides.gridSize}
                    />
                  ))}
                </g>
              )}

              {/* Symmetry Axes */}
              {guides.symmetry !== 'none' && (() => {
                const cx = canvasSize.width / 2;
                const cy = canvasSize.height / 2;
                const rad = Math.hypot(canvasSize.width, canvasSize.height);
                const count = Math.max(2, Math.min(16, Math.round(guides.radialCount || 6)));
                return (
                  <g>
                    {(guides.symmetry === 'vertical' || guides.symmetry === 'quad') && (
                      <line
                        x1={cx}
                        y1={0}
                        x2={cx}
                        y2={canvasSize.height}
                        stroke="rgba(96,165,250,0.85)"
                        strokeWidth={1.6 / zoom}
                        strokeDasharray={`${6 / zoom} ${4 / zoom}`}
                      />
                    )}
                    {(guides.symmetry === 'horizontal' || guides.symmetry === 'quad') && (
                      <line
                        x1={0}
                        y1={cy}
                        x2={canvasSize.width}
                        y2={cy}
                        stroke="rgba(96,165,250,0.85)"
                        strokeWidth={1.6 / zoom}
                        strokeDasharray={`${6 / zoom} ${4 / zoom}`}
                      />
                    )}
                    {guides.symmetry === 'radial' &&
                      Array.from({ length: count }).map((_, i) => {
                        const ang = (i / count) * Math.PI * 2;
                        const primary = i === 0;
                        return (
                          <line
                            key={`rad-${i}`}
                            x1={cx}
                            y1={cy}
                            x2={cx + Math.cos(ang) * rad}
                            y2={cy + Math.sin(ang) * rad}
                            stroke={primary ? 'rgba(96,165,250,0.95)' : 'rgba(96,165,250,0.5)'}
                            strokeWidth={(primary ? 1.8 : 1.2) / zoom}
                            strokeDasharray={`${6 / zoom} ${4 / zoom}`}
                          />
                        );
                      })}
                    <circle
                      cx={cx}
                      cy={cy}
                      r={5 / zoom}
                      fill="#0D0F12"
                      stroke="rgba(96,165,250,0.95)"
                      strokeWidth={1.6 / zoom}
                    />
                  </g>
                );
              })()}

              {/* Perspective Guides */}
              {guides.perspective !== 'none' && (() => {
                const hy = guides.horizonY * canvasSize.height;
                const vp1 = { x: guides.vp1X * canvasSize.width, y: hy };
                const vp2 = { x: guides.vp2X * canvasSize.width, y: hy };
                const rays = 12;
                return (
                  <g>
                    <line x1={-500} y1={hy} x2={canvasSize.width + 500} y2={hy} stroke="rgba(251,191,36,0.7)" strokeWidth={1.5 / zoom} />
                    {Array.from({ length: rays }).map((_, i) => {
                      const ang = (i / rays) * Math.PI * 2;
                      return (
                        <line
                          key={`p1-${i}`}
                          x1={vp1.x}
                          y1={vp1.y}
                          x2={vp1.x + Math.cos(ang) * canvasSize.width * 2}
                          y2={vp1.y + Math.sin(ang) * canvasSize.width * 2}
                          stroke="rgba(96,165,250,0.42)"
                          strokeWidth={1 / zoom}
                        />
                      );
                    })}
                    <circle cx={vp1.x} cy={vp1.y} r={8 / zoom} fill="#3B82F6" stroke="#FFFFFF" strokeWidth={2 / zoom} />
                    {guides.perspective === '2-point' && (
                      <>
                        {Array.from({ length: rays }).map((_, i) => {
                          const ang = (i / rays) * Math.PI * 2;
                          return (
                            <line
                              key={`p2-${i}`}
                              x1={vp2.x}
                              y1={vp2.y}
                              x2={vp2.x + Math.cos(ang) * canvasSize.width * 2}
                              y2={vp2.y + Math.sin(ang) * canvasSize.width * 2}
                              stroke="rgba(248,113,113,0.42)"
                              strokeWidth={1 / zoom}
                            />
                          );
                        })}
                        <circle cx={vp2.x} cy={vp2.y} r={8 / zoom} fill="#EF4444" stroke="#FFFFFF" strokeWidth={2 / zoom} />
                      </>
                    )}
                  </g>
                );
              })()}

              {/* Ruler Line Preview */}
              {guides.rulerEnabled && cursorPos.visible && (() => {
                const rad = (guides.rulerAngle * Math.PI) / 180;
                const L = Math.max(canvasSize.width, canvasSize.height) * 2;
                return (
                  <line
                    x1={cursorPos.x - Math.cos(rad) * L}
                    y1={cursorPos.y - Math.sin(rad) * L}
                    x2={cursorPos.x + Math.cos(rad) * L}
                    y2={cursorPos.y + Math.sin(rad) * L}
                    stroke="rgba(167,243,208,0.65)"
                    strokeWidth={1 / zoom}
                    strokeDasharray={`${8 / zoom} ${4 / zoom}`}
                  />
                );
              })()}

              {/* Active Selection Marching Ants */}
              {selection && (
                <g>
                  {selection.inverted && selection.type === 'rect' && selection.rect && (
                    <path
                      d={`M0,0 H${canvasSize.width} V${canvasSize.height} H0 Z M${selection.rect.x},${selection.rect.y} h${selection.rect.w} v${selection.rect.h} h-${selection.rect.w} Z`}
                      fill="rgba(59,130,246,0.16)"
                      fillRule="evenodd"
                    />
                  )}
                  {selection.inverted &&
                    selection.type === 'lasso' &&
                    selection.points &&
                    selection.points.length > 2 && (
                      <path
                        d={`M0,0 H${canvasSize.width} V${canvasSize.height} H0 Z M${selection.points.map((p) => `${p.x},${p.y}`).join(' L')} Z`}
                        fill="rgba(59,130,246,0.16)"
                        fillRule="evenodd"
                      />
                    )}
                  {selection.type === 'rect' && selection.rect && (
                    <rect
                      x={selection.rect.x}
                      y={selection.rect.y}
                      width={selection.rect.w}
                      height={selection.rect.h}
                      fill={selection.inverted ? 'none' : 'rgba(59,130,246,0.08)'}
                      stroke="#FFFFFF"
                      strokeWidth={1.5 / zoom}
                      strokeDasharray={`${6 / zoom} ${4 / zoom}`}
                      className="marching-ants"
                    />
                  )}
                  {selection.type === 'lasso' && selection.points && selection.points.length > 1 && (
                    <polygon
                      points={selection.points.map((p) => `${p.x},${p.y}`).join(' ')}
                      fill={selection.inverted ? 'none' : 'rgba(59,130,246,0.08)'}
                      stroke="#FFFFFF"
                      strokeWidth={1.5 / zoom}
                      strokeDasharray={`${6 / zoom} ${4 / zoom}`}
                      className="marching-ants"
                    />
                  )}
                </g>
              )}

              {/* Shape Live Preview (all 13 vector shapes) */}
              {shapePreview && (shapePreview.kind || isShapeTool(tool)) && (() => {
                const kind = shapePreview.kind ?? (isShapeTool(tool) ? tool : 'line');
                const allowFill = shapeFilled && kind !== 'line' && kind !== 'arrow';
                return (
                  <path
                    d={buildShapeSvgPath(
                      shapePreview.x1,
                      shapePreview.y1,
                      shapePreview.x2,
                      shapePreview.y2,
                      kind,
                      shapeStrokeWidth
                    )}
                    stroke={brush.color}
                    fill={allowFill ? brush.color : 'none'}
                    strokeWidth={Math.max(0.5, shapeStrokeWidth)}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={brush.opacity}
                  />
                );
              })()}

              {/* Transform Handles */}
              {transformState && (
                <g transform={`translate(${transformState.cx},${transformState.cy}) rotate(${(transformState.rotation * 180) / Math.PI})`}>
                  <rect
                    x={-transformState.width / 2}
                    y={-transformState.height / 2}
                    width={transformState.width}
                    height={transformState.height}
                    fill="none"
                    stroke="#60A5FA"
                    strokeWidth={2 / zoom}
                  />
                  {[
                    [-transformState.width / 2, -transformState.height / 2],
                    [transformState.width / 2, -transformState.height / 2],
                    [-transformState.width / 2, transformState.height / 2],
                    [transformState.width / 2, transformState.height / 2],
                  ].map(([hx, hy], idx) => (
                    <rect
                      key={idx}
                      x={hx - 6 / zoom}
                      y={hy - 6 / zoom}
                      width={12 / zoom}
                      height={12 / zoom}
                      fill="#FFFFFF"
                      stroke="#3B82F6"
                      strokeWidth={2 / zoom}
                    />
                  ))}
                  <line
                    x1={0}
                    y1={-transformState.height / 2}
                    x2={0}
                    y2={-transformState.height / 2 - 28 / zoom}
                    stroke="#60A5FA"
                    strokeWidth={1.5 / zoom}
                  />
                  <circle
                    cx={0}
                    cy={-transformState.height / 2 - 28 / zoom}
                    r={7 / zoom}
                    fill="#3B82F6"
                    stroke="#FFFFFF"
                    strokeWidth={2 / zoom}
                  />
                </g>
              )}

              {/* Crop Overlay */}
              {cropRect && (
                <rect
                  x={cropRect.x}
                  y={cropRect.y}
                  width={cropRect.w}
                  height={cropRect.h}
                  fill="rgba(59,130,246,0.12)"
                  stroke="#60A5FA"
                  strokeWidth={2 / zoom}
                  strokeDasharray={`${8 / zoom} ${4 / zoom}`}
                />
              )}

              {/* Brush / Eraser Cursor Ring (DOM-ref updated for zero re-render flicker) */}
              <circle
                ref={cursorCircleRef}
                cx={0}
                cy={0}
                r={Math.max(1, (tool === 'eraser' ? eraserSize : brush.size) / 2)}
                fill={tool === 'eraser' ? 'rgba(252,165,165,0.08)' : 'none'}
                stroke={tool === 'eraser' ? '#FCA5A5' : 'rgba(255,255,255,0.85)'}
                strokeWidth={1.3 / zoom}
                style={{ opacity: 0, pointerEvents: 'none' }}
              />
            </svg>
          </div>
        </div>

        {/* Right Dockable Tabbed Inspector (Responsive drawer with tap-to-close backdrop on mobile/tablet) */}
        {prefs.showRightDock && (
          <>
            <div
              className="lg:hidden fixed inset-0 bg-black/45 z-[19]"
              onClick={() => onUpdatePrefs({ ...prefs, showRightDock: false })}
            />
            <aside className="absolute right-0 top-0 bottom-0 lg:static w-[min(86vw,300px)] sm:w-[292px] bg-[#121426] border-l border-[#272C4F] flex flex-col shrink-0 z-20 lg:z-10 min-h-0 shadow-2xl lg:shadow-none transition-transform duration-200">
            <div className="flex items-center border-b border-[#272C4F] shrink-0">
              <div className="flex-1 grid grid-cols-4">
              {(
                [
                  { id: 'brush', label: 'Brush', icon: Brush },
                  { id: 'color', label: 'Color', icon: Palette },
                  { id: 'layers', label: 'Layers', icon: Layers },
                  { id: 'ai', label: 'AI', icon: Sparkles },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = prefs.rightTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdatePrefs({ ...prefs, rightTab: id })}
                    className={`flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium border-b-2 transition-colors ${
                      active
                        ? 'border-[var(--accent)] text-[#F4F5FF] bg-[#1A1D36]'
                        : 'border-transparent text-[#A4A9CC] hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                );
              })}
              </div>
              <button
                type="button"
                onClick={() => onUpdatePrefs({ ...prefs, showRightDock: false })}
                title="Paneli bağla"
                className="lg:hidden px-2.5 self-stretch flex items-center justify-center text-[#A4A9CC] hover:text-white border-l border-[#272C4F]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 flex flex-col">
              {prefs.rightTab === 'brush' && (
                <BrushPanel
                  brush={brush}
                  customBrushes={customBrushes}
                  onChangeBrush={(patch) => setBrush((b) => ({ ...b, ...patch }))}
                  onSelectPreset={(preset) => {
                    setBrush((b) => ({ ...preset, opacity: 1, color: b.color }));
                    setTool('brush');
                  }}
                  onSaveCustomBrush={onSaveCustomBrush}
                  onDeleteCustomBrush={onDeleteCustomBrush}
                />
              )}
              {prefs.rightTab === 'color' && (
                <ColorPanel
                  color={brush.color}
                  recentColors={prefs.recentColors}
                  palettes={palettes}
                  onChangeColor={handleSelectColor}
                  onPickEyedropper={() => setTool('eyedropper')}
                  onSavePalette={onSavePalette}
                  onDeletePalette={onDeletePalette}
                  onApplyGradient={handleApplyGradient}
                />
              )}
              {prefs.rightTab === 'layers' && (
                <LayersPanel
                  layers={layers}
                  activeLayerId={activeLayerId}
                  thumbnails={layerThumbs}
                  onSelectLayer={setActiveLayerId}
                  onAddTypedLayer={handleAddTypedLayer}
                  onTriggerImageImport={() => importInputRef.current?.click()}
                  onAddGroup={handleAddGroup}
                  onDuplicateLayer={handleDuplicateLayer}
                  onDeleteLayer={handleDeleteLayer}
                  onRenameLayer={(id, name) => {
                    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, name } : l)));
                    setIsDirty(true);
                  }}
                  onUpdateLayer={handleUpdateLayer}
                  onMoveLayer={handleMoveLayer}
                  onReorderLayer={handleReorderLayer}
                  onMergeDown={handleMergeDown}
                  onMergeVisible={handleMergeVisible}
                  onFlattenAll={handleFlattenAll}
                  onRasterizeText={handleRasterizeText}
                />
              )}
              {prefs.rightTab === 'ai' && (
                <AIAssistantPanel
                  getCanvasSnapshot={getCanvasSnapshot}
                  onSelectColor={(hex) => handleSelectColor(hex, true)}
                  onSavePalette={onSavePalette}
                  onSendToReference={(url) => {
                    setRefImageUrl(url);
                    onUpdatePrefs({ ...prefs, showReferenceWindow: true });
                  }}
                  onImportAsLayer={importImageAsLayer}
                />
              )}
            </div>
          </aside>
          </>
        )}
      </div>

      {/* Mobile Horizontal Tool Strip (< md) with pinned Color button always reachable */}
      {prefs.showLeftDock && (
        <nav className="md:hidden h-14 bg-[#121426] border-t border-[#272C4F] flex items-center shrink-0 z-20">
          <div className="flex-1 min-w-0 px-2 flex items-center gap-1.5 overflow-x-auto studio-scroll">
            {TOOLS.map(({ key, id, label, icon: Icon, action, isActive }) => {
              const active = isActive !== undefined ? isActive : tool === id;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setShowShapesMenu(false);
                    if (action) action();
                    else setTool(id);
                  }}
                  title={label}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    active
                      ? 'bg-[var(--accent)] text-white shadow-[0_0_10px_rgba(124,58,237,0.5)]'
                      : 'text-[#A4A9CC] active:bg-[#1A1D36]'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setShowQuickColor(false);
                setShowShapesMenu((v) => !v);
              }}
              title="More Shapes"
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                showShapesMenu ? 'bg-[#2A2156] text-[#C4B5FD]' : 'text-[#A4A9CC]'
              }`}
            >
              <Shapes className="w-[18px] h-[18px]" />
            </button>
          </div>
          {/* Pinned Color Button — Always 1-tap visible without scrolling */}
          <div className="h-full px-2.5 flex items-center gap-1.5 border-l border-[#272C4F] bg-[#0F1122] shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowShapesMenu(false);
                setShowQuickColor((v) => !v);
              }}
              title="Color / Rənglər"
              aria-label="Quick Color"
              className={`w-8 h-8 rounded-full border-2 shrink-0 transition-transform active:scale-95 ${
                showQuickColor ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/40' : 'border-[#E2E8F0]'
              }`}
              style={{ backgroundColor: brush.color }}
            />
          </div>
        </nav>
      )}

      <OfflineIndicator />

      {/* Bottom Status Bar */}
      <footer className="min-h-7 pb-[env(safe-area-inset-bottom)] bg-[#0F1122] border-t border-[#272C4F] px-2.5 sm:px-3 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] text-[#A4A9CC] shrink-0 z-20 select-none">
        <div className="hidden sm:flex items-center gap-2.5 min-w-0 truncate tabular-nums font-mono">
          <span>{canvasSize.width} × {canvasSize.height} px</span>
          <span aria-hidden="true" className="text-[#3A4354]">·</span>
          <span ref={cursorCoordsRef}>
            X:0 Y:0
          </span>
          <span aria-hidden="true" className="hidden md:inline text-[#3A4354]">·</span>
          <span className="hidden md:inline font-sans text-[#A4A9CC] truncate">
            {activeLayerObj?.name ?? 'Layer'}
            {activeLayerObj?.locked ? ' (Locked)' : ''}
            {isDirty ? ' · Unsaved' : ''}
          </span>
        </div>

        <div className="text-[10px] sm:text-[11px] text-[#A4A9CC] font-medium tracking-wide whitespace-nowrap truncate">
          Mövsum Zülfüqarlı tərəfindən düzəldilib
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.08, z * 0.85))}
            title="Zoom out"
            className="p-0.5 rounded text-[#A4A9CC] hover:text-white hover:bg-[#222646] transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fitToViewport()}
            title="Fit canvas to screen (or pinch with two fingers)"
            className="font-mono text-[11px] text-[#E2E8F0] hover:text-white tabular-nums min-w-[44px] text-center"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(16, z * 1.18))}
            title="Zoom in"
            className="p-0.5 rounded text-[#A4A9CC] hover:text-white hover:bg-[#222646] transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <span aria-hidden="true" className="hidden md:inline text-[#3A4354] mx-0.5">·</span>
          <button
            type="button"
            onClick={() => setRotation(0)}
            title="Reset canvas rotation"
            className="hidden md:inline font-mono text-[11px] text-[#A4A9CC] hover:text-white tabular-nums min-w-[34px] text-center"
          >
            {Math.round(rotation)}°
          </button>
        </div>
      </footer>

      {/* Bottom Collapsible Animation Timeline */}
      {prefs.showTimeline && (
        <TimelinePanel
          frames={frames}
          activeFrameId={activeFrameId}
          isPlaying={isPlaying}
          fps={fps}
          loop={loop}
          onionSkin={onionSkin}
          onSelectFrame={(id) => switchToFrame(id)}
          onAddFrame={handleAddFrame}
          onDuplicateFrame={handleDuplicateFrame}
          onDeleteFrame={handleDeleteFrame}
          onReorderFrames={handleReorderFrames}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onChangeFps={setFps}
          onToggleLoop={() => setLoop((l) => !l)}
          onToggleOnionSkin={() => setOnionSkin((o) => !o)}
          onExportFrames={handleExportSpriteStrip}
          onExportGif={handleExportGif}
        />
      )}

      {/* Text Layer Creator Modal */}
      {showTextModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="animate-modal-in w-full max-w-sm rounded-2xl bg-[#121426] border border-[#3B4170] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-2">
                <Type className="w-4 h-4 text-[#A78BFA]" />
                Mətn Qatı Əlavə Et
              </h3>
              <button
                type="button"
                onClick={() => setShowTextModal(false)}
                className="p-1 rounded-lg text-[#A4A9CC] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-[#A4A9CC]">Mətn</span>
              <input
                autoFocus
                type="text"
                value={textDraft}
                onChange={(e) => setTextDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddTextLayer()}
                placeholder="Mətni daxil edin..."
                className="w-full px-3 py-2 text-sm rounded-xl bg-[#0F1122] border border-[#272C4F] text-white focus:outline-none focus:border-[var(--accent)]"
              />
            </label>
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs text-[#A4A9CC]">
                <span>Ölçü</span>
                <span className="font-mono text-white">{textFontSize} px</span>
              </div>
              <input
                type="range"
                min={16}
                max={260}
                value={textFontSize}
                onChange={(e) => setTextFontSize(Number(e.target.value))}
                className="studio-slider"
              />
            </label>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTextModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-[#1A1D36] text-[#F4F5FF]"
              >
                Ləğv et
              </button>
              <button
                type="button"
                onClick={handleAddTextLayer}
                className="btn-cosmic px-4 py-2 text-xs font-semibold rounded-xl text-white"
              >
                Əlavə Et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Reference Window */}
      {prefs.showReferenceWindow && (
        <ReferenceWindow
          imageUrl={refImageUrl}
          onChangeImage={setRefImageUrl}
          onPickColor={(hex) => handleSelectColor(hex, true)}
          onClose={() => onUpdatePrefs({ ...prefs, showReferenceWindow: false })}
        />
      )}

      {/* Clear Layer Safeguard Confirmation */}
      {confirmClearLayer && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#121426] border border-[#272D39] p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">
              {selection ? 'Clear Selected Area?' : 'Clear Active Layer?'}
            </h3>
            <p className="text-xs text-[#A1AAB8] leading-relaxed">
              This will erase {selection ? 'pixels inside your active selection' : `all artwork on "${activeLayerObj?.name ?? 'this layer'}"`}. You can still undo immediately with Ctrl+Z.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearLayer(false)}
                className="px-3.5 py-1.5 text-xs rounded-lg text-[#C6CDD8] hover:bg-[#232833]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearSelectionOrLayer}
                className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-white"
              >
                Clear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      {showExport && (
        <ExportModal
          projectName={docName}
          width={canvasSize.width}
          height={canvasSize.height}
          onClose={() => setShowExport(false)}
          onExportImage={handleExportImage}
          onExportProjectFile={(name) => {
            const snap = buildProjectSnapshot();
            snap.name = name;
            exportProjectFile(snap);
          }}
        />
      )}

      {showAdjustments && activeLayerCanvas && (
        <AdjustmentsModal
          sourceCanvas={activeLayerCanvas}
          onClose={() => setShowAdjustments(false)}
          onApply={(adj: ImageAdjustments) => {
            pushUndo(activeLayerId);
            const tmp = cloneCanvas(activeLayerCanvas);
            applyAdjustmentsToCanvas(tmp, activeLayerCanvas, adj);
            updateLayerThumb(activeLayerId);
            compositeDisplay();
            setIsDirty(true);
            setShowAdjustments(false);
          }}
        />
      )}

      {showCanvasSettings && (
        <CanvasSettingsModal
          width={canvasSize.width}
          height={canvasSize.height}
          backgroundType={bgType}
          backgroundColor={bgColor}
          onClose={() => setShowCanvasSettings(false)}
          onApply={(opts) => {
            const resized = opts.width !== canvasSize.width || opts.height !== canvasSize.height;
            if (resized) {
              pushUndo();
              const thumbs: Record<string, string> = {};
              layerCanvasesRef.current.forEach((c, id) => {
                const next = createBlankCanvas(opts.width, opts.height);
                const ctx = next.getContext('2d');
                if (ctx) {
                  if (opts.scaleContent) {
                    const scale = Math.min(opts.width / c.width, opts.height / c.height);
                    const dw = c.width * scale;
                    const dh = c.height * scale;
                    ctx.drawImage(c, (opts.width - dw) / 2, (opts.height - dh) / 2, dw, dh);
                  } else {
                    const dx = Math.round((opts.width - c.width) / 2);
                    const dy = Math.round((opts.height - c.height) / 2);
                    ctx.drawImage(c, dx, dy);
                  }
                }
                layerCanvasesRef.current.set(id, next);
                thumbs[id] = makeThumb(next, 56);
              });
              setLayerThumbs(thumbs);
              setCanvasSize({ width: opts.width, height: opts.height });
              setSelection(null);
              setCropRect(null);
              requestAnimationFrame(() => fitToViewport(opts.width, opts.height));
            }
            setBgType(opts.backgroundType);
            setBgColor(opts.backgroundColor);
            setIsDirty(true);
            setShowCanvasSettings(false);
          }}
        />
      )}

      {showTutorials && (
        <TutorialsModal
          onClose={() => setShowTutorials(false)}
          onSelectBrushByName={(name) => {
            const found = findBrushByIdOrAlias(name, customBrushes);
            setBrush((b) => ({ ...found, color: b.color }));
            setTool('brush');
          }}
        />
      )}
    </div>
  );
}
