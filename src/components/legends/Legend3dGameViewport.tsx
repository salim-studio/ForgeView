import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Droplets,
  Flame,
  Heart,
  KeyRound,
  Map,
  Mouse,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Timer,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { Language } from '../../types/forge';
import {
  BIOME_PALETTES,
  createSeededRng,
  type LegendGameId,
  type LegendLevelSpec,
} from '../../data/legendLevels';
import { sfx } from './legendAudio';
import {
  createAnimatedWaterMaterial,
  createBrickPbr,
  createCobblePbr,
  createGrassPbr,
  createLavaPbr,
  createSkyDome,
  createSoftParticleTex,
  createWoodPbr,
} from './legendPbrTextures';
import { buildHero3D, buildLeshenBoss3D, buildVampireBoss3D } from './legend3dModels';
import {
  animateMonster3D,
  buildChest3D,
  buildCheckpointShrine3D,
  buildCrackedBoulderPuzzle3D,
  buildMonster3D,
  buildPortalGate3D,
  buildPrisonerCage3D,
  buildPuzzleSeal3D,
  buildTrap3D,
  type MonsterKind,
  type TrapKind,
} from './legendMonstersTraps';
import {
  buildBarrelCrateCluster3D,
  buildCampfire3D,
  buildMossyRuinPillar3D,
  buildPathLantern3D,
  buildSoaringEagle3D,
  buildWaystoneSign3D,
  type Campfire3D,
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
  resolveCircleSeparation,
  resolveStaticColliders,
  sampleObstacleTopY,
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
  createEnemyHealthBar3D,
  createWetnessController,
  FloatingPopupPool,
  type EnemyHealthBar3D,
} from './legendCombatFx';

export type { LegendGameId };

interface Legend3dGameViewportProps {
  gameId: LegendGameId;
  language: Language;
  artStyle?: LegendArtStyle;
  levelSpec: LegendLevelSpec;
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
}

interface MonsterEnt {
  mesh: THREE.Group;
  kind: MonsterKind;
  elite: boolean;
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
  lethal: boolean;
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

interface ChestEnt {
  root: THREE.Group;
  lid: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  opened: boolean;
}

interface CheckpointEnt {
  root: THREE.Group;
  flame: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  lit: boolean;
}

interface MovingPlatEnt {
  mesh: THREE.Mesh;
  baseX: number;
  baseY: number;
  baseZ: number;
  ampX: number;
  ampY: number;
  speed: number;
  phase: number;
  w: number;
  d: number;
  x: number;
  y: number;
  z: number;
  prevX: number;
  prevY: number;
}

interface RadarBlip {
  x: number; // normalized -1..1 (open) or 0..1 (side)
  y: number; // normalized -1..1 (open)
  kind: 'seal' | 'monster' | 'boss' | 'chest' | 'checkpoint' | 'portal' | 'prisoner';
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

export function Legend3dGameViewport({
  gameId,
  language,
  artStyle = 'anime',
  levelSpec,
  onLevelComplete,
  onNextLevel,
  onOpenLevelSelect,
}: Legend3dGameViewportProps) {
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
  const titleLabelRef = useRef(isAr ? levelSpec.titleAr : levelSpec.titleEn);
  titleLabelRef.current = isAr ? levelSpec.titleAr : levelSpec.titleEn;

  const impactTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const lightningTimerRef = useRef<number | null>(null);

  const styleHandlesRef = useRef<{
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    sun: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
  } | null>(null);

  const [muted, setMuted] = useState(false);
  const [phase, setPhase] = useState<'title' | 'playing' | 'won' | 'lost'>('title');
  const [banner, setBanner] = useState<string | null>(null);
  const [impactFlash, setImpactFlash] = useState(false);
  const [lightningFlash, setLightningFlash] = useState(false);
  const [showRiddle, setShowRiddle] = useState(true);
  const [freeLook, setFreeLook] = useState(false);
  const freeLookRef = useRef(false);
  freeLookRef.current = freeLook;
  const camOrbitRef = useRef({ yaw: 0, pitch: 0.46, dist: 16.5 });
  const dragStateRef = useRef({ active: false, lastX: 0, lastY: 0 });
  const [resetNonce, setResetNonce] = useState(0);

  const [hud, setHud] = useState({
    score: 0,
    hp: 100,
    maxHp: 100,
    bossHp: 0,
    bossMax: 0,
    bossVisible: false,
    puzzlesDone: 0,
    puzzlesReq: levelSpec.puzzleGoal.required,
    chestsOpened: 0,
    chestsTotal: levelSpec.chestCount,
    prisonersFreed: 0,
    prisonersTotal: 4,
    monstersSlain: 0,
    combo: 0,
    meter: 40,
    timeLeft: levelSpec.timeLimit,
    progressPct: 0,
    distToGoal: 0,
    compassDeg: 0,
    portalUnlocked: false,
    blips: [] as RadarBlip[],
    heroNormX: 0,
    quenActive: false,
    inWater: false,
    wetness: 0,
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
    flashBanner(titleLabelRef.current, 1400);
    viewportRef.current?.focus();
  }, [flashBanner]);

  // Re-apply art style live without recreating WebGL context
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
  }, [gameId, levelSpec.id]);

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
          if (curPhase === 'won' && onNextLevelRef.current && levelNumRef.current < 50) {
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
        if (code === 'Space') actionQueueRef.current.push('primary');
        if (code === 'KeyJ') actionQueueRef.current.push('attack');
        if (code === 'KeyK') actionQueueRef.current.push('alt');
        if (code === 'KeyI') actionQueueRef.current.push('upper');
        if (code === 'KeyL') actionQueueRef.current.push('special');
        if (code === 'KeyU') actionQueueRef.current.push('super');
        if (code === 'KeyH') actionQueueRef.current.push('heal');
        if (code === 'KeyE') actionQueueRef.current.push('interact');
        if (code === 'KeyT') actionQueueRef.current.push('warp');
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
    const rng = createSeededRng(levelSpec.seed + resetNonce * 31);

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
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.28;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 290);

    // Animated Sky dome + Post-processing pipeline (GPU-gated)
    const sky = createSkyDome(pal.skyTop, pal.skyMid, pal.skyBot, pal.sunHex);
    scene.add(sky);

    const composer = !isSoftwareGl ? new EffectComposer(renderer) : null;
    let bloomPass: UnrealBloomPass | null = null;
    if (composer) {
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.11, 0.22, 1.45);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const hemi = new THREE.HemisphereLight(pal.ambientHex, '#1e293b', 0.52);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(pal.sunHex, 1.32);
    sun.position.set(16, 28, 18);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    scene.add(sun.target);

    const rim = new THREE.DirectionalLight(pal.accentHex, 0.3);
    rim.position.set(-16, 12, -16);
    scene.add(rim);

    const fxLight = new THREE.PointLight(pal.accentHex, 0, 18);
    scene.add(fxLight);

    // Shared FX pools (cached materials + crisp 3D popups)
    const fxPool = new FloatingPopupPool(scene);
    const bursts: Burst3D[] = [];
    const shockRings: ShockRing3D[] = [];
    const projectiles: Proj3D[] = [];
    const burstGeo = new THREE.OctahedronGeometry(0.18, 0);
    const ringGeo = new THREE.RingGeometry(0.45, 0.72, 24);

    const triggerImpact = () => {
      setImpactFlash(true);
      if (impactTimerRef.current !== null) window.clearTimeout(impactTimerRef.current);
      impactTimerRef.current = window.setTimeout(() => {
        setImpactFlash(false);
        impactTimerRef.current = null;
      }, 170);
    };

