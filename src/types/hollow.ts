export type HollowBiome =
  | 'dirtmouth'
  | 'crossroads'
  | 'greenpath'
  | 'fungal_wastes'
  | 'city_of_tears'
  | 'crystal_peak'
  | 'deepnest'
  | 'ancient_basin'
  | 'kingdoms_edge'
  | 'white_palace';

export type HollowWeather =
  | 'dust_motes'
  | 'rain'
  | 'spores'
  | 'crystal_shards'
  | 'void_wisps'
  | 'ash'
  | 'sunbeams';

export type HollowKnightSkin =
  | 'vessel_pale'
  | 'hornet_crimson'
  | 'shadow_lord'
  | 'crystal_knight'
  | 'pure_vessel';

export type HollowNailStyle =
  | 'old_nail'
  | 'channeled_nail'
  | 'coiled_nail'
  | 'pure_nail'
  | 'dream_nail';

export type HollowSpellId =
  | 'vengeful_spirit'
  | 'desolate_dive'
  | 'howling_wraiths';

export type HollowCharmId =
  | 'quick_slash'
  | 'longnail'
  | 'soul_catcher'
  | 'shaman_stone'
  | 'dashmaster'
  | 'unbreakable_heart'
  | 'thorns_of_agony'
  | 'steady_body';

export type HollowDifficulty = 'explorer' | 'knight' | 'steel_soul';

export type HollowEnemyKind =
  | 'crawlid'
  | 'vengefly'
  | 'husk_guard'
  | 'mantis_youth'
  | 'crystal_hunter'
  | 'stalking_devout'
  | 'void_tendril';

export type HollowBossShape =
  | 'false_knight'
  | 'hornet'
  | 'mantis_lords'
  | 'soul_master'
  | 'dung_defender'
  | 'crystal_guardian'
  | 'nosk'
  | 'broken_vessel'
  | 'watcher_knight'
  | 'hollow_vessel'
  | 'radiance';

export type HollowBossAttack =
  | 'slam_wave'
  | 'dash_spear'
  | 'orb_barrage'
  | 'sky_pillars'
  | 'leap_crush'
  | 'void_arc';

export interface HollowPalette {
  skyTop: string;
  skyBottom: string;
  farLayer: string;
  midLayer: string;
  stoneTop: string;
  stoneBottom: string;
  accent: string;
  glow: string;
  bossPrimary: string;
  bossSecondary: string;
  bossEye: string;
  liquid: string;
}

export interface HollowMusicSpec {
  title: string;
  bpm: number;
  scale: 'heroic' | 'cyber' | 'boss';
  wave: 'sine' | 'triangle' | 'square';
  baseHz: number;
}

export interface HollowLevelConfig {
  levelNumber: number; // 1..20
  regionNumber: number; // 1..5 acts
  biome: HollowBiome;
  regionName: string;
  regionNameAr: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  weather: HollowWeather;
  bossName: string;
  bossNameAr: string;
  bossTitle: string;
  bossTitleAr: string;
  bossShape: HollowBossShape;
  bossHp: number;
  bossScale: number;
  bossSpeed: number;
  bossAttackRateMs: number;
  bossAttacks: HollowBossAttack[];
  courseLengthPx: number;
  geoReward: number;
  palette: HollowPalette;
  music: HollowMusicSpec;
  difficultyLabel: string;
  difficultyLabelAr: string;
}

export interface HollowStoryBeat {
  id: string;
  levelNumber: number;
  title: string;
  titleAr: string;
  speaker: string;
  speakerAr: string;
  dialogue: string;
  dialogueAr: string;
  objective: string;
  objectiveAr: string;
}

export interface HollowStoryScenario {
  storyTitle: string;
  storyTitleAr: string;
  premise: string;
  premiseAr: string;
  sealWarning: string;
  sealWarningAr: string;
  epilogue: string;
  epilogueAr: string;
  beats: HollowStoryBeat[];
}

export interface HollowGameEdition {
  id: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  defaultSkin: HollowKnightSkin;
  difficultyMult: number;
  levels: HollowLevelConfig[];
  story: HollowStoryScenario;
  version: number;
}

export interface HollowLevelRecord {
  cleared: boolean;
  bestRank: 'S' | 'A' | 'B' | 'C';
  bestTimeSec: number;
  geoEarned: number;
}

export interface HollowProgress {
  totalGeo: number;
  records: Record<number, HollowLevelRecord>;
}

export interface HollowPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  kind: 'stone' | 'moss' | 'crumble' | 'moving';
  moveRangeX?: number;
  moveRangeY?: number;
  moveSpeed?: number;
}

export interface HollowPit {
  id: string;
  x: number;
  w: number;
  hazard: 'spikes' | 'acid' | 'void';
}

export type HollowPuzzleKind = 'soul_seals' | 'dream_bells' | 'void_totem_chain';

export interface HollowPuzzleNode {
  id: string;
  x: number;
  y: number;
  order: number;
  activated: boolean;
}

export interface HollowPuzzle {
  id: string;
  kind: HollowPuzzleKind;
  title: string;
  titleAr: string;
  gateX: number;
  barrierY: number;
  nodes: HollowPuzzleNode[];
  solved: boolean;
}

export interface HollowEnemySpawn {
  id: string;
  kind: HollowEnemyKind;
  x: number;
  y: number;
  minX: number;
  maxX: number;
  hp: number;
  maxHp: number;
  speed: number;
  elite?: boolean;
  shootCooldown?: number;
}

export interface HollowPickup {
  id: string;
  kind: 'geo' | 'soul_orb' | 'mask_shard' | 'vessel_frag' | 'shield_orb';
  x: number;
  y: number;
  value?: number;
}

export interface HollowTotem {
  id: string;
  kind: 'geo_deposit' | 'soul_totem';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export interface HollowCourseSpec {
  worldLength: number;
  benchX: number;
  arenaLeftX: number;
  bossGateX: number;
  platforms: HollowPlatform[];
  pits: HollowPit[];
  enemies: HollowEnemySpawn[];
  pickups: HollowPickup[];
  totems: HollowTotem[];
  puzzles: HollowPuzzle[];
}
