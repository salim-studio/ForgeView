import * as THREE from 'three';
import {
  CameraEntity,
  CharacterEntity,
  LightEntity,
  MaterialAsset,
  PropEntity,
} from '../types/forge';
import { ArenaItem, SkyPreset } from '../types/arena';
import { buildEntityHandle, createThreeMaterial } from './entityFactory';

export const SKY_PRESETS: Record<
  SkyPreset,
  {
    label: string;
    top: string;
    mid: string;
    horizon: string;
    fogDefault: string;
    sunColor: string;
    sunInt: number;
    hemiInt: number;
  }
> = {
  daylight: {
    label: 'Daylight Blue',
    top: '#2C72C8',
    mid: '#76B2EC',
    horizon: '#DCE9F7',
    fogDefault: '#D4BEA0',
    sunColor: '#FFF5E0',
    sunInt: 2.5,
    hemiInt: 0.9,
  },
  crimson: {
    label: 'Crimson Storm',
    top: '#520B0F',
    mid: '#B6221C',
    horizon: '#EA793C',
    fogDefault: '#B3392A',
    sunColor: '#FF9B6B',
    sunInt: 1.9,
    hemiInt: 0.72,
  },
  dystopian: {
    label: 'Purple Dystopia',
    top: '#200836',
    mid: '#5D1E8C',
    horizon: '#B04BD4',
    fogDefault: '#6E27A6',
    sunColor: '#E0A8FF',
    sunInt: 1.5,
    hemiInt: 0.65,
  },
  night: {
    label: 'Night Floodlights',
    top: '#060A14',
    mid: '#121D36',
    horizon: '#243559',
    fogDefault: '#18243D',
    sunColor: '#9CC2FF',
    sunInt: 0.75,
    hemiInt: 0.42,
  },
};

export const ARENA_RADIUS = 26;

