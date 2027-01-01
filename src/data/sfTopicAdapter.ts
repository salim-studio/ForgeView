import { getCupheadHeroMeta } from './cupheadCatalog';
import {
  getBossThemeMeta,
  getObstacleSkinMeta,
  getSoundThemeMeta,
  getWeaponSkinMeta,
  getWorldThemeMeta,
  resolveEventBossTheme,
  resolveEventSoundTheme,
  resolveEventWorldTheme,
} from './cupheadEvents';
import {
  suggestThemeForCharacterAndTopic,
  suggestThemeFromTopicText,
} from './hollowTopicTheme';
import {
  CupheadEventBossTheme,
  CupheadEventSoundTheme,
  CupheadEventSpec,
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
} from '../types/cuphead';
import {
  ArenaStageSpec,
  FighterBodyStyle,
  FighterDefinition,
  FighterHeadgear,
  ProjectileStyle,
  SpecialRushStyle,
  StageThemeId,
} from '../types/streetFighter';

export interface SfTopicMatchBundle {
  playerFighter: FighterDefinition;
  enemyFighter: FighterDefinition;
  stage: ArenaStageSpec;
  weaponSkin: CupheadEventWeaponSkin;
  weaponLabel: string;
  weaponLabelAr: string;
  weaponAccent: string;
  worldTheme: CupheadEventWorldTheme;
  worldLabel: string;
  worldLabelAr: string;
  enemyLabel: string;
  enemyLabelAr: string;
  headline: string;
  headlineAr: string;
}

interface WorldVisualConfig {
  stageBaseId: StageThemeId;
  skyTop: string;
  skyBottom: string;
  floorTop: string;
  floorBottom: string;
  accentColor: string;
}

const WORLD_STAGE_PALETTES: Record<CupheadEventWorldTheme, WorldVisualConfig> = {
  usa_china_split: {
    stageBaseId: 'china_market',
    skyTop: '#07132E',
    skyBottom: '#2B0C1F',
    floorTop: '#1E293B',
    floorBottom: '#090D16',
    accentColor: '#06B6D4',
  },
  island_harbor_clash: {
    stageBaseId: 'harbor_docks',
    skyTop: '#0C2D48',
    skyBottom: '#145374',
    floorTop: '#334155',
    floorBottom: '#0F172A',
    accentColor: '#F59E0B',
  },
  banana_boulevard: {
    stageBaseId: 'amazon_river',
    skyTop: '#0F3D3E',
    skyBottom: '#F59E0B',
    floorTop: '#422006',
    floorBottom: '#1C1917',
    accentColor: '#EAB308',
  },
  stadium_arena: {
    stageBaseId: 'suzaku_rooftop',
    skyTop: '#06281E',
    skyBottom: '#0D9488',
    floorTop: '#15803D',
    floorBottom: '#052E16',
    accentColor: '#4ADE80',
  },
  basketball_court: {
    stageBaseId: 'airbase_tarmac',
    skyTop: '#1E1B4B',
    skyBottom: '#7C2D12',
    floorTop: '#B45309',
    floorBottom: '#451A03',
    accentColor: '#F97316',
  },
  concert_stage: {
    stageBaseId: 'shadaloo_citadel',
    skyTop: '#1A0B2E',
    skyBottom: '#6D28D9',
    floorTop: '#2E1065',
    floorBottom: '#090D16',
    accentColor: '#F472B6',
  },
  science_lab: {
    stageBaseId: 'lin_kuei_temple',
    skyTop: '#042F2E',
    skyBottom: '#0E7490',
    floorTop: '#1E293B',
    floorBottom: '#090D16',
    accentColor: '#22D3EE',
  },
  space_cosmos: {
    stageBaseId: 'eclipse_shrine',
    skyTop: '#020617',
    skyBottom: '#312E81',
    floorTop: '#1E1B4B',
    floorBottom: '#030712',
    accentColor: '#A855F7',
  },
  gotham_night: {
    stageBaseId: 'the_pit_bridge',
    skyTop: '#090D16',
    skyBottom: '#1E293B',
    floorTop: '#27272A',
    floorBottom: '#09090B',
    accentColor: '#FACC15',
  },
  comedy_street: {
    stageBaseId: 'china_market',
    skyTop: '#1D4ED8',
    skyBottom: '#FDE047',
    floorTop: '#475569',
    floorBottom: '#1E293B',
    accentColor: '#FB923C',
  },
  olympic_track: {
    stageBaseId: 'airbase_tarmac',
    skyTop: '#0C4A6E',
    skyBottom: '#F97316',
    floorTop: '#B91C1C',
    floorBottom: '#450A0A',
    accentColor: '#FACC15',
  },
};

