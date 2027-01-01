export type Studio2dEngineKind =
  | 'platformer'
  | 'maze'
  | 'tetromino'
  | 'serpent'
  | 'breakout'
  | 'space'
  | 'flappy'
  | 'pong'
  | 'highway'
  | 'shooter2d'
  | 'strategy2d';

export type Studio2dGroup = 'classic' | 'story' | 'custom';

export type Studio2dScenarioTheme =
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

export interface Studio2dChoice {
  label: string;
  labelAr: string;
  effectText: string;
  effectTextAr: string;
  bonusScore: number;
  speedBoost?: number;
  extraLives?: number;
}

export interface Studio2dStoryBeat {
  speaker: string;
  speakerAr: string;
  line: string;
  lineAr: string;
}

export interface Studio2dTuning {
  speedMult: number; // 0.6 - 1.8
  enemySpeedMult: number; // 0.5 - 2.0
  gravityMult: number; // 0.6 - 1.6
  startingLives: number; // 1 - 9
  targetScore: number; // 100 - 3000
  bgTop: string;
  bgBottom: string;
  accent: string;
  groundColor: string;
  soundEnabled: boolean;
}

export interface Studio2dGameSpec {
  id: string;
  group: Studio2dGroup;
  theme: Studio2dScenarioTheme;
  engine: Studio2dEngineKind;
  title: string;
  titleAr: string;
  inspiredBy: string;
  inspiredByAr: string;
  tagline: string;
  taglineAr: string;
  controls: string;
  controlsAr: string;
  heroIcon: string; // short label used in canvas drawing
  collectibleLabel: string;
  enemyLabel: string;
  storyIntro: Studio2dStoryBeat[];
  plotTwistTitle: string;
  plotTwistTitleAr: string;
  plotTwistText: string;
  plotTwistTextAr: string;
  choices: Studio2dChoice[];
  victoryEnding: string;
  victoryEndingAr: string;
  tuning: Studio2dTuning;
}

export interface Studio2dProgress {
  bestScores: Record<string, number>;
  completedIds: string[];
  totalPlays: number;
}
