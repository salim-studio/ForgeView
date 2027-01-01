import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  Compass,
  Flag,
  Heart,
  LogOut,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  WarBuildingBox,
  WarEnemyArchetype,
  WarTheaterSpec,
  WarTrapSpec,
  WarWeaponSpec,
} from '../types/warfront';
import {
  WARFRONT_CATEGORY_META,
  WARFRONT_CITY_HALF,
  formatWarYear,
  generateWarfrontCity,
  resolveWarfrontCollision,
} from '../data/warfrontData';
import {
  createWarfrontAtmosphereProps,
  createWarfrontBuildingMesh,
  createWarfrontCheckpointMesh,
  createWarfrontFoliage,
  createWarfrontGroundTexture,
  createWarfrontRoadTexture,
  createWarfrontSkyDome,
  createWarfrontSoldierRig,
  createWarfrontStreetlamps,
  createWarfrontTrapMesh,
  createWarfrontWeaponMesh,
  createWarfrontWeather,
  type WarSoldierRig,
  type WarTrapRig,
} from '../data/warfrontAssets';
import { WarfrontWeaponIcon } from './WarfrontWeaponIcon';
import {
  playBarrett50Sfx,
  playExplosionSfx,
  playHeadshotConfirmSfx,
  playMedkitStimSfx,
  playSmgShotSfx,
  playSniperRifleSfx,
  playSuppressedPistolSfx,
  startLevelMusic,
  stopLevelMusic,
} from '../utils/gameAudioEngine';

import type { GameProductionConfig } from '../types/productionStudio';

export interface Warfront3dViewportProps {
  theater: WarTheaterSpec;
  studioConfig?: GameProductionConfig;
  onExit: () => void;
  onNextTheater: () => void;
  onVictory: (theaterId: string, timeSec: number, kills: number) => void;
}

interface EnemyState {
  id: string;
  archetype: WarEnemyArchetype;
  rig: WarSoldierRig;
  x: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  waypointIdx: number;
  nextShotAt: number;
  strafeDir: number;
  nextStrafeAt: number;
  hitFlashUntil: number;
  snareUntil: number;
  weapon: WarWeaponSpec;
}

interface TrapState {
  spec: WarTrapSpec;
  rig: WarTrapRig;
  active: boolean;
  triggered: boolean;
  disarmed: boolean;
  nextTickAt: number;
}

interface ActiveTracer {
  line: THREE.Line;
  expiresAt: number;
}

interface ActiveSpark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  startedAt: number;
  durationMs: number;
}

interface ActiveShell {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  expiresAt: number;
}

interface ActiveGrenade {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuseAt: number;
}

interface ActiveExplosion {
  mesh: THREE.Mesh;
  startedAt: number;
  durationMs: number;
  maxRadius: number;
}

interface GroundPickup {
  id: string;
  kind: 'medkit' | 'ammo';
  mesh: THREE.Mesh;
  x: number;
  z: number;
  collected: boolean;
}

interface KillFeedEntry {
  id: number;
  weapon: string;
  headshot: boolean;
  distance: number;
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookAt = new THREE.Vector3();

function rayHitsBox2D(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  b: WarBuildingBox
): boolean {
  if (b.h < 2.2) return false;
  const dx = x2 - x1;
  const dz = z2 - z1;
  const minX = b.x - b.w * 0.5;
  const maxX = b.x + b.w * 0.5;
  const minZ = b.z - b.d * 0.5;
  const maxZ = b.z + b.d * 0.5;

  let tMin = 0;
  let tMax = 1;
  if (Math.abs(dx) < 1e-6) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    const o = 1 / dx;
    let t1 = (minX - x1) * o;
    let t2 = (maxX - x1) * o;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  if (Math.abs(dz) < 1e-6) {
    if (z1 < minZ || z1 > maxZ) return false;
  } else {
    const o = 1 / dz;
    let t1 = (minZ - z1) * o;
    let t2 = (maxZ - z1) * o;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return false;
  }
  return true;
}

export function Warfront3dViewport({
  theater,
  studioConfig,
  onExit,
  onNextTheater,
  onVictory,
}: Warfront3dViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);

  const [restartNonce, setRestartNonce] = useState(0);
  const [soundOn, setSoundOn] = useState(true);
  const [firstPerson, setFirstPerson] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [adsActive, setAdsActive] = useState(false);
  const [firingBloom, setFiringBloom] = useState(false);
  const [damageFlash, setDamageFlash] = useState(false);
  const [webglLost, setWebglLost] = useState(false);
  const [killFeed, setKillFeed] = useState<KillFeedEntry[]>([]);
  const [hitMarker, setHitMarker] = useState<{
    damage: number;
    headshot: boolean;
    killed: boolean;
    key: number;
  } | null>(null);
  const [streakBanner, setStreakBanner] = useState<{
    title: string;
    color: string;
    key: number;
  } | null>(null);

  const [radarZoomed, setRadarZoomed] = useState(false);
  const radarZoomedRef = useRef(radarZoomed);
  radarZoomedRef.current = radarZoomed;

  const studioConfigRef = useRef(studioConfig);
  studioConfigRef.current = studioConfig;

  const initMaxHp = Math.max(40, Math.round(studioConfig?.playerMaxHp ?? 100));
  const [hud, setHud] = useState(() => ({
    hp: initMaxHp,
    maxHp: initMaxHp,
    weaponIdx: 0,
    ammo: theater.weapons[0].magSize,
    reloading: false,
    reloadPct: 0,
    medkits: studioConfig?.startingMedkits ?? 3,
    grenades: studioConfig?.startingGrenades ?? 3,
    dashReady: true,
    snared: false,
    nearbyTrapKind: null as string | null,
    trapsCleared: 0,
    kills: 0,
    headshots: 0,
    enemiesAlive: theater.enemyCountBase,
    nearestCpLabel: theater.objectives[0],
    nearestCpDist: 50,
    checkpoints: theater.objectives.map((label) => ({
      label,
      progress: 0,
      captured: false,
    })),
    elapsedSec: 0,
    outcome: 'playing' as 'playing' | 'victory' | 'defeat',
  }));

  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const firstPersonRef = useRef(firstPerson);
  firstPersonRef.current = firstPerson;
  const onVictoryRef = useRef(onVictory);
  onVictoryRef.current = onVictory;

  useEffect(() => {
    startLevelMusic(
      {
        title: theater.title,
        bpm: theater.musicBpm,
        baseHz: theater.musicBaseHz,
        scale: theater.musicScale,
        wave: 'sawtooth',
      },
      soundOn
    );
    return () => stopLevelMusic();
  }, [theater, soundOn]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const layout = generateWarfrontCity(theater);
    const { buildings, checkpoints, traps, spawnPoint, patrolPoints, trees } = layout;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(theater.palette.fogColor, theater.palette.fogDensity);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 640;
    const camera = new THREE.PerspectiveCamera(65, width / height, 0.12, 1650);
    scene.add(camera);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => setWebglLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(
      theater.palette.hemiSky,
      theater.palette.hemiGround,
      1.0
    );
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(
      theater.palette.sunColor,
      theater.palette.sunIntensity
    );
    sun.position.set(72, 98, -58);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -95;
      sun.shadow.camera.right = 95;
      sun.shadow.camera.top = 95;
      sun.shadow.camera.bottom = -95;
      sun.shadow.camera.near = 10;
      sun.shadow.camera.far = 260;
      sun.shadow.bias = -0.0005;
      sun.shadow.normalBias = 0.03;
    }
    scene.add(sun);
    scene.add(sun.target);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    scene.add(createWarfrontSkyDome(theater));

