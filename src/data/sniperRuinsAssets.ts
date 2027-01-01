import * as THREE from 'three';
import type { SniperChapterSpec, SniperWorldThemeId } from '../types/sniperRuins3d';

export type EnemyRole = 'rifleman' | 'rusher' | 'officer' | 'countersniper' | 'boss_sniper';

export interface WallCollider {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  blockMove: boolean;
  blockBullets: boolean;
}

export interface WalkableSurface {
  kind: 'flat' | 'ramp';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
  axis?: 'x' | 'z';
  yStart?: number;
  yEnd?: number;
}

export interface EnemySpawnSlot {
  x: number;
  y: number;
  z: number;
  roleHint: 'ground' | 'perch';
  patrolRadius: number;
}

export interface ObjectiveSpot {
  id: string;
  x: number;
  y: number;
  z: number;
  label: string;
  labelAr: string;
  completed: boolean;
  mesh: THREE.Group;
  beacon: THREE.Mesh;
}

export interface ExplosiveBarrelProp {
  id: string;
  x: number;
  y: number;
  z: number;
  exploded: boolean;
  mesh: THREE.Group;
}

export interface SmokePlumeItem {
  sprite: THREE.Sprite;
  baseY: number;
  speed: number;
  phase: number;
}

export interface FireLightItem {
  light: THREE.PointLight;
  baseIntensity: number;
  phase: number;
}

export interface BuiltSniperWorld {
  wallColliders: WallCollider[];
  walkableSurfaces: WalkableSurface[];
  enemySpawns: EnemySpawnSlot[];
  objectiveSpots: ObjectiveSpot[];
  barrels: ExplosiveBarrelProp[];
  particleSystem: THREE.Points;
  smokePlumes: SmokePlumeItem[];
  fireLights: FireLightItem[];
  skyMesh: THREE.Mesh;
  arenaRadius: number;
  playerSpawn: THREE.Vector3;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[]; textures: THREE.Texture[] };
}

export interface BuiltSoldierRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headMesh: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  weaponPivot: THREE.Group;
  scopeGlint: THREE.Mesh | null;
  thermalMaterials: THREE.MeshStandardMaterial[];
  originalColors: THREE.Color[];
  headOffsetY: number;
  headRadius: number;
  bodyOffsetY: number;
  bodyRadius: number;
  disposables: { geometries: THREE.BufferGeometry[]; materials: THREE.Material[] };
}

