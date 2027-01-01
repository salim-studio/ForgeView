import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowUp,
  Bot,
  Box,
  Camera,
  Car,
  CloudFog,
  Code2,
  Crosshair,
  DoorOpen,
  Flag,
  Maximize2,
  Move,
  Play,
  Plus,
  RotateCw,
  Shield,
  Sparkles,
  Square,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import { makeUid, PROP_CATALOG } from '../data/forgePresets';
import {
  ARENA_RADIUS,
  applyArenaTransform,
  ArenaItemHandle,
  buildArenaItemHandle,
  createDefaultArenaItems,
  createHexShieldTexture,
  createSandTexture,
  createSkyTexture,
  SKY_PRESETS,
} from '../three/arenaBuilder';
import { createThreeMaterial } from '../three/entityFactory';
import { ArenaItem, SkyPreset } from '../types/arena';
import {
  ForgeProject,
  GizmoMode,
  Language,
  MaterialAsset,
  PropKind,
  TransformData,
} from '../types/forge';
import { ArenaHierarchyPanel } from './ArenaHierarchyPanel';
import { ArenaInspectorPanel, FogVolumeSettings } from './ArenaInspectorPanel';

const ARENA_STORAGE_KEY = 'forgeview-arena-scene-v1';

const CAMERA_AIM_SCRIPT = `using UnityEngine;
using Unity.Cinemachine;

public class CameraAimController : MonoBehaviour
{
    [Header("Driving Mode Settings")]
    public CinemachineTargetTracking.BindingMode driveBinding;

    [Header("Aiming Mode Settings")]
    public CinemachineTargetTracking.BindingMode aimBinding;
    public Transform roofTurretPivot;
    public Transform muzzlePoint;
    public GameObject tracerPrefab;

    [Header("Transition Settings")]
    [Tooltip("How long it takes for the camera to return")]
    public float returnDuration = 0.6f;

    [Header("Input Settings")]
    [Tooltip("0 = Left Click, 1 = Right Click, 2 = Middle")]
    public int aimMouseButton = 1;

    void Update()
    {
        if (Input.GetMouseButton(aimMouseButton)) AimTurretAtCursor();
        if (Input.GetMouseButtonDown(0))
            Instantiate(tracerPrefab, muzzlePoint.position, muzzlePoint.rotation);
    }
}`;

interface DerbyArenaViewProps {
  language: Language;
  project: ForgeProject;
  onAddMaterial: (mat: MaterialAsset) => void;
  onUpdateProject: (patch: Partial<ForgeProject>) => void;
  onSendToEditor?: (item: ArenaItem) => void;
}

