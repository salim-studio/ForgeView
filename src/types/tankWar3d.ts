export type TankClassId = 'leopard_mbt' | 'titan_heavy' | 'phantom_recon';

export type TankBiomeId =
  | 'verdant_front'
  | 'desert_gorge'
  | 'twilight_bridge'
  | 'ash_foundry'
  | 'blizzard_radar'
  | 'volcanic_citadel';

export type EnemyTankRole =
  | 'scout'
  | 'striker'
  | 'heavy'
  | 'artillery'
  | 'bunker'
  | 'boss_colossus';

export type MissionObjectiveKind =
  | 'destroy_targets'
  | 'capture_zones'
  | 'defend_convoy'
  | 'disable_radars'
  | 'defeat_boss';

export interface TankClassSpec {
  id: TankClassId;
  name: string;
  nameAr: string;
  codename: string;
  codenameAr: string;
  description: string;
  descriptionAr: string;
  hullColor: number;
  accentColor: number;
  maxHp: number;
  moveSpeed: number;
  turnSpeed: number;
  reloadSec: number;
  cannonDamage: number;
  heavyDamage: number;
  heavyCooldownSec: number;
  armorScale: number;
}

export interface TacticalRadioLine {
  id: string;
  speaker: string;
  speakerAr: string;
  role: 'commander' | 'recon' | 'engineer' | 'enemy';
  text: string;
  textAr: string;
  triggerAtSec?: number;
  triggerOnKills?: number;
  triggerOnProgress?: number; // 0..1 mission progress
}

export interface MissionZoneSpec {
  id: string;
  kind: 'depot' | 'radar' | 'extract' | 'convoy_wp';
  label: string;
  labelAr: string;
  x: number;
  z: number;
  radius: number;
}

export interface EnemySpawnSpec {
  id: string;
  role: EnemyTankRole;
  x: number;
  z: number;
  wave: number; // 1 = initial, 2 = mid-event ambush, 3 = final surge
  patrolRadius: number;
  isObjectiveTarget?: boolean;
}

export type WorldRegionId = 'arab_mena' | 'europe' | 'asia_africa';

export interface TankStoryChapter {
  id: string;
  index: number;
  biome: TankBiomeId;
  arenaSeed?: number;
  country: string;
  countryAr: string;
  countryFlag: string;
  region: WorldRegionId;
  historicalDate: string;
  historicalDateAr: string;
  location: string;
  locationAr: string;
  belligerents: string;
  belligerentsAr: string;
  historicalFacts: string[];
  historicalFactsAr: string[];
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  storyBrief: string;
  storyBriefAr: string;
  victoryEpilogue: string;
  victoryEpilogueAr: string;
  objectiveKind: MissionObjectiveKind;
  objectiveSummary: string;
  objectiveSummaryAr: string;
  arenaRadius: number;
  playerSpawn: { x: number; z: number; yaw: number };
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  groundBaseHex: string;
  groundRidgeHex: string;
  zones: MissionZoneSpec[];
  enemies: EnemySpawnSpec[];
  radioLines: TacticalRadioLine[];
  hasArtilleryEvents: boolean;
  hasSupplyDrops: boolean;
  hasAlliedEscort?: boolean;
  parTimeSec: number;
}

export interface TankWarProgress {
  completedChapterIds: string[];
  bestTimeByChapter: Record<string, number>;
  totalKills: number;
  selectedTankClass: TankClassId;
  unlockedClassIds: TankClassId[];
}
