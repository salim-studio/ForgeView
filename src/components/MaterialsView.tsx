import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Box, Circle, Copy, Cylinder, Layers, Plus, RotateCw, Square, Trash2 } from 'lucide-react';
import { makeUid } from '../data/forgePresets';
import { syncThreeMaterialFromAsset } from '../three/entityFactory';
import {
  ForgeProject,
  MaterialAsset,
  UnityNormalPreset,
  UnityRenderingMode,
  UnityShaderType,
  UnityTexturePreset,
} from '../types/forge';

interface MaterialsViewProps {
  project: ForgeProject;
  onUpdateProject: (patch: Partial<ForgeProject>) => void;
}

type PreviewShape = 'sphere' | 'cube' | 'cylinder' | 'plane';

const MATERIAL_PRESETS: { label: string; data: Partial<MaterialAsset> }[] = [
  {
    label: 'Terracotta Brick',
    data: {
      name: 'Terracotta Brick',
      baseColor: '#C2410C',
      roughness: 0.78,
      metalness: 0.04,
      albedoMap: 'brick',
      normalMap: 'brick',
      normalScale: 1.35,
      tiling: [2, 2],
      renderingMode: 'Opaque',
    },
  },
  {
    label: 'Brushed Carbon',
    data: {
      name: 'Brushed Carbon',
      baseColor: '#334155',
      roughness: 0.28,
      metalness: 0.82,
      clearcoat: 0.65,
      albedoMap: 'carbon',
      normalMap: 'grain',
      normalScale: 0.85,
      tiling: [3, 3],
      renderingMode: 'Opaque',
    },
  },
  {
    label: 'Cutout Grille',
    data: {
      name: 'Cutout Grille',
      baseColor: '#94A3B8',
      roughness: 0.35,
      metalness: 0.85,
      albedoMap: 'cutout_grille',
      renderingMode: 'Cutout',
      alphaCutoff: 0.45,
      doubleSidedGI: true,
      tiling: [2, 2],
    },
  },
  {
    label: 'Frosted Glass',
    data: {
      name: 'Frosted Glass',
      baseColor: '#BAE6FD',
      roughness: 0.14,
      metalness: 0.05,
      clearcoat: 1,
      opacity: 0.42,
      renderingMode: 'Transparent',
      renderQueue: 3000,
    },
  },
  {
    label: 'Neon Grid',
    data: {
      name: 'Neon Sci-Fi Grid',
      baseColor: '#1E293B',
      emissive: '#38BDF8',
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.65,
      albedoMap: 'grid',
      normalMap: 'panel',
      normalScale: 1.1,
      tiling: [2, 2],
      emissionGI: 'Realtime',
    },
  },
];

function MaterialPreviewCanvas({
  material,
  shape,
  autoRotate,
}: {
  material: MaterialAsset;
  shape: PreviewShape;
  autoRotate: boolean;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const matRef = useRef(material);
  matRef.current = material;
  const shapeRef = useRef(shape);
  shapeRef.current = shape;
  const rotateRef = useRef(autoRotate);
  rotateRef.current = autoRotate;

  const sceneObjRef = useRef<{
    mesh: THREE.Mesh;
    mat: THREE.MeshPhysicalMaterial;
    renderOnce: () => void;
  } | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth || 300, el.clientHeight || 220);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      (el.clientWidth || 300) / Math.max(1, el.clientHeight || 220),
      0.1,
      30
    );
    camera.position.set(0, 0.7, 3.3);
    camera.lookAt(0, 0, 0);

    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2.8, 3.6, 3.2);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x93c5fd, 1.1);
    rim.position.set(-3, 1.2, -2.5);
    scene.add(rim);

    scene.add(new THREE.AmbientLight(0xffffff, 0.4));

    const threeMat = new THREE.MeshPhysicalMaterial();
    syncThreeMaterialFromAsset(threeMat, matRef.current);

    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.95, 36, 36), threeMat);
    scene.add(mesh);

    let raf = 0;
    const renderFrame = () => {
      if (rotateRef.current) {
        mesh.rotation.y += 0.012;
      }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(renderFrame);
    };
    renderFrame();

    sceneObjRef.current = {
      mesh,
      mat: threeMat,
      renderOnce: () => renderer.render(scene, camera),
    };

    const ro = new ResizeObserver(() => {
      const w = Math.max(120, el.clientWidth);
      const h = Math.max(120, el.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      mesh.geometry.dispose();
      threeMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      sceneObjRef.current = null;
    };
  }, []);

  useEffect(() => {
    const ctx = sceneObjRef.current;
    if (!ctx) return;
    syncThreeMaterialFromAsset(ctx.mat, material);
    ctx.renderOnce();
  }, [material]);

  useEffect(() => {
    const ctx = sceneObjRef.current;
    if (!ctx) return;
    ctx.mesh.geometry.dispose();
    if (shape === 'cube') ctx.mesh.geometry = new THREE.BoxGeometry(1.38, 1.38, 1.38);
    else if (shape === 'cylinder') ctx.mesh.geometry = new THREE.CylinderGeometry(0.75, 0.75, 1.5, 32);
    else if (shape === 'plane') ctx.mesh.geometry = new THREE.PlaneGeometry(1.85, 1.85);
    else ctx.mesh.geometry = new THREE.SphereGeometry(0.95, 36, 36);
    ctx.renderOnce();
  }, [shape]);

  return (
    <div
      className="relative w-full h-[210px] rounded-lg overflow-hidden border border-[#2A2E35]"
      style={{
        backgroundImage:
          'linear-gradient(45deg, #272B33 25%, transparent 25%), linear-gradient(-45deg, #272B33 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #272B33 75%), linear-gradient(-45deg, transparent 75%, #272B33 75%)',
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
        backgroundColor: '#1E2229',
      }}
    >
      <div ref={mountRef} className="w-full h-full" />
    </div>
  );
}

