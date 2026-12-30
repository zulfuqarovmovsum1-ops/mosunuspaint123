import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Brush,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Film,
  FolderKanban,
  FolderOpen,
  Grid2x2,
  Heart,
  Home,
  Image as ImageIcon,
  ImagePlus,
  Info,
  Keyboard,
  LayoutTemplate,
  List,
  MoreVertical,
  Monitor,
  Palette,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Star,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  ProjectRecord,
  ShortcutMap,
  TemplateItem,
  WorkspacePrefs,
} from '../types/studio';
import {
  HERO_ART_URL,
  SHOWCASE_GALLERY,
  STUDIO_TEMPLATES,
} from '../lib/templates';
import { DEFAULT_SHORTCUTS, formatDuration } from '../lib/db';
import { StudioLogo } from './StudioLogo';
import { OfflineIndicator, PWAInstallButton } from './PWAInstallButton';

export type HomeSection = 'studio' | 'projects' | 'gallery' | 'templates' | 'settings' | 'about';
type SettingsTab = 'general' | 'canvas' | 'shortcuts' | 'install';

const ACCENT_OPTIONS = [
  { id: 'violet', name: 'Bənövşəyi', swatch: 'linear-gradient(135deg, #7C3AED, #3B82F6)' },
  { id: 'blue', name: 'Mavi', swatch: 'linear-gradient(135deg, #3B82F6, #06B6D4)' },
  { id: 'cyan', name: 'Firuzəyi', swatch: 'linear-gradient(135deg, #06B6D4, #6366F1)' },
  { id: 'emerald', name: 'Yaşıl', swatch: 'linear-gradient(135deg, #10B981, #06B6D4)' },
  { id: 'pink', name: 'Çəhrayı', swatch: 'linear-gradient(135deg, #EC4899, #8B5CF6)' },
  { id: 'amber', name: 'Narıncı', swatch: 'linear-gradient(135deg, #F59E0B, #EC4899)' },
];

