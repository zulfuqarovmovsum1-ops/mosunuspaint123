import { useCallback, useEffect, useState } from 'react';
import type {
  BackgroundType,
  BrushPreset,
  GuidesState,
  Layer,
  PaletteGroup,
  ProjectRecord,
  TemplateItem,
  WorkspacePrefs,
} from './types/studio';
import {
  DEFAULT_PALETTES,
  DEFAULT_PREFS,
  deleteCustomBrush,
  deleteCustomPalette,
  deleteProject,
  listCustomBrushes,
  listCustomPalettes,
  listProjects,
  loadPrefs,
  saveCustomBrush,
  saveCustomPalette,
  savePrefs,
  saveProject,
} from './lib/db';
import { HomeDashboard } from './components/HomeDashboard';
import { DrawingEditor } from './components/DrawingEditor';
import { NewProjectModal } from './components/NewProjectModal';
import { TutorialsModal } from './components/TutorialsModal';
import { StudioLogo } from './components/StudioLogo';

export interface AccentTheme {
  id: string;
  name: string;
  accent: string;
  secondary: string;
  hover: string;
}

export const ACCENT_THEMES: AccentTheme[] = [
  { id: 'violet', name: 'Bənövşəyi', accent: '#7C3AED', secondary: '#3B82F6', hover: '#8B5CF6' },
  { id: 'blue', name: 'Mavi', accent: '#3B82F6', secondary: '#06B6D4', hover: '#60A5FA' },
  { id: 'cyan', name: 'Firuzəyi', accent: '#06B6D4', secondary: '#6366F1', hover: '#22D3EE' },
  { id: 'emerald', name: 'Yaşıl', accent: '#10B981', secondary: '#06B6D4', hover: '#34D399' },
  { id: 'pink', name: 'Çəhrayı', accent: '#EC4899', secondary: '#8B5CF6', hover: '#F472B6' },
  { id: 'amber', name: 'Narıncı', accent: '#F59E0B', secondary: '#EC4899', hover: '#FBBF24' },
];

function applyAccentTheme(themeId: string) {
  const theme = ACCENT_THEMES.find((t) => t.id === themeId) ?? ACCENT_THEMES[0];
  const root = document.documentElement;
  root.style.setProperty('--accent', theme.accent);
  root.style.setProperty('--accent-secondary', theme.secondary);
  root.style.setProperty('--accent-hover', theme.hover);
}

const DEFAULT_GUIDES: GuidesState = {
  symmetry: 'none',
  radialCount: 6,
  radialMirror: true,
  gridEnabled: false,
  gridSize: 64,
  gridOpacity: 0.3,
  rulerEnabled: false,
  rulerAngle: 0,
  rulerOrigin: { x: 0.5, y: 0.5 },
  perspective: 'none',
  horizonY: 0.5,
  vp1X: 0.25,
  vp2X: 0.75,
};

function createBlankProject(opts: {
  name: string;
  width: number;
  height: number;
  backgroundType: BackgroundType;
  backgroundColor: string;
  initialDataUrl?: string;
}): ProjectRecord {
  const now = Date.now();
  const id = `proj-${now}-${Math.floor(Math.random() * 1000)}`;
  const layerId = `layer-${now}`;
  const frameId = `frame-${now}`;
  const firstLayer: Layer = {
    id: layerId,
    name: opts.initialDataUrl ? 'Artwork Layer' : 'Layer 1',
    type: 'layer',
    parentId: null,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    clipped: false,
    dataUrl: opts.initialDataUrl,
  };
  return {
    id,
    name: opts.name,
    formatVersion: '1.0',
    width: opts.width,
    height: opts.height,
    backgroundType: opts.backgroundType,
    backgroundColor: opts.backgroundColor,
    createdAt: now,
    updatedAt: now,
    timeSpentSeconds: 0,
    layers: [firstLayer],
    activeLayerId: layerId,
    frames: [
      {
        id: frameId,
        name: 'Frame 1',
        durationMs: 125,
        layers: [firstLayer],
        thumbnailDataUrl: opts.initialDataUrl,
      },
    ],
    activeFrameId: frameId,
    thumbnailDataUrl: opts.initialDataUrl,
    guides: { ...DEFAULT_GUIDES },
    lastBrushId: 'g-pen',
    lastColor: opts.backgroundType === 'dark' ? '#F4F5FF' : '#121426',
  };
}

