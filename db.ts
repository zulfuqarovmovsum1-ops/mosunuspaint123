import type {
  BrushPreset,
  PaletteGroup,
  ProjectRecord,
  ShortcutMap,
  WorkspacePrefs,
} from '../types/studio';

const DB_NAME = 'mosunus_paint_db';
const DB_VERSION = 1;

const STORE_PROJECTS = 'projects';
const STORE_BRUSHES = 'custom_brushes';
const STORE_PALETTES = 'palettes';
const STORE_PREFS = 'prefs';

export const DEFAULT_SHORTCUTS: ShortcutMap = {
  brush: 'b',
  eraser: 'e',
  fill: 'g',
  eyedropper: 'i',
  selectRect: 'm',
  selectLasso: 'l',
  move: 'v',
  transform: 't',
  line: 'u',
  rect: 'r',
  ellipse: 'o',
  crop: 'c',
  undo: 'mod+z',
  redo: 'mod+shift+z',
  save: 'mod+s',
  brushSmaller: '[',
  brushLarger: ']',
  flipHorizontal: 'h',
};

export const DEFAULT_PREFS: WorkspacePrefs = {
  showLeftDock: true,
  showRightDock: true,
  showTimeline: false,
  showReferenceWindow: false,
  rightTab: 'brush',
  autosaveIntervalSec: 15,
  defaultWidth: 1920,
  defaultHeight: 1080,
  undoLimit: 40,
  shortcuts: DEFAULT_SHORTCUTS,
  recentColors: [
    '#F1F3F5',
    '#15181E',
    '#3B82F6',
    '#D97742',
    '#E8C170',
    '#2F6F6D',
    '#9E3B3B',
    '#7D8B99',
  ],
};

export const DEFAULT_PALETTES: PaletteGroup[] = [
  {
    id: 'pal-studio-impasto',
    name: 'Cobalt & Sienna',
    colors: ['#101826', '#214E8C', '#4B7EC2', '#9A482A', '#D9B166', '#EDE5D5'],
  },
  {
    id: 'pal-alpine-dusk',
    name: 'Alpine Dusk',
    colors: ['#1A232D', '#354858', '#6B8296', '#BFA68A', '#E7D1A9', '#F4F1EA'],
  },
  {
    id: 'pal-botanical',
    name: 'Botanical Wash',
    colors: ['#243127', '#4D6B57', '#8AA696', '#D9C5B8', '#F2E7DF', '#FAF8F4'],
  },
  {
    id: 'pal-ink-values',
    name: 'Value Scale',
    colors: ['#0D0F12', '#262B33', '#495261', '#7A8596', '#B7C0CE', '#F2F4F7'],
  },
];

let dbPromise: Promise<IDBDatabase> | null = null;

function openDB(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        const store = db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
        store.createIndex('updatedAt', 'updatedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_BRUSHES)) {
        db.createObjectStore(STORE_BRUSHES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PALETTES)) {
        db.createObjectStore(STORE_PALETTES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_PREFS)) {
        db.createObjectStore(STORE_PREFS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
  });
  return dbPromise;
}

function txPromise<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDB().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

// Projects
export async function listProjects(): Promise<ProjectRecord[]> {
  const all = await txPromise<ProjectRecord[]>(STORE_PROJECTS, 'readonly', (s) => s.getAll());
  return (all ?? []).sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getProject(id: string): Promise<ProjectRecord | undefined> {
  return txPromise<ProjectRecord | undefined>(STORE_PROJECTS, 'readonly', (s) => s.get(id));
}

export async function saveProject(project: ProjectRecord): Promise<void> {
  await txPromise(STORE_PROJECTS, 'readwrite', (s) => s.put(project));
}

export async function deleteProject(id: string): Promise<void> {
  await txPromise(STORE_PROJECTS, 'readwrite', (s) => s.delete(id));
}

// Custom Brushes
export async function listCustomBrushes(): Promise<BrushPreset[]> {
  const all = await txPromise<BrushPreset[]>(STORE_BRUSHES, 'readonly', (s) => s.getAll());
  return all ?? [];
}

export async function saveCustomBrush(brush: BrushPreset): Promise<void> {
  await txPromise(STORE_BRUSHES, 'readwrite', (s) => s.put(brush));
}

export async function deleteCustomBrush(id: string): Promise<void> {
  await txPromise(STORE_BRUSHES, 'readwrite', (s) => s.delete(id));
}

// Palettes
export async function listCustomPalettes(): Promise<PaletteGroup[]> {
  const all = await txPromise<PaletteGroup[]>(STORE_PALETTES, 'readonly', (s) => s.getAll());
  return all ?? [];
}

export async function saveCustomPalette(palette: PaletteGroup): Promise<void> {
  await txPromise(STORE_PALETTES, 'readwrite', (s) => s.put(palette));
}

export async function deleteCustomPalette(id: string): Promise<void> {
  await txPromise(STORE_PALETTES, 'readwrite', (s) => s.delete(id));
}

// Workspace Prefs
export async function loadPrefs(): Promise<WorkspacePrefs> {
  try {
    const rec = await txPromise<{ key: string; value: WorkspacePrefs } | undefined>(
      STORE_PREFS,
      'readonly',
      (s) => s.get('workspace')
    );
    if (!rec?.value) return DEFAULT_PREFS;
    return {
      ...DEFAULT_PREFS,
      ...rec.value,
      shortcuts: {
        ...DEFAULT_SHORTCUTS,
        ...(rec.value.shortcuts ?? {}),
      },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export async function savePrefs(prefs: WorkspacePrefs): Promise<void> {
  await txPromise(STORE_PREFS, 'readwrite', (s) => s.put({ key: 'workspace', value: prefs }));
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function exportProjectFile(project: ProjectRecord): void {
  const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safeName = project.name.replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'artwork';
  a.href = url;
  a.download = `${safeName}.mosunus`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
