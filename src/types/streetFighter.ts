import {
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
} from './cuphead';

export type FighterFranchise = 'sf' | 'mk' | 'fusion' | 'custom';

export type FighterBodyStyle =
  | 'martial_gi'
  | 'qipao'
  | 'ninja'
  | 'military'
  | 'warlord'
  | 'monk'
  | 'cyber'
  | 'beast'
  | 'sorcerer';

export type FighterHeadgear =
  | 'headband'
  | 'ninja_mask'
  | 'conical_hat'
  | 'war_helm'
  | 'beret'
  | 'flattop'
  | 'ox_buns'
  | 'eyepatch'
  | 'shadaloo_cap'
  | 'shades'
  | 'matador_mask'
  | 'veil'
  | 'mohawk'
  | 'demon_mane'
  | 'cyber_eye'
  | 'visor'
  | 'blindfold'
  | 'none';

export type ProjectileStyle =
  | 'hadouken'
  | 'flame_hadouken'
  | 'kikoken'
  | 'sonic_boom'
  | 'kunai_spear'
  | 'ice_ball'
  | 'lightning_bolt'
  | 'steel_fan'
  | 'green_orb'
  | 'skull_fire'
  | 'yoga_fire'
  | 'tiger_shot'
  | 'psycho_orb'
  | 'sai_blade'
  | 'razor_hat'
  | 'fuhajin';

export type SpecialRushStyle =
  | 'shoryuken'
  | 'lightning_legs'
  | 'flash_kick'
  | 'spiral_arrow'
  | 'spinning_lariat'
  | 'electric_thunder'
  | 'hundred_slap'
  | 'psycho_crusher'
  | 'hellfire_teleport'
  | 'ice_slide'
  | 'electric_fly'
  | 'bicycle_kick'
  | 'ground_pound'
  | 'hammer_smash'
  | 'raging_demon';

export type StageThemeId =
  | 'suzaku_rooftop'
  | 'netherrealm_lair'
  | 'harbor_docks'
  | 'lin_kuei_temple'
  | 'shao_coliseum'
  | 'airbase_tarmac'
  | 'china_market'
  | 'shadaloo_citadel'
  | 'the_pit_bridge'
  | 'living_forest'
  | 'amazon_river'
  | 'eclipse_shrine';

export interface FighterStats {
  power: number; // 1-10
  speed: number; // 1-10
  defense: number; // 1-10
  special: number; // 1-10
}

export interface FighterDefinition {
  id: string;
  name: string;
  nameAr: string;
  title: string;
  titleAr: string;
  franchise: FighterFranchise;
  origin: string;
  originAr: string;
  bodyStyle: FighterBodyStyle;
  headgear: FighterHeadgear;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinTone: string;
  hairColor: string;
  glowColor: string;
  projectile: ProjectileStyle;
  projectileName: string;
  projectileNameAr: string;
  specialRush: SpecialRushStyle;
  specialRushName: string;
  specialRushNameAr: string;
  superName: string;
  superNameAr: string;
  stats: FighterStats;
  portraitUrl?: string;
  stripCrop?: { src: string; col: number; totalCols: number };
  naturalFacing?: 'right' | 'left';
  motionScale?: number;
  fusedFrom?: [string, string];
  custom?: boolean;
  cupheadHeroStyle?: CupheadHeroStyle;
  topicWeaponSkin?: CupheadEventWeaponSkin;
  topicWorldTheme?: CupheadEventWorldTheme;
  topicEnemyRole?: boolean;
  topicHeadline?: string;
  topicHeadlineAr?: string;
}

export interface ArenaStageSpec {
  levelNumber: number;
  id: StageThemeId;
  name: string;
  nameAr: string;
  location: string;
  locationAr: string;
  franchise: 'sf' | 'mk' | 'crossover';
  recommendedOpponentId: string;
  skyTop: string;
  skyBottom: string;
  floorTop: string;
  floorBottom: string;
  accentColor: string;
  difficultyMult: number;
  requiredPlayerLevel: number;
  musicBpm: number;
  musicScale: 'heroic' | 'cyber' | 'dungeon' | 'boss';
  baseHz: number;
  topicWorldTheme?: CupheadEventWorldTheme;
  topicWeaponLabel?: string;
  topicWeaponLabelAr?: string;
  topicEnemyLabel?: string;
  topicEnemyLabelAr?: string;
}

export interface PlayerRankProfile {
  playerSlot: 1 | 2;
  nickname: string;
  nicknameAr: string;
  level: number;
  xp: number;
  wins: number;
  losses: number;
  kos: number;
  bestCombo: number;
  streak: number;
  favoriteFighterId: string;
}

export interface ArcadeProgressRecord {
  highestLevelCleared: number;
  totalWins: number;
  clearedStages: Record<number, { bestScore: number; bestTimeSec: number; fighterId: string }>;
}

export type FightMode = 'arcade' | 'pvp' | 'fusion_clash';
