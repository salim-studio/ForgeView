import { useState } from 'react';
import {
  Bot,
  Box,
  Camera,
  Car,
  Copy,
  Eye,
  EyeOff,
  Flag,
  Landmark,
  Search,
  Shield,
  Sun,
  Trash2,
  User,
} from 'lucide-react';
import { ArenaItem, ArenaItemKind } from '../types/arena';

interface ArenaHierarchyPanelProps {
  items: ArenaItem[];
  selectedId: string | null;
  activeCameraId: string;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

const GROUPS: { key: string; label: string; kinds: ArenaItemKind[] }[] = [
  { key: 'vehicles', label: 'Vehicles & Drones', kinds: ['car', 'rival_car', 'drone'] },
  {
    key: 'arena',
    label: 'Arena Structures',
    kinds: ['colosseum', 'gate', 'statue', 'floodlight', 'banners', 'hex_shield'],
  },
  { key: 'characters', label: 'Characters & Crowd', kinds: ['character', 'crowd'] },
  { key: 'props', label: 'Objects / Props', kinds: ['prop'] },
  { key: 'lights', label: 'Lights', kinds: ['light'] },
  { key: 'cameras', label: 'Cameras', kinds: ['camera'] },
];

export function ArenaHierarchyPanel({
  items,
  selectedId,
  activeCameraId,
  onSelect,
  onToggleVisible,
  onDuplicate,
  onDelete,
}: ArenaHierarchyPanelProps) {
  const [query, setQuery] = useState('');

  const filtered = items.filter((e) =>
    e.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const iconForKind = (kind: ArenaItemKind) => {
    switch (kind) {
      case 'car':
      case 'rival_car':
        return <Car className="w-3.5 h-3.5 text-[#EF4444] shrink-0" />;
      case 'drone':
      case 'crowd':
        return <Bot className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />;
      case 'colosseum':
      case 'gate':
      case 'statue':
        return <Landmark className="w-3.5 h-3.5 text-[#B45309] shrink-0" />;
      case 'banners':
        return <Flag className="w-3.5 h-3.5 text-[#9B1C24] shrink-0" />;
      case 'hex_shield':
        return <Shield className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />;
      case 'floodlight':
      case 'light':
        return <Sun className="w-3.5 h-3.5 text-[#D97706] shrink-0" />;
      case 'camera':
        return <Camera className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />;
      case 'character':
        return <User className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />;
      default:
        return <Box className="w-3.5 h-3.5 text-[#475569] shrink-0" />;
    }
  };

  return (
    <aside className="rounded-xl bg-white border border-[#E2E5EA] flex flex-col overflow-hidden h-full min-h-[420px]">
      <div className="px-3.5 py-3 border-b border-[#ECEEF2] space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-[#111827]">Arena Hierarchy</h2>
          <span className="text-[11px] font-code text-[#6B7280] tabular-nums">
            {items.length}
          </span>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter arena..."
            className="w-full pl-8 pr-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-3">
        {GROUPS.map((group) => {
          const groupItems = filtered.filter((e) => group.kinds.includes(e.kind));
          if (groupItems.length === 0) return null;
          return (
            <div key={group.key} className="space-y-1">
              <div className="px-2 text-[11px] font-medium text-[#6B7280] flex items-center justify-between">
                <span>{group.label}</span>
                <span className="tabular-nums">{groupItems.length}</span>
              </div>
              {groupItems.map((item) => {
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
                        title={item.visible ? 'Hide' : 'Show'}
                        onClick={() => onToggleVisible(item.id)}
                        className="p-1 rounded hover:bg-white text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        {item.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        title="Duplicate"
                        onClick={() => onDuplicate(item.id)}
                        className="p-1 rounded hover:bg-white text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => onDelete(item.id)}
                        className="p-1 rounded hover:bg-white text-[#6B7280] hover:text-[#DC2626] cursor-pointer"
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
