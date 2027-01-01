import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Crosshair,
  Droplets,
  Flame,
  Gem,
  Heart,
  KeyRound,
  Map,
  Mouse,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import type { Language } from '../../types/forge';
import {
  BIOME_PALETTES,
  createSeededRng,
  type LegendLevelSpec,
} from '../../data/legendLevels';
import { sfx } from './legendAudio';
import {
  createAnimatedWaterMaterial,
  createSkyDome,
  createSoftParticleTex,
  createTerrainMicroPbr,
  createWoodPbr,
} from './legendPbrTextures';
import {
  animateMonster3D,
  buildChest3D,
  buildCrackedBoulderPuzzle3D,
  buildMonster3D,
  buildPrisonerCage3D,
  buildPuzzleSeal3D,
  buildTrap3D,
  type MonsterKind,
  type TrapKind,
} from './legendMonstersTraps';
import { buildLeshenBoss3D, buildVampireBoss3D } from './legend3dModels';
import {
  buildBarrelCrateCluster3D,
  buildCampfire3D,
  buildCottage3D,
  buildDeerStag3D,
  buildGuardian3D,
  buildLinkHero3D,
  buildMossyRuinPillar3D,
  buildPathLantern3D,
  buildPot3D,
  buildSheikahTower3D,
  buildSkyIsland3D,
  buildSoaringEagle3D,
  buildSplitRailFence3D,
  buildTriforceAltar3D,
  buildWaystoneSign3D,
  getHyruleHeight,
  getHyruleRegion,
  type Campfire3D,
  type DeerStag3D,
  type SoaringEagle3D,
} from './zeldaWorldBuilders';
import {
  applyArtStyleToScene,
  LEGEND_ART_STYLES,
  type LegendArtStyle,
} from './legendStylePipeline';
import { LegendStyleOverlay } from './LegendStyleOverlay';
import {
  angleDiff,
  damp,
  EventCameraRig,
  FixedTimestepAccumulator,
  integrateHorizontalVelocity,
  JumpController,
  reflectVelocityXZ,
  resolveCircleSeparation,
  resolveStaticColliders,
  sampleObstacleTopY,
  sampleTerrainNormal,
  SpringScalar,
  type BoxCollider,
  type CircleCollider,
} from './legendPhysics';
import { createRealisticTreeAssets } from './legendTreeFactory';
import {
  attachSafeKeyboard,
  preventButtonFocus,
  readDirectionalInput,
} from './legendInput';
import {
  buildZLockReticle3D,
  createEnemyHealthBar3D,
  createWetnessController,
  FloatingPopupPool,
  type EnemyHealthBar3D,
} from './legendCombatFx';

interface ZeldaWorld3dEngineProps {
  language: Language;
  artStyle?: LegendArtStyle;
  levelSpec: LegendLevelSpec;
  totalLevels?: number;
  onLevelComplete?: (score: number) => void;
  onNextLevel?: () => void;
  onOpenLevelSelect?: () => void;
}

interface Burst3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

interface ShockRing3D {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
  maxScale: number;
}

interface Proj3D {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  owner: 'player' | 'enemy';
  dmg: number;
  life: number;
  parriable?: boolean;
}

interface Bomb3D {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  timer: number;
}

interface MonsterEnt {
  mesh: THREE.Group;
  kind: MonsterKind | 'guardian';
  elite: boolean;
  eye?: THREE.Mesh;
  head?: THREE.Group;
  x: number;
  y: number;
  z: number;
  baseX: number;
  baseZ: number;
  vx: number;
  vz: number;
  kbVx: number;
  kbVy: number;
  kbVz: number;
  airY: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  hitFlash: number;
  atkCd: number;
  hpBar?: EnemyHealthBar3D;
}

interface TrapEnt {
  root: THREE.Group;
  activePart: THREE.Object3D;
  telegraph?: THREE.Mesh;
  kind: TrapKind;
  x: number;
  y: number;
  z: number;
  phase: number;
  lastPulseCycle?: number;
}

interface PrisonerEnt {
  root: THREE.Group;
  bars: THREE.Group;
  prisoner: THREE.Group;
  lock: THREE.Mesh;
  halo: THREE.Mesh;
  lArm: THREE.Object3D;
  rArm: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  freed: boolean;
  joyT: number;
  collider?: CircleCollider;
}

interface CrackedBoulderEnt {
  root: THREE.Group;
  core: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  broken: boolean;
  grantsSeal: boolean;
  collider?: CircleCollider;
}

interface SealEnt {
  root: THREE.Group;
  core: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  active: boolean;
}

interface TowerEnt {
  root: THREE.Group;
  orb: THREE.Mesh;
  ring: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  lit: boolean;
}

interface PotEnt {
  mesh: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  broken: boolean;
  collider?: CircleCollider;
}

interface FairyEnt {
  mesh: THREE.Group;
  x: number;
  y: number;
  z: number;
  phase: number;
  active: boolean;
}

interface ChestEnt {
  root: THREE.Group;
  lid: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  opened: boolean;
}

interface RadarBlip {
  x: number;
  y: number;
  kind: 'seal' | 'tower' | 'monster' | 'boss' | 'altar' | 'fairy' | 'prisoner';
}

