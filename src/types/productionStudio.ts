import type { GameEngine, WorkspaceTab } from './forge';

export type ProductionGameId =
  | 'warfront3d'
  | 'battleroyale'
  | 'sniper3d'
  | 'tankwar3d'
  | 'arena'
  | 'relicshift'
  | 'dragonball25d'
  | 'streetfighter'
  | 'hollow'
  | 'cuphead'
  | 'strategy'
  | 'platformer2d'
  | 'editor';

export type StudioCategory = 'all' | '3d_action' | 'fighting_25d' | '2d_strategy' | 'editor';

export type StudioTargetPlatform = 'web' | 'desktop' | 'mobile' | 'console';

export type StudioEngineChoice = 'threejs' | GameEngine;

export type StudioWeatherKind = 'clear' | 'ash' | 'rain' | 'snow' | 'dust' | 'mist';

export type StudioDifficulty = 'easy' | 'normal' | 'hard' | 'brutal';

export type StudioBuildStatus = 'draft' | 'staging' | 'produced';

export interface StudioWeaponOverride {
  id: string;
  name: string;
  category: string;
  damage: number;
  magSize: number;
  fireRateMult: number; // 0.5 - 2.5
  range: number;
  color: string;
  enabled: boolean;
}

export interface StudioWorldOverride {
  id: string;
  name: string;
  enabled: boolean;
  enemyCount: number;
  timeLabel: string;
}

export interface StudioBuildRecord {
  id: string;
  version: string;
  buildNumber: number;
  platform: StudioTargetPlatform;
  engine: StudioEngineChoice;
  builtAt: string;
  readinessPct: number;
  notes: string;
}

export interface GameProductionConfig {
  id: ProductionGameId;
  workspaceTab: WorkspaceTab;
  category: Exclude<StudioCategory, 'all'>;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  genre: string;
  genreAr: string;
  version: string;
  author: string;
  description: string;
  descriptionAr: string;
  worldCountLabel: string;
  worldScaleLabel: string;
  coverAccent: string;
  coverSecondary: string;
  bannerKey?: 'france_ww2' | 'vietnam_1968' | 'russia_1942' | 'iraq_2004' | 'ukraine_2023';

  // Production / Release
  targetPlatform: StudioTargetPlatform;
  engine: StudioEngineChoice;
  buildStatus: StudioBuildStatus;
  buildNumber: number;
  lastBuiltAt: string | null;
  releaseNotes: string;

  // Gameplay & Physics
  difficulty: StudioDifficulty;
  playerMaxHp: number;
  playerSpeedMult: number;
  damageMult: number;
  enemyHealthMult: number;
  enemyDamageMult: number;
  enemyCountBase: number;
  gravity: number;
  jumpForceMult: number;
  startingMedkits: number;
  startingGrenades: number;
  trapsEnabled: boolean;
  trapDensity: number; // 0 - 2.0

  // Graphics & Atmosphere
  skyColor: string;
  fogColor: string;
  fogDensity: number; // 0.0005 - 0.015
  sunIntensity: number; // 0.5 - 2.5
  accentColor: string;
  weather: StudioWeatherKind;
  cameraFov: number; // 45 - 95
  shadowQuality: 'low' | 'medium' | 'high';

  // Characters & Enemies
  enableHeavyEnemies: boolean;
  enableSniperEnemies: boolean;
  enableFlankerEnemies: boolean;
  bossesEnabled: boolean;
  customHelmetStyle: string;
  customUniformStyle: string;
  aiAggression: number; // 0.5 - 2.0

  // Audio & HUD
  musicVolume: number; // 0 - 1
  sfxVolume: number; // 0 - 1
  musicBpm: number; // 70 - 165
  showMinimap: boolean;
  showKillFeed: boolean;
  showCrosshair: boolean;
  showCompass: boolean;
  showTouchControls: boolean;

  // Editable Arrays
  weapons: StudioWeaponOverride[];
  worlds: StudioWorldOverride[];
  buildHistory: StudioBuildRecord[];
}

export type StudioConfigMap = Record<ProductionGameId, GameProductionConfig>;
