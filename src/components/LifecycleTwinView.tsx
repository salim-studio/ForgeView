import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  Globe2,
  Layers,
  Network,
  Plus,
  ScanLine,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  computeDataIntegrityScore,
  exportLifecycleCsv,
  INITIAL_LIFECYCLE_STATE,
  type AssetStatus,
  type DataLayerKey,
  type IndustrialAsset,
  type LifecyclePhase,
  type LifecycleWorkspaceState,
} from '../data/lifecycleData';
import { createArchitecturalGridTexture } from '../three/proceduralTextures';
import { SceneOverlayController } from '../three/sceneOverlayController';
import { makeUid } from '../data/forgePresets';
import { ForgeProject, GizmoMode, Language, MaterialAsset } from '../types/forge';
import { OverlayObject } from '../types/sceneOverlay';
import { SceneOverlayPanel } from './SceneOverlayPanel';
import { downloadTextFile } from '../utils/roboticsFormats';

const LIFECYCLE_STORAGE_KEY = 'forgeview-lifecycle-twin-v1';

function loadLifecycleState(): LifecycleWorkspaceState {
  if (typeof window === 'undefined') return INITIAL_LIFECYCLE_STATE;
  try {
    const raw = window.localStorage.getItem(LIFECYCLE_STORAGE_KEY);
    if (!raw) return INITIAL_LIFECYCLE_STATE;
    const parsed = JSON.parse(raw) as LifecycleWorkspaceState;
    if (parsed && Array.isArray(parsed.assets) && parsed.assets.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore corrupted saved state.
  }
  return INITIAL_LIFECYCLE_STATE;
}

const STATUS_COLOR: Record<AssetStatus, string> = {
  operational: '#10B981',
  review: '#F59E0B',
  turnaround_hold: '#EF4444',
};

const STATUS_LABEL: Record<AssetStatus, string> = {
  operational: 'Operational',
  review: 'Needs Review',
  turnaround_hold: 'Turnaround Hold',
};

type RightTab = 'pid' | 'inspect' | 'safety' | 'turnaround';

interface LifecycleTwinViewProps {
  language: Language;
  project?: ForgeProject;
  onAddMaterial?: (mat: MaterialAsset) => void;
  onUpdateProject?: (patch: Partial<ForgeProject>) => void;
  onSendOverlayToEditor?: (item: OverlayObject) => void;
}

const LIFECYCLE_OVERLAY_KEY = 'forgeview-lifecycle-overlay-v1';

export function LifecycleTwinView({
  language,
  project,
  onAddMaterial,
  onUpdateProject,
  onSendOverlayToEditor,
}: LifecycleTwinViewProps) {
  const isAr = language === 'ar';
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayCtrlRef = useRef<SceneOverlayController | null>(null);
  const sharedMaterials = project?.materials ?? [];

  const [overlayItems, setOverlayItems] = useState<OverlayObject[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(LIFECYCLE_OVERLAY_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as OverlayObject[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore corrupt data
    }
    return [];
  });
  const [overlaySelectedId, setOverlaySelectedId] = useState<string | null>(null);
  const [overlayGizmoMode, setOverlayGizmoMode] = useState<GizmoMode>('translate');

  useEffect(() => {
    try {
      window.localStorage.setItem(LIFECYCLE_OVERLAY_KEY, JSON.stringify(overlayItems));
    } catch {
      // Ignore quota errors
    }
  }, [overlayItems]);

  useEffect(() => {
    overlayCtrlRef.current?.sync(overlayItems, sharedMaterials, overlaySelectedId);
  }, [overlayItems, sharedMaterials, overlaySelectedId]);

  useEffect(() => {
    overlayCtrlRef.current?.setGizmoMode(overlayGizmoMode);
  }, [overlayGizmoMode]);

  const [state, setState] = useState<LifecycleWorkspaceState>(loadLifecycleState);
  const [selectedAssetId, setSelectedAssetId] = useState<string>('asset-v101');
  const [layers, setLayers] = useState<Record<DataLayerKey, boolean>>({
    cad: true,
    reality: false,
    geospatial: false,
    pid: true,
  });
  const [showSafetyZones, setShowSafetyZones] = useState(true);
  const [rightTab, setRightTab] = useState<RightTab>('pid');

  // Form drafts
  const [newInspection, setNewInspection] = useState('');
  const [newSafetyTitle, setNewSafetyTitle] = useState('');
  const [newSafetySev, setNewSafetySev] = useState<'low' | 'medium' | 'high'>('medium');
  const [newTaskTitle, setNewTaskTitle] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(LIFECYCLE_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors.
    }
  }, [state]);

  const selectedAsset = useMemo(
    () => state.assets.find((a) => a.id === selectedAssetId) ?? state.assets[0],
    [state.assets, selectedAssetId]
  );

  const integrityScore = useMemo(() => computeDataIntegrityScore(state), [state]);
  const turnaroundDone = state.turnaroundTasks.filter((t) => t.done).length;
  const turnaroundPct =
    state.turnaroundTasks.length > 0
      ? Math.round((turnaroundDone / state.turnaroundTasks.length) * 100)
      : 100;
  const openSafetyCount = state.safetyItems.filter((s) => !s.resolved).length;

  // Refs for Three.js live scene updates
  const layersRef = useRef(layers);
  const safetyRef = useRef(showSafetyZones);
  const selectedIdRef = useRef(selectedAssetId);
  const assetsRef = useRef(state.assets);

  useEffect(() => { layersRef.current = layers; }, [layers]);
  useEffect(() => { safetyRef.current = showSafetyZones; }, [showSafetyZones]);
  useEffect(() => { selectedIdRef.current = selectedAssetId; }, [selectedAssetId]);
  useEffect(() => { assetsRef.current = state.assets; }, [state.assets]);

  const toggleLayer = (key: DataLayerKey) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const updateAsset = (id: string, patch: Partial<IndustrialAsset>) => {
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));
  };

  const addInspectionFinding = () => {
    if (!newInspection.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      assets: prev.assets.map((a) =>
        a.id === selectedAsset.id ? { ...a, lastInspection: today } : a
      ),
      inspections: [
        {
          id: `insp-${Date.now()}`,
          date: today,
          inspector: 'Owner Engineer',
          finding: `${selectedAsset.tag}: ${newInspection.trim()}`,
          passed: selectedAsset.status === 'operational',
        },
        ...prev.inspections,
      ],
    }));
    setNewInspection('');
  };

  const addSafetyItem = () => {
    if (!newSafetyTitle.trim()) return;
    setState((prev) => ({
      ...prev,
      safetyItems: [
        {
          id: `saf-${Date.now()}`,
          assetId: selectedAsset.id,
          title: newSafetyTitle.trim(),
          severity: newSafetySev,
          resolved: false,
        },
        ...prev.safetyItems,
      ],
    }));
    setNewSafetyTitle('');
  };

  const addTurnaroundTask = () => {
    if (!newTaskTitle.trim()) return;
    setState((prev) => ({
      ...prev,
      turnaroundTasks: [
        {
          id: `ta-${Date.now()}`,
          assetId: selectedAsset.id,
          title: newTaskTitle.trim(),
          owner: 'Field Ops',
          done: false,
        },
        ...prev.turnaroundTasks,
      ],
    }));
    setNewTaskTitle('');
  };

  // Live 3D Industrial Process Plant Stage
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E8ECF2');
    scene.fog = new THREE.FogExp2('#E8ECF2', 0.011);

    const camera = new THREE.PerspectiveCamera(
      42,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      140
    );
    camera.position.set(8.8, 7.8, 12.6);

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    let isSoftwareGl = false;
    if (probeGl) {
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const unmasked = dbg ? String(probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      isSoftwareGl = /swiftshader|llvmpipe|software|subzero/i.test(unmasked);
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 4;
    controls.maxDistance = 30;
    controls.target.set(0.3, 1.3, 0);
    controls.update();

    const overlayCtrl = new SceneOverlayController(
      scene,
      camera,
      controls,
      renderer.domElement,
      {
        onSelect: (id) => setOverlaySelectedId(id),
        onTransformCommit: (id, transform) =>
          setOverlayItems((prev) =>
            prev.map((it) => (it.id === id ? { ...it, transform } : it))
          ),
      }
    );
    overlayCtrlRef.current = overlayCtrl;

    scene.add(new THREE.HemisphereLight('#F8FAFC', '#CBD5E1', 0.95));
    const sun = new THREE.DirectionalLight('#FFFFFF', 2.25);
    sun.position.set(12, 16, 10);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    scene.add(sun);

    const fill = new THREE.DirectionalLight('#BFDBFE', 0.65);
    fill.position.set(-10, 7, -8);
    scene.add(fill);

    // Base site concrete pad
    const floorTex = createArchitecturalGridTexture(renderer.capabilities.getMaxAnisotropy(), false);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.MeshStandardMaterial({ map: floorTex, color: '#EAEFF5', roughness: 0.88 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const cadGroup = new THREE.Group();
    scene.add(cadGroup);

    const concreteMat = new THREE.MeshStandardMaterial({ color: '#CFD6DF', roughness: 0.86 });
    const tankWhiteMat = new THREE.MeshStandardMaterial({ color: '#F4F6F8', roughness: 0.36, metalness: 0.16 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.35, metalness: 0.78 });
    const pipeMat = new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.32, metalness: 0.82 });
    const valveBlueMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.36, metalness: 0.35 });
    const accentAmberMat = new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.42, metalness: 0.25 });

    // Containment bund pad under tank farm
    const bundPad = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 7.6), concreteMat);
    bundPad.position.set(-4.4, 0.08, 0.05);
    bundPad.receiveShadow = true;
    cadGroup.add(bundPad);

    const assetGroups = new Map<string, THREE.Group>();
    const pickTargets: THREE.Object3D[] = [];
    const safetyRings = new Map<string, THREE.Mesh>();
    const pidMarkers = new Map<string, THREE.Mesh>();
    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.32, 48),
      new THREE.MeshBasicMaterial({ color: '#2563EB', side: THREE.DoubleSide })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.04;
    scene.add(selectionRing);

    const registerAsset = (id: string, group: THREE.Group, hazardRadius: number, markerY: number) => {
      group.userData.assetId = id;
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.assetId = id;
          child.castShadow = true;
          child.receiveShadow = true;
          pickTargets.push(child);
        }
      });
      cadGroup.add(group);
      assetGroups.set(id, group);

      // 3D Safety Exclusion Zone Ring
      const sRing = new THREE.Mesh(
        new THREE.RingGeometry(hazardRadius - 0.1, hazardRadius, 48),
        new THREE.MeshBasicMaterial({
          color: '#10B981',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
        })
      );
      sRing.rotation.x = -Math.PI / 2;
      sRing.position.set(group.position.x, 0.03, group.position.z);
      scene.add(sRing);
      safetyRings.set(id, sRing);

      // 3D P&ID Tag Status Beacon
      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({
          color: '#2563EB',
          emissive: '#2563EB',
          emissiveIntensity: 0.55,
          roughness: 0.25,
        })
      );
      beacon.position.set(group.position.x, markerY, group.position.z);
      beacon.userData.assetId = id;
      pickTargets.push(beacon);
      scene.add(beacon);
      pidMarkers.set(id, beacon);
    };

    // T-401 & T-402 Storage Tanks
    const buildTank = (x: number, z: number) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 2.75, 32), tankWhiteMat);
      body.position.y = 1.53;
      g.add(body);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.12, 32), steelMat);
      rim.position.y = 2.92;
      g.add(rim);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.45, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
        tankWhiteMat
      );
      dome.scale.y = 0.26;
      dome.position.y = 2.86;
      g.add(dome);
      const collar = new THREE.Mesh(new THREE.TorusGeometry(1.46, 0.04, 10, 32), valveBlueMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 2.3;
      g.add(collar);
      return g;
    };
    registerAsset('asset-t401', buildTank(-4.4, -2.1), 2.3, 3.85);
    registerAsset('asset-t402', buildTank(-4.4, 2.2), 2.1, 3.85);

    // P-301A Pump Skid
    {
      const g = new THREE.Group();
      g.position.set(-1.1, 0, 0.9);
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 1.15), concreteMat);
      plinth.position.y = 0.12;
      g.add(plinth);
      const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.72, 20), valveBlueMat);
      motor.rotation.z = Math.PI / 2;
      motor.position.set(-0.34, 0.56, 0);
      g.add(motor);
      const volute = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.34, 20), steelMat);
      volute.rotation.x = Math.PI / 2;
      volute.position.set(0.38, 0.56, 0);
      g.add(volute);
      registerAsset('asset-p301a', g, 1.5, 1.65);
    }

    // FV-102 Flow Control Valve Assembly
    {
      const g = new THREE.Group();
      g.position.set(0.45, 0, 0.1);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 12), steelMat);
      post.position.y = 0.42;
      g.add(post);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.65, 16), steelMat);
      body.rotation.z = Math.PI / 2;
      body.position.y = 0.95;
      g.add(body);
      const actuator = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 18), accentAmberMat);
      actuator.position.y = 1.48;
      g.add(actuator);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.42, 10), steelMat);
      stem.position.y = 1.24;
      g.add(stem);
      registerAsset('asset-fv102', g, 1.15, 2.15);
    }

    // V-101 Horizontal 3-Phase Pressure Separator Vessel
    {
      const g = new THREE.Group();
      g.position.set(2.0, 0, 0.0);
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 2.5, 28), tankWhiteMat);
      drum.rotation.z = Math.PI / 2;
      drum.position.y = 1.45;
      g.add(drum);
      for (const side of [-1.25, 1.25]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.82, 22, 16), tankWhiteMat);
        cap.scale.x = 0.55;
        cap.position.set(side, 1.45, 0);
        g.add(cap);
      }
      for (const sx of [-0.75, 0.75]) {
        const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.05, 1.22), concreteMat);
        saddle.position.set(sx, 0.525, 0);
        g.add(saddle);
      }
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.83, 0.04, 10, 28), accentAmberMat);
      band.rotation.y = Math.PI / 2;
      band.position.set(0, 1.45, 0);
      g.add(band);
      registerAsset('asset-v101', g, 2.5, 3.05);
    }

    // C-204 Stabilizer Column
    {
      const g = new THREE.Group();
      g.position.set(4.8, 0, -0.3);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.45, 24), concreteMat);
      base.position.y = 0.225;
      g.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 4.9, 28), tankWhiteMat);
      col.position.y = 2.9;
      g.add(col);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 16), tankWhiteMat);
      head.scale.y = 0.55;
      head.position.y = 5.35;
      g.add(head);
      for (const py of [2.1, 3.7, 4.9]) {
        const deck = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.06, 8, 28), steelMat);
        deck.rotation.x = Math.PI / 2;
        deck.position.y = py;
        g.add(deck);
      }
      registerAsset('asset-c204', g, 2.4, 6.25);
    }

    // Interconnecting Process Piping
    const addPipe = (from: [number, number, number], to: [number, number, number], r = 0.1) => {
      const a = new THREE.Vector3(...from);
      const b = new THREE.Vector3(...to);
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 14), pipeMat);
      mesh.position.copy(a).addScaledVector(dir, 0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      mesh.castShadow = true;
      cadGroup.add(mesh);
    };
    addPipe([-3.1, 0.95, -2.1], [-1.8, 0.95, -2.1]);
    addPipe([-1.8, 0.95, -2.1], [-1.8, 0.95, 0.9]);
    addPipe([-3.1, 0.95, 2.2], [-1.8, 0.95, 2.2]);
    addPipe([-1.8, 0.95, 2.2], [-1.8, 0.95, 0.9]);
    addPipe([-1.8, 0.95, 0.9], [-1.1, 0.95, 0.9]);
    addPipe([-0.7, 0.95, 0.9], [-0.2, 0.95, 0.1]);
    addPipe([-0.2, 0.95, 0.1], [0.8, 0.95, 0.1]);
    addPipe([0.8, 0.95, 0.1], [1.2, 1.45, 0.0]);
    addPipe([3.2, 1.45, 0.0], [4.2, 1.45, -0.3]);
    addPipe([4.8, 5.5, -0.3], [4.8, 5.9, -0.3]);
    addPipe([4.8, 5.9, -0.3], [6.4, 5.9, -0.3]);
    addPipe([6.4, 5.9, -0.3], [6.4, 0.5, -0.3]);

    // Reality Capture Layer (LiDAR scan point cloud sampled directly from CAD mesh vertices)
    const cloudCoords: number[] = [];
    const cloudColors: number[] = [];
    const ptColor = new THREE.Color();
    cadGroup.updateMatrixWorld(true);
    cadGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (!m.isMesh || !m.geometry) return;
      const posAttr = m.geometry.getAttribute('position');
      if (!posAttr) return;
      const v = new THREE.Vector3();
      const stride = Math.max(1, Math.floor(posAttr.count / 90));
      for (let i = 0; i < posAttr.count; i += stride) {
        v.fromBufferAttribute(posAttr, i).applyMatrix4(m.matrixWorld);
        cloudCoords.push(v.x, v.y, v.z);
        const hNorm = Math.min(1, Math.max(0, v.y / 5.5));
        ptColor.setHSL(0.56 - hNorm * 0.42, 0.85, 0.54);
        cloudColors.push(ptColor.r, ptColor.g, ptColor.b);
      }
    });
    const realityGeo = new THREE.BufferGeometry();
    realityGeo.setAttribute('position', new THREE.Float32BufferAttribute(cloudCoords, 3));
    realityGeo.setAttribute('color', new THREE.Float32BufferAttribute(cloudColors, 3));
    const realityCloud = new THREE.Points(
      realityGeo,
      new THREE.PointsMaterial({ size: 0.14, vertexColors: true })
    );
    scene.add(realityCloud);

    // Geospatial Context Layer (Site plot boundary, elevation rings, north arrow)
    const geoGroup = new THREE.Group();
    const boundaryPts = [
      new THREE.Vector3(-8.2, 0.05, -5.8),
      new THREE.Vector3(8.2, 0.05, -5.8),
      new THREE.Vector3(8.2, 0.05, 5.8),
      new THREE.Vector3(-8.2, 0.05, 5.8),
      new THREE.Vector3(-8.2, 0.05, -5.8),
    ];
    geoGroup.add(
      new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(boundaryPts),
        new THREE.LineBasicMaterial({ color: '#0F766E' })
      )
    );
    for (const r of [4.2, 6.8, 9.2]) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.04, r + 0.04, 64),
        new THREE.MeshBasicMaterial({ color: '#0F766E', side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      geoGroup.add(ring);
    }
    const northArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(-7.2, 0.25, 4.6),
      2.2,
      0x0f766e,
      0.55,
      0.32
    );
    geoGroup.add(northArrow);
    scene.add(geoGroup);

    // Click to select asset in 3D (synced bidirectionally to P&ID diagram!)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPt = { x: 0, y: 0 };

    const onDown = (e: PointerEvent) => { downPt = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downPt.x, e.clientY - downPt.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickTargets, false);
      if (hits.length > 0) {
        const assetId = hits[0].object.userData.assetId as string | undefined;
        if (assetId) {
          setSelectedAssetId(assetId);
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    let rafId = 0;
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      controls.update();

      const l = layersRef.current;
      cadGroup.visible = l.cad;
      realityCloud.visible = l.reality;
      geoGroup.visible = l.geospatial;

      const curSel = selectedIdRef.current;
      const selGroup = assetGroups.get(curSel);
      if (selGroup) {
        selectionRing.visible = true;
        selectionRing.position.set(selGroup.position.x, 0.05, selGroup.position.z);
        const s = 1 + Math.sin(now * 0.004) * 0.04;
        selectionRing.scale.set(s, s, s);
      } else {
        selectionRing.visible = false;
      }

      for (const a of assetsRef.current) {
        const colorHex = STATUS_COLOR[a.status];
        const ring = safetyRings.get(a.id);
        if (ring) {
          ring.visible = safetyRef.current;
          (ring.material as THREE.MeshBasicMaterial).color.set(colorHex);
        }
        const marker = pidMarkers.get(a.id);
        if (marker) {
          marker.visible = l.pid;
          marker.rotation.y = now * 0.0018;
          const m = marker.material as THREE.MeshStandardMaterial;
          m.color.set(a.id === curSel ? '#2563EB' : colorHex);
          m.emissive.set(a.id === curSel ? '#2563EB' : colorHex);
          const sc = a.id === curSel ? 1.35 : 0.95;
          marker.scale.set(sc, sc, sc);
        }
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      overlayCtrl.dispose();
      overlayCtrlRef.current = null;
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      floorTex.dispose();
      renderer.dispose();
    };
  }, []);

  const phases: { key: LifecyclePhase; label: string }[] = [
    { key: 'design', label: isAr ? 'التصميم (CAD)' : 'Design (CAD)' },
    { key: 'construction', label: isAr ? 'الإنشاء' : 'Construction' },
    { key: 'operations', label: isAr ? 'التشغيل (IT/OT)' : 'Operations (IT/OT)' },
    { key: 'turnaround', label: isAr ? 'الصيانة الشاملة' : 'Turnaround' },
  ];

  const layerControls: { key: DataLayerKey; label: string; icon: typeof Layers }[] = [
    { key: 'cad', label: 'CAD / BIM', icon: Layers },
    { key: 'reality', label: 'Reality Capture', icon: ScanLine },
    { key: 'geospatial', label: 'Geospatial', icon: Globe2 },
    { key: 'pid', label: 'P&ID Tags', icon: Network },
  ];

  return (
    <section className="space-y-4">
      {/* Top 4-Stage Asset Lifecycle Bar + Computed Integrity Score */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] leading-tight">
              {isAr ? 'التوأم التشغيلي لدورة حياة الأصول' : 'Asset Lifecycle Digital Twin'}
            </h1>
            <p className="text-[11px] text-[#5B6472]">
              {isAr
                ? 'طبقة تفاعل موحدة تربط CAD وReality Capture وGeospatial وP&ID بدون احتكار'
                : 'Owner-controlled interaction layer bridging CAD, Reality Capture, Geospatial & P&IDs'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-[#F0F2F5] p-1 rounded-lg">
          {phases.map((p, idx) => {
            const active = state.activePhase === p.key;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setState((prev) => ({ ...prev, activePhase: p.key }))}
                className={`px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white text-[#111827] shadow-sm font-semibold'
                    : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                {idx + 1}. {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-4 text-xs shrink-0">
          <div>
            <div className="text-[10px] text-[#5B6472] uppercase tracking-wider">Data Integrity</div>
            <div className="font-code font-semibold text-sm text-[#2563EB] tabular-nums">
              {integrityScore}%
            </div>
          </div>
          <div className="h-7 w-px bg-[#E2E5EA]" />
          <div>
            <div className="text-[10px] text-[#5B6472] uppercase tracking-wider">Turnaround</div>
            <div className="font-code font-semibold text-sm text-[#111827] tabular-nums">
              {turnaroundPct}%
            </div>
          </div>
          <div className="h-7 w-px bg-[#E2E5EA]" />
          <div>
            <div className="text-[10px] text-[#5B6472] uppercase tracking-wider">Open Safety</div>
            <div
              className={`font-code font-semibold text-sm tabular-nums ${
                openSafetyCount > 0 ? 'text-amber-600' : 'text-emerald-600'
              }`}
            >
              {openSafetyCount}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: 3D Process Facility + Operational Lifecycle Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-4 items-stretch">
        <div className="relative rounded-xl bg-[#E8ECF2] border border-[#E2E5EA] overflow-hidden h-[500px] lg:h-[620px]">
          <div ref={containerRef} className="w-full h-full cursor-pointer" />

          {/* Switchable Data Layers Bar (clean floating solid light bar, no backdrop blur over WebGL) */}
          <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 bg-white border border-[#D8DCE3] rounded-lg p-1 shadow-sm">
            {layerControls.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => toggleLayer(key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                  layers[key]
                    ? 'bg-[#EFF6FF] text-[#1D4ED8] font-semibold'
                    : 'text-[#5B6472] hover:bg-[#F4F5F7]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
            <div className="h-4 w-px bg-[#E2E5EA] mx-0.5" />
            <button
              type="button"
              onClick={() => setShowSafetyZones((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
                showSafetyZones
                  ? 'bg-[#FEF3C7] text-[#B45309] font-semibold'
                  : 'text-[#5B6472] hover:bg-[#F4F5F7]'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Safety Zones</span>
            </button>
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 bg-white border border-[#D8DCE3] rounded-lg px-3 py-1.5 text-[11px] text-[#374151] shadow-sm flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: STATUS_COLOR[selectedAsset.status] }}
            />
            <span className="font-code font-semibold text-[#111827]">{selectedAsset.tag}</span>
            <span>{selectedAsset.name}</span>
            <span className="text-[#6B7280] font-code hidden sm:inline">· {selectedAsset.otTag}</span>
          </div>
        </div>

        {/* Right Operational Lifecycle Panel */}
        <aside className="rounded-xl bg-white border border-[#E2E5EA] flex flex-col lg:h-[620px] overflow-hidden">
          <div className="grid grid-cols-4 border-b border-[#E2E5EA] bg-[#F8F9FB]">
            {(
              [
                ['pid', 'P&ID', Network],
                ['inspect', 'Inspect', ClipboardCheck],
                ['safety', 'Safety', ShieldAlert],
                ['turnaround', 'Turnaround', Wrench],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = rightTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setRightTab(id)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2563EB] border-[#2563EB] bg-white'
                      : 'text-[#5B6472] border-transparent hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {rightTab === 'pid' && (
              <>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-[#111827]">
                    {isAr ? 'مخطط P&ID التفاعلي (متزامن مع 3D)' : 'Interactive P&ID Schematic (3D Synced)'}
                  </div>
                  <p className="text-[11px] text-[#5B6472]">
                    Click any process symbol below or in the 3D scene to inspect its lifecycle record.
                  </p>
                </div>

                <div className="rounded-lg bg-[#FCFDFF] border border-[#D8DCE3] p-2">
                  <svg viewBox="0 0 320 190" className="w-full h-auto">
                    {/* Process flow lines */}
                    <path d="M56 50 L108 50 L108 98 L130 98" fill="none" stroke="#64748B" strokeWidth="2.5" />
                    <path d="M56 142 L108 142 L108 98" fill="none" stroke="#64748B" strokeWidth="2.5" />
                    <path d="M168 98 L200 98" fill="none" stroke="#64748B" strokeWidth="2.5" />
                    <path d="M232 98 L266 98" fill="none" stroke="#64748B" strokeWidth="2.5" />
                    <path d="M294 60 L294 34 L314 34" fill="none" stroke="#64748B" strokeWidth="2" />

                    {/* T-401 */}
                    <g onClick={() => setSelectedAssetId('asset-t401')} className="cursor-pointer">
                      <rect
                        x="18"
                        y="26"
                        width="38"
                        height="48"
                        rx="5"
                        fill={selectedAssetId === 'asset-t401' ? '#EFF6FF' : '#FFFFFF'}
                        stroke={selectedAssetId === 'asset-t401' ? '#2563EB' : '#334155'}
                        strokeWidth={selectedAssetId === 'asset-t401' ? '2.5' : '1.6'}
                      />
                      <text x="37" y="54" textAnchor="middle" fontSize="9" fontWeight="700" fill="#111827">T-401</text>
                    </g>

                    {/* T-402 */}
                    <g onClick={() => setSelectedAssetId('asset-t402')} className="cursor-pointer">
                      <rect
                        x="18"
                        y="118"
                        width="38"
                        height="48"
                        rx="5"
                        fill={selectedAssetId === 'asset-t402' ? '#EFF6FF' : '#FFFFFF'}
                        stroke={selectedAssetId === 'asset-t402' ? '#2563EB' : '#334155'}
                        strokeWidth={selectedAssetId === 'asset-t402' ? '2.5' : '1.6'}
                      />
                      <text x="37" y="146" textAnchor="middle" fontSize="9" fontWeight="700" fill="#111827">T-402</text>
                    </g>

                    {/* P-301A */}
                    <g onClick={() => setSelectedAssetId('asset-p301a')} className="cursor-pointer">
                      <circle
                        cx="148"
                        cy="98"
                        r="19"
                        fill={selectedAssetId === 'asset-p301a' ? '#EFF6FF' : '#FFFFFF'}
                        stroke={selectedAssetId === 'asset-p301a' ? '#2563EB' : '#D97706'}
                        strokeWidth={selectedAssetId === 'asset-p301a' ? '2.5' : '2'}
                      />
                      <text x="148" y="101" textAnchor="middle" fontSize="8" fontWeight="700" fill="#111827">P-301</text>
                    </g>

                    {/* FV-102 */}
                    <g onClick={() => setSelectedAssetId('asset-fv102')} className="cursor-pointer">
                      <polygon
                        points="190,85 206,98 190,111"
                        fill={selectedAssetId === 'asset-fv102' ? '#DBEAFE' : '#FFFFFF'}
                        stroke="#2563EB"
                        strokeWidth="1.8"
                      />
                      <polygon
                        points="222,85 206,98 222,111"
                        fill={selectedAssetId === 'asset-fv102' ? '#DBEAFE' : '#FFFFFF'}
                        stroke="#2563EB"
                        strokeWidth="1.8"
                      />
                      <text x="206" y="126" textAnchor="middle" fontSize="8" fontWeight="700" fill="#111827">FV-102</text>
                    </g>

                    {/* V-101 */}
                    <g onClick={() => setSelectedAssetId('asset-v101')} className="cursor-pointer">
                      <rect
                        x="230"
                        y="79"
                        width="42"
                        height="38"
                        rx="12"
                        fill={selectedAssetId === 'asset-v101' ? '#FEE2E2' : '#FFFFFF'}
                        stroke={selectedAssetId === 'asset-v101' ? '#DC2626' : '#EF4444'}
                        strokeWidth={selectedAssetId === 'asset-v101' ? '2.5' : '1.8'}
                      />
                      <text x="251" y="101" textAnchor="middle" fontSize="9" fontWeight="700" fill="#111827">V-101</text>
                    </g>

                    {/* C-204 */}
                    <g onClick={() => setSelectedAssetId('asset-c204')} className="cursor-pointer">
                      <rect
                        x="282"
                        y="58"
                        width="24"
                        height="98"
                        rx="10"
                        fill={selectedAssetId === 'asset-c204' ? '#EFF6FF' : '#FFFFFF'}
                        stroke={selectedAssetId === 'asset-c204' ? '#2563EB' : '#334155'}
                        strokeWidth={selectedAssetId === 'asset-c204' ? '2.5' : '1.6'}
                      />
                      <text x="294" y="110" textAnchor="middle" fontSize="8" fontWeight="700" fill="#111827">C-204</text>
                    </g>
                  </svg>
                </div>

                {/* All Asset Tags List */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#5B6472]">Facility Assets</div>
                  {state.assets.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setSelectedAssetId(a.id)}
                      className={`w-full text-left px-3 py-2 rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        a.id === selectedAssetId
                          ? 'bg-[#EFF6FF] border-[#2563EB]'
                          : 'bg-[#F8F9FB] border-[#E2E5EA] hover:bg-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: STATUS_COLOR[a.status] }}
                          />
                          <span className="font-code text-xs font-semibold text-[#111827]">{a.tag}</span>
                          <span className="text-xs text-[#374151] truncate">{a.name}</span>
                        </div>
                        <div className="font-code text-[10px] text-[#6B7280] mt-0.5 truncate">
                          {a.openFormat} · {a.otTag}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}

            {rightTab === 'inspect' && (
              <>
                <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-code text-sm font-bold text-[#111827]">
                      {selectedAsset.tag}
                    </span>
                    <select
                      value={selectedAsset.status}
                      onChange={(e) =>
                        updateAsset(selectedAsset.id, { status: e.target.value as AssetStatus })
                      }
                      className="px-2 py-1 rounded border border-[#D8DCE3] bg-white text-[11px] font-medium text-[#111827]"
                    >
                      {Object.entries(STATUS_LABEL).map(([k, lbl]) => (
                        <option key={k} value={k}>
                          {lbl}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="text-xs font-medium text-[#374151]">{selectedAsset.name}</div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] text-[#5B6472]">
                    <div>CAD: <span className="text-[#111827] font-medium">{selectedAsset.cadSource}</span></div>
                    <div>Open: <span className="text-[#111827] font-code">{selectedAsset.openFormat}</span></div>
                    <div>Press: <span className="text-[#111827] font-code">{selectedAsset.designPressure}</span></div>
                    <div>Temp: <span className="text-[#111827] font-code">{selectedAsset.operatingTemp}</span></div>
                  </div>
                  <div className="text-[11px] text-[#5B6472] font-code">
                    {selectedAsset.coordinates}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#111827]">Log Remote Inspection</label>
                  <div className="flex gap-1.5">
                    <input
                      value={newInspection}
                      onChange={(e) => setNewInspection(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addInspectionFinding()}
                      placeholder="Add observation..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs"
                    />
                    <button
                      type="button"
                      onClick={addInspectionFinding}
                      className="px-2.5 py-1.5 rounded-md bg-[#2563EB] text-white cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-[#5B6472]">Inspection History</div>
                  {state.inspections.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[#E2E5EA] bg-[#FCFDFF] p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#111827]">{item.inspector}</span>
                        <span className="font-code text-[#6B7280]">{item.date}</span>
                      </div>
                      <p className="text-[#374151] leading-relaxed">{item.finding}</p>
                    </div>
                  ))}
                </div>
              </>
            )}

            {rightTab === 'safety' && (
              <>
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#111827]">
                    Safety Review Items ({selectedAsset.tag})
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={newSafetyTitle}
                      onChange={(e) => setNewSafetyTitle(e.target.value)}
                      placeholder="New safety check..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs"
                    />
                    <select
                      value={newSafetySev}
                      onChange={(e) => setNewSafetySev(e.target.value as 'low' | 'medium' | 'high')}
                      className="px-1.5 py-1.5 rounded-md border border-[#D8DCE3] bg-white text-[11px]"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Med</option>
                      <option value="high">High</option>
                    </select>
                    <button
                      type="button"
                      onClick={addSafetyItem}
                      className="px-2.5 py-1.5 rounded-md bg-[#2563EB] text-white cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {state.safetyItems.map((item) => {
                    const asset = state.assets.find((a) => a.id === item.assetId);
                    return (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[#E2E5EA] bg-[#FCFDFF] p-2.5 flex items-start gap-2.5"
                      >
                        <input
                          type="checkbox"
                          checked={item.resolved}
                          onChange={() =>
                            setState((prev) => ({
                              ...prev,
                              safetyItems: prev.safetyItems.map((s) =>
                                s.id === item.id ? { ...s, resolved: !s.resolved } : s
                              ),
                            }))
                          }
                          className="mt-0.5 accent-[#2563EB]"
                        />
                        <div className="flex-1 min-w-0">
                          <div
                            className={`text-xs ${
                              item.resolved ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="mt-1 flex items-center gap-2 text-[10px] font-code">
                            <span className="text-[#5B6472]">{asset?.tag ?? item.assetId}</span>
                            <span
                              className={
                                item.severity === 'high'
                                  ? 'text-red-600 font-semibold'
                                  : item.severity === 'medium'
                                    ? 'text-amber-600 font-semibold'
                                    : 'text-emerald-700'
                              }
                            >
                              {item.severity.toUpperCase()}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {rightTab === 'turnaround' && (
              <>
                <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-3">
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#111827]">Turnaround Readiness</span>
                    <span className="font-code font-semibold text-[#2563EB] tabular-nums">
                      {turnaroundPct}%
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#DCE1E8] overflow-hidden">
                    <div
                      className="h-full bg-[#2563EB] transition-all"
                      style={{ width: `${turnaroundPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <input
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder={`Add task for ${selectedAsset.tag}...`}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs"
                  />
                  <button
                    type="button"
                    onClick={addTurnaroundTask}
                    className="px-2.5 py-1.5 rounded-md bg-[#2563EB] text-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  {state.turnaroundTasks.map((t) => {
                    const asset = state.assets.find((a) => a.id === t.assetId);
                    return (
                      <label
                        key={t.id}
                        className="rounded-lg border border-[#E2E5EA] bg-[#FCFDFF] px-3 py-2 flex items-start gap-2.5 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() =>
                            setState((prev) => ({
                              ...prev,
                              turnaroundTasks: prev.turnaroundTasks.map((x) =>
                                x.id === t.id ? { ...x, done: !x.done } : x
                              ),
                            }))
                          }
                          className="mt-0.5 accent-[#2563EB]"
                        />
                        <div className="flex-1 min-w-0">
                          <div className={`text-xs ${t.done ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'}`}>
                            {t.title}
                          </div>
                          <div className="text-[10px] text-[#6B7280] font-code mt-0.5">
                            {asset?.tag} · {t.owner}
                          </div>
                        </div>
                        {t.done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />}
                      </label>
                    );
                  })}
                </div>

                <div className="border-t border-[#E2E5EA] pt-3 space-y-2">
                  <div className="text-[11px] font-semibold text-[#5B6472]">
                    Open Interoperable Export (Zero Lock-In)
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          'forge_lifecycle_twin.json',
                          JSON.stringify(state, null, 2),
                          'application/json'
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white hover:bg-[#F4F5F7] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>JSON Package</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadTextFile(
                          'forge_asset_register.csv',
                          exportLifecycleCsv(state),
                          'text/csv'
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white hover:bg-[#F4F5F7] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Asset CSV</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      </div>

      <SceneOverlayPanel
        title={isAr ? 'إضافة وتحرير عناصر المصنع (أجسام، شخصيات، كاميرات، إضاءات، ماتريالز)' : 'Plant Scene Items (Add, Move, Rotate, Scale, Materials, Lights & Cameras)'}
        items={overlayItems}
        selectedId={overlaySelectedId}
        gizmoMode={overlayGizmoMode}
        materials={sharedMaterials}
        onGizmoModeChange={setOverlayGizmoMode}
        onSelect={setOverlaySelectedId}
        onAdd={(item) => {
          setOverlayItems((prev) => [...prev, item]);
          setOverlaySelectedId(item.id);
        }}
        onUpdate={(id, patch) =>
          setOverlayItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)))
        }
        onDuplicate={(id) =>
          setOverlayItems((prev) => {
            const t = prev.find((it) => it.id === id);
            if (!t) return prev;
            const clone: OverlayObject = {
              ...(JSON.parse(JSON.stringify(t)) as OverlayObject),
              id: makeUid('ov'),
              name: `${t.name} Copy`,
              transform: {
                ...t.transform,
                position: [Number((t.transform.position[0] + 1.5).toFixed(2)), t.transform.position[1], t.transform.position[2]],
              },
            };
            setOverlaySelectedId(clone.id);
            return [...prev, clone];
          })
        }
        onDelete={(id) => {
          setOverlayItems((prev) => prev.filter((it) => it.id !== id));
          setOverlaySelectedId((cur) => (cur === id ? null : cur));
        }}
        onFocus={(id) => overlayCtrlRef.current?.focusItem(id)}
        onUseCamera={(item) => overlayCtrlRef.current?.useCamera(item)}
        onCreateMaterial={(itemId) => {
          const matId = makeUid('mat');
          const mat: MaterialAsset = {
            id: matId,
            name: 'Plant Mat',
            baseColor: '#0F766E',
            emissive: '#000000',
            emissiveIntensity: 0,
            roughness: 0.45,
            metalness: 0.35,
            clearcoat: 0.2,
            opacity: 1,
            wireframe: false,
          };
          onAddMaterial?.(mat);
          setOverlayItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, materialId: matId } : it)));
        }}
        onUpdateMaterial={(matId, patch) => {
          if (!project || !onUpdateProject) return;
          onUpdateProject({
            materials: project.materials.map((m) => (m.id === matId ? { ...m, ...patch } : m)),
          });
        }}
        onSendToEditor={onSendOverlayToEditor}
      />
    </section>
  );
}
