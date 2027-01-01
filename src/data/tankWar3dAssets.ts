import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EnemyTankRole, TankBiomeId, TankStoryChapter } from '../types/tankWar3d';

export interface ObstacleCollider {
  x: number;
  z: number;
  radius: number;
  height: number;
  kind: 'rock' | 'silo' | 'arch' | 'bunker_wall';
}

export interface TankRig {
  root: THREE.Group;
  hullGroup: THREE.Group;
  turretPivot: THREE.Group;
  barrelRecoil: THREE.Group;
  muzzlePoint: THREE.Object3D;
  wheels: THREE.Mesh[];
  treadMats: THREE.MeshStandardMaterial[];
  headlights: THREE.SpotLight | null;
  armorMeshes: THREE.Mesh[];
  hitFlashTimer: number;
  recoilOffset: number;
}

export interface RadarRig {
  id: string;
  group: THREE.Group;
  dishPivot: THREE.Group;
  beaconMesh: THREE.Mesh;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  x: number;
  z: number;
}

export interface HelicopterRig {
  group: THREE.Group;
  mainRotor: THREE.Object3D;
  tailRotor: THREE.Object3D;
  centerX: number;
  centerZ: number;
  radius: number;
  speed: number;
  alt: number;
  phase: number;
}

export interface WreckSmokeSpot {
  x: number;
  y: number;
  z: number;
}

// Seeded Dynamic Terrain State so every arena generation creates unique hills, valleys, and ridges
let activeTerrainSeed = 101;
let activeArenaRadius = 560;
let activePhaseA = 0.7;
let activePhaseB = 1.9;
let activeHillRot = 0.25;

export function setActiveTerrainConfig(seed: number, arenaRadius: number): void {
  activeTerrainSeed = seed || 101;
  activeArenaRadius = Math.max(240, arenaRadius);
  activePhaseA = ((activeTerrainSeed * 1.6180339) % (Math.PI * 2));
  activePhaseB = ((activeTerrainSeed * 2.7182818) % (Math.PI * 2));
  activeHillRot = ((activeTerrainSeed % 360) * Math.PI) / 180;
}

export function groundHeightAt(biome: TankBiomeId, x: number, z: number): number {
  const r = Math.hypot(x, z);
  const rimStart = Math.max(140, activeArenaRadius - 25);
  const rimDist = Math.max(0, r - rimStart);
  const ang = Math.atan2(z, x);
  const mtnProfile =
    rimDist > 0
      ? rimDist * (0.42 + 0.18 * Math.sin(ang * 5 + activePhaseA) + 0.14 * Math.cos(ang * 9 - activePhaseB)) +
        Math.sin(x * 0.015 + activePhaseA) * Math.cos(z * 0.015 + activePhaseB) * Math.min(26, rimDist * 0.18)
      : 0;

  // Rotated coordinates give every arena seed fresh diagonal ridge lines & open valleys
  const cr = Math.cos(activeHillRot);
  const sr = Math.sin(activeHillRot);
  const rx = x * cr - z * sr;
  const rz = x * sr + z * cr;

  const roadFlatten = Math.max(
    Math.exp(-Math.pow(x / 10.5, 4)),
    Math.exp(-Math.pow((z - 6) / 9.5, 4)) * (Math.abs(x) < activeArenaRadius * 0.78 ? 1 : 0)
  );

  if (biome === 'verdant_front') {
    const rollingMeadow =
      Math.sin(rx * 0.014 + activePhaseA) * Math.cos(rz * 0.013 + activePhaseB) * 4.4 +
      Math.sin((rx + rz) * 0.008 + activePhaseB) * 2.8 +
      Math.cos(x * 0.045 - z * 0.04) * 0.45;
    const flankLake = Math.exp(-Math.pow(Math.hypot(x + 210, z - 125) / 52, 2)) * -3.6;
    return rollingMeadow * (1 - roadFlatten * 0.8) + flankLake + mtnProfile;
  }
  if (biome === 'desert_gorge') {
    const dune =
      Math.sin(rx * 0.016 + activePhaseA) * Math.cos(rz * 0.014 + activePhaseB) * 3.9 +
      Math.sin((rx + rz) * 0.009) * 2.2 +
      Math.cos(x * 0.05 - z * 0.045) * 0.35;
    const oasisBasin = Math.exp(-Math.pow(Math.hypot(x - 175, z - 115) / 48, 2)) * -3.2;
    return dune * (1 - roadFlatten * 0.78) + oasisBasin + mtnProfile;
  }
  if (biome === 'twilight_bridge') {
    const riverWave = Math.sin(x * 0.008 + activePhaseA * 0.5) * 24 * (1 - Math.exp(-Math.pow(x / 38, 2)));
    const riverDist = Math.abs(z - riverWave);
    const bridgeCorridor = Math.exp(-Math.pow(x / 15, 4));
    const riverDip = Math.max(0, 1 - riverDist / 26) * -3.8 * (1 - bridgeCorridor);
    const hills = Math.sin(rx * 0.014 + activePhaseB) * Math.cos(rz * 0.015 + activePhaseA) * 3.6;
    return hills * (1 - bridgeCorridor * 0.72) + riverDip + mtnProfile;
  }
  if (biome === 'ash_foundry') {
    const terrace = Math.sin(rx * 0.013 + activePhaseA) * Math.cos(rz * 0.013 + activePhaseB) * 1.9;
    return terrace * (1 - roadFlatten * 0.75) + mtnProfile * 0.88;
  }
  if (biome === 'blizzard_radar') {
    const drift =
      Math.sin(rx * 0.015 + activePhaseA) * 3.6 +
      Math.cos(rz * 0.016 + activePhaseB) * 3.4;
    const summit = Math.exp(-Math.pow(Math.hypot(x, z + 290) / 85, 2)) * 6.5;
    return drift * (1 - roadFlatten * 0.65) + summit + mtnProfile;
  }
  const caldera = Math.sin(rx * 0.013 + activePhaseA) * Math.cos(rz * 0.013 + activePhaseB) * 3.4;
  const dais = Math.exp(-Math.pow(Math.hypot(x, z + 210) / 90, 2)) * 4.5;
  return caldera * (1 - roadFlatten * 0.7) + dais + mtnProfile;
}

