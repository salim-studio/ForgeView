import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Eye,
  Heart,
  Radio,
  RotateCcw,
  Shield,
  Shuffle,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { Language } from '../types/forge';
import {
  EnemyTankRole,
  TacticalRadioLine,
  TankClassSpec,
  TankStoryChapter,
} from '../types/tankWar3d';
import {
  buildBiomeEnvironment,
  buildBunkerTurretMesh,
  buildCompositeTankMesh,
  buildRadarTower,
  buildStrikeJetMesh,
  createShockwaveRingTexture,
  createTrackMarkTexture,
  groundHeightAt,
  ObstacleCollider,
  RadarRig,
  sampleTerrainNormal,
  TankRig,
} from '../data/tankWar3dAssets';
import {
  playArmorHitSfx,
  playBossRageRoarSfx,
  playCasJetFlyoverSfx,
  playCoaxialMgSfx,
  playLevelSfx,
  playRepairToolSfx,
  playSmokePopSfx,
  playTankCannonSfx,
  startLevelMusic,
  startTankEngineAudio,
  stopLevelMusic,
  stopTankEngineAudio,
  updateTankEngineAudio,
} from '../utils/gameAudioEngine';

// Pre-allocated math helpers outside the render loop (zero GC!)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _normal = new THREE.Vector3();
const _quatA = new THREE.Quaternion();
const _quatB = new THREE.Quaternion();
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

type ShellAmmoType = 'AP' | 'HE' | 'APCR';
type PenColor = 'green' | 'amber' | 'red' | 'none';

interface EnemyRuntime {
  id: string;
  role: EnemyTankRole;
  rig: TankRig;
  x: number;
  z: number;
  yaw: number;
  turretYaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  reloadTimer: number;
  reloadInterval: number;
  range: number;
  damage: number;
  radius: number;
  patrolRadius: number;
  homeX: number;
  homeZ: number;
  alive: boolean;
  isObjectiveTarget: boolean;
  bossEnraged: boolean;
  spawnWave: number;
  spawned: boolean;
}

interface ShellRuntime {
  mesh: THREE.Mesh;
  fromPlayer: boolean;
  ammoType: ShellAmmoType;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  blastRadius: number;
  heavy: boolean;
  isCoax?: boolean;
  life: number;
}

interface Particle3D {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  scale0: number;
  grow: number;
  isSmoke: boolean;
}

interface ArtilleryZoneRuntime {
  x: number;
  z: number;
  radius: number;
  timer: number;
  duration: number;
  ringMesh: THREE.Mesh;
}

interface SupplyDropRuntime {
  x: number;
  z: number;
  y: number;
  mesh: THREE.Group;
  collected: boolean;
}

interface ZoneRuntime {
  id: string;
  kind: string;
  label: string;
  labelAr: string;
  x: number;
  z: number;
  radius: number;
  progress: number;
  captured: boolean;
  ringMesh: THREE.Mesh;
}

interface ProjectedEnemyMarker {
  id: string;
  role: EnemyTankRole;
  leftPct: number;
  topPct: number;
  hpPct: number;
  distM: number;
  label: string;
}

interface FloatingHitCallout {
  id: number;
  text: string;
  tone: 'crit' | 'hit' | 'ricochet';
  leftPct: number;
  topPct: number;
}

interface HudState {
  hp: number;
  maxHp: number;
  reloadPct: number; // 0..100 ready
  reloadSecLeft: number;
  ammoType: ShellAmmoType;
  apcrCount: number;
  heavyReadyIn: number;
  heavyCooldown: number;
  repairReadyIn: number;
  smokeReadyIn: number;
  airstrikeReadyIn: number;
  boostEnergy: number;
  speedKmh: number;
  hullDeg: number;
  turretDeg: number;
  hitBearingDeg: number | null;
  aimDispersionPx: number;
  penIndicator: PenColor;
  targetName: string | null;
  targetDistM: number | null;
  kills: number;
  totalTargets: number;
  damageDealt: number;
  objectiveText: string;
  elapsedSec: number;
  sniperMode: boolean;
  thermalMode: boolean;
  bossHpPct: number | null;
  bossName: string | null;
  allyHpPct: number | null;
  markers: ProjectedEnemyMarker[];
  callouts: FloatingHitCallout[];
  radio: TacticalRadioLine | null;
  outcome: 'playing' | 'victory' | 'defeat';
  defeatReason: string;
}

interface TankWar3dViewportProps {
  chapter: TankStoryChapter;
  tankClass: TankClassSpec;
  language: Language;
  onExit: () => void;
  onComplete: (chapterId: string, elapsedSec: number, kills: number) => void;
  onNextChapter: (() => void) | null;
  onNewRandomBattle?: () => void;
  totalChapters?: number;
}

function getEnemyRoleStats(role: EnemyTankRole) {
  switch (role) {
    case 'scout':
      return { hull: 0x57534e, accent: 0xf59e0b, scale: 0.86, hp: 95, speed: 15.5, reload: 2.3, range: 175, dmg: 16, radius: 2.5, label: 'Light Scout', labelAr: 'استطلاع خفيف' };
    case 'striker':
      return { hull: 0x3f4f44, accent: 0xef4444, scale: 1.0, hp: 155, speed: 11.8, reload: 2.5, range: 205, dmg: 24, radius: 2.9, label: 'Medium MBT', labelAr: 'دبابة متوسطة' };
    case 'heavy':
      return { hull: 0x334155, accent: 0xdc2626, scale: 1.24, hp: 270, speed: 8.6, reload: 2.9, range: 230, dmg: 36, radius: 3.5, label: 'Heavy Panzer', labelAr: 'دبابة ثقيلة' };
    case 'artillery':
      return { hull: 0x6b4f3a, accent: 0xf97316, scale: 1.12, hp: 140, speed: 6.2, reload: 4.0, range: 320, dmg: 32, radius: 3.1, label: 'SPG Artillery', labelAr: 'مدفعية ذاتية' };
    case 'bunker':
      return { hull: 0x475569, accent: 0xe11d48, scale: 1.0, hp: 290, speed: 0, reload: 2.6, range: 235, dmg: 30, radius: 4.2, label: 'AT Pillbox', labelAr: 'مخبأ مضاد' };
    case 'boss_colossus':
      return { hull: 0x18181b, accent: 0xf97316, scale: 1.85, hp: 1320, speed: 7.2, reload: 1.9, range: 265, dmg: 42, radius: 5.4, label: 'Colossus K-99', labelAr: 'العملاق K-99' };
  }
}

