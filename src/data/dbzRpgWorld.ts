import {
  DbzBoostPadSpec,
  DbzDistrictSpec,
  DbzDragonBallSpot,
  DbzEnemyKind,
  DbzEnemySpawn,
  DbzHeroId,
  DbzHeroSpec,
  DbzNpcRole,
  DbzNpcSpec,
  DbzPuzzleSwitchKind,
  DbzPuzzleSwitchSpec,
  DbzRoadSegment,
  DbzRpgProgress,
  DbzTrapKind,
  DbzTrapSpec,
  DbzWeaponId,
  DbzWeaponSpec,
  DbzWorldProp,
  DbzZoneId,
  DbzZoneSpec,
} from '../types/dragonBall25d';
import dbzBannerUrl from '../assets/images/dbz_25d_banner_1798544124832.jpg';

export const DBZ_25D_BANNER = dbzBannerUrl;

// 20x larger surface area again compared to 18800x13400 (5.04 billion px²!)
export const DBZ_WORLD_W = 84000;
export const DBZ_WORLD_H = 60000;
export const DBZ_CENTER_X = 42000;
export const DBZ_CENTER_Y = 30000;
export const DBZ_BOSS_X = 72000;
export const DBZ_BOSS_Y = 30000;
export const DBZ_PORTAL_EAST_X = 81200;
export const DBZ_PORTAL_WEST_X = 800;
export const DBZ_SECTOR_SIZE = 2400;

export const DBZ_WEAPONS: DbzWeaponSpec[] = [
  {
    id: 'power_pole',
    name: 'Power Pole',
    nameAr: 'عصا القوة',
    bonusLabel: 'Long Sweep +36px',
    bonusLabelAr: 'مدى طويل +36',
    color: '#DC2626',
    glowColor: '#FCA5A5',
    atkMult: 1.08,
    rangeBonus: 36,
    speedBonus: 0,
    kiGainBonus: 2,
  },
  {
    id: 'z_sword',
    name: 'Z-Sword',
    nameAr: 'سيف Z الأسطوري',
    bonusLabel: '+32% Damage',
    bonusLabelAr: '+32% ضرر حاسم',
    color: '#E0F2FE',
    glowColor: '#38BDF8',
    atkMult: 1.32,
    rangeBonus: 22,
    speedBonus: 0,
    kiGainBonus: 1,
  },
  {
    id: 'ki_gauntlets',
    name: 'Ki Gauntlets',
    nameAr: 'قفازات الكي',
    bonusLabel: '+Ki & Speed',
    bonusLabelAr: 'سرعة + شحن كي مضاعف',
    color: '#FACC15',
    glowColor: '#FEF08A',
    atkMult: 1.05,
    rangeBonus: 4,
    speedBonus: 42,
    kiGainBonus: 7,
  },
  {
    id: 'destructo_disc',
    name: 'Destructo Disc',
    nameAr: 'قرص التدمير',
    bonusLabel: 'Ranged Razor Disc',
    bonusLabelAr: 'قرص قاطع بعيد المدى',
    color: '#F59E0B',
    glowColor: '#FDE047',
    atkMult: 1.18,
    rangeBonus: 28,
    speedBonus: 16,
    kiGainBonus: 3,
  },
];

export const DBZ_HEROES: DbzHeroSpec[] = [
  {
    id: 'goku',
    name: 'Son Goku',
    nameAr: 'غوكو',
    title: 'Saiyan Protector',
    titleAr: 'حامي الأرض السايان',
    giColor: '#EA580C',
    secondaryColor: '#1D4ED8',
    accentColor: '#FACC15',
    skinColor: '#FDBA74',
    hairColor: '#111827',
    auraColor: '#FDE047',
    beamColor: '#38BDF8',
    beamName: 'Kamehameha',
    beamNameAr: 'كامي هامي ها',
    ultName: 'Spirit Bomb',
    ultNameAr: 'قنبلة الروح',
    weaponKind: 'power_pole',
    defaultWeapon: 'power_pole',
    baseHp: 230,
    baseAtk: 26,
    baseSpeed: 310,
  },
  {
    id: 'vegeta',
    name: 'Vegeta',
    nameAr: 'فيجيتا',
    title: 'Prince of Saiyans',
    titleAr: 'أمير السايان',
    giColor: '#1D4ED8',
    secondaryColor: '#F8FAFC',
    accentColor: '#F59E0B',
    skinColor: '#FED7AA',
    hairColor: '#0F172A',
    auraColor: '#FACC15',
    beamColor: '#C084FC',
    beamName: 'Galick Gun',
    beamNameAr: 'غاليك غان',
    ultName: 'Final Flash',
    ultNameAr: 'فاينال فلاش',
    weaponKind: 'fist',
    defaultWeapon: 'ki_gauntlets',
    baseHp: 215,
    baseAtk: 30,
    baseSpeed: 320,
  },
  {
    id: 'gohan',
    name: 'Gohan',
    nameAr: 'غوهان',
    title: 'Awakened Scholar',
    titleAr: 'السايان المستيقظ',
    giColor: '#5B21B6',
    secondaryColor: '#DC2626',
    accentColor: '#FDE047',
    skinColor: '#FDBA74',
    hairColor: '#1E293B',
    auraColor: '#FDE047',
    beamColor: '#FACC15',
    beamName: 'Masenko',
    beamNameAr: 'ماسينكو',
    ultName: 'Father-Son Blast',
    ultNameAr: 'موجة الغضب الخارقة',
    weaponKind: 'sword',
    defaultWeapon: 'z_sword',
    baseHp: 210,
    baseAtk: 31,
    baseSpeed: 324,
  },
  {
    id: 'piccolo',
    name: 'Piccolo',
    nameAr: 'بيكولو',
    title: 'Namekian Sage',
    titleAr: 'حكيم ناميك',
    giColor: '#4C1D95',
    secondaryColor: '#F8FAFC',
    accentColor: '#EF4444',
    skinColor: '#4ADE80',
    hairColor: '#166534',
    auraColor: '#86EFAC',
    beamColor: '#FACC15',
    beamName: 'Special Beam',
    beamNameAr: 'شعاع الموت الحلزوني',
    ultName: 'Hellzone Grenade',
    ultNameAr: 'قنابل الجحيم',
    weaponKind: 'ki_blade',
    defaultWeapon: 'power_pole',
    baseHp: 255,
    baseAtk: 26,
    baseSpeed: 304,
  },
  {
    id: 'trunks',
    name: 'Future Trunks',
    nameAr: 'ترانكس المستقبلي',
    title: 'Time-Torn Swordsman',
    titleAr: 'سياف المستقبل',
    giColor: '#1E40AF',
    secondaryColor: '#1F2937',
    accentColor: '#38BDF8',
    skinColor: '#FED7AA',
    hairColor: '#A78BFA',
    auraColor: '#FDE047',
    beamColor: '#FB923C',
    beamName: 'Burning Attack',
    beamNameAr: 'الهجوم الحارق',
    ultName: 'Sword of Hope',
    ultNameAr: 'سيف الأمل الخارق',
    weaponKind: 'sword',
    defaultWeapon: 'z_sword',
    baseHp: 220,
    baseAtk: 29,
    baseSpeed: 328,
  },
  {
    id: 'frieza',
    name: 'Frieza',
    nameAr: 'فريزا',
    title: 'Galactic Emperor',
    titleAr: 'إمبراطور المجرة',
    giColor: '#F8FAFC',
    secondaryColor: '#7E22CE',
    accentColor: '#F43F5E',
    skinColor: '#F1F5F9',
    hairColor: '#6B21A8',
    auraColor: '#E879F9',
    beamColor: '#F43F5E',
    beamName: 'Death Beam',
    beamNameAr: 'شعاع الهلاك',
    ultName: 'Supernova',
    ultNameAr: 'السوبر نوفا',
    weaponKind: 'tail',
    defaultWeapon: 'destructo_disc',
    baseHp: 225,
    baseAtk: 32,
    baseSpeed: 322,
  },
  {
    id: 'krillin',
    name: 'Krillin',
    nameAr: 'كريلين',
    title: 'Master of Kienzan',
    titleAr: 'سيد قرص التدمير',
    giColor: '#F97316',
    secondaryColor: '#1E3A8A',
    accentColor: '#FEF08A',
    skinColor: '#FDBA74',
    hairColor: '#FDBA74',
    auraColor: '#FDE047',
    beamColor: '#F59E0B',
    beamName: 'Destructo Disc',
    beamNameAr: 'قرص الكينزان',
    ultName: 'Solar Flare Blast',
    ultNameAr: 'الوميض الشمسي',
    weaponKind: 'fist',
    defaultWeapon: 'destructo_disc',
    baseHp: 205,
    baseAtk: 27,
    baseSpeed: 330,
  },
  {
    id: 'android18',
    name: 'Android 18',
    nameAr: 'أندرويد 18',
    title: 'Infinite Energy',
    titleAr: 'الطاقة اللانهائية',
    giColor: '#0284C7',
    secondaryColor: '#0F172A',
    accentColor: '#38BDF8',
    skinColor: '#FED7AA',
    hairColor: '#FDE047',
    auraColor: '#38BDF8',
    beamColor: '#22D3EE',
    beamName: 'Infinity Bullet',
    beamNameAr: 'رصاصة اللانهاية',
    ultName: 'Sadistic Dance',
    ultNameAr: 'عاصفة الطاقة الزرقاء',
    weaponKind: 'fist',
    defaultWeapon: 'ki_gauntlets',
    baseHp: 235,
    baseAtk: 29,
    baseSpeed: 328,
  },
  {
    id: 'buu',
    name: 'Majin Buu',
    nameAr: 'ماجين بو',
    title: 'Ancient Chaos',
    titleAr: 'طاقة الدمار الوردية',
    giColor: '#F472B6',
    secondaryColor: '#1E293B',
    accentColor: '#FACC15',
    skinColor: '#F9A8D4',
    hairColor: '#F472B6',
    auraColor: '#F472B6',
    beamColor: '#E879F9',
    beamName: 'Candy Beam',
    beamNameAr: 'شعاع الفوضى',
    ultName: 'Planet Burst',
    ultNameAr: 'انفجار الكوكب',
    weaponKind: 'fist',
    defaultWeapon: 'ki_gauntlets',
    baseHp: 290,
    baseAtk: 28,
    baseSpeed: 296,
  },
  {
    id: 'broly',
    name: 'Broly',
    nameAr: 'برولي',
    title: 'Legendary Saiyan',
    titleAr: 'السايان الأسطوري',
    giColor: '#166534',
    secondaryColor: '#7E22CE',
    accentColor: '#84CC16',
    skinColor: '#FDBA74',
    hairColor: '#84CC16',
    auraColor: '#A3E635',
    beamColor: '#84CC16',
    beamName: 'Eraser Cannon',
    beamNameAr: 'مدفع الماحي الأخضر',
    ultName: 'Gigantic Meteor',
    ultNameAr: 'النيزك العملاق',
    weaponKind: 'fist',
    defaultWeapon: 'z_sword',
    baseHp: 275,
    baseAtk: 35,
    baseSpeed: 304,
  },
];

