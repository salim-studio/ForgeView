import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Copy,
  Crosshair,
  Heart,
  LogOut,
  MessageSquare,
  Send,
  Shield,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  BrBuildingCollider,
  BrClientMsg,
  BrGameMode,
  BrMatchSnapshot,
  BrPlayerSnapshot,
  BrServerMsg,
  BrSkinId,
  BrWeaponId,
} from '../types/battleRoyale';
import {
  BR_ISLAND_RADIUS,
  BR_SQUAD_NAMES,
  BR_STARTER_ARSENAL,
  BR_WEAPONS,
  brTerrainHeight,
  generateBrBuildings,
  pushOutOfBuilding,
} from '../data/battleRoyaleShared';
import {
  createBrAirdropMesh,
  createBrBuildingMesh,
  createBrClouds,
  createBrFighterRig,
  createBrFoliageInstanced,
  createBrGlooWallMesh,
  createBrIslandTerrain,
  createBrLootMesh,
  createBrSkyDome,
  createBrWeaponMesh,
  type BrFighterRig,
} from '../data/battleRoyaleAssets';
import { BrWeaponIcon, getBrWeaponTypeLabel } from './BrWeaponIcon';
import {
  playExplosionSfx,
  playHeadshotConfirmSfx,
  playLevelSfx,
  playMedkitStimSfx,
  playReconPingSfx,
  playSmgShotSfx,
  playSniperRifleSfx,
} from '../utils/gameAudioEngine';

import type { GameProductionConfig } from '../types/productionStudio';

export interface BattleRoyale3dViewportProps {
  callsign: string;
  mode: BrGameMode;
  skin: BrSkinId;
  roomCode: string;
  preferredTeam?: number;
  studioConfig?: GameProductionConfig;
  onExit: () => void;
}

interface ActiveTracer {
  line: THREE.Line;
  expiresAt: number;
}

interface ActiveExplosion {
  mesh: THREE.Mesh;
  maxRadius: number;
  startedAt: number;
  durationMs: number;
}

interface ActiveSpark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  startedAt: number;
  durationMs: number;
}