export function MaterialsView({ project, onUpdateProject }: MaterialsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(
    () => project.materials[0]?.id ?? 'mat-cobalt'
  );
  const [previewShape, setPreviewShape] = useState<PreviewShape>('sphere');
  const [autoRotate, setAutoRotate] = useState(true);

  const selectedMat =
    project.materials.find((m) => m.id === selectedId) ?? project.materials[0];

  const addMaterial = (preset?: Partial<MaterialAsset>) => {
    const next: MaterialAsset = {
      id: makeUid('mat'),
      name: preset?.name ?? `New Material ${project.materials.length + 1}`,
      baseColor: preset?.baseColor ?? '#3B82F6',
      emissive: preset?.emissive ?? '#000000',
      emissiveIntensity: preset?.emissiveIntensity ?? 0,
      roughness: preset?.roughness ?? 0.45,
      metalness: preset?.metalness ?? 0.2,
      clearcoat: preset?.clearcoat ?? 0.1,
      opacity: preset?.opacity ?? 1,
      wireframe: false,
      shader: preset?.shader ?? 'Standard',
      renderingMode: preset?.renderingMode ?? 'Opaque',
      alphaCutoff: preset?.alphaCutoff ?? 0.5,
      specularColor: preset?.specularColor ?? '#CBD5E1',
      albedoMap: preset?.albedoMap ?? 'none',
      normalMap: preset?.normalMap ?? 'none',
      normalScale: preset?.normalScale ?? 1.0,
      heightScale: preset?.heightScale ?? 0.02,
      occlusionStrength: preset?.occlusionStrength ?? 1.0,
      tiling: preset?.tiling ?? [1, 1],
      offset: preset?.offset ?? [0, 0],
      emissionGI: preset?.emissionGI ?? 'Realtime',
      specularHighlights: true,
      glossyReflections: true,
      gpuInstancing: true,
      doubleSidedGI: preset?.doubleSidedGI ?? false,
      renderQueue: preset?.renderQueue ?? 2000,
    };
    onUpdateProject({ materials: [...project.materials, next] });
    setSelectedId(next.id);
  };

  const updateMat = (id: string, patch: Partial<MaterialAsset>) => {
    onUpdateProject({
      materials: project.materials.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    });
  };

  const duplicateMat = (asset: MaterialAsset) => {
    const copy: MaterialAsset = {
      ...asset,
      id: makeUid('mat'),
      name: `${asset.name} Copy`,
    };
    onUpdateProject({ materials: [...project.materials, copy] });
    setSelectedId(copy.id);
  };

  const deleteMat = (id: string) => {
    if (project.materials.length <= 1) return;
    const fallbackId = project.materials.find((m) => m.id !== id)!.id;
    onUpdateProject({
      materials: project.materials.filter((m) => m.id !== id),
      entities: project.entities.map((e) => {
        if ((e.kind === 'character' || e.kind === 'prop') && e.materialId === id) {
          return { ...e, materialId: fallbackId };
        }
        return e;
      }),
    });
    if (selectedId === id) setSelectedId(fallbackId);
  };

  const usageCount = (id: string) =>
    project.entities.filter(
      (e) => (e.kind === 'character' || e.kind === 'prop') && e.materialId === id
    ).length;

  const assignableEntities = project.entities.filter(
    (e) => e.kind === 'character' || e.kind === 'prop'
  );

  if (!selectedMat) return null;

  const renderingMode: UnityRenderingMode =
    selectedMat.renderingMode ?? (selectedMat.opacity < 0.99 ? 'Transparent' : 'Opaque');
  const shaderType: UnityShaderType = selectedMat.shader ?? 'Standard';
  const smoothness = Number((1 - selectedMat.roughness).toFixed(2));
  const tiling = selectedMat.tiling ?? [1, 1];
  const offset = selectedMat.offset ?? [0, 0];

  return (
    <section className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-[#111827] tracking-tight">
            Unity Standard Material Inspector
          </h1>
          <p className="text-sm text-[#5B6472] mt-0.5">
            Configure Rendering Mode, Albedo &amp; Normal Maps, Metallic/Smoothness or Specular workflow, Tiling &amp; Offset, Emission GI, and assign directly to 3D objects.
          </p>
        </div>
        <button
          type="button"
          onClick={() => addMaterial()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create → Material</span>
        </button>
      </div>

      {/* Main 3-Column Unity Material Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[270px_1fr_340px] gap-4 items-start">
        {/* LEFT: Project Material Assets + Presets */}
        <div className="rounded-xl bg-white border border-[#E2E5EA] overflow-hidden">
          <div className="px-3 py-2.5 bg-[#F8F9FB] border-b border-[#ECEEF2] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#111827]">Project Materials</span>
            <span className="text-[11px] font-code text-[#6B7280]">{project.materials.length}</span>
          </div>

          <div className="divide-y divide-[#F0F2F5] max-h-[340px] overflow-y-auto">
            {project.materials.map((mat) => {
              const active = mat.id === selectedMat.id;
              const users = usageCount(mat.id);
              return (
                <div
                  key={mat.id}
                  onClick={() => setSelectedId(mat.id)}
                  className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    active ? 'bg-[#EFF6FF]' : 'hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-6 h-6 rounded-full border border-black/15 shrink-0"
                      style={{
                        background: `radial-gradient(circle at 32% 30%, rgba(255,255,255,${0.85 - mat.roughness * 0.6}) 0%, ${mat.baseColor} 50%, #111827 100%)`,
                      }}
                    />
                    <div className="min-w-0">
                      <div className={`text-xs font-medium truncate ${active ? 'text-[#1D4ED8]' : 'text-[#111827]'}`}>
                        {mat.name}
                      </div>
                      <div className="text-[10px] text-[#6B7280]">
                        {mat.renderingMode ?? 'Opaque'} · {users} used
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => duplicateMat(mat)}
                      className="p-1 rounded hover:bg-white text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      title="Duplicate Material"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={project.materials.length <= 1}
                      onClick={() => deleteMat(mat.id)}
                      className="p-1 rounded hover:bg-rose-50 text-[#6B7280] hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                      title="Delete Material"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 bg-[#F8F9FB] border-t border-[#ECEEF2] space-y-2">
            <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#6B7280] block">
              Add Unity Preset
            </span>
            <div className="flex flex-wrap gap-1.5">
              {MATERIAL_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => addMaterial(p.data)}
                  className="px-2 py-1 rounded bg-white border border-[#E2E5EA] hover:border-[#2563EB] hover:text-[#2563EB] text-[11px] font-medium text-[#374151] cursor-pointer"
                >
                  + {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* CENTER: Unity Standard Material Inspector */}
        <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
          {/* Material Name + Shader + Rendering Mode */}
          <div className="space-y-3 pb-3 border-b border-[#ECEEF2]">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={selectedMat.name}
                onChange={(e) => updateMat(selectedMat.id, { name: e.target.value })}
                className="text-base font-semibold text-[#111827] bg-[#F4F5F7] border border-[#E2E5EA] rounded-md px-2.5 py-1 flex-1 focus:outline-none focus:border-[#2563EB]"
              />
              <span className="text-[11px] font-code text-[#6B7280]">Queue: {selectedMat.renderQueue ?? 2000}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#5B6472]">Shader</span>
                <select
                  value={shaderType}
                  onChange={(e) =>
                    updateMat(selectedMat.id, { shader: e.target.value as UnityShaderType })
                  }
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                >
                  <option value="Standard">Standard</option>
                  <option value="StandardSpecular">Standard (Specular setup)</option>
                  <option value="Unlit">Unlit / Color</option>
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#5B6472]">Rendering Mode</span>
                <select
                  value={renderingMode}
                  onChange={(e) => {
                    const mode = e.target.value as UnityRenderingMode;
                    updateMat(selectedMat.id, {
                      renderingMode: mode,
                      opacity: mode === 'Transparent' || mode === 'Fade' ? Math.min(0.65, selectedMat.opacity) : 1,
                      renderQueue: mode === 'Transparent' || mode === 'Fade' ? 3000 : mode === 'Cutout' ? 2450 : 2000,
                    });
                  }}
                  className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                >
                  <option value="Opaque">Opaque</option>
                  <option value="Cutout">Cutout (Alpha Test)</option>
                  <option value="Fade">Fade</option>
                  <option value="Transparent">Transparent (Glass)</option>
                </select>
              </label>
            </div>

            {renderingMode === 'Cutout' && (
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px] text-[#5B6472]">
                  <span>Alpha Cutoff</span>
                  <span className="font-code">{(selectedMat.alphaCutoff ?? 0.5).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={0.95}
                  step={0.05}
                  value={selectedMat.alphaCutoff ?? 0.5}
                  onChange={(e) =>
                    updateMat(selectedMat.id, { alphaCutoff: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </label>
            )}
          </div>

          {/* Main Maps */}
          <div className="space-y-3 pb-3 border-b border-[#ECEEF2]">
            <div className="text-xs font-semibold text-[#111827]">Main Maps</div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Albedo Tint &amp; Alpha</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={selectedMat.baseColor}
                    onChange={(e) => updateMat(selectedMat.id, { baseColor: e.target.value })}
                    className="w-12 h-8 rounded border border-[#E2E5EA] cursor-pointer"
                  />
                  <select
                    value={selectedMat.albedoMap ?? 'none'}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { albedoMap: e.target.value as UnityTexturePreset })
                    }
                    className="flex-1 px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                  >
                    <option value="none">Albedo Map: None</option>
                    <option value="checker">Checker Grid</option>
                    <option value="brick">Terracotta Brick</option>
                    <option value="concrete">Concrete Formwork</option>
                    <option value="timber">Wood Slats</option>
                    <option value="grid">Sci-Fi Grid</option>
                    <option value="carbon">Carbon Fiber</option>
                    <option value="marble">Veined Marble</option>
                    <option value="cutout_grille">Cutout Grille</option>
                  </select>
                </div>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Normal Map &amp; Bump Scale</span>
                <div className="flex items-center gap-2">
                  <select
                    value={selectedMat.normalMap ?? 'none'}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { normalMap: e.target.value as UnityNormalPreset })
                    }
                    className="flex-1 px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                  >
                    <option value="none">Normal Map: None</option>
                    <option value="brick">Brick Relief</option>
                    <option value="panel">Sci-Fi Panels</option>
                    <option value="grain">Surface Micro-Grain</option>
                    <option value="waves">Ripples</option>
                  </select>
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={3}
                    value={selectedMat.normalScale ?? 1.0}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { normalScale: Number(e.target.value) || 0 })
                    }
                    className="w-14 px-1.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-code text-right"
                    title="Bump Scale"
                  />
                </div>
              </label>
            </div>

            {shaderType === 'StandardSpecular' ? (
              <div className="grid grid-cols-2 gap-3 items-center">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#5B6472]">Specular Color</span>
                  <input
                    type="color"
                    value={selectedMat.specularColor ?? '#CBD5E1'}
                    onChange={(e) => updateMat(selectedMat.id, { specularColor: e.target.value })}
                    className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#5B6472]">
                    <span>Smoothness</span>
                    <span className="font-code">{smoothness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={smoothness}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { roughness: Number((1 - Number(e.target.value)).toFixed(2)) })
                    }
                    className="studio-slider w-full"
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#5B6472]">
                    <span>Metallic</span>
                    <span className="font-code">{selectedMat.metalness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={selectedMat.metalness}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { metalness: Number(e.target.value) })
                    }
                    className="studio-slider w-full"
                  />
                </label>

                <label className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#5B6472]">
                    <span>Smoothness</span>
                    <span className="font-code">{smoothness.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={smoothness}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { roughness: Number((1 - Number(e.target.value)).toFixed(2)) })
                    }
                    className="studio-slider w-full"
                  />
                </label>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#5B6472]">
                  <span>Clearcoat</span>
                  <span className="font-code">{selectedMat.clearcoat.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selectedMat.clearcoat}
                  onChange={(e) => updateMat(selectedMat.id, { clearcoat: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#5B6472]">
                  <span>Occlusion</span>
                  <span className="font-code">{(selectedMat.occlusionStrength ?? 1).toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={selectedMat.occlusionStrength ?? 1}
                  onChange={(e) =>
                    updateMat(selectedMat.id, { occlusionStrength: Number(e.target.value) })
                  }
                  className="studio-slider w-full"
                />
              </label>

              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#5B6472]">
                  <span>Alpha / Opacity</span>
                  <span className="font-code">{selectedMat.opacity.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={selectedMat.opacity}
                  onChange={(e) => updateMat(selectedMat.id, { opacity: Number(e.target.value) })}
                  className="studio-slider w-full"
                />
              </label>
            </div>
          </div>

          {/* Emission + Tiling & Offset + Forward Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#111827]">Emission &amp; GI</div>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={selectedMat.emissive}
                  onChange={(e) => updateMat(selectedMat.id, { emissive: e.target.value })}
                  className="w-10 h-7 rounded border border-[#E2E5EA] cursor-pointer"
                />
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.05}
                  value={selectedMat.emissiveIntensity}
                  onChange={(e) =>
                    updateMat(selectedMat.id, { emissiveIntensity: Number(e.target.value) })
                  }
                  className="studio-slider flex-1"
                />
                <span className="text-[11px] font-code w-8 text-right">
                  {selectedMat.emissiveIntensity.toFixed(1)}
                </span>
              </div>
              <label className="flex items-center justify-between text-[11px] text-[#5B6472]">
                <span>Global Illumination</span>
                <select
                  value={selectedMat.emissionGI ?? 'Realtime'}
                  onChange={(e) =>
                    updateMat(selectedMat.id, {
                      emissionGI: e.target.value as 'Realtime' | 'Baked' | 'None',
                    })
                  }
                  className="px-2 py-1 rounded bg-[#F4F5F7] border border-[#E2E5EA] text-xs text-[#111827]"
                >
                  <option value="Realtime">Realtime</option>
                  <option value="Baked">Baked</option>
                  <option value="None">None</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#111827]">Tiling &amp; Offset (UV)</div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <label className="flex items-center gap-1 bg-[#F4F5F7] border border-[#E2E5EA] rounded px-2 py-1">
                  <span className="text-[#6B7280]">Tile X</span>
                  <input
                    type="number"
                    step={0.5}
                    min={0.25}
                    max={12}
                    value={tiling[0]}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { tiling: [Number(e.target.value) || 1, tiling[1]] })
                    }
                    className="w-full bg-transparent text-right font-code outline-none"
                  />
                </label>
                <label className="flex items-center gap-1 bg-[#F4F5F7] border border-[#E2E5EA] rounded px-2 py-1">
                  <span className="text-[#6B7280]">Tile Y</span>
                  <input
                    type="number"
                    step={0.5}
                    min={0.25}
                    max={12}
                    value={tiling[1]}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { tiling: [tiling[0], Number(e.target.value) || 1] })
                    }
                    className="w-full bg-transparent text-right font-code outline-none"
                  />
                </label>
                <label className="flex items-center gap-1 bg-[#F4F5F7] border border-[#E2E5EA] rounded px-2 py-1">
                  <span className="text-[#6B7280]">Off X</span>
                  <input
                    type="number"
                    step={0.1}
                    value={offset[0]}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { offset: [Number(e.target.value) || 0, offset[1]] })
                    }
                    className="w-full bg-transparent text-right font-code outline-none"
                  />
                </label>
                <label className="flex items-center gap-1 bg-[#F4F5F7] border border-[#E2E5EA] rounded px-2 py-1">
                  <span className="text-[#6B7280]">Off Y</span>
                  <input
                    type="number"
                    step={0.1}
                    value={offset[1]}
                    onChange={(e) =>
                      updateMat(selectedMat.id, { offset: [offset[0], Number(e.target.value) || 0] })
                    }
                    className="w-full bg-transparent text-right font-code outline-none"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Forward & Advanced Options */}
          <div className="pt-3 border-t border-[#ECEEF2] flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#374151]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedMat.specularHighlights !== false}
                onChange={(e) =>
                  updateMat(selectedMat.id, { specularHighlights: e.target.checked })
                }
                className="accent-[#2563EB]"
              />
              Specular Highlights
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedMat.glossyReflections !== false}
                onChange={(e) =>
                  updateMat(selectedMat.id, { glossyReflections: e.target.checked })
                }
                className="accent-[#2563EB]"
              />
              Reflections
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedMat.gpuInstancing !== false}
                onChange={(e) => updateMat(selectedMat.id, { gpuInstancing: e.target.checked })}
                className="accent-[#2563EB]"
              />
              Enable GPU Instancing
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(selectedMat.doubleSidedGI)}
                onChange={(e) => updateMat(selectedMat.id, { doubleSidedGI: e.target.checked })}
                className="accent-[#2563EB]"
              />
              Double Sided GI
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedMat.wireframe}
                onChange={(e) => updateMat(selectedMat.id, { wireframe: e.target.checked })}
                className="accent-[#2563EB]"
              />
              Wireframe
            </label>
          </div>
        </div>

        {/* RIGHT: Live 3D Material Previewer + Assign to Scene Entities */}
        <div className="space-y-4">
          <div className="rounded-xl bg-[#1F242B] border border-[#2D333B] p-3 space-y-2.5 text-white">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Material Preview (3D)</span>
              <div className="flex items-center gap-1">
                {(
                  [
                    ['sphere', Circle, 'Sphere'],
                    ['cube', Box, 'Cube'],
                    ['cylinder', Cylinder, 'Cylinder'],
                    ['plane', Square, 'Quad'],
                  ] as const
                ).map(([s, Icon, title]) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setPreviewShape(s)}
                    title={title}
                    className={`p-1 rounded cursor-pointer ${
                      previewShape === s ? 'bg-[#2563EB] text-white' : 'bg-[#2D333B] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setAutoRotate((r) => !r)}
                  title="Toggle Preview Spin"
                  className={`p-1 rounded cursor-pointer ${
                    autoRotate ? 'bg-emerald-600 text-white' : 'bg-[#2D333B] text-[#9CA3AF]'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <MaterialPreviewCanvas
              material={selectedMat}
              shape={previewShape}
              autoRotate={autoRotate}
            />

            <div className="flex items-center justify-between text-[10.5px] text-[#9CA3AF]">
              <span>Shader: {shaderType}</span>
              <span>Mode: {renderingMode}</span>
            </div>
          </div>

          {/* Quick Assign to 3D Scene Objects */}
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111827] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                Assign to 3D Scene Objects
              </span>
            </div>
            <div className="space-y-1 max-h-[210px] overflow-y-auto">
              {assignableEntities.map((ent) => {
                const assigned = ent.materialId === selectedMat.id;
                return (
                  <button
                    key={ent.id}
                    type="button"
                    onClick={() => {
                      onUpdateProject({
                        entities: project.entities.map((e) =>
                          e.id === ent.id ? { ...e, materialId: selectedMat.id } : e
                        ),
                      });
                    }}
                    className={`w-full px-2.5 py-1.5 rounded-md border text-left text-xs flex items-center justify-between cursor-pointer transition-colors ${
                      assigned
                        ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] font-medium'
                        : 'bg-[#F8FAFC] border-[#E2E5EA] text-[#374151] hover:bg-[#F1F5F9]'
                    }`}
                  >
                    <span className="truncate">{ent.name}</span>
                    <span className="text-[10px]">
                      {assigned ? 'Assigned ✓' : 'Apply'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
