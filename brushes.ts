import type {
  BrushEngineKind,
  BrushPreset,
  BrushSettings,
  BrushTexture,
  GuidesState,
} from '../types/studio';
import { hexToRgb, hexToRgbaString } from './color';

export const BUILT_IN_BRUSHES: BrushPreset[] = [
  // =========================================================================
  // QƏLƏM FIRÇALARI (Pencil)
  // =========================================================================
  {
    id: 'hb-pencil',
    name: 'HB Pencil',
    category: 'Pencil',
    engine: 'pencil-hb',
    size: 7,
    opacity: 1,
    hardness: 0.62,
    spacing: 0.06,
    stabilization: 0.24,
    smoothing: 0.4,
    pressureSensitivity: true,
    pressureAmount: 0.72,
    tiltSensitivity: true,
    texture: 'grain',
    textureStrength: 0.56,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    description: 'Adi qələm.',
  },
  {
    id: '2b-pencil',
    name: '2B Pencil',
    category: 'Pencil',
    engine: 'pencil-2b',
    size: 10,
    opacity: 1,
    hardness: 0.48,
    spacing: 0.06,
    stabilization: 0.2,
    smoothing: 0.4,
    pressureSensitivity: true,
    pressureAmount: 0.8,
    tiltSensitivity: true,
    texture: 'paper',
    textureStrength: 0.68,
    textureScale: 1.1,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    description: 'Yumşaq, tünd qələm.',
  },
  {
    id: '4b-pencil',
    name: '4B Pencil',
    category: 'Pencil',
    engine: 'pencil-4b',
    size: 15,
    opacity: 1,
    hardness: 0.36,
    spacing: 0.075,
    stabilization: 0.16,
    smoothing: 0.34,
    pressureSensitivity: true,
    pressureAmount: 0.86,
    tiltSensitivity: true,
    texture: 'charcoal',
    textureStrength: 0.78,
    textureScale: 1.25,
    blendMode: 'source-over',
    angle: 18,
    followStroke: true,
    scatter: 0.12,
    description: 'Daha qalın və tünd eskiz.',
  },
  {
    id: '6b-pencil',
    name: '6B Pencil',
    category: 'Pencil',
    engine: 'pencil-6b',
    size: 22,
    opacity: 1,
    hardness: 0.25,
    spacing: 0.085,
    stabilization: 0.14,
    smoothing: 0.3,
    pressureSensitivity: true,
    pressureAmount: 0.9,
    tiltSensitivity: true,
    texture: 'charcoal',
    textureStrength: 0.86,
    textureScale: 1.35,
    blendMode: 'multiply',
    angle: 28,
    followStroke: true,
    scatter: 0.2,
    description: 'Kömürə yaxın tekstura.',
  },
  {
    id: 'mechanical-pencil',
    name: 'Mechanical Pencil',
    category: 'Pencil',
    engine: 'mechanical-pencil',
    size: 2.5,
    opacity: 1,
    hardness: 0.94,
    spacing: 0.04,
    stabilization: 0.38,
    smoothing: 0.45,
    pressureSensitivity: true,
    pressureAmount: 0.48,
    texture: 'grain',
    textureStrength: 0.26,
    textureScale: 0.85,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    description: 'Nazik və dəqiq xətt.',
  },
  {
    id: 'charcoal',
    name: 'Charcoal',
    category: 'Pencil',
    engine: 'charcoal',
    size: 28,
    opacity: 1,
    hardness: 0.18,
    spacing: 0.08,
    stabilization: 0.12,
    smoothing: 0.28,
    pressureSensitivity: true,
    pressureAmount: 0.88,
    tiltSensitivity: true,
    texture: 'charcoal',
    textureStrength: 0.92,
    textureScale: 1.4,
    blendMode: 'source-over',
    angle: 24,
    followStroke: true,
    scatter: 0.22,
    description: 'Yumşaq kömür teksturası.',
  },
  {
    id: 'crayon',
    name: 'Crayon',
    category: 'Pencil',
    engine: 'crayon',
    size: 24,
    opacity: 1,
    hardness: 0.42,
    spacing: 0.075,
    stabilization: 0.15,
    smoothing: 0.3,
    pressureSensitivity: true,
    pressureAmount: 0.8,
    tiltSensitivity: true,
    texture: 'paper',
    textureStrength: 0.86,
    textureScale: 1.25,
    blendMode: 'source-over',
    angle: 16,
    followStroke: true,
    scatter: 0.14,
    description: 'Mum təbaşir teksturası.',
  },

  // =========================================================================
  // MÜRƏKKƏB FIRÇALARI (Pen)
  // =========================================================================
  {
    id: 'g-pen',
    name: 'G-Pen',
    category: 'Pen',
    engine: 'gpen',
    size: 8,
    opacity: 1,
    hardness: 0.98,
    spacing: 0.03,
    stabilization: 0.22,
    smoothing: 0.4,
    pressureSensitivity: true,
    pressureAmount: 0.94,
    texture: 'smooth',
    textureStrength: 0,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: true,
    description: 'Manga və anime konturları.',
  },
  {
    id: 'dip-pen',
    name: 'Dip Pen',
    category: 'Pen',
    engine: 'dip-pen',
    size: 10,
    opacity: 1,
    hardness: 0.95,
    spacing: 0.032,
    stabilization: 0.22,
    smoothing: 0.38,
    pressureSensitivity: true,
    pressureAmount: 0.88,
    texture: 'grain',
    textureStrength: 0.14,
    textureScale: 0.9,
    blendMode: 'source-over',
    angle: 28,
    followStroke: true,
    description: 'Klassik mürəkkəb effekti.',
  },
  {
    id: 'fine-liner',
    name: 'Fine Liner',
    category: 'Pen',
    engine: 'fineliner',
    size: 4,
    opacity: 1,
    hardness: 0.97,
    spacing: 0.035,
    stabilization: 0.24,
    smoothing: 0.34,
    pressureSensitivity: false,
    pressureAmount: 0.2,
    texture: 'smooth',
    textureStrength: 0.04,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    description: 'Nazik, dəqiq xətlər.',
  },
  {
    id: 'calligraphy-pen',
    name: 'Calligraphy',
    category: 'Pen',
    engine: 'calligraphy',
    size: 20,
    opacity: 1,
    hardness: 0.96,
    spacing: 0.03,
    stabilization: 0.22,
    smoothing: 0.4,
    pressureSensitivity: true,
    pressureAmount: 0.65,
    tiltSensitivity: true,
    texture: 'smooth',
    textureStrength: 0.02,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 38,
    followStroke: false,
    description: 'Xəttin istiqamətinə görə qalınlığı dəyişən yazı fırçası.',
  },
  {
    id: 'technical-pen',
    name: 'Technical Pen',
    category: 'Pen',
    engine: 'technical-pen',
    size: 3,
    opacity: 1,
    hardness: 1,
    spacing: 0.032,
    stabilization: 0.32,
    smoothing: 0.45,
    pressureSensitivity: false,
    pressureAmount: 0,
    texture: 'smooth',
    textureStrength: 0,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    description: 'Dəqiq texniki çertyoj qələmi.',
  },

  // =========================================================================
  // BOYA FIRÇALARI (Paint)
  // =========================================================================
  {
    id: 'watercolor',
    name: 'Watercolor',
    category: 'Paint',
    engine: 'watercolor',
    size: 46,
    opacity: 1,
    hardness: 0.22,
    spacing: 0.1,
    stabilization: 0.26,
    smoothing: 0.48,
    pressureSensitivity: true,
    pressureAmount: 0.72,
    texture: 'watercolor',
    textureStrength: 0.78,
    textureScale: 1.2,
    blendMode: 'multiply',
    angle: 0,
    followStroke: false,
    scatter: 0.06,
    description: 'Şəffaf, sulu boya.',
  },
  {
    id: 'oil-paint',
    name: 'Oil Paint',
    category: 'Paint',
    engine: 'oil',
    size: 38,
    opacity: 1,
    hardness: 0.74,
    spacing: 0.065,
    stabilization: 0.22,
    smoothing: 0.44,
    pressureSensitivity: true,
    pressureAmount: 0.68,
    tiltSensitivity: true,
    texture: 'bristle',
    textureStrength: 0.72,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: true,
    description: 'Qalın yağlı boya teksturası.',
  },
  {
    id: 'acrylic',
    name: 'Acrylic',
    category: 'Paint',
    engine: 'acrylic',
    size: 32,
    opacity: 1,
    hardness: 0.86,
    spacing: 0.065,
    stabilization: 0.22,
    smoothing: 0.42,
    pressureSensitivity: true,
    pressureAmount: 0.6,
    texture: 'bristle',
    textureStrength: 0.48,
    textureScale: 0.95,
    blendMode: 'source-over',
    angle: 0,
    followStroke: true,
    description: 'Akril boya.',
  },
  {
    id: 'gouache',
    name: 'Gouache',
    category: 'Paint',
    engine: 'gouache',
    size: 36,
    opacity: 1,
    hardness: 0.66,
    spacing: 0.075,
    stabilization: 0.24,
    smoothing: 0.46,
    pressureSensitivity: true,
    pressureAmount: 0.68,
    texture: 'paper',
    textureStrength: 0.52,
    textureScale: 1.05,
    blendMode: 'source-over',
    angle: 12,
    followStroke: true,
    description: 'Örtücü, mat boya.',
  },
  {
    id: 'dry-brush',
    name: 'Dry Brush',
    category: 'Paint',
    engine: 'dry-brush',
    size: 34,
    opacity: 1,
    hardness: 0.72,
    spacing: 0.08,
    stabilization: 0.16,
    smoothing: 0.3,
    pressureSensitivity: true,
    pressureAmount: 0.82,
    tiltSensitivity: true,
    texture: 'canvas',
    textureStrength: 0.85,
    textureScale: 1.15,
    blendMode: 'source-over',
    angle: 0,
    followStroke: true,
    scatter: 0.14,
    description: 'Quru və parçalı boya effekti.',
  },
  {
    id: 'marker',
    name: 'Marker',
    category: 'Paint',
    engine: 'marker',
    size: 28,
    opacity: 1,
    hardness: 0.88,
    spacing: 0.055,
    stabilization: 0.28,
    smoothing: 0.44,
    pressureSensitivity: false,
    pressureAmount: 0.15,
    texture: 'smooth',
    textureStrength: 0.1,
    textureScale: 1.0,
    blendMode: 'multiply',
    angle: 28,
    followStroke: false,
    description: 'Şəffaf spirtli marker.',
  },

  // =========================================================================
  // XÜSUSİ FIRÇALAR (Special)
  // =========================================================================
  {
    id: 'airbrush',
    name: 'Airbrush',
    category: 'Special',
    engine: 'airbrush',
    size: 64,
    opacity: 1,
    hardness: 0.05,
    spacing: 0.08,
    stabilization: 0.24,
    smoothing: 0.48,
    pressureSensitivity: true,
    pressureAmount: 0.8,
    texture: 'soft',
    textureStrength: 0.15,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    description: 'Yumşaq rəng keçidi.',
  },
  {
    id: 'spray',
    name: 'Spray',
    category: 'Special',
    engine: 'spray',
    size: 54,
    opacity: 1,
    hardness: 0.35,
    spacing: 0.14,
    stabilization: 0.12,
    smoothing: 0.22,
    pressureSensitivity: true,
    pressureAmount: 0.78,
    texture: 'spray',
    textureStrength: 0.85,
    textureScale: 1.2,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    scatter: 0.88,
    description: 'Püskürtmə effekti.',
  },
  {
    id: 'neon',
    name: 'Neon',
    category: 'Special',
    engine: 'neon',
    size: 16,
    opacity: 1,
    hardness: 0.75,
    spacing: 0.04,
    stabilization: 0.42,
    smoothing: 0.56,
    pressureSensitivity: true,
    pressureAmount: 0.65,
    texture: 'soft',
    textureStrength: 0,
    textureScale: 1.0,
    blendMode: 'screen',
    angle: 0,
    followStroke: false,
    description: 'Parlaq neon xətti.',
  },
  {
    id: 'glow',
    name: 'Glow',
    category: 'Special',
    engine: 'glow',
    size: 38,
    opacity: 1,
    hardness: 0.1,
    spacing: 0.075,
    stabilization: 0.3,
    smoothing: 0.48,
    pressureSensitivity: true,
    pressureAmount: 0.72,
    texture: 'soft',
    textureStrength: 0,
    textureScale: 1.0,
    blendMode: 'screen',
    angle: 0,
    followStroke: false,
    description: 'İşıqlı xətt.',
  },
  {
    id: 'smoke',
    name: 'Smoke',
    category: 'Special',
    engine: 'smoke',
    size: 58,
    opacity: 1,
    hardness: 0.08,
    spacing: 0.12,
    stabilization: 0.26,
    smoothing: 0.54,
    pressureSensitivity: true,
    pressureAmount: 0.72,
    tiltSensitivity: false,
    texture: 'soft',
    textureStrength: 0.45,
    textureScale: 1.4,
    blendMode: 'source-over',
    angle: 0,
    followStroke: true,
    scatter: 0.36,
    description: 'Tüstü teksturası.',
  },
  {
    id: 'cloud',
    name: 'Cloud',
    category: 'Special',
    engine: 'cloud',
    size: 68,
    opacity: 1,
    hardness: 0.18,
    spacing: 0.18,
    stabilization: 0.22,
    smoothing: 0.48,
    pressureSensitivity: true,
    pressureAmount: 0.76,
    tiltSensitivity: false,
    texture: 'watercolor',
    textureStrength: 0.52,
    textureScale: 1.35,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    scatter: 0.42,
    description: 'Bulud teksturası.',
  },
  {
    id: 'fur',
    name: 'Fur',
    category: 'Special',
    engine: 'fur',
    size: 28,
    opacity: 1,
    hardness: 0.82,
    spacing: 0.09,
    stabilization: 0.28,
    smoothing: 0.52,
    pressureSensitivity: true,
    pressureAmount: 0.86,
    tiltSensitivity: true,
    texture: 'bristle',
    textureStrength: 0.5,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: true,
    scatter: 0.12,
    description: 'Tük teksturası.',
  },
  {
    id: 'pixel-brush',
    name: 'Pixel',
    category: 'Special',
    engine: 'pixel',
    size: 8,
    opacity: 1,
    hardness: 1,
    spacing: 0.18,
    stabilization: 0,
    smoothing: 0,
    pressureSensitivity: false,
    pressureAmount: 0,
    texture: 'pixel',
    textureStrength: 0,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    description: 'Kvadrat piksellər.',
  },
  {
    id: 'texture-brush',
    name: 'Texture Brush',
    category: 'Special',
    engine: 'texture',
    size: 42,
    opacity: 1,
    hardness: 0.55,
    spacing: 0.12,
    stabilization: 0.16,
    smoothing: 0.32,
    pressureSensitivity: true,
    pressureAmount: 0.75,
    texture: 'canvas',
    textureStrength: 0.92,
    textureScale: 1.3,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    scatter: 0.2,
    description: 'Seçilmiş teksturaya uyğun orqanik fırça izi.',
  },
  {
    id: 'blur-brush',
    name: 'Blur Brush',
    category: 'Special',
    engine: 'blur',
    size: 44,
    opacity: 1,
    hardness: 0.22,
    spacing: 0.12,
    stabilization: 0.16,
    smoothing: 0.36,
    pressureSensitivity: true,
    pressureAmount: 0.75,
    texture: 'soft',
    textureStrength: 0,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    smudgeStrength: 0.62,
    description: 'Mövcud rəsmi yumşaq bulanıqlaşdırır.',
  },
  {
    id: 'smudge-brush',
    name: 'Smudge Brush',
    category: 'Special',
    engine: 'smudge',
    size: 38,
    opacity: 1,
    hardness: 0.36,
    spacing: 0.08,
    stabilization: 0.15,
    smoothing: 0.38,
    pressureSensitivity: true,
    pressureAmount: 0.78,
    texture: 'soft',
    textureStrength: 0,
    textureScale: 1.0,
    blendMode: 'source-over',
    angle: 0,
    followStroke: false,
    smudgeStrength: 0.78,
    description: 'Yaş boyanı barmaq kimi yayıb qarışdırır.',
  },
];