function createRng(seedInput: number) {
  let s = (Math.abs(Math.floor(seedInput)) || 194211) >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createSmokeSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(35, 34, 36, 0.58)');
  grad.addColorStop(0.5, 'rgba(48, 46, 48, 0.28)');
  grad.addColorStop(1, 'rgba(48, 46, 48, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.48)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

function createWallTextures(theme: SniperWorldThemeId, maxAniso: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = 256;
  bump.height = 256;
  const bCtx = bump.getContext('2d')!;

  const rng = createRng(theme.length * 1301 + theme.charCodeAt(0) * 17);

  if (theme === 'desert_canyon') {
    ctx.fillStyle = '#B89566';
    ctx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#606060';
    bCtx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 10; r++) {
      const off = r % 2 === 0 ? 0 : 22;
      for (let c = -1; c < 7; c++) {
        const v = Math.floor((rng() - 0.5) * 26);
        ctx.fillStyle = `rgb(${194 + v},${158 + Math.floor(v * 0.8)},${108 + Math.floor(v * 0.6)})`;
        ctx.fillRect(c * 44 + off + 2, r * 26 + 2, 40, 22);
        const bv = 150 + Math.floor(rng() * 75);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(c * 44 + off + 2, r * 26 + 2, 40, 22);
      }
    }
  } else if (theme === 'mediterranean_coast') {
    ctx.fillStyle = '#B8B09E';
    ctx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#646464';
    bCtx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 12; r++) {
      const off = r % 2 === 0 ? 0 : 18;
      for (let c = -1; c < 8; c++) {
        const v = Math.floor((rng() - 0.5) * 24);
        ctx.fillStyle = `rgb(${208 + v},${198 + v},${178 + v})`;
        ctx.fillRect(c * 36 + off + 2, r * 22 + 2, 33, 19);
        const bv = 160 + Math.floor(rng() * 70);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(c * 36 + off + 2, r * 22 + 2, 33, 19);
      }
    }
  } else if (theme === 'modern_urban') {
    ctx.fillStyle = '#6A6F75';
    ctx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, 0, 256, 256);
    // Concrete panel joints
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = Math.floor((rng() - 0.5) * 20);
        ctx.fillStyle = `rgb(${124 + v},${128 + v},${132 + v})`;
        ctx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
        bCtx.fillStyle = '#C8C8C8';
        bCtx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
      }
    }
  } else if (theme === 'jungle_monsoon') {
    ctx.fillStyle = '#4B5244';
    ctx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#404040';
    bCtx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 10; r++) {
      const off = r % 2 === 0 ? 0 : 20;
      for (let c = -1; c < 8; c++) {
        const moss = rng() > 0.55;
        const v = Math.floor((rng() - 0.5) * 26);
        ctx.fillStyle = moss
          ? `rgb(${76 + v},${98 + v},${64 + v})`
          : `rgb(${98 + v},${94 + v},${84 + v})`;
        ctx.fillRect(c * 40 + off + 2, r * 26 + 2, 37, 23);
        const bv = 140 + Math.floor(rng() * 80);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(c * 40 + off + 2, r * 26 + 2, 37, 23);
      }
    }
  } else if (theme === 'mountain_snow') {
    ctx.fillStyle = '#626C78';
    ctx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#4A4A4A';
    bCtx.fillRect(0, 0, 256, 256);
    for (let r = 0; r < 12; r++) {
      const off = r % 2 === 0 ? 0 : 18;
      for (let c = -1; c < 8; c++) {
        const snow = rng() > 0.72;
        const v = Math.floor((rng() - 0.5) * 22);
        ctx.fillStyle = snow
          ? `rgb(${210 + v * 0.4},${220 + v * 0.4},${232 + v * 0.4})`
          : `rgb(${108 + v},${116 + v},${126 + v})`;
        ctx.fillRect(c * 36 + off + 2, r * 22 + 2, 33, 19);
        const bv = 155 + Math.floor(rng() * 75);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(c * 36 + off + 2, r * 22 + 2, 33, 19);
      }
    }
  } else {
    // Classic weathered Stalingrad / foundry brick
    const isFire = theme === 'factory_firestorm';
    ctx.fillStyle = isFire ? '#44261E' : '#5E382E';
    ctx.fillRect(0, 0, 256, 256);
    bCtx.fillStyle = '#3A3A3A';
    bCtx.fillRect(0, 0, 256, 256);
    const rows = 16;
    const cols = 8;
    const bh = 256 / rows;
    const bw = 256 / cols;
    for (let r = 0; r < rows; r++) {
      const offset = r % 2 === 0 ? 0 : bw * 0.5;
      for (let c = -1; c <= cols; c++) {
        const x = c * bw + offset;
        const y = r * bh;
        const shade = Math.floor((rng() - 0.5) * 34);
        ctx.fillStyle = `rgb(${Math.max(45, Math.min(155, (isFire ? 114 : 122) + shade))},${Math.max(
          30,
          Math.min(100, 62 + Math.floor(shade * 0.6))
        )},${Math.max(26, Math.min(86, 50 + Math.floor(shade * 0.5)))})`;
        ctx.fillRect(x + 2, y + 2, bw - 3, bh - 3);
        const bv = 150 + Math.floor(rng() * 85);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x + 2, y + 2, bw - 3, bh - 3);
      }
    }
  }

  // Soot, frost, sand weathering
  for (let i = 0; i < 20; i++) {
    const sx = rng() * 256;
    const sy = rng() * 256;
    const sr = 14 + rng() * 36;
    const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    if ((theme === 'stalingrad_winter' || theme === 'mountain_snow' || theme === 'rail_night') && i % 3 === 0) {
      grad.addColorStop(0, 'rgba(226, 236, 245, 0.34)');
      grad.addColorStop(1, 'rgba(226, 236, 245, 0)');
    } else if (theme === 'desert_canyon') {
      grad.addColorStop(0, 'rgba(224, 190, 132, 0.25)');
      grad.addColorStop(1, 'rgba(224, 190, 132, 0)');
    } else {
      grad.addColorStop(0, 'rgba(18, 16, 15, 0.36)');
      grad.addColorStop(1, 'rgba(18, 16, 15, 0)');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createGroundTextures(theme: SniperWorldThemeId, maxAniso: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const bump = document.createElement('canvas');
  bump.width = 512;
  bump.height = 512;
  const bCtx = bump.getContext('2d')!;
  const rng = createRng(7741 + theme.length * 37);

  if (theme === 'desert_canyon') {
    ctx.fillStyle = '#C9A46D';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 8) {
      ctx.strokeStyle = `rgba(176, 138, 86, 0.35)`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 32) {
        const wy = y + Math.sin((x + y) * 0.04) * 3;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(235, 208, 160, 0.25)' : 'rgba(130, 96, 56, 0.2)';
      ctx.fillRect(rng() * 512, rng() * 512, 3 + rng() * 8, 2 + rng() * 5);
    }
  } else if (theme === 'jungle_monsoon') {
    ctx.fillStyle = '#384A2F';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#606060';
    bCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      const px = rng() * 512;
      const py = rng() * 512;
      const r = 18 + rng() * 48;
      const g = ctx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, i % 3 === 0 ? 'rgba(60, 48, 34, 0.58)' : 'rgba(64, 96, 48, 0.48)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
  } else if (theme === 'mountain_snow') {
    ctx.fillStyle = '#CBD6E2';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#909090';
    bCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 46; i++) {
      const px = rng() * 512;
      const py = rng() * 512;
      const r = 20 + rng() * 62;
      const g = ctx.createRadialGradient(px, py, 4, px, py, r);
      g.addColorStop(0, i % 3 === 0 ? 'rgba(110, 122, 134, 0.48)' : 'rgba(245, 250, 255, 0.65)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
  } else if (theme === 'mediterranean_coast') {
    ctx.fillStyle = '#A89E88';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#707070';
    bCtx.fillRect(0, 0, 512, 512);
    const step = 20;
    for (let y = 0; y < 512; y += step) {
      const off = (y / step) % 2 === 0 ? 0 : step / 2;
      for (let x = -step; x < 512 + step; x += step) {
        const v = Math.floor(rng() * 28);
        ctx.fillStyle = `rgb(${164 + v},${154 + v},${132 + v})`;
        ctx.fillRect(x + off + 1, y + 1, step - 2, step - 2);
        const bv = 135 + v * 2;
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x + off + 1, y + 1, step - 2, step - 2);
      }
    }
  } else if (theme === 'modern_urban') {
    ctx.fillStyle = '#3C3F44';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const v = 50 + Math.floor(rng() * 40);
      ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
      ctx.fillRect(rng() * 512, rng() * 512, 3, 3);
    }
    // Dashed street lane markings
    ctx.fillStyle = 'rgba(218, 198, 118, 0.55)';
    for (let d = 0; d < 512; d += 64) {
      ctx.fillRect(250, d + 8, 10, 34);
    }
  } else {
    // Cobblestone / winter / firestorm
    const isWinter = theme === 'stalingrad_winter' || theme === 'rail_night';
    const isFire = theme === 'factory_firestorm';
    ctx.fillStyle = isWinter ? '#5C646C' : isFire ? '#322824' : '#4E4741';
    ctx.fillRect(0, 0, 512, 512);
    bCtx.fillStyle = '#555555';
    bCtx.fillRect(0, 0, 512, 512);
    const step = 16;
    for (let y = 0; y < 512; y += step) {
      const off = (y / step) % 2 === 0 ? 0 : step / 2;
      for (let x = -step; x < 512 + step; x += step) {
        const n = rng();
        const base = isWinter ? 88 : isFire ? 48 : 74;
        const tone = base + Math.floor(n * 30);
        ctx.fillStyle = `rgb(${tone + 4},${tone},${tone - 4})`;
        ctx.fillRect(x + off + 1, y + 1, step - 2, step - 2);
        const b = 120 + Math.floor(n * 70);
        bCtx.fillStyle = `rgb(${b},${b},${b})`;
        bCtx.fillRect(x + off + 1, y + 1, step - 2, step - 2);
      }
    }
    for (let i = 0; i < 42; i++) {
      const px = rng() * 512;
      const py = rng() * 512;
      const pr = 18 + rng() * 55;
      const grad = ctx.createRadialGradient(px, py, 4, px, py, pr);
      if (isWinter && i % 2 === 0) {
        grad.addColorStop(0, 'rgba(226, 234, 244, 0.62)');
        grad.addColorStop(1, 'rgba(226, 234, 244, 0)');
      } else {
        grad.addColorStop(0, 'rgba(24, 20, 18, 0.48)');
        grad.addColorStop(1, 'rgba(24, 20, 18, 0)');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(32, 32);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(bump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(32, 32);
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createConcreteSlabTexture(theme: SniperWorldThemeId, maxAniso: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle =
    theme === 'desert_canyon'
      ? '#AE8E62'
      : theme === 'mountain_snow'
        ? '#8D98A4'
        : theme === 'mediterranean_coast'
          ? '#B7AF9C'
          : '#6B6A66';
  ctx.fillRect(0, 0, 256, 256);

  const rng = createRng(4419);
  for (let i = 0; i < 450; i++) {
    const v = 70 + Math.floor(rng() * 65);
    ctx.fillStyle = `rgba(${v},${v},${v - 4},0.22)`;
    ctx.fillRect(rng() * 256, rng() * 256, 2 + rng() * 5, 2 + rng() * 5);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = maxAniso;
  return map;
}

export function testRayBlockedByWall(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  maxDist: number,
  colliders: WallCollider[],
  ignoreBulletsOnly = false
): { blocked: boolean; dist: number; hitPoint: THREE.Vector3 | null } {
  let closest = maxDist;
  let blocked = false;
  const invX = Math.abs(dir.x) > 1e-6 ? 1 / dir.x : 1e9;
  const invY = Math.abs(dir.y) > 1e-6 ? 1 / dir.y : 1e9;
  const invZ = Math.abs(dir.z) > 1e-6 ? 1 / dir.z : 1e9;

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    if (!ignoreBulletsOnly && !c.blockBullets) continue;

    const tx1 = (c.minX - origin.x) * invX;
    const tx2 = (c.maxX - origin.x) * invX;
    let tmin = Math.min(tx1, tx2);
    let tmax = Math.max(tx1, tx2);

    const ty1 = (c.minY - origin.y) * invY;
    const ty2 = (c.maxY - origin.y) * invY;
    tmin = Math.max(tmin, Math.min(ty1, ty2));
    tmax = Math.min(tmax, Math.max(ty1, ty2));

    const tz1 = (c.minZ - origin.z) * invZ;
    const tz2 = (c.maxZ - origin.z) * invZ;
    tmin = Math.max(tmin, Math.min(tz1, tz2));
    tmax = Math.min(tmax, Math.max(tz1, tz2));

    if (tmax >= Math.max(0.05, tmin) && tmin < closest) {
      closest = Math.max(0.05, tmin);
      blocked = true;
    }
  }
  return {
    blocked,
    dist: closest,
    hitPoint: blocked ? origin.clone().addScaledVector(dir, closest) : null,
  };
}

export function sampleWalkableFloorHeight(
  x: number,
  z: number,
  currentY: number,
  surfaces: WalkableSurface[]
): number {
  let bestY = 0;
  for (let i = 0; i < surfaces.length; i++) {
    const s = surfaces[i];
    if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
    let candidate = s.y;
    if (s.kind === 'ramp' && s.yStart !== undefined && s.yEnd !== undefined) {
      if (s.axis === 'z') {
        const t = THREE.MathUtils.clamp((z - s.minZ) / Math.max(0.01, s.maxZ - s.minZ), 0, 1);
        candidate = THREE.MathUtils.lerp(s.yStart, s.yEnd, t);
      } else {
        const t = THREE.MathUtils.clamp((x - s.minX) / Math.max(0.01, s.maxX - s.minX), 0, 1);
        candidate = THREE.MathUtils.lerp(s.yStart, s.yEnd, t);
      }
    }
    if (candidate <= currentY + 1.35 && candidate > bestY) {
      bestY = candidate;
    }
  }
  return bestY;
}

export function resolvePlayerHorizontalCollision(
  pos: THREE.Vector3,
  radius: number,
  colliders: WallCollider[]
) {
  const feetY = pos.y + 0.35;
  const headY = pos.y + 1.55;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (!c.blockMove) continue;
      if (headY <= c.minY || feetY >= c.maxY) continue;

      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          const penLeft = Math.abs(pos.x - c.minX);
          const penRight = Math.abs(c.maxX - pos.x);
          const penBack = Math.abs(pos.z - c.minZ);
          const penFront = Math.abs(c.maxZ - pos.z);
          const minPen = Math.min(penLeft, penRight, penBack, penFront);
          if (minPen === penLeft) pos.x = c.minX - radius;
          else if (minPen === penRight) pos.x = c.maxX + radius;
          else if (minPen === penBack) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }
}

export function buildSniperRuinsWorld(
  scene: THREE.Scene,
  chapter: SniperChapterSpec,
  isSoftwareGl: boolean,
  maxAniso: number
): BuiltSniperWorld {
  const rng = createRng(chapter.seed);
  const disposables: BuiltSniperWorld['disposables'] = {
    geometries: [],
    materials: [],
    textures: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.textures.push(t);
    return t;
  };

  // Gradient Sky Dome with Sun/Moon Scattering Disc
  const sunDir = new THREE.Vector3(70, 92, 55).normalize();
  const skyGeo = trackGeo(new THREE.SphereGeometry(560, 28, 18));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(chapter.skyTop) },
        bottomColor: { value: new THREE.Color(chapter.skyHorizon) },
        sunColor: { value: new THREE.Color(chapter.sunColor) },
        sunDir: { value: sunDir },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPosition = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform vec3 sunColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPosition;
        void main() {
          vec3 dir = normalize(vWorldPosition);
          float h = clamp(dir.y * 1.45, 0.0, 1.0);
          vec3 sky = mix(bottomColor, topColor, pow(h, 0.68));
          float sunDot = max(dot(dir, sunDir), 0.0);
          float halo = pow(sunDot, 12.0) * 0.35;
          float disc = smoothstep(0.9965, 0.9988, sunDot) * 1.25;
          sky += sunColor * (halo + disc);
          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    })
  );
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyMesh);

  // PBR Textures & Materials
  const wallTex = createWallTextures(chapter.theme, maxAniso);
  trackTex(wallTex.map);
  trackTex(wallTex.bumpMap);
  const concreteTex = createConcreteSlabTexture(chapter.theme, maxAniso);
  trackTex(concreteTex);
  const groundTex = createGroundTextures(chapter.theme, maxAniso);
  trackTex(groundTex.map);
  trackTex(groundTex.bumpMap);
  const smokeTex = trackTex(createSmokeSpriteTexture());

  const brickMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: wallTex.map,
      bumpMap: wallTex.bumpMap,
      bumpScale: 0.14,
      roughness: 0.88,
      metalness: 0.04,
    })
  );
  const concreteMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: concreteTex,
      roughness: 0.86,
      metalness: 0.07,
    })
  );
  const rustSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: chapter.theme === 'modern_urban' ? '#363C44' : '#4B3A32',
      roughness: 0.56,
      metalness: 0.72,
    })
  );
  const sandbagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: chapter.theme === 'desert_canyon' ? '#A48D63' : '#7D725B',
      roughness: 0.95,
      metalness: 0.02,
    })
  );
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: groundTex.map,
      bumpMap: groundTex.bumpMap,
      bumpScale: 0.12,
      roughness: chapter.theme === 'jungle_monsoon' ? 0.65 : 0.92,
      metalness: chapter.theme === 'jungle_monsoon' ? 0.12 : 0.04,
    })
  );

  // Extended Horizon Ground (no floating edges)
  const limit = chapter.arenaRadius;
  const groundSize = limit * 5.2;
  const groundGeo = trackGeo(new THREE.PlaneGeometry(groundSize, groundSize));
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = !isSoftwareGl;
  scene.add(groundMesh);

  const wallColliders: WallCollider[] = [];
  const walkableSurfaces: WalkableSurface[] = [];
  const enemySpawns: EnemySpawnSlot[] = [];
  const objectiveSpots: ObjectiveSpot[] = [];
  const barrels: ExplosiveBarrelProp[] = [];
  const smokePlumes: SmokePlumeItem[] = [];
  const fireLights: FireLightItem[] = [];

  const addBoxColliderAndMesh = (
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    mat: THREE.Material,
    opts?: { blockMove?: boolean; blockBullets?: boolean; castShadow?: boolean }
  ) => {
    const sx = Math.max(0.1, maxX - minX);
    const sy = Math.max(0.1, maxY - minY);
    const sz = Math.max(0.1, maxZ - minZ);
    const geo = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
    if (!isSoftwareGl && (opts?.castShadow ?? true)) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    scene.add(mesh);
    wallColliders.push({
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      blockMove: opts?.blockMove ?? true,
      blockBullets: opts?.blockBullets ?? true,
    });
    return mesh;
  };

  // Invisible Outer Arena Perimeter Colliders (replaced visually by natural ridges/mountains/ruins!)
  wallColliders.push(
    { minX: -limit - 4, maxX: limit + 4, minY: 0, maxY: 16, minZ: -limit - 4, maxZ: -limit, blockMove: true, blockBullets: false },
    { minX: -limit - 4, maxX: limit + 4, minY: 0, maxY: 16, minZ: limit, maxZ: limit + 4, blockMove: true, blockBullets: false },
    { minX: -limit - 4, maxX: -limit, minY: 0, maxY: 16, minZ: -limit, maxZ: limit, blockMove: true, blockBullets: false },
    { minX: limit, maxX: limit + 4, minY: 0, maxY: 16, minZ: -limit, maxZ: limit, blockMove: true, blockBullets: false }
  );

  // Natural Distant Horizon Ridges / Mountain Peaks / Urban Skylines
  const ridgeColor =
    chapter.theme === 'desert_canyon'
      ? '#9A784E'
      : chapter.theme === 'mountain_snow'
        ? '#7D8D9E'
        : chapter.theme === 'jungle_monsoon'
          ? '#2D4132'
          : chapter.theme === 'mediterranean_coast'
            ? '#7F8682'
            : '#2A2F36';
  const ridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: ridgeColor, roughness: 0.94 }));
  const snowCapMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DCE6F0', roughness: 0.72 }));

  for (let i = 0; i < 38; i++) {
    const ang = (i / 38) * Math.PI * 2;
    const dist = limit + 26 + rng() * 58;
    const rx = Math.cos(ang) * dist;
    const rz = Math.sin(ang) * dist;

    if (chapter.theme === 'desert_canyon' || chapter.theme === 'mountain_snow' || chapter.theme === 'jungle_monsoon') {
      const h = 28 + rng() * 52;
      const r = 24 + rng() * 34;
      const peak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r, h, 6)), ridgeMat);
      peak.position.set(rx, h * 0.45, rz);
      peak.rotation.y = rng() * Math.PI;
      scene.add(peak);
      if (chapter.theme === 'mountain_snow') {
        const cap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(r * 0.45, h * 0.44, 6)), snowCapMat);
        cap.position.set(rx, h * 0.72, rz);
        cap.rotation.y = peak.rotation.y;
        scene.add(cap);
      }
    } else {
      // Distant ruined city skyline silhouettes & factory smokestacks
      const sh = 18 + rng() * 38;
      const sw = 12 + rng() * 20;
      const block = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, sh, sw * 0.85)), ridgeMat);
      block.position.set(rx, sh * 0.5, rz);
      scene.add(block);
      if (i % 4 === 0) {
        const stack = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.2, 2.0, sh + 20, 8)), ridgeMat);
        stack.position.set(rx + 4, (sh + 20) * 0.5, rz);
        scene.add(stack);
      }
    }
  }

  // Central Plaza Landmark (Fountain / Desert Well / Modern Traffic Circle)
  {
    const ringCount = 10;
    const fRadius = 8.4;
    for (let i = 0; i < ringCount; i++) {
      const ang = (i / ringCount) * Math.PI * 2;
      if (i === 2 || i === 7) continue;
      const fx = Math.cos(ang) * fRadius;
      const fz = Math.sin(ang) * fRadius;
      addBoxColliderAndMesh(fx - 1.5, 0, fz - 1.5, fx + 1.5, 1.05, fz + 1.5, concreteMat);
    }
    const spireMat = chapter.theme === 'desert_canyon' ? sandbagMat : concreteMat;
    addBoxColliderAndMesh(-1.5, 0, -1.5, 1.5, 3.2, 1.5, spireMat);
    const basinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color:
          chapter.theme === 'desert_canyon'
            ? '#7C6546'
            : chapter.theme === 'factory_firestorm'
              ? '#36322F'
              : '#6F8FA8',
        roughness: chapter.theme === 'desert_canyon' ? 0.9 : 0.2,
        metalness: chapter.theme === 'desert_canyon' ? 0.04 : 0.25,
      })
    );
    const basin = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(fRadius - 0.8, fRadius - 0.8, 0.16, 24)), basinMat);
    basin.position.set(0, 0.08, 0);
    scene.add(basin);
  }

  // Enterable Multi-Story Buildings with Trim Ledges, Rafters & Sniper Parapets
  const buildEnterableRuin = (cx: number, cz: number, doorSide: number, tier: 'tall' | 'mid') => {
    const w = 15.0;
    const d = 13.0;
    const t = 0.72;
    const x0 = cx - w * 0.5;
    const x1 = cx + w * 0.5;
    const z0 = cz - d * 0.5;
    const z1 = cz + d * 0.5;
    const floor2Y = 4.2;
    const wallTop = tier === 'tall' ? 9.8 : 7.8;

    const floorMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.2, d)), concreteMat);
    floorMesh.position.set(cx, 0.08, cz);
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const buildGroundWallX = (wz0: number, wz1: number, hasDoor: boolean) => {
      if (hasDoor) {
        addBoxColliderAndMesh(x0, 0, wz0, cx - 2.1, floor2Y, wz1, brickMat);
        addBoxColliderAndMesh(cx + 2.1, 0, wz0, x1, floor2Y, wz1, brickMat);
        addBoxColliderAndMesh(cx - 2.1, 3.0, wz0, cx + 2.1, floor2Y, wz1, brickMat);
      } else {
        addBoxColliderAndMesh(x0, 0, wz0, cx - 2.4, floor2Y, wz1, brickMat);
        addBoxColliderAndMesh(cx + 2.4, 0, wz0, x1, floor2Y, wz1, brickMat);
        addBoxColliderAndMesh(cx - 2.4, 0, wz0, cx + 2.4, 1.1, wz1, brickMat);
      }
    };
    const buildGroundWallZ = (wx0: number, wx1: number, hasDoor: boolean) => {
      if (hasDoor) {
        addBoxColliderAndMesh(wx0, 0, z0, wx1, floor2Y, cz - 2.0, brickMat);
        addBoxColliderAndMesh(wx0, 0, cz + 2.0, wx1, floor2Y, z1, brickMat);
        addBoxColliderAndMesh(wx0, 3.0, cz - 2.0, wx1, floor2Y, cz + 2.0, brickMat);
      } else {
        addBoxColliderAndMesh(wx0, 0, z0, wx1, floor2Y, cz - 2.1, brickMat);
        addBoxColliderAndMesh(wx0, 0, cz + 2.1, wx1, floor2Y, z1, brickMat);
        addBoxColliderAndMesh(wx0, 0, cz - 2.1, wx1, 1.1, cz + 2.1, brickMat);
      }
    };

    buildGroundWallX(z1 - t, z1, doorSide === 0);
    buildGroundWallX(z0, z0 + t, doorSide === 1);
    buildGroundWallZ(x1 - t, x1, doorSide === 2);
    buildGroundWallZ(x0, x0 + t, doorSide === 3);

    // Decorative exterior architectural belt course ledge
    const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.35, 0.32, d + 0.35)), concreteMat);
    ledge.position.set(cx, floor2Y - 0.1, cz);
    scene.add(ledge);

    // 2nd Floor Sniper Balcony Slab
    const balcZ1 = cz + 1.4;
    addBoxColliderAndMesh(x0, floor2Y - 0.3, z0, x1, floor2Y, balcZ1, concreteMat);
    walkableSurfaces.push({
      kind: 'flat',
      minX: x0 + 0.4,
      maxX: x1 - 0.4,
      minZ: z0 + 0.4,
      maxZ: balcZ1,
      y: floor2Y,
    });

    // Rubble & Concrete Stair Ramp
    const rampMinX = cx + 2.0;
    const rampMaxX = x1 - 0.9;
    const rampStartZ = z1 - 0.9;
    const rampEndZ = balcZ1 - 0.2;
    const stepsCount = 12;
    for (let s = 0; s < stepsCount; s++) {
      const f0 = s / stepsCount;
      const f1 = (s + 1) / stepsCount;
      const sz0 = THREE.MathUtils.lerp(rampStartZ, rampEndZ, f1);
      const sz1 = THREE.MathUtils.lerp(rampStartZ, rampEndZ, f0);
      const sy = THREE.MathUtils.lerp(0.15, floor2Y, f1);
      const stepMesh = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(rampMaxX - rampMinX, sy, Math.abs(sz1 - sz0) + 0.12)),
        concreteMat
      );
      stepMesh.position.set((rampMinX + rampMaxX) * 0.5, sy * 0.5, (sz0 + sz1) * 0.5);
      stepMesh.receiveShadow = !isSoftwareGl;
      scene.add(stepMesh);
    }
    walkableSurfaces.push({
      kind: 'ramp',
      minX: rampMinX - 0.4,
      maxX: rampMaxX + 0.4,
      minZ: rampEndZ - 0.4,
      maxZ: rampStartZ + 0.2,
      y: floor2Y,
      axis: 'z',
      yStart: floor2Y,
      yEnd: 0,
    });

    // 2nd Floor Sniper Parapets & Window Cutouts
    const parapetH = floor2Y + 1.05;
    addBoxColliderAndMesh(x0 + 0.8, floor2Y, balcZ1 - 0.45, rampMinX - 0.2, floor2Y + 0.85, balcZ1, sandbagMat);
    addBoxColliderAndMesh(x0, floor2Y, z0, x0 + 3.2, wallTop, z0 + t, brickMat);
    addBoxColliderAndMesh(x1 - 3.2, floor2Y, z0, x1, wallTop, z0 + t, brickMat);
    addBoxColliderAndMesh(x0 + 3.2, floor2Y, z0, x1 - 3.2, parapetH, z0 + t, brickMat);
    addBoxColliderAndMesh(x0, floor2Y, z0, x0 + t, wallTop, z0 + 2.8, brickMat);
    addBoxColliderAndMesh(x0, floor2Y, z0 + 2.8, x0 + t, parapetH, balcZ1, brickMat);
    addBoxColliderAndMesh(x1 - t, floor2Y, z0, x1, wallTop - 1.2, z0 + 3.0, brickMat);
    addBoxColliderAndMesh(x1 - t, floor2Y, z0 + 3.0, x1, parapetH, z1, brickMat);
    addBoxColliderAndMesh(x0, floor2Y, z1 - t, x0 + 3.6, wallTop - 0.6, z1, brickMat);

    // Jagged steel rafters & protruding rebar
    for (let r = 0; r < 3; r++) {
      const rebar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 6)), rustSteelMat);
      rebar.position.set(x0 + 1.1 + r * 0.9, wallTop + 0.6, z0 + 0.4);
      rebar.rotation.z = (rng() - 0.5) * 0.45;
      rebar.rotation.x = (rng() - 0.5) * 0.35;
      scene.add(rebar);
    }

    enemySpawns.push({
      x: cx - 2.6,
      y: floor2Y,
      z: z0 + 2.6,
      roleHint: 'perch',
      patrolRadius: 2.2,
    });
  };

  const occupied: { x: number; z: number }[] = [{ x: 0, z: 0 }, { x: 0, z: limit - 22 }];
  const playerSpawn = new THREE.Vector3(0, 0, limit - 22);

  buildEnterableRuin(-18, limit - 46, 0, 'tall');
  occupied.push({ x: -18, z: limit - 46 });

  let placed = 0;
  let attempts = 0;
  while (placed < chapter.buildingCount && attempts < 240) {
    attempts++;
    const bx = Math.round(((rng() * 2 - 1) * (limit - 24)) / 4) * 4;
    const bz = Math.round(((rng() * 2 - 1) * (limit - 24)) / 4) * 4;
    if (Math.hypot(bx, bz) < 25) continue;
    if (Math.hypot(bx - playerSpawn.x, bz - playerSpawn.z) < 28) continue;
    if (occupied.some((o) => Math.abs(bx - o.x) < 24 && Math.abs(bz - o.z) < 22)) continue;
    occupied.push({ x: bx, z: bz });
    buildEnterableRuin(bx, bz, Math.floor(rng() * 4), rng() > 0.45 ? 'tall' : 'mid');
    placed++;
  }

  // Instanced Biome Trees & Foliage around edges & courtyards
  const treeCount = 68;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.38, 6.2, 7));
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: chapter.theme === 'desert_canyon' ? '#6D543A' : '#453528',
      roughness: 0.92,
    })
  );
  const foliageGeo =
    chapter.theme === 'desert_canyon' || chapter.theme === 'jungle_monsoon'
      ? trackGeo(new THREE.DodecahedronGeometry(2.4, 0))
      : chapter.theme === 'mediterranean_coast'
        ? trackGeo(new THREE.CylinderGeometry(0.2, 1.35, 6.8, 7))
        : trackGeo(new THREE.ConeGeometry(2.2, 5.8, 7));
  const foliageColor =
    chapter.theme === 'mountain_snow'
      ? '#DDE8F2'
      : chapter.theme === 'stalingrad_winter'
        ? '#455A52'
        : chapter.theme === 'jungle_monsoon'
          ? '#2E5B2E'
          : chapter.theme === 'desert_canyon'
            ? '#4E6B32'
            : chapter.theme === 'mediterranean_coast'
              ? '#3D5E38'
              : '#36322F';
  const foliageMat = trackMat(new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.85 }));

  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const foliageInst = new THREE.InstancedMesh(foliageGeo, foliageMat, treeCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  let tIdx = 0;

  for (let i = 0; i < 180 && tIdx < treeCount; i++) {
    const isBorder = i < 46;
    const ang = rng() * Math.PI * 2;
    const dist = isBorder ? limit + 4 + rng() * 18 : 22 + rng() * (limit - 28);
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    if (!isBorder && occupied.some((o) => Math.abs(tx - o.x) < 12 && Math.abs(tz - o.z) < 11)) continue;
    if (Math.hypot(tx - playerSpawn.x, tz - playerSpawn.z) < 14) continue;

    const sc = 0.82 + rng() * 0.45;
    dummy.position.set(tx, 3.0 * sc, tz);
    dummy.rotation.set(0, rng() * Math.PI * 2, (rng() - 0.5) * 0.08);
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    trunksInst.setMatrixAt(tIdx, dummy.matrix);

    dummy.position.set(tx, (chapter.theme === 'desert_canyon' ? 6.2 : 5.4) * sc, tz);
    dummy.scale.set(sc, chapter.theme === 'desert_canyon' ? sc * 0.55 : sc, sc);
    dummy.updateMatrix();
    foliageInst.setMatrixAt(tIdx, dummy.matrix);

    tint.set(foliageColor).offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.08);
    foliageInst.setColorAt(tIdx, tint);
    tIdx++;
  }
  trunksInst.count = tIdx;
  foliageInst.count = tIdx;
  trunksInst.computeBoundingSphere();
  foliageInst.computeBoundingSphere();
  scene.add(trunksInst);
  if (chapter.theme !== 'factory_firestorm') scene.add(foliageInst);

  // Burning Wreckage / Oil-Drum Fires with Flickering Warm Lights & Rising Smoke Plumes
  const smokeMat = trackMat(
    new THREE.SpriteMaterial({
      map: smokeTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    })
  );
  const flameMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#FF9130', transparent: true, opacity: 0.9 })
  );

  for (let f = 0; f < 4; f++) {
    const ang = (f / 4) * Math.PI * 2 + 0.65;
    const dist = 28 + (f % 2) * 26;
    const fx = Math.cos(ang) * Math.min(limit - 22, dist);
    const fz = Math.sin(ang) * Math.min(limit - 22, dist);
    const wreck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 1.3, 4.6)), rustSteelMat);
    wreck.position.set(fx, 0.65, fz);
    wreck.rotation.y = rng() * Math.PI;
    scene.add(wreck);

    const flame = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.65, 1.6, 6)), flameMat);
    flame.position.set(fx, 1.75, fz);
    scene.add(flame);

    if (!isSoftwareGl) {
      const fl = new THREE.PointLight('#FF8833', 14, 24);
      fl.position.set(fx, 2.4, fz);
      scene.add(fl);
      fireLights.push({ light: fl, baseIntensity: 14, phase: f * 1.9 });
    }

    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Sprite(smokeMat.clone());
      sp.position.set(fx + (rng() - 0.5) * 1.4, 2.5 + s * 3.8, fz + (rng() - 0.5) * 1.4);
      const sz = 4.5 + s * 2.8;
      sp.scale.set(sz, sz, 1);
      scene.add(sp);
      smokePlumes.push({ sprite: sp, baseY: 2.2, speed: 1.5 + rng() * 0.9, phase: rng() * Math.PI * 2 });
    }
  }

  // Street Cover & Explosive Red Fuel Barrels
  const barrelMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C22E24', roughness: 0.45, metalness: 0.48 }));
  const barrelBandMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1F2328', roughness: 0.5, metalness: 0.78 }));

  for (let sb = 0; sb < 18; sb++) {
    const sx = (rng() * 2 - 1) * (limit - 18);
    const sz = (rng() * 2 - 1) * (limit - 18);
    if (Math.hypot(sx - playerSpawn.x, sz - playerSpawn.z) < 12) continue;
    if (occupied.some((o) => Math.abs(sx - o.x) < 11 && Math.abs(sz - o.z) < 10)) continue;

    if (sb % 3 === 0) {
      const hGroup = new THREE.Group();
      hGroup.position.set(sx, 0.65, sz);
      for (let b = 0; b < 3; b++) {
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 1.95, 0.18)), rustSteelMat);
        beam.rotation.set(b === 0 ? 0.78 : -0.78, b * 1.04, 0.6);
        hGroup.add(beam);
      }
      scene.add(hGroup);
      wallColliders.push({
        minX: sx - 0.85,
        maxX: sx + 0.85,
        minY: 0,
        maxY: 1.4,
        minZ: sz - 0.85,
        maxZ: sz + 0.85,
        blockMove: true,
        blockBullets: false,
      });
    } else {
      addBoxColliderAndMesh(sx - 2.1, 0, sz - 0.55, sx + 2.1, 1.15, sz + 0.55, sandbagMat);
    }

    if (sb % 2 === 0) {
      enemySpawns.push({
        x: sx + (rng() > 0.5 ? 2.5 : -2.5),
        y: 0,
        z: sz + 2.2,
        roleHint: 'ground',
        patrolRadius: 14,
      });
    }
  }

  while (enemySpawns.length < chapter.enemyCount + 12) {
    const gx = (rng() * 2 - 1) * (limit - 16);
    const gz = (rng() * 2 - 1) * (limit - 20);
    if (Math.hypot(gx - playerSpawn.x, gz - playerSpawn.z) < 32) continue;
    if (occupied.some((o) => Math.abs(gx - o.x) < 10 && Math.abs(gz - o.z) < 9)) continue;
    enemySpawns.push({ x: gx, y: 0, z: gz, roleHint: 'ground', patrolRadius: 16 });
  }

  for (let b = 0; b < 14; b++) {
    const bx = (rng() * 2 - 1) * (limit - 20);
    const bz = (rng() * 2 - 1) * (limit - 20);
    if (Math.hypot(bx - playerSpawn.x, bz - playerSpawn.z) < 15) continue;
    if (occupied.some((o) => Math.abs(bx - o.x) < 8 && Math.abs(bz - o.z) < 7)) continue;

    const g = new THREE.Group();
    g.position.set(bx, 0, bz);
    const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 1.18, 12)), barrelMat);
    cyl.position.y = 0.59;
    g.add(cyl);
    const ring = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.44, 0.44, 0.14, 12)), barrelBandMat);
    ring.position.y = 0.59;
    g.add(ring);
    scene.add(g);
    barrels.push({ id: `barrel-${b}`, x: bx, y: 0, z: bz, exploded: false, mesh: g });
  }

  // Mission Objective Spots
  const crateMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5D4E35', roughness: 0.9 }));
  const beaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: chapter.missionKind === 'rescue_and_hold' ? '#34D399' : '#F59E0B',
      transparent: true,
      opacity: 0.72,
    })
  );

  if (chapter.missionKind === 'sabotage_caches') {
    const cacheTotal = chapter.index >= 25 ? 4 : 3;
    for (let c = 0; c < cacheTotal; c++) {
      const ang = (c / cacheTotal) * Math.PI * 2 + 0.4;
      const dist = 36 + (c % 2) * 28;
      const ox = Math.cos(ang) * Math.min(limit - 22, dist);
      const oz = Math.sin(ang) * Math.min(limit - 22, dist) - 10;

      const g = new THREE.Group();
      g.position.set(ox, 0, oz);
      const crate1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.7, 1.1, 1.3)), crateMat);
      crate1.position.y = 0.55;
      g.add(crate1);
      const crate2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.9, 1.0)), barrelMat);
      crate2.position.set(0.45, 1.5, 0);
      g.add(crate2);
      const beacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 22, 8)), beaconMat);
      beacon.position.y = 11;
      g.add(beacon);
      scene.add(g);

      objectiveSpots.push({
        id: `cache-${c}`,
        x: ox,
        y: 0,
        z: oz,
        label: `Supply Depot #${c + 1}`,
        labelAr: `مستودع الذخيرة #${c + 1}`,
        completed: false,
        mesh: g,
        beacon,
      });
    }
  } else if (chapter.missionKind === 'rescue_and_hold') {
    const rx = 16;
    const rz = -34;
    const g = new THREE.Group();
    g.position.set(rx, 0, rz);
    const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4B5744', roughness: 0.85 }));
    const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D7B39A', roughness: 0.7 }));
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.55, 0.78, 0.38)), coatMat);
    body.position.y = 0.52;
    g.add(body);
    const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), skinMat);
    head.position.y = 1.08;
    g.add(head);
    const beacon = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 24, 8)), beaconMat);
    beacon.position.set(1.2, 12, 0);
    g.add(beacon);
    scene.add(g);

    objectiveSpots.push({
      id: 'rescue-scout',
      x: rx,
      y: 0,
      z: rz,
      label: 'Pinned Scout (Rescue)',
      labelAr: 'نقطة الإنقاذ والإخلاء',
      completed: false,
      mesh: g,
      beacon,
    });
  }

  // Weather Particles (Snow / Embers / Rain / Desert Sand / Ash)
  const pCount = isSoftwareGl ? 360 : 980;
  const pGeo = trackGeo(new THREE.BufferGeometry());
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (rng() * 2 - 1) * (limit + 20);
    pPos[i * 3 + 1] = rng() * 34;
    pPos[i * 3 + 2] = (rng() * 2 - 1) * (limit + 20);
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pColor =
    chapter.particleKind === 'embers'
      ? '#FF9040'
      : chapter.particleKind === 'snow'
        ? '#EEF5FC'
        : chapter.particleKind === 'sand'
          ? '#E6CFA0'
          : chapter.particleKind === 'rain'
            ? '#BFD6E8'
            : '#9CA3AF';
  const pMat = trackMat(
    new THREE.PointsMaterial({
      color: pColor,
      size: chapter.particleKind === 'embers' ? 0.34 : chapter.particleKind === 'rain' ? 0.18 : 0.26,
      transparent: true,
      opacity: chapter.particleKind === 'embers' ? 0.85 : 0.68,
      depthWrite: false,
    })
  );
  const particleSystem = new THREE.Points(pGeo, pMat);
  scene.add(particleSystem);

  return {
    wallColliders,
    walkableSurfaces,
    enemySpawns,
    objectiveSpots,
    barrels,
    particleSystem,
    smokePlumes,
    fireLights,
    skyMesh,
    arenaRadius: limit,
    playerSpawn,
    disposables,
  };
}

