import {
  createCameraEntity,
  createCharacterEntity,
  createLightEntity,
  createPropEntity,
  makeUid,
} from './forgePresets';
import {
  ForgeProject,
  GameLevel,
  GameLevelMeta,
  HeroEvolutionSpec,
  LevelMusicSpec,
  LevelVfxSpec,
  LevelWeaponSpec,
  LogicRule,
  MaterialAsset,
  PhysicsConfig,
  SceneEntity,
} from '../types/forge';
import {
  BackdropTheme2D,
  EnemyStyle2D,
  GameLevel2D,
  GameMode2D,
  HeroStyle2D,
  WorldStyle2D,
} from '../types/platformer2d';

export interface StageBlueprint3D2D {
  stageNumber: number;
  name: string;
  nameAr: string;
  theme3D: string;
  skyColor: string;
  groundColor: string;
  fogDensity: number;
  ambientIntensity: number;
  keyLightColor: string;
  accentColor: string;
  decorMode: 'city_decks' | 'lunar_towers' | 'castle_pillars' | 'ocean_crystals' | 'volcano_barricades' | 'oasis_rally' | 'sky_sanctum' | 'void_obelisk' | 'thunder_grid' | 'solar_citadel';
  decorLabel: string;
  decorLabelAr: string;
  enemyArchetype3D: 'robot' | 'knight';
  enemyCount: number;
  coinCount: number;
  gravity3D: number;
  world2D: WorldStyle2D;
  backdrop2D: BackdropTheme2D;
  hero2D: HeroStyle2D;
  enemy2D: EnemyStyle2D;
  mode2D: GameMode2D;
  gravity2D: number;
  platformCount2D: number;
  hasBoss: boolean;
  difficultyLabel: string;
  difficultyLabelAr: string;
  difficultyMult: number;
  weapon: LevelWeaponSpec;
  heroEvolution: HeroEvolutionSpec;
  vfx: LevelVfxSpec;
  music: LevelMusicSpec;
}