// Alias lookup so legacy saved projects and tutorial links resolve cleanly
const LEGACY_BRUSH_ALIASES: Record<string, string> = {
  pencil: 'hb-pencil',
  'ink-pen': 'g-pen',
  'neon-brush': 'neon',
  'glow-brush': 'glow',
  'ink pen': 'g-pen',
  'glow brush': 'glow',
  'neon brush': 'neon',
};

export function findBrushByIdOrAlias(
  idOrName: string | undefined,
  customBrushes: BrushPreset[] = []
): BrushPreset {
  const all = [...BUILT_IN_BRUSHES, ...customBrushes];
  if (!idOrName) return BUILT_IN_BRUSHES.find((b) => b.id === 'g-pen') || BUILT_IN_BRUSHES[0];

  const exact = all.find((b) => b.id === idOrName);
  if (exact) return exact;

  const lower = idOrName.toLowerCase();
  const byName = all.find((b) => b.name.toLowerCase() === lower);
  if (byName) return byName;

  const aliasId = LEGACY_BRUSH_ALIASES[lower];
  if (aliasId) {
    const mapped = all.find((b) => b.id === aliasId);
    if (mapped) return mapped;
  }

  return BUILT_IN_BRUSHES.find((b) => b.id === 'g-pen') || BUILT_IN_BRUSHES[0];
}

// Deterministic fast hash for repeatable procedural grain
function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

// Procedural tileable texture masks cached per texture kind
const texturePatternCache = new Map<BrushTexture, HTMLCanvasElement>();

