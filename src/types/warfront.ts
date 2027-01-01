export type WarEraGroup =
  | 'ancient'
  | 'medieval'
  | 'gunpowder'
  | 'world_wars'
  | 'cold_war'
  | 'modern';

export type WarWeaponCategory =
  | 'smg'
  | 'ar'
  | 'rifle'
  | 'lmg'
  | 'shotgun'
  | 'sniper'
  | 'pistol';

export type WarWeatherKind = 'ash' | 'rain' | 'snow' | 'dust' | 'mist';

export type WarArchitectureKind =
  | 'ancient_stone'
  | 'medieval_castle'
  | 'ottoman_imperial'
  | 'colonial_fort'
  | 'french_town'
  | 'french_haussmann'
  | 'ww1_ruin'
  | 'soviet_ruin'
  | 'vietnam_hut'
  | 'desert_souk'
  | 'modern_panel'
  | 'korean_market'
  | 'sinai_bunker'
  | 'coastal_market'
  | 'pacific_jungle';

export type WarHelmetStyle =
  | 'galea'
  | 'corinthian'
  | 'norman'
  | 'kettle'
  | 'turban'
  | 'tricorne'
  | 'shako'
  | 'pickelhaube'
  | 'brodie'
  | 'adrian'
  | 'stahlhelm'
  | 'm1'
  | 'ssh40'
  | 'pith'
  | 'conical'
  | 'fast_tac'
  | 'shemagh';

export type WarUniformStyle =
  | 'legionary'
  | 'medieval_mail'
  | 'imperial_coat'
  | 'trench_coat'
  | 'ww2_field'
  | 'jungle_bdu'
  | 'desert_tac'
  | 'modern_spec';

export type WarTrapKind =
  | 'landmine'
  | 'tripwire'
  | 'bear_trap'
  | 'barbed_wire'
  | 'explosive_barrel';

export type WarEnemyArchetype = 'rifleman' | 'heavy' | 'sniper' | 'flanker';

export interface WarTrapSpec {
  id: string;
  kind: WarTrapKind;
  x: number;
  z: number;
  rotY: number;
  damage: number;
  radius: number;
  snareSec?: number;
}

export interface WarWeaponSpec {
  id: string;
  name: string;
  category: WarWeaponCategory;
  damage: number;
  headshotMult: number;
  fireDelay: number; // seconds
  magSize: number;
  reloadSec: number;
  range: number;
  spread: number;
  pellets: number;
  color: string;
  woodStock?: boolean;
  drumMag?: boolean;
  zoomFov?: number;
  eraNote: string;
}

export interface WarCheckpointSpec {
  id: string;
  label: string;
  x: number;
  z: number;
}

export interface WarBuildingBox {
  id: string;
  kind: 'building' | 'barricade' | 'crate' | 'vehicle' | 'arch' | 'pillar' | 'hut' | 'bunker' | 'rubble';
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY: number;
  color: string;
  roofColor: string;
  trimColor: string;
  stories: number;
  damaged?: boolean;
}

export interface WarTheaterPalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  groundBase: string;
  roadColor: string;
  wallColors: string[];
  roofColors: string[];
  trimColor: string;
  accentColor: string;
  playerUniform: string;
  playerHelmet: string;
  playerVest: string;
  enemyUniform: string;
  enemyHelmet: string;
  enemyVest: string;
  foliageColor: string;
  isPalm?: boolean;
  isSnow?: boolean;
  isPine?: boolean;
}

export interface WarTheaterSpec {
  id: string;
  title: string;
  titleAr: string;
  warName: string;
  warNameAr: string;
  country: string;
  countryAr: string;
  city: string;
  year: number; // negative for BCE
  eraGroup: WarEraGroup;
  architecture: WarArchitectureKind;
  weather: WarWeatherKind;
  playerHelmetStyle: WarHelmetStyle;
  enemyHelmetStyle: WarHelmetStyle;
  uniformStyle: WarUniformStyle;
  briefing: string;
  briefingAr: string;
  bannerKey?: 'france_ww2' | 'vietnam_1968' | 'russia_1942' | 'iraq_2004' | 'ukraine_2023';
  seed: number;
  enemyCountBase: number;
  musicBpm: number;
  musicBaseHz: number;
  musicScale: 'heroic' | 'dungeon' | 'boss' | 'cyber';
  palette: WarTheaterPalette;
  weapons: WarWeaponSpec[];
  objectives: [string, string, string];
}

export interface WarfrontSavedProgress {
  liberatedIds: string[];
  bestTimeByTheater: Record<string, number>;
  totalKills: number;
  killsByTheater: Record<string, number>;
}
