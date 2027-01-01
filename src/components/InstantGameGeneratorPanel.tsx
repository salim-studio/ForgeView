import { useState } from 'react';
import {
  Box,
  Compass,
  Dice5,
  FileCode2,
  Flame,
  Gamepad2,
  Play,
  Rocket,
  Shield,
  Sliders,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { ARMIES_CATALOG } from '../data/armiesCatalog';
import {
  buildPublishableCupheadHtml,
  generateFullCupheadEdition,
  saveGeneratedCupheadGame,
} from '../data/cupheadWorkflows';
import { save2DState, synthesize2DGameFromSpec } from '../data/platformer2dWorkflows';
import {
  generateFullStrategyGame,
  saveGeneratedStrategyGame,
} from '../data/strategyWorkflows';
import { Synthesize3DTheme, synthesize3DGameFromSpec } from '../data/workflowCatalog';
import { CupheadGameTemplate, CupheadHeroStyle } from '../types/cuphead';
import { ForgeProject, GameEngine, Language } from '../types/forge';
import {
  EnemyStyle2D,
  GameMode2D,
  HeroStyle2D,
  Platformer2DState,
  WorldStyle2D,
} from '../types/platformer2d';
import { StrategyGameTemplate, StrategyGenre } from '../types/strategy';

interface InstantGameGeneratorPanelProps {
  project: ForgeProject;
  engine: GameEngine;
  language: Language;
  onGenerated2D: (state2D: Platformer2DState, title: string, titleAr: string, summary: string) => void;
  onGenerated3D: (nextProject: ForgeProject, title: string, titleAr: string, summary: string) => void;
  onGeneratedStrategy: (game: StrategyGameTemplate, title: string, titleAr: string, summary: string) => void;
  onGeneratedCuphead: (game: CupheadGameTemplate, title: string, titleAr: string, summary: string) => void;
  onOpen2DStudio: (autoPlay?: boolean) => void;
  onOpen3DEditor: () => void;
  onOpenStrategyStudio: (autoPlay?: boolean) => void;
  onOpenCupheadStudio: (autoPlay?: boolean) => void;
  onPlay3D: () => void;
  onExportEngine: () => void;
}

const STRATEGY_GENRE_OPTIONS: { id: StrategyGenre; en: string; ar: string }[] = [
  { id: 'siege_command', en: 'Twin-Castle Siege Command', ar: 'حصار القلعتين' },
  { id: 'tower_defense', en: 'Tower Defense Lanes', ar: 'دفاع الأبراج' },
  { id: 'clan_raid', en: 'Clan Village Raid', ar: 'غارات العشائر' },
  { id: 'empire_builder', en: 'Empire Builder Kingdom', ar: 'بناء الإمبراطورية' },
  { id: 'grid_tactics', en: 'Grid Tactics Squads', ar: 'تكتيك الرقعة' },
];

const WORLD_2D_OPTIONS: { id: WorldStyle2D; en: string; ar: string }[] = [
  { id: 'space_nebula', en: 'Deep Space Nebula', ar: 'سديم الفضاء العميق' },
  { id: 'cyber_metropolis', en: 'Cyber Metropolis', ar: 'المدينة السيبرانية' },
  { id: 'ocean_abyss', en: 'Ocean Coral Abyss', ar: 'أعماق المحيط والشعاب' },
  { id: 'desert_pyramid', en: 'Golden Desert Pyramid', ar: 'الأهرامات والصحراء' },
  { id: 'volcano_mech', en: 'Volcanic Mech Foundry', ar: 'مصنع الحمم البركاني' },
  { id: 'ancient_dungeon', en: 'Ancient Lava Dungeon', ar: 'دهليز الحمم القديم' },
  { id: 'sky_citadel', en: 'Sky Cloud Citadel', ar: 'قلعة السماء السحابية' },
  { id: 'london_city', en: 'Classic London City', ar: 'لندن الكلاسيكية' },
];

const HERO_2D_OPTIONS: { id: HeroStyle2D; en: string; ar: string }[] = [
  { id: 'space_ship', en: 'Starfighter Ship', ar: 'مركبة الفضاء' },
  { id: 'cyber_runner', en: 'Cyber Neon Ninja', ar: 'نينجا النيون' },
  { id: 'sub_diver', en: 'Sub-Diver Submarine', ar: 'الغواصة الصفراء' },
  { id: 'ninja_shadow', en: 'Shadow Shuriken Ninja', ar: 'نينجا الظل' },
  { id: 'mech_walker', en: 'Titan Battle Mech', ar: 'الآلي المقاتل' },
  { id: 'knight_hero', en: 'Golden Flame Knight', ar: 'الفارس الذهبي' },
  { id: 'bean_man', en: 'Bazooka Bean Hero', ar: 'بطل البازوكا' },
];

const ENEMY_2D_OPTIONS: { id: EnemyStyle2D; en: string; ar: string }[] = [
  { id: 'meteor_turret', en: 'Meteor Turrets', ar: 'أبراج النيازك' },
  { id: 'cyber_drone', en: 'Security Cyber Drones', ar: 'طائرات الدرون' },
  { id: 'abyss_jelly', en: 'Abyssal Jellyfish', ar: 'قناديل البحر' },
  { id: 'sand_scarab', en: 'Mechanical Sand Scarabs', ar: 'الجعارين الآلية' },
  { id: 'sentry_mech', en: 'Armored Sentry Mechs', ar: 'الحراس الآليون' },
  { id: 'gargoyle_bat', en: 'Dungeon Gargoyle Bats', ar: 'الخفافيش المجنحة' },
  { id: 'alien_pod', en: 'Alien Hover Pods', ar: 'الأعداء الفضائيون' },
];

const MODE_2D_OPTIONS: { id: GameMode2D; en: string; ar: string }[] = [
  { id: 'space_shooter', en: 'Zero-G 4-Way Space Flight', ar: 'طيران حر بدون جاذبية' },
  { id: 'underwater_swim', en: 'Buoyant Underwater Swim', ar: 'سباحة حرة تحت الماء' },
  { id: 'shooter', en: 'Action Shooter Platformer', ar: 'أكشن وإطلاق نار' },
  { id: 'parkour_climb', en: 'Vertical Parkour Climb', ar: 'تسلق باركور عمودي' },
  { id: 'boss_rush', en: 'Mega Boss Rush Battle', ar: 'معركة الزعيم العملاق' },
  { id: 'dungeon_crawler', en: 'Dungeon Relic Quest', ar: 'مغامرة جمع الكنوز' },
  { id: 'platformer', en: 'Classic Side Platformer', ar: 'منصات كلاسيكية' },
];

const THEME_3D_OPTIONS: { id: Synthesize3DTheme; en: string; ar: string }[] = [
  { id: 'space_colony', en: 'Lunar Crater Low-G Colony', ar: 'مستعمرة القمر (جاذبية خفيفة)' },
  { id: 'knight_castle', en: 'Obsidian Knight Citadel', ar: 'قلعة الفارس والأوبسيديان' },
  { id: 'cyber_parkour', en: 'Neon Cyberpunk Sky Parkour', ar: 'باركور النيون الليلي' },
  { id: 'volcano_arena', en: 'Volcanic Survival Raid', ar: 'غارة الحمم والصمود' },
  { id: 'desert_oasis', en: 'Golden Oasis Rally Quest', ar: 'واحة الصحراء والمركبات' },
];

interface GenreStarterPreset {
  id: string;
  dim: '2d' | '3d' | 'strategy' | 'cuphead';
  en: string;
  ar: string;
  hint: string;
  hintAr: string;
  cfg2d?: {
    world: WorldStyle2D;
    hero: HeroStyle2D;
    enemy: EnemyStyle2D;
    mode: GameMode2D;
    enemies: number;
    gems: number;
    platforms: number;
    speed: number;
    gravity: number;
    bouncy: boolean;
    boss: boolean;
  };
  cfg3d?: {
    theme: Synthesize3DTheme;
    hero: 'explorer' | 'knight';
    enemies: number;
    coins: number;
    gravity: number;
    jump: number;
    speed: number;
  };
  cfgStrategy?: {
    genre: StrategyGenre;
    playerArmyId: string;
    enemyArmyId: string;
    pace: 'epic_slow' | 'balanced' | 'intense';
  };
  cfgCuphead?: {
    hero: CupheadHeroStyle;
    difficultyMult: number;
  };
}

const GENRE_PRESETS: GenreStarterPreset[] = [
  {
    id: 'p-space-2d',
    dim: '2d',
    en: 'Space Starfighter',
    ar: 'مقاتلة الفضاء',
    hint: 'Zero-G flight + Lasers',
    hintAr: 'طيران حر + ليزر',
    cfg2d: {
      world: 'space_nebula',
      hero: 'space_ship',
      enemy: 'meteor_turret',
      mode: 'space_shooter',
      enemies: 5,
      gems: 5,
      platforms: 3,
      speed: 12,
      gravity: 0,
      bouncy: true,
      boss: false,
    },
  },
  {
    id: 'p-ocean-2d',
    dim: '2d',
    en: 'Ocean Submarine',
    ar: 'غواصة أعماق المحيط',
    hint: 'Buoyant swim + Pearls',
    hintAr: 'سباحة + لآلئ',
    cfg2d: {
      world: 'ocean_abyss',
      hero: 'sub_diver',
      enemy: 'abyss_jelly',
      mode: 'underwater_swim',
      enemies: 5,
      gems: 6,
      platforms: 4,
      speed: 9.5,
      gravity: 0.25,
      bouncy: true,
      boss: false,
    },
  },
  {
    id: 'p-desert-2d',
    dim: '2d',
    en: 'Desert Shadow Ninja',
    ar: 'نينجا الأهرامات',
    hint: 'Fast shuriken + Pyramids',
    hintAr: 'شوريكن سريع + أهرامات',
    cfg2d: {
      world: 'desert_pyramid',
      hero: 'ninja_shadow',
      enemy: 'sand_scarab',
      mode: 'platformer',
      enemies: 4,
      gems: 6,
      platforms: 5,
      speed: 13.5,
      gravity: 0.92,
      bouncy: false,
      boss: false,
    },
  },
  {
    id: 'p-boss-2d',
    dim: '2d',
    en: 'Volcanic Mech Boss',
    ar: 'زعيم المصنع البركاني',
    hint: '1.5x Mega Boss + Plasma',
    hintAr: 'زعيم عملاق + بلازما',
    cfg2d: {
      world: 'volcano_mech',
      hero: 'mech_walker',
      enemy: 'sentry_mech',
      mode: 'boss_rush',
      enemies: 4,
      gems: 4,
      platforms: 4,
      speed: 9.5,
      gravity: 1.0,
      bouncy: true,
      boss: true,
    },
  },
  {
    id: 'p-cyber-2d',
    dim: '2d',
    en: 'Cyber Neon Runner',
    ar: 'عداء النيون السيبراني',
    hint: 'Neon rooftops + Drones',
    hintAr: 'أسطح النيون + درون',
    cfg2d: {
      world: 'cyber_metropolis',
      hero: 'cyber_runner',
      enemy: 'cyber_drone',
      mode: 'shooter',
      enemies: 4,
      gems: 5,
      platforms: 5,
      speed: 11.5,
      gravity: 1.0,
      bouncy: true,
      boss: false,
    },
  },
  {
    id: 'p-lunar-3d',
    dim: '3d',
    en: '3D Lunar Space Colony',
    ar: 'مستعمرة القمر 3D',
    hint: 'Low moon gravity + Cores',
    hintAr: 'جاذبية منخفضة 3D',
    cfg3d: {
      theme: 'space_colony',
      hero: 'explorer',
      enemies: 4,
      coins: 6,
      gravity: 3.2,
      jump: 1.6,
      speed: 1.2,
    },
  },
  {
    id: 'p-knight-3d',
    dim: '3d',
    en: '3D Knight Citadel',
    ar: 'قلعة الفارس 3D',
    hint: 'Stone castle + Guards',
    hintAr: 'قلعة وحراس 3D',
    cfg3d: {
      theme: 'knight_castle',
      hero: 'knight',
      enemies: 4,
      coins: 6,
      gravity: 10.2,
      jump: 1.1,
      speed: 1.05,
    },
  },
  {
    id: 'p-parkour-3d',
    dim: '3d',
    en: '3D Cyber Parkour',
    ar: 'باركور النيون 3D',
    hint: 'Neon sky platforms',
    hintAr: 'منصات نيون متصاعدة 3D',
    cfg3d: {
      theme: 'cyber_parkour',
      hero: 'explorer',
      enemies: 3,
      coins: 7,
      gravity: 8.6,
      jump: 1.45,
      speed: 1.25,
    },
  },
  {
    id: 'p-strat-siege',
    dim: 'strategy',
    en: 'Twin-Castle Siege',
    ar: 'حصار القلعتين',
    hint: 'Colossi + Locked Zones',
    hintAr: 'وحوش ضخمة + مناطق محظورة',
    cfgStrategy: {
      genre: 'siege_command',
      playerArmyId: 'star-wars',
      enemyArmyId: 'marvel-heroes',
      pace: 'epic_slow',
    },
  },
  {
    id: 'p-strat-td',
    dim: 'strategy',
    en: 'Tower Defense War',
    ar: 'دفاع الأبراج',
    hint: 'Sealed pads + Boss waves',
    hintAr: 'منصات محظورة + عمالقة',
    cfgStrategy: {
      genre: 'tower_defense',
      playerArmyId: 'spartan-phalanx',
      enemyArmyId: 'arab-caliphate',
      pace: 'epic_slow',
    },
  },
  {
    id: 'p-strat-clan',
    dim: 'strategy',
    en: 'Clan Village Raid',
    ar: 'غارات العشائر',
    hint: 'Ambush titans + Walls',
    hintAr: 'عمالقة كمائن + أسوار',
    cfgStrategy: {
      genre: 'clan_raid',
      playerArmyId: 'roman-empire',
      enemyArmyId: 'star-trek',
      pace: 'epic_slow',
    },
  },
  {
    id: 'p-cup-classic',
    dim: 'cuphead',
    en: 'Inkwell 20 Bosses',
    ar: 'كاب هيد 20 زعيماً',
    hint: '1930s Cartoon + Editable Story',
    hintAr: 'كرتون 1930 + قصة قابلة للتعديل',
    cfgCuphead: {
      hero: 'cup_red',
      difficultyMult: 1,
    },
  },
  {
    id: 'p-cup-expert',
    dim: 'cuphead',
    en: 'Midnight Expert 20',
    ar: 'كاب هيد الخبير 20',
    hint: '125% King Dice & Devil',
    hintAr: 'صعوبة 125% + ملك النرد',
    cfgCuphead: {
      hero: 'mug_blue',
      difficultyMult: 1.25,
    },
  },
];

export function InstantGameGeneratorPanel({
  project,
  engine,
  language,
  onGenerated2D,
  onGenerated3D,
  onGeneratedStrategy,
  onGeneratedCuphead,
  onOpen2DStudio,
  onOpen3DEditor,
  onOpenStrategyStudio,
  onOpenCupheadStudio,
  onPlay3D,
  onExportEngine,
}: InstantGameGeneratorPanelProps) {
  const isAr = language === 'ar';

  const [prompt, setPrompt] = useState(
    isAr
      ? 'لعبة فضاء سريعة بدون جاذبية مع مركبة فضاء و6 أعداء و6 جواهر'
      : 'Fast zero-gravity space starfighter game with 6 meteor turrets and 6 star crystals'
  );
  const [dimension, setDimension] = useState<'2d' | '3d' | 'strategy' | 'cuphead'>('strategy');
  const [gameTitle, setGameTitle] = useState('Twin Citadel Colossus Siege');

  // 2D Synthesizer State
  const [world2d, setWorld2d] = useState<WorldStyle2D>('space_nebula');
  const [hero2d, setHero2d] = useState<HeroStyle2D>('space_ship');
  const [enemy2d, setEnemy2d] = useState<EnemyStyle2D>('meteor_turret');
  const [mode2d, setMode2d] = useState<GameMode2D>('space_shooter');
  const [enemies2d, setEnemies2d] = useState(5);
  const [gems2d, setGems2d] = useState(5);
  const [platforms2d, setPlatforms2d] = useState(4);
  const [speed2d, setSpeed2d] = useState(11.5);
  const [gravity2d, setGravity2d] = useState(0);
  const [bouncy2d, setBouncy2d] = useState(true);
  const [includeBoss2d, setIncludeBoss2d] = useState(false);

  // 3D Synthesizer State
  const [theme3d, setTheme3d] = useState<Synthesize3DTheme>('space_colony');
  const [hero3d, setHero3d] = useState<'explorer' | 'knight'>('explorer');
  const [enemies3d, setEnemies3d] = useState(4);
  const [coins3d, setCoins3d] = useState(6);
  const [gravity3d, setGravity3d] = useState(4.5);
  const [jump3d, setJump3d] = useState(1.4);
  const [speed3d, setSpeed3d] = useState(1.2);

  // Strategy Synthesizer State
  const [strategyGenre, setStrategyGenre] = useState<StrategyGenre>('siege_command');
  const [playerArmyId, setPlayerArmyId] = useState<string>(ARMIES_CATALOG[0]?.id || 'star-wars');
  const [enemyArmyId, setEnemyArmyId] = useState<string>(
    ARMIES_CATALOG.find((a) => a.id === 'marvel-heroes')?.id || ARMIES_CATALOG[1]?.id || 'star-trek'
  );
  const [strategyPace, setStrategyPace] = useState<'epic_slow' | 'balanced' | 'intense'>('epic_slow');
  const [enableColossi, setEnableColossi] = useState(true);
  const [enableLockedZones, setEnableLockedZones] = useState(true);
  const [enableScenarioSfx, setEnableScenarioSfx] = useState(true);

  // Cuphead Synthesizer State
  const [cupHero, setCupHero] = useState<CupheadHeroStyle>('cup_red');
  const [cupDifficulty, setCupDifficulty] = useState<number>(1);
  const [lastCupGame, setLastCupGame] = useState<CupheadGameTemplate | null>(null);

  const [generatedMixBanner, setGeneratedMixBanner] = useState<{
    dim: '2d' | '3d' | 'strategy' | 'cuphead';
    title: string;
    summary: string;
    tags: string[];
  } | null>(null);

  const applyPreset = (preset: GenreStarterPreset) => {
    setDimension(preset.dim);
    setGameTitle(isAr ? preset.ar : preset.en);
    if (preset.cfg2d) {
      setWorld2d(preset.cfg2d.world);
      setHero2d(preset.cfg2d.hero);
      setEnemy2d(preset.cfg2d.enemy);
      setMode2d(preset.cfg2d.mode);
      setEnemies2d(preset.cfg2d.enemies);
      setGems2d(preset.cfg2d.gems);
      setPlatforms2d(preset.cfg2d.platforms);
      setSpeed2d(preset.cfg2d.speed);
      setGravity2d(preset.cfg2d.gravity);
      setBouncy2d(preset.cfg2d.bouncy);
      setIncludeBoss2d(preset.cfg2d.boss);
    }
    if (preset.cfg3d) {
      setTheme3d(preset.cfg3d.theme);
      setHero3d(preset.cfg3d.hero);
      setEnemies3d(preset.cfg3d.enemies);
      setCoins3d(preset.cfg3d.coins);
      setGravity3d(preset.cfg3d.gravity);
      setJump3d(preset.cfg3d.jump);
      setSpeed3d(preset.cfg3d.speed);
    }
    if (preset.cfgStrategy) {
      setStrategyGenre(preset.cfgStrategy.genre);
      setPlayerArmyId(preset.cfgStrategy.playerArmyId);
      setEnemyArmyId(preset.cfgStrategy.enemyArmyId);
      setStrategyPace(preset.cfgStrategy.pace);
      setEnableColossi(true);
      setEnableLockedZones(true);
      setEnableScenarioSfx(true);
    }
    if (preset.cfgCuphead) {
      setCupHero(preset.cfgCuphead.hero);
      setCupDifficulty(preset.cfgCuphead.difficultyMult);
    }
  };

  const handleParsePrompt = (autoBuild = false) => {
    const q = prompt.toLowerCase();
    const wantsCuphead =
      q.includes('cuphead') ||
      q.includes('كاب هيد') ||
      q.includes('inkwell') ||
      q.includes('rubber') ||
      q.includes('20 level') ||
      q.includes('20 مستوى') ||
      q.includes('20 زعي') ||
      q.includes('1930');
    const wantsStrategy =
      q.includes('strategy') ||
      q.includes('siege') ||
      q.includes('tower') ||
      q.includes('clan') ||
      q.includes('clash') ||
      q.includes('empire') ||
      q.includes('kingdom') ||
      q.includes('army') ||
      q.includes('ستراتيج') ||
      q.includes('استراتيج') ||
      q.includes('حصار') ||
      q.includes('برج') ||
      q.includes('ابراج') ||
      q.includes('أبراج') ||
      q.includes('عشائر') ||
      q.includes('مملك') ||
      q.includes('جيش') ||
      q.includes('جيوش') ||
      q.includes('عمالق') ||
      q.includes('كلاش');
    const wants3D = q.includes('3d') || q.includes('ثلاثي');
    const nums = prompt.match(/\d+/g)?.map(Number) ?? [];
    const parsedEnemies = nums[0] ? Math.max(1, Math.min(8, nums[0])) : 5;
    const parsedGems = nums[1] ? Math.max(1, Math.min(8, nums[1])) : parsedEnemies;

    if (wantsCuphead) {
      setDimension('cuphead');
      const pickedHero: CupheadHeroStyle =
        q.includes('mug') || q.includes('blue') || q.includes('ماغ') || q.includes('أزرق')
          ? 'mug_blue'
          : q.includes('chalice') || q.includes('gold') || q.includes('ذهبي')
            ? 'chalice_gold'
            : 'cup_red';
      const pickedDiff = q.includes('expert') || q.includes('خبير') || q.includes('صعب') ? 1.25 : 1;
      setCupHero(pickedHero);
      setCupDifficulty(pickedDiff);
      const nextTitle = prompt.trim().slice(0, 42) || 'Inkwell 20 Boss Edition';
      setGameTitle(nextTitle);
      if (autoBuild) {
        const game = generateFullCupheadEdition({
          title: nextTitle,
          prompt,
          heroStyle: pickedHero,
          difficultyMult: pickedDiff,
        });
        saveGeneratedCupheadGame(game, { autoPlay: false });
        setLastCupGame(game);
        const msg = isAr
          ? `تم توليد لعبة كاب هيد كاملة بـ 20 مستوى "${game.titleAr}" مع سيناريو قابل للتعديل وملف نشر HTML5.`
          : `Generated complete 20-level Cuphead-style game "${game.title}" with editable story & publishable HTML5.`;
        setGeneratedMixBanner({
          dim: 'cuphead',
          title: isAr ? game.titleAr : game.title,
          summary: msg,
          tags: ['20 Bosses', '4 Story Acts', '1930s VFX', 'Publishable'],
        });
        onGeneratedCuphead(game, game.title, game.titleAr, msg);
      }
      return;
    }

    if (wantsStrategy && !wants3D) {
      setDimension('strategy');
      let sg: StrategyGenre = 'siege_command';
      if (q.includes('tower') || q.includes('برج') || q.includes('أبراج') || q.includes('ابراج')) {
        sg = 'tower_defense';
      } else if (q.includes('clan') || q.includes('clash') || q.includes('عشائر') || q.includes('كلاش')) {
        sg = 'clan_raid';
      } else if (q.includes('empire') || q.includes('kingdom') || q.includes('مملك') || q.includes('إمبراطور')) {
        sg = 'empire_builder';
      } else if (q.includes('grid') || q.includes('tactic') || q.includes('تكتيك') || q.includes('رقعة')) {
        sg = 'grid_tactics';
      }
      setStrategyGenre(sg);
      const nextTitle = prompt.trim().slice(0, 42) || 'Custom Strategy Campaign';
      setGameTitle(nextTitle);
      if (autoBuild) {
        const game = generateFullStrategyGame({
          title: nextTitle,
          prompt,
          genre: sg,
          playerArmyId,
          enemyArmyId,
          pace: strategyPace,
          enableColossi,
          enableLockedZones,
          enableCinematicScenario: enableScenarioSfx,
        });
        saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: false });
        const msg = isAr
          ? `تم توليد لعبة استراتيجي كاملة من 10 مراحل "${game.titleAr}" مع الوحوش الضخمة والمناطق المحظورة والمؤثرات الصوتية.`
          : `Generated complete 10-level strategy game "${game.title}" with siege colossi, dynamic locked zones & SFX.`;
        setGeneratedMixBanner({
          dim: 'strategy',
          title: isAr ? game.titleAr : game.title,
          summary: msg,
          tags: [
            isAr ? '10 مراحل استراتيجي' : '10 Strategy Levels',
            sg.replace(/_/g, ' '),
            isAr ? 'وحوش عملاقة' : 'Siege Colossi',
            isAr ? 'مناطق محظورة' : 'Locked Zones',
          ],
        });
        onGeneratedStrategy(game, game.title, game.titleAr, msg);
      }
      return;
    }

    if (wants3D) {
      setDimension('3d');
      let t: Synthesize3DTheme = 'space_colony';
      let h: 'explorer' | 'knight' = 'explorer';
      if (q.includes('knight') || q.includes('castle') || q.includes('فارس') || q.includes('قلع')) {
        t = 'knight_castle';
        h = 'knight';
      } else if (q.includes('cyber') || q.includes('neon') || q.includes('نيون') || q.includes('باركور')) {
        t = 'cyber_parkour';
      } else if (q.includes('volcan') || q.includes('lava') || q.includes('بركان') || q.includes('حمم') || q.includes('صمود')) {
        t = 'volcano_arena';
        h = 'knight';
      } else if (q.includes('desert') || q.includes('oasis') || q.includes('car') || q.includes('صحرا') || q.includes('سيار')) {
        t = 'desert_oasis';
      }
      const nextGravity = q.includes('moon') || q.includes('space') || q.includes('فضاء') || q.includes('قمر') ? 3.2 : 9.5;
      setTheme3d(t);
      setHero3d(h);
      setEnemies3d(parsedEnemies);
      setCoins3d(Math.min(10, parsedGems + 1));
      setGravity3d(nextGravity);
      const nextTitle = prompt.trim().slice(0, 40) || `Generated ${t} 3D`;
      setGameTitle(nextTitle);
      if (autoBuild) {
        const nextProj = synthesize3DGameFromSpec(project, {
          title: nextTitle,
          theme: t,
          heroArchetype: h,
          enemyCount: parsedEnemies,
          coinCount: Math.min(10, parsedGems + 1),
          gravity: nextGravity,
          jumpMultiplier: 1.25,
          speedMultiplier: 1.2,
          multiLevel: true,
        });
        const msg = `Synthesized Complete 10-Level 3D Game "${nextTitle}" (${t}, ${parsedEnemies} enemies/stage, 10 Weapons, Evolution, Music & VFX).`;
        setGeneratedMixBanner({
          dim: '3d',
          title: nextTitle,
          summary: msg,
          tags: ['10 Levels', '10 Weapons', 'Evolution', 'Music & VFX'],
        });
        onGenerated3D(nextProj, nextTitle, nextTitle, msg);
      }
      return;
    }

    // Parse 2D game intent
    setDimension('2d');
    let w: WorldStyle2D = 'cyber_metropolis';
    let h: HeroStyle2D = 'cyber_runner';
    let e: EnemyStyle2D = 'cyber_drone';
    let m: GameMode2D = 'shooter';
    let grav = 0.95;
    let boss = false;

    if (q.includes('space') || q.includes('star') || q.includes('فضا') || q.includes('مركب')) {
      w = 'space_nebula';
      h = 'space_ship';
      e = 'meteor_turret';
      m = 'space_shooter';
      grav = 0;
    } else if (q.includes('ocean') || q.includes('sea') || q.includes('water') || q.includes('محيط') || q.includes('بحر') || q.includes('غواص')) {
      w = 'ocean_abyss';
      h = 'sub_diver';
      e = 'abyss_jelly';
      m = 'underwater_swim';
      grav = 0.25;
    } else if (q.includes('desert') || q.includes('pyramid') || q.includes('ninja') || q.includes('صحرا') || q.includes('هرم') || q.includes('نينجا')) {
      w = 'desert_pyramid';
      h = 'ninja_shadow';
      e = 'sand_scarab';
      m = 'platformer';
    } else if (q.includes('mech') || q.includes('boss') || q.includes('زعيم') || q.includes('مصنع') || q.includes('آلي')) {
      w = 'volcano_mech';
      h = 'mech_walker';
      e = 'sentry_mech';
      m = 'boss_rush';
      boss = true;
    } else if (q.includes('dungeon') || q.includes('knight') || q.includes('فارس') || q.includes('دهليز') || q.includes('حمم')) {
      w = 'ancient_dungeon';
      h = 'knight_hero';
      e = 'gargoyle_bat';
      m = 'dungeon_crawler';
    } else if (q.includes('sky') || q.includes('parkour') || q.includes('سما') || q.includes('تسلق') || q.includes('باركور')) {
      w = 'sky_citadel';
      h = 'cyber_runner';
      e = 'alien_pod';
      m = 'parkour_climb';
      grav = 0.62;
    } else if (q.includes('london') || q.includes('bean') || q.includes('لندن')) {
      w = 'london_city';
      h = 'bean_man';
      e = 'alien_pod';
      m = 'platformer';
    }

    if (q.includes('boss') || q.includes('زعيم') || q.includes('عملاق')) boss = true;
    if (q.includes('zero') || q.includes('بدون جاذب') || q.includes('طيران')) grav = 0;

    setWorld2d(w);
    setHero2d(h);
    setEnemy2d(e);
    setMode2d(m);
    setEnemies2d(parsedEnemies);
    setGems2d(parsedGems);
    setGravity2d(grav);
    setIncludeBoss2d(boss);
    const nextTitle = prompt.trim().slice(0, 40) || `${w.replace(/_/g, ' ')} 2D`;
    setGameTitle(nextTitle);

    if (autoBuild) {
      const next2D = synthesize2DGameFromSpec({
        title: nextTitle,
        worldStyle: w,
        heroStyle: h,
        enemyStyle: e,
        gameMode: m,
        enemyCount: parsedEnemies,
        collectibleCount: parsedGems,
        platformCount: platforms2d,
        maxSpeed: speed2d,
        jumpForce: 1140,
        gravityScale: grav,
        bouncy: bouncy2d,
        includeBoss: boss,
      });
      save2DState(next2D);
      const msg = `Synthesized Complete 10-Level 2D Game: ${w} · ${h} vs ${e} (10 Weapons, Evolution, Bosses, Music & VFX).`;
      setGeneratedMixBanner({
        dim: '2d',
        title: nextTitle,
        summary: msg,
        tags: ['10 Levels', w, h, '10 Weapons', 'Music & VFX'],
      });
      onGenerated2D(next2D, nextTitle, nextTitle, msg);
    }
  };

  const handleRandomSurprise = () => {
    if (dimension === 'cuphead') {
      const heroes: CupheadHeroStyle[] = ['cup_red', 'mug_blue', 'chalice_gold'];
      const rh = heroes[Math.floor(Math.random() * heroes.length)];
      const diffs = [0.9, 1, 1.15, 1.25];
      const rd = diffs[Math.floor(Math.random() * diffs.length)];
      const title = isAr ? 'مغامرة إنكويل العشوائية 20' : 'Surprise Inkwell 20 Edition';
      setCupHero(rh);
      setCupDifficulty(rd);
      setGameTitle(title);
      const game = generateFullCupheadEdition({
        title,
        heroStyle: rh,
        difficultyMult: rd,
      });
      saveGeneratedCupheadGame(game, { autoPlay: false });
      setLastCupGame(game);
      const summary = isAr
        ? `تم توليد نسخة كاب هيد كاملة بـ 20 زعيماً وقصة 4 فصول جاهزة للنشر.`
        : `Surprise Cuphead 20 Mix: "${game.title}" (20 Bosses · Editable 4-Act Story · Publishable HTML5).`;
      setGeneratedMixBanner({
        dim: 'cuphead',
        title: isAr ? game.titleAr : game.title,
        summary,
        tags: ['20 Levels', rh, `${Math.round(rd * 100)}%`, 'Publishable'],
      });
      onGeneratedCuphead(game, game.title, game.titleAr, summary);
      return;
    }

    if (dimension === 'strategy') {
      const a = ARMIES_CATALOG[Math.floor(Math.random() * ARMIES_CATALOG.length)];
      let b = ARMIES_CATALOG[Math.floor(Math.random() * ARMIES_CATALOG.length)];
      if (b.id === a.id) b = ARMIES_CATALOG[(ARMIES_CATALOG.indexOf(a) + 5) % ARMIES_CATALOG.length];
      const genres: StrategyGenre[] = ['siege_command', 'tower_defense', 'clan_raid', 'empire_builder', 'grid_tactics'];
      const sg = genres[Math.floor(Math.random() * genres.length)];
      const title = isAr ? `${a.nameAr} ضد ${b.nameAr}` : `${a.name} vs ${b.name}`;
      setPlayerArmyId(a.id);
      setEnemyArmyId(b.id);
      setStrategyGenre(sg);
      setGameTitle(title);
      const game = generateFullStrategyGame({
        title,
        genre: sg,
        playerArmyId: a.id,
        enemyArmyId: b.id,
        pace: 'epic_slow',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId: a.id, enemyArmyId: b.id, autoPlay: false });
      const summary = isAr
        ? `تم توليد مواجهة استراتيجية كاملة بـ 10 مراحل: "${title}" (وحوش عملاقة، مناطق محظورة، سيناريو وأصوات).`
        : `Surprise Strategy Mix: "${title}" (10 Levels · ${sg.replace(/_/g, ' ')} · Colossi · Locked Zones · SFX).`;
      setGeneratedMixBanner({
        dim: 'strategy',
        title,
        summary,
        tags: [isAr ? '10 مراحل استراتيجي' : '10 Levels', a.name, b.name, isAr ? 'وحوش ومناطق محظورة' : 'Colossi & Locks'],
      });
      onGeneratedStrategy(game, game.title, game.titleAr, summary);
      return;
    }

    if (dimension === '3d') {
      const altThemes = THEME_3D_OPTIONS.filter((t) => t.id !== theme3d);
      const pickedTheme = (altThemes.length > 0 ? altThemes : THEME_3D_OPTIONS)[
        Math.floor(Math.random() * (altThemes.length || THEME_3D_OPTIONS.length))
      ];
      const rh: 'explorer' | 'knight' =
        pickedTheme.id === 'knight_castle' || pickedTheme.id === 'volcano_arena'
          ? 'knight'
          : Math.random() > 0.5
            ? 'knight'
            : 'explorer';
      const ec = 4 + Math.floor(Math.random() * 4);
      const cc = 6 + Math.floor(Math.random() * 4);
      const grav = pickedTheme.id === 'space_colony' ? 3.2 : pickedTheme.id === 'cyber_parkour' ? 8.2 : 9.81;
      const jmp = pickedTheme.id === 'space_colony' ? 1.6 : 1.25;
      const spd = Number((1.15 + Math.random() * 0.35).toFixed(2));
      const title = isAr
        ? `ميكس ${pickedTheme.ar}`
        : `${pickedTheme.en} Mix`;

      setTheme3d(pickedTheme.id);
      setHero3d(rh);
      setEnemies3d(ec);
      setCoins3d(cc);
      setGravity3d(grav);
      setJump3d(jmp);
      setSpeed3d(spd);
      setGameTitle(title);

      const nextProj = synthesize3DGameFromSpec(project, {
        title,
        theme: pickedTheme.id,
        heroArchetype: rh,
        enemyCount: ec,
        coinCount: cc,
        gravity: grav,
        jumpMultiplier: jmp,
        speedMultiplier: spd,
        multiLevel: true,
      });

      const summary = isAr
        ? `تم توليد لعبة 3D كاملة بـ 10 مستويات مختلفة من الميكس: "${title}" (10 بيئات وديكورات، 10 أسلحة، تطور البطل، موسيقى ومؤثرات).`
        : `Surprise 3D 10-Level Full-Game Mix: "${title}" (10 Biomes · 10 Weapons · Hero Evolution · Bosses · Music & VFX).`;

      setGeneratedMixBanner({
        dim: '3d',
        title,
        summary,
        tags: [
          isAr ? '10 مستويات 3D' : '10 Levels 3D',
          rh === 'knight' ? (isAr ? 'فارس مدرع' : 'Knight') : (isAr ? 'مستكشف' : 'Explorer'),
          isAr ? '10 أسلحة وتطور' : '10 Weapons & Evolution',
          isAr ? 'موسيقى ومؤثرات' : 'Music & VFX',
        ],
      });

      onGenerated3D(nextProj, title, title, summary);
      return;
    }

    const altWorlds = WORLD_2D_OPTIONS.filter((w) => w.id !== world2d);
    const rw = (altWorlds.length > 0 ? altWorlds : WORLD_2D_OPTIONS)[
      Math.floor(Math.random() * (altWorlds.length || WORLD_2D_OPTIONS.length))
    ].id;
    const altHeroes = HERO_2D_OPTIONS.filter((h) => h.id !== hero2d);
    const rh = (altHeroes.length > 0 ? altHeroes : HERO_2D_OPTIONS)[
      Math.floor(Math.random() * (altHeroes.length || HERO_2D_OPTIONS.length))
    ].id;
    const re = ENEMY_2D_OPTIONS[Math.floor(Math.random() * ENEMY_2D_OPTIONS.length)].id;
    const rm = MODE_2D_OPTIONS[Math.floor(Math.random() * MODE_2D_OPTIONS.length)].id;
    const ec = 4 + Math.floor(Math.random() * 4);
    const gc = 5 + Math.floor(Math.random() * 4);
    const pc = 4 + Math.floor(Math.random() * 3);
    const spd = Number((9.5 + Math.random() * 4).toFixed(1));
    const isBoss = rm === 'boss_rush' || rm === 'shooter' || Math.random() > 0.35;
    const grav = rm === 'space_shooter' ? 0 : rm === 'underwater_swim' ? 0.25 : rm === 'parkour_climb' ? 0.62 : 0.95;

    setDimension('2d');
    setWorld2d(rw);
    setHero2d(rh);
    setEnemy2d(re);
    setMode2d(rm);
    setEnemies2d(ec);
    setGems2d(gc);
    setPlatforms2d(pc);
    setSpeed2d(spd);
    setGravity2d(grav);
    setBouncy2d(true);
    setIncludeBoss2d(isBoss);
    const title = `${rw.replace(/_/g, ' ')} × ${rh.replace(/_/g, ' ')}`;
    setGameTitle(title);

    const next2D = synthesize2DGameFromSpec({
      title,
      worldStyle: rw,
      heroStyle: rh,
      enemyStyle: re,
      gameMode: rm,
      enemyCount: ec,
      collectibleCount: gc,
      platformCount: pc,
      maxSpeed: spd,
      jumpForce: 1150,
      gravityScale: grav,
      bouncy: true,
      includeBoss: isBoss,
    });
    save2DState(next2D);

    const summary = isAr
      ? `تم توليد لعبة 2D كاملة بـ 10 مستويات مختلفة من الميكس: ${rw} × ${rh} (10 أسلحة، زعماء Lv5 & Lv10، موسيقى ومؤثرات).`
      : `Surprise 2D 10-Level Mix: ${rw} × ${rh} (10 Biomes · 10 Weapons · Evolution · Bosses · Music & VFX).`;

    setGeneratedMixBanner({
      dim: '2d',
      title,
      summary,
      tags: [
        isAr ? '10 مستويات 2D' : '10 Levels 2D',
        rw,
        rh,
        isAr ? '10 أسلحة وتطور' : '10 Weapons & Evolution',
        isAr ? 'موسيقى ومؤثرات' : 'Music & VFX',
      ],
    });

    onGenerated2D(next2D, title, title, summary);
  };

  const handleGenerateNow = () => {
    if (dimension === 'cuphead') {
      const game = generateFullCupheadEdition({
        title: gameTitle || undefined,
        prompt,
        heroStyle: cupHero,
        difficultyMult: cupDifficulty,
      });
      saveGeneratedCupheadGame(game, { autoPlay: false });
      setLastCupGame(game);
      const summary = isAr
        ? `تم توليد لعبة كاب هيد كاملة من 20 مستوى "${game.titleAr}" مع سيناريو قصة قابل للتعديل وإصدار للنشر.`
        : `Generated Complete 20-Level Cuphead Game "${game.title}" (4 Story Acts · 1930s VFX · Publishable HTML5).`;
      setGeneratedMixBanner({
        dim: 'cuphead',
        title: isAr ? game.titleAr : game.title,
        summary,
        tags: ['20 Bosses', cupHero, 'Story Editor', 'Publishable HTML5'],
      });
      onGeneratedCuphead(game, game.title, game.titleAr, summary);
      return;
    }

    if (dimension === 'strategy') {
      const game = generateFullStrategyGame({
        title: gameTitle || undefined,
        prompt,
        genre: strategyGenre,
        playerArmyId,
        enemyArmyId,
        pace: strategyPace,
        enableColossi,
        enableLockedZones,
        enableCinematicScenario: enableScenarioSfx,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: false });
      const summary = isAr
        ? `تم توليد لعبة استراتيجي كاملة بـ 10 مراحل "${game.titleAr}" (جيشين، وحوش ضخمة، مناطق محظورة، سيناريو وأصوات).`
        : `Generated Complete 10-Level Strategy Game "${game.title}": ${strategyGenre.replace(/_/g, ' ')} · Colossi · Dynamic Locked Zones · SFX.`;
      setGeneratedMixBanner({
        dim: 'strategy',
        title: isAr ? game.titleAr : game.title,
        summary,
        tags: [
          isAr ? '10 مراحل' : '10 Levels',
          strategyGenre.replace(/_/g, ' '),
          isAr ? 'وحوش عملاقة' : 'Colossi',
          isAr ? 'مناطق محظورة' : 'Locked Zones',
        ],
      });
      onGeneratedStrategy(game, game.title, game.titleAr, summary);
      return;
    }

    if (dimension === '2d') {
      const next2D = synthesize2DGameFromSpec({
        title: gameTitle || `${world2d} 2D`,
        worldStyle: world2d,
        heroStyle: hero2d,
        enemyStyle: enemy2d,
        gameMode: mode2d,
        enemyCount: enemies2d,
        collectibleCount: gems2d,
        platformCount: platforms2d,
        maxSpeed: speed2d,
        jumpForce: 1140,
        gravityScale: gravity2d,
        bouncy: bouncy2d,
        includeBoss: includeBoss2d,
      });
      save2DState(next2D);
      const summary = `Generated Complete 10-Level 2D Game "${next2D.sceneTitle}": ${world2d} · ${hero2d} · 10 Weapons · Evolution · Music & VFX.`;
      setGeneratedMixBanner({
        dim: '2d',
        title: next2D.sceneTitle || '2D Game',
        summary,
        tags: ['10 Levels', world2d, hero2d, '10 Weapons', 'Music & VFX'],
      });
      onGenerated2D(
        next2D,
        next2D.sceneTitle || '2D Game',
        next2D.sceneTitle || 'لعبة 2D',
        summary
      );
    } else {
      const nextProj = synthesize3DGameFromSpec(project, {
        title: gameTitle || `${theme3d} 3D`,
        theme: theme3d,
        heroArchetype: hero3d,
        enemyCount: enemies3d,
        coinCount: coins3d,
        gravity: gravity3d,
        jumpMultiplier: jump3d,
        speedMultiplier: speed3d,
        multiLevel: true,
      });
      const summary = `Generated Complete 10-Level 3D Game "${nextProj.name}": ${theme3d} · 10 Weapons · Hero Evolution · Music & VFX.`;
      setGeneratedMixBanner({
        dim: '3d',
        title: nextProj.name,
        summary,
        tags: ['10 Levels', theme3d, '10 Weapons', 'Music & VFX'],
      });
      onGenerated3D(nextProj, nextProj.name, nextProj.name, summary);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Prompt-to-Game Bar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#111827]">
              {isAr ? 'استوديو توليد الألعاب الفوري (استراتيجي · 2D · 3D)' : 'Instant AI Game Generator Studio (Strategy · 2D · 3D)'}
            </h2>
            <p className="text-xs text-[#5B6472] mt-0.5">
              {isAr
                ? 'صف لعبتك أو اختر نوعاً جاهزاً لتوليد لعبة استراتيجي أو 2D أو 3D كاملة من البداية إلى النهاية وتشغيلها فوراً.'
                : 'Describe your game idea or pick a starter blueprint to synthesize a complete playable Strategy, 2D, or 3D game immediately.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg self-start">
            <button
              type="button"
              onClick={() => setDimension('strategy')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                dimension === 'strategy'
                  ? 'bg-[#059669] text-white shadow-sm'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{isAr ? 'توليد استراتيجي' : 'Strategy Games'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDimension('cuphead')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                dimension === 'cuphead'
                  ? 'bg-[#DC2626] text-white shadow-sm'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>{isAr ? 'كاب هيد (20 مستوى)' : 'Cuphead 20'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDimension('2d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                dimension === '2d'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>{isAr ? 'توليد لعبة 2D' : '2D Game Studio'}</span>
            </button>
            <button
              type="button"
              onClick={() => setDimension('3d')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                dimension === '3d'
                  ? 'bg-[#111827] text-white shadow-sm'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              <span>{isAr ? 'توليد لعبة 3D' : '3D Game Engine'}</span>
            </button>
          </div>
        </div>

        {/* Prompt Input */}
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleParsePrompt(true);
            }}
            placeholder={
              isAr
                ? 'مثال: لعبة كاب هيد 20 زعيم مع قصة، أو أعماق المحيط، أو لعبة 3D قلعة فرسان...'
                : 'e.g. Cuphead 20 boss rush with story, zero-gravity space shooter, or 3D knight castle...'
            }
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs sm:text-sm text-[#111827] outline-none focus:border-[#2563EB]"
          />
          <button
            type="button"
            onClick={() => handleParsePrompt(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Wand2 className="w-4 h-4" />
            <span>{isAr ? 'توليد من الوصف فوراً' : 'Generate from Prompt'}</span>
          </button>
          <button
            type="button"
            onClick={handleRandomSurprise}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-[#111827] text-xs font-semibold cursor-pointer whitespace-nowrap"
            title={
              dimension === '3d'
                ? isAr
                  ? 'توليد لعبة 3D كاملة بمستويين من الخلطة العشوائية'
                  : 'Generate a complete multi-level 3D game from a surprise mix'
                : isAr
                  ? 'توليد لعبة كاملة من الخلطة العشوائية'
                  : 'Generate a complete playable game from a surprise mix'
            }
          >
            <Dice5 className="w-4 h-4 text-[#7C3AED]" />
            <span>{isAr ? `خلطة لعبة كاملة (${dimension.toUpperCase()})` : `Surprise Mix (${dimension.toUpperCase()})`}</span>
          </button>
        </div>

        {/* Complete Game Ready Banner from Mix / Prompt / Generator */}
        {generatedMixBanner && (
          <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-code text-[10px] font-semibold uppercase tracking-wide text-[#047857]">
                  {generatedMixBanner.dim.toUpperCase()} FULL GAME READY
                </span>
                <span className="text-xs font-semibold text-[#064E3B] truncate">
                  {generatedMixBanner.title}
                </span>
              </div>
              <p className="text-xs text-[#065F46]">{generatedMixBanner.summary}</p>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-code text-[#047857]">
                {generatedMixBanner.tags.map((tag, idx) => (
                  <span key={idx}>
                    {idx > 0 ? '· ' : ''}
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {generatedMixBanner.dim === 'cuphead' && lastCupGame && (
                <button
                  type="button"
                  onClick={() => {
                    const html = buildPublishableCupheadHtml(lastCupGame);
                    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `${lastCupGame.id}-playable.html`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F0FDF4] border border-[#A7F3D0] text-xs font-semibold text-[#065F46] cursor-pointer whitespace-nowrap"
                >
                  <FileCode2 className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تصدير HTML5 للنشر' : 'Download HTML5'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  generatedMixBanner.dim === 'cuphead'
                    ? onOpenCupheadStudio(false)
                    : generatedMixBanner.dim === 'strategy'
                      ? onOpenStrategyStudio(false)
                      : generatedMixBanner.dim === '2d'
                        ? onOpen2DStudio(false)
                        : onOpen3DEditor()
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white hover:bg-[#F0FDF4] border border-[#A7F3D0] text-xs font-semibold text-[#065F46] cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{isAr ? 'فتح في الاستوديو' : 'Open Studio'}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  generatedMixBanner.dim === 'cuphead'
                    ? onOpenCupheadStudio(true)
                    : generatedMixBanner.dim === 'strategy'
                      ? onOpenStrategyStudio(true)
                      : generatedMixBanner.dim === '2d'
                        ? onOpen2DStudio(true)
                        : onPlay3D()
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? 'العب اللعبة الكاملة الآن' : 'Play Full Game'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Quick 1-Click Starter Genre Blueprints */}
        <div className="pt-1">
          <div className="text-[11px] font-medium text-[#5B6472] mb-2">
            {isAr ? 'قوالب ألعاب جاهزة بضغطة واحدة:' : 'Quick 1-Click Game Blueprints:'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {GENRE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`text-left px-2.5 py-2 rounded-lg border transition-colors cursor-pointer ${
                  (dimension === preset.dim &&
                    ((preset.cfg2d && world2d === preset.cfg2d.world) ||
                      (preset.cfg3d && theme3d === preset.cfg3d.theme) ||
                      (preset.cfgStrategy && strategyGenre === preset.cfgStrategy.genre) ||
                      (preset.cfgCuphead && cupHero === preset.cfgCuphead.hero)))
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1E3A8A]'
                    : 'bg-[#F8F9FB] border-[#E2E5EA] hover:bg-[#F1F5F9] text-[#111827]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px] font-code font-semibold text-[#2563EB]">
                  <span>
                    {preset.dim === 'strategy' ? 'STRAT' : preset.dim === 'cuphead' ? 'CUP-20' : preset.dim.toUpperCase()}
                  </span>
                </div>
                <div className="text-[11px] font-semibold truncate mt-0.5">
                  {isAr ? preset.ar : preset.en}
                </div>
                <div className="text-[10px] text-[#5B6472] truncate">
                  {isAr ? preset.hintAr : preset.hint}
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Precision Customizer Matrix + Direct Action Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#ECEEF2]">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#2563EB]" />
              <h3 className="text-sm font-semibold text-[#111827]">
                {dimension === 'cuphead'
                  ? isAr
                    ? 'مكوّن ألعاب كاب هيد الكرتونية (20 زعيماً × قصة قابلة للتعديل)'
                    : 'Cuphead 20-Boss Configurator (4 Acts × Editable Story × 1930s VFX)'
                  : dimension === 'strategy'
                    ? isAr
                      ? 'مكوّن ألعاب الاستراتيجي المتقدم (5 أنماط × 50 جيشاً × وحوش عملاقة)'
                      : 'Strategy Game Configurator (5 Genres × 50 Armies × Siege Colossi)'
                    : dimension === '2d'
                      ? isAr
                        ? 'مكوّن اللعبة 2D المتقدم (8 عوالم × 7 أبطال × 7 أنماط)'
                        : '2D Game Matrix Configurator (8 Worlds × 7 Heroes × 7 Modes)'
                      : isAr
                        ? 'مكوّن اللعبة 3D المتقدم (5 بيئات × فيزياء وإضاءة)'
                        : '3D Game Configurator (5 Worlds × Physics × Lighting)'}
              </h3>
            </div>
            <span className="font-code text-[11px] text-[#5B6472] tabular-nums">
              {dimension.toUpperCase()} ENGINE
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] font-medium text-[#5B6472]">
                {isAr ? 'عنوان اللعبة' : 'Game Title'}
              </span>
              <input
                type="text"
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs font-medium text-[#111827]"
              />
            </label>

            {dimension === 'cuphead' ? (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'البطل الكرتوني (1930s Hero)' : '1930s Cartoon Hero'}
                  </span>
                  <select
                    value={cupHero}
                    onChange={(e) => setCupHero(e.target.value as CupheadHeroStyle)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    <option value="cup_red">{isAr ? 'كاب الأحمر (Cuppy)' : 'Red Cup Hero'}</option>
                    <option value="mug_blue">{isAr ? 'ماغ الأزرق (Mugpal)' : 'Blue Mug Hero'}</option>
                    <option value="chalice_gold">{isAr ? 'الكأس الذهبية (Chalice)' : 'Golden Chalice'}</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'مستوى الصعوبة (20 زعيماً)' : 'Difficulty Scaling (20 Bosses)'}
                  </span>
                  <select
                    value={cupDifficulty}
                    onChange={(e) => setCupDifficulty(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    <option value={0.85}>{isAr ? 'بسيط (85%)' : 'Simple (85%)'}</option>
                    <option value={1}>{isAr ? 'عادي (100%)' : 'Regular (100%)'}</option>
                    <option value={1.25}>{isAr ? 'خبير (125%)' : 'Expert (125%)'}</option>
                  </select>
                </label>
              </>
            ) : dimension === 'strategy' ? (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'نوع لعبة الاستراتيجي (5 أنواع)' : 'Strategy Genre (5 Genres)'}
                  </span>
                  <select
                    value={strategyGenre}
                    onChange={(e) => setStrategyGenre(e.target.value as StrategyGenre)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {STRATEGY_GENRE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {isAr ? `${opt.ar} (${opt.en})` : opt.en}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'وتيرة المعركة ومدة اللعبة' : 'Campaign Pace'}
                  </span>
                  <select
                    value={strategyPace}
                    onChange={(e) => setStrategyPace(e.target.value as 'epic_slow' | 'balanced' | 'intense')}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    <option value="epic_slow">{isAr ? 'ملحمية بطيئة (10× أطول وأصعب)' : 'Epic Slow (10× Longer Siege)'}</option>
                    <option value="balanced">{isAr ? 'متوازنة تكتيكياً' : 'Balanced Tactical'}</option>
                    <option value="intense">{isAr ? 'سريعة ومشتعلة' : 'Intense High-Tempo'}</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'جيشك (الأزرق — 50 جيشاً)' : 'Player Army (Blue — 50 Armies)'}
                  </span>
                  <select
                    value={playerArmyId}
                    onChange={(e) => setPlayerArmyId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {ARMIES_CATALOG.map((a) => (
                      <option key={a.id} value={a.id}>
                        {isAr ? `${a.nameAr} (${a.name})` : a.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'جيش العدو (الأحمر — 50 جيشاً)' : 'Enemy Army (Red — 50 Armies)'}
                  </span>
                  <select
                    value={enemyArmyId}
                    onChange={(e) => setEnemyArmyId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {ARMIES_CATALOG.map((a) => (
                      <option key={a.id} value={a.id}>
                        {isAr ? `${a.nameAr} (${a.name})` : a.name}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : dimension === '2d' ? (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'العالم / البيئة (8 عوالم)' : 'World Biome (8 Worlds)'}
                  </span>
                  <select
                    value={world2d}
                    onChange={(e) => setWorld2d(e.target.value as WorldStyle2D)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {WORLD_2D_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {isAr ? `${opt.ar} (${opt.en})` : opt.en}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'فئة البطل (7 شخصيات)' : 'Hero Class (7 Heroes)'}
                  </span>
                  <select
                    value={hero2d}
                    onChange={(e) => setHero2d(e.target.value as HeroStyle2D)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {HERO_2D_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {isAr ? `${opt.ar} (${opt.en})` : opt.en}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'نوع الأعداء (7 أنواع)' : 'Enemy Archetype (7 Types)'}
                  </span>
                  <select
                    value={enemy2d}
                    onChange={(e) => setEnemy2d(e.target.value as EnemyStyle2D)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {ENEMY_2D_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {isAr ? `${opt.ar} (${opt.en})` : opt.en}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'نظام اللعب (7 أنظمة)' : 'Gameplay Mode (7 Modes)'}
                  </span>
                  <select
                    value={mode2d}
                    onChange={(e) => {
                      const nextMode = e.target.value as GameMode2D;
                      setMode2d(nextMode);
                      if (nextMode === 'space_shooter') setGravity2d(0);
                      else if (nextMode === 'underwater_swim') setGravity2d(0.25);
                      else if (nextMode === 'parkour_climb') setGravity2d(0.62);
                      if (nextMode === 'boss_rush') setIncludeBoss2d(true);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {MODE_2D_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {isAr ? `${opt.ar} (${opt.en})` : opt.en}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            ) : (
              <>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'بيئة العالم 3D' : '3D World Theme'}
                  </span>
                  <select
                    value={theme3d}
                    onChange={(e) => setTheme3d(e.target.value as Synthesize3DTheme)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {THEME_3D_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {isAr ? `${opt.ar} (${opt.en})` : opt.en}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'شخصية اللاعب 3D' : '3D Player Archetype'}
                  </span>
                  <select
                    value={hero3d}
                    onChange={(e) => setHero3d(e.target.value as 'explorer' | 'knight')}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    <option value="explorer">{isAr ? 'مستكشف فضاء / مغامر' : 'Explorer / Sci-Fi Scout'}</option>
                    <option value="knight">{isAr ? 'فارس مدرع' : 'Armored Knight'}</option>
                  </select>
                </label>
              </>
            )}
          </div>

          {/* Numeric Sliders / Strategy Feature Toggles */}
          {dimension === 'cuphead' ? (
            <div className="rounded-lg bg-[#FFFDF7] border border-[#F59E0B] p-3 text-xs text-[#78350F] space-y-1">
              <div className="font-semibold text-[#92400E]">
                {isAr
                  ? 'حزمة الإنتاج الكاملة: 20 مستوى وزعيم + محرر قصة 4 فصول + ملف HTML5 للنشر'
                  : 'Complete Pack: 20 Boss Stages · Editable 4-Act Story · Standalone HTML5 Build'}
              </div>
              <p className="text-[11px] text-[#78350F]">
                {isAr
                  ? 'بعد التوليد يمكنك تعديل القصة أو حذف وإضافة الفصول وإعادة إنتاج إصدارات جديدة.'
                  : 'Edit story dialogue, add or delete chapters, and re-produce unlimited versions inside Cuphead Studio.'}
              </p>
            </div>
          ) : dimension === 'strategy' ? (
            <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#ECEEF2]">
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableColossi}
                  onChange={(e) => setEnableColossi(e.target.checked)}
                  className="accent-[#059669]"
                />
                <span>{isAr ? 'وحوش حصار ضخمة تهاجم القلاع' : 'Giant Siege Colossi'}</span>
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableLockedZones}
                  onChange={(e) => setEnableLockedZones(e.target.checked)}
                  className="accent-[#059669]"
                />
                <span>{isAr ? 'مناطق محظورة تتغيّر وتُفتح بالقتال' : 'Dynamic Locked Zones'}</span>
              </label>
              <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={enableScenarioSfx}
                  onChange={(e) => setEnableScenarioSfx(e.target.checked)}
                  className="accent-[#059669]"
                />
                <span>{isAr ? 'سيناريو سينمائي + أصوات المعركة والانفجارات' : '3-Act Scenario + War SFX'}</span>
              </label>
            </div>
          ) : dimension === '2d' ? (
            <div className="space-y-3 pt-2 border-t border-[#ECEEF2]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(
                  [
                    { label: isAr ? 'عدد الأعداء' : 'Enemies', val: enemies2d, setter: setEnemies2d, min: 1, max: 8, step: 1 },
                    { label: isAr ? 'عدد الجواهر' : 'Collectibles', val: gems2d, setter: setGems2d, min: 1, max: 8, step: 1 },
                    { label: isAr ? 'عدد المنصات' : 'Platforms', val: platforms2d, setter: setPlatforms2d, min: 1, max: 6, step: 1 },
                    { label: isAr ? 'سرعة البطل' : 'Hero Speed', val: speed2d, setter: setSpeed2d, min: 4, max: 18, step: 0.5 },
                    { label: isAr ? 'الجاذبية' : 'Gravity Scale', val: gravity2d, setter: setGravity2d, min: 0, max: 2, step: 0.05 },
                  ]
                ).map(({ label, val, setter, min, max, step }) => (
                  <label key={label} className="space-y-1 block">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-[#5B6472]">{label}</span>
                      <span className="font-code font-semibold text-[#111827] tabular-nums">
                        {val.toFixed(step === 1 ? 0 : 2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={val}
                      onChange={(e) => setter(Number(e.target.value))}
                      className="studio-slider w-full"
                    />
                  </label>
                ))}
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bouncy2d}
                    onChange={(e) => setBouncy2d(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  <span>{isAr ? 'منصات نطاطة Bouncy2D' : 'Bouncy2D Spring Platforms'}</span>
                </label>
                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeBoss2d}
                    onChange={(e) => setIncludeBoss2d(e.target.checked)}
                    className="accent-[#2563EB]"
                  />
                  <span>{isAr ? 'تضمين زعيم عملاق (1.5x)' : 'Include 1.5x Mega Boss'}</span>
                </label>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 border-t border-[#ECEEF2]">
              {(
                [
                  { label: isAr ? 'الأعداء' : 'Enemy Bots', val: enemies3d, setter: setEnemies3d, min: 1, max: 8, step: 1 },
                  { label: isAr ? 'العملات والكنوز' : 'Coins & Gems', val: coins3d, setter: setCoins3d, min: 1, max: 10, step: 1 },
                  { label: isAr ? 'الجاذبية (m/s²)' : 'Gravity', val: gravity3d, setter: setGravity3d, min: 1.5, max: 16, step: 0.25 },
                  { label: isAr ? 'مضاعف القفز' : 'Jump Boost', val: jump3d, setter: setJump3d, min: 0.6, max: 2.5, step: 0.05 },
                  { label: isAr ? 'مضاعف السرعة' : 'Speed Boost', val: speed3d, setter: setSpeed3d, min: 0.6, max: 2.2, step: 0.05 },
                ]
              ).map(({ label, val, setter, min, max, step }) => (
                <label key={label} className="space-y-1 block">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-[#5B6472]">{label}</span>
                    <span className="font-code font-semibold text-[#111827] tabular-nums">
                      {val.toFixed(step === 1 ? 0 : 2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Right: Generate & Launch Card */}
        <div className="lg:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Rocket className="w-4 h-4 text-[#2563EB]" />
              <h3 className="text-sm font-semibold text-[#111827]">
                {isAr ? 'حزمة التوليد والتشغيل الفوري' : 'Build & Launch Deck'}
              </h3>
            </div>

            <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E5EA] p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#5B6472]">{isAr ? 'الأبعاد' : 'Dimension'}</span>
                <span className="font-code font-semibold text-[#111827]">{dimension.toUpperCase()}</span>
              </div>
              {dimension === 'cuphead' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'المستويات' : 'Boss Stages'}</span>
                    <span className="font-code font-medium text-[#DC2626]">20 Bosses</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'البطل' : 'Hero'}</span>
                    <span className="font-code font-medium text-[#111827]">{cupHero}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'القصة' : 'Story'}</span>
                    <span className="font-code font-medium text-[#059669]">4 Editable Acts</span>
                  </div>
                </>
              ) : dimension === 'strategy' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'النوع' : 'Genre'}</span>
                    <span className="font-code font-medium text-[#059669]">{strategyGenre}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'جيشك' : 'Player'}</span>
                    <span className="font-code font-medium text-[#111827]">{playerArmyId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'جيش العدو' : 'Enemy'}</span>
                    <span className="font-code font-medium text-[#111827]">{enemyArmyId}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'المراحل' : 'Campaign'}</span>
                    <span className="font-code font-medium text-[#111827]">10 Levels</span>
                  </div>
                </>
              ) : dimension === '2d' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'العالم' : 'World'}</span>
                    <span className="font-code font-medium text-[#111827]">{world2d}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'البطل' : 'Hero'}</span>
                    <span className="font-code font-medium text-[#111827]">{hero2d}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'الأعداء' : 'Enemy'}</span>
                    <span className="font-code font-medium text-[#111827]">
                      {enemies2d}× {enemy2d}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'نظام اللعب' : 'Mode'}</span>
                    <span className="font-code font-medium text-[#2563EB]">{mode2d}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'البيئة' : 'Theme'}</span>
                    <span className="font-code font-medium text-[#111827]">{theme3d}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'البطل' : 'Hero'}</span>
                    <span className="font-code font-medium text-[#111827]">{hero3d}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'الأعداء / العملات' : 'Bots / Coins'}</span>
                    <span className="font-code font-medium text-[#111827] tabular-nums">
                      {enemies3d} / {coins3d}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#5B6472]">{isAr ? 'المحرك المستهدف' : 'Export Target'}</span>
                    <span className="font-code font-medium text-[#2563EB]">{engine.toUpperCase()}</span>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleGenerateNow}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-semibold cursor-pointer shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {isAr
                  ? `توليد اللعبة ${dimension.toUpperCase()} + معاينة النتيجة`
                  : `Generate Complete ${dimension.toUpperCase()} Game`}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#ECEEF2]">
            {dimension === 'cuphead' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onOpenCupheadStudio(false);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>{isAr ? 'فتح الاستوديو' : 'Open Studio'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onOpenCupheadStudio(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'العب 20 مستوى' : 'Play Cuphead 20'}</span>
                </button>
              </>
            ) : dimension === 'strategy' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onOpenStrategyStudio(false);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
                >
                  <Shield className="w-3.5 h-3.5 text-[#059669]" />
                  <span>{isAr ? 'فتح الاستراتيجي' : 'Open Studio'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onOpenStrategyStudio(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#059669] hover:bg-[#047857] text-xs font-semibold text-white cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'العب الآن' : 'Play Strategy'}</span>
                </button>
              </>
            ) : dimension === '2d' ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onOpen2DStudio(false);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{isAr ? 'تعديل في 2D' : 'Edit in 2D'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onOpen2DStudio(true);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-xs font-semibold text-white cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'العب 2D الآن' : 'Play Live 2D'}</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onOpen3DEditor();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
                >
                  <Box className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{isAr ? 'المحرر 3D' : '3D Editor'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handleGenerateNow();
                    onPlay3D();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-xs font-semibold text-white cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'العب 3D الآن' : 'Play Live 3D'}</span>
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onExportEngine}
            className="w-full py-2 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] border border-[#E2E5EA] text-[11px] font-medium text-[#5B6472] hover:text-[#111827] cursor-pointer"
          >
            {isAr
              ? `تصدير حزمة الكود إلى ${engine.toUpperCase()}`
              : `Export Full Source Package (${engine.toUpperCase()})`}
          </button>
        </div>
      </div>
    </div>
  );
}
