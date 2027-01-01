import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  ArrowRight,
  Crosshair,
  Eye,
  Heart,
  Pause,
  Play,
  Radar,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Language } from '../types/forge';
import type {
  SniperChapterSpec,
  SniperLoadoutSpec,
  SniperPrimaryModelId,
  SniperSecondaryModelId,
  SniperStoryLine,
  SniperWeaponId,
  SniperWeaponModelSpec,
} from '../types/sniperRuins3d';
import {
  buildSoldierMesh,
  buildSniperRuinsWorld,
  resolvePlayerHorizontalCollision,
  sampleWalkableFloorHeight,
  testRayBlockedByWall,
  type BuiltSoldierRig,
  type EnemyRole,
} from '../data/sniperRuinsAssets';
import {
  playBarrett50Sfx,
  playExplosionSfx,
  playHeadshotConfirmSfx,
  playLevelSfx,
  playMedkitStimSfx,
  playMortarWhistleSfx,
  playReconPingSfx,
  playSmgShotSfx,
  playSniperRifleSfx,
  playSuppressedPistolSfx,
  playThermalToggleSfx,
  startLevelMusic,
  stopLevelMusic,
} from '../utils/gameAudioEngine';

interface SniperRuins3dViewportProps {
  chapter: SniperChapterSpec;
  loadout: SniperLoadoutSpec;
  primaryWeapon: SniperWeaponModelSpec<SniperPrimaryModelId>;
  secondaryWeapon: SniperWeaponModelSpec<SniperSecondaryModelId>;
  language: Language;
  hasNextChapter: boolean;
  onExit: () => void;
  onMissionWin: (stats: {
    chapterId: string;
    timeSec: number;
    kills: number;
    headshots: number;
    isProcedural: boolean;
  }) => void;
  onNextChapter: () => void;
  onNewRandomWorld: () => void;
}

interface EnemyEntity {
  id: string;
  role: EnemyRole;
  rig: BuiltSoldierRig;
  pos: THREE.Vector3;
  homePos: THREE.Vector3;
  patrolTarget: THREE.Vector3;
  patrolRadius: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  alerted: boolean;
  alertTimer: number;
  fireCooldown: number;
  aimTelegraphTimer: number;
  walkPhase: number;
  isObjectiveTarget: boolean;
}

interface ReconMarker {
  id: string;
  xPct: number;
  yPct: number;
  dist: number;
  isTarget: boolean;
}

interface TracerFx {
  line: THREE.Line;
  life: number;
  maxLife: number;
}

interface BlastFx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface GrenadeEntity {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
}

interface FloatingBanner {
  id: number;
  text: string;
  tone: 'headshot' | 'kill' | 'objective' | 'warn';
}

function makeModernWeaponViewmodels(
  primaryId: SniperPrimaryModelId,
  secondaryId: SniperSecondaryModelId
) {
  const disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] } = {
    geometries: [],
    materials: [],
  };
  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };

  const gunmetal = tm(new THREE.MeshStandardMaterial({ color: '#242930', roughness: 0.34, metalness: 0.85 }));
  const tanPolymer = tm(new THREE.MeshStandardMaterial({ color: '#8F7A58', roughness: 0.65, metalness: 0.08 }));
  const arcticGreen = tm(new THREE.MeshStandardMaterial({ color: '#455442', roughness: 0.68, metalness: 0.08 }));
  const steelMat = tm(new THREE.MeshStandardMaterial({ color: '#4A525C', roughness: 0.25, metalness: 0.92 }));
  const lensMat = tm(new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.08, metalness: 0.9, emissive: '#0C4A6E', emissiveIntensity: 0.45 }));
  const accentMat = tm(new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.35, metalness: 0.8 }));

  // 1. Primary Modern Sniper Rifle (CheyTac / Barrett .50 / AWM)
  const sniperGroup = new THREE.Group();
  const bodyMat = primaryId === 'awm_338' ? arcticGreen : primaryId === 'cheytac_m200' ? tanPolymer : gunmetal;
  const receiver = new THREE.Mesh(tg(new THREE.BoxGeometry(0.068, 0.09, 0.56)), bodyMat);
  receiver.position.set(0, -0.02, -0.22);
  sniperGroup.add(receiver);

  const stock = new THREE.Mesh(tg(new THREE.BoxGeometry(0.052, 0.085, 0.26)), gunmetal);
  stock.position.set(0, -0.03, 0.14);
  sniperGroup.add(stock);

  const rail = new THREE.Mesh(tg(new THREE.BoxGeometry(0.042, 0.018, 0.42)), steelMat);
  rail.position.set(0, 0.032, -0.22);
  sniperGroup.add(rail);

  const bLen = primaryId === 'barrett_m82' ? 0.96 : 0.86;
  const bRad = primaryId === 'barrett_m82' ? 0.022 : 0.016;
  const barrel = new THREE.Mesh(tg(new THREE.CylinderGeometry(bRad, bRad * 1.15, bLen, 10)), gunmetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.01, -0.58);
  sniperGroup.add(barrel);

  // Muzzle Brake or Titanium Suppressor
  if (primaryId === 'awm_338') {
    const supp = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.03, 0.03, 0.26, 12)), steelMat);
    supp.rotation.x = Math.PI / 2;
    supp.position.set(0, 0.01, -1.04);
    sniperGroup.add(supp);
  } else {
    const brake = new THREE.Mesh(
      tg(new THREE.BoxGeometry(primaryId === 'barrett_m82' ? 0.078 : 0.054, 0.048, 0.1)),
      steelMat
    );
    brake.position.set(0, 0.01, -1.02);
    sniperGroup.add(brake);
  }

  // High-Magnification Ballistic Scope + Rings + Cyan Glass Lens
  const scope = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.029, 0.024, 0.34, 12)), gunmetal);
  scope.rotation.x = Math.PI / 2;
  scope.position.set(0, 0.088, -0.24);
  sniperGroup.add(scope);
  const ringF = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.032, 0.032, 0.028, 12)), accentMat);
  ringF.rotation.x = Math.PI / 2;
  ringF.position.set(0, 0.088, -0.34);
  sniperGroup.add(ringF);
  const lens = new THREE.Mesh(tg(new THREE.CircleGeometry(0.022, 12)), lensMat);
  lens.position.set(0, 0.088, -0.068);
  sniperGroup.add(lens);

  // Box Magazine
  const mag = new THREE.Mesh(tg(new THREE.BoxGeometry(0.044, 0.13, 0.095)), gunmetal);
  mag.position.set(0, -0.11, -0.24);
  sniperGroup.add(mag);

  // 2. Secondary Tactical Carbine / PDW (HK416 / P90 / Mk18)
  const smgGroup = new THREE.Group();
  const sCol = secondaryId === 'hk416' ? tanPolymer : gunmetal;
  const upper = new THREE.Mesh(tg(new THREE.BoxGeometry(0.064, 0.085, secondaryId === 'p90_pdw' ? 0.48 : 0.56)), sCol);
  upper.position.set(0, -0.02, -0.2);
  smgGroup.add(upper);

  const handguard = new THREE.Mesh(tg(new THREE.BoxGeometry(0.056, 0.064, 0.32)), gunmetal);
  handguard.position.set(0, -0.015, -0.44);
  smgGroup.add(handguard);

  const sBarrel = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.016, 0.018, secondaryId === 'mk18_mod1' ? 0.42 : 0.34, 8)), steelMat);
  sBarrel.rotation.x = Math.PI / 2;
  sBarrel.position.set(0, 0.005, -0.58);
  smgGroup.add(sBarrel);

  if (secondaryId === 'mk18_mod1') {
    const can = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.028, 0.028, 0.2, 10)), gunmetal);
    can.rotation.x = Math.PI / 2;
    can.position.set(0, 0.005, -0.74);
    smgGroup.add(can);
  }

  // Holographic Optic
  const holo = new THREE.Mesh(tg(new THREE.BoxGeometry(0.05, 0.048, 0.075)), gunmetal);
  holo.position.set(0, 0.058, -0.18);
  smgGroup.add(holo);
  const holoGlass = new THREE.Mesh(tg(new THREE.PlaneGeometry(0.036, 0.032)), lensMat);
  holoGlass.position.set(0, 0.06, -0.141);
  smgGroup.add(holoGlass);

  if (secondaryId !== 'p90_pdw') {
    const mMag = new THREE.Mesh(tg(new THREE.BoxGeometry(0.036, 0.14, 0.07)), gunmetal);
    mMag.position.set(0, -0.12, -0.26);
    mMag.rotation.x = -0.16;
    smgGroup.add(mMag);
  }

  // 3. Modern Suppressed Tactical Pistol (USP-45)
  const pistolGroup = new THREE.Group();
  const pGrip = new THREE.Mesh(tg(new THREE.BoxGeometry(0.042, 0.12, 0.06)), tanPolymer);
  pGrip.position.set(0, -0.06, -0.08);
  pGrip.rotation.x = 0.22;
  pistolGroup.add(pGrip);
  const pSlide = new THREE.Mesh(tg(new THREE.BoxGeometry(0.044, 0.048, 0.25)), gunmetal);
  pSlide.position.set(0, 0.012, -0.15);
  pistolGroup.add(pSlide);
  const pSupp = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.022, 0.022, 0.24, 12)), steelMat);
  pSupp.rotation.x = Math.PI / 2;
  pSupp.position.set(0, 0.012, -0.38);
  pistolGroup.add(pSupp);
  const laserModule = new THREE.Mesh(tg(new THREE.BoxGeometry(0.026, 0.024, 0.08)), accentMat);
  laserModule.position.set(0, -0.018, -0.21);
  pistolGroup.add(laserModule);

  return { sniperGroup, smgGroup, pistolGroup, disposables };
}