function mapWeaponToProjectileStyle(weaponSkin: CupheadEventWeaponSkin): ProjectileStyle {
  switch (weaponSkin) {
    case 'lightning_bolt':
      return 'lightning_bolt';
    case 'batarang':
      return 'razor_hat';
    case 'ai_chip':
    case 'precision_beacon':
      return 'sonic_boom';
    case 'heat_vision':
    case 'tariff_stamp':
      return 'flame_hadouken';
    case 'music_note':
    case 'golden_star':
      return 'psycho_orb';
    case 'radium_orb':
    case 'formula_e':
      return 'green_orb';
    case 'soccer_ball':
    case 'basketball':
      return 'tiger_shot';
    case 'banana_zap':
    case 'teddy_toss':
    case 'law_scroll':
      return 'kikoken';
    default:
      return 'hadouken';
  }
}

function mapHeroToBodyAndRush(heroStyle: CupheadHeroStyle): {
  bodyStyle: FighterBodyStyle;
  headgear: FighterHeadgear;
  specialRush: SpecialRushStyle;
} {
  switch (heroStyle) {
    case 'batman':
      return { bodyStyle: 'ninja', headgear: 'ninja_mask', specialRush: 'hellfire_teleport' };
    case 'superman':
      return { bodyStyle: 'warlord', headgear: 'none', specialRush: 'electric_fly' };
    case 'cristiano_ronaldo':
    case 'lionel_messi':
    case 'michael_jordan':
      return { bodyStyle: 'martial_gi', headgear: 'headband', specialRush: 'bicycle_kick' };
    case 'nikola_tesla':
    case 'albert_einstein':
    case 'marie_curie':
      return { bodyStyle: 'sorcerer', headgear: 'visor', specialRush: 'psycho_crusher' };
    case 'michael_jackson':
    case 'elvis_presley':
    case 'madonna':
    case 'cheb_khaled':
    case 'cheb_mami':
    case 'cheb_hasni':
      return { bodyStyle: 'qipao', headgear: 'shades', specialRush: 'lightning_legs' };
    case 'cyber_cup':
      return { bodyStyle: 'cyber', headgear: 'visor', specialRush: 'electric_fly' };
    case 'shadow_cup':
      return { bodyStyle: 'ninja', headgear: 'veil', specialRush: 'raging_demon' };
    case 'ink_knight':
      return { bodyStyle: 'warlord', headgear: 'war_helm', specialRush: 'hammer_smash' };
    default:
      return { bodyStyle: 'military', headgear: 'none', specialRush: 'shoryuken' };
  }
}

function mapSoundToMusic(soundTheme: CupheadEventSoundTheme): {
  musicBpm: number;
  musicScale: ArenaStageSpec['musicScale'];
  baseHz: number;
} {
  switch (soundTheme) {
    case 'tech_chip':
    case 'action_radar':
      return { musicBpm: 144, musicScale: 'cyber', baseHz: 146 };
    case 'space_epic':
    case 'science_lab':
      return { musicBpm: 140, musicScale: 'boss', baseHz: 138 };
    case 'law_gavel':
      return { musicBpm: 132, musicScale: 'dungeon', baseHz: 124 };
    default:
      return { musicBpm: 138, musicScale: 'heroic', baseHz: 152 };
  }
}