export function sampleTerrainNormal(biome: TankBiomeId, x: number, z: number, out: THREE.Vector3): THREE.Vector3 {
  const e = 0.85;
  const hL = groundHeightAt(biome, x - e, z);
  const hR = groundHeightAt(biome, x + e, z);
  const hD = groundHeightAt(biome, x, z - e);
  const hU = groundHeightAt(biome, x, z + e);
  return out.set(hL - hR, 2 * e, hD - hU).normalize();
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.72)');
  g.addColorStop(0.62, 'rgba(0,0,0,0.34)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Fast deterministic value noise helper for natural procedural stone/earth/bark/camo */
function hash2d(ix: number, iy: number): number {
  const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function fbm2d(x: number, y: number, octaves = 3): number {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let o = 0; o < octaves; o++) {
    const fx = x * freq;
    const fy = y * freq;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const ux = fx - ix;
    const uy = fy - iy;
    const sx = ux * ux * (3 - 2 * ux);
    const sy = uy * uy * (3 - 2 * uy);
    const a = hash2d(ix, iy);
    const b = hash2d(ix + 1, iy);
    const c = hash2d(ix, iy + 1);
    const d = hash2d(ix + 1, iy + 1);
    val += ((a + (b - a) * sx) * (1 - sy) + (c + (d - c) * sx) * sy) * amp;
    freq *= 2.02;
    amp *= 0.5;
  }
  return val;
}

export function createArmorTexture(baseHex: number, maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const base = new THREE.Color(baseHex);
  const r = Math.round(base.r * 255);
  const g = Math.round(base.g * 255);
  const b = Math.round(base.b * 255);

  ctx.fillStyle = `rgb(${r},${g},${b})`;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle metallic rolled steel micro-grain
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.075)';
    ctx.fillRect((i * 89) % 512, (i * 137) % 512, 3, 2);
  }

  // Modern 3-Tone Military Camouflage Splinter & Digital Patches
  for (let i = 0; i < 34; i++) {
    ctx.fillStyle =
      i % 3 === 0
        ? 'rgba(15,18,22,0.28)'
        : i % 3 === 1
          ? 'rgba(245,235,210,0.11)'
          : 'rgba(54,48,36,0.24)';
    ctx.beginPath();
    const cx = (i * 113) % 512;
    const cy = (i * 79) % 512;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 44 + (i % 4) * 16, cy - 18);
    ctx.lineTo(cx + 68, cy + 30 + (i % 3) * 12);
    ctx.lineTo(cx + 10, cy + 46);
    ctx.closePath();
    ctx.fill();
  }

  // Brushed combat scratches & edge wear highlights
  for (let i = 0; i < 110; i++) {
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 1.4;
    const sx = (i * 137) % 512;
    const sy = (i * 193) % 512;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + 18 + (i % 18), sy + ((i % 3) - 1) * 5);
    ctx.stroke();
  }

  // Welded RHA plate seams, inspection hatches & recessed bolts
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.lineWidth = 2.6;
  for (let p = 0; p < 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(p + 2, 0);
    ctx.lineTo(p + 2, 512);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.42)';
    ctx.lineWidth = 2.6;
  }

  // Tactical Engine Intake Louvers
  ctx.fillStyle = 'rgba(10,12,15,0.52)';
  for (let slot = 0; slot < 6; slot++) {
    ctx.fillRect(148 + slot * 16, 26, 10, 48);
  }

  // Rivets along seams
  ctx.fillStyle = 'rgba(255,255,255,0.26)';
  for (let y = 12; y < 512; y += 128) {
    for (let x = 12; x < 512; x += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Dusty lower mud splatter band
  const mudGrad = ctx.createLinearGradient(0, 410, 0, 512);
  mudGrad.addColorStop(0, 'rgba(72,58,42,0)');
  mudGrad.addColorStop(1, 'rgba(72,58,42,0.34)');
  ctx.fillStyle = mudGrad;
  ctx.fillRect(0, 410, 512, 102);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 512;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  bctx.strokeStyle = '#252525';
  bctx.lineWidth = 4;
  for (let p = 0; p < 512; p += 128) {
    bctx.beginPath();
    bctx.moveTo(p, 0);
    bctx.lineTo(p, 512);
    bctx.moveTo(0, p);
    bctx.lineTo(512, p);
    bctx.stroke();
  }
  bctx.fillStyle = '#383838';
  for (let slot = 0; slot < 6; slot++) {
    bctx.fillRect(148 + slot * 16, 26, 10, 48);
  }
  bctx.fillStyle = '#dfdfdf';
  for (let y = 12; y < 512; y += 128) {
    for (let x = 12; x < 512; x += 36) {
      bctx.beginPath();
      bctx.arc(x, y, 2.5, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = 256;
  roughCanvas.height = 256;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#787878';
  rctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    rctx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#4a4a4a';
    rctx.fillRect((i * 53) % 256, (i * 89) % 256, 22, 14);
  }
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap };
}

export function createTreadTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#141417';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = '#27272d';
    ctx.fillRect(4, y + 2, 120, 10);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(10, y + 4, 38, 6);
    ctx.fillRect(80, y + 4, 38, 6);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(54, y + 4, 20, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.anisotropy = maxAniso;
  return tex;
}

export function createTrackMarkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(18, 14, 10, 0.72)';
  ctx.fillRect(10, 6, 44, 14);
  ctx.fillRect(10, 26, 44, 14);
  ctx.fillRect(10, 46, 44, 14);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createShockwaveRingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 68, 128, 128, 124);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(251,146,60,0.45)');
  g.addColorStop(0.82, 'rgba(254,240,138,0.88)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** High-Detail Procedural Terrain Surface (Lush Grass Meadows / Earth / Rock + Bump & Roughness) */
export function createTerrainSurfaceTexture(
  baseHex: string,
  ridgeHex: string,
  maxAniso: number,
  biome?: TankBiomeId
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 256;
  const baseC = new THREE.Color(baseHex);
  const ridgeC = new THREE.Color(ridgeHex);
  const lushGrass = biome === 'verdant_front' || biome === 'twilight_bridge' || biome === 'ash_foundry';

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;
  const bImg = bctx.createImageData(size, size);

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rctx = rCanvas.getContext('2d')!;
  const rImg = rctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const n1 = fbm2d(x * 0.045, y * 0.045, 3);
      const n2 = fbm2d(x * 0.18 + 11.3, y * 0.18 + 7.1, 2);
      const grit = hash2d(x * 1.7, y * 1.7);
      const mix = THREE.MathUtils.clamp(n1 * 0.55 + n2 * 0.3 + grit * 0.15, 0, 1);

      const cr = THREE.MathUtils.lerp(baseC.r, ridgeC.r, mix * (lushGrass ? 0.45 : 0.9)) * (0.85 + grit * 0.28);
      const cg = THREE.MathUtils.lerp(baseC.g, ridgeC.g, mix * (lushGrass ? 0.45 : 0.9)) * (0.85 + grit * 0.28);
      const cb = THREE.MathUtils.lerp(baseC.b, ridgeC.b, mix * (lushGrass ? 0.45 : 0.9)) * (0.85 + grit * 0.28);

      const idx = (y * size + x) * 4;
      img.data[idx] = Math.min(255, Math.round(cr * 255));
      img.data[idx + 1] = Math.min(255, Math.round(cg * 255));
      img.data[idx + 2] = Math.min(255, Math.round(cb * 255));
      img.data[idx + 3] = 255;

      const bumpV = Math.round(THREE.MathUtils.clamp(0.25 + n2 * 0.48 + grit * 0.27, 0, 1) * 255);
      bImg.data[idx] = bumpV;
      bImg.data[idx + 1] = bumpV;
      bImg.data[idx + 2] = bumpV;
      bImg.data[idx + 3] = 255;

      const roughV = Math.round(THREE.MathUtils.clamp(0.64 + n1 * 0.32, 0, 1) * 255);
      rImg.data[idx] = roughV;
      rImg.data[idx + 1] = roughV;
      rImg.data[idx + 2] = roughV;
      rImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bImg, 0, 0);
  rctx.putImageData(rImg, 0, 0);

  if (lushGrass) {
    // Paint dense meadow grass strokes, clover patches & rich soil micro-flecks
    for (let i = 0; i < 620; i++) {
      const gx = (i * 73) % size;
      const gy = (i * 131) % size;
      ctx.strokeStyle =
        i % 3 === 0
          ? 'rgba(116, 178, 52, 0.34)'
          : i % 3 === 1
            ? 'rgba(34, 84, 24, 0.36)'
            : 'rgba(163, 214, 79, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + ((i % 5) - 2) * 2.2, gy - 5 - (i % 5));
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 48; i++) {
      const sx = (i * 97) % size;
      const sy = (i * 151) % size;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + ((i % 5) - 2) * 8, sy + 12 + (i % 7) * 3);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(165, 165);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(165, 165);
  bumpMap.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(165, 165);
  roughnessMap.anisotropy = maxAniso;

  return { map, bumpMap, roughnessMap };
}

/** Realistic Stratified Geological Rock Texture (Mineral Cracks + Bump Relief) */
export function createRockTexture(baseHex: string, maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 256;
  const rc = new THREE.Color(baseHex);
  const darkC = rc.clone().multiplyScalar(0.55);
  const lightC = rc.clone().lerp(new THREE.Color(0xd6d3d1), 0.25);

  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bctx = bCanvas.getContext('2d')!;
  const bImg = bctx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Stratified horizontal rock bands + diagonal fractures
      const strata = Math.sin(y * 0.14 + fbm2d(x * 0.05, y * 0.05, 2) * 5.0) * 0.5 + 0.5;
      const crack = Math.abs(fbm2d(x * 0.09 + 4, y * 0.09 + 9, 3) - 0.5) * 2;
      const ridge = THREE.MathUtils.clamp(strata * 0.6 + crack * 0.4, 0, 1);

      const mixC = darkC.clone().lerp(lightC, ridge);
      const idx = (y * size + x) * 4;
      img.data[idx] = Math.round(mixC.r * 255);
      img.data[idx + 1] = Math.round(mixC.g * 255);
      img.data[idx + 2] = Math.round(mixC.b * 255);
      img.data[idx + 3] = 255;

      const bv = Math.round(THREE.MathUtils.clamp(ridge * 0.85 + hash2d(x, y) * 0.15, 0, 1) * 255);
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bctx.putImageData(bImg, 0, 0);

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/** Realistic Furrowed Tree Bark & Palm Ring Texture (Map + Deep Height Bump) */
export function createBarkTexture(
  maxAniso: number,
  style: 'oak' | 'pine' | 'palm' | 'charred' = 'oak'
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d')!;

  if (style === 'palm') {
    ctx.fillStyle = '#6d543c';
    ctx.fillRect(0, 0, 256, 512);
    bctx.fillStyle = '#7c7c7c';
    bctx.fillRect(0, 0, 256, 512);

    // Fibrous diagonal leaf-scar rings along palm trunk
    for (let y = 0; y < 512; y += 22) {
      ctx.fillStyle = '#3c2a1a';
      ctx.fillRect(0, y, 256, 6);
      ctx.fillStyle = '#8b6f52';
      ctx.fillRect(0, y + 6, 256, 4);

      bctx.fillStyle = '#2d2d2d';
      bctx.fillRect(0, y, 256, 5);
      bctx.fillStyle = '#dadada';
      bctx.fillRect(0, y + 5, 256, 5);
    }
    for (let i = 0; i < 320; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(30,20,10,0.22)' : 'rgba(215,190,155,0.16)';
      ctx.fillRect(x, y, 3, 14);
    }
  } else {
    const baseCol =
      style === 'charred' ? '#261f1b' : style === 'pine' ? '#4a3222' : '#433022';
    const darkCol =
      style === 'charred' ? '#120e0c' : style === 'pine' ? '#24160d' : '#1e130b';
    const hiCol =
      style === 'charred' ? '#3f342d' : style === 'pine' ? '#6a4933' : '#644c38';

    ctx.fillStyle = baseCol;
    ctx.fillRect(0, 0, 256, 512);
    bctx.fillStyle = '#828282';
    bctx.fillRect(0, 0, 256, 512);

    // Deep vertical plated bark fissures & gnarled grain
    for (let i = 0; i < 360; i++) {
      const x = (i * 37) % 256;
      const y = (i * 89) % 512;
      const w = 2 + (i % 5);
      const h = 34 + (i % 68);
      const sway = ((i % 7) - 3) * 1.4;

      ctx.strokeStyle = i % 3 === 0 ? darkCol : i % 3 === 1 ? hiCol : baseCol;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + sway, y + h * 0.5, x - sway * 0.5, y + h);
      ctx.stroke();

      bctx.strokeStyle = i % 3 === 0 ? '#1e1e1e' : i % 3 === 1 ? '#e2e2e2' : '#707070';
      bctx.lineWidth = w;
      bctx.beginPath();
      bctx.moveTo(x, y);
      bctx.quadraticCurveTo(x + sway, y + h * 0.5, x - sway * 0.5, y + h);
      bctx.stroke();
    }

    // Subtle moss / root collar darkening near trunk base
    if (style === 'oak' || style === 'pine') {
      const mossGrad = ctx.createLinearGradient(0, 390, 0, 512);
      mossGrad.addColorStop(0, 'rgba(42, 66, 28, 0)');
      mossGrad.addColorStop(1, 'rgba(34, 54, 22, 0.55)');
      ctx.fillStyle = mossGrad;
      ctx.fillRect(0, 390, 256, 122);
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/** High-Detail Transparent RGBA Botanical Leaf Spray / Pine Bough / Palm Frond Texture */
export function createBotanicalBranchTexture(
  biome: TankBiomeId,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  if (biome === 'desert_gorge') {
    // Graceful Pinnate Date Palm Frond with Central Spine + Serrated Feather Leaflets
    ctx.strokeStyle = '#6f6532';
    ctx.lineCap = 'round';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(256, 504);
    ctx.quadraticCurveTo(252, 260, 256, 18);
    ctx.stroke();

    for (let i = 0; i < 34; i++) {
      const t = i / 33;
      const y = 472 - t * 442;
      const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
      const len = 32 + env * 192;
      const droop = 18 + t * 24;

      for (const side of [-1, 1]) {
        const tipX = 256 + side * len;
        const tipY = y - droop;
        ctx.fillStyle = i % 3 === 0 ? '#3f6212' : i % 3 === 1 ? '#57851a' : '#739c26';
        ctx.beginPath();
        ctx.moveTo(256, y + 4);
        ctx.quadraticCurveTo(256 + side * len * 0.52, y - droop * 0.8 - 10, tipX, tipY);
        ctx.quadraticCurveTo(256 + side * len * 0.48, y - droop * 0.35 + 6, 256, y - 4);
        ctx.closePath();
        ctx.fill();

        // Crisp central leaflet midrib highlight
        ctx.strokeStyle = 'rgba(190, 224, 96, 0.35)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(256, y);
        ctx.lineTo(tipX * 0.96 + 256 * 0.04, tipY);
        ctx.stroke();
      }
    }
  } else if (biome === 'blizzard_radar') {
    // Alpine Conifer Spruce Bough with Woody Branchlets, Crisp Needles & Fresh Snow Dusting
    ctx.strokeStyle = '#3b2618';
    ctx.lineCap = 'round';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(256, 498);
    ctx.lineTo(256, 54);
    ctx.stroke();

    const twigs: [number, number, number, number][] = [
      [256, 420, 108, 300],
      [256, 420, 404, 300],
      [256, 330, 88, 195],
      [256, 330, 424, 195],
      [256, 240, 128, 110],
      [256, 240, 384, 110],
      [256, 155, 178, 52],
      [256, 155, 334, 52],
    ];
    twigs.forEach(([x0, y0, x1, y1]) => {
      ctx.strokeStyle = '#472f1e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();

      for (let k = 0; k < 44; k++) {
        const u = k / 43;
        const bx = x0 + (x1 - x0) * u;
        const by = y0 + (y1 - y0) * u;
        const ang = Math.atan2(y1 - y0, x1 - x0);
        for (const side of [-1, 1]) {
          const nAng = ang + side * (0.48 + ((k * 17) % 10) * 0.04);
          const nLen = 22 + ((k * 13) % 16);
          ctx.strokeStyle = k % 3 === 0 ? '#112a1d' : k % 3 === 1 ? '#1d4430' : '#2c5c42';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(nAng) * nLen, by + Math.sin(nAng) * nLen);
          ctx.stroke();
        }
      }
    });

    // Center spire needles + powdered alpine snow clumps on upper surfaces
    for (let k = 0; k < 95; k++) {
      const y = 44 + (k / 95) * 420;
      const side = k % 2 === 0 ? -1 : 1;
      const ang = -Math.PI / 2 + side * (0.45 + (k % 5) * 0.14);
      const len = 24 + (k % 15);
      ctx.strokeStyle = k % 3 === 0 ? '#173827' : '#28573d';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.moveTo(256, y);
      ctx.lineTo(256 + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }

    for (let s = 0; s < 26; s++) {
      const sx = 120 + ((s * 67) % 272);
      const sy = 56 + ((s * 83) % 310);
      ctx.fillStyle = s % 2 === 0 ? 'rgba(241, 245, 249, 0.86)' : 'rgba(203, 213, 225, 0.72)';
      ctx.beginPath();
      ctx.ellipse(sx, sy, 16 + (s % 12), 7 + (s % 6), ((s % 5) - 2) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Broadleaf Oak / Warzone Branch Spray: Real Woody Forked Twigs + Layered Individual Serrated Leaves
    const palette =
      biome === 'volcanic_citadel'
        ? ['#231914', '#3d2518', '#5c341d', '#85461e']
        : biome === 'ash_foundry'
          ? ['#1e261a', '#35402a', '#4a5332', '#646b42']
          : biome === 'twilight_bridge'
            ? ['#0d2419', '#163b29', '#1f5438', '#33734a']
            : ['#123318', '#1e4f23', '#2e702c', '#539436'];

    // Woody dark forked twigs inside foliage spray
    const branchPaths: [number, number, number, number, number][] = [
      [256, 502, 256, 175, 11],
      [256, 395, 138, 225, 7],
      [256, 370, 382, 210, 7],
      [256, 260, 170, 115, 5],
      [256, 245, 342, 108, 5],
    ];
    for (const [x0, y0, x1, y1, w] of branchPaths) {
      ctx.strokeStyle = '#362315';
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo((x0 + x1) * 0.5 + 8, (y0 + y1) * 0.5, x1, y1);
      ctx.stroke();
    }

    // 145 crisp overlapping individual botanical leaves distributed organically around twig clusters
    const centers: [number, number, number][] = [
      [256, 150, 105],
      [155, 225, 96],
      [357, 220, 96],
      [195, 125, 82],
      [318, 120, 82],
      [256, 285, 110],
      [148, 335, 85],
      [365, 330, 85],
    ];
    for (let i = 0; i < 152; i++) {
      const [cx, cy, rad] = centers[i % centers.length];
      const ang = (i * 2.39996) % (Math.PI * 2);
      const dist = ((i * 31) % 100) / 100;
      const lx = cx + Math.cos(ang) * rad * Math.sqrt(dist);
      const ly = cy + Math.sin(ang) * rad * Math.sqrt(dist);
      const lRot = ang + ((i % 5) - 2) * 0.28;
      const lLen = 22 + (i % 15);
      const lWid = 11 + (i % 7);

      const shadeIdx = i < 48 ? 0 : i < 104 ? 1 : i < 136 ? 2 : 3;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lRot);

      // Pointed natural leaf silhouette
      ctx.fillStyle = palette[shadeIdx];
      ctx.beginPath();
      ctx.moveTo(-lLen * 0.5, 0);
      ctx.bezierCurveTo(-lLen * 0.15, -lWid, lLen * 0.35, -lWid * 0.8, lLen * 0.6, 0);
      ctx.bezierCurveTo(lLen * 0.35, lWid * 0.8, -lLen * 0.15, lWid, -lLen * 0.5, 0);
      ctx.closePath();
      ctx.fill();

      // Delicate leaf central vein
      ctx.strokeStyle = 'rgba(220, 245, 165, 0.2)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-lLen * 0.42, 0);
      ctx.lineTo(lLen * 0.48, 0);
      ctx.stroke();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Alpha-Cutout Lush Wild Green Grass & Meadow Reed Cluster Texture */
export function createGrassTuftTexture(biome: TankBiomeId, maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const colors =
    biome === 'blizzard_radar'
      ? ['#3f544a', '#557061', '#cbd5e1']
      : biome === 'desert_gorge'
        ? ['#4d7822', '#709130', '#a69856']
        : biome === 'volcanic_citadel'
          ? ['#3f4d28', '#57534e', '#78350f']
          : ['#1f5916', '#388522', '#5cb338', '#83c94b'];

  for (let i = 0; i < 36; i++) {
    const baseX = 128 + ((i % 11) - 5) * 9;
    const tipX = baseX + Math.sin(i * 1.41) * 72;
    const tipY = 18 + (i % 7) * 16;
    const ctrlX = (baseX + tipX) * 0.5 + ((i % 2 === 0 ? 1 : -1) * 16);
    const ctrlY = 135;

    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(baseX - 6, 255);
    ctx.quadraticCurveTo(ctrlX - 3, ctrlY, tipX, tipY);
    ctx.quadraticCurveTo(ctrlX + 3, ctrlY, baseX + 6, 255);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

/** Builds a smoothly tapering organic branch/trunk geometry along a 3D Catmull-Rom curve */
function createTaperedBranchGeometry(
  points: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegs: number,
  radialSegs: number,
  darkRootAO = false
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs;
    curve.getPointAt(u, P);
    // Extra buttress flare near ground root (u < 0.22)
    const rootFlare = darkRootAO ? Math.pow(Math.max(0, 1 - u / 0.22), 2) * rStart * 0.65 : 0;
    const radius = rStart * (1 - u) + rEnd * u + rootFlare;
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];
    const ao = darkRootAO ? 0.58 + Math.min(1, u * 3.5) * 0.42 : 0.85;

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      // Slight gnarled root flutes at bottom
      const flute = darkRootAO && u < 0.25 ? 1 + Math.sin(v * 4) * 0.16 * (1 - u / 0.25) : 1;
      N.x = cos * normal.x + sin * binormal.x;
      N.y = cos * normal.y + sin * binormal.y;
      N.z = cos * normal.z + sin * binormal.z;
      N.normalize();

      positions.push(P.x + radius * flute * N.x, P.y + radius * flute * N.y, P.z + radius * flute * N.z);
      normals.push(N.x, N.y, N.z);
      uvs.push((j / radialSegs) * 2, u * 3.5);
      colors.push(ao, ao, ao);
    }
  }

  for (let j = 1; j <= tubularSegs; j++) {
    for (let i = 1; i <= radialSegs; i++) {
      const a = (radialSegs + 1) * (j - 1) + (i - 1);
      const b = (radialSegs + 1) * j + (i - 1);
      const c = (radialSegs + 1) * j + i;
      const d = (radialSegs + 1) * (j - 1) + i;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo.toNonIndexed();
}

/** Builds a curved botanical foliage card with optional droop/dome & vertex-color AO */
function createCurvedFoliageCard(
  width: number,
  height: number,
  segW: number,
  segH: number,
  archDrop: number,
  domeDepth: number
): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, height, segW, segH);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const uv = geo.attributes.uv as THREE.BufferAttribute;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = (y + height * 0.5) / height; // 0 at base -> 1 at tip
    const zCurve = domeDepth * (1 - nx * nx * 0.65) + archDrop * ny * ny;
    pos.setZ(i, zCurve);
    // Darker shaded interior near twig stem base, bright sunlit leaf tips
    const shade = 0.66 + ny * 0.34;
    cols[i * 3] = shade;
    cols[i * 3 + 1] = shade;
    cols[i * 3 + 2] = shade;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  return geo.toNonIndexed();
}

export function createSkyBackdropTexture(topHex: string, horizonHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, topHex);
  g.addColorStop(0.46, horizonHex);
  g.addColorStop(0.62, '#1f2937');
  g.addColorStop(1, '#070a10');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 512);

  // Atmospheric Sun Disc & Corona Glow above Horizon
  const sunX = 720;
  const sunY = 185;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 155);
  sunGlow.addColorStop(0, 'rgba(255, 251, 224, 0.94)');
  sunGlow.addColorStop(0.18, 'rgba(253, 224, 140, 0.48)');
  sunGlow.addColorStop(0.55, 'rgba(245, 158, 11, 0.14)');
  sunGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);

  // Volumetric Horizon Cloud Banks & Distant Battlefield Smoke Columns
  for (let i = 0; i < 65; i++) {
    const cx = (i * 107) % 1024;
    const cy = 115 + (i % 9) * 14;
    const rx = 55 + (i % 5) * 24;
    const ry = 8 + (i % 4) * 5;
    ctx.fillStyle =
      i % 5 === 0
        ? 'rgba(254, 215, 170, 0.14)'
        : i % 3 === 0
          ? 'rgba(15, 23, 42, 0.18)'
          : 'rgba(255, 255, 255, 0.12)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distant Mountain Horizon Silhouette Band
  ctx.fillStyle = 'rgba(10, 14, 22, 0.48)';
  ctx.beginPath();
  ctx.moveTo(0, 265);
  for (let x = 0; x <= 1024; x += 24) {
    const peak = Math.sin(x * 0.022) * 16 + Math.cos(x * 0.06) * 9;
    ctx.lineTo(x, 245 - Math.abs(peak));
  }
  ctx.lineTo(1024, 300);
  ctx.lineTo(0, 300);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Real Paved Tactical Asphalt Highway Texture (weathered bitumen, center dashes, dust shoulders) */
export function createAsphaltRoadTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#252830';
  ctx.fillRect(0, 0, 256, 512);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 256;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 512);

  // Asphalt aggregate noise & tire wear tracks
  for (let i = 0; i < 1200; i++) {
    const x = (i * 83) % 256;
    const y = (i * 151) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, y, 2 + (i % 3), 2);
    bctx.fillStyle = i % 2 === 0 ? '#9c9c9c' : '#646464';
    bctx.fillRect(x, y, 2, 2);
  }
  ctx.fillStyle = 'rgba(12,14,18,0.3)';
  ctx.fillRect(62, 0, 34, 512);
  ctx.fillRect(160, 0, 34, 512);

  // Dusty gravel shoulders
  const leftShoulder = ctx.createLinearGradient(0, 0, 28, 0);
  leftShoulder.addColorStop(0, 'rgba(110,96,76,0.9)');
  leftShoulder.addColorStop(1, 'rgba(110,96,76,0)');
  ctx.fillStyle = leftShoulder;
  ctx.fillRect(0, 0, 28, 512);

  const rightShoulder = ctx.createLinearGradient(228, 0, 256, 0);
  rightShoulder.addColorStop(0, 'rgba(110,96,76,0)');
  rightShoulder.addColorStop(1, 'rgba(110,96,76,0.9)');
  ctx.fillStyle = rightShoulder;
  ctx.fillRect(228, 0, 28, 512);

  // Edge solid white lines & double amber tactical centerline
  ctx.fillStyle = 'rgba(226,232,240,0.6)';
  ctx.fillRect(24, 0, 5, 512);
  ctx.fillRect(227, 0, 5, 512);
  ctx.fillStyle = 'rgba(245,158,11,0.75)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(122, y, 4, 36);
    ctx.fillRect(130, y, 4, 36);
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.ClampToEdgeWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 18);
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.ClampToEdgeWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 18);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

/** Realistic Weathered Masonry & Architectural Facade Texture + Bump + Emissive Window Glow */
export function createBuildingTexture(
  wallHex: string,
  kind: 'residential' | 'concrete' | 'hangar',
  maxAniso: number
): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture | null;
} {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 512, 512);

  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bctx = bCanvas.getContext('2d')!;
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, 512, 512);

  let emissiveMap: THREE.CanvasTexture | null = null;

  if (kind === 'hangar') {
    for (let x = 0; x < 512; x += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.24)';
      ctx.fillRect(x, 0, 5, 512);
      ctx.fillStyle = 'rgba(255,255,255,0.09)';
      ctx.fillRect(x + 5, 0, 3, 512);

      bctx.fillStyle = '#404040';
      bctx.fillRect(x, 0, 6, 512);
      bctx.fillStyle = '#d0d0d0';
      bctx.fillRect(x + 6, 0, 8, 512);
    }
    // Hazard warning chevron stripe along hangar base
    ctx.fillStyle = '#eab308';
    ctx.fillRect(0, 464, 512, 32);
    ctx.fillStyle = '#0f172a';
    for (let x = -32; x < 544; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 496);
      ctx.lineTo(x + 22, 496);
      ctx.lineTo(x + 38, 464);
      ctx.lineTo(x + 16, 464);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // Stucco / Brick / Concrete Block Courses
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    bctx.strokeStyle = '#525252';
    ctx.lineWidth = 2;
    bctx.lineWidth = 2;
    for (let y = 0; y < 512; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(0, y);
      bctx.lineTo(512, y);
      bctx.stroke();
      const offset = (y / 32) % 2 === 0 ? 0 : 32;
      for (let x = offset; x < 512; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 32);
        ctx.stroke();
      }
    }

    // Weathering grime & plaster variance
    for (let i = 0; i < 180; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(15,15,15,0.08)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect((i * 71) % 512, (i * 113) % 512, 14, 34);
    }

    // Emissive Window Glow Map (warm inhabited interior light in select apartments)
    const eCanvas = document.createElement('canvas');
    eCanvas.width = 512;
    eCanvas.height = 512;
    const ectx = eCanvas.getContext('2d')!;
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 512, 512);

    // Architectural Recessed Windows + Frames + Sills
    const rows = kind === 'residential' ? 3 : 3;
    const cols = 4;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const wx = 34 + col * 118;
        const wy = 42 + row * 150;
        const lit = (row * 5 + col * 3) % 3 === 0;
        // Frame trim
        ctx.fillStyle = '#334155';
        ctx.fillRect(wx - 4, wy - 4, 72, 92);
        // Glass pane
        ctx.fillStyle = lit ? '#fbbf24' : '#0f172a';
        ctx.fillRect(wx, wy, 64, 84);
        // Mullion crossbars
        ctx.fillStyle = '#475569';
        ctx.fillRect(wx + 30, wy, 4, 84);
        ctx.fillRect(wx, wy + 40, 64, 4);
        // Stone window sill
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(wx - 8, wy + 86, 80, 10);

        bctx.fillStyle = '#252525';
        bctx.fillRect(wx, wy, 64, 84);
        bctx.fillStyle = '#eaeaea';
        bctx.fillRect(wx - 8, wy + 86, 80, 10);

        if (lit) {
          ectx.fillStyle = '#d97706';
          ectx.fillRect(wx + 2, wy + 2, 60, 80);
        }
      }
    }

    emissiveMap = new THREE.CanvasTexture(eCanvas);
    emissiveMap.colorSpace = THREE.SRGBColorSpace;
    emissiveMap.anisotropy = maxAniso;
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap, emissiveMap };
}