export function createSkyTexture(preset: SkyPreset): THREE.CanvasTexture {
  const s = SKY_PRESETS[preset];
  const cvs = document.createElement('canvas');
  cvs.width = 512;
  cvs.height = 256;
  const ctx = cvs.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, cvs.height);
  grad.addColorStop(0.0, s.top);
  grad.addColorStop(0.42, s.mid);
  grad.addColorStop(0.68, s.horizon);
  grad.addColorStop(1.0, s.horizon);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, cvs.width, cvs.height);

  const cloudAlpha = preset === 'daylight' ? 0.22 : preset === 'night' ? 0.1 : 0.28;
  const cloudColor =
    preset === 'crimson'
      ? '255,140,80'
      : preset === 'dystopian'
        ? '210,120,255'
        : '255,255,255';
  for (let i = 0; i < 48; i++) {
    const cx = Math.random() * cvs.width;
    const cy = 28 + Math.random() * 115;
    const rx = 28 + Math.random() * 75;
    const ry = 10 + Math.random() * 24;
    const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
    rg.addColorStop(0, `rgba(${cloudColor},${cloudAlpha})`);
    rg.addColorStop(1, `rgba(${cloudColor},0)`);
    ctx.save();
    ctx.scale(1, ry / rx);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(cx, cy * (rx / ry), rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(cvs);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSandTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  const cvs = document.createElement('canvas');
  cvs.width = 512;
  cvs.height = 512;
  const ctx = cvs.getContext('2d')!;
  ctx.fillStyle = '#C9965B';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 8) {
    const shade = 185 + Math.floor(Math.sin(y * 0.15) * 10);
    ctx.fillStyle = `rgba(${shade}, ${Math.floor(shade * 0.72)}, ${Math.floor(shade * 0.4)}, 0.18)`;
    ctx.fillRect(0, y, 512, 4);
  }
  for (let i = 0; i < 7000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const a = Math.random() * 0.12;
    ctx.fillStyle = i % 2 === 0 ? `rgba(110,70,30,${a})` : `rgba(255,232,190,${a})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHexShieldTexture(): THREE.CanvasTexture {
  const cvs = document.createElement('canvas');
  cvs.width = 256;
  cvs.height = 256;
  const ctx = cvs.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = 2.5;
  const r = 24;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let row = -1; row < 10; row++) {
    for (let col = -1; col < 10; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 ? dy / 2 : 0);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(cvs);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface ArenaBotRig {
  group: THREE.Group;
  baseY: number;
  phase: number;
  visor: THREE.MeshBasicMaterial;
  lArm: THREE.Mesh;
  rArm: THREE.Mesh;
}

export interface ArenaCarRig {
  frontWheels: THREE.Object3D[];
  allWheels: THREE.Object3D[];
  turretPivot: THREE.Group;
  muzzleFlash: THREE.Mesh;
  chassisTilt: THREE.Group;
}

export interface ArenaItemHandle {
  id: string;
  kind: ArenaItem['kind'];
  root: THREE.Group;
  primaryMeshes: THREE.Mesh[];
  carRig?: ArenaCarRig;
  gateDoor?: THREE.Mesh;
  crowdBots?: ArenaBotRig[];
  shieldMat?: THREE.MeshBasicMaterial;
  lightObj?: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight;
  helperMesh?: THREE.Object3D;
  dispose: () => void;
}

export function applyArenaTransform(obj: THREE.Object3D, item: ArenaItem): void {
  obj.position.set(...item.transform.position);
  obj.rotation.set(
    THREE.MathUtils.degToRad(item.transform.rotation[0]),
    THREE.MathUtils.degToRad(item.transform.rotation[1]),
    THREE.MathUtils.degToRad(item.transform.rotation[2])
  );
  obj.scale.set(...item.transform.scale);
}

export function tagEntityIdRecursive(root: THREE.Object3D, id: string): void {
  root.userData.arenaItemId = id;
  root.traverse((child) => {
    child.userData.arenaItemId = id;
  });
}

function buildMuscleCarGroup(
  bodyMat: THREE.Material,
  accentColor: string
): { group: THREE.Group; primaryMeshes: THREE.Mesh[]; carRig: ArenaCarRig } {
  const group = new THREE.Group();
  const chassisTilt = new THREE.Group();
  group.add(chassisTilt);

  const primaryMeshes: THREE.Mesh[] = [];
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#1A1F29',
    roughness: 0.55,
    metalness: 0.72,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.12,
    metalness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#1F242D', roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#CBD5E1',
    roughness: 0.35,
    metalness: 0.85,
  });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.72, 4.75), bodyMat);
  lower.position.y = 0.78;
  lower.castShadow = true;
  lower.receiveShadow = true;
  chassisTilt.add(lower);
  primaryMeshes.push(lower);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 1.55), trimMat);
  hood.position.set(0, 1.18, 1.15);
  chassisTilt.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.62, 2.05), bodyMat);
  cabin.position.set(0, 1.42, -0.25);
  cabin.castShadow = true;
  chassisTilt.add(cabin);
  primaryMeshes.push(cabin);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 0.1), glassMat);
  windshield.position.set(0, 1.42, 0.76);
  windshield.rotation.x = -0.3;
  chassisTilt.add(windshield);

  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 0.12), trimMat);
  rearWin.position.set(0, 1.42, -1.26);
  rearWin.rotation.x = 0.32;
  chassisTilt.add(rearWin);

  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.42, 0.35), trimMat);
  bumper.position.set(0, 0.68, 2.52);
  chassisTilt.add(bumper);
  for (let i = -3; i <= 3; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 6), rimMat);
    spike.rotation.x = Math.PI / 2;
    spike.position.set(i * 0.31, 0.66, 2.86);
    chassisTilt.add(spike);
  }

  const headMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    emissive: '#FFFBEB',
    emissiveIntensity: 2.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 1.9,
  });
  for (const sx of [-0.72, 0.72]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), headMat);
    hl.position.set(sx, 0.86, 2.39);
    chassisTilt.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.08), tailMat);
    tl.position.set(sx, 0.86, -2.39);
    chassisTilt.add(tl);
  }

  const turretPivot = new THREE.Group();
  turretPivot.position.set(0, 1.76, -0.2);
  chassisTilt.add(turretPivot);

  const turretRing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.18, 16), trimMat);
  turretRing.position.y = 0.09;
  turretPivot.add(turretRing);

  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.62), bodyMat);
  gunBody.position.set(0, 0.32, 0.05);
  turretPivot.add(gunBody);
  primaryMeshes.push(gunBody);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.25, 10), rimMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.32, 0.88);
  turretPivot.add(barrel);

  const muzzleFlash = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 10, 10),
    new THREE.MeshBasicMaterial({ color: '#FDE047' })
  );
  muzzleFlash.position.set(0, 0.32, 1.56);
  muzzleFlash.visible = false;
  turretPivot.add(muzzleFlash);

  const frontWheels: THREE.Object3D[] = [];
  const allWheels: THREE.Object3D[] = [];
  const wheelPositions: [number, number, boolean][] = [
    [-1.12, 1.48, true],
    [1.12, 1.48, true],
    [-1.12, -1.42, false],
    [1.12, -1.42, false],
  ];
  for (const [wx, wz, isFront] of wheelPositions) {
    const steerGroup = new THREE.Group();
    steerGroup.position.set(wx, 0.46, wz);
    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.36, 18), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    spinGroup.add(tire);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.38, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);
    steerGroup.add(spinGroup);
    group.add(steerGroup);
    allWheels.push(spinGroup);
    if (isFront) frontWheels.push(steerGroup);
  }

  return {
    group,
    primaryMeshes,
    carRig: { frontWheels, allWheels, turretPivot, muzzleFlash, chassisTilt },
  };
}

export function createDefaultArenaItems(): ArenaItem[] {
  return [
    {
      id: 'arena-colosseum',
      name: 'Colosseum Stands',
      kind: 'colosseum',
      visible: true,
      accentColor: '#DEC592',
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-gate',
      name: 'Triumphal Entry Gate',
      kind: 'gate',
      visible: true,
      accentColor: '#DEC592',
      gateOpen: false,
      transform: { position: [0, 0, ARENA_RADIUS], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-statue',
      name: 'Skeleton Emperor Statue',
      kind: 'statue',
      visible: true,
      accentColor: '#C8B296',
      transform: { position: [-7.5, 2.2, 16.5], rotation: [0, 155, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-player-car',
      name: 'Player Muscle Car',
      kind: 'car',
      visible: true,
      isPlayer: true,
      hasTurret: true,
      accentColor: '#EF4444',
      transform: { position: [0, 0, -4], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-rival-car',
      name: 'AI Rival Derby Car',
      kind: 'rival_car',
      visible: true,
      aiActive: true,
      hasTurret: false,
      accentColor: '#F59E0B',
      transform: { position: [10, 0, 6], rotation: [0, -110, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-drone',
      name: 'Hovering Arena Drone',
      kind: 'drone',
      visible: true,
      aiActive: true,
      accentColor: '#38BDF8',
      transform: { position: [0, 6.2, 11], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-banners',
      name: 'Imperial Banners',
      kind: 'banners',
      visible: true,
      accentColor: '#9B1C24',
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-crowd',
      name: 'Robot Audience (120)',
      kind: 'crowd',
      visible: true,
      crowdMood: 'cheering',
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-shield',
      name: 'Hexagon Energy Shield',
      kind: 'hex_shield',
      visible: false,
      accentColor: '#38BDF8',
      shieldOpacity: 0.38,
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-tower-1',
      name: 'Floodlight Tower NW',
      kind: 'floodlight',
      visible: true,
      transform: { position: [-23, 0, -23], rotation: [0, 45, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-tower-2',
      name: 'Floodlight Tower NE',
      kind: 'floodlight',
      visible: true,
      transform: { position: [23, 0, -23], rotation: [0, -45, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-tower-3',
      name: 'Floodlight Tower SW',
      kind: 'floodlight',
      visible: true,
      transform: { position: [-23, 0, 23], rotation: [0, 135, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-tower-4',
      name: 'Floodlight Tower SE',
      kind: 'floodlight',
      visible: true,
      transform: { position: [23, 0, 23], rotation: [0, -135, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-key-light',
      name: 'Arena Sun Key',
      kind: 'light',
      visible: true,
      lightKind: 'directional',
      lightColor: '#FFF5E0',
      lightIntensity: 2.5,
      lightDistance: 60,
      lightEnabled: true,
      castShadow: true,
      transform: { position: [26, 36, 18], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-main-cam',
      name: 'Arena Chase Camera',
      kind: 'camera',
      visible: true,
      cameraMode: 'follow',
      fov: 52,
      transform: { position: [0, 7.2, -13], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
    {
      id: 'arena-overview-cam',
      name: 'Colosseum Overview Cam',
      kind: 'camera',
      visible: true,
      cameraMode: 'overview',
      fov: 48,
      transform: { position: [0, 24, -36], rotation: [0, 0, 0], scale: [1, 1, 1] },
    },
  ];
}

export function buildArenaItemHandle(
  item: ArenaItem,
  materialsMap: Map<string, THREE.MeshPhysicalMaterial>,
  projectMaterials: MaterialAsset[],
  hexTex: THREE.CanvasTexture
): ArenaItemHandle {
  const pickMaterial = (fallbackHex: string, roughness = 0.72, metalness = 0.15) => {
    if (item.materialId && materialsMap.has(item.materialId)) {
      return materialsMap.get(item.materialId)!;
    }
    const foundAsset = item.materialId
      ? projectMaterials.find((m) => m.id === item.materialId)
      : null;
    if (foundAsset) {
      const m = createThreeMaterial(foundAsset);
      materialsMap.set(foundAsset.id, m);
      return m;
    }
    return new THREE.MeshStandardMaterial({
      color: fallbackHex,
      roughness,
      metalness,
    });
  };

  let root = new THREE.Group();
  let primaryMeshes: THREE.Mesh[] = [];
  let carRig: ArenaCarRig | undefined;
  let gateDoor: THREE.Mesh | undefined;
  let crowdBots: ArenaBotRig[] | undefined;
  let shieldMat: THREE.MeshBasicMaterial | undefined;
  let lightObj: THREE.DirectionalLight | THREE.PointLight | THREE.SpotLight | undefined;
  let helperMesh: THREE.Object3D | undefined;
  const ownedDisposables: (() => void)[] = [];

  if (item.kind === 'colosseum') {
    const stoneMat = pickMaterial(item.accentColor || '#DEC592', 0.82, 0.05);
    const stoneDarkMat = new THREE.MeshStandardMaterial({ color: '#C5A770', roughness: 0.88 });
    const voidMat = new THREE.MeshStandardMaterial({ color: '#1B1918', roughness: 0.95 });
    const SEGMENTS = 24;
    for (let i = 1; i < SEGMENTS; i++) {
      const ang = (i / SEGMENTS) * Math.PI * 2;
      const seg = new THREE.Group();
      seg.rotation.y = ang;
      root.add(seg);

      const parapet = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.2, 1.3), stoneMat);
      parapet.position.set(0, 1.1, ARENA_RADIUS);
      parapet.receiveShadow = true;
      parapet.castShadow = true;
      seg.add(parapet);
      primaryMeshes.push(parapet);

      const archVoid = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.55, 0.25), voidMat);
      archVoid.position.set(0, 0.78, ARENA_RADIUS - 0.6);
      seg.add(archVoid);

      for (let t = 0; t < 5; t++) {
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(8.4, 0.75, 1.7),
          t % 2 === 0 ? stoneDarkMat : stoneMat
        );
        tier.position.set(0, 2.35 + t * 0.78, ARENA_RADIUS + 1.4 + t * 1.45);
        tier.receiveShadow = true;
        seg.add(tier);
        if (t % 2 !== 0) primaryMeshes.push(tier);
      }

      const upperBack = new THREE.Mesh(new THREE.BoxGeometry(9.6, 6.2, 0.8), voidMat);
      upperBack.position.set(0, 9.2, ARENA_RADIUS + 8.6);
      seg.add(upperBack);

      const cornice = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.1, 1.5), stoneMat);
      cornice.position.set(0, 12.6, ARENA_RADIUS + 8.0);
      seg.add(cornice);
      primaryMeshes.push(cornice);

      for (const px of [-3.6, 0, 3.6]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.0, 10), stoneMat);
        col.position.set(px, 9.1, ARENA_RADIUS + 7.5);
        col.castShadow = true;
        seg.add(col);
        primaryMeshes.push(col);
      }
    }
  } else if (item.kind === 'banners') {
    const bannerMat = pickMaterial(item.accentColor || '#9B1C24', 0.72, 0.08);
    bannerMat.side = THREE.DoubleSide;
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#D4A037',
      roughness: 0.36,
      metalness: 0.75,
    });
    const SEGMENTS = 24;
    for (let i = 1; i < SEGMENTS; i++) {
      const ang = (i / SEGMENTS) * Math.PI * 2;
      const bWrap = new THREE.Group();
      bWrap.rotation.y = ang;
      const smallBanner = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.85), bannerMat);
      smallBanner.position.set(2.15, 1.55, ARENA_RADIUS - 0.72);
      bWrap.add(smallBanner);
      primaryMeshes.push(smallBanner);
      if (i % 3 === 1) {
        const bigBanner = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.7), bannerMat);
        bigBanner.position.set(0, 11.4, ARENA_RADIUS + 6.9);
        bWrap.add(bigBanner);
        primaryMeshes.push(bigBanner);
        const crest = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 0.08), goldMat);
        crest.position.set(0, 11.4, ARENA_RADIUS + 6.84);
        bWrap.add(crest);
      }
      root.add(bWrap);
    }
  } else if (item.kind === 'gate') {
    const stoneMat = pickMaterial(item.accentColor || '#DEC592', 0.82, 0.05);
    for (const px of [-3.6, 3.6]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 7.6, 2.8), stoneMat);
      pier.position.set(px, 3.8, 0);
      pier.castShadow = true;
      root.add(pier);
      primaryMeshes.push(pier);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(10.2, 2.4, 3.0), stoneMat);
    lintel.position.set(0, 8.6, 0);
    root.add(lintel);
    primaryMeshes.push(lintel);
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 4), stoneMat);
    pediment.rotation.y = Math.PI / 4;
    pediment.scale.set(1.05, 1, 0.35);
    pediment.position.set(0, 11.3, 0);
    root.add(pediment);
    primaryMeshes.push(pediment);

    gateDoor = new THREE.Mesh(
      new THREE.BoxGeometry(4.6, 6.2, 0.32),
      new THREE.MeshStandardMaterial({ color: '#272324', roughness: 0.7, metalness: 0.65 })
    );
    gateDoor.position.set(0, item.gateOpen ? 7.8 : 3.1, 0);
    root.add(gateDoor);
  } else if (item.kind === 'statue') {
    const statMat = pickMaterial(item.accentColor || '#C8B296', 0.75, 0.12);
    const pedMat = new THREE.MeshStandardMaterial({ color: '#C5A770', roughness: 0.88 });
    const ped = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 1.8), pedMat);
    ped.position.y = -1.1;
    root.add(ped);
    const robe = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.8, 12), statMat);
    robe.position.y = 1.4;
    root.add(robe);
    primaryMeshes.push(robe);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.25, 0.7), statMat);
    torso.position.y = 2.6;
    root.add(torso);
    primaryMeshes.push(torso);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.45, 14, 14), statMat);
    skull.position.y = 3.6;
    root.add(skull);
    primaryMeshes.push(skull);
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#FF3B30' });
    for (const ex of [-0.15, 0.15]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), eyeMat);
      eye.position.set(ex, 3.62, 0.4);
      root.add(eye);
    }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 0.28), statMat);
    arm.position.set(0.75, 3.5, 0.15);
    arm.rotation.z = -0.35;
    root.add(arm);
    primaryMeshes.push(arm);
  } else if (item.kind === 'car' || item.kind === 'rival_car') {
    const bodyMat = pickMaterial(item.kind === 'rival_car' ? '#5C2A24' : '#282C38', 0.42, 0.65);
    const built = buildMuscleCarGroup(
      bodyMat,
      item.accentColor || (item.kind === 'rival_car' ? '#F59E0B' : '#EF4444')
    );
    built.carRig.turretPivot.visible = item.hasTurret ?? item.kind === 'car';
    root = built.group;
    primaryMeshes = built.primaryMeshes;
    carRig = built.carRig;
  } else if (item.kind === 'drone') {
    const bodyMat = pickMaterial('#1E293B', 0.3, 0.8);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 1), bodyMat);
    root.add(core);
    primaryMeshes.push(core);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.08, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4, metalness: 0.75 })
    );
    ring.rotation.x = Math.PI / 2;
    root.add(ring);
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 10, 10),
      new THREE.MeshBasicMaterial({ color: item.accentColor || '#38BDF8' })
    );
    eye.position.set(0, 0, 0.56);
    root.add(eye);
  } else if (item.kind === 'floodlight') {
    const metalMat = pickMaterial('#1B1918', 0.65, 0.6);
    const floodMat = new THREE.MeshBasicMaterial({ color: '#FFFCEB' });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 16, 8), metalMat);
    pole.position.y = 8;
    root.add(pole);
    primaryMeshes.push(pole);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.4), metalMat);
    panel.position.y = 16;
    root.add(panel);
    primaryMeshes.push(panel);
    for (const lx of [-1.2, 0, 1.2]) {
      for (const ly of [15.5, 16.5]) {
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.12), floodMat);
        bulb.position.set(lx, ly, 0.24);
        root.add(bulb);
      }
    }
  } else if (item.kind === 'hex_shield') {
    shieldMat = new THREE.MeshBasicMaterial({
      map: hexTex,
      color: item.accentColor || '#38BDF8',
      transparent: true,
      opacity: item.shieldOpacity ?? 0.38,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(ARENA_RADIUS - 0.15, 36, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      shieldMat
    );
    root.add(dome);
    primaryMeshes.push(dome);
  } else if (item.kind === 'crowd') {
    const botPalette = ['#64748B', '#8C5242', '#3B5998', '#78716C', '#475569'];
    const bots: ArenaBotRig[] = [];
    const SEGMENTS = 24;
    for (let i = 0; i < 120; i++) {
      const segIdx = 1 + (i % (SEGMENTS - 1));
      const ang = (segIdx / SEGMENTS) * Math.PI * 2 + (Math.sin(i * 1.7) * 0.09);
      const tier = i % 5;
      const rad = ARENA_RADIUS + 1.45 + tier * 1.45;
      const baseY = 2.75 + tier * 0.78;
      const bg = new THREE.Group();
      bg.position.set(Math.sin(ang) * rad, baseY, Math.cos(ang) * rad);
      bg.lookAt(0, baseY, 0);

      const mat = item.materialId
        ? pickMaterial(botPalette[i % botPalette.length], 0.5, 0.55)
        : new THREE.MeshStandardMaterial({
            color: botPalette[i % botPalette.length],
            roughness: 0.5,
            metalness: 0.55,
          });
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.78, 0.42), mat);
      body.position.y = 0.58;
      bg.add(body);
      if (item.materialId) primaryMeshes.push(body);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 0.38), mat);
      head.position.y = 1.18;
      bg.add(head);
      const visor = new THREE.MeshBasicMaterial({ color: '#FDE047' });
      const eyes = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.06), visor);
      eyes.position.set(0, 1.2, 0.2);
      bg.add(eyes);

      const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), mat);
      lArm.position.set(-0.46, 0.9, 0);
      bg.add(lArm);
      const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), mat);
      rArm.position.set(0.46, 0.9, 0);
      bg.add(rArm);

      root.add(bg);
      bots.push({ group: bg, baseY, phase: (i * 0.73) % (Math.PI * 2), visor, lArm, rArm });
    }
    crowdBots = bots;
  } else if (item.kind === 'prop') {
    const fakeProp: PropEntity = {
      id: item.id,
      name: item.name,
      kind: 'prop',
      visible: item.visible,
      propKind: item.propKind || 'crate',
      materialId: item.materialId || projectMaterials[0]?.id || 'mat-concrete',
      collectible: false,
      scoreValue: 0,
      transform: item.transform,
    };
    const h = buildEntityHandle(fakeProp, materialsMap);
    root = h.root;
    primaryMeshes = h.primaryMeshes;
    ownedDisposables.push(h.dispose);
  } else if (item.kind === 'character') {
    const fakeChar: CharacterEntity = {
      id: item.id,
      name: item.name,
      kind: 'character',
      visible: item.visible,
      role: 'npc',
      archetype: item.archetype || 'robot',
      materialId: item.materialId || projectMaterials[0]?.id || 'mat-cobalt',
      accentColor: item.accentColor || '#1E293B',
      moveSpeed: 4,
      jumpForce: 6,
      patrol: false,
      patrolRadius: 0,
      transform: item.transform,
    };
    const h = buildEntityHandle(fakeChar, materialsMap);
    root = h.root;
    primaryMeshes = h.primaryMeshes;
    ownedDisposables.push(h.dispose);
  } else if (item.kind === 'light') {
    const fakeLight: LightEntity = {
      id: item.id,
      name: item.name,
      kind: 'light',
      visible: item.visible,
      lightKind: item.lightKind || 'point',
      color: item.lightColor || '#FDE68A',
      intensity: item.lightIntensity ?? 18,
      distance: item.lightDistance ?? 20,
      castShadow: item.castShadow ?? false,
      enabled: item.lightEnabled ?? true,
      transform: item.transform,
    };
    const h = buildEntityHandle(fakeLight, materialsMap);
    root = h.root;
    lightObj = h.lightObj;
    helperMesh = h.helperMesh;
    ownedDisposables.push(h.dispose);
  } else if (item.kind === 'camera') {
    const fakeCam: CameraEntity = {
      id: item.id,
      name: item.name,
      kind: 'camera',
      visible: item.visible,
      cameraMode: item.cameraMode || 'perspective',
      fov: item.fov ?? 50,
      target: [0, 1.5, 0],
      transform: item.transform,
    };
    const h = buildEntityHandle(fakeCam, materialsMap);
    root = h.root;
    helperMesh = h.helperMesh;
    ownedDisposables.push(h.dispose);
  }

  tagEntityIdRecursive(root, item.id);
  applyArenaTransform(root, item);
  root.visible = item.visible;

  return {
    id: item.id,
    kind: item.kind,
    root,
    primaryMeshes,
    carRig,
    gateDoor,
    crowdBots,
    shieldMat,
    lightObj,
    helperMesh,
    dispose: () => {
      if (ownedDisposables.length > 0) {
        ownedDisposables.forEach((fn) => fn());
      } else {
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) obj.geometry.dispose();
        });
      }
    },
  };
}
