import { LevelMusicSpec } from './forge';

export type CupheadShotType =
  | 'peashooter'
  | 'spread'
  | 'chaser'
  | 'lobber'
  | 'roundabout'
  | 'laser_rail'
  | 'plasma_mortar';

export type CupheadCharmType =
  | 'smoke_dash'
  | 'extra_heart'
  | 'parry_sugar'
  | 'twin_shield'
  | 'turbo_boots'
  | 'vampiric_orb';

export type CupheadHeroCategory =
  | 'classic'
  | 'politicians'
  | 'music'
  | 'sports'
  | 'science'
  | 'cartoon';

export type CupheadHeroStyle =
  | 'cup_red'
  | 'mug_blue'
  | 'chalice_gold'
  | 'ink_knight'
  | 'cyber_cup'
  | 'shadow_cup'
  | 'donald_trump'
  | 'barack_obama'
  | 'emmanuel_macron'
  | 'michael_jackson'
  | 'elvis_presley'
  | 'madonna'
  | 'cheb_khaled'
  | 'cheb_mami'
  | 'cheb_hasni'
  | 'cristiano_ronaldo'
  | 'lionel_messi'
  | 'michael_jordan'
  | 'albert_einstein'
  | 'nikola_tesla'
  | 'marie_curie'
  | 'batman'
  | 'superman'
  | 'mr_bean';

export type CupheadDifficultyTier = 'simple' | 'regular' | 'expert' | 'nightmare';

export type CupheadMonsterPack =
  | 'mixed_legion'
  | 'shadow_assassins'
  | 'dragon_swarm'
  | 'arcane_cult'
  | 'iron_juggernauts';

export type CupheadBossShape =
  | 'root_carrot'
  | 'slime_blob'
  | 'frog_boxer'
  | 'blimp_queen'
  | 'flower_sun'
  | 'genie_lamp'
  | 'clown_coaster'
  | 'dragon_fire'
  | 'bird_house'
  | 'honey_queen'
  | 'pirate_ship'
  | 'phantom_train'
  | 'dice_king'
  | 'devil_throne'
  | 'robot_mech'
  | 'mermaid_gorgon'
  | 'candy_castle'
  | 'theater_marionette'
  | 'rat_tank'
  | 'clock_phantom'
  | 'laurel_hardy'
  | 'charlie_chaplin'
  | 'al_capone'
  | 'jerry_mouse'
  | 'bugs_bunny'
  | 'popeye_sailor'
  | 'tom_cat'
  | 'groucho_marx'
  | 'betty_boop'
  | 'mighty_mouse'
  | 'w_c_fields'
  | 'woody_woodpecker'
  | 'marilyn_monroe'
  | 'daffy_duck'
  | 'frankenstein_monster'
  | 'james_dean'
  | 'bela_dracula'
  | 'humphrey_bogart'
  | 'elvis_presley'
  | 'king_kong';

export type CupheadBossMood = 'evil' | 'laugh' | 'scream' | 'rage';

export type CupheadAttackPattern =
  | 'aimed_orb'
  | 'spread_fan'
  | 'sky_rain'
  | 'boomerang'
  | 'dash_charge'
  | 'ground_wave'
  | 'laser_sweep'
  | 'summon_minion';

export type CupheadWorldLandmark =
  | 'egypt_pyramids'
  | 'china_great_wall'
  | 'usa_manhattan'
  | 'france_paris'
  | 'italy_rome'
  | 'uk_london'
  | 'algeria_casbah'
  | 'morocco_marrakech'
  | 'swiss_alps'
  | 'japan_tokyo'
  | 'turkey_istanbul'
  | 'australia_sydney'
  | 'greece_acropolis'
  | 'italy_venice'
  | 'germany_fortress'
  | 'korea_seoul'
  | 'russia_kremlin'
  | 'jordan_petra'
  | 'brazil_rio'
  | 'iceland_aurora';

export type CupheadWeatherFx =
  | 'lanterns'
  | 'sandstorm'
  | 'rain_mist'
  | 'sakura'
  | 'snow'
  | 'embers'
  | 'golden_dust'
  | 'neon_rain';

export type CupheadPuzzleKind =
  | 'runic_switches'
  | 'bell_chime'
  | 'lantern_match'
  | 'cyber_circuit';

export type CupheadBiomeTheme =
  | 'desert_pharaoh'
  | 'east_asian'
  | 'med_roman'
  | 'maghreb_casbah'
  | 'euro_royal'
  | 'nordic_frost'
  | 'americas_metro'
  | 'tropical_carnival';

export interface CupheadPalette {
  skyTop: string;
  skyBottom: string;
  hillColor: string;
  floorTop: string;
  floorBottom: string;
  bossPrimary: string;
  bossSecondary: string;
  bossAccent: string;
  inkColor: string;
}