/** Water Wave Normal/Bump Map for Real-Time River & Oasis Ripples */
export function createWaterBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    ctx.strokeStyle = i % 2 === 0 ? '#b8b8b8' : '#555555';
    ctx.lineWidth = 2;
    const x = (i * 71) % 256;
    const y = (i * 113) % 256;
    ctx.beginPath();
    ctx.ellipse(x, y, 16 + (i % 14), 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 4);
  tex.anisotropy = maxAniso;
  return tex;
}

/** Supersonic Close Air Support (CAS) Fighter Jet for [B] Air Strikes */
export function buildStrikeJetMesh(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.32, metalness: 0.78 });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.1,
    metalness: 0.85,
  });
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 9.5, 10), bodyMat);
  fuse.rotation.x = Math.PI / 2;
  g.add(fuse);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.8, 10), bodyMat);
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -6.15;
  g.add(nose);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.52, 2.2), canopyMat);
  canopy.position.set(0, 0.55, -2.6);
  g.add(canopy);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -1.5);
  wingShape.lineTo(5.8, 2.4);
  wingShape.lineTo(5.8, 3.3);
  wingShape.lineTo(0, 2.4);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.14, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const rWing = new THREE.Mesh(wingGeo, bodyMat);
  rWing.position.set(0, 0.1, -0.5);
  g.add(rWing);

  const lWing = new THREE.Mesh(wingGeo, bodyMat);
  lWing.scale.x = -1;
  lWing.position.set(0, 0.1, -0.5);
  g.add(lWing);

  for (const side of [-0.6, 0.6]) {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 1.7), bodyMat);
    tail.position.set(side, 0.95, 3.6);
    tail.rotation.z = side < 0 ? 0.25 : -0.25;
    g.add(tail);

    const burner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.6, 8), flameMat);
    burner.rotation.x = Math.PI / 2;
    burner.position.set(side * 0.65, 0, 6.0);
    g.add(burner);
  }
  return g;
}