export const TEN_STAGE_BLUEPRINTS: StageBlueprint3D2D[] = [
  {
    stageNumber: 1,
    name: 'Lv.01 · Rooftop Launchpad',
    nameAr: 'م1 · منصة الانطلاق السماوية',
    theme3D: 'rooftop_launch',
    skyColor: '#93BDD0',
    groundColor: '#334155',
    fogDensity: 0.006,
    ambientIntensity: 0.92,
    keyLightColor: '#FFFBEB',
    accentColor: '#38BDF8',
    decorMode: 'city_decks',
    decorLabel: 'Daylight Steel Bridges & Launch Decks',
    decorLabelAr: 'جسور فولاذية ومنصات انطلاق نهارية',
    enemyArchetype3D: 'robot',
    enemyCount: 2,
    coinCount: 5,
    gravity3D: 9.8,
    world2D: 'london_city',
    backdrop2D: 'london_day',
    hero2D: 'bean_man',
    enemy2D: 'alien_pod',
    mode2D: 'platformer',
    gravity2D: 0.95,
    platformCount2D: 4,
    hasBoss: false,
    difficultyLabel: 'Recruit (1.0x)',
    difficultyLabelAr: 'مبتدئ (1.0x)',
    difficultyMult: 1.0,
    weapon: {
      name: 'Pulse Blaster Mk.I',
      nameAr: 'قاذف النبض Mk.I',
      color: '#38BDF8',
      damage: 25,
      projectileCount: 1,
      fireRateMs: 260,
      speed: 440,
      toneHz: 660,
    },
    heroEvolution: {
      rank: 'Lv.1 Recruit',
      rankAr: 'المرتبة 1 · مجند',
      scale: 1.0,
      maxHealth: 100,
      speedBonus: 1.0,
      jumpBonus: 1.0,
      auraColor: '#38BDF8',
    },
    vfx: { style: 'sparks', color: '#38BDF8', intensity: 0.6 },
    music: { title: 'Daybreak Patrol', bpm: 102, scale: 'heroic', wave: 'triangle', baseHz: 220 },
  },
  {
    stageNumber: 2,
    name: 'Lv.02 · Neon Cyber District',
    nameAr: 'م2 · حي النيون السيبراني',
    theme3D: 'cyber_district',
    skyColor: '#090D1A',
    groundColor: '#161F3B',
    fogDensity: 0.014,
    ambientIntensity: 0.56,
    keyLightColor: '#22D3EE',
    accentColor: '#EC4899',
    decorMode: 'city_decks',
    decorLabel: 'Neon Hover Pads & Cyber Towers',
    decorLabelAr: 'منصات نيون معلقة وأبراج سيبرانية',
    enemyArchetype3D: 'robot',
    enemyCount: 3,
    coinCount: 6,
    gravity3D: 8.8,
    world2D: 'cyber_metropolis',
    backdrop2D: 'neon_night',
    hero2D: 'cyber_runner',
    enemy2D: 'cyber_drone',
    mode2D: 'shooter',
    gravity2D: 0.92,
    platformCount2D: 4,
    hasBoss: false,
    difficultyLabel: 'Scout (1.1x)',
    difficultyLabelAr: 'مستكشف (1.1x)',
    difficultyMult: 1.1,
    weapon: {
      name: 'Neon Carbine',
      nameAr: 'رشاش النيون السريع',
      color: '#22D3EE',
      damage: 32,
      projectileCount: 1,
      fireRateMs: 210,
      speed: 500,
      toneHz: 780,
    },
    heroEvolution: {
      rank: 'Lv.2 Cyber Scout',
      rankAr: 'المرتبة 2 · كشاف النيون',
      scale: 1.02,
      maxHealth: 115,
      speedBonus: 1.06,
      jumpBonus: 1.04,
      auraColor: '#22D3EE',
    },
    vfx: { style: 'neon', color: '#EC4899', intensity: 0.75 },
    music: { title: 'Neon Pulse Grid', bpm: 116, scale: 'cyber', wave: 'sawtooth', baseHz: 246.94 },
  },
  {
    stageNumber: 3,
    name: 'Lv.03 · Lunar Crater Colony',
    nameAr: 'م3 · مستعمرة فوهة القمر',
    theme3D: 'space_colony',
    skyColor: '#050816',
    groundColor: '#1E293B',
    fogDensity: 0.015,
    ambientIntensity: 0.55,
    keyLightColor: '#60A5FA',
    accentColor: '#A855F7',
    decorMode: 'lunar_towers',
    decorLabel: 'Low-G Space Rings & Orbital Pillars',
    decorLabelAr: 'حلقات فضائية وأبراج مدارية خفيفة الجاذبية',
    enemyArchetype3D: 'robot',
    enemyCount: 4,
    coinCount: 6,
    gravity3D: 3.4,
    world2D: 'space_nebula',
    backdrop2D: 'neon_night',
    hero2D: 'space_ship',
    enemy2D: 'meteor_turret',
    mode2D: 'space_shooter',
    gravity2D: 0,
    platformCount2D: 4,
    hasBoss: false,
    difficultyLabel: 'Orbital (1.2x)',
    difficultyLabelAr: 'مداري (1.2x)',
    difficultyMult: 1.2,
    weapon: {
      name: 'Plasma Bazooka',
      nameAr: 'بازوكا البلازما',
      color: '#A855F7',
      damage: 42,
      projectileCount: 1,
      fireRateMs: 240,
      speed: 520,
      toneHz: 540,
    },
    heroEvolution: {
      rank: 'Lv.3 Star Striker',
      rankAr: 'المرتبة 3 · مقاتل النجوم',
      scale: 1.04,
      maxHealth: 130,
      speedBonus: 1.1,
      jumpBonus: 1.12,
      auraColor: '#A855F7',
    },
    vfx: { style: 'neon', color: '#60A5FA', intensity: 0.8 },
    music: { title: 'Deep Nebula Drift', bpm: 110, scale: 'space', wave: 'sine', baseHz: 261.63 },
  },
  {
    stageNumber: 4,
    name: 'Lv.04 · Coral Ocean Abyss',
    nameAr: 'م4 · أعماق المحيط المرجانية',
    theme3D: 'ocean_abyss',
    skyColor: '#0C4A6E',
    groundColor: '#082F49',
    fogDensity: 0.022,
    ambientIntensity: 0.68,
    keyLightColor: '#67E8F9',
    accentColor: '#2DD4BF',
    decorMode: 'ocean_crystals',
    decorLabel: 'Bioluminescent Coral Spires & Arches',
    decorLabelAr: 'أعمدة مرجانية متوهجة وبوابات أعماق',
    enemyArchetype3D: 'robot',
    enemyCount: 4,
    coinCount: 7,
    gravity3D: 4.8,
    world2D: 'ocean_abyss',
    backdrop2D: 'sky_fortress',
    hero2D: 'sub_diver',
    enemy2D: 'abyss_jelly',
    mode2D: 'underwater_swim',
    gravity2D: 0.25,
    platformCount2D: 4,
    hasBoss: false,
    difficultyLabel: 'Abyssal (1.3x)',
    difficultyLabelAr: 'الأعماق (1.3x)',
    difficultyMult: 1.3,
    weapon: {
      name: 'Cryo Torpedo Rail',
      nameAr: 'مدفع الطوربيد الجليدي',
      color: '#67E8F9',
      damage: 48,
      projectileCount: 1,
      fireRateMs: 220,
      speed: 550,
      toneHz: 840,
    },
    heroEvolution: {
      rank: 'Lv.4 Deep Vanguard',
      rankAr: 'المرتبة 4 · طليعة الأعماق',
      scale: 1.06,
      maxHealth: 145,
      speedBonus: 1.14,
      jumpBonus: 1.14,
      auraColor: '#2DD4BF',
    },
    vfx: { style: 'frost', color: '#67E8F9', intensity: 0.85 },
    music: { title: 'Tidal Resonance', bpm: 108, scale: 'space', wave: 'triangle', baseHz: 196 },
  },
  {
    stageNumber: 5,
    name: 'Lv.05 · Obsidian Knight Citadel [BOSS]',
    nameAr: 'م5 · قلعة الفارس والأوبسيديان [زعيم]',
    theme3D: 'knight_castle',
    skyColor: '#1E162B',
    groundColor: '#332E3C',
    fogDensity: 0.018,
    ambientIntensity: 0.62,
    keyLightColor: '#F59E0B',
    accentColor: '#FB923C',
    decorMode: 'castle_pillars',
    decorLabel: 'Stone Pillars, Torches & Boss Gate',
    decorLabelAr: 'أعمدة القلعة الحجرية والمشاعل وبوابة الزعيم',
    enemyArchetype3D: 'knight',
    enemyCount: 5,
    coinCount: 7,
    gravity3D: 10.2,
    world2D: 'ancient_dungeon',
    backdrop2D: 'sunset_rooftop',
    hero2D: 'knight_hero',
    enemy2D: 'gargoyle_bat',
    mode2D: 'boss_rush',
    gravity2D: 0.96,
    platformCount2D: 5,
    hasBoss: true,
    difficultyLabel: 'Mini-Boss (1.45x)',
    difficultyLabelAr: 'زعيم وسط (1.45x)',
    difficultyMult: 1.45,
    weapon: {
      name: 'Twin Magma Scattergun',
      nameAr: 'بندقية الحمم المزدوجة',
      color: '#FB923C',
      damage: 58,
      projectileCount: 2,
      fireRateMs: 250,
      speed: 560,
      toneHz: 440,
    },
    heroEvolution: {
      rank: 'Lv.5 Citadel Commander',
      rankAr: 'المرتبة 5 · قائد القلعة',
      scale: 1.08,
      maxHealth: 170,
      speedBonus: 1.18,
      jumpBonus: 1.16,
      auraColor: '#F59E0B',
    },
    vfx: { style: 'embers', color: '#FB923C', intensity: 0.95 },
    music: { title: 'Iron Keep Siege', bpm: 132, scale: 'boss', wave: 'sawtooth', baseHz: 185 },
  },
  {
    stageNumber: 6,
    name: 'Lv.06 · Golden Desert Oasis',
    nameAr: 'م6 · واحة الصحراء والأهرامات',
    theme3D: 'desert_oasis',
    skyColor: '#FDE68A',
    groundColor: '#CA8A04',
    fogDensity: 0.009,
    ambientIntensity: 0.94,
    keyLightColor: '#FFFBEB',
    accentColor: '#F59E0B',
    decorMode: 'oasis_rally',
    decorLabel: 'GT Rally Vehicle, Palm Trees & Temple Arch',
    decorLabelAr: 'سيارة سباق GT وأشجار النخيل وبوابة المعبد',
    enemyArchetype3D: 'robot',
    enemyCount: 5,
    coinCount: 8,
    gravity3D: 9.8,
    world2D: 'desert_pyramid',
    backdrop2D: 'sunset_rooftop',
    hero2D: 'ninja_shadow',
    enemy2D: 'sand_scarab',
    mode2D: 'shooter',
    gravity2D: 0.94,
    platformCount2D: 5,
    hasBoss: false,
    difficultyLabel: 'Veteran (1.55x)',
    difficultyLabelAr: 'محترف (1.55x)',
    difficultyMult: 1.55,
    weapon: {
      name: 'Vortex Dune Repeater',
      nameAr: 'مكرر الزوبعة الرملي',
      color: '#10B981',
      damage: 62,
      projectileCount: 2,
      fireRateMs: 200,
      speed: 600,
      toneHz: 720,
    },
    heroEvolution: {
      rank: 'Lv.6 Desert Titan',
      rankAr: 'المرتبة 6 · عملاق الصحراء',
      scale: 1.1,
      maxHealth: 190,
      speedBonus: 1.24,
      jumpBonus: 1.18,
      auraColor: '#FACC15',
    },
    vfx: { style: 'sparks', color: '#FACC15', intensity: 0.85 },
    music: { title: 'Sunfire Mirage', bpm: 126, scale: 'dungeon', wave: 'triangle', baseHz: 233.08 },
  },
  {
    stageNumber: 7,
    name: 'Lv.07 · Sky Cloud Sanctum',
    nameAr: 'م7 · معبد السماء السحابي',
    theme3D: 'sky_sanctum',
    skyColor: '#1E40AF',
    groundColor: '#93C5FD',
    fogDensity: 0.011,
    ambientIntensity: 0.88,
    keyLightColor: '#E0F2FE',
    accentColor: '#F43F5E',
    decorMode: 'sky_sanctum',
    decorLabel: 'Ascending Sky Stairs & Cloud Gates',
    decorLabelAr: 'درج باركور سحابي وبوابات السماء',
    enemyArchetype3D: 'knight',
    enemyCount: 6,
    coinCount: 8,
    gravity3D: 7.4,
    world2D: 'sky_citadel',
    backdrop2D: 'sky_fortress',
    hero2D: 'cyber_runner',
    enemy2D: 'alien_pod',
    mode2D: 'parkour_climb',
    gravity2D: 0.62,
    platformCount2D: 6,
    hasBoss: false,
    difficultyLabel: 'Master (1.65x)',
    difficultyLabelAr: 'خبير (1.65x)',
    difficultyMult: 1.65,
    weapon: {
      name: 'Twin Shadow Shuriken',
      nameAr: 'قاذف الشوريكن المزدوج',
      color: '#F43F5E',
      damage: 70,
      projectileCount: 2,
      fireRateMs: 185,
      speed: 640,
      toneHz: 920,
    },
    heroEvolution: {
      rank: 'Lv.7 Shadow Master',
      rankAr: 'المرتبة 7 · سيد الظلال',
      scale: 1.12,
      maxHealth: 210,
      speedBonus: 1.28,
      jumpBonus: 1.24,
      auraColor: '#F43F5E',
    },
    vfx: { style: 'neon', color: '#F43F5E', intensity: 0.9 },
    music: { title: 'Ascension Spire', bpm: 134, scale: 'heroic', wave: 'square', baseHz: 293.66 },
  },
  {
    stageNumber: 8,
    name: 'Lv.08 · Volcanic Mech Foundry',
    nameAr: 'م8 · مصنع الحمم والآليين',
    theme3D: 'volcano_arena',
    skyColor: '#280D0E',
    groundColor: '#3B1816',
    fogDensity: 0.02,
    ambientIntensity: 0.58,
    keyLightColor: '#EF4444',
    accentColor: '#F97316',
    decorMode: 'volcano_barricades',
    decorLabel: 'Molten Forge Barriers & Industrial Crates',
    decorLabelAr: 'متاريس الحمم وصناديق المصنع البركاني',
    enemyArchetype3D: 'robot',
    enemyCount: 6,
    coinCount: 9,
    gravity3D: 9.8,
    world2D: 'volcano_mech',
    backdrop2D: 'sunset_rooftop',
    hero2D: 'mech_walker',
    enemy2D: 'sentry_mech',
    mode2D: 'shooter',
    gravity2D: 0.95,
    platformCount2D: 5,
    hasBoss: false,
    difficultyLabel: 'Hardcore (1.75x)',
    difficultyLabelAr: 'صعب جداً (1.75x)',
    difficultyMult: 1.75,
    weapon: {
      name: 'Thunder Arc Cannon',
      nameAr: 'مدفع الرعد الكهربائي',
      color: '#FACC15',
      damage: 80,
      projectileCount: 2,
      fireRateMs: 175,
      speed: 680,
      toneHz: 480,
    },
    heroEvolution: {
      rank: 'Lv.8 Cyber Paladin',
      rankAr: 'المرتبة 8 · فارس الآليين',
      scale: 1.14,
      maxHealth: 235,
      speedBonus: 1.32,
      jumpBonus: 1.25,
      auraColor: '#F97316',
    },
    vfx: { style: 'embers', color: '#EF4444', intensity: 1.0 },
    music: { title: 'Magma Core Overdrive', bpm: 140, scale: 'cyber', wave: 'sawtooth', baseHz: 164.81 },
  },
  {
    stageNumber: 9,
    name: 'Lv.09 · Void Singularity Rift',
    nameAr: 'م9 · صدع الفراغ الكوني',
    theme3D: 'void_rift',
    skyColor: '#120826',
    groundColor: '#1E1038',
    fogDensity: 0.019,
    ambientIntensity: 0.52,
    keyLightColor: '#C084FC',
    accentColor: '#E879F9',
    decorMode: 'void_obelisk',
    decorLabel: 'Floating Void Obelisks & Warp Platforms',
    decorLabelAr: 'مسلات الفراغ الطافية ومنصات البُعد',
    enemyArchetype3D: 'knight',
    enemyCount: 7,
    coinCount: 9,
    gravity3D: 6.4,
    world2D: 'space_nebula',
    backdrop2D: 'neon_night',
    hero2D: 'ninja_shadow',
    enemy2D: 'cyber_drone',
    mode2D: 'dungeon_crawler',
    gravity2D: 0.72,
    platformCount2D: 6,
    hasBoss: false,
    difficultyLabel: 'Nightmare (1.85x)',
    difficultyLabelAr: 'كابوسي (1.85x)',
    difficultyMult: 1.85,
    weapon: {
      name: 'Triple Void Singularity',
      nameAr: 'بندقية الفراغ الثلاثية',
      color: '#E879F9',
      damage: 92,
      projectileCount: 3,
      fireRateMs: 185,
      speed: 720,
      toneHz: 600,
    },
    heroEvolution: {
      rank: 'Lv.9 Nova Warden',
      rankAr: 'المرتبة 9 · حارس النوفا',
      scale: 1.16,
      maxHealth: 260,
      speedBonus: 1.36,
      jumpBonus: 1.28,
      auraColor: '#E879F9',
    },
    vfx: { style: 'void', color: '#E879F9', intensity: 1.0 },
    music: { title: 'Event Horizon', bpm: 146, scale: 'dungeon', wave: 'square', baseHz: 207.65 },
  },
  {
    stageNumber: 10,
    name: 'Lv.10 · Apex Solar Throne [FINAL BOSS]',
    nameAr: 'م10 · عرش الشمس الأعظم [الزعيم النهائي]',
    theme3D: 'apex_throne',
    skyColor: '#1E1108',
    groundColor: '#2E1A0C',
    fogDensity: 0.012,
    ambientIntensity: 0.78,
    keyLightColor: '#FDE047',
    accentColor: '#FACC15',
    decorMode: 'solar_citadel',
    decorLabel: 'Golden Throne Pillars, Crown Decks & Victory Gate',
    decorLabelAr: 'أعمدة العرش الذهبي ومنصات التاج وبوابة النصر الكبرى',
    enemyArchetype3D: 'knight',
    enemyCount: 8,
    coinCount: 10,
    gravity3D: 8.6,
    world2D: 'volcano_mech',
    backdrop2D: 'sunset_rooftop',
    hero2D: 'knight_hero',
    enemy2D: 'sentry_mech',
    mode2D: 'boss_rush',
    gravity2D: 0.9,
    platformCount2D: 6,
    hasBoss: true,
    difficultyLabel: 'Apex Legend (2.0x)',
    difficultyLabelAr: 'الأسطورة النهائية (2.0x)',
    difficultyMult: 2.0,
    weapon: {
      name: 'Apex Solar Nova Beam',
      nameAr: 'شعاع الشمس الأسطوري الثلاثي',
      color: '#FDE047',
      damage: 115,
      projectileCount: 3,
      fireRateMs: 160,
      speed: 780,
      toneHz: 980,
    },
    heroEvolution: {
      rank: 'Lv.10 Apex Sovereign',
      rankAr: 'المرتبة 10 · القائد الأسطوري',
      scale: 1.18,
      maxHealth: 300,
      speedBonus: 1.42,
      jumpBonus: 1.32,
      auraColor: '#FDE047',
    },
    vfx: { style: 'solar', color: '#FDE047', intensity: 1.0 },
    music: { title: 'Sovereign Final Clash', bpm: 154, scale: 'boss', wave: 'sawtooth', baseHz: 246.94 },
  },
];