interface PingBlip {
  x: number;
  z: number;
  color: string;
  expiresAt: number;
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _lookAt = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

export function BattleRoyale3dViewport({
  callsign,
  mode,
  skin,
  roomCode,
  preferredTeam,
  studioConfig,
  onExit,
}: BattleRoyale3dViewportProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const studioConfigRef = useRef(studioConfig);
  studioConfigRef.current = studioConfig;

  const [connStatus, setConnStatus] = useState<'connecting' | 'connected' | 'disconnected'>(
    'connecting'
  );
  const [myId, setMyId] = useState<string>('');
  const [activeRoomCode, setActiveRoomCode] = useState<string>(roomCode || '');
  const [snapshot, setSnapshot] = useState<BrMatchSnapshot | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [adsActive, setAdsActive] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [hitMarker, setHitMarker] = useState<{
    damage: number;
    headshot: boolean;
    eliminated: boolean;
    key: number;
  } | null>(null);
  const [killBanner, setKillBanner] = useState<{
    title: string;
    subtitle: string;
    color: string;
    key: number;
  } | null>(null);
  const [damageFlash, setDamageFlash] = useState(false);
  const [firingBloom, setFiringBloom] = useState(false);

  const soundOnRef = useRef(soundOn);
  soundOnRef.current = soundOn;
  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;
  const myIdRef = useRef(myId);
  myIdRef.current = myId;
  const snapshotRef = useRef<BrMatchSnapshot | null>(null);
  const buildingsRef = useRef<BrBuildingCollider[]>(generateBrBuildings(2026));
  const mapSeedRef = useRef<number>(2026);
  const pingsRef = useRef<PingBlip[]>([]);
  const prevHpRef = useRef<number | null>(null);
  const killStreakRef = useRef<{ count: number; lastKillAt: number }>({
    count: 0,
    lastKillAt: 0,
  });

  // Local player physics state (sent smoothly to server)
  const localRef = useRef({
    x: 0,
    y: 4,
    z: 0,
    vy: 0,
    yaw: 0,
    pitch: -0.06,
    onGround: true,
    crouching: false,
    sprinting: false,
    weapon: 'scar' as BrWeaponId,
    secondaryWeapon: 'mp40' as BrWeaponId,
    ads: false,
    fireHeld: false,
    nextLocalFireAt: 0,
    lastInputSentAt: 0,
    shake: 0,
    initializedFromServer: false,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const sendWs = useCallback((msg: BrClientMsg) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const handleCopyCode = () => {
    if (!activeRoomCode) return;
    void navigator.clipboard?.writeText(activeRoomCode);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1600);
  };

  const handleSendChat = (text: string, isPing = false, px?: number, pz?: number) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    sendWs({
      type: 'chat',
      text: trimmed,
      isPing,
      pingX: px,
      pingZ: pz,
    });
    setChatDraft('');
    setChatOpen(false);
  };

  // Main Three.js + WebSocket lifecycle (mounted once per match session)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL check for graceful rendering cost guard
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
    scene.fog = new THREE.FogExp2('#BBE3F5', 0.0028);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || 640;
    const camera = new THREE.PerspectiveCamera(64, width / height, 0.25, 700);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Mandatory studio environment map for crisp metallic weapon/gloo reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Tropical daylight lighting rig
    const hemi = new THREE.HemisphereLight('#DDF4FF', '#5F7F42', 0.92);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#FFF5DB', 2.0);
    sun.position.set(110, 125, 85);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(2048, 2048);
      sun.shadow.camera.left = -135;
      sun.shadow.camera.right = 135;
      sun.shadow.camera.top = 135;
      sun.shadow.camera.bottom = -135;
      sun.shadow.camera.near = 15;
      sun.shadow.camera.far = 360;
      sun.shadow.bias = -0.0006;
      sun.shadow.normalBias = 0.03;
    }
    scene.add(sun);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    scene.add(createBrSkyDome());
    const { island, ocean, foamRing, mountains } = createBrIslandTerrain(maxAniso);
    const clouds = createBrClouds();
    scene.add(island, ocean, foamRing, mountains, clouds);

    // Dynamic world groups that rebuild when room mapSeed arrives
    const worldPropsGroup = new THREE.Group();
    scene.add(worldPropsGroup);

    const rebuildWorldProps = (seed: number) => {
      while (worldPropsGroup.children.length > 0) {
        worldPropsGroup.remove(worldPropsGroup.children[0]);
      }
      const bList = generateBrBuildings(seed);
      buildingsRef.current = bList;
      for (const b of bList) {
        worldPropsGroup.add(createBrBuildingMesh(b));
      }
      worldPropsGroup.add(createBrFoliageInstanced(bList, seed));
    };
    rebuildWorldProps(mapSeedRef.current);

    // Electric Safe Zone Cylinder Wall
    const zoneGeo = new THREE.CylinderGeometry(1, 1, 78, 64, 1, true);
    const zoneMat = new THREE.MeshBasicMaterial({
      color: '#06B6D4',
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const zoneMesh = new THREE.Mesh(zoneGeo, zoneMat);
    zoneMesh.position.y = 32;
    scene.add(zoneMesh);

    const zoneRingGeo = new THREE.RingGeometry(0.97, 1, 64);
    zoneRingGeo.rotateX(-Math.PI / 2);
    const zoneRingMat = new THREE.MeshBasicMaterial({
      color: '#22D3EE',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
    });
    const zoneRing = new THREE.Mesh(zoneRingGeo, zoneRingMat);
    zoneRing.position.y = 1.4;
    scene.add(zoneRing);

    // Entity registries
    const fighterRigs = new Map<string, BrFighterRig>();
    const glooMeshes = new Map<string, THREE.Mesh>();
    const lootMeshes = new Map<string, THREE.Group>();
    const airdropMeshes = new Map<string, THREE.Group>();
    const grenadeMeshes = new Map<string, THREE.Mesh>();
    const tracers: ActiveTracer[] = [];
    const explosions: ActiveExplosion[] = [];
    const sparks: ActiveSpark[] = [];
    const sparkGeo = new THREE.BoxGeometry(0.11, 0.11, 0.11);

    const spawnImpactSparks = (
      x: number,
      y: number,
      z: number,
      color: string,
      count = 6
    ) => {
      for (let i = 0; i < count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.95,
        });
        const mesh = new THREE.Mesh(sparkGeo, mat);
        mesh.position.set(x, y, z);
        scene.add(mesh);
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.6 + Math.random() * 5.2;
        sparks.push({
          mesh,
          vx: Math.cos(ang) * spd,
          vy: 1.8 + Math.random() * 4.5,
          vz: Math.sin(ang) * spd,
          startedAt: performance.now(),
          durationMs: 240 + Math.random() * 140,
        });
      }
    };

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
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.92 });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      tracers.push({ line, expiresAt: performance.now() + 115 });
    };

    const spawnExplosion = (x: number, y: number, z: number, radius: number) => {
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(1, 14, 10),
        new THREE.MeshBasicMaterial({
          color: '#F97316',
          transparent: true,
          opacity: 0.88,
          depthWrite: false,
        })
      );
      mesh.position.set(x, y + 0.6, z);
      scene.add(mesh);
      explosions.push({
        mesh,
        maxRadius: radius * 0.75,
        startedAt: performance.now(),
        durationMs: 420,
      });
      const d = Math.hypot(x - localRef.current.x, z - localRef.current.z);
      if (d < 45) {
        localRef.current.shake = Math.min(1.4, localRef.current.shake + (1 - d / 45) * 0.95);
      }
      playExplosionSfx(soundOnRef.current, 'big');
    };

    // WebSocket connection
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${wsProto}//${window.location.host}/ws/battle-royale`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnStatus('connected');
      const joinMsg: BrClientMsg = {
        type: 'join',
        roomCode: roomCode || undefined,
        mode,
        name: callsign || 'Operator',
        skin,
        preferredTeam,
      };
      ws.send(JSON.stringify(joinMsg));
    };

    ws.onclose = () => {
      setConnStatus('disconnected');
    };

    ws.onmessage = (ev) => {
      let msg: BrServerMsg;
      try {
        msg = JSON.parse(String(ev.data)) as BrServerMsg;
      } catch {
        return;
      }

      if (msg.type === 'welcome') {
        setMyId(msg.playerId);
        myIdRef.current = msg.playerId;
        setActiveRoomCode(msg.roomCode);
        if (msg.mapSeed !== mapSeedRef.current) {
          mapSeedRef.current = msg.mapSeed;
          rebuildWorldProps(msg.mapSeed);
        }
        return;
      }

      if (msg.type === 'state') {
        snapshotRef.current = msg.snapshot;
        setSnapshot(msg.snapshot);

        // Initialize local position cleanly on first spawn or parachute drop transition
        const me = msg.snapshot.players.find((p) => p.id === myIdRef.current);
        if (me) {
          if (prevHpRef.current !== null && me.hp < prevHpRef.current && me.alive) {
            setDamageFlash(true);
          }
          prevHpRef.current = me.hp;
          if (!localRef.current.initializedFromServer) {
            localRef.current.x = me.x;
            localRef.current.y = me.y;
            localRef.current.z = me.z;
            localRef.current.yaw = me.yaw;
            localRef.current.initializedFromServer = true;
          } else if (me.parachuting && me.y - localRef.current.y > 18) {
            // Dropped from plane!
            localRef.current.x = me.x;
            localRef.current.y = me.y;
            localRef.current.z = me.z;
          }
          localRef.current.weapon = me.weapon;
          localRef.current.secondaryWeapon = me.secondaryWeapon;
        }
        return;
      }

      if (msg.type === 'shot') {
        const s = msg.event;
        const wColor = BR_WEAPONS[s.weapon]?.color ?? '#FDE047';
        spawnTracer(s.x1, s.y1, s.z1, s.x2, s.y2, s.z2, s.hitHead ? '#EF4444' : wColor);
        const sRig = fighterRigs.get(s.shooterId);
        if (sRig) {
          sRig.flashUntil = Date.now() + 70;
          sRig.recoil =
            s.weapon === 'awm'
              ? 0.34
              : s.weapon === 'm1887' || s.weapon === 'm1014'
                ? 0.28
                : 0.16;
        }
        spawnImpactSparks(
          s.x2,
          s.y2,
          s.z2,
          s.hitHead ? '#EF4444' : s.hitPlayerId ? '#FDE047' : s.hitGloo ? '#38BDF8' : '#E2E8F0',
          s.hitPlayerId || s.hitGloo ? 8 : 5
        );
        const d = Math.hypot(s.x1 - localRef.current.x, s.z1 - localRef.current.z);
        if (s.shooterId !== myIdRef.current && d < 75) {
          pingsRef.current.push({
            x: s.x1,
            z: s.z1,
            color: '#EF4444',
            expiresAt: performance.now() + 2600,
          });
          if (d < 45) {
            if (s.weapon === 'awm') playSniperRifleSfx(soundOnRef.current);
            else playSmgShotSfx(soundOnRef.current);
          }
        }
        return;
      }

      if (msg.type === 'explosion') {
        spawnExplosion(msg.event.x, msg.event.y, msg.event.z, msg.event.radius);
        spawnImpactSparks(msg.event.x, msg.event.y + 0.8, msg.event.z, '#FBBF24', 14);
        return;
      }

      if (msg.type === 'hit_confirm') {
        playHeadshotConfirmSfx(soundOnRef.current, msg.headshot);
        setHitMarker({
          damage: msg.damage,
          headshot: msg.headshot,
          eliminated: msg.eliminated,
          key: Date.now() + Math.random(),
        });
        if (msg.eliminated) {
          const now = Date.now();
          const ks = killStreakRef.current;
          ks.count = now - ks.lastKillAt < 9500 ? ks.count + 1 : 1;
          ks.lastKillAt = now;
          const labels = [
            { title: 'FIRST STRIKE', color: '#F59E0B' },
            { title: 'DOUBLE KILL', color: '#FB923C' },
            { title: 'TRIPLE KILL', color: '#EF4444' },
            { title: 'QUADRA KILL', color: '#A855F7' },
            { title: 'UNSTOPPABLE RAMPAGE', color: '#22D3EE' },
          ];
          const chosen = labels[Math.min(ks.count - 1, labels.length - 1)];
          setKillBanner({
            title: chosen.title,
            subtitle: msg.headshot ? `HEADSHOT · -${msg.damage} DMG` : `ELIMINATED · -${msg.damage} DMG`,
            color: chosen.color,
            key: now + Math.random(),
          });
        }
      }
    };

    // Input listeners (Pointer Lock + fallback mouse drag)
    let draggingLook = false;
    let lastMouseX = 0;
    let lastMouseY = 0;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.code === 'Enter') {
        e.preventDefault();
        setChatOpen((v) => !v);
        return;
      }
      if (chatOpenRef.current) return;
      keysRef.current[e.code] = true;

      if (e.code === 'KeyR') sendWs({ type: 'reload' });
      if (e.code === 'KeyE' || e.code === 'KeyF') {
        sendWs({ type: 'place_gloo' });
        playLevelSfx('collect', soundOnRef.current);
      }
      if (e.code === 'KeyH' || e.code === 'KeyX') {
        sendWs({ type: 'use_medkit' });
        playMedkitStimSfx(soundOnRef.current);
      }
      if (e.code === 'KeyG') {
        const dir = new THREE.Vector3(0, 0, -1).applyEuler(
          new THREE.Euler(localRef.current.pitch, localRef.current.yaw, 0, 'YXZ')
        );
        sendWs({ type: 'throw_grenade', dirX: dir.x, dirY: dir.y + 0.18, dirZ: dir.z });
      }
      if (e.code === 'KeyQ') {
        playReconPingSfx(soundOnRef.current);
        sendWs({
          type: 'chat',
          text: 'Enemy spotted near my ping!',
          isPing: true,
          pingX: localRef.current.x + Math.sin(localRef.current.yaw) * 18,
          pingZ: localRef.current.z + Math.cos(localRef.current.yaw) * 18,
        });
      }
      if (e.code === 'KeyC') {
        localRef.current.crouching = !localRef.current.crouching;
      }
      if (e.code.startsWith('Digit')) {
        const slotIdx = Number(e.code.replace('Digit', '')) - 1;
        if (slotIdx >= 0 && slotIdx < BR_STARTER_ARSENAL.length) {
          const nextWeapon = BR_STARTER_ARSENAL[slotIdx];
          localRef.current.weapon = nextWeapon;
          localRef.current.nextLocalFireAt = 0;
          sendWs({ type: 'switch_slot', weapon: nextWeapon });
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (chatOpenRef.current) return;
      const dir = e.deltaY > 0 ? 1 : -1;
      const curIdx = BR_STARTER_ARSENAL.indexOf(localRef.current.weapon);
      const nextIdx =
        (curIdx + dir + BR_STARTER_ARSENAL.length) % BR_STARTER_ARSENAL.length;
      const nextWeapon = BR_STARTER_ARSENAL[nextIdx];
      localRef.current.weapon = nextWeapon;
      localRef.current.nextLocalFireAt = 0;
      sendWs({ type: 'switch_slot', weapon: nextWeapon });
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      const sens = localRef.current.ads ? 0.0014 : 0.0024;
      if (document.pointerLockElement === renderer.domElement) {
        localRef.current.yaw -= e.movementX * sens;
        localRef.current.pitch = Math.max(
          -0.9,
          Math.min(0.75, localRef.current.pitch - e.movementY * sens)
        );
      } else if (draggingLook) {
        const dx = e.clientX - lastMouseX;
        const dy = e.clientY - lastMouseY;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        localRef.current.yaw -= dx * sens * 1.4;
        localRef.current.pitch = Math.max(
          -0.9,
          Math.min(0.75, localRef.current.pitch - dy * sens * 1.4)
        );
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.target !== renderer.domElement) return;
      if (e.button === 2) {
        localRef.current.ads = true;
        setAdsActive(true);
        return;
      }
      if (e.button === 0) {
        localRef.current.fireHeld = true;
        if (document.pointerLockElement !== renderer.domElement) {
          draggingLook = true;
          lastMouseX = e.clientX;
          lastMouseY = e.clientY;
          try {
            renderer.domElement.requestPointerLock?.();
          } catch {
            // Pointer lock may be blocked in sandboxed iframes — drag-look works as fallback
          }
        }
      }
    };

    const onMouseUp = (e: MouseEvent) => {
      if (e.button === 2) {
        localRef.current.ads = false;
        setAdsActive(false);
      }
      if (e.button === 0) {
        localRef.current.fireHeld = false;
        draggingLook = false;
      }
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };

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
    document.addEventListener('pointerlockchange', onPointerLockChange);
    renderer.domElement.addEventListener('contextmenu', onContextMenu);

    // Minimap drawing helper
    const drawMinimap = (snap: BrMatchSnapshot | null) => {
      const mc = minimapRef.current;
      if (!mc || !snap) return;
      const ctx = mc.getContext('2d');
      if (!ctx) return;
      const W = mc.width;
      const H = mc.height;
      const cx = W / 2;
      const cy = H / 2;
      const scale = (W * 0.44) / BR_ISLAND_RADIUS;

      ctx.clearRect(0, 0, W, H);
      // Ocean backdrop
      ctx.fillStyle = '#0D5D78';
      ctx.fillRect(0, 0, W, H);

      // Island circle
      ctx.fillStyle = '#3B7A41';
      ctx.beginPath();
      ctx.arc(cx, cy, BR_ISLAND_RADIUS * scale, 0, Math.PI * 2);
      ctx.fill();

      // Sand rim
      ctx.strokeStyle = '#DFC88E';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Buildings
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      for (const b of buildingsRef.current) {
        if (b.kind === 'rock') continue;
        ctx.fillRect(
          cx + b.x * scale - (b.w * scale) / 2,
          cy + b.z * scale - (b.d * scale) / 2,
          Math.max(2, b.w * scale),
          Math.max(2, b.d * scale)
        );
      }

      // Current safe zone
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(
        cx + snap.zone.currentX * scale,
        cy + snap.zone.currentZ * scale,
        snap.zone.currentRadius * scale,
        0,
        Math.PI * 2
      );
      ctx.stroke();

      // Next safe zone
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(
        cx + snap.zone.targetX * scale,
        cy + snap.zone.targetZ * scale,
        snap.zone.targetRadius * scale,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.setLineDash([]);

      // Airdrops
      for (const ad of snap.airdrops) {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(cx + ad.x * scale - 3, cy + ad.z * scale - 3, 6, 6);
      }

      // Recent enemy firing pings
      const nowPerf = performance.now();
      pingsRef.current = pingsRef.current.filter((p) => p.expiresAt > nowPerf);
      for (const p of pingsRef.current) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(cx + p.x * scale, cy + p.z * scale, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Squadmates
      const me = snap.players.find((p) => p.id === myIdRef.current);
      if (me) {
        for (const p of snap.players) {
          if (!p.alive || p.id === me.id || p.teamId !== me.teamId) continue;
          ctx.fillStyle = '#4ADE80';
          ctx.beginPath();
          ctx.arc(cx + p.x * scale, cy + p.z * scale, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Local player cone
      const px = cx + localRef.current.x * scale;
      const pz = cy + localRef.current.z * scale;
      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(-localRef.current.yaw + Math.PI);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-9, -18);
      ctx.lineTo(9, -18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Main render / physics loop
    let frameId = 0;
    let lastTime = performance.now();
    let minimapFrame = 0;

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

      const snap = snapshotRef.current;
      const meSnap: BrPlayerSnapshot | undefined = snap?.players.find(
        (p) => p.id === myIdRef.current
      );
      const local = localRef.current;
      const keys = keysRef.current;

      // Update local player movement & parachute glide
      if (meSnap && meSnap.alive && snap && snap.status !== 'ended') {
        const forwardMove =
          (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
          (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
        const sideMove =
          (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
          (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        local.sprinting = Boolean(keys['ShiftLeft'] || keys['ShiftRight']) && !local.ads;

        _forward.set(Math.sin(local.yaw), 0, Math.cos(local.yaw));
        _right.set(-Math.cos(local.yaw), 0, Math.sin(local.yaw));

        const speed = meSnap.parachuting
          ? 12.5
          : local.crouching
            ? 4.4
            : local.sprinting
              ? 9.6
              : 6.8;

        let mx = _forward.x * forwardMove + _right.x * sideMove;
        let mz = _forward.z * forwardMove + _right.z * sideMove;
        const ml = Math.hypot(mx, mz);
        if (ml > 0.01) {
          mx = (mx / ml) * speed;
          mz = (mz / ml) * speed;
        }
        local.x += mx * dt;
        local.z += mz * dt;

        // Building collisions (skip while high in the air)
        const gy = brTerrainHeight(local.x, local.z);
        if (local.y < gy + 4) {
          for (const b of buildingsRef.current) {
            const out = pushOutOfBuilding(local.x, local.z, 0.72, b);
            local.x = out.x;
            local.z = out.z;
          }
        }
        // Keep inside island boundary
        const dist = Math.hypot(local.x, local.z);
        if (dist > BR_ISLAND_RADIUS - 5) {
          const s = (BR_ISLAND_RADIUS - 5) / dist;
          local.x *= s;
          local.z *= s;
        }

        const nextGy = brTerrainHeight(local.x, local.z);
        if (meSnap.parachuting) {
          local.y = Math.max(nextGy, local.y - 6.8 * dt);
          local.vy = 0;
          local.onGround = local.y <= nextGy + 0.05;
        } else {
          if (keys['Space'] && local.onGround) {
            local.vy = 8.4;
            local.onGround = false;
          }
          local.vy -= 22 * dt;
          local.y += local.vy * dt;
          if (local.y <= nextGy) {
            local.y = nextGy;
            local.vy = 0;
            local.onGround = true;
          }
        }

        // Send movement state to server at 20 Hz
        if (nowPerf - local.lastInputSentAt >= 48) {
          local.lastInputSentAt = nowPerf;
          sendWs({
            type: 'input',
            x: local.x,
            y: local.y,
            z: local.z,
            yaw: local.yaw,
            pitch: local.pitch,
            crouching: local.crouching,
            sprinting: local.sprinting,
            weapon: local.weapon,
          });
        }

        // Auto-pickup nearby glowing loot
        if (!meSnap.parachuting && snap.loot.length > 0) {
          for (const item of snap.loot) {
            if (Math.hypot(item.x - local.x, item.z - local.z) < 2.2) {
              // Avoid spamming weapon pickup if already holding same weapon
              if (item.kind === 'weapon' && item.weaponId === meSnap.weapon) continue;
              sendWs({ type: 'pickup_loot', lootId: item.id });
              playLevelSfx('collect', soundOnRef.current);
              break;
            }
          }
        }

        // Weapon firing (raycasted from camera straight through center crosshair!)
        if (local.fireHeld && !meSnap.parachuting && snap.status !== 'lobby') {
          const spec = BR_WEAPONS[meSnap.weapon];
          if (nowPerf >= local.nextLocalFireAt && !meSnap.reloading && meSnap.ammo > 0) {
            local.nextLocalFireAt = nowPerf + spec.fireDelay * 1000;
            const aimDir = new THREE.Vector3();
            camera.getWorldDirection(aimDir);
            const origin = camera.position.clone().addScaledVector(aimDir, 2.2);
            sendWs({
              type: 'shoot',
              originX: origin.x,
              originY: origin.y,
              originZ: origin.z,
              dirX: aimDir.x,
              dirY: aimDir.y,
              dirZ: aimDir.z,
              weapon: meSnap.weapon,
            });
            local.shake = Math.min(0.45, local.shake + (spec.id === 'awm' ? 0.35 : 0.08));
            setFiringBloom(true);
            if (spec.id === 'awm') playSniperRifleSfx(soundOnRef.current);
            else playSmgShotSfx(soundOnRef.current);
          }
        }
      }

      // Sync fighters (smooth damping for remote online players & bots)
      if (snap) {
        const seenPlayers = new Set<string>();
        const myTeamId = meSnap?.teamId ?? -1;
        for (const p of snap.players) {
          if (!p.alive) {
            const deadRig = fighterRigs.get(p.id);
            if (deadRig) deadRig.root.visible = false;
            continue;
          }
          seenPlayers.add(p.id);
          const isSelf = p.id === myIdRef.current;
          let rig = fighterRigs.get(p.id);
          if (!rig) {
            rig = createBrFighterRig(
              p.name,
              p.skin,
              p.teamColor,
              p.teamId === myTeamId,
              isSelf,
              p.weapon
            );
            rig.root.position.set(p.x, p.y, p.z);
            scene.add(rig.root);
            fighterRigs.set(p.id, rig);
          }
          rig.root.visible = !(isSelf && local.ads && BR_WEAPONS[p.weapon].zoomFov);

          const tx = isSelf ? local.x : p.x;
          const ty = isSelf ? local.y : p.y;
          const tz = isSelf ? local.z : p.z;
          const tyaw = isSelf ? local.yaw : p.yaw;

          if (isSelf) {
            rig.root.position.set(tx, ty, tz);
            rig.root.rotation.y = tyaw;
          } else {
            rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, tx, 14, dt);
            rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, ty, 14, dt);
            rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, tz, 14, dt);
            rig.root.rotation.y = tyaw;
          }

          rig.parachute.visible = p.parachuting;
          rig.body.position.y = p.crouching ? 0.5 : 0.74;
          rig.body.scale.y = p.crouching ? 0.85 : 1;

          // Stride leg swing
          const moving = isSelf
            ? Math.abs(keys['KeyW'] ? 1 : 0) +
                Math.abs(keys['KeyS'] ? 1 : 0) +
                Math.abs(keys['KeyA'] ? 1 : 0) +
                Math.abs(keys['KeyD'] ? 1 : 0) >
              0
            : p.sprinting || Math.hypot(tx - rig.root.position.x, tz - rig.root.position.z) > 0.04;
          const stride = moving && !p.parachuting ? Math.sin(nowPerf * (p.sprinting ? 0.017 : 0.012)) * 0.65 : 0;
          rig.leftLeg.rotation.x = stride;
          rig.rightLeg.rotation.x = -stride;

          // Swap weapon model if changed
          if (rig.currentWeapon !== p.weapon) {
            rig.currentWeapon = p.weapon;
            while (rig.weaponHolder.children.length > 0) {
              rig.weaponHolder.remove(rig.weaponHolder.children[0]);
            }
            rig.weaponHolder.add(createBrWeaponMesh(p.weapon));
          }

          // Swap holstered secondary weapon slung on backpack
          const targetHolster: BrWeaponId =
            p.secondaryWeapon && p.secondaryWeapon !== p.weapon
              ? p.secondaryWeapon
              : p.weapon === 'awm'
                ? 'mp40'
                : 'awm';
          if (rig.currentHolstered !== targetHolster) {
            rig.currentHolstered = targetHolster;
            while (rig.holsteredHolder.children.length > 0) {
              rig.holsteredHolder.remove(rig.holsteredHolder.children[0]);
            }
            rig.holsteredHolder.add(createBrWeaponMesh(targetHolster));
          }

          // Animate muzzle flash burst & weapon kickback recoil
          const showFlash = nowMs < rig.flashUntil;
          rig.muzzleFlash.visible = showFlash;
          if (showFlash) {
            const fs = 0.8 + Math.random() * 0.6;
            rig.muzzleFlash.scale.setScalar(fs);
            rig.muzzleFlash.rotation.z = Math.random() * Math.PI;
          }
          rig.recoil = Math.max(0, rig.recoil - dt * 2.1);
          rig.rightArm.position.z = 0.06 - rig.recoil * 0.42;
          rig.rightArm.rotation.x = rig.recoil * 0.55;

          // Hit flash tint
          const flashed = nowMs - p.hitFlashAt < 130;
          rig.hitMaterials.forEach((m, idx) => {
            if (flashed) m.color.setHex(0xffffff);
            else m.color.copy(rig.baseColors[idx]);
          });
        }
        for (const [id, rig] of fighterRigs.entries()) {
          if (!seenPlayers.has(id)) {
            scene.remove(rig.root);
            fighterRigs.delete(id);
          }
        }

        // Sync Gloo Walls
        const seenGloo = new Set<string>();
        for (const g of snap.glooWalls) {
          seenGloo.add(g.id);
          let mesh = glooMeshes.get(g.id);
          if (!mesh) {
            const teamCol = '#38BDF8';
            mesh = createBrGlooWallMesh(g.w, g.h, teamCol);
            mesh.position.set(g.x, g.y, g.z);
            mesh.rotation.y = g.rotY;
            scene.add(mesh);
            glooMeshes.set(g.id, mesh);
          }
          const hpRatio = Math.max(0.25, g.hp / g.maxHp);
          (mesh.material as THREE.MeshPhysicalMaterial).opacity = 0.35 + hpRatio * 0.5;
        }
        for (const [id, mesh] of glooMeshes.entries()) {
          if (!seenGloo.has(id)) {
            scene.remove(mesh);
            glooMeshes.delete(id);
          }
        }

        // Sync Loot beacons
        const seenLoot = new Set<string>();
        for (const item of snap.loot) {
          seenLoot.add(item.id);
          let mesh = lootMeshes.get(item.id);
          if (!mesh) {
            mesh = createBrLootMesh(item);
            mesh.position.set(item.x, item.y, item.z);
            scene.add(mesh);
            lootMeshes.set(item.id, mesh);
          }
          mesh.rotation.y = nowPerf * 0.002 + item.x * 0.1;
          mesh.position.y = item.y + Math.sin(nowPerf * 0.004 + item.z) * 0.1;
        }
        for (const [id, mesh] of lootMeshes.entries()) {
          if (!seenLoot.has(id)) {
            scene.remove(mesh);
            lootMeshes.delete(id);
          }
        }

        // Sync Airdrops
        const seenAd = new Set<string>();
        for (const ad of snap.airdrops) {
          seenAd.add(ad.id);
          let mesh = airdropMeshes.get(ad.id);
          if (!mesh) {
            mesh = createBrAirdropMesh();
            scene.add(mesh);
            airdropMeshes.set(ad.id, mesh);
          }
          mesh.position.set(ad.x, ad.y, ad.z);
        }
        for (const [id, mesh] of airdropMeshes.entries()) {
          if (!seenAd.has(id)) {
            scene.remove(mesh);
            airdropMeshes.delete(id);
          }
        }

        // Sync Grenades
        const seenGr = new Set<string>();
        for (const gr of snap.grenades) {
          seenGr.add(gr.id);
          let mesh = grenadeMeshes.get(gr.id);
          if (!mesh) {
            mesh = new THREE.Mesh(
              new THREE.SphereGeometry(0.24, 8, 8),
              new THREE.MeshStandardMaterial({ color: '#1F2937', metalness: 0.7, roughness: 0.3 })
            );
            scene.add(mesh);
            grenadeMeshes.set(gr.id, mesh);
          }
          mesh.position.set(gr.x, gr.y, gr.z);
        }
        for (const [id, mesh] of grenadeMeshes.entries()) {
          if (!seenGr.has(id)) {
            scene.remove(mesh);
            grenadeMeshes.delete(id);
          }
        }

        // Sync Electric Safe Zone Cylinder
        zoneMesh.position.x = snap.zone.currentX;
        zoneMesh.position.z = snap.zone.currentZ;
        zoneMesh.scale.set(Math.max(1, snap.zone.currentRadius), 1, Math.max(1, snap.zone.currentRadius));
        zoneRing.position.x = snap.zone.currentX;
        zoneRing.position.z = snap.zone.currentZ;
        zoneRing.scale.set(Math.max(1, snap.zone.currentRadius), Math.max(1, snap.zone.currentRadius), 1);
      }

      // Live Edit Studio real-time scene tuning (zero restart!)
      const liveCfg = studioConfigRef.current;
      if (liveCfg) {
        if (scene.fog instanceof THREE.FogExp2) {
          scene.fog.density = liveCfg.fogDensity;
        }
        sun.intensity = liveCfg.sunIntensity;
      }

      // Third-person over-the-shoulder camera (smooth exponential damping)
      const activeWeapon = meSnap ? BR_WEAPONS[meSnap.weapon] : BR_WEAPONS.scar;
      const baseFov = liveCfg?.cameraFov ?? 64;
      const desiredFov =
        local.ads && activeWeapon.zoomFov
          ? activeWeapon.zoomFov
          : local.ads
            ? Math.max(32, baseFov - 22)
            : local.sprinting
              ? Math.min(98, baseFov + 6)
              : baseFov;
      camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 14, dt);
      camera.updateProjectionMatrix();

      const eyeY = local.y + (local.crouching ? 1.25 : 1.65);
      const backDist = meSnap?.parachuting ? 9.5 : local.ads && activeWeapon.zoomFov ? 0.1 : local.ads ? 2.4 : 4.8;
      const shoulderOffset = local.ads && activeWeapon.zoomFov ? 0 : 0.85;

      _forward.set(
        Math.sin(local.yaw) * Math.cos(local.pitch),
        Math.sin(local.pitch),
        Math.cos(local.yaw) * Math.cos(local.pitch)
      );
      _right.set(-Math.cos(local.yaw), 0, Math.sin(local.yaw));

      _camTarget.set(local.x, eyeY, local.z).addScaledVector(_right, shoulderOffset);
      _camDesired
        .copy(_camTarget)
        .addScaledVector(_forward, -backDist)
        .add(new THREE.Vector3(0, meSnap?.parachuting ? 2.6 : 0.65, 0));

      // Keep camera above terrain
      const camFloor = brTerrainHeight(_camDesired.x, _camDesired.z) + 0.7;
      if (_camDesired.y < camFloor) _camDesired.y = camFloor;

      // Apply recoil/explosion shake
      local.shake = Math.max(0, local.shake - dt * 2.8);
      const shakeAmt = local.shake * 0.25;
      camera.position.set(
        THREE.MathUtils.damp(camera.position.x, _camDesired.x, 18, dt) + (Math.random() - 0.5) * shakeAmt,
        THREE.MathUtils.damp(camera.position.y, _camDesired.y, 18, dt) + (Math.random() - 0.5) * shakeAmt,
        THREE.MathUtils.damp(camera.position.z, _camDesired.z, 18, dt) + (Math.random() - 0.5) * shakeAmt
      );
      _lookAt.copy(_camTarget).addScaledVector(_forward, 26);
      camera.lookAt(_lookAt);

      // Gentle tropical world motion: drifting clouds & coastal surf ring
      clouds.rotation.y += dt * 0.008;
      const foamWave = 1 + Math.sin(nowPerf * 0.0018) * 0.009;
      foamRing.scale.set(foamWave, foamWave, 1);

      // Update tracers, explosions & bullet impact sparks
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
          const s = 0.6 + t * ex.maxRadius;
          ex.mesh.scale.set(s, s, s);
          (ex.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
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
          sp.mesh.scale.setScalar(1 - t * 0.6);
          (sp.mesh.material as THREE.MeshBasicMaterial).opacity = 1 - t;
        }
      }

      renderer.render(scene, camera);

      if (++minimapFrame % 3 === 0) {
        drawMinimap(snap);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) afterDraw(tick);
    else frameId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('contextmenu', onContextMenu);
      sendWs({ type: 'leave' });
      ws.close();
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [callsign, mode, preferredTeam, roomCode, sendWs, skin]);

  // Clear hitmarker, kill banner, damage flash & firing bloom shortly after display
  useEffect(() => {
    if (!hitMarker) return;
    const t = window.setTimeout(() => setHitMarker(null), 580);
    return () => window.clearTimeout(t);
  }, [hitMarker]);

  useEffect(() => {
    if (!killBanner) return;
    const t = window.setTimeout(() => setKillBanner(null), 1900);
    return () => window.clearTimeout(t);
  }, [killBanner]);

  useEffect(() => {
    if (!damageFlash) return;
    const t = window.setTimeout(() => setDamageFlash(false), 260);
    return () => window.clearTimeout(t);
  }, [damageFlash]);

  useEffect(() => {
    if (!firingBloom) return;
    const t = window.setTimeout(() => setFiringBloom(false), 95);
    return () => window.clearTimeout(t);
  }, [firingBloom]);

  const me = snapshot?.players.find((p) => p.id === myId) ?? null;
  const activeWeaponSpec = me ? BR_WEAPONS[me.weapon] : BR_WEAPONS.scar;
  const activeTypeInfo = getBrWeaponTypeLabel(activeWeaponSpec.category);
  const isScopedSniper = adsActive && Boolean(activeWeaponSpec.zoomFov);
  const mySquad = snapshot
    ? snapshot.players.filter((p) => me && p.teamId === me.teamId)
    : [];
  const inStorm =
    me &&
    snapshot &&
    Math.hypot(me.x - snapshot.zone.currentX, me.z - snapshot.zone.currentZ) >
      snapshot.zone.currentRadius;
  const isVictory =
    snapshot?.status === 'ended' && me && snapshot.winnerTeamId === me.teamId;

  return (
    <div className="relative w-full h-[calc(100vh-110px)] min-h-[600px] rounded-2xl overflow-hidden bg-[#0D1620] border border-[#233142] select-none">
      {/* Isolated WebGL Canvas Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-crosshair" />

      {/* Optical AWM Scope Overlay */}
      {isScopedSniper && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle 220px at center, transparent 98%, rgba(0,0,0,0.92) 100%)',
            }}
          />
          <div className="relative w-[420px] h-[420px] rounded-full border-2 border-cyan-300/75 flex items-center justify-center">
            <div className="absolute w-full h-px bg-cyan-300/70" />
            <div className="absolute h-full w-px bg-cyan-300/70" />
            <div className="w-2 h-2 rounded-full bg-red-500" />
          </div>
        </div>
      )}

      {/* Electric Safe Zone Storm Edge Warning */}
      {inStorm && me?.alive && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ boxShadow: 'inset 0 0 90px rgba(6,182,212,0.58)' }}
        />
      )}

      {/* Damage Hit Red Edge Vignette */}
      {damageFlash && me?.alive && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{ boxShadow: 'inset 0 0 110px rgba(239,68,68,0.68)' }}
        />
      )}

      {/* Kill-Streak Celebration Banner */}
      {killBanner && (
        <div
          key={killBanner.key}
          className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-20 px-6 py-2.5 rounded-2xl bg-[#0B121B]/94 border-2 text-center shadow-2xl"
          style={{ borderColor: killBanner.color }}
        >
          <div
            className="text-lg font-extrabold tracking-widest uppercase"
            style={{ color: killBanner.color }}
          >
            {killBanner.title}
          </div>
          <div className="text-[11px] font-code font-bold text-slate-200 mt-0.5">
            {killBanner.subtitle}
          </div>
        </div>
      )}

      {/* Dynamic Center Crosshair & Hit Confirm Marker */}
      {!isScopedSniper && snapshot?.status !== 'lobby' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div
            className="relative transition-transform duration-75"
            style={{
              width: firingBloom ? 38 : adsActive ? 22 : 28,
              height: firingBloom ? 38 : adsActive ? 22 : 28,
            }}
          >
            <span
              className="absolute left-1/2 top-0 -translate-x-1/2 w-0.5 h-2 rounded-full"
              style={{
                backgroundColor: hitMarker?.eliminated
                  ? '#EF4444'
                  : hitMarker?.headshot
                    ? '#FACC15'
                    : '#FFFFFF',
              }}
            />
            <span
              className="absolute left-1/2 bottom-0 -translate-x-1/2 w-0.5 h-2 rounded-full"
              style={{
                backgroundColor: hitMarker?.eliminated
                  ? '#EF4444'
                  : hitMarker?.headshot
                    ? '#FACC15'
                    : '#FFFFFF',
              }}
            />
            <span
              className="absolute top-1/2 left-0 -translate-y-1/2 h-0.5 w-2 rounded-full"
              style={{
                backgroundColor: hitMarker?.eliminated
                  ? '#EF4444'
                  : hitMarker?.headshot
                    ? '#FACC15'
                    : '#FFFFFF',
              }}
            />
            <span
              className="absolute top-1/2 right-0 -translate-y-1/2 h-0.5 w-2 rounded-full"
              style={{
                backgroundColor: hitMarker?.eliminated
                  ? '#EF4444'
                  : hitMarker?.headshot
                    ? '#FACC15'
                    : '#FFFFFF',
              }}
            />
            <span
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: activeWeaponSpec.color }}
            />
          </div>
          {hitMarker && (
            <div
              className={`absolute -top-10 font-code font-bold text-sm tabular-nums ${
                hitMarker.eliminated
                  ? 'text-red-400'
                  : hitMarker.headshot
                    ? 'text-amber-300'
                    : 'text-white'
              }`}
              style={{ transform: 'translateY(calc(50vh - 78px))' }}
            >
              {hitMarker.eliminated
                ? `ELIMINATED · -${hitMarker.damage}`
                : hitMarker.headshot
                  ? `HEADSHOT -${hitMarker.damage}`
                  : `-${hitMarker.damage}`}
            </div>
          )}
        </div>
      )}

      {/* Top HUD Bar */}
      <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-3 pointer-events-none">
        {/* Left: Match Stats + Kill Feed */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl bg-[#0B121B]/90 border border-white/15 text-xs text-white font-code tabular-nums">
            <span>
              ALIVE <strong className="text-emerald-400">{snapshot?.aliveCount ?? 0}</strong>
            </span>
            <span className="opacity-40">·</span>
            <span>
              SQUADS <strong className="text-sky-400">{snapshot?.aliveTeams ?? 0}</strong>
            </span>
            <span className="opacity-40">·</span>
            <span>
              KILLS <strong className="text-amber-400">{me?.kills ?? 0}</strong>
            </span>
            <span className="opacity-40">·</span>
            <span>
              ONLINE <strong className="text-cyan-300">{snapshot?.onlineHumans ?? 1}</strong>
            </span>
          </div>

          {snapshot && snapshot.killFeed.length > 0 && (
            <div className="flex flex-col gap-1 max-w-[310px]">
              {snapshot.killFeed.slice(-4).map((kf) => (
                <div
                  key={kf.id}
                  className="px-2.5 py-1 rounded-lg bg-[#0B121B]/82 border border-white/10 text-[11px] flex items-center gap-1.5 text-slate-200 truncate"
                >
                  <span style={{ color: kf.killerTeamColor }} className="font-bold">
                    {kf.killerName}
                  </span>
                  <span className="text-slate-400">
                    {kf.headshot ? 'HS' : '»'} {kf.weapon}
                  </span>
                  <span style={{ color: kf.victimTeamColor }} className="font-bold">
                    {kf.victimName}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Center: Zone Timer + Room Code */}
        <div className="flex flex-col items-center gap-1.5 pointer-events-auto">
          {snapshot && (
            <div
              className={`px-3.5 py-1.5 rounded-xl border text-xs font-code font-bold tabular-nums ${
                snapshot.zone.shrinking
                  ? 'bg-cyan-950/92 border-cyan-400/70 text-cyan-200'
                  : 'bg-[#0B121B]/90 border-white/15 text-slate-100'
              }`}
            >
              {snapshot.status === 'lobby'
                ? `STAGING · DROP IN ${snapshot.countdownSec}s`
                : snapshot.status === 'dropping'
                  ? 'PARACHUTE DROP · STEER WITH WASD'
                  : snapshot.zone.shrinking
                    ? `SAFE ZONE SHRINKING · ${snapshot.zone.timeRemainingSec}s`
                    : `ZONE ${snapshot.zone.phase + 1} IN ${snapshot.zone.timeRemainingSec}s`}
            </div>
          )}
          <div className="flex items-center gap-1.5">
            {activeRoomCode && (
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B121B]/88 border border-white/15 text-[11px] font-code text-slate-200 hover:border-amber-400 cursor-pointer"
              >
                <Copy className="w-3 h-3 text-amber-400" />
                <span>{copiedCode ? 'COPIED!' : `ROOM ${activeRoomCode}`}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className="p-1.5 rounded-lg bg-[#0B121B]/88 border border-white/15 text-slate-200 hover:text-white cursor-pointer"
              title="Toggle audio"
            >
              {soundOn ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-950/90 border border-red-500/40 text-[11px] font-semibold text-red-200 hover:bg-red-900 cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Lobby</span>
            </button>
          </div>
        </div>

        {/* Right: Minimap + Squad Roster */}
        <div className="flex flex-col items-end gap-2">
          <div className="rounded-xl overflow-hidden border-2 border-white/25 bg-[#0B121B] shadow-lg">
            <canvas ref={minimapRef} width={156} height={156} className="block" />
          </div>
          {mySquad.length > 0 && (
            <div className="w-[156px] space-y-1 bg-[#0B121B]/86 border border-white/15 rounded-xl p-2">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Users className="w-3 h-3 text-emerald-400" />
                <span>{BR_SQUAD_NAMES[(me?.teamId ?? 0) % BR_SQUAD_NAMES.length]} Squad</span>
              </div>
              {mySquad.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-1 text-[11px]">
                  <span className={`truncate ${s.alive ? 'text-white' : 'text-slate-500 line-through'}`}>
                    {s.name}
                    {s.isBot ? '' : ' *'}
                  </span>
                  <span className="font-code text-[10px] text-emerald-400 tabular-nums">
                    {s.alive ? `${s.hp}` : 'OUT'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Chat / Quick Squad Callouts (Bottom-Left) */}
      <div className="absolute bottom-24 left-3 w-72 flex flex-col gap-1.5 z-10">
        {snapshot && snapshot.chat.length > 0 && (
          <div className="space-y-1 max-h-28 overflow-hidden pointer-events-none">
            {snapshot.chat.slice(-4).map((c) => (
              <div
                key={c.id}
                className="px-2.5 py-1 rounded-lg bg-[#0B121B]/80 border border-white/10 text-[11px] text-slate-100 leading-snug"
              >
                <span style={{ color: c.teamColor }} className="font-bold me-1">
                  {c.senderName}:
                </span>
                <span>{c.text}</span>
              </div>
            ))}
          </div>
        )}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => handleSendChat('Enemy ahead!', true, localRef.current.x, localRef.current.z)}
            className="px-2 py-1 rounded bg-[#0B121B]/88 border border-white/15 text-[10px] font-semibold text-amber-300 hover:border-amber-400 cursor-pointer"
          >
            Enemy Ahead
          </button>
          <button
            type="button"
            onClick={() => handleSendChat('Need backup!')}
            className="px-2 py-1 rounded bg-[#0B121B]/88 border border-white/15 text-[10px] font-semibold text-sky-300 hover:border-sky-400 cursor-pointer"
          >
            Backup
          </button>
          <button
            type="button"
            onClick={() => setChatOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0B121B]/88 border border-white/15 text-[10px] font-semibold text-slate-200 hover:text-white cursor-pointer"
          >
            <MessageSquare className="w-3 h-3" />
            <span>Chat</span>
          </button>
        </div>
        {chatOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendChat(chatDraft);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              autoFocus
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Message room..."
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#0B121B] border border-white/25 text-xs text-white focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="p-1.5 rounded-lg bg-amber-500 text-black hover:bg-amber-400 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
      </div>

      {/* Bottom Equipped Weapon Showcase, Starter Arsenal & Health Dock */}
      {me && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(980px,97vw)] flex flex-col gap-1.5 z-10">
          {/* Equipped Weapon Showcase Card + Health/Armor + Tacticals */}
          <div className="flex flex-wrap items-center gap-3 px-4 py-2 rounded-xl bg-[#0B121B]/94 border border-white/15">
            {/* Active Weapon Silhouette + Full Type Badge */}
            <div className="flex items-center gap-3 pe-3 border-e border-white/15 min-w-[230px]">
              <div className="flex items-center justify-center w-16 h-9 rounded-lg bg-[#141F2D] border border-white/10 shrink-0 px-1.5">
                <BrWeaponIcon
                  weaponId={activeWeaponSpec.id}
                  color={activeWeaponSpec.color}
                  className="w-14 h-6"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-extrabold text-white truncate">
                    {activeWeaponSpec.name}
                  </span>
                  <span
                    className="text-[9px] font-code font-bold uppercase px-1.5 py-0.5 rounded text-white shrink-0"
                    style={{ backgroundColor: activeTypeInfo.badgeColor }}
                  >
                    {activeTypeInfo.full}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] font-code tabular-nums mt-0.5">
                  <span className="text-amber-300 font-bold">
                    {me.reloading ? 'RELOADING...' : `${me.ammo}/${me.magSize}`}
                  </span>
                  <span className="text-slate-400">
                    DMG {activeWeaponSpec.damage} · HS ×{activeWeaponSpec.headshotMult}
                  </span>
                </div>
              </div>
            </div>

            {/* Health & Armor Bars */}
            <div className="flex items-center gap-2 flex-1 min-w-[120px]">
              <Heart className="w-4 h-4 text-emerald-400 shrink-0" />
              <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all ${me.hp < 35 ? 'bg-red-500' : 'bg-emerald-400'}`}
                  style={{ width: `${(me.hp / me.maxHp) * 100}%` }}
                />
              </div>
              <span className="text-xs font-code font-bold text-white tabular-nums w-8">
                {me.hp}
              </span>
            </div>
            <div className="flex items-center gap-2 w-28">
              <Shield className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="flex-1 h-2.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all"
                  style={{ width: `${(me.armor / me.maxArmor) * 100}%` }}
                />
              </div>
              <span className="text-xs font-code font-bold text-sky-300 tabular-nums w-7">
                {me.armor}
              </span>
            </div>

            {/* Tactical Utility Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => sendWs({ type: 'place_gloo' })}
                className="px-2 py-1 rounded-lg bg-sky-950/90 border border-sky-400/50 text-[10px] font-code font-bold text-sky-200 hover:border-sky-300 cursor-pointer"
              >
                [E] GLOO ×{me.glooWalls}
              </button>
              <button
                type="button"
                onClick={() => sendWs({ type: 'use_medkit' })}
                className="px-2 py-1 rounded-lg bg-emerald-950/90 border border-emerald-400/50 text-[10px] font-code font-bold text-emerald-200 hover:border-emerald-300 cursor-pointer"
              >
                [H] MED ×{me.medkits}
              </button>
              <button
                type="button"
                onClick={() => {
                  const dir = new THREE.Vector3(0, 0, -1).applyEuler(
                    new THREE.Euler(localRef.current.pitch, localRef.current.yaw, 0, 'YXZ')
                  );
                  sendWs({ type: 'throw_grenade', dirX: dir.x, dirY: dir.y + 0.18, dirZ: dir.z });
                }}
                className="px-2 py-1 rounded-lg bg-orange-950/90 border border-orange-400/50 text-[10px] font-code font-bold text-orange-200 hover:border-orange-300 cursor-pointer"
              >
                [G] FRAG ×{me.grenades}
              </button>
            </div>
          </div>

          {/* Full 9-Slot Starter Arsenal Selector with Weapon Silhouettes & Type Badges */}
          <div className="grid grid-cols-9 gap-1.5">
            {(me.arsenal && me.arsenal.length > 0 ? me.arsenal : BR_STARTER_ARSENAL).map(
              (wid, idx) => {
                const spec = BR_WEAPONS[wid];
                const typeInfo = getBrWeaponTypeLabel(spec.category);
                const isActive = me.weapon === wid;
                const magLeft = me.ammoByWeapon?.[wid] ?? spec.magSize;
                return (
                  <button
                    key={wid}
                    type="button"
                    onClick={() => {
                      localRef.current.weapon = wid;
                      localRef.current.nextLocalFireAt = 0;
                      sendWs({ type: 'switch_slot', weapon: wid });
                    }}
                    className={`px-2 py-1.5 rounded-lg border text-start transition-colors cursor-pointer min-w-0 flex flex-col gap-0.5 ${
                      isActive
                        ? 'bg-[#1B2B40]/98 border-amber-400 text-white'
                        : 'bg-[#0B121B]/92 border-white/15 text-slate-300 hover:border-white/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[9px] font-code leading-none">
                      <span className={isActive ? 'text-amber-400 font-bold' : 'text-slate-400'}>
                        [{idx + 1}]
                      </span>
                      <span
                        className="font-bold px-1 py-px rounded text-[8px] text-white"
                        style={{ backgroundColor: typeInfo.badgeColor }}
                      >
                        {typeInfo.short}
                      </span>
                    </div>
                    <div className="flex items-center justify-center py-0.5">
                      <BrWeaponIcon
                        weaponId={wid}
                        color={isActive ? spec.color : '#CBD5E1'}
                        className="w-full h-4"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-1 leading-none">
                      <span className="text-[10px] font-bold truncate">
                        {spec.name.split(' ')[0]}
                      </span>
                      <span className="text-[9px] font-code tabular-nums text-slate-400 shrink-0">
                        {magLeft}
                      </span>
                    </div>
                  </button>
                );
              }
            )}
          </div>
        </div>
      )}

      {/* Subtle Aim Hint when unlocked */}
      {!pointerLocked && snapshot?.status === 'active' && me?.alive && (
        <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 px-3 py-1 rounded-lg bg-[#0B121B]/80 border border-white/15 text-[11px] text-slate-200">
          Click to lock aim · [1–9] or Scroll to switch all 9 weapons · RMB ADS/Scope · E Gloo Wall
        </div>
      )}

      {/* Pre-Match Staging Lobby Overlay */}
      {snapshot?.status === 'lobby' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/55 p-4">
          <div className="bg-[#0F1722] border border-white/20 rounded-2xl max-w-md w-full p-6 text-center space-y-4 shadow-2xl">
            <div className="text-xs font-code uppercase tracking-widest text-amber-400">
              Online Staging Room · {activeRoomCode}
            </div>
            <h2 className="text-2xl font-extrabold text-white">
              {snapshot.onlineHumans} Online {snapshot.onlineHumans === 1 ? 'Player' : 'Players'} Ready
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Share room code <strong className="text-amber-300 font-code">{activeRoomCode}</strong>{' '}
              with friends so they drop into the same squad! Empty fighter slots fill automatically
              with smart tactical bots for full {mode === 'squad' ? '40-player' : '32-player'} action.
            </p>
            <div className="text-sm font-code font-bold text-emerald-400 tabular-nums">
              Auto-drop in {snapshot.countdownSec}s
            </div>
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-xl border border-white/20 text-xs font-semibold text-slate-200 hover:text-white cursor-pointer"
              >
                Leave
              </button>
              <button
                type="button"
                onClick={() => sendWs({ type: 'start_match' })}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-extrabold cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
                <span>Drop Now!</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Eliminated / Victory Overlay */}
      {(snapshot?.status === 'ended' || (me && !me.alive)) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/72 p-4">
          <div className="bg-[#0F1722] border border-amber-400/40 rounded-2xl max-w-md w-full p-7 text-center space-y-4 shadow-2xl">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 mx-auto">
              <Trophy className="w-7 h-7 text-amber-400" />
            </div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">
              {isVictory ? 'BOOYAH!' : snapshot?.status === 'ended' ? 'MATCH COMPLETE' : 'ELIMINATED'}
            </h2>
            <p className="text-xs text-slate-300">
              {snapshot?.status === 'ended' && snapshot.winnerNames.length > 0
                ? `Winning Squad: ${snapshot.winnerNames.join(', ')}`
                : `Remaining Fighters: ${snapshot?.aliveCount ?? 0} across ${snapshot?.aliveTeams ?? 0} squads`}
            </p>
            <div className="grid grid-cols-3 gap-3 py-3 border-y border-white/10 font-code tabular-nums">
              <div>
                <div className="text-[10px] text-slate-400">KILLS</div>
                <div className="text-xl font-bold text-amber-400">{me?.kills ?? 0}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">DAMAGE</div>
                <div className="text-xl font-bold text-white">{me?.damage ?? 0}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">ALIVE</div>
                <div className="text-xl font-bold text-emerald-400">{snapshot?.aliveCount ?? 0}</div>
              </div>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={onExit}
                className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-extrabold cursor-pointer"
              >
                Return to Lobby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Connection Banner if reconnecting/offline */}
      {connStatus !== 'connected' && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/80">
          <div className="bg-[#111925] border border-white/20 rounded-xl px-6 py-4 text-sm text-white font-semibold">
            {connStatus === 'connecting'
              ? 'Connecting to live multiplayer island server...'
              : 'Disconnected from match server. Return to lobby to rejoin.'}
            {connStatus === 'disconnected' && (
              <button
                type="button"
                onClick={onExit}
                className="ms-4 px-3 py-1 rounded bg-amber-500 text-black text-xs font-bold cursor-pointer"
              >
                Lobby
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
