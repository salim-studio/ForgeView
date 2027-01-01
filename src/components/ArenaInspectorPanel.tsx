import { Camera, Copy, Crosshair, Plus, RotateCcw, Send, Trash2 } from 'lucide-react';
import { ARCHETYPE_CATALOG, PROP_CATALOG } from '../data/forgePresets';
import { ArenaItem, CrowdMood, SkyPreset } from '../types/arena';
import {
  CameraMode,
  CharacterArchetype,
  LightKind,
  MaterialAsset,
  PropKind,
  Vec3,
} from '../types/forge';
import { SKY_PRESETS } from '../three/arenaBuilder';

export interface FogVolumeSettings {
  enabled: boolean;
  color: string;
  density: number;
  heightOffset: number;
  heightFalloff: number;
  startDistance: number;
  maxDistance: number;
  sampleCount: number;
  scatteringG: number;
}

interface ArenaInspectorPanelProps {
  item: ArenaItem | null;
  materials: MaterialAsset[];
  skyPreset: SkyPreset;
  fog: FogVolumeSettings;
  onChangeSky: (preset: SkyPreset) => void;
  onChangeFog: (fog: FogVolumeSettings) => void;
  onUpdateItem: (id: string, patch: Partial<ArenaItem>) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onFocus: () => void;
  onUseCamera: (id: string) => void;
  onCreateMaterialForItem: (itemId: string) => void;
  onUpdateMaterial: (matId: string, patch: Partial<MaterialAsset>) => void;
  onSendToEditor?: (item: ArenaItem) => void;
  onResetArena: () => void;
}