/** Composite 6-Part Patrol Combat Helicopter for Combined-Arms MWT Atmosphere */
export function buildPatrolHelicopter(isSoftwareGl: boolean): {
  group: THREE.Group;
  mainRotor: THREE.Object3D;
  tailRotor: THREE.Object3D;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.68 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.6,
    roughness: 0.12,
    metalness: 0.85,
  });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5, metalness: 0.7 });

  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.35, 5.2), bodyMat);
  fuselage.castShadow = !isSoftwareGl;
  group.add(fuselage);

  const cockpit = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 1.7), glassMat);
  cockpit.position.set(0, 0.1, -2.5);
  cockpit.rotation.x = 0.25;
  group.add(cockpit);

  const tailBoom = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 4.6), bodyMat);
  tailBoom.position.set(0, 0.22, 4.4);
  group.add(tailBoom);

  const stubWings = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.2, 1.0), bodyMat);
  stubWings.position.set(0, -0.1, -0.4);
  group.add(stubWings);

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 1.02, -0.2);
  const blade1 = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.06, 0.28), rotorMat);
  const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 8.6), rotorMat);
  mainRotor.add(blade1, blade2);
  group.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.32, 0.36, 6.5);
  const tBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.8, 0.16), rotorMat);
  tailRotor.add(tBlade);
  group.add(tailRotor);

  return { group, mainRotor, tailRotor };
}

/**
 * Modern Tanks Composite Multi-Part Procedural 3D MBT Model grounded at bottom-center (y = 0).
 * Arrowhead ERA turret cheeks, RCWS heavy MG, CITV panoramic optics, 14 articulated road wheels,
 * toothed sprockets, thermal sleeve, bore evacuator, bustle ammo rack & glowing taillights.
 */
export function buildCompositeTankMesh(opts: {
  hullColor: number;
  accentColor: number;
  scale?: number;
  role?: EnemyTankRole | 'player' | 'ally';
  isSoftwareGl: boolean;
  maxAniso: number;
}): TankRig {
  const { hullColor, accentColor, scale = 1, role = 'player', isSoftwareGl, maxAniso } = opts;
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Soft Ground Contact Shadow Plane directly beneath hull
  const shadowTex = createContactShadowTexture();
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 7.4),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.68 })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.04;
  root.add(contactShadow);

  const hullGroup = new THREE.Group();
  root.add(hullGroup);

  const { map: armorMap, bumpMap: armorBump, roughnessMap } = createArmorTexture(hullColor, maxAniso);
  const treadTex = createTreadTexture(maxAniso);

  const primaryMat = new THREE.MeshStandardMaterial({
    map: armorMap,
    bumpMap: armorBump,
    bumpScale: 0.065,
    roughnessMap,
    roughness: 0.44,
    metalness: 0.62,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.24,
    metalness: 0.78,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.34,
    metalness: 0.86,
  });
  const gunMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.28,
    metalness: 0.88,
  });
  const drumMat = new THREE.MeshStandardMaterial({
    color: 0x3f6212,
    roughness: 0.56,
    metalness: 0.35,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
    metalness: 0.06,
  });
  const opticMat = new THREE.MeshStandardMaterial({
    color: role === 'player' || role === 'ally' ? 0x38bdf8 : 0xf43f5e,
    emissive: role === 'player' || role === 'ally' ? 0x0ea5e9 : 0xe11d48,
    emissiveIntensity: 1.9,
    roughness: 0.1,
    metalness: 0.5,
  });
  const tailLightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.5,
  });

  const armorMeshes: THREE.Mesh[] = [];
  const registerCast = (m: THREE.Mesh, recordArmor = false) => {
    m.castShadow = !isSoftwareGl;
    m.receiveShadow = !isSoftwareGl;
    if (recordArmor) armorMeshes.push(m);
    return m;
  };

  // 1. Sloped Beveled Lower & Upper Composite Hull
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.35, 0.34);
  hullShape.lineTo(2.08, 0.34);
  hullShape.lineTo(2.65, 0.84);
  hullShape.lineTo(2.42, 1.38);
  hullShape.lineTo(-1.85, 1.4);
  hullShape.lineTo(-2.85, 0.86);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 2.42,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  hullGeo.center();
  hullGeo.rotateY(-Math.PI / 2);
  const mainHull = registerCast(new THREE.Mesh(hullGeo, primaryMat), true);
  mainHull.position.set(0, 0.98, 0);
  hullGroup.add(mainHull);

  // 2. Front Glacis Explosive Reactive Armor (ERA) Modules, Mudguards & Tow Shackles
  const eraGeo = new THREE.BoxGeometry(0.45, 0.2, 0.38);
  for (let i = -2; i <= 2; i++) {
    const era = registerCast(new THREE.Mesh(eraGeo, i === 0 ? trimMat : primaryMat), true);
    era.position.set(i * 0.48, 1.29, -2.26);
    era.rotation.x = -0.35;
    hullGroup.add(era);
  }
  const driverPeriscope = registerCast(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.28), darkSteelMat));
  driverPeriscope.position.set(0, 1.45, -1.68);
  hullGroup.add(driverPeriscope);

  const towBar = registerCast(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.65, 8), darkSteelMat));
  towBar.rotation.z = Math.PI / 2;
  towBar.position.set(0, 0.72, -2.78);
  hullGroup.add(towBar);

  // 3. Rear Engine Louver Deck + Grille Ribbing + Twin Exhausts + Fuel Drums + Taillights
  const engineDeck = registerCast(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.24, 1.24), darkSteelMat));
  engineDeck.position.set(0, 1.5, 1.58);
  hullGroup.add(engineDeck);

  const exhaustGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.72, 10);
  const fuelDrumGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.82, 12);
  fuelDrumGeo.rotateZ(Math.PI / 2);
  for (const side of [-0.66, 0.66]) {
    const ex = registerCast(new THREE.Mesh(exhaustGeo, darkSteelMat));
    ex.position.set(side, 1.48, 2.36);
    ex.rotation.x = Math.PI * 0.36;
    hullGroup.add(ex);

    const drum = registerCast(new THREE.Mesh(fuelDrumGeo, drumMat));
    drum.position.set(side * 0.9, 1.04, 2.6);
    hullGroup.add(drum);

    const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), tailLightMat);
    tailLamp.position.set(side * 1.45, 1.15, 2.54);
    hullGroup.add(tailLamp);
  }

  // 4. Armored Track Sponsons, Segmented Side Skirts, Rubber Mudflaps & 14 Road/Idler/Sprocket Wheels
  const wheels: THREE.Mesh[] = [];
  const treadMats: THREE.MeshStandardMaterial[] = [];
  const treadBoxGeo = new THREE.BoxGeometry(0.6, 0.76, 5.14);
  const skirtGeo = new THREE.BoxGeometry(0.7, 0.48, 5.26);
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.62, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.14, 0.14, 0.66, 8);
  hubGeo.rotateZ(Math.PI / 2);

  for (const sideX of [-1.46, 1.46]) {
    const treadMat = new THREE.MeshStandardMaterial({
      map: treadTex.clone(),
      roughness: 0.86,
      metalness: 0.2,
    });
    if (treadMat.map) treadMat.map.needsUpdate = true;
    treadMats.push(treadMat);

    const treadBelt = registerCast(new THREE.Mesh(treadBoxGeo, treadMat));
    treadBelt.position.set(sideX, 0.44, 0);
    hullGroup.add(treadBelt);

    const skirt = registerCast(new THREE.Mesh(skirtGeo, primaryMat), true);
    skirt.position.set(sideX * 1.03, 0.88, 0);
    hullGroup.add(skirt);

    // ERA side skirt armor blocks
    for (let s = 0; s < 5; s++) {
      const sideEra = registerCast(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.84), darkSteelMat), true);
      sideEra.position.set(sideX + (sideX < 0 ? -0.34 : 0.34), 0.88, -1.78 + s * 0.9);
      hullGroup.add(sideEra);
    }

    // 7 road/sprocket wheels per side (front idler + 5 road + rear drive sprocket)
    for (let w = 0; w < 7; w++) {
      const isEnd = w === 0 || w === 6;
      const wheel = registerCast(new THREE.Mesh(wheelGeo, isEnd ? darkSteelMat : rubberMat));
      wheel.position.set(sideX, isEnd ? 0.5 : 0.34, -2.28 + w * 0.76);
      const hub = new THREE.Mesh(hubGeo, gunMetalMat);
      wheel.add(hub);
      hullGroup.add(wheel);
      wheels.push(wheel);
    }
  }

  // 5. Twin Armored LED Headlights + Brush Guards
  const lampGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.16, 10);
  lampGeo.rotateX(Math.PI / 2);
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.3,
    roughness: 0.1,
  });
  for (const lx of [-0.98, 0.98]) {
    const lamp = new THREE.Mesh(lampGeo, lampMat);
    lamp.position.set(lx, 1.09, -2.62);
    hullGroup.add(lamp);
  }

  let headlights: THREE.SpotLight | null = null;
  if (role === 'player') {
    headlights = new THREE.SpotLight(0xfef3c7, 8, 54, Math.PI / 5, 0.55, 1.4);
    headlights.position.set(0, 1.5, -2.55);
    headlights.target.position.set(0, 0.2, -26);
    hullGroup.add(headlights);
    hullGroup.add(headlights.target);
  }

  // 6. Rotating 360° Modern Wedge Turret + Arrowhead Cheek ERA + RCWS + CITV + Bustle Rack
  const turretPivot = new THREE.Group();
  turretPivot.position.set(0, 1.5, -0.05);
  hullGroup.add(turretPivot);

  const turretShape = new THREE.Shape();
  turretShape.moveTo(-1.42, 0);
  turretShape.lineTo(1.62, 0);
  turretShape.lineTo(1.74, 0.62);
  turretShape.lineTo(1.18, 0.92);
  turretShape.lineTo(-0.92, 0.92);
  turretShape.lineTo(-1.66, 0.44);
  turretShape.closePath();

  const turretGeo = new THREE.ExtrudeGeometry(turretShape, {
    depth: 1.84,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  turretGeo.center();
  turretGeo.rotateY(-Math.PI / 2);
  const turretBody = registerCast(new THREE.Mesh(turretGeo, primaryMat), true);
  turretBody.position.set(0, 0.46, 0.16);
  turretPivot.add(turretBody);

  // Leopard 2A7 / Modern MBT Arrowhead Composite Wedge Cheeks
  for (const side of [-1, 1]) {
    const cheek = registerCast(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.96), primaryMat), true);
    cheek.position.set(side * 0.72, 0.45, -1.24);
    cheek.rotation.y = side * 0.44;
    cheek.rotation.x = -0.18;
    turretPivot.add(cheek);
  }

  const bustle = registerCast(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.48, 0.86), darkSteelMat));
  bustle.position.set(0, 0.5, 1.56);
  turretPivot.add(bustle);

  const storageRack = registerCast(new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.24, 0.44), trimMat));
  storageRack.position.set(0, 0.62, 2.04);
  turretPivot.add(storageRack);

  const trimBand = registerCast(new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.16, 0.9), trimMat), true);
  trimBand.position.set(0, 0.58, 0.45);
  turretPivot.add(trimBand);

  // Turret cheek 81mm Smoke Grenade Dischargers (3-tube banks per cheek)
  const smokeTubeGeo = new THREE.CylinderGeometry(0.048, 0.056, 0.34, 8);
  for (const sx of [-1.05, 1.05]) {
    for (let k = 0; k < 3; k++) {
      const tube = registerCast(new THREE.Mesh(smokeTubeGeo, darkSteelMat));
      tube.position.set(sx, 0.42 + k * 0.09, -0.52 - k * 0.11);
      tube.rotation.z = sx < 0 ? 0.42 : -0.42;
      tube.rotation.x = -0.35;
      turretPivot.add(tube);
    }
  }

  // Commander Hatch + Remote Weapon Station (12.7mm RCWS) + Gunner Thermal Sight + Twin Antennas
  const cupola = registerCast(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.24, 14), darkSteelMat));
  cupola.position.set(-0.46, 0.99, 0.2);
  turretPivot.add(cupola);

  const rcwsBody = registerCast(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.42), gunMetalMat));
  rcwsBody.position.set(-0.46, 1.24, 0.08);
  turretPivot.add(rcwsBody);

  const mgBarrel = registerCast(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.85, 8), darkSteelMat));
  mgBarrel.rotation.x = Math.PI / 2;
  mgBarrel.position.set(-0.46, 1.28, -0.42);
  turretPivot.add(mgBarrel);

  const opticBox = registerCast(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.38), darkSteelMat));
  opticBox.position.set(0.48, 0.96, -0.46);
  turretPivot.add(opticBox);

  const opticLens = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.16, 0.06), opticMat);
  opticLens.position.set(0.48, 0.96, -0.66);
  turretPivot.add(opticLens);

  // Commander CITV Panoramic Periscope
  const citvBase = registerCast(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.3, 10), gunMetalMat));
  citvBase.position.set(0.44, 1.12, 0.32);
  turretPivot.add(citvBase);
  const citvEye = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), opticMat);
  citvEye.position.set(0.44, 1.2, 0.18);
  turretPivot.add(citvEye);

  for (const ax of [-0.74, 0.74]) {
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 1.65, 6), darkSteelMat);
    antenna.position.set(ax, 1.5, 1.36);
    turretPivot.add(antenna);
  }

  // 7. Recoil Smoothbore Cannon Assembly + Thermal Shroud + Bore Evacuator + Muzzle Reference Sensor
  const barrelRecoil = new THREE.Group();
  barrelRecoil.position.set(0, 0.49, -1.24);
  turretPivot.add(barrelRecoil);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0, -3.45);
  barrelRecoil.add(muzzlePoint);

  const buildSingleBarrel = (offsetX: number, radiusScale = 1) => {
    const mantlet = registerCast(
      new THREE.Mesh(new THREE.BoxGeometry(0.62 * radiusScale, 0.46 * radiusScale, 0.62), darkSteelMat)
    );
    mantlet.position.set(offsetX, 0, 0.08);
    barrelRecoil.add(mantlet);

    const tubeGeo = new THREE.CylinderGeometry(0.115 * radiusScale, 0.155 * radiusScale, 3.18, 16);
    tubeGeo.rotateX(Math.PI / 2);
    const tube = registerCast(new THREE.Mesh(tubeGeo, primaryMat), true);
    tube.position.set(offsetX, 0, -1.62);
    barrelRecoil.add(tube);

    const fumeGeo = new THREE.CylinderGeometry(0.19 * radiusScale, 0.19 * radiusScale, 0.72, 16);
    fumeGeo.rotateX(Math.PI / 2);
    const fume = registerCast(new THREE.Mesh(fumeGeo, gunMetalMat));
    fume.position.set(offsetX, 0, -1.36);
    barrelRecoil.add(fume);

    const brake = registerCast(
      new THREE.Mesh(new THREE.BoxGeometry(0.36 * radiusScale, 0.28 * radiusScale, 0.42), darkSteelMat)
    );
    brake.position.set(offsetX, 0, -3.25);
    barrelRecoil.add(brake);

    const mrs = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.06), darkSteelMat);
    mrs.position.set(offsetX, 0.22 * radiusScale, -3.25);
    barrelRecoil.add(mrs);
  };

  if (role === 'boss_colossus') {
    buildSingleBarrel(-0.5, 1.24);
    buildSingleBarrel(0.5, 1.24);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.52, 0.42, 16),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 2.5,
        roughness: 0.2,
      })
    );
    core.position.set(0, 1.78, 1.56);
    hullGroup.add(core);
  } else {
    buildSingleBarrel(0, role === 'heavy' ? 1.18 : role === 'artillery' ? 1.3 : 1.0);
  }

  return {
    root,
    hullGroup,
    turretPivot,
    barrelRecoil,
    muzzlePoint,
    wheels,
    treadMats,
    headlights,
    armorMeshes,
    hitFlashTimer: 0,
    recoilOffset: 0,
  };
}