function getTextureCanvas(texture: BrushTexture): HTMLCanvasElement {
  const cached = texturePatternCache.get(texture);
  if (cached) return cached;

  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      let val = 1;

      switch (texture) {
        case 'grain': {
          const n = pseudoRand(x * 1.13 + y * 17.31);
          const n2 = pseudoRand(Math.floor(x / 2) * 3.7 + Math.floor(y / 2) * 29.1);
          val = 0.25 + (n * 0.6 + n2 * 0.4) * 0.75;
          break;
        }
        case 'paper': {
          const wave = Math.sin(x * 0.35) * Math.cos(y * 0.38) * 0.25 + 0.5;
          const fine = pseudoRand(x * 2.1 + y * 13.7) * 0.55;
          val = Math.max(0.08, Math.min(1, wave * 0.65 + fine));
          break;
        }
        case 'canvas': {
          const warp = Math.pow(Math.abs(Math.sin((x * Math.PI) / 6)), 0.7);
          const weft = Math.pow(Math.abs(Math.sin((y * Math.PI) / 6)), 0.7);
          const checker = (Math.floor(x / 6) + Math.floor(y / 6)) % 2 === 0;
          const weave = checker ? warp * 0.72 + weft * 0.28 : weft * 0.72 + warp * 0.28;
          val = Math.max(0.08, Math.min(1, weave * 0.85 + pseudoRand(x + y * 99) * 0.25));
          break;
        }
        case 'charcoal': {
          const coarse = pseudoRand(Math.floor(x / 3) * 5.1 + Math.floor(y / 2) * 41.3);
          const micro = pseudoRand(x * 0.9 + y * 23.1);
          val = coarse > 0.38 ? 0.35 + micro * 0.65 : micro * 0.22;
          break;
        }
        case 'crosshatch': {
          const diag1 = (x + y) % 8;
          const diag2 = (x - y + size * 2) % 10;
          const line = diag1 <= 1 || diag2 <= 1 ? 1 : 0.14;
          val = Math.min(1, line * (0.7 + pseudoRand(x * 1.4 + y * 9.8) * 0.4));
          break;
        }
        case 'stipple': {
          const n = pseudoRand(x * 7.1 + y * 31.9);
          val = n > 0.58 ? 0.95 : 0.05;
          break;
        }
        case 'bristle': {
          const streak = Math.abs(Math.sin(y * 0.82 + pseudoRand(y * 3.1) * 1.4));
          val = 0.16 + streak * 0.84;
          break;
        }
        case 'watercolor': {
          const blob =
            Math.sin(x * 0.14) * Math.cos(y * 0.13) * 0.25 +
            Math.sin((x + y) * 0.09) * 0.2 +
            0.55;
          val = Math.max(0.15, Math.min(1, blob + (pseudoRand(x * 1.7 + y * 11.3) - 0.5) * 0.28));
          break;
        }
        case 'spray': {
          val = pseudoRand(x * 4.3 + y * 19.7) > 0.65 ? 1 : 0.08;
          break;
        }
        case 'pixel': {
          val = 1;
          break;
        }
        case 'soft':
        case 'smooth':
        default: {
          val = 1;
          break;
        }
      }

      const alpha = Math.round(Math.max(0, Math.min(1, val)) * 255);
      d[idx] = 255;
      d[idx + 1] = 255;
      d[idx + 2] = 255;
      d[idx + 3] = alpha;
    }
  }

  ctx.putImageData(img, 0, 0);
  texturePatternCache.set(texture, c);
  return c;
}

// Compute symmetry points around canvas center
export function getSymmetryPoints(
  x: number,
  y: number,
  width: number,
  height: number,
  guides: GuidesState
): Array<{ x: number; y: number }> {
  const mode = guides.symmetry;
  if (mode === 'none') return [{ x, y }];

  const cx = width / 2;
  const cy = height / 2;
  const dx = x - cx;
  const dy = y - cy;

  if (mode === 'vertical') {
    return [
      { x, y },
      { x: cx - dx, y },
    ];
  }
  if (mode === 'horizontal') {
    return [
      { x, y },
      { x, y: cy - dy },
    ];
  }
  if (mode === 'quad') {
    return [
      { x, y },
      { x: cx - dx, y },
      { x, y: cy - dy },
      { x: cx - dx, y: cy - dy },
    ];
  }
  const count = Math.max(2, Math.min(16, Math.round(guides.radialCount || 6)));
  const mirror = Boolean(guides.radialMirror);
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const theta = (i / count) * Math.PI * 2;
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    pts.push({
      x: cx + dx * cos - dy * sin,
      y: cy + dx * sin + dy * cos,
    });
    if (mirror) {
      const my = -dy;
      pts.push({
        x: cx + dx * cos - my * sin,
        y: cy + dx * sin + my * cos,
      });
    }
  }
  return pts;
}

// Snap a point along the active straight ruler if enabled
export function snapToRuler(
  x: number,
  y: number,
  startX: number,
  startY: number,
  guides: GuidesState
): { x: number; y: number } {
  if (!guides.rulerEnabled) return { x, y };
  const rad = (guides.rulerAngle * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);
  const proj = (x - startX) * ux + (y - startY) * uy;
  return {
    x: startX + proj * ux,
    y: startY + proj * uy,
  };
}

// Offscreen scratch buffers for smudge/blur/textured stamp compositing
let scratchCanvas: HTMLCanvasElement | null = null;
function getScratchCanvas(size: number): HTMLCanvasElement {
  if (!scratchCanvas) scratchCanvas = document.createElement('canvas');
  // Bucket size to multiples of 64px to avoid constant GPU reallocation while drawing
  const s = Math.max(64, Math.ceil(size / 64) * 64);
  if (scratchCanvas.width < s || scratchCanvas.height < s) {
    scratchCanvas.width = s;
    scratchCanvas.height = s;
  }
  return scratchCanvas;
}

let stampCanvas: HTMLCanvasElement | null = null;
function getStampCanvas(size: number): HTMLCanvasElement {
  if (!stampCanvas) stampCanvas = document.createElement('canvas');
  const s = Math.max(64, Math.ceil(size / 64) * 64);
  if (stampCanvas.width < s || stampCanvas.height < s) {
    stampCanvas.width = s;
    stampCanvas.height = s;
  }
  return stampCanvas;
}

const patternCache = new Map<BrushTexture, CanvasPattern | null>();
function getTexturePattern(
  ctx: CanvasRenderingContext2D,
  texture: BrushTexture
): CanvasPattern | null {
  if (patternCache.has(texture)) return patternCache.get(texture) ?? null;
  const tex = getTextureCanvas(texture);
  const pat = ctx.createPattern(tex, 'repeat');
  patternCache.set(texture, pat);
  return pat;
}

// Helper to stamp a clean, fast textured ellipse masked by a cached CanvasPattern
function stampTexturedDab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha: number,
  hardness: number,
  texture: BrushTexture,
  textureStrength: number,
  textureScale: number,
  angleRad: number,
  aspectY = 1,
  seed = 1
): void {
  const { r, g, b } = hexToRgb(color);
  const rx = Math.max(0.75, size / 2);
  const safeAspect = Math.max(0.18, Math.min(1, aspectY));
  const useTexture = texture !== 'smooth' && texture !== 'soft' && textureStrength > 0.04 && size >= 4;

  // Fast path for small or smooth dabs (zero offscreen allocation)
  if (!useTexture) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    ctx.scale(1, safeAspect);
    if (hardness >= 0.9) {
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const grad = ctx.createRadialGradient(0, 0, rx * hardness * 0.8, 0, 0, rx);
      grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const box = Math.max(16, Math.ceil(size * 1.35));
  const half = box / 2;
  const stamp = getStampCanvas(box);
  const sctx = stamp.getContext('2d');
  if (!sctx) return;

  sctx.clearRect(0, 0, box, box);

  // 1) Draw base dab shape centered inside [0..box, 0..box]
  sctx.save();
  sctx.translate(half, half);
  sctx.rotate(angleRad);
  sctx.scale(1, safeAspect);
  if (hardness >= 0.9) {
    sctx.fillStyle = `rgba(${r},${g},${b},1)`;
    sctx.beginPath();
    sctx.arc(0, 0, rx, 0, Math.PI * 2);
    sctx.fill();
  } else {
    const grad = sctx.createRadialGradient(0, 0, rx * hardness * 0.78, 0, 0, rx);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    sctx.fillStyle = grad;
    sctx.beginPath();
    sctx.arc(0, 0, rx, 0, Math.PI * 2);
    sctx.fill();
  }
  sctx.restore();

  // 2) Mask by tiled CanvasPattern cleanly
  const pat = getTexturePattern(sctx, texture);
  if (pat) {
    const scale = Math.max(0.45, Math.min(3.5, textureScale || 1));
    const jitterX = (x + pseudoRand(seed) * 14) % 96;
    const jitterY = (y + pseudoRand(seed + 4.3) * 14) % 96;
    sctx.save();
    sctx.globalCompositeOperation = 'destination-in';
    sctx.globalAlpha = 1;
    sctx.translate(-jitterX, -jitterY);
    sctx.scale(scale, scale);
    sctx.fillStyle = pat;
    sctx.fillRect(jitterX / scale, jitterY / scale, box / scale + 2, box / scale + 2);
    sctx.restore();
  }

  // 3) Smoothly blend solid base (1 - textureStrength) and textured pass (textureStrength)
  const tStr = Math.max(0, Math.min(1, textureStrength));
  if (tStr < 0.92) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angleRad);
    ctx.scale(1, safeAspect);
    if (hardness >= 0.9) {
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha * (1 - tStr)})`;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const grad = ctx.createRadialGradient(0, 0, rx * hardness * 0.78, 0, 0, rx);
      grad.addColorStop(0, `rgba(${r},${g},${b},${alpha * (1 - tStr)})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();
  ctx.globalAlpha = Math.max(0.01, Math.min(1, alpha * (0.35 + tStr * 0.65)));
  ctx.drawImage(stamp, 0, 0, box, box, x - half, y - half, box, box);
  ctx.restore();
}

