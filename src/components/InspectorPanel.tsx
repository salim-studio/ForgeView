import { Camera, Copy, Crosshair, GitBranch, Lock, Palette, RotateCcw, Trash2, Unlock } from 'lucide-react';
import { ARCHETYPE_CATALOG, PROP_CATALOG } from '../data/forgePresets';
import { cloneMecanimConfig, DEFAULT_MECANIM_CONFIG } from '../data/mecanimDefaults';
import {
  CameraMode,
  CharacterArchetype,
  CharacterRole,
  ForgeProject,
  LightKind,
  MaterialAsset,
  PropKind,
  SceneEntity,
  UnityNormalPreset,
  UnityRenderingMode,
  UnityTexturePreset,
  Vec3,
} from '../types/forge';

interface InspectorPanelProps {
  project: ForgeProject;
  entity: SceneEntity | null;
  locked?: boolean;
  onToggleLock?: () => void;
  onOpenMecanim?: () => void;
  onOpenMaterials?: (materialId?: string) => void;
  onUpdateEntity: (id: string, patch: Partial<SceneEntity>) => void;
  onUpdateProject: (patch: Partial<ForgeProject>) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onFocus: () => void;
  onSetActiveCamera: (cameraId: string) => void;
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

function InlineMaterialFoldout({
  material,
  onPatchMaterial,
  onOpenMaterials,
}: {
  material?: MaterialAsset;
  onPatchMaterial: (patch: Partial<MaterialAsset>) => void;
  onOpenMaterials?: (materialId?: string) => void;
}) {
  if (!material) return null;
  const smoothness = Math.round((1 - material.roughness) * 100);
  return (
    <div className="pt-3 mt-2 border-t border-[#ECEEF2] space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-4 h-4 rounded-full border border-[#D1D5DB] shrink-0 shadow-inner"
            style={{ backgroundColor: material.baseColor }}
          />
          <span className="text-xs font-semibold text-[#111827] truncate">{material.name}</span>
        </div>
        <span className="text-[10px] font-code px-1.5 py-0.5 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-[#5B6472] shrink-0">
          {material.shader ?? 'Standard'}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[10.5px] text-[#5B6472]">Rendering Mode</span>
          <select
            value={material.renderingMode ?? 'Opaque'}
            onChange={(e) => onPatchMaterial({ renderingMode: e.target.value as UnityRenderingMode })}
            className="w-full px-1.5 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-[11px]"
          >
            <option value="Opaque">Opaque</option>
            <option value="Cutout">Cutout</option>
            <option value="Fade">Fade</option>
            <option value="Transparent">Transparent</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[10.5px] text-[#5B6472]">Albedo Tint</span>
          <input
            type="color"
            value={material.baseColor}
            onChange={(e) => onPatchMaterial({ baseColor: e.target.value })}
            className="w-full h-7 rounded border border-[#E2E5EA] cursor-pointer"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[10.5px] text-[#5B6472]">Albedo Map</span>
          <select
            value={material.albedoMap ?? 'none'}
            onChange={(e) => onPatchMaterial({ albedoMap: e.target.value as UnityTexturePreset })}
            className="w-full px-1.5 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-[11px]"
          >
            <option value="none">None</option>
            <option value="checker">Checker</option>
            <option value="brick">Brick</option>
            <option value="concrete">Concrete</option>
            <option value="timber">Timber</option>
            <option value="grid">Tech Grid</option>
            <option value="carbon">Carbon</option>
            <option value="marble">Marble</option>
            <option value="cutout_grille">Cutout Grille</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className="text-[10.5px] text-[#5B6472]">Normal Map</span>
          <select
            value={material.normalMap ?? 'none'}
            onChange={(e) => onPatchMaterial({ normalMap: e.target.value as UnityNormalPreset })}
            className="w-full px-1.5 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-[11px]"
          >
            <option value="none">None</option>
            <option value="brick">Brick</option>
            <option value="panel">Tech Panel</option>
            <option value="grain">Wood Grain</option>
            <option value="waves">Ripples</option>
          </select>
        </label>
      </div>

      <label className="space-y-1 block">
        <div className="flex justify-between text-[10.5px] text-[#5B6472]">
          <span>Metallic</span>
          <span className="font-code tabular-nums">{material.metalness.toFixed(2)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={material.metalness}
          onChange={(e) => onPatchMaterial({ metalness: Number(e.target.value) })}
          className="studio-slider w-full"
        />
      </label>

      <label className="space-y-1 block">
        <div className="flex justify-between text-[10.5px] text-[#5B6472]">
          <span>Smoothness</span>
          <span className="font-code tabular-nums">{smoothness}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={1}
          step={0.02}
          value={1 - material.roughness}
          onChange={(e) => onPatchMaterial({ roughness: Number((1 - Number(e.target.value)).toFixed(2)) })}
          className="studio-slider w-full"
        />
      </label>

      {onOpenMaterials && (
        <button
          type="button"
          onClick={() => onOpenMaterials(material.id)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E8EAEE] border border-[#E2E5EA] text-[#111827] text-xs font-medium transition-colors cursor-pointer"
        >
          <Palette className="w-3.5 h-3.5 text-[#2563EB]" />
          <span>Open Material Inspector</span>
        </button>
      )}
    </div>
  );
}

export function InspectorPanel({
  project,
  entity,
  locked = false,
  onToggleLock,
  onOpenMecanim,
  onOpenMaterials,
  onUpdateEntity,
  onUpdateProject,
  onDuplicate,
  onDelete,
  onFocus,
  onSetActiveCamera,
}: InspectorPanelProps) {
  const patchMaterialById = (materialId: string, patch: Partial<MaterialAsset>) => {
    onUpdateProject({
      materials: project.materials.map((m) => (m.id === materialId ? { ...m, ...patch } : m)),
    });
  };
  if (!entity) {
    return (
      <aside className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4 h-full overflow-y-auto">
        <div>
          <h2 className="text-xs font-semibold text-[#111827]">Scene Settings</h2>
          <p className="text-[11px] text-[#6B7280] mt-0.5">
            Select any character, object, light, or camera to inspect its properties.
          </p>
        </div>

        <label className="space-y-1 block">
          <span className="text-[11px] font-medium text-[#5B6472]">Project Name</span>
          <input
            type="text"
            value={project.name}
            onChange={(e) => onUpdateProject({ name: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs text-[#111827] focus:outline-none focus:border-[#2563EB]"
          />
        </label>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">Sky / Backdrop</span>
            <input
              type="color"
              value={project.skyColor}
              onChange={(e) => onUpdateProject({ skyColor: e.target.value })}
              className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer bg-white"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">Ground Tint</span>
            <input
              type="color"
              value={project.groundColor}
              onChange={(e) => onUpdateProject({ groundColor: e.target.value })}
              className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer bg-white"
            />
          </label>
        </div>

        <label className="space-y-1 block">
          <div className="flex justify-between text-[11px] text-[#5B6472]">
            <span>Ambient Fill</span>
            <span className="font-code tabular-nums">{project.ambientIntensity.toFixed(2)}</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={2.2}
            step={0.05}
            value={project.ambientIntensity}
            onChange={(e) => onUpdateProject({ ambientIntensity: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>

        <label className="space-y-1 block">
          <div className="flex justify-between text-[11px] text-[#5B6472]">
            <span>Atmosphere Fog</span>
            <span className="font-code tabular-nums">{project.fogDensity.toFixed(3)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={0.05}
            step={0.002}
            value={project.fogDensity}
            onChange={(e) => onUpdateProject({ fogDensity: Number(e.target.value) })}
            className="studio-slider w-full"
          />
        </label>
      </aside>
    );
  }

  return (
    <aside className="rounded-xl bg-white border border-[#E2E5EA] flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3 border-b border-[#ECEEF2] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium capitalize text-[#2563EB]">
            {entity.kind} Inspector
          </span>
          <div className="flex items-center gap-1">
            {onToggleLock && (
              <button
                type="button"
                onClick={onToggleLock}
                title={locked ? 'Unlock Inspector' : 'Lock Inspector'}
                className={`p-1.5 rounded cursor-pointer ${
                  locked ? 'bg-[#2563EB] text-white' : 'hover:bg-[#F4F5F7] text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                {locked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              onClick={onFocus}
              title="Focus (F)"
              className="p-1.5 rounded hover:bg-[#F4F5F7] text-[#5B6472] hover:text-[#111827] cursor-pointer"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDuplicate(entity.id)}
              title="Duplicate (Ctrl+D)"
              className="p-1.5 rounded hover:bg-[#F4F5F7] text-[#5B6472] hover:text-[#111827] cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onDelete(entity.id)}
              title="Delete (Del)"
              className="p-1.5 rounded hover:bg-rose-50 text-[#5B6472] hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={entity.visible}
            onChange={(e) => onUpdateEntity(entity.id, { visible: e.target.checked })}
            title="Active / Visible"
            className="accent-[#2563EB] cursor-pointer"
          />
          <input
            type="text"
            value={entity.name}
            onChange={(e) => onUpdateEntity(entity.id, { name: e.target.value })}
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-sm font-semibold text-[#111827] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Transform Controls */}
        <div className="space-y-3 pb-4 border-b border-[#ECEEF2]">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold text-[#111827]">Transform</div>
            <button
              type="button"
              onClick={() =>
                onUpdateEntity(entity.id, {
                  transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-[#6B7280] hover:text-[#111827] cursor-pointer"
              title="Reset Transform"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
          <Vec3Editor
            label="Position"
            value={entity.transform.position}
            step={0.2}
            onChange={(position) =>
              onUpdateEntity(entity.id, {
                transform: { ...entity.transform, position },
              })
            }
          />
          <Vec3Editor
            label="Rotation (deg)"
            value={entity.transform.rotation}
            step={5}
            onChange={(rotation) =>
              onUpdateEntity(entity.id, {
                transform: { ...entity.transform, rotation },
              })
            }
          />
          {entity.kind !== 'light' && entity.kind !== 'camera' && (
            <Vec3Editor
              label="Scale"
              value={entity.transform.scale}
              step={0.1}
              onChange={(scale) =>
                onUpdateEntity(entity.id, {
                  transform: { ...entity.transform, scale },
                })
              }
            />
          )}
        </div>

        {/* CHARACTER PROPERTIES */}
        {entity.kind === 'character' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#111827]">Character Settings</div>
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Role</span>
                <select
                  value={entity.role}
                  onChange={(e) =>
                    onUpdateEntity(entity.id, { role: e.target.value as CharacterRole })
                  }
                  className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                >
                  <option value="player">Player</option>
                  <option value="npc">NPC</option>
                  <option value="enemy">Enemy</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Archetype</span>
                <select
                  value={entity.archetype}
                  onChange={(e) =>
                    onUpdateEntity(entity.id, {
                      archetype: e.target.value as CharacterArchetype,
                    })
                  }
                  className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                >
                  {ARCHETYPE_CATALOG.map((a) => (
                    <option key={a.kind} value={a.kind}>
                      {a.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#5B6472]">Primary Material</span>
              <select
                value={entity.materialId}
                onChange={(e) => onUpdateEntity(entity.id, { materialId: e.target.value })}
                className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
              >
                {project.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#5B6472]">Accent Armor Color</span>
              <input
                type="color"
                value={entity.accentColor}
                onChange={(e) => onUpdateEntity(entity.id, { accentColor: e.target.value })}
                className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Move Speed</span>
                <input
                  type="number"
                  step={0.5}
                  min={0.5}
                  max={16}
                  value={entity.moveSpeed}
                  onChange={(e) =>
                    onUpdateEntity(entity.id, { moveSpeed: Math.max(0.5, Number(e.target.value) || 4) })
                  }
                  className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-code tabular-nums"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Jump Force</span>
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  max={18}
                  value={entity.jumpForce}
                  onChange={(e) =>
                    onUpdateEntity(entity.id, { jumpForce: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-code tabular-nums"
                />
              </label>
            </div>

            {entity.role !== 'player' && (
              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={entity.patrol}
                    onChange={(e) => onUpdateEntity(entity.id, { patrol: e.target.checked })}
                    className="accent-[#2563EB]"
                  />
                  <span>Patrol automatically in Play Mode</span>
                </label>
                {entity.patrol && (
                  <label className="space-y-1 block">
                    <div className="flex justify-between text-[11px] text-[#5B6472]">
                      <span>Patrol Radius</span>
                      <span className="font-code tabular-nums">{entity.patrolRadius.toFixed(1)}m</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      step={0.2}
                      value={entity.patrolRadius}
                      onChange={(e) =>
                        onUpdateEntity(entity.id, { patrolRadius: Number(e.target.value) })
                      }
                      className="studio-slider w-full"
                    />
                  </label>
                )}
              </div>
            )}

            {/* Mecanim Animator Component */}
            {(() => {
              const mec = entity.mecanim ?? DEFAULT_MECANIM_CONFIG;
              const patchMec = (patch: Partial<typeof mec>) =>
                onUpdateEntity(entity.id, {
                  mecanim: { ...cloneMecanimConfig(mec), ...patch },
                });
              return (
                <div className="pt-3 mt-2 border-t border-[#ECEEF2] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#111827]">Animator (Mecanim)</span>
                    <input
                      type="checkbox"
                      checked={mec.enabled}
                      onChange={(e) => patchMec({ enabled: e.target.checked })}
                      className="accent-[#2563EB] cursor-pointer"
                      title="Enable Animator"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                    <div className="px-2 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] truncate">
                      <span className="text-[#6B7280] block text-[9.5px]">Controller</span>
                      <span className="font-medium text-[#111827]">{mec.controllerName}</span>
                    </div>
                    <div className="px-2 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] truncate">
                      <span className="text-[#6B7280] block text-[9.5px]">Avatar ({mec.rigType})</span>
                      <span className="font-medium text-[#111827]">{mec.avatarName}</span>
                    </div>
                  </div>
                  <label className="flex items-center justify-between text-xs text-[#374151] cursor-pointer">
                    <span>Apply Root Motion</span>
                    <input
                      type="checkbox"
                      checked={mec.applyRootMotion}
                      onChange={(e) => patchMec({ applyRootMotion: e.target.checked })}
                      className="accent-[#2563EB]"
                    />
                  </label>
                  <label className="flex items-center justify-between text-xs text-[#374151] cursor-pointer">
                    <span>Animate Physics</span>
                    <input
                      type="checkbox"
                      checked={mec.animatePhysics}
                      onChange={(e) => patchMec({ animatePhysics: e.target.checked })}
                      className="accent-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[#5B6472]">Culling Mode</span>
                    <select
                      value={mec.cullingMode}
                      onChange={(e) =>
                        patchMec({
                          cullingMode: e.target.value as typeof mec.cullingMode,
                        })
                      }
                      className="w-full px-2 py-1 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                    >
                      <option value="AlwaysAnimate">Always Animate</option>
                      <option value="BasedOnRenderers">Based On Renderers</option>
                    </select>
                  </label>
                  {onOpenMecanim && (
                    <button
                      type="button"
                      onClick={onOpenMecanim}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      <GitBranch className="w-3.5 h-3.5 text-[#38BDF8]" />
                      <span>Open Mecanim Animator</span>
                    </button>
                  )}
                </div>
              );
            })()}

            <InlineMaterialFoldout
              material={project.materials.find((m) => m.id === entity.materialId)}
              onPatchMaterial={(patch) => patchMaterialById(entity.materialId, patch)}
              onOpenMaterials={onOpenMaterials}
            />
          </div>
        )}

        {/* PROP / OBJECT PROPERTIES */}
        {entity.kind === 'prop' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#111827]">Object Properties</div>
            <label className="space-y-1 block">
              <span className="text-[11px] text-[#5B6472]">Mesh Type</span>
              <select
                value={entity.propKind}
                onChange={(e) =>
                  onUpdateEntity(entity.id, { propKind: e.target.value as PropKind })
                }
                className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
              >
                {PROP_CATALOG.map((p) => (
                  <option key={p.kind} value={p.kind}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#5B6472]">Assigned Material</span>
              <select
                value={entity.materialId}
                onChange={(e) => onUpdateEntity(entity.id, { materialId: e.target.value })}
                className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
              >
                {project.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-[#374151] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={entity.collectible}
                onChange={(e) => onUpdateEntity(entity.id, { collectible: e.target.checked })}
                className="accent-[#2563EB]"
              />
              <span>Collectible pickup in Play Mode</span>
            </label>

            {entity.collectible && (
              <label className="space-y-1 block">
                <span className="text-[11px] text-[#5B6472]">Score Value</span>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={entity.scoreValue}
                  onChange={(e) =>
                    onUpdateEntity(entity.id, { scoreValue: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-code tabular-nums"
                />
              </label>
            )}

            <InlineMaterialFoldout
              material={project.materials.find((m) => m.id === entity.materialId)}
              onPatchMaterial={(patch) => patchMaterialById(entity.materialId, patch)}
              onOpenMaterials={onOpenMaterials}
            />
          </div>
        )}

        {/* LIGHT PROPERTIES */}
        {entity.kind === 'light' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#111827]">Light Settings</div>
            <label className="flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={entity.enabled}
                onChange={(e) => onUpdateEntity(entity.id, { enabled: e.target.checked })}
                className="accent-[#2563EB]"
              />
              <span>Enabled</span>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#5B6472]">Light Type</span>
              <select
                value={entity.lightKind}
                onChange={(e) =>
                  onUpdateEntity(entity.id, { lightKind: e.target.value as LightKind })
                }
                className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
              >
                <option value="directional">Directional (Sun)</option>
                <option value="point">Point Light</option>
                <option value="spot">Spot Light</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#5B6472]">Color</span>
              <input
                type="color"
                value={entity.color}
                onChange={(e) => onUpdateEntity(entity.id, { color: e.target.value })}
                className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer"
              />
            </label>

            <label className="space-y-1 block">
              <div className="flex justify-between text-[11px] text-[#5B6472]">
                <span>Intensity</span>
                <span className="font-code tabular-nums">{entity.intensity.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={40}
                step={0.5}
                value={entity.intensity}
                onChange={(e) => onUpdateEntity(entity.id, { intensity: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>

            {entity.lightKind !== 'directional' && (
              <label className="space-y-1 block">
                <div className="flex justify-between text-[11px] text-[#5B6472]">
                  <span>Range Distance</span>
                  <span className="font-code tabular-nums">{entity.distance}m</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={60}
                  step={1}
                  value={entity.distance}
                  onChange={(e) => onUpdateEntity(entity.id, { distance: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>
            )}

            <label className="flex items-center gap-2 text-xs text-[#374151] cursor-pointer">
              <input
                type="checkbox"
                checked={entity.castShadow}
                onChange={(e) => onUpdateEntity(entity.id, { castShadow: e.target.checked })}
                className="accent-[#2563EB]"
              />
              <span>Cast Shadows</span>
            </label>
          </div>
        )}

        {/* CAMERA PROPERTIES */}
        {entity.kind === 'camera' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#111827]">Camera Settings</div>
            <label className="space-y-1 block">
              <span className="text-[11px] text-[#5B6472]">Camera Mode</span>
              <select
                value={entity.cameraMode}
                onChange={(e) =>
                  onUpdateEntity(entity.id, { cameraMode: e.target.value as CameraMode })
                }
                className="w-full px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
              >
                <option value="perspective">Perspective View</option>
                <option value="follow">Follow Player (Play Mode)</option>
                <option value="overview">Overview Aerial</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <div className="flex justify-between text-[11px] text-[#5B6472]">
                <span>Field of View (FOV)</span>
                <span className="font-code tabular-nums">{entity.fov}°</span>
              </div>
              <input
                type="range"
                min={25}
                max={95}
                step={1}
                value={entity.fov}
                onChange={(e) => onUpdateEntity(entity.id, { fov: Number(e.target.value) })}
                className="studio-slider w-full"
              />
            </label>

            <Vec3Editor
              label="Look Target"
              value={entity.target}
              step={0.25}
              onChange={(target) => onUpdateEntity(entity.id, { target })}
            />

            <button
              type="button"
              onClick={() => onSetActiveCamera(entity.id)}
              className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>
                {project.activeCameraId === entity.id
                  ? 'Active Camera · Preview Again'
                  : 'Set Active & Preview'}
              </span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
