import type {
  BrBuildingCollider,
  BrGameMode,
  BrSkinId,
  BrSkinSpec,
  BrWeaponId,
  BrWeaponSpec,
} from '../types/battleRoyale';

export const BR_ISLAND_RADIUS = 148;
export const BR_OCEAN_LEVEL = -1.6;

export const BR_TEAM_COLORS = [
  '#3B82F6', // Alpha - Cobalt
  '#EF4444', // Bravo - Crimson
  '#10B981', // Charlie - Emerald
  '#F59E0B', // Delta - Amber
  '#A855F7', // Echo - Violet
  '#EC4899', // Foxtrot - Rose
  '#06B6D4', // Golf - Cyan
  '#F97316', // Hotel - Orange
  '#84CC16', // India - Lime
  '#EAB308', // Juliet - Gold
  '#6366F1', // Kilo - Indigo
  '#14B8A6', // Lima - Teal
  '#FB7185', // Mike - Coral
  '#38BDF8', // November - Sky
  '#C084FC', // Oscar - Orchid
  '#FBBF24', // Papa - Sun
];

export const BR_SQUAD_NAMES = [
  'Alpha',
  'Bravo',
  'Charlie',
  'Delta',
  'Echo',
  'Foxtrot',
  'Golf',
  'Hotel',
  'India',
  'Juliet',
  'Kilo',
  'Lima',
  'Mike',
  'November',
  'Oscar',
  'Papa',
];

export const BR_STARTER_ARSENAL: BrWeaponId[] = [
  'ak47',
  'scar',
  'mp40',
  'm1887',
  'm1014',
  'awm',
  'groza',
  'deagle',
  'p90',
];

export const BR_WEAPONS: Record<BrWeaponId, BrWeaponSpec> = {
  ak47: {
    id: 'ak47',
    name: 'AK47 Flame',
    category: 'ar',
    damage: 34,
    headshotMult: 2.0,
    fireDelay: 0.145,
    magSize: 30,
    reloadSec: 1.75,
    range: 155,
    spread: 0.022,
    pellets: 1,
    color: '#EF4444',
  },
  scar: {
    id: 'scar',
    name: 'SCAR Titan',
    category: 'ar',
    damage: 28,
    headshotMult: 1.9,
    fireDelay: 0.125,
    magSize: 30,
    reloadSec: 1.65,
    range: 145,
    spread: 0.017,
    pellets: 1,
    color: '#3B82F6',
  },
  mp40: {
    id: 'mp40',
    name: 'MP40 Cobra',
    category: 'smg',
    damage: 19,
    headshotMult: 1.75,
    fireDelay: 0.082,
    magSize: 32,
    reloadSec: 1.35,
    range: 72,
    spread: 0.032,
    pellets: 1,
    color: '#22C55E',
  },
  m1887: {
    id: 'm1887',
    name: 'M1887 One-Tap',
    category: 'shotgun',
    damage: 20,
    headshotMult: 1.75,
    fireDelay: 0.55,
    magSize: 2,
    reloadSec: 1.3,
    range: 30,
    spread: 0.068,
    pellets: 6,
    color: '#EC4899',
  },
  m1014: {
    id: 'm1014',
    name: 'M1014 Fury',
    category: 'shotgun',
    damage: 16,
    headshotMult: 1.6,
    fireDelay: 0.62,
    magSize: 6,
    reloadSec: 2.0,
    range: 34,
    spread: 0.075,
    pellets: 6,
    color: '#F97316',
  },
  awm: {
    id: 'awm',
    name: 'AWM Dragon',
    category: 'sniper',
    damage: 94,
    headshotMult: 2.2,
    fireDelay: 1.0,
    magSize: 5,
    reloadSec: 2.0,
    range: 245,
    spread: 0.0022,
    pellets: 1,
    color: '#A855F7',
    zoomFov: 22,
  },
  groza: {
    id: 'groza',
    name: 'Groza Royal',
    category: 'ar',
    damage: 32,
    headshotMult: 1.95,
    fireDelay: 0.11,
    magSize: 30,
    reloadSec: 1.55,
    range: 160,
    spread: 0.015,
    pellets: 1,
    color: '#EAB308',
  },
  deagle: {
    id: 'deagle',
    name: 'Desert Eagle',
    category: 'pistol',
    damage: 46,
    headshotMult: 2.35,
    fireDelay: 0.34,
    magSize: 7,
    reloadSec: 1.25,
    range: 95,
    spread: 0.014,
    pellets: 1,
    color: '#FACC15',
  },
  p90: {
    id: 'p90',
    name: 'P90 Storm',
    category: 'smg',
    damage: 18,
    headshotMult: 1.7,
    fireDelay: 0.076,
    magSize: 50,
    reloadSec: 1.55,
    range: 82,
    spread: 0.028,
    pellets: 1,
    color: '#06B6D4',
  },
  pistol: {
    id: 'pistol',
    name: 'USP Tactical',
    category: 'pistol',
    damage: 17,
    headshotMult: 1.65,
    fireDelay: 0.24,
    magSize: 15,
    reloadSec: 1.1,
    range: 62,
    spread: 0.025,
    pellets: 1,
    color: '#94A3B8',
  },
};