const MOTION_OPTIONS: Array<{ id: 'calm' | 'normal' | 'fast' | 'off'; label: string }> = [
  { id: 'calm', label: 'Sakit (Tövsiyə)' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Sürətli' },
  { id: 'off', label: 'Bağlı' },
];

interface HomeDashboardProps {
  projects: ProjectRecord[];
  prefs: WorkspacePrefs;
  onNewProject: () => void;
  onOpenProject: (project: ProjectRecord) => void;
  onOpenProjectFile: (file: File) => void;
  onCreateFromTemplate: (template: TemplateItem) => void;
  onOpenShowcaseAsCanvas: (title: string, imageUrl: string) => void;
  onDeleteProject: (id: string) => void;
  onDuplicateProject: (project: ProjectRecord) => void;
  onRenameProject: (id: string, name: string) => void;
  onUpdatePrefs: (next: WorkspacePrefs) => void;
  onOpenTutorialModal: () => void;
  initialSection?: 'studio' | 'gallery' | 'templates' | 'settings';
  accentId?: string;
  onChangeAccent?: (id: string) => void;
  motionMode?: 'calm' | 'normal' | 'fast' | 'off';
  onChangeMotionMode?: (mode: 'calm' | 'normal' | 'fast' | 'off') => void;
  onOpenWorkspaceTool?: (target: 'brush' | 'color' | 'timeline' | 'ai') => void;
}

const SHORTCUT_LABELS: Record<keyof ShortcutMap, string> = {
  brush: 'Fırça',
  eraser: 'Silgi',
  fill: 'Boyama',
  eyedropper: 'Pipetka',
  selectRect: 'Düzbucaq Seçim',
  selectLasso: 'Lasso Seçim',
  move: 'Daşı',
  transform: 'Ölçü / Transform',
  line: 'Xətt',
  rect: 'Kvadrat',
  ellipse: 'Dairə',
  crop: 'Kəs',
  undo: 'Geri al',
  redo: 'İrəli al',
  save: 'Saxla',
  brushSmaller: 'Kiçik fırça',
  brushLarger: 'Böyük fırça',
  flipHorizontal: 'Üfüqi çevir',
};

const TEMPLATE_CATEGORY_LABELS: Record<'All' | TemplateItem['category'], string> = {
  All: 'Hamısı',
  Preset: 'Hazır',
  Illustration: 'İllüstrasiya',
  Study: 'Məşq',
  Animation: 'Animasiya',
};

interface GalleryEntry {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  project?: ProjectRecord;
}

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readCustomTemplates(): TemplateItem[] {
  try {
    const raw = localStorage.getItem('mosunus-custom-templates');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function HomeDashboard({
  projects,
  prefs,
  onNewProject,
  onOpenProject,
  onOpenProjectFile,
  onCreateFromTemplate,
  onOpenShowcaseAsCanvas,
  onDeleteProject,
  onDuplicateProject,
  onRenameProject,
  onUpdatePrefs,
  onOpenTutorialModal,
  initialSection = 'studio',
  accentId = 'violet',
  onChangeAccent,
  motionMode = 'calm',
  onChangeMotionMode,
  onOpenWorkspaceTool,
}: HomeDashboardProps) {
  const [section, setSection] = useState<HomeSection>(initialSection);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [templateFilter, setTemplateFilter] = useState<'All' | TemplateItem['category']>('All');
  const [templateSearch, setTemplateSearch] = useState('');
  const [customTemplates, setCustomTemplates] = useState<TemplateItem[]>(() => readCustomTemplates());
  const [showCreateTpl, setShowCreateTpl] = useState(false);
  const [newTplName, setNewTplName] = useState('');
  const [newTplW, setNewTplW] = useState(1920);
  const [newTplH, setNewTplH] = useState(1080);

  // Projects search, sort, view, favorites, 3-dot menu
  const [projSearch, setProjSearch] = useState('');
  const [projSort, setProjSort] = useState<'date' | 'name'>('date');
  const [projView, setProjView] = useState<'grid' | 'list'>('grid');
  const [onlyFavProjects, setOnlyFavProjects] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readStringArray('mosunus-favorites'));
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Gallery search & fullscreen viewer
  const [gallerySearch, setGallerySearch] = useState('');
  const [onlyFavGallery, setOnlyFavGallery] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [viewerZoom, setViewerZoom] = useState(1);
  const [viewerRot, setViewerRot] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);

  const toggleFavorite = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem('mosunus-favorites', JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onOpenProjectFile(file);
    e.target.value = '';
  };

  const handleSaveCustomTemplate = () => {
    const cleanName = newTplName.trim();
    if (!cleanName) return;
    const tpl: TemplateItem = {
      id: `custom-tpl-${Date.now()}`,
      name: cleanName,
      category: 'Preset',
      width: Math.max(64, Math.min(4096, Number(newTplW) || 1920)),
      height: Math.max(64, Math.min(4096, Number(newTplH) || 1080)),
      backgroundType: 'white',
      backgroundColor: '#FFFFFF',
      description: 'Şəxsi saxlanmış şablon.',
    };
    const next = [tpl, ...customTemplates];
    setCustomTemplates(next);
    try {
      localStorage.setItem('mosunus-custom-templates', JSON.stringify(next));
    } catch {
      // ignore
    }
    setNewTplName('');
    setShowCreateTpl(false);
  };

  const allTemplates = useMemo(() => [...customTemplates, ...STUDIO_TEMPLATES], [customTemplates]);

  const filteredTemplates = useMemo(() => {
    const q = templateSearch.trim().toLowerCase();
    return allTemplates.filter((t) => {
      if (templateFilter !== 'All' && t.category !== templateFilter) return false;
      if (q && !t.name.toLowerCase().includes(q) && !t.description.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allTemplates, templateFilter, templateSearch]);

  const filteredProjects = useMemo(() => {
    const q = projSearch.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (onlyFavProjects && !favoriteIds.includes(p.id)) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) =>
      projSort === 'name' ? a.name.localeCompare(b.name) : b.updatedAt - a.updatedAt
    );
  }, [projects, projSearch, projSort, onlyFavProjects, favoriteIds]);

  const favoriteProjects = useMemo(
    () => projects.filter((p) => favoriteIds.includes(p.id)),
    [projects, favoriteIds]
  );

  const galleryEntries = useMemo<GalleryEntry[]>(() => {
    const userItems: GalleryEntry[] = projects.map((p) => ({
      id: p.id,
      title: p.name,
      subtitle: `Layihə · ${p.width}×${p.height}`,
      image: p.thumbnailDataUrl || '',
      project: p,
    }));
    const showcaseItems: GalleryEntry[] = SHOWCASE_GALLERY.map((art) => ({
      id: art.id,
      title: art.title,
      subtitle: `${art.medium} · ${art.dimensions}`,
      image: art.image,
    }));
    const q = gallerySearch.trim().toLowerCase();
    return [...userItems, ...showcaseItems].filter((entry) => {
      if (onlyFavGallery && !favoriteIds.includes(entry.id)) return false;
      if (q && !entry.title.toLowerCase().includes(q) && !entry.subtitle.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [projects, gallerySearch, onlyFavGallery, favoriteIds]);

  const activeViewerEntry = viewerIndex !== null ? galleryEntries[viewerIndex] : null;

  const navItems: Array<{
    id: HomeSection | 'tutorials' | 'tool-brush' | 'tool-color' | 'tool-timeline' | 'tool-ai';
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'studio', label: 'Əsas', icon: Home },
    { id: 'projects', label: 'Layihələr', icon: FolderKanban },
    { id: 'gallery', label: 'Qalereya', icon: ImageIcon },
    { id: 'templates', label: 'Şablonlar', icon: LayoutTemplate },
    { id: 'tutorials', label: 'Təlimatlar', icon: BookOpen },
    { id: 'tool-brush', label: 'Fırça Kitabxanası', icon: Brush },
    { id: 'tool-color', label: 'Rəng Kitabxanası', icon: Palette },
    { id: 'tool-timeline', label: 'Animasiya Studiyası', icon: Film },
    { id: 'tool-ai', label: 'MOSUNUS AI', icon: Sparkles },
    { id: 'settings', label: 'Ayarlar', icon: Settings },
    { id: 'about', label: 'Haqqında', icon: Info },
  ];

  const handleNavClick = (id: (typeof navItems)[number]['id']) => {
    setMenuOpenId(null);
    if (id === 'tutorials') {
      onOpenTutorialModal();
      return;
    }
    if (id === 'tool-brush') {
      onOpenWorkspaceTool?.('brush');
      return;
    }
    if (id === 'tool-color') {
      onOpenWorkspaceTool?.('color');
      return;
    }
    if (id === 'tool-timeline') {
      onOpenWorkspaceTool?.('timeline');
      return;
    }
    if (id === 'tool-ai') {
      onOpenWorkspaceTool?.('ai');
      return;
    }
    setSection(id);
  };

  const renderProjectCard = (proj: ProjectRecord, isList = false) => {
    const isFav = favoriteIds.includes(proj.id);
    const menuOpen = menuOpenId === proj.id;

    if (isList) {
      return (
        <div
          key={proj.id}
          className="relative rounded-xl bg-[#121426] border border-[#272C4F] hover:border-[var(--accent)]/60 p-3 flex items-center justify-between gap-3 transition-colors"
        >
          <button
            type="button"
            onClick={() => onOpenProject(proj)}
            className="flex items-center gap-3 min-w-0 flex-1 text-left"
          >
            <div className="w-16 h-11 rounded-lg checkerboard overflow-hidden shrink-0">
              {proj.thumbnailDataUrl && (
                <img src={proj.thumbnailDataUrl} alt={proj.name} className="w-full h-full object-contain" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#F4F5FF] truncate">{proj.name}</div>
              <div className="text-[11px] text-[#6E7499] tabular-nums">
                {proj.width}×{proj.height} · {formatDuration(proj.timeSpentSeconds)} · {new Date(proj.updatedAt).toLocaleDateString()}
              </div>
            </div>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavorite(proj.id)}
              title="Sevimli"
              className={`p-1.5 rounded-lg ${isFav ? 'text-[#FBBF24]' : 'text-[#6E7499] hover:text-white'}`}
            >
              <Star className={`w-4 h-4 ${isFav ? 'fill-[#FBBF24]' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onDuplicateProject(proj)}
              title="Kopyala"
              className="p-1.5 rounded-lg text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteId(proj.id)}
              title="Sil"
              className="p-1.5 rounded-lg text-[#A4A9CC] hover:text-[#F87171] hover:bg-[#2A1D2B]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        key={proj.id}
        className="group relative rounded-2xl bg-[#121426] border border-[#272C4F] hover:border-[var(--accent)]/70 transition-colors flex flex-col"
      >
        <button
          type="button"
          onClick={() => onOpenProject(proj)}
          className="aspect-[16/10] w-full checkerboard rounded-t-2xl overflow-hidden relative block"
        >
          {proj.thumbnailDataUrl ? (
            <img
              src={proj.thumbnailDataUrl}
              alt={proj.name}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs text-[#6E7499]">
              Boş kanvas
            </div>
          )}
        </button>

        {/* Favorite Star */}
        <button
          type="button"
          onClick={() => toggleFavorite(proj.id)}
          title="Sevimlilərə əlavə et"
          className={`absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#0A0B14]/80 border border-white/10 transition-colors ${
            isFav ? 'text-[#FBBF24]' : 'text-[#A4A9CC] hover:text-white'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-[#FBBF24]' : ''}`} />
        </button>

        <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
          <div>
            {renameId === proj.id ? (
              <input
                autoFocus
                type="text"
                value={renameDraft}
                onChange={(e) => setRenameDraft(e.target.value)}
                onBlur={() => {
                  if (renameDraft.trim()) onRenameProject(proj.id, renameDraft.trim());
                  setRenameId(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    if (renameDraft.trim()) onRenameProject(proj.id, renameDraft.trim());
                    setRenameId(null);
                  }
                  if (e.key === 'Escape') setRenameId(null);
                }}
                className="w-full px-2 py-1 text-xs rounded-lg bg-[#0F1122] border border-[var(--accent)] text-[#F4F5FF] focus:outline-none"
              />
            ) : (
              <button
                type="button"
                onClick={() => onOpenProject(proj)}
                className="text-sm font-semibold text-[#F4F5FF] truncate block w-full text-left hover:text-[#A78BFA]"
              >
                {proj.name}
              </button>
            )}
            <div className="text-[11px] text-[#6E7499] mt-0.5 tabular-nums">
              {proj.width}×{proj.height} · {formatDuration(proj.timeSpentSeconds)}
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#272C4F]/70 relative">
            <span className="text-[10px] text-[#6E7499]">
              {new Date(proj.updatedAt).toLocaleDateString()}
            </span>
            <button
              type="button"
              onClick={() => setMenuOpenId(menuOpen ? null : proj.id)}
              title="Seçimlər"
              className="p-1 rounded-lg text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="animate-modal-in absolute right-0 bottom-8 z-30 w-40 rounded-xl bg-[#1A1D36] border border-[#3B4170] shadow-xl py-1 text-xs">
                <button
                  type="button"
                  onClick={() => { setMenuOpenId(null); onOpenProject(proj); }}
                  className="w-full px-3 py-1.5 text-left text-[#F4F5FF] hover:bg-[#272C4F]"
                >
                  Aç
                </button>
                <button
                  type="button"
                  onClick={() => { setMenuOpenId(null); setRenameId(proj.id); setRenameDraft(proj.name); }}
                  className="w-full px-3 py-1.5 text-left text-[#F4F5FF] hover:bg-[#272C4F]"
                >
                  Adını dəyiş
                </button>
                <button
                  type="button"
                  onClick={() => { setMenuOpenId(null); onDuplicateProject(proj); }}
                  className="w-full px-3 py-1.5 text-left text-[#F4F5FF] hover:bg-[#272C4F]"
                >
                  Kopyala
                </button>
                <button
                  type="button"
                  onClick={() => { setMenuOpenId(null); toggleFavorite(proj.id); }}
                  className="w-full px-3 py-1.5 text-left text-[#F4F5FF] hover:bg-[#272C4F]"
                >
                  {isFav ? 'Sevimlidən çıxar' : 'Sevimli et'}
                </button>
                <button
                  type="button"
                  onClick={() => { setMenuOpenId(null); setConfirmDeleteId(proj.id); }}
                  className="w-full px-3 py-1.5 text-left text-[#F87171] hover:bg-[#2A1D2B]"
                >
                  Sil
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[100dvh] bg-[#0A0B14] text-[#F4F5FF] flex flex-col md:flex-row overflow-x-hidden">
      <input
        ref={fileInputRef}
        type="file"
        accept=".mosunus,application/json"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Left Vertical Sidebar — Tablet & Desktop */}
      <aside className="hidden md:flex md:flex-col w-[192px] lg:w-[236px] shrink-0 bg-[#0F1122] border-r border-[#272C4F] sticky top-0 h-[100dvh] px-2.5 lg:px-3 py-4 justify-between overflow-y-auto studio-scroll">
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setSection('studio')}
            className="w-full flex flex-col items-center gap-1.5 py-1 focus:outline-none"
          >
            <StudioLogo size={38} showWordmark={false} />
            <span className="font-display text-sm font-bold tracking-[0.06em] text-[#F4F5FF]">
              MOSUNUS <span className="text-[#A78BFA]">PAINT</span>
            </span>
          </button>

          <nav className="space-y-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[12.5px] font-medium transition-colors ${
                    active
                      ? 'btn-cosmic text-white'
                      : 'text-[#A4A9CC] hover:text-[#F4F5FF] hover:bg-[#1A1D36]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 pt-3 border-t border-[#272C4F] mt-3">
          <PWAInstallButton compact />
          <div className="text-[10.5px] leading-snug text-[#6E7499] px-1">
            Mövsum Zülfüqarlı tərəfindən düzəldilib
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar (< md) — Solid background to eliminate blur scroll flicker */}
        <header className="md:hidden sticky top-0 z-30 bg-[#0F1122] border-b border-[#272C4F] px-3 h-14 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setSection('studio')}
            className="cursor-pointer focus:outline-none whitespace-nowrap shrink-0"
          >
            <StudioLogo size={26} />
          </button>
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onNewProject}
              className="btn-cosmic inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-xl text-white whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Yeni
            </button>
          </div>
        </header>

        {/* Mobile Nav Strip (< md) */}
        <nav className="md:hidden sticky top-14 z-20 bg-[#0A0B14] border-b border-[#272C4F] px-3 py-2 flex items-center gap-1.5 overflow-x-auto studio-scroll">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 border transition-colors ${
                  active
                    ? 'btn-cosmic border-transparent text-white'
                    : 'bg-[#121426] border-[#272C4F] text-[#A4A9CC]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <OfflineIndicator />

        <main
          key={section}
          className="animate-page-in flex-1 w-full max-w-[1220px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-7"
        >
          {/* SCREEN 2: ƏSAS SƏHİFƏ */}
          {section === 'studio' && (
            <>
              <section className="relative rounded-3xl overflow-hidden border border-[#272C4F] bg-[#121426]">
                <img
                  src={HERO_ART_URL}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover opacity-30"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(125deg, rgba(10,11,20,0.92) 0%, rgba(30,22,64,0.78) 52%, rgba(10,11,20,0.94) 100%)',
                  }}
                />
                <div className="relative p-5 sm:p-7 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white">
                        Xoş gəldin!
                      </h1>
                      <p className="text-xs sm:text-sm text-[#C8CCF0]">
                        Yaradıcılığınıza başlamaq üçün seçim edin.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {projects.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenProject(projects[0])}
                          className="btn-cosmic inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl text-white"
                        >
                          <Play className="w-3.5 h-3.5" />
                          Davam Et
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[#0A0B14]/85 border border-white/15 text-[#F4F5FF] hover:bg-[#1A1D36] transition-colors"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        Şəkil İdxal Et
                      </button>
                    </div>
                  </div>

                  {/* 3 Action Cards (Zero hover-translate jitter!) */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <button
                      type="button"
                      onClick={onNewProject}
                      className="rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-1.5 border border-white/15 transition-opacity hover:opacity-95 active:scale-[0.99]"
                      style={{
                        backgroundImage: 'linear-gradient(135deg, var(--accent) 0%, #9333EA 100%)',
                      }}
                    >
                      <span className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center mb-1">
                        <Plus className="w-6 h-6 text-white" />
                      </span>
                      <span className="font-display text-base font-bold text-white">Yeni Rəsm</span>
                      <span className="text-[11px] text-white/80 font-mono">Ctrl + N</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-1.5 border border-white/15 transition-opacity hover:opacity-95 active:scale-[0.99]"
                      style={{
                        backgroundImage: 'linear-gradient(135deg, #2563EB 0%, #0EA5E9 100%)',
                      }}
                    >
                      <span className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center mb-1">
                        <FolderOpen className="w-6 h-6 text-white" />
                      </span>
                      <span className="font-display text-base font-bold text-white">Layihə Aç</span>
                      <span className="text-[11px] text-white/80 font-mono">Ctrl + O · .mosunus</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSection('templates')}
                      className="rounded-2xl p-5 flex flex-col items-center justify-center text-center gap-1.5 border border-[#454B82] bg-[#1A1D36] hover:bg-[#222647] transition-colors active:scale-[0.99]"
                    >
                      <span className="w-11 h-11 rounded-2xl bg-[#FBBF24]/15 flex items-center justify-center mb-1">
                        <Star className="w-6 h-6 text-[#FBBF24] fill-[#FBBF24]" />
                      </span>
                      <span className="font-display text-base font-bold text-[#F4F5FF]">Şablonlar</span>
                      <span className="text-[11px] text-[#A4A9CC]">{allTemplates.length} hazır ölçü</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Quick Studio Tools Row */}
              <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {(
                  [
                    { id: 'brush', label: 'Fırça Kitabxanası', desc: '24 real fırça', icon: Brush, color: '#A78BFA' },
                    { id: 'color', label: 'Rəng Sistemi', desc: 'Çarx & palitralar', icon: Palette, color: '#38BDF8' },
                    { id: 'timeline', label: 'Animasiya', desc: 'Kadr & Onion Skin', icon: Film, color: '#F472B6' },
                    { id: 'ai', label: 'MOSUNUS AI', desc: 'Yaradıcı köməkçi', icon: Sparkles, color: '#FBBF24' },
                  ] as const
                ).map((toolCard) => {
                  const Icon = toolCard.icon;
                  return (
                    <button
                      key={toolCard.id}
                      type="button"
                      onClick={() => onOpenWorkspaceTool?.(toolCard.id)}
                      className="rounded-2xl bg-[#121426] border border-[#272C4F] hover:border-[var(--accent)]/60 p-3.5 text-left flex items-center gap-3 transition-colors"
                    >
                      <span className="w-9 h-9 rounded-xl bg-[#1A1D36] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" style={{ color: toolCard.color }} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#F4F5FF] truncate">{toolCard.label}</div>
                        <div className="text-[10.5px] text-[#6E7499] truncate">{toolCard.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </section>

              {/* Favorite Projects */}
              {favoriteProjects.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#272C4F] pb-2.5">
                    <h2 className="font-display text-lg font-bold text-[#F4F5FF] flex items-center gap-2">
                      <Star className="w-4 h-4 text-[#FBBF24] fill-[#FBBF24]" />
                      Sevimli Layihələr
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {favoriteProjects.slice(0, 4).map((p) => renderProjectCard(p))}
                  </div>
                </section>
              )}

              {/* Son Layihələr */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#272C4F] pb-2.5">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F5FF]">Son Layihələr</h2>
                  {projects.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSection('projects')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-white transition-colors"
                    >
                      Hamısına bax
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {projects.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#3B4170] bg-[#121426] p-8 text-center space-y-3">
                    <p className="text-sm text-[#A4A9CC]">
                      Hələ yadda saxlanmış layihəniz yoxdur. Yeni rəsm yaradın və ya şablondan başlayın.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={onNewProject}
                        className="btn-cosmic px-4 py-2 text-xs font-semibold rounded-xl text-white"
                      >
                        İlk Rəsmi Yarat
                      </button>
                      <button
                        type="button"
                        onClick={() => setSection('templates')}
                        className="px-4 py-2 text-xs font-medium rounded-xl bg-[#1A1D36] border border-[#272C4F] text-[#F4F5FF] hover:border-[#3B4170]"
                      >
                        Şablonlara Bax
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {projects.slice(0, 8).map((p) => renderProjectCard(p))}
                  </div>
                )}
              </section>

              {/* Recommended Templates */}
              <section className="space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#272C4F] pb-2.5">
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#F4F5FF]">
                    Tövsiyə Edilən Şablonlar
                  </h2>
                  <button
                    type="button"
                    onClick={() => setSection('templates')}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#A78BFA] hover:text-white transition-colors"
                  >
                    Hamısı
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {STUDIO_TEMPLATES.slice(4, 8).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onCreateFromTemplate(tpl)}
                      className="text-left rounded-2xl bg-[#121426] border border-[#272C4F] hover:border-[var(--accent)]/70 overflow-hidden transition-colors"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden bg-[#0F1122]">
                        {tpl.previewImage && (
                          <img
                            src={tpl.previewImage}
                            alt={tpl.name}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="p-3">
                        <div className="text-xs sm:text-sm font-semibold text-[#F4F5FF] truncate">{tpl.name}</div>
                        <div className="text-[11px] text-[#6E7499] mt-0.5 tabular-nums">
                          {tpl.width}×{tpl.height} · {TEMPLATE_CATEGORY_LABELS[tpl.category]}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* LAYİHƏLƏR */}
          {section === 'projects' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#272C4F] pb-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F5FF]">Layihələr</h1>
                  <p className="text-xs text-[#A4A9CC] mt-1 tabular-nums">
                    {filteredProjects.length} / {projects.length} layihə
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#121426] border border-[#272C4F] text-[#F4F5FF] hover:bg-[#1A1D36]"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    Fayl Aç
                  </button>
                  <button
                    type="button"
                    onClick={onNewProject}
                    className="btn-cosmic inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl text-white"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Yeni Rəsm
                  </button>
                </div>
              </div>

              {/* Search, Sort, Favorites & View Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="w-3.5 h-3.5 text-[#6E7499] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={projSearch}
                    onChange={(e) => setProjSearch(e.target.value)}
                    placeholder="Layihə axtar..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-[#121426] border border-[#272C4F] text-[#F4F5FF] placeholder:text-[#6E7499] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setOnlyFavProjects((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border transition-colors ${
                    onlyFavProjects
                      ? 'bg-[#FBBF24]/15 border-[#FBBF24]/50 text-[#FBBF24]'
                      : 'bg-[#121426] border-[#272C4F] text-[#A4A9CC]'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${onlyFavProjects ? 'fill-[#FBBF24]' : ''}`} />
                  Sevimlilər
                </button>
                <select
                  value={projSort}
                  onChange={(e) => setProjSort(e.target.value as 'date' | 'name')}
                  className="px-3 py-2 text-xs rounded-xl bg-[#121426] border border-[#272C4F] text-[#F4F5FF] focus:outline-none"
                >
                  <option value="date">Tarixə görə</option>
                  <option value="name">Ada görə</option>
                </select>
                <div className="flex items-center p-0.5 rounded-xl bg-[#121426] border border-[#272C4F]">
                  <button
                    type="button"
                    onClick={() => setProjView('grid')}
                    title="Şəbəkə görünüşü"
                    className={`p-1.5 rounded-lg ${projView === 'grid' ? 'bg-[#2A2156] text-white' : 'text-[#6E7499]'}`}
                  >
                    <Grid2x2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjView('list')}
                    title="Siyahı görünüşü"
                    className={`p-1.5 rounded-lg ${projView === 'list' ? 'bg-[#2A2156] text-white' : 'text-[#6E7499]'}`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {filteredProjects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#3B4170] bg-[#121426] p-12 text-center space-y-3">
                  <p className="text-sm text-[#A4A9CC]">Uyğun layihə tapılmadı.</p>
                </div>
              ) : projView === 'list' ? (
                <div className="space-y-2">
                  {filteredProjects.map((p) => renderProjectCard(p, true))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {filteredProjects.map((p) => renderProjectCard(p))}
                </div>
              )}
            </section>
          )}

          {/* QALEREYA */}
          {section === 'gallery' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#272C4F] pb-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F5FF]">Qalereya</h1>
                  <p className="text-xs text-[#A4A9CC] mt-1">Baxmaq üçün istənilən şəklin üzərinə klikləyin.</p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#6E7499] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={gallerySearch}
                      onChange={(e) => setGallerySearch(e.target.value)}
                      placeholder="Axtar..."
                      className="pl-9 pr-3 py-1.5 text-xs rounded-xl bg-[#121426] border border-[#272C4F] text-[#F4F5FF] placeholder:text-[#6E7499] focus:outline-none focus:border-[var(--accent)]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyFavGallery((v) => !v)}
                    className={`p-2 rounded-xl border ${
                      onlyFavGallery
                        ? 'bg-pink-500/15 border-pink-500/50 text-pink-400'
                        : 'bg-[#121426] border-[#272C4F] text-[#A4A9CC]'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${onlyFavGallery ? 'fill-pink-400' : ''}`} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {galleryEntries.map((entry, idx) => {
                  const isFav = favoriteIds.includes(entry.id);
                  return (
                    <div
                      key={entry.id}
                      className="rounded-2xl overflow-hidden bg-[#121426] border border-[#272C4F] hover:border-[var(--accent)]/60 flex flex-col transition-colors relative"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setViewerIndex(idx);
                          setViewerZoom(1);
                          setViewerRot(0);
                        }}
                        className={`aspect-[4/3] w-full overflow-hidden ${entry.project ? 'checkerboard' : 'bg-[#0F1122]'}`}
                      >
                        {entry.image ? (
                          <img
                            src={entry.image}
                            alt={entry.title}
                            referrerPolicy="no-referrer"
                            className={`w-full h-full ${entry.project ? 'object-contain' : 'object-cover'}`}
                          />
                        ) : (
                          <ImageIcon className="w-8 h-8 text-[#4B5282] mx-auto" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleFavorite(entry.id)}
                        className={`absolute top-2.5 right-2.5 p-1.5 rounded-lg bg-[#0A0B14]/80 border border-white/10 ${
                          isFav ? 'text-pink-400' : 'text-[#A4A9CC] hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-pink-400' : ''}`} />
                      </button>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">{entry.title}</div>
                          <div className="text-xs text-[#6E7499] truncate">{entry.subtitle}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            entry.project
                              ? onOpenProject(entry.project)
                              : onOpenShowcaseAsCanvas(entry.title, entry.image)
                          }
                          className="btn-cosmic px-3 py-1.5 text-xs font-semibold rounded-xl text-white shrink-0"
                        >
                          Redaktə
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* ŞABLONLAR */}
          {section === 'templates' && (
            <section className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[#272C4F] pb-4">
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F5FF]">Şablonlar</h1>
                  <p className="text-xs text-[#A4A9CC] mt-1">Hazır ölçülərdən başlayın və ya öz şablonunuzu yaradın.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateTpl((v) => !v)}
                  className="btn-cosmic inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl text-white"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Şablon Yarat
                </button>
              </div>

              {showCreateTpl && (
                <div className="animate-modal-in rounded-2xl bg-[#121426] border border-[var(--accent)]/50 p-4 flex flex-wrap items-end gap-3">
                  <label className="flex-1 min-w-[160px]">
                    <span className="block text-[11px] text-[#A4A9CC] mb-1">Ad</span>
                    <input
                      type="text"
                      value={newTplName}
                      onChange={(e) => setNewTplName(e.target.value)}
                      placeholder="Məs: İnstagram Post"
                      className="w-full px-3 py-2 text-xs rounded-xl bg-[#0F1122] border border-[#272C4F] text-white"
                    />
                  </label>
                  <label className="w-24">
                    <span className="block text-[11px] text-[#A4A9CC] mb-1">En (px)</span>
                    <input
                      type="number"
                      value={newTplW}
                      onChange={(e) => setNewTplW(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-[#0F1122] border border-[#272C4F] text-white"
                    />
                  </label>
                  <label className="w-24">
                    <span className="block text-[11px] text-[#A4A9CC] mb-1">Hündürlük</span>
                    <input
                      type="number"
                      value={newTplH}
                      onChange={(e) => setNewTplH(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs font-mono rounded-xl bg-[#0F1122] border border-[#272C4F] text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleSaveCustomTemplate}
                    className="btn-cosmic px-4 py-2 text-xs font-semibold rounded-xl text-white"
                  >
                    Saxla
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#121426] border border-[#272C4F]">
                  {(['All', 'Preset', 'Illustration', 'Study', 'Animation'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setTemplateFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                        templateFilter === cat ? 'btn-cosmic text-white' : 'text-[#A4A9CC] hover:text-white'
                      }`}
                    >
                      {TEMPLATE_CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#6E7499] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={templateSearch}
                    onChange={(e) => setTemplateSearch(e.target.value)}
                    placeholder="Şablon axtar..."
                    className="pl-9 pr-3 py-1.5 text-xs rounded-xl bg-[#121426] border border-[#272C4F] text-white placeholder:text-[#6E7499] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredTemplates.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => onCreateFromTemplate(tpl)}
                    className="text-left rounded-2xl bg-[#121426] border border-[#272C4F] hover:border-[var(--accent)] overflow-hidden transition-colors flex flex-col"
                  >
                    <div
                      className={`aspect-[16/10] w-full overflow-hidden flex items-center justify-center ${
                        tpl.backgroundType === 'transparent' ? 'checkerboard' : ''
                      }`}
                      style={
                        !tpl.previewImage && tpl.backgroundType !== 'transparent'
                          ? { backgroundColor: tpl.backgroundColor }
                          : undefined
                      }
                    >
                      {tpl.previewImage ? (
                        <img
                          src={tpl.previewImage}
                          alt={tpl.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span
                          className={`text-xs font-mono tabular-nums ${
                            tpl.backgroundType === 'white' ? 'text-[#4B5563]' : 'text-[#A4A9CC]'
                          }`}
                        >
                          {tpl.width} × {tpl.height}
                        </span>
                      )}
                    </div>
                    <div className="p-4 space-y-1 flex-1">
                      <div className="text-sm font-semibold text-[#F4F5FF]">{tpl.name}</div>
                      <div className="text-[11px] text-[#6E7499] tabular-nums">
                        {TEMPLATE_CATEGORY_LABELS[tpl.category]} · {tpl.width}×{tpl.height}
                      </div>
                      <p className="text-xs text-[#A4A9CC] leading-relaxed pt-1">{tpl.description}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* AYARLAR */}
          {section === 'settings' && (
            <section className="space-y-6">
              <div className="border-b border-[#272C4F] pb-4">
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F4F5FF]">Ayarlar</h1>
                <p className="text-xs text-[#A4A9CC] mt-1">Rəng vurğusu, animasiya sürəti, kanvas və qısayollar.</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-3 rounded-2xl bg-[#121426] border border-[#272C4F] p-2 flex lg:flex-col gap-1 overflow-x-auto studio-scroll">
                  {(
                    [
                      { id: 'general', label: 'Ümumi & Animasiya', icon: SlidersHorizontal },
                      { id: 'canvas', label: 'Kanvas & Yaddaş', icon: Monitor },
                      { id: 'shortcuts', label: 'Qısayollar', icon: Keyboard },
                      { id: 'install', label: 'Quraşdırma (APK)', icon: Smartphone },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const active = settingsTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSettingsTab(item.id)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                          active ? 'btn-cosmic text-white' : 'text-[#A4A9CC] hover:text-white hover:bg-[#1A1D36]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                <div className="lg:col-span-9 rounded-2xl bg-[#121426] border border-[#272C4F] p-5 sm:p-6 space-y-6">
                  {settingsTab === 'general' && (
                    <>
                      <div className="space-y-3">
                        <span className="block text-xs font-semibold text-[#F4F5FF]">Accent Rəngi</span>
                        <div className="flex flex-wrap items-center gap-2.5">
                          {ACCENT_OPTIONS.map((opt) => {
                            const selected = accentId === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onChangeAccent?.(opt.id)}
                                className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-colors ${
                                  selected
                                    ? 'bg-[#1A1D36] border-white/60 text-white'
                                    : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:border-[#3B4170]'
                                }`}
                              >
                                <span className="w-4 h-4 rounded-full shrink-0" style={{ background: opt.swatch }} />
                                <span className="text-xs font-medium">{opt.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-[#272C4F]">
                        <span className="block text-xs font-semibold text-[#F4F5FF]">Animasiya Sürəti</span>
                        <div className="flex flex-wrap items-center gap-2">
                          {MOTION_OPTIONS.map((opt) => {
                            const selected = motionMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onChangeMotionMode?.(opt.id)}
                                className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors ${
                                  selected
                                    ? 'btn-cosmic border-transparent text-white'
                                    : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-[#272C4F]">
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#0F1122] border border-[#272C4F]">
                          <div>
                            <div className="text-xs font-semibold text-white">Avtomatik Saxlama</div>
                            <div className="text-[11px] text-[#6E7499]">Hər {prefs.autosaveIntervalSec} saniyə</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-lg bg-[var(--accent)]/20 text-[#C4B5FD] text-[11px] font-semibold">
                            Aktiv
                          </span>
                        </div>
                        <div className="flex items-center justify-between p-3.5 rounded-xl bg-[#0F1122] border border-[#272C4F]">
                          <div>
                            <div className="text-xs font-semibold text-white">Yerli Yaddaş</div>
                            <div className="text-[11px] text-[#6E7499]">IndexedDB oflayn dəstəyi</div>
                          </div>
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-semibold">
                            Aktiv
                          </span>
                        </div>
                      </div>
                    </>
                  )}

                  {settingsTab === 'canvas' && (
                    <div className="space-y-4">
                      <h2 className="font-display text-base font-bold text-white">Kanvas və Yaddaş</h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="block">
                          <span className="block text-xs text-[#A4A9CC] mb-1.5">Standart En (px)</span>
                          <input
                            type="number"
                            min={64}
                            max={4096}
                            value={prefs.defaultWidth}
                            onChange={(e) =>
                              onUpdatePrefs({ ...prefs, defaultWidth: Math.max(64, Math.min(4096, Number(e.target.value) || 1920)) })
                            }
                            className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#0F1122] border border-[#272C4F] text-white"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs text-[#A4A9CC] mb-1.5">Standart Hündürlük (px)</span>
                          <input
                            type="number"
                            min={64}
                            max={4096}
                            value={prefs.defaultHeight}
                            onChange={(e) =>
                              onUpdatePrefs({ ...prefs, defaultHeight: Math.max(64, Math.min(4096, Number(e.target.value) || 1080)) })
                            }
                            className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#0F1122] border border-[#272C4F] text-white"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs text-[#A4A9CC] mb-1.5">Avto-saxlama (saniyə)</span>
                          <input
                            type="number"
                            min={5}
                            max={300}
                            value={prefs.autosaveIntervalSec}
                            onChange={(e) =>
                              onUpdatePrefs({ ...prefs, autosaveIntervalSec: Math.max(5, Math.min(300, Number(e.target.value) || 15)) })
                            }
                            className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#0F1122] border border-[#272C4F] text-white"
                          />
                        </label>
                        <label className="block">
                          <span className="block text-xs text-[#A4A9CC] mb-1.5">Geri alma limiti (Undo)</span>
                          <input
                            type="number"
                            min={10}
                            max={100}
                            value={prefs.undoLimit}
                            onChange={(e) =>
                              onUpdatePrefs({ ...prefs, undoLimit: Math.max(10, Math.min(100, Number(e.target.value) || 40)) })
                            }
                            className="w-full px-3 py-2 text-sm font-mono rounded-xl bg-[#0F1122] border border-[#272C4F] text-white"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {settingsTab === 'shortcuts' && (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-display text-base font-bold text-white">Klaviatura Qısayolları</h2>
                        <button
                          type="button"
                          onClick={() => onUpdatePrefs({ ...prefs, shortcuts: DEFAULT_SHORTCUTS })}
                          className="inline-flex items-center gap-1.5 text-xs text-[#A4A9CC] hover:text-white"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Sıfırla
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5">
                        {(Object.keys(SHORTCUT_LABELS) as Array<keyof ShortcutMap>).map((key) => (
                          <label key={key} className="flex items-center justify-between gap-3 text-xs">
                            <span className="text-[#C8CCF0]">{SHORTCUT_LABELS[key]}</span>
                            <input
                              type="text"
                              value={prefs.shortcuts[key]}
                              onChange={(e) =>
                                onUpdatePrefs({
                                  ...prefs,
                                  shortcuts: { ...prefs.shortcuts, [key]: e.target.value.toLowerCase().trim() },
                                })
                              }
                              className="w-24 px-2 py-1 text-center font-mono text-[11px] rounded-lg bg-[#0F1122] border border-[#272C4F] text-[#A78BFA]"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {settingsTab === 'install' && (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="font-display text-base font-bold text-white">App & APK Quraşdırma</h2>
                          <p className="text-xs text-[#A4A9CC] mt-0.5">
                            Android, iPhone, iPad, planşet və kompüterə tətbiq kimi əlavə edin.
                          </p>
                        </div>
                        <PWAInstallButton />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#A4A9CC] leading-relaxed">
                        <div className="p-4 rounded-xl bg-[#0F1122] border border-[#272C4F]">
                          <div className="text-white font-semibold mb-1">Normal Tətbiq kimi (PWA)</div>
                          Android Chrome-da <strong>⋮ → Install app</strong>, iOS Safari-də <strong>Share → Add to Home Screen</strong> seçin.
                        </div>
                        <div className="p-4 rounded-xl bg-[#0F1122] border border-[#272C4F]">
                          <div className="text-white font-semibold mb-1">Android APK</div>
                          Publish etdikdən sonra linki <strong>pwabuilder.com</strong> saytında Android paketinə (<strong>.apk / .aab</strong>) çevirə bilərsiniz.
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* HAQQINDA */}
          {section === 'about' && (
            <section className="max-w-xl mx-auto py-8">
              <div className="rounded-3xl bg-[#121426] border border-[#272C4F] p-8 flex flex-col items-center text-center space-y-5">
                <div className="relative flex items-center justify-center w-24 h-24">
                  <div
                    aria-hidden="true"
                    className="animate-splash-ring absolute inset-0 rounded-full opacity-70"
                    style={{
                      background:
                        'conic-gradient(from 0deg, transparent 0deg, rgba(167,139,250,0.75) 110deg, rgba(56,189,248,0.6) 200deg, transparent 290deg)',
                      WebkitMask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1.5px))',
                      mask: 'radial-gradient(farthest-side, transparent calc(100% - 2.5px), #000 calc(100% - 1.5px))',
                    }}
                  />
                  <StudioLogo size={58} showWordmark={false} />
                </div>
                <div className="space-y-1">
                  <h1 className="font-display text-3xl font-bold tracking-wide text-white">
                    MOSUNUS <span className="text-[#A78BFA]">PAINT</span>
                  </h1>
                  <p className="text-xs font-mono text-[#6E7499]">Versiya: 1.0.0</p>
                </div>
                <p className="text-sm text-[#A4A9CC] leading-relaxed">
                  Peşəkar rəsm, qatlar, animasiya, simmetriya (16 xəttədək) və süni intellekt dəstəkli rəqəmsal yaradıcılıq studiyası — telefon, planşet və kompüter üçün.
                </p>
                <div className="px-4 py-2 rounded-xl bg-[#0F1122] border border-[#272C4F] text-xs font-medium text-[#C8CCF0]">
                  Mövsum Zülfüqarlı tərəfindən düzəldilib
                </div>
                <div className="text-[11px] text-[#6E7499]">© 2026 MOSUNUS Studio</div>
              </div>
            </section>
          )}

          <footer className="md:hidden pt-6 border-t border-[#272C4F] text-center text-xs text-[#6E7499]">
            Mövsum Zülfüqarlı tərəfindən düzəldilib
          </footer>
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="animate-modal-in w-full max-w-sm rounded-2xl bg-[#121426] border border-[#3B4170] p-5 space-y-4">
            <h3 className="font-display text-base font-bold text-white">Layihəni silmək?</h3>
            <p className="text-xs text-[#A4A9CC]">Bu əməliyyat geri qaytarıla bilməz.</p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 text-xs font-medium rounded-xl bg-[#1A1D36] text-[#F4F5FF]"
              >
                Ləğv et
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProject(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-[#991B1B] hover:bg-[#B91C1C] text-white"
              >
                Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Gallery Image Viewer */}
      {activeViewerEntry && viewerIndex !== null && (
        <div className="fixed inset-0 z-50 bg-[#0A0B14]/95 flex flex-col">
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-[#272C4F] shrink-0">
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-white truncate">{activeViewerEntry.title}</div>
              <div className="text-[11px] text-[#6E7499] truncate">{activeViewerEntry.subtitle}</div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 overflow-x-auto studio-scroll max-w-full">
              <button
                type="button"
                onClick={() => setViewerZoom((z) => Math.max(0.4, z - 0.25))}
                className="p-2 rounded-lg bg-[#1A1D36] text-[#F4F5FF]"
                title="Kiçilt"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewerZoom((z) => Math.min(3, z + 0.25))}
                className="p-2 rounded-lg bg-[#1A1D36] text-[#F4F5FF]"
                title="Böyüt"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewerRot((r) => (r + 90) % 360)}
                className="p-2 rounded-lg bg-[#1A1D36] text-[#F4F5FF]"
                title="Çevir"
              >
                <RotateCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(activeViewerEntry.id)}
                className={`p-2 rounded-lg bg-[#1A1D36] ${
                  favoriteIds.includes(activeViewerEntry.id) ? 'text-pink-400' : 'text-[#F4F5FF]'
                }`}
                title="Sevimli"
              >
                <Heart className={`w-4 h-4 ${favoriteIds.includes(activeViewerEntry.id) ? 'fill-pink-400' : ''}`} />
              </button>
              {activeViewerEntry.image && (
                <a
                  href={activeViewerEntry.image}
                  download={`${activeViewerEntry.title}.png`}
                  className="p-2 rounded-lg bg-[#1A1D36] text-[#F4F5FF]"
                  title="Yüklə"
                >
                  <Download className="w-4 h-4" />
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  const e = activeViewerEntry;
                  setViewerIndex(null);
                  if (e.project) onOpenProject(e.project);
                  else onOpenShowcaseAsCanvas(e.title, e.image);
                }}
                className="btn-cosmic px-3 py-1.5 text-xs font-semibold rounded-lg text-white"
              >
                Redaktə
              </button>
              <button
                type="button"
                onClick={() => setViewerIndex(null)}
                className="p-2 rounded-lg bg-[#1A1D36] text-[#F4F5FF]"
                title="Bağla"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center relative overflow-hidden p-4">
            {galleryEntries.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setViewerIndex((viewerIndex - 1 + galleryEntries.length) % galleryEntries.length);
                  setViewerZoom(1);
                  setViewerRot(0);
                }}
                className="absolute left-3 z-10 p-2.5 rounded-full bg-[#1A1D36] border border-[#3B4170] text-white"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            <img
              src={activeViewerEntry.image}
              alt={activeViewerEntry.title}
              className="max-w-full max-h-full object-contain transition-transform duration-200"
              style={{ transform: `scale(${viewerZoom}) rotate(${viewerRot}deg)` }}
            />

            {galleryEntries.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  setViewerIndex((viewerIndex + 1) % galleryEntries.length);
                  setViewerZoom(1);
                  setViewerRot(0);
                }}
                className="absolute right-3 z-10 p-2.5 rounded-full bg-[#1A1D36] border border-[#3B4170] text-white"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