export interface CupheadLevelConfig {
  levelNumber: number; // 1..40
  actNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  actName: string;
  actNameAr: string;
  country: string;
  countryAr: string;
  city: string;
  cityAr: string;
  landmark: CupheadWorldLandmark;
  weatherFx: CupheadWeatherFx;
  biomeTheme?: CupheadBiomeTheme;
  signatureShot?: CupheadShotType;
  signatureCharm?: CupheadCharmType;
  puzzleKind?: CupheadPuzzleKind;
  worldToolName?: string;
  worldToolNameAr?: string;
  worldMonsterTheme?: string;
  worldMonsterThemeAr?: string;
  worldTrapTheme?: string;
  worldTrapThemeAr?: string;
  worldPuzzleTitle?: string;
  worldPuzzleTitleAr?: string;
  worldVfxLabel?: string;
  worldVfxLabelAr?: string;
  scenarioSummary: string;
  scenarioSummaryAr: string;
  bossId: string;
  bossName: string;
  bossNameAr: string;
  titleCard: string;
  titleCardAr: string;
  stageTitle: string;
  stageTitleAr: string;
  shape: CupheadBossShape;
  maxHp: number;
  speed: number;
  attackRateMs: number;
  parryRatio: number; // fraction of projectiles that are pink parryable
  hasPlatforms: boolean;
  difficultyLabel: string;
  difficultyLabelAr: string;
  attacksPhase1: CupheadAttackPattern[];
  attacksPhase2: CupheadAttackPattern[];
  attacksPhase3: CupheadAttackPattern[];
  palette: CupheadPalette;
  music: LevelMusicSpec;
  rewardCoins: number;
  bossScale?: number;
  stageLengthMult?: number;
  stageDiffMult?: number;
}

export interface CupheadStoryBeat {
  id: string;
  actNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  levelNumber?: number;
  country?: string;
  countryAr?: string;
  title: string;
  titleAr: string;
  speaker: string;
  speakerAr: string;
  dialogue: string;
  dialogueAr: string;
  objective: string;
  objectiveAr: string;
}

export interface CupheadStoryScenario {
  storyTitle: string;
  storyTitleAr: string;
  premise: string;
  premiseAr: string;
  villainPact: string;
  villainPactAr: string;
  epilogue: string;
  epilogueAr: string;
  beats: CupheadStoryBeat[];
}

export interface CupheadGameTemplate {
  id: string;
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  heroStyle: CupheadHeroStyle;
  difficultyMult: number;
  levels: CupheadLevelConfig[]; // Always 40 levels
  story?: CupheadStoryScenario;
  version?: number;
}

export interface CupheadLevelProgress {
  cleared: boolean;
  bestRank: 'A+' | 'A' | 'B' | 'C' | '';
  bestTimeSec: number;
  bestParries: number;
}

export interface CupheadCampaignProgress {
  coins: number;
  levels: Record<number, CupheadLevelProgress>;
}

export interface CupheadCoursePit {
  id: string;
  x: number;
  w: number;
  liquid: 'water' | 'lava' | 'ink';
}

export interface CupheadCoursePlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  kind: 'static' | 'moving' | 'bouncy';
  moveRangeX?: number;
  moveRangeY?: number;
  moveSpeed?: number;
}

export type CupheadHazardKind = 'spikes' | 'sawblade' | 'pendulum' | 'flame_jet' | 'laser_gate';

export interface CupheadCourseHazard {
  id: string;
  kind: CupheadHazardKind;
  x: number;
  y: number;
  w?: number;
  radius?: number;
  swingLen?: number;
  speed: number;
  phaseOffset: number;
}