export const BR_SKINS: BrSkinSpec[] = [
  {
    id: 'crimson_striker',
    name: 'Crimson Striker',
    jacketColor: '#DC2626',
    vestColor: '#1E293B',
    accentColor: '#FACC15',
    helmetColor: '#111827',
    pantsColor: '#334155',
    tagline: 'Street assault specialist with high-vis scarlet jacket.',
  },
  {
    id: 'azure_ghost',
    name: 'Azure Ghost',
    jacketColor: '#2563EB',
    vestColor: '#0F172A',
    accentColor: '#38BDF8',
    helmetColor: '#E2E8F0',
    pantsColor: '#1E293B',
    tagline: 'Stealth flanker outfitted in coastal cobalt armor.',
  },
  {
    id: 'solar_viper',
    name: 'Solar Viper',
    jacketColor: '#D97706',
    vestColor: '#292524',
    accentColor: '#FDE047',
    helmetColor: '#451A03',
    pantsColor: '#3F3F46',
    tagline: 'Aggressive rusher built for hot drops and compound clears.',
  },
  {
    id: 'emerald_warden',
    name: 'Emerald Warden',
    jacketColor: '#059669',
    vestColor: '#1C1917',
    accentColor: '#34D399',
    helmetColor: '#064E3B',
    pantsColor: '#27272A',
    tagline: 'Island scout with jungle-ready tactical rigging.',
  },
];

export const BR_MODE_CONFIG: Record<
  BrGameMode,
  { squadSize: number; teamCount: number; totalFighters: number; label: string; desc: string }
> = {
  squad: {
    squadSize: 4,
    teamCount: 10,
    totalFighters: 40,
    label: 'Squad (4v4×10)',
    desc: '40 fighters across 10 squads — drop with friends or matched teammates.',
  },
  duo: {
    squadSize: 2,
    teamCount: 16,
    totalFighters: 32,
    label: 'Duo (2×16)',
    desc: '32 fighters in tight 2-player pairs battling for the final circle.',
  },
  solo: {
    squadSize: 1,
    teamCount: 32,
    totalFighters: 32,
    label: 'Solo (32 Free-For-All)',
    desc: 'Every fighter for themselves across the entire tropical island.',
  },
};

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Smooth deterministic terrain height shared identically between Server and Three.js Client */
export function brTerrainHeight(x: number, z: number): number {
  const dist = Math.hypot(x, z);
  const edgeFade = Math.max(0, Math.min(1, (BR_ISLAND_RADIUS - dist) / 28));
  const beachShelf = edgeFade * edgeFade * (3 - 2 * edgeFade);

  // Keep central clocktower courtyard relatively flat for clean fights
  const centerFlat = Math.max(0, Math.min(1, (dist - 18) / 22));

  const rolling =
    (Math.sin(x * 0.032) * Math.cos(z * 0.028) * 3.1 +
      Math.sin((x + z) * 0.019) * 2.2 +
      Math.cos(x * 0.075 - z * 0.055) * 0.85) *
    centerFlat;

  const ridgePeak =
    Math.exp(-((x + 58) * (x + 58) + (z + 46) * (z + 46)) / 950) * 6.5 +
    Math.exp(-((x - 62) * (x - 62) + (z - 38) * (z - 38)) / 1080) * 5.2;

  const h = (rolling + ridgePeak + 1.35) * beachShelf - (1 - beachShelf) * 2.6;
  return h;
}

export interface BrLandmark {
  name: string;
  x: number;
  z: number;
}

export const BR_LANDMARKS: BrLandmark[] = [
  { name: 'Clock Tower', x: 0, z: 0 },
  { name: 'Cargo Docks', x: 64, z: -36 },
  { name: 'Palm Village', x: -58, z: 32 },
  { name: 'Factory Yard', x: -16, z: -68 },
  { name: 'Radar Peak', x: -58, z: -46 },
  { name: 'Bayfront Villas', x: 46, z: 54 },
  { name: 'East Ridge', x: 62, z: 38 },
];