/** Fortified Multi-Part Anti-Tank Pillbox Bunker */
export function buildBunkerTurretMesh(isSoftwareGl: boolean, maxAniso: number): TankRig {
  const root = new THREE.Group();
  const hullGroup = new THREE.Group();
  root.add(hullGroup);

  const { map: concreteMap, bumpMap, roughnessMap } = createArmorTexture(0x475569, maxAniso);
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concreteMap,
    bumpMap,
    bumpScale: 0.08,
    roughnessMap,
    roughness: 0.84,
    metalness: 0.16,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.34, metalness: 0.84 });
  const redSlitMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.2,
  });

  const armorMeshes: THREE.Mesh[] = [];
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 1.9, 8), concreteMat);
  base.position.y = 0.95;
  base.castShadow = !isSoftwareGl;
  base.receiveShadow = !isSoftwareGl;
  hullGroup.add(base);
  armorMeshes.push(base);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.45, 8), steelMat);
  ring.position.y = 2.05;
  ring.castShadow = !isSoftwareGl;
  hullGroup.add(ring);

  const turretPivot = new THREE.Group();
  turretPivot.position.set(0, 2.28, 0);
  hullGroup.add(turretPivot);

  const dome = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.4, 1.25, 8), concreteMat);
  dome.position.y = 0.62;
  dome.castShadow = !isSoftwareGl;
  turretPivot.add(dome);
  armorMeshes.push(dome);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 0.25), redSlitMat);
  slit.position.set(0, 0.88, -2.05);
  turretPivot.add(slit);

  const barrelRecoil = new THREE.Group();
  barrelRecoil.position.set(0, 0.62, -1.9);
  turretPivot.add(barrelRecoil);

  const gunGeo = new THREE.CylinderGeometry(0.16, 0.22, 3.2, 12);
  gunGeo.rotateX(Math.PI / 2);
  const gun = new THREE.Mesh(gunGeo, steelMat);
  gun.position.z = -1.5;
  gun.castShadow = !isSoftwareGl;
  barrelRecoil.add(gun);

  const muzzlePoint = new THREE.Object3D();
  muzzlePoint.position.set(0, 0, -3.2);
  barrelRecoil.add(muzzlePoint);

  return {
    root,
    hullGroup,
    turretPivot,
    barrelRecoil,
    muzzlePoint,
    wheels: [],
    treadMats: [],
    headlights: null,
    armorMeshes,
    hitFlashTimer: 0,
    recoilOffset: 0,
  };
}

/** Animated Armored Radar Jammer Tower for Chapter 4 */
export function buildRadarTower(
  id: string,
  x: number,
  z: number,
  biome: TankBiomeId,
  isSoftwareGl: boolean
): RadarRig {
  const group = new THREE.Group();
  const y = groundHeightAt(biome, x, z);
  group.position.set(x, y, z);

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.55 });
  const dishMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.78 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 2.3,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.4, 8), baseMat);
  plinth.position.y = 0.7;
  plinth.castShadow = !isSoftwareGl;
  plinth.receiveShadow = !isSoftwareGl;
  group.add(plinth);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.1, 4.2, 8), baseMat);
  mast.position.y = 3.4;
  mast.castShadow = !isSoftwareGl;
  group.add(mast);

  const dishPivot = new THREE.Group();
  dishPivot.position.y = 5.6;
  group.add(dishPivot);

  const dishGeo = new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42);
  dishGeo.rotateX(Math.PI * 0.35);
  const dish = new THREE.Mesh(dishGeo, dishMat);
  dish.castShadow = !isSoftwareGl;
  dishPivot.add(dish);

  const beaconMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), beaconMat);
  beaconMesh.position.set(0, 1.6, 0);
  dishPivot.add(beaconMesh);

  return {
    id,
    group,
    dishPivot,
    beaconMesh,
    hp: 150,
    maxHp: 150,
    destroyed: false,
    x,
    z,
  };
}