interface BiomeTemplate {
  key: string;
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  skyTop: string;
  groundBase: string;
  groundAlt: string;
  cliffSide: string;
  pathColor: string;
  waterColor: string;
  accentColor: string;
  weather: DbzZoneSpec['weather'];
  treeKind: DbzZoneSpec['treeKind'];
  roster: DbzEnemyKind[];
  bossKind: DbzEnemyKind;
  bossName: string;
  bossNameAr: string;
  bossColor: string;
  bossAccent: string;
}

const BIOME_TEMPLATES: BiomeTemplate[] = [
  {
    key: 'paozu',
    name: 'Mount Paozu Supercontinent',
    nameAr: 'قارة جبل باوزو العظمى',
    subtitle: '84000×60000 world · Capsule cities, Balrog titans, runes & Raditz',
    subtitleAr: 'عالم أضخم 20 مرة · مدن، عمالقة بالروغ، ألغاز رونية وراديتز',
    skyTop: '#1E293B',
    groundBase: '#3F6A3B',
    groundAlt: '#335831',
    cliffSide: '#57534E',
    pathColor: '#C4AA7C',
    waterColor: '#0EA5E9',
    accentColor: '#FACC15',
    weather: 'pollen',
    treeKind: 'tree',
    roster: ['saibaman', 'orc_raider', 'dino_beast', 'rr_bot', 'lava_slime'],
    bossKind: 'boss_raditz',
    bossName: 'Raditz, Overlord of Blood',
    bossNameAr: 'راديتز غازي السايان',
    bossColor: '#1F2937',
    bossAccent: '#A16207',
  },
  {
    key: 'namek',
    name: 'Namek Endless Seas',
    nameAr: 'قارة كوكب ناميك الشاسعة',
    subtitle: '84000×60000 emerald world · War Trolls, Ents, sages & Ginyu',
    subtitleAr: 'قارة ناميك العملاقة · عمالقة الغابة والحرب وحكماء ناميك وجينيو',
    skyTop: '#064E3B',
    groundBase: '#1D7E69',
    groundAlt: '#156A58',
    cliffSide: '#0F766E',
    pathColor: '#99F6E4',
    waterColor: '#0284C7',
    accentColor: '#34D399',
    weather: 'spores',
    treeKind: 'namek_tree',
    roster: ['frieza_soldier', 'namek_golem', 'crystal_wraith', 'mecha_sniper', 'dino_beast'],
    bossKind: 'boss_ginyu',
    bossName: 'Captain Ginyu',
    bossNameAr: 'القائد جينيو',
    bossColor: '#7E22CE',
    bossAccent: '#FACC15',
  },
  {
    key: 'cell_ruins',
    name: 'West City & Mordor Shatterlands',
    nameAr: 'أطلال مدينة الغرب وأراضي الظل',
    subtitle: '84000×60000 megacity · Wyverns, lasers, pendulum axes & Cell',
    subtitleAr: 'مدينة محطمة عملاقة · تنانين مجنحة وفؤوس البندول وسيل المثالي',
    skyTop: '#1E1B4B',
    groundBase: '#475569',
    groundAlt: '#334155',
    cliffSide: '#1E293B',
    pathColor: '#CBD5E1',
    waterColor: '#38BDF8',
    accentColor: '#A3E635',
    weather: 'embers',
    treeKind: 'dead_tree',
    roster: ['cell_jr', 'mecha_sniper', 'crystal_wraith', 'orc_raider', 'void_knight'],
    bossKind: 'boss_cell',
    bossName: 'Perfect Cell',
    bossNameAr: 'سيل المثالي',
    bossColor: '#15803D',
    bossAccent: '#A3E635',
  },
  {
    key: 'beerus_citadel',
    name: 'Golden Cosmic Citadel',
    nameAr: 'قلعة الدمار الكونية الكبرى',
    subtitle: '84000×60000 celestial realm · Balrog lords, gods & Broly',
    subtitleAr: 'عالم كوني لا متناهٍ · أسياد بالروغ وآلهة الدمار وبرولي',
    skyTop: '#0F172A',
    groundBase: '#312E81',
    groundAlt: '#1E1B4B',
    cliffSide: '#0F172A',
    pathColor: '#F59E0B',
    waterColor: '#818CF8',
    accentColor: '#FDE047',
    weather: 'stars',
    treeKind: 'namek_tree',
    roster: ['shadow_warrior', 'void_knight', 'crystal_wraith', 'namek_golem', 'lava_slime'],
    bossKind: 'boss_broly',
    bossName: 'Legendary Broly',
    bossNameAr: 'برولي السايان الأسطوري',
    bossColor: '#14532D',
    bossAccent: '#84CC16',
  },
  {
    key: 'mordor_wastes',
    name: 'Volcanic Ring Wastelands',
    nameAr: 'أراضي الخاتم البركانية الكبرى',
    subtitle: '84000×60000 ash continent · Balrogs, Orc hordes, lava & trolls',
    subtitleAr: 'قارة الرماد والبركان · أبالسة بالروغ وجيوش الأورك وفخاخ الحمم',
    skyTop: '#450A0A',
    groundBase: '#44403C',
    groundAlt: '#292524',
    cliffSide: '#1C1917',
    pathColor: '#A8A29E',
    waterColor: '#F97316',
    accentColor: '#FB923C',
    weather: 'embers',
    treeKind: 'dead_tree',
    roster: ['orc_raider', 'lava_slime', 'void_knight', 'dino_beast', 'crystal_wraith'],
    bossKind: 'titan_balrog',
    bossName: 'Dread Balrog Overlord',
    bossNameAr: 'سيد بالروغ الجبار',
    bossColor: '#7F1D1D',
    bossAccent: '#FDE047',
  },
  {
    key: 'lothlorien',
    name: 'Golden Elven Woods',
    nameAr: 'غابات لوثورين الذهبية',
    subtitle: '84000×60000 mystic forest · Ancient Ents, Frost runes & Wyverns',
    subtitleAr: 'غابات أسطورية ضخمة · عمالقة الأشجار والتعويذات الجليدية',
    skyTop: '#14532D',
    groundBase: '#2E6F40',
    groundAlt: '#1F5130',
    cliffSide: '#3F6212',
    pathColor: '#FDE68A',
    waterColor: '#38BDF8',
    accentColor: '#FACC15',
    weather: 'pollen',
    treeKind: 'tree',
    roster: ['namek_golem', 'orc_raider', 'dino_beast', 'crystal_wraith', 'saibaman'],
    bossKind: 'titan_ent',
    bossName: 'Elder Ironwood Sovereign',
    bossNameAr: 'ملك عمالقة الغابة الأبدي',
    bossColor: '#365314',
    bossAccent: '#86EFAC',
  },
  {
    key: 'gondor_citadel',
    name: 'White Stone Fortress Realm',
    nameAr: 'مملكة القلاع البيضاء الشاسعة',
    subtitle: '84000×60000 kingdom · War Trolls, Pendulum blades & Fell Wyverns',
    subtitleAr: 'مملكة حصينة عملاقة · غيلان الحرب وفؤوس البندول والتنانين',
    skyTop: '#1E293B',
    groundBase: '#64748B',
    groundAlt: '#475569',
    cliffSide: '#334155',
    pathColor: '#E2E8F0',
    waterColor: '#0EA5E9',
    accentColor: '#38BDF8',
    weather: 'stars',
    treeKind: 'tree',
    roster: ['orc_raider', 'void_knight', 'mecha_sniper', 'rr_bot', 'namek_golem'],
    bossKind: 'titan_troll',
    bossName: 'Gorgoroth War-Troll King',
    bossNameAr: 'ملك عمالقة الحرب المدرع',
    bossColor: '#334155',
    bossAccent: '#EF4444',
  },
  {
    key: 'shadow_abyss',
    name: 'Abyss of Fallen Rings',
    nameAr: 'هاوية الخواتم السماوية',
    subtitle: '84000×60000 abyss · Shadow Wyverns, Lightning pylons & Void Lords',
    subtitleAr: 'هاوية سحيقة · تنانين الظلال وأبراج الصواعق وأسياد الفراغ',
    skyTop: '#020617',
    groundBase: '#1E1B4B',
    groundAlt: '#090D16',
    cliffSide: '#312E81',
    pathColor: '#A78BFA',
    waterColor: '#6366F1',
    accentColor: '#E879F9',
    weather: 'stars',
    treeKind: 'dead_tree',
    roster: ['crystal_wraith', 'void_knight', 'shadow_warrior', 'mecha_sniper', 'cell_jr'],
    bossKind: 'titan_wyvern',
    bossName: 'Azgoroth the Fell Wyvern',
    bossNameAr: 'أزغوروث تنين الظلال الأعلى',
    bossColor: '#1E1B4B',
    bossAccent: '#C084FC',
  },
];