export interface DabParams {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  pressure: number; // 0.05..1
  prevPressure?: number; // 0.05..1 for seamless tapered nib ribbons
  tilt?: number; // 0..1 stylus tilt magnitude where supported
  brush: BrushSettings;
  isEraser: boolean;
  seed: number;
  smudgeBuffer?: HTMLCanvasElement | null;
  strokeAngle?: number; // radians tangent along stroke
}

// Compute effective tip angle in radians combining fixed rotation slider & followStroke
function computeTipAngle(brush: BrushSettings, strokeAngle: number): number {
  const baseDeg = brush.angle ?? 0;
  const baseRad = (baseDeg * Math.PI) / 180;
  return brush.followStroke ? strokeAngle + baseRad : baseRad;
}

// Simple software box-blur fallback when ctx.filter is unavailable
function softBlurImageData(img: ImageData, radiusPx: number): ImageData {
  const w = img.width;
  const h = img.height;
  const src = img.data;
  const out = new Uint8ClampedArray(src.length);
  const rad = Math.max(1, Math.min(4, Math.round(radiusPx)));

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, a = 0, cnt = 0;
      for (let ky = -rad; ky <= rad; ky++) {
        const ny = Math.max(0, Math.min(h - 1, y + ky));
        for (let kx = -rad; kx <= rad; kx++) {
          const nx = Math.max(0, Math.min(w - 1, x + kx));
          const i = (ny * w + nx) * 4;
          r += src[i];
          g += src[i + 1];
          b += src[i + 2];
          a += src[i + 3];
          cnt++;
        }
      }
      const o = (y * w + x) * 4;
      out[o] = r / cnt;
      out[o + 1] = g / cnt;
      out[o + 2] = b / cnt;
      out[o + 3] = a / cnt;
    }
  }
  return new ImageData(out, w, h);
}

