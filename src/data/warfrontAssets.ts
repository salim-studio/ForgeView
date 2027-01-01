import * as THREE from 'three';
import type {
  WarArchitectureKind,
  WarBuildingBox,
  WarEnemyArchetype,
  WarHelmetStyle,
  WarTheaterSpec,
  WarTrapSpec,
  WarWeaponSpec,
  WarWeatherKind,
} from '../types/warfront';
import { wfMulberry32 } from './warfrontData';

export interface WarSoldierRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  weaponHolder: THREE.Group;
  holsteredHolder: THREE.Group;
  muzzleFlash: THREE.Group;
  scopeGlint?: THREE.Mesh;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  hitMaterials: THREE.MeshStandardMaterial[];
  baseColors: THREE.Color[];
  currentWeaponId: string;
  recoil: number;
  flashUntil: number;
  deathProgress: number;
}

export interface WarTrapRig {
  group: THREE.Group;
  beacon?: THREE.Mesh;
  jawL?: THREE.Mesh;
  jawR?: THREE.Mesh;
}

export interface WarWeatherSystem {
  points: THREE.Points;
  kind: WarWeatherKind;
  velocities: Float32Array;
}

export interface WarFlameProp {
  flame: THREE.Mesh;
  light?: THREE.PointLight;
  baseY: number;
  phase: number;
}

export interface WarSmokePuff {
  mesh: THREE.Mesh;
  originY: number;
  speed: number;
  maxH: number;
  phase: number;
}

const _bumpCache: Record<string, THREE.CanvasTexture> = {};
const _facadeCache: Record<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }> = {};
let _contactShadowTex: THREE.CanvasTexture | null = null;

function getContactShadowTexture(): THREE.CanvasTexture {
  if (_contactShadowTex) return _contactShadowTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.62)');
  g.addColorStop(0.58, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  _contactShadowTex = tex;
  return tex;
}

function getBumpTexture(key: string, style: 'brick' | 'stone' | 'cobble' | 'panel' | 'ashlar'): THREE.CanvasTexture {
  if (_bumpCache[key]) return _bumpCache[key];
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  const rng = wfMulberry32(style === 'brick' ? 303 : style === 'cobble' ? 404 : style === 'panel' ? 505 : style === 'ashlar' ? 707 : 606);
  if (style === 'brick') {
    ctx.fillStyle = '#383838';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 16;
      for (let col = -1; col < 9; col++) {
        const v = 165 + Math.floor(rng() * 55);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(col * 32 + off + 2, row * 16 + 2, 28, 12);
      }
    }
  } else if (style === 'ashlar') {
    ctx.fillStyle = '#3f3f3f';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 8; row++) {
      const off = (row % 2) * 32;
      for (let col = -1; col < 5; col++) {
        const v = 170 + Math.floor(rng() * 45);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(col * 64 + off + 2, row * 32 + 2, 60, 28);
      }
    }
  } else if (style === 'cobble') {
    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(0, 0, 256, 256);
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 8;
      for (let col = -1; col < 17; col++) {
        const v = 155 + Math.floor(rng() * 75);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(col * 16 + off + 1.5, row * 16 + 1.5, 13, 13);
      }
    }
  } else if (style === 'panel') {
    ctx.fillStyle = '#999999';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#333333';
    ctx.lineWidth = 5;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 64, 0);
      ctx.lineTo(i * 64, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * 64);
      ctx.lineTo(256, i * 64);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 1600; i++) {
      const v = 95 + Math.floor(rng() * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(rng() * 256, rng() * 256, 4 + rng() * 6, 4 + rng() * 6);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  _bumpCache[key] = tex;
  return tex;
}

export function createWarfrontGroundTexture(
  baseHex: string,
  isSnow: boolean | undefined,
  maxAniso: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  const rng = wfMulberry32(isSnow ? 9091 : 4141);
  for (let i = 0; i < 1300; i++) {
    const x = rng() * 256;
    const y = rng() * 256;
    const w = 4 + rng() * 16;
    const h = 3 + rng() * 12;
    ctx.fillStyle = isSnow
      ? rng() > 0.42
        ? 'rgba(255,255,255,0.28)'
        : 'rgba(110,130,160,0.18)'
      : rng() > 0.5
        ? 'rgba(255,255,255,0.09)'
        : 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, y, w, h);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(96, 96);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createWarfrontRoadTexture(
  roadHex: string,
  isCobble: boolean,
  isModern: boolean,
  maxAniso: number
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = roadHex;
  ctx.fillRect(0, 0, 256, 256);

  if (isCobble) {
    const rng = wfMulberry32(1944);
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 8;
      for (let col = -1; col < 17; col++) {
        const shade = Math.floor((rng() - 0.5) * 34);
        ctx.fillStyle = `rgba(${130 + shade},${122 + shade},${112 + shade},0.42)`;
        ctx.fillRect(col * 16 + off + 1, row * 16 + 1, 14, 14);
      }
    }
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(58, 0, 26, 256);
    ctx.fillRect(172, 0, 26, 256);
  } else {
    const rng = wfMulberry32(2023);
    for (let i = 0; i < 800; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.11)';
      ctx.fillRect(rng() * 256, rng() * 256, 4, 3);
    }
    if (isModern) {
      ctx.fillStyle = 'rgba(235,230,210,0.52)';
      ctx.fillRect(123, 18, 10, 74);
      ctx.fillRect(123, 146, 10, 74);
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 64);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = Math.min(8, maxAniso);

  const bump = getBumpTexture(isCobble ? 'road_cobble' : 'road_stone', isCobble ? 'cobble' : 'stone');
  bump.repeat.set(1, 64);
  return { map, bump };
}

function finalizeTex(c: HTMLCanvasElement, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function getFacadeTexture(
  arch: WarArchitectureKind,
  wallColor: string,
  maxAniso: number
): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const key = `${arch}_${wallColor}`;
  if (_facadeCache[key]) return _facadeCache[key];

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 256);

  const rng = wfMulberry32(wallColor.charCodeAt(1) * 97 + arch.length * 13);

  let result: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  if (arch === 'soviet_ruin' || arch === 'ww1_ruin') {
    for (let row = 0; row < 16; row++) {
      const off = (row % 2) * 16;
      for (let col = -1; col < 9; col++) {
        const d = Math.floor((rng() - 0.5) * 32);
        ctx.fillStyle = `rgba(${Math.max(0, d)},${Math.max(0, d)},${Math.max(0, d)},${d < 0 ? 0.22 : 0.14})`;
        ctx.fillRect(col * 32 + off + 1, row * 16 + 1, 30, 14);
      }
    }
    const gr = ctx.createLinearGradient(0, 140, 0, 256);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(18,16,14,0.4)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 140, 256, 116);
    result = { map: finalizeTex(c, maxAniso), bump: getBumpTexture('facade_brick', 'brick') };
  } else if (arch === 'ancient_stone' || arch === 'medieval_castle' || arch === 'ottoman_imperial') {
    for (let row = 0; row < 8; row++) {
      const off = (row % 2) * 32;
      for (let col = -1; col < 5; col++) {
        const d = Math.floor((rng() - 0.5) * 28);
        ctx.fillStyle = d < 0 ? `rgba(25,18,10,${0.18})` : `rgba(255,250,235,${0.14})`;
        ctx.fillRect(col * 64 + off + 2, row * 32 + 2, 60, 28);
      }
    }
    if (arch === 'ottoman_imperial') {
      // Classic alternating ablaq stone band
      ctx.fillStyle = 'rgba(120,40,35,0.28)';
      ctx.fillRect(0, 64, 256, 18);
      ctx.fillRect(0, 160, 256, 18);
    }
    result = { map: finalizeTex(c, maxAniso), bump: getBumpTexture('facade_ashlar', 'ashlar') };
  } else if (arch === 'modern_panel') {
    ctx.strokeStyle = 'rgba(20,25,30,0.36)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 64, 0);
      ctx.lineTo(i * 64, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * 64);
      ctx.lineTo(256, i * 64);
      ctx.stroke();
    }
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = 'rgba(25,28,32,0.16)';
      ctx.fillRect(rng() * 256, rng() * 256, 3 + rng() * 6, 12 + rng() * 28);
    }
    result = { map: finalizeTex(c, maxAniso), bump: getBumpTexture('facade_panel', 'panel') };
  } else if (arch === 'vietnam_hut') {
    for (let y = 0; y < 256; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.06)';
      ctx.fillRect(0, y, 256, 3);
    }
    result = { map: finalizeTex(c, maxAniso), bump: getBumpTexture('facade_stone', 'stone') };
  } else {
    for (let row = 0; row < 12; row++) {
      ctx.fillStyle = row % 2 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.04)';
      ctx.fillRect(0, row * 21, 256, 2);
    }
    for (let i = 0; i < 650; i++) {
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(40,32,22,0.08)';
      ctx.fillRect(rng() * 256, rng() * 256, 4 + rng() * 10, 3 + rng() * 8);
    }
    const gr = ctx.createLinearGradient(0, 175, 0, 256);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(30,24,18,0.28)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 175, 256, 81);
    result = { map: finalizeTex(c, maxAniso), bump: getBumpTexture('facade_stone', 'stone') };
  }

  _facadeCache[key] = result;
  return result;
}