export function SniperRuins3dViewport({
  chapter,
  loadout,
  primaryWeapon,
  secondaryWeapon,
  language,
  hasNextChapter,
  onExit,
  onMissionWin,
  onNextChapter,
  onNewRandomWorld,
}: SniperRuins3dViewportProps) {
  const isAr = language === 'ar';
  const mountRef = useRef<HTMLDivElement | null>(null);
  const radarCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [runSeed, setRunSeed] = useState(0);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [outcome, setOutcome] = useState<'playing' | 'won' | 'lost'>('playing');

  const [hud, setHud] = useState({
    hp: loadout.maxHp,
    maxHp: loadout.maxHp,
    weapon: 'sniper' as SniperWeaponId,
    scoped: false,
    thermal: false,
    crouching: false,
    breathPct: 100,
    holdingBreath: false,
    ammoSniper: primaryWeapon.magSize,
    ammoSniperMax: primaryWeapon.magSize,
    ammoSmg: secondaryWeapon.magSize,
    ammoSmgMax: secondaryWeapon.magSize,
    ammoPistol: 12,
    ammoPistolMax: 12,
    reloading: false,
    grenades: loadout.grenades,
    medkits: loadout.medkits,
    reconCooldown: 0,
    reconActive: false,
    streakKills: 0,
    airstrikeReady: false,
    kills: 0,
    headshots: 0,
    objDone: 0,
    objTotal: 1,
    objText: isAr ? chapter.objectiveSummaryAr : chapter.objectiveSummary,
    elapsedSec: 0,
    rangeMeters: 0,
    interactPrompt: null as string | null,
    bossHp: 0,
    bossMaxHp: 0,
    damageFlash: 0,
    glintWarning: false,
  });

  const [reconMarkers, setReconMarkers] = useState<ReconMarker[]>([]);
  const [activeRadio, setActiveRadio] = useState<SniperStoryLine | null>(null);
  const [banners, setBanners] = useState<FloatingBanner[]>([]);

  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const outcomeRef = useRef(outcome);
  outcomeRef.current = outcome;

  const pushBanner = useCallback((text: string, tone: FloatingBanner['tone']) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setBanners((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setBanners((prev) => prev.filter((b) => b.id !== id));
    }, 1850);
  }, []);

  // Adaptive Music per Era
  useEffect(() => {
    if (!muted && outcome === 'playing' && !paused) {
      startLevelMusic(
        {
          bpm: chapter.era === 'modern' ? 116 : chapter.era === 'ww2' ? 108 : 98,
          baseHz: chapter.era === 'modern' ? 130.8 : chapter.era === 'ancient' ? 110 : 123.5,
          scale:
            chapter.missionKind === 'boss_sniper_hunt'
              ? 'boss'
              : chapter.era === 'modern'
                ? 'cyber'
                : 'dungeon',
          wave: chapter.era === 'modern' ? 'sawtooth' : 'triangle',
          title: chapter.title,
        },
        true
      );
    } else {
      stopLevelMusic();
    }
    return () => stopLevelMusic();
  }, [muted, outcome, paused, chapter.era, chapter.missionKind, chapter.title]);

  useEffect(() => {
    setOutcome('playing');
    setPaused(false);
    setActiveRadio(null);
    setBanners([]);
    setReconMarkers([]);
  }, [chapter.id, chapter.seed, runSeed]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const gl = renderer.getContext();
    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbgInfo ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuStr);
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 960, container.clientHeight || 600);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(chapter.fogColor, chapter.fogDensity);

    // Studio Environment Reflection Map for crisp modern metallic guns & lenses
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const hemiLight = new THREE.HemisphereLight(chapter.ambientSky, chapter.ambientGround, 0.92);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(chapter.sunColor, chapter.sunIntensity);
    sunLight.position.set(70, 92, 55);
    if (!isSoftwareGl) {
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 280;
      sunLight.shadow.bias = -0.0005;
      sunLight.shadow.normalBias = 0.02;
      const sc = 105;
      sunLight.shadow.camera.left = -sc;
      sunLight.shadow.camera.right = sc;
      sunLight.shadow.camera.top = sc;
      sunLight.shadow.camera.bottom = -sc;
    }
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(chapter.ambientSky, 0.45);
    rimLight.position.set(-60, 40, -70);
    scene.add(rimLight);

    const world = buildSniperRuinsWorld(scene, chapter, isSoftwareGl, maxAniso);

    const baseFov = 70;
    const camera = new THREE.PerspectiveCamera(
      baseFov,
      (container.clientWidth || 960) / (container.clientHeight || 600),
      0.1,
      720
    );
    scene.add(camera);

    const weaponRig = new THREE.Group();
    const vm = makeModernWeaponViewmodels(primaryWeapon.id, secondaryWeapon.id);
    weaponRig.add(vm.sniperGroup);
    weaponRig.add(vm.smgGroup);
    weaponRig.add(vm.pistolGroup);
    weaponRig.position.set(0.24, -0.22, -0.34);
    camera.add(weaponRig);

    const muzzleFlashLight = new THREE.PointLight('#FFB454', 0, 14);
    muzzleFlashLight.position.set(0.18, -0.08, -1.0);
    camera.add(muzzleFlashLight);

    // Spawn Enemies
    const enemies: EnemyEntity[] = [];
    const perchSlots = world.enemySpawns.filter((s) => s.roleHint === 'perch');
    const groundSlots = world.enemySpawns.filter((s) => s.roleHint === 'ground');
    const totalToSpawn = Math.max(9, chapter.enemyCount);
    const officerTargetCount =
      chapter.missionKind === 'assassinate_officers' ? (chapter.index >= 24 ? 4 : 3) : 0;
    const counterTargetCount =
      chapter.missionKind === 'countersniper_duel'
        ? Math.max(3, chapter.rivalSniperCount)
        : chapter.rivalSniperCount;
    const hasBoss = chapter.missionKind === 'boss_sniper_hunt';

    for (let i = 0; i < totalToSpawn; i++) {
      let role: EnemyRole = 'rifleman';
      let slot = groundSlots[i % Math.max(1, groundSlots.length)] ?? {
        x: 0,
        y: 0,
        z: -40,
        roleHint: 'ground' as const,
        patrolRadius: 12,
      };
      let isObjectiveTarget = false;

      if (hasBoss && i === 0) {
        role = 'boss_sniper';
        slot = perchSlots[0] ?? slot;
        isObjectiveTarget = true;
      } else if (i - (hasBoss ? 1 : 0) < counterTargetCount && perchSlots.length > 0) {
        role = 'countersniper';
        slot = perchSlots[(i + 1) % perchSlots.length];
        if (chapter.missionKind === 'countersniper_duel') isObjectiveTarget = true;
      } else if (i - (hasBoss ? 1 : 0) - counterTargetCount < officerTargetCount) {
        role = 'officer';
        slot = i % 2 === 0 && perchSlots.length > 0 ? perchSlots[(i + 2) % perchSlots.length] : slot;
        isObjectiveTarget = true;
      } else if (i % 3 === 0) {
        role = 'rusher';
      }

      const rig = buildSoldierMesh(role, isSoftwareGl);
      const pos = new THREE.Vector3(slot.x, slot.y, slot.z);
      rig.root.position.copy(pos);
      scene.add(rig.root);

      const maxHp =
        role === 'boss_sniper'
          ? 560
          : role === 'officer'
            ? 155
            : role === 'countersniper'
              ? 135
              : role === 'rusher'
                ? 115
                : 100;

      enemies.push({
        id: `enemy-${i}`,
        role,
        rig,
        pos: pos.clone(),
        homePos: pos.clone(),
        patrolTarget: pos
          .clone()
          .add(new THREE.Vector3((Math.random() - 0.5) * 8, 0, (Math.random() - 0.5) * 8)),
        patrolRadius: slot.patrolRadius,
        yaw: Math.atan2(world.playerSpawn.x - pos.x, world.playerSpawn.z - pos.z),
        hp: maxHp,
        maxHp,
        alive: true,
        alerted: false,
        alertTimer: 0,
        fireCooldown: 1.1 + Math.random() * 1.4,
        aimTelegraphTimer: 0,
        walkPhase: Math.random() * Math.PI * 2,
        isObjectiveTarget,
      });
    }

    // Player & Tactical Gadgets State
    const playerPos = world.playerSpawn.clone();
    let playerVy = 0;
    let onGround = true;
    let yaw = 0;
    let pitch = 0.03;
    let hp = loadout.maxHp;
    let weapon: SniperWeaponId = 'sniper';
    let scoped = false;
    let thermal = false;
    let crouching = false;
    let breathStamina = 100;
    let holdingBreath = false;
    let screenShake = 0;

    const ammo = { sniper: primaryWeapon.magSize, smg: secondaryWeapon.magSize, pistol: 12 };
    const ammoMax = { sniper: primaryWeapon.magSize, smg: secondaryWeapon.magSize, pistol: 12 };
    let fireCooldown = 0;
    let reloadTimer = 0;
    let recoilKick = 0;
    let muzzleFlashTimer = 0;
    let grenadesLeft = loadout.grenades;
    let medkitsLeft = loadout.medkits;
    let grenadeCooldown = 0;
    let reconTimer = 0;
    let reconCooldown = 0;
    let streakKills = 0;
    let damageFlash = 0;
    let kills = 0;
    let headshots = 0;
    let elapsedSec = 0;
    const triggeredStoryIds = new Set<string>();
    let winReported = false;

    const tracers: TracerFx[] = [];
    const blasts: BlastFx[] = [];
    const activeGrenades: GrenadeEntity[] = [];
    const pendingShells: { target: THREE.Vector3; delay: number }[] = [];

    const tracerMat = new THREE.LineBasicMaterial({ color: '#FDE68A', transparent: true, opacity: 0.92 });
    const barrettTracerMat = new THREE.LineBasicMaterial({ color: '#FB923C', transparent: true, opacity: 0.96 });
    const enemyTracerMat = new THREE.LineBasicMaterial({ color: '#FCA5A5', transparent: true, opacity: 0.85 });
    const blastGeo = new THREE.SphereGeometry(1, 16, 12);
    const grenadeGeo = new THREE.SphereGeometry(0.14, 8, 8);
    const grenadeMat = new THREE.MeshStandardMaterial({ color: '#2F3B2C', roughness: 0.7 });

    const keys = new Set<string>();
    let mouseDownLeft = false;
    let dragLookActive = false;
    let lastDragX = 0;
    let lastDragY = 0;

    // Toggle FLIR Thermal Glow on enemy rigs
    const applyThermalHighlight = (enabled: boolean) => {
      for (const e of enemies) {
        if (!e.alive) continue;
        for (let i = 0; i < e.rig.thermalMaterials.length; i++) {
          const mat = e.rig.thermalMaterials[i];
          if (enabled) {
            mat.emissive.set(e.isObjectiveTarget ? '#FF6A00' : '#FFFFFF');
            mat.emissiveIntensity = e.isObjectiveTarget ? 1.4 : 1.05;
          } else {
            mat.emissive.set('#000000');
            mat.emissiveIntensity = 0;
          }
        }
      }
    };

    const spawnTracer = (from: THREE.Vector3, to: THREE.Vector3, isEnemy: boolean, heavy = false) => {
      const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
      const line = new THREE.Line(geo, isEnemy ? enemyTracerMat : heavy ? barrettTracerMat : tracerMat);
      scene.add(line);
      tracers.push({ line, life: heavy ? 0.24 : 0.14, maxLife: heavy ? 0.24 : 0.14 });
    };

    const triggerExplosion = (
      center: THREE.Vector3,
      radius: number,
      maxDamage: number,
      countForPlayer: boolean
    ) => {
      if (!mutedRef.current) playExplosionSfx(true, 'big');
      screenShake = Math.max(screenShake, 0.35);
      const mat = new THREE.MeshBasicMaterial({
        color: '#FB923C',
        transparent: true,
        opacity: 0.88,
      });
      const sphere = new THREE.Mesh(blastGeo, mat);
      sphere.position.copy(center);
      sphere.scale.setScalar(0.8);
      scene.add(sphere);
      blasts.push({ mesh: sphere, life: 0.48, maxLife: 0.48 });

      for (const e of enemies) {
        if (!e.alive) continue;
        const d = e.pos.distanceTo(center);
        if (d <= radius) {
          const dmg = maxDamage * (1 - d / (radius * 1.15));
          e.hp -= dmg;
          e.alerted = true;
          e.alertTimer = 18;
          if (e.hp <= 0) {
            e.alive = false;
            e.rig.root.rotation.x = Math.PI / 2;
            e.rig.root.position.y = e.pos.y + 0.25;
            if (e.rig.scopeGlint) e.rig.scopeGlint.visible = false;
            if (countForPlayer) {
              kills++;
              streakKills++;
              pushBanner(isAr ? 'انفجار ساحق!' : 'BLAST ELIMINATION!', 'kill');
            }
          }
        }
      }

      for (const b of world.barrels) {
        if (b.exploded) continue;
        const bp = new THREE.Vector3(b.x, b.y + 0.6, b.z);
        if (bp.distanceTo(center) < radius * 0.85) {
          b.exploded = true;
          b.mesh.visible = false;
          triggerExplosion(bp, 8.8, 210, countForPlayer);
        }
      }

      if (playerPos.distanceTo(center) < radius * 0.72) {
        const pd = 34 * (1 - playerPos.distanceTo(center) / radius);
        hp = Math.max(0, hp - pd);
        damageFlash = 0.7;
      }
    };

    const alertNearbyEnemies = (noiseOrigin: THREE.Vector3, alertRadius: number) => {
      for (const e of enemies) {
        if (!e.alive) continue;
        if (e.pos.distanceTo(noiseOrigin) <= alertRadius) {
          e.alerted = true;
          e.alertTimer = 16;
        }
      }
    };

    const startReload = () => {
      if (reloadTimer > 0) return;
      if (ammo[weapon] >= ammoMax[weapon]) return;
      reloadTimer =
        weapon === 'sniper'
          ? primaryWeapon.reloadSec
          : weapon === 'smg'
            ? secondaryWeapon.reloadSec
            : 1.0;
      scoped = false;
      if (thermal) {
        thermal = false;
        applyThermalHighlight(false);
      }
    };

    const fireWeapon = () => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      if (reloadTimer > 0 || fireCooldown > 0) return;
      if (ammo[weapon] <= 0) {
        startReload();
        return;
      }

      ammo[weapon] -= 1;
      fireCooldown =
        weapon === 'sniper'
          ? primaryWeapon.fireDelay
          : weapon === 'smg'
            ? secondaryWeapon.fireDelay
            : 0.21;
      recoilKick = weapon === 'sniper' ? (primaryWeapon.id === 'barrett_m82' ? 0.11 : 0.085) : weapon === 'smg' ? 0.022 : 0.032;
      muzzleFlashTimer = 0.06;

      if (weapon === 'sniper' && primaryWeapon.id === 'barrett_m82') {
        screenShake = Math.max(screenShake, 0.18);
      }

      if (!mutedRef.current) {
        if (weapon === 'sniper') {
          if (primaryWeapon.id === 'barrett_m82') playBarrett50Sfx(true);
          else if (primaryWeapon.suppressed) playSuppressedPistolSfx(true);
          else playSniperRifleSfx(true);
        } else if (weapon === 'smg') {
          if (secondaryWeapon.suppressed) playSuppressedPistolSfx(true);
          else playSmgShotSfx(true);
        } else {
          playSuppressedPistolSfx(true);
        }
      }

      const soundRadius =
        (weapon === 'sniper'
          ? primaryWeapon.soundRadius
          : weapon === 'smg'
            ? secondaryWeapon.soundRadius
            : 11) * loadout.stealthMultiplier;
      alertNearbyEnemies(playerPos, soundRadius);

      const eyeHeight = crouching ? 1.05 : 1.65;
      const origin = new THREE.Vector3(playerPos.x, playerPos.y + eyeHeight, playerPos.z);
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).normalize();

      const spread =
        weapon === 'sniper'
          ? scoped
            ? holdingBreath
              ? 0.00025
              : primaryWeapon.spread
            : 0.02
          : weapon === 'smg'
            ? crouching
              ? secondaryWeapon.spread * 0.65
              : secondaryWeapon.spread
            : 0.006;

      if (spread > 0) {
        dir.x += (Math.random() - 0.5) * spread;
        dir.y += (Math.random() - 0.5) * spread;
        dir.z += (Math.random() - 0.5) * spread;
        dir.normalize();
      }

      const maxRange = weapon === 'sniper' ? 380 : weapon === 'smg' ? 140 : 125;
      const wallHit = testRayBlockedByWall(origin, dir, maxRange, world.wallColliders);
      const maxHitDist = wallHit.dist;

      // Check explosive barrel hits
      let hitBarrelIdx = -1;
      let barrelDist = maxHitDist;
      for (let bi = 0; bi < world.barrels.length; bi++) {
        const b = world.barrels[bi];
        if (b.exploded) continue;
        const bc = new THREE.Vector3(b.x, b.y + 0.6, b.z);
        const toB = bc.clone().sub(origin);
        const proj = toB.dot(dir);
        if (proj > 0.5 && proj < barrelDist) {
          const perpSq = toB.lengthSq() - proj * proj;
          if (perpSq <= 0.55 * 0.55) {
            barrelDist = proj;
            hitBarrelIdx = bi;
          }
        }
      }

      // Collect all enemy hits along ray (supports Barrett .50 BMG piercing!)
      const enemyHits: { enemy: EnemyEntity; dist: number; isHeadshot: boolean }[] = [];
      for (const e of enemies) {
        if (!e.alive) continue;
        const headCenter = new THREE.Vector3(e.pos.x, e.pos.y + e.rig.headOffsetY, e.pos.z);
        const toHead = headCenter.clone().sub(origin);
        const projH = toHead.dot(dir);
        if (projH > 0.4 && projH < maxHitDist) {
          const perpSq = toHead.lengthSq() - projH * projH;
          const headR = e.rig.headRadius * (scoped ? 1.15 : 1.0);
          if (perpSq <= headR * headR) {
            enemyHits.push({ enemy: e, dist: projH, isHeadshot: true });
            continue;
          }
        }

        const bodyCenter = new THREE.Vector3(e.pos.x, e.pos.y + e.rig.bodyOffsetY, e.pos.z);
        const toBody = bodyCenter.clone().sub(origin);
        const projB = toBody.dot(dir);
        if (projB > 0.4 && projB < maxHitDist) {
          const perpSq = toBody.lengthSq() - projB * projB;
          if (perpSq <= e.rig.bodyRadius * e.rig.bodyRadius) {
            enemyHits.push({ enemy: e, dist: projB, isHeadshot: false });
          }
        }
      }

      enemyHits.sort((a, b) => a.dist - b.dist);
      const maxPierce = weapon === 'sniper' ? primaryWeapon.penetration ?? 1 : 1;
      const chosenHits = enemyHits.slice(0, maxPierce);

      const finalDist =
        hitBarrelIdx >= 0 && (chosenHits.length === 0 || barrelDist < chosenHits[0].dist)
          ? barrelDist
          : chosenHits.length > 0
            ? chosenHits[chosenHits.length - 1].dist
            : maxHitDist;

      const endPoint = origin.clone().addScaledVector(dir, finalDist);
      const tracerStart = origin
        .clone()
        .add(new THREE.Vector3(0.15, -0.1, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
      spawnTracer(
        scoped ? origin.clone().addScaledVector(dir, 1.2) : tracerStart,
        endPoint,
        false,
        weapon === 'sniper' && primaryWeapon.id === 'barrett_m82'
      );

      if (hitBarrelIdx >= 0 && (chosenHits.length === 0 || barrelDist <= chosenHits[0].dist)) {
        const b = world.barrels[hitBarrelIdx];
        b.exploded = true;
        b.mesh.visible = false;
        triggerExplosion(new THREE.Vector3(b.x, b.y + 0.6, b.z), 9.2, 220, true);
      }

      for (const h of chosenHits) {
        const hitEnemy = h.enemy;
        const isHeadshot = h.isHeadshot;
        const baseDmg =
          weapon === 'sniper'
            ? primaryWeapon.damage
            : weapon === 'smg'
              ? secondaryWeapon.damage + (loadout.id === 'storm_fighter' ? 8 : 0)
              : 54;
        const dmg = Math.round(baseDmg * (isHeadshot ? 2.5 : 1.0));
        hitEnemy.hp -= dmg;
        hitEnemy.alerted = true;
        hitEnemy.alertTimer = 22;

        if (hitEnemy.role === 'boss_sniper' && hitEnemy.hp > 0 && perchSlots.length > 1) {
          const nextSlot = perchSlots[Math.floor(Math.random() * perchSlots.length)];
          hitEnemy.pos.set(nextSlot.x, nextSlot.y, nextSlot.z);
          hitEnemy.homePos.copy(hitEnemy.pos);
          hitEnemy.rig.root.position.copy(hitEnemy.pos);
          pushBanner(isAr ? 'الزعيم يغير موقعه!' : 'BOSS RELOCATED!', 'warn');
        }

        if (!mutedRef.current && (isHeadshot || hitEnemy.hp <= 0)) {
          playHeadshotConfirmSfx(true, isHeadshot);
        }

        if (hitEnemy.hp <= 0) {
          hitEnemy.alive = false;
          hitEnemy.rig.root.rotation.x = Math.PI / 2;
          hitEnemy.rig.root.position.y = hitEnemy.pos.y + 0.25;
          if (hitEnemy.rig.scopeGlint) hitEnemy.rig.scopeGlint.visible = false;
          for (const m of hitEnemy.rig.thermalMaterials) {
            m.emissive.set('#000000');
            m.emissiveIntensity = 0;
          }
          kills++;
          streakKills++;
          if (isHeadshot) headshots++;
          pushBanner(
            isHeadshot
              ? isAr
                ? `رأس قاتل +${dmg}`
                : `HEADSHOT +${dmg}`
              : isAr
                ? `تمت التصفية +${dmg}`
                : `ELIMINATED +${dmg}`,
            isHeadshot ? 'headshot' : 'kill'
          );
        } else {
          pushBanner(isHeadshot ? `CRIT -${dmg}` : `HIT -${dmg}`, 'objective');
        }
      }

      if (weapon === 'sniper') {
        pitch = Math.min(1.42, pitch + (primaryWeapon.id === 'barrett_m82' ? 0.036 : 0.022));
      } else if (weapon === 'smg') {
        pitch = Math.min(1.42, pitch + 0.006);
      }
      if (ammo[weapon] === 0) startReload();
    };

    const throwGrenade = () => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      if (grenadesLeft <= 0 || grenadeCooldown > 0) return;
      grenadesLeft -= 1;
      grenadeCooldown = 0.85;
      const eyeHeight = crouching ? 1.05 : 1.65;
      const origin = new THREE.Vector3(playerPos.x, playerPos.y + eyeHeight - 0.1, playerPos.z);
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch + 0.18, yaw, 0, 'YXZ')).normalize();
      const mesh = new THREE.Mesh(grenadeGeo, grenadeMat);
      mesh.position.copy(origin);
      scene.add(mesh);
      activeGrenades.push({
        mesh,
        pos: origin,
        vel: dir.multiplyScalar(19.0).add(new THREE.Vector3(0, 4.4, 0)),
        fuse: 1.5,
      });
    };

    const triggerReconPing = () => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      if (reconCooldown > 0) return;
      reconTimer = 7.0;
      reconCooldown = loadout.id === 'ghost_recon' ? 12 : 18;
      if (!mutedRef.current) playReconPingSfx(true);
      pushBanner(isAr ? 'مسح الدرون نشط (7 ثوانٍ)' : 'DRONE RECON ACTIVE (7s)', 'objective');
    };

    const triggerAirstrike = () => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      if (streakKills < 3) {
        pushBanner(isAr ? 'تحتاج 3 إصابات لتفعيل القصف الجوي' : '3 KILLS REQUIRED FOR AIRSTRIKE', 'warn');
        return;
      }
      streakKills -= 3;
      const eyeHeight = crouching ? 1.05 : 1.65;
      const origin = new THREE.Vector3(playerPos.x, playerPos.y + eyeHeight, playerPos.z);
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).normalize();
      const hit = testRayBlockedByWall(origin, dir, 220, world.wallColliders);
      const targetPt = hit.hitPoint ?? origin.clone().addScaledVector(dir, Math.min(85, hit.dist));
      targetPt.y = 0.5;
      if (!mutedRef.current) playMortarWhistleSfx(true);
      pushBanner(isAr ? 'قصف مدفعي قادم!' : 'MORTAR BARRAGE INBOUND!', 'objective');
      for (let i = 0; i < 4; i++) {
        pendingShells.push({
          target: targetPt.clone().add(new THREE.Vector3((Math.random() - 0.5) * 14, 0, (Math.random() - 0.5) * 14)),
          delay: 0.75 + i * 0.34,
        });
      }
    };

    const useMedkit = () => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      if (medkitsLeft <= 0 || hp >= loadout.maxHp) return;
      medkitsLeft -= 1;
      hp = Math.min(loadout.maxHp, hp + 60);
      if (!mutedRef.current) playMedkitStimSfx(true);
      pushBanner(isAr ? 'إسعاف ميداني +60 صحة' : 'MEDKIT STIM +60 HP', 'objective');
    };

    const tryInteract = () => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      for (const spot of world.objectiveSpots) {
        if (spot.completed) continue;
        const d = Math.hypot(playerPos.x - spot.x, playerPos.z - spot.z);
        if (d <= 5.2 && Math.abs(playerPos.y - spot.y) < 3.0) {
          spot.completed = true;
          spot.beacon.visible = false;
          if (chapter.missionKind === 'sabotage_caches') {
            triggerExplosion(new THREE.Vector3(spot.x, spot.y + 0.8, spot.z), 8.2, 175, true);
            pushBanner(isAr ? 'تم تدمير المستودع!' : 'DEPOT DESTROYED!', 'objective');
          } else {
            if (!mutedRef.current) playLevelSfx('collect', true);
            pushBanner(isAr ? 'تم تأمين الهدف! صفّي الأعداء!' : 'SCOUT SECURED! CLEAR SECTOR!', 'objective');
          }
          break;
        }
      }
    };

    // Controls Event Handlers
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (outcomeRef.current === 'playing') setPaused((p) => !p);
        return;
      }
      if (e.code === 'KeyH') {
        setShowControls((s) => !s);
        return;
      }
      if (pausedRef.current || outcomeRef.current !== 'playing') return;

      keys.add(e.code);
      if (e.code === 'Digit1') {
        weapon = 'sniper';
        reloadTimer = 0;
      } else if (e.code === 'Digit2') {
        weapon = 'smg';
        scoped = false;
        if (thermal) {
          thermal = false;
          applyThermalHighlight(false);
        }
        reloadTimer = 0;
      } else if (e.code === 'Digit3') {
        weapon = 'pistol';
        scoped = false;
        if (thermal) {
          thermal = false;
          applyThermalHighlight(false);
        }
        reloadTimer = 0;
      } else if (e.code === 'KeyZ') {
        if (weapon === 'sniper') {
          scoped = !scoped;
          if (!scoped && thermal) {
            thermal = false;
            applyThermalHighlight(false);
          }
        }
      } else if (e.code === 'KeyT') {
        if (scoped) {
          thermal = !thermal;
          applyThermalHighlight(thermal);
          if (!mutedRef.current) playThermalToggleSfx(true, thermal);
        } else if (weapon === 'sniper') {
          scoped = true;
          thermal = true;
          applyThermalHighlight(true);
          if (!mutedRef.current) playThermalToggleSfx(true, true);
        }
      } else if (e.code === 'KeyQ') {
        triggerReconPing();
      } else if (e.code === 'KeyB') {
        triggerAirstrike();
      } else if (e.code === 'KeyX') {
        useMedkit();
      } else if (e.code === 'KeyC' || e.code === 'ControlLeft') {
        crouching = !crouching;
      } else if (e.code === 'KeyR') {
        startReload();
      } else if (e.code === 'KeyG') {
        throwGrenade();
      } else if (e.code === 'KeyE') {
        tryInteract();
      } else if (e.code === 'Space' && onGround) {
        playerVy = 7.0;
        onGround = false;
      } else if (e.code === 'KeyF') {
        fireWeapon();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);

    const onMouseDown = (e: MouseEvent) => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      if (e.button === 2) {
        e.preventDefault();
        if (weapon === 'sniper') {
          scoped = !scoped;
          if (!scoped && thermal) {
            thermal = false;
            applyThermalHighlight(false);
          }
        }
        return;
      }
      if (e.button === 0) {
        if (document.pointerLockElement !== renderer.domElement) {
          try {
            renderer.domElement.requestPointerLock?.();
          } catch {
            // iframe fallback drag look still active
          }
          dragLookActive = true;
          lastDragX = e.clientX;
          lastDragY = e.clientY;
        }
        mouseDownLeft = true;
        fireWeapon();
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        mouseDownLeft = false;
        dragLookActive = false;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      const sens = scoped ? 0.00072 : 0.0022;
      if (document.pointerLockElement === renderer.domElement) {
        yaw -= e.movementX * sens;
        pitch = THREE.MathUtils.clamp(pitch - e.movementY * sens, -1.35, 1.38);
      } else if (dragLookActive) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        yaw -= dx * sens * 1.4;
        pitch = THREE.MathUtils.clamp(pitch - dy * sens * 1.4, -1.35, 1.38);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (pausedRef.current || outcomeRef.current !== 'playing') return;
      const order: SniperWeaponId[] = ['sniper', 'smg', 'pistol'];
      const idx = order.indexOf(weapon);
      weapon = order[(idx + (e.deltaY > 0 ? 1 : 2)) % 3];
      if (weapon !== 'sniper') {
        scoped = false;
        if (thermal) {
          thermal = false;
          applyThermalHighlight(false);
        }
      }
      reloadTimer = 0;
    };

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onPointerLockChange = () => setIsPointerLocked(document.pointerLockElement === renderer.domElement);
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 600;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAcc = 0;
    const _projVec = new THREE.Vector3();

    const drawRadar = () => {
      const rc = radarCanvasRef.current;
      if (!rc) return;
      const ctx = rc.getContext('2d');
      if (!ctx) return;
      const size = rc.width;
      const half = size * 0.5;
      ctx.clearRect(0, 0, size, size);

      ctx.fillStyle = 'rgba(10, 14, 20, 0.82)';
      ctx.beginPath();
      ctx.arc(half, half, half - 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = reconTimer > 0 ? 'rgba(56, 189, 248, 0.5)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(half, half, half * 0.55, 0, Math.PI * 2);
      ctx.stroke();

      const scale = 0.72;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);

      const toRadar = (wx: number, wz: number) => {
        const dx = wx - playerPos.x;
        const dz = wz - playerPos.z;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        return { px: half + rx * scale, py: half + rz * scale, dist: Math.hypot(rx * scale, rz * scale) };
      };

      for (const spot of world.objectiveSpots) {
        if (spot.completed) continue;
        const pt = toRadar(spot.x, spot.z);
        const clampedD = Math.min(half - 6, pt.dist);
        const ang = Math.atan2(pt.py - half, pt.px - half);
        ctx.fillStyle = '#34D399';
        ctx.fillRect(half + Math.cos(ang) * clampedD - 3.5, half + Math.sin(ang) * clampedD - 3.5, 7, 7);
      }

      for (const e of enemies) {
        if (!e.alive) continue;
        const pt = toRadar(e.pos.x, e.pos.z);
        if (pt.dist > half - 5 && !e.isObjectiveTarget && reconTimer <= 0) continue;
        const clampedD = Math.min(half - 5, pt.dist);
        const ang = Math.atan2(pt.py - half, pt.px - half);
        ctx.fillStyle =
          e.role === 'boss_sniper'
            ? '#F59E0B'
            : e.isObjectiveTarget
              ? '#FBBF24'
              : reconTimer > 0
                ? '#38BDF8'
                : e.alerted
                  ? '#EF4444'
                  : '#FB7185';
        ctx.beginPath();
        ctx.arc(half + Math.cos(ang) * clampedD, half + Math.sin(ang) * clampedD, e.isObjectiveTarget ? 3.8 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(half, half - 5.5);
      ctx.lineTo(half - 4, half + 4);
      ctx.lineTo(half + 4, half + 4);
      ctx.closePath();
      ctx.fill();
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (!pausedRef.current && outcomeRef.current === 'playing') {
        elapsedSec += dt;
        fireCooldown = Math.max(0, fireCooldown - dt);
        grenadeCooldown = Math.max(0, grenadeCooldown - dt);
        reconTimer = Math.max(0, reconTimer - dt);
        reconCooldown = Math.max(0, reconCooldown - dt);
        recoilKick = Math.max(0, recoilKick - dt * 0.45);
        damageFlash = Math.max(0, damageFlash - dt * 1.9);
        screenShake = Math.max(0, screenShake - dt * 1.6);

        if (muzzleFlashTimer > 0) {
          muzzleFlashTimer -= dt;
          muzzleFlashLight.intensity = 7.5;
        } else {
          muzzleFlashLight.intensity = 0;
        }

        if (reloadTimer > 0) {
          reloadTimer -= dt;
          if (reloadTimer <= 0) ammo[weapon] = ammoMax[weapon];
        }

        if (mouseDownLeft && weapon === 'smg') fireWeapon();

        if (keys.has('ArrowLeft')) yaw += 1.65 * dt;
        if (keys.has('ArrowRight')) yaw -= 1.65 * dt;
        if (keys.has('ArrowUp')) pitch = Math.min(1.38, pitch + 1.2 * dt);
        if (keys.has('ArrowDown')) pitch = Math.max(-1.35, pitch - 1.2 * dt);

        holdingBreath = scoped && (keys.has('ShiftLeft') || keys.has('ShiftRight')) && breathStamina > 2;
        if (holdingBreath) breathStamina = Math.max(0, breathStamina - dt * 22);
        else breathStamina = Math.min(100, breathStamina + dt * 18);

        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const moveVec = new THREE.Vector3();
        if (keys.has('KeyW')) moveVec.add(forward);
        if (keys.has('KeyS')) moveVec.sub(forward);
        if (keys.has('KeyD')) moveVec.add(right);
        if (keys.has('KeyA')) moveVec.sub(right);
        if (moveVec.lengthSq() > 0) moveVec.normalize();

        const sprinting = !scoped && !crouching && (keys.has('ShiftLeft') || keys.has('ShiftRight'));
        const speed = loadout.moveSpeed * (scoped ? 0.45 : crouching ? 0.62 : sprinting ? 1.4 : 1.0);
        playerPos.x += moveVec.x * speed * dt;
        playerPos.z += moveVec.z * speed * dt;
        resolvePlayerHorizontalCollision(playerPos, 0.46, world.wallColliders);

        const floorH = sampleWalkableFloorHeight(playerPos.x, playerPos.z, playerPos.y, world.walkableSurfaces);
        playerVy -= 19.5 * dt;
        playerPos.y += playerVy * dt;
        if (playerPos.y <= floorH) {
          playerPos.y = floorH;
          playerVy = 0;
          onGround = true;
        } else {
          onGround = false;
        }

        const targetFov = scoped ? (primaryWeapon.zoomFov ?? loadout.maxZoomFov) : sprinting ? 74 : baseFov;
        camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 14, dt);
        camera.updateProjectionMatrix();

        const eyeH = crouching ? 1.05 : 1.65;
        const swayAmp = scoped ? (holdingBreath ? 0.00018 : 0.0028) : 0;
        const shakeX = (Math.random() - 0.5) * screenShake * 0.05;
        const shakeY = (Math.random() - 0.5) * screenShake * 0.05;

        camera.position.set(playerPos.x, playerPos.y + eyeH, playerPos.z);
        camera.rotation.order = 'YXZ';
        camera.rotation.y = yaw + Math.sin(elapsedSec * 2.1) * swayAmp + shakeX;
        camera.rotation.x = pitch + Math.cos(elapsedSec * 1.4) * swayAmp * 1.2 + shakeY;

        weaponRig.visible = !scoped;
        vm.sniperGroup.visible = weapon === 'sniper';
        vm.smgGroup.visible = weapon === 'smg';
        vm.pistolGroup.visible = weapon === 'pistol';
        const walkBob = moveVec.lengthSq() > 0 && onGround ? Math.sin(elapsedSec * (sprinting ? 12 : 8)) * 0.012 : 0;
        const reloadDip = reloadTimer > 0 ? -0.18 : 0;
        weaponRig.position.set(0.24, -0.22 + walkBob + reloadDip, -0.34 + recoilKick);
        weaponRig.rotation.x = recoilKick * 1.55 + (reloadTimer > 0 ? -0.35 : 0);

        // Animate Weather Particles
        const pAttr = world.particleSystem.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = pAttr.array as Float32Array;
        const isRise = chapter.particleKind === 'embers';
        const isRain = chapter.particleKind === 'rain';
        const isSand = chapter.particleKind === 'sand';
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += (isSand ? 6.5 : Math.sin(elapsedSec + i) * 0.5) * dt;
          arr[i + 1] += (isRise ? 2.5 : isRain ? -13.5 : isSand ? -0.7 : -2.6) * dt;
          if (isRise && arr[i + 1] > 34) arr[i + 1] = 0.2;
          if (!isRise && arr[i + 1] < 0) arr[i + 1] = 33.5;
          if (isSand && arr[i] > world.arenaRadius) arr[i] = -world.arenaRadius;
        }
        pAttr.needsUpdate = true;

        // Animate Rising Smoke Plumes & Flickering Fire Wrecks
        for (const sp of world.smokePlumes) {
          sp.sprite.position.y += sp.speed * dt;
          if (sp.sprite.position.y > 19) sp.sprite.position.y = sp.baseY;
          sp.sprite.position.x += Math.sin(elapsedSec + sp.phase) * 0.22 * dt;
        }
        for (const fl of world.fireLights) {
          fl.light.intensity = fl.baseIntensity + Math.sin(elapsedSec * 14 + fl.phase) * 3.5;
        }

        // Pending Mortar Barrage Shells
        for (let si = pendingShells.length - 1; si >= 0; si--) {
          pendingShells[si].delay -= dt;
          if (pendingShells[si].delay <= 0) {
            triggerExplosion(pendingShells[si].target, 12.5, 250, true);
            pendingShells.splice(si, 1);
          }
        }

        // Grenade Physics
        for (let gi = activeGrenades.length - 1; gi >= 0; gi--) {
          const g = activeGrenades[gi];
          g.vel.y -= 18 * dt;
          g.pos.addScaledVector(g.vel, dt);
          const gFloor = sampleWalkableFloorHeight(g.pos.x, g.pos.z, g.pos.y, world.walkableSurfaces);
          if (g.pos.y < gFloor + 0.14) {
            g.pos.y = gFloor + 0.14;
            g.vel.y *= -0.4;
            g.vel.x *= 0.65;
            g.vel.z *= 0.65;
          }
          g.mesh.position.copy(g.pos);
          g.fuse -= dt;
          if (g.fuse <= 0) {
            scene.remove(g.mesh);
            triggerExplosion(g.pos.clone(), 8.8, 195, true);
            activeGrenades.splice(gi, 1);
          }
        }

        // Enemy AI Loop
        let anyGlintWarning = false;
        const playerEyePos = new THREE.Vector3(playerPos.x, playerPos.y + (crouching ? 0.95 : 1.5), playerPos.z);

        for (const e of enemies) {
          if (!e.alive) continue;
          const enemyEye = new THREE.Vector3(e.pos.x, e.pos.y + 1.55, e.pos.z);
          const toPlayer = playerEyePos.clone().sub(enemyEye);
          const distToPlayer = toPlayer.length();
          const dirToPlayer = toPlayer.clone().normalize();
          const los =
            distToPlayer < 150 &&
            !testRayBlockedByWall(enemyEye, dirToPlayer, distToPlayer, world.wallColliders).blocked;

          if (los && distToPlayer < (crouching ? 62 : 95)) {
            e.alerted = true;
            e.alertTimer = 15;
          } else if (e.alertTimer > 0) {
            e.alertTimer -= dt;
            if (e.alertTimer <= 0) e.alerted = false;
          }

          if (e.alerted) {
            e.yaw = Math.atan2(playerPos.x - e.pos.x, playerPos.z - e.pos.z);
            e.rig.root.rotation.y = e.yaw;

            if (e.role === 'rusher' || (e.role === 'rifleman' && distToPlayer > 22)) {
              const stepSpeed = e.role === 'rusher' ? 3.9 : 2.6;
              if (distToPlayer > (e.role === 'rusher' ? 6.5 : 14)) {
                e.pos.x += Math.sin(e.yaw) * stepSpeed * dt;
                e.pos.z += Math.cos(e.yaw) * stepSpeed * dt;
                resolvePlayerHorizontalCollision(e.pos, 0.42, world.wallColliders);
                e.pos.y = sampleWalkableFloorHeight(e.pos.x, e.pos.z, e.pos.y, world.walkableSurfaces);
                e.walkPhase += dt * 9;
                e.rig.leftLeg.rotation.x = Math.sin(e.walkPhase) * 0.55;
                e.rig.rightLeg.rotation.x = -Math.sin(e.walkPhase) * 0.55;
              }
            }

            if (los) {
              if (e.role === 'countersniper' || e.role === 'boss_sniper') {
                if (e.aimTelegraphTimer > 0) {
                  e.aimTelegraphTimer -= dt;
                  anyGlintWarning = true;
                  if (e.rig.scopeGlint) {
                    e.rig.scopeGlint.visible = true;
                    e.rig.scopeGlint.lookAt(camera.position);
                    e.rig.scopeGlint.scale.setScalar(0.85 + Math.sin(elapsedSec * 22) * 0.35);
                  }
                  if (e.aimTelegraphTimer <= 0) {
                    if (e.rig.scopeGlint) e.rig.scopeGlint.visible = false;
                    e.fireCooldown = e.role === 'boss_sniper' ? 2.4 : 3.2;
                    const hitChance = crouching ? 0.36 : 0.6;
                    const missVec = new THREE.Vector3((Math.random() - 0.5) * 1.1, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 1.1);
                    const hitPt = Math.random() < hitChance ? playerEyePos.clone() : playerEyePos.clone().add(missVec);
                    spawnTracer(enemyEye, hitPt, true);
                    if (hitPt.distanceTo(playerEyePos) < 0.45) {
                      hp = Math.max(0, hp - (e.role === 'boss_sniper' ? 32 : 24));
                      damageFlash = 0.85;
                    }
                  }
                } else {
                  e.fireCooldown -= dt;
                  if (e.fireCooldown <= 0) e.aimTelegraphTimer = 1.35;
                }
              } else {
                e.fireCooldown -= dt;
                if (e.fireCooldown <= 0) {
                  e.fireCooldown = e.role === 'rusher' ? 0.78 : 1.55;
                  const acc = Math.max(0.2, 0.52 - distToPlayer * 0.004) * (crouching ? 0.7 : 1.0);
                  const spreadV = new THREE.Vector3((Math.random() - 0.5) * 2.1, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 2.1);
                  const targetPt = Math.random() < acc ? playerEyePos.clone() : playerEyePos.clone().add(spreadV);
                  spawnTracer(enemyEye, targetPt, true);
                  if (targetPt.distanceTo(playerEyePos) < 0.45) {
                    hp = Math.max(0, hp - (e.role === 'officer' ? 12 : 8));
                    damageFlash = 0.55;
                  }
                }
              }
            } else if (e.rig.scopeGlint) {
              e.rig.scopeGlint.visible = false;
              e.aimTelegraphTimer = 0;
            }
          } else {
            if (e.rig.scopeGlint) e.rig.scopeGlint.visible = false;
            if (e.homePos.y < 1.0) {
              const distPatrol = e.pos.distanceTo(e.patrolTarget);
              if (distPatrol < 1.1) {
                e.patrolTarget.set(
                  e.homePos.x + (Math.random() - 0.5) * e.patrolRadius,
                  0,
                  e.homePos.z + (Math.random() - 0.5) * e.patrolRadius
                );
              } else {
                const pYaw = Math.atan2(e.patrolTarget.x - e.pos.x, e.patrolTarget.z - e.pos.z);
                e.yaw = pYaw;
                e.rig.root.rotation.y = pYaw;
                e.pos.x += Math.sin(pYaw) * 1.25 * dt;
                e.pos.z += Math.cos(pYaw) * 1.25 * dt;
                resolvePlayerHorizontalCollision(e.pos, 0.42, world.wallColliders);
                e.walkPhase += dt * 4.5;
                e.rig.leftLeg.rotation.x = Math.sin(e.walkPhase) * 0.35;
                e.rig.rightLeg.rotation.x = -Math.sin(e.walkPhase) * 0.35;
              }
            }
          }
          e.rig.root.position.copy(e.pos);
        }

        // Lifetimes
        for (let i = tracers.length - 1; i >= 0; i--) {
          tracers[i].life -= dt;
          if (tracers[i].life <= 0) {
            scene.remove(tracers[i].line);
            tracers[i].line.geometry.dispose();
            tracers.splice(i, 1);
          }
        }
        for (let i = blasts.length - 1; i >= 0; i--) {
          const b = blasts[i];
          b.life -= dt;
          const p = 1 - b.life / b.maxLife;
          b.mesh.scale.setScalar(1 + p * 8.5);
          (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.88 * (1 - p));
          if (b.life <= 0) {
            scene.remove(b.mesh);
            (b.mesh.material as THREE.Material).dispose();
            blasts.splice(i, 1);
          }
        }

        // Objective Calculation
        let objDone = 0;
        let objTotal = 1;
        let objText = isAr ? chapter.objectiveSummaryAr : chapter.objectiveSummary;

        if (chapter.missionKind === 'assassinate_officers') {
          const targets = enemies.filter((e) => e.role === 'officer');
          objTotal = targets.length;
          objDone = targets.filter((e) => !e.alive).length;
          objText = isAr ? `تصفية القادة (${objDone}/${objTotal})` : `Officers (${objDone}/${objTotal})`;
        } else if (chapter.missionKind === 'countersniper_duel') {
          const targets = enemies.filter((e) => e.role === 'countersniper');
          objTotal = targets.length;
          objDone = targets.filter((e) => !e.alive).length;
          objText = isAr ? `قناصة العدو (${objDone}/${objTotal})` : `Snipers (${objDone}/${objTotal})`;
        } else if (chapter.missionKind === 'sabotage_caches') {
          objTotal = world.objectiveSpots.length;
          objDone = world.objectiveSpots.filter((s) => s.completed).length;
          objText = isAr ? `تدمير المستودعات [E] (${objDone}/${objTotal})` : `Depots [E] (${objDone}/${objTotal})`;
        } else if (chapter.missionKind === 'rescue_and_hold') {
          const spot = world.objectiveSpots[0];
          const aliveCount = enemies.filter((e) => e.alive).length;
          objTotal = 1 + enemies.length;
          objDone = (spot?.completed ? 1 : 0) + (enemies.length - aliveCount);
          objText = !spot?.completed
            ? isAr
              ? 'الوصول لنقطة الإنقاذ [E]'
              : 'Reach Rescue Flare [E]'
            : isAr
              ? `تطهير القطاع (${enemies.length - aliveCount}/${enemies.length})`
              : `Clear Sector (${enemies.length - aliveCount}/${enemies.length})`;
        } else if (chapter.missionKind === 'boss_sniper_hunt') {
          const boss = enemies.find((e) => e.role === 'boss_sniper');
          objTotal = 1;
          objDone = boss && !boss.alive ? 1 : 0;
          objText = isAr ? `الزعيم القناص (${objDone}/1)` : `Boss Sniper (${objDone}/1)`;
        }

        for (const line of chapter.storyLines) {
          if (triggeredStoryIds.has(line.id)) continue;
          if (
            (line.triggerAtSec !== undefined && elapsedSec >= line.triggerAtSec) ||
            (line.triggerOnKills !== undefined && kills >= line.triggerOnKills) ||
            (line.triggerOnObjectiveHalf && objTotal > 0 && objDone >= Math.ceil(objTotal * 0.5))
          ) {
            triggeredStoryIds.add(line.id);
            setActiveRadio(line);
          }
        }

        if (hp <= 0 && !winReported) {
          outcomeRef.current = 'lost';
          setOutcome('lost');
          if (!mutedRef.current) playLevelSfx('hurt', true);
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
        } else if (objDone >= objTotal && objTotal > 0 && !winReported) {
          winReported = true;
          outcomeRef.current = 'won';
          setOutcome('won');
          if (!mutedRef.current) playLevelSfx('levelup', true);
          if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
          onMissionWin({
            chapterId: chapter.id,
            timeSec: Math.round(elapsedSec),
            kills,
            headshots,
            isProcedural: Boolean(chapter.isProcedural),
          });
        }

        hudSyncAcc += dt;
        if (hudSyncAcc >= 0.065) {
          hudSyncAcc = 0;

          const lookOrigin = new THREE.Vector3(playerPos.x, playerPos.y + eyeH, playerPos.z);
          const lookDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ')).normalize();
          const rfWall = testRayBlockedByWall(lookOrigin, lookDir, 320, world.wallColliders);

          let interactPrompt: string | null = null;
          for (const spot of world.objectiveSpots) {
            if (!spot.completed && Math.hypot(playerPos.x - spot.x, playerPos.z - spot.z) <= 5.2) {
              interactPrompt = isAr ? `[E] تنفيذ: ${spot.labelAr}` : `[E] Action: ${spot.label}`;
              break;
            }
          }

          // Project 3D Recon Markers when Drone Ping is active
          if (reconTimer > 0) {
            const markers: ReconMarker[] = [];
            for (const e of enemies) {
              if (!e.alive) continue;
              _projVec.set(e.pos.x, e.pos.y + 1.9, e.pos.z).project(camera);
              if (_projVec.z < 1 && _projVec.x > -1 && _projVec.x < 1 && _projVec.y > -1 && _projVec.y < 1) {
                markers.push({
                  id: e.id,
                  xPct: (_projVec.x * 0.5 + 0.5) * 100,
                  yPct: (-_projVec.y * 0.5 + 0.5) * 100,
                  dist: Math.round(e.pos.distanceTo(playerPos)),
                  isTarget: e.isObjectiveTarget,
                });
              }
            }
            setReconMarkers(markers);
          } else {
            setReconMarkers([]);
          }

          const boss = enemies.find((e) => e.role === 'boss_sniper');
          setHud({
            hp: Math.ceil(hp),
            maxHp: loadout.maxHp,
            weapon,
            scoped,
            thermal,
            crouching,
            breathPct: Math.round(breathStamina),
            holdingBreath,
            ammoSniper: ammo.sniper,
            ammoSniperMax: ammoMax.sniper,
            ammoSmg: ammo.smg,
            ammoSmgMax: ammoMax.smg,
            ammoPistol: ammo.pistol,
            ammoPistolMax: ammoMax.pistol,
            reloading: reloadTimer > 0,
            grenades: grenadesLeft,
            medkits: medkitsLeft,
            reconCooldown: Math.ceil(reconCooldown),
            reconActive: reconTimer > 0,
            streakKills,
            airstrikeReady: streakKills >= 3,
            kills,
            headshots,
            objDone,
            objTotal,
            objText,
            elapsedSec: Math.floor(elapsedSec),
            rangeMeters: Math.round(rfWall.dist),
            interactPrompt,
            bossHp: boss && boss.alive ? Math.ceil(boss.hp) : 0,
            bossMaxHp: boss ? boss.maxHp : 0,
            damageFlash,
            glintWarning: anyGlintWarning,
          });
          drawRadar();
        }
      }

      renderer.render(scene, camera);
      if (isSoftwareGl && typeof (gl as WebGL2RenderingContext).fenceSync === 'function') {
        const gl2 = gl as WebGL2RenderingContext;
        const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (sync) gl2.deleteSync(sync);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('mousemove', onMouseMove);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      for (const e of enemies) {
        for (const g of e.rig.disposables.geometries) g.dispose();
        for (const m of e.rig.disposables.materials) m.dispose();
      }
      for (const g of world.disposables.geometries) g.dispose();
      for (const m of world.disposables.materials) m.dispose();
      for (const t of world.disposables.textures) t.dispose();
      for (const g of vm.disposables.geometries) g.dispose();
      for (const m of vm.disposables.materials) m.dispose();
      envTex.dispose();
      tracerMat.dispose();
      barrettTracerMat.dispose();
      enemyTracerMat.dispose();
      blastGeo.dispose();
      grenadeGeo.dispose();
      grenadeMat.dispose();
      renderer.dispose();
    };
  }, [chapter, loadout, primaryWeapon, secondaryWeapon, runSeed, isAr, onMissionWin, pushBanner]);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const activeAmmo =
    hud.weapon === 'sniper' ? hud.ammoSniper : hud.weapon === 'smg' ? hud.ammoSmg : hud.ammoPistol;
  const activeMax =
    hud.weapon === 'sniper' ? hud.ammoSniperMax : hud.weapon === 'smg' ? hud.ammoSmgMax : hud.ammoPistolMax;

  return (
    <div className="relative w-full h-[calc(100vh-88px)] min-h-[600px] bg-[#0B0E12] rounded-xl overflow-hidden border border-[#232933] select-none">
      {/* Three.js WebGL Mount (FLIR Thermal CSS tint applied cleanly only when scoped+thermal) */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-crosshair"
        style={hud.thermal && hud.scoped ? { filter: 'grayscale(100%) contrast(165%) brightness(92%) sepia(100%) hue-rotate(155deg)' } : undefined}
      />

      {/* Drone Recon 3D Projected Enemy Markers */}
      {reconMarkers.length > 0 && outcome === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {reconMarkers.map((m) => (
            <div
              key={m.id}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
              style={{ left: `${m.xPct}%`, top: `${m.yPct}%` }}
            >
              <span
                className={`w-3 h-3 rotate-45 border-2 ${
                  m.isTarget ? 'border-amber-400 bg-amber-500/30' : 'border-sky-400 bg-sky-500/20'
                }`}
              />
              <span className="mt-0.5 text-[10px] font-code font-bold text-white bg-black/70 px-1 rounded tabular-nums">
                {m.dist}m
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Optical Ballistic Scope Overlay (Normal & FLIR Thermal Modes) */}
      {hud.scoped && outcome === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, transparent 27%, rgba(4, 7, 10, 0.94) 31%, rgba(2, 4, 6, 0.98) 100%)',
            }}
          />
          <div className="relative w-[min(64vh,64vw)] h-[min(64vh,64vw)] rounded-full border-2 border-[#1F2732] flex items-center justify-center">
            <div className={`absolute inset-x-0 top-1/2 h-[1.5px] ${hud.thermal ? 'bg-amber-300/80' : 'bg-black/85'}`} />
            <div className={`absolute inset-y-0 left-1/2 w-[1.5px] ${hud.thermal ? 'bg-amber-300/80' : 'bg-black/85'}`} />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full border border-red-500" />
            <div className="absolute top-[16%] left-1/2 -translate-x-1/2 px-2 py-0.5 bg-black/75 text-sky-300 font-code text-[11px] rounded">
              {hud.thermal ? 'FLIR THERMAL ON [T]' : 'OPTIC 14x · [T] THERMAL'}
            </div>
            <div className="absolute bottom-[16%] left-1/2 -translate-x-1/2 px-2.5 py-0.5 bg-black/75 text-[#E5E7EB] font-code text-[11px] tabular-nums rounded">
              {hud.rangeMeters}m · {hud.holdingBreath ? (isAr ? 'نفس ثابت' : 'STEADY') : isAr ? '[Shift] تثبيت' : '[Shift] Breath'}
            </div>
          </div>
        </div>
      )}

      {/* Unscoped Center Crosshair */}
      {!hud.scoped && outcome === 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <div className="relative w-6 h-6">
            <span className="absolute left-1/2 top-0 -translate-x-1/2 w-[1.5px] h-2 bg-white/85" />
            <span className="absolute left-1/2 bottom-0 -translate-x-1/2 w-[1.5px] h-2 bg-white/85" />
            <span className="absolute top-1/2 left-0 -translate-y-1/2 h-[1.5px] w-2 bg-white/85" />
            <span className="absolute top-1/2 right-0 -translate-y-1/2 h-[1.5px] w-2 bg-white/85" />
          </div>
        </div>
      )}

      {hud.damageFlash > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{ boxShadow: `inset 0 0 110px rgba(220, 38, 38, ${Math.min(0.85, hud.damageFlash)})` }}
        />
      )}

      {/* Top HUD Bar */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <canvas
            ref={radarCanvasRef}
            width={116}
            height={116}
            className="rounded-full border border-white/20 shadow-lg shrink-0"
          />
          <div className="bg-[#0C1118]/86 border border-white/10 rounded-lg px-3.5 py-2 text-white max-w-md">
            <div className="text-[11px] uppercase tracking-wider text-amber-400 font-semibold">
              {isAr ? chapter.chapterBadgeAr : chapter.chapterBadge}
            </div>
            <div className="text-sm font-bold leading-tight mt-0.5">{hud.objText}</div>
            <div className="text-[11px] text-slate-300 mt-1 flex items-center gap-2 font-code tabular-nums">
              <span>{formatTime(hud.elapsedSec)}</span>
              <span>·</span>
              <span>
                {isAr ? 'البطل:' : 'Hero:'} {isAr ? chapter.heroNameAr : chapter.heroName}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5">
          {hud.bossMaxHp > 0 && hud.bossHp > 0 && (
            <div className="bg-[#11151B]/90 border border-red-500/45 rounded-lg px-4 py-1.5 min-w-[260px]">
              <div className="flex items-center justify-between text-[11px] font-bold text-red-300 mb-1">
                <span>{isAr ? 'الزعيم القناص' : 'BOSS SNIPER'}</span>
                <span className="font-code tabular-nums">
                  {hud.bossHp}/{hud.bossMaxHp}
                </span>
              </div>
              <div className="h-1.5 bg-black/70 rounded-full overflow-hidden">
                <div className="h-full bg-red-500" style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }} />
              </div>
            </div>
          )}
          {hud.glintWarning && (
            <div className="px-3 py-1 rounded bg-red-600/90 text-white text-xs font-bold flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              <span>{isAr ? 'وميض قناص معادٍ! احتمِ فوراً!' : 'SNIPER GLINT! TAKE COVER!'}</span>
            </div>
          )}
          {hud.interactPrompt && (
            <div className="px-3.5 py-1.5 rounded bg-emerald-600/92 text-white text-xs font-bold">
              {hud.interactPrompt}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-lg bg-[#0C1118]/88 border border-white/15 text-slate-200 hover:text-white cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="p-2 rounded-lg bg-[#0C1118]/88 border border-white/15 text-slate-200 hover:text-white cursor-pointer"
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0C1118]/88 border border-white/15 text-xs font-semibold text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isAr ? 'العوالم' : 'Worlds'}</span>
          </button>
        </div>
      </div>

      {/* Center Floating Feedback Banners */}
      <div className="pointer-events-none absolute top-[34%] left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1">
        {banners.map((b) => (
          <div
            key={b.id}
            className={`px-3 py-0.5 rounded text-xs font-extrabold tracking-wider ${
              b.tone === 'headshot'
                ? 'bg-red-600/92 text-white'
                : b.tone === 'kill'
                  ? 'bg-amber-500/92 text-black'
                  : b.tone === 'warn'
                    ? 'bg-rose-700/92 text-white'
                    : 'bg-sky-600/92 text-white'
            }`}
          >
            {b.text}
          </div>
        ))}
      </div>

      {/* Story Dispatch Radio */}
      {activeRadio && outcome === 'playing' && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 z-20 w-[min(640px,92%)] bg-[#0C1118]/90 border border-amber-500/35 rounded-lg px-4 py-2.5 text-white">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-amber-400">
            <span>{isAr ? activeRadio.speakerAr : activeRadio.speaker}</span>
            <button
              type="button"
              onClick={() => setActiveRadio(null)}
              className="pointer-events-auto text-slate-400 hover:text-white text-[10px]"
            >
              ✕
            </button>
          </div>
          <p className="text-xs sm:text-sm text-slate-100 mt-0.5 leading-relaxed">
            {isAr ? activeRadio.textAr : activeRadio.text}
          </p>
        </div>
      )}

      {!isPointerLocked && outcome === 'playing' && !paused && (
        <div className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded bg-black/75 border border-white/15 text-[11px] text-slate-200">
          {isAr
            ? 'اضغط داخل الساحة لتوجيه القناص بالماوس · كليك يمين/Z منظار · T حراري · Q درون'
            : 'Click arena for 360° aim · RMB/Z Scope · T Thermal · Q Recon Drone · B Mortar'}
        </div>
      )}

      {/* Bottom Left: Health, Breath & Gadgets */}
      <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-col gap-2">
        {showControls && (
          <div className="bg-[#0C1118]/82 border border-white/10 rounded-lg px-3 py-1.5 text-[11px] text-slate-300 space-y-0.5 max-w-md">
            <div>
              {isAr
                ? 'WASD حركة · Shift ركض/ثبات نفس · C انحناء · Space قفز · [H إخفاء]'
                : 'WASD Move · Shift Sprint/Breath · C Crouch · Space Jump · [H Hide]'}
            </div>
            <div>
              {isAr
                ? '1 قناص · 2 رشاش · 3 كاتم · T حراري · Q درون · B قصف · X إسعاف · G قنبلة'
                : '1 Sniper · 2 Rifle · 3 Silenced · T Thermal · Q Drone · B Mortar · X Heal · G Frag'}
            </div>
          </div>
        )}
        <div className="bg-[#0C1118]/90 border border-white/12 rounded-lg px-3.5 py-2 flex items-center gap-4 text-white">
          <div className="flex items-center gap-2">
            <Heart className="w-4 h-4 text-red-500" />
            <div className="text-base font-bold font-code tabular-nums">
              {hud.hp}
              <span className="text-xs text-slate-400">/{hud.maxHp}</span>
            </div>
          </div>
          <div className="h-6 w-px bg-white/15" />
          <div className="flex items-center gap-2 text-[11px] font-code tabular-nums">
            <span className={hud.medkits > 0 ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
              [X] {hud.medkits}
            </span>
            <span className={hud.reconActive ? 'text-sky-300 font-bold' : hud.reconCooldown > 0 ? 'text-slate-500' : 'text-sky-400 font-bold'}>
              <Radar className="inline w-3.5 h-3.5 me-0.5" />
              [Q]{hud.reconCooldown > 0 ? ` ${hud.reconCooldown}s` : ''}
            </span>
            <span className={hud.airstrikeReady ? 'text-amber-400 font-bold' : 'text-slate-500'}>
              [B] {Math.min(3, hud.streakKills)}/3
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Right: Modern Weapon Slot Strip & Ammo */}
      <div className="pointer-events-none absolute bottom-3 right-3 z-20 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5 text-[11px]">
          {(['sniper', 'smg', 'pistol'] as SniperWeaponId[]).map((wId) => {
            const active = hud.weapon === wId;
            const label =
              wId === 'sniper'
                ? isAr
                  ? `1 ${primaryWeapon.nameAr}`
                  : `1 ${primaryWeapon.id.toUpperCase()}`
                : wId === 'smg'
                  ? isAr
                    ? `2 ${secondaryWeapon.nameAr}`
                    : `2 ${secondaryWeapon.id.toUpperCase()}`
                  : isAr
                    ? '3 كاتم USP'
                    : '3 USP-45';
            return (
              <div
                key={wId}
                className={`px-2.5 py-1 rounded border font-semibold ${
                  active
                    ? 'bg-amber-500 text-black border-amber-400'
                    : 'bg-[#0C1118]/86 text-slate-300 border-white/15'
                }`}
              >
                {label}
              </div>
            );
          })}
        </div>
        <div className="bg-[#0C1118]/90 border border-white/12 rounded-lg px-4 py-2 flex items-center gap-4 text-white">
          <div className="flex items-center gap-2">
            <Crosshair className="w-4 h-4 text-amber-400" />
            <div className="text-xl font-bold font-code tabular-nums">
              {hud.reloading ? (isAr ? 'تلقيم...' : 'RELOAD') : `${activeAmmo}/${activeMax}`}
            </div>
          </div>
          <div className="h-6 w-px bg-white/15" />
          <div className="text-xs font-semibold text-amber-300 font-code tabular-nums">
            {isAr ? `قنابل [G]: ${hud.grenades}` : `FRAG [G]: ${hud.grenades}`}
          </div>
        </div>
      </div>

      {contextLost && (
        <div className="absolute inset-0 z-30 bg-black/85 flex items-center justify-center text-white text-sm">
          {isAr ? 'جاري استعادة رسوميات WebGL 3D...' : 'Restoring 3D WebGL context...'}
        </div>
      )}

      {/* Pause Modal */}
      {paused && outcome === 'playing' && (
        <div className="absolute inset-0 z-30 bg-black/78 flex items-center justify-center p-4">
          <div className="bg-[#12171F] border border-white/15 rounded-xl p-6 max-w-md w-full text-white space-y-4">
            <h3 className="text-lg font-bold">{isAr ? 'تم إيقاف المهمة مؤقتاً' : 'Mission Paused'}</h3>
            <p className="text-xs text-slate-300 leading-relaxed">{isAr ? chapter.storyIntroAr : chapter.storyIntro}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaused(false)}
                className="flex-1 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold cursor-pointer"
              >
                {isAr ? 'متابعة القتال' : 'Resume Battle'}
              </button>
              <button
                type="button"
                onClick={() => setRunSeed((s) => s + 1)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold cursor-pointer"
              >
                {isAr ? 'إعادة' : 'Restart'}
              </button>
              <button
                type="button"
                onClick={onNewRandomWorld}
                className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-sm font-semibold cursor-pointer"
              >
                {isAr ? 'عالم جديد' : 'New World'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Victory / Defeat Story & Real History Epilogue */}
      {outcome !== 'playing' && (
        <div className="absolute inset-0 z-30 bg-black/84 flex items-center justify-center p-4">
          <div className="bg-[#11161E] border border-white/15 rounded-xl p-6 max-w-lg w-full text-white space-y-4 shadow-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
              {outcome === 'won'
                ? isAr
                  ? 'تم تحرير العالم البطولي بنجاح'
                  : 'HISTORICAL SECTOR LIBERATED'
                : isAr
                  ? 'سقط المقاتل في الميدان'
                  : 'KIA IN ACTION'}
            </div>
            <h3 className="text-2xl font-bold">{isAr ? chapter.titleAr : chapter.title}</h3>
            <p className="text-xs font-semibold text-sky-300">
              {isAr ? `البطل: ${chapter.heroNameAr} · ${chapter.dateLabelAr}` : `Hero: ${chapter.heroName} · ${chapter.dateLabel}`}
            </p>
            <p className="text-sm text-slate-200 leading-relaxed">
              {outcome === 'won'
                ? isAr
                  ? chapter.realFactAr
                  : chapter.realFact
                : isAr
                  ? 'استخدم المنظار الحراري [T] ومسح الدرون [Q] لتحديد القناصة خلف الجدران قبل التقدم.'
                  : 'Use Thermal Optic [T] and Recon Drone [Q] to spot entrenched snipers before crossing open ground.'}
            </p>
            {outcome === 'won' && (
              <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 leading-relaxed">
                {isAr ? chapter.transitionLeadAr : chapter.transitionLead}
              </div>
            )}
            <div className="grid grid-cols-3 gap-2 text-center bg-black/35 rounded-lg p-3 font-code tabular-nums">
              <div>
                <div className="text-[11px] text-slate-400">{isAr ? 'الوقت' : 'TIME'}</div>
                <div className="text-base font-bold">{formatTime(hud.elapsedSec)}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{isAr ? 'الإصابات' : 'KILLS'}</div>
                <div className="text-base font-bold">{hud.kills}</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">{isAr ? 'قنص بالرأس' : 'HEADSHOTS'}</div>
                <div className="text-base font-bold text-red-400">{hud.headshots}</div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {outcome === 'won' && hasNextChapter && (
                <button
                  type="button"
                  onClick={onNextChapter}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold cursor-pointer"
                >
                  <span>{isAr ? 'العالم التالي في التاريخ' : 'Next Historical World'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={onNewRandomWorld}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                <span>{isAr ? 'عالم ومهمة جديدة' : 'Random World'}</span>
              </button>
              <button
                type="button"
                onClick={() => setRunSeed((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'إعادة' : 'Retry'}</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-3.5 py-2.5 rounded-lg border border-white/15 text-slate-300 hover:text-white text-sm font-semibold cursor-pointer"
              >
                {isAr ? 'أرشيف الـ 41 عالماً' : 'All 41 Worlds'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
