import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Copy,
  CornerDownRight,
  Eye,
  EyeOff,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Lock,
  LockKeyhole,
  Merge,
  Plus,
  Square,
  Trash2,
  Type,
  Unlock,
  Wand2,
} from 'lucide-react';
import { BLEND_MODE_OPTIONS, type BlendMode, type Layer } from '../types/studio';

interface LayersPanelProps {
  layers: Layer[];
  activeLayerId: string;
  thumbnails: Record<string, string>;
  onSelectLayer: (id: string) => void;
  onAddTypedLayer: (kind: 'layer' | 'text' | 'background') => void;
  onTriggerImageImport: () => void;
  onAddGroup: () => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onRenameLayer: (id: string, name: string) => void;
  onUpdateLayer: (id: string, patch: Partial<Layer>) => void;
  onMoveLayer: (id: string, direction: 'up' | 'down') => void;
  onReorderLayer: (sourceId: string, targetId: string) => void;
  onMergeDown: (id: string) => void;
  onMergeVisible: () => void;
  onFlattenAll: () => void;
  onRasterizeText: (id: string) => void;
}

const TEXT_FONTS = [
  'Inter, system-ui, sans-serif',
  'Georgia, serif',
  '"Courier New", monospace',
  'Impact, sans-serif',
  '"Trebuchet MS", sans-serif',
  '"Comic Sans MS", cursive',
];

const BG_SWATCHES = ['#FFFFFF', '#0D0F12', '#1F2937', '#F8F4EC', '#E0F2FE', '#FEE2E2'];