async function imageUrlToFittedDataUrl(
  url: string,
  targetW: number,
  targetH: number
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = targetW;
      c.height = targetH;
      const ctx = c.getContext('2d');
      if (ctx) {
        const scale = Math.min(targetW / img.naturalWidth, targetH / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
      }
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => resolve('');
    img.src = url;
  });
}

export default function App() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [openTabs, setOpenTabs] = useState<ProjectRecord[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [customBrushes, setCustomBrushes] = useState<BrushPreset[]>([]);
  const [customPalettes, setCustomPalettes] = useState<PaletteGroup[]>([]);
  const [prefs, setPrefs] = useState<WorkspacePrefs>(DEFAULT_PREFS);
  const [showNewModal, setShowNewModal] = useState(false);
  const [showHomeTutorials, setShowHomeTutorials] = useState(false);
  const [homeSection, setHomeSection] = useState<'studio' | 'gallery' | 'templates' | 'settings'>('studio');
  const [booted, setBooted] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const [splashFading, setSplashFading] = useState(false);
  const [accentId, setAccentId] = useState<string>(() => {
    try {
      return localStorage.getItem('mosunus-accent') || 'violet';
    } catch {
      return 'violet';
    }
  });
  const [motionMode, setMotionMode] = useState<'calm' | 'normal' | 'fast' | 'off'>(() => {
    try {
      const saved = localStorage.getItem('mosunus-motion');
      if (saved === 'calm' || saved === 'normal' || saved === 'fast' || saved === 'off') return saved;
    } catch {
      // ignore
    }
    return 'calm';
  });

  useEffect(() => {
    applyAccentTheme(accentId);
    try {
      localStorage.setItem('mosunus-accent', accentId);
    } catch {
      // ignore storage errors
    }
  }, [accentId]);

  useEffect(() => {
    document.documentElement.dataset.motion = motionMode;
    try {
      localStorage.setItem('mosunus-motion', motionMode);
    } catch {
      // ignore
    }
  }, [motionMode]);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setSplashFading(true), 1250);
    const hideTimer = window.setTimeout(() => setShowSplash(false), 1600);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  // Hydrate IndexedDB on boot
  useEffect(() => {
    (async () => {
      try {
        const [pList, bList, palList, loadedPrefs] = await Promise.all([
          listProjects(),
          listCustomBrushes(),
          listCustomPalettes(),
          loadPrefs(),
        ]);
        setProjects(pList);
        setCustomBrushes(bList);
        setCustomPalettes(palList);
        setPrefs(loadedPrefs);
      } catch (err) {
        console.error('Failed to initialize IndexedDB:', err);
      } finally {
        setBooted(true);
      }
    })();
  }, []);

  const refreshProjects = useCallback(async () => {
    const pList = await listProjects();
    setProjects(pList);
  }, []);

  const handleSaveProject = useCallback(async (proj: ProjectRecord) => {
    await saveProject(proj);
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === proj.id);
      const next = exists ? prev.map((p) => (p.id === proj.id ? proj : p)) : [proj, ...prev];
      return next.sort((a, b) => b.updatedAt - a.updatedAt);
    });
    setOpenTabs((prev) => prev.map((t) => (t.id === proj.id ? proj : t)));
  }, []);

  const handleCreateProject = useCallback(
    async (opts: {
      name: string;
      width: number;
      height: number;
      backgroundType: BackgroundType;
      backgroundColor: string;
      initialDataUrl?: string;
    }) => {
      const proj = createBlankProject(opts);
      await handleSaveProject(proj);
      setOpenTabs((prev) => [...prev, proj]);
      setActiveProjectId(proj.id);
      setShowNewModal(false);
    },
    [handleSaveProject]
  );

  const handleOpenProject = useCallback((proj: ProjectRecord) => {
    setOpenTabs((prev) => (prev.some((t) => t.id === proj.id) ? prev : [...prev, proj]));
    setActiveProjectId(proj.id);
  }, []);

  const handleOpenProjectFile = useCallback(
    async (file: File) => {
      if (file.name.endsWith('.mosunus') || file.type === 'application/json') {
        try {
          const text = await file.text();
          const parsed = JSON.parse(text) as ProjectRecord;
          if (parsed && parsed.width && parsed.height && Array.isArray(parsed.layers)) {
            const imported: ProjectRecord = {
              ...parsed,
              id: `proj-${Date.now()}`,
              updatedAt: Date.now(),
              guides: { ...DEFAULT_GUIDES, ...(parsed.guides ?? {}) },
            };
            await handleSaveProject(imported);
            handleOpenProject(imported);
            return;
          }
        } catch (err) {
          console.error('Failed to parse .mosunus project file:', err);
        }
      } else if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = async () => {
          if (typeof reader.result !== 'string') return;
          const img = new Image();
          img.onload = () => {
            const w = Math.min(4096, Math.max(64, img.naturalWidth));
            const h = Math.min(4096, Math.max(64, img.naturalHeight));
            handleCreateProject({
              name: file.name.replace(/\.[^.]+$/, ''),
              width: w,
              height: h,
              backgroundType: 'transparent',
              backgroundColor: '#FFFFFF',
              initialDataUrl: reader.result as string,
            });
          };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      }
    },
    [handleCreateProject, handleOpenProject, handleSaveProject]
  );

  const handleCreateFromTemplate = useCallback(
    async (template: TemplateItem) => {
      const initialDataUrl = template.previewImage
        ? await imageUrlToFittedDataUrl(template.previewImage, template.width, template.height)
        : undefined;
      await handleCreateProject({
        name: template.name,
        width: template.width,
        height: template.height,
        backgroundType: template.backgroundType,
        backgroundColor: template.backgroundColor,
        initialDataUrl,
      });
    },
    [handleCreateProject]
  );

  const handleOpenShowcaseAsCanvas = useCallback(
    async (title: string, imageUrl: string) => {
      const dataUrl = await imageUrlToFittedDataUrl(imageUrl, 1600, 1000);
      await handleCreateProject({
        name: title,
        width: 1600,
        height: 1000,
        backgroundType: 'dark',
        backgroundColor: '#121426',
        initialDataUrl: dataUrl,
      });
    },
    [handleCreateProject]
  );

  const handleDeleteProject = useCallback(
    async (id: string) => {
      await deleteProject(id);
      setOpenTabs((prev) => prev.filter((t) => t.id !== id));
      if (activeProjectId === id) setActiveProjectId(null);
      await refreshProjects();
    },
    [activeProjectId, refreshProjects]
  );

  const handleDuplicateProject = useCallback(
    async (proj: ProjectRecord) => {
      const now = Date.now();
      const dup: ProjectRecord = {
        ...proj,
        id: `proj-${now}-${Math.floor(Math.random() * 1000)}`,
        name: `${proj.name} Copy`,
        createdAt: now,
        updatedAt: now,
      };
      await handleSaveProject(dup);
    },
    [handleSaveProject]
  );

  const handleRenameProject = useCallback(
    async (id: string, name: string) => {
      const found = projects.find((p) => p.id === id);
      if (!found) return;
      await handleSaveProject({ ...found, name, updatedAt: Date.now() });
    },
    [handleSaveProject, projects]
  );

  const handleUpdatePrefs = useCallback((next: WorkspacePrefs) => {
    setPrefs(next);
    savePrefs(next).catch(() => {});
  }, []);

  const handleSaveCustomBrush = useCallback(async (preset: BrushPreset) => {
    await saveCustomBrush(preset);
    setCustomBrushes((prev) => [...prev.filter((b) => b.id !== preset.id), preset]);
  }, []);

  const handleDeleteCustomBrush = useCallback(async (id: string) => {
    await deleteCustomBrush(id);
    setCustomBrushes((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const handleSavePalette = useCallback(async (palette: PaletteGroup) => {
    await saveCustomPalette(palette);
    setCustomPalettes((prev) => [...prev.filter((p) => p.id !== palette.id), palette]);
  }, []);

  const handleDeletePalette = useCallback(async (id: string) => {
    await deleteCustomPalette(id);
    setCustomPalettes((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const activeProject = openTabs.find((t) => t.id === activeProjectId) ?? null;
  const allPalettes = [...DEFAULT_PALETTES, ...customPalettes];

  if (!booted) {
    return (
      <div className="h-[100dvh] w-full bg-[#0A0B14] flex flex-col items-center justify-center gap-4 text-sm text-[#A4A9CC]">
        <StudioLogo size={42} showWordmark={false} />
        <span className="font-display text-lg font-bold tracking-wider text-[#F4F5FF]">MOSUNUS PAINT</span>
      </div>
    );
  }

  return (
    <>
      {showSplash && (
        <div
          role="presentation"
          onClick={() => setShowSplash(false)}
          className={`fixed inset-0 z-[100] bg-[#0A0B14] flex flex-col items-center justify-center px-6 cursor-pointer select-none overflow-hidden transition-opacity duration-300 ease-out ${
            splashFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
        >
          {/* Soft ambient cosmic background */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 60% 48% at 50% 46%, rgba(124, 58, 237, 0.24) 0%, rgba(59, 130, 246, 0.12) 45%, transparent 74%)',
            }}
          />

          {/* Calm GPU-only floating particles */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            {[
              { left: '16%', top: '24%', size: 4, delay: '0s', bg: '#A78BFA' },
              { left: '78%', top: '22%', size: 5, delay: '0.9s', bg: '#60A5FA' },
              { left: '26%', top: '72%', size: 3, delay: '1.6s', bg: '#818CF8' },
              { left: '72%', top: '68%', size: 4, delay: '0.4s', bg: '#C084FC' },
              { left: '48%', top: '16%', size: 3, delay: '2.1s', bg: '#38BDF8' },
              { left: '86%', top: '52%', size: 4, delay: '1.2s', bg: '#A78BFA' },
              { left: '12%', top: '54%', size: 3, delay: '2.6s', bg: '#60A5FA' },
            ].map((p, idx) => (
              <span
                key={idx}
                className="animate-particle absolute rounded-full"
                style={{
                  left: p.left,
                  top: p.top,
                  width: p.size,
                  height: p.size,
                  backgroundColor: p.bg,
                  animationDelay: p.delay,
                }}
              />
            ))}
          </div>

          <div className="relative flex flex-col items-center text-center gap-4 max-w-sm">
            {/* Soft rotating light halo around the logo */}
            <div className="relative flex items-center justify-center w-28 h-28 animate-splash-logo">
              <div
                aria-hidden="true"
                className="animate-splash-ring absolute inset-0 rounded-full opacity-75"
                style={{
                  background:
                    'conic-gradient(from 0deg, transparent 0deg, rgba(167,139,250,0.75) 90deg, rgba(56,189,248,0.65) 180deg, transparent 270deg)',
                  WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1.5px))',
                  mask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1.5px))',
                }}
              />
              <StudioLogo size={68} showWordmark={false} />
            </div>

            <div className="space-y-1">
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[0.06em] text-[#F4F5FF]">
                MOSUNUS <span className="text-[#A78BFA]">PAINT</span>
              </h1>
              <p className="text-sm text-[#A4A9CC]">
                Rəsm dünyanızı yaradın...
              </p>
            </div>
            <div className="w-56 sm:w-64 h-1.5 rounded-full bg-[#1A1D36] border border-[#272C4F] overflow-hidden mt-2">
              <div
                className="h-full w-full rounded-full animate-splash-bar"
                style={{
                  background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent-secondary) 100%)',
                }}
              />
            </div>
            <p className="text-[11px] text-[#6E7499] mt-1">
              Mövsum Zülfüqarlı tərəfindən düzəldilib
            </p>
          </div>
        </div>
      )}
      {activeProject ? (
        <DrawingEditor
          key={activeProject.id}
          project={activeProject}
          openTabs={openTabs.map((t) => ({ id: t.id, name: t.name }))}
          prefs={prefs}
          customBrushes={customBrushes}
          palettes={allPalettes}
          onSaveProject={handleSaveProject}
          onUpdatePrefs={handleUpdatePrefs}
          onSaveCustomBrush={handleSaveCustomBrush}
          onDeleteCustomBrush={handleDeleteCustomBrush}
          onSavePalette={handleSavePalette}
          onDeletePalette={handleDeletePalette}
          onGoHome={async (latest) => {
            await handleSaveProject(latest);
            setHomeSection('studio');
            setActiveProjectId(null);
          }}
          onOpenSettings={async (latest) => {
            await handleSaveProject(latest);
            setHomeSection('settings');
            setActiveProjectId(null);
          }}
          onSwitchTab={async (targetId, latest) => {
            await handleSaveProject(latest);
            setActiveProjectId(targetId);
          }}
          onCloseTab={async (tabId, latest) => {
            await handleSaveProject(latest);
            const remaining = openTabs.filter((t) => t.id !== tabId);
            setOpenTabs(remaining);
            if (activeProjectId === tabId) {
              setActiveProjectId(remaining[0]?.id ?? null);
            }
          }}
          onNewTab={async (latest) => {
            await handleSaveProject(latest);
            setShowNewModal(true);
          }}
        />
      ) : (
        <HomeDashboard
          key={homeSection}
          initialSection={homeSection}
          projects={projects}
          prefs={prefs}
          onNewProject={() => setShowNewModal(true)}
          onOpenProject={handleOpenProject}
          onOpenProjectFile={handleOpenProjectFile}
          onCreateFromTemplate={handleCreateFromTemplate}
          onOpenShowcaseAsCanvas={handleOpenShowcaseAsCanvas}
          onDeleteProject={handleDeleteProject}
          onDuplicateProject={handleDuplicateProject}
          onRenameProject={handleRenameProject}
          onUpdatePrefs={handleUpdatePrefs}
          onOpenTutorialModal={() => setShowHomeTutorials(true)}
          accentId={accentId}
          onChangeAccent={setAccentId}
          motionMode={motionMode}
          onChangeMotionMode={setMotionMode}
          onOpenWorkspaceTool={async (target) => {
            const nextPrefs: WorkspacePrefs =
              target === 'timeline'
                ? { ...prefs, showTimeline: true }
                : { ...prefs, showRightDock: true, rightTab: target };
            handleUpdatePrefs(nextPrefs);
            if (projects.length > 0) {
              handleOpenProject(projects[0]);
            } else {
              await handleCreateProject({
                name: 'Yeni Rəsm',
                width: prefs.defaultWidth || 1920,
                height: prefs.defaultHeight || 1080,
                backgroundType: 'white',
                backgroundColor: '#FFFFFF',
              });
            }
          }}
        />
      )}

      {showNewModal && (
        <NewProjectModal
          defaultWidth={prefs.defaultWidth}
          defaultHeight={prefs.defaultHeight}
          onClose={() => setShowNewModal(false)}
          onCreate={handleCreateProject}
        />
      )}

      {showHomeTutorials && (
        <TutorialsModal
          onClose={() => setShowHomeTutorials(false)}
          onSelectBrushByName={() => setShowNewModal(true)}
        />
      )}
    </>
  );
}