export function createWarfrontSkyDome(theater: WarTheaterSpec): THREE.Mesh {
  const { palette } = theater;
  const geo = new THREE.SphereGeometry(1420, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(palette.skyTop) },
      midColor: { value: new THREE.Color(palette.skyMid) },
      horizonColor: { value: new THREE.Color(palette.skyHorizon) },
      sunDir: { value: new THREE.Vector3(0.45, 0.34, -0.82).normalize() },
      sunColor: { value: new THREE.Color(palette.sunColor) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 sunDir;
      uniform vec3 sunColor;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.30, h));
        col = mix(col, topColor, smoothstep(0.28, 0.88, h));
        float sd = max(dot(normalize(vDir), sunDir), 0.0);
        col += sunColor * pow(sd, 240.0) * 1.35;
        col += sunColor * pow(sd, 10.0) * 0.25;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/** High-detail composite 3D weapon / bow / crossbow / musket / modern firearm */
export function createWarfrontWeaponMesh(weapon: WarWeaponSpec): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#252B33', roughness: 0.28, metalness: 0.88 });
  const parkMat = new THREE.MeshStandardMaterial({ color: '#3B424D', roughness: 0.42, metalness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: weapon.color, roughness: 0.32, metalness: 0.62 });
  const woodMat = new THREE.MeshStandardMaterial({
    color: weapon.woodStock ? '#754826' : '#21262B',
    roughness: weapon.woodStock ? 0.78 : 0.48,
    metalness: weapon.woodStock ? 0.05 : 0.28,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: '#38BDF8', roughness: 0.08, metalness: 0.1, clearcoat: 1 });

  // Ancient/Medieval Bow silhouette
  if (weapon.name.toLowerCase().includes('bow') && !weapon.name.toLowerCase().includes('cross')) {
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.025, 6, 16, Math.PI), woodMat);
    limb.rotation.y = Math.PI / 2;
    limb.position.set(0, 0.05, 0.15);
    const arrow = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.72, 6), accentMat);
    arrow.rotation.x = Math.PI / 2;
    arrow.position.set(0, 0.05, 0.32);
    g.add(limb, arrow);
    return g;
  }

  if (weapon.category === 'pistol') {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.05, 0.3), parkMat);
    frame.position.set(0, 0.015, 0.12);
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.065, 0.32), metalMat);
    slide.position.set(0, 0.055, 0.13);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.19, 0.1), woodMat);
    grip.position.set(0, -0.07, 0.01);
    grip.rotation.x = 0.22;
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.09, 8), accentMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.052, 0.31);
    g.add(frame, slide, grip, muzzle);
    return g;
  }

  const len =
    weapon.category === 'sniper' ? 1.24
      : weapon.category === 'lmg' ? 1.06
        : weapon.category === 'rifle' ? 0.98
          : weapon.category === 'shotgun' ? 0.92
            : weapon.category === 'ar' ? 0.84
              : 0.66;

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.085, len * 0.48), parkMat);
  lower.position.set(0, 0.01, len * 0.16);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.065, len * 0.5), metalMat);
  upper.position.set(0, 0.07, len * 0.17);
  const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.024, 0.06), accentMat);
  bolt.position.set(0.052, 0.065, len * 0.22);
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.115, len * 0.34), woodMat);
  stock.position.set(0, 0.002, -len * 0.18);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.128, 0.03), metalMat);
  plate.position.set(0, 0.002, -len * 0.35);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.025, len * 0.48, 8), metalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.055, len * 0.62);
  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.028, 0.085, 8), accentMat);
  brake.rotation.x = Math.PI / 2;
  brake.position.set(0, 0.055, len * 0.87);
  const guard = new THREE.Mesh(
    new THREE.BoxGeometry(0.092, 0.088, len * 0.28),
    weapon.category === 'smg' && !weapon.woodStock ? parkMat : woodMat
  );
  guard.position.set(0, 0.028, len * 0.45);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.17, 0.082), woodMat);
  grip.position.set(0, -0.075, 0.03);
  grip.rotation.x = 0.25;
  g.add(lower, upper, bolt, stock, plate, barrel, brake, guard, grip);

  // Crossbow prod arms for arbalest/windlass
  if (weapon.name.toLowerCase().includes('arbalest') || weapon.name.toLowerCase().includes('windlass')) {
    const prod = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.04, 0.06), metalMat);
    prod.position.set(0, 0.06, len * 0.65);
    g.add(prod);
  }

  if (weapon.drumMag) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.075, 14), accentMat);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(0, -0.07, len * 0.26);
    g.add(drum);
  } else if (weapon.category === 'lmg') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.17, 0.18), accentMat);
    box.position.set(-0.02, -0.095, len * 0.25);
    g.add(box);
  } else {
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.082), accentMat);
    mag.position.set(0, -0.11, len * 0.25);
    mag.rotation.x = weapon.category === 'ar' ? -0.24 : -0.1;
    g.add(mag);
  }

  if (weapon.category === 'lmg' || weapon.category === 'sniper') {
    for (const sx of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), metalMat);
      leg.position.set(sx * 0.06, -0.08, len * 0.62);
      leg.rotation.z = sx * -0.22;
      leg.rotation.x = -0.35;
      g.add(leg);
    }
  }

  if (weapon.category === 'sniper') {
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.36, 12), metalMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.145, len * 0.2);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.03, 10), lensMat);
    lens.position.set(0, 0.145, len * 0.2 - 0.182);
    lens.rotation.y = Math.PI;
    g.add(scope, lens);
  } else if (weapon.category === 'ar' && !weapon.woodStock) {
    const rds = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.09), metalMat);
    rds.position.set(0, 0.132, len * 0.15);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.04, 0.01), lensMat);
    glass.position.set(0, 0.132, len * 0.15);
    g.add(rds, glass);
  }
  return g;
}

