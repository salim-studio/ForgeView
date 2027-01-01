import { ARMIES_CATALOG, getArmyById } from './armiesCatalog';
import { synthesizeCustomStrategyGame } from './strategyCatalog';
import { StrategyGameTemplate, StrategyGenre } from '../types/strategy';
import {
  WorkflowEdgeSpec,
  WorkflowNodeKind,
  WorkflowNodeSpec,
  WorkflowTemplate,
} from '../types/workflow';

export const CUSTOM_STRATEGY_KEY = 'forgeview-strategy-custom-v1';
export const PENDING_STRATEGY_OPEN_KEY = 'forgeview-strategy-open-id-v1';
export const PENDING_STRATEGY_AUTOPLAY_KEY = 'forgeview-strategy-autoplay-v1';
export const PLAYER_ARMY_STORAGE_KEY = 'forgeview-player-army';
export const ENEMY_ARMY_STORAGE_KEY = 'forgeview-enemy-army';

export interface GenerateFullStrategyOptions {
  title?: string;
  prompt?: string;
  genre?: StrategyGenre;
  playerArmyId?: string;
  enemyArmyId?: string;
  pace?: 'epic_slow' | 'balanced' | 'intense';
  enableColossi?: boolean;
  enableLockedZones?: boolean;
  enableCinematicScenario?: boolean;
}

export function saveGeneratedStrategyGame(
  game: StrategyGameTemplate,
  options?: {
    playerArmyId?: string;
    enemyArmyId?: string;
    autoPlay?: boolean;
  }
): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(CUSTOM_STRATEGY_KEY);
    const existing = raw ? (JSON.parse(raw) as StrategyGameTemplate[]) : [];
    const deduped = [game, ...existing.filter((g) => g.id !== game.id)].slice(0, 14);
    window.localStorage.setItem(CUSTOM_STRATEGY_KEY, JSON.stringify(deduped));
    if (options?.playerArmyId) {
      window.localStorage.setItem(PLAYER_ARMY_STORAGE_KEY, options.playerArmyId);
    }
    if (options?.enemyArmyId) {
      window.localStorage.setItem(ENEMY_ARMY_STORAGE_KEY, options.enemyArmyId);
    }
    window.localStorage.setItem(PENDING_STRATEGY_OPEN_KEY, game.id);
    window.localStorage.setItem(PENDING_STRATEGY_AUTOPLAY_KEY, options?.autoPlay ? '1' : '0');
  } catch {
    // Ignore storage quota issues
  }
}

export function consumePendingStrategyLaunch(): { gameId: string; autoPlay: boolean } | null {
  if (typeof window === 'undefined') return null;
  try {
    const gameId = window.localStorage.getItem(PENDING_STRATEGY_OPEN_KEY);
    if (!gameId) return null;
    const autoPlay = window.localStorage.getItem(PENDING_STRATEGY_AUTOPLAY_KEY) === '1';
    window.localStorage.removeItem(PENDING_STRATEGY_OPEN_KEY);
    window.localStorage.removeItem(PENDING_STRATEGY_AUTOPLAY_KEY);
    return { gameId, autoPlay };
  } catch {
    return null;
  }
}

