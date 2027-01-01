import { useState } from 'react';
import {
  Box,
  Camera,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  Maximize2,
  Move,
  Plus,
  RotateCw,
  Send,
  Sun,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { ARCHETYPE_CATALOG, makeUid, PROP_CATALOG } from '../data/forgePresets';
import {
  CameraMode,
  CharacterArchetype,
  GizmoMode,
  LightKind,
  MaterialAsset,
  PropKind,
  Vec3,
} from '../types/forge';
import { OverlayObject } from '../types/sceneOverlay';

interface SceneOverlayPanelProps {
  title: string;
  items: OverlayObject[];
  selectedId: string | null;
  gizmoMode: GizmoMode;
  materials: MaterialAsset[];
  onGizmoModeChange: (mode: GizmoMode) => void;
  onSelect: (id: string | null) => void;
  onAdd: (item: OverlayObject) => void;
  onUpdate: (id: string, patch: Partial<OverlayObject>) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onFocus: (id: string) => void;
  onUseCamera: (item: OverlayObject) => void;
  onCreateMaterial: (itemId: string) => void;
  onUpdateMaterial: (matId: string, patch: Partial<MaterialAsset>) => void;
  onSendToEditor?: (item: OverlayObject) => void;
}

function Vec3Row({
  label,
  value,
  step = 0.25,
  onChange,
}: {
  label: string;
  value: Vec3;
  step?: number;
  onChange: (next: Vec3) => void;
}) {
  return (
    <div className="space-y-1">
      <span className="text-[10px] font-medium text-[#5B6472]">{label}</span>
      <div className="grid grid-cols-3 gap-1">
        {(['X', 'Y', 'Z'] as const).map((ax, i) => (
          <label key={ax} className="relative flex items-center">
            <span className="absolute left-1.5 text-[9px] font-code font-semibold text-[#6B7280] pointer-events-none">
              {ax}
            </span>
            <input
              type="number"
              step={step}
              value={value[i]}
              onChange={(e) => {
                const next: Vec3 = [...value] as Vec3;
                next[i] = Number(e.target.value);
                if (!Number.isFinite(next[i])) next[i] = 0;
                onChange(next);
              }}
              className="w-full pl-4 pr-1 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-[11px] font-code tabular-nums text-[#111827]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

export function SceneOverlayPanel({
  title,
  items,
  selectedId,
  gizmoMode,
  materials,
  onGizmoModeChange,
  onSelect,
  onAdd,
  onUpdate,
  onDuplicate,
  onDelete,
  onFocus,
  onUseCamera,
  onCreateMaterial,
  onUpdateMaterial,
  onSendToEditor,
}: SceneOverlayPanelProps) {
  const [propMenu, setPropMenu] = useState(false);

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const assignedMat = selected?.materialId
    ? materials.find((m) => m.id === selected.materialId) ?? null
    : null;

  const spawnProp = (propKind: PropKind) => {
    const count = items.filter((i) => i.kind === 'prop').length + 1;
    const label = PROP_CATALOG.find((p) => p.kind === propKind)?.label || propKind;
    onAdd({
      id: makeUid('ov'),
      name: `${label} ${count}`,
      kind: 'prop',
      visible: true,
      propKind,
      materialId: materials[1]?.id || materials[0]?.id,
      transform: {
        position: [((count % 4) - 1.5) * 2.2, propKind === 'coin' ? 0.9 : 0, 1.5],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    });
    setPropMenu(false);
  };

  const spawnCharacter = () => {
    const count = items.filter((i) => i.kind === 'character').length + 1;
    onAdd({
      id: makeUid('ov'),
      name: `Added ${count % 2 === 0 ? 'Knight' : 'Bot'} ${count}`,
      kind: 'character',
      visible: true,
      archetype: count % 2 === 0 ? 'knight' : 'robot',
      materialId: materials[0]?.id,
      accentColor: '#1E293B',
      transform: {
        position: [((count % 4) - 1.5) * 2.0, 0, 2.2],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    });
  };

  const spawnLight = () => {
    const count = items.filter((i) => i.kind === 'light').length + 1;
    onAdd({
      id: makeUid('ov'),
      name: `Scene Light ${count}`,
      kind: 'light',
      visible: true,
      lightKind: 'point',
      lightColor: '#FDE68A',
      lightIntensity: 24,
      lightDistance: 22,
      lightEnabled: true,
      castShadow: false,
      transform: {
        position: [((count % 3) - 1) * 3.0, 4.5, 1.0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    });
  };

  const spawnCamera = () => {
    const count = items.filter((i) => i.kind === 'camera').length + 1;
    onAdd({
      id: makeUid('ov'),
      name: `Custom Camera ${count}`,
      kind: 'camera',
      visible: true,
      cameraMode: 'perspective',
      fov: 48,
      transform: {
        position: [-8 + count * 1.4, 5.2, 8.5],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
    });
  };

  return (
    <div className="rounded-xl bg-white border border-[#E2E5EA] p-3.5 space-y-3">
      {/* Toolbar Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold text-[#111827]">{title}</h3>
          <span className="text-[10px] font-code text-[#6B7280] tabular-nums">
            {items.length} added
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-[#F0F2F5]">
            {(
              [
                ['translate', Move],
                ['rotate', RotateCw],
                ['scale', Maximize2],
              ] as const
            ).map(([m, Icon]) => (
              <button
                key={m}
                type="button"
                title={m}
                onClick={() => onGizmoModeChange(m)}
                className={`p-1.5 rounded cursor-pointer ${
                  gizmoMode === m
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={spawnCharacter}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>+ Character</span>
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setPropMenu((v) => !v)}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer"
            >
              <Box className="w-3.5 h-3.5 text-[#475569]" />
              <span>+ Object</span>
            </button>
            {propMenu && (
              <div
                onMouseLeave={() => setPropMenu(false)}
                className="absolute right-0 bottom-full mb-1 z-40 w-40 rounded-lg bg-white border border-[#D8DCE3] shadow-lg p-1 grid grid-cols-1 max-h-60 overflow-y-auto"
              >
                {PROP_CATALOG.map((p) => (
                  <button
                    key={p.kind}
                    type="button"
                    onClick={() => spawnProp(p.kind)}
                    className="text-left px-2.5 py-1.5 rounded text-xs text-[#111827] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={spawnLight}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer"
          >
            <Sun className="w-3.5 h-3.5 text-[#D97706]" />
            <span>+ Light</span>
          </button>

          <button
            type="button"
            onClick={spawnCamera}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>+ Camera</span>
          </button>
        </div>
      </div>

      {/* Item List Chips */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => {
            const active = item.id === selectedId;
            return (
              <div
                key={item.id}
                onClick={() => onSelect(item.id)}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] font-semibold'
                    : 'bg-[#F8FAFC] border-[#E2E5EA] text-[#374151] hover:bg-[#F0F2F5]'
                }`}
              >
                <span className={item.visible ? '' : 'line-through opacity-50'}>
                  {item.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdate(item.id, { visible: !item.visible });
                  }}
                  className="text-[#6B7280] hover:text-[#111827] cursor-pointer"
                >
                  {item.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item.id);
                  }}
                  className="text-[#6B7280] hover:text-[#DC2626] cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Selected Item Editor */}
      {selected && (
        <div className="border-t border-[#ECEEF2] pt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Column 1: Identity & Transforms */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={selected.name}
                onChange={(e) => onUpdate(selected.id, { name: e.target.value })}
                className="flex-1 min-w-0 px-2 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827]"
              />
              <button
                type="button"
                title="Focus"
                onClick={() => onFocus(selected.id)}
                className="p-1.5 rounded bg-[#F4F5F7] hover:bg-[#E7EAEE] cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Duplicate"
                onClick={() => onDuplicate(selected.id)}
                className="p-1.5 rounded bg-[#F4F5F7] hover:bg-[#E7EAEE] cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                title="Delete"
                onClick={() => onDelete(selected.id)}
                className="p-1.5 rounded bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <Vec3Row
              label="Position"
              value={selected.transform.position}
              step={0.5}
              onChange={(position) =>
                onUpdate(selected.id, { transform: { ...selected.transform, position } })
              }
            />
            <Vec3Row
              label="Rotation (deg)"
              value={selected.transform.rotation}
              step={5}
              onChange={(rotation) =>
                onUpdate(selected.id, { transform: { ...selected.transform, rotation } })
              }
            />
            <Vec3Row
              label="Scale"
              value={selected.transform.scale}
              step={0.1}
              onChange={(scale) =>
                onUpdate(selected.id, { transform: { ...selected.transform, scale } })
              }
            />
          </div>

          {/* Column 2: Type Properties */}
          <div className="space-y-2">
            {selected.kind === 'prop' && (
              <label className="space-y-1 block">
                <span className="text-[10px] font-medium text-[#5B6472]">Object Kind</span>
                <select
                  value={selected.propKind || 'crate'}
                  onChange={(e) =>
                    onUpdate(selected.id, { propKind: e.target.value as PropKind })
                  }
                  className="w-full px-2 py-1.5 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-xs cursor-pointer"
                >
                  {PROP_CATALOG.map((p) => (
                    <option key={p.kind} value={p.kind}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {selected.kind === 'character' && (
              <label className="space-y-1 block">
                <span className="text-[10px] font-medium text-[#5B6472]">Archetype</span>
                <select
                  value={selected.archetype || 'robot'}
                  onChange={(e) =>
                    onUpdate(selected.id, {
                      archetype: e.target.value as CharacterArchetype,
                    })
                  }
                  className="w-full px-2 py-1.5 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-xs cursor-pointer"
                >
                  {ARCHETYPE_CATALOG.map((a) => (
                    <option key={a.kind} value={a.kind}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {selected.kind === 'light' && (
              <>
                <label className="flex items-center justify-between text-xs cursor-pointer">
                  <span>Light Enabled</span>
                  <input
                    type="checkbox"
                    checked={selected.lightEnabled ?? true}
                    onChange={(e) =>
                      onUpdate(selected.id, { lightEnabled: e.target.checked })
                    }
                    className="accent-[#2563EB]"
                  />
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selected.lightKind || 'point'}
                    onChange={(e) =>
                      onUpdate(selected.id, { lightKind: e.target.value as LightKind })
                    }
                    className="px-2 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                  >
                    <option value="point">Point</option>
                    <option value="directional">Directional</option>
                    <option value="spot">Spot</option>
                  </select>
                  <input
                    type="color"
                    value={selected.lightColor || '#FDE68A'}
                    onChange={(e) =>
                      onUpdate(selected.id, { lightColor: e.target.value })
                    }
                    className="w-full h-7 rounded border border-[#E2E5EA] cursor-pointer"
                  />
                </div>
                <label className="block">
                  <div className="flex justify-between text-[10px] text-[#5B6472]">
                    <span>Intensity</span>
                    <span className="font-code tabular-nums">
                      {selected.lightIntensity ?? 22}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={60}
                    step={0.5}
                    value={selected.lightIntensity ?? 22}
                    onChange={(e) =>
                      onUpdate(selected.id, { lightIntensity: Number(e.target.value) })
                    }
                    className="w-full accent-[#2563EB]"
                  />
                </label>
              </>
            )}

            {selected.kind === 'camera' && (
              <>
                <select
                  value={selected.cameraMode || 'perspective'}
                  onChange={(e) =>
                    onUpdate(selected.id, { cameraMode: e.target.value as CameraMode })
                  }
                  className="w-full px-2 py-1.5 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                >
                  <option value="perspective">Perspective</option>
                  <option value="follow">Follow</option>
                  <option value="overview">Overview</option>
                </select>
                <label className="block">
                  <div className="flex justify-between text-[10px] text-[#5B6472]">
                    <span>FOV</span>
                    <span className="font-code tabular-nums">{selected.fov ?? 48}°</span>
                  </div>
                  <input
                    type="range"
                    min={24}
                    max={90}
                    step={1}
                    value={selected.fov ?? 48}
                    onChange={(e) =>
                      onUpdate(selected.id, { fov: Number(e.target.value) })
                    }
                    className="w-full accent-[#2563EB]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onUseCamera(selected)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Use This Camera</span>
                </button>
              </>
            )}

            {onSendToEditor && (
              <button
                type="button"
                onClick={() => onSendToEditor(selected)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-medium cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send to Main Editor</span>
              </button>
            )}
          </div>

          {/* Column 3: Shared PBR Material Library */}
          {(selected.kind === 'prop' || selected.kind === 'character') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-[#111827]">Material</span>
                <button
                  type="button"
                  onClick={() => onCreateMaterial(selected.id)}
                  className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-[#EFF6FF] text-[#1D4ED8] text-[10px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>New Mat</span>
                </button>
              </div>
              <select
                value={selected.materialId || ''}
                onChange={(e) =>
                  onUpdate(selected.id, { materialId: e.target.value || undefined })
                }
                className="w-full px-2 py-1.5 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-xs cursor-pointer"
              >
                <option value="">Default</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
              {assignedMat && (
                <div className="space-y-1.5 rounded bg-[#F8FAFC] border border-[#E2E5EA] p-2">
                  <div className="grid grid-cols-2 gap-1.5">
                    <input
                      type="color"
                      value={assignedMat.baseColor}
                      onChange={(e) =>
                        onUpdateMaterial(assignedMat.id, { baseColor: e.target.value })
                      }
                      className="w-full h-6 rounded border border-[#E2E5EA] cursor-pointer"
                    />
                    <input
                      type="color"
                      value={assignedMat.emissive}
                      onChange={(e) =>
                        onUpdateMaterial(assignedMat.id, { emissive: e.target.value })
                      }
                      className="w-full h-6 rounded border border-[#E2E5EA] cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-[#5B6472]">
                    <label>
                      Rough {assignedMat.roughness.toFixed(1)}
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={assignedMat.roughness}
                        onChange={(e) =>
                          onUpdateMaterial(assignedMat.id, { roughness: Number(e.target.value) })
                        }
                        className="w-full accent-[#2563EB]"
                      />
                    </label>
                    <label>
                      Metal {assignedMat.metalness.toFixed(1)}
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={assignedMat.metalness}
                        onChange={(e) =>
                          onUpdateMaterial(assignedMat.id, { metalness: Number(e.target.value) })
                        }
                        className="w-full accent-[#2563EB]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