/** Builds a detailed era-authentic building, fort, temple, ruined block, hut, vehicle or rubble cover */
export function createWarfrontBuildingMesh(
  b: WarBuildingBox,
  theater: WarTheaterSpec,
  maxAniso: number
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(b.x, 0, b.z);
  g.rotation.y = b.rotY;

  const { architecture, palette } = theater;
  const facadeTex = getFacadeTexture(architecture, b.color, maxAniso);
  const wallMat = new THREE.MeshStandardMaterial({
    map: facadeTex.map,
    bumpMap: facadeTex.bump,
    bumpScale: 0.1,
    roughness: 0.85,
    metalness: 0.05,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: b.roofColor,
    roughness: 0.66,
    metalness: architecture === 'modern_panel' ? 0.36 : 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: b.trimColor,
    roughness: 0.68,
    metalness: 0.22,
  });
  const winGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#203040',
    roughness: 0.14,
    metalness: 0.55,
    clearcoat: 0.9,
  });
  const litWinMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });

  if (b.kind === 'rubble') {
    const mat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.94 });
    for (let i = 0; i < 6; i++) {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.55 + (i % 3) * 0.28, 0),
        mat
      );
      rock.position.set(
        ((i % 3) - 1) * (b.w * 0.28),
        0.35 + (i % 2) * 0.22,
        (Math.floor(i / 3) - 0.5) * (b.d * 0.32)
      );
      rock.rotation.set(i * 0.8, i * 1.1, i * 0.4);
      rock.castShadow = true;
      rock.receiveShadow = true;
      g.add(rock);
    }
    return g;
  }

  if (b.kind === 'barricade') {
    const bagMat = new THREE.MeshStandardMaterial({ color: '#9E8B66', roughness: 0.95 });
    for (let row = 0; row < 3; row++) {
      const count = 4 - (row === 2 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.72), bagMat);
        bag.position.set(
          (i - (count - 1) * 0.5) * 1.18,
          0.21 + row * 0.38,
          row % 2 === 0 ? 0.08 : -0.08
        );
        bag.rotation.y = (i % 2 - 0.5) * 0.08;
        bag.castShadow = true;
        bag.receiveShadow = true;
        g.add(bag);
      }
    }
    const drum = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.92, 10),
      new THREE.MeshStandardMaterial({ color: '#5A3D2E', roughness: 0.55, metalness: 0.65 })
    );
    drum.position.set(b.w * 0.54, 0.46, 0.1);
    drum.castShadow = true;
    g.add(drum);
    return g;
  }

  if (b.kind === 'crate') {
    const wood = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.88 });
    const box = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wood);
    box.position.y = b.h * 0.5;
    box.castShadow = true;
    box.receiveShadow = true;
    const band = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.08, 0.14, b.d + 0.08), trimMat);
    band.position.y = b.h * 0.5;
    g.add(box, band);
    return g;
  }

  if (b.kind === 'vehicle') {
    const bodyMat = new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.55, metalness: 0.45 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#171A1E', roughness: 0.92 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#334155', roughness: 0.15, metalness: 0.7, clearcoat: 0.9 });
    const lightMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.95, b.d), bodyMat);
    chassis.position.y = 0.88;
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.92, 1.08, b.d * 0.34), bodyMat);
    cab.position.set(0, 1.8, b.d * 0.24);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.82, 0.54, 0.08), glassMat);
    windshield.position.set(0, 1.94, b.d * 0.415);
    const canvas = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.96, 1.34, b.d * 0.56),
      new THREE.MeshStandardMaterial({ color: '#5A5D47', roughness: 0.92 })
    );
    canvas.position.set(0, 1.92, -b.d * 0.2);
    canvas.castShadow = true;
    g.add(chassis, cab, windshield, canvas);
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8), lightMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(sx * (b.w * 0.34), 1.0, b.d * 0.51);
      g.add(hl);
    }
    const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.36, 8);
    rimGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
      for (const sz of [-0.34, 0.34]) {
        const w = new THREE.Mesh(wheelGeo, tireMat);
        w.position.set(sx * (b.w * 0.46), 0.46, sz * b.d);
        const rim = new THREE.Mesh(rimGeo, trimMat);
        rim.position.copy(w.position);
        g.add(w, rim);
      }
    }
    return g;
  }

  if (b.kind === 'pillar') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.62, b.w * 0.72, 0.9, 8), wallMat);
    base.position.y = 0.45;
    base.castShadow = true;
    base.receiveShadow = true;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.5, b.w * 0.5, 0.25, 8), winGlassMat);
    basin.position.y = 0.85;
    const obelisk = new THREE.Mesh(new THREE.BoxGeometry(1.25, 5.2, 1.25), wallMat);
    obelisk.position.y = 3.2;
    obelisk.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.9, 1.45, 4), trimMat);
    cap.position.y = 6.5;
    cap.rotation.y = Math.PI / 4;
    g.add(base, basin, obelisk, cap);
    return g;
  }

  if (b.kind === 'hut') {
    const stiltMat = new THREE.MeshStandardMaterial({ color: '#4E3C26', roughness: 0.92 });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 1.5, 7), stiltMat);
        leg.position.set(sx * (b.w * 0.42), 0.75, sz * (b.d * 0.42));
        g.add(leg);
      }
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(b.w + 1.0, 0.28, b.d + 1.0), stiltMat);
    deck.position.y = 1.45;
    const walls = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h - 1.5, b.d), wallMat);
    walls.position.y = 1.45 + (b.h - 1.5) * 0.5;
    walls.castShadow = true;
    walls.receiveShadow = true;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), litWinMat);
    lantern.position.set(0, 3.05, b.d * 0.5 + 0.55);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.82, 2.7, 4), roofMat);
    roof.position.y = b.h + 1.15;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(b.w / Math.max(b.w, b.d), 1, b.d / Math.max(b.w, b.d));
    roof.castShadow = true;
    g.add(deck, walls, lantern, roof);
    return g;
  }

  // Main multi-story building mass + plinth + cornice
  const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
  body.position.y = b.h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.42, 0.95, b.d + 0.42), trimMat);
  plinth.position.y = 0.475;
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.55, 0.44, b.d + 0.55), trimMat);
  cornice.position.y = b.h - 0.1;
  g.add(body, plinth, cornice);

  // Era-specific rooflines & monumental architectural signatures
  if (architecture === 'ancient_stone') {
    // Classical front colonnade + triangular pediment + rooftop fire brazier
    const colGeo = new THREE.CylinderGeometry(0.32, 0.38, b.h * 0.86, 10);
    for (let i = -2; i <= 2; i++) {
      const col = new THREE.Mesh(colGeo, trimMat);
      col.position.set(i * (b.w * 0.18), b.h * 0.43, b.d * 0.5 + 0.72);
      col.castShadow = true;
      g.add(col);
    }
    const ped = new THREE.Mesh(new THREE.ConeGeometry(b.w * 0.56, 2.3, 4), roofMat);
    ped.position.y = b.h + 1.1;
    ped.rotation.y = Math.PI / 4;
    ped.scale.set(1, 1, b.d / b.w);
    g.add(ped);
    const brazier = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), new THREE.MeshBasicMaterial({ color: '#FB923C' }));
    brazier.position.set(0, b.h + 0.65, b.d * 0.5 + 0.5);
    g.add(brazier);
  } else if (architecture === 'medieval_castle') {
    // Crenellated stone battlements + hanging heraldic war banner + corner watch turret
    for (let x = -b.w * 0.45; x <= b.w * 0.45; x += 2.1) {
      const mF = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.1, 0.55), trimMat);
      mF.position.set(x, b.h + 0.55, b.d * 0.48);
      const mB = mF.clone();
      mB.position.z = -b.d * 0.48;
      g.add(mF, mB);
    }
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, b.h + 3.2, 10), wallMat);
    turret.position.set(b.w * 0.45, (b.h + 3.2) * 0.5, b.d * 0.42);
    turret.castShadow = true;
    const tCap = new THREE.Mesh(new THREE.ConeGeometry(2.15, 2.8, 10), roofMat);
    tCap.position.set(b.w * 0.45, b.h + 4.4, b.d * 0.42);
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 3.6, 0.1),
      new THREE.MeshStandardMaterial({ color: palette.accentColor, roughness: 0.85 })
    );
    banner.position.set(-b.w * 0.2, b.h * 0.65, b.d * 0.5 + 0.16);
    g.add(turret, tCap, banner);
  } else if (architecture === 'ottoman_imperial') {
    // Grand stone dome + drum + gold crescent spire
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.28, b.w * 0.3, 1.8, 14), trimMat);
    drum.position.y = b.h + 0.9;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(b.w * 0.29, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      roofMat
    );
    dome.position.y = b.h + 1.5;
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.12, 1.8, 6),
      new THREE.MeshStandardMaterial({ color: '#EAB308', metalness: 0.85, roughness: 0.25 })
    );
    spire.position.y = b.h + 3.7;
    g.add(drum, dome, spire);
  } else if (architecture === 'french_town' || architecture === 'french_haussmann' || architecture === 'korean_market' || architecture === 'colonial_fort') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.74, 3.2, 4), roofMat);
    roof.position.y = b.h + 1.55;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(b.w / Math.max(b.w, b.d), 1, b.d / Math.max(b.w, b.d));
    roof.castShadow = true;
    const chim = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.9, 1.0), trimMat);
    chim.position.set(b.w * 0.28, b.h + 1.95, -b.d * 0.18);
    g.add(roof, chim);

    if (architecture === 'french_town') {
      const beamMat = new THREE.MeshStandardMaterial({ color: '#473626', roughness: 0.9 });
      for (const side of [-1, 1]) {
        const horiz = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.16, 0.28, 0.18), beamMat);
        horiz.position.set(0, 4.15, side * (b.d * 0.5 + 0.05));
        g.add(horiz);
        for (const vx of [-b.w * 0.42, 0, b.w * 0.42]) {
          const vert = new THREE.Mesh(new THREE.BoxGeometry(0.24, b.h, 0.16), beamMat);
          vert.position.set(vx, b.h * 0.5, side * (b.d * 0.5 + 0.05));
          g.add(vert);
        }
      }
    }
    if (architecture === 'french_haussmann') {
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.68, 0.22, 1.7),
        new THREE.MeshStandardMaterial({ color: palette.accentColor, roughness: 0.82 })
      );
      awning.position.set(0, 3.2, b.d * 0.5 + 0.78);
      awning.rotation.x = 0.26;
      const balc = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.76, 0.16, 1.0), trimMat);
      balc.position.set(0, 6.2, b.d * 0.5 + 0.48);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.76, 0.55, 0.1), trimMat);
      rail.position.set(0, 6.5, b.d * 0.5 + 0.92);
      g.add(awning, balc, rail);
    }
  } else {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.45, 0.75, b.d + 0.45), roofMat);
    parapet.position.y = b.h + 0.35;
    g.add(parapet);
    if (architecture === 'desert_souk' || architecture === 'coastal_market') {
      const cloth = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.7, 0.12, 2.2),
        new THREE.MeshStandardMaterial({ color: Math.abs(Math.round(b.x)) % 2 === 0 ? '#9A3412' : '#1E40AF', roughness: 0.94 })
      );
      cloth.position.set(0, 3.3, b.d * 0.5 + 1.05);
      cloth.rotation.x = 0.14;
      g.add(cloth);
    }
    if (architecture === 'modern_panel') {
      const hvac = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, 1.6), trimMat);
      hvac.position.set(-b.w * 0.2, b.h + 1.1, 0);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 4.5, 6), trimMat);
      ant.position.set(b.w * 0.25, b.h + 2.8, 0);
      g.add(hvac, ant);
      for (const sx of [-b.w * 0.24, b.w * 0.24]) {
        const bal = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.15, 0.98), roofMat);
        bal.position.set(sx, 6.6, b.d * 0.5 + 0.46);
        g.add(bal);
      }
    }
    if (b.damaged) {
      const brokenL = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.36, 2.2, b.d * 0.34), wallMat);
      brokenL.position.set(-b.w * 0.26, b.h + 0.9, b.d * 0.24);
      g.add(brokenL);
    }
  }

  if (palette.isSnow) {
    const snowCap = new THREE.Mesh(
      new THREE.BoxGeometry(b.w + 0.25, 0.32, b.d + 0.25),
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.92 })
    );
    snowCap.position.y = b.h + 0.85;
    g.add(snowCap);
  }

  // Windows with realistic dark vs dimly lit mix + sills
  const rows = Math.max(1, Math.min(4, Math.floor(b.h / 4.2)));
  const cols = Math.max(2, Math.min(4, Math.floor(b.w / 4.2)));
  const winGeo = new THREE.BoxGeometry(1.18, 1.62, 0.14);
  const sillGeo = new THREE.BoxGeometry(1.42, 0.16, 0.28);
  for (let r = 0; r < rows; r++) {
    const wy = 2.75 + r * 3.95;
    if (wy > b.h - 1.35) continue;
    for (let c = 0; c < cols; c++) {
      const wx = (c - (cols - 1) * 0.5) * 3.45;
      const isLit = (r * 7 + c * 3 + Math.abs(Math.round(b.x))) % 11 === 0;
      for (const sz of [-1, 1]) {
        const w = new THREE.Mesh(winGeo, isLit ? litWinMat : winGlassMat);
        w.position.set(wx, wy, sz * (b.d * 0.5 + 0.04));
        const sill = new THREE.Mesh(sillGeo, trimMat);
        sill.position.set(wx, wy - 0.86, sz * (b.d * 0.5 + 0.1));
        g.add(w, sill);
      }
    }
  }

  // Arched wooden doorway + header
  const door = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 2.55, 0.18),
    new THREE.MeshStandardMaterial({ color: '#3B2616', roughness: 0.84 })
  );
  door.position.set(0, 1.275, b.d * 0.5 + 0.06);
  const header = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.3, 0.28), trimMat);
  header.position.set(0, 2.65, b.d * 0.5 + 0.1);
  g.add(door, header);

  return g;
}

