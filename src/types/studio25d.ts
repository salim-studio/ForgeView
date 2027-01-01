export type Studio25dEngineKind =
  | 'raycast_fps'
  | 'iso_dungeon'
  | 'iso_strategy'
  | 'brawler_25d'
  | 'horizon_race'
  | 'tunnel_runner'
  | 'platform_25d';

export type Studio25dGroup = 'classic' | 'story' | 'custom';

export type Studio25dScenarioTheme =
  | 'classic'
  | 'police'
  | 'sherlock'
  | 'feudal'
  | 'scottish'
  | 'funny'
  | 'trump_satire'
  | 'war'
  | 'monsters'
  | 'superhero'
  | 'strategy'
  | 'family'
  | 'business';

export interface Studio25dChoice {
  label: string;
  labelAr: string;
  effectText: string;
  effectTextAr: string;
  bonusScore: number;
  speedBoost?: number;
  extraLives?: number;
}

export interface Studio25dStoryBeat {
  speaker: string;
  speakerAr: string;
  line: string;
  lineAr: string;
}

export interface Studio25dTuning {
  speedMult: number; // 0.6 - 1.8
  enemySpeedMult: number; // 0.5 - 2.0
  depthTilt: number; // 0.7 - 1.35 (controls 2.5D camera angle / perspective)
  fogStrength: number; // 0.0 - 0.9
  startingLives: number; // 1 - 9
  targetScore: number; // 150 - 3000
  bgTop: string;
  bgBottom: string;
  accent: string;
  floorColor: string;
  wallColor: string;
  weather: 'clear' | 'rain' | 'snow' | 'embers' | 'golddust';
  soundEnabled: boolean;
}

export interface Studio25dGameSpec {
  id: string;
  group: Studio25dGroup;
  theme: Studio25dScenarioTheme;
  engine: Studio25dEngineKind;
  title: string;
  titleAr: string;
  inspiredBy: string;
  inspiredByAr: string;
  tagline: string;
  taglineAr: string;
  controls: string;
  controlsAr: string;
  heroIcon: string;
  collectibleLabel: string;
  enemyLabel: string;
  storyIntro: Studio25dStoryBeat[];
  plotTwistTitle: string;
  plotTwistTitleAr: string;
  plotTwistText: string;
  plotTwistTextAr: string;
  choices: Studio25dChoice[];
  victoryEnding: string;
  victoryEndingAr: string;
  tuning: Studio25dTuning;
}

export interface Studio25dProgress {
  bestScores: Record<string, number>;
  completedIds: string[];
  totalPlays: number;
}
