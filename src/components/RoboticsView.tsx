import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Download,
  Navigation,
  Pause,
  Play,
  Radar,
  RotateCcw,
  Upload,
  Wifi,
  WifiOff,
  Wrench,
} from 'lucide-react';
import { createArchitecturalGridTexture } from '../three/proceduralTextures';
import { SceneOverlayController } from '../three/sceneOverlayController';
import { makeUid } from '../data/forgePresets';
import { ForgeProject, GizmoMode, Language, MaterialAsset } from '../types/forge';
import { OverlayObject } from '../types/sceneOverlay';
import { SceneOverlayPanel } from './SceneOverlayPanel';
import {
  BUILTIN_ROBOTS,
  downloadTextFile,
  generateFactoryUsda,
  parseUrdfXml,
  type ParsedUrdfRobot,
} from '../utils/roboticsFormats';

interface ArmPose {
  j1: number; // deg [-150, 150]
  j2: number; // deg [-60, 60]
  j3: number; // deg [-90, 90]
  j4: number; // deg [-80, 80]
  grip: number; // 0 (closed) .. 100 (open)
}

interface ObstacleRect {
  x: number;
  z: number;
  halfW: number;
  halfD: number;
}

const FACTORY_HALF = 9.0;

// Industrial obstacles registered for both LiDAR raycasting and AGV A* planning
const OBSTACLES: ObstacleRect[] = [
  { x: -5.4, z: -3.2, halfW: 1.8, halfD: 0.75 }, // Rack NW
  { x: 5.4, z: -3.2, halfW: 1.8, halfD: 0.75 }, // Rack NE
  { x: -5.4, z: 3.4, halfW: 1.8, halfD: 0.75 }, // Rack SW
  { x: 5.4, z: 3.4, halfW: 1.8, halfD: 0.75 }, // Rack SE
  { x: 0.0, z: -0.2, halfW: 1.05, halfD: 1.05 }, // Robot arm pedestal zone
];

const PATROL_WAYPOINTS: [number, number][] = [
  [-2.6, 5.6],
  [2.6, 5.6],
  [2.6, -5.6],
  [-2.6, -5.6],
];

// Lightweight grid-based A* path planner (24x24 cells across factory floor)
function planAgvPath(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number
): [number, number][] {
  const N = 24;
  const span = FACTORY_HALF * 2;
  const cell = span / N;
  const pad = 0.68;

  const toGrid = (wx: number, wz: number): [number, number] => [
    Math.max(0, Math.min(N - 1, Math.floor((wx + FACTORY_HALF) / cell))),
    Math.max(0, Math.min(N - 1, Math.floor((wz + FACTORY_HALF) / cell))),
  ];
  const toWorld = (gx: number, gz: number): [number, number] => [
    -FACTORY_HALF + (gx + 0.5) * cell,
    -FACTORY_HALF + (gz + 0.5) * cell,
  ];
  const isBlocked = (gx: number, gz: number): boolean => {
    const [wx, wz] = toWorld(gx, gz);
    if (Math.abs(wx) > FACTORY_HALF - 0.8 || Math.abs(wz) > FACTORY_HALF - 0.8) return true;
    for (const o of OBSTACLES) {
      if (Math.abs(wx - o.x) < o.halfW + pad && Math.abs(wz - o.z) < o.halfD + pad) {
        return true;
      }
    }
    return false;
  };

  const [sx, sz] = toGrid(startX, startZ);
  let [ex, ez] = toGrid(goalX, goalZ);
  if (isBlocked(ex, ez)) {
    // Nudge to nearest free cell
    let bestD = Infinity;
    for (let r = 1; r <= 3; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dz = -r; dz <= r; dz++) {
          const nx = ex + dx;
          const nz = ez + dz;
          if (nx >= 0 && nx < N && nz >= 0 && nz < N && !isBlocked(nx, nz)) {
            const d = dx * dx + dz * dz;
            if (d < bestD) {
              bestD = d;
              ex = nx;
              ez = nz;
            }
          }
        }
      }
      if (bestD < Infinity) break;
    }
  }

  const key = (x: number, z: number) => `${x},${z}`;
  const open: [number, number][] = [[sx, sz]];
  const cameFrom = new Map<string, [number, number]>();
  const gScore = new Map<string, number>([[key(sx, sz), 0]]);
  const fScore = new Map<string, number>([[key(sx, sz), Math.hypot(ex - sx, ez - sz)]]);
  const closed = new Set<string>();

  const dirs: [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ];

  let iter = 0;
  while (open.length > 0 && iter < 700) {
    iter++;
    open.sort((a, b) => (fScore.get(key(a[0], a[1])) ?? 9999) - (fScore.get(key(b[0], b[1])) ?? 9999));
    const cur = open.shift()!;
    const ck = key(cur[0], cur[1]);
    if (cur[0] === ex && cur[1] === ez) {
      const path: [number, number][] = [];
      let trace: [number, number] | undefined = cur;
      while (trace) {
        path.unshift(toWorld(trace[0], trace[1]));
        trace = cameFrom.get(key(trace[0], trace[1]));
      }
      return path;
    }
    closed.add(ck);
    for (const [dx, dz] of dirs) {
      const nx = cur[0] + dx;
      const nz = cur[1] + dz;
      if (nx < 0 || nx >= N || nz < 0 || nz >= N) continue;
      const nk = key(nx, nz);
      if (closed.has(nk)) continue;
      if (!(nx === sx && nz === sz) && isBlocked(nx, nz)) continue;
      const stepCost = Math.hypot(dx, dz);
      const tentG = (gScore.get(ck) ?? 9999) + stepCost;
      if (tentG < (gScore.get(nk) ?? 9999)) {
        cameFrom.set(nk, cur);
        gScore.set(nk, tentG);
        fScore.set(nk, tentG + Math.hypot(ex - nx, ez - nz));
        if (!open.some((p) => p[0] === nx && p[1] === nz)) {
          open.push([nx, nz]);
        }
      }
    }
  }
  return [[goalX, goalZ]];
}