function buildStageDecorProps(
  bp: StageBlueprint3D2D,
  matPrimary: string,
  matStone: string,
  matWood: string,
  matSlate: string,
  matGold: string,
  glowMatId: string
): SceneEntity[] {
  const props: SceneEntity[] = [];
  if (bp.decorMode === 'city_decks' || bp.decorMode === 'sky_sanctum') {
    for (let i = 0; i < 4; i++) {
      const p = createPropEntity('platform', 40 + i, glowMatId);
      p.name = `Stage${bp.stageNumber}_Deck_${i + 1}`;
      p.transform.position = [
        Number((-3.4 + i * 2.2).toFixed(2)),
        Number((0.75 + i * 0.55).toFixed(2)),
        Number((1.8 - i * 1.4).toFixed(2)),
      ];
      props.push(p);
    }
  } else if (bp.decorMode === 'lunar_towers' || bp.decorMode === 'void_obelisk') {
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const pil = createPropEntity(i % 2 === 0 ? 'pillar' : 'platform', 40 + i, glowMatId);
      pil.name = `Stage${bp.stageNumber}_Obelisk_${i + 1}`;
      pil.transform.position = [
        Number((Math.cos(ang) * 4.8).toFixed(2)),
        i % 2 === 0 ? 0 : 1.1,
        Number((Math.sin(ang) * 4.8).toFixed(2)),
      ];
      props.push(pil);
    }
  } else if (bp.decorMode === 'castle_pillars' || bp.decorMode === 'solar_citadel') {
    [[-4.6, -3.5], [4.6, -3.5], [-4.6, 2.5], [4.6, 2.5], [0, 0]].forEach(([px, pz], i) => {
      const pil = createPropEntity(i === 4 ? 'platform' : 'pillar', 40 + i, i === 4 ? glowMatId : matStone);
      pil.name = `Stage${bp.stageNumber}_Citadel_${i + 1}`;
      pil.transform.position = [px, i === 4 ? 1.1 : 0, pz];
      props.push(pil);
    });
  } else if (bp.decorMode === 'ocean_crystals') {
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const rock = createPropEntity(i % 2 === 0 ? 'rock' : 'pillar', 40 + i, glowMatId);
      rock.name = `Stage${bp.stageNumber}_Coral_${i + 1}`;
      rock.transform.position = [Number((Math.cos(ang) * 4.4).toFixed(2)), 0, Number((Math.sin(ang) * 4.4).toFixed(2))];
      props.push(rock);
    }
  } else if (bp.decorMode === 'oasis_rally') {
    const car = createPropEntity('vehicle', 40, matPrimary);
    car.name = `Stage${bp.stageNumber}_RallyGT`;
    car.transform.position = [3.6, 0, 2.5];
    props.push(car);
    [[-4.2, -2.5], [4.5, -3.5], [-4.0, 2.8]].forEach(([tx, tz], idx) => {
      const tree = createPropEntity('tree', 41 + idx, matWood);
      tree.name = `Stage${bp.stageNumber}_Palm_${idx + 1}`;
      tree.transform.position = [tx, 0, tz];
      props.push(tree);
    });
  } else {
    [[-3.6, 0], [3.6, 0], [0, -3.6], [0, 3.6]].forEach(([wx, wz], i) => {
      const b = createPropEntity(i % 2 === 0 ? 'crate' : 'wall', 40 + i, i % 2 === 0 ? matWood : matSlate);
      b.name = `Stage${bp.stageNumber}_Cover_${i + 1}`;
      b.transform.position = [wx, 0, wz];
      props.push(b);
    });
  }

  // Victory Goal Gate
  const arch = createPropEntity('arch', 60, matGold);
  arch.name = `Stage${bp.stageNumber}_VictoryGate`;
  arch.transform.position = [0, 0, -5.8];
  props.push(arch);
  return props;
}