/** Instanced multi-biome trees across the 1km² world */
export function createWarfrontFoliage(
  trees: Array<{ x: number; z: number; s: number }>,
  theater: WarTheaterSpec
): THREE.Group {
  const group = new THREE.Group();
  if (trees.length === 0) return group;
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5A412D', roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: theater.palette.foliageColor, roughness: 0.82 });

  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.36, 4.9, 7);
  trunkGeo.translate(0, 2.45, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, trees.length);
  trunks.castShadow = true;

  const crownGeo = theater.palette.isPalm
    ? new THREE.ConeGeometry(3.1, 1.85, 8)
    : theater.palette.isPine
      ? new THREE.ConeGeometry(2.2, 6.2, 8)
      : new THREE.DodecahedronGeometry(2.4, 1);
  crownGeo.translate(0, theater.palette.isPalm ? 5.2 : theater.palette.isPine ? 6.0 : 5.4, 0);
  const crowns = new THREE.InstancedMesh(crownGeo, leafMat, trees.length);
  crowns.castShadow = true;

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  trees.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(0, i * 1.4, 0);
    dummy.scale.setScalar(t.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    crowns.setMatrixAt(i, dummy.matrix);
    color.set(theater.palette.foliageColor);
    color.offsetHSL(((i % 5) - 2) * 0.015, 0, ((i % 3) - 1) * 0.06);
    crowns.setColorAt(i, color);
  });
  trunks.computeBoundingSphere();
  crowns.computeBoundingSphere();
  group.add(trunks, crowns);
  return group;
}