interface BossEnemyPreset {
  bodyStyle: FighterBodyStyle;
  headgear: FighterHeadgear;
  primaryColor: string;
  secondaryColor: string;
  skinTone: string;
  hairColor: string;
  glowColor: string;
  projectile: ProjectileStyle;
  specialRush: SpecialRushStyle;
  weaponSkin: CupheadEventWeaponSkin;
  power: number;
  speed: number;
  defense: number;
}

const BOSS_ENEMY_PRESETS: Record<CupheadEventBossTheme, BossEnemyPreset> = {
  china_chip_titan: {
    bodyStyle: 'cyber',
    headgear: 'war_helm',
    primaryColor: '#B91C1C',
    secondaryColor: '#06B6D4',
    skinTone: '#CBD5E1',
    hairColor: '#0F172A',
    glowColor: '#22D3EE',
    projectile: 'sonic_boom',
    specialRush: 'psycho_crusher',
    weaponSkin: 'ai_chip',
    power: 9,
    speed: 8,
    defense: 9,
  },
  iron_fortress_boss: {
    bodyStyle: 'warlord',
    headgear: 'shadaloo_cap',
    primaryColor: '#1E293B',
    secondaryColor: '#F59E0B',
    skinTone: '#D6D3D1',
    hairColor: '#1C1917',
    glowColor: '#F59E0B',
    projectile: 'tiger_shot',
    specialRush: 'hammer_smash',
    weaponSkin: 'tariff_stamp',
    power: 9,
    speed: 7,
    defense: 10,
  },
  banana_king_boss: {
    bodyStyle: 'beast',
    headgear: 'war_helm',
    primaryColor: '#EAB308',
    secondaryColor: '#713F12',
    skinTone: '#FEF08A',
    hairColor: '#422006',
    glowColor: '#FACC15',
    projectile: 'kikoken',
    specialRush: 'spinning_lariat',
    weaponSkin: 'banana_zap',
    power: 8,
    speed: 8,
    defense: 8,
  },
  goalkeeper_titan: {
    bodyStyle: 'warlord',
    headgear: 'visor',
    primaryColor: '#0F766E',
    secondaryColor: '#4ADE80',
    skinTone: '#D4A373',
    hairColor: '#0F172A',
    glowColor: '#4ADE80',
    projectile: 'tiger_shot',
    specialRush: 'ground_pound',
    weaponSkin: 'soccer_ball',
    power: 9,
    speed: 8,
    defense: 10,
  },
  hoop_titan_boss: {
    bodyStyle: 'cyber',
    headgear: 'visor',
    primaryColor: '#C2410C',
    secondaryColor: '#1E293B',
    skinTone: '#E2E8F0',
    hairColor: '#0F172A',
    glowColor: '#FB923C',
    projectile: 'flame_hadouken',
    specialRush: 'ground_pound',
    weaponSkin: 'basketball',
    power: 9,
    speed: 9,
    defense: 8,
  },
  concert_amp_boss: {
    bodyStyle: 'sorcerer',
    headgear: 'shades',
    primaryColor: '#6D28D9',
    secondaryColor: '#FACC15',
    skinTone: '#E2C6AA',
    hairColor: '#09090B',
    glowColor: '#F472B6',
    projectile: 'psycho_orb',
    specialRush: 'electric_thunder',
    weaponSkin: 'music_note',
    power: 8,
    speed: 9,
    defense: 8,
  },
  asteroid_overlord: {
    bodyStyle: 'beast',
    headgear: 'demon_mane',
    primaryColor: '#4C1D95',
    secondaryColor: '#EF4444',
    skinTone: '#94A3B8',
    hairColor: '#F97316',
    glowColor: '#C084FC',
    projectile: 'skull_fire',
    specialRush: 'raging_demon',
    weaponSkin: 'heat_vision',
    power: 10,
    speed: 8,
    defense: 9,
  },
  quantum_sphinx_boss: {
    bodyStyle: 'sorcerer',
    headgear: 'cyber_eye',
    primaryColor: '#0E7490',
    secondaryColor: '#34D399',
    skinTone: '#CBD5E1',
    hairColor: '#134E4A',
    glowColor: '#22D3EE',
    projectile: 'lightning_bolt',
    specialRush: 'electric_fly',
    weaponSkin: 'lightning_bolt',
    power: 9,
    speed: 8,
    defense: 9,
  },
  gotham_drone_boss: {
    bodyStyle: 'ninja',
    headgear: 'cyber_eye',
    primaryColor: '#18181B',
    secondaryColor: '#E11D48',
    skinTone: '#94A3B8',
    hairColor: '#09090B',
    glowColor: '#FACC15',
    projectile: 'kunai_spear',
    specialRush: 'hellfire_teleport',
    weaponSkin: 'batarang',
    power: 9,
    speed: 9,
    defense: 8,
  },
  traffic_cone_king: {
    bodyStyle: 'military',
    headgear: 'conical_hat',
    primaryColor: '#EA580C',
    secondaryColor: '#F8FAFC',
    skinTone: '#F1C6A5',
    hairColor: '#1E293B',
    glowColor: '#FB923C',
    projectile: 'kikoken',
    specialRush: 'hammer_smash',
    weaponSkin: 'golden_star',
    power: 8,
    speed: 8,
    defense: 9,
  },
};