interface RoboticsViewProps {
  project: ForgeProject;
  language: Language;
  onImportRobotToScene: (robot: ParsedUrdfRobot) => void;
  onAddMaterial?: (mat: MaterialAsset) => void;
  onUpdateProject?: (patch: Partial<ForgeProject>) => void;
  onSendOverlayToEditor?: (item: OverlayObject) => void;
}

type SidePanelMode = 'sensors' | 'twin' | 'import';

const ROBOTICS_OVERLAY_KEY = 'forgeview-robotics-overlay-v1';

export function RoboticsView({
  project,
  language,
  onImportRobotToScene,
  onAddMaterial,
  onUpdateProject,
  onSendOverlayToEditor,
}: RoboticsViewProps) {
  const isAr = language === 'ar';

  const containerRef = useRef<HTMLDivElement>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCtrlRef = useRef<SceneOverlayController | null>(null);

  const [overlayItems, setOverlayItems] = useState<OverlayObject[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.localStorage.getItem(ROBOTICS_OVERLAY_KEY);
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
      window.localStorage.setItem(ROBOTICS_OVERLAY_KEY, JSON.stringify(overlayItems));
    } catch {
      // Ignore quota errors
    }
  }, [overlayItems]);

  useEffect(() => {
    overlayCtrlRef.current?.sync(overlayItems, project.materials, overlaySelectedId);
  }, [overlayItems, project.materials, overlaySelectedId]);

  useEffect(() => {
    overlayCtrlRef.current?.setGizmoMode(overlayGizmoMode);
  }, [overlayGizmoMode]);

  const [panelMode, setPanelMode] = useState<SidePanelMode>('sensors');
  const [simRunning, setSimRunning] = useState(true);
  const [agvAutoPatrol, setAgvAutoPatrol] = useState(true);
  const [agvSpeed, setAgvSpeed] = useState(2.2);
  const [showLidar, setShowLidar] = useState(true);
  const [lidarBeams, setLidarBeams] = useState<36 | 72 | 120>(72);
  const [lidarRange, setLidarRange] = useState(8.5);
  const [nearestObstacle, setNearestObstacle] = useState(8.5);
  const [agvPoseUi, setAgvPoseUi] = useState({ x: -2.6, z: 5.6, yawDeg: 0 });
  const [targetLabel, setTargetLabel] = useState('Patrol Loop');

  // Articulated 6-Axis Arm & Gripper Digital Twin
  const [armPose, setArmPose] = useState<ArmPose>({
    j1: 18,
    j2: -16,
    j3: 32,
    j4: -22,
    grip: 72,
  });
  const [twinActualGrip, setTwinActualGrip] = useState(72);
  const [twinSimSync, setTwinSimSync] = useState(true);
  const [pickPlaceActive, setPickPlaceActive] = useState(false);
  const [wsUrl, setWsUrl] = useState('ws://localhost:8765');
  const [wsConnected, setWsConnected] = useState(false);
  const [wsStatus, setWsStatus] = useState('');
  const wsRef = useRef<WebSocket | null>(null);

  // URDF / USD Importer
  const [selectedBuiltin, setSelectedBuiltin] = useState(BUILTIN_ROBOTS[0].id);
  const [urdfText, setUrdfText] = useState(BUILTIN_ROBOTS[0].urdf);
  const [importNotice, setImportNotice] = useState('');

  const parsedRobot = useMemo(() => parseUrdfXml(urdfText), [urdfText]);

  // Mutable refs read cleanly by Three.js animation loop
  const simRunningRef = useRef(simRunning);
  const agvAutoRef = useRef(agvAutoPatrol);
  const agvSpeedRef = useRef(agvSpeed);
  const showLidarRef = useRef(showLidar);
  const lidarBeamsRef = useRef(lidarBeams);
  const lidarRangeRef = useRef(lidarRange);
  const armPoseRef = useRef(armPose);
  const twinSimSyncRef = useRef(twinSimSync);
  const pickPlaceRef = useRef(pickPlaceActive);

  useEffect(() => { simRunningRef.current = simRunning; }, [simRunning]);
  useEffect(() => { agvAutoRef.current = agvAutoPatrol; }, [agvAutoPatrol]);
  useEffect(() => { agvSpeedRef.current = agvSpeed; }, [agvSpeed]);
  useEffect(() => { showLidarRef.current = showLidar; }, [showLidar]);
  useEffect(() => { lidarBeamsRef.current = lidarBeams; }, [lidarBeams]);
  useEffect(() => { lidarRangeRef.current = lidarRange; }, [lidarRange]);
  useEffect(() => { armPoseRef.current = armPose; }, [armPose]);
  useEffect(() => { twinSimSyncRef.current = twinSimSync; }, [twinSimSync]);
  useEffect(() => { pickPlaceRef.current = pickPlaceActive; }, [pickPlaceActive]);

  const pathRef = useRef<[number, number][]>(planAgvPath(-2.6, 5.6, 2.6, 5.6));
  const patrolIdxRef = useRef(1);
  const resetNonceRef = useRef(0);
  const pathDirtyRef = useRef(true);

  const handleReset = () => {
    resetNonceRef.current += 1;
    patrolIdxRef.current = 1;
    pathRef.current = planAgvPath(-2.6, 5.6, 2.6, 5.6);
    pathDirtyRef.current = true;
    setAgvAutoPatrol(true);
    setPickPlaceActive(false);
    setArmPose({ j1: 18, j2: -16, j3: 32, j4: -22, grip: 72 });
    setTargetLabel('Patrol Loop');
  };

  const handleUrdfUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setUrdfText(reader.result);
        setImportNotice(`Loaded ${file.name}`);
        window.setTimeout(() => setImportNotice(''), 2800);
      }
    };
    reader.readAsText(file);
  };

  const toggleWsBridge = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
      setWsConnected(false);
      setWsStatus('Disconnected');
      return;
    }
    try {
      const ws = new WebSocket(wsUrl);
      ws.onopen = () => {
        setWsConnected(true);
        setWsStatus('Live Bridge Connected');
      };
      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(String(ev.data)) as Partial<ArmPose>;
          setArmPose((prev) => ({
            j1: typeof data.j1 === 'number' ? Math.max(-150, Math.min(150, data.j1)) : prev.j1,
            j2: typeof data.j2 === 'number' ? Math.max(-60, Math.min(60, data.j2)) : prev.j2,
            j3: typeof data.j3 === 'number' ? Math.max(-90, Math.min(90, data.j3)) : prev.j3,
            j4: typeof data.j4 === 'number' ? Math.max(-80, Math.min(80, data.j4)) : prev.j4,
            grip: typeof data.grip === 'number' ? Math.max(0, Math.min(100, data.grip)) : prev.grip,
          }));
        } catch {
          // Ignore malformed telemetry packets.
        }
      };
      ws.onerror = () => {
        setWsConnected(false);
        setWsStatus('No local bridge reachable (using simulated twin)');
      };
      ws.onclose = () => {
        setWsConnected(false);
        wsRef.current = null;
      };
      wsRef.current = ws;
    } catch {
      setWsStatus('Invalid WebSocket URL');
    }
  }, [wsUrl]);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);

  // Main Three.js Robotics Simulation Stage
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E8ECF2');
    scene.fog = new THREE.FogExp2('#E8ECF2', 0.011);

    const camera = new THREE.PerspectiveCamera(
      44,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      120
    );
    camera.position.set(11.5, 8.6, 12.2);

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

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // PMREM IBL reflections (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.48;
    controls.minDistance = 4;
    controls.maxDistance = 30;
    controls.target.set(0, 1.1, 0);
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

    // Lighting
    const hemi = new THREE.HemisphereLight('#F8FAFC', '#CBD5E1', 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#FFFFFF', 2.2);
    sun.position.set(11, 16, 10);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 42;
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const fill = new THREE.DirectionalLight('#BFDBFE', 0.65);
    fill.position.set(-10, 8, -9);
    scene.add(fill);

    // Factory concrete grid floor
    const floorTex = createArchitecturalGridTexture(renderer.capabilities.getMaxAnisotropy(), false);
    const floorGeo = new THREE.PlaneGeometry(FACTORY_HALF * 2, FACTORY_HALF * 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      color: '#ECEFF4',
      roughness: 0.88,
      metalness: 0.04,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Safety aisle perimeter markings
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.65 });
    const makeStripe = (w: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, d), stripeMat);
      m.position.set(x, 0.008, z);
      m.receiveShadow = true;
      scene.add(m);
    };
    makeStripe(16.6, 0.14, 0, 8.2);
    makeStripe(16.6, 0.14, 0, -8.2);
    makeStripe(0.14, 16.6, 8.2, 0);
    makeStripe(0.14, 16.6, -8.2, 0);

    // Perimeter low safety curb walls (also raycast targets for LiDAR)
    const rayTargets: THREE.Object3D[] = [];
    const curbMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.8 });
    const addCurb = (w: number, h: number, d: number, x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), curbMat);
      m.position.set(x, h / 2, z);
      m.receiveShadow = true;
      m.castShadow = true;
      scene.add(m);
      rayTargets.push(m);
    };
    addCurb(FACTORY_HALF * 2, 0.9, 0.25, 0, -FACTORY_HALF);
    addCurb(FACTORY_HALF * 2, 0.9, 0.25, 0, FACTORY_HALF);
    addCurb(0.25, 0.9, FACTORY_HALF * 2, -FACTORY_HALF, 0);
    addCurb(0.25, 0.9, FACTORY_HALF * 2, FACTORY_HALF, 0);

    // Industrial Pallet Racks (4 corners)
    const steelMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.38, metalness: 0.72 });
    const beamMat = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.45, metalness: 0.3 });
    const crateMat = new THREE.MeshStandardMaterial({ color: '#B88B5E', roughness: 0.78 });
    const cobaltMat = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.38, metalness: 0.25 });
    const bodyWhiteMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.32, metalness: 0.15 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.45, metalness: 0.5 });

    const buildRack = (x: number, z: number) => {
      const rack = new THREE.Group();
      rack.position.set(x, 0, z);
      // 4 upright posts
      for (const px of [-1.65, 1.65]) {
        for (const pz of [-0.55, 0.55]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.4, 0.11), steelMat);
          post.position.set(px, 1.7, pz);
          post.castShadow = true;
          rack.add(post);
        }
      }
      // 2 shelves + orange safety beams + stacked crates
      for (const sy of [0.9, 2.05]) {
        const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.08, 1.25), steelMat);
        shelf.position.set(0, sy, 0);
        shelf.castShadow = true;
        rack.add(shelf);
        for (const bz of [-0.6, 0.6]) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.1, 0.06), beamMat);
          beam.position.set(0, sy, bz);
          rack.add(beam);
        }
        for (const cx of [-0.95, 0.05, 0.98]) {
          const h = sy < 1.5 ? 0.68 : 0.58;
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.76, h, 0.8), crateMat);
          box.position.set(cx, sy + 0.04 + h / 2, 0);
          box.castShadow = true;
          rack.add(box);
          rayTargets.push(box);
        }
      }
      // Solid proxy collider for crisp LiDAR returns
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(3.45, 2.9, 1.25),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitBox.position.set(0, 1.45, 0);
      rack.add(hitBox);
      rayTargets.push(hitBox);
      scene.add(rack);
    };
    buildRack(-5.4, -3.2);
    buildRack(5.4, -3.2);
    buildRack(-5.4, 3.4);
    buildRack(5.4, 3.4);

    // Pickup & Drop-off Conveyor Pads for Arm Pick-and-Place
    const buildPad = (x: number, z: number, color: string) => {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 1.1), darkMat);
      base.position.set(x, 0.18, z);
      base.castShadow = true;
      base.receiveShadow = true;
      scene.add(base);
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(1.02, 0.05, 1.02),
        new THREE.MeshStandardMaterial({ color, roughness: 0.45 })
      );
      top.position.set(x, 0.385, z);
      scene.add(top);
    };
    buildPad(-1.9, -0.2, '#10B981'); // Pickup zone
    buildPad(1.9, -0.2, '#2563EB'); // Drop zone

    // Workcell pedestal + 6-Axis Articulated Robot Arm + Dual-Jaw Pneumatic Gripper
    const armGroup = new THREE.Group();
    armGroup.position.set(0, 0, -0.2);
    scene.add(armGroup);

    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.56, 28), steelMat);
    pedBase.position.y = 0.28;
    pedBase.castShadow = true;
    pedBase.receiveShadow = true;
    armGroup.add(pedBase);
    rayTargets.push(pedBase);

    const j1Pivot = new THREE.Group();
    j1Pivot.position.y = 0.56;
    armGroup.add(j1Pivot);

    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.42, 24), bodyWhiteMat);
    waist.position.y = 0.21;
    waist.castShadow = true;
    j1Pivot.add(waist);

    const j2Pivot = new THREE.Group();
    j2Pivot.position.y = 0.42;
    j1Pivot.add(j2Pivot);

    const shoulderHub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.44, 20), cobaltMat);
    shoulderHub.rotation.z = Math.PI / 2;
    j2Pivot.add(shoulderHub);

    const lowerArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.45, 0.22), bodyWhiteMat);
    lowerArm.position.y = 0.725;
    lowerArm.castShadow = true;
    j2Pivot.add(lowerArm);

    const j3Pivot = new THREE.Group();
    j3Pivot.position.y = 1.45;
    j2Pivot.add(j3Pivot);

    const elbowHub = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.38, 18), beamMat);
    elbowHub.rotation.z = Math.PI / 2;
    j3Pivot.add(elbowHub);

    const upperArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.18, 0.18), bodyWhiteMat);
    upperArm.position.y = 0.59;
    upperArm.castShadow = true;
    j3Pivot.add(upperArm);

    const j4Pivot = new THREE.Group();
    j4Pivot.position.y = 1.18;
    j3Pivot.add(j4Pivot);

    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.2, 18), steelMat);
    wrist.position.y = 0.1;
    j4Pivot.add(wrist);

    const gripperHousing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.2), darkMat);
    gripperHousing.position.y = 0.26;
    j4Pivot.add(gripperHousing);

    const jawLeft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.1), cobaltMat);
    jawLeft.position.set(-0.14, 0.46, 0);
    j4Pivot.add(jawLeft);

    const jawRight = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.1), cobaltMat);
    jawRight.position.set(0.14, 0.46, 0);
    j4Pivot.add(jawRight);

    // Payload cube manipulated by gripper during Pick & Place cycle
    const payloadMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.36, metalness: 0.15 });
    const payloadBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), payloadMat);
    payloadBox.castShadow = true;
    payloadBox.position.set(-1.9, 0.57, -0.2);
    scene.add(payloadBox);

    // Autonomous Guided Vehicle (AGV) + Roof-Mounted Spinning LiDAR
    const agv = new THREE.Group();
    agv.position.set(-2.6, 0, 5.6);
    scene.add(agv);

    const agvBase = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.3, 1.48), bodyWhiteMat);
    agvBase.position.y = 0.28;
    agvBase.castShadow = true;
    agvBase.receiveShadow = true;
    agv.add(agvBase);

    const agvTrim = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.52), cobaltMat);
    agvTrim.position.y = 0.18;
    agv.add(agvTrim);

    const agvDeck = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 0.92), crateMat);
    agvDeck.position.set(0, 0.54, -0.14);
    agvDeck.castShadow = true;
    agv.add(agvDeck);

    const agvBeacon = new THREE.Mesh(
      new THREE.BoxGeometry(0.7, 0.06, 0.08),
      new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#D97706', emissiveIntensity: 0.9 })
    );
    agvBeacon.position.set(0, 0.38, 0.72);
    agv.add(agvBeacon);

    for (const wx of [-0.52, 0.52]) {
      for (const wz of [-0.46, 0.46]) {
        const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.1, 18), darkMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx, 0.16, wz);
        wheel.castShadow = true;
        agv.add(wheel);
      }
    }

    const lidarTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.2, 20), steelMat);
    lidarTurret.position.set(0, 0.53, 0.52);
    agv.add(lidarTurret);

    const lidarLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.155, 0.155, 0.06, 20),
      new THREE.MeshStandardMaterial({ color: '#0EA5E9', emissive: '#0284C7', emissiveIntensity: 0.8 })
    );
    lidarLens.position.set(0, 0.55, 0.52);
    agv.add(lidarLens);

    // AGV Planned Path Line + Target Ring
    const pathGeo = new THREE.BufferGeometry();
    const pathMat = new THREE.LineBasicMaterial({ color: '#2563EB' });
    const pathLine = new THREE.Line(pathGeo, pathMat);
    scene.add(pathLine);

    const goalRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.44, 32),
      new THREE.MeshBasicMaterial({ color: '#2563EB', side: THREE.DoubleSide })
    );
    goalRing.rotation.x = -Math.PI / 2;
    goalRing.position.set(2.6, 0.02, 5.6);
    scene.add(goalRing);

    // LiDAR 3D Point Cloud + Ray Fan
    const MAX_BEAMS = 120;
    const lidarPosArr = new Float32Array(MAX_BEAMS * 3);
    const lidarColArr = new Float32Array(MAX_BEAMS * 3);
    const lidarPtsGeo = new THREE.BufferGeometry();
    lidarPtsGeo.setAttribute('position', new THREE.BufferAttribute(lidarPosArr, 3));
    lidarPtsGeo.setAttribute('color', new THREE.BufferAttribute(lidarColArr, 3));
    const lidarPtsMat = new THREE.PointsMaterial({
      size: 0.22,
      vertexColors: true,
      sizeAttenuation: true,
    });
    const lidarPoints = new THREE.Points(lidarPtsGeo, lidarPtsMat);
    scene.add(lidarPoints);

    const fanPosArr = new Float32Array(MAX_BEAMS * 6);
    const fanGeo = new THREE.BufferGeometry();
    fanGeo.setAttribute('position', new THREE.BufferAttribute(fanPosArr, 3));
    const fanMat = new THREE.LineBasicMaterial({
      color: '#0EA5E9',
      transparent: true,
      opacity: 0.35,
    });
    const lidarFan = new THREE.LineSegments(fanGeo, fanMat);
    scene.add(lidarFan);

    // Click floor to command AGV navigation (A* path planning)
    const clickRaycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      clickRaycaster.setFromCamera(pointer, camera);
      const hits = clickRaycaster.intersectObject(floor);
      if (hits.length > 0) {
        const pt = hits[0].point;
        const gx = Math.max(-FACTORY_HALF + 1, Math.min(FACTORY_HALF - 1, pt.x));
        const gz = Math.max(-FACTORY_HALF + 1, Math.min(FACTORY_HALF - 1, pt.z));
        agvAutoRef.current = false;
        setAgvAutoPatrol(false);
        pathRef.current = planAgvPath(agv.position.x, agv.position.z, gx, gz);
        pathDirtyRef.current = true;
        goalRing.position.set(gx, 0.02, gz);
        setTargetLabel(`(${gx.toFixed(1)}m, ${gz.toFixed(1)}m)`);
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObs = new ResizeObserver(() => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    // Simulation state
    const lidarRaycaster = new THREE.Raycaster();
    const sensorOrigin = new THREE.Vector3();
    const rayDir = new THREE.Vector3();
    const tmpColor = new THREE.Color();
    const worldGripPos = new THREE.Vector3();
    let lastTime = performance.now();
    let lastReset = resetNonceRef.current;
    let pickPhase = 0;
    let uiTick = 0;
    let rafId = 0;
    let currentGripVisual = armPoseRef.current.grip;

    const updatePathGeometry = () => {
      const pts = pathRef.current;
      const verts: number[] = [agv.position.x, 0.06, agv.position.z];
      for (const [px, pz] of pts) {
        verts.push(px, 0.06, pz);
      }
      pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      pathGeo.attributes.position.needsUpdate = true;
      if (pts.length > 0) {
        const last = pts[pts.length - 1];
        goalRing.position.set(last[0], 0.02, last[1]);
      }
      pathDirtyRef.current = false;
    };

    const drawRadar = (readings: { angle: number; dist: number }[], maxR: number) => {
      const cvs = radarCanvasRef.current;
      if (!cvs) return;
      const ctx = cvs.getContext('2d');
      if (!ctx) return;
      const W = cvs.width;
      const H = cvs.height;
      const cx = W / 2;
      const cy = H / 2;
      const radius = Math.min(cx, cy) - 10;

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, W, H);

      // Range rings
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      for (const f of [0.25, 0.5, 0.75, 1]) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Crosshair
      ctx.beginPath();
      ctx.moveTo(cx - radius, cy);
      ctx.lineTo(cx + radius, cy);
      ctx.moveTo(cx, cy - radius);
      ctx.lineTo(cx, cy + radius);
      ctx.stroke();

      // AGV center marker
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();

      // Hit points
      for (const r of readings) {
        const norm = Math.min(1, r.dist / maxR);
        const px = cx + Math.sin(r.angle) * radius * norm;
        const py = cy - Math.cos(r.angle) * radius * norm;
        ctx.fillStyle = norm < 0.3 ? '#EF4444' : norm < 0.62 ? '#F59E0B' : '#10B981';
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (resetNonceRef.current !== lastReset) {
        lastReset = resetNonceRef.current;
        agv.position.set(-2.6, 0, 5.6);
        agv.rotation.y = Math.PI / 2;
        payloadBox.position.set(-1.9, 0.57, -0.2);
        pickPhase = 0;
        pathDirtyRef.current = true;
      }

      controls.update();

      // 1) AGV Navigation Movement
      if (simRunningRef.current) {
        if (pathRef.current.length > 0) {
          const [tx, tz] = pathRef.current[0];
          const dx = tx - agv.position.x;
          const dz = tz - agv.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.25) {
            pathRef.current.shift();
            pathDirtyRef.current = true;
          } else {
            const step = Math.min(dist, agvSpeedRef.current * dt);
            agv.position.x += (dx / dist) * step;
            agv.position.z += (dz / dist) * step;
            const targetYaw = Math.atan2(dx, dz);
            let diff = targetYaw - agv.rotation.y;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            agv.rotation.y += diff * Math.min(1, dt * 6);
          }
        } else if (agvAutoRef.current) {
          const nextPt = PATROL_WAYPOINTS[patrolIdxRef.current % PATROL_WAYPOINTS.length];
          patrolIdxRef.current += 1;
          pathRef.current = planAgvPath(agv.position.x, agv.position.z, nextPt[0], nextPt[1]);
          pathDirtyRef.current = true;
        }
        lidarTurret.rotation.y += dt * 4.5;
      }

      if (pathDirtyRef.current) {
        updatePathGeometry();
      }

      // 2) Articulated 6-Axis Robot Arm & Gripper Digital Twin
      let targetPose = armPoseRef.current;
      if (simRunningRef.current && pickPlaceRef.current) {
        pickPhase = (pickPhase + dt * 0.42) % 4.0;
        if (pickPhase < 1.0) {
          // Move over Pickup Pad and close jaws
          const t = pickPhase;
          targetPose = {
            j1: THREE.MathUtils.lerp(0, -90, Math.min(1, t * 1.4)),
            j2: THREE.MathUtils.lerp(0, -34, t),
            j3: THREE.MathUtils.lerp(20, 62, t),
            j4: THREE.MathUtils.lerp(-15, -45, t),
            grip: t > 0.72 ? 24 : 82,
          };
          if (t < 0.75) {
            payloadBox.position.set(-1.9, 0.57, -0.2);
          }
        } else if (pickPhase < 2.2) {
          // Lift and swing across to Drop Pad
          const t = (pickPhase - 1.0) / 1.2;
          targetPose = {
            j1: THREE.MathUtils.lerp(-90, 90, t),
            j2: -14 + Math.sin(t * Math.PI) * 14,
            j3: 32,
            j4: -22,
            grip: 24,
          };
        } else if (pickPhase < 3.1) {
          // Lower and release onto Drop Pad
          const t = (pickPhase - 2.2) / 0.9;
          targetPose = {
            j1: 90,
            j2: THREE.MathUtils.lerp(-14, -34, t),
            j3: THREE.MathUtils.lerp(32, 62, t),
            j4: THREE.MathUtils.lerp(-22, -45, t),
            grip: t > 0.65 ? 85 : 24,
          };
        } else {
          // Return home
          const t = (pickPhase - 3.1) / 0.9;
          targetPose = {
            j1: THREE.MathUtils.lerp(90, 18, t),
            j2: THREE.MathUtils.lerp(-34, -16, t),
            j3: THREE.MathUtils.lerp(62, 32, t),
            j4: THREE.MathUtils.lerp(-45, -22, t),
            grip: 82,
          };
        }
      }

      const blend = twinSimSyncRef.current ? Math.min(1, dt * 7.5) : 1;
      j1Pivot.rotation.y = THREE.MathUtils.lerp(j1Pivot.rotation.y, THREE.MathUtils.degToRad(targetPose.j1), blend);
      j2Pivot.rotation.z = THREE.MathUtils.lerp(j2Pivot.rotation.z, THREE.MathUtils.degToRad(targetPose.j2), blend);
      j3Pivot.rotation.z = THREE.MathUtils.lerp(j3Pivot.rotation.z, THREE.MathUtils.degToRad(targetPose.j3), blend);
      j4Pivot.rotation.z = THREE.MathUtils.lerp(j4Pivot.rotation.z, THREE.MathUtils.degToRad(targetPose.j4), blend);

      currentGripVisual = THREE.MathUtils.lerp(currentGripVisual, targetPose.grip, blend);
      const jawOffset = 0.055 + (currentGripVisual / 100) * 0.145;
      jawLeft.position.x = -jawOffset;
      jawRight.position.x = jawOffset;

      if (pickPlaceRef.current && pickPhase >= 0.75 && pickPhase < 2.8) {
        j4Pivot.updateWorldMatrix(true, false);
        worldGripPos.set(0, 0.48, 0).applyMatrix4(j4Pivot.matrixWorld);
        payloadBox.position.copy(worldGripPos);
      } else if (pickPlaceRef.current && pickPhase >= 2.8) {
        payloadBox.position.set(1.9, 0.57, -0.2);
      }

      // 3) Real 360° Raycast LiDAR Sensor Scan
      const beams = lidarBeamsRef.current;
      const maxR = lidarRangeRef.current;
      lidarPoints.visible = showLidarRef.current;
      lidarFan.visible = showLidarRef.current;

      sensorOrigin.set(0, 0.56, 0.52).applyMatrix4(agv.matrixWorld);
      lidarRaycaster.far = maxR;

      let minDist = maxR;
      const readings: { angle: number; dist: number }[] = [];

      for (let i = 0; i < MAX_BEAMS; i++) {
        if (i >= beams) {
          lidarPosArr[i * 3] = 0;
          lidarPosArr[i * 3 + 1] = -999;
          lidarPosArr[i * 3 + 2] = 0;
          fanPosArr[i * 6] = 0;
          fanPosArr[i * 6 + 1] = -999;
          fanPosArr[i * 6 + 2] = 0;
          fanPosArr[i * 6 + 3] = 0;
          fanPosArr[i * 6 + 4] = -999;
          fanPosArr[i * 6 + 5] = 0;
          continue;
        }
        const localAngle = (i / beams) * Math.PI * 2;
        const worldAngle = localAngle + agv.rotation.y;
        rayDir.set(Math.sin(worldAngle), 0, Math.cos(worldAngle)).normalize();
        lidarRaycaster.set(sensorOrigin, rayDir);

        const hits = lidarRaycaster.intersectObjects(rayTargets, false);
        const dist = hits.length > 0 ? hits[0].distance : maxR;
        if (dist < minDist) minDist = dist;

        const hx = sensorOrigin.x + rayDir.x * dist;
        const hy = sensorOrigin.y;
        const hz = sensorOrigin.z + rayDir.z * dist;

        lidarPosArr[i * 3] = hx;
        lidarPosArr[i * 3 + 1] = hy;
        lidarPosArr[i * 3 + 2] = hz;

        const norm = dist / maxR;
        tmpColor.set(norm < 0.3 ? '#EF4444' : norm < 0.62 ? '#F59E0B' : '#10B981');
        lidarColArr[i * 3] = tmpColor.r;
        lidarColArr[i * 3 + 1] = tmpColor.g;
        lidarColArr[i * 3 + 2] = tmpColor.b;

        fanPosArr[i * 6] = sensorOrigin.x;
        fanPosArr[i * 6 + 1] = sensorOrigin.y;
        fanPosArr[i * 6 + 2] = sensorOrigin.z;
        fanPosArr[i * 6 + 3] = hx;
        fanPosArr[i * 6 + 4] = hy;
        fanPosArr[i * 6 + 5] = hz;

        readings.push({ angle: localAngle, dist });
      }
      lidarPtsGeo.attributes.position.needsUpdate = true;
      lidarPtsGeo.attributes.color.needsUpdate = true;
      fanGeo.attributes.position.needsUpdate = true;

      uiTick += dt;
      if (uiTick > 0.14) {
        uiTick = 0;
        drawRadar(readings, maxR);
        setNearestObstacle(Number(minDist.toFixed(2)));
        setTwinActualGrip(Math.round(currentGripVisual));
        setAgvPoseUi({
          x: Number(agv.position.x.toFixed(2)),
          z: Number(agv.position.z.toFixed(2)),
          yawDeg: Math.round(THREE.MathUtils.radToDeg(agv.rotation.y)),
        });
      }

      renderer.render(scene, camera);
    };

    updatePathGeometry();
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObs.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      overlayCtrl.dispose();
      overlayCtrlRef.current = null;
      controls.dispose();
      envTex.dispose();
      pmrem.dispose();
      floorTex.dispose();
      renderer.dispose();
    };
  }, []);

  const gripForceNewtons = Math.round(((100 - twinActualGrip) / 100) * 65);

  return (
    <section className="space-y-4">
      {/* Compact Header Toolbar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div>
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] leading-tight">
              {isAr ? 'مختبر الروبوتات والتوأم الرقمي' : 'Robotics & Digital Twin Lab'}
            </h1>
            <p className="text-[11px] text-[#5B6472]">
              {isAr
                ? 'استيراد URDF/USD · محاكاة LiDAR · ملاحة AGV · توأم رقمي للذراع والملقط'
                : 'URDF/USD Import · Raycast LiDAR · AGV A* Navigation · Gripper Digital Twin'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLidar((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
              showLidar
                ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            <span>LiDAR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const next = !agvAutoPatrol;
              setAgvAutoPatrol(next);
              setTargetLabel(next ? 'Patrol Loop' : 'Manual Click');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
              agvAutoPatrol
                ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>{agvAutoPatrol ? (isAr ? 'دورية تلقائية' : 'Auto Patrol') : (isAr ? 'توجيه يدوي' : 'Manual Nav')}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
          </button>

          <button
            type="button"
            onClick={() => setSimRunning((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md text-xs font-semibold text-white cursor-pointer ${
              simRunning ? 'bg-[#111827] hover:bg-[#1F2937]' : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
            }`}
          >
            {simRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{simRunning ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'تشغيل' : 'Run Sim')}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Live 3D Factory Cell + Right Engineering Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-stretch">
        <div className="relative rounded-xl bg-[#E8ECF2] border border-[#E2E5EA] overflow-hidden h-[500px] lg:h-[620px]">
          <div ref={containerRef} className="w-full h-full cursor-crosshair" />

          <div className="pointer-events-none absolute top-3 left-3 bg-white/95 border border-[#D8DCE3] rounded-lg px-3 py-1.5 text-[11px] font-medium text-[#111827] shadow-sm">
            {isAr
              ? `انقر على الأرضية لتوجيه AGV · الهدف: ${targetLabel}`
              : `Click factory floor to route AGV · Target: ${targetLabel}`}
          </div>

          <div className="pointer-events-none absolute bottom-3 left-3 flex flex-wrap items-center gap-3 bg-white/95 border border-[#D8DCE3] rounded-lg px-3 py-1.5 text-[11px] text-[#374151] shadow-sm font-code tabular-nums">
            <span>AGV ({agvPoseUi.x}, {agvPoseUi.z})m</span>
            <span>Clearance: <strong className={nearestObstacle < 1.8 ? 'text-red-600' : 'text-emerald-700'}>{nearestObstacle.toFixed(2)}m</strong></span>
            <span>Grip: <strong>{twinActualGrip}%</strong></span>
          </div>
        </div>

        {/* Right Side Inspector */}
        <aside className="rounded-xl bg-white border border-[#E2E5EA] flex flex-col lg:h-[620px] overflow-hidden">
          <div className="grid grid-cols-3 border-b border-[#E2E5EA] bg-[#F8F9FB]">
            {(
              [
                ['sensors', isAr ? 'LiDAR وAGV' : 'LiDAR & AGV', Radar],
                ['twin', isAr ? 'التوأم الرقمي' : 'Gripper Twin', Wrench],
                ['import', isAr ? 'URDF / USD' : 'URDF / USD', Upload],
              ] as const
            ).map(([id, label, Icon]) => {
              const active = panelMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPanelMode(id)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 text-[11px] font-semibold border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#2563EB] border-[#2563EB] bg-white'
                      : 'text-[#5B6472] border-transparent hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {panelMode === 'sensors' && (
              <>
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-semibold text-[#111827]">
                      {isAr ? 'رادار LiDAR العلوي المباشر' : 'Top-Down LiDAR Polar Scan'}
                    </span>
                    <span className="font-code text-[11px] text-[#5B6472]">
                      {lidarBeams} rays
                    </span>
                  </div>
                  <div className="flex justify-center rounded-lg bg-[#0F172A] border border-[#1E293B] p-2">
                    <canvas ref={radarCanvasRef} width={220} height={220} className="rounded" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-2.5">
                    <div className="text-[11px] text-[#5B6472]">Min Clearance</div>
                    <div className="font-code font-semibold text-sm text-[#111827] mt-0.5 tabular-nums">
                      {nearestObstacle.toFixed(2)} m
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-2.5">
                    <div className="text-[11px] text-[#5B6472]">AGV Heading</div>
                    <div className="font-code font-semibold text-sm text-[#111827] mt-0.5 tabular-nums">
                      {agvPoseUi.yawDeg}°
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#374151] font-medium">AGV Speed</span>
                      <span className="font-code text-[#5B6472] tabular-nums">{agvSpeed.toFixed(1)} m/s</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4.5}
                      step={0.1}
                      value={agvSpeed}
                      onChange={(e) => setAgvSpeed(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-[#374151] font-medium">LiDAR Range</span>
                      <span className="font-code text-[#5B6472] tabular-nums">{lidarRange.toFixed(1)} m</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={12}
                      step={0.5}
                      value={lidarRange}
                      onChange={(e) => setLidarRange(Number(e.target.value))}
                      className="w-full studio-slider"
                    />
                  </div>

                  <div>
                    <div className="text-xs text-[#374151] font-medium mb-1.5">Beam Resolution</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {([36, 72, 120] as const).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setLidarBeams(n)}
                          className={`py-1.5 rounded-md text-xs font-code border cursor-pointer ${
                            lidarBeams === n
                              ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8] font-semibold'
                              : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
                          }`}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </>
            )}

            {panelMode === 'twin' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#111827]">
                      {isAr ? 'دورة التقاط ووضع تلقائية' : 'Pick & Place Demo Cycle'}
                    </div>
                    <div className="text-[11px] text-[#5B6472]">
                      Simulated hardware ↔ digital twin loop
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPickPlaceActive((v) => !v)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      pickPlaceActive
                        ? 'bg-[#111827] text-white'
                        : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                    }`}
                  >
                    {pickPlaceActive ? 'Stop' : 'Start'}
                  </button>
                </div>

                <label className="flex items-center justify-between text-xs text-[#374151] bg-[#F4F5F7] border border-[#E2E5EA] rounded-lg px-3 py-2 cursor-pointer">
                  <span>Smooth Twin Sync (Simulated)</span>
                  <input
                    type="checkbox"
                    checked={twinSimSync}
                    onChange={(e) => setTwinSimSync(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-2.5">
                    <div className="text-[11px] text-[#5B6472]">Actual Jaw Open</div>
                    <div className="font-code font-semibold text-sm text-[#111827] mt-0.5 tabular-nums">
                      {twinActualGrip}%
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-2.5">
                    <div className="text-[11px] text-[#5B6472]">Clamp Force</div>
                    <div className="font-code font-semibold text-sm text-[#111827] mt-0.5 tabular-nums">
                      {gripForceNewtons} N
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {(
                    [
                      ['j1', 'J1 Base Waist', -150, 150, '°'],
                      ['j2', 'J2 Shoulder', -60, 60, '°'],
                      ['j3', 'J3 Elbow', -90, 90, '°'],
                      ['j4', 'J4 Wrist Pitch', -80, 80, '°'],
                      ['grip', 'Gripper Jaws', 0, 100, '%'],
                    ] as const
                  ).map(([k, label, min, max, unit]) => (
                    <div key={k}>
                      <div className="flex justify-between text-xs mb-0.5">
                        <span className="text-[#374151] font-medium">{label}</span>
                        <span className="font-code text-[#5B6472] tabular-nums">
                          {Math.round(armPose[k])}
                          {unit}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={1}
                        disabled={pickPlaceActive}
                        value={armPose[k]}
                        onChange={(e) =>
                          setArmPose((prev) => ({ ...prev, [k]: Number(e.target.value) }))
                        }
                        className="w-full studio-slider disabled:opacity-45"
                      />
                    </div>
                  ))}
                </div>

                {/* Optional Real Local WebSocket Bridge for Physical Gripper */}
                <div className="border-t border-[#E2E5EA] pt-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                    {wsConnected ? (
                      <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5 text-[#6B7280]" />
                    )}
                    <span>Hardware WebSocket Bridge</span>
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      dir="ltr"
                      value={wsUrl}
                      onChange={(e) => setWsUrl(e.target.value)}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs font-code text-[#111827]"
                    />
                    <button
                      type="button"
                      onClick={toggleWsBridge}
                      className="px-2.5 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer shrink-0"
                    >
                      {wsConnected ? 'Drop' : 'Link'}
                    </button>
                  </div>
                  {wsStatus && <div className="text-[11px] text-[#5B6472]">{wsStatus}</div>}
                </div>
              </>
            )}

            {panelMode === 'import' && (
              <>
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#111827]">
                    {isAr ? 'مكتبة الروبوتات القياسية' : 'Robot Definition Library'}
                  </label>
                  <select
                    value={selectedBuiltin}
                    onChange={(e) => {
                      const found = BUILTIN_ROBOTS.find((b) => b.id === e.target.value);
                      if (found) {
                        setSelectedBuiltin(found.id);
                        setUrdfText(found.urdf);
                      }
                    }}
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#D8DCE3] text-xs text-[#111827]"
                  >
                    {BUILTIN_ROBOTS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>

                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#9CA3AF] hover:border-[#2563EB] bg-[#F8F9FB] text-xs font-medium text-[#374151] cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>Upload local .urdf XML file</span>
                    <input
                      type="file"
                      accept=".urdf,.xml"
                      onChange={handleUrdfUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-code font-semibold text-[#111827]">
                      {parsedRobot.name}
                    </span>
                    <span className="text-[11px] text-[#5B6472]">
                      {parsedRobot.links.length} links · {parsedRobot.joints.length} joints
                    </span>
                  </div>

                  <div className="max-h-[168px] overflow-y-auto space-y-1 pr-1">
                    {parsedRobot.joints.map((j) => (
                      <div
                        key={j.name}
                        className="rounded bg-white border border-[#E2E5EA] px-2.5 py-1.5 text-[11px]"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-code font-medium text-[#111827]">{j.name}</span>
                          <span className="text-[#2563EB] font-medium">{j.type}</span>
                        </div>
                        <div className="text-[#6B7280] font-code mt-0.5 truncate">
                          {j.parent} → {j.child}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onImportRobotToScene(parsedRobot);
                    setImportNotice(`Added "${parsedRobot.name}" to 3D Editor`);
                    window.setTimeout(() => setImportNotice(''), 2800);
                  }}
                  className="w-full py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'استيراد إلى المحرر 3D' : 'Import Robot to 3D Scene'}
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(`${parsedRobot.name}.urdf`, urdfText, 'application/xml')
                    }
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white hover:bg-[#F4F5F7] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>.URDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        `${parsedRobot.name}.usda`,
                        generateFactoryUsda(project, parsedRobot.name, armPose, agvPoseUi),
                        'text/plain'
                      )
                    }
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-white hover:bg-[#F4F5F7] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>.USDA</span>
                  </button>
                </div>

                {importNotice && (
                  <div className="text-xs text-emerald-700 font-medium text-center">
                    {importNotice}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      <SceneOverlayPanel
        title={isAr ? 'إضافة وتحرير عناصر المختبر (أجسام، شخصيات، كاميرات، إضاءات، ماتريالز)' : 'Robotics Scene Items (Add, Move, Rotate, Scale, Materials, Lights & Cameras)'}
        items={overlayItems}
        selectedId={overlaySelectedId}
        gizmoMode={overlayGizmoMode}
        materials={project.materials}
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
            name: 'Robotics Mat',
            baseColor: '#2563EB',
            emissive: '#000000',
            emissiveIntensity: 0,
            roughness: 0.4,
            metalness: 0.45,
            clearcoat: 0.25,
            opacity: 1,
            wireframe: false,
          };
          onAddMaterial?.(mat);
          setOverlayItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, materialId: matId } : it)));
        }}
        onUpdateMaterial={(matId, patch) =>
          onUpdateProject?.({
            materials: project.materials.map((m) => (m.id === matId ? { ...m, ...patch } : m)),
          })
        }
        onSendToEditor={onSendOverlayToEditor}
      />
    </section>
  );
}