export function renderBrushDab(params: DabParams): void {
  const { ctx, x, y, prevX, prevY, pressure, brush, isEraser, seed, smudgeBuffer } = params;

  const pAmt = brush.pressureAmount ?? 0.78;
  const rawP = brush.pressureSensitivity ? Math.max(0.06, Math.min(1, pressure)) : 1;
  // Blend pressure response according to pressureAmount
  const p = 1 - pAmt + pAmt * rawP;

  const strokeAngle =
    params.strokeAngle !== undefined
      ? params.strokeAngle
      : Math.hypot(x - prevX, y - prevY) > 0.2
      ? Math.atan2(y - prevY, x - prevX)
      : ((brush.angle ?? 0) * Math.PI) / 180;

  const tipAngle = computeTipAngle(brush, strokeAngle);
  const texStrength = brush.textureStrength ?? (brush.texture === 'smooth' || brush.texture === 'soft' ? 0 : 0.6);
  const texScale = brush.textureScale ?? 1;
  const scatter = brush.scatter ?? 0;

  // Engine-specific pressure scaling curves
  let sizeFactor = 0.42 + p * 0.68;
  let alphaFactor = 0.48 + p * 0.52;
  switch (brush.engine) {
    case 'gpen':
      sizeFactor = Math.pow(p, 1.35) * 1.18 + 0.08;
      alphaFactor = 0.72 + p * 0.28;
      break;
    case 'dip-pen':
      sizeFactor = Math.pow(p, 1.15) * 1.05 + 0.14;
      alphaFactor = 0.65 + p * 0.35;
      break;
    case 'fineliner':
    case 'technical-pen':
    case 'pixel':
      sizeFactor = 1;
      alphaFactor = 1;
      break;
    case 'calligraphy':
      sizeFactor = 0.55 + p * 0.55;
      alphaFactor = 0.8 + p * 0.2;
      break;
    case 'pencil-hb':
    case 'pencil-2b':
    case 'pencil-4b':
    case 'pencil-6b':
    case 'mechanical-pencil':
      sizeFactor = 0.6 + p * 0.5;
      alphaFactor = 0.28 + Math.pow(p, 1.2) * 0.72;
      break;
    case 'watercolor':
      sizeFactor = 0.55 + p * 0.6;
      alphaFactor = 0.35 + p * 0.65;
      break;
    default:
      break;
  }

  const tiltMag = brush.tiltSensitivity && params.tilt ? Math.max(0, Math.min(1, params.tilt)) : 0;
  const tiltWidthBoost = tiltMag > 0.12 ? 1 + tiltMag * 0.62 : 1;
  const tiltAlphaScale = tiltMag > 0.12 ? 1 - tiltMag * 0.22 : 1;
  const rawPrevP = brush.pressureSensitivity
    ? Math.max(0.06, Math.min(1, params.prevPressure ?? pressure))
    : 1;
  const prevP = 1 - pAmt + pAmt * rawPrevP;
  let prevSizeFactor = 0.42 + prevP * 0.68;
  switch (brush.engine) {
    case 'gpen':
      prevSizeFactor = Math.pow(prevP, 1.35) * 1.18 + 0.08;
      break;
    case 'dip-pen':
      prevSizeFactor = Math.pow(prevP, 1.15) * 1.05 + 0.14;
      break;
    case 'fineliner':
    case 'technical-pen':
    case 'pixel':
      prevSizeFactor = 1;
      break;
    case 'calligraphy':
      prevSizeFactor = 0.55 + prevP * 0.55;
      break;
    default:
      break;
  }
  const size = Math.max(1, brush.size * (brush.pressureSensitivity ? sizeFactor : 1) * tiltWidthBoost);
  const prevSize = Math.max(1, brush.size * (brush.pressureSensitivity ? prevSizeFactor : 1) * tiltWidthBoost);
  const radius = size / 2;
  const prevRadius = prevSize / 2;
  const alpha = Math.max(0.01, Math.min(1, brush.opacity * (brush.pressureSensitivity ? alphaFactor : 1) * tiltAlphaScale));

  // Optional scatter offset
  const dxSc = scatter > 0 && brush.engine !== 'spray' ? (pseudoRand(seed * 3.13) - 0.5) * size * scatter * 0.9 : 0;
  const dySc = scatter > 0 && brush.engine !== 'spray' ? (pseudoRand(seed * 7.41) - 0.5) * size * scatter * 0.9 : 0;
  const px = x + dxSc;
  const py = y + dySc;

  ctx.save();

  if (isEraser) {
    ctx.globalCompositeOperation = 'destination-out';
    const hard = Math.max(0, Math.min(1, brush.hardness));
    const eSize = Math.max(1, brush.size);
    const eRadius = eSize / 2;
    const eAlpha = Math.max(0.05, Math.min(1, brush.opacity));
    if (hard >= 0.85) {
      // Gap-free solid capsule erase stroke + round cap
      ctx.strokeStyle = `rgba(0,0,0,${eAlpha})`;
      ctx.lineWidth = eSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      if (Math.hypot(x - prevX, y - prevY) > 0.25) {
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(0,0,0,${eAlpha})`;
        ctx.arc(x, y, eRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const grad = ctx.createRadialGradient(x, y, eRadius * hard * 0.8, x, y, eRadius);
      grad.addColorStop(0, `rgba(0,0,0,${eAlpha})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, eRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const comp: GlobalCompositeOperation =
    brush.engine === 'neon'
      ? 'lighter'
      : (brush.blendMode as GlobalCompositeOperation) || 'source-over';
  ctx.globalCompositeOperation = comp;

  const { r, g, b } = hexToRgb(brush.color);

  switch (brush.engine as BrushEngineKind) {
    // -----------------------------------------------------------------------
    // PENCILS
    // -----------------------------------------------------------------------
    case 'mechanical-pencil': {
      const dist = Math.hypot(x - prevX, y - prevY);
      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.9})`;
      ctx.lineWidth = Math.max(0.7, size * 0.88);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dist > 0.25) {
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.92})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.55, radius), 0, Math.PI * 2);
        ctx.fill();
      }

      const specks = Math.max(1, Math.round(size * 0.6));
      for (let i = 0; i < specks; i++) {
        const a = pseudoRand(seed + i * 3.7) * Math.PI * 2;
        const d = pseudoRand(seed + i * 9.1) * radius * 0.9;
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.3 * texStrength})`;
        ctx.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, 0.9, 0.9);
      }
      break;
    }

    case 'pencil-hb':
    case 'pencil': {
      const dist = Math.hypot(x - prevX, y - prevY);
      if (dist > 0.25) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.42})`;
        ctx.lineWidth = Math.max(0.9, size * 0.78);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      stampTexturedDab(
        ctx,
        px,
        py,
        size,
        brush.color,
        alpha * 0.62,
        Math.max(0.35, brush.hardness),
        brush.texture === 'smooth' ? 'grain' : brush.texture,
        Math.max(0.25, texStrength),
        texScale,
        tipAngle,
        0.9,
        seed
      );
      const dots = Math.max(4, Math.round(size * 1.3));
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.34})`;
      for (let i = 0; i < dots; i++) {
        const a = pseudoRand(seed + i * 2.3) * Math.PI * 2;
        const d = Math.sqrt(pseudoRand(seed + i * 5.7)) * radius * 0.92;
        ctx.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, 1.05, 1.05);
      }
      break;
    }

    case 'pencil-2b': {
      const dist = Math.hypot(x - prevX, y - prevY);
      if (dist > 0.25) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.48})`;
        ctx.lineWidth = Math.max(1.1, size * 0.84);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      stampTexturedDab(
        ctx,
        px,
        py,
        size * 1.06,
        brush.color,
        alpha * 0.62,
        Math.max(0.25, brush.hardness * 0.85),
        brush.texture === 'smooth' ? 'paper' : brush.texture,
        Math.max(0.35, texStrength),
        texScale,
        tipAngle,
        0.86,
        seed
      );
      const dots = Math.max(6, Math.round(size * 1.8));
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.42})`;
      for (let i = 0; i < dots; i++) {
        const a = pseudoRand(seed + i * 3.1) * Math.PI * 2;
        const d = Math.sqrt(pseudoRand(seed + i * 6.4)) * radius * 1.02;
        ctx.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, 1.35, 1.15);
      }
      break;
    }

    case 'pencil-4b': {
      const dist = Math.hypot(x - prevX, y - prevY);
      if (dist > 0.25) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.36})`;
        ctx.lineWidth = Math.max(1.4, size * 0.82);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      stampTexturedDab(
        ctx,
        px,
        py,
        size * 1.12,
        brush.color,
        alpha * 0.56,
        0.28,
        brush.texture === 'smooth' ? 'charcoal' : brush.texture,
        Math.max(0.5, texStrength),
        texScale,
        tipAngle,
        0.72,
        seed
      );
      const chunks = Math.max(10, Math.round(size * 1.15));
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.28})`;
      for (let i = 0; i < chunks; i++) {
        const a = pseudoRand(seed + i * 4.11) * Math.PI * 2;
        const d = Math.pow(pseudoRand(seed + i * 9.2), 0.72) * radius;
        const rw = 1.2 + pseudoRand(seed + i * 1.9) * (size * 0.14);
        const rh = 1.0 + pseudoRand(seed + i * 6.3) * (size * 0.09);
        ctx.save();
        ctx.translate(px + Math.cos(a) * d, py + Math.sin(a) * d);
        ctx.rotate(pseudoRand(seed + i * 3.1) * Math.PI);
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.restore();
      }
      break;
    }

    case 'charcoal': {
      // Compressed willow charcoal: powdery soft halo + coarse tooth breakup + crisp dust specks
      const dustR = radius * 1.32;
      const halo = ctx.createRadialGradient(px, py, radius * 0.2, px, py, dustR);
      halo.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.22})`);
      halo.addColorStop(0.65, `rgba(${r},${g},${b},${alpha * 0.1})`);
      halo.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(px, py, dustR, 0, Math.PI * 2);
      ctx.fill();

      stampTexturedDab(
        ctx,
        px,
        py,
        size * 1.16,
        brush.color,
        alpha * 0.68,
        0.16,
        brush.texture === 'smooth' ? 'charcoal' : brush.texture,
        Math.max(0.72, texStrength),
        texScale * 1.18,
        tipAngle,
        0.58,
        seed
      );

      // Jagged compressed charcoal grit & powdery perimeter scatter
      const gritCount = Math.max(14, Math.round(size * 1.35));
      for (let i = 0; i < gritCount; i++) {
        const a = pseudoRand(seed + i * 3.77) * Math.PI * 2;
        const spread = pseudoRand(seed + i * 8.13);
        const d = Math.pow(spread, 0.65) * radius * 1.24;
        const w = 1.0 + pseudoRand(seed + i * 2.1) * (size * 0.11);
        const h = 0.8 + pseudoRand(seed + i * 5.3) * (size * 0.08);
        const dustAlpha = alpha * (spread > 0.78 ? 0.16 : 0.34) * (0.5 + pseudoRand(seed + i * 6.7) * 0.5);
        ctx.save();
        ctx.translate(px + Math.cos(a) * d, py + Math.sin(a) * d);
        ctx.rotate(tipAngle + (pseudoRand(seed + i * 4.3) - 0.5) * 1.2);
        ctx.fillStyle = `rgba(${r},${g},${b},${dustAlpha})`;
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.restore();
      }
      break;
    }

    case 'pencil-6b': {
      // Ultra-soft velvety graphite/side-shading tooth with continuous base
      const dist = Math.hypot(x - prevX, y - prevY);
      if (dist > 0.25) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.42})`;
        ctx.lineWidth = Math.max(1.8, size * 0.86);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
      stampTexturedDab(
        ctx,
        px,
        py,
        size * 1.18,
        brush.color,
        alpha * 0.64,
        0.2,
        brush.texture === 'smooth' ? 'charcoal' : brush.texture,
        Math.max(0.62, texStrength),
        texScale * 1.1,
        tipAngle,
        0.62,
        seed
      );
      const flakes = Math.max(14, Math.round(size * 1.5));
      for (let i = 0; i < flakes; i++) {
        const a = pseudoRand(seed + i * 5.5) * Math.PI * 2;
        const d = Math.sqrt(pseudoRand(seed + i * 8.1)) * radius * 1.08;
        const speck = pseudoRand(seed + i * 2.7);
        if (speck > 0.22) {
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha * (0.28 + speck * 0.36)})`;
          ctx.fillRect(px + Math.cos(a) * d, py + Math.sin(a) * d, 2.3, 1.7);
        }
      }
      break;
    }

    case 'crayon': {
      // Waxy pastel crayon: chunky opaque wax peaks catching paper tooth with uncolored valleys
      const waxScale = Math.max(0.7, texScale * 1.1);
      stampTexturedDab(
        ctx,
        px,
        py,
        size * 1.05,
        brush.color,
        alpha * 0.72,
        0.38,
        brush.texture === 'smooth' ? 'paper' : brush.texture,
        Math.max(0.74, texStrength),
        waxScale,
        tipAngle,
        0.74,
        seed
      );
      const ridges = Math.max(12, Math.round(size * 1.3));
      const perpX = -Math.sin(tipAngle);
      const perpY = Math.cos(tipAngle);
      for (let i = 0; i < ridges; i++) {
        const u = (pseudoRand(seed + i * 4.21) - 0.5) * size * 0.94;
        const v = (pseudoRand(seed + i * 7.63) - 0.5) * size * 0.56;
        // Skip valleys so paper shows cleanly through
        if (pseudoRand(seed + i * 11.1 + Math.floor(px / 5) * 3.3) < 0.28) continue;
        const rw = 1.8 + pseudoRand(seed + i * 2.9) * (size * 0.16);
        const rh = 1.3 + pseudoRand(seed + i * 9.7) * (size * 0.1);
        const shade = Math.round((pseudoRand(seed + i * 6.5) - 0.45) * 26);
        const cr = Math.max(0, Math.min(255, r + shade));
        const cg = Math.max(0, Math.min(255, g + shade));
        const cb = Math.max(0, Math.min(255, b + shade));
        ctx.save();
        ctx.translate(px + perpX * u + Math.cos(tipAngle) * v, py + perpY * u + Math.sin(tipAngle) * v);
        ctx.rotate(tipAngle + 0.35);
        ctx.fillStyle = `rgba(${cr},${cg},${cb},${alpha * (0.55 + pseudoRand(seed + i * 1.7) * 0.38)})`;
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.restore();
      }
      break;
    }

    // -----------------------------------------------------------------------
    // PENS
    // -----------------------------------------------------------------------
    case 'fineliner': {
      const dist = Math.hypot(x - prevX, y - prevY);
      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
      ctx.lineWidth = Math.max(0.8, size);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dist > 0.25) {
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.5, radius), 0, Math.PI * 2);
        ctx.fill();
      }
      if (texStrength > 0.18 && brush.texture !== 'smooth') {
        stampTexturedDab(ctx, px, py, size, brush.color, alpha * 0.26, 0.9, brush.texture, texStrength, texScale, tipAngle, 1, seed);
      }
      break;
    }

    case 'technical-pen': {
      const dist = Math.hypot(x - prevX, y - prevY);
      const hard = Math.max(0.85, brush.hardness);
      if (dist > 0.2 && hard >= 0.9) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.lineWidth = Math.max(0.7, size);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else if (hard >= 0.95) {
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.5, radius), 0, Math.PI * 2);
        ctx.fill();
      } else {
        const grad = ctx.createRadialGradient(px, py, radius * hard * 0.9, px, py, radius);
        grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'gpen': {
      // Silky tapered manga nib ribbon interpolating prevRadius -> radius with rounded caps
      const dx = x - prevX;
      const dy = y - prevY;
      const dist = Math.hypot(dx, dy);
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
      if (dist > 0.25) {
        const ang = Math.atan2(dy, dx);
        const perpX = -Math.sin(ang);
        const perpY = Math.cos(ang);
        ctx.beginPath();
        ctx.moveTo(prevX + perpX * prevRadius, prevY + perpY * prevRadius);
        ctx.lineTo(x + perpX * radius, y + perpY * radius);
        ctx.lineTo(x - perpX * radius, y - perpY * radius);
        ctx.lineTo(prevX - perpX * prevRadius, prevY - perpY * prevRadius);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(px, py, Math.max(0.55, radius), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'dip-pen': {
      // Expressive tapered split-nib fountain/dip pen ribbon with crisp ink caps
      const dx = x - prevX;
      const dy = y - prevY;
      const dist = Math.hypot(dx, dy);
      const nibRad = ((brush.angle ?? 28) * Math.PI) / 180;
      const ang = brush.followStroke && dist > 0.25 ? Math.atan2(dy, dx) + nibRad * 0.45 : nibRad;
      const nx1 = Math.cos(ang + Math.PI / 2) * prevRadius * 0.88;
      const ny1 = Math.sin(ang + Math.PI / 2) * prevRadius * 0.88;
      const nx2 = Math.cos(ang + Math.PI / 2) * radius * 0.88;
      const ny2 = Math.sin(ang + Math.PI / 2) * radius * 0.88;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.96})`;
      if (dist > 0.25) {
        ctx.beginPath();
        ctx.moveTo(prevX - nx1, prevY - ny1);
        ctx.lineTo(prevX + nx1, prevY + ny1);
        ctx.lineTo(x + nx2, y + ny2);
        ctx.lineTo(x - nx2, y - ny2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x, y, radius * 0.92, Math.max(0.55, radius * 0.62), ang, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, Math.max(0.6, radius * 0.54), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'calligraphy': {
      // Authentic broad chisel-nib polygon ribbon interpolating prevRadius -> radius with clean joint cap
      const nibRad = ((brush.angle ?? 38) * Math.PI) / 180;
      const ang = brush.followStroke ? strokeAngle + nibRad : nibRad;
      const hx1 = Math.cos(ang) * prevRadius;
      const hy1 = Math.sin(ang) * prevRadius;
      const hx2 = Math.cos(ang) * radius;
      const hy2 = Math.sin(ang) * radius;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
      if (Math.hypot(x - prevX, y - prevY) > 0.25) {
        ctx.beginPath();
        ctx.moveTo(prevX - hx1, prevY - hy1);
        ctx.lineTo(prevX + hx1, prevY + hy1);
        ctx.lineTo(x + hx2, y + hy2);
        ctx.lineTo(x - hx2, y - hy2);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x, y, radius, Math.max(0.85, radius * 0.16), ang, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, Math.max(0.85, radius * 0.2), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    // -----------------------------------------------------------------------
    // PAINTS
    // -----------------------------------------------------------------------
    case 'watercolor': {
      // Soft wet watercolor wash with organic feathering (no hard bubble rings!)
      const dist = Math.hypot(x - prevX, y - prevY);
      const washR = radius * 1.15;
      const grad = ctx.createRadialGradient(px, py, 0, px, py, washR);
      grad.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.068})`);
      grad.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.045})`);
      grad.addColorStop(0.84, `rgba(${r},${g},${b},${alpha * 0.072})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, washR, 0, Math.PI * 2);
      ctx.fill();

      // Connect soft wet pigment body across fast sweeps
      if (dist > 0.5) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.052})`;
        ctx.lineWidth = size * 0.92;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      // Organic granulation speckles along wet paper tooth
      if (texStrength > 0.08) {
        const specks = Math.max(3, Math.round(size * 0.22));
        for (let i = 0; i < specks; i++) {
          const ang = pseudoRand(seed + i * 4.1) * Math.PI * 2;
          const d = Math.pow(pseudoRand(seed + i * 7.3), 0.7) * radius;
          const sr = 0.8 + pseudoRand(seed + i * 2.9) * Math.max(1.5, size * 0.12);
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.09 * texStrength})`;
          ctx.beginPath();
          ctx.arc(px + Math.cos(ang) * d, py + Math.sin(ang) * d, sr, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'oil': {
      // Realistic continuous multi-bristle impasto brush strokes with pigment depth & sheen
      const dx = x - prevX;
      const dy = y - prevY;
      const dist = Math.hypot(dx, dy);
      const ang = dist > 0.25 ? Math.atan2(dy, dx) : tipAngle;
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      const bristles = Math.max(8, Math.min(20, Math.round(size / 2.2)));

      // Soft wet under-body so strokes feel thick and cohesive
      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.32})`;
      ctx.lineWidth = Math.max(1.5, size * 0.9);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dist > 0.25) {
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.45})`;
        ctx.beginPath();
        ctx.arc(px, py, radius * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Individual paint-loaded bristle hairs running smoothly from prev -> curr
      for (let i = 0; i < bristles; i++) {
        const t = bristles === 1 ? 0 : i / (bristles - 1) - 0.5;
        const spreadOff = t * size * 0.86;
        const strandNoise = pseudoRand(i * 11.7 + 3.1);
        const shade = Math.round((strandNoise - 0.5) * 44);
        const nr = Math.max(0, Math.min(255, r + shade));
        const ng = Math.max(0, Math.min(255, g + shade));
        const nb = Math.max(0, Math.min(255, b + shade));
        const bw = Math.max(1.0, (size / bristles) * (0.95 + (strandNoise - 0.5) * 0.35));
        const x1 = prevX + perpX * spreadOff;
        const y1 = prevY + perpY * spreadOff;
        const x2 = x + perpX * spreadOff;
        const y2 = y + perpY * spreadOff;

        ctx.strokeStyle = `rgba(${nr},${ng},${nb},${alpha * (0.48 + strandNoise * 0.36)})`;
        ctx.lineWidth = bw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        if (dist <= 0.25) ctx.lineTo(x2 + Math.cos(ang) * bw * 0.8, y2 + Math.sin(ang) * bw * 0.8);
        ctx.stroke();

        // Directional impasto sheen highlight & deep groove shadow on alternating thick bristle ridges
        if (i % 3 === 0 && size >= 10) {
          const ridgeOff = bw * 0.34;
          const hr = Math.min(255, r + 52);
          const hg = Math.min(255, g + 52);
          const hb = Math.min(255, b + 52);
          ctx.strokeStyle = `rgba(${hr},${hg},${hb},${alpha * 0.26})`;
          ctx.lineWidth = Math.max(0.8, bw * 0.32);
          ctx.beginPath();
          ctx.moveTo(x1 - perpX * ridgeOff, y1 - perpY * ridgeOff);
          ctx.lineTo(x2 - perpX * ridgeOff, y2 - perpY * ridgeOff);
          ctx.stroke();

          const sr = Math.max(0, r - 48);
          const sg = Math.max(0, g - 48);
          const sb = Math.max(0, b - 48);
          ctx.strokeStyle = `rgba(${sr},${sg},${sb},${alpha * 0.22})`;
          ctx.beginPath();
          ctx.moveTo(x1 + perpX * ridgeOff, y1 + perpY * ridgeOff);
          ctx.lineTo(x2 + perpX * ridgeOff, y2 + perpY * ridgeOff);
          ctx.stroke();
        }
      }
      break;
    }

    case 'acrylic': {
      // Smooth dense bristle body with crisp matte edge ridges
      const dx = x - prevX;
      const dy = y - prevY;
      const dist = Math.hypot(dx, dy);
      const ang = dist > 0.25 ? Math.atan2(dy, dx) : tipAngle;
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      const bristles = Math.max(7, Math.min(16, Math.round(size / 2.6)));

      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.72})`;
      ctx.lineWidth = Math.max(1.2, size * 0.82);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(dist > 0.25 ? prevX : px, dist > 0.25 ? prevY : py);
      ctx.lineTo(px, py);
      ctx.stroke();

      for (let i = 0; i < bristles; i++) {
        const t = bristles === 1 ? 0 : i / (bristles - 1) - 0.5;
        const spreadOff = t * size * 0.82;
        const strandNoise = pseudoRand(i * 7.9 + 1.3);
        const shade = Math.round((strandNoise - 0.5) * 24);
        const nr = Math.max(0, Math.min(255, r + shade));
        const ng = Math.max(0, Math.min(255, g + shade));
        const nb = Math.max(0, Math.min(255, b + shade));
        const bw = Math.max(1.0, (size / bristles) * 1.05);
        ctx.strokeStyle = `rgba(${nr},${ng},${nb},${alpha * (0.62 + strandNoise * 0.28)})`;
        ctx.lineWidth = bw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX + perpX * spreadOff, prevY + perpY * spreadOff);
        ctx.lineTo(x + perpX * spreadOff, y + perpY * spreadOff);
        ctx.stroke();
      }
      break;
    }

    case 'gouache': {
      // Creamy opaque matte stroke with delicate velvet edge
      const dist = Math.hypot(x - prevX, y - prevY);
      ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.9})`;
      ctx.lineWidth = Math.max(1.2, size * 0.96);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (dist > 0.25) {
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.9})`;
        ctx.beginPath();
        ctx.arc(px, py, radius * 0.94, 0, Math.PI * 2);
        ctx.fill();
      }
      if (texStrength > 0.12) {
        stampTexturedDab(
          ctx,
          px,
          py,
          size * 0.98,
          brush.color,
          alpha * 0.35,
          Math.max(0.55, brush.hardness),
          brush.texture === 'smooth' ? 'paper' : brush.texture,
          Math.max(0.22, texStrength * 0.65),
          texScale,
          tipAngle,
          0.9,
          seed
        );
      }
      break;
    }

    case 'marker': {
      // Translucent alcohol chisel-nib ribbon (smooth overlap like Copic markers)
      const nibRad = ((brush.angle ?? 28) * Math.PI) / 180;
      const ang = brush.followStroke ? strokeAngle + nibRad : nibRad;
      const hx = Math.cos(ang) * radius * 0.96;
      const hy = Math.sin(ang) * radius * 0.96;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha * 0.15})`;
      if (Math.hypot(x - prevX, y - prevY) > 0.25) {
        ctx.beginPath();
        ctx.moveTo(prevX - hx, prevY - hy);
        ctx.lineTo(prevX + hx, prevY + hy);
        ctx.lineTo(x + hx, y + hy);
        ctx.lineTo(x - hx, y - hy);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillRect(-radius, -radius * 0.34, radius * 2, radius * 0.68);
      }
      break;
    }

    case 'dry-brush': {
      // Authentic dry-bristle hair filaments aligned strictly along travel direction
      const dx = x - prevX;
      const dy = y - prevY;
      const dist = Math.hypot(dx, dy);
      const ang = dist > 0.25 ? Math.atan2(dy, dx) : tipAngle;
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      const strands = Math.max(10, Math.min(24, Math.round(size * 0.72)));

      for (let i = 0; i < strands; i++) {
        // Consistent bristle skip pattern with natural tooth breakups
        const breakChance = 0.22 + (1 - texStrength) * 0.08 + pseudoRand(seed * 0.7 + i * 3.9) * 0.22;
        if (pseudoRand(i * 17.3 + Math.floor(seed * 0.25) * 4.1) < breakChance) continue;
        const t = strands === 1 ? 0 : i / (strands - 1) - 0.5;
        const off = t * size * 0.92 + (pseudoRand(i * 5.7) - 0.5) * 1.4;
        const hairW = Math.max(0.75, 0.7 + pseudoRand(i * 9.3) * Math.max(0.8, size * 0.055));
        const hairAlpha = alpha * (0.42 + pseudoRand(seed * 0.5 + i * 6.1) * 0.52);

        ctx.strokeStyle = `rgba(${r},${g},${b},${hairAlpha})`;
        ctx.lineWidth = hairW;
        ctx.lineCap = 'round';
        ctx.beginPath();
        const pad = Math.max(1.2, radius * 0.28);
        ctx.moveTo(prevX + perpX * off - Math.cos(ang) * (dist < 0.5 ? pad : 0), prevY + perpY * off - Math.sin(ang) * (dist < 0.5 ? pad : 0));
        ctx.lineTo(x + perpX * off + Math.cos(ang) * (dist < 0.5 ? pad : 0), y + perpY * off + Math.sin(ang) * (dist < 0.5 ? pad : 0));
        ctx.stroke();
      }
      break;
    }

    // -----------------------------------------------------------------------
    // SPECIAL
    // -----------------------------------------------------------------------
    case 'pixel': {
      const pxSize = Math.max(1, Math.round(brush.size));
      const gx = Math.floor(x / pxSize) * pxSize;
      const gy = Math.floor(y / pxSize) * pxSize;
      ctx.fillStyle = hexToRgbaString(brush.color, brush.opacity);
      ctx.fillRect(gx, gy, pxSize, pxSize);
      break;
    }

    case 'texture': {
      const chosenTex = brush.texture === 'smooth' || brush.texture === 'soft' ? 'canvas' : brush.texture;
      stampTexturedDab(
        ctx,
        px,
        py,
        size,
        brush.color,
        alpha,
        brush.hardness,
        chosenTex,
        Math.max(0.3, texStrength),
        texScale,
        tipAngle + (pseudoRand(seed * 2.17) - 0.5) * scatter * 0.8,
        0.92,
        seed
      );
      break;
    }

    case 'blur': {
      const box = Math.max(14, Math.min(256, Math.ceil(size)));
      const half = box / 2;
      const sx = Math.floor(x - half);
      const sy = Math.floor(y - half);
      const cw = ctx.canvas.width;
      const ch = ctx.canvas.height;
      if (sx + box <= 0 || sy + box <= 0 || sx >= cw || sy >= ch) break;
      const scratch = getScratchCanvas(box);
      const sctx = scratch.getContext('2d');
      if (sctx) {
        try {
          sctx.clearRect(0, 0, box, box);
          const supportsFilter = typeof (sctx as unknown as { filter?: string }).filter === 'string';
          if (supportsFilter) {
            sctx.save();
            (sctx as unknown as { filter: string }).filter = `blur(${Math.max(1.5, Math.min(9, size * 0.14))}px)`;
            sctx.drawImage(ctx.canvas, sx, sy, box, box, 0, 0, box, box);
            sctx.restore();
          } else {
            sctx.drawImage(ctx.canvas, sx, sy, box, box, 0, 0, box, box);
            const data = sctx.getImageData(0, 0, box, box);
            sctx.putImageData(softBlurImageData(data, Math.max(1, size * 0.06)), 0, 0);
          }

          ctx.save();
          ctx.globalAlpha = Math.max(0.18, Math.min(0.9, (brush.smudgeStrength ?? 0.6) * alpha));
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(scratch, sx, sy);
          ctx.restore();
        } catch {
          // ignore edge/GPU blur errors cleanly so stroke continues
        }
      }
      break;
    }

    case 'smudge': {
      if (smudgeBuffer && smudgeBuffer.width > 0 && smudgeBuffer.height > 0) {
        const box = Math.max(8, Math.min(256, Math.ceil(size)));
        const half = box / 2;
        const cw = ctx.canvas.width;
        const ch = ctx.canvas.height;
        const sx = x - half;
        const sy = y - half;
        if (sx + box <= 0 || sy + box <= 0 || sx >= cw || sy >= ch) break;
        const strength = Math.max(0.08, Math.min(0.85, (brush.smudgeStrength ?? 0.72) * alpha));
        try {
          ctx.save();
          ctx.globalAlpha = strength;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(smudgeBuffer, 0, 0, smudgeBuffer.width, smudgeBuffer.height, sx, sy, box, box);
          ctx.restore();
          // Refresh carry buffer blending with newly touched destination
          const bctx = smudgeBuffer.getContext('2d');
          if (bctx) {
            bctx.save();
            bctx.globalAlpha = 0.24;
            bctx.drawImage(ctx.canvas, sx, sy, box, box, 0, 0, smudgeBuffer.width, smudgeBuffer.height);
            bctx.restore();
          }
        } catch {
          // ignore edge errors so stroke never aborts
        }
      }
      break;
    }

    case 'spray': {
      const spread = 0.65 + (scatter || 0.8) * 0.65;
      const count = Math.max(12, Math.round(size * (0.85 + texStrength * 0.55)));
      for (let i = 0; i < count; i++) {
        const a = pseudoRand(seed + i * 3.17) * Math.PI * 2;
        const dist = Math.pow(pseudoRand(seed + i * 7.91), 0.58) * radius * spread;
        const dotSize = 0.6 + pseudoRand(seed + i * 11.3) * (1.4 + texScale * 0.9);
        const dotAlpha = alpha * (0.35 + pseudoRand(seed + i * 5.3) * 0.45);
        ctx.fillStyle = `rgba(${r},${g},${b},${dotAlpha})`;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * dist, y + Math.sin(a) * dist, dotSize, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'neon': {
      const dist = Math.hypot(x - prevX, y - prevY);
      if (dist > 0.25) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.16})`;
        ctx.lineWidth = size * 1.9;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.34})`;
        ctx.lineWidth = size * 1.05;
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${alpha * 0.9})`;
        ctx.lineWidth = Math.max(1.5, size * 0.34);
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      } else {
        const halo = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius * 2.2);
        halo.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.36})`);
        halo.addColorStop(0.42, `rgba(${r},${g},${b},${alpha * 0.16})`);
        halo.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${alpha * 0.88})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.9, radius * 0.36), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'glow': {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 1.75);
      glow.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.24})`);
      glow.addColorStop(0.45, `rgba(${r},${g},${b},${alpha * 0.085})`);
      glow.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.75, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'airbrush': {
      const grad = ctx.createRadialGradient(x, y, radius * brush.hardness * 0.25, x, y, radius);
      grad.addColorStop(0, `rgba(${r},${g},${b},${alpha * 0.12})`);
      grad.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.042})`);
      grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'smoke': {
      // Layered billowing swirling translucent wisps with gentle perpendicular curl drift
      const swirls = 3 + Math.round(texStrength * 2);
      const driftAmp = radius * (0.28 + (scatter || 0.3) * 0.45);
      for (let i = 0; i < swirls; i++) {
        const curlAngle = tipAngle + Math.sin(seed * 0.17 + i * 2.1) * 1.45;
        const wispDist = (pseudoRand(seed + i * 5.7) - 0.5) * driftAmp * 1.8;
        const wx = x + Math.cos(curlAngle + Math.PI / 2) * wispDist + Math.sin(seed * 0.11 + i) * radius * 0.2;
        const wy = y + Math.sin(curlAngle + Math.PI / 2) * wispDist - (i * 0.08 * radius);
        const wRadius = radius * (0.52 + pseudoRand(seed + i * 8.3) * 0.65);
        const wAlpha = alpha * (0.055 + pseudoRand(seed + i * 3.1) * 0.05);
        const wGrad = ctx.createRadialGradient(wx, wy, wRadius * 0.12, wx, wy, wRadius);
        wGrad.addColorStop(0, `rgba(${r},${g},${b},${wAlpha * 0.55})`);
        wGrad.addColorStop(0.55, `rgba(${r},${g},${b},${wAlpha})`);
        wGrad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.save();
        ctx.translate(wx, wy);
        ctx.rotate(curlAngle);
        ctx.scale(1.22, 0.78);
        ctx.fillStyle = wGrad;
        ctx.beginPath();
        ctx.arc(0, 0, wRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      break;
    }

    case 'cloud': {
      // Soft volumetric cloud puffs with sunlit upper rim & softly shaded base
      const puffs = 3 + Math.round(texStrength * 2);
      const hiR = Math.min(255, r + 42);
      const hiG = Math.min(255, g + 44);
      const hiB = Math.min(255, b + 48);
      const loR = Math.max(0, r - 38);
      const loG = Math.max(0, g - 34);
      const loB = Math.max(0, b - 22);

      for (let i = 0; i < puffs; i++) {
        const ang = pseudoRand(seed + i * 6.4) * Math.PI * 2;
        const off = pseudoRand(seed + i * 9.2) * radius * (0.35 + (scatter || 0.35) * 0.5);
        const cx = x + Math.cos(ang) * off;
        const cy = y + Math.sin(ang) * off * 0.65;
        const pr = radius * (0.46 + pseudoRand(seed + i * 4.7) * 0.44);

        // Soft shaded underside
        const baseGrad = ctx.createRadialGradient(cx, cy + pr * 0.24, pr * 0.08, cx, cy + pr * 0.14, pr);
        baseGrad.addColorStop(0, `rgba(${loR},${loG},${loB},${alpha * 0.14})`);
        baseGrad.addColorStop(0.65, `rgba(${loR},${loG},${loB},${alpha * 0.07})`);
        baseGrad.addColorStop(1, `rgba(${loR},${loG},${loB},0)`);
        ctx.fillStyle = baseGrad;
        ctx.beginPath();
        ctx.arc(cx, cy + pr * 0.14, pr, 0, Math.PI * 2);
        ctx.fill();

        // Volumetric sunlit puff crown
        const topGrad = ctx.createRadialGradient(cx - pr * 0.14, cy - pr * 0.26, pr * 0.05, cx, cy, pr * 0.92);
        topGrad.addColorStop(0, `rgba(${hiR},${hiG},${hiB},${alpha * 0.26})`);
        topGrad.addColorStop(0.55, `rgba(${r},${g},${b},${alpha * 0.16})`);
        topGrad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, pr * 0.92, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'fur': {
      // Tapered curved multi-strand fur/hair filaments oriented strictly along stroke tangent
      const dx = x - prevX;
      const dy = y - prevY;
      const dist = Math.hypot(dx, dy);
      const ang = dist > 0.25 ? Math.atan2(dy, dx) : tipAngle;
      const perpX = -Math.sin(ang);
      const perpY = Math.cos(ang);
      const dirX = Math.cos(ang);
      const dirY = Math.sin(ang);
      const strands = Math.max(10, Math.min(24, Math.round(size * 0.72)));

      // Soft undercoat connecting fast fur sweeps smoothly
      if (dist > 0.35) {
        ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.18})`;
        ctx.lineWidth = Math.max(1.2, size * 0.56);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.stroke();
      }

      for (let i = 0; i < strands; i++) {
        const t = strands === 1 ? 0 : i / (strands - 1) - 0.5;
        const jitter = (pseudoRand(seed + i * 3.17) - 0.5) * size * 0.24;
        const spread = t * size * 0.92 + jitter;
        const sx = x + perpX * spread;
        const sy = y + perpY * spread;
        const hairLen = size * (0.48 + pseudoRand(seed + i * 7.41) * 0.72);
        const curve = (pseudoRand(seed + i * 5.83) - 0.5) * hairLen * 0.38;
        const ex = sx + dirX * hairLen + perpX * curve;
        const ey = sy + dirY * hairLen + perpY * curve;
        const cx = sx + dirX * hairLen * 0.55 + perpX * curve * 0.35;
        const cy = sy + dirY * hairLen * 0.55 + perpY * curve * 0.35;

        const shade = Math.round((pseudoRand(seed + i * 11.7) - 0.45) * 64);
        const hr = Math.max(0, Math.min(255, r + shade));
        const hg = Math.max(0, Math.min(255, g + shade));
        const hb = Math.max(0, Math.min(255, b + shade));
        const baseW = Math.max(0.7, (size / 22) * (0.75 + pseudoRand(seed + i * 2.9) * 0.85));

        ctx.strokeStyle = `rgba(${hr},${hg},${hb},${alpha * (0.45 + pseudoRand(seed + i * 6.1) * 0.48)})`;
        ctx.lineWidth = baseW;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(cx, cy, ex, ey);
        ctx.stroke();

        // Fine sunlit tapered tip filament
        ctx.strokeStyle = `rgba(${Math.min(255, hr + 35)},${Math.min(255, hg + 35)},${Math.min(255, hb + 35)},${alpha * 0.25})`;
        ctx.lineWidth = Math.max(0.5, baseW * 0.42);
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex + dirX * hairLen * 0.14, ey + dirY * hairLen * 0.14);
        ctx.stroke();
      }
      break;
    }

    case 'ink':
    case 'standard':
    default: {
      if (brush.texture !== 'smooth' && brush.texture !== 'soft' && texStrength > 0.08) {
        stampTexturedDab(ctx, px, py, size, brush.color, alpha, brush.hardness, brush.texture, texStrength, texScale, tipAngle, 1, seed);
      } else {
        const hard = Math.max(0, Math.min(1, brush.hardness));
        if (hard >= 0.92) {
          ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const grad = ctx.createRadialGradient(px, py, radius * hard * 0.8, px, py, radius);
          grad.addColorStop(0, `rgba(${r},${g},${b},${alpha})`);
          grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
  }

  ctx.restore();
}

// Render a preview stroke onto either the main live preview pad or compact library row thumbnail
export function drawBrushPreview(
  canvas: HTMLCanvasElement,
  brush: BrushSettings,
  compact = false
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // For blur & smudge previews, draw a soft gradient swatch first so the effect is visibly demonstrated
  if (brush.engine === 'blur' || brush.engine === 'smudge') {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#1E293B');
    g.addColorStop(0.28, '#3B82F6');
    g.addColorStop(0.55, '#F59E0B');
    g.addColorStop(0.82, '#EC4899');
    g.addColorStop(1, '#1E293B');
    ctx.fillStyle = g;
    ctx.fillRect(compact ? 4 : 10, h * 0.25, w - (compact ? 8 : 20), h * 0.5);
  }

  const maxPreviewSize = compact ? 13 : 28;
  const minPreviewSize = compact ? 2 : 3;
  const previewBrush: BrushSettings = {
    ...brush,
    size: Math.max(minPreviewSize, Math.min(maxPreviewSize, brush.size * (compact ? 0.42 : 0.7))),
    color: brush.color || '#F1F3F5',
    scatter: Math.min(brush.scatter ?? 0, 1.1),
  };

  let carry: HTMLCanvasElement | null = null;
  if (brush.engine === 'smudge') {
    const b = Math.max(8, Math.ceil(previewBrush.size));
    carry = document.createElement('canvas');
    carry.width = b;
    carry.height = b;
    const bctx = carry.getContext('2d');
    if (bctx) bctx.drawImage(canvas, (compact ? 8 : 24) - b / 2, h * 0.5 - b / 2, b, b, 0, 0, b, b);
  }

  const padX = compact ? 8 : 24;
  const amp = h * (compact ? 0.26 : 0.24);
  const steps = compact ? 42 : 76;
  let prevX = padX;
  let prevY = h * 0.54;
  let prevPressure = 0.15;

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = padX + t * (w - padX * 2);
    const y = h * 0.52 - Math.sin(t * Math.PI * 2) * amp;
    const pressure = Math.sin(t * Math.PI) * 0.85 + 0.15;
    renderBrushDab({
      ctx,
      x,
      y,
      prevX,
      prevY,
      pressure,
      prevPressure,
      brush: previewBrush,
      isEraser: false,
      seed: i * 1.9 + 1,
      smudgeBuffer: carry,
      strokeAngle: Math.atan2(y - prevY, x - prevX),
    });
    prevX = x;
    prevY = y;
    prevPressure = pressure;
  }
}