/** Deterministic island buildings & cover shared between server collisions/LOS and 3D rendering */
export function generateBrBuildings(seed = 2026): BrBuildingCollider[] {
  const rng = mulberry32(seed);
  const list: BrBuildingCollider[] = [];

  const pushBuilding = (b: Omit<BrBuildingCollider, 'id'>) => {
    list.push({ ...b, id: `b_${list.length}` });
  };

  // Central Clock Tower landmark compound
  pushBuilding({
    kind: 'clocktower',
    x: 0,
    z: 0,
    w: 9.5,
    d: 9.5,
    h: 16.5,
    rotY: 0,
    color: '#D6CFC2',
    roofColor: '#991B1B',
  });

  // Ring of villas & sandbag bunkers around center
  const centerHouses = [
    { x: -19, z: -14, rotY: 0.25 },
    { x: 20, z: -15, rotY: -0.2 },
    { x: -20, z: 16, rotY: 1.4 },
    { x: 19, z: 17, rotY: 1.7 },
  ];
  for (const h of centerHouses) {
    pushBuilding({
      kind: 'house',
      x: h.x,
      z: h.z,
      w: 8.5,
      d: 7.2,
      h: 5.0,
      rotY: h.rotY,
      color: rng() > 0.5 ? '#E7DFD1' : '#DCE4E8',
      roofColor: rng() > 0.5 ? '#B91C1C' : '#C2410C',
    });
  }

  // Cargo Docks shipping container yard
  const containerColors = ['#1D4ED8', '#DC2626', '#D97706', '#047857'];
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    pushBuilding({
      kind: 'container',
      x: 50 + col * 9.2,
      z: -48 + row * 12.5,
      w: 7.8,
      d: 3.1,
      h: 3.2,
      rotY: (i % 3 === 0 ? 0.1 : 0) + (row === 1 ? 0.08 : 0),
      color: containerColors[i % containerColors.length],
      roofColor: containerColors[i % containerColors.length],
    });
  }
  pushBuilding({
    kind: 'warehouse',
    x: 68,
    z: -24,
    w: 16,
    d: 10,
    h: 6.4,
    rotY: -0.15,
    color: '#94A3B8',
    roofColor: '#334155',
  });

  // Factory Yard
  pushBuilding({
    kind: 'warehouse',
    x: -18,
    z: -68,
    w: 18,
    d: 11,
    h: 7.0,
    rotY: 0.1,
    color: '#CBD5E1',
    roofColor: '#475569',
  });
  pushBuilding({
    kind: 'bunker',
    x: 4,
    z: -64,
    w: 7.5,
    d: 5.5,
    h: 3.2,
    rotY: 0,
    color: '#9CA3AF',
    roofColor: '#4B5563',
  });

  // Palm Village cluster
  const villageOffsets = [
    [-70, 22],
    [-54, 24],
    [-64, 42],
    [-46, 38],
    [-76, 39],
  ];
  for (const [vx, vz] of villageOffsets) {
    pushBuilding({
      kind: 'house',
      x: vx,
      z: vz,
      w: 7.8 + rng() * 1.8,
      d: 6.5 + rng() * 1.4,
      h: 4.5 + rng() * 1.2,
      rotY: (rng() - 0.5) * 0.8,
      color: rng() > 0.45 ? '#F1E8D7' : '#E2E8F0',
      roofColor: rng() > 0.5 ? '#B45309' : '#991B1B',
    });
  }

  // Bayfront Villas
  const villaOffsets = [
    [36, 48],
    [54, 46],
    [46, 66],
    [66, 60],
  ];
  for (const [vx, vz] of villaOffsets) {
    pushBuilding({
      kind: 'house',
      x: vx,
      z: vz,
      w: 8.6,
      d: 7.4,
      h: 5.2,
      rotY: (rng() - 0.5) * 0.7,
      color: '#F5EFE6',
      roofColor: '#0E7490',
    });
  }

  // Watchtowers on ridges
  const towers = [
    [-58, -46],
    [62, 38],
    [6, 78],
    [-82, -16],
  ];
  for (const [tx, tz] of towers) {
    pushBuilding({
      kind: 'tower',
      x: tx,
      z: tz,
      w: 4.8,
      d: 4.8,
      h: 11.0,
      rotY: 0,
      color: '#78716C',
      roofColor: '#3F3F46',
    });
  }

  // Scattered tactical boulders & sandbag bunkers for open-field firefights
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2 + rng() * 0.25;
    const rad = 28 + rng() * 82;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    // Skip overlapping existing buildings
    if (list.some((b) => Math.hypot(b.x - x, b.z - z) < 12)) continue;
    pushBuilding({
      kind: i % 3 === 0 ? 'bunker' : 'rock',
      x,
      z,
      w: i % 3 === 0 ? 5.6 : 4.2 + rng() * 3.0,
      d: i % 3 === 0 ? 3.2 : 3.6 + rng() * 2.6,
      h: i % 3 === 0 ? 2.2 : 2.8 + rng() * 2.2,
      rotY: rng() * Math.PI,
      color: i % 3 === 0 ? '#A8A29E' : '#78716C',
      roofColor: '#57534E',
    });
  }

  return list;
}