    // Colossal 1,900m ground plane extending to the horizon
    const groundTex = createWarfrontGroundTexture(
      theater.palette.groundBase,
      theater.palette.isSnow,
      maxAniso
    );
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1900, 1900),
      new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.92, metalness: 0.02 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Grand 1,040m boulevards + inner ring roads at ±165m
    const isCobble =
      theater.architecture === 'french_town' ||
      theater.architecture === 'french_haussmann' ||
      theater.architecture === 'soviet_ruin' ||
      theater.architecture === 'medieval_castle';
    const isModern = theater.architecture === 'modern_panel';
    const roadTex = createWarfrontRoadTexture(theater.palette.roadColor, isCobble, isModern, maxAniso);
    const roadMat = new THREE.MeshStandardMaterial({
      map: roadTex.map,
      bumpMap: roadTex.bump,
      bumpScale: 0.08,
      roughness: 0.84,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const roadLen = WARFRONT_CITY_HALF * 2;
    const roadNS = new THREE.Mesh(new THREE.PlaneGeometry(19, roadLen), roadMat);
    roadNS.rotation.x = -Math.PI / 2;
    roadNS.position.y = 0.03;
    roadNS.receiveShadow = true;
    const roadEW = new THREE.Mesh(new THREE.PlaneGeometry(roadLen, 19), roadMat);
    roadEW.rotation.x = -Math.PI / 2;
    roadEW.position.y = 0.03;
    roadEW.receiveShadow = true;
    scene.add(roadNS, roadEW);

    for (const ringOff of [-165, 165]) {
      const rV = new THREE.Mesh(new THREE.PlaneGeometry(13, roadLen * 0.72), roadMat);
      rV.rotation.x = -Math.PI / 2;
      rV.position.set(ringOff, 0.025, 0);
      rV.receiveShadow = true;
      const rH = new THREE.Mesh(new THREE.PlaneGeometry(roadLen * 0.72, 13), roadMat);
      rH.rotation.x = -Math.PI / 2;
      rH.position.set(0, 0.025, ringOff);
      rH.receiveShadow = true;
      scene.add(rV, rH);
    }

    // Raised curb sidewalks along main boulevards
    if (theater.architecture !== 'vietnam_hut') {
      const curbMat = new THREE.MeshStandardMaterial({
        color: theater.palette.isSnow ? '#CBD5E1' : '#8B857D',
        roughness: 0.88,
      });
      for (const sx of [-1, 1]) {
        const curbNS = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, roadLen), curbMat);
        curbNS.position.set(sx * 10.9, 0.08, 0);
        curbNS.receiveShadow = true;
        scene.add(curbNS);
      }
    }

    // Textured buildings, cover, streetlamps, trees, traps & fires/smoke
    for (const b of buildings) {
      scene.add(createWarfrontBuildingMesh(b, theater, maxAniso));
    }
    const activeTraps =
      studioConfig && !studioConfig.trapsEnabled
        ? []
        : traps.slice(
            0,
            Math.max(
              0,
              Math.round(traps.length * (studioConfig?.trapDensity ?? 1))
            )
          );
    const trapStates: TrapState[] = activeTraps.map((spec) => {
      const rig = createWarfrontTrapMesh(spec);
      scene.add(rig.group);
      return { spec, rig, active: true, triggered: false, disarmed: false, nextTickAt: 0 };
    });
    scene.add(createWarfrontFoliage(trees, theater));
    scene.add(createWarfrontStreetlamps(theater));
    const atmo = createWarfrontAtmosphereProps();
    scene.add(atmo.group);

    // Era weather particles
    const weather = createWarfrontWeather(theater.weather);
    scene.add(weather.points);

    // 3 Liberation Checkpoints
    const cpStates = checkpoints.map((cp) => {
      const visual = createWarfrontCheckpointMesh(theater.palette.accentColor);
      visual.group.position.set(cp.x, 0, cp.z);
      scene.add(visual.group);
      return { ...cp, progress: 0, captured: false, visual };
    });

    // Dedicated First-Person Viewmodel Weapon (shown in 1st-Person mode!)
    const fpWeaponRoot = new THREE.Group();
    const fpWeaponModelHolder = new THREE.Group();
    fpWeaponModelHolder.add(createWarfrontWeaponMesh(theater.weapons[0]));
    fpWeaponRoot.add(fpWeaponModelHolder);
    const fpMuzzleFlash = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.08, 0),
      new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.94 })
    );
    fpMuzzleFlash.position.set(0, 0.05, 0.95);
    fpMuzzleFlash.visible = false;
    fpWeaponRoot.add(fpMuzzleFlash);
    fpWeaponRoot.position.set(0.28, -0.26, -0.52);
    fpWeaponRoot.rotation.y = Math.PI;
    fpWeaponRoot.visible = false;
    camera.add(fpWeaponRoot);

    // Player physics & combat state (smooth velocity acceleration/deceleration!)
    const player = {
      x: spawnPoint.x,
      y: 0,
      z: spawnPoint.z,
      vx: 0,
      vz: 0,
      vy: 0,
      yaw: spawnPoint.yaw,
      pitch: -0.04,
      onGround: true,
      crouching: false,
      sprinting: false,
      hp: initMaxHp,
      maxHp: initMaxHp,
      weaponIdx: 0,
      ammoByIdx: theater.weapons.map((w) => w.magSize),
      reloadingUntil: 0,
      reloadStartAt: 0,
      medkits: studioConfig?.startingMedkits ?? 3,
      grenades: studioConfig?.startingGrenades ?? 3,
      kills: 0,
      headshots: 0,
      fireHeld: false,
      ads: false,
      nextFireAt: 0,
      shake: 0,
      fpRecoil: 0,
      fpFlashUntil: 0,
      bobPhase: 0,
      strafeTilt: 0,
      dashCooldownUntil: 0,
      dashUntil: 0,
      dashX: 0,
      dashZ: 0,
      snareUntil: 0,
      trapsCleared: 0,
      outcome: 'playing' as 'playing' | 'victory' | 'defeat',
      startedAt: performance.now(),
      streakCount: 0,
      lastKillAt: 0,
    };

    const playerRig = createWarfrontSoldierRig(true, theater, theater.weapons[0]);
    playerRig.root.position.set(player.x, 0, player.z);
    playerRig.root.rotation.y = player.yaw;
    scene.add(playerRig.root);

    // Enemy squads with distinct archetypes: rifleman, heavy, sniper, flanker
    const enemies: EnemyState[] = [];
    const enemyPings: Array<{ x: number; z: number; expiresAt: number }> = [];
    const enemyWeaponChoices = [
      theater.weapons[0],
      theater.weapons[1],
      theater.weapons[3] || theater.weapons[0],
      theater.weapons[4] || theater.weapons[0],
    ];
    const archetypeCycle: WarEnemyArchetype[] = ['rifleman'];
    if (studioConfig?.enableFlankerEnemies ?? true) archetypeCycle.push('flanker');
    archetypeCycle.push('rifleman');
    if (studioConfig?.enableHeavyEnemies ?? true) archetypeCycle.push('heavy');
    if (studioConfig?.enableSniperEnemies ?? true) archetypeCycle.push('sniper');
    const enemyHpMult = studioConfig?.enemyHealthMult ?? 1;
    for (let i = 0; i < theater.enemyCountBase; i++) {
      const archetype = archetypeCycle[i % archetypeCycle.length];
      const wp = patrolPoints[i % patrolPoints.length];
      const wpn =
        archetype === 'heavy'
          ? enemyWeaponChoices[2]
          : archetype === 'sniper'
            ? enemyWeaponChoices[3]
            : enemyWeaponChoices[i % 2];
      const rig = createWarfrontSoldierRig(false, theater, wpn, archetype);
      const ex = wp.x + ((i % 3) - 1) * 4.5;
      const ez = wp.z + (Math.floor(i / 3) % 3 - 1) * 4.5;
      const baseHp =
        archetype === 'heavy' ? 165 : archetype === 'sniper' ? 80 : archetype === 'flanker' ? 90 : 105;
      const maxHp = Math.max(25, Math.round(baseHp * enemyHpMult));
      rig.root.position.set(ex, 0, ez);
      scene.add(rig.root);
      enemies.push({
        id: `en_${i}`,
        archetype,
        rig,
        x: ex,
        z: ez,
        yaw: Math.random() * Math.PI * 2,
        hp: maxHp,
        maxHp,
        alive: true,
        waypointIdx: (i + 1) % patrolPoints.length,
        nextShotAt: performance.now() + 900 + Math.random() * 1400,
        strafeDir: Math.random() > 0.5 ? 1 : -1,
        nextStrafeAt: performance.now() + 1400 + Math.random() * 1800,
        hitFlashUntil: 0,
        snareUntil: 0,
        weapon: wpn,
      });
    }

    const tracers: ActiveTracer[] = [];
    const sparks: ActiveSpark[] = [];
    const shells: ActiveShell[] = [];
    const grenades: ActiveGrenade[] = [];
    const explosions: ActiveExplosion[] = [];
    const pickups: GroundPickup[] = [];
    const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    const shellGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.08, 5);
    const shellMat = new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.9, roughness: 0.2 });

    const spawnTracer = (
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      color: string
    ) => {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x1, y1, z1),
        new THREE.Vector3(x2, y2, z2),
      ]);
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.94 })
      );
      scene.add(line);
      tracers.push({ line, expiresAt: performance.now() + 95 });
    };

    const spawnSparks = (x: number, y: number, z: number, color: string, count = 7) => {
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 })
        );
        mesh.position.set(x, y, z);
        scene.add(mesh);
        const a = Math.random() * Math.PI * 2;
        const spd = 2.6 + Math.random() * 5.0;
        sparks.push({
          mesh,
          vx: Math.cos(a) * spd,
          vy: 1.6 + Math.random() * 4.5,
          vz: Math.sin(a) * spd,
          startedAt: performance.now(),
          durationMs: 250 + Math.random() * 140,
        });
      }
    };

    const spawnBrassShell = (x: number, y: number, z: number, yaw: number) => {
      if (shells.length > 26) return;
      const mesh = new THREE.Mesh(shellGeo, shellMat);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      const rx = -Math.cos(yaw);
      const rz = Math.sin(yaw);
      shells.push({
        mesh,
        vx: rx * (2.0 + Math.random() * 1.4),
        vy: 2.6 + Math.random() * 1.2,
        vz: rz * (2.0 + Math.random() * 1.4),
        rx: (Math.random() - 0.5) * 14,
        rz: (Math.random() - 0.5) * 14,
        expiresAt: performance.now() + 900,
      });
    };

    const spawnPickup = (x: number, z: number, kind: 'medkit' | 'ammo') => {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.64, 0.44, 0.64),
        new THREE.MeshStandardMaterial({
          color: kind === 'medkit' ? '#10B981' : '#F59E0B',
          emissive: kind === 'medkit' ? '#047857' : '#B45309',
          emissiveIntensity: 0.55,
          roughness: 0.3,
        })
      );
      mesh.position.set(x, 0.48, z);
      scene.add(mesh);
      pickups.push({
        id: `pk_${Date.now()}_${Math.random()}`,
        kind,
        mesh,
        x,
        z,
        collected: false,
      });
    };

    const triggerExplosion = (x: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 14, 10),
        new THREE.MeshBasicMaterial({
          color: '#F97316',
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
        })
      );
      mesh.position.set(x, y + 0.5, z);
      scene.add(mesh);
      explosions.push({
        mesh,
        startedAt: performance.now(),
        durationMs: 420,
        maxRadius: 6.8,
      });
      spawnSparks(x, y + 0.8, z, '#FDE047', 18);
      playExplosionSfx(soundOnRef.current, 'big');
      player.shake = Math.min(1.25, player.shake + 0.72);

      for (const e of enemies) {
        if (!e.alive) continue;
        const d = Math.hypot(e.x - x, e.z - z);
        if (d < 9.5) {
          const dmg = Math.round((1 - d / 10) * 155);
          e.hp -= dmg;
          e.hitFlashUntil = Date.now() + 180;
          if (e.hp <= 0) {
            e.alive = false;
            player.kills += 1;
            spawnPickup(e.x, e.z, Math.random() > 0.45 ? 'medkit' : 'ammo');
          }
        }
      }
    };

    const playGunSfx = (w: WarWeaponSpec) => {
      if (w.category === 'sniper') {
        if (theater.eraGroup === 'modern') playBarrett50Sfx(soundOnRef.current);
        else playSniperRifleSfx(soundOnRef.current);
      } else if (w.category === 'pistol' || w.id === 'as_val') {
        playSuppressedPistolSfx(soundOnRef.current);
      } else {
        playSmgShotSfx(soundOnRef.current);
      }
    };

    const switchWeapon = (idx: number) => {
      if (idx < 0 || idx >= theater.weapons.length || idx === player.weaponIdx) return;
      player.weaponIdx = idx;
      player.reloadingUntil = 0;
      player.nextFireAt = 0;
      const w = theater.weapons[idx];
      while (playerRig.weaponHolder.children.length > 0) {
        playerRig.weaponHolder.remove(playerRig.weaponHolder.children[0]);
      }
      playerRig.weaponHolder.add(createWarfrontWeaponMesh(w));
      playerRig.currentWeaponId = w.id;

      while (fpWeaponModelHolder.children.length > 0) {
        fpWeaponModelHolder.remove(fpWeaponModelHolder.children[0]);
      }
      fpWeaponModelHolder.add(createWarfrontWeaponMesh(w));
    };

    const startReload = () => {
      const w = theater.weapons[player.weaponIdx];
      if (player.reloadingUntil > 0) return;
      if (player.ammoByIdx[player.weaponIdx] >= w.magSize) return;
      player.reloadStartAt = performance.now();
      player.reloadingUntil = player.reloadStartAt + w.reloadSec * 1000;
    };

    const useMedkit = () => {
      if (player.medkits <= 0 || player.hp >= player.maxHp || player.outcome !== 'playing') return;
      player.medkits -= 1;
      player.hp = Math.min(player.maxHp, player.hp + 55);
      playMedkitStimSfx(soundOnRef.current);
    };

    const throwGrenade = () => {
      if (player.grenades <= 0 || player.outcome !== 'playing') return;
      player.grenades -= 1;
      const dir = new THREE.Vector3();
      camera.getWorldDirection(dir);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 8, 8),
        new THREE.MeshStandardMaterial({ color: '#272E36', metalness: 0.72, roughness: 0.34 })
      );
      const sx = player.x + Math.sin(player.yaw) * 0.9;
      const sz = player.z + Math.cos(player.yaw) * 0.9;
      mesh.position.set(sx, 1.5, sz);
      scene.add(mesh);
      grenades.push({
        mesh,
        x: sx,
        y: 1.5,
        z: sz,
        vx: dir.x * 23,
        vy: dir.y * 14 + 5.8,
        vz: dir.z * 23,
        fuseAt: performance.now() + 1400,
      });
    };

    const triggerDash = () => {
      const nowPerf = performance.now();
      if (nowPerf < player.dashCooldownUntil || player.outcome !== 'playing') return;
      const dLen = Math.hypot(player.vx, player.vz);
      const dx = dLen > 0.5 ? player.vx / dLen : Math.sin(player.yaw);
      const dz = dLen > 0.5 ? player.vz / dLen : Math.cos(player.yaw);
      player.dashX = dx;
      player.dashZ = dz;
      player.dashUntil = nowPerf + 220;
      player.dashCooldownUntil = nowPerf + 1850;
      player.shake = Math.min(0.3, player.shake + 0.12);
    };

    const disarmNearestTrap = () => {
      if (player.outcome !== 'playing') return;
      for (const tr of trapStates) {
        if (!tr.active || tr.disarmed || tr.spec.kind === 'explosive_barrel') continue;
        if (Math.hypot(tr.spec.x - player.x, tr.spec.z - player.z) < 4.5) {
          tr.active = false;
          tr.disarmed = true;
          tr.rig.group.visible = false;
          player.trapsCleared += 1;
          setStreakBanner({
            title: 'TRAP DISARMED',
            color: '#10B981',
            key: Date.now() + Math.random(),
          });
          playMedkitStimSfx(soundOnRef.current);
          return;
        }
      }
    };

    const keys: Record<string, boolean> = {};
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      keys[e.code] = true;
      if (e.code === 'KeyV') setFirstPerson((v) => !v);
      if (e.code === 'KeyC') player.crouching = !player.crouching;
      if (e.code === 'KeyR') startReload();
      if (e.code === 'KeyH') useMedkit();
      if (e.code === 'KeyG') throwGrenade();
      if (e.code === 'KeyE') triggerDash();
      if (e.code === 'KeyF') disarmNearestTrap();
      if (e.code === 'KeyM') setRadarZoomed((z) => !z);
      if (e.code.startsWith('Digit')) {
        const n = Number(e.code.replace('Digit', '')) - 1;
        if (n >= 0 && n < theater.weapons.length) switchWeapon(n);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys[e.code] = false;
    };
    const onWheel = (e: WheelEvent) => {
      const dir = e.deltaY > 0 ? 1 : -1;
      switchWeapon((player.weaponIdx + dir + theater.weapons.length) % theater.weapons.length);
    };
    const onMouseMove = (e: MouseEvent) => {
      const sens = player.ads ? 0.00135 : 0.00225;
      if (document.pointerLockElement === renderer.domElement) {
        player.yaw -= e.movementX * sens;
        player.pitch = Math.max(-0.85, Math.min(0.75, player.pitch - e.movementY * sens));
      } else if (dragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        player.yaw -= dx * sens * 1.4;
        player.pitch = Math.max(-0.85, Math.min(0.75, player.pitch - dy * sens * 1.4));
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.target !== renderer.domElement) return;
      if (e.button === 2) {
        player.ads = true;
        setAdsActive(true);
        return;
      }
      if (e.button === 0) {
        player.fireHeld = true;
        if (document.pointerLockElement !== renderer.domElement) {
          dragging = true;
          lastX = e.clientX;
          lastY = e.clientY;
          try {
            renderer.domElement.requestPointerLock?.();
          } catch {
            // Drag-look fallback works inside sandboxed iframes
          }
        }
      }
    };
    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) {
        player.ads = false;
        setAdsActive(false);
      }
      if (e.button === 0) {
        player.fireHeld = false;
        dragging = false;
      }
    };
    const onPointerLock = () =>
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    const onContextMenu = (e: MouseEvent) => {
      if (e.target === renderer.domElement) e.preventDefault();
    };
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', onResize);
    document.addEventListener('pointerlockchange', onPointerLock);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    const handleControl = (ev: Event) => {
      const detail = (ev as CustomEvent<{ action: string; idx?: number }>).detail;
      if (detail.action === 'switch' && typeof detail.idx === 'number') switchWeapon(detail.idx);
      if (detail.action === 'medkit') useMedkit();
      if (detail.action === 'grenade') throwGrenade();
      if (detail.action === 'reload') startReload();
      if (detail.action === 'dash') triggerDash();
      if (detail.action === 'disarm') disarmNearestTrap();
    };
    container.addEventListener('warfront-cmd', handleControl);

    const firePlayerShot = (nowPerf: number) => {
      const w = theater.weapons[player.weaponIdx];
      if (player.reloadingUntil > 0 || nowPerf < player.nextFireAt) return;
      if (player.ammoByIdx[player.weaponIdx] <= 0) {
        startReload();
        return;
      }

      player.ammoByIdx[player.weaponIdx] -= 1;
      player.nextFireAt = nowPerf + w.fireDelay * 1000;
      player.shake = Math.min(0.42, player.shake + (w.category === 'sniper' ? 0.34 : 0.085));
      player.fpRecoil = Math.min(0.22, player.fpRecoil + (w.category === 'sniper' ? 0.16 : 0.08));
      player.fpFlashUntil = Date.now() + 55;
      playerRig.flashUntil = Date.now() + 70;
      playerRig.recoil = w.category === 'sniper' ? 0.32 : w.category === 'shotgun' ? 0.28 : 0.16;
      setFiringBloom(true);
      playGunSfx(w);

      // Eject brass shell casing!
      spawnBrassShell(
        player.x + Math.sin(player.yaw) * 0.55,
        player.y + (player.crouching ? 1.1 : 1.44),
        player.z + Math.cos(player.yaw) * 0.55,
        player.yaw
      );

      const aimDir = new THREE.Vector3();
      camera.getWorldDirection(aimDir);
      const origin = camera.position
        .clone()
        .addScaledVector(aimDir, firstPersonRef.current ? 0.45 : 2.15);
      const muzzleX = player.x + Math.sin(player.yaw) * 0.9;
      const muzzleZ = player.z + Math.cos(player.yaw) * 0.9;
      const muzzleY = player.y + (player.crouching ? 1.05 : 1.38);

      for (let p = 0; p < w.pellets; p++) {
        const dx = aimDir.x + (Math.random() - 0.5) * w.spread;
        const dy = aimDir.y + (Math.random() - 0.5) * w.spread;
        const dz = aimDir.z + (Math.random() - 0.5) * w.spread;
        const dir = new THREE.Vector3(dx, dy, dz).normalize();

        let bestT = w.range;
        let hitEnemy: EnemyState | null = null;
        let hitHead = false;

        for (const b of buildings) {
          const endX = origin.x + dir.x * bestT;
          const endZ = origin.z + dir.z * bestT;
          if (rayHitsBox2D(origin.x, origin.z, endX, endZ, b)) {
            const roughDist =
              Math.hypot(b.x - origin.x, b.z - origin.z) - Math.min(b.w, b.d) * 0.45;
            if (roughDist > 0.5 && roughDist < bestT) bestT = roughDist;
          }
        }

        for (const e of enemies) {
          if (!e.alive) continue;
          const toX = e.x - origin.x;
          const toZ = e.z - origin.z;
          const proj = toX * dir.x + (1.15 - origin.y) * dir.y + toZ * dir.z;
          if (proj < 0 || proj > bestT) continue;
          const closestX = origin.x + dir.x * proj;
          const closestY = origin.y + dir.y * proj;
          const closestZ = origin.z + dir.z * proj;
          const horizDist = Math.hypot(closestX - e.x, closestZ - e.z);
          if (horizDist < 0.72 && closestY >= 0 && closestY <= 2.15) {
            bestT = proj;
            hitEnemy = e;
            hitHead = closestY >= 1.5;
          }
        }

        let hitTrap: TrapState | null = null;

        for (const tr of trapStates) {
          if (!tr.active) continue;
          if (tr.spec.kind === 'barbed_wire') continue;
          const toX = tr.spec.x - origin.x;
          const toZ = tr.spec.z - origin.z;
          const proj = toX * dir.x + (0.65 - origin.y) * dir.y + toZ * dir.z;
          if (proj < 0 || proj > bestT) continue;
          const closestX = origin.x + dir.x * proj;
          const closestY = origin.y + dir.y * proj;
          const closestZ = origin.z + dir.z * proj;
          const hitR = tr.spec.kind === 'explosive_barrel' ? 0.85 : 0.72;
          if (Math.hypot(closestX - tr.spec.x, closestZ - tr.spec.z) < hitR && closestY >= -0.1 && closestY <= 1.8) {
            bestT = proj;
            hitTrap = tr;
            hitEnemy = null;
            hitHead = false;
          }
        }

        const hitX = origin.x + dir.x * bestT;
        const hitY = Math.max(0.05, origin.y + dir.y * bestT);
        const hitZ = origin.z + dir.z * bestT;

        if (hitTrap) {
          hitTrap.active = false;
          hitTrap.triggered = true;
          hitTrap.rig.group.visible = false;
          player.trapsCleared += 1;
          triggerExplosion(hitTrap.spec.x, 0.2, hitTrap.spec.z);
          setStreakBanner({
            title: hitTrap.spec.kind === 'explosive_barrel' ? 'BARREL BLAST!' : 'TRAP DETONATED',
            color: '#F97316',
            key: Date.now() + Math.random(),
          });
        }

        spawnTracer(
          muzzleX,
          muzzleY,
          muzzleZ,
          hitX,
          hitY,
          hitZ,
          hitHead ? '#EF4444' : w.color
        );
        spawnSparks(
          hitX,
          hitY,
          hitZ,
          hitHead ? '#EF4444' : hitEnemy ? '#FDE047' : '#E2E8F0',
          hitEnemy ? 8 : 5
        );

        if (hitEnemy) {
          const dmg = Math.round(w.damage * (hitHead ? w.headshotMult : 1));
          hitEnemy.hp -= dmg;
          hitEnemy.hitFlashUntil = Date.now() + 140;
          const killed = hitEnemy.hp <= 0;
          if (killed) {
            hitEnemy.alive = false;
            player.kills += 1;
            if (hitHead) player.headshots += 1;
            spawnPickup(hitEnemy.x, hitEnemy.z, Math.random() > 0.42 ? 'medkit' : 'ammo');
            setKillFeed((prev) => [
              ...prev.slice(-3),
              {
                id: Date.now() + Math.random(),
                weapon: w.name,
                headshot: hitHead,
                distance: Math.round(bestT),
              },
            ]);

            const nowMs = Date.now();
            player.streakCount = nowMs - player.lastKillAt < 8500 ? player.streakCount + 1 : 1;
            player.lastKillAt = nowMs;
            const titles = [
              'FIRST CONTACT',
              'DOUBLE KILL',
              'TRIPLE KILL',
              'QUADRA KILL',
              'UNSTOPPABLE',
            ];
            const colors = ['#F59E0B', '#FB923C', '#EF4444', '#A855F7', '#22D3EE'];
            const idx = Math.min(player.streakCount - 1, titles.length - 1);
            setStreakBanner({ title: titles[idx], color: colors[idx], key: nowMs + Math.random() });
          }
          playHeadshotConfirmSfx(soundOnRef.current, hitHead);
          setHitMarker({
            damage: dmg,
            headshot: hitHead,
            killed,
            key: Date.now() + Math.random(),
          });
        }
      }

      if (player.ammoByIdx[player.weaponIdx] === 0) {
        startReload();
      }
    };

    const drawMinimap = (nowPerf: number) => {
      const mc = minimapRef.current;
      if (!mc) return;
      const ctx = mc.getContext('2d');
      if (!ctx) return;
      const W = mc.width;
      const H = mc.height;
      const cx = W / 2;
      const cy = H / 2;
      const zoomedOut = radarZoomedRef.current;
      const viewRange = zoomedOut ? WARFRONT_CITY_HALF : 140;
      const scale = (W * 0.46) / viewRange;
      const refX = zoomedOut ? 0 : player.x;
      const refZ = zoomedOut ? 0 : player.z;
      const toMapX = (wx: number) => cx + (wx - refX) * scale;
      const toMapZ = (wz: number) => cy + (wz - refZ) * scale;

      ctx.fillStyle = '#0F151D';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#2A333E';
      ctx.fillRect(toMapX(-9.5), 0, 19 * scale, H);
      ctx.fillRect(0, toMapZ(-9.5), W, 19 * scale);
      for (const ro of [-165, 165]) {
        ctx.fillRect(toMapX(ro - 6.5), 0, 13 * scale, H);
        ctx.fillRect(0, toMapZ(ro - 6.5), W, 13 * scale);
      }

      ctx.fillStyle = 'rgba(203,213,225,0.44)';
      for (const b of buildings) {
        if (b.kind !== 'building' && b.kind !== 'hut' && b.kind !== 'bunker') continue;
        ctx.fillRect(
          toMapX(b.x) - (b.w * scale) / 2,
          toMapZ(b.z) - (b.d * scale) / 2,
          Math.max(1.5, b.w * scale),
          Math.max(1.5, b.d * scale)
        );
      }

      // Active traps shown as subtle amber diamonds on tactical radar
      for (const tr of trapStates) {
        if (!tr.active) continue;
        if (!zoomedOut && Math.hypot(tr.spec.x - player.x, tr.spec.z - player.z) > 130) continue;
        ctx.fillStyle = tr.spec.kind === 'explosive_barrel' ? '#F97316' : '#FACC15';
        const tx = toMapX(tr.spec.x);
        const tz = toMapZ(tr.spec.z);
        ctx.fillRect(tx - 1.5, tz - 1.5, 3, 3);
      }

      cpStates.forEach((cp) => {
        ctx.fillStyle = cp.captured ? '#10B981' : '#F59E0B';
        ctx.beginPath();
        ctx.arc(toMapX(cp.x), toMapZ(cp.z), 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      for (let i = enemyPings.length - 1; i >= 0; i--) {
        if (enemyPings[i].expiresAt < nowPerf) {
          enemyPings.splice(i, 1);
          continue;
        }
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(toMapX(enemyPings[i].x), toMapZ(enemyPings[i].z), 3, 0, Math.PI * 2);
        ctx.fill();
      }

      const px = toMapX(player.x);
      const pz = toMapZ(player.z);
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-player.yaw + Math.PI);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-8, -16);
      ctx.lineTo(8, -16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    let frameId = 0;
    let lastTime = performance.now();
    let hudFrame = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      const nowPerf = performance.now();
      const dt = Math.min(0.05, (nowPerf - lastTime) / 1000);
      lastTime = nowPerf;
      const nowMs = Date.now();

      if (player.outcome === 'playing') {
        if (player.reloadingUntil > 0 && nowPerf >= player.reloadingUntil) {
          player.ammoByIdx[player.weaponIdx] = theater.weapons[player.weaponIdx].magSize;
          player.reloadingUntil = 0;
        }

        const fwd =
          (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const side =
          (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        player.sprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && !player.ads;
        const isSnared = nowPerf < player.snareUntil;
        const speedMult = studioConfigRef.current?.playerSpeedMult ?? 1;
        const targetSpeed = (isSnared
          ? 2.8
          : player.crouching
            ? 5.0
            : player.sprinting
              ? 14.2
              : 8.4) * speedMult;

        _forward.set(Math.sin(player.yaw), 0, Math.cos(player.yaw));
        _right.set(-Math.cos(player.yaw), 0, Math.sin(player.yaw));
        let tx = _forward.x * fwd + _right.x * side;
        let tz = _forward.z * fwd + _right.z * side;
        const tl = Math.hypot(tx, tz);
        if (tl > 0.01) {
          tx = (tx / tl) * targetSpeed;
          tz = (tz / tl) * targetSpeed;
        }

        // Smooth velocity damping + combat dash impulse
        if (nowPerf < player.dashUntil) {
          player.vx = player.dashX * 26.0;
          player.vz = player.dashZ * 26.0;
        } else {
          player.vx = THREE.MathUtils.damp(player.vx, tx, 14, dt);
          player.vz = THREE.MathUtils.damp(player.vz, tz, 14, dt);
        }

        player.x += player.vx * dt;
        player.z += player.vz * dt;
        const maxBound = WARFRONT_CITY_HALF - 15;
        player.x = Math.max(-maxBound, Math.min(maxBound, player.x));
        player.z = Math.max(-maxBound, Math.min(maxBound, player.z));
        for (const b of buildings) {
          const out = resolveWarfrontCollision(player.x, player.z, 0.72, b);
          player.x = out.x;
          player.z = out.z;
        }

        // Follow-player sun shadow camera for razor-sharp shadows everywhere across 1km²
        if (!isSoftwareGl) {
          const sx = Math.round(player.x / 2) * 2;
          const sz = Math.round(player.z / 2) * 2;
          sun.position.set(sx + 72, 98, sz - 58);
          sun.target.position.set(sx, 0, sz);
        }

        if (keys['Space'] && player.onGround) {
          player.vy = 8.4;
          player.onGround = false;
        }
        player.vy -= 22 * dt;
        player.y += player.vy * dt;
        if (player.y <= 0) {
          player.y = 0;
          player.vy = 0;
          player.onGround = true;
        }

        if (player.fireHeld) {
          firePlayerShot(nowPerf);
        }

        const speedMag = Math.hypot(player.vx, player.vz);
        if (speedMag > 0.4 && player.onGround) {
          player.bobPhase += dt * (player.sprinting ? 13 : 9);
        }
        player.strafeTilt = THREE.MathUtils.damp(player.strafeTilt, -side * 0.032, 10, dt);

        // Update 3rd-person player soldier rig
        playerRig.root.position.set(player.x, player.y, player.z);
        playerRig.root.rotation.y = player.yaw;
        playerRig.root.visible = !firstPersonRef.current && !(player.ads && Boolean(theater.weapons[player.weaponIdx].zoomFov));
        playerRig.body.position.y = player.crouching ? 0.56 : 0.78 + Math.abs(Math.sin(player.bobPhase)) * 0.04;
        playerRig.body.scale.y = player.crouching ? 0.85 : 1;
        const stride = speedMag > 0.5 ? Math.sin(player.bobPhase) * (player.sprinting ? 0.76 : 0.56) : 0;
        playerRig.leftLeg.rotation.x = stride;
        playerRig.rightLeg.rotation.x = -stride;

        playerRig.muzzleFlash.visible = nowMs < playerRig.flashUntil;
        if (playerRig.muzzleFlash.visible) {
          playerRig.muzzleFlash.rotation.z = Math.random() * Math.PI;
        }
        playerRig.recoil = Math.max(0, playerRig.recoil - dt * 2.2);
        playerRig.rightArm.position.z = 0.06 - playerRig.recoil * 0.36;
        playerRig.rightArm.rotation.x = playerRig.recoil * 0.46;

        // Collect pickups
        for (const pk of pickups) {
          if (pk.collected) continue;
          pk.mesh.rotation.y += dt * 2.6;
          pk.mesh.position.y = 0.48 + Math.sin(nowPerf * 0.005) * 0.12;
          if (Math.hypot(pk.x - player.x, pk.z - player.z) < 2.2) {
            pk.collected = true;
            scene.remove(pk.mesh);
            if (pk.kind === 'medkit') {
              player.medkits += 1;
              player.hp = Math.min(player.maxHp, player.hp + 22);
            } else {
              player.ammoByIdx[player.weaponIdx] = theater.weapons[player.weaponIdx].magSize;
              player.grenades = Math.min(5, player.grenades + 1);
            }
          }
        }

        // Tactical Traps update (blinking beacons, proximity detonations, snares, barbed wire tick)
        let nearbyTrapKind: string | null = null;
        for (const tr of trapStates) {
          if (!tr.active) continue;
          if (tr.rig.beacon) {
            const p = 0.7 + Math.sin(nowPerf * 0.008 + tr.spec.x) * 0.45;
            tr.rig.beacon.scale.setScalar(p);
          }
          const pd = Math.hypot(tr.spec.x - player.x, tr.spec.z - player.z);
          if (pd < 4.5 && tr.spec.kind !== 'explosive_barrel') {
            nearbyTrapKind = tr.spec.kind.replace('_', ' ').toUpperCase();
          }
          if (tr.spec.kind === 'landmine' || tr.spec.kind === 'tripwire') {
            if (pd < (tr.spec.kind === 'tripwire' ? 2.1 : 1.35)) {
              tr.active = false;
              tr.triggered = true;
              tr.rig.group.visible = false;
              triggerExplosion(tr.spec.x, 0.2, tr.spec.z);
              player.hp = Math.max(0, player.hp - tr.spec.damage);
              player.shake = Math.min(1.1, player.shake + 0.55);
              setDamageFlash(true);
              if (player.hp <= 0) player.outcome = 'defeat';
            }
          } else if (tr.spec.kind === 'bear_trap' && pd < 1.15) {
            tr.active = false;
            tr.triggered = true;
            if (tr.rig.jawL && tr.rig.jawR) {
              tr.rig.jawL.rotation.x = 0.25;
              tr.rig.jawR.rotation.x = -0.25;
            }
            player.hp = Math.max(0, player.hp - tr.spec.damage);
            player.snareUntil = nowPerf + (tr.spec.snareSec ?? 1.8) * 1000;
            player.shake = Math.min(0.65, player.shake + 0.35);
            setDamageFlash(true);
            setStreakBanner({ title: 'SNARED BY TRAP!', color: '#EF4444', key: Date.now() + Math.random() });
            if (player.hp <= 0) player.outcome = 'defeat';
          } else if (tr.spec.kind === 'barbed_wire' && pd < 2.25) {
            player.snareUntil = Math.max(player.snareUntil, nowPerf + 220);
            if (nowPerf >= tr.nextTickAt) {
              tr.nextTickAt = nowPerf + 650;
              player.hp = Math.max(0, player.hp - tr.spec.damage);
              setDamageFlash(true);
              if (player.hp <= 0) player.outcome = 'defeat';
            }
          }
        }
        (player as { _nearbyTrap?: string | null })._nearbyTrap = nearbyTrapKind;

        // Checkpoints
        let allCaptured = true;
        for (const cp of cpStates) {
          if (cp.captured) continue;
          allCaptured = false;
          const d = Math.hypot(player.x - cp.x, player.z - cp.z);
          if (d < 6.4) {
            cp.progress = Math.min(100, cp.progress + dt * 36);
            if (cp.progress >= 100) {
              cp.captured = true;
              (cp.visual.flag.material as THREE.MeshStandardMaterial).color.set('#10B981');
              (cp.visual.flag.material as THREE.MeshStandardMaterial).emissive.set('#047857');
              (cp.visual.ring.material as THREE.MeshBasicMaterial).color.set('#10B981');
              (cp.visual.beam.material as THREE.MeshBasicMaterial).color.set('#10B981');
              setStreakBanner({
                title: `${cp.label.toUpperCase()} LIBERATED`,
                color: '#10B981',
                key: Date.now() + Math.random(),
              });
            }
          }
        }

        // Enemy Archetype AI (rifleman, heavy, sniper w/ glint, flanker)
        let aliveCount = 0;
        for (const e of enemies) {
          if (!e.alive) {
            if (e.rig.deathProgress < 1) {
              e.rig.deathProgress = Math.min(1, e.rig.deathProgress + dt * 3.0);
              e.rig.root.rotation.x = -e.rig.deathProgress * (Math.PI / 2);
              e.rig.root.position.y = e.rig.deathProgress * 0.22;
              e.rig.hpBarGroup.visible = false;
              if (e.rig.scopeGlint) e.rig.scopeGlint.visible = false;
            }
            continue;
          }
          aliveCount += 1;

          const distToPlayer = Math.hypot(player.x - e.x, player.z - e.z);
          const sightRange = e.archetype === 'sniper' ? 96 : e.archetype === 'heavy' ? 60 : 54;
          const canSee =
            distToPlayer < sightRange &&
            !buildings.some((b) => rayHitsBox2D(e.x, e.z, player.x, player.z, b));

          if (canSee) {
            e.yaw = Math.atan2(player.x - e.x, player.z - e.z);
            if (nowPerf > e.nextStrafeAt) {
              e.strafeDir = -e.strafeDir;
              e.nextStrafeAt = nowPerf + 1300 + Math.random() * 1400;
            }
            const spd = nowPerf < e.snareUntil ? 1.1 : e.archetype === 'flanker' ? 4.8 : e.archetype === 'heavy' ? 2.1 : 2.9;
            if (e.archetype === 'flanker' && distToPlayer > 12) {
              e.x += Math.sin(e.yaw) * spd * dt;
              e.z += Math.cos(e.yaw) * spd * dt;
            } else if (e.archetype !== 'sniper') {
              const perpX = Math.cos(e.yaw) * e.strafeDir;
              const perpZ = -Math.sin(e.yaw) * e.strafeDir;
              e.x += perpX * spd * dt;
              e.z += perpZ * spd * dt;
            }

            if (e.rig.scopeGlint) {
              e.rig.scopeGlint.visible = e.nextShotAt - nowPerf < 700;
            }

            if (nowPerf >= e.nextShotAt) {
              e.nextShotAt =
                nowPerf +
                (e.archetype === 'sniper' ? 2100 : e.archetype === 'heavy' ? 620 : 950) +
                Math.random() * 750;
              e.rig.flashUntil = nowMs + 75;
              enemyPings.push({ x: e.x, z: e.z, expiresAt: nowPerf + 2200 });
              const hitRoll = Math.random() < Math.max(0.2, 0.56 - distToPlayer * 0.006);
              const exEnd = hitRoll ? player.x : player.x + (Math.random() - 0.5) * 2.8;
              const ezEnd = hitRoll ? player.z : player.z + (Math.random() - 0.5) * 2.8;
              spawnTracer(e.x, 1.4, e.z, exEnd, 1.25, ezEnd, e.archetype === 'sniper' ? '#A855F7' : '#FB923C');
              if (hitRoll) {
                const baseDmg = e.archetype === 'sniper' ? 16 : e.archetype === 'heavy' ? 10 : 6 + Math.floor(Math.random() * 5);
                const dmg = Math.max(1, Math.round(baseDmg * (studioConfigRef.current?.enemyDamageMult ?? 1)));
                player.hp = Math.max(0, player.hp - dmg);
                player.shake = Math.min(0.65, player.shake + 0.16);
                setDamageFlash(true);
                if (player.hp <= 0) player.outcome = 'defeat';
              }
            }
          } else {
            if (e.rig.scopeGlint) e.rig.scopeGlint.visible = false;
            const wp = patrolPoints[e.waypointIdx];
            const dx = wp.x - e.x;
            const dz = wp.z - e.z;
            const d = Math.hypot(dx, dz);
            if (d < 2.6) {
              e.waypointIdx = (e.waypointIdx + 1) % patrolPoints.length;
            } else {
              e.yaw = Math.atan2(dx, dz);
              e.x += (dx / d) * 3.4 * dt;
              e.z += (dz / d) * 3.4 * dt;
            }
          }

          const eMax = WARFRONT_CITY_HALF - 16;
          e.x = Math.max(-eMax, Math.min(eMax, e.x));
          e.z = Math.max(-eMax, Math.min(eMax, e.z));
          for (const b of buildings) {
            const out = resolveWarfrontCollision(e.x, e.z, 0.72, b);
            e.x = out.x;
            e.z = out.z;
          }

          e.rig.root.position.set(e.x, 0, e.z);
          e.rig.root.rotation.y = e.yaw;
          const es = Math.sin(nowPerf * 0.011 + Number(e.id.slice(3))) * 0.58;
          e.rig.leftLeg.rotation.x = es;
          e.rig.rightLeg.rotation.x = -es;
          e.rig.muzzleFlash.visible = nowMs < e.rig.flashUntil;

          if (e.hp < e.maxHp) {
            e.rig.hpBarGroup.visible = true;
            e.rig.hpBarGroup.lookAt(camera.position);
            const ratio = Math.max(0.02, e.hp / e.maxHp);
            e.rig.hpBarFill.scale.x = ratio;
            e.rig.hpBarFill.position.x = -(1 - ratio) * 0.45;
          }

          const flashed = nowMs < e.hitFlashUntil;
          e.rig.hitMaterials.forEach((m, idx) => {
            if (flashed) m.color.setHex(0xffffff);
            else m.color.copy(e.rig.baseColors[idx]);
          });
        }

        if (allCaptured && aliveCount >= 0) {
          player.outcome = 'victory';
          const elapsed = Math.max(1, Math.round((nowPerf - player.startedAt) / 1000));
          onVictoryRef.current(theater.id, elapsed, player.kills);
        }
      }

      // Animate battlefield barrel fires & rising smoke plumes
      for (const fl of atmo.flames) {
        const flick = 0.85 + Math.sin(nowPerf * 0.014 + fl.phase) * 0.22;
        fl.flame.scale.set(1, flick, 1);
        fl.flame.position.y = fl.baseY + (flick - 1) * 0.35;
        if (fl.light) fl.light.intensity = 10 + Math.sin(nowPerf * 0.018 + fl.phase) * 4;
      }
      for (const sm of atmo.smokePuffs) {
        const prog = ((nowPerf * 0.001 * sm.speed + sm.phase) % sm.maxH) / sm.maxH;
        sm.mesh.position.y = sm.originY + prog * sm.maxH;
        sm.mesh.scale.setScalar(0.8 + prog * 1.4);
        (sm.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - prog) * 0.28;
      }

      // Animate grenades, brass shells, tracers, explosions, sparks
      for (let i = grenades.length - 1; i >= 0; i--) {
        const gr = grenades[i];
        gr.vy -= 22 * dt;
        gr.x += gr.vx * dt;
        gr.y += gr.vy * dt;
        gr.z += gr.vz * dt;
        if (gr.y < 0.2) {
          gr.y = 0.2;
          gr.vy = -gr.vy * 0.35;
          gr.vx *= 0.6;
          gr.vz *= 0.6;
        }
        gr.mesh.position.set(gr.x, gr.y, gr.z);
        if (nowPerf >= gr.fuseAt) {
          scene.remove(gr.mesh);
          triggerExplosion(gr.x, gr.y, gr.z);
          grenades.splice(i, 1);
        }
      }
      for (let i = shells.length - 1; i >= 0; i--) {
        const sh = shells[i];
        if (nowPerf >= sh.expiresAt) {
          scene.remove(sh.mesh);
          shells.splice(i, 1);
          continue;
        }
        sh.vy -= 16 * dt;
        sh.mesh.position.x += sh.vx * dt;
        sh.mesh.position.y = Math.max(0.05, sh.mesh.position.y + sh.vy * dt);
        sh.mesh.position.z += sh.vz * dt;
        sh.mesh.rotation.x += sh.rx * dt;
        sh.mesh.rotation.z += sh.rz * dt;
      }
      for (let i = tracers.length - 1; i >= 0; i--) {
        if (nowPerf >= tracers[i].expiresAt) {
          scene.remove(tracers[i].line);
          tracers[i].line.geometry.dispose();
          tracers.splice(i, 1);
        }
      }
      for (let i = explosions.length - 1; i >= 0; i--) {
        const ex = explosions[i];
        const t = (nowPerf - ex.startedAt) / ex.durationMs;
        if (t >= 1) {
          scene.remove(ex.mesh);
          ex.mesh.geometry.dispose();
          explosions.splice(i, 1);
        } else {
          const s = 0.5 + t * ex.maxRadius;
          ex.mesh.scale.set(s, s, s);
          (ex.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.86;
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        const t = (nowPerf - sp.startedAt) / sp.durationMs;
        if (t >= 1) {
          scene.remove(sp.mesh);
          (sp.mesh.material as THREE.MeshBasicMaterial).dispose();
          sparks.splice(i, 1);
        } else {
          sp.vy -= 14 * dt;
          sp.mesh.position.x += sp.vx * dt;
          sp.mesh.position.y += sp.vy * dt;
          sp.mesh.position.z += sp.vz * dt;
          (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
        }
      }

      // Weather particles
      const wPos = weather.points.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < wPos.count; i++) {
        let py = wPos.getY(i) - weather.velocities[i] * dt;
        let px = wPos.getX(i);
        if (weather.kind === 'dust' || weather.kind === 'ash') px += dt * 1.6;
        if (py < 0) py = 42;
        if (px > 70) px = -70;
        wPos.setXY(i, px, py);
      }
      wPos.needsUpdate = true;
      weather.points.position.set(player.x, 0, player.z);

      // Live Edit Studio real-time scene overrides (zero restart!)
      const liveCfg = studioConfigRef.current;
      if (liveCfg) {
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.density = liveCfg.fogDensity;
        }
        sun.intensity = liveCfg.sunIntensity;
      }

      // Camera: Smooth Over-the-Shoulder 3rd-Person OR 1st-Person Viewmodel Weapon
      const activeWpn = theater.weapons[player.weaponIdx];
      const baseFov = liveCfg?.cameraFov ?? 64;
      const desiredFov =
        player.ads && activeWpn.zoomFov
          ? activeWpn.zoomFov
          : player.ads
            ? Math.max(32, baseFov - 22)
            : player.sprinting
              ? Math.min(98, baseFov + 8)
              : baseFov;
      camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 14, dt);
      camera.updateProjectionMatrix();

      const eyeY = player.y + (player.crouching ? 1.24 : 1.66);
      const isFp = firstPersonRef.current || (player.ads && Boolean(activeWpn.zoomFov));
      const isScopedNow = player.ads && Boolean(activeWpn.zoomFov);
      fpWeaponRoot.visible = isFp && !isScopedNow;
      if (fpWeaponRoot.visible) {
        player.fpRecoil = Math.max(0, player.fpRecoil - dt * 1.4);
        const bobX = Math.sin(player.bobPhase) * 0.015;
        const bobY = Math.abs(Math.cos(player.bobPhase)) * 0.018;
        const reloadDip = player.reloadingUntil > 0 ? -0.14 : 0;
        fpWeaponRoot.position.set(
          player.ads ? 0.08 : 0.28 + bobX,
          (player.ads ? -0.19 : -0.26) - bobY + reloadDip,
          -0.5 + player.fpRecoil * 0.45
        );
        fpWeaponRoot.rotation.set(-player.fpRecoil * 0.65, Math.PI, player.sprinting ? 0.14 : 0);
        fpMuzzleFlash.visible = nowMs < player.fpFlashUntil;
      }

      _forward.set(
        Math.sin(player.yaw) * Math.cos(player.pitch),
        Math.sin(player.pitch),
        Math.cos(player.yaw) * Math.cos(player.pitch)
      );
      _right.set(-Math.cos(player.yaw), 0, Math.sin(player.yaw));
      player.shake = Math.max(0, player.shake - dt * 2.8);
      const sAmt = player.shake * 0.22;

      if (isFp) {
        camera.position.set(
          player.x + (Math.random() - 0.5) * sAmt,
          eyeY + Math.sin(player.bobPhase) * 0.03 + (Math.random() - 0.5) * sAmt,
          player.z + (Math.random() - 0.5) * sAmt
        );
        _lookAt.copy(camera.position).addScaledVector(_forward, 28);
        camera.lookAt(_lookAt);
        camera.rotateZ(player.strafeTilt);
      } else {
        const backDist = player.ads ? 2.05 : 4.25;
        _camTarget.set(player.x, eyeY, player.z).addScaledVector(_right, player.ads ? 0.65 : 0.82);
        _camDesired
          .copy(_camTarget)
          .addScaledVector(_forward, -backDist)
          .add(new THREE.Vector3(0, 0.58, 0));
        if (_camDesired.y < 0.72) _camDesired.y = 0.72;

        camera.position.set(
          THREE.MathUtils.damp(camera.position.x, _camDesired.x, 18, dt) + (Math.random() - 0.5) * sAmt,
          THREE.MathUtils.damp(camera.position.y, _camDesired.y, 18, dt) + (Math.random() - 0.5) * sAmt,
          THREE.MathUtils.damp(camera.position.z, _camDesired.z, 18, dt) + (Math.random() - 0.5) * sAmt
        );
        _lookAt.copy(_camTarget).addScaledVector(_forward, 28);
        camera.lookAt(_lookAt);
      }

      renderer.render(scene, camera);

      if (++hudFrame % 3 === 0) {
        drawMinimap(nowPerf);
        const wSpec = theater.weapons[player.weaponIdx];
        const reloading = player.reloadingUntil > 0;
        const reloadPct = reloading
          ? Math.min(100, ((nowPerf - player.reloadStartAt) / (wSpec.reloadSec * 1000)) * 100)
          : 0;
        let nearestLabel = cpStates[0].label;
        let nearestDist = 999;
        cpStates.forEach((cp) => {
          if (cp.captured) return;
          const d = Math.hypot(cp.x - player.x, cp.z - player.z);
          if (d < nearestDist) {
            nearestDist = d;
            nearestLabel = cp.label;
          }
        });
        setHud({
          hp: player.hp,
          maxHp: player.maxHp,
          weaponIdx: player.weaponIdx,
          ammo: player.ammoByIdx[player.weaponIdx],
          reloading,
          reloadPct,
          medkits: player.medkits,
          grenades: player.grenades,
          dashReady: nowPerf >= player.dashCooldownUntil,
          snared: nowPerf < player.snareUntil,
          nearbyTrapKind: (player as { _nearbyTrap?: string | null })._nearbyTrap ?? null,
          trapsCleared: player.trapsCleared,
          kills: player.kills,
          headshots: player.headshots,
          enemiesAlive: enemies.filter((en) => en.alive).length,
          nearestCpLabel: nearestDist < 900 ? nearestLabel : 'All Secured',
          nearestCpDist: nearestDist < 900 ? Math.round(nearestDist) : 0,
          checkpoints: cpStates.map((c) => ({
            label: c.label,
            progress: Math.round(c.progress),
            captured: c.captured,
          })),
          elapsedSec: Math.round((nowPerf - player.startedAt) / 1000),
          outcome: player.outcome,
        });
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      container.removeEventListener('warfront-cmd', handleControl);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLock);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [theater, restartNonce]);

  useEffect(() => {
    if (!hitMarker) return;
    const t = window.setTimeout(() => setHitMarker(null), 500);
    return () => window.clearTimeout(t);
  }, [hitMarker]);

  useEffect(() => {
    if (!streakBanner) return;
    const t = window.setTimeout(() => setStreakBanner(null), 1850);
    return () => window.clearTimeout(t);
  }, [streakBanner]);

  useEffect(() => {
    if (!damageFlash) return;
    const t = window.setTimeout(() => setDamageFlash(false), 240);
    return () => window.clearTimeout(t);
  }, [damageFlash]);

  useEffect(() => {
    if (!firingBloom) return;
    const t = window.setTimeout(() => setFiringBloom(false), 90);
    return () => window.clearTimeout(t);
  }, [firingBloom]);

  const sendCmd = (action: string, idx?: number) => {
    mountRef.current?.dispatchEvent(
      new CustomEvent('warfront-cmd', { detail: { action, idx } })
    );
  };

  const activeWeapon = theater.weapons[hud.weaponIdx] ?? theater.weapons[0];
  const activeMeta = WARFRONT_CATEGORY_META[activeWeapon.category];
  const isScoped = adsActive && Boolean(activeWeapon.zoomFov);

  return (
    <div className="relative w-full h-[calc(100vh-110px)] min-h-[600px] rounded-2xl overflow-hidden bg-[#0E1319] border border-[#253140] select-none">
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-crosshair" />

      {webglLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#0B1016]/90 text-white text-sm font-semibold">
          Restoring 3D battlefield graphics...
        </div>
      )}

      {isScoped && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle 220px at center, transparent 98%, rgba(0,0,0,0.92) 100%)',
            }}
          />
          <div className="relative w-[420px] h-[420px] rounded-full border-2 border-amber-300/75 flex items-center justify-center">
            <div className="absolute w-full h-px bg-amber-300/70" />
            <div className="absolute h-full w-px bg-amber-300/70" />
            <div className="w-2 h-2 rounded-full bg-red-500" />
          </div>
        </div>
      )}

      {damageFlash && hud.outcome === 'playing' && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ boxShadow: 'inset 0 0 115px rgba(239,68,68,0.72)' }}
        />
      )}

      {/* Dynamic Center Crosshair + Reload Progress Ring */}
      {!isScoped && hud.outcome === 'playing' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          {hud.reloading && (
            <div className="absolute w-12 h-12 rounded-full border-2 border-amber-400/35 flex items-center justify-center">
              <span className="text-[9px] font-code font-bold text-amber-300 tabular-nums -mt-16">
                {Math.round(hud.reloadPct)}%
              </span>
            </div>
          )}
          <div
            className="relative transition-transform duration-75"
            style={{
              width: firingBloom ? 38 : adsActive ? 22 : 28,
              height: firingBloom ? 38 : adsActive ? 22 : 28,
            }}
          >
            {[
              'left-1/2 top-0 -translate-x-1/2 w-0.5 h-2',
              'left-1/2 bottom-0 -translate-x-1/2 w-0.5 h-2',
              'top-1/2 left-0 -translate-y-1/2 h-0.5 w-2',
              'top-1/2 right-0 -translate-y-1/2 h-0.5 w-2',
            ].map((cls, i) => (
              <span
                key={i}
                className={`absolute rounded-full ${cls}`}
                style={{
                  backgroundColor: hitMarker?.killed
                    ? '#EF4444'
                    : hitMarker?.headshot
                      ? '#FACC15'
                      : '#FFFFFF',
                }}
              />
            ))}
            <span
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: activeWeapon.color }}
            />
          </div>
          {hitMarker && (
            <div
              className={`absolute font-code font-bold text-sm tabular-nums ${
                hitMarker.killed
                  ? 'text-red-400'
                  : hitMarker.headshot
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
              style={{ transform: 'translateY(-44px)' }}
            >
              {hitMarker.killed
                ? `ELIMINATED · -${hitMarker.damage}`
                : hitMarker.headshot
                  ? `HEADSHOT -${hitMarker.damage}`
                  : `-${hitMarker.damage}`}
            </div>
          )}
        </div>
      )}

      {streakBanner && (
        <div
          key={streakBanner.key}
          className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2 rounded-xl bg-[#0B111A]/94 border-2 text-center shadow-2xl"
          style={{ borderColor: streakBanner.color }}
        >
          <div
            className="text-base font-extrabold tracking-widest uppercase"
            style={{ color: streakBanner.color }}
          >
            {streakBanner.title}
          </div>
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-3 pointer-events-none">
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="px-3.5 py-2 rounded-xl bg-[#0B111A]/92 border border-white/15 text-xs text-white">
            <div className="font-bold leading-tight">{theater.title}</div>
            <div className="text-[11px] text-slate-300 font-code mt-0.5 tabular-nums">
              {theater.country} · {formatWarYear(theater.year)} · 40× Sector · Kills {hud.kills}
            </div>
          </div>
          <div className="px-3 py-2 rounded-xl bg-[#0B111A]/88 border border-white/10 space-y-1.5 w-[224px]">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <Flag className="w-3 h-3 text-amber-400" />
              <span>District Objectives</span>
            </div>
            {hud.checkpoints.map((cp) => (
              <div key={cp.label} className="space-y-0.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className={cp.captured ? 'text-emerald-400 font-semibold' : 'text-slate-200'}>
                    {cp.label}
                  </span>
                  <span className="font-code text-[10px] text-slate-300 tabular-nums">
                    {cp.captured ? 'DONE' : `${cp.progress}%`}
                  </span>
                </div>
                <div className="h-1 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all ${cp.captured ? 'bg-emerald-400' : 'bg-amber-400'}`}
                    style={{ width: `${cp.captured ? 100 : cp.progress}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {(studioConfig?.showKillFeed ?? true) && killFeed.length > 0 && (
            <div className="space-y-1 max-w-[230px]">
              {killFeed.map((kf) => (
                <div
                  key={kf.id}
                  className="px-2.5 py-1 rounded-lg bg-[#0B111A]/82 border border-white/10 text-[10px] font-code text-slate-200"
                >
                  <span className="text-amber-300 font-bold">{kf.weapon}</span>
                  <span> {kf.headshot ? 'HS' : '»'} Enemy · {kf.distance}m</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center Compass + Camera/Audio/Exit Controls */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
          {(studioConfig?.showCompass ?? true) && (
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#0B111A]/90 border border-white/15 text-[11px] font-code text-amber-300 tabular-nums">
              <Compass className="w-3.5 h-3.5" />
              <span>
                {hud.nearestCpLabel}
                {hud.nearestCpDist > 0 ? ` · ${hud.nearestCpDist}m` : ''}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFirstPerson((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B111A]/90 border border-white/15 text-xs font-semibold text-white hover:border-amber-400 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-amber-400" />
              <span>{firstPerson ? '1st Person [V]' : '3rd Person [V]'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className="p-2 rounded-lg bg-[#0B111A]/90 border border-white/15 text-slate-200 hover:text-white cursor-pointer"
              title="Toggle Audio"
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setRestartNonce((n) => n + 1)}
              className="p-2 rounded-lg bg-[#0B111A]/90 border border-white/15 text-slate-200 hover:text-white cursor-pointer"
              title="Restart Mission"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-950/92 border border-red-500/40 text-xs font-semibold text-red-200 hover:bg-red-900 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Theaters</span>
            </button>
          </div>
        </div>

        {/* Right: Toggleable Radar Minimap */}
        <div
          className={`flex flex-col items-end gap-1 pointer-events-auto ${
            (studioConfig?.showMinimap ?? true) ? '' : 'hidden'
          }`}
        >
          <div className="rounded-xl overflow-hidden border-2 border-white/25 bg-[#0F151D] shadow-lg">
            <canvas ref={minimapRef} width={148} height={148} className="block" />
          </div>
          <button
            type="button"
            onClick={() => setRadarZoomed((z) => !z)}
            className="px-2 py-0.5 rounded bg-[#0B111A]/90 border border-white/15 text-[10px] font-code text-slate-200 hover:border-amber-400 cursor-pointer"
          >
            [M] {radarZoomed ? 'FULL 1km²' : 'RADAR 140m'}
          </button>
        </div>
      </div>

      {hud.nearbyTrapKind && hud.outcome === 'playing' && (
        <div className="pointer-events-none absolute bottom-36 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-lg bg-amber-950/95 border border-amber-400 text-xs font-code font-bold text-amber-200">
          {hud.nearbyTrapKind} NEARBY · [F] DISARM OR SHOOT
        </div>
      )}

      {!pointerLocked && hud.outcome === 'playing' && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-[#0B111A]/85 border border-white/15 text-[11px] text-slate-200 whitespace-nowrap">
          Click Aim · WASD Move · Shift Sprint · E Dash · F Disarm Trap · M Map Zoom · V Camera
        </div>
      )}

      {/* Bottom Dock: Equipped Weapon Showcase + Health + Era Arsenal */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(970px,96vw)] flex flex-col gap-1.5 z-10">
        <div className="flex flex-wrap items-center gap-3 px-4 py-2 rounded-xl bg-[#0B111A]/94 border border-white/15">
          <div className="flex items-center gap-3 pe-3 border-e border-white/15 min-w-[240px]">
            <div className="flex items-center justify-center w-16 h-9 rounded-lg bg-[#141E2B] border border-white/10 px-1.5 shrink-0">
              <WarfrontWeaponIcon
                category={activeWeapon.category}
                color={activeWeapon.color}
                className="w-14 h-6"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-white truncate">
                  {activeWeapon.name}
                </span>
                <span
                  className="text-[9px] font-code font-bold uppercase px-1.5 py-0.5 rounded text-white shrink-0"
                  style={{ backgroundColor: activeMeta.color }}
                >
                  {activeMeta.full}
                </span>
              </div>
              <div className="flex items-center gap-2 text-[10px] font-code tabular-nums mt-0.5">
                <span className="text-amber-300 font-bold">
                  {hud.reloading
                    ? `RELOAD ${Math.round(hud.reloadPct)}%`
                    : `${hud.ammo}/${activeWeapon.magSize}`}
                </span>
                <span className="text-slate-400">
                  DMG {activeWeapon.pellets > 1 ? `${activeWeapon.damage}×${activeWeapon.pellets}` : activeWeapon.damage}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[130px]">
            <Heart className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full transition-all ${hud.hp < 35 ? 'bg-red-500' : 'bg-emerald-400'}`}
                style={{ width: `${(hud.hp / hud.maxHp) * 100}%` }}
              />
            </div>
            <span className="text-xs font-code font-bold text-white tabular-nums w-8">
              {hud.hp}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => sendCmd('dash')}
              className={`px-2.5 py-1 rounded-lg border text-[10px] font-code font-bold cursor-pointer ${
                hud.dashReady
                  ? 'bg-sky-950/92 border-sky-400/50 text-sky-200 hover:border-sky-300'
                  : 'bg-[#111822] border-white/10 text-slate-500'
              }`}
            >
              [E] DASH
            </button>
            <button
              type="button"
              onClick={() => sendCmd('reload')}
              className="px-2.5 py-1 rounded-lg bg-[#162130] border border-white/15 text-[10px] font-code font-bold text-slate-200 hover:border-amber-400 cursor-pointer"
            >
              [R] RELOAD
            </button>
            <button
              type="button"
              onClick={() => sendCmd('medkit')}
              className="px-2.5 py-1 rounded-lg bg-emerald-950/92 border border-emerald-400/50 text-[10px] font-code font-bold text-emerald-200 hover:border-emerald-300 cursor-pointer"
            >
              [H] MED ×{hud.medkits}
            </button>
            <button
              type="button"
              onClick={() => sendCmd('grenade')}
              className="px-2.5 py-1 rounded-lg bg-orange-950/92 border border-orange-400/50 text-[10px] font-code font-bold text-orange-200 hover:border-orange-300 cursor-pointer"
            >
              [G] FRAG ×{hud.grenades}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          {theater.weapons.map((w, idx) => {
            const meta = WARFRONT_CATEGORY_META[w.category];
            const isActive = idx === hud.weaponIdx;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => sendCmd('switch', idx)}
                className={`px-2.5 py-1.5 rounded-lg border text-start transition-colors cursor-pointer min-w-0 flex flex-col gap-0.5 ${
                  isActive
                    ? 'bg-[#1A2738]/98 border-amber-400 text-white'
                    : 'bg-[#0B111A]/92 border-white/15 text-slate-300 hover:border-white/40'
                }`}
              >
                <div className="flex items-center justify-between text-[9px] font-code leading-none">
                  <span className={isActive ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                    [{idx + 1}]
                  </span>
                  <span
                    className="font-bold px-1 py-px rounded text-[8px] text-white"
                    style={{ backgroundColor: meta.color }}
                  >
                    {meta.short}
                  </span>
                </div>
                <div className="flex items-center justify-center py-0.5">
                  <WarfrontWeaponIcon
                    category={w.category}
                    color={isActive ? w.color : '#CBD5E1'}
                    className="w-full h-4"
                  />
                </div>
                <div className="text-[10px] font-bold truncate leading-none">{w.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      {hud.outcome !== 'playing' && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/74 p-4">
          <div className="bg-[#0F1722] border border-amber-400/40 rounded-2xl max-w-md w-full p-7 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 mx-auto">
              <Trophy className="w-7 h-7 text-amber-400" />
            </div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              {hud.outcome === 'victory' ? 'SECTOR LIBERATED' : 'SOLDIER DOWN'}
            </h2>
            <p className="text-xs text-slate-300">
              {theater.title} · {theater.country} ({theater.year})
            </p>
            <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10 font-code tabular-nums">
              <div>
                <div className="text-[10px] text-slate-400">KILLS</div>
                <div className="text-xl font-bold text-amber-400">{hud.kills}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">HEADSHOTS</div>
                <div className="text-xl font-bold text-emerald-400">{hud.headshots}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">TIME</div>
                <div className="text-xl font-bold text-white">{hud.elapsedSec}s</div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-3 flex-wrap">
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-xl border border-white/20 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
              >
                All Theaters
              </button>
              <button
                type="button"
                onClick={() => setRestartNonce((n) => n + 1)}
                className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
              >
                Replay
              </button>
              {hud.outcome === 'victory' && (
                <button
                  type="button"
                  onClick={onNextTheater}
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-extrabold cursor-pointer"
                >
                  Next War Theater
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