    const spawnBurst = (x: number, y: number, z: number, colorHex: string, count = 14) => {
      fxLight.position.set(x, y + 0.6, z);
      fxLight.color.set(colorHex);
      fxLight.intensity = 5.5;
      const mat = fxPool.getBurstMaterial(colorHex);
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(burstGeo, mat);
        m.position.set(x, y, z);
        m.userData.skipOutline = true;
        scene.add(m);
        bursts.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 11,
          vy: 2.5 + Math.random() * 7.5,
          vz: (Math.random() - 0.5) * 11,
          life: 0.45 + Math.random() * 0.35,
        });
      }
    };

    const spawnShockwave = (x: number, y: number, z: number, colorHex: string, maxScale = 7) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const m = new THREE.Mesh(ringGeo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y + 0.12, z);
      m.userData.skipOutline = true;
      scene.add(m);
      shockRings.push({ mesh: m, age: 0, maxAge: 0.55, maxScale });
    };

    // Dynamic 3D Weather System (550 particles moving around player)
    const weatherCount = 520;
    const wPos = new Float32Array(weatherCount * 3);
    for (let i = 0; i < weatherCount; i++) {
      wPos[i * 3] = (Math.random() - 0.5) * 58;
      wPos[i * 3 + 1] = Math.random() * 20;
      wPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
    const wColorMap: Record<typeof levelSpec.weather, string> = {
      clear: '#fef08a',
      rain: '#7dd3fc',
      snow: '#f8fafc',
      embers: '#fb923c',
      ash: '#d6d3d1',
      fireflies: '#bef264',
      storm: '#93c5fd',
      sakura: '#fda4af',
    };
    const wMat = new THREE.PointsMaterial({
      color: wColorMap[levelSpec.weather],
      map: createSoftParticleTex(),
      size: levelSpec.weather === 'rain' ? 0.34 : levelSpec.weather === 'snow' ? 0.46 : 0.48,
      transparent: true,
      opacity: levelSpec.weather === 'clear' ? 0.65 : 0.9,
      alphaTest: 0.02,
      depthWrite: false,
    });
    const weatherPts = new THREE.Points(wGeo, wMat);
    weatherPts.frustumCulled = false;
    scene.add(weatherPts);

    // ============ BUILD MASSIVE 100x PROCEDURAL WORLD ============
    const isOpen = levelSpec.isOpenWorld;
    const worldLen = levelSpec.worldLength;
    const halfOpen = worldLen * 0.5;

    // Ground PBR texture by biome
    const groundMat = (() => {
      if (levelSpec.biome === 'volcano' || levelSpec.biome === 'obsidian') {
        const lava = createLavaPbr(isOpen ? 18 : 42, isOpen ? 18 : 2);
        return new THREE.MeshStandardMaterial({
          map: lava.map,
          bumpMap: lava.bumpMap,
          bumpScale: 0.22,
          color: '#3f3f46',
          emissive: '#7c2d12',
          emissiveIntensity: 0.35,
          roughness: 0.55,
          metalness: 0.25,
        });
      }
      if (levelSpec.biome === 'sunlit' || levelSpec.biome === 'emerald' || levelSpec.biome === 'swamp') {
        const g = createGrassPbr(isOpen ? 36 : 90, isOpen ? 36 : 3);
        return new THREE.MeshStandardMaterial({
          map: g.map,
          bumpMap: g.bumpMap,
          bumpScale: 0.2,
          color: levelSpec.biome === 'swamp' ? '#657a3c' : '#ffffff',
          roughness: 0.88,
        });
      }
      if (levelSpec.biome === 'autumn' || levelSpec.biome === 'desert') {
        const w = createWoodPbr(isOpen ? 26 : 70, isOpen ? 26 : 3);
        return new THREE.MeshStandardMaterial({
          map: w.map,
          bumpMap: w.bumpMap,
          bumpScale: 0.16,
          color: pal.groundHex,
          roughness: 0.82,
        });
      }
      const c = createCobblePbr(isOpen ? 32 : 84, isOpen ? 32 : 3);
      return new THREE.MeshStandardMaterial({
        map: c.map,
        bumpMap: c.bumpMap,
        bumpScale: 0.24,
        color: pal.groundHex,
        roughness: 0.52,
        metalness: 0.22,
      });
    })();

    const accentStoneMat = new THREE.MeshStandardMaterial({
      map: createBrickPbr(pal.groundHex, '#1e293b', 1, 1).map,
      color: pal.groundHex,
      roughness: 0.65,
      metalness: 0.2,
    });

    // Open-world solid colliders (watchtowers) & bridge decks
    const solidCircles: CircleCollider[] = [];
    const solidBoxes: BoxCollider[] = [];
    const openBridges: Array<{ x: number; z: number; halfW: number; halfD: number; topY: number }> = [];
    let animatedRiverMat: THREE.MeshPhysicalMaterial | null = null;
    const treeAssets = createRealisticTreeAssets();
    const campfires: Campfire3D[] = [];
    const eagles: Array<{ ent: SoaringEagle3D; cx: number; cz: number; radius: number; y: number; speed: number; phase: number }> = [];

    if (isOpen) {
      // Sprawling 100x Open World Terrain + outer rim skirt
      const mainFloor = new THREE.Mesh(
        new THREE.BoxGeometry(worldLen + 70, 2.0, worldLen + 70),
        groundMat
      );
      mainFloor.position.set(0, -1.0, 0);
      mainFloor.receiveShadow = true;
      scene.add(mainFloor);

      // Decorative shimmering river or molten fissure running across the map
      animatedRiverMat = createAnimatedWaterMaterial(
        levelSpec.biome === 'volcano' ? '#ea580c' : levelSpec.biome === 'cyber' ? '#06b6d4' : '#0ea5e9',
        levelSpec.biome === 'volcano' ? '#dc2626' : levelSpec.biome === 'cyber' ? '#0284c7' : '#0369a1',
        levelSpec.biome === 'volcano' ? 1.0 : levelSpec.biome === 'cyber' ? 0.55 : 0.25,
        0.9
      );
      const river = new THREE.Mesh(new THREE.PlaneGeometry(worldLen + 60, 6.2, 48, 4), animatedRiverMat);
      river.rotation.x = -Math.PI / 2;
      river.position.set(0, 0.04, 0);
      river.userData.skipOutline = true;
      river.userData.preserveShader = true;
      scene.add(river);

      // Wide stone bridges crossing the river at 3 points (with exact walkable topY = 0.25!)
      for (const bx of [-halfOpen * 0.45, 0, halfOpen * 0.45]) {
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.4, 8.6), accentStoneMat);
        bridge.position.set(bx, 0.05, 0);
        bridge.receiveShadow = true;
        scene.add(bridge);
        openBridges.push({ x: bx, z: 0, halfW: 4.75, halfD: 4.3, topY: 0.25 });
      }

      // Sculpted Multi-Species Realistic InstancedMesh Forest (360 composite trees: Pines, Oaks, Sakura/Maple)
      const treeCount = 360;
      const pineMax = 140;
      const oakMax = 130;
      const sakuraMax = treeCount - pineMax - oakMax;
      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();

      const leafBaseHex =
        levelSpec.biome === 'autumn'
          ? 0xc2410c
          : levelSpec.biome === 'glacier'
            ? 0xe0f2fe
            : levelSpec.biome === 'volcano' || levelSpec.biome === 'obsidian'
              ? 0x3f3f46
              : levelSpec.biome === 'cyber'
                ? 0x4338ca
                : levelSpec.biome === 'bloodmoon'
                  ? 0x6b21a8
                  : levelSpec.biome === 'desert'
                    ? 0x65a30d
                    : 0x15803d;

      const pineTrunkInst = new THREE.InstancedMesh(treeAssets.pineTrunkGeo, treeAssets.barkMat, pineMax);
      const pineCanopyInst = new THREE.InstancedMesh(treeAssets.pineCanopyGeo, treeAssets.pineMat, pineMax);
      const pineSprigInst = new THREE.InstancedMesh(treeAssets.pineSprigGeo, treeAssets.pineCardMat, pineMax);
      const oakTrunkInst = new THREE.InstancedMesh(treeAssets.oakTrunkGeo, treeAssets.barkMat, oakMax);
      const oakCanopyInst = new THREE.InstancedMesh(treeAssets.oakCanopyGeo, treeAssets.leafMat, oakMax);
      const oakSprigInst = new THREE.InstancedMesh(treeAssets.oakSprigGeo, treeAssets.leafCardMat, oakMax);
      const sakuraTrunkInst = new THREE.InstancedMesh(treeAssets.sakuraTrunkGeo, treeAssets.barkMat, sakuraMax);
      const sakuraCanopyInst = new THREE.InstancedMesh(treeAssets.sakuraCanopyGeo, treeAssets.leafMat, sakuraMax);
      const sakuraSprigInst = new THREE.InstancedMesh(treeAssets.sakuraSprigGeo, treeAssets.leafCardMat, sakuraMax);

      const allOpenTreeInsts = [
        pineTrunkInst,
        pineCanopyInst,
        pineSprigInst,
        oakTrunkInst,
        oakCanopyInst,
        oakSprigInst,
        sakuraTrunkInst,
        sakuraCanopyInst,
        sakuraSprigInst,
      ];
      for (const inst of allOpenTreeInsts) {
        inst.frustumCulled = false;
        inst.castShadow = false;
        inst.receiveShadow = true;
      }

      let pI = 0;
      let oI = 0;
      let sI = 0;
      for (let i = 0; i < treeCount; i++) {
        const tx = (rng() - 0.5) * (worldLen + 36);
        const tz = (rng() - 0.5) * (worldLen + 36);
        if (Math.abs(tz) < 8.5 || Math.hypot(tx, tz - 12) < 9 || Math.hypot(tx, tz + halfOpen * 0.72) < 12) {
          continue;
        }
        const s = 0.75 + rng() * 1.15;
        const rotY = rng() * Math.PI * 2;
        dummy.position.set(tx, -0.08, tz);
        dummy.scale.set(s, s * (0.94 + rng() * 0.14), s);
        dummy.rotation.set(0, rotY, 0);
        dummy.updateMatrix();

        if (sI < sakuraMax && (i % 5 === 1 || levelSpec.weather === 'sakura')) {
          sakuraTrunkInst.setMatrixAt(sI, dummy.matrix);
          sakuraCanopyInst.setMatrixAt(sI, dummy.matrix);
          sakuraSprigInst.setMatrixAt(sI, dummy.matrix);
          tint.setHex(levelSpec.biome === 'autumn' ? 0xea580c : levelSpec.biome === 'cyber' ? 0xec4899 : 0xf472b6);
          tint.offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.08);
          sakuraCanopyInst.setColorAt(sI, tint);
          sakuraSprigInst.setColorAt(sI, tint);
          sI += 1;
        } else if (oI < oakMax && i % 2 === 0) {
          oakTrunkInst.setMatrixAt(oI, dummy.matrix);
          oakCanopyInst.setMatrixAt(oI, dummy.matrix);
          oakSprigInst.setMatrixAt(oI, dummy.matrix);
          tint.setHex(leafBaseHex);
          tint.offsetHSL((rng() - 0.5) * 0.05, 0, (rng() - 0.5) * 0.12);
          oakCanopyInst.setColorAt(oI, tint);
          oakSprigInst.setColorAt(oI, tint);
          oI += 1;
        } else if (pI < pineMax) {
          pineTrunkInst.setMatrixAt(pI, dummy.matrix);
          pineCanopyInst.setMatrixAt(pI, dummy.matrix);
          pineSprigInst.setMatrixAt(pI, dummy.matrix);
          tint.setHex(leafBaseHex);
          tint.offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.1);
          pineCanopyInst.setColorAt(pI, tint);
          pineSprigInst.setColorAt(pI, tint);
          pI += 1;
        } else if (oI < oakMax) {
          oakTrunkInst.setMatrixAt(oI, dummy.matrix);
          oakCanopyInst.setMatrixAt(oI, dummy.matrix);
          oakSprigInst.setMatrixAt(oI, dummy.matrix);
          tint.setHex(leafBaseHex);
          oakCanopyInst.setColorAt(oI, tint);
          oakSprigInst.setColorAt(oI, tint);
          oI += 1;
        } else if (sI < sakuraMax) {
          sakuraTrunkInst.setMatrixAt(sI, dummy.matrix);
          sakuraCanopyInst.setMatrixAt(sI, dummy.matrix);
          sakuraSprigInst.setMatrixAt(sI, dummy.matrix);
          tint.setHex(0xf472b6);
          sakuraCanopyInst.setColorAt(sI, tint);
          sakuraSprigInst.setColorAt(sI, tint);
          sI += 1;
        }
        solidCircles.push({ x: tx, z: tz, r: 0.48 * s, minY: -1, maxY: 4.5 * s });
      }
      pineTrunkInst.count = pI;
      pineCanopyInst.count = pI;
      pineSprigInst.count = pI;
      oakTrunkInst.count = oI;
      oakCanopyInst.count = oI;
      oakSprigInst.count = oI;
      sakuraTrunkInst.count = sI;
      sakuraCanopyInst.count = sI;
      sakuraSprigInst.count = sI;
      for (const inst of allOpenTreeInsts) {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      }
      scene.add(...allOpenTreeInsts);

      // RDR2 Golden Quaking Aspen / Silver Birch groves
      const birchMax = 64;
      const birchTrunkInst = new THREE.InstancedMesh(treeAssets.birchTrunkGeo, treeAssets.birchBarkMat, birchMax);
      const birchCanopyInst = new THREE.InstancedMesh(treeAssets.birchCanopyGeo, treeAssets.leafMat, birchMax);
      const birchSprigInst = new THREE.InstancedMesh(treeAssets.birchSprigGeo, treeAssets.leafCardMat, birchMax);
      [birchTrunkInst, birchCanopyInst, birchSprigInst].forEach((inst) => {
        inst.frustumCulled = false;
        inst.receiveShadow = true;
      });
      const birchCols = [0xd9a12e, 0xe6b63b, 0xc78028, 0xb5a63a];
      let birchIdx = 0;
      for (let i = 0; i < birchMax; i++) {
        const bx = (rng() - 0.5) * (worldLen + 24);
        const bz = (rng() - 0.5) * (worldLen + 24);
        if (Math.abs(bz) < 8.5 || Math.hypot(bx, bz - 12) < 10) continue;
        const bs = 0.85 + rng() * 0.6;
        dummy.position.set(bx, -0.1, bz);
        dummy.scale.set(bs, bs * (0.95 + rng() * 0.2), bs);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.updateMatrix();
        birchTrunkInst.setMatrixAt(birchIdx, dummy.matrix);
        birchCanopyInst.setMatrixAt(birchIdx, dummy.matrix);
        birchSprigInst.setMatrixAt(birchIdx, dummy.matrix);
        tint.setHex(levelSpec.biome === 'glacier' ? 0xbae6fd : levelSpec.biome === 'cyber' ? 0x38bdf8 : birchCols[i % birchCols.length]);
        birchCanopyInst.setColorAt(birchIdx, tint);
        birchSprigInst.setColorAt(birchIdx, tint);
        solidCircles.push({ x: bx, z: bz, r: 0.36 * bs, minY: -1, maxY: 5.0 * bs });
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

      // InstancedMesh Wind-Swayed Grass Tufts, Wildflowers, Fern Shrubs, Fallen Logs & Mesa Outcrops
      const grassTuftCount = 380;
      const grassTuftInst = new THREE.InstancedMesh(treeAssets.grassTuftGeo, treeAssets.grassSwayMat, grassTuftCount);
      grassTuftInst.frustumCulled = false;
      for (let i = 0; i < grassTuftCount; i++) {
        const gx = (rng() - 0.5) * (worldLen + 14);
        const gz = (rng() - 0.5) * (worldLen + 14);
        dummy.position.set(gx, -0.04, Math.abs(gz) < 4.5 ? gz + 8 : gz);
        dummy.scale.set(0.8 + rng() * 0.75, 0.75 + rng() * 0.85, 0.8 + rng() * 0.75);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.updateMatrix();
        grassTuftInst.setMatrixAt(i, dummy.matrix);
        tint.setHex(leafBaseHex);
        tint.offsetHSL((rng() - 0.5) * 0.04, 0, 0.08 + (rng() - 0.5) * 0.12);
        grassTuftInst.setColorAt(i, tint);
      }
      grassTuftInst.instanceMatrix.needsUpdate = true;
      if (grassTuftInst.instanceColor) grassTuftInst.instanceColor.needsUpdate = true;

      const flowerCount = 240;
      const flowerInst = new THREE.InstancedMesh(treeAssets.flowerGeo, treeAssets.flowerSwayMat, flowerCount);
      flowerInst.frustumCulled = false;
      const fCols = [0xf5c542, 0xfb7185, 0x60a5fa, 0xfef08a, 0xc084fc];
      for (let i = 0; i < flowerCount; i++) {
        const fx = (rng() - 0.5) * (worldLen + 10);
        const fz = (rng() - 0.5) * (worldLen + 10);
        dummy.position.set(fx, -0.02, Math.abs(fz) < 4.5 ? fz + 8 : fz);
        dummy.scale.setScalar(0.95 + rng() * 0.55);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.updateMatrix();
        flowerInst.setMatrixAt(i, dummy.matrix);
        tint.setHex(fCols[i % fCols.length]);
        flowerInst.setColorAt(i, tint);
      }
      flowerInst.instanceMatrix.needsUpdate = true;
      if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;

      const shrubCount = 140;
      const shrubInst = new THREE.InstancedMesh(treeAssets.shrubGeo, treeAssets.shrubCardMat, shrubCount);
      shrubInst.frustumCulled = false;
      shrubInst.receiveShadow = true;
      let shrubIdx = 0;
      for (let i = 0; i < shrubCount; i++) {
        const sx = (rng() - 0.5) * (worldLen + 18);
        const sz = (rng() - 0.5) * (worldLen + 18);
        if (Math.abs(sz) < 5.5) continue;
        const ss = 0.78 + rng() * 0.75;
        dummy.position.set(sx, -0.06, sz);
        dummy.scale.set(ss, ss * (0.85 + rng() * 0.35), ss);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.updateMatrix();
        shrubInst.setMatrixAt(shrubIdx, dummy.matrix);
        tint.setHex(leafBaseHex);
        tint.offsetHSL((rng() - 0.5) * 0.04, 0, -0.02 + rng() * 0.1);
        shrubInst.setColorAt(shrubIdx, tint);
        shrubIdx += 1;
      }
      shrubInst.count = shrubIdx;
      shrubInst.instanceMatrix.needsUpdate = true;
      if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;

      const logCount = 30;
      const logInst = new THREE.InstancedMesh(treeAssets.fallenLogGeo, treeAssets.barkMat, logCount);
      logInst.frustumCulled = false;
      logInst.receiveShadow = true;
      let logIdx = 0;
      for (let i = 0; i < logCount; i++) {
        const lx = (rng() - 0.5) * (worldLen + 12);
        const lz = (rng() - 0.5) * (worldLen + 12);
        if (Math.abs(lz) < 8 || Math.hypot(lx, lz - 12) < 11) continue;
        const ls = 0.75 + rng() * 0.6;
        const lRot = rng() * Math.PI * 2;
        dummy.position.set(lx, -0.04, lz);
        dummy.scale.set(ls, ls, ls);
        dummy.rotation.set(0, lRot, 0);
        dummy.updateMatrix();
        logInst.setMatrixAt(logIdx, dummy.matrix);
        tint.setHex(0x8e7c6a);
        logInst.setColorAt(logIdx, tint);
        logIdx += 1;
        solidBoxes.push({
          x: lx,
          z: lz,
          halfW: 1.55 * ls,
          halfD: 0.42 * ls,
          minY: -1,
          maxY: 0.78 * ls,
          rotY: lRot,
          walkable: true,
        });
      }
      logInst.count = logIdx;
      logInst.instanceMatrix.needsUpdate = true;
      if (logInst.instanceColor) logInst.instanceColor.needsUpdate = true;

      const mesaCount = 22;
      const mesaInst = new THREE.InstancedMesh(treeAssets.mesaOutcropGeo, treeAssets.rockMat, mesaCount);
      mesaInst.frustumCulled = false;
      mesaInst.receiveShadow = true;
      let mesaIdx = 0;
      for (let i = 0; i < mesaCount; i++) {
        const mx = (rng() - 0.5) * (worldLen + 36);
        const mz = (rng() - 0.5) * (worldLen + 36);
        if (Math.abs(mz) < 16 || Math.hypot(mx, mz - 12) < 20) continue;
        const ms = 1.2 + rng() * 1.4;
        const msy = ms * (0.9 + rng() * 0.7);
        dummy.position.set(mx, -0.3, mz);
        dummy.scale.set(ms, msy, ms);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.updateMatrix();
        mesaInst.setMatrixAt(mesaIdx, dummy.matrix);
        tint.setHex(levelSpec.biome === 'volcano' ? 0x6b5b52 : 0xa38f7d);
        mesaInst.setColorAt(mesaIdx, tint);
        mesaIdx += 1;
        solidCircles.push({ x: mx, z: mz, r: 2.3 * ms, minY: -1, maxY: -0.3 + 3.52 * msy, walkable: true });
      }
      mesaInst.count = mesaIdx;
      mesaInst.instanceMatrix.needsUpdate = true;
      if (mesaInst.instanceColor) mesaInst.instanceColor.needsUpdate = true;

      scene.add(grassTuftInst, flowerInst, shrubInst, logInst, mesaInst);

      // Frontier campfires near central crossings & soaring eagles overhead
      for (const [cfx, cfz] of [
        [-9, 8],
        [10, 8],
        [-halfOpen * 0.4, -10],
        [halfOpen * 0.4, -10],
      ] as Array<[number, number]>) {
        const cf = buildCampfire3D();
        cf.root.position.set(cfx, 0, cfz);
        scene.add(cf.root);
        campfires.push(cf);
        solidCircles.push({ x: cfx, z: cfz, r: 1.05, minY: -1, maxY: 0.95, walkable: true });
      }
      for (let i = 0; i < 4; i++) {
        const ent = buildSoaringEagle3D();
        ent.root.scale.setScalar(1.2 + (i % 2) * 0.35);
        scene.add(ent.root);
        eagles.push({
          ent,
          cx: (i % 2 === 0 ? -1 : 1) * (20 + i * 12),
          cz: (i - 1.5) * 22,
          radius: 26 + i * 8,
          y: 24 + (i % 3) * 8,
          speed: 0.24 + (i % 3) * 0.05,
          phase: (i / 4) * Math.PI * 2,
        });
      }

      // InstancedMesh Sculpted Granite Boulder Clusters (180 props)
      const rockCount = 180;
      const rockACount = 90;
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
      let rAI = 0;
      let rBI = 0;
      for (let i = 0; i < rockCount; i++) {
        const rx = (rng() - 0.5) * (worldLen + 20);
        const rz = (rng() - 0.5) * (worldLen + 20);
        if (Math.abs(rz) < 6.5) continue;
        const s = 0.65 + rng() * 1.35;
        const sy = s * (0.85 + rng() * 0.35);
        dummy.position.set(rx, -0.1, rz);
        dummy.scale.set(s, sy, s * (0.9 + rng() * 0.25));
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.updateMatrix();
        tint.setHex(stoneTints[i % stoneTints.length]);
        tint.offsetHSL(0, 0, (rng() - 0.5) * 0.08);
        if (i % 2 === 0 && rAI < rockACount) {
          rockInstA.setMatrixAt(rAI, dummy.matrix);
          rockInstA.setColorAt(rAI, tint);
          rAI += 1;
        } else if (rBI < rockBCount) {
          rockInstB.setMatrixAt(rBI, dummy.matrix);
          rockInstB.setColorAt(rBI, tint);
          rBI += 1;
        }
        if (Math.hypot(rx, rz - 16) > 4.5) {
          solidCircles.push({ x: rx, z: rz, r: 0.72 * s, minY: -1, maxY: 0.85 * sy, walkable: true });
        }
      }
      rockInstA.count = rAI;
      rockInstB.count = rBI;
      rockInstA.instanceMatrix.needsUpdate = true;
      rockInstB.instanceMatrix.needsUpdate = true;
      if (rockInstA.instanceColor) rockInstA.instanceColor.needsUpdate = true;
      if (rockInstB.instanceColor) rockInstB.instanceColor.needsUpdate = true;
      scene.add(rockInstA, rockInstB);

      // Roadside Lanterns & Trail Signposts marking bridges & world center
      for (const [lx, lz] of [
        [-6, 12],
        [6, 12],
        [-6.5, -5],
        [6.5, -5],
        [-halfOpen * 0.45 - 5.5, -5],
        [halfOpen * 0.45 + 5.5, -5],
      ]) {
        const lp = buildPathLantern3D(pal.accentHex);
        lp.position.set(lx, 0, lz);
        lp.rotation.y = lx < 0 ? 0 : Math.PI;
        scene.add(lp);
        solidCircles.push({ x: lx, z: lz, r: 0.42, minY: -1, maxY: 3.4 });
      }
      const sign = buildWaystoneSign3D();
      sign.position.set(4.5, 0, 14);
      scene.add(sign);
      solidCircles.push({ x: 4.5, z: 14, r: 0.45, minY: -1, maxY: 2.3, walkable: true });

      // Barrel/Crate Supplies & Weathered Mossy Ruin Pillars across the open realm
      for (let i = 0; i < 6; i++) {
        const bx = i < 2 ? (i === 0 ? -9 : 9) : (rng() - 0.5) * (worldLen - 30);
        const bz = i < 2 ? 15 : (rng() - 0.5) * (worldLen - 30);
        if (Math.abs(bz) < 7) continue;
        const bc = buildBarrelCrateCluster3D();
        bc.position.set(bx, 0, bz);
        bc.rotation.y = rng() * Math.PI * 2;
        scene.add(bc);
        solidCircles.push({ x: bx, z: bz, r: 0.95, minY: -1, maxY: 1.3, walkable: true });
      }
      for (let i = 0; i < 6; i++) {
        const rx = (rng() - 0.5) * (worldLen - 36);
        const rz = (rng() - 0.5) * (worldLen - 36);
        if (Math.abs(rz) < 8 || Math.hypot(rx, rz - 16) < 12) continue;
        const pillar = buildMossyRuinPillar3D();
        pillar.position.set(rx, 0, rz);
        pillar.rotation.y = rng() * Math.PI * 2;
        scene.add(pillar);
        solidCircles.push({ x: rx, z: rz, r: 1.05, minY: -1, maxY: 6.0 });
      }

      // Ancient Watchtowers marking world quarters
      const towerMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72, metalness: 0.25 });
      for (const [qx, qz] of [
        [-halfOpen * 0.55, -halfOpen * 0.55],
        [halfOpen * 0.55, -halfOpen * 0.55],
        [-halfOpen * 0.55, halfOpen * 0.55],
        [halfOpen * 0.55, halfOpen * 0.55],
      ]) {
        const tw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 18, 8), towerMat);
        tw.position.set(qx, 9, qz);
        tw.castShadow = true;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(3.8, 5.2, 8), new THREE.MeshStandardMaterial({ color: pal.accentHex, roughness: 0.4 }));
        cap.position.set(qx, 20.4, qz);
        scene.add(tw, cap);
        solidCircles.push({ x: qx, z: qz, r: 3.65, minY: -1, maxY: 20 });
      }
    } else {
      // Side-Scrolling Massive 100x Gauntlet (420m–1,280m long!)
      const mainFloor = new THREE.Mesh(
        new THREE.BoxGeometry(worldLen + 80, 3.2, 10.5),
        groundMat
      );
      mainFloor.position.set(worldLen * 0.5, -1.6, 0);
      mainFloor.receiveShadow = true;
      scene.add(mainFloor);

      // Rich parallax multi-species distant ridge, pines & broadleaf oaks (InstancedMesh: 300 pieces)
      const bgCount = 300;
      const pineBgCount = 170;
      const oakBgCount = bgCount - pineBgCount;
      const bgTint = new THREE.Color();
      const bgBaseHex =
        gameId === 'keep'
          ? 0x1e1b4b
          : levelSpec.biome === 'volcano'
            ? 0x292524
            : levelSpec.biome === 'cyber'
              ? 0x312e81
              : levelSpec.biome === 'autumn'
                ? 0xc2410c
                : 0x15803d;

      const bgPineTrunkInst = new THREE.InstancedMesh(treeAssets.pineTrunkGeo, treeAssets.barkMat, pineBgCount);
      const bgPineInst = new THREE.InstancedMesh(
        gameId === 'keep' || gameId === 'fighter'
          ? new THREE.CylinderGeometry(1.1, 2.2, 16, 6)
          : treeAssets.pineCanopyGeo,
        gameId === 'keep' || gameId === 'fighter'
          ? new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.86 })
          : treeAssets.pineMat,
        pineBgCount
      );
      const bgPineSprigInst = new THREE.InstancedMesh(treeAssets.pineSprigGeo, treeAssets.pineCardMat, pineBgCount);
      const bgOakTrunkInst = new THREE.InstancedMesh(treeAssets.oakTrunkGeo, treeAssets.barkMat, oakBgCount);
      const bgOakInst = new THREE.InstancedMesh(treeAssets.oakCanopyGeo, treeAssets.leafMat, oakBgCount);
      const bgOakSprigInst = new THREE.InstancedMesh(treeAssets.oakSprigGeo, treeAssets.leafCardMat, oakBgCount);
      for (const inst of [bgPineTrunkInst, bgPineInst, bgPineSprigInst, bgOakTrunkInst, bgOakInst, bgOakSprigInst]) {
        inst.frustumCulled = false;
        inst.castShadow = false;
        inst.receiveShadow = true;
      }
      const dummy = new THREE.Object3D();
      let bpI = 0;
      let boI = 0;
      for (let i = 0; i < bgCount; i++) {
        const bx = -20 + (i / bgCount) * (worldLen + 80);
        const bz = -11 - rng() * 24;
        const s = 0.85 + rng() * 1.45;
        dummy.position.set(bx, -1, bz);
        dummy.scale.set(s, s * (0.95 + rng() * 0.2), s);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.updateMatrix();

        if (boI < oakBgCount && i % 3 === 1 && gameId !== 'keep') {
          bgOakTrunkInst.setMatrixAt(boI, dummy.matrix);
          bgOakInst.setMatrixAt(boI, dummy.matrix);
          bgOakSprigInst.setMatrixAt(boI, dummy.matrix);
          bgTint.setHex(levelSpec.weather === 'sakura' ? 0xf472b6 : bgBaseHex);
          bgTint.offsetHSL((rng() - 0.5) * 0.05, 0, (rng() - 0.5) * 0.12);
          bgOakInst.setColorAt(boI, bgTint);
          bgOakSprigInst.setColorAt(boI, bgTint);
          boI += 1;
        } else if (bpI < pineBgCount) {
          bgTint.setHex(bgBaseHex);
          bgTint.offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.1);
          if (gameId === 'keep' || gameId === 'fighter') {
            dummy.position.set(bx, 5.5 * s - 2, bz);
            dummy.scale.set(s, s * (0.9 + rng() * 0.8), s);
            dummy.updateMatrix();
            bgPineInst.setMatrixAt(bpI, dummy.matrix);
          } else {
            bgPineTrunkInst.setMatrixAt(bpI, dummy.matrix);
            bgPineInst.setMatrixAt(bpI, dummy.matrix);
            bgPineSprigInst.setMatrixAt(bpI, dummy.matrix);
            bgPineSprigInst.setColorAt(bpI, bgTint);
          }
          bgPineInst.setColorAt(bpI, bgTint);
          bpI += 1;
        }
      }
      bgPineTrunkInst.count = gameId === 'keep' || gameId === 'fighter' ? 0 : bpI;
      bgPineInst.count = bpI;
      bgPineSprigInst.count = gameId === 'keep' || gameId === 'fighter' ? 0 : bpI;
      bgOakTrunkInst.count = boI;
      bgOakInst.count = boI;
      bgOakSprigInst.count = boI;
      for (const inst of [bgPineTrunkInst, bgPineInst, bgPineSprigInst, bgOakTrunkInst, bgOakInst, bgOakSprigInst]) {
        inst.instanceMatrix.needsUpdate = true;
        if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      }
      scene.add(bgPineTrunkInst, bgPineInst, bgPineSprigInst, bgOakTrunkInst, bgOakInst, bgOakSprigInst);

      // Roadside Lanterns / Warp Arches / Pillars every ~24m for thrilling sense of speed!
      const postMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.55, metalness: 0.5 });
      const glowMat = new THREE.MeshBasicMaterial({ color: pal.accentHex });
      const postCount = Math.floor(worldLen / 24);
      const postInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), postMat, postCount);
      const bulbInst = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.55, 0), glowMat, postCount);
      postInst.frustumCulled = false;
      bulbInst.frustumCulled = false;
      for (let i = 0; i < postCount; i++) {
        const px0 = 14 + i * 24;
        dummy.position.set(px0, 3.1, -4.6);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        postInst.setMatrixAt(i, dummy.matrix);
        dummy.position.set(px0, 6.5, -4.6);
        dummy.updateMatrix();
        bulbInst.setMatrixAt(i, dummy.matrix);
      }
      postInst.instanceMatrix.needsUpdate = true;
      bulbInst.instanceMatrix.needsUpdate = true;
      scene.add(postInst, bulbInst);

      // Background mossy ruins & crate clusters along the side-scroll track edge
      for (let i = 0; i < 5; i++) {
        const rx = 28 + (i / 5) * (worldLen - 70);
        const pillar = buildMossyRuinPillar3D();
        pillar.position.set(rx, 0, -3.7);
        pillar.rotation.y = rng() * Math.PI * 2;
        scene.add(pillar);
      }
      for (let i = 0; i < 4; i++) {
        const bx = 18 + (i / 4) * (worldLen - 60);
        const bc = buildBarrelCrateCluster3D();
        bc.position.set(bx, 0, -3.1);
        bc.rotation.y = rng() * Math.PI * 2;
        scene.add(bc);
      }
    }

    // ============ SPAWN MOVING PLATFORMS, PUZZLES, CHESTS, CHECKPOINTS ============
    const movingPlats: MovingPlatEnt[] = [];
    const platMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.38,
      metalness: 0.55,
      emissive: pal.accentHex,
      emissiveIntensity: 0.16,
    });
    for (let i = 0; i < levelSpec.movingPlatformCount; i++) {
      const mx = isOpen ? (rng() - 0.5) * (worldLen - 40) : 26 + (i / levelSpec.movingPlatformCount) * (worldLen - 65);
      const my = isOpen ? 1.8 : 2.6 + (i % 3) * 1.15;
      const mz = isOpen ? (rng() - 0.5) * (worldLen - 40) : 0;
      const w = 5.4;
      const d = 3.8;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.65, d), platMat);
      mesh.position.set(mx, my, mz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      movingPlats.push({
        mesh,
        baseX: mx,
        baseY: my,
        baseZ: mz,
        ampX: isOpen ? 6 : 0,
        ampY: isOpen ? 0.6 : 1.8,
        speed: 1.0 + rng() * 0.9,
        phase: rng() * Math.PI * 2,
        w,
        d,
        x: mx,
        y: my,
        z: mz,
        prevX: mx,
        prevY: my,
      });
    }

    // Puzzle Seals / Switches / Keys
    const seals: SealEnt[] = [];
    const sealTotal = levelSpec.puzzleGoal.kind === 'slay' ? 0 : levelSpec.puzzleGoal.required;
    for (let i = 0; i < sealTotal; i++) {
      const sx = isOpen
        ? (rng() - 0.5) * (worldLen - 34)
        : 38 + ((i + 0.5) / sealTotal) * (worldLen - 110);
      const sz = isOpen ? (rng() - 0.5) * (worldLen - 34) : 0;
      const sy = isOpen ? 0 : i % 2 === 1 ? 0.1 : 0;
      const { root, core } = buildPuzzleSeal3D(levelSpec.puzzleGoal.kind);
      root.position.set(sx, sy, sz);
      scene.add(root);
      seals.push({ root, core, x: sx, y: sy, z: sz, active: true });
    }

    // Treasure Chests
    const chests: ChestEnt[] = [];
    for (let i = 0; i < levelSpec.chestCount; i++) {
      const cx = isOpen
        ? (rng() - 0.5) * (worldLen - 32)
        : 24 + ((i + 0.5) / levelSpec.chestCount) * (worldLen - 80);
      const cz = isOpen ? (rng() - 0.5) * (worldLen - 32) : (i % 2 === 0 ? -1.8 : 1.8);
      const { root, lid } = buildChest3D();
      root.position.set(cx, 0, cz);
      scene.add(root);
      chests.push({ root, lid, x: cx, y: 0, z: cz, opened: false });
      solidCircles.push({ x: cx, z: cz, r: 0.92, minY: -1, maxY: 1.12, walkable: true });
    }

    // Checkpoint Beacon Shrines
    const checkpoints: CheckpointEnt[] = [];
    for (let i = 0; i < levelSpec.checkpointCount; i++) {
      const cx = isOpen
        ? Math.cos((i / levelSpec.checkpointCount) * Math.PI * 2) * (halfOpen * 0.45)
        : 80 + ((i + 0.5) / levelSpec.checkpointCount) * (worldLen - 150);
      const cz = isOpen ? Math.sin((i / levelSpec.checkpointCount) * Math.PI * 2) * (halfOpen * 0.45) : -2.6;
      const { root, flame } = buildCheckpointShrine3D();
      root.position.set(cx, 0, cz);
      scene.add(root);
      checkpoints.push({ root, flame, x: cx, y: 0, z: cz, lit: false });
    }

    // Caged Prisoners (الأسرى) waiting for rescue across the realm
    const prisoners: PrisonerEnt[] = [];
    const prisonerTotal = 4;
    for (let i = 0; i < prisonerTotal; i++) {
      const px0 = isOpen
        ? (rng() - 0.5) * (worldLen - 36)
        : 36 + ((i + 0.4) / prisonerTotal) * (worldLen - 95);
      const pz0 = isOpen ? (rng() - 0.5) * (worldLen - 36) : 0;
      const cage = buildPrisonerCage3D();
      cage.root.position.set(px0, 0, pz0);
      scene.add(cage.root);
      const col: CircleCollider = { x: px0, z: pz0, r: 1.15, minY: -1, maxY: 2.9, active: true };
      if (isOpen) solidCircles.push(col);
      prisoners.push({ ...cage, x: px0, y: 0, z: pz0, freed: false, joyT: 0, collider: col });
    }

    // Cracked Glowing Puzzle Boulders (broken by Spell L / Spin K / Uppercut I / Super U!)
    const crackedBoulders: CrackedBoulderEnt[] = [];
    for (let i = 0; i < 3; i++) {
      const bx = isOpen
        ? (rng() - 0.5) * (worldLen - 34)
        : 48 + ((i + 0.5) / 3) * (worldLen - 105);
      const bz = isOpen ? (rng() - 0.5) * (worldLen - 34) : i % 2 === 0 ? 1.4 : -1.4;
      const cb = buildCrackedBoulderPuzzle3D();
      cb.root.position.set(bx, 0, bz);
      scene.add(cb.root);
      const col: CircleCollider = { x: bx, z: bz, r: 1.42, minY: -1, maxY: 1.95, walkable: true, active: true };
      if (isOpen) solidCircles.push(col);
      crackedBoulders.push({ ...cb, x: bx, y: 0, z: bz, broken: false, grantsSeal: i === 0, collider: col });
    }

    // Traps (all 9 types!)
    const traps: TrapEnt[] = [];
    for (let i = 0; i < levelSpec.trapCount; i++) {
      const kind = TRAP_POOL[(i + levelSpec.level) % TRAP_POOL.length];
      const tx = isOpen
        ? (rng() - 0.5) * (worldLen - 28)
        : 22 + ((i + 0.3) / levelSpec.trapCount) * (worldLen - 70);
      const tz = isOpen ? (rng() - 0.5) * (worldLen - 28) : 0;
      const { root, activePart, telegraph } = buildTrap3D(kind);
      if (telegraph) telegraph.userData.skipOutline = true;
      root.position.set(tx, 0, tz);
      scene.add(root);
      traps.push({
        root,
        activePart,
        telegraph,
        kind,
        x: tx,
        y: 0,
        z: tz,
        phase: rng() * Math.PI * 2,
        lethal: false,
      });
    }

    // Monsters (rich variety + glowing crowned Elites!)
    const monsters: MonsterEnt[] = [];
    for (let i = 0; i < levelSpec.monsterCount; i++) {
      const elite = i % 6 === 5;
      const kind = MONSTER_POOL[(i + Math.floor(levelSpec.level / 2)) % MONSTER_POOL.length];
      const mx = isOpen
        ? (rng() - 0.5) * (worldLen - 26)
        : 18 + ((i + 0.4) / levelSpec.monsterCount) * (worldLen - 64);
      const mz = isOpen ? (rng() - 0.5) * (worldLen - 26) : 0;
      const mesh = buildMonster3D(kind, elite);
      const hpBar = createEnemyHealthBar3D(elite ? 2.4 : 1.7, elite ? 2.9 : 2.35);
      mesh.add(hpBar.group);
      mesh.position.set(mx, 0, mz);
      scene.add(mesh);
      const mhp = (elite ? 160 : 72) + levelSpec.level * 5;
      monsters.push({
        mesh,
        kind,
        elite,
        x: mx,
        y: 0,
        z: mz,
        baseX: mx,
        baseZ: mz,
        vx: (rng() > 0.5 ? 1 : -1) * (2.2 + rng() * 1.8),
        vz: isOpen ? (rng() > 0.5 ? 1 : -1) * 1.5 : 0,
        kbVx: 0,
        kbVy: 0,
        kbVz: 0,
        airY: 0,
        hp: mhp,
        maxHp: mhp,
        alive: true,
        hitFlash: 0,
        atkCd: 1 + rng(),
        hpBar,
      });
    }

    // Exit Portal Gate & Level Boss at World Climax
    const portalX = isOpen ? 0 : worldLen - 16;
    const portalZ = isOpen ? -halfOpen * 0.72 : 0;
    const portal = buildPortalGate3D();
    portal.root.position.set(portalX, 0, portalZ);
    portal.vortex.userData.skipOutline = true;
    scene.add(portal.root);

    const bossXInit = isOpen ? 0 : worldLen - 30;
    const bossZInit = isOpen ? -halfOpen * 0.6 : 0;
    const bossMesh =
      levelSpec.bossKind === 'leshen'
        ? buildLeshenBoss3D()
        : levelSpec.bossKind === 'vampire'
          ? buildVampireBoss3D()
          : buildMonster3D(levelSpec.bossKind, true);
    bossMesh.scale.multiplyScalar(1.35);
    const bossBaseScale = bossMesh.scale.x;
    bossMesh.position.set(bossXInit, 0, bossZInit);
    scene.add(bossMesh);

    // ============ BUILD HERO FOR ACTIVE GAME ============
    const heroColors: Record<LegendGameId, Parameters<typeof buildHero3D>[0]> = {
      mario: { torsoColor: '#2563eb', pantsColor: '#1d4ed8', capColor: '#ef4444', accentColor: '#facc15' },
      fighter: { torsoColor: '#f8fafc', pantsColor: '#0f172a', accentColor: '#f43f5e', headband: true, hasSword: false },
      witcher: { torsoColor: '#1e293b', pantsColor: '#0f172a', hairColor: '#f1f5f9', accentColor: '#f59e0b', hasCape: true, hasSword: true, swordColor: '#e0f2fe', armorMetallic: 0.68 },
      zelda: { torsoColor: '#15803d', pantsColor: '#e7e5e4', hairColor: '#facc15', accentColor: '#eab308', pointedHat: true, hasSword: true, swordColor: '#38bdf8' },
      keep: { torsoColor: '#0f172a', pantsColor: '#1e1b4b', accentColor: '#38bdf8', hasCape: true, hasSword: true, swordColor: '#38bdf8', armorMetallic: 0.72 },
    };
    const hero = buildHero3D(heroColors[gameId]);
    scene.add(hero.root);
    const heroWetCtrl = createWetnessController(hero.root);
    const isLavaRiver = levelSpec.biome === 'volcano';
    let inWater = false;
    let prevInWater = false;
    let wetness = 0;
    let dripTimer = 0;
    let swimRippleTimer = 0;

    // Initial player spawn + respawn checkpoint
    let px = 0;
    let py = 0;
    let pz = isOpen ? 16 : 0;
    let prevPx = px;
    let prevPy = py;
    let prevPz = pz;
    let respawnX = px;
    let respawnZ = pz;
    let checkpointReady = false;
    let vx = 0;
    let vy = 0;
    let vz = 0;
    let facing = 1;
    let visYaw = isOpen ? 0 : Math.PI * 0.45;
    let prevVisYaw = visYaw;
    let onGround = true;
    let prevOnGround = true;
    const jumpCtrl = new JumpController(2, 0.15, 0.14);
    const squashY = new SpringScalar(1);
    const camRig = new EventCameraRig();
    const fixedStep = new FixedTimestepAccumulator(1 / 60, 4);
    let dustTimer = 0;
    let ridingPlat: MovingPlatEnt | null = null;

    let hp = 120;
    const maxHp = 120;
    let score = 0;
    let meter = 45;
    let combo = 0;
    let comboTimer = 0;
    let invuln = 0;
    let quen = false;
    let slashT = 0;
    let timeLeft = levelSpec.timeLimit;
    let tickWarn = 15;

    let puzzlesDone = 0;
    let chestsOpened = 0;
    let prisonersFreed = 0;
    let monstersSlain = 0;
    let elitesSlain = 0;
    let portalUnlocked = false;
    const bossMax = Math.round(levelSpec.bossHp * 1.55);
    let bossHp = bossMax;
    let bossX = bossXInit;
    let bossZ = bossZInit;
    let bossAlive = true;
    let bossRoared = false;
    let bossEnraged = false;
    let bossHitFlash = 0;
    let bossCd = 1.4;
    let ambushTriggered = false;

    let time = 0;
    let hitstop = 0;
    let hudTimer = 0;
    let lightningCd = 5 + rng() * 6;
    const hasStorm = levelSpec.weather === 'storm' || levelSpec.biome === 'bloodmoon' || levelSpec.biome === 'abyss';

    camera.position.set(px, isOpen ? 13 : 6.2, pz + (isOpen ? 16 : 16.5));

    // Apply initial art style after full world construction
    sun.userData.baseIntensity = sun.intensity;
    hemi.userData.baseIntensity = hemi.intensity;
    styleHandlesRef.current = { scene, renderer, sun, hemi };
    applyArtStyleToScene(scene, renderer, artStyleRef.current, sun, hemi);

    // Helper: check if puzzle goal met & trigger halfway ambush + portal unlock
    const checkPortalUnlock = () => {
      const done =
        levelSpec.puzzleGoal.kind === 'slay'
          ? elitesSlain
          : levelSpec.puzzleGoal.kind === 'chests'
            ? chestsOpened
            : puzzlesDone;
      if (!ambushTriggered && done >= Math.max(1, Math.ceil(levelSpec.puzzleGoal.required * 0.5))) {
        ambushTriggered = true;
        camRig.triggerEvent('bossRoar', { x: px, y: py, z: pz });
        sfx.bossRoar(soundRef.current);
        spawnShockwave(px, py + 0.2, pz, '#f43f5e', 11);
        flashBanner(
          isAr ? 'كمين! حراس الفصل يشتدّون!' : 'SUSPENSE AMBUSH! ELITE SENTINELS CONVERGE!',
          2000
        );
        for (let k = 0; k < 2; k++) {
          const ax = isOpen ? px + (k === 0 ? -12 : 12) : Math.min(worldLen - 10, px + 14 + k * 6);
          const az = isOpen ? pz + (k === 0 ? -8 : 8) : 0;
          const mKind: MonsterKind = k === 0 ? 'wraith' : 'drake';
          const mm = buildMonster3D(mKind, true);
          const hpBar = createEnemyHealthBar3D(2.4, 2.9);
          mm.add(hpBar.group);
          mm.position.set(ax, 0, az);
          scene.add(mm);
          const mhp = 150 + levelSpec.level * 5;
          monsters.push({
            mesh: mm,
            kind: mKind,
            elite: true,
            x: ax,
            y: 0,
            z: az,
            baseX: ax,
            baseZ: az,
            vx: -2.4,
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
            hpBar,
          });
        }
      }
      if (!portalUnlocked && done >= levelSpec.puzzleGoal.required) {
        portalUnlocked = true;
        (portal.ring.material as THREE.MeshStandardMaterial).color.set('#38bdf8');
        (portal.ring.material as THREE.MeshStandardMaterial).emissive.set('#0ea5e9');
        (portal.vortex.material as THREE.MeshBasicMaterial).color.set('#facc15');
        (portal.vortex.material as THREE.MeshBasicMaterial).opacity = 0.85;
        camRig.triggerEvent('unlock', { x: portalX, y: 1.5, z: portalZ });
        spawnShockwave(portalX, 0.2, portalZ, '#facc15', 14);
        sfx.portalOpen(soundRef.current);
        flashBanner(isAr ? 'اكتمل اللغز! انفتحت بوابة الزعيم!' : 'RIDDLE SOLVED! PORTAL UNLOCKED!', 2000);
      }
      return done;
    };

    const damagePlayer = (amt: number, isTrap = false) => {
      if (invuln > 0) return;
      if (quen) {
        quen = false;
        invuln = 0.5;
        camRig.triggerEvent('parry');
        spawnBurst(px, py + 1.2, pz, '#facc15', 18);
        spawnShockwave(px, py, pz, '#facc15', 5);
        sfx.shieldClang(soundRef.current);
        sfx.powerup(soundRef.current);
        flashBanner(isAr ? 'درع Quen صد الضربة!' : 'QUEN BLOCKED!', 750);
        return;
      }
      hp = Math.max(0, hp - amt);
      invuln = 0.85;
      combo = 0;
      camRig.triggerEvent('hit');
      triggerImpact();
      spawnBurst(px, py + 1.2, pz, '#ef4444', 16);
      if (isTrap) sfx.trapHit(soundRef.current);
      else sfx.hurt(soundRef.current);
      if (hp <= 0) {
        if (checkpointReady) {
          checkpointReady = false;
          px = respawnX;
          py = 1.5;
          pz = respawnZ;
          hp = Math.round(maxHp * 0.75);
          invuln = 2.0;
          spawnShockwave(px, 0.2, pz, '#38bdf8', 11);
          spawnBurst(px, 1.5, pz, '#38bdf8', 24);
          sfx.checkpoint(soundRef.current);
          flashBanner(isAr ? 'عودة من مزار الحفظ!' : 'REVIVED AT CHECKPOINT!', 1400);
        } else {
          setPhase('lost');
        }
      }
    };

    const damageMonster = (m: MonsterEnt, dmg: number) => {
      m.hp -= dmg;
      m.hitFlash = 0.14;
      // Physical knockback momentum & vertical pop!
      const kAng = Math.atan2(m.z - pz, m.x - px);
      const mass = m.kind === 'darknut' || m.kind === 'golem' ? 0.45 : m.elite ? 0.6 : 1.0;
      m.kbVx += Math.cos(kAng) * Math.min(26, 10 + dmg * 0.35) * mass;
      m.kbVz += isOpen ? Math.sin(kAng) * Math.min(26, 10 + dmg * 0.35) * mass : 0;
      m.kbVy = Math.max(m.kbVy, 5.5 * mass);
      combo += 1;
      comboTimer = 4.0;
      meter = Math.min(100, meter + 7);
      if (dmg >= 40) triggerImpact();
      camRig.triggerEvent(dmg >= 40 ? 'heavy' : 'sword');
      hitstop = dmg >= 45 ? 0.055 : 0.025;
      spawnBurst(m.x, m.y + 1.4, m.z, m.elite ? '#facc15' : '#38bdf8', 14);
      fxPool.spawnPopup(
        m.x,
        m.y + 2.5,
        m.z,
        dmg >= 900 ? 'KO!' : `-${Math.round(dmg)}`,
        dmg >= 40 ? '#facc15' : '#fef08a',
        dmg >= 40 ? 2.15 : 1.75
      );
      if (m.hp <= 0) {
        m.alive = false;
        m.mesh.visible = false;
        monstersSlain += 1;
        if (m.elite) elitesSlain += 1;
        const pts = (m.elite ? 400 : 140) * Math.min(5, 1 + Math.floor(combo / 4));
        score += pts;
        fxPool.spawnPopup(m.x, m.y + 3.2, m.z, `+${pts}`, '#38bdf8', 1.85);
        spawnShockwave(m.x, m.y, m.z, m.elite ? '#facc15' : '#fb7185', m.elite ? 8 : 5);
        sfx.heavyHit(soundRef.current);
        checkPortalUnlock();
      } else {
        sfx.punch(soundRef.current);
      }
    };

    const damageBoss = (dmg: number, srcX = px, srcZ = pz) => {
      if (!bossAlive) return;
      bossHp = Math.max(0, bossHp - dmg);
      bossHitFlash = 0.16;
      const kAng = Math.atan2(bossZ - srcZ, bossX - srcX);
      bossX += Math.cos(kAng) * 0.65;
      if (isOpen) bossZ += Math.sin(kAng) * 0.65;
      combo += 1;
      comboTimer = 4.0;
      meter = Math.min(100, meter + 8);
      score += 120;
      if (dmg >= 40) triggerImpact();
      hitstop = dmg >= 40 ? 0.05 : 0.025;
      camRig.triggerEvent(dmg >= 40 ? 'heavy' : 'sword');
      spawnBurst(bossX, 2.2, bossZ, '#facc15', 16);
      fxPool.spawnPopup(bossX, 4.1, bossZ, `-${Math.round(dmg)}`, '#fb923c', 2.4);
      sfx.heavyHit(soundRef.current);
      if (bossHp <= 0) {
        bossAlive = false;
        bossMesh.visible = false;
        score += 2000;
        triggerImpact();
        camRig.triggerEvent('heavy', { x: bossX, y: 1.5, z: bossZ });
        spawnShockwave(bossX, 0.4, bossZ, '#facc15', 16);
        spawnBurst(bossX, 2.4, bossZ, '#facc15', 28);
        fxPool.spawnPopup(bossX, 4.6, bossZ, '+2000', '#facc15', 2.9);
        sfx.fanfare(soundRef.current);
        flashBanner(isAr ? 'سقط الزعيم! ادخل البوابة!' : 'BOSS SLAIN! ENTER PORTAL!', 2000);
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
          hp = Math.min(maxHp, hp + 20);
          meter = Math.min(100, meter + 18);
          score += 350;
          camRig.triggerEvent('chest', { x: pr.x, y: pr.y + 1.5, z: pr.z });
          spawnShockwave(pr.x, pr.y + 0.3, pr.z, '#a3e635', 10);
          spawnBurst(pr.x, pr.y + 1.6, pr.z, '#facc15', 20);
          fxPool.spawnPopup(pr.x, pr.y + 2.8, pr.z, '+350', '#a3e635', 2.2);
          sfx.prisonerFree(soundRef.current);
          flashBanner(
            isAr
              ? `أنقذت أسيراً! (${prisonersFreed}/${prisoners.length}) +20 صحة و+350 نقطة`
              : `PRISONER RESCUED! (${prisonersFreed}/${prisoners.length}) +20 HP`,
            1500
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
          hp = Math.min(maxHp, hp + 15);
          meter = Math.min(100, meter + 25);
          score += 250;
          spawnBurst(cb.x, cb.y + 1.1, cb.z, '#94a3b8', 16);
          spawnBurst(cb.x, cb.y + 1.3, cb.z, '#38bdf8', 12);
          spawnShockwave(cb.x, cb.y + 0.2, cb.z, '#38bdf8', 7);
          sfx.potBreak(soundRef.current);
          if (
            cb.grantsSeal &&
            !portalUnlocked &&
            levelSpec.puzzleGoal.kind !== 'slay' &&
            levelSpec.puzzleGoal.kind !== 'chests' &&
            puzzlesDone < levelSpec.puzzleGoal.required
          ) {
            puzzlesDone += 1;
            sfx.puzzleUnlock(soundRef.current);
            flashBanner(
              isAr
                ? `لغز الصخرة! خُتم سري (${puzzlesDone}/${levelSpec.puzzleGoal.required})`
                : `BOULDER PUZZLE SOLVED! (${puzzlesDone}/${levelSpec.puzzleGoal.required})`,
              1400
            );
            checkPortalUnlock();
          } else {
            flashBanner(isAr ? 'تحطمت صخرة اللغز! +25 طاقة' : 'CRACKED BOULDER SHATTERED! +25 METER', 1100);
          }
        }
      }
    };

    const updateWorld = (dt: number) => {
      prevPx = px;
      prevPy = py;
      prevPz = pz;
      prevVisYaw = visYaw;
      const skyMat = sky.material as THREE.ShaderMaterial;
      if (skyMat.uniforms?.uTime) skyMat.uniforms.uTime.value = time;
      if (animatedRiverMat?.userData?.uTime) animatedRiverMat.userData.uTime.value = time;
      for (const m of [
        treeAssets.leafCardMat,
        treeAssets.pineCardMat,
        treeAssets.shrubCardMat,
        treeAssets.grassSwayMat,
        treeAssets.flowerSwayMat,
      ]) {
        if (m.userData?.uWindTime) m.userData.uWindTime.value = time;
      }
      for (let i = 0; i < campfires.length; i++) {
        const cf = campfires[i];
        const flicker = Math.sin(time * 13 + i * 2.1) * 0.14 + Math.cos(time * 21 + i) * 0.08;
        cf.light.intensity = 2.25 + flicker * 2.4;
        cf.flames.forEach((fl, fi) => {
          fl.scale.set(1 + flicker * 0.35, 0.92 + Math.sin(time * (14 + fi * 4) + i) * 0.18, 1 + flicker * 0.35);
          fl.rotation.y += dt * (fi % 2 === 0 ? 1.8 : -2.1);
        });
        for (const p of cf.smokePuffs) {
          const u = (time * p.speed + p.phase) % 1;
          p.sprite.position.set(u * p.driftX + Math.sin(time * 0.9 + p.phase * 8) * 0.25, 1.1 + u * 6.0, u * p.driftZ);
          const sc = 0.75 + u * 2.8;
          p.sprite.scale.set(sc, sc, 1);
          (p.sprite.material as THREE.SpriteMaterial).opacity = Math.sin(u * Math.PI) * 0.24;
        }
      }
      for (const e of eagles) {
        const a = time * e.speed + e.phase;
        const ex = e.cx + Math.cos(a) * e.radius;
        const ez = e.cz + Math.sin(a) * e.radius;
        const ey = e.y + Math.sin(time * 0.45 + e.phase) * 2.8;
        e.ent.root.position.set(ex, ey, ez);
        e.ent.root.rotation.y = -a;
        e.ent.root.rotation.z = 0.2;
        const flap = Math.sin(time * 3.2 + e.phase * 4) * (Math.sin(time * 0.7 + e.phase) > 0.35 ? 0.34 : 0.06);
        e.ent.leftWing.rotation.z = -flap;
        e.ent.rightWing.rotation.z = flap;
      }

      // Animate lightning storm drama
      if (hasStorm && phaseRef.current === 'playing') {
        lightningCd -= dt;
        if (lightningCd <= 0) {
          lightningCd = 6.5 + rng() * 9;
          setLightningFlash(true);
          camRig.triggerEvent('heavy');
          sfx.thunder(soundRef.current);
          if (lightningTimerRef.current !== null) window.clearTimeout(lightningTimerRef.current);
          lightningTimerRef.current = window.setTimeout(() => {
            setLightningFlash(false);
            lightningTimerRef.current = null;
          }, 190);
        }
      }

      // Animate moving platforms (track previous position so riders move seamlessly with them!)
      for (const mp of movingPlats) {
        mp.prevX = mp.x;
        mp.prevY = mp.y;
        mp.x = mp.baseX + Math.sin(time * mp.speed + mp.phase) * mp.ampX;
        mp.y = mp.baseY + Math.cos(time * mp.speed + mp.phase) * mp.ampY;
        mp.mesh.position.set(mp.x, mp.y, mp.z);
      }

      // Animate weather particles centered on hero
      const posArr = wGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < weatherCount; i++) {
        const ix = i * 3;
        if (levelSpec.weather === 'embers') {
          posArr[ix + 1] += dt * 4.5;
          posArr[ix] += Math.sin(time * 2 + i) * dt * 1.2;
          if (posArr[ix + 1] > 18) posArr[ix + 1] = 0;
        } else if (levelSpec.weather === 'rain' || levelSpec.weather === 'storm') {
          posArr[ix + 1] -= dt * 22;
          posArr[ix] -= dt * 4;
          if (posArr[ix + 1] < 0) {
            posArr[ix + 1] = 20;
            posArr[ix] = px + (Math.random() - 0.5) * 58;
            posArr[ix + 2] = pz + (Math.random() - 0.5) * 44;
          }
        } else {
          posArr[ix + 1] -= dt * (levelSpec.weather === 'snow' || levelSpec.weather === 'sakura' ? 3.2 : 1.0);
          posArr[ix] += Math.sin(time * 1.5 + i) * dt * 1.4;
          if (posArr[ix + 1] < 0) {
            posArr[ix + 1] = 18;
            posArr[ix] = px + (Math.random() - 0.5) * 58;
            posArr[ix + 2] = pz + (Math.random() - 0.5) * 44;
          }
        }
        // Keep particle cloud near player laterally
        if (Math.abs(posArr[ix] - px) > 32) posArr[ix] = px + (Math.random() - 0.5) * 56;
        if (Math.abs(posArr[ix + 2] - pz) > 26) posArr[ix + 2] = pz + (Math.random() - 0.5) * 44;
      }
      wGeo.attributes.position.needsUpdate = true;

      // Rotate exit portal vortex
      portal.vortex.rotation.z += dt * (portalUnlocked ? 3.4 : 0.8);
      portal.ring.rotation.z -= dt * (portalUnlocked ? 1.8 : 0.3);

      // Animate & check Seals
      for (const s of seals) {
        if (!s.active) continue;
        s.core.rotation.y += dt * 2.2;
        s.core.position.y = 1.65 + Math.sin(time * 3 + s.x) * 0.25;
        if (phaseRef.current === 'playing' && Math.hypot(s.x - px, s.z - pz) < 2.25) {
          s.active = false;
          s.root.visible = false;
          puzzlesDone += 1;
          score += 320;
          spawnBurst(s.x, s.y + 1.5, s.z, '#38bdf8', 24);
          spawnShockwave(s.x, s.y, s.z, '#38bdf8', 7);
          camRig.triggerEvent('chest', { x: s.x, y: s.y + 1, z: s.z });
          sfx.puzzleUnlock(soundRef.current);
          flashBanner(
            isAr
              ? `تم فك الختم (${puzzlesDone}/${levelSpec.puzzleGoal.required})`
              : `SEAL BROKEN (${puzzlesDone}/${levelSpec.puzzleGoal.required})`,
            1000
          );
          checkPortalUnlock();
        }
      }

      // Chests
      for (const c of chests) {
        if (c.opened) continue;
        if (phaseRef.current === 'playing' && Math.hypot(c.x - px, c.z - pz) < 2.15) {
          c.opened = true;
          c.lid.rotation.x = -1.6;
          c.lid.position.set(0, 1.15, -0.35);
          chestsOpened += 1;
          hp = Math.min(maxHp, hp + 22);
          meter = Math.min(100, meter + 25);
          score += 350;
          camRig.triggerEvent('chest', { x: c.x, y: 1, z: c.z });
          spawnBurst(c.x, 1.0, c.z, '#facc15', 22);
          spawnShockwave(c.x, 0.1, c.z, '#facc15', 5.5);
          sfx.chestOpen(soundRef.current);
          flashBanner(isAr ? 'كنز! +350 & +22 صحة' : 'TREASURE! +350 & +22 HP', 900);
          checkPortalUnlock();
        }
      }

      // Checkpoints
      for (const cp of checkpoints) {
        cp.flame.rotation.y += dt * 3;
        if (!cp.lit && phaseRef.current === 'playing' && Math.hypot(cp.x - px, cp.z - pz) < 3.2) {
          cp.lit = true;
          (cp.flame.material as THREE.MeshBasicMaterial).color.set('#38bdf8');
          respawnX = cp.x;
          respawnZ = cp.z;
          checkpointReady = true;
          hp = Math.min(maxHp, hp + 30);
          score += 200;
          camRig.triggerEvent('unlock', { x: cp.x, y: 2, z: cp.z });
          spawnShockwave(cp.x, 0.2, cp.z, '#38bdf8', 7);
          sfx.checkpoint(soundRef.current);
          flashBanner(isAr ? 'نقطة حفظ مشتعلة!' : 'CHECKPOINT IGNITED!', 1000);
        }
      }

      // Gameplay step
      if (phaseRef.current === 'playing') {
        timeLeft = Math.max(0, timeLeft - dt);
        if (timeLeft <= 15 && timeLeft < tickWarn) {
          tickWarn = Math.floor(timeLeft);
          sfx.tick(soundRef.current);
        }
        if (timeLeft <= 0) {
          setPhase('lost');
          flashBanner(isAr ? 'انتهى الوقت!' : 'TIME EXPIRED!', 1500);
        }
        if (invuln > 0) invuln -= dt;
        if (slashT > 0) slashT -= dt;
        if (comboTimer > 0) {
          comboTimer -= dt;
          if (comboTimer <= 0) combo = 0;
        }

        const dir = readDirectionalInput(keysRef.current);
        let dx = dir.dx;
        let dz = isOpen ? dir.dz : 0;
        if (isOpen) {
          const camYaw = camOrbitRef.current.yaw;
          const cosY = Math.cos(camYaw);
          const sinY = Math.sin(camYaw);
          dx = dir.dx * cosY + dir.dz * sinY;
          dz = -dir.dx * sinY + dir.dz * cosY;
        }
        const sprinting = dir.sprint;

        // Open-world river swimming & wet hero state
        let onBridgeNow = false;
        if (isOpen) {
          for (const br of openBridges) {
            if (Math.abs(px - br.x) <= br.halfW && Math.abs(pz - br.z) <= br.halfD && py >= br.topY - 0.55) {
              onBridgeNow = true;
              break;
            }
          }
        }
        prevInWater = inWater;
        inWater = isOpen && !isLavaRiver && !onBridgeNow && Math.abs(pz) < 3.05 && py < 0.28;
        if (inWater && !prevInWater) {
          sfx.waterSplash(soundRef.current);
          spawnShockwave(px, 0.08, pz, '#bae6fd', 4.6);
          spawnBurst(px, 0.25, pz, '#e0f2fe', 12);
        }
        if (inWater) {
          wetness = 1;
          swimRippleTimer -= dt;
          const hSpdNow = Math.hypot(vx, vz);
          if (swimRippleTimer <= 0) {
            swimRippleTimer = hSpdNow > 1.2 ? 0.28 : 0.72;
            spawnShockwave(px, 0.08, pz, '#bae6fd', hSpdNow > 1.2 ? 3.5 : 2.1);
            if (hSpdNow > 1.2) spawnBurst(px, 0.2, pz, '#e0f2fe', 3);
          }
        } else if (wetness > 0) {
          wetness = Math.max(0, wetness - dt / 16);
          dripTimer -= dt;
          if (dripTimer <= 0) {
            dripTimer = 0.14 + (1 - wetness) * 0.34;
            spawnBurst(
              px + (Math.random() - 0.5) * 0.65,
              py + 0.55 + Math.random() * 1.15,
              pz + (Math.random() - 0.5) * 0.65,
              '#7dd3fc',
              1
            );
          }
        }
        heroWetCtrl.setWetness(wetness);

        const speed = (inWater ? 9.4 : isOpen ? 14.2 : 13.8) * (sprinting ? (inWater ? 1.32 : 1.42) : 1.0);
        const accel = inWater ? 8.8 : onGround ? 14.0 : 5.8;
        const drag = inWater ? 6.8 : onGround ? 11.5 : 1.6;
        const nextVel = integrateHorizontalVelocity(vx, vz, dx, dz, speed, accel, drag, dt);
        vx = nextVel.vx;
        vz = nextVel.vz;
        if (dx !== 0) facing = dx > 0 ? 1 : -1;
        const targetYaw = isOpen
          ? (dx || dz ? Math.atan2(dx, dz) : visYaw)
          : facing > 0
            ? Math.PI * 0.45
            : -Math.PI * 0.45;
        visYaw += angleDiff(visYaw, targetYaw) * (1 - Math.exp(-dt * 15));
        if (dustTimer > 0) dustTimer -= dt;
        if (onGround && !inWater && Math.hypot(vx, vz) > 12.5 && dustTimer <= 0) {
          dustTimer = sprinting ? 0.14 : 0.24;
          sfx.step(soundRef.current);
          spawnBurst(px, py + 0.14, pz, '#e2e8f0', sprinting ? 2 : 1);
        }
        px += vx * dt;
        pz += vz * dt;
        if (isOpen) {
          px = Math.max(-halfOpen + 4, Math.min(halfOpen - 4, px));
          pz = Math.max(-halfOpen + 4, Math.min(halfOpen - 4, pz));
          const wc = resolveStaticColliders(px, py, pz, 0.72, 2.0, solidCircles, solidBoxes);
          if (wc.hit) {
            px = wc.x;
            pz = wc.z;
            const vn = vx * wc.nx + vz * wc.nz;
            if (vn < 0) {
              vx -= vn * wc.nx;
              vz -= vn * wc.nz;
            }
          }
        } else {
          px = Math.max(-6, Math.min(worldLen + 2, px));
          pz = Math.max(-3.6, Math.min(3.6, pz));
        }

        // Actions queue
        while (actionQueueRef.current.length) {
          const act = actionQueueRef.current.shift()!;
          if (act === 'primary') {
            jumpCtrl.requestJump();
          } else if (act === 'dash') {
            vx += (dx || facing) * 30;
            vz += dz * 26;
            squashY.impulse(-3.8);
            camRig.triggerEvent('dash');
            invuln = 0.45;
            sfx.dash(soundRef.current);
            spawnBurst(px, py + 0.9, pz, '#38bdf8', 10);
          } else if (act === 'attack' || act === 'alt' || act === 'upper') {
            slashT = 0.25;
            camRig.triggerEvent(act === 'upper' ? 'heavy' : 'sword');
            sfx.sword(soundRef.current);
            spawnShockwave(px + (isOpen ? 0 : facing * 1.4), py + 0.8, pz, '#38bdf8', 4.5);
            const hitDmg = act === 'upper' ? 42 : act === 'alt' ? 28 : 22;
            freePrisonersNear(px, pz, 4.8);
            if (act === 'upper' || act === 'alt') shatterBouldersNear(px, pz, 5.2);
            for (const m of monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - px, m.z - pz) < 4.5) damageMonster(m, hitDmg);
            }
            if (bossAlive && Math.hypot(bossX - px, bossZ - pz) < 5.6) {
              damageBoss(hitDmg, px, pz);
            }
          } else if (act === 'special') {
            // Fireball / Wave projectile
            triggerImpact();
            camRig.triggerEvent('heavy');
            sfx.fireball(soundRef.current);
            sfx.flameWhoosh(soundRef.current);
            const pm = new THREE.Mesh(
              new THREE.SphereGeometry(0.52, 12, 10),
              new THREE.MeshBasicMaterial({ color: pal.accentHex })
            );
            pm.position.set(px + facing * 1.2, py + 1.35, pz);
            pm.userData.skipOutline = true;
            scene.add(pm);
            projectiles.push({
              mesh: pm,
              x: px + facing * 1.2,
              y: py + 1.35,
              z: pz,
              vx: facing * 24,
              vy: 0,
              vz: 0,
              owner: 'player',
              dmg: 38,
              life: 2.2,
            });
            // Also sweep nearby enemies, boss, boulders & cages in AoE
            spawnShockwave(px, py + 0.3, pz, '#fb923c', 8);
            freePrisonersNear(px, pz, 7.2);
            shatterBouldersNear(px, pz, 7.5);
            for (const m of monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - px, m.z - pz) < 7.8) damageMonster(m, 34);
            }
            if (bossAlive && Math.hypot(bossX - px, bossZ - pz) < 8.6) {
              damageBoss(34, px, pz);
            }
          } else if (act === 'super' && meter >= 40) {
            meter -= 40;
            quen = true;
            triggerImpact();
            camRig.triggerEvent('heavy');
            spawnShockwave(px, py + 0.3, pz, '#facc15', 12);
            spawnBurst(px, py + 1.4, pz, '#facc15', 24);
            sfx.powerup(soundRef.current);
            flashBanner(isAr ? 'سوبر + درع QUEN!' : 'SUPER + QUEN SHIELD!', 1000);
            freePrisonersNear(px, pz, 10.5);
            shatterBouldersNear(px, pz, 10.5);
            for (const m of monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - px, m.z - pz) < 11.5) damageMonster(m, 65);
            }
            if (bossAlive && Math.hypot(bossX - px, bossZ - pz) < 12.2) {
              damageBoss(65, px, pz);
            }
          } else if (act === 'heal') {
            hp = Math.min(maxHp, hp + 35);
            spawnBurst(px, py + 1.3, pz, '#4ade80', 14);
            fxPool.spawnPopup(px, py + 2.6, pz, '+35 HP', '#4ade80', 2.0);
            sfx.coin(soundRef.current);
          } else if (act === 'warp') {
            // Fast compass leap toward the next uncollected seal OR unlocked portal
            const nextSeal = seals.find((s) => s.active);
            const tx = nextSeal ? nextSeal.x : portalX;
            const tz = nextSeal ? nextSeal.z : portalZ;
            const ang = Math.atan2(tz - pz, tx - px);
            px += Math.cos(ang) * 18;
            pz += Math.sin(ang) * 18;
            camRig.triggerEvent('dash');
            spawnShockwave(px, py + 0.2, pz, '#38bdf8', 7);
            sfx.dash(soundRef.current);
            flashBanner(isAr ? 'انتقال سريع نحو الهدف!' : 'SHADOW WARP!', 700);
          }
        }

        // Responsive coyote-time, swim-surface & buffered double-jump!
        if (jumpCtrl.update(dt, onGround || inWater)) {
          vy = inWater ? 14.5 : 16.4;
          onGround = false;
          squashY.impulse(7.2);
          camRig.triggerEvent('jump');
          if (inWater) sfx.waterSplash(soundRef.current);
          else sfx.jump(soundRef.current);
          spawnBurst(px, py + 0.1, pz, inWater ? '#bae6fd' : '#fef08a', inWater ? 10 : 6);
        }
        if (!keysRef.current.has('Space') && vy > 6.8) {
          vy *= 0.87; // Variable jump height control!
        }

        // Carry player cleanly with moving platform if currently standing on one!
        if (ridingPlat) {
          const onSame =
            Math.abs(px - ridingPlat.x) < ridingPlat.w * 0.56 &&
            Math.abs(pz - ridingPlat.z) < ridingPlat.d * 0.6;
          if (onSame && onGround) {
            px += ridingPlat.x - ridingPlat.prevX;
            py = ridingPlat.y + 0.33;
          } else {
            ridingPlat = null;
          }
        }

        // Exact base floor (raises onto stone bridge decks & jumpable solid obstacle tops in open-world levels!)
        let baseFloorY = inWater ? -0.35 : 0;
        if (isOpen) {
          for (const br of openBridges) {
            if (Math.abs(px - br.x) <= br.halfW && Math.abs(pz - br.z) <= br.halfD && py >= br.topY - 0.55) {
              baseFloorY = br.topY;
              break;
            }
          }
          const obsTop = sampleObstacleTopY(px, pz, 0.72, py, solidCircles, solidBoxes, 0.64);
          if (obsTop !== null && obsTop > baseFloorY) {
            baseFloorY = obsTop;
          }
        }

        // Gravity / River Buoyancy & swept moving-platform landing with squash/stretch!
        const prevPy = py;
        if (inWater && py < 0.25) {
          vy += (-0.35 - py) * 24 * dt;
          vy *= 0.82;
        } else {
          vy -= 31 * dt;
        }
        py += vy * dt;
        prevOnGround = onGround;
        let landed = false;
        let landedPlat: MovingPlatEnt | null = null;

        if (py <= baseFloorY) {
          py = baseFloorY;
          landed = true;
        }
        for (const mp of movingPlats) {
          const topNow = mp.y + 0.33;
          const topPrev = mp.prevY + 0.33;
          if (
            Math.abs(px - mp.x) < mp.w * 0.56 &&
            Math.abs(pz - mp.z) < mp.d * 0.6 &&
            vy <= 0 &&
            prevPy >= topPrev - 0.38 &&
            py <= topNow + 0.08
          ) {
            py = topNow;
            landed = true;
            landedPlat = mp;
            break;
          }
        }
        if (landed) {
          if (!prevOnGround && vy < -7.5) {
            squashY.impulse(-Math.min(10, Math.abs(vy) * 0.4));
            camRig.triggerEvent('land');
            spawnBurst(px, py + 0.1, pz, '#e2e8f0', 5);
          }
          vy = 0;
          onGround = true;
          ridingPlat = landedPlat;
        } else {
          onGround = false;
          ridingPlat = null;
        }

        // Update Caged Prisoners & Cracked Puzzle Boulders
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
            if (pd < 2.6 && Math.abs(py - pr.y) < 2.5) {
              freePrisonersNear(pr.x, pr.z, 2.9);
            }
          }
        }
        for (const cb of crackedBoulders) {
          if (cb.broken) continue;
          cb.core.rotation.y += dt * 1.4;
          cb.core.rotation.x += dt * 0.9;
        }

        // Update animated traps & collisions (all 9 types, culled to 56m active radius for 60 FPS!)
        for (const tr of traps) {
          const dist = Math.hypot(tr.x - px, tr.z - pz);
          if (dist > 56) continue;
          const t = time * 2.2 + tr.phase;
          const cycle = Math.floor(t / (Math.PI * 2));
          if (tr.kind === 'spike') {
            const up = Math.sin(t) > 0.35;
            tr.activePart.position.y = up ? 0.0 : -1.05;
            tr.lethal = up;
            if (up && dist < 1.5 && py < 1.0) damagePlayer(14, true);
          } else if (tr.kind === 'pendulum') {
            const ang = Math.sin(t * 0.9) * 1.15;
            tr.activePart.rotation.z = ang;
            const bx = tr.x + Math.sin(ang) * 5.1;
            const by = 6.2 - Math.cos(ang) * 5.1;
            if (Math.hypot(bx - px, tr.z - pz) < 1.3 && Math.abs(by - (py + 1.0)) < 1.2) damagePlayer(18, true);
          } else if (tr.kind === 'saw') {
            const ox = Math.sin(t * 1.1) * 1.9;
            tr.activePart.position.x = ox;
            tr.activePart.rotation.y += dt * 14;
            if (Math.hypot(tr.x + ox - px, tr.z - pz) < 1.35 && py < 1.65) damagePlayer(16, true);
          } else if (tr.kind === 'laser') {
            const on = Math.sin(t * 0.95) > 0.0;
            tr.activePart.visible = on;
            if (on && Math.abs(tr.x - px) < 2.0 && Math.abs(tr.z - pz) < 0.9 && py < 1.8 && py > 0.4) {
              damagePlayer(15, true);
            }
          } else if (tr.kind === 'crusher') {
            const cyc = (Math.sin(t * 0.85) + 1) * 0.5;
            const cy = cyc < 0.18 ? 1.1 : 1.1 + (cyc - 0.18) * 5.0;
            tr.activePart.position.y = cy;
            if (tr.telegraph) tr.telegraph.scale.setScalar(0.85 + (1 - cyc) * 0.35);
            if (cy < 1.5 && dist < 1.55 && py < 2.0) damagePlayer(22, true);
          } else if (tr.kind === 'flame_spinner') {
            tr.activePart.rotation.y += dt * 2.0;
            const rot = tr.activePart.rotation.y;
            if (dist < 3.0 && py < 1.85) {
              const rx = Math.cos(-rot) * (px - tr.x) - Math.sin(-rot) * (pz - tr.z);
              const rz = Math.sin(-rot) * (px - tr.x) + Math.cos(-rot) * (pz - tr.z);
              if (Math.abs(rx) < 0.72 || Math.abs(rz) < 0.72) damagePlayer(16, true);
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
            if (up && dist < 2.1 && py < 2.0) damagePlayer(15, true);
          } else if (tr.kind === 'rune_mine') {
            const pulse = Math.sin(t * 1.8);
            tr.activePart.position.y = 1.45 + Math.sin(time * 3 + tr.phase) * 0.25;
            tr.activePart.rotation.y += dt * 2.5;
            if (tr.telegraph) tr.telegraph.scale.setScalar(1 + pulse * 0.16);
            if (dist < 2.1 && py < 2.1 && tr.lastPulseCycle !== cycle) {
              tr.lastPulseCycle = cycle;
              sfx.flameWhoosh(soundRef.current);
              spawnShockwave(tr.x, tr.y + 0.2, tr.z, '#f43f5e', 6);
              spawnBurst(tr.x, tr.y + 1.4, tr.z, '#f43f5e', 14);
              damagePlayer(17, true);
            }
          } else {
            // geyser
            const erupt = Math.sin(t * 0.9) > 0.4;
            tr.activePart.visible = erupt;
            if (erupt && tr.lastPulseCycle !== cycle && dist < 24) {
              tr.lastPulseCycle = cycle;
              sfx.flameWhoosh(soundRef.current);
            }
            if (erupt && dist < 1.15 && py < 4.5) damagePlayer(16, true);
          }
        }

        // Update monsters within active culling radius (52m)
        for (const m of monsters) {
          if (!m.alive) continue;
          const dist = Math.hypot(m.x - px, m.z - pz);
          if (dist > 60) {
            m.mesh.visible = false;
            continue;
          }
          m.mesh.visible = true;
          if (m.hitFlash > 0) {
            m.hitFlash -= dt;
            m.mesh.scale.setScalar((m.elite ? 1.45 : 1.0) * 1.14);
          } else {
            m.mesh.scale.setScalar(m.elite ? 1.45 : 1.0);
          }

          // Apply monster physical knockback & bounce gravity!
          if (Math.hypot(m.kbVx, m.kbVz) > 0.15 || m.airY > 0.01 || m.kbVy > 0.01) {
            m.x += m.kbVx * dt;
            m.z += m.kbVz * dt;
            m.kbVx *= Math.pow(0.03, dt);
            m.kbVz *= Math.pow(0.03, dt);
            m.kbVy -= 26 * dt;
            m.airY += m.kbVy * dt;
            if (m.airY <= 0) {
              m.airY = 0;
              m.kbVy = Math.abs(m.kbVy) > 3.5 ? -m.kbVy * 0.3 : 0;
            }
          }

          // Solid entity separation between Hero & Monster
          const sep = resolveCircleSeparation(px, pz, 0.85, m.x, m.z, m.elite ? 1.35 : 0.98);
          if (sep.hit && Math.abs(py - m.y) < 1.8) {
            px += sep.nx * sep.push * 0.55;
            if (isOpen) pz += sep.nz * sep.push * 0.55;
            m.x -= sep.nx * sep.push * 0.45;
            if (isOpen) m.z -= sep.nz * sep.push * 0.45;
          }

          if (dist < 30) {
            // Chase player aggressively!
            const ang = Math.atan2(pz - m.z, px - m.x);
            const spd =
              m.kind === 'lizalfos'
                ? m.elite
                  ? 7.8
                  : 6.2
                : m.kind === 'darknut'
                  ? m.elite
                    ? 4.8
                    : 3.8
                  : m.elite
                    ? 6.2
                    : 4.5;
            m.x += Math.cos(ang) * spd * dt;
            if (isOpen) m.z += Math.sin(ang) * spd * dt;
            m.mesh.rotation.y = Math.atan2(px - m.x, pz - m.z);
            if (m.kind === 'lizalfos' && dist > 6 && dist < 24) {
              m.atkCd -= dt;
              if (m.atkCd <= 0) {
                m.atkCd = 1.65;
                const sAng = Math.atan2(px - m.x, pz - m.z);
                const spit = new THREE.Mesh(
                  new THREE.SphereGeometry(0.42, 8, 8),
                  new THREE.MeshBasicMaterial({ color: '#4ade80' })
                );
                spit.position.set(m.x, m.y + 1.5, m.z);
                spit.userData.skipOutline = true;
                scene.add(spit);
                projectiles.push({
                  mesh: spit,
                  x: m.x,
                  y: m.y + 1.5,
                  z: m.z,
                  vx: Math.sin(sAng) * 26,
                  vy: 0,
                  vz: isOpen ? Math.cos(sAng) * 26 : 0,
                  owner: 'enemy',
                  dmg: 16,
                  life: 2.3,
                });
                sfx.fireball(soundRef.current);
              }
            } else if ((m.elite || m.kind === 'wraith' || m.kind === 'drake') && dist > 6.5 && dist < 26) {
              m.atkCd -= dt;
              if (m.atkCd <= 0) {
                m.atkCd = 2.7;
                const sAng = Math.atan2(px - m.x, pz - m.z);
                const orbCol = m.kind === 'drake' ? '#fb923c' : m.kind === 'wraith' ? '#c084fc' : '#f43f5e';
                const orb = new THREE.Mesh(
                  new THREE.SphereGeometry(0.48, 10, 8),
                  new THREE.MeshBasicMaterial({ color: orbCol })
                );
                orb.position.set(m.x, m.y + 1.7, m.z);
                orb.userData.skipOutline = true;
                scene.add(orb);
                projectiles.push({
                  mesh: orb,
                  x: m.x,
                  y: m.y + 1.7,
                  z: m.z,
                  vx: Math.sin(sAng) * 22,
                  vy: 0,
                  vz: isOpen ? Math.cos(sAng) * 22 : 0,
                  owner: 'enemy',
                  dmg: m.elite ? 18 : 14,
                  life: 2.5,
                });
                sfx.fireball(soundRef.current);
              }
            }
          } else {
            m.x += m.vx * dt;
            if (Math.abs(m.x - m.baseX) > 7.5) m.vx *= -1;
            if (isOpen) {
              m.z += m.vz * dt;
              if (Math.abs(m.z - m.baseZ) > 7.5) m.vz *= -1;
            }
          }
          const bob = m.kind === 'wraith' || m.kind === 'drake' ? 0.65 + Math.sin(time * 4 + m.baseX) * 0.35 : 0;
          m.y = bob;
          m.mesh.position.set(m.x, m.y + m.airY, m.z);

          // Stomp kill for Mario-style jump on top!
          if (dist < 1.35 && vy < -0.5 && py > m.y + 1.0) {
            vy = 13.5;
            squashY.impulse(6.5);
            damageMonster(m, 999);
            sfx.stomp(soundRef.current);
          } else if (dist < (m.elite ? 1.85 : 1.38) && Math.abs(py - m.y) < 1.55) {
            vx += sep.nx * 16;
            damagePlayer(m.elite ? 24 : 15, false);
          }
        }

        // Monster-to-Monster solid separation (never stack into one overlapping blob!)
        for (let i = 0; i < monsters.length; i++) {
          const a = monsters[i];
          if (!a.alive || !a.mesh.visible) continue;
          for (let j = i + 1; j < monsters.length; j++) {
            const b = monsters[j];
            if (!b.alive || !b.mesh.visible) continue;
            const ms = resolveCircleSeparation(a.x, a.z, 0.95, b.x, b.z, 0.95);
            if (ms.hit) {
              a.x += ms.nx * ms.push * 0.5;
              b.x -= ms.nx * ms.push * 0.5;
              if (isOpen) {
                a.z += ms.nz * ms.push * 0.5;
                b.z -= ms.nz * ms.push * 0.5;
              }
            }
          }
        }

        // Boss AI when hero approaches the climax (with Phase-2 Enrage & Spread Barrage!)
        if (bossAlive) {
          const bDist = Math.hypot(bossX - px, bossZ - pz);
          if (bDist < 34 && !bossRoared) {
            bossRoared = true;
            camRig.triggerEvent('bossRoar', { x: bossX, y: 1.5, z: bossZ });
            sfx.bossRoar(soundRef.current);
            spawnShockwave(bossX, 0.3, bossZ, '#f43f5e', 14);
            flashBanner(
              isAr ? `الزعيم: ${levelSpec.bossNameAr}!` : `BOSS: ${levelSpec.bossNameEn}!`,
              1600
            );
          }
          if (!bossEnraged && bossHp > 0 && bossHp <= bossMax * 0.5) {
            bossEnraged = true;
            camRig.triggerEvent('bossEnrage', { x: bossX, y: 1.5, z: bossZ });
            sfx.bossRoar(soundRef.current);
            spawnShockwave(bossX, 0.3, bossZ, '#fb923c', 18);
            flashBanner(
              isAr ? `غضب ${levelSpec.bossNameAr}! المرحلة الثانية!` : `${levelSpec.bossNameEn} ENRAGED! PHASE 2!`,
              1900
            );
          }
          if (bDist < 46) {
            const ang = Math.atan2(pz - bossZ, px - bossX);
            const bossSpd = bossEnraged ? 5.6 : 3.6;
            bossX += Math.cos(ang) * bossSpd * dt;
            if (isOpen) bossZ += Math.sin(ang) * bossSpd * dt;
            bossMesh.rotation.y = Math.atan2(px - bossX, pz - bossZ);
            bossMesh.position.set(bossX, Math.sin(time * (bossEnraged ? 4.6 : 2.6)) * 0.3, bossZ);
            const bSep = resolveCircleSeparation(px, pz, 0.85, bossX, bossZ, 2.2);
            if (bSep.hit && Math.abs(py) < 2.8) {
              px += bSep.nx * bSep.push * 0.8;
              if (isOpen) pz += bSep.nz * bSep.push * 0.8;
              if (invuln <= 0) damagePlayer(20, false);
            }
            bossCd -= dt;
            if (bossCd <= 0) {
              bossCd = bossEnraged ? 1.05 : 1.55;
              const spread = bossEnraged ? [-0.52, -0.26, 0, 0.26, 0.52] : [-0.18, 0.18];
              for (const offsetAng of spread) {
                const shotAng = ang + offsetAng;
                const om = new THREE.Mesh(
                  new THREE.SphereGeometry(0.64, 12, 10),
                  new THREE.MeshBasicMaterial({ color: bossEnraged ? '#fb923c' : '#f43f5e' })
                );
                om.position.set(bossX, 2.2, bossZ);
                om.userData.skipOutline = true;
                scene.add(om);
                projectiles.push({
                  mesh: om,
                  x: bossX,
                  y: 2.2,
                  z: bossZ,
                  vx: Math.cos(shotAng) * (bossEnraged ? 23 : 18),
                  vy: 0,
                  vz: Math.sin(shotAng) * (bossEnraged ? 23 : 18),
                  owner: 'enemy',
                  dmg: 22,
                  life: 3.0,
                });
              }
              sfx.fireball(soundRef.current);
            }
          }
        }

        // Projectiles update
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const pr = projectiles[i];
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
          pr.z += pr.vz * dt;
          pr.life -= dt;
          pr.mesh.position.set(pr.x, pr.y, pr.z);
          let hit = isOpen && resolveStaticColliders(pr.x, pr.y, pr.z, 0.25, 0.5, solidCircles, solidBoxes).hit;
          if (hit) spawnBurst(pr.x, pr.y, pr.z, pal.accentHex, 4);
          if (pr.owner === 'player') {
            freePrisonersNear(pr.x, pr.z, 2.4);
            shatterBouldersNear(pr.x, pr.z, 2.4);
            for (const m of monsters) {
              if (!m.alive) continue;
              if (Math.hypot(m.x - pr.x, m.z - pr.z) < 1.8) {
                damageMonster(m, pr.dmg);
                hit = true;
                break;
              }
            }
            if (!hit && bossAlive && Math.hypot(bossX - pr.x, bossZ - pr.z) < 2.8) {
              damageBoss(pr.dmg, pr.x, pr.z);
              hit = true;
            }
          } else if (Math.hypot(px - pr.x, pz - pr.z) < 1.35 && py < 2.5) {
            damagePlayer(pr.dmg, false);
            hit = true;
          }
          if (hit || pr.life <= 0) {
            scene.remove(pr.mesh);
            projectiles.splice(i, 1);
          }
        }

        // Enter unlocked Portal Gate to clear level!
        if (portalUnlocked && Math.hypot(portalX - px, portalZ - pz) < 3.6) {
          score += Math.round(timeLeft * 10) + 1200;
          sfx.fanfare(soundRef.current);
          setPhase('won');
          onCompleteRef.current?.(score);
          flashBanner(
            isAr ? `اكتمل المستوى ${levelSpec.level}!` : `LEVEL ${levelSpec.level} CLEARED!`,
            2200
          );
        }
      }

      // Spring squash/stretch & FOV update at deterministic physics rate
      const sY = Math.max(0.75, Math.min(1.3, squashY.step(1, dt, 210, 17)));
      const sXZ = 1 / Math.sqrt(sY);
      const speedMag = Math.hypot(vx, vz);
      hero.root.scale.set(sXZ, sY, sXZ);
      hero.body.rotation.x = Math.min(0.24, speedMag * 0.012);

      // Periodic HUD + Mini-Radar update (~10 Hz)
      hudTimer += dt;
      if (hudTimer > 0.1) {
        hudTimer = 0;
        const done =
          levelSpec.puzzleGoal.kind === 'slay'
            ? elitesSlain
            : levelSpec.puzzleGoal.kind === 'chests'
              ? chestsOpened
              : puzzlesDone;
        const nextSeal = !portalUnlocked ? seals.find((s) => s.active) : undefined;
        const targetX = nextSeal ? nextSeal.x : portalX;
        const targetZ = nextSeal ? nextSeal.z : portalZ;
        const distToGoal = Math.round(Math.hypot(targetX - px, targetZ - pz));
        const compassDeg = Math.round((Math.atan2(targetX - px, -(targetZ - pz)) * 180) / Math.PI);

        const blips: RadarBlip[] = [];
        if (isOpen) {
          const mapRad = 65;
          for (const s of seals) {
            if (!s.active) continue;
            const rx = (s.x - px) / mapRad;
            const ry = (s.z - pz) / mapRad;
            if (Math.abs(rx) <= 1 && Math.abs(ry) <= 1) blips.push({ x: rx, y: ry, kind: 'seal' });
          }
          for (const m of monsters) {
            if (!m.alive) continue;
            const rx = (m.x - px) / mapRad;
            const ry = (m.z - pz) / mapRad;
            if (Math.abs(rx) <= 1 && Math.abs(ry) <= 1) blips.push({ x: rx, y: ry, kind: 'monster' });
          }
          for (const pr of prisoners) {
            if (pr.freed) continue;
            const rx = (pr.x - px) / mapRad;
            const ry = (pr.z - pz) / mapRad;
            if (Math.abs(rx) <= 1 && Math.abs(ry) <= 1) blips.push({ x: rx, y: ry, kind: 'prisoner' });
          }
          blips.push({
            x: Math.max(-1, Math.min(1, (portalX - px) / mapRad)),
            y: Math.max(-1, Math.min(1, (portalZ - pz) / mapRad)),
            kind: 'portal',
          });
          if (bossAlive) {
            blips.push({
              x: Math.max(-1, Math.min(1, (bossX - px) / mapRad)),
              y: Math.max(-1, Math.min(1, (bossZ - pz) / mapRad)),
              kind: 'boss',
            });
          }
        } else {
          for (const s of seals) {
            if (s.active) blips.push({ x: s.x / worldLen, y: 0, kind: 'seal' });
          }
          for (const pr of prisoners) {
            if (!pr.freed) blips.push({ x: pr.x / worldLen, y: 0, kind: 'prisoner' });
          }
          for (const cp of checkpoints) {
            blips.push({ x: cp.x / worldLen, y: 0, kind: 'checkpoint' });
          }
          if (bossAlive) blips.push({ x: bossX / worldLen, y: 0, kind: 'boss' });
          blips.push({ x: portalX / worldLen, y: 0, kind: 'portal' });
        }

        setHud({
          score,
          hp,
          maxHp,
          bossHp,
          bossMax,
          bossVisible: bossAlive && Math.hypot(bossX - px, bossZ - pz) < 38,
          puzzlesDone: done,
          puzzlesReq: levelSpec.puzzleGoal.required,
          chestsOpened,
          chestsTotal: levelSpec.chestCount,
          prisonersFreed,
          prisonersTotal: prisoners.length,
          monstersSlain,
          combo,
          meter,
          timeLeft: Math.ceil(timeLeft),
          progressPct: Math.min(100, Math.round(isOpen ? (done / levelSpec.puzzleGoal.required) * 100 : (px / worldLen) * 100)),
          distToGoal,
          compassDeg,
          portalUnlocked,
          blips,
          heroNormX: Math.max(0, Math.min(1, px / worldLen)),
          quenActive: quen,
          inWater,
          wetness: Math.round(wetness * 100),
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

    // Open-world mouse orbit camera (drag or Free-Look toggle), wheel zoom & double-click reset
    const vpEl = viewportRef.current;
    const onPointerDownCam = (e: PointerEvent) => {
      if (!isOpen || (e.button !== 0 && e.button !== 2)) return;
      dragStateRef.current.active = true;
      dragStateRef.current.lastX = e.clientX;
      dragStateRef.current.lastY = e.clientY;
    };
    const onPointerMoveCam = (e: PointerEvent) => {
      if (!isOpen) return;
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
      camOrbitRef.current.pitch = Math.max(0.14, Math.min(1.18, camOrbitRef.current.pitch + dym * 0.0062));
    };
    const onPointerUpCam = () => {
      dragStateRef.current.active = false;
    };
    const onWheelCam = (e: WheelEvent) => {
      if (!isOpen || phaseRef.current !== 'playing') return;
      e.preventDefault();
      camOrbitRef.current.dist = Math.max(9, Math.min(34, camOrbitRef.current.dist + e.deltaY * 0.018));
    };
    const onDblClickCam = () => {
      if (!isOpen) return;
      camOrbitRef.current.yaw = 0;
      camOrbitRef.current.pitch = 0.46;
      camOrbitRef.current.dist = 16.5;
    };
    const onContextMenuCam = (e: MouseEvent) => e.preventDefault();
    if (isOpen && vpEl) {
      vpEl.addEventListener('pointerdown', onPointerDownCam);
      vpEl.addEventListener('wheel', onWheelCam, { passive: false });
      vpEl.addEventListener('dblclick', onDblClickCam);
      vpEl.addEventListener('contextmenu', onContextMenuCam);
    }
    if (isOpen) {
      window.addEventListener('pointermove', onPointerMoveCam);
      window.addEventListener('pointerup', onPointerUpCam);
    }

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
      const rYaw = prevVisYaw + angleDiff(prevVisYaw, visYaw) * alpha;
      const speedMag = Math.hypot(vx, vz);

      hero.root.position.set(rPx, inWater ? rPy + Math.sin(time * (speedMag > 1.2 ? 6.5 : 3.2)) * 0.08 : rPy, rPz);
      hero.root.rotation.y = rYaw;
      if (inWater) {
        const swimmingFast = speedMag > 1.2;
        const stroke = swimmingFast ? Math.sin(time * 7.8) : Math.sin(time * 3.0) * 0.35;
        const kick = swimmingFast ? Math.sin(time * 13.5) * 0.65 : Math.sin(time * 3.2) * 0.2;
        hero.body.rotation.x = swimmingFast ? 0.68 : 0.12;
        hero.leftLeg.rotation.x = 0.25 + kick;
        hero.rightLeg.rotation.x = 0.25 - kick;
        hero.leftArm.rotation.x = -1.6 + stroke * 1.15;
        hero.rightArm.rotation.x = slashT > 0 ? -1.85 : -1.6 - stroke * 1.15;
      } else {
        const walk = speedMag > 0.6 && onGround ? Math.sin(time * (10 + speedMag * 0.45)) * 0.72 : 0;
        hero.body.rotation.x = 0;
        hero.leftLeg.rotation.x = walk;
        hero.rightLeg.rotation.x = -walk;
        hero.leftArm.rotation.x = -walk;
        hero.rightArm.rotation.x = slashT > 0 ? -1.85 : walk;
      }
      if (hero.cape) {
        hero.cape.rotation.x = 0.22 + Math.min(0.9, speedMag * 0.04) + Math.sin(time * 11) * 0.12;
      }
      if (hero.aura) hero.aura.visible = quen;

      // Smooth articulated monster limb/wing animations & 3D HP bars
      for (const m of monsters) {
        if (m.alive && m.mesh.visible) {
          animateMonster3D(m.mesh, m.kind, time, m.baseX * 0.19, m.hitFlash);
          m.hpBar?.update(m.hp, m.maxHp, camera.position);
        }
      }
      if (bossAlive) {
        if (bossHitFlash > 0) {
          bossHitFlash -= rawDt;
          bossMesh.scale.setScalar(bossBaseScale * (1 + Math.sin(bossHitFlash * 32) * 0.08));
        } else {
          bossMesh.scale.setScalar(bossBaseScale);
        }
        const bossAnimKind =
          levelSpec.bossKind === 'leshen' || levelSpec.bossKind === 'vampire'
            ? 'wraith'
            : levelSpec.bossKind;
        animateMonster3D(bossMesh, bossAnimKind, time, 0.5, bossHitFlash);
      }

      // Shadow-following Sun & Silky Camera Tracking every display frame
      sun.position.set(rPx + 16, 28, rPz + 18);
      sun.target.position.set(rPx, 0, rPz);
      sky.position.set(rPx, 0, rPz);

      const camState = camRig.update(rawDt, time, {
        px: rPx,
        py: rPy,
        pz: rPz,
        vx,
        vz,
        baseDist: isOpen ? camOrbitRef.current.dist : 16.5,
        baseHeight: isOpen ? 14.5 : Math.max(5.4, rPy + 4.4),
        baseFov: speedMag > 16 ? 54 : 48,
        baseLookX: isOpen ? rPx : rPx + facing * 3.2,
        baseLookY: rPy + 1.8,
        baseLookZ: rPz,
        orbitYaw: isOpen ? camOrbitRef.current.yaw : undefined,
        orbitPitch: isOpen ? camOrbitRef.current.pitch : undefined,
        lockTarget:
          bossAlive && Math.hypot(bossX - rPx, bossZ - rPz) < 34
            ? { x: bossX, y: 1.5, z: bossZ }
            : null,
        bankRad: isOpen ? hero.body.rotation.x * 0.15 : 0,
        isSideScroll: !isOpen,
      });
      camera.position.x = damp(camera.position.x, camState.camX, isOpen ? 11.5 : 8.5, rawDt);
      camera.position.y = damp(camera.position.y, Math.max(1.8, camState.camY), isOpen ? 11.5 : 8.5, rawDt);
      camera.position.z = damp(camera.position.z, camState.camZ, isOpen ? 11.5 : 8.5, rawDt);
      camera.lookAt(camState.lookX, camState.lookY, camState.lookZ);
      camera.rotateZ(camState.roll);
      if (Math.abs(camera.fov - camState.fov) > 0.05) {
        camera.fov = camState.fov;
        camera.updateProjectionMatrix();
      }

      // Update FX lights, bursts & shockwaves
      fxLight.intensity = Math.max(0, fxLight.intensity - rawDt * 20);
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.mesh.position.x += b.vx * rawDt;
        b.mesh.position.y += b.vy * rawDt;
        b.mesh.position.z += b.vz * rawDt;
        b.vy -= 16 * rawDt;
        b.life -= rawDt;
        b.mesh.scale.setScalar(Math.max(0.01, b.life * 1.8));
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
      fxPool.update(rawDt);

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
      if (isOpen && vpEl) {
        vpEl.removeEventListener('pointerdown', onPointerDownCam);
        vpEl.removeEventListener('wheel', onWheelCam);
        vpEl.removeEventListener('dblclick', onDblClickCam);
        vpEl.removeEventListener('contextmenu', onContextMenuCam);
      }
      if (isOpen) {
        window.removeEventListener('pointermove', onPointerMoveCam);
        window.removeEventListener('pointerup', onPointerUpCam);
      }
      styleHandlesRef.current = null;
      fxPool.dispose();
      envTarget.dispose();
      composer?.dispose();
      renderer.dispose();
    };
  }, [gameId, levelSpec, resetNonce, flashBanner, isAr]);

  const styleMeta = LEGEND_ART_STYLES.find((s) => s.id === artStyle) ?? LEGEND_ART_STYLES[0];
  const pal = BIOME_PALETTES[levelSpec.biome];
  const dangerLow = phase === 'playing' && (hud.hp < 40 || hud.timeLeft < 25);

  return (
    <div className="bg-[#09090b] border border-[#27272a] rounded-2xl overflow-hidden shadow-2xl">
      {/* Top Scenario & Live Telemetry Strip */}
      <div className="px-4 py-2.5 bg-[#020617] border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-white">
        <div className="flex flex-wrap items-center gap-3 font-code font-bold">
          <span className="inline-flex items-center gap-1 text-rose-400">
            <Heart className="w-3.5 h-3.5 fill-current" /> {hud.hp}/{hud.maxHp}
          </span>
          <span className="text-amber-300">PTS {hud.score}</span>
          <span className="inline-flex items-center gap-1 text-sky-300">
            <KeyRound className="w-3.5 h-3.5" /> {hud.puzzlesDone}/{hud.puzzlesReq}
          </span>
          <span className="inline-flex items-center gap-1 text-yellow-300">
            <Sparkles className="w-3.5 h-3.5" /> {hud.chestsOpened}/{hud.chestsTotal}
          </span>
          <span className="inline-flex items-center gap-1 text-lime-300" title={isAr ? 'الأسرى المحررون' : 'Rescued Prisoners'}>
            <Users className="w-3.5 h-3.5" /> {hud.prisonersFreed}/{hud.prisonersTotal}
          </span>
          <span className={`inline-flex items-center gap-1 ${hud.timeLeft < 30 ? 'text-rose-400' : 'text-slate-300'}`}>
            <Timer className="w-3.5 h-3.5" /> {hud.timeLeft}s
          </span>
          {hud.combo >= 2 && (
            <span className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-300">
              {hud.combo}x COMBO
            </span>
          )}
          {(hud.inWater || hud.wetness > 5) && (
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/40 text-sky-200 text-[10px]"
              title={isAr ? 'مبلل' : 'Wetness'}
            >
              <Droplets className="w-3 h-3 text-sky-300" />
              {hud.inWater ? (isAr ? 'سباحة' : 'SWIM') : `${hud.wetness}%`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {levelSpec.isOpenWorld && (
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
          )}
          {onOpenLevelSelect && (
            <button
              type="button"
              onMouseDown={preventButtonFocus}
              onClick={onOpenLevelSelect}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer"
            >
              <Map className="w-3.5 h-3.5" />
              <span>{isAr ? `مستوى ${levelSpec.level}/50` : `LVL ${levelSpec.level}/50`}</span>
            </button>
          )}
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
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main 100x WebGL Viewport */}
      <div
        ref={viewportRef}
        tabIndex={0}
        onPointerDown={() => viewportRef.current?.focus()}
        className="relative aspect-[880/490] w-full bg-[#020617] overflow-hidden outline-none"
      >
        <div ref={mountRef} className="w-full h-full" />
        <LegendStyleOverlay style={artStyle} impactFlash={impactFlash} />

        {/* Suspense Lightning & Low-HP Vignette (no backdrop-blur!) */}
        {lightningFlash && (
          <div className="pointer-events-none absolute inset-0 bg-white/40" />
        )}
        {dangerLow && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ boxShadow: 'inset 0 0 95px rgba(220,38,38,0.68)' }}
          />
        )}

        {/* Active Story Riddle Clue Strip (Bottom-Left) */}
        {phase === 'playing' && (levelSpec.riddleHintAr || levelSpec.riddleHintEn) && (
          <div className="absolute bottom-3 start-3 max-w-md flex items-start gap-2">
            <button
              type="button"
              onMouseDown={preventButtonFocus}
              onClick={() => setShowRiddle((s) => !s)}
              className="px-2.5 py-1 rounded-lg bg-slate-950/90 border border-amber-400/50 text-amber-300 text-[10px] font-black cursor-pointer shrink-0"
            >
              {isAr ? (showRiddle ? 'إخفاء اللغز' : 'لغز الفصل') : showRiddle ? 'Hide Clue' : 'Clue'}
            </button>
            {showRiddle && (
              <div className="pointer-events-none bg-slate-950/90 border border-white/15 rounded-lg px-3 py-1.5 text-[11px] leading-snug text-slate-200 shadow-lg">
                {isAr ? levelSpec.riddleHintAr : levelSpec.riddleHintEn}
              </div>
            )}
          </div>
        )}

        {/* Active Level Progress / Radar Bar inside Viewport Top */}
        {phase === 'playing' && (
          <div className="pointer-events-none absolute top-3 inset-x-3 flex items-start justify-between gap-3">
            {/* Objective Compass Pill */}
            <div className="bg-black/75 border border-white/15 rounded-xl px-3 py-1.5 text-white flex items-center gap-2 text-[11px] font-bold">
              <Compass
                className="w-4 h-4 shrink-0"
                style={{
                  color: hud.portalUnlocked ? '#facc15' : '#38bdf8',
                  transform: `rotate(${hud.compassDeg}deg)`,
                }}
              />
              <div>
                <div className="leading-none text-[10px] text-slate-400">
                  {hud.portalUnlocked
                    ? isAr ? 'البوابة مفتوحة!' : 'PORTAL OPEN'
                    : isAr ? levelSpec.puzzleGoal.labelAr : levelSpec.puzzleGoal.labelEn}
                </div>
                <div className="text-xs font-black">{hud.distToGoal}m</div>
              </div>
            </div>

            {/* Side-Scroll 100x World Map Bar OR Open-World Corner Radar */}
            {!levelSpec.isOpenWorld ? (
              <div className="hidden sm:block flex-1 max-w-md bg-black/75 border border-white/15 rounded-xl px-3 py-2">
                <div className="relative h-2 bg-white/15 rounded-full">
                  {hud.blips.map((b, i) => (
                    <span
                      key={i}
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2 h-2 rounded-full"
                      style={{
                        left: `${Math.max(2, Math.min(98, b.x * 100))}%`,
                        backgroundColor:
                          b.kind === 'portal'
                            ? '#facc15'
                            : b.kind === 'boss'
                              ? '#ef4444'
                              : b.kind === 'prisoner'
                                ? '#a3e635'
                                : b.kind === 'checkpoint'
                                  ? '#34d399'
                                  : '#38bdf8',
                      }}
                    />
                  ))}
                  <span
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white border-2 border-slate-950"
                    style={{ left: `${Math.max(2, Math.min(98, hud.heroNormX * 100))}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="relative w-20 h-20 rounded-full bg-black/75 border border-white/25 overflow-hidden">
                <div className="absolute inset-0 border border-white/10 rounded-full m-3" />
                {hud.blips.map((b, i) => (
                  <span
                    key={i}
                    className="absolute w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${50 + b.x * 42}%`,
                      top: `${50 + b.y * 42}%`,
                      backgroundColor:
                        b.kind === 'portal'
                          ? '#facc15'
                          : b.kind === 'boss'
                            ? '#f43f5e'
                            : b.kind === 'prisoner'
                              ? '#a3e635'
                              : b.kind === 'seal'
                                ? '#38bdf8'
                                : '#fb923c',
                    }}
                  />
                ))}
                <span className="absolute left-1/2 top-1/2 w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white" />
              </div>
            )}
          </div>
        )}

        {/* Boss Health Bar */}
        {phase === 'playing' && hud.bossVisible && (
          <div className="pointer-events-none absolute bottom-4 inset-x-10 flex flex-col items-center gap-1">
            <div className="flex items-center gap-1.5 text-xs font-black text-rose-400 tracking-wider uppercase drop-shadow">
              <Skull className="w-3.5 h-3.5" />
              <span>{isAr ? levelSpec.bossNameAr : levelSpec.bossNameEn}</span>
            </div>
            <div className="w-full max-w-lg h-3 rounded-full bg-black/80 border border-rose-500/60 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-rose-600 to-amber-400 transition-all duration-100"
                style={{ width: `${Math.max(0, (hud.bossHp / hud.bossMax) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Floating Action Banner */}
        {banner && (
          <div className="pointer-events-none absolute inset-x-0 top-16 flex justify-center">
            <div
              className="px-5 py-1.5 rounded-xl bg-black/85 border font-black text-lg sm:text-xl tracking-wider shadow-2xl"
              style={{ borderColor: styleMeta.accent, color: styleMeta.accent }}
            >
              {banner}
            </div>
          </div>
        )}

        {/* Cohesive Story Prologue Title Overlay */}
        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#020617]/70 flex items-center justify-center p-4 sm:p-6">
            <div
              className="max-w-xl w-full bg-[#09090b]/95 border-2 rounded-2xl p-5 sm:p-6 text-center text-white space-y-2.5 shadow-2xl"
              style={{ borderColor: styleMeta.accent }}
            >
              <div className="flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-widest" style={{ color: styleMeta.accent }}>
                <span>{isAr ? (levelSpec.sagaActAr ?? `فصل ${levelSpec.act}`) : (levelSpec.sagaActEn ?? `Act ${levelSpec.act}`)}</span>
                <span>·</span>
                <span>{isAr ? `${levelSpec.level} / 50` : `${levelSpec.level} / 50`}</span>
                <span>·</span>
                <span>{isAr ? pal.nameAr : pal.nameEn}</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black">{isAr ? levelSpec.titleAr : levelSpec.titleEn}</h2>
              {(levelSpec.prevBridgeAr || levelSpec.prevBridgeEn) && (
                <div className="px-3 py-1.5 rounded-lg bg-sky-950/65 border border-sky-400/30 text-[11px] font-semibold text-sky-200 leading-snug">
                  {isAr ? levelSpec.prevBridgeAr : levelSpec.prevBridgeEn}
                </div>
              )}
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                {isAr ? levelSpec.scenarioAr : levelSpec.scenarioEn}
              </p>
              {(levelSpec.riddleHintAr || levelSpec.riddleHintEn) && (
                <div className="px-3 py-1.5 rounded-lg bg-amber-950/45 border border-amber-400/35 text-[11px] font-bold text-amber-200 leading-snug">
                  {isAr ? levelSpec.riddleHintAr : levelSpec.riddleHintEn}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] font-bold text-slate-300 py-0.5">
                <span className="inline-flex items-center gap-1 text-rose-400">
                  <Skull className="w-3.5 h-3.5" /> {levelSpec.monsterCount} {isAr ? 'وحش' : 'Monsters'}
                </span>
                <span className="inline-flex items-center gap-1 text-orange-400">
                  <Flame className="w-3.5 h-3.5" /> {levelSpec.trapCount} {isAr ? 'فخ' : 'Traps'}
                </span>
                <span className="inline-flex items-center gap-1 text-sky-400">
                  <KeyRound className="w-3.5 h-3.5" /> {isAr ? levelSpec.puzzleGoal.labelAr : levelSpec.puzzleGoal.labelEn}
                </span>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onMouseDown={preventButtonFocus}
                  onClick={startPlaying}
                  className="inline-flex items-center gap-2 px-7 py-2.5 rounded-xl font-black text-slate-950 cursor-pointer shadow-lg"
                  style={{ backgroundColor: styleMeta.accent }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{isAr ? 'ابدأ الفصل' : 'BEGIN CHAPTER'}</span>
                </button>
                {onOpenLevelSelect && (
                  <button
                    type="button"
                    onMouseDown={preventButtonFocus}
                    onClick={onOpenLevelSelect}
                    className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                  >
                    {isAr ? 'كل 50 مستوى' : 'All 50 Levels'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Cohesive Victory Epilogue / Grand Happy Ending / Defeat Overlay */}
        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#020617]/85 flex items-center justify-center p-6">
            <div
              className={`max-w-md w-full bg-[#09090b] rounded-2xl p-6 text-center text-white space-y-3.5 ${
                phase === 'won' && levelSpec.isGrandFinale ? 'border-2 border-amber-400' : 'border border-white/15'
              }`}
            >
              {phase === 'won' && levelSpec.isGrandFinale && (
                <div className="text-[11px] font-black tracking-widest uppercase text-amber-300">
                  {isAr ? '✦ النهاية السعيدة الكبرى · اكتملت الملحمة 50/50 ✦' : '✦ GRAND HAPPY ENDING · SAGA COMPLETE 50/50 ✦'}
                </div>
              )}
              <h3 className="text-2xl font-black" style={{ color: phase === 'won' ? (levelSpec.isGrandFinale ? '#fde047' : '#34d399') : '#fb7185' }}>
                {phase === 'won'
                  ? levelSpec.isGrandFinale
                    ? isAr ? 'نصر النور السعيد إلى الأبد!' : 'ETERNAL DAWN: HAPPY ENDING!'
                    : isAr ? `اكتمل الفصل ${levelSpec.level}/50!` : `CHAPTER ${levelSpec.level}/50 CLEARED!`
                  : isAr ? 'سقطت في المعركة' : 'DEFEATED'}
              </h3>
              {phase === 'won' && (levelSpec.epilogueAr || levelSpec.epilogueEn) && (
                <p className="text-xs leading-relaxed text-amber-100 bg-amber-950/45 border border-amber-400/35 rounded-xl px-3.5 py-2">
                  {isAr ? levelSpec.epilogueAr : levelSpec.epilogueEn}
                </p>
              )}
              {phase === 'won' && !levelSpec.isGrandFinale && (levelSpec.nextHookAr || levelSpec.nextHookEn) && (
                <div className="text-[11px] font-bold text-sky-300">
                  {isAr ? levelSpec.nextHookAr : levelSpec.nextHookEn}
                </div>
              )}
              <div className="font-code text-lg font-bold text-amber-300">{hud.score} PTS</div>
              <div className="text-xs text-slate-300 flex justify-center gap-4">
                <span>{isAr ? `وحوش: ${hud.monstersSlain}` : `Slain: ${hud.monstersSlain}`}</span>
                <span>{isAr ? `كنوز: ${hud.chestsOpened}` : `Chests: ${hud.chestsOpened}`}</span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {phase === 'won' && onNextLevel && levelSpec.level < 50 && (
                  <button
                    type="button"
                    onMouseDown={preventButtonFocus}
                    onClick={onNextLevel}
                    className="px-5 py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-black cursor-pointer"
                  >
                    {isAr ? `الفصل ${levelSpec.level + 1} ←` : `Chapter ${levelSpec.level + 1} →`}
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
                  className="px-5 py-2.5 rounded-xl font-black text-slate-950 cursor-pointer"
                  style={{ backgroundColor: styleMeta.accent }}
                >
                  {isAr ? 'إعادة' : 'Retry'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Unified Action & Holdable D-Pad Controls Strip */}
      <div className="px-4 py-2.5 bg-[#020617] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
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
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-amber-400 active:text-slate-950 text-white cursor-pointer touch-none"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          {levelSpec.isOpenWorld && (
            <>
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
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-amber-400 active:text-slate-950 text-white cursor-pointer touch-none"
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
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-amber-400 active:text-slate-950 text-white cursor-pointer touch-none"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </>
          )}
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
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 active:bg-amber-400 active:text-slate-950 text-white cursor-pointer touch-none"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('primary')} className="px-3.5 py-1.5 rounded-lg bg-white/10 text-white font-bold cursor-pointer">
            {isAr ? 'قفز (Space)' : 'Jump (Space)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('attack')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-200 text-slate-950 font-black cursor-pointer">
            <Sparkles className="w-3.5 h-3.5" /> {isAr ? 'هجوم (J)' : 'Strike (J)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('special')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-orange-500 text-white font-bold cursor-pointer">
            <Flame className="w-3.5 h-3.5" /> {isAr ? 'سحر (L)' : 'Spell (L)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('super')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold cursor-pointer">
            <Shield className="w-3.5 h-3.5" /> {isAr ? `سوبر/درع (U)` : `Super/Quen (U)`}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('dash')} className="px-3.5 py-1.5 rounded-lg bg-sky-500 text-slate-950 font-bold cursor-pointer">
            {isAr ? 'اندفاع (Shift)' : 'Dash (Shift)'}
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('heal')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer">
            <Heart className="w-3.5 h-3.5" /> H
          </button>
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => triggerAction('warp')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-purple-600 text-white font-bold cursor-pointer">
            <Zap className="w-3.5 h-3.5" /> {isAr ? 'قفزة نحو الهدف (T)' : 'Warp Objective (T)'}
          </button>
        </div>
      </div>
    </div>
  );
}