export function LayersPanel({
  layers,
  activeLayerId,
  thumbnails,
  onSelectLayer,
  onAddTypedLayer,
  onTriggerImageImport,
  onAddGroup,
  onDuplicateLayer,
  onDeleteLayer,
  onRenameLayer,
  onUpdateLayer,
  onMoveLayer,
  onReorderLayer,
  onMergeDown,
  onMergeVisible,
  onFlattenAll,
  onRasterizeText,
}: LayersPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [showNewMenu, setShowNewMenu] = useState(false);
  const newMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showNewMenu) return;
    const onOutside = (e: MouseEvent) => {
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) {
        setShowNewMenu(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [showNewMenu]);

  const activeLayer = layers.find((l) => l.id === activeLayerId);
  // Display top-most layer first in panel
  const displayOrder = [...layers].reverse();

  const collapsedGroupIds = new Set(
    layers.filter((l) => l.type === 'group' && l.collapsed).map((l) => l.id)
  );

  const visibleDrawableCount = layers.filter((l) => l.type !== 'group' && l.visible).length;

  const startRename = (layer: Layer) => {
    setEditingId(layer.id);
    setDraftName(layer.name);
  };

  const commitRename = () => {
    if (editingId && draftName.trim()) {
      onRenameLayer(editingId, draftName.trim());
    }
    setEditingId(null);
  };

  const getLayerTypeLabel = (layer: Layer): string => {
    if (layer.type === 'group') return 'Group';
    if (layer.type === 'text') return 'Text';
    if (layer.type === 'image') return 'Image';
    if (layer.type === 'background') return 'Background';
    return BLEND_MODE_OPTIONS.find((m) => m.value === layer.blendMode)?.label ?? 'Normal';
  };

  const isNonGroup = (layer?: Layer) => Boolean(layer && layer.type !== 'group');

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Layer Blend Mode + Clip + Alpha Lock + Opacity */}
      {activeLayer && (
        <div className="p-3 border-b border-[#272C4F] space-y-2.5">
          <div className="flex items-center gap-1.5">
            <select
              value={activeLayer.blendMode}
              onChange={(e) =>
                onUpdateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode })
              }
              aria-label="Layer blend mode"
              className="flex-1 min-w-0 px-2 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)]"
            >
              {BLEND_MODE_OPTIONS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            {isNonGroup(activeLayer) && (
              <>
                <button
                  type="button"
                  onClick={() => onUpdateLayer(activeLayer.id, { clipped: !activeLayer.clipped })}
                  title="Clipping Mask (clip to layer below)"
                  className={`px-2 py-1.5 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                    activeLayer.clipped
                      ? 'bg-[#2A2156] border-[var(--accent)] text-[#93C5FD]'
                      : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                  }`}
                >
                  Clip
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateLayer(activeLayer.id, { alphaLock: !activeLayer.alphaLock })
                  }
                  title="Alpha Lock (paint only on existing pixels)"
                  className={`p-1.5 rounded-md border transition-colors shrink-0 ${
                    activeLayer.alphaLock
                      ? 'bg-[#2A2414] border-[#EAB308] text-[#FACC15]'
                      : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                  }`}
                >
                  <LockKeyhole className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#A1AAB8]">Opacity</span>
              <span className="font-mono text-[#E2E8F0] tabular-nums">
                {Math.round(activeLayer.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(activeLayer.opacity * 100)}
              onChange={(e) =>
                onUpdateLayer(activeLayer.id, { opacity: Number(e.target.value) / 100 })
              }
              className="studio-slider"
            />
          </div>

          {/* Inline Text Layer Editor */}
          {activeLayer.type === 'text' && (
            <div className="pt-2 border-t border-[#272C4F] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#93C5FD] flex items-center gap-1">
                  <Type className="w-3 h-3" /> Text Layer
                </span>
                <button
                  type="button"
                  onClick={() => onRasterizeText(activeLayer.id)}
                  title="Convert to Paint Layer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#1A1D36] border border-[#3B4170] text-[10px] font-medium text-[#C6CDD8] hover:text-white hover:border-[var(--accent)]"
                >
                  <Wand2 className="w-2.5 h-2.5" />
                  Rasterize
                </button>
              </div>
              <textarea
                rows={2}
                value={activeLayer.textContent ?? ''}
                onChange={(e) =>
                  onUpdateLayer(activeLayer.id, { textContent: e.target.value })
                }
                placeholder="Type text..."
                className="w-full px-2 py-1.5 text-xs rounded-md bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none focus:border-[var(--accent)] resize-none"
              />
              <div className="flex items-center gap-1.5">
                <select
                  value={activeLayer.textFont ?? TEXT_FONTS[0]}
                  onChange={(e) =>
                    onUpdateLayer(activeLayer.id, { textFont: e.target.value })
                  }
                  className="flex-1 min-w-0 px-1.5 py-1 text-[11px] rounded bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] focus:outline-none"
                >
                  <option value={TEXT_FONTS[0]}>Sans</option>
                  <option value={TEXT_FONTS[1]}>Serif</option>
                  <option value={TEXT_FONTS[2]}>Mono</option>
                  <option value={TEXT_FONTS[3]}>Impact</option>
                  <option value={TEXT_FONTS[4]}>Trebuchet</option>
                  <option value={TEXT_FONTS[5]}>Script</option>
                </select>
                <input
                  type="number"
                  min={8}
                  max={480}
                  value={activeLayer.textSize ?? 64}
                  onChange={(e) =>
                    onUpdateLayer(activeLayer.id, {
                      textSize: Math.max(8, Math.min(480, Number(e.target.value) || 64)),
                    })
                  }
                  title="Font size"
                  className="w-14 px-1.5 py-1 text-[11px] font-mono rounded bg-[#0F1122] border border-[#272C4F] text-[#F4F5FF] text-right focus:outline-none"
                />
                <input
                  type="color"
                  value={activeLayer.textColor ?? '#111827'}
                  onChange={(e) =>
                    onUpdateLayer(activeLayer.id, { textColor: e.target.value })
                  }
                  title="Text color"
                  className="w-7 h-7 rounded bg-transparent border border-[#3B4170] cursor-pointer shrink-0"
                />
              </div>
              <div className="flex items-center gap-1">
                {(['left', 'center', 'right'] as const).map((align) => {
                  const Icon = align === 'left' ? AlignLeft : align === 'center' ? AlignCenter : AlignRight;
                  const activeAlign = (activeLayer.textAlign ?? 'center') === align;
                  return (
                    <button
                      key={align}
                      type="button"
                      onClick={() => onUpdateLayer(activeLayer.id, { textAlign: align })}
                      title={`Align ${align}`}
                      className={`flex-1 py-1 rounded flex items-center justify-center border transition-colors ${
                        activeAlign
                          ? 'bg-[#2A2156] border-[var(--accent)] text-[#93C5FD]'
                          : 'bg-[#0F1122] border-[#272C4F] text-[#A4A9CC] hover:text-white'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Inline Background Layer Color Editor */}
          {activeLayer.type === 'background' && (
            <div className="pt-2 border-t border-[#272C4F] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#A1AAB8] flex items-center gap-1">
                  <Square className="w-3 h-3" /> Background Color
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono text-[#CBD5E1] uppercase">
                    {activeLayer.bgColor ?? '#FFFFFF'}
                  </span>
                  <input
                    type="color"
                    value={activeLayer.bgColor ?? '#FFFFFF'}
                    onChange={(e) => onUpdateLayer(activeLayer.id, { bgColor: e.target.value })}
                    className="w-6 h-6 rounded border border-[#3B4170] bg-transparent cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {BG_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdateLayer(activeLayer.id, { bgColor: hex })}
                    title={hex}
                    className={`w-5 h-5 rounded border transition-transform hover:scale-110 ${
                      (activeLayer.bgColor ?? '#FFFFFF').toLowerCase() === hex.toLowerCase()
                        ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]'
                        : 'border-[#3C4454]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Action Strip */}
      <div className="px-2.5 py-2 border-b border-[#272C4F] flex items-center justify-between gap-1">
        <div className="flex items-center gap-0.5 relative" ref={newMenuRef}>
          <button
            type="button"
            onClick={() => onAddTypedLayer('layer')}
            title="New Paint Layer"
            className="p-1.5 rounded-md text-[#C6CDD8] hover:text-white hover:bg-[#232833] transition-colors"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setShowNewMenu((v) => !v)}
            title="New Layer Type (Paint, Image, Text, Background, Group)"
            className={`px-1 py-1.5 rounded-md transition-colors ${
              showNewMenu
                ? 'bg-[#2A2156] text-[#93C5FD]'
                : 'text-[#A4A9CC] hover:text-white hover:bg-[#232833]'
            }`}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {showNewMenu && (
            <div className="absolute left-0 top-full mt-1 w-44 rounded-lg bg-[#181C24] border border-[#3B4170] shadow-2xl py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  onAddTypedLayer('layer');
                  setShowNewMenu(false);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-[#E2E8F0] hover:bg-[#252B36] flex items-center gap-2"
              >
                <Layers className="w-3.5 h-3.5 text-[#60A5FA]" /> Paint Layer
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowNewMenu(false);
                  onTriggerImageImport();
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-[#E2E8F0] hover:bg-[#252B36] flex items-center gap-2"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#34D399]" /> Image Layer
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddTypedLayer('text');
                  setShowNewMenu(false);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-[#E2E8F0] hover:bg-[#252B36] flex items-center gap-2"
              >
                <Type className="w-3.5 h-3.5 text-[#A78BFA]" /> Text Layer
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddTypedLayer('background');
                  setShowNewMenu(false);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-[#E2E8F0] hover:bg-[#252B36] flex items-center gap-2"
              >
                <Square className="w-3.5 h-3.5 text-[#FBBF24]" /> Background Layer
              </button>
              <div className="my-1 border-t border-[#272C4F]" />
              <button
                type="button"
                onClick={() => {
                  onAddGroup();
                  setShowNewMenu(false);
                }}
                className="w-full px-2.5 py-1.5 text-left text-xs text-[#E2E8F0] hover:bg-[#252B36] flex items-center gap-2"
              >
                <FolderPlus className="w-3.5 h-3.5 text-[#94A3B8]" /> Layer Group
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onAddGroup}
            title="New Group"
            className="p-1.5 rounded-md text-[#C6CDD8] hover:text-white hover:bg-[#232833] transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onDuplicateLayer(activeLayer.id)}
            title="Duplicate Layer"
            className="p-1.5 rounded-md text-[#C6CDD8] hover:text-white hover:bg-[#232833] transition-colors"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onMergeDown(activeLayer.id)}
            title="Merge Down"
            className="p-1.5 rounded-md text-[#C6CDD8] hover:text-white hover:bg-[#232833] transition-colors"
          >
            <Merge className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => activeLayer && onMoveLayer(activeLayer.id, 'up')}
            title="Move layer up"
            className="p-1.5 rounded-md text-[#A4A9CC] hover:text-white hover:bg-[#232833]"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onMoveLayer(activeLayer.id, 'down')}
            title="Move layer down"
            className="p-1.5 rounded-md text-[#A4A9CC] hover:text-white hover:bg-[#232833]"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => activeLayer && onDeleteLayer(activeLayer.id)}
            title="Delete Layer"
            className="p-1.5 rounded-md text-[#A4A9CC] hover:text-[#F87171] hover:bg-[#2A2024] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Layer Stack */}
      <div className="flex-1 min-h-0 overflow-y-auto studio-scroll p-2 space-y-1">
        {displayOrder.map((layer) => {
          if (layer.parentId && collapsedGroupIds.has(layer.parentId)) return null;
          const active = layer.id === activeLayerId;
          const isChild = Boolean(layer.parentId);
          const isDropTarget = dragOverId === layer.id && dragId !== layer.id;

          return (
            <div
              key={layer.id}
              draggable
              onDragStart={(e) => {
                setDragId(layer.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', layer.id);
              }}
              onDragEnd={() => {
                setDragId(null);
                setDragOverId(null);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
                if (dragOverId !== layer.id) setDragOverId(layer.id);
              }}
              onDragLeave={() => {
                if (dragOverId === layer.id) setDragOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const srcId = dragId || e.dataTransfer.getData('text/plain');
                if (srcId && srcId !== layer.id) {
                  onReorderLayer(srcId, layer.id);
                }
                setDragId(null);
                setDragOverId(null);
              }}
              onClick={() => onSelectLayer(layer.id)}
              className={`group flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors border ${
                active
                  ? 'bg-[#2A2156] border-[var(--accent)]/60 text-[#F4F5FF]'
                  : 'bg-[#181C24] border-transparent text-[#C6CDD8] hover:bg-[#222646]'
              } ${
                isDropTarget
                  ? layer.type === 'group'
                    ? 'ring-2 ring-[#60A5FA]'
                    : 'border-t-2 border-t-[#60A5FA]'
                  : ''
              } ${isChild ? 'ml-4' : ''}`}
            >
              {/* Visibility */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateLayer(layer.id, { visible: !layer.visible });
                }}
                title={layer.visible ? 'Hide layer' : 'Show layer'}
                className="p-1 text-[#A4A9CC] hover:text-white shrink-0"
              >
                {layer.visible ? (
                  <Eye className="w-3.5 h-3.5" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 opacity-50" />
                )}
              </button>

              {layer.clipped && (
                <CornerDownRight className="w-3.5 h-3.5 text-[#60A5FA] shrink-0 -ml-1" />
              )}

              {/* Thumbnail or Group Toggle */}
              {layer.type === 'group' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateLayer(layer.id, { collapsed: !layer.collapsed });
                  }}
                  className="w-8 h-8 rounded bg-[#0F1122] border border-[#3B4170] flex items-center justify-center shrink-0 text-[#9CA3AF] hover:text-white"
                >
                  {layer.collapsed ? (
                    <ChevronRight className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              ) : (
                <div className="relative w-8 h-8 rounded overflow-hidden border border-[#3B4170] checkerboard-sm shrink-0 flex items-center justify-center">
                  {layer.type === 'background' ? (
                    <div
                      className="w-full h-full"
                      style={{ backgroundColor: layer.bgColor ?? '#FFFFFF' }}
                    />
                  ) : thumbnails[layer.id] ? (
                    <img
                      src={thumbnails[layer.id]}
                      alt={layer.name}
                      className="w-full h-full object-contain"
                    />
                  ) : layer.type === 'text' ? (
                    <Type className="w-4 h-4 text-[#A78BFA]" />
                  ) : layer.type === 'image' ? (
                    <ImageIcon className="w-4 h-4 text-[#34D399]" />
                  ) : null}

                  {/* Type badge */}
                  {layer.type === 'text' && (
                    <span className="absolute bottom-0 right-0 px-0.5 bg-[#0F1122]/90 text-[#C4B5FD] rounded-tl">
                      <Type className="w-2.5 h-2.5" />
                    </span>
                  )}
                  {layer.type === 'image' && (
                    <span className="absolute bottom-0 right-0 px-0.5 bg-[#0F1122]/90 text-[#34D399] rounded-tl">
                      <ImageIcon className="w-2.5 h-2.5" />
                    </span>
                  )}
                </div>
              )}

              {/* Name + Meta */}
              <div className="flex-1 min-w-0">
                {editingId === layer.id ? (
                  <input
                    autoFocus
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={commitRename}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitRename();
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full px-1.5 py-0.5 text-xs rounded bg-[#0A0B14] border border-[var(--accent)] text-white focus:outline-none"
                  />
                ) : (
                  <div
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      startRename(layer);
                    }}
                    className="text-xs font-medium truncate"
                    title="Double-click to rename"
                  >
                    {layer.name}
                  </div>
                )}
                <div className="text-[10px] text-[#6E7499] tabular-nums flex items-center gap-1 truncate">
                  <span>{getLayerTypeLabel(layer)}</span>
                  <span>·</span>
                  <span>{Math.round(layer.opacity * 100)}%</span>
                  {layer.alphaLock && (
                    <span className="text-[#FACC15] font-semibold" title="Alpha Lock ON">
                      · α
                    </span>
                  )}
                </div>
              </div>

              {/* Lock */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateLayer(layer.id, { locked: !layer.locked });
                }}
                title={layer.locked ? 'Unlock layer' : 'Lock layer'}
                className={`p-1 shrink-0 transition-opacity ${
                  layer.locked
                    ? 'text-[#EAB308] opacity-100'
                    : 'text-[#6E7499] opacity-0 group-hover:opacity-100 hover:text-white'
                }`}
              >
                {layer.locked ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className="p-2.5 border-t border-[#272C4F] grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onMergeVisible}
          disabled={visibleDrawableCount < 2}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#272C4F] text-[#C6CDD8] hover:text-white hover:bg-[#252B36] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Merge className="w-3 h-3" />
          Merge Visible
        </button>
        <button
          type="button"
          onClick={onFlattenAll}
          className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-md bg-[#1A1D36] border border-[#272C4F] text-[#C6CDD8] hover:text-white hover:bg-[#252B36] transition-colors"
        >
          <Layers className="w-3 h-3" />
          Flatten
        </button>
      </div>
    </div>
  );
}
