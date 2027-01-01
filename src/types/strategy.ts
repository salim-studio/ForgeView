import { LevelMusicSpec, LevelVfxSpec } from './forge';

export type StrategyGenre = 'tower_defense' | 'grid_tactics' | 'empire_builder' | 'siege_command' | 'clan_raid';

export interface StrategyPalette {
  boardBg: string;
  tileA: string;
  tileB: string;
  pathColor: string;
  accent: string;
  enemyColor: string;
  friendlyColor: string;
  hudAccent: string;
}

export interface StrategyUnitTier {
  name: string;
  nameAr: string;
  cost: number;
  damage: number;
  range: number;
  hp: number;
  color: string;
  projectileCount: 1 | 2 | 3;
}

export interface StrategyLevelSpec {
  levelNumber: number; // 1..10
  name: string;
  nameAr: string;
  biomeLabel: string;
  biomeLabelAr: string;
  difficultyLabel: string;
  difficultyLabelAr: string;
  difficultyMult: number; // 1.0 -> 2.2
  hasBoss: boolean;
  bossName?: string;
  bossNameAr?: string;
  enemyName: string;
  enemyNameAr: string;
  enemyCount: number;
  waves: number;
  targetTurns: number;
  startingGold: number;
  heroRank: string;
  heroRankAr: string;
  weaponName: string;
  weaponNameAr: string;
  weaponColor: string;
  weaponTier: StrategyUnitTier;
  palette: StrategyPalette;
  music: LevelMusicSpec;
  vfx: LevelVfxSpec;
}

export interface StrategyGameTemplate {
  id: string;
  title: string;
  titleAr: string;
  tagline: string;
  taglineAr: string;
  genre: StrategyGenre;
  genreLabel: string;
  genreLabelAr: string;
  commanderName: string;
  commanderNameAr: string;
  factionName: string;
  factionNameAr: string;
  mechanicSummary: string;
  mechanicSummaryAr: string;
  basePalette: StrategyPalette;
  iconStyle: 'castle' | 'shield' | 'crown' | 'swords' | 'rocket' | 'anchor' | 'flame' | 'hex' | 'crystal' | 'radar';
  levels: StrategyLevelSpec[];
}

export type DifficultyTier = 'normal' | 'hard' | 'nightmare';

export interface ScenarioChoice {
  id: 'a' | 'b';
  label: string;
  labelAr: string;
  effectLabel: string;
  effectLabelAr: string;
  riskTag: 'aggressive' | 'defensive';
}

export interface ScenarioDilemma {
  title: string;
  titleAr: string;
  prompt: string;
  promptAr: string;
  choiceA: ScenarioChoice;
  choiceB: ScenarioChoice;
}

export interface StrategyScenarioAct {
  actNumber: 1 | 2 | 3;
  title: string;
  titleAr: string;
  rangeLabel: string;
  rangeLabelAr: string;
  briefing: string;
  briefingAr: string;
}

export interface CinematicScene {
  id: string;
  chapterLabel: string;
  chapterLabelAr: string;
  speaker: string;
  speakerAr: string;
  role: 'narrator' | 'hero' | 'rival' | 'omen';
  headline: string;
  headlineAr: string;
  line: string;
  lineAr: string;
  mood: 'dawn' | 'storm' | 'fire' | 'eclipse' | 'victory';
}

export interface StrategyScenario {
  hook: string;
  hookAr: string;
  objective: string;
  objectiveAr: string;
  rivalName: string;
  rivalNameAr: string;
  rivalTitle: string;
  rivalTitleAr: string;
  rivalTaunt: string;
  rivalTauntAr: string;
  midTwist: string;
  midTwistAr: string;
  climaxPrompt: string;
  climaxPromptAr: string;
  tensionTheme: 'betrayal' | 'siege' | 'survival' | 'relic' | 'uprising';
  acts: [StrategyScenarioAct, StrategyScenarioAct, StrategyScenarioAct];
  dilemma: ScenarioDilemma;
  openingScenes: CinematicScene[];
  twistScene: CinematicScene;
  victoryScene: CinematicScene;
}

export interface ScenarioBuffEvent {
  seq: number;
  choice: 'a' | 'b';
  riskTag: 'aggressive' | 'defensive';
  label: string;
  labelAr: string;
}

export interface StrategyProgressEntry {
  clearedLevels: number[];
  bestScore: number;
  lastLevel: number;
}

export type StrategyProgressMap = Record<string, StrategyProgressEntry>;

export type ArmyEra = 'scifi' | 'hero' | 'ancient' | 'fantasy';
export type CastleStyle = 'gothic' | 'dome' | 'pyramid' | 'citadel' | 'scifi' | 'temple';
export type HelmetStyle = 'plume' | 'hood' | 'visor' | 'crown' | 'horn' | 'mask';
export type AtmosphereKind = 'snow' | 'embers' | 'stars' | 'sand' | 'leaves' | 'arcane';

export interface ArmyWeapon {
  id: string;
  name: string;
  nameAr: string;
  color: string;
  kind: 'blade' | 'beam' | 'arrow' | 'mortar';
}

export interface ArmyMonster {
  id: string;
  name: string;
  nameAr: string;
  archetype: 'behemoth' | 'dragon' | 'walker' | 'titan' | 'serpent' | 'golem';
  hpMult: number;
  atkMult: number;
  color: string;
}

export interface ArmyDefinition {
  id: string;
  name: string;
  nameAr: string;
  era: ArmyEra;
  skyTop: string;
  skyBottom: string;
  groundA: string;
  groundB: string;
  pathColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  armorColor: string;
  castleStyle: CastleStyle;
  helmetStyle: HelmetStyle;
  atmosphere: AtmosphereKind;
  unitNames: {
    light: string;
    lightAr: string;
    ranged: string;
    rangedAr: string;
    heavy: string;
    heavyAr: string;
  };
  weapons: ArmyWeapon[];
  monsters: [ArmyMonster, ArmyMonster, ArmyMonster];
  battleCry: string;
  battleCryAr: string;
}

export interface ArmyUpgrades {
  weapons: number; // 1..10
  army: number; // 1..10
  monsters: number; // 1..10
  traps: number; // 1..10
}