const MONSTER_POOL: MonsterKind[] = [
  'stalker',
  'skeleton',
  'golem',
  'wraith',
  'drake',
  'bokoblin',
  'lizalfos',
  'darknut',
  'chuchu',
];
const TRAP_POOL: TrapKind[] = [
  'spike',
  'pendulum',
  'saw',
  'laser',
  'crusher',
  'geyser',
  'flame_spinner',
  'frost_nova',
  'rune_mine',
];

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function ZeldaWorld3dEngine({
  language,
  artStyle = 'anime',
  levelSpec,
  totalLevels = 100,
  onLevelComplete,
  onNextLevel,
  onOpenLevelSelect,
}: ZeldaWorld3dEngineProps) {
  const isAr = language === 'ar';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const soundRef = useRef(true);
  const artStyleRef = useRef<LegendArtStyle>(artStyle);
  artStyleRef.current = artStyle;
  const onCompleteRef = useRef(onLevelComplete);
  onCompleteRef.current = onLevelComplete;
  const onNextLevelRef = useRef(onNextLevel);
  onNextLevelRef.current = onNextLevel;
  const levelNumRef = useRef(levelSpec.level);
  levelNumRef.current = levelSpec.level;
  const totalLevelsRef = useRef(totalLevels);
  totalLevelsRef.current = totalLevels;

  const impactTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const regionTimerRef = useRef<number | null>(null);
  const lightningTimerRef = useRef<number | null>(null);

  const styleHandlesRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    sun: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
  } | null>(null);

  const [muted, setMuted] = useState(false);
  const [freeLook, setFreeLook] = useState(false);
  const freeLookRef = useRef(false);
  freeLookRef.current = freeLook;
  const camOrbitRef = useRef({ yaw: 0, pitch: 0.44, dist: 19 });
  const dragStateRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });
  const [timeOfDay, setTimeOfDay] = useState<'golden' | 'noon' | 'dawn' | 'dusk' | 'night' | 'auto'>('golden');
  const timeOfDayRef = useRef<'golden' | 'noon' | 'dawn' | 'dusk' | 'night' | 'auto'>('golden');
  timeOfDayRef.current = timeOfDay;
  const [phase, setPhase] = useState<'title' | 'playing' | 'won' | 'lost'>('title');
  const [banner, setBanner] = useState<string | null>(null);
  const [regionToast, setRegionToast] = useState<{ name: string; accent: string } | null>(null);
  const [impactFlash, setImpactFlash] = useState(false);
  const [lightningFlash, setLightningFlash] = useState(false);
  const [showRiddle, setShowRiddle] = useState(true);
  const [resetNonce, setResetNonce] = useState(0);

  const [hud, setHud] = useState({
    score: 0,
    hp: 12, // 12 half-hearts => 6 full hearts!
    maxHp: 12,
    stamina: 100,
    rupees: 0,
    arrows: 24,
    puzzlesDone: 0,
    puzzlesReq: levelSpec.puzzleGoal.required,
    prisonersFreed: 0,
    prisonersTotal: 6,
    towersLit: 0,
    towersTotal: 6,
    chestsOpened: 0,
    monstersSlain: 0,
    combo: 0,
    lockedOn: false,
    gliding: false,
    guarding: false,
    inWater: false,
    wetness: 0,
    ridingDeer: false,
    nearDeer: false,
    portalUnlocked: false,
    bossHp: 0,
    bossMax: 0,
    bossVisible: false,
    distToGoal: 0,
    compassDeg: 0,
    coords: { x: 0, z: 0 },
    blips: [] as RadarBlip[],
    regionName: isAr ? 'مروج هايرول الوسطى' : 'Central Hyrule Meadow',
  });

  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  soundRef.current = !muted;
  const actionQueueRef = useRef<string[]>([]);

  const flashBanner = useCallback((text: string, ms = 1150) => {
    setBanner(text);
    if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => {
      setBanner((cur) => (cur === text ? null : cur));
      bannerTimerRef.current = null;
    }, ms);
  }, []);

  const showRegion = useCallback((name: string, accent: string) => {
    setRegionToast({ name, accent });
    if (regionTimerRef.current !== null) window.clearTimeout(regionTimerRef.current);
    regionTimerRef.current = window.setTimeout(() => {
      setRegionToast(null);
      regionTimerRef.current = null;
    }, 2600);
  }, []);

  const triggerAction = useCallback((act: string) => {
    if (phaseRef.current !== 'playing') return;
    actionQueueRef.current.push(act);
    viewportRef.current?.focus();
  }, []);

  const setVirtualKey = useCallback((code: string, down: boolean) => {
    if (down) {
      if (phaseRef.current !== 'playing') return;
      keysRef.current.add(code);
    } else {
      keysRef.current.delete(code);
    }
  }, []);

  const startPlaying = useCallback(() => {
    keysRef.current.clear();
    actionQueueRef.current = [];
    setPhase('playing');
    showRegion(isAr ? 'مروج هايرول الوسطى' : 'Central Hyrule Meadow', '#a3e635');
    viewportRef.current?.focus();
  }, [isAr, showRegion]);

  useEffect(() => {
    const handles = styleHandlesRef.current;
    if (!handles) return;
    applyArtStyleToScene(
      handles.scene,
      handles.renderer,
      artStyle,
      handles.sun,
      handles.hemi
    );
  }, [artStyle]);

  useEffect(() => {
    setPhase('title');
    setBanner(null);
    keysRef.current.clear();
    actionQueueRef.current = [];
  }, [levelSpec.id]);

  useEffect(() => {
    if (phase !== 'playing') {
      keysRef.current.clear();
      actionQueueRef.current = [];
    }
  }, [phase]);

  useEffect(() => {
    return () => {
      if (impactTimerRef.current !== null) window.clearTimeout(impactTimerRef.current);
      if (bannerTimerRef.current !== null) window.clearTimeout(bannerTimerRef.current);
      if (regionTimerRef.current !== null) window.clearTimeout(regionTimerRef.current);
      if (lightningTimerRef.current !== null) window.clearTimeout(lightningTimerRef.current);
    };
  }, []);

  useEffect(() => {
    return attachSafeKeyboard(keysRef.current, (code, isRepeat) => {
      const curPhase = phaseRef.current;
      if (curPhase === 'title') {
        if ((code === 'Enter' || code === 'Space') && !isRepeat) {
          startPlaying();
        }
        return;
      }
      if (curPhase === 'won' || curPhase === 'lost') {
        if (code === 'Enter' && !isRepeat) {
          if (curPhase === 'won' && onNextLevelRef.current && levelNumRef.current < totalLevelsRef.current) {
            onNextLevelRef.current();
          } else {
            keysRef.current.clear();
            actionQueueRef.current = [];
            setResetNonce((n) => n + 1);
            setPhase('playing');
            viewportRef.current?.focus();
          }
        }
        return;
      }
      if (curPhase === 'playing' && !isRepeat) {
        if (code === 'Space') actionQueueRef.current.push('jump_or_glide');
        if (code === 'KeyJ') actionQueueRef.current.push('sword');
        if (code === 'KeyK') actionQueueRef.current.push('spin');
        if (code === 'KeyL') actionQueueRef.current.push('arrow');
        if (code === 'KeyB') actionQueueRef.current.push('bomb');
        if (code === 'KeyF') actionQueueRef.current.push('parry');
        if (code === 'KeyQ') actionQueueRef.current.push('lock');
        if (code === 'KeyH') actionQueueRef.current.push('heal');
        if (code === 'KeyT') actionQueueRef.current.push('warp');
        if (code === 'KeyE' || code === 'KeyR') actionQueueRef.current.push('mount');
        if (code === 'ShiftLeft' || code === 'ShiftRight') actionQueueRef.current.push('dash');
      }
    });
  }, [startPlaying]);

  useEffect(() => {
    const host = mountRef.current;
    if (!host) return;
    const width = host.clientWidth || 880;
    const height = host.clientHeight || 490;
    const isSoftwareGl = detectSoftwareGl();
    const pal = BIOME_PALETTES[levelSpec.biome];
    const rng = createSeededRng(levelSpec.seed + resetNonce * 97);

    // Full 50x-expanded Hyrule span (1,150–1,850m!)
    const worldSpan = levelSpec.worldLength;
    const halfSpan = worldSpan * 0.5;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = null;

    // Subtle PBR environment reflections for Master Sword & Shield without washing out terrain
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(50, width / height, 0.15, 760);

    // Expansive Animated Sky Dome + Dynamic 3-Point Lighting Rig
    const sky = createSkyDome(pal.skyTop, pal.skyMid, pal.skyBot, pal.sunHex);
    sky.scale.setScalar(2.6);
    scene.add(sky);

    // GPU-gated Post-Processing (Selective HDR Bloom > 1.45 + OutputPass)
    const composer = !isSoftwareGl ? new EffectComposer(renderer) : null;
    let bloomPass: UnrealBloomPass | null = null;
    if (composer) {
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.11, 0.22, 1.45);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const hemi = new THREE.HemisphereLight('#b5dcff', '#1b3520', 0.52);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(pal.sunHex, 1.32);
    sun.position.set(22, 38, 22);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -36;
    sun.shadow.camera.right = 36;
    sun.shadow.camera.top = 36;
    sun.shadow.camera.bottom = -36;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);
    scene.add(sun.target);

    const rim = new THREE.DirectionalLight('#7dd3fc', 0.3);
    rim.position.set(-20, 14, -22);
    scene.add(rim);

    const fxLight = new THREE.PointLight('#38bdf8', 0, 20);
    scene.add(fxLight);

    // ============ SCULPTED 112x112 VERTEX-COLORED ROLLING HYRULE TERRAIN ============
    const segs = 112;
    const tGeo = new THREE.PlaneGeometry(worldSpan, worldSpan, segs, segs);
    tGeo.rotateX(-Math.PI / 2);
    const posAttr = tGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    const cTmp = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const h = getHyruleHeight(vx, vz, halfSpan);
      posAttr.setY(i, h);

      // Rich RDR2 frontier biome elevation coloring + winding packed dirt trails
      const riverZ = Math.sin(vx * 0.0085) * 42;
      const distR = Math.abs(vz - riverZ);
      // Main North-South frontier wagon road (Village -> Central Bridge -> Triforce Citadel)
      const mainRoadX = Math.sin(vz * 0.015) * 8.5 * Math.min(1, Math.abs(vz) / 48);
      const distMainRoad = Math.abs(vx - mainRoadX);
      // East-West crossroad curving south of the river toward outer bridges
      const crossRoadZ = 28 + Math.sin(vx * 0.014) * 14;
      const distCrossRoad = Math.abs(vz - crossRoadZ);
      const onTrail =
        (vz > -halfSpan * 0.68 && vz < 140 && distMainRoad < 6.2) ||
        (Math.abs(vx) < halfSpan * 0.62 && distCrossRoad < 5.4);
      const trailEdge = Math.min(
        vz > -halfSpan * 0.68 && vz < 140 ? distMainRoad / 6.2 : 2,
        Math.abs(vx) < halfSpan * 0.62 ? distCrossRoad / 5.4 : 2
      );

      if (distR < 19) {
        cTmp.set('#bfa072'); // Damp sandy riverbank
      } else if (vz < -halfSpan * 0.4 && h > 9) {
        cTmp.set('#8f959c'); // Citadel highland limestone
      } else if (vx > halfSpan * 0.25 && h > 2.5) {
        cTmp.set('#8c5b3b'); // Red sandstone frontier earth
      } else if (vx < -halfSpan * 0.22) {
        cTmp.set(h > 3 ? '#2d6332' : '#234f29'); // Deep pine timberland
      } else if (h > 14) {
        cTmp.set('#635b52'); // Stratified rocky ridge
      } else if (h > 4.5) {
        cTmp.set('#5e7c34'); // Sun-warmed golden-olive upland meadow
      } else {
        cTmp.set('#44782e'); // Lush frontier prairie grass
      }
      // Subtle organic soil/grass mottling
      const noise = Math.sin(vx * 0.05) * Math.cos(vz * 0.05) * 0.045 + Math.sin(vx * 0.12 - vz * 0.09) * 0.025;
      cTmp.offsetHSL(noise * 0.18, 0, noise);

      // Blend packed dirt wagon trails smoothly into terrain
      if (onTrail && distR >= 19) {
        const blend = Math.max(0, Math.min(1, 1 - trailEdge * trailEdge));
        const dirtCol = new THREE.Color('#9c7f57').lerp(new THREE.Color('#7a5e3c'), Math.abs(Math.sin(vx * 0.08 + vz * 0.07)) * 0.45);
        cTmp.lerp(dirtCol, blend * 0.86);
      }

      colors[i * 3] = cTmp.r;
      colors[i * 3 + 1] = cTmp.g;
      colors[i * 3 + 2] = cTmp.b;
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tGeo.computeVertexNormals();

    const terrainMicro = createTerrainMicroPbr(36, 36);
    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: terrainMicro.map,
      bumpMap: terrainMicro.bumpMap,
      bumpScale: 0.28,
      roughness: 0.88,
      metalness: 0.03,
    });
    const terrain = new THREE.Mesh(tGeo, terrainMat);
    terrain.receiveShadow = true;
    terrain.userData.skipOutline = true;
    scene.add(terrain);

    // Winding Shimmering Azure River Mesh (animated specular crests & ripples)
    const waterGeo = new THREE.PlaneGeometry(worldSpan, 34, 96, 6);
    waterGeo.rotateX(-Math.PI / 2);
    const wPos = waterGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wPos.count; i++) {
      const wx = wPos.getX(i);
      const wz = wPos.getZ(i);
      wPos.setZ(i, wz + Math.sin(wx * 0.0085) * 42);
    }
    waterGeo.computeVertexNormals();
    const waterMat = createAnimatedWaterMaterial(
      levelSpec.biome === 'volcano' ? '#ea580c' : levelSpec.biome === 'bloodmoon' ? '#9f1239' : '#0ea5e9',
      levelSpec.biome === 'volcano' ? '#dc2626' : '#0369a1',
      levelSpec.biome === 'volcano' ? 0.65 : 0.28,
      0.84
    );
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.y = -0.35;
    water.userData.skipOutline = true;
    water.userData.preserveShader = true;
    scene.add(water);

    // ============ SOLID PHYSICS COLLIDER REGISTRIES ============
    const solidCircles: CircleCollider[] = [];
    const solidBoxes: BoxCollider[] = [];
    const bridgeDefs: Array<{ x: number; z: number; halfW: number; halfD: number }> = [];
    const skyIslandDefs: Array<{ mesh: THREE.Group; baseY: number; x: number; z: number; radius: number; scale: number; phase: number }> = [];

    // 5 Arched Wooden Plank Bridges crossing Zora's Azure River with side railings & sloped ramps
    const woodTex = createWoodPbr(2, 6);
    const bridgeMat = new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.14,
      color: '#b45309',
      roughness: 0.72,
    });
    const railMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.78 });
    const bridgeHalfW = 7.0;
    const bridgeHalfD = 22.0;

    // Exact analytical bridge surface height (shared by mesh builder AND physics solver!)
    const getBridgeSurfaceY = (localZ: number): number => {
      const u = Math.min(1, Math.abs(localZ) / bridgeHalfD);
      // Flat peak near center, smooth ramp descending cleanly to ground bank at both ends
      return 0.15 + Math.cos(u * Math.PI * 0.5) * 1.45;
    };

    for (const bx of [-halfSpan * 0.55, -halfSpan * 0.25, 0, halfSpan * 0.25, halfSpan * 0.55]) {
      const bz = Math.sin(bx * 0.0085) * 42;
      bridgeDefs.push({ x: bx, z: bz, halfW: bridgeHalfW, halfD: bridgeHalfD });

      // Smooth arched bridge deck geometry (matches getBridgeSurfaceY exactly!)
      const bGeo = new THREE.BoxGeometry(bridgeHalfW * 2, 0.9, bridgeHalfD * 2, 2, 1, 24);
      const bp = bGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < bp.count; i++) {
        const lz = bp.getZ(i);
        const ly = bp.getY(i);
        const deckTop = getBridgeSurfaceY(lz);
        // Top vertices sit at deckTop, bottom vertices hang 0.9m below
        bp.setY(i, ly > 0 ? deckTop : deckTop - 0.9);
      }
      bGeo.computeVertexNormals();
      const br = new THREE.Mesh(bGeo, bridgeMat);
      br.position.set(bx, 0, bz);
      br.receiveShadow = true;
      br.castShadow = true;
      scene.add(br);

      // Decorative wooden railing posts + continuous side curb rail
      for (const side of [-1, 1]) {
        const rx = bx + side * (bridgeHalfW - 0.45);
        for (let rz = -bridgeHalfD + 2; rz <= bridgeHalfD - 2; rz += 6) {
          const postTop = getBridgeSurfaceY(rz);
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.55, 0.45), railMat);
          post.position.set(rx, postTop + 0.75, bz + rz);
          post.castShadow = true;
          scene.add(post);
        }
        const railGeo = new THREE.BoxGeometry(0.32, 0.26, bridgeHalfD * 2, 1, 1, 16);
        const rp = railGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < rp.count; i++) {
          const lz = rp.getZ(i);
          rp.setY(i, rp.getY(i) + getBridgeSurfaceY(lz) + 1.32);
        }
        railGeo.computeVertexNormals();
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.set(rx, 0, bz);
        scene.add(rail);

        // Side stone curb collision so Link stays neatly on the bridge unless jumping over
        solidBoxes.push({
          x: rx,
          z: bz,
          halfW: 0.35,
          halfD: bridgeHalfD - 1.5,
          minY: -0.5,
          maxY: 2.35,
        });
      }
    }

    // ============ MASS INSTANCED MULTI-SPECIES FOREST, WILDFLOWERS, BOULDERS & PROPS ============
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    // 720 Sculpted Multi-Species Realistic Trees (furrowed bark + multi-limb trunks + noise-carved canopies):
    // Species 0: Dual-Layer Alpine Conifer Pine (drooping serrated boughs)
    // Species 1: Broadleaf Meadow Oak (forked limbs + 8 organic foliage clusters)
    // Species 2: Blossom Sakura / Autumn Maple (graceful leaning trunk + wide petal-cloud canopy)
    // Species 3: Riverside Weeping Willow (arched trunk + cascading vine curtains)
    const treeCount = 720;
    const pineTotal = 260;
    const oakTotal = 220;
    const sakuraTotal = 140;
    const willowTotal = treeCount - pineTotal - oakTotal - sakuraTotal;

    const treeAssets = createRealisticTreeAssets();
    const pineTrunkInst = new THREE.InstancedMesh(treeAssets.pineTrunkGeo, treeAssets.barkMat, pineTotal);
    const pineCanopyInst = new THREE.InstancedMesh(treeAssets.pineCanopyGeo, treeAssets.pineMat, pineTotal);
    const pineSprigInst = new THREE.InstancedMesh(treeAssets.pineSprigGeo, treeAssets.pineCardMat, pineTotal);
    const oakTrunkInst = new THREE.InstancedMesh(treeAssets.oakTrunkGeo, treeAssets.barkMat, oakTotal);
    const oakCanopyInst = new THREE.InstancedMesh(treeAssets.oakCanopyGeo, treeAssets.leafMat, oakTotal);
    const oakSprigInst = new THREE.InstancedMesh(treeAssets.oakSprigGeo, treeAssets.leafCardMat, oakTotal);
    const sakuraTrunkInst = new THREE.InstancedMesh(treeAssets.sakuraTrunkGeo, treeAssets.barkMat, sakuraTotal);
    const sakuraCanopyInst = new THREE.InstancedMesh(treeAssets.sakuraCanopyGeo, treeAssets.leafMat, sakuraTotal);
    const sakuraSprigInst = new THREE.InstancedMesh(treeAssets.sakuraSprigGeo, treeAssets.leafCardMat, sakuraTotal);
    const willowTrunkInst = new THREE.InstancedMesh(treeAssets.willowTrunkGeo, treeAssets.barkMat, willowTotal);
    const willowCanopyInst = new THREE.InstancedMesh(treeAssets.willowCanopyGeo, treeAssets.leafMat, willowTotal);
    const willowSprigInst = new THREE.InstancedMesh(treeAssets.willowSprigGeo, treeAssets.leafCardMat, willowTotal);

    const allTreeInsts = [
      pineTrunkInst,
      pineCanopyInst,
      pineSprigInst,
      oakTrunkInst,
      oakCanopyInst,
      oakSprigInst,
      sakuraTrunkInst,
      sakuraCanopyInst,
      sakuraSprigInst,
      willowTrunkInst,
      willowCanopyInst,
      willowSprigInst,
    ];
    for (const inst of allTreeInsts) {
      inst.frustumCulled = false;
      inst.castShadow = false;
      inst.receiveShadow = true;
    }

    let pineIdx = 0;
    let oakIdx = 0;
    let sakuraIdx = 0;
    let willowIdx = 0;

    const isClearOfRiver = (x: number, z: number, pad = 28) => Math.abs(z - Math.sin(x * 0.0085) * 42) >= pad;
    for (let i = 0; i < treeCount; i++) {
      const tx = (rng() - 0.5) * worldSpan * 0.9;
      const tz = (rng() - 0.5) * worldSpan * 0.9;
      const riverZ = Math.sin(tx * 0.0085) * 42;
      if (!isClearOfRiver(tx, tz, 27) || Math.hypot(tx, tz - 28) < 26 || Math.hypot(tx, tz + halfSpan * 0.62) < 34) {
        continue;
      }
      const ty = getHyruleHeight(tx, tz, halfSpan);
      const s = 0.85 + rng() * 1.45;
      const rotY = rng() * Math.PI * 2;
      const nearRiver = Math.abs(tz - riverZ) < 58;

      dummy.position.set(tx, ty - 0.15, tz);
      dummy.scale.set(s, s * (0.94 + rng() * 0.14), s);
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();

      if (willowIdx < willowTotal && (nearRiver || i % 7 === 0)) {
        willowTrunkInst.setMatrixAt(willowIdx, dummy.matrix);
        willowCanopyInst.setMatrixAt(willowIdx, dummy.matrix);
        willowSprigInst.setMatrixAt(willowIdx, dummy.matrix);
        tint.setHex(tx > halfSpan * 0.25 ? 0xd97706 : 0x0d9488);
        tint.offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.1);
        willowCanopyInst.setColorAt(willowIdx, tint);
        willowSprigInst.setColorAt(willowIdx, tint);
        willowIdx += 1;
      } else if (sakuraIdx < sakuraTotal && (i % 5 === 1 || levelSpec.weather === 'sakura')) {
        sakuraTrunkInst.setMatrixAt(sakuraIdx, dummy.matrix);
        sakuraCanopyInst.setMatrixAt(sakuraIdx, dummy.matrix);
        sakuraSprigInst.setMatrixAt(sakuraIdx, dummy.matrix);
        tint.setHex(
          tx > halfSpan * 0.25
            ? 0xea580c
            : levelSpec.biome === 'autumn'
              ? 0xd97706
              : 0xf472b6
        );
        tint.offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.08);
        sakuraCanopyInst.setColorAt(sakuraIdx, tint);
        sakuraSprigInst.setColorAt(sakuraIdx, tint);
        sakuraIdx += 1;
      } else if (oakIdx < oakTotal && i % 2 === 0) {
        oakTrunkInst.setMatrixAt(oakIdx, dummy.matrix);
        oakCanopyInst.setMatrixAt(oakIdx, dummy.matrix);
        oakSprigInst.setMatrixAt(oakIdx, dummy.matrix);
        tint.setHex(tx > halfSpan * 0.25 ? 0xb45309 : tx < -halfSpan * 0.22 ? 0x0f766e : 0x22c55e);
        tint.offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.12);
        oakCanopyInst.setColorAt(oakIdx, tint);
        oakSprigInst.setColorAt(oakIdx, tint);
        oakIdx += 1;
      } else if (pineIdx < pineTotal) {
        pineTrunkInst.setMatrixAt(pineIdx, dummy.matrix);
        pineCanopyInst.setMatrixAt(pineIdx, dummy.matrix);
        pineSprigInst.setMatrixAt(pineIdx, dummy.matrix);
        tint.setHex(tx > halfSpan * 0.25 ? 0x9a3412 : tx < -halfSpan * 0.22 ? 0x115e59 : 0x15803d);
        tint.offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.1);
        pineCanopyInst.setColorAt(pineIdx, tint);
        pineSprigInst.setColorAt(pineIdx, tint);
        pineIdx += 1;
      } else if (oakIdx < oakTotal) {
        oakTrunkInst.setMatrixAt(oakIdx, dummy.matrix);
        oakCanopyInst.setMatrixAt(oakIdx, dummy.matrix);
        oakSprigInst.setMatrixAt(oakIdx, dummy.matrix);
        tint.setHex(0x16a34a);
        oakCanopyInst.setColorAt(oakIdx, tint);
        oakSprigInst.setColorAt(oakIdx, tint);
        oakIdx += 1;
      } else if (sakuraIdx < sakuraTotal) {
        sakuraTrunkInst.setMatrixAt(sakuraIdx, dummy.matrix);
        sakuraCanopyInst.setMatrixAt(sakuraIdx, dummy.matrix);
        sakuraSprigInst.setMatrixAt(sakuraIdx, dummy.matrix);
        tint.setHex(0xfb7185);
        sakuraCanopyInst.setColorAt(sakuraIdx, tint);
        sakuraSprigInst.setColorAt(sakuraIdx, tint);
        sakuraIdx += 1;
      } else if (willowIdx < willowTotal) {
        willowTrunkInst.setMatrixAt(willowIdx, dummy.matrix);
        willowCanopyInst.setMatrixAt(willowIdx, dummy.matrix);
        willowSprigInst.setMatrixAt(willowIdx, dummy.matrix);
        tint.setHex(0x0d9488);
        willowCanopyInst.setColorAt(willowIdx, tint);
        willowSprigInst.setColorAt(willowIdx, tint);
        willowIdx += 1;
      }

      // Register solid tree trunk collider (paraglider flies cleanly over canopy!)
      solidCircles.push({ x: tx, z: tz, r: 0.62 * s, minY: ty - 1, maxY: ty + 5.2 * s });
    }
    pineTrunkInst.count = pineIdx;
    pineCanopyInst.count = pineIdx;
    pineSprigInst.count = pineIdx;
    oakTrunkInst.count = oakIdx;
    oakCanopyInst.count = oakIdx;
    oakSprigInst.count = oakIdx;
    sakuraTrunkInst.count = sakuraIdx;
    sakuraCanopyInst.count = sakuraIdx;
    sakuraSprigInst.count = sakuraIdx;
    willowTrunkInst.count = willowIdx;
    willowCanopyInst.count = willowIdx;
    willowSprigInst.count = willowIdx;
    for (const inst of allTreeInsts) {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    }
    scene.add(...allTreeInsts);

    const birchTotal = 120;
    const birchTrunkInst = new THREE.InstancedMesh(treeAssets.birchTrunkGeo, treeAssets.birchBarkMat, birchTotal);
    const birchCanopyInst = new THREE.InstancedMesh(treeAssets.birchCanopyGeo, treeAssets.leafMat, birchTotal);
    const birchSprigInst = new THREE.InstancedMesh(treeAssets.birchSprigGeo, treeAssets.leafCardMat, birchTotal);
    birchTrunkInst.frustumCulled = false;
    birchCanopyInst.frustumCulled = false;
    birchSprigInst.frustumCulled = false;
    birchTrunkInst.receiveShadow = true;
    birchCanopyInst.receiveShadow = true;
    birchSprigInst.receiveShadow = true;
    let birchIdx = 0;
    const birchColors = [0xd9a12e, 0xe6b63b, 0xc78028, 0xb5a63a, 0xd4942b];
    for (let i = 0; i < birchTotal; i++) {
      // Cluster golden aspen/birch groves across scenic meadows & mid-ridges
      const clusterAng = ((i % 8) / 8) * Math.PI * 2 + 0.35;
      const clusterDist = 95 + (i % 3) * 58;
      const bx = Math.cos(clusterAng) * clusterDist + (rng() - 0.5) * 42;
      const bz = Math.sin(clusterAng) * clusterDist + 18 + (rng() - 0.5) * 42;
      if (!isClearOfRiver(bx, bz, 28) || Math.hypot(bx, bz - 28) < 30 || Math.hypot(bx, bz + halfSpan * 0.62) < 36) {
        continue;
      }
      const by = getHyruleHeight(bx, bz, halfSpan);
      const bs = 0.92 + rng() * 0.72;
      dummy.position.set(bx, by - 0.14, bz);
      dummy.scale.set(bs, bs * (0.98 + rng() * 0.24), bs);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      birchTrunkInst.setMatrixAt(birchIdx, dummy.matrix);
      birchCanopyInst.setMatrixAt(birchIdx, dummy.matrix);
      birchSprigInst.setMatrixAt(birchIdx, dummy.matrix);
      tint.setHex(birchColors[i % birchColors.length]);
      tint.offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.08);
      birchCanopyInst.setColorAt(birchIdx, tint);
      birchSprigInst.setColorAt(birchIdx, tint);
      solidCircles.push({ x: bx, z: bz, r: 0.42 * bs, minY: by - 1, maxY: by + 5.8 * bs });
      birchIdx += 1;
    }
    birchTrunkInst.count = birchIdx;
    birchCanopyInst.count = birchIdx;
    birchSprigInst.count = birchIdx;
    [birchTrunkInst, birchCanopyInst, birchSprigInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    });
    scene.add(birchTrunkInst, birchCanopyInst, birchSprigInst);

    // 960 Wind-Swayed Prairie Grass Tufts + 260 Wildflower Blossoms + 260 Fern/Sagebrush Shrubs + 140 Riverbank Reeds
    const grassCount = 960;
    const grassInst = new THREE.InstancedMesh(treeAssets.grassTuftGeo, treeAssets.grassSwayMat, grassCount);
    grassInst.frustumCulled = false;
    const grassShades = [0x6b9a32, 0x4f7c27, 0x8fa338, 0x3b6e24, 0x7d8f34];
    let grassIdx = 0;
    for (let i = 0; i < grassCount; i++) {
      const gx = (rng() - 0.5) * 320;
      const gz = (rng() - 0.5) * 320 + 20;
      const riverZ = Math.sin(gx * 0.0085) * 42;
      if (Math.abs(gz - riverZ) < 17) continue;
      const gy = getHyruleHeight(gx, gz, halfSpan);
      dummy.position.set(gx, gy - 0.04, gz);
      dummy.scale.set(0.9 + rng() * 0.85, 0.85 + rng() * 1.05, 0.9 + rng() * 0.85);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      grassInst.setMatrixAt(grassIdx, dummy.matrix);
      tint.setHex(grassShades[i % grassShades.length]);
      grassInst.setColorAt(grassIdx, tint);
      grassIdx += 1;
    }
    grassInst.count = grassIdx;
    grassInst.instanceMatrix.needsUpdate = true;
    if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;

    const flowerCount = 260;
    const flowerInst = new THREE.InstancedMesh(treeAssets.flowerGeo, treeAssets.flowerSwayMat, flowerCount);
    flowerInst.frustumCulled = false;
    const flowerPalette = [0xf5c542, 0xfb7185, 0x60a5fa, 0xfef08a, 0xc084fc];
    let flowerIdx = 0;
    for (let i = 0; i < flowerCount; i++) {
      const fx = (rng() - 0.5) * 240;
      const fz = (rng() - 0.5) * 240 + 24;
      const riverZ = Math.sin(fx * 0.0085) * 42;
      if (Math.abs(fz - riverZ) < 18) continue;
      const fy = getHyruleHeight(fx, fz, halfSpan);
      dummy.position.set(fx, fy - 0.02, fz);
      dummy.scale.setScalar(1.0 + rng() * 0.55);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      flowerInst.setMatrixAt(flowerIdx, dummy.matrix);
      tint.setHex(flowerPalette[i % flowerPalette.length]);
      flowerInst.setColorAt(flowerIdx, tint);
      flowerIdx += 1;
    }
    flowerInst.count = flowerIdx;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;

    // Wild fern & sagebrush understory clusters
    const shrubCount = 260;
    const shrubInst = new THREE.InstancedMesh(treeAssets.shrubGeo, treeAssets.shrubCardMat, shrubCount);
    shrubInst.frustumCulled = false;
    shrubInst.receiveShadow = true;
    const shrubTints = [0x4c6e2f, 0x5c7338, 0x3f5e2c, 0x6e7b3f];
    let shrubIdx = 0;
    for (let i = 0; i < shrubCount; i++) {
      const sx = (rng() - 0.5) * 380;
      const sz = (rng() - 0.5) * 380 + 10;
      const riverZ = Math.sin(sx * 0.0085) * 42;
      if (Math.abs(sz - riverZ) < 19 || Math.hypot(sx, sz - 28) < 14) continue;
      const sy = getHyruleHeight(sx, sz, halfSpan);
      const ss = 0.8 + rng() * 0.9;
      dummy.position.set(sx, sy - 0.08, sz);
      dummy.scale.set(ss, ss * (0.85 + rng() * 0.4), ss);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      shrubInst.setMatrixAt(shrubIdx, dummy.matrix);
      tint.setHex(shrubTints[i % shrubTints.length]);
      shrubInst.setColorAt(shrubIdx, tint);
      shrubIdx += 1;
    }
    shrubInst.count = shrubIdx;
    shrubInst.instanceMatrix.needsUpdate = true;
    if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;

    // Golden riverbank cattail & prairie reeds along Zora's river
    const reedCount = 140;
    const reedInst = new THREE.InstancedMesh(treeAssets.tallReedGeo, treeAssets.grassSwayMat, reedCount);
    reedInst.frustumCulled = false;
    for (let i = 0; i < reedCount; i++) {
      const rx = (rng() - 0.5) * worldSpan * 0.82;
      const side = i % 2 === 0 ? 1 : -1;
      const riverZ = Math.sin(rx * 0.0085) * 42;
      const rz = riverZ + side * (16.5 + rng() * 4.5);
      const ry = getHyruleHeight(rx, rz, halfSpan);
      const rs = 0.9 + rng() * 0.7;
      dummy.position.set(rx, ry - 0.1, rz);
      dummy.scale.set(rs, rs * (0.85 + rng() * 0.45), rs);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      reedInst.setMatrixAt(i, dummy.matrix);
      tint.setHex(i % 3 === 0 ? 0xa3a054 : 0x7b9444);
      reedInst.setColorAt(i, tint);
    }
    reedInst.instanceMatrix.needsUpdate = true;
    if (reedInst.instanceColor) reedInst.instanceColor.needsUpdate = true;

    // Mossy Fallen Frontier Timber Logs, Stratified Mesa Outcrops & Weathered Dead Pine Snags
    const logCount = 48;
    const logInst = new THREE.InstancedMesh(treeAssets.fallenLogGeo, treeAssets.barkMat, logCount);
    logInst.frustumCulled = false;
    logInst.receiveShadow = true;
    let logIdx = 0;
    for (let i = 0; i < logCount; i++) {
      const lx = (rng() - 0.5) * worldSpan * 0.76;
      const lz = (rng() - 0.5) * worldSpan * 0.76;
      if (Math.hypot(lx, lz - 28) < 28) continue;
      const riverZ = Math.sin(lx * 0.0085) * 42;
      if (Math.abs(lz - riverZ) < 22) continue;
      const ly = getHyruleHeight(lx, lz, halfSpan);
      const ls = 0.85 + rng() * 0.8;
      const logRotY = rng() * Math.PI * 2;
      dummy.position.set(lx, ly - 0.05, lz);
      dummy.scale.set(ls, ls, ls);
      dummy.rotation.set(0, logRotY, 0);
      dummy.updateMatrix();
      logInst.setMatrixAt(logIdx, dummy.matrix);
      tint.setHex(0x8e7c6a);
      logInst.setColorAt(logIdx, tint);
      logIdx += 1;
      solidBoxes.push({
        x: lx,
        z: lz,
        halfW: 2.85 * ls,
        halfD: 0.56 * ls,
        rotY: logRotY,
        minY: ly - 0.8,
        maxY: ly + 0.92 * ls,
        walkable: true,
      });
    }
    logInst.count = logIdx;
    logInst.instanceMatrix.needsUpdate = true;
    if (logInst.instanceColor) logInst.instanceColor.needsUpdate = true;

    const mesaCount = 37;
    const mesaInst = new THREE.InstancedMesh(treeAssets.mesaOutcropGeo, treeAssets.rockMat, mesaCount);
    mesaInst.frustumCulled = false;
    mesaInst.receiveShadow = true;
    let mesaIdx = 0;
    // Deliberate solid, walkable stepped rock obstacle on central bridge (can walk around left/right or jump over!)
    const bridgeCenterY = getBridgeSurfaceY(0);
    dummy.position.set(0, bridgeCenterY - 0.08, 0);
    dummy.scale.set(0.62, 0.4, 0.62);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    mesaInst.setMatrixAt(mesaIdx, dummy.matrix);
    tint.setHex(0x9b9187);
    mesaInst.setColorAt(mesaIdx, tint);
    mesaIdx += 1;
    solidCircles.push({
      x: 0,
      z: 0,
      r: 2.25,
      minY: bridgeCenterY - 0.6,
      maxY: bridgeCenterY + 1.38,
      walkable: true,
    });
    for (let i = 1; i < mesaCount; i++) {
      const mx = (rng() - 0.5) * worldSpan * 0.86;
      const mz = (rng() - 0.5) * worldSpan * 0.86;
      const riverZ = Math.sin(mx * 0.0085) * 42;
      if (Math.abs(mz - riverZ) < 38 || Math.hypot(mx, mz - 28) < 55) continue;
      const my = getHyruleHeight(mx, mz, halfSpan);
      const ms = 1.6 + rng() * 2.2;
      const msy = ms * (0.9 + rng() * 0.9);
      dummy.position.set(mx, my - 0.4, mz);
      dummy.scale.set(ms, msy, ms);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      mesaInst.setMatrixAt(mesaIdx, dummy.matrix);
      tint.setHex(mx > halfSpan * 0.15 ? 0xb88664 : 0x9b9187);
      mesaInst.setColorAt(mesaIdx, tint);
      mesaIdx += 1;
      solidCircles.push({ x: mx, z: mz, r: 3.1 * ms, minY: my - 1, maxY: my - 0.4 + 3.52 * msy, walkable: true });
    }
    mesaInst.count = mesaIdx;
    mesaInst.instanceMatrix.needsUpdate = true;
    if (mesaInst.instanceColor) mesaInst.instanceColor.needsUpdate = true;

    const snagCount = 32;
    const snagInst = new THREE.InstancedMesh(treeAssets.deadSnagGeo, treeAssets.barkMat, snagCount);
    snagInst.frustumCulled = false;
    snagInst.receiveShadow = true;
    let snagIdx = 0;
    for (let i = 0; i < snagCount; i++) {
      const dx = (rng() - 0.5) * worldSpan * 0.82;
      const dz = (rng() - 0.5) * worldSpan * 0.82;
      if (Math.hypot(dx, dz - 28) < 42) continue;
      const dy = getHyruleHeight(dx, dz, halfSpan);
      const ds = 0.9 + rng() * 0.85;
      dummy.position.set(dx, dy - 0.15, dz);
      dummy.scale.set(ds, ds * (0.9 + rng() * 0.3), ds);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      snagInst.setMatrixAt(snagIdx, dummy.matrix);
      tint.setHex(0x9a8f82);
      snagInst.setColorAt(snagIdx, tint);
      snagIdx += 1;
      solidCircles.push({ x: dx, z: dz, r: 0.52 * ds, minY: dy - 1, maxY: dy + 6.4 * ds });
    }
    snagInst.count = snagIdx;
    snagInst.instanceMatrix.needsUpdate = true;
    if (snagInst.instanceColor) snagInst.instanceColor.needsUpdate = true;

    scene.add(grassInst, flowerInst, shrubInst, reedInst, logInst, mesaInst, snagInst);

    // 240 Craggy Geological Granite & Moss Boulder Clusters (grounded cleanly at y = 0!)
    const rockCount = 240;
    const rockACount = 120;
    const rockBCount = rockCount - rockACount;
    const rockInstA = new THREE.InstancedMesh(treeAssets.rockGeoA, treeAssets.rockMat, rockACount);
    const rockInstB = new THREE.InstancedMesh(treeAssets.rockGeoB, treeAssets.rockMat, rockBCount);
    rockInstA.frustumCulled = false;
    rockInstB.frustumCulled = false;
    rockInstA.castShadow = !isSoftwareGl;
    rockInstB.castShadow = !isSoftwareGl;
    rockInstA.receiveShadow = true;
    rockInstB.receiveShadow = true;
    const stoneTints = [0xd6d3d1, 0xa8a29e, 0xcbd5e1, 0x9ca3af];
    let rA = 0;
    let rB = 0;
    for (let i = 0; i < rockCount; i++) {
      const rx = (rng() - 0.5) * worldSpan * 0.88;
      const rz = (rng() - 0.5) * worldSpan * 0.88;
      if (!isClearOfRiver(rx, rz, 26) || Math.hypot(rx, rz - 28) < 20) {
        continue;
      }
      const ry = getHyruleHeight(rx, rz, halfSpan);
      const s = 0.85 + rng() * 1.75;
      dummy.position.set(rx, ry - 0.12, rz);
      dummy.scale.set(s, s * (0.85 + rng() * 0.35), s * (0.9 + rng() * 0.25));
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.updateMatrix();
      tint.setHex(stoneTints[i % stoneTints.length]);
      tint.offsetHSL(0, 0, (rng() - 0.5) * 0.08);
      if (i % 2 === 0 && rA < rockACount) {
        rockInstA.setMatrixAt(rA, dummy.matrix);
        rockInstA.setColorAt(rA, tint);
        rA += 1;
      } else if (rB < rockBCount) {
        rockInstB.setMatrixAt(rB, dummy.matrix);
        rockInstB.setColorAt(rB, tint);
        rB += 1;
      }
      solidCircles.push({ x: rx, z: rz, r: 1.85 * s, minY: ry - 1, maxY: ry + 1.8 * s, walkable: true });
    }
    rockInstA.count = rA;
    rockInstB.count = rB;
    rockInstA.instanceMatrix.needsUpdate = true;
    rockInstB.instanceMatrix.needsUpdate = true;
    if (rockInstA.instanceColor) rockInstA.instanceColor.needsUpdate = true;
    if (rockInstB.instanceColor) rockInstB.instanceColor.needsUpdate = true;
    scene.add(rockInstA, rockInstB);

    // Charming Central Hyrule Village Cottages + Roadside Lanterns & Trail Signposts (guaranteed dry ground!)
    const villageSpots: Array<[number, number, string]> = [
      [-22, 26, '#b91c1c'],
      [26, 36, '#1d4ed8'],
      [-18, 52, '#d97706'],
      [22, 54, '#0f766e'],
      [-52, -48, '#7c3aed'],
      [56, -24, '#b91c1c'],
    ];
    for (const [cx, cz, roof] of villageSpots) {
      if (!isClearOfRiver(cx, cz, 24)) continue;
      const cy = getHyruleHeight(cx, cz, halfSpan);
      const c = buildCottage3D(roof);
      c.position.set(cx, cy, cz);
      const rotC = Math.atan2(-cx, 28 - cz);
      c.rotation.y = rotC;
      scene.add(c);
      solidBoxes.push({ x: cx, z: cz, halfW: 3.75, halfD: 3.25, rotY: rotC, minY: cy - 1, maxY: cy + 5.0, walkable: true });
    }

    // Warm village lantern accents & signposts near central crossroads & dry bridge approaches
    const lanternSpots: Array<[number, number]> = [
      [-9, 26],
      [10, 30],
      [-10, 44],
      [10, 44],
      [-10, -28],
      [10, -28],
    ];
    for (const [lx, lz] of lanternSpots) {
      if (!isClearOfRiver(lx, lz, 21)) continue;
      const ly = getHyruleHeight(lx, lz, halfSpan);
      const lp = buildPathLantern3D('#fde047');
      lp.position.set(lx, ly, lz);
      lp.rotation.y = lx < 0 ? 0 : Math.PI;
      scene.add(lp);
      solidCircles.push({ x: lx, z: lz, r: 0.44, minY: ly - 0.5, maxY: ly + 4.1 });
    }
    const signCoords: Array<[number, number, number]> = [
      [5.5, 26, 0.2],
      [-7.5, 36, -0.35],
    ];
    for (const [sx, sz, ry] of signCoords) {
      if (!isClearOfRiver(sx, sz, 21)) continue;
      const sy = getHyruleHeight(sx, sz, halfSpan);
      const sign = buildWaystoneSign3D();
      sign.position.set(sx, sy, sz);
      sign.rotation.y = ry;
      scene.add(sign);
      solidCircles.push({ x: sx, z: sz, r: 0.48, minY: sy - 0.5, maxY: sy + 2.35, walkable: true });
    }
    const villageWarmLight = new THREE.PointLight('#fbbf24', 1.4, 34);
    villageWarmLight.position.set(0, getHyruleHeight(0, 26, halfSpan) + 5.5, 26);
    scene.add(villageWarmLight);

    // Rustic Village Oak Barrel & Crate Clusters near cottages (all on dry ground!)
    const barrelSpots: Array<[number, number]> = [
      [-17, 29],
      [21, 39],
      [-14, 54],
      [17, 56],
      [-47, -46],
      [51, -22],
      [-14, 34],
      [16, 34],
    ];
    for (const [bx, bz] of barrelSpots) {
      if (!isClearOfRiver(bx, bz, 22)) continue;
      const by = getHyruleHeight(bx, bz, halfSpan);
      const bc = buildBarrelCrateCluster3D();
      bc.position.set(bx, by, bz);
      bc.rotation.y = rng() * Math.PI * 2;
      scene.add(bc);
      solidCircles.push({ x: bx, z: bz, r: 1.02, minY: by - 1, maxY: by + 1.38, walkable: true });
    }

    // RDR2 Frontier Campfires with flickering flames, warm lights & rising woodsmoke plumes
    const campfires: Campfire3D[] = [];
    const campSpots: Array<[number, number]> = [
      [-10, 34],
      [16, 40],
      [-44, -44],
      [48, -20],
      [0, -48],
    ];
    for (const [cfx, cfz] of campSpots) {
      if (!isClearOfRiver(cfx, cfz, 22)) continue;
      const cfy = getHyruleHeight(cfx, cfz, halfSpan);
      const cf = buildCampfire3D();
      cf.root.position.set(cfx, cfy, cfz);
      scene.add(cf.root);
      campfires.push(cf);
      solidCircles.push({ x: cfx, z: cfz, r: 1.25, minY: cfy - 1, maxY: cfy + 1.15, walkable: true });
    }

    // Weathered Split-Rail Timber Fences framing village cottages (all on dry ground!)
    const fencePlacements: Array<[number, number, number, number]> = [
      [-28, 30, 0.25, 3],
      [32, 41, -0.35, 3],
      [-24, 56, 0.1, 4],
      [27, 58, -0.15, 4],
      [-16, 25, Math.PI * 0.5, 2],
      [18, 30, Math.PI * 0.5, 2],
    ];
    for (const [fx0, fz0, rotY, segsCount] of fencePlacements) {
      if (!isClearOfRiver(fx0, fz0, 22)) continue;
      const fy0 = getHyruleHeight(fx0, fz0, halfSpan);
      const fence = buildSplitRailFence3D(segsCount);
      fence.position.set(fx0, fy0, fz0);
      fence.rotation.y = rotY;
      scene.add(fence);
      solidBoxes.push({
        x: fx0,
        z: fz0,
        halfW: segsCount * 1.62,
        halfD: 0.28,
        rotY,
        minY: fy0 - 0.5,
        maxY: fy0 + 1.48,
        walkable: true,
      });
    }

    // Living Frontier Wildlife: Rideable White-Tail Deer Stags (loyal saddled mount near spawn + meadow herd!)
    const deerList: Array<{
      ent: DeerStag3D;
      x: number;
      z: number;
      yaw: number;
      homeX: number;
      homeZ: number;
      boltT: number;
      phase: number;
      tamed: boolean;
      ring: THREE.Mesh;
    }> = [];
    const addDeer = (dx: number, dz: number, yaw0: number, tamed: boolean) => {
      const dy = getHyruleHeight(dx, dz, halfSpan);
      const ent = buildDeerStag3D();
      // Sculpted leather & gold saddle blanket tailored to the realistic deer back ridge
      if (tamed) {
        const blanket = new THREE.Mesh(
          new THREE.BoxGeometry(0.68, 0.12, 0.78),
          new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.72 })
        );
        blanket.position.set(0, 1.76, -0.02);
        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(0.73, 0.055, 0.84),
          new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.35, metalness: 0.6 })
        );
        trim.position.set(0, 1.72, -0.02);
        const cinch = new THREE.Mesh(
          new THREE.CylinderGeometry(0.39, 0.39, 0.12, 12),
          new THREE.MeshStandardMaterial({ color: '#3b1f10', roughness: 0.78 })
        );
        cinch.rotation.x = Math.PI / 2;
        cinch.position.set(0, 1.38, -0.02);
        cinch.scale.set(0.82, 1.0, 1.04);
        ent.root.add(blanket, trim, cinch);
      }
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.15, 1.38, 24),
        new THREE.MeshBasicMaterial({ color: '#facc15', transparent: true, opacity: 0.68, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.09;
      ring.visible = false;
      ring.userData.skipOutline = true;
      ent.root.add(ring);
      ent.root.position.set(dx, dy, dz);
      ent.root.rotation.y = yaw0;
      scene.add(ent.root);
      deerList.push({ ent, x: dx, z: dz, yaw: yaw0, homeX: dx, homeZ: dz, boltT: 0, phase: rng() * Math.PI * 2, tamed, ring });
    };
    // Loyal saddled stag right near hero spawn for instant riding!
    addDeer(5.8, 27.5, -Math.PI * 0.45, true);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + 0.4;
      const dist = 42 + (i % 3) * 32;
      const dx = Math.cos(ang) * dist;
      const dz = Math.sin(ang) * dist + 24;
      if (!isClearOfRiver(dx, dz, 24)) continue;
      addDeer(dx, dz, rng() * Math.PI * 2, false);
    }

    // Living Frontier Sky: Soaring Eagles circling warm thermals overhead
    const eagles: Array<{ ent: SoaringEagle3D; cx: number; cz: number; radius: number; y: number; speed: number; phase: number }> = [];
    for (let i = 0; i < 6; i++) {
      const ent = buildSoaringEagle3D();
      ent.root.scale.setScalar(1.35 + (i % 2) * 0.4);
      scene.add(ent.root);
      eagles.push({
        ent,
        cx: (i % 2 === 0 ? -1 : 1) * (35 + i * 18),
        cz: -20 + (i - 2.5) * 38,
        radius: 36 + i * 11,
        y: 34 + (i % 3) * 14,
        speed: 0.22 + (i % 3) * 0.05,
        phase: (i / 6) * Math.PI * 2,
      });
    }

    // Time-of-day atmospheric lighting presets (smooth live transitions without WebGL reload!)
    const todPresets = {
      dawn: {
        top: new THREE.Color('#27406e'),
        mid: new THREE.Color('#c8826b'),
        bot: new THREE.Color('#f4bc8e'),
        sunCol: new THREE.Color('#ffd09b'),
        sunDir: new THREE.Vector3(-0.78, 0.22, -0.58).normalize(),
        sunInt: 1.18,
        hemiSky: new THREE.Color('#f6b99c'),
        hemiGnd: new THREE.Color('#2e3328'),
        hemiInt: 0.56,
        rimCol: new THREE.Color('#9ec5f8'),
        rimInt: 0.28,
        stars: 0.24,
      },
      golden: {
        top: new THREE.Color('#2d5c8f'),
        mid: new THREE.Color('#d29a6c'),
        bot: new THREE.Color('#f2cd96'),
        sunCol: new THREE.Color('#ffe0a8'),
        sunDir: new THREE.Vector3(0.56, 0.28, -0.78).normalize(),
        sunInt: 1.32,
        hemiSky: new THREE.Color('#f2cfa0'),
        hemiGnd: new THREE.Color('#2d3e24'),
        hemiInt: 0.52,
        rimCol: new THREE.Color('#9bd1fa'),
        rimInt: 0.3,
        stars: 0.08,
      },
      noon: {
        top: new THREE.Color('#2b6eb8'),
        mid: new THREE.Color('#6ca8de'),
        bot: new THREE.Color('#c2def2'),
        sunCol: new THREE.Color('#fff5e4'),
        sunDir: new THREE.Vector3(0.26, 0.84, -0.46).normalize(),
        sunInt: 1.36,
        hemiSky: new THREE.Color('#b8dafc'),
        hemiGnd: new THREE.Color('#2a4526'),
        hemiInt: 0.58,
        rimCol: new THREE.Color('#bae6fd'),
        rimInt: 0.26,
        stars: 0.02,
      },
      dusk: {
        top: new THREE.Color('#1c2648'),
        mid: new THREE.Color('#9b4d5a'),
        bot: new THREE.Color('#e08a58'),
        sunCol: new THREE.Color('#ff9d62'),
        sunDir: new THREE.Vector3(-0.62, 0.14, 0.77).normalize(),
        sunInt: 1.04,
        hemiSky: new THREE.Color('#e28e88'),
        hemiGnd: new THREE.Color('#201c22'),
        hemiInt: 0.48,
        rimCol: new THREE.Color('#93c5fd'),
        rimInt: 0.34,
        stars: 0.58,
      },
      night: {
        top: new THREE.Color('#091124'),
        mid: new THREE.Color('#142342'),
        bot: new THREE.Color('#24385c'),
        sunCol: new THREE.Color('#9ab9e8'),
        sunDir: new THREE.Vector3(0.35, 0.62, -0.7).normalize(),
        sunInt: 0.68,
        hemiSky: new THREE.Color('#4a6fa3'),
        hemiGnd: new THREE.Color('#11181c'),
        hemiInt: 0.44,
        rimCol: new THREE.Color('#60a5fa'),
        rimInt: 0.38,
        stars: 0.96,
      },
    };
    const todOrder: Array<'dawn' | 'golden' | 'noon' | 'dusk' | 'night'> = ['dawn', 'golden', 'noon', 'dusk', 'night'];
    let ambientSoundCd = 3.2;

    // Ancient Weathered Mossy Hyrule Ruin Pillars across woods & Citadel approach
    for (let i = 0; i < 12; i++) {
      const px0 = i < 4 ? (i % 2 === 0 ? -16 : 16) : (rng() - 0.5) * worldSpan * 0.65;
      const pz0 = i < 4 ? -halfSpan * 0.35 - i * 18 : (rng() - 0.5) * worldSpan * 0.65;
      if (Math.hypot(px0, pz0 - 28) < 22) continue;
      const py0 = getHyruleHeight(px0, pz0, halfSpan);
      const pillar = buildMossyRuinPillar3D();
      pillar.position.set(px0, py0, pz0);
      pillar.rotation.y = rng() * Math.PI * 2;
      scene.add(pillar);
      solidCircles.push({ x: px0, z: pz0, r: 1.05, minY: py0 - 1, maxY: py0 + 6.0 });
    }

    // 8 Majestic Floating Sky Islands Overhead (Tears of the Kingdom — fully walkable!)
    const skyIslands: THREE.Group[] = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const dist = 120 + (i % 3) * 140;
      const sc = 1.2 + (i % 2) * 0.9;
      const ix = Math.cos(ang) * dist;
      const iy = 68 + (i % 3) * 24;
      const iz = Math.sin(ang) * dist - 60;
      const island = buildSkyIsland3D(i % 2 === 0 ? '#38bdf8' : '#facc15');
      island.position.set(ix, iy, iz);
      island.scale.setScalar(sc);
      scene.add(island);
      skyIslands.push(island);
      skyIslandDefs.push({ mesh: island, baseY: iy, x: ix, z: iz, radius: 13.8 * sc, scale: sc, phase: i });
    }

    // ============ INTERACTIVE OBJECTS ACROSS THE 50x KINGDOM ============
    // 6 Towering Sheikah Fast-Travel Towers
    const towers: TowerEnt[] = [];
    const towerCoords: Array<[number, number]> = [
      [0, 56],
      [-halfSpan * 0.42, 110],
      [halfSpan * 0.42, 110],
      [-halfSpan * 0.5, -halfSpan * 0.25],
      [halfSpan * 0.5, -halfSpan * 0.25],
      [0, -halfSpan * 0.42],
    ];
    for (const [tx, tz] of towerCoords) {
      const safeTz = isClearOfRiver(tx, tz, 28) ? tz : tz >= 0 ? Math.sin(tx * 0.0085) * 42 + 30 : Math.sin(tx * 0.0085) * 42 - 30;
      const ty = getHyruleHeight(tx, safeTz, halfSpan);
      const t = buildSheikahTower3D();
      t.root.position.set(tx, ty, safeTz);
      scene.add(t.root);
      towers.push({ ...t, x: tx, y: ty, z: safeTz, lit: false });
      solidCircles.push({ x: tx, z: safeTz, r: 2.35, minY: ty - 1, maxY: ty + 16.5 });
    }

    // Breakable Ceramic Pots clustered around cottages & ruins (solid until smashed!)
    const pots: PotEnt[] = [];
    for (const [cx, cz] of villageSpots) {
      for (let k = 0; k < 5; k++) {
        const px0 = cx + (rng() - 0.5) * 16;
        const pz0 = cz + 6 + (rng() - 0.5) * 8;
        if (!isClearOfRiver(px0, pz0, 20)) continue;
        const py0 = getHyruleHeight(px0, pz0, halfSpan);
        const pot = buildPot3D();
        pot.position.set(px0, py0, pz0);
        scene.add(pot);
        const potCol: CircleCollider = { x: px0, z: pz0, r: 0.65, minY: py0 - 0.5, maxY: py0 + 1.24, walkable: true, active: true };
        solidCircles.push(potCol);
        pots.push({ mesh: pot, x: px0, y: py0, z: pz0, broken: false, collider: potCol });
      }
    }

    // Glowing Orbiting Healing Fairies
    const fairies: FairyEnt[] = [];
    for (let i = 0; i < 14; i++) {
      const fx = i < 3 ? (i - 1) * 16 : (rng() - 0.5) * worldSpan * 0.72;
      const fz = i < 3 ? 28 - i * 12 : (rng() - 0.5) * worldSpan * 0.72;
      const fy = getHyruleHeight(fx, fz, halfSpan) + 2.2;
      const fg = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#fbcfe8' })
      );
      const wingMat = new THREE.MeshBasicMaterial({ color: '#fdf2f8', transparent: true, opacity: 0.75, side: THREE.DoubleSide });
      const w1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), wingMat);
      w1.position.x = -0.55;
      const w2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), wingMat);
      w2.position.x = 0.55;
      fg.add(core, w1, w2);
      fg.position.set(fx, fy, fz);
      fg.userData.skipOutline = true;
      scene.add(fg);
      fairies.push({ mesh: fg, x: fx, y: fy, z: fz, phase: rng() * Math.PI * 2, active: true });
    }

    // Puzzle Seals / Sacred Temple Keys
    const seals: SealEnt[] = [];
    const sealTotal = levelSpec.puzzleGoal.required;
    for (let i = 0; i < sealTotal; i++) {
      const ang = (i / sealTotal) * Math.PI * 2 - Math.PI / 2;
      const rad = i === 0 ? 75 : halfSpan * (0.28 + (i % 3) * 0.14);
      const sx = Math.cos(ang) * rad;
      const sz = Math.sin(ang) * rad;
      const sy = getHyruleHeight(sx, sz, halfSpan);
      const s = buildPuzzleSeal3D(levelSpec.puzzleGoal.kind === 'slay' ? 'keys' : levelSpec.puzzleGoal.kind);
      s.root.position.set(sx, sy, sz);
      scene.add(s.root);
      seals.push({ ...s, x: sx, y: sy, z: sz, active: true });
    }

    // Treasure Chests (solid & jumpable!)
    const chests: ChestEnt[] = [];
    for (let i = 0; i < levelSpec.chestCount; i++) {
      const cx = (rng() - 0.5) * worldSpan * 0.72;
      const cz = (rng() - 0.5) * worldSpan * 0.72;
      const cy = getHyruleHeight(cx, cz, halfSpan);
      const ch = buildChest3D();
      ch.root.position.set(cx, cy, cz);
      scene.add(ch.root);
      solidCircles.push({ x: cx, z: cz, r: 0.98, minY: cy - 0.5, maxY: cy + 1.28, walkable: true });
      chests.push({ ...ch, x: cx, y: cy, z: cz, opened: false });
    }

    // 6 Caged Hyrule Prisoners (الأسرى) guarded across camps & ruins (solid until rescued!)
    const prisoners: PrisonerEnt[] = [];
    const prisonerCoords: Array<[number, number]> = [
      [-32, 8],
      [34, -22],
      [-halfSpan * 0.32, 54],
      [halfSpan * 0.3, -44],
      [-halfSpan * 0.42, -halfSpan * 0.18],
      [halfSpan * 0.36, halfSpan * 0.22],
    ];
    for (const [cx, cz] of prisonerCoords) {
      const cy = getHyruleHeight(cx, cz, halfSpan);
      const cage = buildPrisonerCage3D();
      cage.root.position.set(cx, cy, cz);
      scene.add(cage.root);
      const cageCol: CircleCollider = { x: cx, z: cz, r: 1.35, minY: cy - 0.5, maxY: cy + 3.0, active: true };
      solidCircles.push(cageCol);
      prisoners.push({ ...cage, x: cx, y: cy, z: cz, freed: false, joyT: 0, collider: cageCol });
    }

    // 6 Interactive Cracked Puzzle Boulders (ألغاز الصخور المتصدعة) solid until shattered!
    const crackedBoulders: CrackedBoulderEnt[] = [];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.45;
      const rad = i < 2 ? 42 + i * 18 : halfSpan * (0.24 + (i % 3) * 0.12);
      const bx = Math.cos(ang) * rad;
      const bz = Math.sin(ang) * rad;
      const by = getHyruleHeight(bx, bz, halfSpan);
      const cb = buildCrackedBoulderPuzzle3D();
      cb.root.position.set(bx, by, bz);
      scene.add(cb.root);
      const cbCol: CircleCollider = { x: bx, z: bz, r: 1.65, minY: by - 0.5, maxY: by + 2.15, walkable: true, active: true };
      solidCircles.push(cbCol);
      crackedBoulders.push({ ...cb, x: bx, y: by, z: bz, broken: false, grantsSeal: i < 2, collider: cbCol });
    }

    // Animated Temple Traps (all 9 types!)
    const traps: TrapEnt[] = [];
    for (let i = 0; i < levelSpec.trapCount; i++) {
      const kind = TRAP_POOL[(i + levelSpec.level) % TRAP_POOL.length];
      const tx = (rng() - 0.5) * worldSpan * 0.7;
      const tz = (rng() - 0.5) * worldSpan * 0.7;
      if (Math.hypot(tx, tz - 28) < 28) continue;
      const ty = getHyruleHeight(tx, tz, halfSpan);
      const t = buildTrap3D(kind);
      if (t.telegraph) t.telegraph.userData.skipOutline = true;
      t.root.position.set(tx, ty, tz);
      scene.add(t.root);
      traps.push({
        root: t.root,
        activePart: t.activePart,
        telegraph: t.telegraph,
        kind,
        x: tx,
        y: ty,
        z: tz,
        phase: rng() * Math.PI * 2,
      });
    }

    // Fierce, Tougher Hyrule Monsters + Ancient Spider-Leg Laser Guardians!
    const monsters: MonsterEnt[] = [];
    for (let i = 0; i < levelSpec.monsterCount; i++) {
      const isGuardian = i % 5 === 0;
      const elite = i % 6 === 5;
      const mx = i < 4 ? (i % 2 === 0 ? -24 : 24) : (rng() - 0.5) * worldSpan * 0.76;
      const mz = i < 4 ? -12 - i * 14 : (rng() - 0.5) * worldSpan * 0.76;
      const my = getHyruleHeight(mx, mz, halfSpan);
      if (isGuardian) {
        const gObj = buildGuardian3D();
        const hpBar = createEnemyHealthBar3D(2.8, 4.9);
        gObj.root.add(hpBar.group);
        gObj.root.position.set(mx, my, mz);
        scene.add(gObj.root);
        const gHp = 210 + levelSpec.level * 10;
        monsters.push({
          mesh: gObj.root,
          kind: 'guardian',
          elite: true,
          eye: gObj.eye,
          head: gObj.head,
          hpBar,
          x: mx,
          y: my,
          z: mz,
          baseX: mx,
          baseZ: mz,
          vx: 0,
          vz: 0,
          kbVx: 0,
          kbVy: 0,
          kbVz: 0,
          airY: 0,
          hp: gHp,
          maxHp: gHp,
          alive: true,
          hitFlash: 0,
          atkCd: 1.2 + rng() * 0.6,
        });
      } else {
        const mKind: MonsterKind = MONSTER_POOL[(i + levelSpec.level) % MONSTER_POOL.length];
        const mObj = buildMonster3D(mKind, elite);
        const hpBar = createEnemyHealthBar3D(elite ? 2.2 : 1.7, elite ? 3.5 : 2.9);
        mObj.add(hpBar.group);
        mObj.position.set(mx, my, mz);
        scene.add(mObj);
        const mhp = (elite ? 150 : 64) + levelSpec.level * 5;
        monsters.push({
          mesh: mObj,
          kind: mKind,
          elite,
          hpBar,
          x: mx,
          y: my,
          z: mz,
          baseX: mx,
          baseZ: mz,
          vx: (rng() > 0.5 ? 1 : -1) * 4.2,
          vz: (rng() > 0.5 ? 1 : -1) * 4.2,
          kbVx: 0,
          kbVy: 0,
          kbVz: 0,
          airY: 0,
          hp: mhp,
          maxHp: mhp,
          alive: true,
          hitFlash: 0,
          atkCd: 1.1 + rng() * 0.8,
        });
      }
    }

    // 6 Rising Wind Thermal Updraft Columns for Paraglider Soaring to Sky Islands!
    const thermals: Array<{ x: number; z: number; ringGroup: THREE.Group }> = [];
    const thermalSpots: Array<[number, number]> = [
      [18, 36],
      [-55, -24],
      [62, -18],
      [-110, 60],
      [115, 55],
      [0, -halfSpan * 0.25],
    ];
    for (const [tx, tz] of thermalSpots) {
      const ty = getHyruleHeight(tx, tz, halfSpan);
      const tg = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const wr = new THREE.Mesh(
          new THREE.TorusGeometry(5.5 + (k % 2) * 0.9, 0.22, 6, 22),
          new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.3 })
        );
        wr.rotation.x = Math.PI / 2;
        wr.position.y = k * 8;
        wr.userData.skipOutline = true;
        tg.add(wr);
      }
      tg.position.set(tx, ty, tz);
      scene.add(tg);
      thermals.push({ x: tx, z: tz, ringGroup: tg });
    }

    // Towering Sacred Triforce Altar at the Northern Citadel Summit + Boss Guardian!
    const altarX = 0;
    const altarZ = -halfSpan * 0.62;
    const altarY = getHyruleHeight(altarX, altarZ, halfSpan);
    const altar = buildTriforceAltar3D();
    altar.root.position.set(altarX, altarY, altarZ);
    scene.add(altar.root);
    // Solid colliders for the 6 marble altar columns
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      solidCircles.push({
        x: altarX + Math.cos(a) * 10.5,
        z: altarZ + Math.sin(a) * 10.5,
        r: 1.25,
        minY: altarY,
        maxY: altarY + 15.5,
      });
    }

    // Unified analytical surface solver: Terrain + 5 Arched Bridges + Triforce Altar + 8 Floating Sky Islands!
    const sampleSurface = (
      qx: number,
      qz: number,
      footY: number
    ): { y: number; nx: number; nz: number; slope: number; onBridge: boolean; onPlatform: boolean } => {
      const baseY = Math.max(-0.85, getHyruleHeight(qx, qz, halfSpan));
      const baseNorm = sampleTerrainNormal(qx, qz, terrainHeightFn, 0.9);
      let bestY = baseY;
      let nx = baseNorm.nx;
      let nz = baseNorm.nz;
      let slope = baseNorm.slope;
      let onBridge = false;
      let onPlatform = false;

      // 1. Check 5 Arched Wooden Bridges
      for (let i = 0; i < bridgeDefs.length; i++) {
        const b = bridgeDefs[i];
        if (Math.abs(qx - b.x) <= b.halfW + 0.2 && Math.abs(qz - b.z) <= b.halfD + 0.8) {
          const lz = qz - b.z;
          const by = getBridgeSurfaceY(lz);
          // Smoothly catch feet walking on/from bank onto bridge OR landing from above
          if (by >= bestY && footY >= by - 1.75) {
            bestY = by;
            const dL = getBridgeSurfaceY(lz - 0.6);
            const dR = getBridgeSurfaceY(lz + 0.6);
            const tz = dL - dR;
            const inv = 1 / (Math.hypot(1.2, tz) || 1);
            nx = 0;
            nz = tz * inv;
            slope = Math.max(0, 1 - 1.2 * inv);
            onBridge = true;
            onPlatform = true;
          }
        }
      }

      // 2. Check Sacred Triforce Altar marble plinth (with smooth outer step ring)
      const ad = Math.hypot(qx - altarX, qz - altarZ);
      if (ad < 14.5) {
        const aTop = ad <= 12.2 ? altarY + 2.2 : altarY + 2.2 * Math.max(0, 1 - (ad - 12.2) / 2.3);
        if (aTop > bestY && footY >= aTop - 2.3) {
          bestY = aTop;
          nx = 0;
          nz = 0;
          slope = 0;
          onPlatform = true;
        }
      }

      // 3. Check 8 Floating Sky Islands (live bobbing height!)
      for (let i = 0; i < skyIslandDefs.length; i++) {
        const isl = skyIslandDefs[i];
        if (Math.hypot(qx - isl.x, qz - isl.z) <= isl.radius) {
          const topY = isl.mesh.position.y + 1.3 * isl.scale;
          if (topY > bestY && footY >= topY - 2.0) {
            bestY = topY;
            nx = 0;
            nz = 0;
            slope = 0;
            onPlatform = true;
          }
        }
      }

      // 4. Check walkable solid obstacle tops (logs, fences, barrels, boulders, mesa ledges, pots, chests, cottages!)
      const obsTop = sampleObstacleTopY(qx, qz, 0.72, footY, solidCircles, solidBoxes, 0.68);
      if (obsTop > bestY) {
        bestY = obsTop;
        nx = 0;
        nz = 0;
        slope = 0;
        onPlatform = true;
      }

      return { y: bestY, nx, nz, slope, onBridge, onPlatform };
    };

    const bossXInit = 0;
    const bossZInit = altarZ + 22;
    const bossMesh =
      levelSpec.bossKind === 'leshen'
        ? buildLeshenBoss3D()
        : levelSpec.bossKind === 'vampire'
          ? buildVampireBoss3D()
          : buildMonster3D(levelSpec.bossKind, true);
    bossMesh.scale.multiplyScalar(1.65);
    bossMesh.position.set(bossXInit, getHyruleHeight(bossXInit, bossZInit, halfSpan), bossZInit);
    scene.add(bossMesh);

    // Biome-aware Weather / Fireflies / Embers / Sakura / Rain / Snow Particles (420 particles around Link)
    const pCount = 420;
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pArr[i * 3] = (Math.random() - 0.5) * 90;
      pArr[i * 3 + 1] = Math.random() * 24;
      pArr[i * 3 + 2] = (Math.random() - 0.5) * 90;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const wColorByWeather: Record<string, string> = {
      clear: '#fef08a',
      rain: '#7dd3fc',
      snow: '#f8fafc',
      embers: '#fb923c',
      ash: '#fed7aa',
      fireflies: '#bef264',
      storm: '#93c5fd',
      sakura: '#fda4af',
    };
    const pPts = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        color: wColorByWeather[levelSpec.weather] ?? '#fef08a',
        map: createSoftParticleTex(),
        size: levelSpec.weather === 'rain' ? 0.36 : 0.62,
        transparent: true,
        opacity: 0.88,
        alphaTest: 0.02,
        depthWrite: false,
      })
    );
    pPts.frustumCulled = false;
    scene.add(pPts);

    // Build Link Hero + Dynamic Wetness PBR Controller
    const hero = buildLinkHero3D();
    const heroWetCtrl = createWetnessController(hero.root);
    scene.add(hero.root);

    // FX pools (with cached burst materials & floating 3D popups)
    const fxPool = new FloatingPopupPool(scene);
    const zLockReticle = buildZLockReticle3D();
    scene.add(zLockReticle);
    const bursts: Burst3D[] = [];
    const shockRings: ShockRing3D[] = [];
    const projectiles: Proj3D[] = [];
    const bombs: Bomb3D[] = [];
    const burstGeo = new THREE.OctahedronGeometry(0.22, 0);
    const ringGeo = new THREE.RingGeometry(0.55, 0.9, 26);

    const triggerImpact = () => {
      setImpactFlash(true);
      if (impactTimerRef.current !== null) window.clearTimeout(impactTimerRef.current);
      impactTimerRef.current = window.setTimeout(() => {
        setImpactFlash(false);
        impactTimerRef.current = null;
      }, 150);
    };

    const spawnBurst = (x: number, y: number, z: number, colorHex: string, count = 14) => {
      fxLight.position.set(x, y + 0.8, z);
      fxLight.color.set(colorHex);
      fxLight.intensity = 6;
      const mat = fxPool.getBurstMaterial(colorHex);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(burstGeo, mat);
        m.position.set(x, y, z);
        m.userData.skipOutline = true;
        scene.add(m);
        bursts.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 12,
          vy: 2.5 + Math.random() * 8,
          vz: (Math.random() - 0.5) * 12,
          life: 0.45 + Math.random() * 0.35,
        });
      }
    };

    const spawnShockwave = (x: number, y: number, z: number, colorHex: string, maxScale = 9) => {
      const m = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y + 0.25, z);
      m.userData.skipOutline = true;
      scene.add(m);
      shockRings.push({ mesh: m, age: 0, maxAge: 0.52, maxScale });
    };

    // Player & World State
    let px = 0;
    let pz = 28;
    let py = getHyruleHeight(px, pz, halfSpan);
    let prevPx = px;
    let prevPy = py;
    let prevPz = pz;
    let vx = 0;
    let vy = 0;
    let vz = 0;
    let yaw = Math.PI;
    let prevVisYaw = yaw;
    let onGround = true;
    let prevOnGround = true;
    let inWater = false;
    let slidingSlope = false;
    let gliding = false;
    let guarding = false;
    let guardT = 0;
    let slashT = 0;
    let comboStep = 0;
    const jumpCtrl = new JumpController(1, 0.16, 0.14);
    const squashY = new SpringScalar(1);
    const bankTilt = new SpringScalar(0);
    const slopeTiltX = new SpringScalar(0);
    const slopeTiltZ = new SpringScalar(0);
    const camRig = new EventCameraRig();
    const fixedStep = new FixedTimestepAccumulator(1 / 60, 4);
    const terrainHeightFn = (qx: number, qz: number) => getHyruleHeight(qx, qz, halfSpan);
    let skidTimer = 0;
    let dustTimer = 0;
    let prevYaw = yaw;

    let hp = 12;
    const maxHp = 12;
    let stamina = 100;
    let rupees = 0;
    let arrows = 24;
    let score = 0;
    let combo = 0;
    let comboTimer = 0;
    let invuln = 0;

    let puzzlesDone = 0;
    let prisonersFreed = 0;
    let towersLit = 0;
    let chestsOpened = 0;
    let monstersSlain = 0;
    let portalUnlocked = false;
    let lockedTarget: MonsterEnt | null = null;
    let lockedBoss = false;
    let bossHitFlash = 0;
    const bossBaseScale = bossMesh.scale.clone();
    let lastRegionId = '';
    let prevInWater = false;
    let wetness = 0;
    let dripTimer = 0;
    let swimRippleTimer = 0;
    let stepSfxTimer = 0;
    let ridingDeer: (typeof deerList)[number] | null = null;
    let nearDeer: (typeof deerList)[number] | null = null;

    let bossX = bossXInit;
    let bossZ = bossZInit;
    const bossMax = Math.round(levelSpec.bossHp * 1.55);
    let bossHp = bossMax;
    let bossAlive = true;
    let bossRoared = false;
    let bossEnraged = false;
    let bossCd = 1.45;
    let ambushTriggered = false;
    let lightningCd = 5.5 + rng() * 7;
    const hasStorm = levelSpec.weather === 'storm' || levelSpec.biome === 'bloodmoon' || levelSpec.biome === 'abyss';

    let time = 0;
    let hitstop = 0;
    let hudTimer = 0;

    camera.position.set(px, py + 15, pz + 24);

    // Apply initial art style cleanly
    sun.userData.baseIntensity = sun.intensity;
    hemi.userData.baseIntensity = hemi.intensity;
    styleHandlesRef.current = { scene, renderer, sun, hemi };
    applyArtStyleToScene(scene, renderer, artStyleRef.current, sun, hemi);

    const triggerHalfwayAmbush = () => {
      if (ambushTriggered) return;
      ambushTriggered = true;
      camRig.triggerEvent('bossRoar', { x: px, y: py, z: pz });
      sfx.bossRoar(soundRef.current);
      spawnShockwave(px, py + 0.2, pz, '#f43f5e', 16);
      flashBanner(
        isAr
          ? 'كمين تشويقي! حراس النخبة يستيقظون لمنع إتمام اللغز!'
          : 'SUSPENSE AMBUSH! GUARDIANS AWAKEN TO DEFEND THE REMAINING SEALS!',
        2400
      );
      // Spawn 2 ambush sentinels just ahead of the player
      for (let k = 0; k < 2; k++) {
        const ang = (k === 0 ? -0.55 : 0.55) + yaw;
        const ax = px + Math.sin(ang) * 18;
        const az = pz + Math.cos(ang) * 18;
        const ay = getHyruleHeight(ax, az, halfSpan);
        const mKind: MonsterKind = k === 0 ? 'wraith' : 'drake';
        const mMesh = buildMonster3D(mKind, true);
        const hpBar = createEnemyHealthBar3D(2.2, 3.5);
        mMesh.add(hpBar.group);
        mMesh.position.set(ax, ay, az);
        scene.add(mMesh);
        spawnShockwave(ax, ay, az, '#f43f5e', 7);
        const mhp = 72 + levelSpec.level * 2;
        monsters.push({
          mesh: mMesh,
          kind: mKind,
          elite: true,
          hpBar,
          x: ax,
          y: ay,
          z: az,
          baseX: ax,
          baseZ: az,
          vx: 0,
          vz: 0,
          kbVx: 0,
          kbVy: 0,
          kbVz: 0,
          airY: 0,
          hp: mhp,
          maxHp: mhp,
          alive: true,
          hitFlash: 0,
          atkCd: 1.0,
        });
      }
    };

    const checkUnlock = () => {
      if (!ambushTriggered && puzzlesDone >= Math.max(1, Math.ceil(levelSpec.puzzleGoal.required * 0.5))) {
        triggerHalfwayAmbush();
      }
      if (!portalUnlocked && puzzlesDone >= levelSpec.puzzleGoal.required) {
        portalUnlocked = true;
        camRig.triggerEvent('unlock', { x: altarX, y: altarY, z: altarZ });
        spawnShockwave(altarX, altarY, altarZ, '#facc15', 22);
        sfx.portalOpen(soundRef.current);
        flashBanner(isAr ? 'اكتمل اللغز! مزار القوة الثلاثية مفتوح!' : 'RIDDLE SOLVED! TRIFORCE CITADEL UNLOCKED!', 2300);
      }
    };

    const damagePlayer = (halfHearts: number, proj?: Proj3D) => {
      if (guarding && guardT > 0) {
        // PERFECT PARRY reflects laser/orbs!
        sfx.shieldClang(soundRef.current);
        sfx.powerup(soundRef.current);
        camRig.triggerEvent('parry');
        spawnShockwave(px, py + 1.0, pz, '#38bdf8', 7);
        spawnBurst(px, py + 1.4, pz, '#facc15', 18);
        hitstop = 0.06;
        if (proj) {
          proj.owner = 'player';
          proj.vx *= -1.9;
          proj.vz *= -1.9;
          proj.dmg = 85;
          (proj.mesh.material as THREE.MeshBasicMaterial).color.set('#38bdf8');
          fxPool.spawnPopup(px, py + 2.8, pz, 'PARRY!', '#38bdf8', 2.4);
          flashBanner(isAr ? 'صد مثالي! انعكاس الليزر!' : 'PERFECT PARRY!', 950);
        }
        triggerImpact();
        return;
      }
      if (invuln > 0) return;
      hp = Math.max(0, hp - halfHearts);
      invuln = 0.9;
      combo = 0;
      camRig.triggerEvent('hit');
      triggerImpact();
      spawnBurst(px, py + 1.2, pz, '#ef4444', 14);
      sfx.hurt(soundRef.current);
      if (hp <= 0) setPhase('lost');
    };

    const damageBoss = (dmg: number, srcX = px, srcZ = pz) => {
      if (!bossAlive) return;
      bossHp = Math.max(0, bossHp - dmg);
      bossHitFlash = 0.14;
      combo += 1;
      comboTimer = 4.5;
      score += 140;
      // Subtle recoil pushback on boss
      const ang = Math.atan2(bossZ - srcZ, bossX - srcX);
      bossX += Math.cos(ang) * 0.85;
      bossZ += Math.sin(ang) * 0.85;
      camRig.triggerEvent(dmg >= 45 ? 'heavy' : 'sword');
      if (dmg >= 45) triggerImpact();
      hitstop = dmg >= 50 ? 0.05 : 0.025;
      const by = getHyruleHeight(bossX, bossZ, halfSpan) + 3.2;
      spawnBurst(bossX, by, bossZ, '#facc15', 16);
      fxPool.spawnPopup(bossX, by + 1.6, bossZ, `-${dmg}`, '#fde047', 2.6);
      if (bossHp <= 0) {
        bossAlive = false;
        lockedBoss = false;
        bossMesh.visible = false;
        score += 2500;
        rupees += 100;
        camRig.triggerEvent('heavy', { x: bossX, y: altarY + 2, z: bossZ });
        triggerImpact();
        spawnShockwave(bossX, by - 2.6, bossZ, '#facc15', 22);
        fxPool.spawnPopup(bossX, by + 2.2, bossZ, '+2500!', '#4ade80', 3.1);
        sfx.fanfare(soundRef.current);
        flashBanner(isAr ? 'سقط حارس القلعة! +2500' : 'BOSS VANQUISHED! +2500', 2000);
      } else {
        sfx.heavyHit(soundRef.current);
      }
    };

    const damageMonster = (m: MonsterEnt, dmg: number, knockPower = 15, srcX = px, srcZ = pz) => {
      m.hp -= dmg;
      m.hitFlash = 0.14;
      // Physical momentum knockback away from hit origin!
      const kAng = Math.atan2(m.z - srcZ, m.x - srcX);
      const massScale = m.kind === 'guardian' || m.kind === 'golem' || m.kind === 'darknut' ? 0.38 : m.elite ? 0.65 : 1.0;
      m.kbVx += Math.cos(kAng) * knockPower * massScale;
      m.kbVz += Math.sin(kAng) * knockPower * massScale;
      m.kbVy = Math.max(m.kbVy, 5.5 * massScale);

      combo += 1;
      comboTimer = 4.5;
      camRig.triggerEvent(dmg >= 50 ? 'heavy' : 'sword');
      if (dmg >= 50) triggerImpact();
      hitstop = dmg >= 55 ? 0.05 : 0.025;
      spawnBurst(m.x, m.y + 1.6, m.z, m.elite ? '#facc15' : '#38bdf8', 16);
      fxPool.spawnPopup(m.x, m.y + (m.elite ? 3.4 : 2.7), m.z, `-${dmg}`, dmg >= 45 ? '#fb923c' : '#fef08a', dmg >= 45 ? 2.4 : 1.9);
      if (m.hp <= 0) {
        m.alive = false;
        m.mesh.visible = false;
        monstersSlain += 1;
        rupees += m.elite ? 50 : 10;
        const pts = (m.elite ? 500 : 180) * Math.min(5, 1 + Math.floor(combo / 4));
        score += pts;
        if (lockedTarget === m) lockedTarget = null;
        spawnShockwave(m.x, m.y, m.z, m.elite ? '#facc15' : '#fb7185', 9);
        fxPool.spawnPopup(m.x, m.y + 3.8, m.z, `+${pts}`, '#4ade80', 2.0);
        sfx.heavyHit(soundRef.current);
      } else {
        sfx.punch(soundRef.current);
      }
    };

    const freePrisonersNear = (cx: number, cz: number, radius: number) => {
      for (const pr of prisoners) {
        if (pr.freed) continue;
        if (Math.hypot(pr.x - cx, pr.z - cz) < radius) {
          pr.freed = true;
          pr.joyT = 4.2;
          pr.bars.visible = false;
          if (pr.collider) pr.collider.active = false;
          (pr.halo.material as THREE.MeshBasicMaterial).color.set('#38bdf8');
          prisonersFreed += 1;
          hp = Math.min(maxHp, hp + 2);
          rupees += 30;
          score += 350;
          camRig.triggerEvent('chest', { x: pr.x, y: pr.y + 1.5, z: pr.z });
          spawnShockwave(pr.x, pr.y + 0.3, pr.z, '#a3e635', 11);
          spawnBurst(pr.x, pr.y + 1.6, pr.z, '#facc15', 22);
          sfx.prisonerFree(soundRef.current);
          flashBanner(
            isAr
              ? `أنقذت أسيراً! (${prisonersFreed}/${prisoners.length}) +قلب و+350 نقطة`
              : `CAPTIVE RESCUED! (${prisonersFreed}/${prisoners.length}) +HEART & +350 PTS`,
            1650
          );
        }
      }
    };

    const shatterBouldersNear = (cx: number, cz: number, radius: number) => {
      for (const cb of crackedBoulders) {
        if (cb.broken) continue;
        if (Math.hypot(cb.x - cx, cb.z - cz) < radius) {
          cb.broken = true;
          cb.root.visible = false;
          if (cb.collider) cb.collider.active = false;
          rupees += 40;
          arrows = Math.min(99, arrows + 6);
          score += 260;
          spawnBurst(cb.x, cb.y + 1.1, cb.z, '#94a3b8', 18);
          spawnBurst(cb.x, cb.y + 1.3, cb.z, '#38bdf8', 12);
          spawnShockwave(cb.x, cb.y + 0.2, cb.z, '#38bdf8', 8);
          sfx.potBreak(soundRef.current);
          if (cb.grantsSeal && !portalUnlocked && puzzlesDone < levelSpec.puzzleGoal.required) {
            puzzlesDone += 1;
            sfx.puzzleUnlock(soundRef.current);
            flashBanner(
              isAr
                ? `لغز الصخرة! خُتم سري (${puzzlesDone}/${levelSpec.puzzleGoal.required})`
                : `BOULDER PUZZLE SOLVED! SECRET SEAL (${puzzlesDone}/${levelSpec.puzzleGoal.required})`,
              1500
            );
            checkUnlock();
          } else {
            flashBanner(isAr ? 'حطمت صخرة اللغز! +40 روبي و+6 أسهم' : 'CRACKED BOULDER SHATTERED! +40 RUPEES', 1200);
          }
        }
      }
    };

    const breakNearbyPots = (cx: number, cz: number, radius: number) => {
      for (const pot of pots) {
        if (pot.broken) continue;
        if (Math.hypot(pot.x - cx, pot.z - cz) < radius) {
          pot.broken = true;
          pot.mesh.visible = false;
          if (pot.collider) pot.collider.active = false;
          rupees += 15;
          arrows = Math.min(99, arrows + 2);
          if (hp < maxHp && rng() < 0.45) hp = Math.min(maxHp, hp + 2);
          score += 80;
          spawnBurst(pot.x, pot.y + 0.6, pot.z, '#d97706', 12);
          sfx.potBreak(soundRef.current);
        }
      }
    };

    const updateWorld = (dt: number) => {
      prevPx = px;
      prevPy = py;
      prevPz = pz;
      prevVisYaw = yaw;
      // Animate volumetric clouds, stars, water crests, GPU wind sway & Triforce altar light shafts
      const skyMat = sky.material as THREE.ShaderMaterial;
      if (skyMat.uniforms?.uTime) skyMat.uniforms.uTime.value = time;
      if (waterMat.userData?.uTime) waterMat.userData.uTime.value = time;
      for (const m of [
        treeAssets.leafCardMat,
        treeAssets.pineCardMat,
        treeAssets.shrubCardMat,
        treeAssets.grassSwayMat,
        treeAssets.flowerSwayMat,
      ]) {
        if (m.userData?.uWindTime) m.userData.uWindTime.value = time;
      }

      // Live Time-of-Day atmospheric transition (smooth lerp without reloading WebGL)
      const activeTodKey =
        timeOfDayRef.current === 'auto'
          ? todOrder[Math.floor((time * 0.012) % todOrder.length)]
          : timeOfDayRef.current;
      const preset = todPresets[activeTodKey];
      const lRate = Math.min(1, dt * 1.4);
      if (skyMat.uniforms?.topColor) {
        skyMat.uniforms.topColor.value.lerp(preset.top, lRate);
        skyMat.uniforms.midColor.value.lerp(preset.mid, lRate);
        skyMat.uniforms.botColor.value.lerp(preset.bot, lRate);
        skyMat.uniforms.sunColor.value.lerp(preset.sunCol, lRate);
        skyMat.uniforms.sunDir.value.lerp(preset.sunDir, lRate).normalize();
        skyMat.uniforms.uStarStrength.value += (preset.stars - skyMat.uniforms.uStarStrength.value) * lRate;
      }
      sun.color.lerp(preset.sunCol, lRate);
      sun.intensity += (preset.sunInt - sun.intensity) * lRate;
      hemi.color.lerp(preset.hemiSky, lRate);
      hemi.groundColor.lerp(preset.hemiGnd, lRate);
      hemi.intensity += (preset.hemiInt - hemi.intensity) * lRate;
      rim.color.lerp(preset.rimCol, lRate);
      rim.intensity += (preset.rimInt - rim.intensity) * lRate;

      // Animate RDR2 campfires: flickering flames, warm light & rising woodsmoke plumes
      let nearFire = false;
      for (let i = 0; i < campfires.length; i++) {
        const cf = campfires[i];
        const flicker = Math.sin(time * 13 + i * 2.1) * 0.14 + Math.cos(time * 21 + i) * 0.08;
        cf.light.intensity = 2.35 + flicker * 2.6;
        cf.flames.forEach((fl, fi) => {
          fl.scale.set(1 + flicker * 0.35, 0.92 + Math.sin(time * (14 + fi * 4) + i) * 0.18, 1 + flicker * 0.35);
          fl.rotation.y += dt * (fi % 2 === 0 ? 1.8 : -2.1);
        });
        for (const p of cf.smokePuffs) {
          const u = (time * p.speed + p.phase) % 1;
          p.sprite.position.set(u * p.driftX + Math.sin(time * 0.9 + p.phase * 8) * 0.25, 1.1 + u * 6.8, u * p.driftZ);
          const sc = 0.8 + u * 3.1;
          p.sprite.scale.set(sc, sc, 1);
          (p.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(u * Math.PI) * 0.26;
        }
        if (Math.hypot(cf.root.position.x - px, cf.root.position.z - pz) < 18) nearFire = true;
      }

      // Animate roaming & mountable White-Tail Deer Stags
      let closestDeer: (typeof deerList)[number] | null = null;
      let closestDeerDist = 6.2;
      for (const d of deerList) {
        if (d === ridingDeer) {
          d.ring.visible = false;
          d.x = px;
          d.z = pz;
          d.yaw = yaw;
          d.homeX = px;
          d.homeZ = pz;
          d.boltT = 0;
          const hSpd = Math.hypot(vx, vz);
          if (hSpd > 0.8 && onGround) {
            const gallopRate = hSpd > 25 ? 20 : 14;
            const amp = hSpd > 25 ? 0.72 : 0.48;
            const stride = Math.sin(time * gallopRate + d.phase) * amp;
            d.ent.legs[0].rotation.x = stride;
            d.ent.legs[1].rotation.x = stride * 0.85;
            d.ent.legs[2].rotation.x = -stride;
            d.ent.legs[3].rotation.x = -stride * 0.85;
            d.ent.headPivot.rotation.x = hSpd > 25 ? -0.22 : -0.1;
          } else if (!onGround) {
            d.ent.legs[0].rotation.x = -0.62;
            d.ent.legs[1].rotation.x = -0.62;
            d.ent.legs[2].rotation.x = 0.55;
            d.ent.legs[3].rotation.x = 0.55;
            d.ent.headPivot.rotation.x = -0.24;
          } else {
            d.ent.legs.forEach((l) => (l.rotation.x = 0));
            d.ent.headPivot.rotation.x = Math.sin(time * 2 + d.phase) * 0.08;
          }
          d.ent.root.position.set(px, py, pz);
          d.ent.root.rotation.y = yaw;
          continue;
        }

        const distLink = Math.hypot(d.x - px, d.z - pz);
        if (!ridingDeer && distLink < closestDeerDist) {
          closestDeerDist = distLink;
          closestDeer = d;
        }
        d.ring.visible = !ridingDeer && distLink < 6.2;
        if (d.ring.visible) {
          d.ring.scale.setScalar(1 + Math.sin(time * 6) * 0.08);
        }

        // Only untamed wild stags spook if hero charges hard near them (calm walk lets you mount any stag!)
        if (!d.tamed && distLink < 10 && Math.hypot(vx, vz) > 19 && d.boltT <= 0) {
          d.boltT = 2.4;
          d.yaw = Math.atan2(d.x - px, d.z - pz);
        }
        const moving = d.boltT > 0;
        if (moving) {
          d.boltT = Math.max(0, d.boltT - dt);
          const spd = 7.4;
          d.x += Math.sin(d.yaw) * spd * dt;
          d.z += Math.cos(d.yaw) * spd * dt;
          const stride = Math.sin(time * 16 + d.phase) * 0.58;
          d.ent.legs[0].rotation.x = stride;
          d.ent.legs[1].rotation.x = -stride;
          d.ent.legs[2].rotation.x = -stride;
          d.ent.legs[3].rotation.x = stride;
          d.ent.headPivot.rotation.x = -0.14;
        } else {
          const distHome = Math.hypot(d.homeX - d.x, d.homeZ - d.z);
          if (!d.tamed && distHome > 24) {
            d.yaw = Math.atan2(d.homeX - d.x, d.homeZ - d.z);
            d.x += Math.sin(d.yaw) * 2.1 * dt;
            d.z += Math.cos(d.yaw) * 2.1 * dt;
            const stride = Math.sin(time * 6 + d.phase) * 0.28;
            d.ent.legs[0].rotation.x = stride;
            d.ent.legs[1].rotation.x = -stride;
            d.ent.legs[2].rotation.x = -stride;
            d.ent.legs[3].rotation.x = stride;
            d.ent.headPivot.rotation.x = 0;
          } else {
            d.ent.legs.forEach((l) => (l.rotation.x = 0));
            d.ent.headPivot.rotation.x = 0.28 + Math.sin(time * 1.4 + d.phase) * 0.24;
          }
        }
        const dSurf = sampleSurface(d.x, d.z, getHyruleHeight(d.x, d.z, halfSpan));
        d.ent.root.position.set(d.x, dSurf.y, d.z);
        d.ent.root.rotation.y = d.yaw;
      }
      nearDeer = closestDeer;

      // Animate soaring eagles circling warm thermal currents overhead
      for (const e of eagles) {
        const a = time * e.speed + e.phase;
        const ex = e.cx + Math.cos(a) * e.radius;
        const ez = e.cz + Math.sin(a) * e.radius;
        const ey = e.y + Math.sin(time * 0.45 + e.phase) * 3.2;
        e.ent.root.position.set(ex, ey, ez);
        e.ent.root.rotation.y = -a;
        e.ent.root.rotation.z = 0.22;
        const flap = Math.sin(time * 3.2 + e.phase * 4) * (Math.sin(time * 0.7 + e.phase) > 0.35 ? 0.35 : 0.06);
        e.ent.leftWing.rotation.z = -flap;
        e.ent.rightWing.rotation.z = flap;
      }

      // Subtle frontier ambience audio (wind gusts, birdsong, nearby campfire crackle)
      if (phaseRef.current === 'playing') {
        ambientSoundCd -= dt;
        if (ambientSoundCd <= 0) {
          if (nearFire && Math.random() < 0.55) {
            sfx.fireCrackle(soundRef.current);
            ambientSoundCd = 0.55 + Math.random() * 0.9;
          } else if (activeTodKey !== 'night' && Math.random() < 0.5) {
            sfx.birdChirp(soundRef.current);
            ambientSoundCd = 3.2 + Math.random() * 4.5;
          } else {
            sfx.windGust(soundRef.current);
            ambientSoundCd = 4.5 + Math.random() * 4.0;
          }
        }
      }

      altar.triforce.rotation.y += dt * 1.4;
      altar.triforce.position.y = 7.6 + Math.sin(time * 2.2) * 0.65;
      altar.rayGroup.rotation.y -= dt * 0.25;
      // Deterministic sinusoidal bobbing (zero floating-point drift!)
      for (let i = 0; i < skyIslandDefs.length; i++) {
        const isl = skyIslandDefs[i];
        isl.mesh.position.y = isl.baseY + Math.sin(time * 0.65 + isl.phase) * 2.2;
      }

      // Dramatic storm lightning flash in dark/storm biomes
      if (hasStorm && phaseRef.current === 'playing') {
        lightningCd -= dt;
        if (lightningCd <= 0) {
          lightningCd = 7 + rng() * 9;
          setLightningFlash(true);
          camRig.triggerEvent('heavy');
          sfx.thunder(soundRef.current);
          if (lightningTimerRef.current !== null) window.clearTimeout(lightningTimerRef.current);
          lightningTimerRef.current = window.setTimeout(() => {
            setLightningFlash(false);
            lightningTimerRef.current = null;
          }, 180);
        }
      }

      // Dynamic biome-aware weather & firefly particles centered on Link
      const pa = pGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < pCount; i++) {
        const ix = i * 3;
        if (levelSpec.weather === 'embers') {
          pa[ix] += Math.sin(time * 1.6 + i) * dt * 1.4;
          pa[ix + 1] += dt * 4.2;
        } else if (levelSpec.weather === 'rain' || levelSpec.weather === 'storm') {
          pa[ix] -= dt * 3.5;
          pa[ix + 1] -= dt * 19;
        } else if (levelSpec.weather === 'snow' || levelSpec.weather === 'sakura') {
          pa[ix] += Math.sin(time * 1.2 + i) * dt * 1.8;
          pa[ix + 1] -= dt * 2.8;
        } else {
          pa[ix] += Math.sin(time * 0.8 + i) * dt * 1.2;
          pa[ix + 1] += Math.cos(time * 1.2 + i) * dt * 0.65;
        }
        if (Math.abs(pa[ix] - px) > 48) pa[ix] = px + (Math.random() - 0.5) * 90;
        if (Math.abs(pa[ix + 2] - pz) > 48) pa[ix + 2] = pz + (Math.random() - 0.5) * 90;
        if (pa[ix + 1] < py - 4 || pa[ix + 1] > py + 24) {
          pa[ix + 1] =
            levelSpec.weather === 'rain' || levelSpec.weather === 'storm' || levelSpec.weather === 'snow' || levelSpec.weather === 'sakura'
              ? py + 22
              : py + Math.random() * 18;
        }
      }
      pGeo.attributes.position.needsUpdate = true;

      // Region discovery toast
      const region = getHyruleRegion(px, pz, halfSpan);
      if (region.id !== lastRegionId && phaseRef.current === 'playing') {
        lastRegionId = region.id;
        showRegion(isAr ? region.nameAr : region.nameEn, region.accent);
      }

      if (phaseRef.current === 'playing') {
        if (invuln > 0) invuln -= dt;
        if (slashT > 0) slashT -= dt;
        if (guardT > 0) {
          guardT -= dt;
          if (guardT <= 0) guarding = false;
        }
        if (comboTimer > 0) {
          comboTimer -= dt;
          if (comboTimer <= 0) combo = 0;
        }

        const { dx: rawDx, dz: rawDz, sprint } = readDirectionalInput(keysRef.current);
        // Camera-relative movement aligned with mouse orbit yaw
        const camYaw = camOrbitRef.current.yaw;
        const cosY = Math.cos(camYaw);
        const sinY = Math.sin(camYaw);
        const dx = rawDx * cosY + rawDz * sinY;
        const dz = -rawDx * sinY + rawDz * cosY;

        // Sample real unified surface (terrain + 5 arched bridges + Triforce altar + 8 floating sky islands + solid prop tops!)
        const surf = sampleSurface(px, pz, py);
        const riverZ = Math.sin(px * 0.0085) * 42;
        const distRiver = Math.abs(pz - riverZ);
        prevInWater = inWater;
        inWater = !surf.onPlatform && distRiver < 17.5 && py < 0.08;
        if (inWater && !prevInWater) {
          gliding = false;
          if (ridingDeer) {
            ridingDeer = null;
            flashBanner(isAr ? 'نزل البطل للسباحة في النهر!' : 'Dismounted to swim!', 1100);
          }
          sfx.waterSplash(soundRef.current);
          spawnShockwave(px, -0.32, pz, '#bae6fd', 5.5);
          spawnBurst(px, -0.05, pz, '#e0f2fe', 14);
        }
        if (inWater) {
          wetness = 1;
          swimRippleTimer -= dt;
          const moveMag = Math.hypot(vx, vz);
          if (swimRippleTimer <= 0) {
            swimRippleTimer = moveMag > 1.5 ? 0.28 : 0.72;
            spawnShockwave(px, -0.32, pz, '#bae6fd', moveMag > 1.5 ? 3.8 : 2.2);
            if (moveMag > 1.5) spawnBurst(px, -0.1, pz, '#e0f2fe', 4);
          }
        } else if (wetness > 0) {
          wetness = Math.max(0, wetness - dt / 16);
          dripTimer -= dt;
          if (dripTimer <= 0) {
            dripTimer = 0.14 + (1 - wetness) * 0.34;
            spawnBurst(
              px + (Math.random() - 0.5) * 0.65,
              py + 0.6 + Math.random() * 1.15,
              pz + (Math.random() - 0.5) * 0.65,
              '#7dd3fc',
              1
            );
          }
        }
        heroWetCtrl.setWetness(wetness);
        slidingSlope = onGround && !inWater && !ridingDeer && !surf.onBridge && surf.slope > 0.34;

        const sprinting = sprint && (ridingDeer || stamina > 5) && (dx || dz);
        const baseMaxSpeed = ridingDeer
          ? sprinting
            ? 34.5
            : 24.5
          : gliding
            ? 26
            : inWater
              ? sprinting
                ? 13.8
                : 9.8
              : sprinting
                ? 23.5
                : 15.2;
        if (sprinting && !ridingDeer && (onGround || inWater)) stamina = Math.max(0, stamina - dt * (inWater ? 14 : 20));
        else if (!gliding) stamina = Math.min(100, stamina + dt * 24);

        // True inertia acceleration & drag (tight on ground/bridges, airy while gliding, snappy gallop on deer!)
        const accel = ridingDeer ? 13.5 : gliding ? 4.2 : slidingSlope ? 3.5 : inWater ? 8.5 : onGround ? 12.5 : 4.8;
        const drag = ridingDeer ? 7.8 : gliding ? 1.6 : inWater ? 6.5 : slidingSlope ? 1.2 : onGround ? 10.5 : 1.4;
        const nextVel = integrateHorizontalVelocity(vx, vz, dx, dz, baseMaxSpeed, accel, drag, dt);
        vx = nextVel.vx;
        vz = nextVel.vz;

        // Steep cliff sliding only (normal Hyrule hills hold Link completely still when keys are released)
        if (slidingSlope) {
          vx += surf.nx * 34 * dt;
          vz += surf.nz * 34 * dt;
          if (Math.random() < 0.35) {
            spawnBurst(px, py + 0.2, pz, '#d6d3d1', 1);
          }
        }

        // Sharp turn skid dust & sprint footstep dust puffs + crisp footsteps
        if (dx || dz) {
          const targetYaw = Math.atan2(dx, dz);
          const diff = angleDiff(yaw, targetYaw);
          yaw += diff * (1 - Math.exp(-dt * 14.5));
          if (onGround && Math.abs(diff) > 1.8 && Math.hypot(vx, vz) > 10 && skidTimer <= 0) {
            skidTimer = 0.22;
            spawnBurst(px, py + 0.15, pz, '#e2e8f0', 4);
          }
        }
        if (skidTimer > 0) skidTimer -= dt;
        if (dustTimer > 0) dustTimer -= dt;
        if (stepSfxTimer > 0) stepSfxTimer -= dt;
        const horizSpd = Math.hypot(vx, vz);
        if (onGround && !inWater && horizSpd > 7 && stepSfxTimer <= 0) {
          stepSfxTimer = sprinting ? 0.22 : 0.34;
          sfx.step(soundRef.current);
        }
        if (onGround && !inWater && horizSpd > 13.5 && dustTimer <= 0) {
          dustTimer = sprinting ? 0.14 : 0.24;
          spawnBurst(px, py + 0.14, pz, '#e7e5e4', sprinting ? 2 : 1);
        }

        px = Math.max(-halfSpan * 0.78, Math.min(halfSpan * 0.78, px + vx * dt));
        pz = Math.max(-halfSpan * 0.78, Math.min(halfSpan * 0.78, pz + vz * dt));

        // Solid static collision against trees, rocks, cottages, towers, altar columns & bridge railings!
        const wallCol = resolveStaticColliders(px, py, pz, 0.72, 2.2, solidCircles, solidBoxes);
        if (wallCol.hit) {
          px = wallCol.x;
          pz = wallCol.z;
          const vn = vx * wallCol.nx + vz * wallCol.nz;
          if (vn < 0) {
            vx -= vn * wallCol.nx;
            vz -= vn * wallCol.nz;
          }
        }

        // Solid obstacle collision against every non-ridden deer stag (dual body circles along facing axis!)
        for (const d of deerList) {
          if (d === ridingDeer) continue;
          const dGroundY = d.ent.root.position.y;
          if (Math.abs(py - dGroundY) > 2.05) continue;
          const fx = Math.sin(d.yaw);
          const fz = Math.cos(d.yaw);
          for (const offset of [-0.55, 0.55]) {
            const sep = resolveCircleSeparation(px, pz, 0.72, d.x + fx * offset, d.z + fz * offset, 0.66);
            if (sep.hit) {
              px += sep.nx * sep.push;
              pz += sep.nz * sep.push;
              const vn = vx * sep.nx + vz * sep.nz;
              if (vn < 0) {
                vx -= vn * sep.nx;
                vz -= vn * sep.nz;
              }
            }
          }
        }

        // Action triggers
        while (actionQueueRef.current.length) {
          const act = actionQueueRef.current.shift()!;
          if (act === 'jump_or_glide') {
            if (onGround || inWater || jumpCtrl.coyoteTimer > 0) {
              jumpCtrl.requestJump();
            } else if (!gliding && stamina > 10) {
              gliding = true;
              vy = Math.max(vy, -1.0);
              squashY.impulse(4.0);
              sfx.dash(soundRef.current);
            } else {
              gliding = false;
            }
          } else if (act === 'sword') {
            slashT = 0.22;
            comboStep = (comboStep + 1) % 3;
            camRig.triggerEvent(comboStep === 2 ? 'heavy' : 'sword');
            // Forward attack lunge impulse!
            vx += Math.sin(yaw) * (comboStep === 2 ? 12 : 6.5);
            vz += Math.cos(yaw) * (comboStep === 2 ? 12 : 6.5);
            sfx.sword(soundRef.current);
            breakNearbyPots(px, pz, 4.8);
            freePrisonersNear(px, pz, 5.5);
            if (comboStep === 2) shatterBouldersNear(px, pz, 5.5);
            const dmg = comboStep === 2 ? 42 : 25;
            for (const m of monsters) {
              if (m.alive && Math.hypot(m.x - px, m.z - pz) < 5.8) {
                damageMonster(m, dmg, comboStep === 2 ? 22 : 13);
              }
            }
            if (bossAlive && Math.hypot(bossX - px, bossZ - pz) < 7.2) {
              damageBoss(dmg, px, pz);
            }
          } else if (act === 'spin' && stamina >= 18) {
            stamina -= 18;
            slashT = 0.36;
            squashY.impulse(-4.5);
            camRig.triggerEvent('heavy');
            triggerImpact();
            sfx.powerup(soundRef.current);
            spawnShockwave(px, py + 0.5, pz, '#facc15', 11);
            spawnBurst(px, py + 1.2, pz, '#38bdf8', 22);
            breakNearbyPots(px, pz, 8.8);
            freePrisonersNear(px, pz, 8.5);
            shatterBouldersNear(px, pz, 8.5);
            for (const m of monsters) {
              if (m.alive && Math.hypot(m.x - px, m.z - pz) < 9.5) {
                damageMonster(m, 55, 28);
              }
            }
            if (bossAlive && Math.hypot(bossX - px, bossZ - pz) < 10.5) {
              damageBoss(62, px, pz);
            }
          } else if (act === 'arrow' && arrows > 0) {
            arrows -= 1;
            const aimAng = lockedBoss && bossAlive
              ? Math.atan2(bossX - px, bossZ - pz)
              : lockedTarget
                ? Math.atan2(lockedTarget.x - px, lockedTarget.z - pz)
                : yaw;
            const am = new THREE.Mesh(
              new THREE.CylinderGeometry(0.12, 0.08, 2.2, 6),
              new THREE.MeshBasicMaterial({ color: '#7dd3fc' })
            );
            am.rotation.x = Math.PI / 2;
            am.rotation.z = -aimAng;
            am.position.set(px, py + 1.5, pz);
            am.userData.skipOutline = true;
            scene.add(am);
            projectiles.push({
              mesh: am,
              x: px,
              y: py + 1.5,
              z: pz,
              vx: Math.sin(aimAng) * 52,
              vy: 4.8, // Real upward launch arc with gravity drop!
              vz: Math.cos(aimAng) * 52,
              owner: 'player',
              dmg: 46,
              life: 2.6,
            });
            sfx.bowShoot(soundRef.current);
          } else if (act === 'bomb') {
            const bm = new THREE.Mesh(
              new THREE.SphereGeometry(0.62, 14, 12),
              new THREE.MeshStandardMaterial({ color: '#0284c7', emissive: '#38bdf8', emissiveIntensity: 0.9 })
            );
            const bx = px + Math.sin(yaw) * 2.2;
            const bz = pz + Math.cos(yaw) * 2.2;
            bm.position.set(bx, py + 1.6, bz);
            scene.add(bm);
            // Real parabolic throw inheriting Link's velocity!
            bombs.push({
              mesh: bm,
              x: bx,
              y: py + 1.6,
              z: bz,
              vx: vx * 0.65 + Math.sin(yaw) * 14,
              vy: 11.5,
              vz: vz * 0.65 + Math.cos(yaw) * 14,
              timer: 1.55,
            });
            sfx.tick(soundRef.current);
          } else if (act === 'parry') {
            guarding = true;
            guardT = 0.72;
            sfx.checkpoint(soundRef.current);
          } else if (act === 'lock') {
            if (lockedTarget || lockedBoss) {
              lockedTarget = null;
              lockedBoss = false;
            } else {
              const bossDist = bossAlive ? Math.hypot(bossX - px, bossZ - pz) : Infinity;
              let best: MonsterEnt | null = null;
              let bestD = 55;
              for (const m of monsters) {
                if (!m.alive) continue;
                const d = Math.hypot(m.x - px, m.z - pz);
                if (d < bestD) {
                  bestD = d;
                  best = m;
                }
              }
              if (bossAlive && bossDist < bestD && bossDist < 62) {
                lockedBoss = true;
              } else {
                lockedTarget = best;
              }
            }
          } else if (act === 'dash' && stamina >= 15) {
            stamina -= 15;
            vx += Math.sin(yaw) * 32;
            vz += Math.cos(yaw) * 32;
            squashY.impulse(-3.8);
            camRig.triggerEvent('dash');
            invuln = 0.42;
            sfx.dash(soundRef.current);
            spawnBurst(px, py + 0.9, pz, '#38bdf8', 10);
          } else if (act === 'heal' && rupees >= 20 && hp < maxHp) {
            rupees -= 20;
            hp = Math.min(maxHp, hp + 4);
            spawnBurst(px, py + 1.4, pz, '#4ade80', 18);
            sfx.coin(soundRef.current);
          } else if (act === 'warp') {
            const target = !portalUnlocked ? seals.find((s) => s.active) : undefined;
            const tx = target ? target.x : altarX;
            const tz = target ? target.z : altarZ + 18;
            const dist = Math.hypot(tx - px, tz - pz);
            if (dist < 140) {
              px = tx;
              pz = tz + 8;
            } else {
              const ang = Math.atan2(tz - pz, tx - px);
              px += Math.cos(ang) * 110;
              pz += Math.sin(ang) * 110;
            }
            py = getHyruleHeight(px, pz, halfSpan) + 18;
            vy = 2;
            onGround = false;
            gliding = true;
            camRig.triggerEvent('dash');
            spawnShockwave(px, py - 14, pz, '#38bdf8', 14);
            sfx.portalOpen(soundRef.current);
            flashBanner(isAr ? 'قفزة شيكا السماوية!' : 'SHEIKAH SKY WARP!', 950);
          } else if (act === 'mount') {
            if (ridingDeer) {
              ridingDeer.homeX = px;
              ridingDeer.homeZ = pz;
              ridingDeer.x = px + Math.cos(yaw) * 1.8;
              ridingDeer.z = pz - Math.sin(yaw) * 1.8;
              ridingDeer = null;
              vy = 8.5;
              onGround = false;
              sfx.jump(soundRef.current);
              flashBanner(isAr ? 'ترجلت عن الغزال' : 'DISMOUNTED STAG', 850);
            } else if (nearDeer && !inWater) {
              ridingDeer = nearDeer;
              ridingDeer.tamed = true;
              ridingDeer.boltT = 0;
              gliding = false;
              px = ridingDeer.x;
              pz = ridingDeer.z;
              yaw = ridingDeer.yaw;
              sfx.powerup(soundRef.current);
              spawnBurst(px, py + 1.4, pz, '#facc15', 14);
              flashBanner(isAr ? 'تركب الغزال! اسرع بـ Shift أو اقفز بـ Space' : 'RIDING STAG! Shift to gallop • Space to leap', 1650);
            }
          }
        }

        // Execute buffered / coyote / swim-surface / mounted-stag jump!
        if (jumpCtrl.update(dt, onGround || inWater)) {
          vy = ridingDeer ? 20.8 : inWater ? 15.2 : 18.8;
          onGround = false;
          squashY.impulse(7.5);
          camRig.triggerEvent('jump');
          if (inWater) sfx.waterSplash(soundRef.current);
          else sfx.jump(soundRef.current);
          spawnBurst(px, py + 0.2, pz, inWater ? '#bae6fd' : '#fef08a', inWater ? 10 : 6);
        }

        // Variable jump height cut when Space released early
        if (!keysRef.current.has('Space') && vy > 7.5 && !gliding) {
          vy *= 0.88;
        }

        // Thermal Updraft Columns lift paraglider sky-high!
        let inThermal = false;
        for (const th of thermals) {
          th.ringGroup.rotation.y += dt * 1.6;
          th.ringGroup.children.forEach((c, idx) => {
            c.position.y = ((time * 9 + idx * 8) % 34);
          });
          if (Math.hypot(th.x - px, th.z - pz) < 7.5) {
            inThermal = true;
          }
        }

        // Vertical physics: Paraglider lift, thermal updrafts & river buoyancy!
        if (gliding) {
          if (inThermal) {
            vy = damp(vy, 16.5, 4.5, dt);
          } else {
            // Forward speed gives gentle lift flare!
            const hSpd = Math.hypot(vx, vz);
            const glideSink = -2.2 - Math.max(0, 14 - hSpd) * 0.14;
            vy = damp(vy, glideSink, 6.0, dt);
          }
          stamina = Math.max(0, stamina - dt * (inThermal ? 3 : 8.5));
          if (stamina <= 0) gliding = false;
        } else if (inWater && py < 0.08) {
          // Smooth river swimming buoyancy at chest depth!
          const floatTarget = -0.58;
          vy += (floatTarget - py) * 26 * dt;
          vy *= 0.82;
          if (Math.hypot(vx, vz) > 2.8 && Math.random() < 0.25) {
            spawnBurst(px, -0.22, pz, '#e0f2fe', 2);
          }
        } else {
          vy -= 32 * dt;
        }

        // Re-sample ground at post-collision position so Link NEVER sinks into bridges or altar!
        const postSurf = sampleSurface(px, pz, py);
        const postGroundY = postSurf.y;
        py += vy * dt;
        prevOnGround = onGround;

        if (py <= postGroundY) {
          if (!prevOnGround && vy < -8) {
            const impact = Math.min(1, Math.abs(vy) / 28);
            squashY.impulse(-impact * 11.5);
            camRig.triggerEvent('land');
            spawnBurst(px, postGroundY + 0.15, pz, inWater ? '#bae6fd' : '#d6d3d1', 7);
          }
          py = postGroundY;
          vy = 0;
          onGround = true;
          gliding = false;
        } else if (prevOnGround && vy <= 0 && py - postGroundY < 0.65 && !postSurf.onBridge) {
          // Ground-hugging step down slopes so running downhill never micro-hops!
          py = postGroundY;
          vy = 0;
          onGround = true;
        } else {
          onGround = false;
        }

        // Update Sheikah Towers
        for (const t of towers) {
          t.orb.rotation.y += dt * 2.0;
          if (!t.lit && Math.hypot(t.x - px, t.z - pz) < 9.5) {
            t.lit = true;
            towersLit += 1;
            hp = maxHp;
            score += 400;
            (t.orb.material as THREE.MeshBasicMaterial).color.set('#38bdf8');
            (t.ring.material as THREE.MeshBasicMaterial).color.set('#38bdf8');
            camRig.triggerEvent('unlock', { x: t.x, y: t.y + 8, z: t.z });
            spawnShockwave(t.x, t.y + 1, t.z, '#38bdf8', 22);
            sfx.checkpoint(soundRef.current);
            flashBanner(isAr ? `تم تفعيل برج شيكا (${towersLit}/6)` : `SHEIKAH TOWER (${towersLit}/6)`, 1400);
          }
        }

        // Orbiting Fairies
        for (const f of fairies) {
          if (!f.active) continue;
          f.mesh.position.y = f.y + Math.sin(time * 3 + f.phase) * 0.55;
          if (Math.hypot(f.x - px, f.z - pz) < 3.6) {
            f.active = false;
            f.mesh.visible = false;
            hp = maxHp;
            stamina = 100;
            score += 250;
            spawnBurst(f.x, f.y, f.z, '#fbcfe8', 20);
            sfx.powerup(soundRef.current);
            flashBanner(isAr ? 'مباركة الجنية! طاقة كاملة' : 'FAIRY BLESSING! FULL HEARTS', 1100);
          }
        }

        // Seals / Keys
        for (const s of seals) {
          if (!s.active) continue;
          s.core.rotation.y += dt * 2.5;
          if (Math.hypot(s.x - px, s.z - pz) < 4.2) {
            s.active = false;
            s.root.visible = false;
            puzzlesDone += 1;
            score += 500;
            camRig.triggerEvent('chest', { x: s.x, y: s.y + 1, z: s.z });
            spawnShockwave(s.x, s.y, s.z, '#38bdf8', 12);
            spawnBurst(s.x, s.y + 2, s.z, '#facc15', 26);
            sfx.puzzleUnlock(soundRef.current);
            flashBanner(
              isAr
                ? `تم فتح الختم (${puzzlesDone}/${levelSpec.puzzleGoal.required})`
                : `SEAL CLAIMED (${puzzlesDone}/${levelSpec.puzzleGoal.required})`,
              1200
            );
            checkUnlock();
          }
        }

        // Chests
        for (const c of chests) {
          if (c.opened) continue;
          if (Math.hypot(c.x - px, c.z - pz) < 3.6) {
            c.opened = true;
            c.lid.rotation.x = -1.6;
            c.lid.position.set(0, 1.15, -0.35);
            chestsOpened += 1;
            rupees += 50;
            arrows += 10;
            score += 450;
            camRig.triggerEvent('chest', { x: c.x, y: c.y + 1, z: c.z });
            spawnBurst(c.x, c.y + 1.2, c.z, '#facc15', 22);
            sfx.chestOpen(soundRef.current);
            flashBanner(isAr ? 'كنز: +50 روبي و +10 أسهم!' : 'TREASURE! +50 RUPEES +10 ARROWS', 1100);
          }
        }

        // Physical bouncing & slope-rolling Sheikah Bombs (with solid wall & bridge collision!)
        for (let i = bombs.length - 1; i >= 0; i--) {
          const b = bombs[i];
          b.timer -= dt;
          b.vy -= 28 * dt;
          b.x += b.vx * dt;
          b.z += b.vz * dt;
          b.y += b.vy * dt;
          // Bounce horizontally off cottages, towers, boulders & bridge rails!
          const bw = resolveStaticColliders(b.x, b.y, b.z, 0.62, 1.2, solidCircles, solidBoxes);
          if (bw.hit) {
            b.x = bw.x;
            b.z = bw.z;
            const refl = reflectVelocityXZ(b.vx, b.vz, bw.nx, bw.nz, 0.6);
            b.vx = refl.vx;
            b.vz = refl.vz;
          }
          const bSurf = sampleSurface(b.x, b.z, b.y);
          const bGround = bSurf.y + 0.6;
          if (b.y <= bGround) {
            b.y = bGround;
            const bRiverZ = Math.sin(b.x * 0.0085) * 42;
            if (!bSurf.onPlatform && Math.abs(b.z - bRiverZ) < 16.5 && b.y < 0.35) {
              // Gentle splash & drag in Zora's River
              b.vy = -b.vy * 0.2;
              b.vx *= 0.65;
              b.vz *= 0.65;
              if (Math.random() < 0.3) spawnBurst(b.x, -0.1, b.z, '#bae6fd', 2);
            } else if (b.vy < -2.2) {
              b.vy = -b.vy * 0.56;
              b.vx *= 0.84;
              b.vz *= 0.84;
            } else {
              b.vy = 0;
              b.vx += bSurf.nx * 22 * dt;
              b.vz += bSurf.nz * 22 * dt;
              b.vx *= Math.pow(0.28, dt);
              b.vz *= Math.pow(0.28, dt);
            }
          }
          b.mesh.position.set(b.x, b.y, b.z);
          b.mesh.rotation.x += b.vz * dt * 0.9;
          b.mesh.rotation.z -= b.vx * dt * 0.9;
          b.mesh.scale.setScalar(1 + Math.sin(time * (b.timer < 0.5 ? 36 : 18)) * 0.14);
          if (Math.random() < 0.25) {
            spawnBurst(b.x, b.y + 0.55, b.z, b.timer < 0.45 ? '#fb923c' : '#7dd3fc', 1);
          }
          if (b.timer <= 0) {
            spawnShockwave(b.x, b.y - 0.3, b.z, '#fb923c', 17);
            spawnShockwave(b.x, b.y - 0.1, b.z, '#38bdf8', 11);
            spawnBurst(b.x, b.y + 0.6, b.z, '#fb923c', 20);
            spawnBurst(b.x, b.y + 0.5, b.z, '#38bdf8', 18);
            sfx.bombExplode(soundRef.current);
            camRig.triggerEvent('heavy', { x: b.x, y: b.y, z: b.z });
            triggerImpact();
            breakNearbyPots(b.x, b.z, 11);
            freePrisonersNear(b.x, b.z, 11);
            shatterBouldersNear(b.x, b.z, 11);
            for (const m of monsters) {
              if (m.alive && Math.hypot(m.x - b.x, m.z - b.z) < 12) {
                damageMonster(m, 95, 34, b.x, b.z);
              }
            }
            if (bossAlive && Math.hypot(bossX - b.x, bossZ - b.z) < 13) {
              damageBoss(110, b.x, b.z);
            }
            scene.remove(b.mesh);
            bombs.splice(i, 1);
          }
        }

        // Update Caged Prisoners (waving SOS when locked, joyful celebration jump after rescue!)
        for (const pr of prisoners) {
          const pd = Math.hypot(pr.x - px, pr.z - pz);
          if (pr.freed) {
            if (pr.joyT > 0) {
              pr.joyT -= dt;
              pr.prisoner.position.y = 0.28 + Math.abs(Math.sin(time * 9)) * 0.85;
              pr.lArm.rotation.z = 2.6;
              pr.rArm.rotation.z = -2.6;
              pr.prisoner.rotation.y += dt * 4;
            } else {
              pr.prisoner.position.y = 0.28;
              pr.lArm.rotation.z = 0.2;
              pr.rArm.rotation.z = -0.2;
            }
          } else {
            pr.lock.rotation.y += dt * 2.4;
            pr.halo.rotation.z = time * 1.5;
            pr.halo.scale.setScalar(1 + Math.sin(time * 4) * 0.12);
            pr.lArm.rotation.z = 2.3 + Math.sin(time * 6) * 0.4;
            pr.rArm.rotation.z = -2.3 - Math.sin(time * 6) * 0.4;
            pr.prisoner.rotation.y = Math.atan2(px - pr.x, pz - pr.z);
            if (pd < 2.9 && Math.abs(py - pr.y) < 3.0) {
              freePrisonersNear(pr.x, pr.z, 3.2);
            }
          }
        }

        // Rotate glowing cracked boulder puzzle cores
        for (const cb of crackedBoulders) {
          if (cb.broken) continue;
          cb.core.rotation.y += dt * 1.4;
          cb.core.rotation.x += dt * 0.9;
        }

        // Animated Traps (ALL 9 TYPES!) culled to 85m
        for (const tr of traps) {
          const dist = Math.hypot(tr.x - px, tr.z - pz);
          if (dist > 85) {
            tr.root.visible = false;
            continue;
          }
          tr.root.visible = true;
          const t = time * 2.1 + tr.phase;
          const cycle = Math.floor(t / (Math.PI * 2));
          if (tr.kind === 'spike') {
            const up = Math.sin(t) > 0.35;
            tr.activePart.position.y = up ? 0 : -1.05;
            if (up && dist < 1.8 && py < tr.y + 1.1) damagePlayer(2);
          } else if (tr.kind === 'pendulum') {
            const ang = Math.sin(t * 0.9) * 1.15;
            tr.activePart.rotation.z = ang;
            const bx = tr.x + Math.sin(ang) * 5.1;
            const by = tr.y + 6.2 - Math.cos(ang) * 5.1;
            if (Math.hypot(bx - px, tr.z - pz) < 1.45 && Math.abs(by - (py + 1.0)) < 1.35) damagePlayer(2);
          } else if (tr.kind === 'saw') {
            const ox = Math.sin(t) * 1.9;
            tr.activePart.position.x = ox;
            tr.activePart.rotation.y += dt * 14;
            if (Math.hypot(tr.x + ox - px, tr.z - pz) < 1.6 && py < tr.y + 1.7) damagePlayer(2);
          } else if (tr.kind === 'laser') {
            const on = Math.sin(t * 0.95) > 0.0;
            tr.activePart.visible = on;
            if (on && Math.abs(tr.x - px) < 2.0 && Math.abs(tr.z - pz) < 1.0 && py < tr.y + 1.9 && py > tr.y + 0.3) {
              damagePlayer(2);
            }
          } else if (tr.kind === 'crusher') {
            const cyc = (Math.sin(t * 0.85) + 1) * 0.5;
            const cy = cyc < 0.18 ? 1.1 : 1.1 + (cyc - 0.18) * 5.0;
            tr.activePart.position.y = cy;
            if (tr.telegraph) tr.telegraph.scale.setScalar(0.85 + (1 - cyc) * 0.35);
            if (cy < 1.5 && dist < 1.65 && py < tr.y + 2.1) damagePlayer(3);
          } else if (tr.kind === 'flame_spinner') {
            tr.activePart.rotation.y += dt * 2.0;
            const rot = tr.activePart.rotation.y;
            if (dist < 3.0 && py < tr.y + 1.9) {
              const rx = Math.cos(-rot) * (px - tr.x) - Math.sin(-rot) * (pz - tr.z);
              const rz = Math.sin(-rot) * (px - tr.x) + Math.cos(-rot) * (pz - tr.z);
              if (Math.abs(rx) < 0.72 || Math.abs(rz) < 0.72) damagePlayer(2);
            }
          } else if (tr.kind === 'frost_nova') {
            const up = Math.sin(t * 0.95) > 0.25;
            tr.activePart.position.y = up ? 0 : -1.55;
            tr.activePart.rotation.y += dt * 1.2;
            if (tr.telegraph) tr.telegraph.scale.setScalar(up ? 1.18 : 0.78);
            if (up && tr.lastPulseCycle !== cycle) {
              tr.lastPulseCycle = cycle;
              if (dist < 24) sfx.iceBurst(soundRef.current);
              spawnBurst(tr.x, tr.y + 1.2, tr.z, '#67e8f9', 8);
            }
            if (up && dist < 2.25 && py < tr.y + 2.0) damagePlayer(2);
          } else if (tr.kind === 'rune_mine') {
            const pulse = Math.sin(t * 1.8);
            tr.activePart.position.y = 1.45 + Math.sin(time * 3 + tr.phase) * 0.25;
            tr.activePart.rotation.y += dt * 2.5;
            if (tr.telegraph) tr.telegraph.scale.setScalar(1 + pulse * 0.16);
            if (dist < 2.2 && py < tr.y + 2.2 && tr.lastPulseCycle !== cycle) {
              tr.lastPulseCycle = cycle;
              sfx.flameWhoosh(soundRef.current);
              spawnShockwave(tr.x, tr.y + 0.2, tr.z, '#f43f5e', 6);
              spawnBurst(tr.x, tr.y + 1.4, tr.z, '#f43f5e', 14);
              damagePlayer(2);
            }
          } else {
            const on = Math.sin(t) > 0.45;
            tr.activePart.visible = on;
            if (on && tr.lastPulseCycle !== cycle && dist < 24) {
              tr.lastPulseCycle = cycle;
              sfx.flameWhoosh(soundRef.current);
            }
            if (on && dist < 1.3 && py < tr.y + 4.5) damagePlayer(2);
          }
        }

        // Monsters & Laser Guardians (culled to 95m for blazing 60 FPS across 50x realm!)
        for (const m of monsters) {
          if (!m.alive) continue;
          const dist = Math.hypot(m.x - px, m.z - pz);
          if (dist > 95) {
            m.mesh.visible = false;
            continue;
          }
          m.mesh.visible = true;
          if (m.hitFlash > 0) m.hitFlash -= dt;

          // Apply monster physical knockback velocity & bounce gravity!
          if (Math.hypot(m.kbVx, m.kbVz) > 0.15 || m.airY > 0.01 || m.kbVy > 0.01) {
            m.x += m.kbVx * dt;
            m.z += m.kbVz * dt;
            m.kbVx *= Math.pow(0.03, dt);
            m.kbVz *= Math.pow(0.03, dt);
            m.kbVy -= 26 * dt;
            m.airY += m.kbVy * dt;
            if (m.airY <= 0) {
              m.airY = 0;
              m.kbVy = Math.abs(m.kbVy) > 3.5 ? -m.kbVy * 0.32 : 0;
            }
          }

          // Solid circle-vs-circle separation between Link and Monster (no ghosting!)
          const sep = resolveCircleSeparation(px, pz, 0.9, m.x, m.z, m.kind === 'guardian' ? 2.4 : m.elite ? 1.5 : 1.05);
          if (sep.hit && Math.abs(py - m.y) < 2.2) {
            px += sep.nx * sep.push * 0.6;
            pz += sep.nz * sep.push * 0.6;
            if (m.kind !== 'guardian') {
              m.x -= sep.nx * sep.push * 0.4;
              m.z -= sep.nz * sep.push * 0.4;
            }
          }

          if (m.kind === 'guardian') {
            if (m.head) m.head.rotation.y = Math.atan2(px - m.x, pz - m.z);
            if (dist < 48) {
              m.atkCd -= dt;
              if (m.atkCd <= 0) {
                m.atkCd = 1.65;
                const ang = Math.atan2(px - m.x, pz - m.z);
                const lm = new THREE.Mesh(
                  new THREE.SphereGeometry(0.76, 12, 10),
                  new THREE.MeshBasicMaterial({ color: '#f43f5e' })
                );
                lm.position.set(m.x, m.y + 3.2, m.z);
                lm.userData.skipOutline = true;
                scene.add(lm);
                projectiles.push({
                  mesh: lm,
                  x: m.x,
                  y: m.y + 3.2,
                  z: m.z,
                  vx: Math.sin(ang) * 34,
                  vy: ((py + 1.2) - (m.y + 3.2)) * 0.78,
                  vz: Math.cos(ang) * 34,
                  owner: 'enemy',
                  dmg: 4,
                  life: 2.8,
                  parriable: true,
                });
                sfx.fireball(soundRef.current);
              }
            }
          } else {
            if (dist < 36) {
              const ang = Math.atan2(pz - m.z, px - m.x);
              const chaseSpd =
                m.kind === 'lizalfos'
                  ? m.elite
                    ? 9.0
                    : 7.0
                  : m.kind === 'darknut'
                    ? m.elite
                      ? 5.6
                      : 4.4
                    : m.elite
                      ? 7.3
                      : 5.3;
              m.x += Math.cos(ang) * chaseSpd * dt;
              m.z += Math.sin(ang) * chaseSpd * dt;
              m.mesh.rotation.y = Math.atan2(px - m.x, pz - m.z);
              if (m.kind === 'lizalfos' && dist > 6 && dist < 30) {
                m.atkCd -= dt;
                if (m.atkCd <= 0) {
                  m.atkCd = 1.6;
                  const sAng = Math.atan2(px - m.x, pz - m.z);
                  const spit = new THREE.Mesh(
                    new THREE.SphereGeometry(0.46, 8, 8),
                    new THREE.MeshBasicMaterial({ color: '#4ade80' })
                  );
                  spit.position.set(m.x, m.y + 1.6, m.z);
                  spit.userData.skipOutline = true;
                  scene.add(spit);
                  projectiles.push({
                    mesh: spit,
                    x: m.x,
                    y: m.y + 1.6,
                    z: m.z,
                    vx: Math.sin(sAng) * 28,
                    vy: 0,
                    vz: Math.cos(sAng) * 28,
                    owner: 'enemy',
                    dmg: 2,
                    life: 2.4,
                    parriable: true,
                  });
                  sfx.fireball(soundRef.current);
                }
              } else if ((m.elite || m.kind === 'wraith' || m.kind === 'drake') && dist > 7 && dist < 32) {
                m.atkCd -= dt;
                if (m.atkCd <= 0) {
                  m.atkCd = 2.6;
                  const sAng = Math.atan2(px - m.x, pz - m.z);
                  const orbColor = m.kind === 'drake' ? '#fb923c' : m.kind === 'wraith' ? '#c084fc' : '#f43f5e';
                  const orb = new THREE.Mesh(
                    new THREE.SphereGeometry(0.54, 10, 8),
                    new THREE.MeshBasicMaterial({ color: orbColor })
                  );
                  orb.position.set(m.x, m.y + 2.0, m.z);
                  orb.userData.skipOutline = true;
                  scene.add(orb);
                  projectiles.push({
                    mesh: orb,
                    x: m.x,
                    y: m.y + 2.0,
                    z: m.z,
                    vx: Math.sin(sAng) * 25,
                    vy: ((py + 1.1) - (m.y + 2.0)) * 0.45,
                    vz: Math.cos(sAng) * 25,
                    owner: 'enemy',
                    dmg: m.elite ? 3 : 2,
                    life: 2.6,
                    parriable: true,
                  });
                  sfx.fireball(soundRef.current);
                }
              }
            } else {
              m.x += m.vx * dt;
              m.z += m.vz * dt;
              if (Math.hypot(m.x - m.baseX, m.z - m.baseZ) > 12) {
                m.vx *= -1;
                m.vz *= -1;
              }
            }
            // Monsters walk cleanly ON TOP of bridges & altar and respect solid walls!
            const mCol = resolveStaticColliders(m.x, m.y, m.z, 0.95, 2.2, solidCircles, solidBoxes);
            if (mCol.hit) {
              m.x = mCol.x;
              m.z = mCol.z;
              m.vx *= -1;
              m.vz *= -1;
            }
            const mSurf = sampleSurface(m.x, m.z, m.y);
            m.y = mSurf.y;
            m.mesh.position.set(m.x, m.y + m.airY + (m.kind === 'wraith' || m.kind === 'drake' ? 1.0 : 0), m.z);
            if (dist < 2.05 && Math.abs(py - m.y) < 1.8) {
              vx += sep.nx * 18;
              vz += sep.nz * 18;
              damagePlayer(m.elite || m.kind === 'darknut' ? 3 : 2);
            }
          }
        }

        // Monster-to-Monster solid swarm separation (never stack into one overlapping blob!)
        for (let i = 0; i < monsters.length; i++) {
          const a = monsters[i];
          if (!a.alive || !a.mesh.visible || a.kind === 'guardian') continue;
          for (let j = i + 1; j < monsters.length; j++) {
            const b = monsters[j];
            if (!b.alive || !b.mesh.visible || b.kind === 'guardian') continue;
            const ms = resolveCircleSeparation(a.x, a.z, 1.05, b.x, b.z, 1.05);
            if (ms.hit) {
              a.x += ms.nx * ms.push * 0.5;
              a.z += ms.nz * ms.push * 0.5;
              b.x -= ms.nx * ms.push * 0.5;
              b.z -= ms.nz * ms.push * 0.5;
            }
          }
        }

        // Boss AI at Triforce Citadel (with Phase-2 Enrage & Radial Barrage!)
        if (bossAlive) {
          const bd = Math.hypot(bossX - px, bossZ - pz);
          if (bd < 50 && !bossRoared) {
            bossRoared = true;
            camRig.triggerEvent('bossRoar', { x: bossX, y: altarY + 2, z: bossZ });
            sfx.bossRoar(soundRef.current);
            spawnShockwave(bossX, getHyruleHeight(bossX, bossZ, halfSpan), bossZ, '#f43f5e', 18);
            flashBanner(isAr ? `الزعيم: ${levelSpec.bossNameAr}!` : `BOSS: ${levelSpec.bossNameEn}!`, 1800);
          }
          if (!bossEnraged && bossHp > 0 && bossHp <= bossMax * 0.5) {
            bossEnraged = true;
            camRig.triggerEvent('bossEnrage', { x: bossX, y: altarY + 2, z: bossZ });
            sfx.bossRoar(soundRef.current);
            spawnShockwave(bossX, getHyruleHeight(bossX, bossZ, halfSpan), bossZ, '#fb923c', 22);
            flashBanner(
              isAr ? `غضب ${levelSpec.bossNameAr}! المرحلة الثانية!` : `${levelSpec.bossNameEn} ENRAGED! PHASE 2!`,
              2000
            );
          }
          if (bd < 64) {
            const ang = Math.atan2(pz - bossZ, px - bossX);
            const bossSpd = bossEnraged ? 6.8 : 4.2;
            bossX += Math.cos(ang) * bossSpd * dt;
            bossZ += Math.sin(ang) * bossSpd * dt;
            const bSurf = sampleSurface(bossX, bossZ, altarY);
            const by = bSurf.y;
            const bSep = resolveCircleSeparation(px, pz, 0.85, bossX, bossZ, 2.5);
            if (bSep.hit && Math.abs(py - by) < 3.4) {
              px += bSep.nx * bSep.push * 0.85;
              pz += bSep.nz * bSep.push * 0.85;
              if (invuln <= 0) damagePlayer(3);
            }
            bossMesh.position.set(bossX, by + Math.sin(time * (bossEnraged ? 4.8 : 2.6)) * 0.45, bossZ);
            bossMesh.rotation.y = Math.atan2(px - bossX, pz - bossZ);
            bossCd -= dt;
            if (bossCd <= 0) {
              bossCd = bossEnraged ? 1.05 : 1.55;
              const spread = bossEnraged ? [-0.52, -0.26, 0, 0.26, 0.52] : [-0.18, 0.18];
              for (const offsetAng of spread) {
                const shotAng = ang + offsetAng;
                const om = new THREE.Mesh(
                  new THREE.SphereGeometry(0.92, 12, 10),
                  new THREE.MeshBasicMaterial({ color: bossEnraged ? '#fb923c' : '#f43f5e' })
                );
                om.position.set(bossX, by + 2.8, bossZ);
                om.userData.skipOutline = true;
                scene.add(om);
                projectiles.push({
                  mesh: om,
                  x: bossX,
                  y: by + 2.8,
                  z: bossZ,
                  vx: Math.cos(shotAng) * (bossEnraged ? 30 : 25),
                  vy: 0,
                  vz: Math.sin(shotAng) * (bossEnraged ? 30 : 25),
                  owner: 'enemy',
                  dmg: 3,
                  life: 3.2,
                  parriable: true,
                });
              }
            }
          }
        }

        // Projectiles update (parabolic arrow gravity arc + solid wall/bridge collision!)
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const pr = projectiles[i];
          if (pr.owner === 'player') pr.vy -= 11.5 * dt; // Arrow ballistic drop!
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          pr.z += pr.vz * dt;
          pr.life -= dt;
          pr.mesh.position.set(pr.x, pr.y, pr.z);
          if (pr.owner === 'player') {
            pr.mesh.rotation.x = Math.PI / 2 - Math.atan2(pr.vy, Math.hypot(pr.vx, pr.vz));
            if (Math.random() < 0.35) spawnBurst(pr.x, pr.y, pr.z, '#7dd3fc', 1);
          }
          const prWall = resolveStaticColliders(pr.x, pr.y, pr.z, 0.25, 0.5, solidCircles, solidBoxes);
          const prSurf = sampleSurface(pr.x, pr.z, pr.y);
          let hit = pr.y < prSurf.y || prWall.hit;
          if (hit) {
            spawnBurst(pr.x, pr.y, pr.z, pr.owner === 'player' ? '#7dd3fc' : '#f43f5e', 5);
          }
          if (!hit && pr.owner === 'player') {
            freePrisonersNear(pr.x, pr.z, 2.8);
            shatterBouldersNear(pr.x, pr.z, 2.6);
            for (const m of monsters) {
              if (m.alive && Math.hypot(m.x - pr.x, m.z - pr.z) < 2.6) {
                damageMonster(m, pr.dmg, 16, pr.x, pr.z);
                hit = true;
                break;
              }
            }
            if (!hit && bossAlive && Math.hypot(bossX - pr.x, bossZ - pr.z) < 3.6) {
              damageBoss(pr.dmg, pr.x, pr.z);
              hit = true;
            }
          } else if (!hit && Math.hypot(px - pr.x, pz - pr.z) < 2.1) {
            damagePlayer(pr.dmg, pr);
            if (pr.owner === 'enemy') hit = true;
          }
          if (hit || pr.life <= 0) {
            scene.remove(pr.mesh);
            projectiles.splice(i, 1);
          }
        }

        // Claim the Golden Triforce to win!
        if (portalUnlocked && Math.hypot(altarX - px, altarZ - pz) < 12) {
          score += 3000 + rupees * 10;
          sfx.fanfare(soundRef.current);
          setPhase('won');
          onCompleteRef.current?.(score);
          flashBanner(isAr ? 'انتزعت القوة الثلاثية!' : 'TRIFORCE CLAIMED!', 2200);
        }
      }

      // Spring physics step for hero squash & lean (kept deterministic at 60Hz)
      const sY = Math.max(0.74, Math.min(1.32, squashY.step(1, dt, 210, 17)));
      const sXZ = 1 / Math.sqrt(sY);
      const speedMag = Math.hypot(vx, vz);
      const yawRate = Math.max(-1, Math.min(1, angleDiff(prevYaw, yaw) * 4));
      prevYaw = yaw;
      const bank = bankTilt.step(gliding ? yawRate * 0.42 : yawRate * 0.16, dt, 120, 14);
      const heroSurf = onGround ? sampleSurface(px, pz, py) : { nx: 0, nz: 0 };
      const tiltX = slopeTiltX.step(heroSurf.nz * 0.35 + Math.min(0.26, speedMag * 0.011), dt, 90, 14);
      const tiltZ = slopeTiltZ.step(-heroSurf.nx * 0.35 + bank, dt, 90, 14);
      hero.root.scale.set(sXZ, sY, sXZ);
      hero.body.rotation.x = tiltX;
      hero.body.rotation.z = tiltZ;

      // Update HUD & Circular Mini-Map (~10 Hz)
      hudTimer += dt;
      if (hudTimer > 0.1) {
        hudTimer = 0;
        const target = !portalUnlocked ? seals.find((s) => s.active) : undefined;
        const tx = target ? target.x : altarX;
        const tz = target ? target.z : altarZ;
        const distToGoal = Math.round(Math.hypot(tx - px, tz - pz));
        const compassDeg = Math.round((Math.atan2(tx - px, -(tz - pz)) * 180) / Math.PI);

        const mapRad = 260;
        const blips: RadarBlip[] = [];
        for (const t of towers) {
          blips.push({
            x: Math.max(-0.92, Math.min(0.92, (t.x - px) / mapRad)),
            y: Math.max(-0.92, Math.min(0.92, (t.z - pz) / mapRad)),
            kind: 'tower',
          });
        }
        for (const s of seals) {
          if (!s.active) continue;
          blips.push({
            x: Math.max(-0.92, Math.min(0.92, (s.x - px) / mapRad)),
            y: Math.max(-0.92, Math.min(0.92, (s.z - pz) / mapRad)),
            kind: 'seal',
          });
        }
        for (const pr of prisoners) {
          if (pr.freed) continue;
          const rx = (pr.x - px) / mapRad;
          const ry = (pr.z - pz) / mapRad;
          if (Math.hypot(rx, ry) < 0.94) blips.push({ x: rx, y: ry, kind: 'prisoner' });
        }
        for (const m of monsters) {
          if (!m.alive) continue;
          const rx = (m.x - px) / mapRad;
          const ry = (m.z - pz) / mapRad;
          if (Math.hypot(rx, ry) < 0.9) blips.push({ x: rx, y: ry, kind: 'monster' });
        }
        blips.push({
          x: Math.max(-0.92, Math.min(0.92, (altarX - px) / mapRad)),
          y: Math.max(-0.92, Math.min(0.92, (altarZ - pz) / mapRad)),
          kind: 'altar',
        });

        setHud({
          score,
          hp,
          maxHp,
          stamina: Math.round(stamina),
          rupees,
          arrows,
          puzzlesDone,
          puzzlesReq: levelSpec.puzzleGoal.required,
          prisonersFreed,
          prisonersTotal: prisoners.length,
          towersLit,
          towersTotal: towers.length,
          chestsOpened,
          monstersSlain,
          combo,
          lockedOn: Boolean(lockedTarget || (lockedBoss && bossAlive)),
          gliding,
          guarding,
          inWater,
          wetness: Math.round(wetness * 100),
          ridingDeer: Boolean(ridingDeer),
          nearDeer: Boolean(!ridingDeer && nearDeer),
          portalUnlocked,
          bossHp,
          bossMax,
          bossVisible: bossAlive && Math.hypot(bossX - px, bossZ - pz) < 55,
          distToGoal,
          compassDeg,
          coords: { x: Math.round(px), z: Math.round(pz) },
          blips,
          regionName: isAr ? region.nameAr : region.nameEn,
        });
      }
    };

    const onResize = () => {
      if (!host) return;
      const w = host.clientWidth || 880;
      const h = host.clientHeight || 490;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) {
        composer.setSize(w, h);
        bloomPass?.resolution.set(w, h);
      }
    };
    window.addEventListener('resize', onResize);

    // Mouse camera orbit (left/right drag or Free-Look hover), wheel zoom, double-click reset
    const vpEl = viewportRef.current;
    const onPointerDownCam = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      dragStateRef.current.active = true;
      dragStateRef.current.lastX = e.clientX;
      dragStateRef.current.lastY = e.clientY;
    };
    const onPointerMoveCam = (e: PointerEvent) => {
      const ds = dragStateRef.current;
      if (!ds.active && !freeLookRef.current) return;
      if (!ds.active && freeLookRef.current && ds.lastX === 0 && ds.lastY === 0) {
        ds.lastX = e.clientX;
        ds.lastY = e.clientY;
        return;
      }
      const dxm = e.clientX - ds.lastX;
      const dym = e.clientY - ds.lastY;
      ds.lastX = e.clientX;
      ds.lastY = e.clientY;
      camOrbitRef.current.yaw -= dxm * 0.0075;
      camOrbitRef.current.pitch = Math.max(0.12, Math.min(1.18, camOrbitRef.current.pitch + dym * 0.0062));
    };
    const onPointerUpCam = () => {
      dragStateRef.current.active = false;
    };
    const onWheelCam = (e: WheelEvent) => {
      if (phaseRef.current !== 'playing') return;
      e.preventDefault();
      camOrbitRef.current.dist = Math.max(9, Math.min(34, camOrbitRef.current.dist + e.deltaY * 0.018));
    };
    const onDblClickCam = () => {
      camOrbitRef.current.yaw = yaw + Math.PI;
      camOrbitRef.current.pitch = 0.44;
      camOrbitRef.current.dist = 19;
    };
    const onContextMenuCam = (e: MouseEvent) => e.preventDefault();
    if (vpEl) {
      vpEl.addEventListener('pointerdown', onPointerDownCam);
      vpEl.addEventListener('wheel', onWheelCam, { passive: false });
      vpEl.addEventListener('dblclick', onDblClickCam);
      vpEl.addEventListener('contextmenu', onContextMenuCam);
    }
    window.addEventListener('pointermove', onPointerMoveCam);
    window.addEventListener('pointerup', onPointerUpCam);

    let frameId = 0;
    let last = performance.now();
    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const now = performance.now();
      const rawDt = Math.min(0.04, (now - last) / 1000);
      last = now;
      time += rawDt;

      if (hitstop > 0) hitstop -= rawDt;
      else fixedStep.consume(rawDt, updateWorld);

      // Silky-smooth render-rate interpolation (60/120/144Hz zero micro-stutter!)
      const alpha = hitstop > 0 ? 1 : fixedStep.alpha;
      const rPx = prevPx + (px - prevPx) * alpha;
      const rPy = prevPy + (py - prevPy) * alpha;
      const rPz = prevPz + (pz - prevPz) * alpha;
      const rYaw = prevVisYaw + angleDiff(prevVisYaw, yaw) * alpha;
      const speedMag = Math.hypot(vx, vz);

      const rideBob = ridingDeer && speedMag > 0.8 && onGround ? Math.abs(Math.sin(time * (speedMag > 25 ? 20 : 14))) * 0.14 : 0;
      hero.root.position.set(
        rPx,
        ridingDeer
          ? rPy + 1.38 + rideBob
          : inWater
            ? rPy + Math.sin(time * (speedMag > 1.2 ? 6.5 : 3.2)) * 0.08
            : rPy,
        rPz
      );
      hero.root.rotation.y = lockedBoss && bossAlive
        ? Math.atan2(bossX - rPx, bossZ - rPz)
        : lockedTarget
          ? Math.atan2(lockedTarget.x - rPx, lockedTarget.z - rPz)
          : rYaw;
      if (ridingDeer) {
        hero.body.rotation.x = speedMag > 22 ? 0.24 : 0.08;
        hero.leftLeg.rotation.x = -1.15;
        hero.rightLeg.rotation.x = -1.15;
        hero.leftArm.rotation.x = -0.82;
        hero.rightArm.rotation.x = slashT > 0 ? -1.85 : -0.82;
        hero.scarf.rotation.x = 0.55 + Math.min(1.2, speedMag * 0.042) + Math.sin(time * 14) * 0.18;
      } else if (inWater) {
        const swimmingFast = speedMag > 1.2;
        const stroke = swimmingFast ? Math.sin(time * 7.8) : Math.sin(time * 3.0) * 0.35;
        const kick = swimmingFast ? Math.sin(time * 13.5) * 0.65 : Math.sin(time * 3.2) * 0.2;
        hero.body.rotation.x = swimmingFast ? 0.68 : 0.12;
        hero.leftLeg.rotation.x = 0.25 + kick;
        hero.rightLeg.rotation.x = 0.25 - kick;
        hero.leftArm.rotation.x = -1.6 + stroke * 1.15;
        hero.rightArm.rotation.x = slashT > 0 ? -1.85 : -1.6 - stroke * 1.15;
        hero.scarf.rotation.x = 0.72 + Math.sin(time * 5.2) * 0.16;
      } else {
        const walk = speedMag > 0.6 && onGround ? Math.sin(time * (10 + speedMag * 0.45)) * 0.72 : 0;
        hero.leftLeg.rotation.x = gliding ? 0.35 : slidingSlope ? -0.4 : walk;
        hero.rightLeg.rotation.x = gliding ? 0.35 : slidingSlope ? 0.2 : -walk;
        hero.leftArm.rotation.x = guarding ? -1.35 : gliding ? -2.2 : -walk;
        hero.rightArm.rotation.x = slashT > 0 ? -1.85 : gliding ? -2.2 : walk;
        hero.scarf.rotation.x = 0.35 + Math.min(1.05, speedMag * 0.042) + Math.sin(time * 12) * 0.14;
      }
      hero.glider.visible = gliding;
      hero.swordSlash.visible = slashT > 0;
      hero.aura.visible = guarding;
      if (slashT > 0) hero.swordSlash.rotation.z += rawDt * 16;

      // Update Z-Lock spinning reticle above locked enemy or boss
      if (lockedBoss && bossAlive) {
        zLockReticle.visible = true;
        zLockReticle.position.set(bossX, getHyruleHeight(bossX, bossZ, halfSpan) + 6.4 + Math.sin(time * 6) * 0.25, bossZ);
        zLockReticle.rotation.y += rawDt * 4.5;
      } else if (lockedTarget && lockedTarget.alive) {
        zLockReticle.visible = true;
        zLockReticle.position.set(lockedTarget.x, lockedTarget.y + lockedTarget.airY + (lockedTarget.elite ? 4.3 : 3.5) + Math.sin(time * 6) * 0.2, lockedTarget.z);
        zLockReticle.rotation.y += rawDt * 4.5;
      } else {
        zLockReticle.visible = false;
      }

      // Smooth articulated monster limb/wing animations & billboarded HP bars
      for (const m of monsters) {
        if (m.alive && m.mesh.visible) {
          animateMonster3D(m.mesh, m.kind, time, m.baseX * 0.17, m.hitFlash);
          m.hpBar?.update(m.hp, m.maxHp, camera.position);
        }
      }
      if (bossAlive) {
        if (bossHitFlash > 0) {
          bossHitFlash = Math.max(0, bossHitFlash - rawDt);
          bossMesh.scale.copy(bossBaseScale).multiplyScalar(1.09);
        } else {
          bossMesh.scale.copy(bossBaseScale);
        }
        const bossAnimKind =
          levelSpec.bossKind === 'leshen' || levelSpec.bossKind === 'vampire'
            ? 'wraith'
            : levelSpec.bossKind;
        animateMonster3D(bossMesh, bossAnimKind, time, 0.5, bossHitFlash);
      }

      // Shadow-following Sun & Silky Camera Tracking every display frame
      sun.position.set(rPx + 22, 38, rPz + 22);
      sun.target.position.set(rPx, rPy, rPz);
      sky.position.set(rPx, 0, rPz);

      const orbitDist = gliding
        ? Math.max(24, camOrbitRef.current.dist + 5)
        : ridingDeer
          ? Math.max(21, camOrbitRef.current.dist + 2.5)
          : camOrbitRef.current.dist;
      const camState = camRig.update(rawDt, time, {
        px: rPx,
        py: ridingDeer ? rPy + 1.0 : rPy,
        pz: rPz,
        vx,
        vz,
        baseDist: orbitDist,
        baseHeight: rPy + (gliding ? 18 : ridingDeer ? 15 : 13.5),
        baseFov: gliding ? 62 : ridingDeer && speedMag > 20 ? 60 : speedMag > 18 ? 57 : 50,
        baseLookX: rPx + vx * 0.06,
        baseLookY: rPy + 2.2,
        baseLookZ: rPz + vz * 0.06,
        orbitYaw: camOrbitRef.current.yaw,
        orbitPitch: camOrbitRef.current.pitch,
        lockTarget: lockedBoss && bossAlive
          ? { x: bossX, y: altarY + 2, z: bossZ }
          : lockedTarget
            ? { x: lockedTarget.x, y: lockedTarget.y, z: lockedTarget.z }
            : bossAlive && Math.hypot(bossX - rPx, bossZ - rPz) < 46
              ? { x: bossX, y: altarY + 2, z: bossZ }
              : null,
        bankRad: hero.body.rotation.z * 0.08,
      });
      const minCamY = Math.max(-0.1, getHyruleHeight(camState.camX, camState.camZ, halfSpan)) + 1.8;
      camera.position.x = damp(camera.position.x, camState.camX, 11.5, rawDt);
      camera.position.y = damp(camera.position.y, Math.max(minCamY, camState.camY), 11.5, rawDt);
      camera.position.z = damp(camera.position.z, camState.camZ, 11.5, rawDt);
      camera.lookAt(camState.lookX, camState.lookY, camState.lookZ);
      camera.rotateZ(camState.roll);
      if (Math.abs(camera.fov - camState.fov) > 0.05) {
        camera.fov = camState.fov;
        camera.updateProjectionMatrix();
      }

      fxLight.intensity = Math.max(0, fxLight.intensity - rawDt * 20);
      fxPool.update(rawDt);
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.mesh.position.x += b.vx * rawDt;
        b.mesh.position.y += b.vy * rawDt;
        b.mesh.position.z += b.vz * rawDt;
        b.vy -= 18 * rawDt;
        b.life -= rawDt;
        b.mesh.scale.setScalar(Math.max(0.01, b.life * 1.9));
        if (b.life <= 0) {
          scene.remove(b.mesh);
          bursts.splice(i, 1);
        }
      }
      for (let i = shockRings.length - 1; i >= 0; i--) {
        const r = shockRings[i];
        r.age += rawDt;
        const p = r.age / r.maxAge;
        r.mesh.scale.setScalar(1 + p * r.maxScale);
        (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
        if (r.age >= r.maxAge) {
          scene.remove(r.mesh);
          (r.mesh.material as THREE.MeshBasicMaterial).dispose();
          shockRings.splice(i, 1);
        }
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      if (vpEl) {
        vpEl.removeEventListener('pointerdown', onPointerDownCam);
        vpEl.removeEventListener('wheel', onWheelCam);
        vpEl.removeEventListener('dblclick', onDblClickCam);
        vpEl.removeEventListener('contextmenu', onContextMenuCam);
      }
      window.removeEventListener('pointermove', onPointerMoveCam);
      window.removeEventListener('pointerup', onPointerUpCam);
      styleHandlesRef.current = null;
      fxPool.dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [levelSpec, resetNonce, flashBanner, showRegion, isAr]);

  const styleMeta = LEGEND_ART_STYLES.find((s) => s.id === artStyle) ?? LEGEND_ART_STYLES[0];
  const fullHearts = Math.floor(hud.maxHp / 2);
  const staminaCircum = 2 * Math.PI * 14;
  const staminaOffset = staminaCircum * (1 - hud.stamina / 100);

  return (
    <div className="bg-[#09090b] border border-emerald-500/35 rounded-2xl overflow-hidden shadow-2xl">
      {/* Classic Zelda Hearts + Rupees + Arrows + Towers Top HUD */}
      <div className="px-4 py-2.5 bg-[#020617] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
        <div className="flex flex-wrap items-center gap-3 font-bold">
          {/* Iconic Zelda Heart Row */}
          <div className="flex items-center gap-0.5">
            {Array.from({ length: fullHearts }).map((_, idx) => {
              const fillAmt = hud.hp - idx * 2;
              return (
                <Heart
                  key={idx}
                  className={`w-4 h-4 ${
                    fillAmt >= 2
                      ? 'text-rose-500 fill-rose-500'
                      : fillAmt === 1
                        ? 'text-rose-400 fill-rose-400/50'
                        : 'text-slate-600'
                  }`}
                />
              );
            })}
          </div>
          {/* Circular Stamina Wheel */}
          <svg width="34" height="34" viewBox="0 0 36 36" className="-rotate-90 shrink-0">
            <circle cx="18" cy="18" r="14" stroke="#1e293b" strokeWidth="4" fill="none" />
            <circle
              cx="18"
              cy="18"
              r="14"
              stroke={hud.stamina < 25 ? '#ef4444' : hud.stamina < 55 ? '#facc15' : '#22c55e'}
              strokeWidth="4"
              strokeDasharray={staminaCircum}
              strokeDashoffset={staminaOffset}
              strokeLinecap="round"
              fill="none"
            />
          </svg>
          <span className="inline-flex items-center gap-1 text-emerald-400">
            <Gem className="w-3.5 h-3.5" /> {hud.rupees}
          </span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <KeyRound className="w-3.5 h-3.5" /> {hud.puzzlesDone}/{hud.puzzlesReq}
          </span>
          <span className="inline-flex items-center gap-1 text-lime-300" title={isAr ? 'الأسرى المحررون' : 'Prisoners Rescued'}>
            <Users className="w-3.5 h-3.5" /> {hud.prisonersFreed}/{hud.prisonersTotal}
          </span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <Zap className="w-3.5 h-3.5" /> {hud.towersLit}/{hud.towersTotal}
          </span>
          <span className="text-slate-300">➹ {hud.arrows}</span>
          <span className="text-yellow-300 font-code">PTS {hud.score}</span>
          {(hud.inWater || hud.wetness > 5) && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[10px]"
              title={isAr ? 'مبلل' : 'Wetness'}
            >
              <Droplets className="w-3 h-3 text-sky-300" />
              {hud.inWater ? (isAr ? 'سباحة' : 'SWIM') : `${hud.wetness}%`}
            </span>
          )}
          {hud.ridingDeer && (
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10px]">
              {isAr ? 'راكب الغزال' : 'MOUNTED'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* Live RDR2 Time-of-Day Atmosphere Switcher */}
          <div className="hidden sm:flex items-center gap-0.5 bg-white/5 border border-white/10 rounded-lg p-0.5">
            <Sun className="w-3 h-3 text-amber-300 mx-1 shrink-0" />
            {(
              [
                ['dawn', isAr ? 'فجر' : 'Dawn'],
                ['golden', isAr ? 'ذهبي' : 'Gold'],
                ['noon', isAr ? 'ظهر' : 'Noon'],
                ['dusk', isAr ? 'غروب' : 'Dusk'],
                ['night', isAr ? 'ليل' : 'Night'],
                ['auto', isAr ? 'تلقائي' : 'Auto'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => setTimeOfDay(id)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer transition-colors ${
                  timeOfDay === id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {onOpenLevelSelect && (
            <button
              type="button"
              onMouseDown={preventButtonFocus}
              onClick={onOpenLevelSelect}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-400 text-slate-950 font-black cursor-pointer"
            >
              <Map className="w-3.5 h-3.5" />
              <span>{isAr ? `قصة ${levelSpec.level}/${totalLevels}` : `STORY ${levelSpec.level}/${totalLevels}`}</span>
            </button>
          )}
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => setFreeLook((f) => !f)}
            title={isAr ? 'كاميرا الماوس الحرة (أو اسحب بالماوس)' : 'Free mouse camera look (or drag anywhere)'}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer ${
              freeLook
                ? 'bg-sky-400 text-slate-950 border-sky-300'
                : 'bg-white/10 text-slate-200 border-white/10 hover:bg-white/20'
            }`}
          >
            <Mouse className="w-3.5 h-3.5" />
            <span>{isAr ? (freeLook ? 'ماوس حر' : 'سحب الكاميرا') : freeLook ? 'Free Look' : 'Drag Cam'}</span>
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => setMuted((m) => !m)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => {
              keysRef.current.clear();
              actionQueueRef.current = [];
              setResetNonce((n) => n + 1);
              setPhase('playing');
              viewportRef.current?.focus();
            }}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main 50x Hyrule 3D Viewport */}
      <div
        ref={viewportRef}
        tabIndex={0}
        onPointerDown={() => viewportRef.current?.focus()}
        className="relative aspect-[880/490] w-full bg-[#020617] overflow-hidden outline-none"
      >
        <div ref={mountRef} className="w-full h-full" />
        <LegendStyleOverlay style={artStyle} impactFlash={impactFlash} />

        {/* Storm Lightning & Low-Heart Vignette */}
        {lightningFlash && (
          <div className="pointer-events-none absolute inset-0 bg-white/40" />
        )}
        {phase === 'playing' && hud.hp <= 4 && (
          <div className="pointer-events-none absolute inset-0" style={{ boxShadow: 'inset 0 0 90px rgba(220,38,38,0.65)' }} />
        )}

        {/* Interactive Story Riddle Clue Strip (Bottom-Left) */}
        {phase === 'playing' && (levelSpec.riddleHintAr || levelSpec.riddleHintEn) && (
          <div className="absolute bottom-3 start-3 max-w-md flex items-start gap-2">
            <button
              type="button"
              onMouseDown={preventButtonFocus}
              onClick={() => setShowRiddle((s) => !s)}
              className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-amber-400/50 text-amber-300 text-[10px] font-black cursor-pointer shrink-0"
            >
              {isAr ? (showRiddle ? 'إخفاء اللغز' : 'لغز القصة') : showRiddle ? 'Hide Clue' : 'Story Clue'}
            </button>
            {showRiddle && (
              <div className="pointer-events-none bg-slate-950/90 border border-emerald-400/40 rounded-lg px-3 py-1.5 text-[11px] leading-snug text-emerald-100 shadow-lg">
                {isAr ? levelSpec.riddleHintAr : levelSpec.riddleHintEn}
              </div>
            )}
          </div>
        )}

        {/* Active Gameplay Compass + Circular Hyrule Mini-Map */}
        {phase === 'playing' && (
          <div className="pointer-events-none absolute top-3 inset-x-3 flex items-start justify-between gap-2">
            <div className="bg-black/75 border border-emerald-400/40 rounded-xl px-3 py-1.5 text-white flex items-center gap-2 text-[11px] font-bold">
              <Compass
                className="w-4 h-4 shrink-0"
                style={{ color: hud.portalUnlocked ? '#facc15' : '#38bdf8', transform: `rotate(${hud.compassDeg}deg)` }}
              />
              <div>
                <div className="text-[10px] text-emerald-300 leading-none">{hud.regionName}</div>
                <div className="text-xs font-black">
                  {hud.portalUnlocked ? (isAr ? 'مزار القوة الثلاثية' : 'TRIFORCE') : isAr ? levelSpec.puzzleGoal.labelAr : levelSpec.puzzleGoal.labelEn} · {hud.distToGoal}m
                </div>
              </div>
            </div>

            {/* Circular Hyrule Mini-Map Radar */}
            <div className="relative w-24 h-24 rounded-full bg-emerald-950/85 border-2 border-amber-400/75 overflow-hidden shadow-xl">
              <div className="absolute inset-0 border border-white/15 rounded-full m-4" />
              <div className="absolute inset-x-0 top-1/2 h-px bg-white/10" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-white/10" />
              {hud.blips.map((b, i) => (
                <span
                  key={i}
                  className="absolute rounded-full -translate-x-1/2 -translate-y-1/2"
                  style={{
                    left: `${50 + b.x * 46}%`,
                    top: `${50 + b.y * 46}%`,
                    width: b.kind === 'altar' ? 8 : b.kind === 'tower' ? 7 : 5,
                    height: b.kind === 'altar' ? 8 : b.kind === 'tower' ? 7 : 5,
                    backgroundColor:
                      b.kind === 'altar'
                        ? '#facc15'
                        : b.kind === 'tower'
                          ? '#38bdf8'
                          : b.kind === 'prisoner'
                            ? '#a3e635'
                            : b.kind === 'seal'
                              ? '#34d399'
                              : '#f43f5e',
                  }}
                />
              ))}
              <span className="absolute left-1/2 top-1/2 w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white border border-slate-950" />
            </div>
          </div>
        )}

        {/* Z-Target Reticle Badge */}
        {phase === 'playing' && hud.lockedOn && (
          <div className="pointer-events-none absolute top-16 start-3 bg-amber-400 text-slate-950 px-2.5 py-1 rounded-lg text-[10px] font-black inline-flex items-center gap-1">
            <Crosshair className="w-3.5 h-3.5" /> Z-LOCK ON
          </div>
        )}

        {/* Region Discovery Toast (Breath of the Wild style!) */}
        {regionToast && phase === 'playing' && (
          <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center">
            <div className="px-6 py-1.5 border-y bg-black/75 text-white text-base sm:text-lg font-black tracking-widest uppercase" style={{ borderColor: regionToast.accent, color: regionToast.accent }}>
              {regionToast.name}
            </div>
          </div>
        )}

        {/* Floating Action Banner */}
        {banner && (
          <div className="pointer-events-none absolute inset-x-0 bottom-14 flex justify-center">
            <div className="px-5 py-1.5 rounded-xl bg-black/85 border font-black text-base sm:text-lg tracking-wider" style={{ borderColor: styleMeta.accent, color: styleMeta.accent }}>
              {banner}
            </div>
          </div>
        )}

        {/* Interactive Stag Mount Prompt */}
        {phase === 'playing' && hud.nearDeer && !hud.ridingDeer && (
          <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
            <div className="px-4 py-1.5 rounded-lg bg-slate-950/90 border border-amber-400/70 text-amber-200 text-xs font-black tracking-wide shadow-lg">
              {isAr ? 'اضغط E أو R للركوب على الغزال' : 'Press E or R to mount stag'}
            </div>
          </div>
        )}

        {/* Boss Health Bar */}
        {phase === 'playing' && hud.bossVisible && (
          <div className="pointer-events-none absolute bottom-4 inset-x-10 flex flex-col items-center gap-1">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-300 uppercase">
              <Skull className="w-3.5 h-3.5" />
              <span>{isAr ? levelSpec.bossNameAr : levelSpec.bossNameEn}</span>
            </div>
            <div className="w-full max-w-lg h-3 rounded-full bg-black/85 border border-amber-400/60 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-rose-500 to-amber-400" style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMax) * 100)}%` }} />
            </div>
          </div>
        )}

        {/* Cohesive Story Prologue Title Card */}
        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#020617]/70 flex items-center justify-center p-4">
            <div className="max-w-xl w-full bg-[#09090b]/95 border-2 border-emerald-400 rounded-2xl p-5 sm:p-6 text-center text-white space-y-2.5 shadow-2xl">
              <div className="text-[10px] font-black uppercase tracking-widest text-sky-300">
                {isAr ? levelSpec.sagaActAr : levelSpec.sagaActEn}
              </div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                {isAr
                  ? `${levelSpec.storyOriginAr ?? 'هايرول ×50'} · الفصل ${levelSpec.level}/${totalLevels} · ${levelSpec.worldLength}م`
                  : `${levelSpec.storyOriginEn ?? 'HYRULE 50×'} · CHAPTER ${levelSpec.level}/${totalLevels} · ${levelSpec.worldLength}M`}
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-amber-300">{isAr ? levelSpec.titleAr : levelSpec.titleEn}</h2>
              {(levelSpec.prevBridgeAr || levelSpec.prevBridgeEn) && (
                <div className="px-3 py-1.5 rounded-lg bg-sky-950/70 border border-sky-400/35 text-[11px] font-semibold text-sky-200 leading-snug">
                  {isAr ? levelSpec.prevBridgeAr : levelSpec.prevBridgeEn}
                </div>
              )}
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{isAr ? levelSpec.scenarioAr : levelSpec.scenarioEn}</p>
              {(levelSpec.riddleHintAr || levelSpec.riddleHintEn) && (
                <div className="px-3 py-1.5 rounded-lg bg-amber-950/50 border border-amber-400/35 text-[11px] font-bold text-amber-200 leading-snug">
                  {isAr ? levelSpec.riddleHintAr : levelSpec.riddleHintEn}
                </div>
              )}
              {(levelSpec.storyMoralAr || levelSpec.storyMoralEn) && (
                <div className="px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/35 text-xs font-bold text-emerald-200">
                  {isAr ? `المغزى: ${levelSpec.storyMoralAr}` : `Moral: ${levelSpec.storyMoralEn}`}
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-3 text-[11px] font-bold text-slate-300 pt-0.5">
                <span className="text-emerald-300">✦ {isAr ? 'مظلة طيران Space×2' : 'Paraglider (Space×2)'}</span>
                <span className="text-sky-300">✦ {isAr ? 'صد مثالي F' : 'Perfect Parry (F)'}</span>
                <span className="text-amber-300">✦ {isAr ? 'قنبلة B · سهم L' : 'Bomb (B) · Bow (L)'}</span>
              </div>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={startPlaying}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black cursor-pointer shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ادخل الفصل وابدأ اللغز' : 'BEGIN CHAPTER'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Cohesive Victory Epilogue / Grand Happy Ending / Defeat */}
        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#020617]/85 flex items-center justify-center p-5">
            <div
              className={`max-w-lg w-full bg-[#09090b] rounded-2xl p-6 text-center text-white space-y-3.5 shadow-2xl ${
                phase === 'won' && levelSpec.isGrandFinale
                  ? 'border-2 border-amber-400'
                  : 'border border-emerald-400/50'
              }`}
            >
              {phase === 'won' && levelSpec.isGrandFinale && (
                <div className="text-xs font-black tracking-widest uppercase text-amber-300">
                  {isAr ? '✦ النهاية السعيدة الخالدة · الملحمة الموحدة 100/100 ✦' : '✦ ETERNAL HAPPY ENDING · ALL 100 STORIES UNITED ✦'}
                </div>
              )}
              <h3
                className="text-2xl font-black"
                style={{ color: phase === 'won' ? (levelSpec.isGrandFinale ? '#fde047' : '#34d399') : '#fb7185' }}
              >
                {phase === 'won'
                  ? levelSpec.isGrandFinale
                    ? isAr ? 'فجر الإنسانية السعيد: عاد النور الواحد!' : 'DAWN OF ONE HUMANITY: HAPPY ENDING!'
                    : isAr ? `اكتمل الفصل ${levelSpec.level}/${totalLevels}!` : `CHAPTER ${levelSpec.level}/${totalLevels} RESTORED!`
                  : isAr ? 'سقطت في هايرول' : 'FALLEN IN HYRULE'}
              </h3>
              {phase === 'won' && (levelSpec.epilogueAr || levelSpec.epilogueEn) && (
                <p className="text-xs sm:text-sm leading-relaxed text-amber-100 bg-amber-950/45 border border-amber-400/35 rounded-xl px-4 py-2.5">
                  {isAr ? levelSpec.epilogueAr : levelSpec.epilogueEn}
                </p>
              )}
              {(levelSpec.storyMoralAr || levelSpec.storyMoralEn) && (
                <p className="text-xs leading-relaxed text-emerald-200 bg-emerald-950/50 border border-emerald-500/30 rounded-xl px-3 py-2">
                  {isAr ? `المغزى الخالد: ${levelSpec.storyMoralAr}` : `Timeless Moral: ${levelSpec.storyMoralEn}`}
                </p>
              )}
              {phase === 'won' && !levelSpec.isGrandFinale && (levelSpec.nextHookAr || levelSpec.nextHookEn) && (
                <div className="text-[11px] font-bold text-sky-300">
                  {isAr ? levelSpec.nextHookAr : levelSpec.nextHookEn}
                </div>
              )}
              <div className="font-code text-lg font-bold text-emerald-300">{hud.score} PTS · {hud.rupees} ◆</div>
              <div className="flex flex-wrap justify-center gap-2 pt-1">
                {phase === 'won' && onNextLevel && levelSpec.level < totalLevels && (
                  <button
                    type="button"
                    onMouseDown={preventButtonFocus}
                    onClick={onNextLevel}
                    className="px-5 py-2.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black cursor-pointer"
                  >
                    {isAr ? `انتقل إلى الفصل ${levelSpec.level + 1} ←` : `Continue to Chapter ${levelSpec.level + 1} →`}
                  </button>
                )}
                <button
                  type="button"
                  onMouseDown={preventButtonFocus}
                  onClick={() => {
                    keysRef.current.clear();
                    actionQueueRef.current = [];
                    setResetNonce((n) => n + 1);
                    setPhase('playing');
                    viewportRef.current?.focus();
                  }}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black cursor-pointer"
                >
                  {isAr ? 'إعادة' : 'Retry'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Zelda Signature Action & Holdable D-Pad Controls Dock */}
      <div className="px-3 py-2.5 bg-[#020617] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1 select-none" dir="ltr">
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              setVirtualKey('ArrowLeft', true);
            }}
            onPointerUp={() => setVirtualKey('ArrowLeft', false)}
            onPointerLeave={() => setVirtualKey('ArrowLeft', false)}
            onPointerCancel={() => setVirtualKey('ArrowLeft', false)}
            aria-label="Move Left"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-emerald-400 active:text-slate-950 text-white cursor-pointer touch-none"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              setVirtualKey('ArrowUp', true);
            }}
            onPointerUp={() => setVirtualKey('ArrowUp', false)}
            onPointerLeave={() => setVirtualKey('ArrowUp', false)}
            onPointerCancel={() => setVirtualKey('ArrowUp', false)}
            aria-label="Move Forward"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-emerald-400 active:text-slate-950 text-white cursor-pointer touch-none"
          >
            <ArrowUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              setVirtualKey('ArrowDown', true);
            }}
            onPointerUp={() => setVirtualKey('ArrowDown', false)}
            onPointerLeave={() => setVirtualKey('ArrowDown', false)}
            onPointerCancel={() => setVirtualKey('ArrowDown', false)}
            aria-label="Move Back"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-emerald-400 active:text-slate-950 text-white cursor-pointer touch-none"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              setVirtualKey('ArrowRight', true);
            }}
            onPointerUp={() => setVirtualKey('ArrowRight', false)}
            onPointerLeave={() => setVirtualKey('ArrowRight', false)}
            onPointerCancel={() => setVirtualKey('ArrowRight', false)}
            aria-label="Move Right"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-emerald-400 active:text-slate-950 text-white cursor-pointer touch-none"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('jump_or_glide')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-black cursor-pointer">
            <Wind className="w-3.5 h-3.5" /> {isAr ? 'قفز/مظلة (Space)' : 'Jump/Glide'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('sword')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-black cursor-pointer">
            <Sparkles className="w-3.5 h-3.5" /> {isAr ? 'سيف (J)' : 'Sword (J)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('spin')} className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer">
            {isAr ? 'دوران (K)' : 'Spin (K)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('arrow')} className="px-3 py-1.5 rounded-lg bg-white/10 text-white font-bold cursor-pointer">
            {isAr ? 'سهم (L)' : 'Bow (L)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('parry')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white font-bold cursor-pointer">
            <Shield className="w-3.5 h-3.5" /> {isAr ? 'درع/صد (F)' : 'Parry (F)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('bomb')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-500 text-white font-bold cursor-pointer">
            <Flame className="w-3.5 h-3.5" /> {isAr ? 'قنبلة (B)' : 'Bomb (B)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('lock')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 text-white font-bold cursor-pointer">
            <Crosshair className="w-3.5 h-3.5" /> Z-Lock (Q)
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => triggerAction('mount')}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-black cursor-pointer ${
              hud.ridingDeer
                ? 'bg-amber-400 text-slate-950'
                : hud.nearDeer
                  ? 'bg-amber-500/90 text-slate-950 animate-pulse'
                  : 'bg-white/10 text-amber-200'
            }`}
          >
            {isAr ? (hud.ridingDeer ? 'نزول (E/R)' : 'ركوب الغزال (E/R)') : hud.ridingDeer ? 'Dismount (E/R)' : 'Mount Stag (E/R)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('warp')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600 text-white font-bold cursor-pointer">
            <Zap className="w-3.5 h-3.5" /> {isAr ? 'انتقال (T)' : 'Warp (T)'}
          </button>
        </div>
      </div>
    </div>
  );
}
