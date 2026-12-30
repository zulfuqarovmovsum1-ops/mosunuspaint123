export type BrushTexture =
  | 'smooth'
  | 'grain'
  | 'charcoal'
  | 'paper'
  | 'canvas'
  | 'crosshatch'
  | 'stipple'
  | 'bristle'
  | 'spray'
  | 'pixel'
  | 'soft'
  | 'watercolor';

export type BrushCategory = 'Pencil' | 'Pen' | 'Paint' | 'Special' | 'Custom';

export type BrushEngineKind =
  | 'standard'
  | 'pencil-hb'
  | 'pencil-2b'
  | 'pencil-4b'
  | 'pencil-6b'
  | 'pencil'
  | 'mechanical-pencil'
  | 'fineliner'
  | 'gpen'
  | 'dip-pen'
  | 'technical-pen'
  | 'ink'
  | 'calligraphy'
  | 'watercolor'
  | 'oil'
  | 'acrylic'
  | 'gouache'
  | 'marker'
  | 'dry-brush'
  | 'crayon'
  | 'charcoal'
  | 'airbrush'
  | 'spray'
  | 'neon'
  | 'glow'
  | 'pixel'
  | 'texture'
  | 'blur'
  | 'smudge'
  | 'smoke'
  | 'cloud'
  | 'fur';

export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export const BLEND_MODE_OPTIONS: Array<{ value: BlendMode; label: string }> = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'color-burn', label: 'Color Burn' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
  { value: 'hue', label: 'Hue' },
  { value: 'saturation', label: 'Saturation' },
  { value: 'color', label: 'Color' },
  { value: 'luminosity', label: 'Luminosity' },
];

export interface BrushPreset {
  id: string;
  name: string;
  category: BrushCategory;
  engine: BrushEngineKind;
  size: number;
  opacity: number; // 0..1
  hardness: number; // 0..1
  spacing: number; // 0.02..1.5
  stabilization: number; // 0..0.95 (pulled-string / jitter damping)
  smoothing?: number; // 0..1 (curve interpolation smoothness)
  pressureSensitivity: boolean;
  pressureAmount?: number; // 0..1 (curve strength when pressure sensitivity is on)
  tiltSensitivity?: boolean; // respond to stylus tiltX/tiltY where supported
  texture: BrushTexture;
  textureStrength?: number; // 0..1
  textureScale?: number; // 0.5..3
  blendMode: BlendMode;
  angle?: number; // 0..360 degrees
  followStroke?: boolean; // orient tip dynamically along stroke tangent
  scatter?: number; // 0..2
  smudgeStrength?: number; // 0..1
  description?: string;
  isCustom?: boolean;
}

export interface BrushSettings extends BrushPreset {
  color: string;
}

export type ShapeToolId =
  | 'line'
  | 'arrow'
  | 'rect'
  | 'round-rect'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'pentagon'
  | 'hexagon'
  | 'star'
  | 'heart'
  | 'speech-bubble';

export type ToolId =
  | 'brush'
  | 'eraser'
  | 'fill'
  | 'eyedropper'
  | 'select-rect'
  | 'select-lasso'
  | 'move'
  | 'transform'
  | ShapeToolId
  | 'crop';

export type BackgroundType = 'white' | 'transparent' | 'dark' | 'custom';

export type LayerKind = 'layer' | 'image' | 'text' | 'background' | 'group';

export interface Layer {
  id: string;
  name: string;
  type: LayerKind;
  parentId: string | null;
  visible: boolean;
  locked: boolean;
  alphaLock?: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;
  clipped: boolean;
  collapsed?: boolean;
  dataUrl?: string; // persisted PNG data URL
  // Text layer metadata
  textContent?: string;
  textColor?: string;
  textSize?: number;
  textFont?: string;
  textAlign?: 'left' | 'center' | 'right';
  textX?: number;
  textY?: number;
  // Background layer metadata
  bgColor?: string;
}

export interface AnimationFrame {
  id: string;
  name: string;
  durationMs: number;
  layers: Layer[]; // each frame stores its layer tree snapshot
  thumbnailDataUrl?: string;
}

export interface GuidesState {
  symmetry: 'none' | 'vertical' | 'horizontal' | 'quad' | 'radial';
  radialCount: number;
  radialMirror?: boolean;
  gridEnabled: boolean;
  gridSize: number;
  gridOpacity: number;
  rulerEnabled: boolean;
  rulerAngle: number; // degrees
  rulerOrigin: { x: number; y: number };
  perspective: 'none' | '1-point' | '2-point';
  horizonY: number; // normalized 0..1
  vp1X: number; // normalized -0.5..1.5
  vp2X: number; // normalized -0.5..1.5
}

export interface ProjectRecord {
  id: string;
  name: string;
  formatVersion: string;
  width: number;
  height: number;
  backgroundType: BackgroundType;
  backgroundColor: string;
  createdAt: number;
  updatedAt: number;
  timeSpentSeconds: number;
  layers: Layer[];
  activeLayerId: string;
  frames: AnimationFrame[];
  activeFrameId: string;
  thumbnailDataUrl?: string;
  guides: GuidesState;
  lastBrushId?: string;
  lastColor?: string;
}

export interface PaletteGroup {
  id: string;
  name: string;
  colors: string[];
  isCustom?: boolean;
}

export interface GradientStop {
  id: string;
  color: string;
  position: number; // 0..1
}

export interface GradientConfig {
  type: 'linear' | 'radial';
  angle: number; // degrees
  stops: GradientStop[];
}

export interface ShortcutMap {
  brush: string;
  eraser: string;
  fill: string;
  eyedropper: string;
  selectRect: string;
  selectLasso: string;
  move: string;
  transform: string;
  line: string;
  rect: string;
  ellipse: string;
  crop: string;
  undo: string;
  redo: string;
  save: string;
  brushSmaller: string;
  brushLarger: string;
  flipHorizontal: string;
}

export interface WorkspacePrefs {
  showLeftDock: boolean;
  showRightDock: boolean;
  showTimeline: boolean;
  showReferenceWindow: boolean;
  rightTab: 'brush' | 'color' | 'layers' | 'ai';
  autosaveIntervalSec: number;
  defaultWidth: number;
  defaultHeight: number;
  undoLimit: number;
  shortcuts: ShortcutMap;
  recentColors: string[];
}

export interface SelectionState {
  type: 'rect' | 'lasso';
  rect?: { x: number; y: number; w: number; h: number };
  points?: Array<{ x: number; y: number }>;
  inverted?: boolean;
}

export interface ImageAdjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  hue: number; // -180..180
  saturation: number; // -100..100
  blur: number; // 0..20 px
}

export interface TemplateItem {
  id: string;
  name: string;
  category: 'Preset' | 'Illustration' | 'Study' | 'Animation';
  width: number;
  height: number;
  backgroundType: BackgroundType;
  backgroundColor: string;
  description: string;
  previewImage?: string;
}

export interface TutorialItem {
  id: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  summary: string;
  steps: string[];
  recommendedBrush: string;
}