function Vec3Editor({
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
  const axes = ['X', 'Y', 'Z'] as const;
  return (
    <div className="space-y-1">
      <span className="text-[11px] font-medium text-[#5B6472]">{label}</span>
      <div className="grid grid-cols-3 gap-1.5">
        {axes.map((axis, i) => (
          <label key={axis} className="relative flex items-center">
            <span className="absolute left-2 text-[10px] font-code font-semibold text-[#6B7280] pointer-events-none">
              {axis}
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
              className="w-full pl-5 pr-1.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-code tabular-nums text-[#111827] focus:outline-none focus:border-[#2563EB]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}

const SUPPORTS_MATERIAL: ArenaItem['kind'][] = [
  'colosseum',
  'gate',
  'statue',
  'car',
  'rival_car',
  'drone',
  'floodlight',
  'banners',
  'crowd',
  'prop',
  'character',
];

export function ArenaInspectorPanel({
  item,
  materials,
  skyPreset,
  fog,
  onChangeSky,
  onChangeFog,
  onUpdateItem,
  onDuplicate,
  onDelete,
  onFocus,
  onUseCamera,
  onCreateMaterialForItem,
  onUpdateMaterial,
  onSendToEditor,
  onResetArena,
}: ArenaInspectorPanelProps) {
  if (!item) {
    return (
      <aside className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4 h-full overflow-y-auto">
        <div>
          <h2 className="text-xs font-semibold text-[#111827]">Arena Settings</h2>
          <p className="text-[11px] text-[#6B7280] mt-0.5">
            Click any object, car, gate, tower, light, or camera to move, edit, assign a material, or delete it.
          </p>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-[#5B6472]">Skybox Preset</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(SKY_PRESETS) as SkyPreset[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => onChangeSky(k)}
                className={`px-2 py-1.5 rounded-md text-[11px] font-medium border cursor-pointer ${
                  skyPreset === k
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] font-semibold'
                    : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
                }`}
              >
                {SKY_PRESETS[k].label.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-[#ECEEF2] pt-3 space-y-2.5">
          <label className="flex items-center justify-between text-xs font-semibold text-[#111827] cursor-pointer">
            <span>Volumetric Fog Volume</span>
            <input
              type="checkbox"
              checked={fog.enabled}
              onChange={(e) => onChangeFog({ ...fog, enabled: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#5B6472]">Fog Color</span>
            <input
              type="color"
              value={fog.color}
              onChange={(e) => onChangeFog({ ...fog, color: e.target.value })}
              className="w-10 h-6 rounded border border-[#E2E5EA] cursor-pointer"
            />
          </div>
          <label className="space-y-1 block">
            <div className="flex justify-between text-[11px] text-[#5B6472]">
              <span>Density</span>
              <span className="font-code tabular-nums">{fog.density.toFixed(3)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.04}
              step={0.001}
              value={fog.density}
              onChange={(e) => onChangeFog({ ...fog, density: Number(e.target.value) })}
              className="w-full accent-[#2563EB]"
            />
          </label>
        </div>

        <div className="border-t border-[#ECEEF2] pt-3">
          <button
            type="button"
            onClick={onResetArena}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Arena Defaults</span>
          </button>
        </div>
      </aside>
    );
  }

  const assignedMat = item.materialId
    ? materials.find((m) => m.id === item.materialId) ?? null
    : null;
  const canUseMaterial = SUPPORTS_MATERIAL.includes(item.kind);

  return (
    <aside className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4 h-full overflow-y-auto">
      {/* Header + Actions */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-code uppercase tracking-wide text-[#2563EB] font-semibold">
            {item.kind.replace('_', ' ')}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              title="Focus (F)"
              onClick={onFocus}
              className="p-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[#374151] cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Duplicate"
              onClick={() => onDuplicate(item.id)}
              className="p-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[#374151] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              title="Delete (Del)"
              onClick={() => onDelete(item.id)}
              className="p-1.5 rounded-md bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <input
          type="text"
          value={item.name}
          onChange={(e) => onUpdateItem(item.id, { name: e.target.value })}
          className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] focus:outline-none focus:border-[#2563EB]"
        />

        <label className="flex items-center justify-between text-xs text-[#374151] cursor-pointer">
          <span>Visible</span>
          <input
            type="checkbox"
            checked={item.visible}
            onChange={(e) => onUpdateItem(item.id, { visible: e.target.checked })}
            className="accent-[#2563EB]"
          />
        </label>

        {onSendToEditor && (
          <button
            type="button"
            onClick={() => onSendToEditor(item)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] text-[#1D4ED8] text-[11px] font-medium cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send to Main Editor</span>
          </button>
        )}
      </div>

      {/* Transform */}
      <div className="border-t border-[#ECEEF2] pt-3 space-y-2.5">
        <Vec3Editor
          label="Position"
          value={item.transform.position}
          step={0.5}
          onChange={(position) =>
            onUpdateItem(item.id, { transform: { ...item.transform, position } })
          }
        />
        <Vec3Editor
          label="Rotation (deg)"
          value={item.transform.rotation}
          step={5}
          onChange={(rotation) =>
            onUpdateItem(item.id, { transform: { ...item.transform, rotation } })
          }
        />
        <Vec3Editor
          label="Scale"
          value={item.transform.scale}
          step={0.1}
          onChange={(scale) =>
            onUpdateItem(item.id, { transform: { ...item.transform, scale } })
          }
        />
      </div>

      {/* Material Picker & Inline PBR Material Editor */}
      {canUseMaterial && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#111827]">Material</span>
            <button
              type="button"
              onClick={() => onCreateMaterialForItem(item.id)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-[10px] font-semibold cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>New Mat</span>
            </button>
          </div>

          <select
            value={item.materialId || ''}
            onChange={(e) =>
              onUpdateItem(item.id, {
                materialId: e.target.value || undefined,
              })
            }
            className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs text-[#111827] cursor-pointer"
          >
            <option value="">Default (Arena Finish)</option>
            {materials.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>

          {assignedMat && (
            <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E5EA] p-2.5 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#5B6472]">Base Color</span>
                  <input
                    type="color"
                    value={assignedMat.baseColor}
                    onChange={(e) =>
                      onUpdateMaterial(assignedMat.id, { baseColor: e.target.value })
                    }
                    className="w-full h-7 rounded border border-[#E2E5EA] cursor-pointer bg-white"
                  />
                </label>
                <label className="space-y-0.5">
                  <span className="text-[10px] text-[#5B6472]">Emissive</span>
                  <input
                    type="color"
                    value={assignedMat.emissive}
                    onChange={(e) =>
                      onUpdateMaterial(assignedMat.id, { emissive: e.target.value })
                    }
                    className="w-full h-7 rounded border border-[#E2E5EA] cursor-pointer bg-white"
                  />
                </label>
              </div>

              {(
                [
                  ['roughness', 'Roughness', 0, 1, 0.02],
                  ['metalness', 'Metalness', 0, 1, 0.02],
                  ['clearcoat', 'Clearcoat', 0, 1, 0.02],
                  ['emissiveIntensity', 'Glow', 0, 2, 0.05],
                  ['opacity', 'Opacity', 0.1, 1, 0.05],
                ] as const
              ).map(([key, lbl, min, max, step]) => (
                <label key={key} className="block space-y-0.5">
                  <div className="flex justify-between text-[10px] text-[#5B6472]">
                    <span>{lbl}</span>
                    <span className="font-code tabular-nums">
                      {assignedMat[key].toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={assignedMat[key]}
                    onChange={(e) =>
                      onUpdateMaterial(assignedMat.id, { [key]: Number(e.target.value) })
                    }
                    className="w-full accent-[#2563EB]"
                  />
                </label>
              ))}

              <label className="flex items-center justify-between text-[11px] text-[#374151] cursor-pointer">
                <span>Wireframe</span>
                <input
                  type="checkbox"
                  checked={assignedMat.wireframe}
                  onChange={(e) =>
                    onUpdateMaterial(assignedMat.id, { wireframe: e.target.checked })
                  }
                  className="accent-[#2563EB]"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {/* Kind-Specific Properties */}
      {(item.kind === 'car' || item.kind === 'rival_car') && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-2 text-xs">
          <label className="flex items-center justify-between cursor-pointer">
            <span>Roof Turret Gun</span>
            <input
              type="checkbox"
              checked={Boolean(item.hasTurret)}
              onChange={(e) => onUpdateItem(item.id, { hasTurret: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Driveable Player Car</span>
            <input
              type="checkbox"
              checked={Boolean(item.isPlayer)}
              onChange={(e) => onUpdateItem(item.id, { isPlayer: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>AI Patrol (in Play Mode)</span>
            <input
              type="checkbox"
              checked={Boolean(item.aiActive)}
              onChange={(e) => onUpdateItem(item.id, { aiActive: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-[#5B6472]">Taillight / Accent</span>
            <input
              type="color"
              value={item.accentColor || '#EF4444'}
              onChange={(e) => onUpdateItem(item.id, { accentColor: e.target.value })}
              className="w-8 h-6 rounded border border-[#E2E5EA] cursor-pointer"
            />
          </label>
        </div>
      )}

      {item.kind === 'drone' && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-2 text-xs">
          <label className="flex items-center justify-between cursor-pointer">
            <span>AI Hover Patrol</span>
            <input
              type="checkbox"
              checked={item.aiActive ?? true}
              onChange={(e) => onUpdateItem(item.id, { aiActive: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between">
            <span className="text-[#5B6472]">Sensor Glow</span>
            <input
              type="color"
              value={item.accentColor || '#38BDF8'}
              onChange={(e) => onUpdateItem(item.id, { accentColor: e.target.value })}
              className="w-8 h-6 rounded border border-[#E2E5EA] cursor-pointer"
            />
          </label>
        </div>
      )}

      {item.kind === 'gate' && (
        <div className="border-t border-[#ECEEF2] pt-3">
          <label className="flex items-center justify-between text-xs cursor-pointer">
            <span>Gate Open</span>
            <input
              type="checkbox"
              checked={Boolean(item.gateOpen)}
              onChange={(e) => onUpdateItem(item.id, { gateOpen: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
        </div>
      )}

      {item.kind === 'crowd' && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-1.5">
          <span className="text-[11px] font-medium text-[#5B6472]">Audience Mood</span>
          <div className="grid grid-cols-4 gap-1">
            {(['idle', 'cheering', 'hyped', 'booing'] as CrowdMood[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onUpdateItem(item.id, { crowdMood: m })}
                className={`py-1 rounded text-[10px] capitalize border cursor-pointer ${
                  (item.crowdMood || 'cheering') === m
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] font-semibold'
                    : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
      )}

      {item.kind === 'hex_shield' && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-2 text-xs">
          <label className="flex items-center justify-between">
            <span className="text-[#5B6472]">Shield Color</span>
            <input
              type="color"
              value={item.accentColor || '#38BDF8'}
              onChange={(e) => onUpdateItem(item.id, { accentColor: e.target.value })}
              className="w-8 h-6 rounded border border-[#E2E5EA] cursor-pointer"
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-[11px] text-[#5B6472]">
              <span>Shield Opacity</span>
              <span className="font-code tabular-nums">
                {(item.shieldOpacity ?? 0.38).toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.95}
              step={0.02}
              value={item.shieldOpacity ?? 0.38}
              onChange={(e) =>
                onUpdateItem(item.id, { shieldOpacity: Number(e.target.value) })
              }
              className="w-full accent-[#2563EB]"
            />
          </label>
        </div>
      )}

      {item.kind === 'prop' && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-1">
          <span className="text-[11px] font-medium text-[#5B6472]">Object Type</span>
          <select
            value={item.propKind || 'crate'}
            onChange={(e) =>
              onUpdateItem(item.id, { propKind: e.target.value as PropKind })
            }
            className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs cursor-pointer"
          >
            {PROP_CATALOG.map((p) => (
              <option key={p.kind} value={p.kind}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {item.kind === 'character' && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-2">
          <label className="space-y-1 block">
            <span className="text-[11px] font-medium text-[#5B6472]">Archetype</span>
            <select
              value={item.archetype || 'robot'}
              onChange={(e) =>
                onUpdateItem(item.id, { archetype: e.target.value as CharacterArchetype })
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs cursor-pointer"
            >
              {ARCHETYPE_CATALOG.map((a) => (
                <option key={a.kind} value={a.kind}>
                  {a.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center justify-between text-xs">
            <span className="text-[#5B6472]">Accent Color</span>
            <input
              type="color"
              value={item.accentColor || '#1E293B'}
              onChange={(e) => onUpdateItem(item.id, { accentColor: e.target.value })}
              className="w-8 h-6 rounded border border-[#E2E5EA] cursor-pointer"
            />
          </label>
        </div>
      )}

      {item.kind === 'light' && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-2 text-xs">
          <label className="flex items-center justify-between cursor-pointer">
            <span>Enabled</span>
            <input
              type="checkbox"
              checked={item.lightEnabled ?? true}
              onChange={(e) => onUpdateItem(item.id, { lightEnabled: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
          <label className="space-y-1 block">
            <span className="text-[11px] text-[#5B6472]">Light Type</span>
            <select
              value={item.lightKind || 'point'}
              onChange={(e) =>
                onUpdateItem(item.id, { lightKind: e.target.value as LightKind })
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs cursor-pointer"
            >
              <option value="point">Point Light</option>
              <option value="directional">Directional Light</option>
              <option value="spot">Spot Light</option>
            </select>
          </label>
          <label className="flex items-center justify-between">
            <span className="text-[#5B6472]">Color</span>
            <input
              type="color"
              value={item.lightColor || '#FDE68A'}
              onChange={(e) => onUpdateItem(item.id, { lightColor: e.target.value })}
              className="w-8 h-6 rounded border border-[#E2E5EA] cursor-pointer"
            />
          </label>
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#5B6472]">
              <span>Intensity</span>
              <span className="font-code tabular-nums">
                {(item.lightIntensity ?? 18).toFixed(1)}
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={60}
              step={0.5}
              value={item.lightIntensity ?? 18}
              onChange={(e) =>
                onUpdateItem(item.id, { lightIntensity: Number(e.target.value) })
              }
              className="w-full accent-[#2563EB]"
            />
          </label>
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#5B6472]">
              <span>Distance</span>
              <span className="font-code tabular-nums">{item.lightDistance ?? 20}</span>
            </div>
            <input
              type="range"
              min={4}
              max={80}
              step={1}
              value={item.lightDistance ?? 20}
              onChange={(e) =>
                onUpdateItem(item.id, { lightDistance: Number(e.target.value) })
              }
              className="w-full accent-[#2563EB]"
            />
          </label>
          <label className="flex items-center justify-between cursor-pointer">
            <span>Cast Shadows</span>
            <input
              type="checkbox"
              checked={Boolean(item.castShadow)}
              onChange={(e) => onUpdateItem(item.id, { castShadow: e.target.checked })}
              className="accent-[#2563EB]"
            />
          </label>
        </div>
      )}

      {item.kind === 'camera' && (
        <div className="border-t border-[#ECEEF2] pt-3 space-y-2.5 text-xs">
          <label className="space-y-1 block">
            <span className="text-[11px] text-[#5B6472]">Camera Mode</span>
            <select
              value={item.cameraMode || 'perspective'}
              onChange={(e) =>
                onUpdateItem(item.id, { cameraMode: e.target.value as CameraMode })
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs cursor-pointer"
            >
              <option value="perspective">Perspective</option>
              <option value="follow">Follow Car</option>
              <option value="overview">Overview</option>
            </select>
          </label>
          <label className="block space-y-0.5">
            <div className="flex justify-between text-[11px] text-[#5B6472]">
              <span>Field of View (FOV)</span>
              <span className="font-code tabular-nums">{item.fov ?? 50}°</span>
            </div>
            <input
              type="range"
              min={24}
              max={90}
              step={1}
              value={item.fov ?? 50}
              onChange={(e) => onUpdateItem(item.id, { fov: Number(e.target.value) })}
              className="w-full accent-[#2563EB]"
            />
          </label>
          <button
            type="button"
            onClick={() => onUseCamera(item.id)}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0F766E] hover:bg-[#115E59] text-white text-xs font-medium cursor-pointer"
          >
            <Camera className="w-3.5 h-3.5" />
            <span>Switch to This Camera</span>
          </button>
        </div>
      )}
    </aside>
  );
}