let cachedShadowTex: THREE.CanvasTexture | null = null;

export function buildSoldierMesh(role: EnemyRole, isSoftwareGl: boolean): BuiltSoldierRig {
  const disposables: BuiltSoldierRig['disposables'] = { geometries: [], materials: [] };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.materials.push(m);
    return m;
  };

  if (!cachedShadowTex) cachedShadowTex = createContactShadowTexture();

  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Grounding contact shadow disc
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({ map: cachedShadowTex, transparent: true, depthWrite: false, opacity: 0.6 })
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.1, 1.1)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const coatColor =
    role === 'boss_sniper'
      ? '#1E222A'
      : role === 'officer'
        ? '#39404D'
        : role === 'countersniper'
          ? '#464F40'
          : role === 'rusher'
            ? '#474C47'
            : '#525750';

  const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.84, metalness: 0.08 }));
  const vestMat = trackMat(new THREE.MeshStandardMaterial({ color: '#27292C', roughness: 0.68, metalness: 0.25 }));
  const gearMat = trackMat(new THREE.MeshStandardMaterial({ color: '#23201E', roughness: 0.8, metalness: 0.16 }));
  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D3AE93', roughness: 0.72 }));
  const metalMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2C3036', roughness: 0.35, metalness: 0.85 }));

  const thermalMaterials = [coatMat, vestMat, gearMat, skinMat];
  const originalColors = thermalMaterials.map((m) => m.color.clone());

  // Boots + Armored Legs
  const leftLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.78, 0.22)), gearMat);
  leftLeg.position.set(-0.14, 0.39, 0);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.78, 0.22)), gearMat);
  rightLeg.position.set(0.14, 0.39, 0);
  bodyGroup.add(rightLeg);

  // Torso + Tactical Plate Carrier Vest + Backpack
  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.74, 0.3)), coatMat);
  torso.position.y = 1.08;
  torso.castShadow = !isSoftwareGl;
  bodyGroup.add(torso);

  const vest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.44, 0.34)), vestMat);
  vest.position.y = 1.12;
  bodyGroup.add(vest);

  const pack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.46, 0.18)), gearMat);
  pack.position.set(0, 1.14, -0.22);
  bodyGroup.add(pack);

  if (role === 'officer' || role === 'boss_sniper') {
    const badgeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: role === 'boss_sniper' ? '#DC2626' : '#F59E0B',
        roughness: 0.4,
        metalness: 0.35,
      })
    );
    const sash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.59, 0.12, 0.36)), badgeMat);
    sash.position.y = 1.34;
    bodyGroup.add(sash);
  }

  // Head + Modern Helmet / NVG / Officer Cap / Sniper Hood
  const headMesh = new THREE.Group();
  headMesh.position.y = 1.63;
  const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.17, 10, 8)), skinMat);
  headMesh.add(skull);

  if (role === 'officer') {
    const capTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.17, 0.12, 12)), coatMat);
    capTop.position.y = 0.12;
    headMesh.add(capTop);
    const visor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.03, 0.16)), gearMat);
    visor.position.set(0, 0.07, 0.15);
    headMesh.add(visor);
  } else if (role === 'countersniper' || role === 'boss_sniper') {
    const hoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: role === 'boss_sniper' ? '#1A1C22' : '#4E5844',
        roughness: 0.88,
      })
    );
    const hood = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.21, 10, 8)), hoodMat);
    hood.position.set(0, 0.04, -0.02);
    headMesh.add(hood);
    thermalMaterials.push(hoodMat);
    originalColors.push(hoodMat.color.clone());
  } else {
    const helmet = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62)),
      metalMat
    );
    helmet.position.y = 0.05;
    headMesh.add(helmet);
    // Modern goggles bar
    const goggle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.06, 0.06)), vestMat);
    goggle.position.set(0, 0.03, 0.17);
    headMesh.add(goggle);
  }
  bodyGroup.add(headMesh);

  // Arms + Modern Rifle Pivot
  const weaponPivot = new THREE.Group();
  weaponPivot.position.set(0.24, 1.24, 0.12);
  const armR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.14, 0.45)), coatMat);
  armR.position.set(0, -0.03, 0.18);
  weaponPivot.add(armR);

  const receiver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.085, 0.12, 0.56)), metalMat);
  receiver.position.set(-0.04, 0.02, 0.36);
  weaponPivot.add(receiver);

  const barrelLen = role === 'countersniper' || role === 'boss_sniper' ? 0.92 : role === 'rusher' ? 0.44 : 0.66;
  const barrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.024, 0.028, barrelLen, 8)), metalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(-0.04, 0.05, 0.46 + barrelLen * 0.4);
  weaponPivot.add(barrel);

  let scopeGlint: THREE.Mesh | null = null;
  if (role === 'countersniper' || role === 'boss_sniper') {
    const scope = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.3, 8)), metalMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(-0.04, 0.12, 0.44);
    weaponPivot.add(scope);

    const glintMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: role === 'boss_sniper' ? '#FCA5A5' : '#E0F2FE',
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      })
    );
    scopeGlint = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.62, 0.62)), glintMat);
    scopeGlint.position.set(-0.04, 0.12, 0.66);
    scopeGlint.visible = false;
    weaponPivot.add(scopeGlint);
  }

  bodyGroup.add(weaponPivot);

  return {
    root,
    bodyGroup,
    headMesh,
    leftLeg,
    rightLeg,
    weaponPivot,
    scopeGlint,
    thermalMaterials,
    originalColors,
    headOffsetY: 1.63,
    headRadius: 0.28,
    bodyOffsetY: 1.05,
    bodyRadius: 0.44,
    disposables,
  };
}