function sanitizeIdPart(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 28) || 'topic';
}

export function buildSfBundleFromCupheadEvent(ev: CupheadEventSpec): SfTopicMatchBundle {
  const heroMeta = getCupheadHeroMeta(ev.heroStyle);
  const weaponMeta = getWeaponSkinMeta(ev.weaponSkin);
  const worldTheme = resolveEventWorldTheme(ev);
  const worldMeta = getWorldThemeMeta(worldTheme);
  const bossTheme = resolveEventBossTheme(ev);
  const bossMeta = getBossThemeMeta(bossTheme);
  const soundTheme = resolveEventSoundTheme(ev);
  const musicMeta = mapSoundToMusic(soundTheme);
  const worldVis = WORLD_STAGE_PALETTES[worldTheme] ?? WORLD_STAGE_PALETTES.comedy_street;
  const heroRig = mapHeroToBodyAndRush(ev.heroStyle);
  const bossPreset = BOSS_ENEMY_PRESETS[bossTheme] ?? BOSS_ENEMY_PRESETS.traffic_cone_king;

  const slug = sanitizeIdPart(ev.id || ev.headline || ev.heroStyle);
  const playerId = `topic_hero_${ev.heroStyle}_${slug}`;
  const enemyId = `topic_enemy_${bossTheme}`;

  const enemyName = ev.bossName?.trim() || bossMeta.label;
  const enemyNameAr = ev.bossNameAr?.trim() || bossMeta.labelAr;

  const playerFighter: FighterDefinition = {
    id: playerId,
    name: heroMeta.name,
    nameAr: heroMeta.nameAr,
    title: ev.headline || heroMeta.tag,
    titleAr: ev.headlineAr || heroMeta.tagAr,
    franchise: 'custom',
    origin: worldMeta.label,
    originAr: worldMeta.labelAr,
    bodyStyle: heroRig.bodyStyle,
    headgear: heroRig.headgear,
    primaryColor: heroMeta.color,
    secondaryColor: heroMeta.accent,
    accentColor: weaponMeta.accent || ev.accentColor,
    skinTone: '#F2C6A0',
    hairColor: '#1E293B',
    glowColor: ev.accentColor || weaponMeta.accent,
    projectile: mapWeaponToProjectileStyle(ev.weaponSkin),
    projectileName: `${ev.weaponLabel || weaponMeta.label}`,
    projectileNameAr: `${ev.weaponLabelAr || weaponMeta.labelAr}`,
    specialRush: heroRig.specialRush,
    specialRushName: `${heroMeta.name} Rush`,
    specialRushNameAr: `هجوم ${heroMeta.nameAr}`,
    superName: `${heroMeta.name} · ${ev.weaponLabel || weaponMeta.label}`,
    superNameAr: `${heroMeta.nameAr} · ${ev.weaponLabelAr || weaponMeta.labelAr}`,
    stats: { power: 9, speed: 9, defense: 8, special: 10 },
    custom: true,
    cupheadHeroStyle: ev.heroStyle,
    topicWeaponSkin: ev.weaponSkin,
    topicWorldTheme: worldTheme,
    topicHeadline: ev.headline,
    topicHeadlineAr: ev.headlineAr,
  };

  const enemyFighter: FighterDefinition = {
    id: enemyId,
    name: enemyName,
    nameAr: enemyNameAr,
    title: ev.villainLabel || `${worldMeta.label} Boss`,
    titleAr: ev.villainLabelAr || `زعيم ${worldMeta.labelAr}`,
    franchise: 'custom',
    origin: worldMeta.label,
    originAr: worldMeta.labelAr,
    bodyStyle: bossPreset.bodyStyle,
    headgear: bossPreset.headgear,
    primaryColor: bossPreset.primaryColor,
    secondaryColor: bossPreset.secondaryColor,
    accentColor: worldVis.accentColor,
    skinTone: bossPreset.skinTone,
    hairColor: bossPreset.hairColor,
    glowColor: bossPreset.glowColor,
    projectile: bossPreset.projectile,
    projectileName: ev.villainLabel || bossMeta.label,
    projectileNameAr: ev.villainLabelAr || bossMeta.labelAr,
    specialRush: bossPreset.specialRush,
    specialRushName: `${enemyName} Surge`,
    specialRushNameAr: `هجوم ${enemyNameAr}`,
    superName: `${enemyName} Finale`,
    superNameAr: `ضربة ${enemyNameAr} الساحقة`,
    stats: {
      power: bossPreset.power,
      speed: bossPreset.speed,
      defense: bossPreset.defense,
      special: 9,
    },
    custom: true,
    topicWeaponSkin: bossPreset.weaponSkin,
    topicWorldTheme: worldTheme,
    topicEnemyRole: true,
    topicHeadline: ev.headline,
    topicHeadlineAr: ev.headlineAr,
  };

  const stage: ArenaStageSpec = {
    levelNumber: 12,
    id: worldVis.stageBaseId,
    name: `${worldMeta.label}`,
    nameAr: `${worldMeta.labelAr}`,
    location: ev.headline || worldMeta.label,
    locationAr: ev.headlineAr || worldMeta.labelAr,
    franchise: 'crossover',
    recommendedOpponentId: enemyFighter.id,
    skyTop: worldVis.skyTop,
    skyBottom: worldVis.skyBottom,
    floorTop: worldVis.floorTop,
    floorBottom: worldVis.floorBottom,
    accentColor: ev.accentColor || worldVis.accentColor,
    difficultyMult: 1.2,
    requiredPlayerLevel: 1,
    musicBpm: musicMeta.musicBpm,
    musicScale: musicMeta.musicScale,
    baseHz: musicMeta.baseHz,
    topicWorldTheme: worldTheme,
    topicWeaponLabel: ev.weaponLabel || weaponMeta.label,
    topicWeaponLabelAr: ev.weaponLabelAr || weaponMeta.labelAr,
    topicEnemyLabel: enemyName,
    topicEnemyLabelAr: enemyNameAr,
  };

  return {
    playerFighter,
    enemyFighter,
    stage,
    weaponSkin: ev.weaponSkin,
    weaponLabel: ev.weaponLabel || weaponMeta.label,
    weaponLabelAr: ev.weaponLabelAr || weaponMeta.labelAr,
    weaponAccent: weaponMeta.accent || ev.accentColor,
    worldTheme,
    worldLabel: ev.worldLabel || worldMeta.label,
    worldLabelAr: ev.worldLabelAr || worldMeta.labelAr,
    enemyLabel: enemyName,
    enemyLabelAr: enemyNameAr,
    headline: ev.headline,
    headlineAr: ev.headlineAr,
  };
}

