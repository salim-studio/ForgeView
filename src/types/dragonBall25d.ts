export type DbzHeroId =
  | 'goku'
  | 'vegeta'
  | 'gohan'
  | 'piccolo'
  | 'trunks'
  | 'frieza'
  | 'krillin'
  | 'android18'
  | 'buu'
  | 'broly';

export type DbzZoneId = string; // 'world_1' .. 'world_100' (legacy aliases supported)

export type DbzWeaponId = 'power_pole' | 'z_sword' | 'ki_gauntlets' | 'destructo_disc';

export type DbzCameraMode = 'zelda_wide' | 'close' | 'panoramic';

export interface DbzWeaponSpec {
  id: DbzWeaponId;
  name: string;
  nameAr: string;
  bonusLabel: string;
  bonusLabelAr: string;
  color: string;
  glowColor: string;
  atkMult: number;
  rangeBonus: number;
  speedBonus: number;
  kiGainBonus: number;
}

export interface DbzHeroSpec {
  id: DbzHeroId;
  name: string;
  nameAr: string;
  title: string;
  titleAr: string;
  giColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  auraColor: string;
  beamColor: string;
  beamName: string;
  beamNameAr: string;
  ultName: string;
  ultNameAr: string;
  weaponKind: 'power_pole' | 'fist' | 'sword' | 'ki_blade' | 'tail';
  defaultWeapon: DbzWeaponId;
  baseHp: number;
  baseAtk: number;
  baseSpeed: number;
}

export type DbzPropKind =
  | 'tree'
  | 'namek_tree'
  | 'dead_tree'
  | 'rock'
  | 'pillar'
  | 'ruin_arch'
  | 'statue'
  | 'campfire'
  | 'shrine'
  | 'chest'
  | 'pool'
  | 'portal'
  | 'house'
  | 'tower'
  | 'fountain'
  | 'lamp';

export interface DbzDistrictSpec {
  name: string;
  nameAr: string;
  x: number;
  y: number;
}

export interface DbzWorldProp {
  id: string;
  kind: DbzPropKind;
  x: number;
  y: number;
  radius: number;
  solid: boolean;
  opened?: boolean;
  sealedByPuzzle?: boolean;
  targetZone?: DbzZoneId;
  label?: string;
}

export type DbzTrapKind =
  | 'spikes'
  | 'fire_jet'
  | 'saw'
  | 'laser'
  | 'poison_pool'
  | 'boulder'
  | 'frost_rune'
  | 'lightning_pylon'
  | 'pendulum_axe';

export interface DbzTrapSpec {
  id: string;
  kind: DbzTrapKind;
  x: number;
  y: number;
  radius: number;
  damage: number;
  period: number;
  phase: number;
  moveX?: number;
  moveY?: number;
  length?: number;
}

export type DbzPuzzleSwitchKind =
  | 'plate'
  | 'crystal'
  | 'totem'
  | 'torch'
  | 'rune_dial'
  | 'obelisk';

export interface DbzPuzzleSwitchSpec {
  id: string;
  kind: DbzPuzzleSwitchKind;
  x: number;
  y: number;
  radius: number;
  vaultId?: string;
}

export type DbzNpcRole =
  | 'roshi'
  | 'bulma'
  | 'chichi'
  | 'korin'
  | 'guru'
  | 'dende'
  | 'nail'
  | 'kami'
  | 'android16'
  | 'briefs'
  | 'satan'
  | 'kingkai'
  | 'whis'
  | 'beerus'
  | 'supremekai'
  | 'herald';

export interface DbzNpcSpec {
  id: string;
  role: DbzNpcRole;
  name: string;
  nameAr: string;
  title: string;
  titleAr: string;
  x: number;
  y: number;
  color: string;
  accentColor: string;
  skinColor: string;
  dialogue: string;
  dialogueAr: string;
  rewardZeni: number;
  rewardXp: number;
  rewardAtk?: number;
  rewardHp?: number;
}

export interface DbzBoostPadSpec {
  id: string;
  x: number;
  y: number;
  angle: number;
  radius: number;
}

export type DbzEnemyKind =
  | 'saibaman'
  | 'rr_bot'
  | 'frieza_soldier'
  | 'cell_jr'
  | 'shadow_warrior'
  | 'dino_beast'
  | 'namek_golem'
  | 'lava_slime'
  | 'mecha_sniper'
  | 'void_knight'
  | 'orc_raider'
  | 'crystal_wraith'
  | 'titan_balrog'
  | 'titan_troll'
  | 'titan_wyvern'
  | 'titan_ent'
  | 'boss_raditz'
  | 'boss_ginyu'
  | 'boss_cell'
  | 'boss_broly';

export interface DbzEnemySpawn {
  id: string;
  kind: DbzEnemyKind;
  name: string;
  nameAr: string;
  x: number;
  y: number;
  hp: number;
  atk: number;
  speed: number;
  radius: number;
  isBoss: boolean;
  isTitan?: boolean;
  color: string;
  accentColor: string;
  xpReward: number;
  zeniReward: number;
}

export interface DbzDragonBallSpot {
  key: string; // unique across worlds e.g. 'world_1_b1'
  stars: number; // 1..7
  x: number;
  y: number;
}

export interface DbzRoadSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
}

export interface DbzZoneSpec {
  id: DbzZoneId;
  worldIndex: number; // 1..100
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  width: number;
  height: number;
  skyTop: string;
  groundBase: string;
  groundAlt: string;
  cliffSide: string;
  pathColor: string;
  waterColor: string;
  accentColor: string;
  weather: 'pollen' | 'spores' | 'embers' | 'stars';
  treeKind: 'tree' | 'namek_tree' | 'dead_tree';
  spawnX: number;
  spawnY: number;
  props: DbzWorldProp[];
  npcs: DbzNpcSpec[];
  boostPads: DbzBoostPadSpec[];
  roads: DbzRoadSegment[];
  traps: DbzTrapSpec[];
  puzzleSwitches: DbzPuzzleSwitchSpec[];
  enemies: DbzEnemySpawn[];
  dragonBalls: DbzDragonBallSpot[];
  districts?: DbzDistrictSpec[];
  requiredPower: number;
}

export interface DbzRpgProgress {
  heroId: DbzHeroId;
  equippedWeapon: DbzWeaponId;
  cameraMode: DbzCameraMode;
  targetWorlds: number; // 4..100 selectable campaign worlds
  level: number;
  xp: number;
  zeni: number;
  maxSenzu: number;
  atkBonus: number;
  hpBonus: number;
  collectedBalls: number[]; // legacy star flags 1..7
  collectedBallKeys: string[]; // unique world ball keys
  defeatedBosses: DbzZoneId[];
  openedChests: string[];
  solvedPuzzles: DbzZoneId[];
  metNpcs: string[];
  currentZone: DbzZoneId;
}