function toMeta(bp: StageBlueprint3D2D): GameLevelMeta {
  return {
    stageNumber: bp.stageNumber,
    difficultyLabel: bp.difficultyLabel,
    difficultyLabelAr: bp.difficultyLabelAr,
    difficultyMult: bp.difficultyMult,
    decorLabel: bp.decorLabel,
    decorLabelAr: bp.decorLabelAr,
    enemySummary: `${bp.enemyCount} ${bp.enemyArchetype3D}s${bp.hasBoss ? ' + Boss' : ''}`,
    enemySummaryAr: `${bp.enemyCount} أعداء${bp.hasBoss ? ' + زعيم' : ''}`,
    hasBoss: bp.hasBoss,
    weapon: { ...bp.weapon },
    heroEvolution: { ...bp.heroEvolution },
    vfx: { ...bp.vfx },
    music: { ...bp.music },
  };
}

export interface TenLevel3DBuildOptions {
  title: string;
  startThemeKey?: string;
  heroArchetype?: 'explorer' | 'knight';
  baseSpeedMult?: number;
  baseJumpMult?: number;
  baseGravityOverride?: number;
}

export function buildTenLevel3DGame(
  baseProject: ForgeProject,
  opts: TenLevel3DBuildOptions
): ForgeProject {
  // Reorder blueprints slightly if a specific starting theme is chosen so Stage 01 highlights it,
  // while always delivering 10 distinct progressive stages (Difficulty 1..10, Weapons 1..10, Evolution 1..10).
  const ordered = [...TEN_STAGE_BLUEPRINTS];
  if (opts.startThemeKey) {
    const matchIdx = ordered.findIndex(
      (b) =>
        b.theme3D === opts.startThemeKey ||
        (opts.startThemeKey === 'cyber_parkour' && b.theme3D === 'cyber_district')
    );
    if (matchIdx > 0) {
      const picked = ordered[matchIdx];
      // Swap visual/decor/biome onto Stage 01 while preserving Stage 01..10 progression curve
      const s0 = ordered[0];
      ordered[0] = {
        ...s0,
        name: `Lv.01 · ${picked.name.replace(/^Lv\.\d+\s*·\s*/, '').replace(/\s*\[.*\]/, '')}`,
        nameAr: `م1 · ${picked.nameAr.replace(/^م\d+\s*·\s*/, '').replace(/\s*\[.*\]/, '')}`,
        theme3D: picked.theme3D,
        skyColor: picked.skyColor,
        groundColor: picked.groundColor,
        fogDensity: picked.fogDensity,
        ambientIntensity: picked.ambientIntensity,
        keyLightColor: picked.keyLightColor,
        accentColor: picked.accentColor,
        decorMode: picked.decorMode,
        decorLabel: picked.decorLabel,
        decorLabelAr: picked.decorLabelAr,
        world2D: picked.world2D,
        backdrop2D: picked.backdrop2D,
      };
    }
  }

  // Ensure glowing PBR materials exist for every stage accent
  const nextMaterials: MaterialAsset[] = [...baseProject.materials];
  const stageGlowMap = new Map<number, string>();
  for (const bp of ordered) {
    const matName = `Stage${bp.stageNumber}_Glow`;
    const existing = nextMaterials.find((m) => m.name === matName);
    if (existing) {
      stageGlowMap.set(bp.stageNumber, existing.id);
    } else {
      const newMat: MaterialAsset = {
        id: makeUid('mat'),
        name: matName,
        baseColor: bp.accentColor,
        emissive: bp.keyLightColor,
        emissiveIntensity: 0.85,
        roughness: 0.25,
        metalness: 0.45,
        clearcoat: 0.6,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Opaque',
      };
      nextMaterials.push(newMat);
      stageGlowMap.set(bp.stageNumber, newMat.id);
    }
  }

  const matPrimary = nextMaterials[0]?.id ?? 'mat-cobalt';
  const matStone = nextMaterials[1]?.id ?? matPrimary;
  const matWood = nextMaterials[2]?.id ?? matPrimary;
  const matSlate = nextMaterials[3]?.id ?? matPrimary;
  const matGold = nextMaterials[4]?.id ?? matPrimary;

  const builtLevels: GameLevel[] = ordered.map((bp, idx) => {
    const glowMatId = stageGlowMap.get(bp.stageNumber) ?? matSlate;
    const entities: SceneEntity[] = [];

    // Evolved Hero per Stage
    const heroArch = opts.heroArchetype ?? (bp.stageNumber >= 5 && bp.stageNumber % 2 === 1 ? 'knight' : 'explorer');
    const player = createCharacterEntity(heroArch, 1, matPrimary);
    player.role = 'player';
    player.name = `${bp.heroEvolution.rank}`;
    player.accentColor = bp.heroEvolution.auraColor;
    player.moveSpeed = Number((5.2 * bp.heroEvolution.speedBonus * (opts.baseSpeedMult ?? 1)).toFixed(2));
    player.jumpForce = Number((7.6 * bp.heroEvolution.jumpBonus * (opts.baseJumpMult ?? 1)).toFixed(2));
    const hs = bp.heroEvolution.scale;
    player.transform.scale = [hs, hs, hs];
    player.transform.position = [0, 0, 5.2];
    entities.push(player);

    // Enemies + Boss on Stages 5 & 10
    for (let i = 0; i < bp.enemyCount; i++) {
      const ang = (i / Math.max(1, bp.enemyCount)) * Math.PI * 2;
      const rad = 4.2 + (i % 2) * 1.1;
      const isBossUnit = bp.hasBoss && i === 0;
      const en = createCharacterEntity(isBossUnit ? 'knight' : bp.enemyArchetype3D, i + 2, matSlate);
      en.role = 'enemy';
      en.name = isBossUnit ? `BOSS_Stage${bp.stageNumber}` : `Enemy_S${bp.stageNumber}_${i + 1}`;
      en.patrol = true;
      en.patrolRadius = isBossUnit ? 3.2 : 2.3;
      en.moveSpeed = Number((2.8 * bp.difficultyMult).toFixed(2));
      en.accentColor = isBossUnit ? '#EF4444' : bp.accentColor;
      if (isBossUnit) {
        en.transform.scale = [1.55, 1.55, 1.55];
      }
      en.transform.position = [
        Number((Math.cos(ang) * rad).toFixed(2)),
        0,
        Number((Math.sin(ang) * rad - 0.8).toFixed(2)),
      ];
      entities.push(en);
    }

    // Collectibles
    for (let i = 0; i < bp.coinCount; i++) {
      const ang = (i / Math.max(1, bp.coinCount)) * Math.PI * 2;
      const c = createPropEntity('coin', 20 + i, matGold);
      c.name = `Stage${bp.stageNumber}_Core_${i + 1}`;
      c.collectible = true;
      c.scoreValue = 100 + bp.stageNumber * 25;
      const y = bp.decorMode === 'city_decks' || bp.decorMode === 'sky_sanctum'
        ? Number((0.9 + (i % 3) * 0.55).toFixed(2))
        : 0.85;
      c.transform.position = [
        Number((Math.cos(ang) * 3.3).toFixed(2)),
        y,
        Number((Math.sin(ang) * 3.3).toFixed(2)),
      ];
      entities.push(c);
    }

    // Distinct Biome Decor
    entities.push(...buildStageDecorProps(bp, matPrimary, matStone, matWood, matSlate, matGold, glowMatId));

    // Lighting
    const sun = createLightEntity(70);
    sun.lightKind = 'directional';
    sun.name = `Stage${bp.stageNumber}_Sun`;
    sun.color = bp.keyLightColor;
    sun.intensity = bp.stageNumber === 6 ? 2.0 : 1.45;
    sun.transform.position = [8, 13, 6];
    entities.push(sun);

    const rim = createLightEntity(71);
    rim.lightKind = 'spot';
    rim.name = `Stage${bp.stageNumber}_AccentSpot`;
    rim.color = bp.accentColor;
    rim.intensity = 28;
    rim.transform.position = [0, 7.5, -2];
    entities.push(rim);

    // Dual Cameras
    const camFollow = createCameraEntity(80);
    camFollow.name = `Stage${bp.stageNumber}_FollowCam`;
    camFollow.cameraMode = 'follow';
    camFollow.fov = 55;
    camFollow.transform.position = [0, 6.2, 11.5];
    entities.push(camFollow);

    const camCine = createCameraEntity(81);
    camCine.name = `Stage${bp.stageNumber}_CineCam`;
    camCine.cameraMode = 'perspective';
    camCine.fov = 52;
    camCine.transform.position = [9.2, 6.8, 8.8];
    entities.push(camCine);

    const firstCoinId = entities.find((e) => e.kind === 'prop' && e.collectible)?.id ?? player.id;
    const rules: LogicRule[] = [
      {
        id: makeUid('rule'),
        name: `Stage ${bp.stageNumber} Intro`,
        enabled: true,
        trigger: 'on_play_start',
        triggerParam: 'start',
        action: 'show_message',
        targetEntityId: player.id,
        actionValue: `${bp.name} · Weapon: ${bp.weapon.name} (Press F to Fire) · ${bp.heroEvolution.rank}`,
      },
      {
        id: makeUid('rule'),
        name: `Stage ${bp.stageNumber} Pickup Bonus`,
        enabled: true,
        trigger: 'on_collect',
        triggerParam: firstCoinId,
        action: 'add_score',
        targetEntityId: player.id,
        actionValue: String(50 + bp.stageNumber * 10),
      },
      {
        id: makeUid('rule'),
        name: 'Switch Camera (Key C)',
        enabled: true,
        trigger: 'on_key_press',
        triggerParam: 'KeyC',
        action: 'switch_camera',
        targetEntityId: camCine.id,
        actionValue: '',
      },
      {
        id: makeUid('rule'),
        name: 'Toggle Stage Lights (Key L)',
        enabled: true,
        trigger: 'on_key_press',
        triggerParam: 'KeyL',
        action: 'toggle_light',
        targetEntityId: rim.id,
        actionValue: '',
      },
    ];

    const grav = idx === 0 && opts.baseGravityOverride !== undefined ? opts.baseGravityOverride : bp.gravity3D;
    const physics: PhysicsConfig = {
      gravity: grav,
      jumpMultiplier: Number((bp.heroEvolution.jumpBonus * (opts.baseJumpMult ?? 1)).toFixed(2)),
      playerSpeedMultiplier: Number((bp.heroEvolution.speedBonus * (opts.baseSpeedMult ?? 1)).toFixed(2)),
      bounciness: 0.2,
      colliderFriction: 0.6,
      enableRigidBodyDrag: true,
    };

    return {
      id: makeUid('lvl'),
      name: bp.name,
      theme: bp.theme3D,
      skyColor: bp.skyColor,
      groundColor: bp.groundColor,
      fogDensity: bp.fogDensity,
      ambientIntensity: bp.ambientIntensity,
      activeCameraId: camFollow.id,
      entities,
      logicRules: rules,
      physics,
      levelMeta: toMeta(bp),
    };
  });

  const first = builtLevels[0];
  return {
    ...baseProject,
    name: opts.title,
    materials: nextMaterials,
    levels: builtLevels,
    activeLevelId: first.id,
    activeLevelMeta: first.levelMeta,
    skyColor: first.skyColor,
    groundColor: first.groundColor,
    fogDensity: first.fogDensity,
    ambientIntensity: first.ambientIntensity,
    activeCameraId: first.activeCameraId,
    entities: JSON.parse(JSON.stringify(first.entities)) as SceneEntity[],
    logicRules: JSON.parse(JSON.stringify(first.logicRules)) as LogicRule[],
    physics: first.physics ? { ...first.physics } : undefined,
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function buildTenLevel2DRoster(baseSpec: {
  worldStyle: WorldStyle2D;
  backdropTheme: BackdropTheme2D;
  heroStyle: HeroStyle2D;
  enemyStyle: EnemyStyle2D;
  gameMode: GameMode2D;
  enemyCount: number;
  collectibleCount: number;
  platformCount: number;
  maxSpeed: number;
  jumpForce: number;
  gravityScale: number;
  bouncy: boolean;
  includeBoss: boolean;
}): GameLevel2D[] {
  return TEN_STAGE_BLUEPRINTS.map((bp, idx) => {
    const isFirst = idx === 0;
    const worldStyle = isFirst ? baseSpec.worldStyle : bp.world2D;
    const backdropTheme = isFirst ? baseSpec.backdropTheme : bp.backdrop2D;
    const heroStyle = isFirst ? baseSpec.heroStyle : bp.hero2D;
    const enemyStyle = isFirst ? baseSpec.enemyStyle : bp.enemy2D;
    const gameMode = isFirst ? baseSpec.gameMode : bp.mode2D;
    const gravityScale = isFirst ? baseSpec.gravityScale : bp.gravity2D;
    const maxSpeed = isFirst
      ? baseSpec.maxSpeed
      : Number((9.5 * bp.heroEvolution.speedBonus).toFixed(1));
    const enemyCount = isFirst ? baseSpec.enemyCount : bp.enemyCount;
    const collectibleCount = isFirst ? baseSpec.collectibleCount : bp.coinCount;
    const platformCount = isFirst ? baseSpec.platformCount : bp.platformCount2D;
    const includeBoss = isFirst ? baseSpec.includeBoss : bp.hasBoss;

    return {
      id: `lvl2d-stage-${bp.stageNumber}`,
      name: isFirst ? `Lv.01 · ${worldStyle.replace(/_/g, ' ')}` : bp.name,
      nameAr: isFirst ? `م1 · ${worldStyle.replace(/_/g, ' ')}` : bp.nameAr,
      worldStyle,
      backdropTheme,
      heroStyle,
      enemyStyle,
      gameMode,
      enemyCount,
      collectibleCount,
      platformCount,
      maxSpeed,
      jumpForce: Math.round(baseSpec.jumpForce * bp.heroEvolution.jumpBonus),
      gravityScale,
      bouncy: isFirst ? baseSpec.bouncy : true,
      includeBoss,
      meta: toMeta({
        ...bp,
        enemyCount,
        hasBoss: includeBoss,
      }),
    };
  });
}
