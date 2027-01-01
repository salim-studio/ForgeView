export type SniperWorldThemeId =
  | 'stalingrad_winter'
  | 'factory_firestorm'
  | 'volga_mist'
  | 'rail_night'
  | 'kurgan_storm'
  | 'desert_canyon'
  | 'mountain_snow'
  | 'jungle_monsoon'
  | 'mediterranean_coast'
  | 'modern_urban';

export type SniperEraId = 'ancient' | 'ww1' | 'ww2' | 'modern';

export type SniperMissionKind =
  | 'assassinate_officers'
  | 'sabotage_caches'
  | 'countersniper_duel'
  | 'rescue_and_hold'
  | 'boss_sniper_hunt';

export type SniperWeaponId = 'sniper' | 'smg' | 'pistol';

export type SniperPrimaryModelId = 'cheytac_m200' | 'barrett_m82' | 'awm_338';
export type SniperSecondaryModelId = 'hk416' | 'p90_pdw' | 'mk18_mod1';

export type SniperLoadoutId = 'sharpshooter' | 'storm_fighter' | 'ghost_recon';

export interface SniperWeaponModelSpec<T extends string = string> {
  id: T;
  name: string;
  nameAr: string;
  caliber: string;
  summary: string;
  summaryAr: string;
  damage: number;
  fireDelay: number;
  magSize: number;
  reloadSec: number;
  spread: number;
  zoomFov?: number;
  penetration?: number;
  suppressed?: boolean;
  soundRadius: number;
}

export interface SniperLoadoutSpec {
  id: SniperLoadoutId;
  name: string;
  nameAr: string;
  roleLabel: string;
  roleLabelAr: string;
  description: string;
  descriptionAr: string;
  maxHp: number;
  moveSpeed: number;
  sniperDamage: number;
  smgDamage: number;
  maxZoomFov: number;
  stealthMultiplier: number;
  grenades: number;
  medkits: number;
}

export interface SniperStoryLine {
  id: string;
  speaker: string;
  speakerAr: string;
  role: 'hero' | 'commander' | 'spotter' | 'enemy';
  text: string;
  textAr: string;
  triggerAtSec?: number;
  triggerOnKills?: number;
  triggerOnObjectiveHalf?: boolean;
}

export interface SniperChapterSpec {
  id: string;
  index: number;
  era: SniperEraId;
  country: string;
  countryAr: string;
  heroName: string;
  heroNameAr: string;
  realFact: string;
  realFactAr: string;
  biomeLabel: string;
  biomeLabelAr: string;
  theme: SniperWorldThemeId;
  seed: number;
  isProcedural?: boolean;
  missionKind: SniperMissionKind;
  chapterBadge: string;
  chapterBadgeAr: string;
  title: string;
  titleAr: string;
  location: string;
  locationAr: string;
  dateLabel: string;
  dateLabelAr: string;
  storyIntro: string;
  storyIntroAr: string;
  transitionLead: string;
  transitionLeadAr: string;
  victoryEpilogue: string;
  victoryEpilogueAr: string;
  objectiveSummary: string;
  objectiveSummaryAr: string;
  arenaRadius: number;
  buildingCount: number;
  enemyCount: number;
  rivalSniperCount: number;
  fogColor: string;
  fogDensity: number;
  skyTop: string;
  skyHorizon: string;
  sunColor: string;
  sunIntensity: number;
  ambientSky: string;
  ambientGround: string;
  particleKind: 'snow' | 'embers' | 'ash' | 'rain' | 'sand';
  storyLines: SniperStoryLine[];
  parTimeSec: number;
}

export interface SniperRuinsProgress {
  completedChapterIds: string[];
  bestTimeByChapter: Record<string, number>;
  totalKills: number;
  totalHeadshots: number;
  selectedLoadout: SniperLoadoutId;
  selectedPrimary: SniperPrimaryModelId;
  selectedSecondary: SniperSecondaryModelId;
  proceduralMissionsCleared: number;
}