export function clampTargetWorlds(n: number): number {
  if (!Number.isFinite(n)) return 4;
  return Math.max(4, Math.min(100, Math.round(n)));
}

export function normalizeZoneId(id: DbzZoneId): string {
  if (id === 'paozu') return 'world_1';
  if (id === 'namek') return 'world_2';
  if (id === 'cell_ruins') return 'world_3';
  if (id === 'beerus_citadel') return 'world_4';
  if (id.startsWith('world_')) {
    const idx = parseInt(id.slice(6), 10);
    if (Number.isFinite(idx) && idx >= 1 && idx <= 100) return `world_${idx}`;
  }
  return 'world_1';
}

export function getWorldIndex(id: DbzZoneId): number {
  const norm = normalizeZoneId(id);
  return parseInt(norm.slice(6), 10) || 1;
}

export function getRequiredBallsTotal(targetWorlds: number): number {
  const tw = clampTargetWorlds(targetWorlds);
  return tw === 4 ? 7 : tw;
}

function hash2d(seed: number, a: number, b: number): number {
  let h = (seed * 374761393 + a * 668265263 + b * 1274126177) | 0;
  h = (h ^ (h >> 13)) * 1274126177;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function buildSuperContinentRoads(): DbzRoadSegment[] {
  const segs: DbzRoadSegment[] = [
    // Main Trans-Continental East-West Royal Highway
    { x1: 800, y1: 30000, x2: 81200, y2: 30000, width: 320 },
    // Grand North-South Continental Axis
    { x1: 42000, y1: 2400, x2: 42000, y2: 57600, width: 320 },
  ];
  // 3 concentric metropolis ring loops across the 84000x60000 supercontinent!
  const rings: [number, number, number, number, number][] = [
    [28000, 18000, 56000, 42000, 220],
    [14000, 9000, 70000, 51000, 200],
    [5600, 4200, 78400, 55800, 160],
  ];
  for (const [x0, y0, x1, y1, w] of rings) {
    segs.push(
      { x1: x0, y1: y0, x2: x1, y2: y0, width: w },
      { x1: x0, y1: y1, x2: x1, y2: y1, width: w },
      { x1: x0, y1: y0, x2: x0, y2: y1, width: w },
      { x1: x1, y1: y0, x2: x1, y2: y1, width: w }
    );
  }
  // Diagonal Star Expressways
  segs.push(
    { x1: 14000, y1: 30000, x2: 28000, y2: 18000, width: 150 },
    { x1: 14000, y1: 30000, x2: 28000, y2: 42000, width: 150 },
    { x1: 56000, y1: 18000, x2: 72000, y2: 30000, width: 150 },
    { x1: 56000, y1: 42000, x2: 72000, y2: 30000, width: 150 }
  );
  return segs;
}

const CONTINENT_ROADS = buildSuperContinentRoads();

function buildSuperBoostPads(prefix: string): DbzBoostPadSpec[] {
  const pads: DbzBoostPadSpec[] = [];
  for (let x = 6000; x <= 68000; x += 6200) {
    if (Math.abs(x - DBZ_CENTER_X) < 1200) continue;
    pads.push({ id: `${prefix}_bp_e_${x}`, x, y: 30000, angle: 0, radius: 52 });
  }
  for (let y = 6000; y <= 54000; y += 6000) {
    if (Math.abs(y - DBZ_CENTER_Y) < 1200) continue;
    pads.push({ id: `${prefix}_bp_ns_${y}`, x: 42000, y, angle: y < 30000 ? Math.PI * 0.5 : -Math.PI * 0.5, radius: 52 });
  }
  return pads;
}

const DISTRICT_TEMPLATES: [string, string, number, number][] = [
  ['West Horizon Gate', 'بوابة الأفق الغربية', 2600, 30000],
  ['Ashwind Crossroads', 'مفترق رياح الرماد', 14000, 30000],
  ['West Capsule Capital', 'عاصمة الكابسول الغربية', 28000, 30000],
  ['Grand Royal Plaza', 'الساحة الملكية العظمى', 42000, 30000],
  ['Titan Causeway', 'جسر العمالقة الشرقي', 56000, 30000],
  ['East Boss Sanctum', 'قلعة الزعيم الأسطوري', 72000, 30000],
  ['NW Highlands', 'المرتفعات الشمالية الغربية', 5600, 4200],
  ['Elder Forest Bastion', 'حصن الغابة الشمالي', 14000, 9000],
  ['North Rune Keep', 'قلعة الرون الشمالية', 42000, 9000],
  ['Starlight Spire', 'برج النجوم الشمالي', 42000, 18000],
  ['NE Iron Observatory', 'المرصد الحديدي الشمالي', 70000, 9000],
  ['NE Abyssal Peaks', 'قمم الهاوية الشرقية', 78400, 4200],
  ['SW Emerald Oasis', 'الواحة الزمردية الجنوبية', 5600, 55800],
  ['Troll Marshlands', 'مستنقعات العمالقة', 14000, 51000],
  ['South Market Hub', 'مركز السوق الجنوبي', 42000, 42000],
  ['Crimson Flame Temple', 'معبد اللهب القرمزي', 42000, 51000],
  ['East Armory Ruins', 'أطلال الترسانة الشرقية', 56000, 42000],
  ['Balrog Caldera', 'فوهة بالروغ البركانية', 70000, 51000],
  ['Royal Garden West', 'الحديقة الملكية الغربية', 28000, 18000],
  ['Shadow Gate North', 'بوابة الظلال الشمالية', 56000, 18000],
  ['Sunken Market West', 'السوق الغارق الغربي', 28000, 42000],
  ['SE Obsidian Watch', 'مرصد الأوبسيديان الشرقي', 78400, 55800],
  ['Sunstone Promenade', 'ممشى حجر الشمس', 21000, 18000],
  ['Dragon Sanctuary', 'ملاذ التنين الأبدي', 63000, 42000],
];

const NPC_POOL: Omit<DbzNpcSpec, 'id' | 'x' | 'y'>[] = [
  { role: 'roshi', name: 'Master Roshi', nameAr: 'حكيم السلاحف روشي', title: 'Turtle Hermit', titleAr: 'سيد السلاحف', color: '#EA580C', accentColor: '#9333EA', skinColor: '#FDBA74', dialogue: 'This continent is 20× vaster! Meet all 4 legends across these highways to break the East Portal seal. Press [V] to soar on Nimbus!', dialogueAr: 'هذه القارة أضخم 20 مرة! التقِ بـ 4 أساطير عبر الطرق لكسر الختم عن البوابة الشرقية. اضغط [V] للتحليق بالغيمة الطائرة!', rewardZeni: 220, rewardXp: 110, rewardAtk: 5 },
  { role: 'bulma', name: 'Bulma', nameAr: 'بولما', title: 'Capsule Architect', titleAr: 'عبقرية كابسول', color: '#EC4899', accentColor: '#38BDF8', skinColor: '#FED7AA', dialogue: 'I expanded the radar for all 24 Shrines! Watch for Balrogs, War Trolls, and Wyverns patrolling the outer rings.', dialogueAr: 'طوّرت الرادار لجميع المزارات الـ 24! احذر من عمالقة بالروغ والغيلان والتنانين المجنحة في المناطق الخارجية.', rewardZeni: 280, rewardXp: 130, rewardHp: 35 },
  { role: 'korin', name: 'Korin', nameAr: 'الحكيم كورين', title: 'Tower Sage', titleAr: 'حارس البرج', color: '#F8FAFC', accentColor: '#FACC15', skinColor: '#F1F5F9', dialogue: 'New rune dials and obelisks guard 6 hidden vaults! Align rune dials with [E] or blast obelisks with [K].', dialogueAr: 'أقراص الأحرف السحرية والمسلات تحرس 6 خزن سرية! اضبط الأقراص بـ [E] أو اشحن المسلات بشعاع [K].', rewardZeni: 320, rewardXp: 150, rewardAtk: 6 },
  { role: 'chichi', name: 'Chi-Chi', nameAr: 'تشي تشي', title: 'Earth Protector', titleAr: 'حامية الأرض', color: '#DC2626', accentColor: '#FACC15', skinColor: '#FED7AA', dialogue: 'Stay sharp around Frost Runes, Lightning Pylons, and swinging Pendulum Axes!', dialogueAr: 'كن يقظاً عند تعويذات الصقيع وأبراج الصواعق وفؤوس البندول العملاقة!', rewardZeni: 350, rewardXp: 170, rewardHp: 45 },
  { role: 'dende', name: 'Dende', nameAr: 'ديندي', title: 'Namekian Healer', titleAr: 'معالج ناميك', color: '#4ADE80', accentColor: '#F8FAFC', skinColor: '#4ADE80', dialogue: 'Every hero you greet across the realm restores your life force and weakens the East Portal seal.', dialogueAr: 'كل شخصية تقابلها تمنحك شفاءً كاملاً وتقرّبك من فتح البوابة نحو العالم التالي.', rewardZeni: 300, rewardXp: 160, rewardHp: 40 },
  { role: 'nail', name: 'Nail', nameAr: 'نايل', title: 'Namek Champion', titleAr: 'محارب ناميك', color: '#22C55E', accentColor: '#7C3AED', skinColor: '#4ADE80', dialogue: 'Giant War Trolls carry heavy iron hammers — use [Space] Ki dashes to evade their smash circles!', dialogueAr: 'عمالقة الحرب يلوّحون بمطارق ثقيلة — استخدم [Space] للاندفاع وتجنب دوائر الصدمة!', rewardZeni: 360, rewardXp: 185, rewardAtk: 7 },
  { role: 'guru', name: 'Grand Elder Guru', nameAr: 'الحكيم الأعظم غورو', title: 'Ancient Elder', titleAr: 'كبير الحكماء', color: '#10B981', accentColor: '#FACC15', skinColor: '#86EFAC', dialogue: 'I unlock your dormant Saiyan-Spirit power! Take this strength toward the Citadel.', dialogueAr: 'أيقظتُ القوة الكامنة في داخلك! واصل تقدمك نحو قلعة الزعيم الشرقية.', rewardZeni: 420, rewardXp: 230, rewardAtk: 9 },
  { role: 'kami', name: 'Kami', nameAr: 'كامي', title: 'Lookout Watcher', titleAr: 'حارس المرقب', color: '#F1F5F9', accentColor: '#34D399', skinColor: '#4ADE80', dialogue: 'Only a warrior who rallies all allies and conquers colossi may carry the Dragon Balls across worlds.', dialogueAr: 'وحده المحارب الذي يجمع الحلفاء ويهزم العمالقة يستحق جمع كرات التنين عبر العوالم.', rewardZeni: 460, rewardXp: 250, rewardHp: 55 },
  { role: 'briefs', name: 'Dr. Briefs', nameAr: 'الدكتور بريفز', title: 'Tech Founder', titleAr: 'مؤسس كابسول', color: '#F8FAFC', accentColor: '#38BDF8', skinColor: '#FED7AA', dialogue: 'Use the boost pads built along the grand highways to cross tens of thousands of meters in seconds!', dialogueAr: 'استخدم منصات التسريع على الطرق السريعة لقطع آلاف الأمتار في ثوانٍ معدودة!', rewardZeni: 400, rewardXp: 220, rewardHp: 45 },
  { role: 'android16', name: 'Android 16', nameAr: 'أندرويد 16', title: 'Gentle Guardian', titleAr: 'الحامي المسالم', color: '#16A34A', accentColor: '#FACC15', skinColor: '#FED7AA', dialogue: 'Ancient Ironwood Ents guard the wild sectors. Show them courage and claim their hidden treasures.', dialogueAr: 'عمالقة الأشجار القديمة يحرسون البرية. واجههم بشجاعة واكسب الكنوز.', rewardZeni: 480, rewardXp: 260, rewardHp: 65 },
  { role: 'kingkai', name: 'King Kai', nameAr: 'الملك كاي', title: 'North Galaxy Kai', titleAr: 'معلم المجرة', color: '#2563EB', accentColor: '#F8FAFC', skinColor: '#38BDF8', dialogue: 'Channel your Kaio-ken aura [Q] before clashing with Balrogs and Wyverns!', dialogueAr: 'فعّل تحوّل السايان [Q] قبل الاشتباك مع أبالسة بالروغ والتنانين المجنحة!', rewardZeni: 520, rewardXp: 290, rewardAtk: 10 },
  { role: 'whis', name: 'Whis', nameAr: 'ويس', title: 'Angel Master', titleAr: 'المعلّم السماوي', color: '#06B6D4', accentColor: '#F8FAFC', skinColor: '#7DD3FC', dialogue: 'Collect every Dragon Ball across your chosen worlds to summon the Eternal Dragon!', dialogueAr: 'اجمع جميع كرات التنين عبر العوالم التي اخترتها لاستدعاء التنين الأبدي وتحقيق النصر!', rewardZeni: 650, rewardXp: 360, rewardHp: 75 },
  { role: 'beerus', name: 'Lord Beerus', nameAr: 'اللورد بيروس', title: 'God of Destruction', titleAr: 'إله الدمار', color: '#7E22CE', accentColor: '#FACC15', skinColor: '#A855F7', dialogue: 'Entertain me by defeating the Titans and the Citadel Overlord on this continent!', dialogueAr: 'أمتعني بهزيمة العمالقة وزعيم القلعة في هذه القارة!', rewardZeni: 800, rewardXp: 420, rewardAtk: 14 },
  { role: 'herald', name: "Shenron's Herald", nameAr: 'رسول شينرون', title: 'Dragon Keeper', titleAr: 'حارس التنين', color: '#FACC15', accentColor: '#22C55E', skinColor: '#FEF08A', dialogue: 'The stars call across every realm you selected. Victory awaits at the final Dragon Ball!', dialogueAr: 'النجوم تناديك عبر كل عالم اخترته. النصر الكامل ينتظر عند آخر كرة تنين!', rewardZeni: 950, rewardXp: 480, rewardHp: 90 },
];

export function makeMonster(
  id: string,
  kind: DbzEnemyKind,
  x: number,
  y: number,
  tier: number,
  worldScale = 1
): DbzEnemySpawn {
  const m = (1 + (tier - 1) * 0.42) * worldScale;
  switch (kind) {
    case 'titan_balrog':
      return { id, kind, name: 'Shadowflame Balrog', nameAr: 'عملاق بالروغ الناري', x, y, hp: Math.round(460 * m), atk: Math.round(34 * m), speed: 128, radius: 52, isBoss: false, isTitan: true, color: '#450A0A', accentColor: '#FB923C', xpReward: Math.round(240 * m), zeniReward: Math.round(320 * m) };
    case 'titan_troll':
      return { id, kind, name: 'Armored War Troll', nameAr: 'غول الحرب المدرع', x, y, hp: Math.round(510 * m), atk: Math.round(32 * m), speed: 112, radius: 54, isBoss: false, isTitan: true, color: '#475569', accentColor: '#EF4444', xpReward: Math.round(250 * m), zeniReward: Math.round(330 * m) };
    case 'titan_wyvern':
      return { id, kind, name: 'Fell Shadow Wyvern', nameAr: 'تنين الظلال المجنح', x, y, hp: Math.round(430 * m), atk: Math.round(33 * m), speed: 162, radius: 48, isBoss: false, isTitan: true, color: '#1E1B4B', accentColor: '#C084FC', xpReward: Math.round(245 * m), zeniReward: Math.round(325 * m) };
    case 'titan_ent':
      return { id, kind, name: 'Ironwood Colossus', nameAr: 'عملاق الشجر الحديدي', x, y, hp: Math.round(540 * m), atk: Math.round(30 * m), speed: 102, radius: 54, isBoss: false, isTitan: true, color: '#14532D', accentColor: '#86EFAC', xpReward: Math.round(260 * m), zeniReward: Math.round(340 * m) };
    case 'orc_raider':
      return { id, kind, name: 'Mordor Orc Raider', nameAr: 'مغير الأورك الحديدي', x, y, hp: Math.round(135 * m), atk: Math.round(19 * m), speed: 146, radius: 24, isBoss: false, color: '#3F3F46', accentColor: '#EF4444', xpReward: Math.round(66 * m), zeniReward: Math.round(82 * m) };
    case 'crystal_wraith':
      return { id, kind, name: 'Ring Wraith', nameAr: 'شبح الخاتم', x, y, hp: Math.round(155 * m), atk: Math.round(23 * m), speed: 168, radius: 24, isBoss: false, color: '#09090B', accentColor: '#38BDF8', xpReward: Math.round(84 * m), zeniReward: Math.round(108 * m) };
    case 'dino_beast':
      return { id, kind, name: 'Canyon Dino', nameAr: 'ديناصور الوادي', x, y, hp: Math.round(165 * m), atk: Math.round(20 * m), speed: 132, radius: 32, isBoss: false, color: '#15803D', accentColor: '#FDE047', xpReward: Math.round(75 * m), zeniReward: Math.round(90 * m) };
    case 'namek_golem':
      return { id, kind, name: 'Rune Golem', nameAr: 'عملاق الأحجار', x, y, hp: Math.round(210 * m), atk: Math.round(24 * m), speed: 98, radius: 34, isBoss: false, color: '#0F766E', accentColor: '#5EEAD4', xpReward: Math.round(90 * m), zeniReward: Math.round(110 * m) };
    case 'lava_slime':
      return { id, kind, name: 'Magma Core', nameAr: 'وحش الحمم', x, y, hp: Math.round(115 * m), atk: Math.round(18 * m), speed: 148, radius: 22, isBoss: false, color: '#EA580C', accentColor: '#FEF08A', xpReward: Math.round(60 * m), zeniReward: Math.round(75 * m) };
    case 'mecha_sniper':
      return { id, kind, name: 'Mecha Drone', nameAr: 'قناص آلي طائر', x, y, hp: Math.round(110 * m), atk: Math.round(22 * m), speed: 168, radius: 22, isBoss: false, color: '#475569', accentColor: '#38BDF8', xpReward: Math.round(68 * m), zeniReward: Math.round(85 * m) };
    case 'void_knight':
      return { id, kind, name: 'Void Knight', nameAr: 'فارس الفراغ', x, y, hp: Math.round(190 * m), atk: Math.round(26 * m), speed: 160, radius: 27, isBoss: false, color: '#312E81', accentColor: '#E879F9', xpReward: Math.round(95 * m), zeniReward: Math.round(125 * m) };
    case 'rr_bot':
      return { id, kind, name: 'RR Scout Bot', nameAr: 'آلي الريد ريبون', x, y, hp: Math.round(105 * m), atk: Math.round(16 * m), speed: 122, radius: 24, isBoss: false, color: '#DC2626', accentColor: '#FDE047', xpReward: Math.round(52 * m), zeniReward: Math.round(68 * m) };
    case 'frieza_soldier':
      return { id, kind, name: 'Frieza Trooper', nameAr: 'جندي فريزا', x, y, hp: Math.round(125 * m), atk: Math.round(18 * m), speed: 144, radius: 22, isBoss: false, color: '#7E22CE', accentColor: '#F8FAFC', xpReward: Math.round(64 * m), zeniReward: Math.round(80 * m) };
    case 'cell_jr':
      return { id, kind, name: 'Cell Jr.', nameAr: 'سيل الصغير', x, y, hp: Math.round(135 * m), atk: Math.round(20 * m), speed: 180, radius: 20, isBoss: false, color: '#0284C7', accentColor: '#A3E635', xpReward: Math.round(72 * m), zeniReward: Math.round(92 * m) };
    case 'shadow_warrior':
      return { id, kind, name: 'Shadow Saiyan', nameAr: 'محارب الظل', x, y, hp: Math.round(165 * m), atk: Math.round(24 * m), speed: 174, radius: 24, isBoss: false, color: '#09090B', accentColor: '#E879F9', xpReward: Math.round(88 * m), zeniReward: Math.round(115 * m) };
    default:
      return { id, kind: 'saibaman', name: 'Saibaman', nameAr: 'سايبامان', x, y, hp: Math.round(80 * m), atk: Math.round(12 * m), speed: 134, radius: 20, isBoss: false, color: '#65A30D', accentColor: '#EF4444', xpReward: Math.round(38 * m), zeniReward: Math.round(45 * m) };
  }
}

export interface DbzSectorContent {
  key: string;
  props: DbzWorldProp[];
  traps: DbzTrapSpec[];
  switches: DbzPuzzleSwitchSpec[];
  enemies: DbzEnemySpawn[];
}

const ALL_TRAP_KINDS: DbzTrapKind[] = [
  'spikes',
  'fire_jet',
  'saw',
  'laser',
  'poison_pool',
  'boulder',
  'frost_rune',
  'lightning_pylon',
  'pendulum_axe',
];

const ALL_SWITCH_KINDS: DbzPuzzleSwitchKind[] = [
  'plate',
  'crystal',
  'totem',
  'torch',
  'rune_dial',
  'obelisk',
];

const TITAN_KINDS: DbzEnemyKind[] = [
  'titan_balrog',
  'titan_troll',
  'titan_wyvern',
  'titan_ent',
];

function isOnHighway(x: number, y: number): boolean {
  if (Math.abs(y - 30000) < 340) return true;
  if (Math.abs(x - 42000) < 340) return true;
  if (Math.hypot(x - 2400, y - 30000) < 950) return true;
  if (Math.hypot(x - DBZ_BOSS_X, y - DBZ_BOSS_Y) < 1200) return true;
  if (Math.hypot(x - DBZ_CENTER_X, y - DBZ_CENTER_Y) < 1000) return true;
  return false;
}

// Deterministic packed-world generator for ANY 2400x2400 sector across the 84000x60000 supercontinent!
export function generateSectorContent(
  zone: DbzZoneSpec,
  sx: number,
  sy: number
): DbzSectorContent {
  const key = `${zone.id}_${sx}_${sy}`;
  const x0 = sx * DBZ_SECTOR_SIZE;
  const y0 = sy * DBZ_SECTOR_SIZE;
  const seed = zone.worldIndex * 10007 + sx * 313 + sy * 977;

  const props: DbzWorldProp[] = [];
  const traps: DbzTrapSpec[] = [];
  const switches: DbzPuzzleSwitchSpec[] = [];
  const enemies: DbzEnemySpawn[] = [];

  const tier = 1 + Math.floor((zone.worldIndex - 1) / 4) * 0.35;
  const roster = BIOME_TEMPLATES[(zone.worldIndex - 1) % BIOME_TEMPLATES.length].roster;

  // Determine sector archetype: village, ancient_ruin, wild_forest, titan_lair, or hazard_fortress
  const roll = hash2d(seed, 1, 2);
  const cx = x0 + DBZ_SECTOR_SIZE * 0.5;
  const cy = y0 + DBZ_SECTOR_SIZE * 0.5;

  // 1. Scenic lake in ~38% of sectors
  if (roll < 0.38 && !isOnHighway(cx, cy)) {
    const lx = x0 + 600 + hash2d(seed, 3, 4) * 1200;
    const ly = y0 + 600 + hash2d(seed, 5, 6) * 1200;
    if (!isOnHighway(lx, ly)) {
      props.push({
        id: `${key}_lake`,
        kind: 'pool',
        x: Math.round(lx),
        y: Math.round(ly),
        radius: 170 + Math.round(hash2d(seed, 7, 8) * 130),
        solid: true,
      });
    }
  }

  // 2. Dense Environmental Props (Trees, Rocks, Ruins, Capsule Houses, Towers, Statues, Campfires!)
  const propCount = 12 + Math.floor(hash2d(seed, 9, 10) * 8);
  for (let i = 0; i < propCount; i++) {
    const px = Math.round(x0 + 180 + hash2d(seed, i * 11, 21) * (DBZ_SECTOR_SIZE - 360));
    const py = Math.round(y0 + 180 + hash2d(seed, i * 17, 31) * (DBZ_SECTOR_SIZE - 360));
    if (isOnHighway(px, py)) continue;
    const kr = hash2d(seed, i * 23, 41);
    let kind: DbzWorldProp['kind'] = zone.treeKind;
    let radius = 34;
    if (kr < 0.08) { kind = 'house'; radius = 66; }
    else if (kr < 0.13) { kind = 'tower'; radius = 54; }
    else if (kr < 0.21) { kind = 'ruin_arch'; radius = 42; }
    else if (kr < 0.28) { kind = 'statue'; radius = 34; }
    else if (kr < 0.35) { kind = 'campfire'; radius = 22; }
    else if (kr < 0.5) { kind = 'rock'; radius = 34; }
    else if (kr < 0.57) { kind = 'pillar'; radius = 28; }
    else if (kr < 0.62) { kind = 'lamp'; radius = 10; }
    props.push({ id: `${key}_p_${i}`, kind, x: px, y: py, radius, solid: kind !== 'campfire' });
  }

  // 3. Sector Treasure Chest or Sealed Mini-Puzzle Vault!
  const chx = Math.round(x0 + 500 + hash2d(seed, 51, 61) * 1400);
  const chy = Math.round(y0 + 500 + hash2d(seed, 53, 63) * 1400);
  if (!isOnHighway(chx, chy)) {
    const hasPuzzle = hash2d(seed, 71, 81) < 0.55;
    if (hasPuzzle) {
      const vaultId = `${key}_sv`;
      const swKind1 = ALL_SWITCH_KINDS[Math.floor(hash2d(seed, 72, 82) * ALL_SWITCH_KINDS.length)];
      const swKind2 = ALL_SWITCH_KINDS[Math.floor(hash2d(seed, 73, 83) * ALL_SWITCH_KINDS.length)];
      props.push({ id: `${key}_chest_v`, kind: 'chest', x: chx, y: chy, radius: 28, solid: true, sealedByPuzzle: true, label: vaultId });
      switches.push(
        { id: `${key}_sw1`, kind: swKind1, x: chx - 240, y: chy + 140, radius: 28, vaultId },
        { id: `${key}_sw2`, kind: swKind2, x: chx + 240, y: chy + 140, radius: 28, vaultId }
      );
    } else {
      props.push({ id: `${key}_chest`, kind: 'chest', x: chx, y: chy, radius: 24, solid: true });
    }
  }

  // 4. Active Hazards / Traps (2 to 3 traps per sector!)
  const trapCount = 2 + (hash2d(seed, 91, 92) < 0.65 ? 1 : 0);
  for (let i = 0; i < trapCount; i++) {
    const tx = Math.round(x0 + 360 + hash2d(seed, 100 + i, 200) * (DBZ_SECTOR_SIZE - 720));
    const ty = Math.round(y0 + 360 + hash2d(seed, 110 + i, 210) * (DBZ_SECTOR_SIZE - 720));
    if (Math.hypot(tx - 2400, ty - 30000) < 1200) continue;
    const tKind = ALL_TRAP_KINDS[Math.floor(hash2d(seed, 120 + i, 220) * ALL_TRAP_KINDS.length)];
    traps.push({
      id: `${key}_tr_${i}`,
      kind: tKind,
      x: tx,
      y: ty,
      radius: tKind === 'poison_pool' ? 66 : tKind === 'frost_rune' ? 56 : tKind === 'boulder' ? 42 : tKind === 'pendulum_axe' ? 48 : 36,
      damage: Math.round(16 * tier),
      period: 2.5 + hash2d(seed, 130 + i, 230) * 1.4,
      phase: hash2d(seed, 140 + i, 240) * 2.5,
      moveX: tKind === 'boulder' || tKind === 'saw' ? (i % 2 === 0 ? 190 : 0) : 0,
      moveY: tKind === 'boulder' || tKind === 'saw' ? (i % 2 === 1 ? 190 : 0) : 0,
      length: tKind === 'laser' ? 185 : undefined,
    });
  }

  // 5. Dense Monster Packs + Colossal LOTR-style Titans in deep sectors!
  const enemyCount = 2 + Math.floor(hash2d(seed, 301, 302) * 3);
  for (let i = 0; i < enemyCount; i++) {
    const ex = Math.round(x0 + 340 + hash2d(seed, 310 + i, 320) * (DBZ_SECTOR_SIZE - 680));
    const ey = Math.round(y0 + 340 + hash2d(seed, 330 + i, 340) * (DBZ_SECTOR_SIZE - 680));
    if (Math.hypot(ex - 2400, ey - 30000) < 1100) continue;
    const ek = roster[Math.floor(hash2d(seed, 350 + i, 360) * roster.length)];
    enemies.push(makeMonster(`${key}_e_${i}`, ek, ex, ey, tier));
  }

  // ~28% of sectors host a roaming Colossal LOTR-style Titan (Balrog, War Troll, Fell Wyvern, Ironwood Ent)!
  if (hash2d(seed, 401, 402) < 0.28 && !isOnHighway(cx, cy)) {
    const tx = Math.round(x0 + 700 + hash2d(seed, 403, 404) * 1000);
    const ty = Math.round(y0 + 700 + hash2d(seed, 405, 406) * 1000);
    if (Math.hypot(tx - 2400, ty - 30000) > 2600) {
      const tk = TITAN_KINDS[Math.floor(hash2d(seed, 407, 408) * TITAN_KINDS.length)];
      enemies.push(makeMonster(`${key}_titan`, tk, tx, ty, tier));
    }
  }

  return { key, props, traps, switches, enemies };
}

function buildMacroProps(worldIndex: number, tpl: BiomeTemplate): DbzWorldProp[] {
  const prefix = `w${worldIndex}`;
  const props: DbzWorldProp[] = [
    // 24 Fast-Travel Grace Shrines placed across the entire 84000x60000 continent!
    ...DISTRICT_TEMPLATES.map(([label, _labelAr, dx, dy], i) => ({
      id: `${prefix}_sh_${i}`,
      kind: 'shrine' as const,
      x: dx,
      y: dy === 30000 ? dy - 380 : dy + 320,
      radius: 38,
      solid: false,
      label,
    })),

    // Grand Fountains at major intersections
    { id: `${prefix}_fn_c`, kind: 'fountain', x: DBZ_CENTER_X, y: DBZ_CENTER_Y, radius: 94, solid: true },
    { id: `${prefix}_fn_w`, kind: 'fountain', x: 28000, y: 30000, radius: 74, solid: true },
    { id: `${prefix}_fn_e`, kind: 'fountain', x: 56000, y: 30000, radius: 74, solid: true },
    { id: `${prefix}_fn_n`, kind: 'fountain', x: 42000, y: 18000, radius: 74, solid: true },
    { id: `${prefix}_fn_s`, kind: 'fountain', x: 42000, y: 42000, radius: 74, solid: true },

    // Citadel Boss Arena Columns around (72000, 30000)
    { id: `${prefix}_bp1`, kind: 'pillar', x: 71300, y: 29400, radius: 34, solid: true },
    { id: `${prefix}_bp2`, kind: 'pillar', x: 71300, y: 30600, radius: 34, solid: true },
    { id: `${prefix}_bp3`, kind: 'pillar', x: 72700, y: 29400, radius: 34, solid: true },
    { id: `${prefix}_bp4`, kind: 'pillar', x: 72700, y: 30600, radius: 34, solid: true },
    { id: `${prefix}_bp5`, kind: 'ruin_arch', x: 70600, y: 30000, radius: 42, solid: false },

    // 6 Sealed Continental Puzzle Vaults
    { id: `${prefix}_vault_n`, kind: 'chest', x: 42000, y: 3600, radius: 32, solid: true, sealedByPuzzle: true, label: 'north_vault' },
    { id: `${prefix}_vault_s`, kind: 'chest', x: 42000, y: 56200, radius: 32, solid: true, sealedByPuzzle: true, label: 'south_vault' },
    { id: `${prefix}_vault_e`, kind: 'chest', x: 56000, y: 42000, radius: 32, solid: true, sealedByPuzzle: true, label: 'east_vault' },
    { id: `${prefix}_vault_w`, kind: 'chest', x: 28000, y: 18000, radius: 32, solid: true, sealedByPuzzle: true, label: 'west_vault' },
  ];

  // Portals!
  if (worldIndex > 1) {
    props.push({
      id: `${prefix}_portal_back`,
      kind: 'portal',
      x: DBZ_PORTAL_WEST_X,
      y: 30000,
      radius: 56,
      solid: false,
      targetZone: `world_${worldIndex - 1}`,
      label: `W${worldIndex - 1}`,
    });
  }
  props.push({
    id: `${prefix}_portal_next`,
    kind: 'portal',
    x: DBZ_PORTAL_EAST_X,
    y: 30000,
    radius: 62,
    solid: false,
    targetZone: `world_${worldIndex + 1}`,
    label: `W${worldIndex + 1}`,
  });

  // Capsule Town hubs at all major crossroads (always visible near highways)
  for (const [dx, dy] of [[14000, 30000], [28000, 30000], [56000, 30000], [42000, 18000], [42000, 42000]] as [number, number][]) {
    props.push(
      { id: `${prefix}_hub_${dx}_${dy}_1`, kind: 'house', x: dx - 480, y: dy - 420, radius: 66, solid: true },
      { id: `${prefix}_hub_${dx}_${dy}_2`, kind: 'house', x: dx + 480, y: dy - 420, radius: 66, solid: true },
      { id: `${prefix}_hub_${dx}_${dy}_3`, kind: 'tower', x: dx + 480, y: dy + 420, radius: 54, solid: true },
      { id: `${prefix}_hub_${dx}_${dy}_4`, kind: 'statue', x: dx - 480, y: dy + 420, radius: 34, solid: true }
    );
  }

  // Starter landmark ruin arch right along early road
  props.push({ id: `${prefix}_arch_start`, kind: 'ruin_arch', x: 3800, y: 29620, radius: 42, solid: true });
  props.push({ id: `${prefix}_statue_start`, kind: 'statue', x: 1900, y: 29560, radius: 34, solid: true });
  if (tpl.key === 'paozu') {
    props.push({ id: `${prefix}_house_goku`, kind: 'house', x: 2050, y: 29450, radius: 66, solid: true });
  }

  return props;
}

export function buildDbzZone(worldIndex: number, targetWorlds = 4): DbzZoneSpec {
  const idx = Math.max(1, Math.min(100, Math.round(worldIndex)));
  const tw = clampTargetWorlds(targetWorlds);
  const tpl = BIOME_TEMPLATES[(idx - 1) % BIOME_TEMPLATES.length];
  const prefix = `w${idx}`;
  const tier = 1 + Math.floor((idx - 1) / 4) * 0.35;

  // 4 Required Story NPCs across the 84000x60000 continent (first one close to spawn so player meets him fast!)
  const npcCoords: [number, number][] = [
    [3200, 29550],
    [28000, 29550],
    [42000, 18450],
    [42000, 41550],
  ];
  const npcs: DbzNpcSpec[] = npcCoords.map(([x, y], s) => {
    const base = NPC_POOL[(idx * 3 + s) % NPC_POOL.length];
    return {
      ...base,
      id: `${prefix}_npc_${s}`,
      x,
      y,
    };
  });

  // Dragon Balls per world:
  // If 4 worlds selected: 2+2+2+1 = classic 7 balls; if 5..100 worlds: 1 Dragon Ball in every single world (total = targetWorlds)!
  const dragonBalls: DbzDragonBallSpot[] = [];
  if (tw === 4) {
    if (idx === 1) {
      dragonBalls.push({ key: 'w1_s1', stars: 1, x: 4600, y: 30000 });
      dragonBalls.push({ key: 'w1_s4', stars: 4, x: 70000, y: 9400 });
    } else if (idx === 2) {
      dragonBalls.push({ key: 'w2_s2', stars: 2, x: 70000, y: 9400 });
      dragonBalls.push({ key: 'w2_s5', stars: 5, x: 14000, y: 50600 });
    } else if (idx === 3) {
      dragonBalls.push({ key: 'w3_s3', stars: 3, x: 70000, y: 9400 });
      dragonBalls.push({ key: 'w3_s6', stars: 6, x: 70000, y: 50600 });
    } else {
      dragonBalls.push({ key: 'w4_s7', stars: 7, x: 75200, y: 30000 });
    }
  } else {
    const star = ((idx - 1) % 7) + 1;
    // Place World 1's ball close on highway so onboarding feels crisp; others deep across Citadel/Vaults
    const bx = idx === 1 ? 4600 : idx % 2 === 0 ? 75200 : 70000;
    const by = idx === 1 ? 30000 : idx % 3 === 0 ? 9400 : 30000;
    dragonBalls.push({ key: `w${idx}_s${star}`, stars: star, x: bx, y: by });
  }

  // Hide the next-world East Portal on the final world of the campaign!
  const macroProps = buildMacroProps(idx, tpl).filter(
    (p) => !(idx >= tw && p.id.endsWith('_portal_next'))
  );

  // Macro Continental Boss + 4 Colossal LOTR Guardian Titans + early road patrol
  const enemies: DbzEnemySpawn[] = [
    makeMonster(`${prefix}_intro_1`, tpl.roster[0], 5600, 30000, tier),
    makeMonster(`${prefix}_intro_2`, tpl.roster[1], 8800, 29920, tier),
    makeMonster(`${prefix}_tit_nw`, 'titan_troll', 28000, 18800, tier),
    makeMonster(`${prefix}_tit_ne`, 'titan_wyvern', 56000, 18800, tier),
    makeMonster(`${prefix}_tit_sw`, 'titan_ent', 28000, 41200, tier),
    makeMonster(`${prefix}_tit_se`, 'titan_balrog', 56000, 41200, tier),
    {
      id: `${prefix}_boss`,
      kind: tpl.bossKind,
      name: `${tpl.bossName} (W${idx})`,
      nameAr: `${tpl.bossNameAr} (عالم ${idx})`,
      x: DBZ_BOSS_X,
      y: DBZ_BOSS_Y,
      hp: Math.round(750 * tier),
      atk: Math.round(28 * tier),
      speed: 174,
      radius: 46,
      isBoss: true,
      color: tpl.bossColor,
      accentColor: tpl.bossAccent,
      xpReward: Math.round(350 * tier),
      zeniReward: Math.round(500 * tier),
    },
  ];

  // Macro Vault Puzzles across the continent
  const puzzleSwitches: DbzPuzzleSwitchSpec[] = [
    { id: `${prefix}_pn1`, kind: 'plate', x: 41400, y: 3900, radius: 30, vaultId: 'north_vault' },
    { id: `${prefix}_pn2`, kind: 'rune_dial', x: 42600, y: 3900, radius: 30, vaultId: 'north_vault' },
    { id: `${prefix}_pn3`, kind: 'obelisk', x: 42000, y: 4300, radius: 32, vaultId: 'north_vault' },
    { id: `${prefix}_ps1`, kind: 'torch', x: 41400, y: 55800, radius: 30, vaultId: 'south_vault' },
    { id: `${prefix}_ps2`, kind: 'crystal', x: 42600, y: 55800, radius: 30, vaultId: 'south_vault' },
    { id: `${prefix}_ps3`, kind: 'plate', x: 42000, y: 55400, radius: 30, vaultId: 'south_vault' },
    { id: `${prefix}_pe1`, kind: 'totem', x: 55400, y: 41700, radius: 30, vaultId: 'east_vault' },
    { id: `${prefix}_pe2`, kind: 'rune_dial', x: 56600, y: 41700, radius: 30, vaultId: 'east_vault' },
    { id: `${prefix}_pw1`, kind: 'obelisk', x: 27400, y: 17700, radius: 32, vaultId: 'west_vault' },
    { id: `${prefix}_pw2`, kind: 'crystal', x: 28600, y: 17700, radius: 30, vaultId: 'west_vault' },
  ];

  // Key Highway Hazard Traps
  const baseDmg = Math.round(18 * tier);
  const traps: DbzTrapSpec[] = [
    { id: `${prefix}_ht1`, kind: 'spikes', x: 7400, y: 30000, radius: 40, damage: baseDmg, period: 3.1, phase: 0 },
    { id: `${prefix}_ht2`, kind: 'pendulum_axe', x: 11200, y: 30000, radius: 48, damage: baseDmg + 6, period: 2.8, phase: 0.4, moveY: 200 },
    { id: `${prefix}_ht3`, kind: 'frost_rune', x: 18500, y: 30000, radius: 58, damage: baseDmg, period: 3.4, phase: 0.7 },
    { id: `${prefix}_ht4`, kind: 'lightning_pylon', x: 24200, y: 30000, radius: 52, damage: baseDmg + 4, period: 3.0, phase: 0.2 },
    { id: `${prefix}_ht5`, kind: 'laser', x: 35200, y: 30000, radius: 24, damage: baseDmg + 6, period: 3.8, phase: 0, length: 220 },
    { id: `${prefix}_ht6`, kind: 'boulder', x: 48800, y: 30000, radius: 46, damage: baseDmg + 8, period: 3.1, phase: 0.5, moveY: 260 },
    { id: `${prefix}_ht7`, kind: 'pendulum_axe', x: 63200, y: 30000, radius: 48, damage: baseDmg + 8, period: 2.5, phase: 0.9, moveY: 220 },
  ];

  const districts: DbzDistrictSpec[] = DISTRICT_TEMPLATES.map(([name, nameAr, x, y]) => ({
    name,
    nameAr,
    x,
    y,
  }));

  return {
    id: `world_${idx}`,
    worldIndex: idx,
    name: idx <= 4 ? tpl.name : `Realm ${idx}: ${tpl.name}`,
    nameAr: idx <= 4 ? tpl.nameAr : `العالم ${idx}: ${tpl.nameAr}`,
    subtitle: tpl.subtitle,
    subtitleAr: tpl.subtitleAr,
    width: DBZ_WORLD_W,
    height: DBZ_WORLD_H,
    skyTop: tpl.skyTop,
    groundBase: tpl.groundBase,
    groundAlt: tpl.groundAlt,
    cliffSide: tpl.cliffSide,
    pathColor: tpl.pathColor,
    waterColor: tpl.waterColor,
    accentColor: tpl.accentColor,
    weather: tpl.weather,
    treeKind: tpl.treeKind,
    spawnX: 2400,
    spawnY: 30000,
    districts,
    roads: CONTINENT_ROADS,
    boostPads: buildSuperBoostPads(prefix),
    npcs,
    props: macroProps,
    puzzleSwitches,
    traps,
    enemies,
    dragonBalls,
    requiredPower: idx,
  };
}

export const DBZ_ZONES: DbzZoneSpec[] = [1, 2, 3, 4].map((i) => buildDbzZone(i, 4));

export function getDbzZonesForCampaign(targetWorlds: number): DbzZoneSpec[] {
  const count = clampTargetWorlds(targetWorlds);
  const out: DbzZoneSpec[] = [];
  for (let i = 1; i <= count; i++) {
    out.push(buildDbzZone(i, count));
  }
  return out;
}

export function getDbzZone(id: DbzZoneId, targetWorlds = 4): DbzZoneSpec {
  const idx = getWorldIndex(id);
  return buildDbzZone(Math.min(idx, clampTargetWorlds(targetWorlds)), targetWorlds);
}

const SAVE_KEY = 'dbz-25d-rpg-progress-v2';

export const DEFAULT_DBZ_PROGRESS: DbzRpgProgress = {
  heroId: 'goku',
  equippedWeapon: 'power_pole',
  cameraMode: 'zelda_wide',
  targetWorlds: 4,
  level: 1,
  xp: 0,
  zeni: 0,
  maxSenzu: 3,
  atkBonus: 0,
  hpBonus: 0,
  collectedBalls: [],
  collectedBallKeys: [],
  defeatedBosses: [],
  openedChests: [],
  solvedPuzzles: [],
  metNpcs: [],
  currentZone: 'world_1',
};

export function getDbzHero(id: DbzHeroId): DbzHeroSpec {
  return DBZ_HEROES.find((h) => h.id === id) ?? DBZ_HEROES[0];
}

export function getDbzWeapon(id: DbzWeaponId): DbzWeaponSpec {
  return DBZ_WEAPONS.find((w) => w.id === id) ?? DBZ_WEAPONS[0];
}

export function xpForNextDbzLevel(level: number): number {
  return 100 + (level - 1) * 85;
}

export function loadDbzProgress(): DbzRpgProgress {
  try {
    const raw = localStorage.getItem(SAVE_KEY) || localStorage.getItem('dbz-25d-rpg-progress-v1');
    if (!raw) return { ...DEFAULT_DBZ_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<DbzRpgProgress>;
    return {
      ...DEFAULT_DBZ_PROGRESS,
      ...parsed,
      targetWorlds: clampTargetWorlds(parsed.targetWorlds ?? 4),
      equippedWeapon: parsed.equippedWeapon ?? 'power_pole',
      cameraMode: parsed.cameraMode ?? 'zelda_wide',
      collectedBalls: Array.isArray(parsed.collectedBalls) ? parsed.collectedBalls : [],
      collectedBallKeys: Array.isArray(parsed.collectedBallKeys) ? parsed.collectedBallKeys : [],
      defeatedBosses: Array.isArray(parsed.defeatedBosses) ? parsed.defeatedBosses : [],
      openedChests: Array.isArray(parsed.openedChests) ? parsed.openedChests : [],
      solvedPuzzles: Array.isArray(parsed.solvedPuzzles) ? parsed.solvedPuzzles : [],
      metNpcs: Array.isArray(parsed.metNpcs) ? parsed.metNpcs : [],
      currentZone: normalizeZoneId(parsed.currentZone ?? 'world_1'),
    };
  } catch {
    return { ...DEFAULT_DBZ_PROGRESS };
  }
}

export function saveDbzProgress(progress: DbzRpgProgress): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}