export function createWarfrontStreetlamps(theater: WarTheaterSpec): THREE.Group {
  const g = new THREE.Group();
  if (theater.architecture === 'vietnam_hut' || theater.eraGroup === 'ancient') return g;
  const poleMat = new THREE.MeshStandardMaterial({ color: '#272E36', metalness: 0.72, roughness: 0.42 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });

  for (let z = -260; z <= 120; z += 42) {
    for (const sx of [-1, 1]) {
      const x = sx * 10.6;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.6, 8), poleMat);
      base.position.set(x, 0.3, z);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 5.4, 8), poleMat);
      pole.position.set(x, 2.7, z);
      const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.5, 0.4), bulbMat);
      lantern.position.set(x, 5.5, z);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 4), poleMat);
      cap.position.set(x, 5.88, z);
      cap.rotation.y = Math.PI / 4;
      g.add(base, pole, lantern, cap);
    }
  }
  return g;
}

export function createWarfrontAtmosphereProps(): {
  group: THREE.Group;
  flames: WarFlameProp[];
  smokePuffs: WarSmokePuff[];
} {
  const group = new THREE.Group();
  const flames: WarFlameProp[] = [];
  const smokePuffs: WarSmokePuff[] = [];
  const barrelMat = new THREE.MeshStandardMaterial({ color: '#2F2C2A', roughness: 0.68, metalness: 0.65 });
  const flameMat = new THREE.MeshBasicMaterial({ color: '#FB923C' });
  const smokeMat = new THREE.MeshBasicMaterial({
    color: '#3F444A',
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
  });

  const fireSpots: Array<[number, number]> = [
    [-8.5, 48], [8.5, 8], [-152, -78], [158, -186],
  ];
  fireSpots.forEach(([x, z], i) => {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.95, 10), barrelMat);
    barrel.position.set(x, 0.475, z);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 7), flameMat);
    flame.position.set(x, 1.28, z);
    group.add(barrel, flame);

    const light = i < 2 ? new THREE.PointLight('#FF9838', 14, 18, 1.6) : undefined;
    if (light) {
      light.position.set(x, 1.8, z);
      group.add(light);
    }
    flames.push({ flame, light, baseY: 1.28, phase: i * 1.9 });
  });

  const smokeOrigins: Array<[number, number]> = [
    [-46, -42], [44, -22], [-160, -90], [170, -190], [0, -240],
  ];
  smokeOrigins.forEach(([ox, oz], oi) => {
    for (let k = 0; k < 4; k++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2 + k * 1.2, 1), smokeMat.clone());
      puff.position.set(ox + (k - 1.5) * 1.5, 8 + k * 11, oz);
      group.add(puff);
      smokePuffs.push({
        mesh: puff,
        originY: 8,
        speed: 2.5 + (oi % 2) * 0.8,
        maxH: 54,
        phase: k * 9.5 + oi * 4.1,
      });
    }
  });

  return { group, flames, smokePuffs };
}