export function pointHitsBuilding(
  x: number,
  z: number,
  radius: number,
  b: BrBuildingCollider
): boolean {
  const dx = x - b.x;
  const dz = z - b.z;
  const cos = Math.cos(-b.rotY);
  const sin = Math.sin(-b.rotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  return Math.abs(lx) < b.w * 0.5 + radius && Math.abs(lz) < b.d * 0.5 + radius;
}

export function pushOutOfBuilding(
  x: number,
  z: number,
  radius: number,
  b: BrBuildingCollider
): { x: number; z: number; hit: boolean } {
  const dx = x - b.x;
  const dz = z - b.z;
  const cos = Math.cos(-b.rotY);
  const sin = Math.sin(-b.rotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  const hw = b.w * 0.5 + radius;
  const hd = b.d * 0.5 + radius;
  if (Math.abs(lx) >= hw || Math.abs(lz) >= hd) {
    return { x, z, hit: false };
  }
  const ox = hw - Math.abs(lx);
  const oz = hd - Math.abs(lz);
  let nlx = lx;
  let nlz = lz;
  if (ox < oz) {
    nlx = lx >= 0 ? hw : -hw;
  } else {
    nlz = lz >= 0 ? hd : -hd;
  }
  const rcos = Math.cos(b.rotY);
  const rsin = Math.sin(b.rotY);
  return {
    x: b.x + nlx * rcos - nlz * rsin,
    z: b.z + nlx * rsin + nlz * rcos,
    hit: true,
  };
}

/** Ray-vs-OBB distance check for bullets (returns distance t or null) */
export function rayHitBuilding(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  b: BrBuildingCollider
): number | null {
  const base = brTerrainHeight(b.x, b.z) - 1.2;
  const top = base + b.h + 1.2;
  const cos = Math.cos(-b.rotY);
  const sin = Math.sin(-b.rotY);

  const rox = (ox - b.x) * cos - (oz - b.z) * sin;
  const roz = (ox - b.x) * sin + (oz - b.z) * cos;
  const rdx = dx * cos - dz * sin;
  const rdz = dx * sin + dz * cos;

  const minX = -b.w * 0.5;
  const maxX = b.w * 0.5;
  const minZ = -b.d * 0.5;
  const maxZ = b.d * 0.5;

  let tMin = 0;
  let tMax = maxDist;

  const axes: Array<[number, number, number, number]> = [
    [rox, rdx, minX, maxX],
    [oy, dy, base, top],
    [roz, rdz, minZ, maxZ],
  ];

  for (const [o, d, mn, mx] of axes) {
    if (Math.abs(d) < 1e-6) {
      if (o < mn || o > mx) return null;
    } else {
      let t1 = (mn - o) / d;
      let t2 = (mx - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }
  return tMin > 0 && tMin <= maxDist ? tMin : null;
}

export function rayHitGlooWall(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  g: { x: number; y: number; z: number; rotY: number; w: number; h: number }
): number | null {
  const cos = Math.cos(-g.rotY);
  const sin = Math.sin(-g.rotY);
  const rox = (ox - g.x) * cos - (oz - g.z) * sin;
  const roz = (ox - g.x) * sin + (oz - g.z) * cos;
  const rdx = dx * cos - dz * sin;
  const rdz = dx * sin + dz * cos;

  const hw = g.w * 0.5;
  const hd = 0.45;
  let tMin = 0;
  let tMax = maxDist;

  const axes: Array<[number, number, number, number]> = [
    [rox, rdx, -hw, hw],
    [oy, dy, g.y, g.y + g.h],
    [roz, rdz, -hd, hd],
  ];
  for (const [o, d, mn, mx] of axes) {
    if (Math.abs(d) < 1e-6) {
      if (o < mn || o > mx) return null;
    } else {
      let t1 = (mn - o) / d;
      let t2 = (mx - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }
  return tMin > 0 && tMin <= maxDist ? tMin : null;
}