export function buildSfBundleFromTopicPrompt(
  topicText: string,
  heroStyleOverride?: CupheadHeroStyle
): SfTopicMatchBundle {
  const cleanTopic = topicText.trim();
  const theme = heroStyleOverride
    ? suggestThemeForCharacterAndTopic(heroStyleOverride, cleanTopic)
    : suggestThemeFromTopicText(cleanTopic || 'arcade showdown');

  const heroMeta = getCupheadHeroMeta(theme.heroStyle);
  const weaponMeta = getWeaponSkinMeta(theme.weaponSkin);
  const worldMeta = getWorldThemeMeta(theme.worldTheme);
  const bossMeta = getBossThemeMeta(theme.bossTheme);
  const soundMeta = getSoundThemeMeta(theme.soundTheme);
  const obstacleMeta = getObstacleSkinMeta(theme.obstacleSkin);

  const syntheticEvent: CupheadEventSpec = {
    id: `custom_${sanitizeIdPart(cleanTopic || theme.heroStyle)}`,
    timeframe: 'day',
    heroStyle: theme.heroStyle,
    headline: cleanTopic || `${heroMeta.name} — ${worldMeta.label}`,
    headlineAr: cleanTopic || `${heroMeta.nameAr} — ${worldMeta.labelAr}`,
    summary: `${heroMeta.name} enters ${worldMeta.label} armed with ${weaponMeta.label} against ${bossMeta.label}.`,
    summaryAr: `${heroMeta.nameAr} يدخل ${worldMeta.labelAr} بسلاح ${weaponMeta.labelAr} لمواجهة ${bossMeta.labelAr}.`,
    weaponSkin: theme.weaponSkin,
    weaponLabel: weaponMeta.label,
    weaponLabelAr: weaponMeta.labelAr,
    villainSkin: theme.villainSkin,
    villainLabel: bossMeta.label,
    villainLabelAr: bossMeta.labelAr,
    obstacleSkin: theme.obstacleSkin,
    obstacleLabel: obstacleMeta.label,
    obstacleLabelAr: obstacleMeta.labelAr,
    worldTheme: theme.worldTheme,
    worldLabel: worldMeta.label,
    worldLabelAr: worldMeta.labelAr,
    bossTheme: theme.bossTheme,
    bossName: bossMeta.label,
    bossNameAr: bossMeta.labelAr,
    soundTheme: theme.soundTheme,
    soundLabel: soundMeta.label,
    soundLabelAr: soundMeta.labelAr,
    recommendedShot: 'peashooter',
    accentColor: weaponMeta.accent,
  };

  return buildSfBundleFromCupheadEvent(syntheticEvent);
}

/** Applies Scene + Weapon + Enemy theme adaptation to any existing/CapCut fighter given a topic string */
export function adaptFighterWithTopicTheme(
  baseFighter: FighterDefinition,
  topicText: string
): SfTopicMatchBundle {
  const cleanTopic = topicText.trim();
  const topicBundle = buildSfBundleFromTopicPrompt(cleanTopic);
  const adaptedHero: FighterDefinition = {
    ...baseFighter,
    topicWeaponSkin: topicBundle.weaponSkin,
    topicWorldTheme: topicBundle.worldTheme,
    topicHeadline: cleanTopic || topicBundle.headline,
    topicHeadlineAr: cleanTopic || topicBundle.headlineAr,
    projectile: mapWeaponToProjectileStyle(topicBundle.weaponSkin),
    projectileName: `${topicBundle.weaponLabel}`,
    projectileNameAr: `${topicBundle.weaponLabelAr}`,
    glowColor: topicBundle.weaponAccent || baseFighter.glowColor,
  };

  return {
    ...topicBundle,
    playerFighter: adaptedHero,
  };
}