export function generateFullStrategyGame(
  opts: GenerateFullStrategyOptions
): StrategyGameTemplate {
  const playerArmy = opts.playerArmyId ? getArmyById(opts.playerArmyId) : ARMIES_CATALOG[0];
  const enemyArmy = opts.enemyArmyId ? getArmyById(opts.enemyArmyId) : ARMIES_CATALOG[10] ?? ARMIES_CATALOG[1];
  const base = synthesizeCustomStrategyGame({
    title: opts.title?.trim() || `${playerArmy.name} vs ${enemyArmy.name}`,
    prompt: opts.prompt,
    genre: opts.genre,
  });

  const paceNoteEn =
    opts.pace === 'intense'
      ? 'High-tempo siege waves'
      : opts.pace === 'balanced'
      ? 'Balanced tactical campaign'
      : '10× extended epic siege pace';
  const paceNoteAr =
    opts.pace === 'intense'
      ? 'موجات حصار عالية الإيقاع'
      : opts.pace === 'balanced'
      ? 'حملة تكتيكية متوازنة'
      : 'وتيرة حصار ملحمية مطوّلة';

  const featuresEn = [
    paceNoteEn,
    opts.enableColossi !== false ? 'colossal siege monsters' : null,
    opts.enableLockedZones !== false ? 'dynamic locked zones' : null,
    opts.enableCinematicScenario !== false ? 'cinematic 3-act scenario + SFX' : null,
  ]
    .filter(Boolean)
    .join(', ');

  const featuresAr = [
    paceNoteAr,
    opts.enableColossi !== false ? 'وحوش حصار ضخمة' : null,
    opts.enableLockedZones !== false ? 'مناطق محظورة متغيّرة باللعب' : null,
    opts.enableCinematicScenario !== false ? 'سيناريو سينمائي + مؤثرات صوتية' : null,
  ]
    .filter(Boolean)
    .join('، ');

  const customTitleAr =
    opts.title?.trim() || `${playerArmy.nameAr} ضد ${enemyArmy.nameAr}`;

  return {
    ...base,
    titleAr: customTitleAr,
    tagline: `${base.tagline} Features: ${featuresEn}.`,
    taglineAr: `${base.taglineAr} المزايا: ${featuresAr}.`,
    commanderName: `${playerArmy.name} Commander`,
    commanderNameAr: `قائد ${playerArmy.nameAr}`,
    factionName: playerArmy.name,
    factionNameAr: playerArmy.nameAr,
    basePalette: {
      ...base.basePalette,
      boardBg: playerArmy.groundA,
      tileA: playerArmy.groundA,
      tileB: playerArmy.groundB,
      pathColor: playerArmy.pathColor,
      accent: playerArmy.accentColor,
      friendlyColor: playerArmy.primaryColor,
      enemyColor: enemyArmy.primaryColor,
      hudAccent: playerArmy.accentColor,
    },
  };
}

interface DagStrategyStep {
  title: string;
  titleAr: string;
  kind: WorkflowNodeKind;
  subtitle: string;
  params: Record<string, string | number | boolean>;
}

function buildStrategyDag(
  wfId: string,
  inputTitle: string,
  inputTitleAr: string,
  steps: [DagStrategyStep, DagStrategyStep, DagStrategyStep],
  outputTitle: string,
  outputTitleAr: string
): { nodes: WorkflowNodeSpec[]; edges: WorkflowEdgeSpec[] } {
  const [a, b, c] = steps;
  const inId = `${wfId}-in`;
  const aid = `${wfId}-n1`;
  const bid = `${wfId}-n2`;
  const cid = `${wfId}-n3`;
  const outId = `${wfId}-out`;
  return {
    nodes: [
      {
        id: inId,
        title: inputTitle,
        titleAr: inputTitleAr,
        kind: 'input',
        subtitle: 'Strategy Blueprint',
        params: { genre: 'strategy', levels: 10 },
        x: 36,
        y: 120,
      },
      { id: aid, ...a, x: 256, y: 52 },
      { id: bid, ...b, x: 486, y: 120 },
      { id: cid, ...c, x: 716, y: 52 },
      {
        id: outId,
        title: outputTitle,
        titleAr: outputTitleAr,
        kind: 'output',
        subtitle: 'Launch Strategy Studio',
        params: { target: 'strategy', autoPlay: true },
        x: 940,
        y: 120,
      },
    ],
    edges: [
      { id: `${wfId}-e1`, from: inId, to: aid },
      { id: `${wfId}-e2`, from: aid, to: bid },
      { id: `${wfId}-e3`, from: bid, to: cid },
      { id: `${wfId}-e4`, from: cid, to: outId },
    ],
  };
}