/** Builds an authentic sculpted era helmet (17 historical styles!) */
function buildEraHelmet(
  style: WarHelmetStyle,
  helmetMat: THREE.MeshStandardMaterial,
  accentColor: string,
  trimMat: THREE.MeshStandardMaterial
): THREE.Group {
  const h = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: '#D4A037', metalness: 0.82, roughness: 0.28 });
  const crestMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.72 });
  const goggleMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.78, roughness: 0.18 });

  if (style === 'corinthian' || style === 'galea') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), brassMat);
    dome.position.y = 0.29;
    const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.16), brassMat);
    cheekL.position.set(-0.2, 0.16, 0.08);
    const cheekR = cheekL.clone();
    cheekR.position.x = 0.2;
    const crest = new THREE.Mesh(
      new THREE.BoxGeometry(style === 'galea' ? 0.38 : 0.09, 0.16, style === 'galea' ? 0.12 : 0.44),
      crestMat
    );
    crest.position.set(0, 0.56, style === 'galea' ? 0 : -0.02);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.24), brassMat);
    neck.position.set(0, 0.21, -0.14);
    h.add(dome, cheekL, cheekR, crest, neck);
    return h;
  }

  if (style === 'norman') {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.245, 0.34, 12), helmetMat);
    cone.position.y = 0.42;
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.045), helmetMat);
    nasal.position.set(0, 0.24, 0.21);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.255, 0.06, 12), brassMat);
    band.position.y = 0.29;
    h.add(cone, nasal, band);
    return h;
  }

  if (style === 'kettle' || style === 'brodie') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), helmetMat);
    dome.position.y = 0.31;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.39, 0.035, 16), helmetMat);
    brim.position.y = 0.29;
    h.add(dome, brim);
    return h;
  }

  if (style === 'adrian') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.6), helmetMat);
    dome.position.y = 0.29;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.44), helmetMat);
    ridge.position.y = 0.5;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.035, 14), helmetMat);
    brim.position.y = 0.26;
    h.add(dome, ridge, brim);
    return h;
  }

  if (style === 'pickelhaube') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
    dome.position.y = 0.29;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 8), brassMat);
    spike.position.y = 0.61;
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.03), brassMat);
    badge.position.set(0, 0.34, 0.22);
    h.add(dome, spike, badge);
    return h;
  }

  if (style === 'stahlhelm') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.245, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.6), helmetMat);
    dome.position.y = 0.3;
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.305, 0.18, 14, 1, true), helmetMat);
    skirt.position.set(0, 0.23, -0.02);
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.04), trimMat);
    strap.position.set(0, 0.08, 0.16);
    h.add(dome, skirt, strap);
    return h;
  }

  if (style === 'tricorne') {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.22, 0.16, 12), trimMat);
    crown.position.y = 0.36;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.045, 3), helmetMat);
    brim.position.y = 0.31;
    const cockade = new THREE.Mesh(new THREE.CircleGeometry(0.055, 8), brassMat);
    cockade.position.set(0.12, 0.39, 0.2);
    h.add(crown, brim, cockade);
    return h;
  }

  if (style === 'shako') {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.215, 0.34, 14), helmetMat);
    cyl.position.y = 0.44;
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.03), brassMat);
    plate.position.set(0, 0.43, 0.22);
    const plume = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), crestMat);
    plume.position.set(0, 0.66, 0.12);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.16), trimMat);
    visor.position.set(0, 0.28, 0.22);
    h.add(cyl, plate, plume, visor);
    return h;
  }

  if (style === 'turban') {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.115, 10, 16), helmetMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = 0.35;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), crestMat);
    cap.position.y = 0.37;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6), brassMat);
    finial.position.y = 0.62;
    h.add(wrap, cap, finial);
    return h;
  }

  if (style === 'conical') {
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.26, 16), helmetMat);
    hat.position.y = 0.38;
    h.add(hat);
    return h;
  }

  if (style === 'pith') {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), helmetMat);
    dome.position.y = 0.3;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.04, 14), helmetMat);
    brim.position.y = 0.29;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.05, 14), trimMat);
    band.position.y = 0.32;
    h.add(dome, brim, band);
    return h;
  }

  if (style === 'shemagh') {
    const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.255, 12, 10), helmetMat);
    wrap.position.y = 0.28;
    wrap.scale.set(1.06, 0.96, 1.08);
    const agal = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.032, 6, 16), trimMat);
    agal.rotation.x = Math.PI / 2;
    agal.position.y = 0.42;
    const mask = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.14, 0.37), helmetMat);
    mask.position.set(0, 0.13, 0.02);
    h.add(wrap, agal, mask);
    return h;
  }

  if (style === 'fast_tac') {
    // Modern high-cut tactical helmet + NVG shroud + comms earpro headset + IR rail + goggles
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat);
    dome.position.y = 0.3;
    const nvgMount = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.08), trimMat);
    nvgMount.position.set(0, 0.38, 0.22);
    const earL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.08, 10), trimMat);
    earL.rotation.z = Math.PI / 2;
    earL.position.set(-0.23, 0.2, -0.02);
    const earR = earL.clone();
    earR.position.x = 0.23;
    const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.1), goggleMat);
    goggles.position.set(0, 0.33, 0.2);
    const strobe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.1), new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
    strobe.position.set(0, 0.54, -0.05);
    h.add(dome, nvgMount, earL, earR, goggles, strobe);
    return h;
  }

  // Default: M1 / SSh-40 rounded steel helmet with netting band & goggles
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
  dome.position.y = 0.29;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.04, 14), helmetMat);
  brim.position.y = 0.27;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.252, 0.055, 14), trimMat);
  band.position.y = 0.33;
  const goggles = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.08, 0.09), goggleMat);
  goggles.position.set(0, 0.34, 0.19);
  h.add(dome, brim, band, goggles);
  return h;
}