function loadInitialArenaItems(): ArenaItem[] {
  if (typeof window === 'undefined') return createDefaultArenaItems();
  try {
    const raw = window.localStorage.getItem(ARENA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ArenaItem[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Fallback cleanly to defaults
  }
  return createDefaultArenaItems();
}

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  const gl = document.createElement('canvas').getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

const _raycaster = new THREE.Raycaster();
const _mouseNDC = new THREE.Vector2();
const _aimPoint = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _lookGoal = new THREE.Vector3();
const _muzzleWorld = new THREE.Vector3();
const _muzzleQuat = new THREE.Quaternion();
const _bulletDir = new THREE.Vector3();

export function DerbyArenaView({
  language,
  project,
  onAddMaterial,
  onUpdateProject,
  onSendToEditor,
}: DerbyArenaViewProps) {
  const isAr = language === 'ar';
  const containerRef = useRef<HTMLDivElement>(null);

  const [items, setItems] = useState<ArenaItem[]>(loadInitialArenaItems);
  const [selectedId, setSelectedId] = useState<string | null>('arena-player-car');
  const [activeCameraId, setActiveCameraId] = useState<string>('arena-main-cam');
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('translate');
  const [isPlaying, setIsPlaying] = useState(false);

  const [skyPreset, setSkyPreset] = useState<SkyPreset>('daylight');
  const [fogOpen, setFogOpen] = useState(false);
  const [scriptOpen, setScriptOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [promptText, setPromptText] = useState('');
  const [statusBanner, setStatusBanner] = useState(
    isAr
      ? 'اضغط على أي عنصر للتحريك أو التعديل أو الحذف أو إضافة ماتريال · Play للقيادة'
      : 'Edit Mode: Click any item to move/rotate/scale/material/delete · Play to Drive'
  );
  const [shotsFired, setShotsFired] = useState(0);
  const [carSpeedKmh, setCarSpeedKmh] = useState(0);
  const [focusNonce, setFocusNonce] = useState(0);
  const [cameraSwitchNonce, setCameraSwitchNonce] = useState(0);

  const [fog, setFog] = useState<FogVolumeSettings>({
    enabled: false,
    color: '#D4BEA0',
    density: 0.005,
    heightOffset: -1,
    heightFalloff: -0.08,
    startDistance: 5,
    maxDistance: 62.3,
    sampleCount: 8,
    scatteringG: 0.7,
  });

  // Persist Arena items locally
  useEffect(() => {
    try {
      window.localStorage.setItem(ARENA_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota issues
    }
  }, [items]);

  // Refs synced to Three.js loop
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const projectMatsRef = useRef(project.materials);
  projectMatsRef.current = project.materials;
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;
  const activeCamIdRef = useRef(activeCameraId);
  activeCamIdRef.current = activeCameraId;
  const skyRef = useRef(skyPreset);
  skyRef.current = skyPreset;
  const fogRef = useRef(fog);
  fogRef.current = fog;
  const shootRequestRef = useRef(0);

  const engineRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    orbit: OrbitControls;
    gizmo: TransformControls;
    materialsMap: Map<string, THREE.MeshPhysicalMaterial>;
    handles: Map<string, ArenaItemHandle>;
    handleSignatures: Map<string, string>;
    hexTex: THREE.CanvasTexture;
    gizmoDragging: boolean;
    savedEditCamPos: THREE.Vector3 | null;
    savedEditTarget: THREE.Vector3 | null;
  } | null>(null);

  const toast = useCallback((msg: string) => setStatusBanner(msg), []);

  const updateItem = useCallback((id: string, patch: Partial<ArenaItem>) => {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }, []);

  const handleTransformCommit = useCallback(
    (id: string, transform: TransformData) => {
      updateItem(id, { transform });
    },
    [updateItem]
  );

  const duplicateItem = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((e) => e.id === id);
      if (!target) return prev;
      const clone: ArenaItem = {
        ...(JSON.parse(JSON.stringify(target)) as ArenaItem),
        id: makeUid('arena'),
        name: `${target.name} Copy`,
        isPlayer: target.kind === 'car' ? false : target.isPlayer,
        transform: {
          ...target.transform,
          position: [
            Number((target.transform.position[0] + 2.5).toFixed(2)),
            target.transform.position[1],
            target.transform.position[2],
          ],
        },
      };
      setSelectedId(clone.id);
      return [...prev, clone];
    });
    toast('Duplicated item');
  }, [toast]);

  const deleteItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((e) => e.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
    toast('Deleted item from Arena');
  }, [toast]);

  const toggleVisible = useCallback((id: string) => {
    setItems((prev) =>
      prev.map((e) => (e.id === id ? { ...e, visible: !e.visible } : e))
    );
  }, []);

  const applySkyPreset = useCallback((preset: SkyPreset) => {
    setSkyPreset(preset);
    setFog((prev) => ({
      ...prev,
      enabled: preset !== 'daylight',
      color: SKY_PRESETS[preset].fogDefault,
      density: preset === 'daylight' ? 0.004 : preset === 'night' ? 0.014 : 0.011,
    }));
  }, []);

  // Create & assign a brand-new PBR Material inside the shared project library
  const handleCreateMaterialForItem = useCallback(
    (itemId: string) => {
      const target = itemsRef.current.find((i) => i.id === itemId);
      const id = makeUid('mat');
      const newMat: MaterialAsset = {
        id,
        name: `${target?.name || 'Arena'} Mat`,
        baseColor: target?.accentColor && /^#[0-9a-f]{6}$/i.test(target.accentColor)
          ? target.accentColor
          : '#2563EB',
        emissive: '#000000',
        emissiveIntensity: 0,
        roughness: 0.42,
        metalness: 0.35,
        clearcoat: 0.25,
        opacity: 1,
        wireframe: false,
      };
      onAddMaterial(newMat);
      updateItem(itemId, { materialId: id });
      toast(`Created & assigned material "${newMat.name}"`);
    },
    [onAddMaterial, updateItem, toast]
  );

  const handleUpdateMaterial = useCallback(
    (matId: string, patch: Partial<MaterialAsset>) => {
      onUpdateProject({
        materials: projectRef.current.materials.map((m) =>
          m.id === matId ? { ...m, ...patch } : m
        ),
      });
    },
    [onUpdateProject]
  );
  const projectRef = useRef(project);
  projectRef.current = project;

  // Add helpers inside Arena
  const addItem = useCallback(
    (kind: ArenaItem['kind'], extra: Partial<ArenaItem> = {}, label?: string) => {
      const count = itemsRef.current.filter((i) => i.kind === kind).length + 1;
      const offset = ((count % 5) - 2) * 3.0;
      const next: ArenaItem = {
        id: makeUid('arena'),
        name: label || `${kind.replace('_', ' ')} ${count}`,
        kind,
        visible: true,
        transform: {
          position: [
            offset,
            kind === 'light' || kind === 'camera' || kind === 'drone' ? 5.2 : 0,
            kind === 'camera' ? -12 : 0,
          ],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
        },
        ...extra,
      };
      setItems((prev) => [...prev, next]);
      setSelectedId(next.id);
      setAddMenuOpen(false);
      toast(`Added "${next.name}" — drag gizmo to move or assign a material`);
    },
    [toast]
  );

  const addCar = () =>
    addItem(
      'car',
      {
        hasTurret: true,
        isPlayer: false,
        aiActive: false,
        accentColor: '#EF4444',
        materialId: project.materials[0]?.id,
      },
      `Muscle Car ${items.filter((i) => i.kind === 'car' || i.kind === 'rival_car').length + 1}`
    );

  const addCharacter = () => {
    const count = items.filter((i) => i.kind === 'character').length + 1;
    addItem(
      'character',
      {
        archetype: count % 2 === 0 ? 'knight' : 'robot',
        materialId: project.materials[0]?.id,
        accentColor: '#1E293B',
      },
      `Arena ${count % 2 === 0 ? 'Knight' : 'Bot'} ${count}`
    );
  };

  const addProp = (propKind: PropKind) => {
    const label = PROP_CATALOG.find((p) => p.kind === propKind)?.label || propKind;
    addItem(
      'prop',
      { propKind, materialId: project.materials[1]?.id || project.materials[0]?.id },
      `${label} ${items.filter((i) => i.kind === 'prop').length + 1}`
    );
  };

  const addLight = () => {
    const count = items.filter((i) => i.kind === 'light').length + 1;
    addItem(
      'light',
      {
        lightKind: 'point',
        lightColor: '#FDE68A',
        lightIntensity: 24,
        lightDistance: 24,
        lightEnabled: true,
        castShadow: false,
      },
      `Arena Light ${count}`
    );
  };

  const addCamera = () => {
    const count = items.filter((i) => i.kind === 'camera').length + 1;
    addItem(
      'camera',
      { cameraMode: 'perspective', fov: 50 },
      `Arena Camera ${count}`
    );
  };

  const handleUseCamera = useCallback((id: string) => {
    setActiveCameraId(id);
    setCameraSwitchNonce((n) => n + 1);
    toast('Switched viewport to selected camera');
  }, [toast]);

  const handleResetArena = useCallback(() => {
    const fresh = createDefaultArenaItems();
    setItems(fresh);
    setSelectedId('arena-player-car');
    setActiveCameraId('arena-main-cam');
    applySkyPreset('daylight');
    toast('Arena reset to defaults');
  }, [applySkyPreset, toast]);

  // Edit Mode Keyboard Shortcuts (G/R/S/F/Delete)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isPlaying) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === 'KeyG') setGizmoMode('translate');
      if (e.code === 'KeyR') setGizmoMode('rotate');
      if (e.code === 'KeyS') setGizmoMode('scale');
      if (e.code === 'KeyF' && selectedId) setFocusNonce((n) => n + 1);
      if ((e.code === 'Delete' || e.code === 'Backspace') && selectedId) {
        deleteItem(selectedId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isPlaying, selectedId, deleteItem]);

  // Floating Prompt Bar Command Runner
  const runPromptCommand = (rawInput?: string) => {
    const q = (rawInput ?? promptText).trim();
    if (!q) return;
    setPromptText('');
    const lower = q.toLowerCase();

    if (/dystop|purple|violet|ضباب|بنفسج/.test(lower)) {
      applySkyPreset('dystopian');
      setFog((f) => ({ ...f, enabled: true, color: '#7C22B8', density: 0.016 }));
      setFogOpen(true);
      toast('Transformed scene with dystopian purple volumetric fog');
    } else if (/dark|dramatic|red|crimson|storm|سماء|أحمر|داكن/.test(lower)) {
      applySkyPreset('crimson');
      toast('Switched skybox to Crimson Storm');
    } else if (/night|flood|ليل/.test(lower)) {
      applySkyPreset('night');
      toast('Switched to Night Floodlights');
    } else if (/day|blue|نهار/.test(lower)) {
      applySkyPreset('daylight');
      toast('Restored Daylight Blue skybox');
    } else if (/crowd|robot|audience|حشد|روبوت|جمهور/.test(lower)) {
      const mood = /boo|angry|غاضب/.test(lower)
        ? 'booing'
        : /hype|wild|حماس/.test(lower)
          ? 'hyped'
          : 'cheering';
      setItems((prev) => {
        const exists = prev.some((i) => i.kind === 'crowd');
        if (exists) {
          return prev.map((i) =>
            i.kind === 'crowd' ? { ...i, visible: true, crowdMood: mood } : i
          );
        }
        return [
          ...prev,
          {
            id: makeUid('crowd'),
            name: 'Robot Audience (120)',
            kind: 'crowd',
            visible: true,
            crowdMood: mood,
            transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
          },
        ];
      });
      toast(`Robot audience mood: ${mood}`);
    } else if (/gun|turret|shoot|aim|سلاح|مدفع/.test(lower)) {
      setItems((prev) =>
        prev.map((i) => (i.kind === 'car' ? { ...i, hasTurret: true } : i))
      );
      setScriptOpen(true);
      setIsPlaying(true);
      shootRequestRef.current += 1;
      toast('Roof turret mounted — Play Mode active (Click or F to fire)');
    } else if (/shield|hex|درع/.test(lower)) {
      setItems((prev) =>
        prev.map((i) =>
          i.kind === 'hex_shield' ? { ...i, visible: !i.visible } : i
        )
      );
      toast('Toggled Hexagon Energy Shield dome');
    } else if (/gate|door|بوابة|باب/.test(lower)) {
      setItems((prev) =>
        prev.map((i) => (i.kind === 'gate' ? { ...i, gateOpen: !i.gateOpen } : i))
      );
      toast('Toggled triumphal entry gate animation');
    } else if (/banner|flag|راي|علم/.test(lower)) {
      setItems((prev) =>
        prev.map((i) => (i.kind === 'banners' ? { ...i, visible: !i.visible } : i))
      );
      toast('Toggled Colosseum imperial banners');
    } else if (/add.*car|سيار/.test(lower)) {
      addCar();
    } else if (/add.*light|إضاءة|ضوء|نور/.test(lower)) {
      addLight();
    } else if (/add.*cam|كاميرا/.test(lower)) {
      addCamera();
    } else if (/add.*drone|درون/.test(lower)) {
      addItem('drone', { aiActive: true, accentColor: '#38BDF8' }, 'Arena Drone');
    } else if (/add.*statue|تمثال/.test(lower)) {
      addItem('statue', { accentColor: '#C8B296' }, 'Emperor Statue');
    } else if (/add.*tower|برج/.test(lower)) {
      addItem('floodlight', {}, 'Floodlight Tower');
    } else if (/play|drive|لعب|قيادة/.test(lower)) {
      setIsPlaying(true);
      toast('Drive Mode active — WASD to drive, Shift boost, Click/F to shoot');
    } else {
      toast(`Applied command: "${q}"`);
    }
  };

  // Mount Three.js scene ONCE
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(Math.max(300, container.clientWidth), Math.max(300, container.clientHeight));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    const skyFog = new THREE.FogExp2('#D4BEA0', 0);
    scene.fog = skyFog;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      52,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.15,
      260
    );
    camera.position.set(0, 12, -26);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.enableDamping = !isSoftwareGl;
    orbit.dampingFactor = 0.07;
    orbit.maxPolarAngle = Math.PI * 0.488;
    orbit.minDistance = 4;
    orbit.maxDistance = 68;
    orbit.target.set(0, 2, 0);
    orbit.update();

    const gizmo = new TransformControls(camera, renderer.domElement);
    gizmo.setSize(0.95);
    scene.add(gizmo.getHelper());

    // Skybox Dome
    let currentSkyKey: SkyPreset = skyRef.current;
    let skyTex = createSkyTexture(currentSkyKey);
    const skyDomeMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(130, 28, 18), skyDomeMat);
    scene.add(skyDome);

    // Base Hemisphere Fill
    const hemi = new THREE.HemisphereLight('#FFF6E8', '#8F6F49', 0.9);
    scene.add(hemi);

    // Arena Sandy Ground Floor
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const sandTex = createSandTexture(maxAniso);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(ARENA_RADIUS + 4, 48),
      new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const hexTex = createHexShieldTexture();

    // Laser projectile pool
    const bullets: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number }[] = [];
    const bulletGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.35, 6);
    bulletGeo.rotateX(Math.PI / 2);
    const bulletMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });

    const fireTurret = () => {
      const ctx = engineRef.current;
      if (!ctx) return;
      const pEnt = itemsRef.current.find(
        (i) => (i.kind === 'car' || i.kind === 'rival_car') && i.isPlayer && i.visible
      );
      if (!pEnt || !pEnt.hasTurret) return;
      const ph = ctx.handles.get(pEnt.id);
      if (!ph?.carRig) return;
      ph.carRig.muzzleFlash.getWorldPosition(_muzzleWorld);
      ph.carRig.turretPivot.getWorldQuaternion(_muzzleQuat);
      _bulletDir.set(0, 0, 1).applyQuaternion(_muzzleQuat).normalize();
      const mesh = new THREE.Mesh(bulletGeo, bulletMat);
      mesh.position.copy(_muzzleWorld);
      mesh.quaternion.copy(_muzzleQuat);
      scene.add(mesh);
      bullets.push({ mesh, vel: _bulletDir.clone().multiplyScalar(48), life: 1.5 });
      ph.carRig.muzzleFlash.visible = true;
      window.setTimeout(() => {
        if (ph.carRig) ph.carRig.muzzleFlash.visible = false;
      }, 65);
      setShotsFired((n) => n + 1);
    };

    // Gizmo dragging sync back to React state
    gizmo.addEventListener('dragging-changed', (ev) => {
      const dragging = Boolean(ev.value);
      orbit.enabled = !dragging;
      if (engineRef.current) engineRef.current.gizmoDragging = dragging;
      if (!dragging && gizmo.object && selectedIdRef.current) {
        const obj = gizmo.object;
        handleTransformCommit(selectedIdRef.current, {
          position: [
            Number(obj.position.x.toFixed(2)),
            Number(obj.position.y.toFixed(2)),
            Number(obj.position.z.toFixed(2)),
          ],
          rotation: [
            Number(THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(1)),
            Number(THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(1)),
            Number(THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(1)),
          ],
          scale: [
            Number(obj.scale.x.toFixed(2)),
            Number(obj.scale.y.toFixed(2)),
            Number(obj.scale.z.toFixed(2)),
          ],
        });
      }
    });

    // Pointer input (click to select in Edit Mode, click to shoot in Play Mode)
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      keys.add(e.code);
      if (
        isPlayingRef.current &&
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)
      ) {
        e.preventDefault();
      }
      if (isPlayingRef.current && e.code === 'KeyF') fireTurret();
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onBlur = () => keys.clear();
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);

    let downX = 0;
    let downY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      if (engineRef.current?.gizmoDragging) return;
      if (isPlayingRef.current) {
        if (e.button === 0) fireTurret();
        return;
      }
      // Raycast selectable arena objects (skip giant ground/skyDome)
      const rect = renderer.domElement.getBoundingClientRect();
      _mouseNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouseNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_mouseNDC, camera);
      const pickRoots: THREE.Object3D[] = [];
      engineRef.current?.handles.forEach((h) => {
        if (h.root.visible && h.kind !== 'hex_shield') pickRoots.push(h.root);
      });
      const hits = _raycaster.intersectObjects(pickRoots, true);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.arenaItemId as string | undefined;
        if (hitId) {
          setSelectedId(hitId);
          return;
        }
      }
      setSelectedId(null);
    };
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    engineRef.current = {
      renderer,
      scene,
      camera,
      orbit,
      gizmo,
      materialsMap: new Map(),
      handles: new Map(),
      handleSignatures: new Map(),
      hexTex,
      gizmoDragging: false,
      savedEditCamPos: null,
      savedEditTarget: null,
    };

    const resizeObs = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    let carSpeed = 0;
    let carYaw = 0;
    let steerAngle = 0;
    let lastShootNonce = shootRequestRef.current;
    let lastTime = performance.now();
    let uiTick = 0;
    let rafId = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!sync) {
          rafId = window.setTimeout(cb, 80);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          rafId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          rafId = window.setTimeout(cb, 80);
        }
      };
      rafId = window.setTimeout(poll, 5);
    };

    const tick = (now?: number) => {
      const curNow = now ?? performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (curNow - lastTime) / 1000));
      lastTime = curNow;

      const ctx = engineRef.current;
      if (!ctx) return;

      // Skybox sync
      if (skyRef.current !== currentSkyKey) {
        currentSkyKey = skyRef.current;
        const old = skyTex;
        skyTex = createSkyTexture(currentSkyKey);
        skyDomeMat.map = skyTex;
        skyDomeMat.needsUpdate = true;
        old.dispose();
        hemi.intensity = SKY_PRESETS[currentSkyKey].hemiInt;
      }

      // Fog volume sync
      const f = fogRef.current;
      skyFog.color.set(f.color);
      skyFog.density = f.enabled ? f.density : 0;

      // Animate hex shield UV scroll
      hexTex.offset.y += dt * 0.08;

      // Animate Triumphal Gate door
      for (const item of itemsRef.current) {
        const h = ctx.handles.get(item.id);
        if (!h) continue;
        if (h.gateDoor) {
          const targetY = item.gateOpen ? 7.8 : 3.1;
          h.gateDoor.position.y = THREE.MathUtils.lerp(h.gateDoor.position.y, targetY, dt * 3.5);
        }
        if (h.crowdBots && item.visible) {
          const mood = item.crowdMood || 'cheering';
          const bounceSpeed = mood === 'hyped' ? 9.5 : mood === 'cheering' ? 5.2 : mood === 'booing' ? 2.2 : 1.5;
          const bounceAmp = mood === 'hyped' ? 0.34 : mood === 'cheering' ? 0.16 : 0.04;
          const visorColor = mood === 'booing' ? '#EF4444' : mood === 'hyped' ? '#38BDF8' : '#FDE047';
          for (let i = 0; i < h.crowdBots.length; i++) {
            const bot = h.crowdBots[i];
            const wave = Math.sin(curNow * 0.001 * bounceSpeed + bot.phase);
            bot.group.position.y = bot.baseY + Math.max(0, wave) * bounceAmp;
            const armRot = mood === 'booing' ? -0.35 : mood === 'idle' ? 0.1 : -2.6 + wave * 0.45;
            bot.lArm.rotation.x = armRot;
            bot.rArm.rotation.x = armRot;
            bot.visor.color.set(visorColor);
          }
        }
      }

      if (shootRequestRef.current !== lastShootNonce) {
        lastShootNonce = shootRequestRef.current;
        fireTurret();
      }

      // PLAY / DRIVE MODE
      if (isPlayingRef.current) {
        const playerItem = itemsRef.current.find(
          (i) => (i.kind === 'car' || i.kind === 'rival_car') && i.isPlayer && i.visible
        );
        const pHandle = playerItem ? ctx.handles.get(playerItem.id) : null;
        if (playerItem && pHandle?.carRig) {
          const throttle =
            (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
            (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
          const steerInput =
            (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) -
            (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
          const boost = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 1.45 : 1;

          if (throttle !== 0) carSpeed += throttle * 20 * boost * dt;
          else carSpeed *= Math.pow(0.22, dt);
          carSpeed = Math.max(-10, Math.min(22 * boost, carSpeed));
          steerAngle = THREE.MathUtils.lerp(steerAngle, steerInput * 0.55, Math.min(1, dt * 8));

          if (Math.abs(carSpeed) > 0.35) {
            const dirSign = carSpeed >= 0 ? 1 : -1;
            carYaw += steerAngle * dirSign * Math.min(1, Math.abs(carSpeed) / 7) * 2.1 * dt;
          }
          pHandle.root.position.x += Math.sin(carYaw) * carSpeed * dt;
          pHandle.root.position.z += Math.cos(carYaw) * carSpeed * dt;
          const dist = Math.hypot(pHandle.root.position.x, pHandle.root.position.z);
          if (dist > ARENA_RADIUS - 3) {
            pHandle.root.position.x = (pHandle.root.position.x / dist) * (ARENA_RADIUS - 3);
            pHandle.root.position.z = (pHandle.root.position.z / dist) * (ARENA_RADIUS - 3);
            carSpeed *= 0.45;
          }
          pHandle.root.rotation.y = carYaw;
          pHandle.carRig.chassisTilt.rotation.z = THREE.MathUtils.lerp(
            pHandle.carRig.chassisTilt.rotation.z,
            -steerAngle * (carSpeed / 16) * 0.16,
            dt * 8
          );
          pHandle.carRig.chassisTilt.rotation.x = THREE.MathUtils.lerp(
            pHandle.carRig.chassisTilt.rotation.x,
            -throttle * 0.045,
            dt * 8
          );
          for (const fw of pHandle.carRig.frontWheels) fw.rotation.y = steerAngle;
          for (const w of pHandle.carRig.allWheels) w.rotation.x += carSpeed * dt * 1.9;

          if (playerItem.hasTurret) {
            _raycaster.setFromCamera(_mouseNDC, camera);
            const hit = _raycaster.intersectObject(floor);
            if (hit.length > 0) {
              _aimPoint.copy(hit[0].point);
              const dx = _aimPoint.x - pHandle.root.position.x;
              const dz = _aimPoint.z - pHandle.root.position.z;
              pHandle.carRig.turretPivot.rotation.y = Math.atan2(dx, dz) - carYaw;
            }
          }

          // Active chase cam
          const activeCam = itemsRef.current.find((i) => i.id === activeCamIdRef.current);
          if (!activeCam || activeCam.cameraMode === 'follow') {
            _camGoal.set(
              pHandle.root.position.x - Math.sin(carYaw) * 11.2,
              pHandle.root.position.y + 5.2,
              pHandle.root.position.z - Math.cos(carYaw) * 11.2
            );
            _lookGoal.set(
              pHandle.root.position.x + Math.sin(carYaw) * 3.5,
              1.6,
              pHandle.root.position.z + Math.cos(carYaw) * 3.5
            );
            camera.position.lerp(_camGoal, Math.min(1, dt * 4.5));
            orbit.target.lerp(_lookGoal, Math.min(1, dt * 6));
          }
        }

        // AI patrol cars & drones in Play Mode
        const t = curNow * 0.00055;
        for (const item of itemsRef.current) {
          const h = ctx.handles.get(item.id);
          if (!h || !item.visible || !item.aiActive) continue;
          if ((item.kind === 'rival_car' || item.kind === 'car') && !item.isPlayer && h.carRig) {
            const rx = Math.cos(t) * 14.5;
            const rz = Math.sin(t * 1.15) * 12.5;
            const nx = Math.cos(t + 0.05) * 14.5;
            const nz = Math.sin((t + 0.05) * 1.15) * 12.5;
            h.root.position.set(rx, 0, rz);
            h.root.rotation.y = Math.atan2(nx - rx, nz - rz);
            for (const w of h.carRig.allWheels) w.rotation.x += dt * 14;
          } else if (item.kind === 'drone') {
            h.root.position.set(Math.sin(t * 2.1) * 11, 6.2 + Math.sin(t * 4) * 0.8, Math.cos(t * 2.1) * 11);
            h.root.lookAt(0, 1.0, 0);
          }
        }
      }

      // Projectiles update
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.mesh.position.addScaledVector(b.vel, dt);
        b.life -= dt;
        if (b.life <= 0 || Math.hypot(b.mesh.position.x, b.mesh.position.z) > ARENA_RADIUS + 3) {
          scene.remove(b.mesh);
          bullets.splice(i, 1);
        }
      }

      orbit.update();
      renderer.render(scene, camera);

      uiTick += dt;
      if (uiTick > 0.2 && isPlayingRef.current) {
        uiTick = 0;
        setCarSpeedKmh(Math.round(Math.abs(carSpeed) * 5.8));
      }

      if (isSoftwareGl) afterDraw(() => tick());
      else rafId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(() => tick());
    else rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(rafId);
      resizeObs.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      engineRef.current?.handles.forEach((h) => h.dispose());
      engineRef.current?.materialsMap.forEach((m) => m.dispose());
      gizmo.dispose();
      orbit.dispose();
      envTex.dispose();
      skyTex.dispose();
      sandTex.dispose();
      hexTex.dispose();
      renderer.dispose();
      engineRef.current = null;
    };
  }, [handleTransformCommit]);

  // Synchronize React state (materials + items + gizmo) into Three.js live
  useEffect(() => {
    const ctx = engineRef.current;
    if (!ctx) return;

    // 1. Sync shared project materials
    const validMatIds = new Set(project.materials.map((m) => m.id));
    ctx.materialsMap.forEach((mat, id) => {
      if (!validMatIds.has(id)) {
        mat.dispose();
        ctx.materialsMap.delete(id);
      }
    });
    for (const asset of project.materials) {
      const existing = ctx.materialsMap.get(asset.id);
      if (existing) {
        existing.color.set(asset.baseColor);
        existing.emissive.set(asset.emissive);
        existing.emissiveIntensity = asset.emissiveIntensity;
        existing.roughness = asset.roughness;
        existing.metalness = asset.metalness;
        existing.clearcoat = asset.clearcoat;
        existing.transparent = asset.opacity < 0.99;
        existing.opacity = asset.opacity;
        existing.wireframe = asset.wireframe;
        existing.needsUpdate = true;
      } else {
        ctx.materialsMap.set(asset.id, createThreeMaterial(asset));
      }
    }

    // 2. Remove deleted items
    const validIds = new Set(items.map((i) => i.id));
    ctx.handles.forEach((handle, id) => {
      if (!validIds.has(id)) {
        if (ctx.gizmo.object === handle.root) ctx.gizmo.detach();
        ctx.scene.remove(handle.root);
        handle.dispose();
        ctx.handles.delete(id);
        ctx.handleSignatures.delete(id);
      }
    });

    // 3. Create or update items
    for (const item of items) {
      const sig = JSON.stringify({
        kind: item.kind,
        materialId: item.materialId || '',
        accentColor: item.accentColor || '',
        propKind: item.propKind || '',
        archetype: item.archetype || '',
        hasTurret: item.hasTurret ?? false,
        lightKind: item.lightKind || '',
        lightColor: item.lightColor || '',
        lightIntensity: item.lightIntensity ?? 0,
        lightDistance: item.lightDistance ?? 0,
        lightEnabled: item.lightEnabled ?? true,
        castShadow: item.castShadow ?? false,
        shieldOpacity: item.shieldOpacity ?? 0.38,
      });

      const prevSig = ctx.handleSignatures.get(item.id);
      let handle = ctx.handles.get(item.id);
      if (!handle || prevSig !== sig) {
        if (handle) {
          if (ctx.gizmo.object === handle.root) ctx.gizmo.detach();
          ctx.scene.remove(handle.root);
          handle.dispose();
        }
        handle = buildArenaItemHandle(item, ctx.materialsMap, project.materials, ctx.hexTex);
        ctx.scene.add(handle.root);
        ctx.handles.set(item.id, handle);
        ctx.handleSignatures.set(item.id, sig);
      } else if (!ctx.gizmoDragging && !isPlaying) {
        applyArenaTransform(handle.root, item);
      }

      handle.root.visible = item.visible;
      if (handle.helperMesh) {
        handle.helperMesh.visible = !isPlaying;
      }
    }

    // 4. Attach TransformControls gizmo in Edit Mode
    if (isPlaying || !selectedId) {
      ctx.gizmo.detach();
    } else {
      const target = ctx.handles.get(selectedId);
      if (target) ctx.gizmo.attach(target.root);
      else ctx.gizmo.detach();
    }
  }, [items, project.materials, selectedId, isPlaying]);

  // Switch Gizmo mode
  useEffect(() => {
    engineRef.current?.gizmo.setMode(gizmoMode);
  }, [gizmoMode]);

  // Enter / Exit Play Mode cleanly (restoring Edit Mode positions)
  useEffect(() => {
    const ctx = engineRef.current;
    if (!ctx) return;
    if (isPlaying) {
      ctx.savedEditCamPos = ctx.camera.position.clone();
      ctx.savedEditTarget = ctx.orbit.target.clone();
      ctx.gizmo.detach();
    } else {
      setCarSpeedKmh(0);
      for (const item of itemsRef.current) {
        const h = ctx.handles.get(item.id);
        if (h) applyArenaTransform(h.root, item);
      }
      if (ctx.savedEditCamPos && ctx.savedEditTarget) {
        ctx.camera.position.copy(ctx.savedEditCamPos);
        ctx.orbit.target.copy(ctx.savedEditTarget);
        ctx.orbit.update();
      }
    }
  }, [isPlaying]);

  // Focus selected item (F)
  useEffect(() => {
    if (focusNonce === 0 || !selectedId) return;
    const ctx = engineRef.current;
    const h = ctx?.handles.get(selectedId);
    if (!ctx || !h) return;
    const target = h.root.position.clone();
    target.y += 1.4;
    ctx.orbit.target.copy(target);
    ctx.camera.position.set(target.x + 10, target.y + 6, target.z - 12);
    ctx.orbit.update();
  }, [focusNonce, selectedId]);

  // Switch viewport camera to selected Arena camera
  useEffect(() => {
    if (cameraSwitchNonce === 0) return;
    const ctx = engineRef.current;
    const camItem = itemsRef.current.find((i) => i.id === activeCameraId && i.kind === 'camera');
    if (!ctx || !camItem) return;
    ctx.camera.fov = camItem.fov ?? 52;
    ctx.camera.updateProjectionMatrix();
    ctx.camera.position.set(...camItem.transform.position);
    ctx.orbit.target.set(0, 1.8, 0);
    ctx.orbit.update();
  }, [cameraSwitchNonce, activeCameraId]);

  const selectedItem = items.find((i) => i.id === selectedId) ?? null;

  return (
    <section className="space-y-3">
      {/* Compact Arena Editor Toolbar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Gizmo + Add Anything */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F0F2F5]">
            {(
              [
                ['translate', 'Move', Move],
                ['rotate', 'Rotate', RotateCw],
                ['scale', 'Scale', Maximize2],
              ] as const
            ).map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                disabled={isPlaying}
                onClick={() => setGizmoMode(mode)}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-medium cursor-pointer disabled:opacity-40 ${
                  gizmoMode === mode
                    ? 'bg-white text-[#111827] shadow-sm font-semibold'
                    : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          <div className="h-5 w-px bg-[#E2E5EA] hidden sm:block" />

          <button
            type="button"
            disabled={isPlaying}
            onClick={addCar}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
          >
            <Car className="w-3.5 h-3.5 text-[#EF4444]" />
            <span>+ Car</span>
          </button>

          <button
            type="button"
            disabled={isPlaying}
            onClick={addCharacter}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>+ Character</span>
          </button>

          <div className="relative">
            <button
              type="button"
              disabled={isPlaying}
              onClick={() => setAddMenuOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
            >
              <Box className="w-3.5 h-3.5 text-[#475569]" />
              <span>+ Object</span>
            </button>
            {addMenuOpen && (
              <div
                onMouseLeave={() => setAddMenuOpen(false)}
                className="absolute left-0 top-full mt-1.5 z-50 w-44 rounded-lg bg-white border border-[#D8DCE3] shadow-lg p-1 grid grid-cols-1 max-h-72 overflow-y-auto"
              >
                <button
                  type="button"
                  onClick={() => addItem('drone', { aiActive: true, accentColor: '#38BDF8' }, 'Arena Drone')}
                  className="text-left px-2.5 py-1.5 rounded text-xs text-[#111827] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
                >
                  Arena Drone
                </button>
                <button
                  type="button"
                  onClick={() => addItem('statue', { accentColor: '#C8B296' }, 'Emperor Statue')}
                  className="text-left px-2.5 py-1.5 rounded text-xs text-[#111827] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
                >
                  Emperor Statue
                </button>
                <button
                  type="button"
                  onClick={() => addItem('floodlight', {}, 'Floodlight Tower')}
                  className="text-left px-2.5 py-1.5 rounded text-xs text-[#111827] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
                >
                  Floodlight Tower
                </button>
                <button
                  type="button"
                  onClick={() => addItem('gate', { gateOpen: false, accentColor: '#DEC592' }, 'Entry Gate')}
                  className="text-left px-2.5 py-1.5 rounded text-xs text-[#111827] hover:bg-[#EFF6FF] hover:text-[#2563EB] cursor-pointer"
                >
                  Triumphal Gate
                </button>
                <div className="my-1 border-t border-[#ECEEF2]" />
                {PROP_CATALOG.map((p) => (
                  <button
                    key={p.kind}
                    type="button"
                    onClick={() => addProp(p.kind)}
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
            disabled={isPlaying}
            onClick={addLight}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
          >
            <Sun className="w-3.5 h-3.5 text-[#D97706]" />
            <span>+ Light</span>
          </button>

          <button
            type="button"
            disabled={isPlaying}
            onClick={addCamera}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
          >
            <Camera className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>+ Camera</span>
          </button>
        </div>

        {/* Right: Skybox, Fog, Script, Play/Stop */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFogOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border cursor-pointer ${
              fogOpen ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]' : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
            }`}
          >
            <CloudFog className="w-3.5 h-3.5" />
            <span>Fog</span>
          </button>

          <button
            type="button"
            onClick={() => setScriptOpen((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-medium border cursor-pointer ${
              scriptOpen ? 'bg-[#111827] text-white border-[#111827]' : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Script</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying((p) => {
                const next = !p;
                toast(
                  next
                    ? 'Drive Mode: WASD to drive · Shift boost · Mouse aim · Click/F shoot'
                    : 'Edit Mode: Click any item to move, rotate, scale, assign material, or delete'
                );
                return next;
              });
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              isPlaying ? 'bg-[#111827] text-white' : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
            }`}
          >
            {isPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* 3-Column Editable Arena IDE */}
      <div className="grid grid-cols-1 lg:grid-cols-[248px_1fr_288px] gap-4 items-stretch">
        <div className="order-2 lg:order-1 lg:h-[620px]">
          <ArenaHierarchyPanel
            items={items}
            selectedId={selectedId}
            activeCameraId={activeCameraId}
            onSelect={setSelectedId}
            onToggleVisible={toggleVisible}
            onDuplicate={duplicateItem}
            onDelete={deleteItem}
          />
        </div>

        {/* Center 3D Viewport + Floating Prompt Bar */}
        <div className="order-1 lg:order-2 relative rounded-xl bg-[#181B22] border border-[#E2E5EA] overflow-hidden h-[520px] lg:h-[620px]">
          <div ref={containerRef} className="w-full h-full cursor-crosshair" />

          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-lg bg-[#111827]/92 border border-white/15 px-3 py-1 text-[11px] font-code text-white tabular-nums">
            <span>{isPlaying ? `DRIVE · ${carSpeedKmh} km/h · Shots ${shotsFired}` : `EDIT · ${items.length} items`}</span>
          </div>

          <div className="pointer-events-none absolute top-11 left-3 max-w-[70%] rounded-md bg-[#111827]/85 px-2.5 py-1 text-[10px] text-white/85 truncate">
            {statusBanner}
          </div>

          {/* Script Overlay (CameraAimController.cs) */}
          {scriptOpen && (
            <div className="absolute top-20 left-3 w-[320px] max-w-[90%] rounded-xl bg-[#16191F] border border-white/15 text-[#E5E7EB] shadow-2xl overflow-hidden z-20">
              <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between text-xs">
                <span className="font-code font-semibold">CameraAimController.cs</span>
                <button type="button" onClick={() => setScriptOpen(false)} className="text-white/60 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <pre dir="ltr" className="p-3 font-code text-[10px] leading-5 overflow-auto max-h-[280px]">
                {CAMERA_AIM_SCRIPT}
              </pre>
            </div>
          )}

          {/* Dark Volumetric Fog Volume Inspector Overlay */}
          {fogOpen && (
            <div className="absolute top-3 right-3 w-[260px] rounded-xl bg-[#272729] border border-white/15 text-[#F3F4F6] shadow-2xl p-3 space-y-2 text-xs z-20">
              <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                <label className="flex items-center gap-2 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fog.enabled}
                    onChange={(e) => setFog((p) => ({ ...p, enabled: e.target.checked }))}
                    className="accent-[#38BDF8]"
                  />
                  <span>Volumetric Fog Volume</span>
                </label>
                <button type="button" onClick={() => setFogOpen(false)} className="text-white/60 hover:text-white cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-white/75">Fog Color</span>
                <div className="flex items-center gap-1">
                  {['#B3392A', '#7C22B8', '#D4BEA0'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setFog((p) => ({ ...p, color: c, enabled: true }))}
                      className="w-4 h-4 rounded border border-white/30 cursor-pointer"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                  <input
                    type="color"
                    value={fog.color}
                    onChange={(e) => setFog((p) => ({ ...p, color: e.target.value, enabled: true }))}
                    className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                  />
                </div>
              </div>
              {(
                [
                  ['density', 'Fog Density', 0, 0.05, 0.001],
                  ['heightOffset', 'Height Offset', -5, 5, 0.1],
                  ['heightFalloff', 'Height Falloff', -0.5, 0.5, 0.01],
                  ['startDistance', 'Start Distance', 0, 25, 0.5],
                  ['maxDistance', 'Max Distance', 20, 120, 0.5],
                  ['sampleCount', 'Sample Count', 2, 16, 1],
                  ['scatteringG', 'Scattering G', 0, 1, 0.05],
                ] as const
              ).map(([key, label, min, max, step]) => (
                <div key={key} className="grid grid-cols-[1fr_64px] items-center gap-2">
                  <span className="text-white/75 truncate text-[11px]">{label}</span>
                  <input
                    type="number"
                    min={min}
                    max={max}
                    step={step}
                    value={fog[key]}
                    onChange={(e) => setFog((p) => ({ ...p, [key]: Number(e.target.value) }))}
                    className="px-1.5 py-0.5 rounded bg-[#1A1A1C] border border-white/15 font-code text-[11px] text-right tabular-nums text-white"
                  />
                </div>
              ))}
            </div>
          )}

          {/* Floating Dark Prompt Bar */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(520px,92%)] z-20">
            {quickMenuOpen && (
              <div className="mb-2 rounded-xl bg-[#11151E] border border-white/15 p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-xs text-white/90 shadow-2xl">
                {[
                  ['Crimson Sky', Sun, () => runPromptCommand('Change skybox to crimson')],
                  ['Dystopian Fog', CloudFog, () => runPromptCommand('Transform with dystopian fog')],
                  ['Spawn Crowd', Bot, () => runPromptCommand('Spawn cheering robots')],
                  ['Hex Shield', Shield, () => runPromptCommand('Toggle hexagon shield')],
                  ['Banners', Flag, () => runPromptCommand('Toggle banners')],
                  ['Open Gate', DoorOpen, () => runPromptCommand('Open entry gate')],
                  ['Add Car', Car, () => addCar()],
                  ['Add Light', Sun, () => addLight()],
                  ['Add Camera', Camera, () => addCamera()],
                  ['Mount Turret', Crosshair, () => runPromptCommand('Add a gun to the roof')],
                  ['Audience Booing', Bot, () => runPromptCommand('Audience mood booing')],
                  ['Play / Drive', Sparkles, () => runPromptCommand('Play drive')],
                ].map(([lbl, Icon, fn]) => {
                  const IconComp = Icon as typeof Sun;
                  return (
                    <button
                      key={lbl as string}
                      type="button"
                      onClick={() => {
                        (fn as () => void)();
                        setQuickMenuOpen(false);
                      }}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 text-left cursor-pointer"
                    >
                      <IconComp className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                      <span className="truncate">{lbl as string}</span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="rounded-xl bg-[#0F131A]/95 border border-white/20 px-3 py-2 shadow-2xl flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuickMenuOpen((v) => !v)}
                className="w-8 h-8 rounded-lg border border-white/20 bg-white/5 hover:bg-white/15 flex items-center justify-center text-white cursor-pointer shrink-0"
                title="Quick commands"
              >
                <Plus className="w-4 h-4" />
              </button>
              <input
                dir="ltr"
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && runPromptCommand()}
                placeholder="Build, add car/light/camera, change sky, toggle shield..."
                className="flex-1 min-w-0 bg-transparent text-white placeholder-white/50 text-xs sm:text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => runPromptCommand()}
                className="w-8 h-8 rounded-lg border border-white/40 bg-white/10 hover:bg-[#2563EB] flex items-center justify-center text-white cursor-pointer shrink-0 transition-colors"
                title="Run command"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Arena Inspector (Transforms + Material Library + Light/Cam/Crowd) */}
        <div className="order-3 lg:h-[620px]">
          <ArenaInspectorPanel
            item={selectedItem}
            materials={project.materials}
            skyPreset={skyPreset}
            fog={fog}
            onChangeSky={applySkyPreset}
            onChangeFog={setFog}
            onUpdateItem={updateItem}
            onDuplicate={duplicateItem}
            onDelete={deleteItem}
            onFocus={() => setFocusNonce((n) => n + 1)}
            onUseCamera={handleUseCamera}
            onCreateMaterialForItem={handleCreateMaterialForItem}
            onUpdateMaterial={handleUpdateMaterial}
            onSendToEditor={
              onSendToEditor
                ? (it) => {
                    onSendToEditor(it);
                    toast(`Sent "${it.name}" to Main Editor`);
                  }
                : undefined
            }
            onResetArena={handleResetArena}
          />
        </div>
      </div>
    </section>
  );
}