/** Build Real-World Modern Tanks Landscape: Slope-Splat Terrain, Highways + Guardrails, Multi-Lobe Trees/Palms, Real Houses & Compounds, High-Poly Rocks */
export function buildBiomeEnvironment(
  scene: THREE.Scene,
  chapter: TankStoryChapter,
  isSoftwareGl: boolean,
  maxAniso: number
): {
  colliders: ObstacleCollider[];
  disposables: { dispose: () => void }[];
  helicopters: HelicopterRig[];
  wreckSmokeSpots: WreckSmokeSpot[];
  waterBump: THREE.CanvasTexture | null;
  windUniform: { value: number };
} {
  const disposables: { dispose: () => void }[] = [];
  const colliders: ObstacleCollider[] = [];
  const helicopters: HelicopterRig[] = [];
  const wreckSmokeSpots: WreckSmokeSpot[] = [];
  let waterBump: THREE.CanvasTexture | null = null;
  const windUniform = { value: 0 };

  const seed = chapter.arenaSeed ?? 1337;
  setActiveTerrainConfig(seed, chapter.arenaRadius);
  let rngState = (seed >>> 0) || 1;
  const rng = () => {
    rngState |= 0;
    rngState = (rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const isSpotSafe = (px: number, pz: number, clearance = 14) => {
    if (Math.hypot(px - chapter.playerSpawn.x, pz - chapter.playerSpawn.z) < 26) return false;
    if (Math.abs(px) < 12.5 || (Math.abs(pz - 6) < 11.5 && Math.abs(px) < chapter.arenaRadius * 0.78)) return false;
    if (chapter.biome === 'twilight_bridge' && Math.abs(pz) < 28) return false;
    for (const z of chapter.zones) {
      if (Math.hypot(px - z.x, pz - z.z) < z.radius + 12) return false;
    }
    for (const e of chapter.enemies) {
      if (Math.hypot(px - e.x, pz - e.z) < clearance) return false;
    }
    return true;
  };

  // 1. High-Res Atmospheric Sky Dome + Sun Corona (Scaled for 20x Horizon!)
  const skyTex = createSkyBackdropTexture(chapter.skyTop, chapter.skyHorizon);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  const skyGeo = new THREE.SphereGeometry(1600, 32, 20);
  scene.add(new THREE.Mesh(skyGeo, skyMat));
  disposables.push(skyTex, skyMat, skyGeo);

  // 2. Massive 2200x2200 Open-Front Terrain with Slope-Aware Lush Meadow & Cliff Splatting
  const terrainGeo = new THREE.PlaneGeometry(2200, 2200, 200, 200);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const baseC = new THREE.Color(chapter.groundBaseHex);
  const ridgeC = new THREE.Color(chapter.groundRidgeHex);
  const lushMeadowC = new THREE.Color('#4ca82a');
  const peakSnowC = new THREE.Color(chapter.biome === 'volcanic_citadel' ? '#451a03' : '#94a3b8');
  const slopeNormal = new THREE.Vector3();
  const tmpC = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(chapter.biome, vx, vz);
    posAttr.setY(i, vy);

    sampleTerrainNormal(chapter.biome, vx, vz, slopeNormal);
    const steepness = THREE.MathUtils.clamp((1 - slopeNormal.y) * 5.0, 0, 1);
    const altT = THREE.MathUtils.clamp((vy + 3.0) / 22, 0, 1);
    const blend = Math.max(altT * 0.72, steepness);
    tmpC.copy(baseC).lerp(ridgeC, blend);

    // Paint rich green grass meadow patches in valleys & near oasis/riverbanks
    if (
      (chapter.biome === 'verdant_front' || chapter.biome === 'twilight_bridge' || chapter.biome === 'ash_foundry') &&
      steepness < 0.35
    ) {
      const grassPatch = fbm2d(vx * 0.012 + seed * 0.1, vz * 0.012, 2);
      tmpC.lerp(lushMeadowC, THREE.MathUtils.clamp(grassPatch * 0.72, 0.15, 0.65));
    } else if (chapter.biome === 'desert_gorge' && Math.hypot(vx - 175, vz - 115) < 62) {
      const oasisT = 1 - Math.hypot(vx - 175, vz - 115) / 62;
      tmpC.lerp(lushMeadowC, oasisT * 0.85);
    }

    if (vy > 32) {
      tmpC.lerp(peakSnowC, THREE.MathUtils.clamp((vy - 32) / 65, 0, 0.78));
    }
    colors[i * 3] = tmpC.r;
    colors[i * 3 + 1] = tmpC.g;
    colors[i * 3 + 2] = tmpC.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const { map: terrainTex, bumpMap: terrainBump, roughnessMap: terrainRough } = createTerrainSurfaceTexture(
    chapter.groundBaseHex,
    chapter.groundRidgeHex,
    maxAniso,
    chapter.biome
  );

  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    bumpMap: terrainBump,
    bumpScale: 0.36,
    roughnessMap: terrainRough,
    vertexColors: true,
    roughness: chapter.biome === 'blizzard_radar' ? 0.58 : 0.94,
    metalness: 0.03,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = !isSoftwareGl;
  scene.add(terrainMesh);
  disposables.push(terrainGeo, terrainTex, terrainBump, terrainRough, terrainMat);

  // 2B. Long-Distance Tactical Asphalt Highways + Guardrail Reflectors across the 20x Front
  const { map: roadTex, bumpMap: roadBump } = createAsphaltRoadTexture(maxAniso);
  roadTex.repeat.set(1, 64);
  roadBump.repeat.set(1, 64);
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    bumpMap: roadBump,
    bumpScale: 0.08,
    roughness: 0.76,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const buildRoadStrip = (len: number, width: number, rotateY: number, offsetZ: number) => {
    const rGeo = new THREE.PlaneGeometry(width, len, 6, 160);
    rGeo.rotateX(-Math.PI / 2);
    if (rotateY !== 0) rGeo.rotateY(rotateY);
    const rp = rGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < rp.count; i++) {
      const rx = rp.getX(i);
      const rz = rp.getZ(i) + offsetZ;
      rp.setZ(i, rz);
      rp.setY(i, groundHeightAt(chapter.biome, rx, rz) + 0.1);
    }
    rGeo.computeVertexNormals();
    const rMesh = new THREE.Mesh(rGeo, roadMat);
    rMesh.receiveShadow = !isSoftwareGl;
    scene.add(rMesh);
    disposables.push(rGeo);
  };
  buildRoadStrip(980, 11.4, 0, 0);
  buildRoadStrip(860, 9.6, Math.PI / 2, 6);
  disposables.push(roadTex, roadBump, roadMat);

  const dummy = new THREE.Object3D();
  const cVar = new THREE.Color();
  const postGeo = new THREE.BoxGeometry(0.18, 0.98, 0.18);
  const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.65 });
  const postPositions: [number, number][] = [];
  for (let rz = -430; rz <= 430; rz += 28) {
    if (Math.abs(rz - 6) < 16 || (chapter.biome === 'twilight_bridge' && Math.abs(rz) < 32)) continue;
    postPositions.push([-6.2, rz], [6.2, rz]);
  }
  const postInst = new THREE.InstancedMesh(postGeo, postMat, postPositions.length);
  postPositions.forEach(([px, pz], idx) => {
    const py = groundHeightAt(chapter.biome, px, pz);
    dummy.position.set(px, py + 0.48, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);
  });
  postInst.instanceMatrix.needsUpdate = true;
  postInst.computeBoundingSphere();
  scene.add(postInst);
  disposables.push(postGeo, postMat);

  // 3. Reflective Water (Meandering River Bridge / Desert Oasis Lake / Verdant Valley Lake)
  if (
    chapter.biome === 'twilight_bridge' ||
    chapter.biome === 'desert_gorge' ||
    chapter.biome === 'verdant_front'
  ) {
    waterBump = createWaterBumpTexture(maxAniso);
    const waterGeo =
      chapter.biome === 'twilight_bridge'
        ? new THREE.PlaneGeometry(1350, 48)
        : new THREE.CircleGeometry(chapter.biome === 'verdant_front' ? 46 : 42, 32);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshStandardMaterial({
      color: chapter.biome === 'twilight_bridge' ? 0x0369a1 : 0x0284c7,
      bumpMap: waterBump,
      bumpScale: 0.16,
      roughness: 0.08,
      metalness: 0.86,
      transparent: true,
      opacity: 0.86,
    });
    const water = new THREE.Mesh(waterGeo, waterMat);
    if (chapter.biome === 'twilight_bridge') {
      water.position.y = -1.35;
    } else if (chapter.biome === 'verdant_front') {
      water.position.set(-210, -1.1, 125);
    } else {
      water.position.set(175, -0.95, 115);
    }
    scene.add(water);
    disposables.push(waterGeo, waterMat, waterBump);

    if (chapter.biome === 'twilight_bridge') {
      const deckGeo = new THREE.BoxGeometry(24, 0.9, 54);
      const deckMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8, metalness: 0.18 });
      const deck = new THREE.Mesh(deckGeo, deckMat);
      deck.position.set(0, 0.05, 0);
      deck.receiveShadow = !isSoftwareGl;
      scene.add(deck);

      const railGeo = new THREE.BoxGeometry(0.75, 1.3, 54);
      for (const rx of [-11.4, 11.4]) {
        const rail = new THREE.Mesh(railGeo, deckMat);
        rail.position.set(rx, 0.85, 0);
        rail.castShadow = !isSoftwareGl;
        scene.add(rail);
      }
      disposables.push(deckGeo, deckMat, railGeo);
    }
  }

  // 4. Stratified Geological Rock Formations + Secondary Talus Clusters across Open Front
  const { map: rockTex, bumpMap: rockBump } = createRockTexture(chapter.groundRidgeHex, maxAniso);
  const rockGeo = new THREE.IcosahedronGeometry(3.8, 2);
  const rockPos = rockGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < rockPos.count; i++) {
    const vx = rockPos.getX(i);
    const vy = rockPos.getY(i);
    const vz = rockPos.getZ(i);
    const strata = Math.sin(vy * 2.4) * 0.12;
    const facet = Math.abs(Math.sin(vx * 1.4 + vz * 1.2)) * 0.22;
    const warp = 0.88 + strata + facet;
    rockPos.setXYZ(i, vx * warp, vy * (0.76 + Math.abs(Math.cos(vx * 0.9)) * 0.24), vz * warp);
  }
  rockGeo.computeVertexNormals();
  const rockMat = new THREE.MeshStandardMaterial({
    map: rockTex,
    bumpMap: rockBump,
    bumpScale: 0.38,
    roughness: 0.91,
    metalness: 0.07,
    flatShading: true,
  });

  const fieldRockSpots: [number, number, number][] = [];
  for (let i = 0; i < 34; i++) {
    const rx = (rng() - 0.5) * chapter.arenaRadius * 1.5;
    const rz = (rng() - 0.5) * chapter.arenaRadius * 1.5;
    if (isSpotSafe(rx, rz, 14)) {
      fieldRockSpots.push([rx, rz, 1.0 + rng() * 0.85]);
    }
  }
  const safeFieldRocks = fieldRockSpots;
  const cliffRockCount = 64;
  const talusCount = safeFieldRocks.length * 3;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, cliffRockCount + safeFieldRocks.length + talusCount);
  rockInst.castShadow = !isSoftwareGl;
  rockInst.receiveShadow = !isSoftwareGl;

  for (let i = 0; i < cliffRockCount; i++) {
    const ang = (Math.PI * 2 * i) / cliffRockCount;
    const rad = chapter.arenaRadius + 16 + (i % 4) * 18;
    const rx = Math.cos(ang) * rad;
    const rz = Math.sin(ang) * rad;
    const ry = groundHeightAt(chapter.biome, rx, rz);
    const sx = 6.5 + (i % 4) * 2.1;
    const sy = 5.4 + (i % 5) * 2.0;
    dummy.position.set(rx, ry + sy * 0.75, rz);
    dummy.rotation.set((i * 0.3) % 1, ang, (i * 0.5) % 1);
    dummy.scale.set(sx, sy, sx * 0.92);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    cVar.set('#ffffff').offsetHSL(0, 0, ((i % 5) - 2) * 0.04);
    rockInst.setColorAt(i, cVar);
  }
  safeFieldRocks.forEach(([rx, rz, sc], idx) => {
    const i = cliffRockCount + idx;
    const ry = groundHeightAt(chapter.biome, rx, rz);
    dummy.position.set(rx, ry + 1.15 * sc, rz);
    dummy.rotation.set(idx * 0.35, idx * 1.1, 0);
    dummy.scale.set(sc * 1.25, sc * 0.88, sc * 1.08);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    cVar.set('#ffffff').offsetHSL(0, 0, ((idx % 3) - 1) * 0.05);
    rockInst.setColorAt(i, cVar);
    colliders.push({ x: rx, z: rz, radius: 3.9 * sc, height: 4.5 * sc, kind: 'rock' });

    for (let t = 0; t < 3; t++) {
      const tIdx = cliffRockCount + safeFieldRocks.length + idx * 3 + t;
      const tang = idx * 1.7 + t * 2.1;
      const tx = rx + Math.cos(tang) * (3.6 * sc);
      const tz = rz + Math.sin(tang) * (3.6 * sc);
      const ty = groundHeightAt(chapter.biome, tx, tz);
      const tsc = sc * (0.34 + t * 0.09);
      dummy.position.set(tx, ty + 0.48 * tsc, tz);
      dummy.rotation.set(t * 0.6, tang, t * 0.4);
      dummy.scale.set(tsc, tsc * 0.65, tsc * 1.15);
      dummy.updateMatrix();
      rockInst.setMatrixAt(tIdx, dummy.matrix);
      cVar.set('#e5e7eb').offsetHSL(0, 0, -0.06 * t);
      rockInst.setColorAt(tIdx, cVar);
    }
  });
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  scene.add(rockInst);
  disposables.push(rockTex, rockBump, rockGeo, rockMat);

  // 5. Lush 20x Forest Groves, Multi-Species Botanical Trees, Wild Bushes & 2600 Swinging Grass Tufts
  const treeCoords: [number, number, number][] = [];
  // Create 10 natural forest clusters + scattered field trees across the open front
  const groveCenters: [number, number][] = [];
  for (let g = 0; g < 12; g++) {
    const gx = (rng() - 0.5) * chapter.arenaRadius * 1.45;
    const gz = (rng() - 0.5) * chapter.arenaRadius * 1.45;
    if (isSpotSafe(gx, gz, 18)) groveCenters.push([gx, gz]);
  }
  for (const [gx, gz] of groveCenters) {
    const countInGrove = 10 + Math.floor(rng() * 8);
    for (let k = 0; k < countInGrove; k++) {
      const ang = rng() * Math.PI * 2;
      const d = 6 + rng() * 38;
      const tx = gx + Math.cos(ang) * d;
      const tz = gz + Math.sin(ang) * d;
      if (!isSpotSafe(tx, tz, 9)) continue;
      treeCoords.push([tx, tz, 1.05 + rng() * 0.55]);
      if (treeCoords.length >= 185) break;
    }
    if (treeCoords.length >= 185) break;
  }
  for (let i = 0; i < 80 && treeCoords.length < 210; i++) {
    const tx = (rng() - 0.5) * chapter.arenaRadius * 1.5;
    const tz = (rng() - 0.5) * chapter.arenaRadius * 1.5;
    if (!isSpotSafe(tx, tz, 10)) continue;
    treeCoords.push([tx, tz, 1.2 + rng() * 0.75]);
  }

  if (treeCoords.length > 0) {
    const barkStyle =
      chapter.biome === 'desert_gorge'
        ? 'palm'
        : chapter.biome === 'blizzard_radar'
          ? 'pine'
          : chapter.biome === 'volcanic_citadel' || chapter.biome === 'ash_foundry'
            ? 'charred'
            : 'oak';
    const { map: barkTex, bumpMap: barkBump } = createBarkTexture(maxAniso, barkStyle);
    const trunkMat = new THREE.MeshStandardMaterial({
      map: barkTex,
      bumpMap: barkBump,
      bumpScale: 0.22,
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.02,
    });

    const leafTex = createBotanicalBranchTexture(chapter.biome, maxAniso);
    const foliageMat = new THREE.MeshStandardMaterial({
      map: leafTex,
      alphaTest: 0.38,
      side: THREE.DoubleSide,
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.02,
    });
    foliageMat.customProgramCacheKey = () => 'tank-foliage-wind-v1';
    foliageMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windUniform;
      shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float windPhase = transformed.x * 0.85 + transformed.z * 0.75;
         #ifdef USE_INSTANCING
           windPhase += instanceMatrix[3][0] * 0.35 + instanceMatrix[3][2] * 0.28;
         #endif
         float windStrength = max(0.0, transformed.y - 1.6) * 0.028;
         transformed.x += sin(uWindTime * 1.65 + windPhase) * windStrength;
         transformed.z += cos(uWindTime * 1.3 + windPhase * 1.2) * windStrength * 0.7;`
      );
    };

    const foliageDepthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: leafTex,
      alphaTest: 0.38,
    });

    // Build Unified Curved Skeleton (Trunk + Root Buttresses + Anchored Limbs) & Sculpted Foliage Crown per Biome
    const trunkParts: THREE.BufferGeometry[] = [];
    const foliageParts: THREE.BufferGeometry[] = [];

    if (chapter.biome === 'desert_gorge') {
      // Curved Arching Oasis Date Palm Trunk
      trunkParts.push(
        createTaperedBranchGeometry(
          [
            new THREE.Vector3(0, -0.25, 0),
            new THREE.Vector3(0.18, 1.4, 0.08),
            new THREE.Vector3(0.45, 3.2, 0.18),
            new THREE.Vector3(0.55, 5.15, 0.22),
          ],
          0.36,
          0.16,
          12,
          8,
          true
        )
      );
      // 11 Arched Feather Fronds in 2 Whorls at Crown Top (0.55, 5.15, 0.22)
      for (let w = 0; w < 2; w++) {
        const count = w === 0 ? 7 : 4;
        const tilt = w === 0 ? 1.15 : 0.62;
        for (let f = 0; f < count; f++) {
          const ang = (f * Math.PI * 2) / count + w * 0.45;
          const frond = createCurvedFoliageCard(1.85, 3.6, 2, 7, 1.25, 0.16);
          frond.translate(0, 1.8, 0);
          frond.rotateX(tilt);
          frond.rotateY(ang);
          frond.translate(0.55, 5.05, 0.22);
          foliageParts.push(frond);
        }
      }
    } else if (chapter.biome === 'blizzard_radar') {
      // Tall Tapering Alpine Spruce Trunk + 4 Lower Stub Branches
      trunkParts.push(
        createTaperedBranchGeometry(
          [
            new THREE.Vector3(0, -0.25, 0),
            new THREE.Vector3(0.06, 2.2, -0.04),
            new THREE.Vector3(-0.04, 4.8, 0.04),
            new THREE.Vector3(0, 6.7, 0),
          ],
          0.34,
          0.07,
          10,
          8,
          true
        )
      );
      // 5 Tiered Conical Whorls of Snow-Dusted Pine Boughs + Spire Crown
      const tiers: [number, number, number, number][] = [
        [1.95, 2.65, 7, 1.05],
        [2.95, 2.25, 7, 1.02],
        [3.95, 1.85, 6, 0.96],
        [4.9, 1.4, 6, 0.88],
        [5.75, 0.95, 5, 0.72],
      ];
      tiers.forEach(([yBase, len, cnt, droop], tIdx) => {
        for (let b = 0; b < cnt; b++) {
          const ang = (b * Math.PI * 2) / cnt + tIdx * 0.52;
          const card = createCurvedFoliageCard(len * 0.92, len, 2, 4, 0.45, 0.14);
          card.translate(0, len * 0.46, 0);
          card.rotateX(droop);
          card.rotateY(ang);
          card.translate(0, yBase, 0);
          foliageParts.push(card);
        }
      });
      // Vertical crossed spire needle tip
      for (let s = 0; s < 2; s++) {
        const spire = createCurvedFoliageCard(1.1, 1.65, 2, 3, 0.05, 0.08);
        spire.rotateY(s * (Math.PI / 2));
        spire.translate(0, 6.45, 0);
        foliageParts.push(spire);
      }
    } else {
      // Deciduous Oak / Warzone Tree: Gnarled Curved Bole + 4 Anchored Forked Limbs
      trunkParts.push(
        createTaperedBranchGeometry(
          [
            new THREE.Vector3(0, -0.25, 0),
            new THREE.Vector3(0.12, 1.25, -0.06),
            new THREE.Vector3(-0.08, 2.65, 0.1),
            new THREE.Vector3(0.04, 4.15, 0.02),
          ],
          0.38,
          0.13,
          10,
          8,
          true
        )
      );
      const limbSpecs: [number, number, number, number][] = [
        [2.4, 0.25, 1.45, 1.8],
        [2.75, 2.3, 1.35, 1.65],
        [2.6, 4.15, 1.4, 1.7],
        [3.25, 5.4, 1.05, 1.5],
      ];
      limbSpecs.forEach(([yStart, ang, reach, rise]) => {
        const dx = Math.cos(ang);
        const dz = Math.sin(ang);
        trunkParts.push(
          createTaperedBranchGeometry(
            [
              new THREE.Vector3(dx * 0.06, yStart, dz * 0.06),
              new THREE.Vector3(dx * reach * 0.55, yStart + rise * 0.52, dz * reach * 0.55),
              new THREE.Vector3(dx * reach, yStart + rise, dz * reach),
            ],
            0.14,
            0.045,
            6,
            6,
            false
          )
        );
      });

      // 16 Overlapping Convex-Cupped Botanical Leaf Spray Clusters across Boughs + Crown Apex
      const sprayAnchors: [number, number, number, number, number][] = [
        [0, 5.15, 0, 3.1, 0.35],
        [1.15, 4.1, 0.35, 2.75, 0.85],
        [-1.05, 4.2, 0.65, 2.65, 0.82],
        [0.1, 3.95, -1.15, 2.75, 0.88],
        [-0.45, 4.8, -0.7, 2.4, 0.55],
        [0.75, 4.9, 0.65, 2.35, 0.52],
        [-1.35, 3.45, -0.4, 2.45, 1.02],
        [1.25, 3.5, -0.65, 2.4, 1.0],
      ];
      const crownCenter = new THREE.Vector3(0, 4.25, 0);
      const tmpN = new THREE.Vector3();

      sprayAnchors.forEach(([ax, ay, az, size, tilt], idx) => {
        // Orthogonal crossed curved pair per anchor so canopy has full 3D depth from every angle
        for (let p = 0; p < 2; p++) {
          const card = createCurvedFoliageCard(size, size, 3, 3, 0.14, 0.28);
          card.rotateX(p === 0 ? tilt : -tilt * 0.65);
          card.rotateY(idx * 0.9 + p * (Math.PI / 2));
          card.translate(ax, ay, az);

          // Sphere-bent normals + inner-core ambient occlusion for volumetric sunlit tree shading
          const cPos = card.attributes.position as THREE.BufferAttribute;
          const cNorm = card.attributes.normal as THREE.BufferAttribute;
          const cCol = card.attributes.color as THREE.BufferAttribute;
          for (let v = 0; v < cPos.count; v++) {
            tmpN.set(cPos.getX(v), cPos.getY(v), cPos.getZ(v)).sub(crownCenter);
            const distFromCore = tmpN.length();
            tmpN.normalize();
            cNorm.setXYZ(v, tmpN.x, tmpN.y, tmpN.z);
            const ao = THREE.MathUtils.clamp(0.54 + distFromCore * 0.22, 0.54, 1.0);
            cCol.setXYZ(v, ao, ao, ao);
          }
          foliageParts.push(card);
        }
      });
    }

    const trunkGeo = mergeGeometries(trunkParts, false);
    trunkParts.forEach((g) => g.dispose());
    const foliageGeo = mergeGeometries(foliageParts, false);
    foliageParts.forEach((g) => g.dispose());

    if (trunkGeo && foliageGeo) {
      const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
      trunkInst.castShadow = !isSoftwareGl;
      trunkInst.receiveShadow = !isSoftwareGl;

      const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCoords.length);
      foliageInst.castShadow = !isSoftwareGl;
      foliageInst.receiveShadow = !isSoftwareGl;
      foliageInst.customDepthMaterial = foliageDepthMat;

      treeCoords.forEach(([tx, tz, sc], idx) => {
        const ty = groundHeightAt(chapter.biome, tx, tz);
        const hScale = sc * (0.92 + ((idx * 7) % 5) * 0.05);
        dummy.position.set(tx, ty, tz);
        dummy.rotation.set(((idx % 3) - 1) * 0.04, idx * 1.15, ((idx % 2 === 0 ? 1 : -1)) * 0.035);
        dummy.scale.set(sc, hScale, sc);
        dummy.updateMatrix();
        trunkInst.setMatrixAt(idx, dummy.matrix);
        foliageInst.setMatrixAt(idx, dummy.matrix);

        // Rich natural botanical hue/lightness tint variation across tree grove
        cVar.set('#ffffff').offsetHSL(((idx % 7) - 3) * 0.015, ((idx % 3) - 1) * 0.04, ((idx % 5) - 2) * 0.045);
        foliageInst.setColorAt(idx, cVar);
      });

      trunkInst.instanceMatrix.needsUpdate = true;
      trunkInst.computeBoundingSphere();
      foliageInst.instanceMatrix.needsUpdate = true;
      if (foliageInst.instanceColor) foliageInst.instanceColor.needsUpdate = true;
      foliageInst.computeBoundingSphere();

      scene.add(trunkInst, foliageInst);
      disposables.push(barkTex, barkBump, trunkGeo, trunkMat, leafTex, foliageGeo, foliageMat, foliageDepthMat);
    }
  }

  // Lush Wild Bushes & Shrubs + 2600 Swinging Green Grass Clusters across the Open Frontline!
  if (chapter.biome !== 'volcanic_citadel') {
    const bushTex = createBotanicalBranchTexture(chapter.biome, maxAniso);
    const bushCards: THREE.BufferGeometry[] = [];
    for (let b = 0; b < 5; b++) {
      const bCard = createCurvedFoliageCard(2.1, 1.85, 2, 2, 0.2, 0.22);
      bCard.translate(0, 0.78, 0);
      bCard.rotateX(0.35);
      bCard.rotateY((b * Math.PI * 2) / 5);
      bushCards.push(bCard);
    }
    const bushGeo = mergeGeometries(bushCards, false);
    bushCards.forEach((g) => g.dispose());
    if (bushGeo) {
      const bushMat = new THREE.MeshStandardMaterial({
        map: bushTex,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        vertexColors: true,
        roughness: 0.88,
      });
      const bushCount = 210;
      const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
      bushInst.castShadow = !isSoftwareGl;
      bushInst.receiveShadow = !isSoftwareGl;
      let placed = 0;
      for (let i = 0; i < 380 && placed < bushCount; i++) {
        const bx = (rng() - 0.5) * chapter.arenaRadius * 1.5;
        const bz = (rng() - 0.5) * chapter.arenaRadius * 1.5;
        if (!isSpotSafe(bx, bz, 6)) continue;
        const by = groundHeightAt(chapter.biome, bx, bz);
        const sc = 0.75 + rng() * 0.75;
        dummy.position.set(bx, by - 0.08, bz);
        dummy.rotation.set(0, rng() * Math.PI * 2, 0);
        dummy.scale.set(sc, sc * 0.85, sc);
        dummy.updateMatrix();
        bushInst.setMatrixAt(placed, dummy.matrix);
        cVar.set('#ffffff').offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.14);
        bushInst.setColorAt(placed, cVar);
        placed++;
      }
      bushInst.count = placed;
      bushInst.instanceMatrix.needsUpdate = true;
      if (bushInst.instanceColor) bushInst.instanceColor.needsUpdate = true;
      bushInst.computeBoundingSphere();
      scene.add(bushInst);
      disposables.push(bushTex, bushGeo, bushMat);
    }
  }

  // Dense Green Meadow & Wild Grass Carpet (2,600 Instanced Swinging Crossed Grass Tufts)
  const scrubCount = 2600;
  const grassTex = createGrassTuftTexture(chapter.biome, maxAniso);
  const grassCards: THREE.BufferGeometry[] = [];
  for (let p = 0; p < 3; p++) {
    const gCard = new THREE.PlaneGeometry(1.75, 1.35, 1, 2);
    gCard.translate(0, 0.62, 0);
    gCard.rotateX(0.18);
    gCard.rotateY((p * Math.PI) / 3);
    grassCards.push(gCard.toNonIndexed());
    gCard.dispose();
  }
  const scrubGeo = mergeGeometries(grassCards, false) || new THREE.PlaneGeometry(1.5, 1.1);
  grassCards.forEach((g) => g.dispose());

  const scrubMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    alphaTest: 0.32,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  scrubMat.customProgramCacheKey = () => 'tank-grass-wind-v1';
  scrubMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float gPhase = transformed.x * 1.4 + transformed.z * 1.1;
       #ifdef USE_INSTANCING
         gPhase += instanceMatrix[3][0] * 0.5 + instanceMatrix[3][2] * 0.4;
       #endif
       float gAmp = max(0.0, transformed.y) * 0.095;
       transformed.x += sin(uWindTime * 2.1 + gPhase) * gAmp;`
    );
  };

  const scrubInst = new THREE.InstancedMesh(scrubGeo, scrubMat, scrubCount);
  let grassPlaced = 0;
  for (let i = 0; i < scrubCount * 1.4 && grassPlaced < scrubCount; i++) {
    const sx = (rng() - 0.5) * chapter.arenaRadius * 1.65;
    const sz = (rng() - 0.5) * chapter.arenaRadius * 1.65;
    if (Math.abs(sx) < 6.4 || (Math.abs(sz - 6) < 6.0 && Math.abs(sx) < chapter.arenaRadius * 0.78)) continue;
    if (chapter.biome === 'twilight_bridge' && Math.abs(sz) < 22) continue;
    const sy = groundHeightAt(chapter.biome, sx, sz);
    const sc = 0.85 + rng() * 0.85;
    dummy.position.set(sx, sy - 0.05, sz);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    scrubInst.setMatrixAt(grassPlaced, dummy.matrix);
    cVar.set('#ffffff').offsetHSL((rng() - 0.5) * 0.05, 0, (rng() - 0.5) * 0.16);
    scrubInst.setColorAt(grassPlaced, cVar);
    grassPlaced++;
  }
  scrubInst.count = grassPlaced;
  scrubInst.instanceMatrix.needsUpdate = true;
  if (scrubInst.instanceColor) scrubInst.instanceColor.needsUpdate = true;
  scrubInst.computeBoundingSphere();
  scene.add(scrubInst);
  disposables.push(grassTex, scrubGeo, scrubMat);

  // 6. Authentic Multi-Part Dwellings, Residential Houses, Command Quarters, Ribbed Hangars & Perimeter Walls
  const resWallHex =
    chapter.biome === 'desert_gorge'
      ? '#c2ad91'
      : chapter.biome === 'blizzard_radar'
        ? '#94a3b8'
        : '#a89f91';
  const resTexSet = createBuildingTexture(resWallHex, 'residential', maxAniso);
  const resBldgMat = new THREE.MeshStandardMaterial({
    map: resTexSet.map,
    bumpMap: resTexSet.bumpMap,
    bumpScale: 0.14,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    emissiveMap: resTexSet.emissiveMap ?? undefined,
    roughness: 0.86,
    metalness: 0.08,
  });

  const hangarTexSet = createBuildingTexture('#475569', 'hangar', maxAniso);
  const hangarMat = new THREE.MeshStandardMaterial({
    map: hangarTexSet.map,
    bumpMap: hangarTexSet.bumpMap,
    bumpScale: 0.12,
    roughness: 0.52,
    metalness: 0.58,
  });
  const roofTileMat = new THREE.MeshStandardMaterial({
    color: chapter.biome === 'desert_gorge' ? 0x9a3412 : chapter.biome === 'blizzard_radar' ? 0x1e293b : 0x7c2d12,
    roughness: 0.78,
    metalness: 0.16,
  });
  const trimConcreteMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8, metalness: 0.22 });
  const sandbagMat = new THREE.MeshStandardMaterial({ color: 0xa1885f, roughness: 0.92, metalness: 0.02 });
  disposables.push(
    resTexSet.map,
    resTexSet.bumpMap,
    resBldgMat,
    hangarTexSet.map,
    hangarTexSet.bumpMap,
    hangarMat,
    roofTileMat,
    trimConcreteMat,
    sandbagMat
  );
  if (resTexSet.emissiveMap) disposables.push(resTexSet.emissiveMap);

  // Seeded Multi-Part Houses & Town Villages across the 20x Frontline
  const bldgSpots: [number, number, number][] = [];
  for (let i = 0; i < 48 && bldgSpots.length < 18; i++) {
    const bx = (rng() - 0.5) * chapter.arenaRadius * 1.35;
    const bz = (rng() - 0.5) * chapter.arenaRadius * 1.35;
    if (!isSpotSafe(bx, bz, 18)) continue;
    bldgSpots.push([bx, bz, (rng() - 0.5) * Math.PI]);
  }

  for (const [bx, bz, rot] of bldgSpots) {
    const by = groundHeightAt(chapter.biome, bx, bz);
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    bg.rotation.y = rot;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.7, 8.4), trimConcreteMat);
    plinth.position.y = 0.35;
    plinth.receiveShadow = !isSoftwareGl;
    bg.add(plinth);

    const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(9.2, 6.2, 7.6), resBldgMat);
    mainBlock.position.y = 3.8;
    mainBlock.castShadow = !isSoftwareGl;
    mainBlock.receiveShadow = !isSoftwareGl;
    bg.add(mainBlock);

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-5.1, 0);
    gableShape.lineTo(5.1, 0);
    gableShape.lineTo(0, 2.25);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 8.6, bevelEnabled: false });
    gableGeo.translate(0, 0, -4.3);
    const pitchedRoof = new THREE.Mesh(gableGeo, roofTileMat);
    pitchedRoof.position.y = 6.9;
    pitchedRoof.castShadow = !isSoftwareGl;
    bg.add(pitchedRoof);

    const porch = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.3, 2.1), trimConcreteMat);
    porch.position.set(0, 2.95, 4.7);
    bg.add(porch);
    for (const px of [-1.7, 1.7]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.5, 8), trimConcreteMat);
      col.position.set(px, 1.65, 5.5);
      bg.add(col);
    }
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.28, 1.7), trimConcreteMat);
    balcony.position.set(0, 3.6, 4.5);
    bg.add(balcony);

    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.95), trimConcreteMat);
    chimney.position.set(2.4, 8.2, -1.6);
    bg.add(chimney);
    const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.25, 10), trimConcreteMat);
    waterTank.position.set(-2.1, 7.8, 1.5);
    bg.add(waterTank);

    const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.3, 11.2), trimConcreteMat);
    wallL.position.set(-6.0, 0.65, 0.4);
    const wallR = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.3, 11.2), trimConcreteMat);
    wallR.position.set(6.0, 0.65, 0.4);
    bg.add(wallL, wallR);

    scene.add(bg);
    colliders.push({ x: bx, z: bz, radius: 5.9, height: 8.5, kind: 'bunker_wall' });
  }

  // Forward Military Airfield & Motor-Pool Ribbed Steel Hangars (up to 5 compounds)
  let hangarsPlaced = 0;
  for (let i = 0; i < 20 && hangarsPlaced < 5; i++) {
    const hx = (rng() - 0.5) * chapter.arenaRadius * 1.2;
    const hz = (rng() - 0.5) * chapter.arenaRadius * 1.2;
    if (!isSpotSafe(hx, hz, 18)) continue;
    hangarsPlaced++;
    const hy = groundHeightAt(chapter.biome, hx, hz);
    const hg = new THREE.Group();
    hg.position.set(hx, hy, hz);
    hg.rotation.y = (rng() - 0.5) * Math.PI;

    const vaultGeo = new THREE.CylinderGeometry(4.8, 4.8, 10.8, 18, 1, false, 0, Math.PI);
    vaultGeo.rotateZ(Math.PI / 2);
    vaultGeo.rotateY(Math.PI / 2);
    const vault = new THREE.Mesh(vaultGeo, hangarMat);
    vault.position.y = 0.2;
    vault.castShadow = !isSoftwareGl;
    vault.receiveShadow = !isSoftwareGl;
    hg.add(vault);

    for (let r = -2; r <= 2; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(4.92, 0.16, 6, 18, Math.PI), trimConcreteMat);
      rib.position.set(0, 0.2, r * 2.4);
      hg.add(rib);
    }

    const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.6, 0.4), trimConcreteMat);
    bayDoor.position.set(0, 1.8, 5.2);
    hg.add(bayDoor);

    scene.add(hg);
    colliders.push({ x: hx, z: hz, radius: 5.6, height: 5.2, kind: 'bunker_wall' });
  }

  // Guard Watchtowers across Tactical Junctions (6 towers)
  for (let i = 0; i < 12; i++) {
    const tx = (rng() - 0.5) * chapter.arenaRadius * 1.3;
    const tz = (rng() - 0.5) * chapter.arenaRadius * 1.3;
    if (!isSpotSafe(tx, tz, 14)) continue;
    const ty = groundHeightAt(chapter.biome, tx, tz);
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    for (const lx of [-1.2, 1.2]) {
      for (const lz of [-1.2, 1.2]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.5, 6), trimConcreteMat);
        leg.position.set(lx, 2.75, lz);
        leg.castShadow = !isSoftwareGl;
        tg.add(leg);
      }
    }
    const cab = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.1, 3.2), resBldgMat);
    cab.position.y = 6.4;
    cab.castShadow = !isSoftwareGl;
    tg.add(cab);
    const capRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 3.8), trimConcreteMat);
    capRoof.position.y = 7.6;
    tg.add(capRoof);
    scene.add(tg);
    colliders.push({ x: tx, z: tz, radius: 2.1, height: 7.8, kind: 'bunker_wall' });
  }

  // Concrete Jersey Barriers & Highway Checkpoints
  const barrierMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.84, metalness: 0.14 });
  const barrierGeo = new THREE.BoxGeometry(3.6, 1.1, 0.78);
  const barrierSpots: [number, number, number][] = [
    [-12, 220, 0.06],
    [12, 210, -0.06],
    [-12, 95, 0.04],
    [12, 90, -0.04],
    [-12, -95, 0.12],
    [12, -100, -0.12],
    [-110, 16, Math.PI / 2],
    [115, -4, Math.PI / 2],
    [-240, 16, Math.PI / 2],
    [240, -4, Math.PI / 2],
  ];
  const barrierInst = new THREE.InstancedMesh(barrierGeo, barrierMat, barrierSpots.length);
  barrierInst.castShadow = !isSoftwareGl;
  barrierInst.receiveShadow = !isSoftwareGl;
  barrierSpots.forEach(([bx, bz, rot], idx) => {
    const by = groundHeightAt(chapter.biome, bx, bz);
    dummy.position.set(bx, by + 0.52, bz);
    dummy.rotation.set(0, rot, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    barrierInst.setMatrixAt(idx, dummy.matrix);
    colliders.push({ x: bx, z: bz, radius: 1.9, height: 1.3, kind: 'bunker_wall' });
  });
  barrierInst.instanceMatrix.needsUpdate = true;
  barrierInst.computeBoundingSphere();
  scene.add(barrierInst);
  disposables.push(barrierGeo, barrierMat);

  // Frontline Sandbag Trenches & Tank Revetment Lines (12 fortified positions across no-man's-land)
  const bagGeo = new THREE.BoxGeometry(1.3, 0.48, 0.74);
  for (let i = 0; i < 16; i++) {
    const sx = (rng() - 0.5) * chapter.arenaRadius * 1.25;
    const sz = (rng() - 0.5) * chapter.arenaRadius * 1.25;
    if (!isSpotSafe(sx, sz, 12)) continue;
    const sy = groundHeightAt(chapter.biome, sx, sz);
    const sg = new THREE.Group();
    sg.position.set(sx, sy, sz);
    sg.rotation.y = (rng() - 0.5) * Math.PI;
    for (let row = 0; row < 2; row++) {
      for (let col = -2; col <= 2; col++) {
        const bag = new THREE.Mesh(bagGeo, sandbagMat);
        bag.position.set(col * 1.3 + row * 0.25, 0.24 + row * 0.44, 0);
        bag.castShadow = !isSoftwareGl;
        sg.add(bag);
      }
    }
    scene.add(sg);
    colliders.push({ x: sx, z: sz, radius: 3.1, height: 1.2, kind: 'bunker_wall' });
  }
  disposables.push(bagGeo);

  // Pre-Existing Artillery Shell Craters Scarred Across No-Man's-Land (Real Warzone Terrain)
  const warCraterGeo = new THREE.RingGeometry(0.4, 3.8, 16);
  warCraterGeo.rotateX(-Math.PI / 2);
  const warCraterMat = new THREE.MeshBasicMaterial({
    color: 0x0f0e0c,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const warCraterInst = new THREE.InstancedMesh(warCraterGeo, warCraterMat, 32);
  for (let i = 0; i < 32; i++) {
    const cx = (rng() - 0.5) * chapter.arenaRadius * 1.3;
    const cz = (rng() - 0.5) * chapter.arenaRadius * 1.3;
    const cy = groundHeightAt(chapter.biome, cx, cz);
    const sc = 0.8 + rng() * 1.4;
    dummy.position.set(cx, cy + 0.12, cz);
    dummy.rotation.set(0, rng() * Math.PI, 0);
    dummy.scale.set(sc, 1, sc * 0.88);
    dummy.updateMatrix();
    warCraterInst.setMatrixAt(i, dummy.matrix);
  }
  warCraterInst.instanceMatrix.needsUpdate = true;
  warCraterInst.computeBoundingSphere();
  scene.add(warCraterInst);
  disposables.push(warCraterGeo, warCraterMat);

  // Anti-Tank Steel Czech Hedgehogs along Frontline Approaches
  const steelRustMat = new THREE.MeshStandardMaterial({ color: 0x3f332c, roughness: 0.65, metalness: 0.72 });
  const beamGeo = new THREE.BoxGeometry(0.24, 2.5, 0.24);
  for (let i = 0; i < 16; i++) {
    const hx = (rng() - 0.5) * chapter.arenaRadius * 1.25;
    const hz = (rng() - 0.5) * chapter.arenaRadius * 1.25;
    if (!isSpotSafe(hx, hz, 10)) continue;
    const hy = groundHeightAt(chapter.biome, hx, hz);
    const hg = new THREE.Group();
    hg.position.set(hx, hy + 0.9, hz);
    for (let b = 0; b < 3; b++) {
      const beam = new THREE.Mesh(beamGeo, steelRustMat);
      beam.rotation.set(b === 0 ? 0.68 : -0.68, (b * Math.PI) / 3, 0.55);
      beam.castShadow = !isSoftwareGl;
      hg.add(beam);
    }
    scene.add(hg);
    colliders.push({ x: hx, z: hz, radius: 1.5, height: 2.0, kind: 'bunker_wall' });
  }
  disposables.push(beamGeo, steelRustMat);

  // 7. Blackened Smoking Tank Wrecks across the Battlefield (9 burning hulls!)
  for (let i = 0; i < 12 && wreckSmokeSpots.length < 9; i++) {
    const wx = (rng() - 0.5) * chapter.arenaRadius * 1.25;
    const wz = (rng() - 0.5) * chapter.arenaRadius * 1.25;
    if (!isSpotSafe(wx, wz, 14)) continue;
    const wy = groundHeightAt(chapter.biome, wx, wz);
    const wreck = buildCompositeTankMesh({
      hullColor: 0x1c1917,
      accentColor: 0x292524,
      scale: 0.98,
      role: 'striker',
      isSoftwareGl,
      maxAniso,
    });
    wreck.root.position.set(wx, wy, wz);
    wreck.hullGroup.rotation.set(0.08, rng() * Math.PI * 2, -0.11);
    wreck.turretPivot.rotation.y = rng() * Math.PI;
    scene.add(wreck.root);
    colliders.push({ x: wx, z: wz, radius: 3.1, height: 2.6, kind: 'bunker_wall' });
    wreckSmokeSpots.push({ x: wx, y: wy + 1.8, z: wz });
  }

  // 8. Industrial Fuel Storage Tank Farms
  const structMat = new THREE.MeshStandardMaterial({
    color: chapter.biome === 'ash_foundry' ? 0x64748b : 0x78716c,
    roughness: 0.72,
    metalness: 0.35,
  });
  const hazardStripeMat = new THREE.MeshStandardMaterial({
    color: chapter.biome === 'volcanic_citadel' ? 0xf97316 : 0xeab308,
    emissive: chapter.biome === 'volcanic_citadel' ? 0xea580c : 0x000000,
    emissiveIntensity: chapter.biome === 'volcanic_citadel' ? 1.4 : 0,
    roughness: 0.45,
    metalness: 0.4,
  });
  for (let i = 0; i < 12; i++) {
    const lx = (rng() - 0.5) * chapter.arenaRadius * 1.3;
    const lz = (rng() - 0.5) * chapter.arenaRadius * 1.3;
    if (!isSpotSafe(lx, lz, 14)) continue;
    const ly = groundHeightAt(chapter.biome, lx, lz);
    const g = new THREE.Group();
    g.position.set(lx, ly, lz);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.1, 6.6, 14), structMat);
    cyl.position.y = 3.3;
    cyl.castShadow = !isSoftwareGl;
    cyl.receiveShadow = !isSoftwareGl;
    g.add(cyl);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(2.8, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), structMat);
    cap.position.y = 6.6;
    g.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.55, 14), hazardStripeMat);
    band.position.y = 4.6;
    g.add(band);
    scene.add(g);
    colliders.push({ x: lx, z: lz, radius: 3.3, height: 6.8, kind: 'silo' });
  }
  disposables.push(structMat, hazardStripeMat);

  // 9. Combined-Arms Aerial Patrol Helicopters Sweeping Wide Over the 20x Frontline
  for (let h = 0; h < 3; h++) {
    const heli = buildPatrolHelicopter(isSoftwareGl);
    scene.add(heli.group);
    helicopters.push({
      ...heli,
      centerX: (h - 1) * 140,
      centerZ: (h % 2 === 0 ? -1 : 1) * 90,
      radius: 190 + h * 45,
      speed: h % 2 === 0 ? 0.16 : -0.14,
      alt: 46 + h * 12,
      phase: h * ((Math.PI * 2) / 3),
    });
  }

  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry) disposables.push(mesh.geometry);
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m) disposables.push(m);
      }
    }
  });

  return { colliders, disposables, helicopters, wreckSmokeSpots, waterBump, windUniform };
}