/** Articulated composite 3D soldier with era uniform, helmet, pouches, pauldrons, face & enemy archetype gear */
export function createWarfrontSoldierRig(
  isPlayer: boolean,
  theater: WarTheaterSpec,
  initialWeapon: WarWeaponSpec,
  archetype: WarEnemyArchetype = 'rifleman'
): WarSoldierRig {
  const { palette, uniformStyle } = theater;
  const root = new THREE.Group();
  const scaleMod = !isPlayer && archetype === 'heavy' ? 1.16 : !isPlayer && archetype === 'flanker' ? 0.96 : 1.0;
  root.scale.setScalar(scaleMod);

  const hitMaterials: THREE.MeshStandardMaterial[] = [];
  const baseColors: THREE.Color[] = [];
  const track = (m: THREE.MeshStandardMaterial) => {
    hitMaterials.push(m);
    baseColors.push(m.color.clone());
    return m;
  };

  const uniformHex = isPlayer ? palette.playerUniform : palette.enemyUniform;
  const helmetHex = isPlayer ? palette.playerHelmet : archetype === 'heavy' ? '#27272A' : palette.enemyHelmet;
  const vestHex = isPlayer ? palette.playerVest : archetype === 'heavy' ? '#7F1D1D' : archetype === 'sniper' ? '#1E3A2F' : palette.enemyVest;

  const uniformMat = track(new THREE.MeshStandardMaterial({ color: uniformHex, roughness: 0.84 }));
  const vestMat = track(new THREE.MeshStandardMaterial({ color: vestHex, roughness: 0.56, metalness: 0.26 }));
  const helmetMat = track(new THREE.MeshStandardMaterial({ color: helmetHex, roughness: 0.4, metalness: 0.48 }));
  const bootMat = track(new THREE.MeshStandardMaterial({ color: '#261E18', roughness: 0.72 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: '#DFB38D', roughness: 0.78 }));
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1F2937', roughness: 0.58, metalness: 0.35 });

  // Soft contact shadow disc
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 1.45),
    new THREE.MeshBasicMaterial({ map: getContactShadowTexture(), transparent: true, depthWrite: false, opacity: 0.62 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  // Legs with knee guards, shin wraps & cuffed boots
  const makeLeg = (sx: number) => {
    const legG = new THREE.Group();
    legG.position.set(sx * 0.16, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.25), uniformMat);
    thigh.position.y = -0.28;
    thigh.castShadow = true;
    const knee = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.28), vestMat);
    knee.position.y = -0.37;
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.27), trimMat);
    cuff.position.y = -0.54;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.36), bootMat);
    boot.position.set(0, -0.66, 0.05);
    boot.castShadow = true;
    legG.add(thigh, knee, cuff, boot);
    return legG;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  root.add(leftLeg, rightLeg);

  const body = new THREE.Group();
  body.position.y = 0.78;
  root.add(body);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.7, 0.37), uniformMat);
  torso.position.y = 0.35;
  torso.castShadow = true;
  body.add(torso);

  // Era uniform skirt / greatcoat tail
  if (uniformStyle === 'legionary' || uniformStyle === 'medieval_mail' || uniformStyle === 'imperial_coat' || uniformStyle === 'trench_coat') {
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.4), uniformMat);
    skirt.position.y = -0.02;
    body.add(skirt);
  }

  // Tactical plate carrier / cuirass + cross bandolier + front ammo pouches + belt + canteen
  const vest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 0.44), vestMat);
  vest.position.y = 0.37;
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.68, 0.46), bootMat);
  strap.position.y = 0.36;
  strap.rotation.z = 0.46;
  body.add(vest, strap);

  for (const px of [-0.19, 0, 0.19]) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.17, 0.11), bootMat);
    pouch.position.set(px, 0.27, 0.23);
    body.add(pouch);
  }
  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.1, 0.45), bootMat);
  belt.position.y = 0.09;
  const canteen = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 8), trimMat);
  canteen.position.set(0.37, 0.12, -0.05);
  body.add(belt, canteen);

  // Shoulder pauldrons / epaulettes (extra armored for Heavy archetype!)
  const pSize = !isPlayer && archetype === 'heavy' ? 0.28 : 0.2;
  for (const sx of [-1, 1]) {
    const pauldron = new THREE.Mesh(new THREE.BoxGeometry(pSize, 0.15, 0.38), vestMat);
    pauldron.position.set(sx * 0.39, 0.62, 0);
    pauldron.rotation.z = sx * -0.18;
    body.add(pauldron);
  }

  // Field backpack, bedroll & radio whip
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.25), vestMat);
  pack.position.set(0, 0.38, -0.29);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.52, 8), uniformMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.66, -0.27);
  const antenna = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, 0.72, 4),
    new THREE.MeshStandardMaterial({ color: '#1F2937', metalness: 0.7 })
  );
  antenna.position.set(0.16, 0.88, -0.33);
  body.add(pack, bedroll, antenna);

  // Sniper cloak cape for sniper enemies
  if (!isPlayer && archetype === 'sniper') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.82, 0.1),
      new THREE.MeshStandardMaterial({ color: '#1F3A2E', roughness: 0.94 })
    );
    cape.position.set(0, 0.24, -0.22);
    cape.rotation.x = 0.12;
    body.add(cape);
  }

  // Holstered secondary weapon slung on back
  const holsteredHolder = new THREE.Group();
  holsteredHolder.position.set(-0.02, 0.44, -0.46);
  holsteredHolder.rotation.set(0.22, Math.PI * 0.5, 0.65);
  holsteredHolder.scale.setScalar(0.95);
  holsteredHolder.add(createWarfrontWeaponMesh(theater.weapons[theater.weapons.length - 1]));
  body.add(holsteredHolder);

  // Head + facial features + collar scarf + era-accurate sculpted helmet
  const head = new THREE.Group();
  head.position.y = 0.73;
  body.add(head);

  const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.42), vestMat);
  scarf.position.y = 0.04;
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), skinMat);
  skull.position.y = 0.22;
  skull.castShadow = true;
  // Crisp sculpted eyes/brow
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.05), trimMat);
  brow.position.set(0, 0.25, 0.175);
  head.add(scarf, skull, brow);

  head.add(
    buildEraHelmet(
      isPlayer ? theater.playerHelmetStyle : theater.enemyHelmetStyle,
      helmetMat,
      isPlayer ? palette.accentColor : '#DC2626',
      trimMat
    )
  );

  // Enemy archetype readability shoulder band
  if (!isPlayer) {
    const bandColor = archetype === 'heavy' ? '#F97316' : archetype === 'sniper' ? '#A855F7' : archetype === 'flanker' ? '#FACC15' : '#DC2626';
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.095, 0.46),
      new THREE.MeshBasicMaterial({ color: bandColor })
    );
    band.position.y = 0.57;
    body.add(band);
  }

  // Two-handed rifle grip arms + tactical gloves
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.41, 0.56, 0.08);
  const laMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.54, 0.18), uniformMat);
  laMesh.position.set(0.08, -0.06, 0.24);
  laMesh.rotation.set(Math.PI / 2 - 0.18, 0, -0.35);
  leftArm.add(laMesh);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.41, 0.56, 0.06);
  const raMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.18), uniformMat);
  raMesh.position.set(0, -0.09, 0.22);
  raMesh.rotation.x = Math.PI / 2 - 0.15;
  const glove = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.15), bootMat);
  glove.position.set(0, -0.04, 0.48);
  rightArm.add(raMesh, glove);
  body.add(rightArm);

  const weaponHolder = new THREE.Group();
  weaponHolder.position.set(-0.05, -0.02, 0.5);
  weaponHolder.scale.setScalar(1.32);
  weaponHolder.add(createWarfrontWeaponMesh(initialWeapon));
  rightArm.add(weaponHolder);

  // Star muzzle flash
  const muzzleFlash = new THREE.Group();
  muzzleFlash.position.set(-0.05, 0.04, 1.6);
  const mfCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.96 }));
  const mfSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.54, 6), new THREE.MeshBasicMaterial({ color: '#FB923C' }));
  mfSpike.rotation.x = Math.PI / 2;
  mfSpike.position.z = 0.24;
  muzzleFlash.add(mfCore, mfSpike);
  muzzleFlash.visible = false;
  rightArm.add(muzzleFlash);

  // Sniper scope glint telegraph
  let scopeGlint: THREE.Mesh | undefined;
  if (!isPlayer && archetype === 'sniper') {
    scopeGlint = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      new THREE.MeshBasicMaterial({ color: '#EF4444', transparent: true, opacity: 0.92 })
    );
    scopeGlint.position.set(-0.05, 0.18, 1.05);
    scopeGlint.visible = false;
    rightArm.add(scopeGlint);
  }

  // Diegetic floating HP bar (wounded enemies)
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 2.38, 0);
  const hpBg = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 0.115),
    new THREE.MeshBasicMaterial({ color: '#0F172A', side: THREE.DoubleSide })
  );
  const hpBarFill = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.08),
    new THREE.MeshBasicMaterial({ color: archetype === 'heavy' ? '#F97316' : '#EF4444', side: THREE.DoubleSide })
  );
  hpBarFill.position.z = 0.01;
  hpBarGroup.add(hpBg, hpBarFill);
  hpBarGroup.visible = false;
  root.add(hpBarGroup);

  return {
    root, body, head, leftLeg, rightLeg, leftArm, rightArm,
    weaponHolder, holsteredHolder, muzzleFlash, scopeGlint,
    hpBarGroup, hpBarFill, hitMaterials, baseColors,
    currentWeaponId: initialWeapon.id,
    recoil: 0, flashUntil: 0, deathProgress: 0,
  };
}