function pickArmyParam(val: unknown, fallback: string): string {
  if (typeof val === 'string' && val.trim()) {
    const found = ARMIES_CATALOG.find(
      (a) => a.id === val.trim() || a.name.toLowerCase() === val.trim().toLowerCase()
    );
    if (found) return found.id;
  }
  return fallback;
}

export const STRATEGY_WORKFLOWS: WorkflowTemplate[] = [
  {
    id: 'wf-strategy-full-campaign',
    category: 'strategy',
    targetDimension: 'strategy',
    title: 'Full Strategy Game (Start-to-Finish)',
    titleAr: 'توليد لعبة استراتيجي كاملة من البداية للنهاية',
    subtitle: 'Builds 10 levels, twin castles, 50-army matchup, colossi, locked zones & SFX.',
    subtitleAr: 'يبني 10 مراحل، قلعتين، مواجهة من 50 جيشاً، وحوش عملاقة، مناطق محظورة وصوتيات.',
    outputsLabel: '10-Level Strategy Game + Armies + Colossi + Audio',
    actionLabel: 'Build & Play Strategy',
    actionLabelAr: 'بناء وتشغيل الاستراتيجي',
    ...buildStrategyDag(
      'wf-strat-full',
      'Campaign Brief',
      'مواصفات الحملة',
      [
        {
          title: '50-Army Matchup',
          titleAr: 'اختيار الجيشين من 50',
          kind: 'character',
          subtitle: 'Player vs Enemy faction',
          params: { playerArmy: 'star-wars', enemyArmy: 'marvel-heroes' },
        },
        {
          title: 'Colossi & Locked Zones',
          titleAr: 'الوحوش الضخمة والمناطق المحظورة',
          kind: 'logic',
          subtitle: 'Dynamic unlock & re-seal',
          params: { colossi: true, lockedZones: true, pace: 'epic_slow' },
        },
        {
          title: 'Scenario & War Audio',
          titleAr: 'السيناريو والمؤثرات الصوتية',
          kind: 'audio',
          subtitle: '3-act movie intro + SFX',
          params: { cinematic: true, sfx: true },
        },
      ],
      'Complete 10-Level Game',
      'لعبة كاملة من 10 مراحل'
    ),
    run(project, _current2D, overrides) {
      const playerArmyId = pickArmyParam(overrides?.playerArmy, 'star-wars');
      const enemyArmyId = pickArmyParam(overrides?.enemyArmy, 'marvel-heroes');
      const game = generateFullStrategyGame({
        genre: 'siege_command',
        playerArmyId,
        enemyArmyId,
        pace: overrides?.pace === 'intense' || overrides?.pace === 'balanced' ? overrides.pace : 'epic_slow',
        enableColossi: overrides?.colossi !== false,
        enableLockedZones: overrides?.lockedZones !== false,
        enableCinematicScenario: overrides?.cinematic !== false,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Generated full 10-level strategy game "${game.title}" (${playerArmyId} vs ${enemyArmyId}) with colossi, dynamic locked zones & SFX.`,
      };
    },
  },
  {
    id: 'wf-strategy-siege-colossus',
    category: 'strategy',
    targetDimension: 'strategy',
    title: 'Twin-Castle Siege + Colossi & Locks',
    titleAr: 'حصار القلعتين + الوحوش العملاقة + المناطق المحظورة',
    subtitle: 'Epic tug-of-war siege with fortified bastions, giant monsters & unlockable slots.',
    subtitleAr: 'معركة شد حبل بين قلعتين مع حصون، وحوش ضخمة ومربعات محظورة تُفتح بالقتال.',
    outputsLabel: 'Siege Command · 10 Levels · Tug-of-War AI',
    actionLabel: 'Generate Siege Game',
    actionLabelAr: 'توليد لعبة حصار',
    ...buildStrategyDag(
      'wf-strat-siege',
      'Castle Blueprint',
      'مخطط القلعتين',
      [
        {
          title: 'Fortified Terrain & Traps',
          titleAr: 'تضاريس، خنادق وفخاخ',
          kind: 'level',
          subtitle: 'Wide battlefield + hills',
          params: { playerArmy: 'spartan-phalanx', enemyArmy: 'arab-caliphate' },
        },
        {
          title: 'Siege Colossi & Bastions',
          titleAr: 'عمالقة الحصار والحصون',
          kind: 'prop',
          subtitle: 'Breachable enemy towers',
          params: { colossi: true, bastions: true },
        },
        {
          title: 'Dynamic Zone Locks',
          titleAr: 'قفل وفتح المناطق بالقتال',
          kind: 'logic',
          subtitle: 'Unlocks on kills & demolitions',
          params: { lockedZones: true, pace: 'epic_slow' },
        },
      ],
      'Play Siege Campaign',
      'تشغيل حملة الحصار'
    ),
    run(project, _current2D, overrides) {
      const playerArmyId = pickArmyParam(overrides?.playerArmy, 'spartan-phalanx');
      const enemyArmyId = pickArmyParam(overrides?.enemyArmy, 'arab-caliphate');
      const game = generateFullStrategyGame({
        title: 'Twin Citadel Colossus Siege',
        genre: 'siege_command',
        playerArmyId,
        enemyArmyId,
        pace: 'epic_slow',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Built Twin-Castle Siege "${game.title}" with siege colossi, fortified bastions & dynamic locked zones.`,
      };
    },
  },
  {
    id: 'wf-strategy-tower-defense',
    category: 'strategy',
    targetDimension: 'strategy',
    title: 'Tower Defense + Locked Pads',
    titleAr: 'دفاع الأبراج + المنصات المحظورة',
    subtitle: 'Builds winding lane defense with locked turret pads and heavy siege bosses.',
    subtitleAr: 'يبني دفاع مسارات متعرجة مع منصات أبراج محظورة تُفتح بعد القضاء على الأعداء.',
    outputsLabel: 'Tower Defense · 10 Waves Campaigns',
    actionLabel: 'Generate Tower Defense',
    actionLabelAr: 'توليد دفاع أبراج',
    ...buildStrategyDag(
      'wf-strat-td',
      'Lane Map Seed',
      'تصميم المسار',
      [
        {
          title: 'Turret Arsenal',
          titleAr: 'ترسانة الأبراج والأسلحة',
          kind: 'prop',
          subtitle: 'Rapid, Frost, Mortar, Laser',
          params: { playerArmy: 'roman-empire', enemyArmy: 'star-trek' },
        },
        {
          title: 'Sealed Pad Logic',
          titleAr: 'منطق المنصات المغلقة',
          kind: 'logic',
          subtitle: 'Pads 8–11 unlock by kills',
          params: { lockedZones: true, dynamicSeal: true },
        },
        {
          title: 'Colossus Wave Boss',
          titleAr: 'موجات الوحش العملاق',
          kind: 'character',
          subtitle: '3-life fortress breakers',
          params: { colossi: true },
        },
      ],
      'Tower Defense Ready',
      'دفاع الأبراج جاهز'
    ),
    run(project, _current2D, overrides) {
      const playerArmyId = pickArmyParam(overrides?.playerArmy, 'roman-empire');
      const enemyArmyId = pickArmyParam(overrides?.enemyArmy, 'star-trek');
      const game = generateFullStrategyGame({
        title: 'Iron Rampart Tower Defense',
        genre: 'tower_defense',
        playerArmyId,
        enemyArmyId,
        pace: 'epic_slow',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Generated Tower Defense campaign "${game.title}" with sealed turret pads and siege colossi.`,
      };
    },
  },
  {
    id: 'wf-strategy-clan-raid',
    category: 'strategy',
    targetDimension: 'strategy',
    title: 'Clan Village Raid + Siege Titans',
    titleAr: 'غارات العشائر + عمالقة الحصار',
    subtitle: 'Village builder & raid defense with ambush titans and sealed deployment columns.',
    subtitleAr: 'بناء قرية ودفاع غارات مع عمالقة الكمائن وأعمدة نشر محظورة تتغيّر أثناء القتال.',
    outputsLabel: 'Clan Raid · 10 Village Levels',
    actionLabel: 'Generate Clan Raid',
    actionLabelAr: 'توليد غارات العشائر',
    ...buildStrategyDag(
      'wf-strat-clan',
      'Village Citadel',
      'قلعة القرية',
      [
        {
          title: 'Walls & Defenses',
          titleAr: 'الأسوار والمدافع والأبراج',
          kind: 'level',
          subtitle: 'Town Hall + cannons + gold',
          params: { playerArmy: 'dc-justice', enemyArmy: 'avengers-vanguard' },
        },
        {
          title: 'Ambush Siege Titans',
          titleAr: 'عمالقة الكمائن الضخمة',
          kind: 'character',
          subtitle: 'Breach waves hit structures',
          params: { colossi: true },
        },
        {
          title: 'Sealed Raid Columns',
          titleAr: 'الأعمدة المحظورة للغارة',
          kind: 'logic',
          subtitle: 'Cols 5–7 open via KOs',
          params: { lockedZones: true },
        },
      ],
      'Clan Raid Campaign',
      'حملة غارات العشائر'
    ),
    run(project, _current2D, overrides) {
      const playerArmyId = pickArmyParam(overrides?.playerArmy, 'dc-justice');
      const enemyArmyId = pickArmyParam(overrides?.enemyArmy, 'avengers-vanguard');
      const game = generateFullStrategyGame({
        title: 'Warlord Clan Fortress Raid',
        genre: 'clan_raid',
        playerArmyId,
        enemyArmyId,
        pace: 'epic_slow',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Generated Clan Raid game "${game.title}" with ambush titans and sealed deployment columns.`,
      };
    },
  },
  {
    id: 'wf-strategy-grid-tactics',
    category: 'strategy',
    targetDimension: 'strategy',
    title: 'Grid Tactics Squad Campaign',
    titleAr: 'حملة التكتيك على الرقعة',
    subtitle: 'Creates a turn-based tactical grid campaign with terrain cover and unit upgrades.',
    subtitleAr: 'ينشئ حملة تكتيك بالأدوار مع غطاء تضاريس وترقيات للوحدات والأسلحة.',
    outputsLabel: 'Grid Tactics · 10 Tactical Maps',
    actionLabel: 'Generate Grid Tactics',
    actionLabelAr: 'توليد تكتيك الرقعة',
    ...buildStrategyDag(
      'wf-strat-grid',
      'Tactical Grid',
      'رقعة التكتيك',
      [
        {
          title: 'Squad Archetypes',
          titleAr: 'تشكيلة الفرق والمقاتلين',
          kind: 'character',
          subtitle: 'Vanguard, Archer, Heavy',
          params: { playerArmy: 'crusader-knights', enemyArmy: 'orc-warband' },
        },
        {
          title: 'Cover & Elevation',
          titleAr: 'التضاريس والعوائق التكتيكية',
          kind: 'level',
          subtitle: 'Boulders, ridges & flanks',
          params: { terrain: 'crater_hills' },
        },
        {
          title: 'Counter Triangle AI',
          titleAr: 'ذكاء المضادات التكتيكية',
          kind: 'logic',
          subtitle: 'Smart enemy positioning',
          params: { smartAi: true },
        },
      ],
      'Grid Tactics Ready',
      'لعبة التكتيك جاهزة'
    ),
    run(project, _current2D, overrides) {
      const playerArmyId = pickArmyParam(overrides?.playerArmy, 'crusader-knights');
      const enemyArmyId = pickArmyParam(overrides?.enemyArmy, 'orc-warband');
      const game = generateFullStrategyGame({
        title: 'Crownbreaker Grid Tactics',
        genre: 'grid_tactics',
        playerArmyId,
        enemyArmyId,
        pace: 'balanced',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Generated Grid Tactics campaign "${game.title}" with 10 tactical boards and adaptive AI.`,
      };
    },
  },
  {
    id: 'wf-strategy-empire-builder',
    category: 'strategy',
    targetDimension: 'strategy',
    title: 'Empire Builder & Kingdom Siege',
    titleAr: 'بناء الإمبراطورية وحصار الممالك',
    subtitle: 'Combines kingdom economy, fortress upgrades & surprise monster crisis waves.',
    subtitleAr: 'يدمج اقتصاد المملكة، ترقيات القلاع، وموجات أزمات الوحوش العملاقة.',
    outputsLabel: 'Empire Builder · 10 Dynasty Eras',
    actionLabel: 'Generate Empire Game',
    actionLabelAr: 'توليد لعبة مملكة',
    ...buildStrategyDag(
      'wf-strat-empire',
      'Kingdom Seed',
      'بذرة المملكة',
      [
        {
          title: 'Economy & Garrisons',
          titleAr: 'الاقتصاد والثكنات',
          kind: 'level',
          subtitle: 'Gold, wood, food & walls',
          params: { playerArmy: 'egyptian-pharaohs', enemyArmy: 'viking-raiders' },
        },
        {
          title: 'Dynamic Siege Crises',
          titleAr: 'أزمات الحصار المتغيّرة',
          kind: 'logic',
          subtitle: 'Monster raids & decrees',
          params: { colossi: true, lockedZones: true },
        },
        {
          title: 'Dynasty Upgrade Tree',
          titleAr: 'ترقية الجيش والأسلحة والوحوش',
          kind: 'material',
          subtitle: 'Weapons, troops & beasts',
          params: { upgrades: true },
        },
      ],
      'Empire Builder Ready',
      'لعبة المملكة جاهزة'
    ),
    run(project, _current2D, overrides) {
      const playerArmyId = pickArmyParam(overrides?.playerArmy, 'egyptian-pharaohs');
      const enemyArmyId = pickArmyParam(overrides?.enemyArmy, 'viking-raiders');
      const game = generateFullStrategyGame({
        title: 'Sovereign Dynasty Siege',
        genre: 'empire_builder',
        playerArmyId,
        enemyArmyId,
        pace: 'epic_slow',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Generated Empire Builder "${game.title}" with 10 eras, crises, and army upgrades.`,
      };
    },
  },
  {
    id: 'wf-strategy-50-armies',
    category: 'strategy',
    targetDimension: 'strategy',
    title: '50-Army Matchup Duel Forge',
    titleAr: 'توليد مواجهة عشوائية من 50 جيشاً',
    subtitle: 'Pairs two rival civilizations with unique atmosphere, costumes, monsters & weapons.',
    subtitleAr: 'يختار جيشين متنافسين بأجواء، أزياء، وحوش وأسلحة مختلفة تماماً.',
    outputsLabel: 'Random Rival Matchup · 10 Levels',
    actionLabel: 'Forge Random Duel',
    actionLabelAr: 'توليد مواجهة جديدة',
    ...buildStrategyDag(
      'wf-strat-50',
      '50-Army Vault',
      'مكتبة الـ 50 جيشاً',
      [
        {
          title: 'Random Rival Picker',
          titleAr: 'اختيار الخصمين المتنافسين',
          kind: 'character',
          subtitle: 'Sci-fi, Fantasy, History',
          params: { randomize: true },
        },
        {
          title: 'Atmosphere & Palette Sync',
          titleAr: 'تخصيص الأجواء والبيئة',
          kind: 'light',
          subtitle: 'Sky, terrain, castles & helm',
          params: { themeSync: true },
        },
        {
          title: 'Weapon & Beast Roster',
          titleAr: 'الأسلحة والوحوش الخاصة',
          kind: 'prop',
          subtitle: '3 weapons + 3 titans per army',
          params: { colossi: true },
        },
      ],
      'Rival Duel Ready',
      'المواجهة جاهزة للعب'
    ),
    run(project) {
      const a = ARMIES_CATALOG[Math.floor(Math.random() * ARMIES_CATALOG.length)];
      let b = ARMIES_CATALOG[Math.floor(Math.random() * ARMIES_CATALOG.length)];
      if (b.id === a.id) b = ARMIES_CATALOG[(ARMIES_CATALOG.indexOf(a) + 7) % ARMIES_CATALOG.length];
      const genres: StrategyGenre[] = ['siege_command', 'tower_defense', 'clan_raid', 'empire_builder', 'grid_tactics'];
      const genre = genres[Math.floor(Math.random() * genres.length)];
      const game = generateFullStrategyGame({
        title: `${a.name} vs ${b.name}`,
        genre,
        playerArmyId: a.id,
        enemyArmyId: b.id,
        pace: 'epic_slow',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId: a.id, enemyArmyId: b.id, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Forged rival clash: ${a.name} vs ${b.name} (${genre.replace('_', ' ')}).`,
      };
    },
  },
  {
    id: 'wf-strategy-cinematic-audio',
    category: 'strategy',
    targetDimension: 'strategy',
    title: 'Cinematic Scenario + War SFX Pack',
    titleAr: 'حزمة السيناريو السينمائي وأصوات المعركة',
    subtitle: 'Wraps a fresh strategy campaign with 3-act movie intro, explosions, horns & monster roars.',
    subtitleAr: 'يضيف سيناريو من 3 فصول كالفيلم مع أصوات الانفجارات، الأسلحة، الوحوش والحماس.',
    outputsLabel: '3-Act Scenario + Web Audio SFX',
    actionLabel: 'Build Cinematic War',
    actionLabelAr: 'بناء حرب سينمائية',
    ...buildStrategyDag(
      'wf-strat-cine',
      'Story Hook',
      'فكرة القصة',
      [
        {
          title: '3-Act Movie Script',
          titleAr: 'سيناريو سينمائي من 3 فصول',
          kind: 'logic',
          subtitle: 'Clear objective & faction arc',
          params: { cinematic: true },
        },
        {
          title: 'Painterly Atmosphere',
          titleAr: 'جرافيك وإضاءة سينمائية',
          kind: 'light',
          subtitle: 'Matte backdrop + blue/red clarity',
          params: { clarityIsolate: true },
        },
        {
          title: 'Procedural War Audio',
          titleAr: 'أصوات انفجارات ووحوش وحماس',
          kind: 'audio',
          subtitle: 'Swords, lasers, roars & drums',
          params: { sfx: true },
        },
      ],
      'Cinematic Strategy Ready',
      'الحرب السينمائية جاهزة'
    ),
    run(project, _current2D, overrides) {
      const playerArmyId = pickArmyParam(overrides?.playerArmy, 'star-wars');
      const enemyArmyId = pickArmyParam(overrides?.enemyArmy, 'klingon-empire');
      const game = generateFullStrategyGame({
        title: 'Chronicles of the Twin Castles',
        genre: 'siege_command',
        playerArmyId,
        enemyArmyId,
        pace: 'epic_slow',
        enableColossi: true,
        enableLockedZones: true,
        enableCinematicScenario: true,
      });
      saveGeneratedStrategyGame(game, { playerArmyId, enemyArmyId, autoPlay: true });
      return {
        project,
        navigateTo: 'strategy',
        strategyGame: game,
        summary: `Created cinematic strategy campaign "${game.title}" with 3-act story intro and full Web Audio SFX.`,
      };
    },
  },
];
