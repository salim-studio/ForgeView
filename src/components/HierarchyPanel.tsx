import { useState } from 'react';
import {
  Box,
  Camera,
  Copy,
  Eye,
  EyeOff,
  Plus,
  Search,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { EntityKind, PropKind, SceneEntity } from '../types/forge';

interface HierarchyPanelProps {
  entities: SceneEntity[];
  selectedId: string | null;
  activeCameraId: string;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onCreateCharacter?: () => void;
  onCreateProp?: (kind: PropKind) => void;
  onCreateLight?: () => void;
  onCreateCamera?: () => void;
}

const GROUPS: { kind: EntityKind; label: string }[] = [
  { kind: 'character', label: 'Characters' },
  { kind: 'prop', label: 'Objects' },
  { kind: 'light', label: 'Lights' },
  { kind: 'camera', label: 'Cameras' },
];

export function HierarchyPanel({
  entities,
  selectedId,
  activeCameraId,
  onSelect,
  onToggleVisible,
  onDuplicate,
  onDelete,
  onCreateCharacter,
  onCreateProp,
  onCreateLight,
  onCreateCamera,
}: HierarchyPanelProps) {
  const [query, setQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);

  const filtered = entities.filter((e) =>
    e.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const iconForKind = (kind: EntityKind) => {
    switch (kind) {
      case 'character':
        return <User className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />;
      case 'prop':
        return <Box className="w-3.5 h-3.5 text-[#475569] shrink-0" />;
      case 'light':
        return <Sun className="w-3.5 h-3.5 text-[#D97706] shrink-0" />;
      case 'camera':
        return <Camera className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />;
    }
  };

  return (
    <aside className="rounded-xl bg-white border border-[#E2E5EA] flex flex-col overflow-hidden h-full min-h-[420px]">
      <div className="px-3.5 py-3 border-b border-[#ECEEF2] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-[#111827]">Scene Hierarchy</h2>
          <div className="flex items-center gap-1.5 relative">
            <span className="text-[11px] font-code text-[#6B7280] tabular-nums">
              {entities.length}
            </span>
            {(onCreateCharacter || onCreateProp || onCreateLight || onCreateCamera) && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCreateOpen((v) => !v)}
                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-[10.5px] font-medium text-[#111827] cursor-pointer"
                  title="Create GameObject"
                >
                  <Plus className="w-3 h-3" />
                  <span>Create</span>
                </button>
                {createOpen && (
                  <div
                    onMouseLeave={() => setCreateOpen(false)}
                    className="absolute right-0 top-full mt-1 z-30 w-40 rounded-lg bg-white border border-[#D1D5DB] shadow-lg p-1 text-xs space-y-0.5"
                  >
                    {onCreateCharacter && (
                      <button type="button" onClick={() => { onCreateCharacter(); setCreateOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2563EB] hover:text-white cursor-pointer">+ Character</button>
                    )}
                    {onCreateProp && (
                      <>
                        <button type="button" onClick={() => { onCreateProp('crate'); setCreateOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2563EB] hover:text-white cursor-pointer">+ Cube / Crate</button>
                        <button type="button" onClick={() => { onCreateProp('platform'); setCreateOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2563EB] hover:text-white cursor-pointer">+ Platform</button>
                        <button type="button" onClick={() => { onCreateProp('coin'); setCreateOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2563EB] hover:text-white cursor-pointer">+ Collectible</button>
                      </>
                    )}
                    {onCreateLight && (
                      <button type="button" onClick={() => { onCreateLight(); setCreateOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2563EB] hover:text-white cursor-pointer">+ Light</button>
                    )}
                    {onCreateCamera && (
                      <button type="button" onClick={() => { onCreateCamera(); setCreateOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2563EB] hover:text-white cursor-pointer">+ Camera</button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter scene..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {GROUPS.map((group) => {
          const items = filtered.filter((e) => e.kind === group.kind);
          if (items.length === 0) return null;
          return (
            <div key={group.kind} className="space-y-1">
              <div className="px-2 text-[11px] font-medium text-[#6B7280] flex items-center justify-between">
                <span>{group.label}</span>
                <span className="tabular-nums">{items.length}</span>
              </div>
              {items.map((item) => {
                const selected = item.id === selectedId;
                const isActiveCam = item.kind === 'camera' && item.id === activeCameraId;
                return (
                  <div
                    key={item.id}
                    className={`group flex items-center justify-between gap-1 px-2 py-1.5 rounded-md cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#EFF6FF] text-[#111827] border border-[#BFDBFE]'
                        : 'border border-transparent text-[#374151] hover:bg-[#F4F5F7]'
                    }`}
                    onClick={() => onSelect(item.id)}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {iconForKind(item.kind)}
                      <span
                        className={`text-xs truncate ${
                          item.visible ? 'font-medium' : 'line-through text-[#9CA3AF]'
                        }`}
                      >
                        {item.name}
                      </span>
                      {isActiveCam && (
                        <span className="text-[10px] font-code text-[#0F766E] shrink-0">Active</span>
                      )}
                    </div>

                    <div
                      className="flex items-center gap-0.5 shrink-0 opacity-70 group-hover:opacity-100"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onToggleVisible(item.id)}
                        title={item.visible ? 'Hide' : 'Show'}
                        className="p-1 rounded hover:bg-black/5 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        {item.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDuplicate(item.id)}
                        title="Duplicate"
                        className="p-1 rounded hover:bg-black/5 text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        title="Delete"
                        className="p-1 rounded hover:bg-rose-50 text-[#6B7280] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