/** Builds composite 3D interactive battlefield traps */
export function createWarfrontTrapMesh(trap: WarTrapSpec): WarTrapRig {
  const group = new THREE.Group();
  group.position.set(trap.x, 0, trap.z);
  group.rotation.y = trap.rotY;

  const darkSteel = new THREE.MeshStandardMaterial({ color: '#272C33', metalness: 0.82, roughness: 0.34 });
  const rustSteel = new THREE.MeshStandardMaterial({ color: '#524034', metalness: 0.58, roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#614226', roughness: 0.9 });

  if (trap.kind === 'landmine') {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.16, 14), darkSteel);
    disc.position.y = 0.08;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.22, 10), rustSteel);
    plate.position.y = 0.12;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshBasicMaterial({ color: '#EF4444' })
    );
    beacon.position.y = 0.26;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 0.88, 20),
      new THREE.MeshBasicMaterial({ color: '#EF4444', side: THREE.DoubleSide, transparent: true, opacity: 0.4 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(disc, plate, beacon, ring);
    return { group, beacon };
  }

  if (trap.kind === 'tripwire') {
    for (const sx of [-1, 1]) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.05, 6), woodMat);
      stake.position.set(sx * 2.1, 0.525, 0);
      group.add(stake);
    }
    const wire = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.03, 0.03),
      new THREE.MeshBasicMaterial({ color: '#FACC15' })
    );
    wire.position.set(0, 0.56, 0);
    const charge = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.42, 8), new THREE.MeshStandardMaterial({ color: '#991B1B', metalness: 0.5 }));
    charge.position.set(-1.95, 0.52, 0.1);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: '#FACC15' }));
    beacon.position.set(-1.95, 0.8, 0.1);
    group.add(wire, charge, beacon);
    return { group, beacon };
  }

  if (trap.kind === 'bear_trap') {
    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 12), rustSteel);
    pan.position.y = 0.05;
    const jawGeo = new THREE.TorusGeometry(0.56, 0.065, 6, 14, Math.PI);
    const jawL = new THREE.Mesh(jawGeo, darkSteel);
    jawL.position.y = 0.08;
    jawL.rotation.x = Math.PI / 2;
    const jawR = jawL.clone();
    jawR.rotation.z = Math.PI;
    group.add(pan, jawL, jawR);
    return { group, jawL, jawR };
  }

  if (trap.kind === 'barbed_wire') {
    for (const sx of [-1.8, 0, 1.8]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 18), darkSteel);
      coil.position.set(sx, 0.66, 0);
      coil.rotation.y = Math.PI / 2 + sx * 0.2;
      group.add(coil);
    }
    for (const sx of [-2.1, 2.1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), woodMat);
      post.position.set(sx, 0.67, 0);
      post.rotation.z = sx > 0 ? -0.18 : 0.18;
      group.add(post);
    }
    return { group };
  }

  // explosive_barrel
  const drum = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 1.48, 14),
    new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.42, metalness: 0.55 })
  );
  drum.position.y = 0.74;
  drum.castShadow = true;
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.555, 0.555, 0.24, 14),
    new THREE.MeshBasicMaterial({ color: '#FACC15' })
  );
  stripe.position.y = 0.85;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 8), darkSteel);
  cap.position.set(0.22, 1.5, 0);
  group.add(drum, stripe, cap);
  return { group };
}

export function createWarfrontWeather(kind: WarWeatherKind): WarWeatherSystem {
  const count = kind === 'rain' ? 880 : kind === 'snow' ? 680 : 360;
  const positions = new Float32Array(count * 3);
  const velocities = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 180;
    positions[i * 3 + 1] = Math.random() * 52;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    velocities[i] =
      kind === 'rain' ? 22 + Math.random() * 12 : kind === 'snow' ? 2.4 + Math.random() * 2.4 : 0.8 + Math.random() * 1.4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const color =
    kind === 'snow' ? '#FFFFFF' : kind === 'rain' ? '#CBD5E1' : kind === 'dust' ? '#E8C48F' : kind === 'mist' ? '#B7D4BC' : '#D8D2C8';
  const mat = new THREE.PointsMaterial({
    color,
    size: kind === 'snow' ? 0.42 : kind === 'rain' ? 0.24 : 0.48,
    transparent: true,
    opacity: kind === 'rain' ? 0.52 : 0.65,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  return { points, kind, velocities };
}

/** Tall checkpoint beacon visible across the colossal 1km² city */
export function createWarfrontCheckpointMesh(accentColor: string): {
  group: THREE.Group;
  ring: THREE.Mesh;
  flag: THREE.Mesh;
  beam: THREE.Mesh;
} {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.14, 14, 8),
    new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.72, roughness: 0.28 })
  );
  pole.position.y = 7;
  const flag = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 2.0, 0.1),
    new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#991B1B', emissiveIntensity: 0.45, roughness: 0.68 })
  );
  flag.position.set(1.8, 12.2, 0);
  const ringGeo = new THREE.RingGeometry(5.6, 6.4, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: accentColor, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
  );
  ring.position.y = 0.1;
  // Soft translucent sky flare column for long-range orientation across 1km²
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 2.2, 110, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: accentColor, transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide })
  );
  beam.position.y = 55;
  group.add(pole, flag, ring, beam);
  return { group, ring, flag, beam };
}