export interface CupheadCourseCrate {
  id: string;
  kind: 'crate' | 'tnt_barrel';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export type CupheadPathMonsterKind =
  | 'patrol_imp'
  | 'flyer_bat'
  | 'cannon_turret'
  | 'shield_brute'
  | 'shadow_stalker'
  | 'ember_wyrm'
  | 'arcane_wizard'
  | 'iron_juggernaut';

export interface CupheadPathMonster {
  id: string;
  kind: CupheadPathMonsterKind;
  x: number;
  y: number;
  baseY: number;
  patrolMinX: number;
  patrolMaxX: number;
  hp: number;
  maxHp: number;
  speed: number;
  shootCooldown: number;
  elite?: boolean;
}

export type CupheadUpgradeMode = 'auto' | 'optional';

export interface CupheadCustomDropSpec {
  id: string;
  kind: 'life_potion' | 'energy_potion' | 'upgrade_shrine';
  xOffsetPct: number; // 0.08 .. 0.85 along the stage course
}

export interface CupheadCoursePickup {
  id: string;
  kind:
    | 'coin'
    | 'parry_bell'
    | 'heart'
    | 'tool_relic'
    | 'life_potion'
    | 'energy_potion'
    | 'upgrade_shrine'
    | 'shield_orb';
  x: number;
  y: number;
}

export interface CupheadPuzzleNode {
  id: string;
  x: number;
  y: number;
  orderIndex: number; // 0, 1, 2
  activated: boolean;
  label: string;
}

export interface CupheadCoursePuzzle {
  id: string;
  kind: CupheadPuzzleKind;
  title: string;
  titleAr: string;
  hint: string;
  hintAr: string;
  gateX: number;
  solved: boolean;
  nextExpected: number;
  nodes: CupheadPuzzleNode[];
  linkedHazardIds: string[];
}

export interface CupheadCourseSpec {
  worldLength: number;
  checkpointX: number;
  bossGateX: number;
  arenaLeftX: number;
  landmark?: CupheadWorldLandmark;
  biomeTheme?: CupheadBiomeTheme;
  pits: CupheadCoursePit[];
  platforms: CupheadCoursePlatform[];
  hazards: CupheadCourseHazard[];
  crates: CupheadCourseCrate[];
  monsters: CupheadPathMonster[];
  pickups: CupheadCoursePickup[];
  puzzles: CupheadCoursePuzzle[];
}

export type CupheadEventTimeframe =
  | 'day'
  | 'week'
  | 'month'
  | 'quarter'
  | 'half_year'
  | 'year';

export type CupheadEventWeaponSkin =
  | 'soccer_ball'
  | 'basketball'
  | 'banana_zap'
  | 'music_note'
  | 'golden_star'
  | 'lightning_bolt'
  | 'batarang'
  | 'heat_vision'
  | 'teddy_toss'
  | 'formula_e'
  | 'radium_orb'
  | 'ai_chip'
  | 'law_scroll'
  | 'tariff_stamp'
  | 'precision_beacon';

export type CupheadEventVillainSkin =
  | 'banana_army'
  | 'rival_players'
  | 'paparazzi_drones'
  | 'vinyl_critics'
  | 'meteor_rocks'
  | 'traffic_cones'
  | 'equation_gremlins'
  | 'debate_mics'
  | 'hurdle_bots'
  | 'ai_chip_bots'
  | 'dragon_envoys'
  | 'tariff_stamps'
  | 'radar_drones';

export type CupheadEventObstacleSkin =
  | 'banana_peels'
  | 'goal_nets'
  | 'basketball_hoops'
  | 'stage_monitors'
  | 'lab_coils'
  | 'comic_barriers'
  | 'meteor_spikes'
  | 'olympic_hurdles'
  | 'sanction_walls'
  | 'chip_wafers'
  | 'radar_barriers';

export type CupheadEventWorldTheme =
  | 'usa_china_split'
  | 'banana_boulevard'
  | 'stadium_arena'
  | 'basketball_court'
  | 'concert_stage'
  | 'science_lab'
  | 'space_cosmos'
  | 'gotham_night'
  | 'comedy_street'
  | 'olympic_track'
  | 'island_harbor_clash';

export type CupheadEventBossTheme =
  | 'china_chip_titan'
  | 'banana_king_boss'
  | 'goalkeeper_titan'
  | 'hoop_titan_boss'
  | 'concert_amp_boss'
  | 'asteroid_overlord'
  | 'quantum_sphinx_boss'
  | 'gotham_drone_boss'
  | 'traffic_cone_king'
  | 'iron_fortress_boss';

export type CupheadEventSoundTheme =
  | 'tech_chip'
  | 'law_gavel'
  | 'stadium_crowd'
  | 'music_concert'
  | 'comedy_slapstick'
  | 'space_epic'
  | 'science_lab'
  | 'action_radar';

export type CupheadEventCategory =
  | 'politicians'
  | 'sports'
  | 'music'
  | 'science'
  | 'cartoon'
  | 'world';

export interface CupheadEventSource {
  url: string;
  title?: string;
}

export interface CupheadEventSpec {
  id: string;
  timeframe: CupheadEventTimeframe;
  heroStyle: CupheadHeroStyle;
  eventCategory?: CupheadEventCategory;
  eventCategoryLabel?: string;
  eventCategoryLabelAr?: string;
  headline: string;
  headlineAr: string;
  summary: string;
  summaryAr: string;
  weaponSkin: CupheadEventWeaponSkin;
  weaponLabel: string;
  weaponLabelAr: string;
  villainSkin: CupheadEventVillainSkin;
  villainLabel: string;
  villainLabelAr: string;
  obstacleSkin: CupheadEventObstacleSkin;
  obstacleLabel: string;
  obstacleLabelAr: string;
  worldTheme?: CupheadEventWorldTheme;
  worldLabel?: string;
  worldLabelAr?: string;
  bossTheme?: CupheadEventBossTheme;
  bossName?: string;
  bossNameAr?: string;
  soundTheme?: CupheadEventSoundTheme;
  soundLabel?: string;
  soundLabelAr?: string;
  recommendedShot: CupheadShotType;
  accentColor: string;
  custom?: boolean;
  fromWebSearch?: boolean;
  sources?: CupheadEventSource[];
}