function wrapAngleDiff(target: number, current: number): number {
  let d = target - current;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export const TankWar3dViewport: React.FC<TankWar3dViewportProps> = ({
  chapter,
  tankClass,
  language,
  onExit,
  onComplete,
  onNextChapter,
  onNewRandomBattle,
  totalChapters = 6,
}) => {
  const isAr = language === 'ar';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [contextLost, setContextLost] = useState(false);
  const [sessionSeed, setSessionSeed] = useState(0);

  const effectiveChapter = useMemo<TankStoryChapter>(
    () => ({
      ...chapter,
      arenaSeed: (chapter.arenaSeed ?? 101) + sessionSeed * 7919,
    }),
    [chapter, sessionSeed]
  );

  const [hud, setHud] = useState<HudState>(() => ({
    hp: tankClass.maxHp,
    maxHp: tankClass.maxHp,
    reloadPct: 100,
    reloadSecLeft: 0,
    ammoType: 'AP',
    apcrCount: 6,
    heavyReadyIn: 0,
    heavyCooldown: tankClass.heavyCooldownSec,
    repairReadyIn: 0,
    smokeReadyIn: 0,
    airstrikeReadyIn: 0,
    boostEnergy: 100,
    speedKmh: 0,
    hullDeg: 0,
    turretDeg: 0,
    hitBearingDeg: null,
    aimDispersionPx: 38,
    penIndicator: 'none',
    targetName: null,
    targetDistM: null,
    kills: 0,
    totalTargets: chapter.enemies.length,
    damageDealt: 0,
    objectiveText: isAr ? chapter.objectiveSummaryAr : chapter.objectiveSummary,
    elapsedSec: 0,
    sniperMode: false,
    thermalMode: false,
    bossHpPct: null,
    bossName: null,
    allyHpPct: chapter.hasAlliedEscort ? 100 : null,
    markers: [],
    callouts: [],
    radio: null,
    outcome: 'playing',
    defeatReason: '',
  }));

  const actionTriggerRef = useRef<{
    firePrimary: boolean;
    fireHeavy: boolean;
    fireCoaxial: boolean;
    useRepair: boolean;
    useSmoke: boolean;
    callAirstrike: boolean;
    toggleSniper: boolean;
    toggleThermal: boolean;
    selectAmmo: ShellAmmoType | null;
  }>({
    firePrimary: false,
    fireHeavy: false,
    fireCoaxial: false,
    useRepair: false,
    useSmoke: false,
    callAirstrike: false,
    toggleSniper: false,
    toggleThermal: false,
    selectAmmo: null,
  });

  useEffect(() => {
    const scale =
      chapter.biome === 'volcanic_citadel'
        ? 'boss'
        : chapter.biome === 'blizzard_radar'
          ? 'dungeon'
          : 'heroic';
    startLevelMusic(
      {
        title: chapter.title,
        bpm: chapter.biome === 'volcanic_citadel' ? 116 : 98,
        scale,
        wave: 'sawtooth',
        baseHz: chapter.biome === 'blizzard_radar' ? 185 : 196,
      },
      !muted
    );
    startTankEngineAudio(!muted);
    return () => {
      stopLevelMusic();
      stopTankEngineAudio();
    };
  }, [chapter.id, chapter.title, chapter.biome, muted]);

  const handleRestart = useCallback(() => {
    setSessionSeed((s) => s + 1);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(320, container.clientWidth || 1280);
    const height = Math.max(240, container.clientHeight || 720);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const maxAniso = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(chapter.fogColor);
    scene.fog = new THREE.FogExp2(chapter.fogColor, chapter.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(chapter.hemiSky, chapter.hemiGround, 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(chapter.sunColor, chapter.sunIntensity);
    sunLight.position.set(75, 115, 60);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 512 : 2048, isSoftwareGl ? 512 : 2048);
    sunLight.shadow.camera.near = 10;
    sunLight.shadow.camera.far = 320;
    sunLight.shadow.camera.left = -110;
    sunLight.shadow.camera.right = 110;
    sunLight.shadow.camera.top = 110;
    sunLight.shadow.camera.bottom = -110;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.62);
    rimLight.position.set(-50, 35, -60);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(56, width / height, 0.5, 1900);

    // Optional Bloom Post-Processing Pipeline on GPU only (skipped on software WebGL)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (!isSoftwareGl) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.4, 0.85);
      composer.addPass(bloomPass);
      composer.addPass(new OutputPass());
    }

    const { colliders, disposables, helicopters, wreckSmokeSpots, waterBump, windUniform } = buildBiomeEnvironment(
      scene,
      effectiveChapter,
      isSoftwareGl,
      maxAniso
    );

    const playerRig = buildCompositeTankMesh({
      hullColor: tankClass.hullColor,
      accentColor: tankClass.accentColor,
      scale: 1.06,
      role: 'player',
      isSoftwareGl,
      maxAniso,
    });
    scene.add(playerRig.root);

    let px = chapter.playerSpawn.x;
    let pz = chapter.playerSpawn.z;
    let pYaw = chapter.playerSpawn.yaw;
    let pTurretYaw = pYaw;
    let pSpeed = 0;
    let pHp = tankClass.maxHp;
    let pReload = 0;
    let pCoaxCd = 0;
    let pHeavyCd = 0;
    let pRepairCd = 0;
    let pSmokeCd = 0;
    let pAirstrikeCd = 0;
    let pBoostEnergy = 100;
    let ammoType: ShellAmmoType = 'AP';
    let apcrCount = 6;
    let aimDispersion = 0.25;
    let sniperMode = false;
    let thermalMode = false;
    let camShake = 0;
    let hullPitchKick = 0;
    let hullRollLean = 0;
    let hitAlertBearingDeg: number | null = null;
    let hitAlertTimer = 0;
    let elapsedSec = 0;
    let kills = 0;
    let damageDealt = 0;
    let outcome: 'playing' | 'victory' | 'defeat' = 'playing';
    let defeatReason = '';
    let winReported = false;
    let wave2Spawned = false;
    let wave3Spawned = false;
    let artilleryTimer = chapter.hasArtilleryEvents ? 12 : 9999;
    let supplyTimer = chapter.hasSupplyDrops ? 22 : 9999;
    let lastTrackX = px;
    let lastTrackZ = pz;
    let wreckSmokeAccum = 0;

    const calloutsState: (FloatingHitCallout & { x: number; y: number; z: number; age: number })[] = [];
    let calloutSeq = 1;

    // Track Marks Pool (Ground Decals behind moving tank)
    const trackTex = createTrackMarkTexture();
    const trackGeo = new THREE.PlaneGeometry(0.76, 1.4);
    trackGeo.rotateX(-Math.PI / 2);
    const trackMat = new THREE.MeshBasicMaterial({
      map: trackTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const trackMarks: THREE.Mesh[] = [];
    const spawnTrackPair = (tx: number, tz: number, tyaw: number) => {
      const sideX = Math.cos(tyaw) * 1.42;
      const sideZ = -Math.sin(tyaw) * 1.42;
      for (const s of [-1, 1]) {
        if (trackMarks.length > 74) {
          const old = trackMarks.shift();
          if (old) scene.remove(old);
        }
        const sx = tx + sideX * s;
        const sz = tz + sideZ * s;
        const m = new THREE.Mesh(trackGeo, trackMat);
        m.position.set(sx, groundHeightAt(chapter.biome, sx, sz) + 0.06, sz);
        m.rotation.y = tyaw;
        scene.add(m);
        trackMarks.push(m);
      }
    };

    // Shockwave Ring Pool for MWT Heavy Impacts
    const shockTex = createShockwaveRingTexture();
    const shockGeo = new THREE.PlaneGeometry(1, 1);
    shockGeo.rotateX(-Math.PI / 2);
    const shockwaves: { mesh: THREE.Mesh; age: number; maxAge: number; maxScale: number }[] = [];
    const spawnShockwave = (sx: number, sy: number, sz: number, maxScale = 12) => {
      const mat = new THREE.MeshBasicMaterial({
        map: shockTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(shockGeo, mat);
      mesh.position.set(sx, sy + 0.25, sz);
      mesh.scale.setScalar(1.2);
      scene.add(mesh);
      shockwaves.push({ mesh, age: 0, maxAge: 0.48, maxScale });
    };

    // Ambient Battlefield Weather Motes (Desert Dust / Foundry Ash / Blizzard Snow / Volcanic Sparks)
    const moteCount = 150;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 120;
      motePos[i * 3 + 1] = Math.random() * 24 + 0.5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteColor =
      chapter.biome === 'blizzard_radar'
        ? 0xe2e8f0
        : chapter.biome === 'volcanic_citadel'
          ? 0xfb923c
          : chapter.biome === 'desert_gorge'
            ? 0xfde68a
            : 0x94a3b8;
    const moteMat = new THREE.PointsMaterial({
      color: moteColor,
      size: chapter.biome === 'blizzard_radar' ? 0.45 : 0.36,
      transparent: true,
      opacity: chapter.biome === 'blizzard_radar' ? 0.85 : 0.55,
      depthWrite: false,
    });
    const weatherMotes = new THREE.Points(moteGeo, moteMat);
    weatherMotes.frustumCulled = false;
    scene.add(weatherMotes);

    const craterGeo = new THREE.CircleGeometry(2.6, 14);
    craterGeo.rotateX(-Math.PI / 2);
    const craterMat = new THREE.MeshBasicMaterial({
      color: 0x090a0f,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const craters: THREE.Mesh[] = [];

    const spawnCrater = (cx: number, cz: number, scale = 1) => {
      if (craters.length > 35) {
        const old = craters.shift();
        if (old) scene.remove(old);
      }
      const cm = new THREE.Mesh(craterGeo, craterMat);
      cm.position.set(cx, groundHeightAt(chapter.biome, cx, cz) + 0.08, cz);
      cm.scale.setScalar(scale);
      scene.add(cm);
      craters.push(cm);
    };

    let allyState: {
      rig: TankRig;
      x: number;
      z: number;
      yaw: number;
      turretYaw: number;
      hp: number;
      maxHp: number;
      reload: number;
      alive: boolean;
    } | null = null;
    if (chapter.hasAlliedEscort) {
      const aRig = buildCompositeTankMesh({
        hullColor: 0x2563eb,
        accentColor: 0x38bdf8,
        scale: 1.0,
        role: 'ally',
        isSoftwareGl,
        maxAniso,
      });
      scene.add(aRig.root);
      allyState = {
        rig: aRig,
        x: chapter.playerSpawn.x + 14,
        z: chapter.playerSpawn.z - 28,
        yaw: 0,
        turretYaw: 0,
        hp: 360,
        maxHp: 360,
        reload: 1.2,
        alive: true,
      };
    }

    const zones: ZoneRuntime[] = [];
    const radars: RadarRig[] = [];

    const ringGeo = new THREE.RingGeometry(1, 1.12, 40);
    ringGeo.rotateX(-Math.PI / 2);

    for (const zs of chapter.zones) {
      if (zs.kind === 'radar') {
        const r = buildRadarTower(zs.id, zs.x, zs.z, chapter.biome, isSoftwareGl);
        scene.add(r.group);
        radars.push(r);
        colliders.push({ x: zs.x, z: zs.z, radius: 3.1, height: 6.5, kind: 'bunker_wall' });
      } else {
        const rMat = new THREE.MeshBasicMaterial({
          color: zs.kind === 'depot' ? 0xf59e0b : 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        });
        const rMesh = new THREE.Mesh(ringGeo, rMat);
        rMesh.scale.setScalar(zs.radius);
        rMesh.position.set(zs.x, groundHeightAt(chapter.biome, zs.x, zs.z) + 0.35, zs.z);
        scene.add(rMesh);
        zones.push({
          ...zs,
          progress: 0,
          captured: false,
          ringMesh: rMesh,
        });
      }
    }

    const enemies: EnemyRuntime[] = chapter.enemies.map((sp) => {
      const st = getEnemyRoleStats(sp.role);
      const rig =
        sp.role === 'bunker'
          ? buildBunkerTurretMesh(isSoftwareGl, maxAniso)
          : buildCompositeTankMesh({
              hullColor: st.hull,
              accentColor: st.accent,
              scale: st.scale,
              role: sp.role,
              isSoftwareGl,
              maxAniso,
            });
      const spawned = sp.wave === 1;
      rig.root.visible = spawned;
      const ey = groundHeightAt(chapter.biome, sp.x, sp.z);
      rig.root.position.set(sp.x, ey, sp.z);
      scene.add(rig.root);
      if (sp.role === 'bunker') {
        colliders.push({ x: sp.x, z: sp.z, radius: 4.0, height: 4.0, kind: 'bunker_wall' });
      }
      return {
        id: sp.id,
        role: sp.role,
        rig,
        x: sp.x,
        z: sp.z,
        yaw: Math.PI,
        turretYaw: Math.PI,
        hp: st.hp,
        maxHp: st.hp,
        speed: st.speed,
        reloadTimer: 1.2 + Math.random() * 1.4,
        reloadInterval: st.reload,
        range: st.range,
        damage: st.dmg,
        radius: st.radius,
        patrolRadius: sp.patrolRadius,
        homeX: sp.x,
        homeZ: sp.z,
        alive: true,
        isObjectiveTarget: Boolean(sp.isObjectiveTarget),
        bossEnraged: false,
        spawnWave: sp.wave,
        spawned,
      };
    });

    const shells: ShellRuntime[] = [];
    const particles: Particle3D[] = [];
    const artilleryZones: ArtilleryZoneRuntime[] = [];
    const supplyDrops: SupplyDropRuntime[] = [];

    const shellGeo = new THREE.SphereGeometry(0.28, 8, 8);
    const heavyShellGeo = new THREE.SphereGeometry(0.46, 10, 10);
    const coaxShellGeo = new THREE.SphereGeometry(0.11, 6, 6);
    const bombGeo = new THREE.CapsuleGeometry(0.28, 1.1, 4, 8);
    const pShellMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const pApcrMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const pHeMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });
    const pCoaxMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
    const eShellMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const bombMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 });

    // Pooled Close Air Support (CAS) Strike Jet + Precision Bombs
    const casJetGroup = buildStrikeJetMesh();
    casJetGroup.visible = false;
    scene.add(casJetGroup);
    casJetGroup.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.isMesh) {
        if (m.geometry) disposables.push(m.geometry);
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mt of mats) {
          if (mt) disposables.push(mt);
        }
      }
    });
    let casActive = false;
    let casElapsed = 0;
    let casStartX = 0;
    let casStartZ = 0;
    let casDirX = 0;
    let casDirZ = -1;
    let casBombsDropped = 0;
    const casBombs: { mesh: THREE.Mesh; x: number; y: number; z: number; vx: number; vy: number; vz: number }[] = [];

    const partGeo = new THREE.DodecahedronGeometry(0.55, 0);
    const hazardRingGeo = new THREE.RingGeometry(0.85, 1.0, 32);
    hazardRingGeo.rotateX(-Math.PI / 2);

    const flashLight = new THREE.PointLight(0xf97316, 0, 38, 1.6);
    scene.add(flashLight);
    let flashTimer = 0;

    const shownRadioIds = new Set<string>();
    let activeRadio: TacticalRadioLine | null = null;
    let radioClearTimer = 0;

    const triggerRadioLine = (line: TacticalRadioLine) => {
      if (shownRadioIds.has(line.id)) return;
      shownRadioIds.add(line.id);
      activeRadio = line;
      radioClearTimer = 7.5;
      if (!mutedRef.current) playLevelSfx('collect', true);
    };

    const addHitCallout = (text: string, tone: 'crit' | 'hit' | 'ricochet', wx: number, wy: number, wz: number) => {
      calloutsState.push({
        id: calloutSeq++,
        text,
        tone,
        x: wx,
        y: wy + 3.2,
        z: wz,
        leftPct: 50,
        topPct: 50,
        age: 0,
      });
    };

    const spawnParticles = (
      x: number,
      y: number,
      z: number,
      colorHex: number,
      count: number,
      speedScale: number,
      isSmoke = false
    ) => {
      for (let i = 0; i < count; i++) {
        if (particles.length > 190) break;
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: isSmoke ? 0.55 : 0.95,
        });
        const m = new THREE.Mesh(partGeo, mat);
        m.position.set(x, y, z);
        const s0 = isSmoke ? 0.7 + Math.random() * 0.7 : 0.35 + Math.random() * 0.6;
        m.scale.setScalar(s0);
        scene.add(m);
        const ang = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.9) * speedScale;
        particles.push({
          mesh: m,
          vx: Math.cos(ang) * spd,
          vy: (isSmoke ? 2.5 : 4.5) + Math.random() * speedScale * 0.85,
          vz: Math.sin(ang) * spd,
          age: 0,
          maxAge: isSmoke ? 1.15 + Math.random() * 0.5 : 0.45 + Math.random() * 0.4,
          scale0: s0,
          grow: isSmoke ? 2.2 : -0.7,
          isSmoke,
        });
      }
    };

    const fireCannon = (
      rig: TankRig,
      fromPlayer: boolean,
      damage: number,
      speed: number,
      blastRadius: number,
      heavy: boolean,
      shotAmmo: ShellAmmoType = 'AP',
      spreadRad = 0
    ) => {
      rig.recoilOffset = heavy ? 0.74 : 0.48;
      rig.muzzlePoint.getWorldPosition(_v1);
      rig.turretPivot.getWorldQuaternion(_quatA);
      _v2.set(0, 0, -1).applyQuaternion(_quatA).normalize();
      if (spreadRad > 0) {
        _v2.x += (Math.random() - 0.5) * spreadRad;
        _v2.z += (Math.random() - 0.5) * spreadRad;
        _v2.normalize();
      }

      const mat = !fromPlayer
        ? eShellMat
        : shotAmmo === 'APCR' || heavy
          ? pApcrMat
          : shotAmmo === 'HE'
            ? pHeMat
            : pShellMat;

      const mesh = new THREE.Mesh(heavy ? heavyShellGeo : shellGeo, mat);
      mesh.position.copy(_v1);
      scene.add(mesh);

      shells.push({
        mesh,
        fromPlayer,
        ammoType: shotAmmo,
        x: _v1.x,
        y: _v1.y,
        z: _v1.z,
        vx: _v2.x * speed,
        vy: _v2.y * speed + (heavy ? 3.5 : 1.0),
        vz: _v2.z * speed,
        damage,
        blastRadius,
        heavy,
        life: 3.6,
      });

      spawnParticles(_v1.x, _v1.y, _v1.z, fromPlayer ? 0xfacc15 : 0xf97316, 7, 4.8);
      flashLight.position.copy(_v1);
      flashLight.intensity = heavy ? 18 : 11;
      flashTimer = 0.09;

      if (fromPlayer) {
        camShake = Math.max(camShake, heavy ? 0.65 : 0.35);
        hullPitchKick = Math.max(hullPitchKick, heavy ? 0.075 : 0.045);
        playTankCannonSfx(!mutedRef.current, heavy);
      } else {
        playLevelSfx('shoot', !mutedRef.current, 180);
      }
    };

    const fireCoaxialBurst = () => {
      playerRig.muzzlePoint.getWorldPosition(_v1);
      playerRig.turretPivot.getWorldQuaternion(_quatA);
      _v2.set(0, 0, -1).applyQuaternion(_quatA).normalize();
      _v2.x += (Math.random() - 0.5) * 0.03;
      _v2.y += (Math.random() - 0.5) * 0.015;
      _v2.z += (Math.random() - 0.5) * 0.03;
      _v2.normalize();

      const mesh = new THREE.Mesh(coaxShellGeo, pCoaxMat);
      mesh.position.copy(_v1);
      scene.add(mesh);

      shells.push({
        mesh,
        fromPlayer: true,
        ammoType: 'AP',
        x: _v1.x,
        y: _v1.y,
        z: _v1.z,
        vx: _v2.x * 205,
        vy: _v2.y * 205 + 0.5,
        vz: _v2.z * 205,
        damage: 9,
        blastRadius: 1.4,
        heavy: false,
        isCoax: true,
        life: 1.9,
      });
      flashLight.position.copy(_v1);
      flashLight.intensity = 6;
      flashTimer = 0.04;
      playCoaxialMgSfx(!mutedRef.current);
    };

    const spawnSupplyCrate = () => {
      const ang = Math.random() * Math.PI * 2;
      const dist = 35 + Math.random() * 65;
      const bound = Math.max(80, chapter.arenaRadius - 24);
      const sx = THREE.MathUtils.clamp(px + Math.cos(ang) * dist, -bound, bound);
      const sz = THREE.MathUtils.clamp(pz + Math.sin(ang) * dist, -bound, bound);
      const g = new THREE.Group();
      const crateMat = new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.75,
        roughness: 0.4,
        metalness: 0.4,
      });
      g.add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.2), crateMat));
      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.45, 18, 8),
        new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.4 })
      );
      beacon.position.y = 9;
      g.add(beacon);
      const startY = groundHeightAt(chapter.biome, sx, sz) + 34;
      g.position.set(sx, startY, sz);
      scene.add(g);
      supplyDrops.push({ x: sx, z: sz, y: startY, mesh: g, collected: false });
    };

    const spawnArtilleryRing = (tx: number, tz: number) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      });
      const rMesh = new THREE.Mesh(hazardRingGeo, mat);
      const rad = 11.5;
      rMesh.scale.setScalar(rad);
      rMesh.position.set(tx, groundHeightAt(chapter.biome, tx, tz) + 0.4, tz);
      scene.add(rMesh);
      artilleryZones.push({ x: tx, z: tz, radius: rad, timer: 0, duration: 2.3, ringMesh: rMesh });
    };

    const resolveTankObstacleCollisions = (x: number, z: number, tankRadius: number): [number, number] => {
      let nx = x;
      let nz = z;
      const dOrigin = Math.hypot(nx, nz);
      const maxR = chapter.arenaRadius - 4;
      if (dOrigin > maxR) {
        const sc = maxR / dOrigin;
        nx *= sc;
        nz *= sc;
      }
      for (const col of colliders) {
        const dx = nx - col.x;
        const dz = nz - col.z;
        const dist = Math.hypot(dx, dz);
        const minD = tankRadius + col.radius;
        if (dist < minD && dist > 0.001) {
          const push = (minD - dist) / dist;
          nx += dx * push;
          nz += dz * push;
        }
      }
      return [nx, nz];
    };

    /** Evaluate World of Tanks Directional Armor Penetration against aim direction */
    const evaluateArmorAngle = (e: EnemyRuntime, shotDirX: number, shotDirZ: number, shotAmmo: ShellAmmoType): PenColor => {
      if (shotAmmo === 'HE' || shotAmmo === 'APCR' || e.role === 'scout' || e.role === 'artillery') {
        return 'green';
      }
      // Enemy forward is (-sin(yaw), -cos(yaw))
      const eFwdX = -Math.sin(e.yaw);
      const eFwdZ = -Math.cos(e.yaw);
      // Dot between shot travel vector and enemy forward: +1 = rear shot, -1 = frontal glacis shot
      const dot = shotDirX * eFwdX + shotDirZ * eFwdZ;
      if (dot > 0.25) return 'green'; // Rear or rear-flank!
      if (dot > -0.45) return 'amber'; // Side armor
      if (e.role === 'heavy' || e.role === 'boss_colossus') return 'red'; // Thick sloped frontal armor!
      return 'amber';
    };

    const keys = new Set<string>();
    let pointerNdcX = 0;
    let pointerNdcY = 0;
    let pointerMovedRecently = false;
    let mouseDownLeft = false;
    let mouseDownMiddle = false;

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keys.add(e.code);
      if (e.code === 'Space') {
        e.preventDefault();
        actionTriggerRef.current.firePrimary = true;
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        actionTriggerRef.current.fireHeavy = true;
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        actionTriggerRef.current.fireCoaxial = true;
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        actionTriggerRef.current.useRepair = true;
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        actionTriggerRef.current.useSmoke = true;
      } else if (e.code === 'KeyB') {
        e.preventDefault();
        actionTriggerRef.current.callAirstrike = true;
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        actionTriggerRef.current.toggleSniper = true;
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        actionTriggerRef.current.toggleThermal = true;
      } else if (e.code === 'Digit1') {
        actionTriggerRef.current.selectAmmo = 'AP';
      } else if (e.code === 'Digit2') {
        actionTriggerRef.current.selectAmmo = 'HE';
      } else if (e.code === 'Digit3') {
        actionTriggerRef.current.selectAmmo = 'APCR';
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        setHudCollapsed((v) => !v);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerMovedRecently = true;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (e.button === 2) actionTriggerRef.current.fireHeavy = true;
      else if (e.button === 1) {
        e.preventDefault();
        mouseDownMiddle = true;
        actionTriggerRef.current.fireCoaxial = true;
      } else if (e.button === 0) {
        mouseDownLeft = true;
        actionTriggerRef.current.firePrimary = true;
      }
    };
    const onPointerUp = () => {
      mouseDownLeft = false;
      mouseDownMiddle = false;
    };
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 10) {
        sniperMode = e.deltaY < 0;
      }
    };
    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const onResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(240, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (composer) composer.setSize(w, h);
      if (bloomPass) bloomPass.resolution.set(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const initY = groundHeightAt(chapter.biome, px, pz);
    camera.position.set(px + Math.sin(pYaw) * 18, initY + 9.5, pz + Math.cos(pYaw) * 18);
    camera.lookAt(px, initY + 2.2, pz);

    const camPosCur = camera.position.clone();
    const camLookCur = new THREE.Vector3(px, initY + 2.2, pz);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let hudPushAccum = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const drawRadarMinimap = () => {
      const rc = radarCanvasRef.current;
      if (!rc) return;
      const ctx = rc.getContext('2d');
      if (!ctx) return;
      const w = rc.width;
      const h = rc.height;
      const cx = w * 0.5;
      const cy = h * 0.5;
      const scale = (w * 0.44) / chapter.arenaRadius;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(10, 15, 28, 0.92)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(1, 1, w - 2, h - 2);

      // WoT Grid Sectors (A1..D4 style!)
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1;
      for (let g = 1; g < 4; g++) {
        ctx.beginPath();
        ctx.moveTo((w * g) / 4, 0);
        ctx.lineTo((w * g) / 4, h);
        ctx.moveTo(0, (h * g) / 4);
        ctx.lineTo(w, (h * g) / 4);
        ctx.stroke();
      }

      // View Cone from Player Turret
      ctx.save();
      ctx.translate(cx + px * scale, cy + pz * scale);
      ctx.rotate(-pTurretYaw);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.11)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 56, -Math.PI * 0.5 - 0.38, -Math.PI * 0.5 + 0.38);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      for (const z of zones) {
        ctx.strokeStyle = z.captured ? '#10b981' : '#f59e0b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx + z.x * scale, cy + z.z * scale, Math.max(4, z.radius * scale), 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const r of radars) {
        if (r.destroyed) continue;
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(cx + r.x * scale - 3, cy + r.z * scale - 3, 6, 6);
      }
      for (const s of supplyDrops) {
        if (s.collected) continue;
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(cx + s.x * scale, cy + s.z * scale, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const az of artilleryZones) {
        ctx.strokeStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cx + az.x * scale, cy + az.z * scale, az.radius * scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const e of enemies) {
        if (!e.alive || !e.spawned) continue;
        ctx.fillStyle = e.role === 'boss_colossus' ? '#fb923c' : '#ef4444';
        ctx.beginPath();
        ctx.arc(cx + e.x * scale, cy + e.z * scale, e.role === 'boss_colossus' ? 4.8 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      if (allyState?.alive) {
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(cx + allyState.x * scale, cy + allyState.z * scale, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(cx + px * scale, cy + pz * scale);
      ctx.rotate(-pTurretYaw);
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(4.5, 4);
      ctx.lineTo(-4.5, 4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());

      if (outcome === 'playing') {
        elapsedSec += dt;

        for (const rl of chapter.radioLines) {
          if (rl.triggerAtSec !== undefined && elapsedSec >= rl.triggerAtSec) triggerRadioLine(rl);
          if (rl.triggerOnKills !== undefined && kills >= rl.triggerOnKills) triggerRadioLine(rl);
        }
        if (radioClearTimer > 0) {
          radioClearTimer -= dt;
          if (radioClearTimer <= 0) activeRadio = null;
        }

        if (actionTriggerRef.current.selectAmmo) {
          const req = actionTriggerRef.current.selectAmmo;
          actionTriggerRef.current.selectAmmo = null;
          if (req !== 'APCR' || apcrCount > 0) ammoType = req;
        }

        const turnIn = (keys.has('KeyA') ? 1 : 0) - (keys.has('KeyD') ? 1 : 0);
        const driveIn = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0);
        const boosting = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && driveIn > 0 && pBoostEnergy > 5;

        if (boosting) pBoostEnergy = Math.max(0, pBoostEnergy - dt * 36);
        else pBoostEnergy = Math.min(100, pBoostEnergy + dt * 18);

        pYaw += turnIn * tankClass.turnSpeed * dt;
        const targetSpd = driveIn * tankClass.moveSpeed * (boosting ? 1.52 : 1.0) * (driveIn < 0 ? 0.62 : 1);
        pSpeed = THREE.MathUtils.damp(pSpeed, targetSpd, 8, dt);
        updateTankEngineAudio(Math.abs(pSpeed) / tankClass.moveSpeed, boosting, !mutedRef.current);

        const moveX = -Math.sin(pYaw) * pSpeed * dt;
        const moveZ = -Math.cos(pYaw) * pSpeed * dt;
        [px, pz] = resolveTankObstacleCollisions(px + moveX, pz + moveZ, 2.9);

        const py = groundHeightAt(chapter.biome, px, pz);
        playerRig.root.position.set(px, py, pz);

        // Realistic suspension pitch & roll (acceleration squat, turning lean, cannon kick)
        hullPitchKick *= Math.pow(0.015, dt);
        const targetPitch = -driveIn * 0.025 + hullPitchKick;
        const targetRoll = turnIn * (Math.abs(pSpeed) / tankClass.moveSpeed) * 0.035;
        hullRollLean = THREE.MathUtils.damp(hullRollLean, targetRoll, 9, dt);

        sampleTerrainNormal(chapter.biome, px, pz, _normal);
        _quatA.setFromAxisAngle(_up, pYaw);
        _quatB.setFromUnitVectors(_up, _normal).multiply(_quatA);
        playerRig.hullGroup.quaternion.slerp(_quatB, Math.min(1, dt * 10));
        playerRig.hullGroup.rotateX(targetPitch);
        playerRig.hullGroup.rotateZ(hullRollLean);

        if (waterBump) {
          waterBump.offset.x = (waterBump.offset.x + dt * 0.08) % 1;
          waterBump.offset.y = (waterBump.offset.y + dt * 0.045) % 1;
        }
        windUniform.value = elapsedSec;

        if (hitAlertTimer > 0) {
          hitAlertTimer -= dt;
          if (hitAlertTimer <= 0) hitAlertBearingDeg = null;
        }

        if (Math.abs(pSpeed) > 0.3) {
          for (const tm of playerRig.treadMats) {
            if (tm.map) tm.map.offset.y -= pSpeed * dt * 0.14;
          }
          for (const wh of playerRig.wheels) {
            wh.rotation.x -= pSpeed * dt * 0.7;
          }
          if (Math.hypot(px - lastTrackX, pz - lastTrackZ) >= 1.5) {
            lastTrackX = px;
            lastTrackZ = pz;
            spawnTrackPair(px, pz, pYaw);
          }
          if (Math.random() < dt * (boosting ? 34 : 16)) {
            spawnParticles(
              px + Math.sin(pYaw) * 2.7 + (Math.random() - 0.5) * 2.2,
              py + 0.32,
              pz + Math.cos(pYaw) * 2.7 + (Math.random() - 0.5) * 2.2,
              chapter.biome === 'blizzard_radar' ? 0xdbeafe : 0xa8a29e,
              1,
              2.6,
              true
            );
          }
        }

        // Animate Aerial Patrol Helicopters & Wreck Smoke Plumes
        for (const heli of helicopters) {
          const ang = heli.phase + elapsedSec * heli.speed;
          const nx = heli.centerX + Math.cos(ang) * heli.radius;
          const nz = heli.centerZ + Math.sin(ang) * heli.radius;
          const hYaw = Math.atan2(-(nx - heli.group.position.x), -(nz - heli.group.position.z));
          heli.group.position.set(nx, heli.alt + Math.sin(elapsedSec * 1.4 + heli.phase) * 1.2, nz);
          heli.group.rotation.y = hYaw;
          heli.group.rotation.z = heli.speed > 0 ? 0.16 : -0.16;
          heli.mainRotor.rotation.y += dt * 26;
          heli.tailRotor.rotation.x += dt * 34;
        }

        wreckSmokeAccum += dt;
        if (wreckSmokeAccum >= 0.32) {
          wreckSmokeAccum = 0;
          for (const ws of wreckSmokeSpots) {
            spawnParticles(ws.x + (Math.random() - 0.5) * 1.1, ws.y, ws.z + (Math.random() - 0.5) * 1.1, 0x1e293b, 1, 2.2, true);
          }
        }

        // Update Ambient Weather Motes around Player
        const mPosAttr = moteGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          let mx = mPosAttr.getX(i) + (chapter.biome === 'blizzard_radar' ? -8 : 3.5) * dt;
          let my = mPosAttr.getY(i) + (chapter.biome === 'volcanic_citadel' ? 2.2 : chapter.biome === 'blizzard_radar' ? -5.5 : -0.4) * dt;
          let mz = mPosAttr.getZ(i) + 2.2 * dt;
          if (my < 0.3) my = 24;
          if (my > 25) my = 0.5;
          if (mx - px > 60) mx -= 120;
          if (px - mx > 60) mx += 120;
          if (mz - pz > 60) mz -= 120;
          if (pz - mz > 60) mz += 120;
          mPosAttr.setXYZ(i, mx, my, mz);
        }
        mPosAttr.needsUpdate = true;

        const prevTurretYaw = pTurretYaw;
        const manualTurretTurn = (keys.has('ArrowLeft') ? 1 : 0) - (keys.has('ArrowRight') ? 1 : 0);
        if (manualTurretTurn !== 0) {
          pointerMovedRecently = false;
          pTurretYaw += manualTurretTurn * 2.4 * dt;
        } else if (pointerMovedRecently) {
          _ndc.set(pointerNdcX, pointerNdcY);
          _raycaster.setFromCamera(_ndc, camera);
          _aimPlane.constant = -(py + 1.4);
          if (_raycaster.ray.intersectPlane(_aimPlane, _v1)) {
            const desiredYaw = Math.atan2(-(_v1.x - px), -(_v1.z - pz));
            pTurretYaw += wrapAngleDiff(desiredYaw, pTurretYaw) * Math.min(1, dt * 12);
          }
        } else {
          pTurretYaw += wrapAngleDiff(pYaw, pTurretYaw) * Math.min(1, dt * 4);
        }
        playerRig.turretPivot.rotation.y = pTurretYaw - pYaw;

        // WoT Aim Circle Dispersion Bloom Dynamics!
        const turretDelta = Math.abs(wrapAngleDiff(pTurretYaw, prevTurretYaw)) / Math.max(0.001, dt);
        const targetDispersion =
          (sniperMode ? 0.12 : 0.24) +
          (Math.abs(pSpeed) / tankClass.moveSpeed) * 0.45 +
          Math.min(0.45, turretDelta * 0.18);
        aimDispersion = THREE.MathUtils.damp(aimDispersion, targetDispersion, 5.5, dt);

        pReload = Math.max(0, pReload - dt);
        pCoaxCd = Math.max(0, pCoaxCd - dt);
        pHeavyCd = Math.max(0, pHeavyCd - dt);
        pRepairCd = Math.max(0, pRepairCd - dt);
        pSmokeCd = Math.max(0, pSmokeCd - dt);
        pAirstrikeCd = Math.max(0, pAirstrikeCd - dt);

        if (actionTriggerRef.current.toggleSniper) {
          actionTriggerRef.current.toggleSniper = false;
          sniperMode = !sniperMode;
        }
        if (actionTriggerRef.current.toggleThermal) {
          actionTriggerRef.current.toggleThermal = false;
          thermalMode = !thermalMode;
        }

        if ((actionTriggerRef.current.firePrimary || mouseDownLeft) && pReload <= 0) {
          actionTriggerRef.current.firePrimary = false;
          pReload = tankClass.reloadSec;
          const useAmmo: ShellAmmoType = ammoType === 'APCR' && apcrCount <= 0 ? 'AP' : ammoType;
          if (useAmmo === 'APCR') {
            apcrCount -= 1;
            if (apcrCount <= 0) ammoType = 'AP';
          }
          const dmg =
            useAmmo === 'APCR'
              ? Math.round(tankClass.cannonDamage * 1.35)
              : useAmmo === 'HE'
                ? Math.round(tankClass.cannonDamage * 0.92)
                : tankClass.cannonDamage;
          const spd = useAmmo === 'APCR' ? 185 : useAmmo === 'HE' ? 122 : 148;
          const rad = useAmmo === 'HE' ? 8.6 : 4.2;
          fireCannon(playerRig, true, dmg, spd, rad, false, useAmmo, aimDispersion * 0.04);
          aimDispersion = Math.min(1.0, aimDispersion + 0.35);
        } else {
          actionTriggerRef.current.firePrimary = false;
        }

        if ((actionTriggerRef.current.fireCoaxial || keys.has('KeyV') || mouseDownMiddle) && pCoaxCd <= 0) {
          actionTriggerRef.current.fireCoaxial = false;
          pCoaxCd = 0.11;
          fireCoaxialBurst();
        } else {
          actionTriggerRef.current.fireCoaxial = false;
        }

        if (actionTriggerRef.current.fireHeavy && pHeavyCd <= 0) {
          actionTriggerRef.current.fireHeavy = false;
          pHeavyCd = tankClass.heavyCooldownSec;
          fireCannon(playerRig, true, tankClass.heavyDamage, 132, 9.2, true, 'HE', aimDispersion * 0.02);
          aimDispersion = Math.min(1.0, aimDispersion + 0.5);
        } else {
          actionTriggerRef.current.fireHeavy = false;
        }

        if (actionTriggerRef.current.useRepair && pRepairCd <= 0) {
          actionTriggerRef.current.useRepair = false;
          pRepairCd = 11;
          pHp = Math.min(tankClass.maxHp, pHp + Math.round(tankClass.maxHp * 0.3));
          spawnParticles(px, py + 1.4, pz, 0xe2e8f0, 20, 4.8, true);
          playRepairToolSfx(!mutedRef.current);
        } else {
          actionTriggerRef.current.useRepair = false;
        }

        if (actionTriggerRef.current.useSmoke && pSmokeCd <= 0) {
          actionTriggerRef.current.useSmoke = false;
          pSmokeCd = 10;
          const fwdX = -Math.sin(pTurretYaw);
          const fwdZ = -Math.cos(pTurretYaw);
          for (let s = 0; s < 5; s++) {
            const sx = px + fwdX * (4 + s * 1.8) + (Math.random() - 0.5) * 4.5;
            const sz = pz + fwdZ * (4 + s * 1.8) + (Math.random() - 0.5) * 4.5;
            spawnParticles(sx, py + 1.3, sz, 0xcbd5e1, 6, 3.2, true);
          }
          playSmokePopSfx(!mutedRef.current);
        } else {
          actionTriggerRef.current.useSmoke = false;
        }

        // [B] Close Air Support (CAS) Strike Jet Run
        if (actionTriggerRef.current.callAirstrike && pAirstrikeCd <= 0 && !casActive) {
          actionTriggerRef.current.callAirstrike = false;
          pAirstrikeCd = 22;
          casActive = true;
          casElapsed = 0;
          casBombsDropped = 0;
          casDirX = -Math.sin(pTurretYaw);
          casDirZ = -Math.cos(pTurretYaw);
          const targetCenterX = px + casDirX * 38;
          const targetCenterZ = pz + casDirZ * 38;
          casStartX = targetCenterX - casDirX * 140;
          casStartZ = targetCenterZ - casDirZ * 140;
          casJetGroup.position.set(casStartX, 42, casStartZ);
          casJetGroup.rotation.set(0, pTurretYaw, 0);
          casJetGroup.visible = true;
          playCasJetFlyoverSfx(!mutedRef.current);
        } else {
          actionTriggerRef.current.callAirstrike = false;
        }

        if (casActive) {
          casElapsed += dt;
          const jetDist = casElapsed * 92;
          const jx = casStartX + casDirX * jetDist;
          const jz = casStartZ + casDirZ * jetDist;
          casJetGroup.position.set(jx, 42, jz);
          if (Math.random() < dt * 45) {
            spawnParticles(jx - casDirX * 5.2, 42.1, jz - casDirZ * 5.2, 0xe2e8f0, 1, 1.5, true);
          }
          const dropDistances = [122, 140, 158];
          while (casBombsDropped < 3 && jetDist >= dropDistances[casBombsDropped]) {
            casBombsDropped += 1;
            const bm = new THREE.Mesh(bombGeo, bombMat);
            bm.position.set(jx, 40.5, jz);
            bm.rotation.x = Math.PI * 0.5;
            scene.add(bm);
            casBombs.push({
              mesh: bm,
              x: jx,
              y: 40.5,
              z: jz,
              vx: casDirX * 22,
              vy: -6,
              vz: casDirZ * 22,
            });
          }
          if (casElapsed >= 3.2) {
            casActive = false;
            casJetGroup.visible = false;
          }
        }

        for (let i = casBombs.length - 1; i >= 0; i--) {
          const b = casBombs[i];
          b.vy -= 28 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          b.z += b.vz * dt;
          b.mesh.position.set(b.x, b.y, b.z);
          const gy = groundHeightAt(chapter.biome, b.x, b.z);
          if (b.y <= gy + 0.3) {
            spawnCrater(b.x, b.z, 2.0);
            spawnShockwave(b.x, gy, b.z, 19);
            spawnParticles(b.x, gy + 1.5, b.z, 0xf97316, 28, 11);
            spawnParticles(b.x, gy + 2.5, b.z, 0x1e293b, 14, 5, true);
            camShake = Math.max(camShake, 0.9);
            playLevelSfx('boom', !mutedRef.current);

            for (const e of enemies) {
              if (!e.alive || !e.spawned) continue;
              if (Math.hypot(b.x - e.x, b.z - e.z) <= 16 + e.radius) {
                const dmg = 135;
                e.hp -= dmg;
                damageDealt += dmg;
                const ey = groundHeightAt(chapter.biome, e.x, e.z);
                addHitCallout(`CAS -${dmg}`, 'crit', e.x, ey, e.z);
                if (e.hp <= 0) {
                  e.alive = false;
                  kills += 1;
                  for (const am of e.rig.armorMeshes) {
                    const m = am.material as THREE.MeshStandardMaterial;
                    m.color.setHex(0x18181b);
                    m.emissive.setHex(0x000000);
                    m.roughness = 0.92;
                    m.metalness = 0.25;
                  }
                  e.rig.hullGroup.rotation.z = 0.09;
                  e.rig.turretPivot.rotation.z = -0.14;
                  wreckSmokeSpots.push({ x: e.x, y: ey + 1.8, z: e.z });
                  spawnCrater(e.x, e.z, e.role === 'boss_colossus' ? 2.4 : 1.45);
                  spawnShockwave(e.x, ey, e.z, e.role === 'boss_colossus' ? 20 : 12);
                }
              }
            }
            for (const r of radars) {
              if (!r.destroyed && Math.hypot(b.x - r.x, b.z - r.z) <= 16) {
                r.hp -= 140;
                damageDealt += 140;
                if (r.hp <= 0) {
                  r.destroyed = true;
                  r.dishPivot.visible = false;
                  (r.beaconMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
                }
              }
            }
            scene.remove(b.mesh);
            casBombs.splice(i, 1);
          }
        }

        playerRig.recoilOffset *= Math.pow(0.002, dt);
        playerRig.barrelRecoil.position.z = -1.2 + playerRig.recoilOffset;

        const camBack = sniperMode ? 3.8 : 17.2 + Math.abs(pSpeed) * 0.14;
        const camUp = sniperMode ? 3.45 : 8.6;
        const camTargetYaw = sniperMode ? pTurretYaw : pYaw * 0.65 + pTurretYaw * 0.35;

        _v1.set(px + Math.sin(camTargetYaw) * camBack, py + camUp, pz + Math.cos(camTargetYaw) * camBack);
        const lookDist = sniperMode ? 38 : 11;
        _v2.set(px - Math.sin(pTurretYaw) * lookDist, py + (sniperMode ? 2.1 : 2.3), pz - Math.cos(pTurretYaw) * lookDist);

        const dampRate = sniperMode ? 14 : 7.5;
        camPosCur.x = THREE.MathUtils.damp(camPosCur.x, _v1.x, dampRate, dt);
        camPosCur.y = THREE.MathUtils.damp(camPosCur.y, Math.max(py + 2.4, _v1.y), dampRate, dt);
        camPosCur.z = THREE.MathUtils.damp(camPosCur.z, _v1.z, dampRate, dt);
        camLookCur.lerp(_v2, Math.min(1, dt * 11));

        camShake *= Math.pow(0.005, dt);
        camera.position.set(
          camPosCur.x + (Math.random() - 0.5) * camShake,
          camPosCur.y + (Math.random() - 0.5) * camShake,
          camPosCur.z + (Math.random() - 0.5) * camShake
        );
        camera.lookAt(camLookCur);

        const targetFov = sniperMode ? 30 : boosting ? 66 : 56;
        if (Math.abs(camera.fov - targetFov) > 0.05) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 9, dt);
          camera.updateProjectionMatrix();
        }

        sunLight.position.set(px + 75, 115, pz + 60);
        sunLight.target.position.set(px, py, pz);

        if (allyState?.alive) {
          const wp = zones[0] ?? { x: 0, z: -120 };
          if (Math.hypot(wp.x - allyState.x, wp.z - allyState.z) > 6.5) {
            const desiredY = Math.atan2(-(wp.x - allyState.x), -(wp.z - allyState.z));
            allyState.yaw += wrapAngleDiff(desiredY, allyState.yaw) * Math.min(1, dt * 1.5);
            const aSpd = 11.5;
            allyState.x += -Math.sin(allyState.yaw) * aSpd * dt;
            allyState.z += -Math.cos(allyState.yaw) * aSpd * dt;
            for (const tm of allyState.rig.treadMats) {
              if (tm.map) tm.map.offset.y -= aSpd * dt * 0.14;
            }
          }
          const ay = groundHeightAt(chapter.biome, allyState.x, allyState.z);
          allyState.rig.root.position.set(allyState.x, ay, allyState.z);
          allyState.rig.hullGroup.rotation.y = allyState.yaw;

          let nearest: EnemyRuntime | null = null;
          let bestD = 185;
          for (const e of enemies) {
            if (!e.alive || !e.spawned) continue;
            const d = Math.hypot(e.x - allyState.x, e.z - allyState.z);
            if (d < bestD) {
              bestD = d;
              nearest = e;
            }
          }
          if (nearest) {
            const ty = Math.atan2(-(nearest.x - allyState.x), -(nearest.z - allyState.z));
            allyState.turretYaw += wrapAngleDiff(ty, allyState.turretYaw) * Math.min(1, dt * 4);
            allyState.rig.turretPivot.rotation.y = allyState.turretYaw - allyState.yaw;
            allyState.reload -= dt;
            if (allyState.reload <= 0) {
              allyState.reload = 2.1;
              fireCannon(allyState.rig, true, 36, 135, 3.8, false);
            }
          }
          allyState.rig.recoilOffset *= Math.pow(0.002, dt);
          allyState.rig.barrelRecoil.position.z = -1.2 + allyState.rig.recoilOffset;
        }

        for (const z of zones) {
          if (z.kind === 'depot' && !z.captured) {
            if (Math.hypot(px - z.x, pz - z.z) <= z.radius) {
              z.progress = Math.min(100, z.progress + dt * 26);
              if (z.progress >= 100) {
                z.captured = true;
                (z.ringMesh.material as THREE.MeshBasicMaterial).color.setHex(0x10b981);
                spawnParticles(z.x, groundHeightAt(chapter.biome, z.x, z.z) + 1.5, z.z, 0x10b981, 20, 6);
                playLevelSfx('levelup', !mutedRef.current);
              }
            }
          }
          z.ringMesh.rotation.y += dt * 0.7;
        }
        for (const r of radars) {
          if (!r.destroyed) r.dishPivot.rotation.y += dt * 1.4;
        }

        const aliveWave1 = enemies.filter((e) => e.spawnWave === 1 && e.alive).length;
        const totalWave1 = enemies.filter((e) => e.spawnWave === 1).length;
        const killedRatio = enemies.length > 0 ? kills / enemies.length : 0;

        for (const rl of chapter.radioLines) {
          if (rl.triggerOnProgress !== undefined) {
            const boss = enemies.find((e) => e.role === 'boss_colossus');
            const progressMetric = boss
              ? 1 - boss.hp / boss.maxHp
              : radars.length > 0
                ? radars.filter((r) => r.destroyed).length / radars.length
                : killedRatio;
            if (progressMetric >= rl.triggerOnProgress) triggerRadioLine(rl);
          }
        }

        if (!wave2Spawned && (aliveWave1 <= Math.max(1, totalWave1 - 2) || elapsedSec > 32)) {
          wave2Spawned = true;
          for (const e of enemies) {
            if (e.spawnWave === 2) {
              e.spawned = true;
              e.rig.root.visible = true;
              spawnParticles(e.x, groundHeightAt(chapter.biome, e.x, e.z) + 1.5, e.z, 0xf97316, 14, 5);
            }
          }
        }
        if (!wave3Spawned && kills >= Math.max(3, enemies.length - 2)) {
          wave3Spawned = true;
          for (const e of enemies) {
            if (e.spawnWave === 3) {
              e.spawned = true;
              e.rig.root.visible = true;
            }
          }
        }

        if (chapter.hasArtilleryEvents) {
          artilleryTimer -= dt;
          if (artilleryTimer <= 0) {
            artilleryTimer = chapter.biome === 'volcanic_citadel' ? 7.5 : 10.5;
            spawnArtilleryRing(px + (Math.random() - 0.5) * 14, pz + (Math.random() - 0.5) * 14);
          }
        }
        for (let i = artilleryZones.length - 1; i >= 0; i--) {
          const az = artilleryZones[i];
          az.timer += dt;
          const p = az.timer / az.duration;
          az.ringMesh.scale.setScalar(az.radius * (0.45 + 0.55 * p));
          if (az.timer >= az.duration) {
            const gy = groundHeightAt(chapter.biome, az.x, az.z);
            spawnParticles(az.x, gy + 1.2, az.z, 0xf97316, 24, 9);
            spawnParticles(az.x, gy + 1.8, az.z, 0x334155, 12, 4, true);
            spawnShockwave(az.x, gy, az.z, az.radius * 1.45);
            spawnCrater(az.x, az.z, 1.5);
            playLevelSfx('boom', !mutedRef.current);
            if (Math.hypot(px - az.x, pz - az.z) <= az.radius) {
              pHp -= Math.round(36 / tankClass.armorScale);
              camShake = 0.85;
            }
            scene.remove(az.ringMesh);
            (az.ringMesh.material as THREE.Material).dispose();
            artilleryZones.splice(i, 1);
          }
        }

        if (chapter.hasSupplyDrops) {
          supplyTimer -= dt;
          if (supplyTimer <= 0) {
            supplyTimer = 26;
            spawnSupplyCrate();
          }
        }
        for (let i = supplyDrops.length - 1; i >= 0; i--) {
          const sd = supplyDrops[i];
          const gy = groundHeightAt(chapter.biome, sd.x, sd.z) + 1.1;
          sd.y = Math.max(gy, sd.y - dt * 11);
          sd.mesh.position.y = sd.y;
          sd.mesh.rotation.y += dt * 1.4;
          if (Math.hypot(px - sd.x, pz - sd.z) < 4.5 && sd.y < gy + 2.5) {
            sd.collected = true;
            pHp = Math.min(tankClass.maxHp, pHp + 115);
            pHeavyCd = 0;
            apcrCount = Math.min(10, apcrCount + 4);
            spawnParticles(sd.x, gy + 1, sd.z, 0x34d399, 18, 5);
            playLevelSfx('collect', !mutedRef.current);
            scene.remove(sd.mesh);
            supplyDrops.splice(i, 1);
          }
        }

        for (const e of enemies) {
          if (!e.alive || !e.spawned) continue;

          if (e.role === 'boss_colossus' && !e.bossEnraged && e.hp < e.maxHp * 0.5) {
            e.bossEnraged = true;
            e.reloadInterval = 1.25;
            e.speed = 7.4;
            playBossRageRoarSfx(!mutedRef.current);
            spawnParticles(e.x, groundHeightAt(chapter.biome, e.x, e.z) + 2, e.z, 0xf97316, 26, 8);
          }

          let tx = px;
          let tz = pz;
          if (allyState?.alive && Math.hypot(allyState.x - e.x, allyState.z - e.z) < Math.hypot(px - e.x, pz - e.z) * 0.78) {
            tx = allyState.x;
            tz = allyState.z;
          }
          const dx = tx - e.x;
          const dz = tz - e.z;
          const dist = Math.hypot(dx, dz);

          if (e.speed > 0 && dist > 22) {
            const desiredHullYaw = Math.atan2(-dx, -dz);
            e.yaw += wrapAngleDiff(desiredHullYaw, e.yaw) * Math.min(1, dt * 1.8);
            const mvX = -Math.sin(e.yaw) * e.speed * dt;
            const mvZ = -Math.cos(e.yaw) * e.speed * dt;
            [e.x, e.z] = resolveTankObstacleCollisions(e.x + mvX, e.z + mvZ, e.radius);
            for (const tm of e.rig.treadMats) {
              if (tm.map) tm.map.offset.y -= e.speed * dt * 0.12;
            }
          }

          const ey = groundHeightAt(chapter.biome, e.x, e.z);
          e.rig.root.position.set(e.x, ey, e.z);
          sampleTerrainNormal(chapter.biome, e.x, e.z, _normal);
          _quatA.setFromAxisAngle(_up, e.yaw);
          _quatB.setFromUnitVectors(_up, _normal).multiply(_quatA);
          e.rig.hullGroup.quaternion.slerp(_quatB, Math.min(1, dt * 8));

          const aimYaw = Math.atan2(-dx, -dz);
          e.turretYaw += wrapAngleDiff(aimYaw, e.turretYaw) * Math.min(1, dt * 3.2);
          e.rig.turretPivot.rotation.y = e.turretYaw - e.yaw;

          e.reloadTimer -= dt;
          if (dist < e.range && e.reloadTimer <= 0) {
            e.reloadTimer = e.reloadInterval + Math.random() * 0.6;
            fireCannon(e.rig, false, e.damage, e.role === 'artillery' ? 105 : 126, 3.8, e.role === 'boss_colossus');
          }

          e.rig.recoilOffset *= Math.pow(0.002, dt);
          e.rig.barrelRecoil.position.z = -1.2 + e.rig.recoilOffset;
          if (e.rig.hitFlashTimer > 0) {
            e.rig.hitFlashTimer -= dt;
            if (e.rig.hitFlashTimer <= 0) {
              for (const am of e.rig.armorMeshes) {
                (am.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
              }
            }
          }
        }

        // Projectiles & Directional Armor Penetration + Shell Tracer Smoke Trails
        for (let i = shells.length - 1; i >= 0; i--) {
          const sh = shells[i];
          sh.life -= dt;
          sh.vy -= 9.8 * dt;
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.z += sh.vz * dt;
          sh.mesh.position.set(sh.x, sh.y, sh.z);

          if (Math.random() < dt * 28 && !sh.isCoax) {
            spawnParticles(sh.x, sh.y, sh.z, sh.heavy ? 0xfdba74 : 0x94a3b8, 1, 0.7, true);
          }

          let hit = sh.life <= 0 || sh.y <= groundHeightAt(chapter.biome, sh.x, sh.z);
          if (!hit) {
            for (const col of colliders) {
              if (Math.hypot(sh.x - col.x, sh.z - col.z) < col.radius && sh.y < groundHeightAt(chapter.biome, col.x, col.z) + col.height) {
                hit = true;
                break;
              }
            }
          }
          if (!hit && sh.fromPlayer) {
            for (const e of enemies) {
              if (!e.alive || !e.spawned) continue;
              const ey = groundHeightAt(chapter.biome, e.x, e.z);
              if (Math.hypot(sh.x - e.x, sh.z - e.z) < e.radius + 0.6 && sh.y < ey + 4.8) {
                hit = true;
                break;
              }
            }
            if (!hit) {
              for (const r of radars) {
                if (r.destroyed) continue;
                const ry = groundHeightAt(chapter.biome, r.x, r.z);
                if (Math.hypot(sh.x - r.x, sh.z - r.z) < 3.4 && sh.y < ry + 7.5) {
                  hit = true;
                  break;
                }
              }
            }
          }
          if (!hit && !sh.fromPlayer) {
            if (Math.hypot(sh.x - px, sh.z - pz) < 2.9 && sh.y < py + 3.2) hit = true;
            if (!hit && allyState?.alive && Math.hypot(sh.x - allyState.x, sh.z - allyState.z) < 2.9) hit = true;
          }

          if (hit) {
            const impactY = Math.max(sh.y, groundHeightAt(chapter.biome, sh.x, sh.z) + 0.4);
            spawnParticles(sh.x, impactY, sh.z, sh.isCoax ? 0xfef08a : sh.heavy ? 0x38bdf8 : 0xf97316, sh.isCoax ? 3 : sh.heavy ? 20 : 10, sh.isCoax ? 3 : sh.heavy ? 8 : 5);
            if (!sh.isCoax) {
              spawnParticles(sh.x, impactY + 0.4, sh.z, 0x334155, 6, 3.5, true);
            }
            if (sh.heavy || sh.ammoType === 'HE') {
              spawnCrater(sh.x, sh.z, sh.heavy ? 1.25 : 0.9);
              spawnShockwave(sh.x, impactY - 0.3, sh.z, sh.heavy ? 12 : 7.5);
            }

            if (sh.fromPlayer) {
              const sLen = Math.hypot(sh.vx, sh.vz) || 1;
              const dirX = sh.vx / sLen;
              const dirZ = sh.vz / sLen;

              for (const e of enemies) {
                if (!e.alive || !e.spawned) continue;
                const d = Math.hypot(sh.x - e.x, sh.z - e.z);
                if (d <= sh.blastRadius + e.radius) {
                  const pen = evaluateArmorAngle(e, dirX, dirZ, sh.ammoType);
                  const mult = pen === 'green' ? 1.3 : pen === 'red' ? 0.55 : 1.0;
                  const finalDmg = Math.round(sh.damage * mult);
                  e.hp -= finalDmg;
                  damageDealt += finalDmg;
                  e.rig.hitFlashTimer = 0.12;
                  for (const am of e.rig.armorMeshes) {
                    (am.material as THREE.MeshStandardMaterial).emissive.setHex(pen === 'red' ? 0x475569 : 0x7c2d12);
                  }
                  const ey = groundHeightAt(chapter.biome, e.x, e.z);
                  addHitCallout(
                    pen === 'red'
                      ? `${isAr ? 'ارتداد' : 'RICOCHET'} -${finalDmg}`
                      : pen === 'green'
                        ? `${isAr ? 'اختراق!' : 'PENETRATION!'} -${finalDmg}`
                        : `-${finalDmg}`,
                    pen === 'red' ? 'ricochet' : pen === 'green' ? 'crit' : 'hit',
                    e.x,
                    ey,
                    e.z
                  );

                  if (e.hp <= 0) {
                    e.alive = false;
                    kills += 1;
                    // Turn destroyed enemy into a charred, smoldering tank wreck on the battlefield!
                    for (const am of e.rig.armorMeshes) {
                      const m = am.material as THREE.MeshStandardMaterial;
                      m.color.setHex(0x18181b);
                      m.emissive.setHex(0x000000);
                      m.roughness = 0.92;
                      m.metalness = 0.25;
                    }
                    e.rig.hullGroup.rotation.z = 0.09;
                    e.rig.turretPivot.rotation.z = -0.14;
                    wreckSmokeSpots.push({ x: e.x, y: ey + 1.8, z: e.z });

                    spawnCrater(e.x, e.z, e.role === 'boss_colossus' ? 2.4 : 1.45);
                    spawnShockwave(e.x, ey, e.z, e.role === 'boss_colossus' ? 20 : 12);
                    spawnParticles(e.x, ey + 1.5, e.z, 0xf97316, 30, 10);
                    spawnParticles(e.x, ey + 2.2, e.z, 0x1e293b, 18, 5, true);
                    playLevelSfx('boom', !mutedRef.current);
                    camShake = Math.max(camShake, e.role === 'boss_colossus' ? 1.4 : 0.6);
                  } else {
                    playArmorHitSfx(pen === 'red' ? 'ricochet' : 'penetration', !mutedRef.current);
                  }
                }
              }
              for (const r of radars) {
                if (r.destroyed) continue;
                if (Math.hypot(sh.x - r.x, sh.z - r.z) <= sh.blastRadius + 3.2) {
                  r.hp -= sh.damage;
                  damageDealt += sh.damage;
                  if (r.hp <= 0) {
                    r.destroyed = true;
                    r.dishPivot.visible = false;
                    (r.beaconMesh.material as THREE.MeshStandardMaterial).emissive.setHex(0x000000);
                    const gy = groundHeightAt(chapter.biome, r.x, r.z);
                    spawnShockwave(r.x, gy, r.z, 13);
                    spawnParticles(r.x, gy + 4, r.z, 0x38bdf8, 24, 9);
                    playLevelSfx('boom', !mutedRef.current);
                  }
                }
              }
            } else {
              if (Math.hypot(sh.x - px, sh.z - pz) <= sh.blastRadius + 2.8) {
                pHp -= Math.round(sh.damage / tankClass.armorScale);
                camShake = Math.max(camShake, 0.55);
                // Compute incoming direction relative to player's turret aim
                const incYaw = Math.atan2(sh.vx, sh.vz);
                hitAlertBearingDeg = Math.round((wrapAngleDiff(incYaw, pTurretYaw) * 180) / Math.PI);
                hitAlertTimer = 1.4;
                playArmorHitSfx('incoming', !mutedRef.current);
              }
              if (allyState?.alive && Math.hypot(sh.x - allyState.x, sh.z - allyState.z) <= sh.blastRadius + 2.8) {
                allyState.hp -= sh.damage;
                if (allyState.hp <= 0) {
                  allyState.alive = false;
                  allyState.rig.root.visible = false;
                  spawnParticles(allyState.x, groundHeightAt(chapter.biome, allyState.x, allyState.z) + 1.5, allyState.z, 0xf97316, 22, 8);
                }
              }
            }
            scene.remove(sh.mesh);
            shells.splice(i, 1);
          }
        }

        if (flashTimer > 0) {
          flashTimer -= dt;
          if (flashTimer <= 0) flashLight.intensity = 0;
        }
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.age += dt;
          const p = sw.age / sw.maxAge;
          if (p >= 1) {
            scene.remove(sw.mesh);
            (sw.mesh.material as THREE.Material).dispose();
            shockwaves.splice(i, 1);
            continue;
          }
          sw.mesh.scale.setScalar(1.2 + sw.maxScale * p);
          (sw.mesh.material as THREE.MeshBasicMaterial).opacity = 0.88 * (1 - p);
        }
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.age += dt;
          const p = pt.age / pt.maxAge;
          if (p >= 1) {
            scene.remove(pt.mesh);
            (pt.mesh.material as THREE.Material).dispose();
            particles.splice(i, 1);
            continue;
          }
          if (!pt.isSmoke) pt.vy -= 14 * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          pt.mesh.scale.setScalar(Math.max(0.05, pt.scale0 + pt.grow * p));
          (pt.mesh.material as THREE.MeshBasicMaterial).opacity = (pt.isSmoke ? 0.55 : 0.95) * (1 - p);
        }

        for (let i = calloutsState.length - 1; i >= 0; i--) {
          calloutsState[i].age += dt;
          calloutsState[i].y += dt * 2.2;
          if (calloutsState[i].age > 1.05) calloutsState.splice(i, 1);
        }

        if (pHp <= 0) {
          pHp = 0;
          outcome = 'defeat';
          defeatReason = isAr ? 'تحطمت مركبتك المدرعة تحت النيران المعادية.' : 'Your armored tank was destroyed in combat.';
        } else if (chapter.hasAlliedEscort && allyState && !allyState.alive) {
          outcome = 'defeat';
          defeatReason = isAr ? 'تدمرت الدبابة المرافقة قبل تأمين الجسر.' : 'The allied escort convoy tank was destroyed.';
        } else {
          let missionWon = false;
          if (chapter.objectiveKind === 'capture_zones') {
            missionWon = zones.every((z) => z.captured) && enemies.filter((e) => e.isObjectiveTarget).every((e) => !e.alive);
          } else if (chapter.objectiveKind === 'disable_radars') {
            missionWon = radars.every((r) => r.destroyed);
          } else if (chapter.objectiveKind === 'defeat_boss') {
            const boss = enemies.find((e) => e.role === 'boss_colossus');
            missionWon = Boolean(boss && !boss.alive);
          } else {
            missionWon = enemies.every((e) => !e.alive);
          }
          if (missionWon && !winReported) {
            winReported = true;
            outcome = 'victory';
            playLevelSfx('levelup', !mutedRef.current);
            onComplete(chapter.id, Math.round(elapsedSec), kills);
          }
        }
      } else {
        updateTankEngineAudio(0, false, false);
      }

      if (composer) composer.render();
      else renderer.render(scene, camera);

      hudPushAccum += dt;
      if (hudPushAccum >= 0.06 || outcome !== 'playing') {
        hudPushAccum = 0;
        drawRadarMinimap();

        // Check turret aim penetration indicator & project visible enemy HP markers
        const aimDirX = -Math.sin(pTurretYaw);
        const aimDirZ = -Math.cos(pTurretYaw);
        let penIndicator: PenColor = 'none';
        let targetName: string | null = null;
        let targetDistM: number | null = null;
        let bestAimDist = 420;

        const markers: ProjectedEnemyMarker[] = [];
        for (const e of enemies) {
          if (!e.alive || !e.spawned) continue;
          const ey = groundHeightAt(chapter.biome, e.x, e.z);
          _v1.set(e.x, ey + (e.role === 'boss_colossus' ? 7.4 : 4.2), e.z);
          _v1.project(camera);
          if (_v1.z > 0 && _v1.z < 1 && Math.abs(_v1.x) <= 0.94 && Math.abs(_v1.y) <= 0.9) {
            const st = getEnemyRoleStats(e.role);
            markers.push({
              id: e.id,
              role: e.role,
              leftPct: (_v1.x * 0.5 + 0.5) * 100,
              topPct: (-_v1.y * 0.5 + 0.5) * 100,
              hpPct: Math.max(0, Math.round((e.hp / e.maxHp) * 100)),
              distM: Math.round(Math.hypot(e.x - px, e.z - pz) * 2.5),
              label: isAr ? st.labelAr : st.label,
            });
          }

          // Line-to-enemy perpendicular check along turret line
          const ex = e.x - px;
          const ez = e.z - pz;
          const proj = ex * aimDirX + ez * aimDirZ;
          if (proj > 4 && proj < bestAimDist) {
            const perp = Math.abs(ex * aimDirZ - ez * aimDirX);
            if (perp <= e.radius + 1.4) {
              bestAimDist = proj;
              penIndicator = evaluateArmorAngle(e, aimDirX, aimDirZ, ammoType);
              const st = getEnemyRoleStats(e.role);
              targetName = isAr ? st.labelAr : st.label;
              targetDistM = Math.round(proj * 2.5);
            }
          }
        }

        const projectedCallouts: FloatingHitCallout[] = [];
        for (const c of calloutsState) {
          _v1.set(c.x, c.y, c.z).project(camera);
          if (_v1.z > 0 && _v1.z < 1) {
            projectedCallouts.push({
              id: c.id,
              text: c.text,
              tone: c.tone,
              leftPct: (_v1.x * 0.5 + 0.5) * 100,
              topPct: (-_v1.y * 0.5 + 0.5) * 100,
            });
          }
        }

        const boss = enemies.find((e) => e.role === 'boss_colossus' && e.alive && e.spawned);
        let objTxt = isAr ? chapter.objectiveSummaryAr : chapter.objectiveSummary;
        if (chapter.objectiveKind === 'capture_zones') {
          const capCount = zones.filter((z) => z.captured).length;
          const bAlive = enemies.some((e) => e.isObjectiveTarget && e.alive);
          objTxt = isAr
            ? `المستودعات: ${capCount}/${zones.length} · مخبأ القيادة: ${bAlive ? 'نشط' : 'مُدمّر ✓'}`
            : `Depots: ${capCount}/${zones.length} · Command Bunker: ${bAlive ? 'Active' : 'Destroyed ✓'}`;
        } else if (chapter.objectiveKind === 'disable_radars') {
          const down = radars.filter((r) => r.destroyed).length;
          objTxt = isAr ? `أبراج الرادار المدمرة: ${down}/${radars.length}` : `Radar Towers Destroyed: ${down}/${radars.length}`;
        } else if (chapter.objectiveKind === 'defeat_boss') {
          objTxt = isAr ? `دمّر العملاق K-99 (${kills}/${enemies.length})` : `Destroy Colossus K-99 (${kills}/${enemies.length})`;
        } else {
          objTxt = isAr ? `أعداء متبقون: ${enemies.filter((e) => e.alive).length}/${enemies.length}` : `Hostiles Remaining: ${enemies.filter((e) => e.alive).length}/${enemies.length}`;
        }

        const reloadPct = Math.round((1 - Math.min(1, pReload / tankClass.reloadSec)) * 100);
        setHud({
          hp: Math.max(0, Math.round(pHp)),
          maxHp: tankClass.maxHp,
          reloadPct,
          reloadSecLeft: Number(pReload.toFixed(1)),
          ammoType,
          apcrCount,
          heavyReadyIn: Math.max(0, Number(pHeavyCd.toFixed(1))),
          heavyCooldown: tankClass.heavyCooldownSec,
          repairReadyIn: Math.max(0, Math.ceil(pRepairCd)),
          smokeReadyIn: Math.max(0, Math.ceil(pSmokeCd)),
          airstrikeReadyIn: Math.max(0, Math.ceil(pAirstrikeCd)),
          boostEnergy: Math.round(pBoostEnergy),
          speedKmh: Math.round(Math.abs(pSpeed) * 3.2),
          hullDeg: Math.round((-pYaw * 180) / Math.PI),
          turretDeg: Math.round((-pTurretYaw * 180) / Math.PI),
          hitBearingDeg: hitAlertBearingDeg,
          aimDispersionPx: Math.round(28 + aimDispersion * 46),
          penIndicator,
          targetName,
          targetDistM,
          kills,
          totalTargets: enemies.length,
          damageDealt,
          objectiveText: objTxt,
          elapsedSec: Math.round(elapsedSec),
          sniperMode,
          thermalMode,
          bossHpPct: boss ? Math.max(0, Math.round((boss.hp / boss.maxHp) * 100)) : null,
          bossName: boss ? (isAr ? 'الزعيم: العملاق K-99' : 'BOSS: Colossus K-99') : null,
          allyHpPct: allyState ? Math.max(0, Math.round((allyState.hp / allyState.maxHp) * 100)) : null,
          markers,
          callouts: projectedCallouts,
          radio: activeRadio,
          outcome,
          defeatReason,
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      if (composer) composer.dispose();
      envTarget.dispose();
      ringGeo.dispose();
      craterGeo.dispose();
      craterMat.dispose();
      trackTex.dispose();
      trackGeo.dispose();
      trackMat.dispose();
      shockTex.dispose();
      shockGeo.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      shellGeo.dispose();
      heavyShellGeo.dispose();
      coaxShellGeo.dispose();
      bombGeo.dispose();
      pShellMat.dispose();
      pApcrMat.dispose();
      pHeMat.dispose();
      pCoaxMat.dispose();
      eShellMat.dispose();
      bombMat.dispose();
      partGeo.dispose();
      hazardRingGeo.dispose();
      for (const d of disposables) d.dispose();
      renderer.dispose();
    };
  }, [effectiveChapter, chapter, tankClass, sessionSeed, isAr, onComplete]);

  const penRingColor =
    hud.penIndicator === 'green'
      ? '#22c55e'
      : hud.penIndicator === 'red'
        ? '#ef4444'
        : hud.penIndicator === 'amber'
          ? '#f59e0b'
          : '#e2e8f0';

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative w-full h-[78vh] min-h-[580px] max-h-[880px] rounded-xl overflow-hidden border border-[#1E293B] bg-[#070B12] select-none"
    >
      <div
        ref={mountRef}
        style={{
          filter: hud.thermalMode ? 'contrast(1.38) brightness(1.06) hue-rotate(84deg) saturate(0.32)' : 'none',
        }}
        className="w-full h-full transition-[filter] duration-150"
      />

      {contextLost && (
        <div className="absolute inset-0 bg-[#070B12] flex flex-col items-center justify-center p-6 text-center z-30">
          <Shield className="w-10 h-10 text-amber-400 mb-3" />
          <h3 className="text-lg font-bold text-white">
            {isAr ? 'تعذّر تهيئة محرك ثلاثي الأبعاد' : 'WebGL Context Interrupted'}
          </h3>
          <button
            type="button"
            onClick={handleRestart}
            className="mt-4 px-4 py-2 rounded-lg bg-amber-500 text-[#0B0F17] text-xs font-bold cursor-pointer"
          >
            {isAr ? 'إعادة تشغيل المحرك' : 'Restore Battlefield'}
          </button>
        </div>
      )}

      {/* World-Space Projected Enemy Target Markers (WoT Health Bars & Distance) */}
      {hud.outcome === 'playing' && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {hud.markers.map((m) => (
            <div
              key={m.id}
              style={{ left: `${m.leftPct}%`, top: `${m.topPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
            >
              <div className="text-[10px] font-bold text-rose-200 whitespace-nowrap drop-shadow">
                {m.label} · {m.distM}m
              </div>
              <div className="w-14 h-1.5 bg-black/80 border border-rose-500/60 rounded-sm overflow-hidden mt-0.5">
                <div className="h-full bg-rose-500" style={{ width: `${m.hpPct}%` }} />
              </div>
            </div>
          ))}

          {/* Floating Damage / Penetration / Ricochet Callouts */}
          {hud.callouts.map((c) => (
            <div
              key={c.id}
              style={{ left: `${c.leftPct}%`, top: `${c.topPct}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 text-xs font-extrabold whitespace-nowrap drop-shadow ${
                c.tone === 'crit'
                  ? 'text-emerald-300'
                  : c.tone === 'ricochet'
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
            >
              {c.text}
            </div>
          ))}
        </div>
      )}

      {/* World of Tanks & MWT Laser Rangefinder + Dynamic Dispersion Reticle + Directional Hit Arc + FLIR HUD */}
      {hud.outcome === 'playing' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center z-10">
          {hud.hitBearingDeg !== null && (
            <div
              style={{ transform: `rotate(${hud.hitBearingDeg}deg)` }}
              className="absolute w-44 h-44 rounded-full border-t-4 border-rose-500/85"
            />
          )}
          {(hud.sniperMode || hud.thermalMode) && (
            <div
              className="absolute inset-0"
              style={{
                background: hud.thermalMode
                  ? 'radial-gradient(circle, rgba(16,185,129,0.03) 36%, rgba(6,78,59,0.28) 72%, rgba(2,6,23,0.88) 100%)'
                  : 'radial-gradient(circle, rgba(0,0,0,0) 34%, rgba(0,0,0,0.62) 62%, rgba(0,0,0,0.92) 100%)',
              }}
            />
          )}
          <div
            style={{
              width: `${hud.aimDispersionPx * 2}px`,
              height: `${hud.aimDispersionPx * 2}px`,
              borderColor: hud.thermalMode ? '#34d399' : hud.reloadPct < 100 ? '#f59e0b' : '#94a3b8',
            }}
            className="rounded-full border border-dashed flex items-center justify-center relative transition-[width,height] duration-75"
          >
            <div
              className="w-2.5 h-2.5 rounded-full border-2"
              style={{
                borderColor: penRingColor,
                backgroundColor: hud.penIndicator !== 'none' ? penRingColor : 'transparent',
              }}
            />
            <div className="w-4 h-px bg-white/75 -left-5 absolute" />
            <div className="w-4 h-px bg-white/75 -right-5 absolute" />
            <div className="h-4 w-px bg-white/75 -bottom-5 absolute" />
            {hud.thermalMode && (
              <div className="absolute -top-6 text-[10px] font-mono text-emerald-300 tracking-wider whitespace-nowrap bg-black/70 px-1.5 py-0.5 rounded">
                FLIR · LRF {hud.targetDistM ? `${hud.targetDistM}m` : '---'}
              </div>
            )}
            {hud.targetName && (
              <div
                style={{ color: penRingColor }}
                className="absolute -bottom-7 text-[10px] font-bold whitespace-nowrap bg-black/80 px-2 py-0.5 rounded"
              >
                {hud.targetName} ({hud.targetDistM ?? '--'}m) ·{' '}
                {hud.penIndicator === 'green'
                  ? isAr
                    ? 'اختراق مؤكد'
                    : 'PENETRATION'
                  : hud.penIndicator === 'red'
                    ? isAr
                      ? 'درع سميك'
                      : 'HIGH ARMOR'
                    : isAr
                      ? 'محتمل'
                      : 'ANGLED'}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top HUD: WoT Battle Scoreboard, Damage Counter & Controls */}
      <div className="pointer-events-none absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-3 z-20">
        {/* Top-Left: Objective + Damage Tracker */}
        <div className="pointer-events-auto bg-[#0B111E]/92 border border-[#1E293B] rounded-lg px-3.5 py-2 text-xs space-y-1 max-w-[330px]">
          <div className="font-bold text-amber-300 truncate">
            {chapter.id.startsWith('dyn_') || chapter.id.startsWith('skirmish_')
              ? `${chapter.countryFlag} ${isAr ? chapter.titleAr : chapter.title}`
              : `${chapter.countryFlag} ${chapter.index}/${totalChapters} · ${isAr ? chapter.countryAr : chapter.country} — ${isAr ? chapter.titleAr : chapter.title}`}
          </div>
          <div className="text-[11px] text-amber-200/80 truncate">
            {isAr ? chapter.historicalDateAr : chapter.historicalDate} · {isAr ? chapter.locationAr : chapter.location}
          </div>
          <div className="text-[#E2E8F0] leading-snug">{hud.objectiveText}</div>
          <div className="text-[11px] text-[#94A3B8] tabular-nums flex items-center gap-2 pt-0.5">
            <span>{isAr ? 'الضرر:' : 'DMG:'} {hud.damageDealt}</span>
            <span>·</span>
            <span>{isAr ? 'الدمار:' : 'Kills:'} {hud.kills}/{hud.totalTargets}</span>
            {hud.allyHpPct !== null && (
              <>
                <span>·</span>
                <span className="text-sky-300">{isAr ? 'الحليف:' : 'Ally:'} {hud.allyHpPct}%</span>
              </>
            )}
          </div>
        </div>

        {/* Top-Center: Boss HP Bar */}
        {hud.bossHpPct !== null && hud.bossName && (
          <div className="hidden md:flex flex-col items-center bg-[#0B111E]/92 border border-orange-500/45 rounded-lg px-4 py-2 min-w-[290px]">
            <div className="text-xs font-bold text-orange-300 mb-1">{hud.bossName}</div>
            <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-amber-400 transition-all"
                style={{ width: `${hud.bossHpPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Top-Right: Clock, New Random Battlefield & Audio/Exit */}
        <div className="pointer-events-auto flex items-center gap-2">
          <span className="px-2.5 py-1.5 rounded-lg bg-[#0B111E]/92 border border-[#1E293B] text-xs font-semibold text-[#E2E8F0] tabular-nums">
            {hud.elapsedSec}s
          </span>
          {onNewRandomBattle && (
            <button
              type="button"
              onClick={onNewRandomBattle}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-400/50 text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isAr ? 'ساحة جديدة' : 'New Map'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="p-2 rounded-lg bg-[#0B111E]/92 hover:bg-[#1E293B] border border-[#1E293B] text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            aria-label="Restart Mission"
            className="p-2 rounded-lg bg-[#0B111E]/92 hover:bg-[#1E293B] border border-[#1E293B] text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B111E]/92 hover:bg-[#1E293B] border border-[#1E293B] text-xs font-semibold text-[#E2E8F0] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
            <span>{isAr ? 'الحظيرة' : 'Garage'}</span>
          </button>
        </div>
      </div>

      {/* Live Tactical Radio Story Line */}
      {hud.radio && hud.outcome === 'playing' && (
        <div className="pointer-events-none absolute top-24 sm:top-16 left-1/2 -translate-x-1/2 z-20 w-[min(600px,90vw)]">
          <div className="bg-[#0B111E]/94 border border-amber-400/45 rounded-xl px-4 py-2 flex items-start gap-2.5 shadow-xl">
            <Radio className="w-4 h-4 mt-0.5 shrink-0 text-amber-300" />
            <div className="text-xs leading-relaxed">
              <span className="font-bold me-1.5 text-amber-300">
                {isAr ? hud.radio.speakerAr : hud.radio.speaker}:
              </span>
              <span className="text-[#F1F5F9]">{isAr ? hud.radio.textAr : hud.radio.text}</span>
            </div>
          </div>
        </div>
      )}

      {/* World of Tanks Minimap pinned Bottom-Right */}
      <div className="pointer-events-auto absolute bottom-3 right-3 z-20 hidden sm:block">
        <canvas
          ref={radarCanvasRef}
          width={144}
          height={144}
          className="w-[138px] h-[138px] rounded-lg border border-slate-700 bg-[#0A0F1C]/92 shadow-xl"
        />
      </div>

      {/* Collapsible Bottom-Center WoT Ammo & Tank Control Dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 flex flex-col items-center z-20 px-3">
        <button
          type="button"
          onClick={() => setHudCollapsed((c) => !c)}
          className="pointer-events-auto mb-1 inline-flex items-center gap-1 px-3 py-0.5 rounded-t-lg bg-[#0B111E]/92 border border-[#1E293B] text-[11px] font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
        >
          {hudCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{hudCollapsed ? (isAr ? 'إظهار [H]' : 'HUD [H]') : isAr ? 'إخفاء [H]' : 'Hide [H]'}</span>
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto w-full max-w-[920px] bg-[#0B111E]/94 border border-[#1E293B] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shadow-2xl">
            {/* Hull & Turret Orientation Widget + Integrity & Speedometer */}
            <div className="flex items-center gap-3 min-w-[235px]">
              <svg
                viewBox="0 0 36 36"
                className="w-9 h-9 shrink-0 rounded-lg bg-slate-900/90 border border-slate-700 p-1"
                aria-hidden="true"
              >
                <g transform={`rotate(${hud.hullDeg} 18 18)`}>
                  <rect x="10" y="7" width="16" height="22" rx="2" fill="#334155" stroke="#94a3b8" strokeWidth="1.2" />
                  <polygon points="18,4 14,9 22,9" fill="#38bdf8" />
                </g>
                <g transform={`rotate(${hud.turretDeg} 18 18)`}>
                  <rect x="16.5" y="4" width="3" height="12" rx="1" fill="#facc15" />
                  <circle cx="18" cy="18" r="4.5" fill="#f59e0b" stroke="#0f172a" strokeWidth="1" />
                </g>
              </svg>

              <div className="space-y-1 flex-1 min-w-[110px]">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Heart className="w-3.5 h-3.5" />
                    {isAr ? 'الهيكل' : 'HP'}
                  </span>
                  <span className="text-white tabular-nums">
                    {hud.hp}/{hud.maxHp}
                  </span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${hud.hp / hud.maxHp > 0.45 ? 'bg-emerald-500' : 'bg-rose-500'}`}
                    style={{ width: `${Math.round((hud.hp / hud.maxHp) * 100)}%` }}
                  />
                </div>
              </div>
              <div className="text-xs font-bold text-sky-300 tabular-nums border-s border-slate-700 ps-2.5">
                <div>{hud.speedKmh} km/h</div>
                <div className="text-[10px] text-[#94A3B8] flex items-center gap-1">
                  <Zap className="w-3 h-3" /> {hud.boostEnergy}%
                </div>
              </div>
            </div>

            {/* WoT Shell Ammo Rack [1] AP · [2] HE · [3] APCR */}
            <div className="flex items-center gap-1.5">
              {(['AP', 'HE', 'APCR'] as ShellAmmoType[]).map((at, idx) => {
                const active = hud.ammoType === at;
                const disabled = at === 'APCR' && hud.apcrCount <= 0;
                return (
                  <button
                    key={at}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      actionTriggerRef.current.selectAmmo = at;
                    }}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                      active
                        ? 'bg-amber-500 text-[#0B0F17] border-amber-300'
                        : 'bg-[#1E293B] text-[#E2E8F0] border-[#334155] hover:bg-[#334155]'
                    }`}
                  >
                    [{idx + 1}] {at}
                    {at === 'APCR' ? ` (${hud.apcrCount})` : ''}
                  </button>
                );
              })}
            </div>

            {/* Modern Tanks Tactical Abilities */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  actionTriggerRef.current.fireCoaxial = true;
                }}
                className="px-2 py-1.5 rounded-lg text-xs font-semibold border bg-amber-500/20 border-amber-400/50 text-amber-200 hover:bg-amber-500/30 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isAr ? 'رشاش [V]' : 'MG [V]'}
              </button>

              <button
                type="button"
                onClick={() => {
                  actionTriggerRef.current.fireHeavy = true;
                }}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.heavyReadyIn <= 0
                    ? 'bg-sky-500/20 border-sky-400/60 text-sky-200 hover:bg-sky-500/30'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {hud.heavyReadyIn <= 0 ? (isAr ? 'ثقيلة [Q]' : 'Salvo [Q]') : `${hud.heavyReadyIn}s`}
              </button>

              <button
                type="button"
                onClick={() => {
                  actionTriggerRef.current.callAirstrike = true;
                }}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.airstrikeReadyIn <= 0
                    ? 'bg-orange-500/20 border-orange-400/60 text-orange-200 hover:bg-orange-500/30'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {hud.airstrikeReadyIn <= 0 ? (isAr ? 'قصف جوي [B]' : 'CAS [B]') : `${hud.airstrikeReadyIn}s`}
              </button>

              <button
                type="button"
                onClick={() => {
                  actionTriggerRef.current.useRepair = true;
                }}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.repairReadyIn <= 0
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/30'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {hud.repairReadyIn <= 0 ? (isAr ? 'إصلاح [E]' : 'Repair [E]') : `${hud.repairReadyIn}s`}
              </button>

              <button
                type="button"
                onClick={() => {
                  actionTriggerRef.current.useSmoke = true;
                }}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.smokeReadyIn <= 0
                    ? 'bg-slate-200/15 border-slate-300/50 text-slate-100 hover:bg-slate-200/25'
                    : 'bg-slate-800 border-slate-700 text-slate-400'
                }`}
              >
                {hud.smokeReadyIn <= 0 ? (isAr ? 'دخان [F]' : 'Smoke [F]') : `${hud.smokeReadyIn}s`}
              </button>

              <button
                type="button"
                onClick={() => {
                  actionTriggerRef.current.toggleSniper = true;
                }}
                className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.sniperMode
                    ? 'bg-amber-400 text-[#0B0F17] border-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>[C]</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  actionTriggerRef.current.toggleThermal = true;
                }}
                className={`px-2 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer ${
                  hud.thermalMode
                    ? 'bg-emerald-400 text-[#052e16] border-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                {isAr ? 'حراري [T]' : 'FLIR [T]'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Victory / Defeat Story Modal */}
      {hud.outcome !== 'playing' && (
        <div className="absolute inset-0 bg-[#050811]/88 flex items-center justify-center p-4 z-30">
          <div className="max-w-lg w-full bg-[#0F172A] border border-amber-400/40 rounded-xl p-6 text-center space-y-4 shadow-2xl">
            <div
              className={`text-xs font-bold tracking-wider ${
                hud.outcome === 'victory' ? 'text-emerald-300' : 'text-rose-400'
              }`}
            >
              {hud.outcome === 'victory'
                ? isAr
                  ? 'نصر ميداني حاسم'
                  : 'VICTORY — BATTLE WON'
                : isAr
                  ? 'فشل المهمة'
                  : 'DEFEAT'}
            </div>
            <div className="text-xs font-semibold text-amber-300">
              {chapter.countryFlag} {isAr ? chapter.countryAr : chapter.country} ·{' '}
              {isAr ? chapter.historicalDateAr : chapter.historicalDate}
            </div>
            <h3 className="text-2xl font-extrabold text-white">
              {isAr ? chapter.titleAr : chapter.title}
            </h3>
            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {hud.outcome === 'victory'
                ? isAr
                  ? chapter.victoryEpilogueAr
                  : chapter.victoryEpilogue
                : hud.defeatReason}
            </p>
            <div className="text-xs text-[#94A3B8] tabular-nums">
              {isAr ? 'الوقت:' : 'Time:'} {hud.elapsedSec}s ·{' '}
              {isAr ? 'الضرر:' : 'Damage:'} {hud.damageDealt} ·{' '}
              {isAr ? 'الدمار:' : 'Destroyed:'} {hud.kills}/{hud.totalTargets}
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              {hud.outcome === 'victory' && onNextChapter && (
                <button
                  type="button"
                  onClick={onNextChapter}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0B0F17] text-xs font-bold cursor-pointer"
                >
                  {isAr ? 'الفصل التالي' : 'Next Chapter'}
                </button>
              )}
              {onNewRandomBattle && (
                <button
                  type="button"
                  onClick={onNewRandomBattle}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{isAr ? 'ساحة جديدة عشوائية' : 'New Random Map'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRestart}
                className="px-4 py-2.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-white text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'إعادة المعركة' : 'Replay'}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-[#CBD5E1] text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'العودة للحظيرة' : 'Back to Garage'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
