import { makeUid } from './forgePresets';
import { CUPHEAD_CAMPAIGNS_CATALOG, getWorldBiomeProfile } from './cupheadCatalog';
import {
  DEFAULT_2D_NODES,
  DEFAULT_CLIPS,
  DEFAULT_HERO_INSPECTOR,
  INITIAL_PLATFORMER_2D_STATE,
} from './platformer2dDefaults';
import {
  Difficulty2D,
  EnemyStyle2D,
  GameLevel2D,
  GameMode2D,
  HeroStyle2D,
  Platformer2DState,
  Scene2DNode,
  Tool2D,
  WorldStyle2D,
} from '../types/platformer2d';
import { buildTenLevel2DRoster } from './levelProgression';
import { WorkflowEdgeSpec, WorkflowNodeKind, WorkflowNodeSpec, WorkflowTemplate } from '../types/workflow';

export const STORAGE_KEY_2D = 'forgeview-2d-platformer-v3';
export const PLAY_2D_ON_OPEN_KEY = 'forgeview-2d-autoplay-on-open';

export function clone2DState(src: Platformer2DState): Platformer2DState {
  return JSON.parse(JSON.stringify(src)) as Platformer2DState;
}

export function loadSaved2DState(): Platformer2DState {
  if (typeof window === 'undefined') return clone2DState(INITIAL_PLATFORMER_2D_STATE);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_2D);
    if (raw) {
      const parsed = JSON.parse(raw) as Platformer2DState;
      if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0 && parsed.hero && parsed.clips) {
        return {
          ...clone2DState(INITIAL_PLATFORMER_2D_STATE),
          ...parsed,
          hero: { ...INITIAL_PLATFORMER_2D_STATE.hero, ...parsed.hero },
        };
      }
    }
  } catch {
    // Ignore malformed 2D state
  }
  return clone2DState(INITIAL_PLATFORMER_2D_STATE);
}

export function save2DState(next: Platformer2DState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_2D, JSON.stringify(next));
  } catch {
    // Ignore storage quota issues
  }
}

interface Dag2DStep {
  title: string;
  titleAr: string;
  kind: WorkflowNodeKind;
  subtitle: string;
  params: Record<string, string | number | boolean>;
}

function build2DDag(
  wfId: string,
  inputTitle: string,
  inputTitleAr: string,
  steps: [Dag2DStep, Dag2DStep, Dag2DStep],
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
        subtitle: '2D Studio Scene Context',
        params: { sync2DStudio: true },
        x: 36,
        y: 132,
      },
      { ...a, id: aid, x: 270, y: 46 },
      { ...b, id: bid, x: 270, y: 216 },
      { ...c, id: cid, x: 520, y: 132 },
      {
        id: outId,
        title: outputTitle,
        titleAr: outputTitleAr,
        kind: 'output',
        subtitle: 'Commit 2D World + Preview',
        params: { autoPreview: true },
        x: 760,
        y: 132,
      },
    ],
    edges: [
      { id: `${wfId}-e1`, from: inId, to: aid, label: 'Generate' },
      { id: `${wfId}-e2`, from: inId, to: bid, label: 'Configure' },
      { id: `${wfId}-e3`, from: aid, to: cid, label: 'Merge' },
      { id: `${wfId}-e4`, from: bid, to: cid, label: 'Bind' },
      { id: `${wfId}-e5`, from: cid, to: outId, label: 'Launch 2D' },
    ],
  };
}

function makeBaseHeroAndCamera(overrides?: {
  heroColor?: string;
  heroSpeed?: number;
  jumpForce?: number;
  gravityScale?: number;
  health?: number;
  damageAmount?: number;
}): { nodes: Scene2DNode[]; hero: Platformer2DState['hero'] } {
  const heroNodes = clone2DState(INITIAL_PLATFORMER_2D_STATE).nodes.filter(
    (n) =>
      n.id === 'hero' ||
      n.parentId === 'hero' ||
      n.id === 'main-camera' ||
      n.id === 'music' ||
      n.id === 'ui-root' ||
      n.id === 'ui-health' ||
      n.id === 'kill-trigger' ||
      n.id === 'spawners' ||
      n.id === 'pickup-manager'
  );
  if (overrides?.heroColor) {
    heroNodes.forEach((n) => {
      if (n.id === 'hero' || n.partType === 'body') n.color = overrides.heroColor;
    });
  }
  const hero = {
    ...DEFAULT_HERO_INSPECTOR,
    maxSpeed: overrides?.heroSpeed ?? DEFAULT_HERO_INSPECTOR.maxSpeed,
    jumpForce: overrides?.jumpForce ?? DEFAULT_HERO_INSPECTOR.jumpForce,
    gravityScale: overrides?.gravityScale ?? DEFAULT_HERO_INSPECTOR.gravityScale,
    health: overrides?.health ?? DEFAULT_HERO_INSPECTOR.health,
    damageAmount: overrides?.damageAmount ?? DEFAULT_HERO_INSPECTOR.damageAmount,
  };
  return { nodes: heroNodes, hero };
}

function makePlatform(
  id: string,
  name: string,
  kind: 'bridge' | 'platform' | 'tower' | 'ufo_platform',
  x: number,
  y: number,
  color: string,
  scaleX = 1,
  scaleY = 1,
  physicsMaterial = 'None (Physics Material 2D)'
): Scene2DNode {
  return {
    id,
    name,
    parentId: 'foregrounds',
    kind,
    visible: true,
    isStatic: kind !== 'ufo_platform',
    tag: kind === 'tower' ? 'Untagged' : 'ground',
    layer: kind === 'tower' ? 'Default' : 'Ground',
    color,
    spriteName:
      kind === 'bridge'
        ? 'env_PlatformBridge'
        : kind === 'platform'
          ? 'env_PlatformTop'
          : kind === 'tower'
            ? 'env_TowerFull'
            : 'env_PlatformUfo',
    materialName: 'Sprites-Default',
    sortingLayer: kind === 'tower' ? 'Midground' : 'Foreground',
    orderInLayer: kind === 'tower' ? 0 : 2,
    polygonCollider: kind !== 'tower',
    polygonIsTrigger: false,
    physicsMaterial,
    position: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: scaleX, y: scaleY, z: 1 },
  };
}

function makeEnemy(id: string, name: string, x: number, y: number, color: string, scale = 0.72): Scene2DNode {
  return {
    id,
    name,
    parentId: 'spawners',
    kind: 'enemy',
    visible: true,
    tag: 'Enemy',
    layer: 'Enemies',
    color,
    spriteName: 'char_enemy_alienShip',
    hasRigidbody2D: true,
    hasCircleCollider2D: true,
    position: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: scale, y: scale, z: 1 },
  };
}

function makeCollectible(id: string, name: string, x: number, y: number, color = '#FACC15'): Scene2DNode {
  return {
    id,
    name,
    parentId: 'pickup-manager',
    kind: 'collectible',
    visible: true,
    tag: 'Pickup',
    layer: 'Default',
    color,
    spriteName: 'prop_pickup_gem',
    sortingLayer: 'Foreground',
    orderInLayer: 3,
    position: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function makePortal(id: string, name: string, x: number, y: number, color = '#38BDF8'): Scene2DNode {
  return {
    id,
    name,
    parentId: 'foregrounds',
    kind: 'portal',
    visible: true,
    tag: 'Finish',
    layer: 'Foreground',
    color,
    spriteName: 'fx_exit_portal',
    sortingLayer: 'Foreground',
    orderInLayer: 3,
    position: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function makeHazardNode(
  id: string,
  name: string,
  kind: 'spikes' | 'saw' | 'crate',
  x: number,
  y: number,
  color = '#94A3B8'
): Scene2DNode {
  return {
    id,
    name,
    parentId: 'foregrounds',
    kind,
    visible: true,
    tag: kind === 'crate' ? 'Destructible' : 'Hazard',
    layer: 'Foreground',
    color,
    spriteName: `hz_${kind}`,
    sortingLayer: 'Foreground',
    orderInLayer: 2,
    position: { x, y, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function numParam(p: Record<string, string | number | boolean> | undefined, key: string, fallback: number): number {
  const v = p?.[key];
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function strParam(p: Record<string, string | number | boolean> | undefined, key: string, fallback: string): string {
  const v = p?.[key];
  return typeof v === 'string' && v.trim() ? v : fallback;
}

function boolParam(p: Record<string, string | number | boolean> | undefined, key: string, fallback: boolean): boolean {
  const v = p?.[key];
  return typeof v === 'boolean' ? v : fallback;
}

export const STUDIO_2D_WORKFLOWS: WorkflowTemplate[] = [
  {
    id: 'wf-2d-space-starfighter',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: Deep Space Starfighter (Zero-G Shooter)',
    titleAr: 'لعبة 2D كاملة: مقاتلة الفضاء العميق (طيران حر بدون جاذبية)',
    subtitle: 'Builds a cosmic nebula asteroid arena with a zero-gravity flyable Starfighter, twin laser fire, 5 meteor turrets, and star crystals.',
    subtitleAr: 'يولد لعبة فضاء 2D كاملة بسديم كوني ومركبة فضائية تطير في كل الاتجاهات مع بلورات نجمية وأبراج نيازك.',
    outputsLabel: 'Space 2D · Zero-G Flight',
    actionLabel: 'Generate Space 2D Game',
    actionLabelAr: 'توليد لعبة الفضاء 2D',
    ...build2DDag(
      'wf-2d-space-starfighter',
      'Space Nebula Generator',
      'مولد السديم الفضائي',
      [
        {
          title: 'Deep Space Nebula & Docking Pads',
          titleAr: 'سديم الفضاء ومحطات الهبوط',
          kind: 'level',
          subtitle: 'Zero-G Space Sector + Ringed Planet',
          params: { worldStyle: 'space_nebula', crystals: 5 },
        },
        {
          title: 'Starfighter Zero-G Flight Rig',
          titleAr: 'مركبة Starfighter بطيران حر',
          kind: 'physics',
          subtitle: 'W/A/S/D 4-Way Flight · GravityScale=0',
          params: { heroStyle: 'space_ship', maxSpeed: 12, gravityScale: 0 },
        },
        {
          title: 'Meteor Turret Squadron',
          titleAr: 'سرب أبراج النيازك والبلورات',
          kind: 'character',
          subtitle: 'Adjustable Enemy Wave + Laser Fire',
          params: { enemyStyle: 'meteor_turret', enemies: 5 },
        },
      ],
      'Launch Space Shooter 2D',
      'تشغيل لعبة الفضاء 2D'
    ),
    run: (project, _cur, p) => {
      const enemyCount = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 5))));
      const crystalCount = Math.max(1, Math.min(8, Math.round(numParam(p, 'crystals', 5))));
      const maxSpeed = Math.max(4, Math.min(18, numParam(p, 'maxSpeed', 12)));
      const gravityScale = numParam(p, 'gravityScale', 0);

      const { nodes: core, hero } = makeBaseHeroAndCamera({
        heroColor: '#38BDF8',
        heroSpeed: maxSpeed,
        jumpForce: 900,
        gravityScale,
        health: 120,
        damageAmount: 25,
      });
      const fgGroup: Scene2DNode = {
        id: 'foregrounds',
        name: 'foregrounds',
        parentId: null,
        kind: 'group',
        visible: true,
        position: { x: 0, y: 0, z: 1 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      };
      const envNodes: Scene2DNode[] = [
        fgGroup,
        makePlatform('sp-dock-left', 'OrbitalDock_Alpha', 'platform', -235, 92, '#0EA5E9', 0.85, 1),
        makePlatform('sp-dock-mid', 'AsteroidRelay_Core', 'platform', 10, -48, '#6366F1', 0.7, 1, 'Bouncy2D'),
        makePlatform('sp-dock-right', 'OrbitalDock_Beta', 'platform', 235, 76, '#0EA5E9', 0.85, 1),
        makePortal('sp-warp-gate', 'WarpExitGate', 285, -96, '#22D3EE'),
      ];
      const crystalCoords: [number, number][] = [
        [-140, -78], [-45, -112], [65, 22], [160, -86], [235, 32], [-210, 42], [120, 96], [0, 82],
      ];
      const crystals = crystalCoords.slice(0, crystalCount).map(([cx, cy], idx) =>
        makeCollectible(`gem-sp-${idx}`, `StarCrystal_${idx + 1}`, cx, cy, '#38BDF8')
      );
      const enemyCoords: [number, number, string][] = [
        [95, -96, '#F43F5E'],
        [205, -26, '#FB923C'],
        [155, 62, '#A855F7'],
        [-30, 38, '#FACC15'],
        [255, -112, '#EC4899'],
        [-95, -120, '#38BDF8'],
        [45, -135, '#84CC16'],
        [275, 22, '#F43F5E'],
      ];
      const enemies = enemyCoords.slice(0, enemyCount).map(([ex, ey, col], idx) =>
        makeEnemy(`enemy-sp-${idx}`, `MeteorTurret_${idx + 1}`, ex, ey, col, 0.78)
      );

      const next2D: Platformer2DState = {
        nodes: [...envNodes, ...crystals, ...enemies, ...core],
        hero,
        clips: JSON.parse(JSON.stringify(DEFAULT_CLIPS)),
        samples: 60,
        sceneTitle: 'Deep Space Starfighter 2D',
        backdropTheme: 'neon_night',
        worldStyle: 'space_nebula',
        heroStyle: 'space_ship',
        enemyStyle: 'meteor_turret',
        gameMode: 'space_shooter',
        cameraFollowSpeed: 9,
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated Space 2D Shooter: Zero-G Starfighter, ${enemyCount} Meteor Turrets & ${crystalCount} Star Crystals.`,
      };
    },
  },
  {
    id: 'wf-2d-neon-cyber-game',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: Cyber Metropolis Neon Runner',
    titleAr: 'لعبة 2D كاملة: عداء النيون في المدينة السيبرانية',
    subtitle: 'Generates a cyberpunk skyscraper skyline with Cyber Ninja Runner, holographic rooftops, cyber drones, and neon data-gems.',
    subtitleAr: 'يولد مدينة ناطحات سحاب سيبرانية 2D مع شخصية نينجا النيون وطائرات الدرون الأمنية وجواهر البيانات.',
    outputsLabel: 'Cyber 2D · Neon Rooftops',
    actionLabel: 'Generate Cyber 2D Game',
    actionLabelAr: 'توليد لعبة النيون 2D',
    ...build2DDag(
      'wf-2d-neon-cyber-game',
      'Cyber City Blueprint',
      'مخطط المدينة السيبرانية',
      [
        {
          title: 'Cyber Skyscrapers & Neon Balconies',
          titleAr: 'ناطحات السحاب والشرفات المضيئة',
          kind: 'level',
          subtitle: '4 Stepped Cyber Ledges + Grid Floor',
          params: { worldStyle: 'cyber_metropolis', gems: 4 },
        },
        {
          title: 'Cyber Ninja + Plasma Blaster',
          titleAr: 'نينجا النيون ومدفع البلازما',
          kind: 'physics',
          subtitle: 'maxSpeed=11 · jumpForce=1160',
          params: { heroStyle: 'cyber_runner', maxSpeed: 11, jumpForce: 1160 },
        },
        {
          title: 'Security Cyber Drones Squad',
          titleAr: 'أسطول طائرات الدرون الأمنية',
          kind: 'character',
          subtitle: 'Diamond Drone Interceptors',
          params: { enemyStyle: 'cyber_drone', enemies: 4 },
        },
      ],
      'Play Cyber Neon 2D',
      'تشغيل لعبة النيون 2D'
    ),
    run: (project, _cur, p) => {
      const enemyCount = Math.max(1, Math.min(7, Math.round(numParam(p, 'enemies', 4))));
      const gemCount = Math.max(1, Math.min(7, Math.round(numParam(p, 'gems', 4))));
      const maxSpeed = Math.max(5, Math.min(16, numParam(p, 'maxSpeed', 11)));
      const jumpForce = Math.max(700, Math.min(1500, numParam(p, 'jumpForce', 1160)));

      const { nodes: core, hero } = makeBaseHeroAndCamera({
        heroColor: '#1E293B',
        heroSpeed: maxSpeed,
        jumpForce,
        gravityScale: 1.08,
        damageAmount: 20,
      });
      const fgGroup: Scene2DNode = {
        id: 'foregrounds',
        name: 'foregrounds',
        parentId: null,
        kind: 'group',
        visible: true,
        position: { x: 0, y: 0, z: 1 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      };
      const envNodes: Scene2DNode[] = [
        fgGroup,
        makePlatform('cy-bridge-l', 'NeonSkywalk_West', 'bridge', -230, 38, '#22D3EE', 1, 1),
        makePlatform('cy-pad-mid', 'BouncePad_Core', 'platform', -25, 18, '#A855F7', 0.85, 1, 'Bouncy2D'),
        makePlatform('cy-bridge-r', 'NeonSkywalk_East', 'bridge', 225, 38, '#EC4899', 1, 1),
        makePlatform('cy-high-l', 'HoloRooftop_Left', 'platform', -135, -72, '#38BDF8', 0.85, 1),
        makePlatform('cy-high-r', 'HoloRooftop_Right', 'platform', 145, -76, '#F472B6', 0.9, 1),
        makePortal('cy-portal', 'HoloUploadGate', 268, -4, '#22D3EE'),
      ];
      const gemCoords: [number, number][] = [
        [-135, -106], [-25, -16], [145, -110], [225, 4], [-230, 4], [60, -40],
      ];
      const gems = gemCoords.slice(0, gemCount).map(([gx, gy], idx) =>
        makeCollectible(`gem-cy-${idx}`, `CyberDataShard_${idx + 1}`, gx, gy, '#22D3EE')
      );
      const droneCoords: [number, number, string][] = [
        [-70, -105, '#F43F5E'],
        [85, -108, '#A855F7'],
        [185, -20, '#22D3EE'],
        [240, 88, '#FACC15'],
        [0, 72, '#EC4899'],
        [-165, -22, '#38BDF8'],
        [120, 40, '#F43F5E'],
      ];
      const enemies = droneCoords.slice(0, enemyCount).map(([ex, ey, col], idx) =>
        makeEnemy(`enemy-cy-${idx}`, `CyberDrone_${idx + 1}`, ex, ey, col, 0.74)
      );

      const next2D: Platformer2DState = {
        nodes: [...envNodes, ...gems, ...enemies, ...core],
        hero,
        clips: JSON.parse(JSON.stringify(DEFAULT_CLIPS)),
        samples: 60,
        sceneTitle: 'Cyber Metropolis Neon Runner 2D',
        backdropTheme: 'neon_night',
        worldStyle: 'cyber_metropolis',
        heroStyle: 'cyber_runner',
        enemyStyle: 'cyber_drone',
        gameMode: 'shooter',
        cameraFollowSpeed: 9.5,
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated Cyber Metropolis 2D: Cyber Ninja Hero, ${enemyCount} Cyber Drones & ${gemCount} Data Shards.`,
      };
    },
  },
  {
    id: 'wf-2d-dungeon-knight',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: Ancient Lava Dungeon (Knight & Gargoyles)',
    titleAr: 'لعبة 2D كاملة: دهليز الحمم البركانية (الفارس والوحوش المجنحة)',
    subtitle: 'Generates a subterranean lava cavern with Armored Golden Knight, stone temple bridges, fire-gargoyle squad, golden relics, and portal.',
    subtitleAr: 'يولد كهف حمم قديم 2D مع الفارس الذهبي وجسور المعبد وكنوز الذهب وحراس الخفافيش المجنحة وبوابة الخروج.',
    outputsLabel: 'Dungeon 2D · Knight + Relics',
    actionLabel: 'Generate Dungeon 2D Game',
    actionLabelAr: 'توليد لعبة الدهليز 2D',
    ...build2DDag(
      'wf-2d-dungeon-knight',
      'Lava Cavern Generator',
      'مولد كهف الحمم',
      [
        {
          title: 'Stone Bridges & Molten Lava Floor',
          titleAr: 'جسور المعبد والحمم المنصهرة',
          kind: 'level',
          subtitle: 'Subterranean Pillars + Lava Hazard',
          params: { worldStyle: 'ancient_dungeon', relics: 5 },
        },
        {
          title: 'Armored Golden Knight + Flame Staff',
          titleAr: 'الفارس الذهبي وعصا اللهب',
          kind: 'character',
          subtitle: '150 HP · 30 Fireball DMG',
          params: { heroStyle: 'knight_hero', health: 150, jumpForce: 1080 },
        },
        {
          title: 'Winged Gargoyles & Exit Portal',
          titleAr: 'الوحوش المجنحة وبوابة الخروج',
          kind: 'logic',
          subtitle: 'Bat Swarm + Dungeon Relic Goal',
          params: { enemyStyle: 'gargoyle_bat', enemies: 4 },
        },
      ],
      'Play Lava Dungeon 2D',
      'تشغيل لعبة الدهليز 2D'
    ),
    run: (project, _cur, p) => {
      const enemyCount = Math.max(1, Math.min(7, Math.round(numParam(p, 'enemies', 4))));
      const relicCount = Math.max(1, Math.min(7, Math.round(numParam(p, 'relics', 5))));
      const health = Math.max(80, Math.min(300, Math.round(numParam(p, 'health', 150))));
      const jumpForce = Math.max(700, Math.min(1500, numParam(p, 'jumpForce', 1080)));

      const { nodes: core, hero } = makeBaseHeroAndCamera({
        heroColor: '#F59E0B',
        heroSpeed: 9,
        jumpForce,
        gravityScale: 1.0,
        health,
        damageAmount: 30,
      });
      const fgGroup: Scene2DNode = {
        id: 'foregrounds',
        name: 'foregrounds',
        parentId: null,
        kind: 'group',
        visible: true,
        position: { x: 0, y: 0, z: 1 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      };
      const envNodes: Scene2DNode[] = [
        fgGroup,
        makePlatform('dg-stone-l', 'CryptBridge_West', 'bridge', -230, 56, '#78716C', 1, 1),
        makePlatform('dg-stone-mid', 'AltarLedge_Center', 'platform', -10, -8, '#B45309', 0.9, 1, 'Bouncy2D'),
        makePlatform('dg-stone-high', 'ObsidianBalcony', 'platform', 145, -72, '#991B1B', 0.85, 1),
        makePlatform('dg-stone-r', 'CryptBridge_East', 'bridge', 235, 52, '#78716C', 1, 1),
        makePortal('dg-exit-portal', 'SanctumExitPortal', 278, 12, '#F97316'),
      ];
      const relicCoords: [number, number][] = [
        [-175, 22], [-10, -42], [145, -106], [220, 18], [55, 62], [-95, -56],
      ];
      const relics = relicCoords.slice(0, relicCount).map(([rx, ry], idx) =>
        makeCollectible(`gem-dg-${idx}`, `GoldRelic_${idx + 1}`, rx, ry, '#FACC15')
      );
      const batCoords: [number, number, string][] = [
        [-65, -75, '#DC2626'],
        [75, -92, '#EA580C'],
        [195, -24, '#B91C1C'],
        [240, 88, '#F59E0B'],
        [-120, 20, '#DC2626'],
        [25, 58, '#F97316'],
      ];
      const enemies = batCoords.slice(0, enemyCount).map(([ex, ey, col], idx) =>
        makeEnemy(`enemy-dg-${idx}`, `Gargoyle_${idx + 1}`, ex, ey, col, 0.8)
      );

      const next2D: Platformer2DState = {
        nodes: [...envNodes, ...relics, ...enemies, ...core],
        hero,
        clips: JSON.parse(JSON.stringify(DEFAULT_CLIPS)),
        samples: 60,
        sceneTitle: 'Ancient Lava Dungeon 2D',
        backdropTheme: 'sunset_rooftop',
        worldStyle: 'ancient_dungeon',
        heroStyle: 'knight_hero',
        enemyStyle: 'gargoyle_bat',
        gameMode: 'dungeon_crawler',
        cameraFollowSpeed: 8,
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated Ancient Lava Dungeon 2D: Knight Hero, ${relicCount} Gold Relics & ${enemyCount} Gargoyles.`,
      };
    },
  },
  {
    id: 'wf-2d-sky-fortress-parkour',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: Sky Citadel Parkour Climb (Bouncy Islands)',
    titleAr: 'لعبة 2D كاملة: تسلق قلعة السماء (جزر طافية ومنصات نطاطة)',
    subtitle: 'Generates a vertical cloud-citadel climb with floating marble ledges, Bouncy2D launch pads, sky gems, and a summit portal.',
    subtitleAr: 'يولد مسار تسلق سماوي 2D بجزر عائمة ومنصات قفز نطاطة وجواهر وبوابة فوز في القمة.',
    outputsLabel: 'Parkour 2D · Summit Portal',
    actionLabel: 'Generate Sky Parkour 2D',
    actionLabelAr: 'توليد باركور السماء 2D',
    ...build2DDag(
      'wf-2d-sky-fortress-parkour',
      'Sky Citadel Blueprint',
      'مخطط قلعة السماء',
      [
        {
          title: 'Floating Island Parkour Steps',
          titleAr: 'منصات الجزر العائمة المتصاعدة',
          kind: 'level',
          subtitle: 'Bouncy2D Spring Platforms + Portal',
          params: { worldStyle: 'sky_citadel', steps: 6 },
        },
        {
          title: 'Low-Gravity Moon Jump Physics',
          titleAr: 'جاذبية قمرية للقفز العالي',
          kind: 'physics',
          subtitle: 'gravityScale=0.62 · jumpForce=1240',
          params: { gravityScale: 0.62, jumpForce: 1240 },
        },
        {
          title: 'Sky Sentries & Summit Portal',
          titleAr: 'حراس السماء وبوابة القمة',
          kind: 'logic',
          subtitle: 'Collectibles + Victory Gate',
          params: { enemies: 3, gems: 5 },
        },
      ],
      'Play Sky Parkour 2D',
      'تشغيل باركور السماء 2D'
    ),
    run: (project, _cur, p) => {
      const enemyCount = Math.max(1, Math.min(6, Math.round(numParam(p, 'enemies', 3))));
      const gemCount = Math.max(1, Math.min(6, Math.round(numParam(p, 'gems', 5))));
      const gravityScale = Math.max(0.25, Math.min(1.6, numParam(p, 'gravityScale', 0.62)));
      const jumpForce = Math.max(700, Math.min(1550, numParam(p, 'jumpForce', 1240)));

      const { nodes: core, hero } = makeBaseHeroAndCamera({
        heroColor: '#38BDF8',
        heroSpeed: 9.8,
        jumpForce,
        gravityScale,
      });
      const fgGroup: Scene2DNode = {
        id: 'foregrounds',
        name: 'foregrounds',
        parentId: null,
        kind: 'group',
        visible: true,
        position: { x: 0, y: 0, z: 1 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      };
      const envNodes: Scene2DNode[] = [
        fgGroup,
        makePlatform('sky-start', 'CitadelDock_Start', 'bridge', -245, 86, '#38BDF8', 0.95, 1),
        makePlatform('sky-step-1', 'BounceCloud_01', 'platform', -115, 22, '#60A5FA', 0.72, 1, 'Bouncy2D'),
        makePlatform('sky-step-2', 'BounceCloud_02', 'platform', 15, -36, '#34D399', 0.75, 1, 'Bouncy2D'),
        makePlatform('sky-step-3', 'SkyTerrace_03', 'platform', 155, -88, '#FACC15', 0.8, 1),
        makePlatform('sky-summit', 'SummitTemple_Goal', 'bridge', 255, -124, '#22C55E', 0.88, 1),
        makePortal('sky-summit-portal', 'SkyAscentPortal', 282, -160, '#A855F7'),
      ];
      const gemCoords: [number, number][] = [
        [-115, -12], [15, -70], [155, -122], [235, -158], [-190, 48], [85, -55],
      ];
      const gems = gemCoords.slice(0, gemCount).map(([gx, gy], idx) =>
        makeCollectible(`gem-sky-${idx}`, `SkyPrism_${idx + 1}`, gx, gy, '#38BDF8')
      );
      const sentries: [number, number, string][] = [
        [-40, -68, '#84CC16'],
        [95, -118, '#38BDF8'],
        [215, -62, '#F97316'],
        [-165, -20, '#A855F7'],
      ];
      const enemies = sentries.slice(0, enemyCount).map(([ex, ey, col], idx) =>
        makeEnemy(`enemy-sky-${idx}`, `SkySentry_${idx + 1}`, ex, ey, col, 0.7)
      );

      const next2D: Platformer2DState = {
        nodes: [...envNodes, ...gems, ...enemies, ...core],
        hero,
        clips: JSON.parse(JSON.stringify(DEFAULT_CLIPS)),
        samples: 60,
        sceneTitle: 'Sky Citadel Parkour 2D',
        backdropTheme: 'sky_fortress',
        worldStyle: 'sky_citadel',
        heroStyle: 'cyber_runner',
        enemyStyle: 'alien_pod',
        gameMode: 'parkour_climb',
        cameraFollowSpeed: 8.5,
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated Sky Citadel Parkour 2D: ${gemCount} Sky Prisms, Bouncy2D climb & Summit Exit Portal.`,
      };
    },
  },
  {
    id: 'wf-2d-london-complete',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: London Bazooka Hero (Classic Complete)',
    titleAr: 'لعبة 2D كاملة: بطل لندن والبازوكا (المشروع الكلاسيكي)',
    subtitle: 'Builds the classic London skyline arena with Bean Man Hero, UFO saucer platform, Victorian stone towers, bridges, and alien patrol.',
    subtitleAr: 'يولد لعبة منصات لندن الكلاسيكية كاملة بطبق UFO والجسور والأبراج وشخصية Bean Man.',
    outputsLabel: 'London 2D · Classic UFO',
    actionLabel: 'Generate London 2D Game',
    actionLabelAr: 'توليد لعبة لندن 2D',
    ...build2DDag(
      'wf-2d-london-complete',
      'London 2D Blueprint',
      'مخطط لعبة لندن 2D',
      [
        {
          title: 'London Skyline + UFO + Towers',
          titleAr: 'لندن وطبق UFO والأبراج والجسور',
          kind: 'level',
          subtitle: 'Classic PolygonCollider2D Arena',
          params: { worldStyle: 'london_city', showBothTowers: true },
        },
        {
          title: 'Bean Man + 4 Animation Clips',
          titleAr: 'شخصية البطل مع 4 حركات',
          kind: 'character',
          subtitle: 'Run/Idle/Jump/Shoot + Bazooka',
          params: { heroStyle: 'bean_man', maxSpeed: 8, jumpForce: 1000 },
        },
        {
          title: 'Alien Ship Patrol + Score HUD',
          titleAr: 'دورية الأعداء وعداد النقاط',
          kind: 'logic',
          subtitle: 'Enemy Spawners + Bombs',
          params: { enemies: 3, gems: 3 },
        },
      ],
      'Play London 2D Game',
      'تشغيل لعبة لندن 2D'
    ),
    run: (project, _cur, p) => {
      const showBothTowers = boolParam(p, 'showBothTowers', true);
      const maxSpeed = Math.max(4, Math.min(15, numParam(p, 'maxSpeed', 8)));
      const jumpForce = Math.max(600, Math.min(1400, numParam(p, 'jumpForce', 1000)));
      const nodes = JSON.parse(JSON.stringify(DEFAULT_2D_NODES)) as Scene2DNode[];
      nodes.forEach((n) => {
        if (n.id === 'env-tower-full-2') n.visible = showBothTowers;
      });
      const gemNodes = [
        makeCollectible('gem-lon-1', 'LondonCoin_Left', -220, -44, '#FACC15'),
        makeCollectible('gem-lon-2', 'LondonCoin_UFO', 0, -56, '#FACC15'),
        makeCollectible('gem-lon-3', 'LondonCoin_Right', 235, -44, '#FACC15'),
      ];
      const next2D: Platformer2DState = {
        nodes: [...nodes, ...gemNodes],
        hero: { ...DEFAULT_HERO_INSPECTOR, maxSpeed, jumpForce },
        clips: JSON.parse(JSON.stringify(DEFAULT_CLIPS)),
        samples: 60,
        sceneTitle: 'London Bazooka Hero 2D',
        backdropTheme: 'london_day',
        worldStyle: 'london_city',
        heroStyle: 'bean_man',
        enemyStyle: 'alien_pod',
        gameMode: 'platformer',
        cameraFollowSpeed: 6,
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: 'Generated classic playable 2D Game: "London Bazooka Hero" with coins & dual towers.',
      };
    },
  },
  {
    id: 'wf-2d-scene-platforms',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Scene Builder: Add Bridges, Collectibles & Portal',
    titleAr: 'بناء مشهد 2D: إضافة منصات وعملات وبوابة خروج',
    subtitle: 'Customizable 2D level builder! Edit platform count, gem count, bouncy physics, and world theme directly in Node Inspector.',
    subtitleAr: 'يضيف للمشهد 2D الحالي منصات جديدة وعملات ذهبية وبوابة نهاية وفق المعاملات التي تعدّلها في العقد.',
    outputsLabel: '+Platforms · +Coins · Portal',
    actionLabel: 'Build Custom 2D Scene',
    actionLabelAr: 'بناء مشهد 2D مخصص',
    ...build2DDag(
      'wf-2d-scene-platforms',
      'Active 2D Scene Graph',
      'مشهد 2D الحالي',
      [
        {
          title: 'Procedural Platforms & Ledges',
          titleAr: 'توليد المنصات والشرفات',
          kind: 'prop',
          subtitle: 'Adjustable Count + Bouncy2D',
          params: { extraPlatforms: 3, bouncy: true },
        },
        {
          title: 'World Style & Sky Atmosphere',
          titleAr: 'تحديد عالم وبيئة المشهد 2D',
          kind: 'level',
          subtitle: 'london_city / cyber_metropolis / space_nebula / ancient_dungeon / sky_citadel',
          params: { worldStyle: 'cyber_metropolis', addPortal: true },
        },
        {
          title: 'Collectible Coin/Gem Trail',
          titleAr: 'مسار الجواهر والعملات القابلة للجمع',
          kind: 'logic',
          subtitle: '+50 Score Each on Pickup',
          params: { coins: 4 },
        },
      ],
      'Commit Custom 2D Scene',
      'اعتماد مشهد 2D المخصص'
    ),
    run: (project, current2D, p) => {
      const base = clone2DState(current2D ?? loadSaved2DState());
      const extraPlatforms = Math.max(1, Math.min(6, Math.round(numParam(p, 'extraPlatforms', 3))));
      const coinsCount = Math.max(0, Math.min(8, Math.round(numParam(p, 'coins', 4))));
      const bouncy = boolParam(p, 'bouncy', true);
      const addPortal = boolParam(p, 'addPortal', true);
      const worldStyleRaw = strParam(p, 'worldStyle', base.worldStyle || 'cyber_metropolis') as WorldStyle2D;

      const clean = base.nodes.filter((n) => !n.id.startsWith('wf2d-custom-'));
      const physMat = bouncy ? 'Bouncy2D' : 'None (Physics Material 2D)';
      const platformPresets: [number, number, string][] = [
        [-165, -72, '#22D3EE'],
        [0, -108, '#A855F7'],
        [165, -72, '#22D3EE'],
        [-255, 58, '#38BDF8'],
        [255, 58, '#38BDF8'],
        [0, 32, '#34D399'],
      ];
      const addedPlatforms = platformPresets.slice(0, extraPlatforms).map(([px, py, col], i) =>
        makePlatform(`wf2d-custom-p-${i}`, `CustomLedge_${i + 1}`, 'platform', px, py, col, 0.85, 1, physMat)
      );
      const addedCoins = Array.from({ length: coinsCount }, (_, i) => {
        const cx = -180 + i * (360 / Math.max(1, coinsCount - 1 || 1));
        const cy = i % 2 === 0 ? -96 : -54;
        return makeCollectible(`wf2d-custom-c-${i}`, `CustomGem_${i + 1}`, Math.round(cx), cy, '#FACC15');
      });
      const portalList = addPortal ? [makePortal('wf2d-custom-portal', 'StageExitPortal', 278, -28, '#38BDF8')] : [];

      const themeMap: Record<WorldStyle2D, Platformer2DState['backdropTheme']> = {
        london_city: 'london_day',
        cyber_metropolis: 'neon_night',
        space_nebula: 'neon_night',
        ancient_dungeon: 'sunset_rooftop',
        sky_citadel: 'sky_fortress',
        ocean_abyss: 'sky_fortress',
        desert_pyramid: 'sunset_rooftop',
        volcano_mech: 'sunset_rooftop',
      };

      const next2D: Platformer2DState = {
        ...base,
        worldStyle: worldStyleRaw,
        backdropTheme: themeMap[worldStyleRaw] ?? base.backdropTheme,
        sceneTitle: `Custom ${worldStyleRaw.replace(/_/g, ' ')} Stage`,
        nodes: [...clean, ...addedPlatforms, ...addedCoins, ...portalList],
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated ${extraPlatforms} 2D platforms, ${coinsCount} collectibles${addPortal ? ' & exit portal' : ''} (${worldStyleRaw}).`,
      };
    },
  },
  {
    id: 'wf-2d-enemy-wave',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Enemy Spawner: Custom Wave & Archetype',
    titleAr: 'مولد موجات أعداء 2D: تحديد العدد والنوع والانتشار',
    subtitle: 'Spawns a customizable wave of 2D enemies (Cyber Drones, Meteor Turrets, Gargoyle Bats, or Alien Pods) across your stage.',
    subtitleAr: 'يولّد موجة أعداء قابلة للتخصيص بالكامل من حيث العدد والشكل (درون، نيازك، وحوش، فضائيين).',
    outputsLabel: 'Custom 2D Enemy Wave',
    actionLabel: 'Spawn Custom 2D Wave',
    actionLabelAr: 'توليد موجة أعداء 2D',
    ...build2DDag(
      'wf-2d-enemy-wave',
      '2D Spawner Bus',
      'ناقل التوليد 2D',
      [
        {
          title: 'Configure Wave Count & Enemy Type',
          titleAr: 'ضبط عدد ونوع الأعداء 2D',
          kind: 'character',
          subtitle: 'alien_pod / cyber_drone / meteor_turret / gargoyle_bat',
          params: { enemyCount: 4, enemyStyle: 'cyber_drone' },
        },
        {
          title: 'Calibrate Spread & Hit Colliders',
          titleAr: 'ضبط الانتشار ومصادمات Circle2D',
          kind: 'physics',
          subtitle: 'Wave Spread Radius',
          params: { spreadRadius: 210, hasCircleCollider2D: true },
        },
        {
          title: 'Bind Rocket & Explosion Score',
          titleAr: 'ربط التدمير والنقاط',
          kind: 'logic',
          subtitle: '+100 Score on Enemy Defeat',
          params: { scoreReward: 100 },
        },
      ],
      'Spawn 2D Wave',
      'نشر موجة الأعداء 2D'
    ),
    run: (project, current2D, p) => {
      const base = clone2DState(current2D ?? loadSaved2DState());
      const count = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemyCount', 4))));
      const enemyStyle = strParam(p, 'enemyStyle', base.enemyStyle || 'cyber_drone') as EnemyStyle2D;
      const spread = Math.max(80, Math.min(270, numParam(p, 'spreadRadius', 210)));
      const palette = ['#F43F5E', '#38BDF8', '#A855F7', '#FACC15', '#84CC16', '#FB923C'];
      const clean = base.nodes.filter((n) => !n.id.startsWith('wf2d-wave-'));
      const wave: Scene2DNode[] = Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI;
        const ex = Math.round(Math.cos(angle) * spread * 0.85);
        const ey = Math.round(-92 + (i % 2 === 0 ? -16 : 48));
        return makeEnemy(`wf2d-wave-${i}`, `${enemyStyle}_${i + 1}`, ex, ey, palette[i % palette.length], 0.74);
      });
      const next2D: Platformer2DState = {
        ...base,
        enemyStyle,
        nodes: [...clean, ...wave],
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Spawned ${count} ${enemyStyle.replace(/_/g, ' ')} enemies into 2D Studio.`,
      };
    },
  },
  {
    id: 'wf-2d-hero-physics-cam',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Hero, Character Class & Physics2D Switcher',
    titleAr: 'تبديل شخصية البطل وفيزياء 2D والكاميرا',
    subtitle: 'Switch hero character class (Bean Man, Cyber Runner, Space Ship, Golden Knight) and tune speed, jump force, gravity, and camera.',
    subtitleAr: 'يبدّل شخصية البطل (رجل الفاصولياء، نينجا النيون، مركبة الفضاء، الفارس الذهبي) ويضبط السرعة والقفز والجاذبية.',
    outputsLabel: 'Hero Class + Physics2D',
    actionLabel: 'Apply 2D Hero & Physics',
    actionLabelAr: 'تطبيق شخصية وفيزياء 2D',
    ...build2DDag(
      'wf-2d-hero-physics-cam',
      'Hero + MainCamera2D',
      'البطل والكاميرا 2D',
      [
        {
          title: 'Select Hero Class & Gravity',
          titleAr: 'اختيار فئة البطل والجاذبية',
          kind: 'physics',
          subtitle: 'bean_man / cyber_runner / space_ship / knight_hero',
          params: { heroStyle: 'cyber_runner', maxSpeed: 10.5, jumpForce: 1150, gravityScale: 0.9 },
        },
        {
          title: 'Configure CameraFollow Speed',
          titleAr: 'ضبط سرعة تتبع الكاميرا 2D',
          kind: 'camera',
          subtitle: 'Smooth X/Y Tracking',
          params: { cameraFollowSpeed: 10 },
        },
        {
          title: 'Bind Audio & Animator Clips',
          titleAr: 'ربط الصوت والحركات',
          kind: 'character',
          subtitle: '60 FPS Sprite Rig',
          params: { layBombsEnabled: true, audioEnabled: true },
        },
      ],
      'Apply 2D Hero Config',
      'تطبيق إعدادات البطل 2D'
    ),
    run: (project, current2D, p) => {
      const base = clone2DState(current2D ?? loadSaved2DState());
      const heroStyle = strParam(p, 'heroStyle', 'cyber_runner') as HeroStyle2D;
      const maxSpeed = Math.max(4, Math.min(18, numParam(p, 'maxSpeed', 10.5)));
      const jumpForce = Math.max(600, Math.min(1600, numParam(p, 'jumpForce', 1150)));
      const gravityScale = Math.max(0, Math.min(2.5, numParam(p, 'gravityScale', heroStyle === 'space_ship' ? 0 : 0.9)));
      const camSpeed = Math.max(1, Math.min(20, numParam(p, 'cameraFollowSpeed', 10)));
      const next2D: Platformer2DState = {
        ...base,
        heroStyle,
        gameMode: heroStyle === 'space_ship' ? 'space_shooter' : base.gameMode,
        cameraFollowSpeed: camSpeed,
        hero: {
          ...base.hero,
          moveForce: 430,
          maxSpeed,
          jumpForce,
          gravityScale,
          layBombsEnabled: boolParam(p, 'layBombsEnabled', true),
          audioEnabled: boolParam(p, 'audioEnabled', true),
        },
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Applied ${heroStyle.replace(/_/g, ' ')} Hero · maxSpeed=${maxSpeed} · gravityScale=${gravityScale}.`,
      };
    },
  },
  {
    id: 'wf-2d-ocean-abyss',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: Deep Ocean Coral Ruins (Submarine Swim)',
    titleAr: 'لعبة 2D كاملة: أعماق المحيط والشعاب المرجانية (سباحة بالغواصة)',
    subtitle: 'Builds an aquatic underwater world with a Sub-Diver Submarine, buoyant 4-way swim physics, glowing abyssal jellyfish, and sunken pearls.',
    subtitleAr: 'يولد لعبة أعماق البحار 2D بغواصة صفراء وفيزياء سباحة حرة وقناديل بحر مضيئة ولآلئ غارقة وبوابة مائية.',
    outputsLabel: 'Ocean 2D · Swim Physics',
    actionLabel: 'Generate Ocean 2D Game',
    actionLabelAr: 'توليد لعبة المحيط 2D',
    ...build2DDag(
      'wf-2d-ocean-abyss',
      'Abyssal Trench Generator',
      'مولد خندق المحيط',
      [
        {
          title: 'Sunken Ruins & Coral Terraces',
          titleAr: 'أطلال غارقة وشعاب مرجانية',
          kind: 'level',
          subtitle: 'Submerged Platforms + Pearls',
          params: { worldStyle: 'ocean_abyss', pearls: 5 },
        },
        {
          title: 'Sub-Diver Submarine + Buoyant Swim',
          titleAr: 'غواصة المستكشف + فيزياء السباحة',
          kind: 'physics',
          subtitle: 'Hold Space/W to Swim Up · Sonar Torpedoes',
          params: { heroStyle: 'sub_diver', maxSpeed: 9.5, gravityScale: 0.28 },
        },
        {
          title: 'Bioluminescent Jellyfish Swarm',
          titleAr: 'سرب قناديل البحر الكهربائية',
          kind: 'character',
          subtitle: 'Floating Abyss Hunters',
          params: { enemyStyle: 'abyss_jelly', enemies: 5 },
        },
      ],
      'Play Ocean Abyss 2D',
      'تشغيل لعبة المحيط 2D'
    ),
    run: (project, _cur, p) => {
      const enemyCount = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 5))));
      const pearlsCount = Math.max(1, Math.min(8, Math.round(numParam(p, 'pearls', 5))));
      const maxSpeed = Math.max(5, Math.min(16, numParam(p, 'maxSpeed', 9.5)));
      const gravityScale = Math.max(0, Math.min(1.5, numParam(p, 'gravityScale', 0.28)));

      const next2D = synthesize2DGameFromSpec({
        title: 'Deep Ocean Coral Ruins 2D',
        worldStyle: 'ocean_abyss',
        heroStyle: 'sub_diver',
        enemyStyle: 'abyss_jelly',
        gameMode: 'underwater_swim',
        enemyCount,
        collectibleCount: pearlsCount,
        platformCount: 4,
        maxSpeed,
        jumpForce: 920,
        gravityScale,
        bouncy: true,
        includeBoss: false,
      });
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated Deep Ocean 2D Game: Sub-Diver Swim Physics, ${enemyCount} Abyssal Jellyfish & ${pearlsCount} Pearls.`,
      };
    },
  },
  {
    id: 'wf-2d-desert-ninja',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: Golden Pyramid Shadow Ninja (Shuriken)',
    titleAr: 'لعبة 2D كاملة: نينجا الظل في الأهرامات الذهبية',
    subtitle: 'Generates a sunlit desert pyramid stage with fast Shadow Ninja Hero throwing shurikens, sandstone temples, golden scarabs, and oasis gate.',
    subtitleAr: 'يولد لعبة صحراء وأهرامات 2D مع نينجا يرمي الشوريكن وجعارين ذهبية ومعابد رملية وبوابة واحة.',
    outputsLabel: 'Desert 2D · Shuriken Ninja',
    actionLabel: 'Generate Desert Ninja 2D',
    actionLabelAr: 'توليد لعبة نينجا الصحراء 2D',
    ...build2DDag(
      'wf-2d-desert-ninja',
      'Sandstone Temple Forge',
      'مولد معبد الصحراء',
      [
        {
          title: 'Great Pyramids & Sandstone Steps',
          titleAr: 'الأهرامات ومعابد الحجر الرملي',
          kind: 'level',
          subtitle: 'High-Speed Rooftop Temple Route',
          params: { worldStyle: 'desert_pyramid', gems: 5 },
        },
        {
          title: 'Shadow Ninja + Shuriken Dash',
          titleAr: 'نينجا الظل وسرعة 13.5x',
          kind: 'physics',
          subtitle: 'maxSpeed=13.5 · jumpForce=1220',
          params: { heroStyle: 'ninja_shadow', maxSpeed: 13.5, jumpForce: 1220 },
        },
        {
          title: 'Mechanical Sand Scarabs',
          titleAr: 'حراس الجعارين الذهبية',
          kind: 'character',
          subtitle: 'Fast Temple Guardians',
          params: { enemyStyle: 'sand_scarab', enemies: 4 },
        },
      ],
      'Play Desert Ninja 2D',
      'تشغيل نينجا الصحراء 2D'
    ),
    run: (project, _cur, p) => {
      const enemyCount = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 4))));
      const gemCount = Math.max(1, Math.min(8, Math.round(numParam(p, 'gems', 5))));
      const maxSpeed = Math.max(6, Math.min(18, numParam(p, 'maxSpeed', 13.5)));
      const jumpForce = Math.max(700, Math.min(1550, numParam(p, 'jumpForce', 1220)));

      const next2D = synthesize2DGameFromSpec({
        title: 'Golden Pyramid Shadow Ninja 2D',
        worldStyle: 'desert_pyramid',
        heroStyle: 'ninja_shadow',
        enemyStyle: 'sand_scarab',
        gameMode: 'platformer',
        enemyCount,
        collectibleCount: gemCount,
        platformCount: 5,
        maxSpeed,
        jumpForce,
        gravityScale: 0.95,
        bouncy: false,
        includeBoss: false,
      });
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated Desert Pyramid 2D: Shadow Ninja, ${enemyCount} Sand Scarabs & ${gemCount} Golden Relics.`,
      };
    },
  },
  {
    id: 'wf-2d-mech-boss-rush',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Game: Volcanic Mech Foundry (Mega Boss Rush)',
    titleAr: 'لعبة 2D كاملة: مصنع الآليين البركاني (معركة الزعيم الكبير)',
    subtitle: 'Generates an industrial lava foundry with Heavy Battle Mech Hero, steel girders, sentry bots, and a giant scaled Titan Mech Boss (+300 pts).',
    subtitleAr: 'يولد حلبة مصنع بركاني 2D مع ميكا ثقيل ومدافع بلازما وزعيم آلي عملاق (+300 نقطة) وحراس.',
    outputsLabel: 'Boss Rush 2D · Mega Titan',
    actionLabel: 'Generate Boss Rush 2D',
    actionLabelAr: 'توليد لعبة الزعيم 2D',
    ...build2DDag(
      'wf-2d-mech-boss-rush',
      'Volcanic Foundry Arena',
      'حلبة المصنع البركاني',
      [
        {
          title: 'Foundry Steel Girders & Cores',
          titleAr: 'جسور الفولاذ ونواة الطاقة',
          kind: 'level',
          subtitle: 'Industrial Lava Battleground',
          params: { worldStyle: 'volcano_mech', cores: 4 },
        },
        {
          title: 'Titan Mech Walker + Plasma Rockets',
          titleAr: 'البطل الآلي وصواريخ البلازما',
          kind: 'physics',
          subtitle: '200 HP Armor · Heavy Impact',
          params: { heroStyle: 'mech_walker', health: 200, maxSpeed: 9.2 },
        },
        {
          title: 'Mega Boss Titan + Sentry Escorts',
          titleAr: 'الزعيم الآلي العملاق + الحراس',
          kind: 'logic',
          subtitle: '1.5x Scaled Boss (+300 Bonus)',
          params: { enemyStyle: 'sentry_mech', enemies: 3, includeBoss: true },
        },
      ],
      'Play Mech Boss Rush 2D',
      'تشغيل معركة الزعيم 2D'
    ),
    run: (project, _cur, p) => {
      const enemyCount = Math.max(1, Math.min(7, Math.round(numParam(p, 'enemies', 3))));
      const coreCount = Math.max(1, Math.min(8, Math.round(numParam(p, 'cores', 4))));
      const maxSpeed = Math.max(5, Math.min(16, numParam(p, 'maxSpeed', 9.2)));
      const includeBoss = boolParam(p, 'includeBoss', true);

      const next2D = synthesize2DGameFromSpec({
        title: 'Volcanic Mech Boss Rush 2D',
        worldStyle: 'volcano_mech',
        heroStyle: 'mech_walker',
        enemyStyle: 'sentry_mech',
        gameMode: 'boss_rush',
        enemyCount,
        collectibleCount: coreCount,
        platformCount: 4,
        maxSpeed,
        jumpForce: 1120,
        gravityScale: 1.05,
        bouncy: true,
        includeBoss,
      });
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Generated Volcanic Mech Boss Rush 2D: Titan Mech Hero, ${includeBoss ? 'Mega Boss + ' : ''}${enemyCount} Sentries & ${coreCount} Cores.`,
      };
    },
  },
  {
    id: 'wf-2d-speedrun-gauntlet',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Speedrun Gauntlet (Turbo Coin Trail + Boost Pads)',
    titleAr: 'سباق السرعة 2D: مسار عملات نفاث ومنصات قفز فائقة',
    subtitle: 'Injects a 7-gem figure-8 speedrun course with Bouncy2D turbo pads, high hero velocity (14.5), and a finish portal into the active 2D stage.',
    subtitleAr: 'يضيف مسار سرعة احترافي من 7 جواهر ومنصات قفز نطاطة وسرعة بطل فائقة مع بوابة نهاية.',
    outputsLabel: 'Turbo Speedrun · +7 Gems',
    actionLabel: 'Build 2D Speedrun Course',
    actionLabelAr: 'بناء مسار السرعة 2D',
    ...build2DDag(
      'wf-2d-speedrun-gauntlet',
      'Speedrun Track Builder',
      'مولد مسار السرعة 2D',
      [
        {
          title: 'Spawn 7-Gem Figure-8 Trail',
          titleAr: 'توزيع مسار 7 جواهر سريع',
          kind: 'prop',
          subtitle: 'High-Altitude Arc Pickups',
          params: { gems: 7, maxSpeed: 14.5 },
        },
        {
          title: 'Bouncy2D Launch Pads + Summit Gate',
          titleAr: 'منصات الانطلاق وبوابة الفوز',
          kind: 'physics',
          subtitle: 'Fast Arcade Momentum',
          params: { launchPads: 4, bouncy: true },
        },
        {
          title: 'Smooth High-Speed CameraFollow',
          titleAr: 'كاميرا سريعة التتبع',
          kind: 'camera',
          subtitle: 'CameraSpeed=14',
          params: { cameraFollowSpeed: 14 },
        },
      ],
      'Play 2D Speedrun',
      'تشغيل سباق السرعة 2D'
    ),
    run: (project, current2D, p) => {
      const base = clone2DState(current2D ?? loadSaved2DState());
      const gemsCount = Math.max(2, Math.min(8, Math.round(numParam(p, 'gems', 7))));
      const maxSpeed = Math.max(8, Math.min(18, numParam(p, 'maxSpeed', 14.5)));
      const camSpeed = Math.max(4, Math.min(20, numParam(p, 'cameraFollowSpeed', 14)));
      const clean = base.nodes.filter((n) => !n.id.startsWith('wf2d-speed-'));
      const pads = [
        makePlatform('wf2d-speed-p1', 'TurboPad_1', 'platform', -185, 62, '#22D3EE', 0.72, 1, 'Bouncy2D'),
        makePlatform('wf2d-speed-p2', 'TurboPad_2', 'platform', -55, -8, '#34D399', 0.72, 1, 'Bouncy2D'),
        makePlatform('wf2d-speed-p3', 'TurboPad_3', 'platform', 85, -64, '#FACC15', 0.72, 1, 'Bouncy2D'),
        makePlatform('wf2d-speed-p4', 'TurboPad_4', 'platform', 215, -104, '#F472B6', 0.78, 1, 'Bouncy2D'),
      ];
      const gems = Array.from({ length: gemsCount }, (_, i) => {
        const t = i / Math.max(1, gemsCount - 1);
        const gx = Math.round(-210 + t * 440);
        const gy = Math.round(28 - t * 145 - Math.sin(t * Math.PI) * 32);
        return makeCollectible(`wf2d-speed-g-${i}`, `SpeedGem_${i + 1}`, gx, gy, '#FACC15');
      });
      const goal = makePortal('wf2d-speed-goal', 'SpeedrunFinishGate', 284, -124, '#22C55E');

      const next2D: Platformer2DState = {
        ...base,
        gameMode: 'parkour_climb',
        cameraFollowSpeed: camSpeed,
        sceneTitle: `${base.sceneTitle || 'Stage'} (Speedrun)`,
        hero: { ...base.hero, maxSpeed, jumpForce: 1250 },
        nodes: [...clean.filter((n) => n.kind !== 'portal'), ...pads, ...gems, goal],
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Added 2D Speedrun Gauntlet: 4 Bouncy2D pads, ${gemsCount} Turbo Gems & Finish Portal (maxSpeed=${maxSpeed}).`,
      };
    },
  },
  {
    id: 'wf-2d-hazard-boss-builder',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Mega Boss Encounter & Escort Guards',
    titleAr: 'إضافة زعيم 2D عملاق + حراس وحماية للمشهد الحالي',
    subtitle: 'Drops a giant 1.5x scaled Boss Enemy (+300 score) plus loyal drone wingmen and bonus gems directly onto any active 2D stage.',
    subtitleAr: 'يضيف زعيماً عملاقاً بحجم مضاعف (300 نقطة) مع حراس مرافقين وجوائز إضافية فوق أي مشهد 2D حالي.',
    outputsLabel: '+1 Mega Boss · +2 Guards',
    actionLabel: 'Spawn 2D Mega Boss',
    actionLabelAr: 'إضافة الزعيم العملاق 2D',
    ...build2DDag(
      'wf-2d-hazard-boss-builder',
      'Boss Encounter Injector',
      'محقن معركة الزعيم 2D',
      [
        {
          title: 'Spawn 1.5x Scaled Boss Sovereign',
          titleAr: 'توليد الزعيم العملاق 1.5x',
          kind: 'character',
          subtitle: '+300 Score Reward · Boss AI Wave',
          params: { bossScale: 1.55, guards: 2, enemyStyle: 'sentry_mech' },
        },
        {
          title: 'Place Victory Trophy Gems',
          titleAr: 'وضع جواهر الجائزة الكبرى',
          kind: 'prop',
          subtitle: 'Collectible Rewards Behind Boss',
          params: { rewardGems: 3 },
        },
        {
          title: 'Switch Stage to Boss Rush Mode',
          titleAr: 'تفعيل وضع معركة الزعيم 2D',
          kind: 'logic',
          subtitle: 'High-Impact Hitbox + 300 Score',
          params: { gameMode: 'boss_rush' },
        },
      ],
      'Trigger Boss Battle 2D',
      'بدء معركة الزعيم 2D'
    ),
    run: (project, current2D, p) => {
      const base = clone2DState(current2D ?? loadSaved2DState());
      const bossScale = Math.max(1.2, Math.min(2.2, numParam(p, 'bossScale', 1.55)));
      const guards = Math.max(0, Math.min(4, Math.round(numParam(p, 'guards', 2))));
      const rewardGems = Math.max(1, Math.min(5, Math.round(numParam(p, 'rewardGems', 3))));
      const enemyStyle = strParam(p, 'enemyStyle', base.enemyStyle || 'sentry_mech') as EnemyStyle2D;

      const clean = base.nodes.filter((n) => !n.id.startsWith('wf2d-boss-'));
      const boss = makeEnemy('wf2d-boss-titan', 'MEGA_BOSS_TITAN', 165, -36, '#EF4444', bossScale);
      const escorts = Array.from({ length: guards }, (_, i) =>
        makeEnemy(`wf2d-boss-g-${i}`, `BossEscort_${i + 1}`, 70 + i * 85, i % 2 === 0 ? -105 : 42, '#F59E0B', 0.72)
      );
      const rewards = Array.from({ length: rewardGems }, (_, i) =>
        makeCollectible(`wf2d-boss-gem-${i}`, `BossTrophy_${i + 1}`, 210 + i * 28, -95 + i * 26, '#FACC15')
      );

      const next2D: Platformer2DState = {
        ...base,
        enemyStyle,
        gameMode: 'boss_rush',
        nodes: [...clean, boss, ...escorts, ...rewards],
      };
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Spawned ${bossScale}x Mega Boss + ${guards} Escorts + ${rewardGems} Trophy Gems into 2D Studio.`,
      };
    },
  },
  {
    id: 'wf-2d-world-biome-mixer',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Biome, Hero & GameMode Full Mixer',
    titleAr: 'دمج وتخصيص شامل: أي عالم × أي بطل × أي نمط لعب 2D',
    subtitle: 'Full live combinatorial mixer! Pick any of the 8 worlds, 7 heroes, 7 enemies, and 7 game modes in Visual Node Inspector to forge a brand-new 2D game.',
    subtitleAr: 'خلاط كامل يتيح اختيار أي عالم من 8 عوالم وأي بطل من 7 أبطال وأي نوع أعداء ونمط لعب من العقد مباشرة.',
    outputsLabel: '8 Worlds × 7 Heroes × 7 Modes',
    actionLabel: 'Mix & Generate 2D Game',
    actionLabelAr: 'دمج وتوليد اللعبة 2D',
    ...build2DDag(
      'wf-2d-world-biome-mixer',
      'Combinatorial Game Matrix',
      'مصفوفة دمج الألعاب 2D',
      [
        {
          title: 'Select World Biome & GameMode',
          titleAr: 'اختيار العالم ونمط اللعب',
          kind: 'level',
          subtitle: 'Any of 8 Worlds & 7 Game Modes',
          params: { worldStyle: 'volcano_mech', gameMode: 'shooter', platforms: 4 },
        },
        {
          title: 'Pick Hero Class & Physics Feel',
          titleAr: 'اختيار البطل والفيزياء',
          kind: 'physics',
          subtitle: 'Any of 7 Hero Classes',
          params: { heroStyle: 'mech_walker', maxSpeed: 10.5, gravityScale: 0.95 },
        },
        {
          title: 'Pick Enemy Archetype & Rewards',
          titleAr: 'اختيار الأعداء والجواهر',
          kind: 'character',
          subtitle: 'Any of 7 Enemy Archetypes',
          params: { enemyStyle: 'cyber_drone', enemies: 4, gems: 5 },
        },
      ],
      'Forging Mixed 2D Game',
      'توليد اللعبة المدمجة 2D'
    ),
    run: (project, _cur, p) => {
      const worldStyle = strParam(p, 'worldStyle', 'volcano_mech') as WorldStyle2D;
      const heroStyle = strParam(p, 'heroStyle', 'mech_walker') as HeroStyle2D;
      const enemyStyle = strParam(p, 'enemyStyle', 'cyber_drone') as EnemyStyle2D;
      const gameMode = strParam(p, 'gameMode', 'shooter') as GameMode2D;
      const enemies = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 4))));
      const gems = Math.max(1, Math.min(8, Math.round(numParam(p, 'gems', 5))));
      const platforms = Math.max(1, Math.min(6, Math.round(numParam(p, 'platforms', 4))));
      const maxSpeed = Math.max(4, Math.min(18, numParam(p, 'maxSpeed', 10.5)));
      const gravityScale = Math.max(0, Math.min(2, numParam(p, 'gravityScale', gameMode === 'space_shooter' ? 0 : 0.95)));

      const next2D = synthesize2DGameFromSpec({
        title: `${worldStyle.replace(/_/g, ' ')} × ${heroStyle.replace(/_/g, ' ')}`,
        worldStyle,
        heroStyle,
        enemyStyle,
        gameMode,
        enemyCount: enemies,
        collectibleCount: gems,
        platformCount: platforms,
        maxSpeed,
        jumpForce: 1140,
        gravityScale,
        bouncy: true,
        includeBoss: gameMode === 'boss_rush',
      });
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Mixed 2D Game: ${worldStyle} · ${heroStyle} vs ${enemyStyle} (${gameMode}).`,
      };
    },
  },
  {
    id: 'wf-2d-cuphead-edition',
    category: 'studio2d',
    targetDimension: '2d',
    title: '2D Cuphead Edition: Inkwell Course & Final Boss',
    titleAr: 'إصدار كاب هيد 2D: مسار كامل + زعيم نهاية مستوى صعب جداً',
    subtitle: 'Imports a playable Cuphead 1930s hero stage with tough elite monsters, traps, and a towering final boss directly into 2D Studio for editing.',
    subtitleAr: 'يولّد مرحلة كاب هيد داخل ستوديو 2D مع وحوش صعبة وعقبات وزعيم نهاية مستوى ضخم وقابل للتعديل.',
    outputsLabel: 'Cuphead 2D · Hard Boss',
    actionLabel: 'Open Cuphead in 2D Studio',
    actionLabelAr: 'توليد كاب هيد في ستوديو 2D',
    ...build2DDag(
      'wf-2d-cuphead-edition',
      'Cuphead Stage Importer',
      'مستورد مراحل كاب هيد',
      [
        {
          title: 'Cuphead Course & Traps',
          titleAr: 'مسار كاب هيد والعقبات',
          kind: 'level',
          subtitle: 'Stage 1..20 Conversion',
          params: { cupheadLevel: 1 },
        },
        {
          title: 'Cuppy Red & Arsenal Tool',
          titleAr: 'شخصية كاب وأدوات القتال',
          kind: 'physics',
          subtitle: 'Hero + Bazooka / Spread',
          params: { heroStyle: 'cup_red', difficulty: 'hard' },
        },
        {
          title: 'Tough Monsters & Final Boss',
          titleAr: 'وحوش صعبة وزعيم نهائي قاتل',
          kind: 'character',
          subtitle: 'Void Titan + End Boss',
          params: { enemyStyle: 'void_titan' },
        },
      ],
      'Launch Cuphead 2D Studio',
      'فتح كاب هيد في ستوديو 2D'
    ),
    run: (project, _cur, p) => {
      const lvlNum = Math.max(1, Math.min(40, Math.round(numParam(p, 'cupheadLevel', 1))));
      const heroStyle = strParam(p, 'heroStyle', 'cup_red') as HeroStyle2D;
      const enemyStyle = strParam(p, 'enemyStyle', 'void_titan') as EnemyStyle2D;
      const diff = strParam(p, 'difficulty', 'hard') as Difficulty2D;
      const next2D = buildPlatformer2DFromCupheadLevel(lvlNum, heroStyle, diff, enemyStyle, 'bazooka');
      save2DState(next2D);
      return {
        project,
        state2D: next2D,
        summary: `Imported Cuphead Stage ${lvlNum} into 2D Studio with tough monsters and End-of-Level Boss.`,
      };
    },
  },
];

export interface Synthesize2DSpec {
  title: string;
  worldStyle: WorldStyle2D;
  heroStyle: HeroStyle2D;
  enemyStyle: EnemyStyle2D;
  gameMode: GameMode2D;
  enemyCount: number;
  collectibleCount: number;
  platformCount: number;
  maxSpeed: number;
  jumpForce: number;
  gravityScale: number;
  bouncy: boolean;
  includeBoss: boolean;
}

function buildSingle2DStageFromSpec(spec: Synthesize2DSpec): Platformer2DState {
  const heroColorMap: Record<HeroStyle2D, string> = {
    bean_man: '#C79B74',
    cyber_runner: '#1E293B',
    space_ship: '#38BDF8',
    knight_hero: '#F59E0B',
    sub_diver: '#FACC15',
    ninja_shadow: '#18181B',
    mech_walker: '#EA580C',
    cup_red: '#DC2626',
    mug_blue: '#2563EB',
    chalice_gold: '#F59E0B',
  };
  const platColorMap: Record<WorldStyle2D, string> = {
    london_city: '#19D3E6',
    cyber_metropolis: '#22D3EE',
    space_nebula: '#0EA5E9',
    ancient_dungeon: '#B45309',
    sky_citadel: '#60A5FA',
    ocean_abyss: '#06B6D4',
    desert_pyramid: '#D97706',
    volcano_mech: '#EF4444',
  };
  const themeMap: Record<WorldStyle2D, Platformer2DState['backdropTheme']> = {
    london_city: 'london_day',
    cyber_metropolis: 'neon_night',
    space_nebula: 'neon_night',
    ancient_dungeon: 'sunset_rooftop',
    sky_citadel: 'sky_fortress',
    ocean_abyss: 'sky_fortress',
    desert_pyramid: 'sunset_rooftop',
    volcano_mech: 'sunset_rooftop',
  };

  const { nodes: core, hero } = makeBaseHeroAndCamera({
    heroColor: heroColorMap[spec.heroStyle],
    heroSpeed: spec.maxSpeed,
    jumpForce: spec.jumpForce,
    gravityScale: spec.gameMode === 'space_shooter' ? 0 : spec.gravityScale,
    health: spec.gameMode === 'boss_rush' ? 180 : 120,
    damageAmount: 25,
  });

  const fgGroup: Scene2DNode = {
    id: 'foregrounds',
    name: 'foregrounds',
    parentId: null,
    kind: 'group',
    visible: true,
    position: { x: 0, y: 0, z: 1 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };

  const platColor = platColorMap[spec.worldStyle];
  const phys = spec.bouncy ? 'Bouncy2D' : 'None (Physics Material 2D)';
  const isParkour = spec.gameMode === 'parkour_climb';

  // Full 2,150px Multi-Zone Side-Scrolling Course (-240 .. 1840)
  const coursePlatforms: [number, number, 'bridge' | 'platform', string?][] = [
    [-225, 58, 'bridge', phys],
    [-25, 4, 'platform', phys],
    [165, -48, 'platform', 'Bouncy2D'],
    [390, 32, 'bridge', phys],
    [590, -44, 'platform', phys],
    [795, isParkour ? -98 : -12, 'platform', 'Bouncy2D'],
    [1015, 46, 'bridge', phys],
    [1220, -38, 'platform', phys],
    [1430, isParkour ? -108 : -20, 'platform', 'Bouncy2D'],
    [1640, 48, 'bridge', phys],
  ];

  const platforms = coursePlatforms.map(([px, py, kind, mat], i) =>
    makePlatform(`synth-p-${i}`, `${spec.worldStyle}_Pad_${i + 1}`, kind, px, py, platColor, 0.88, 1, mat ?? phys)
  );

  // Traps & Destructible Crates along the path
  const hazards: Scene2DNode[] = [
    makeHazardNode('synth-hz-sp1', 'FloorSpikes_1', 'spikes', 70, 144, '#94A3B8'),
    makeHazardNode('synth-hz-cr1', 'TNT_Crate_1', 'crate', 295, 144, '#D97706'),
    makeHazardNode('synth-hz-saw1', 'BuzzSaw_1', 'saw', 515, 128, '#CBD5E1'),
    makeHazardNode('synth-hz-sp2', 'FloorSpikes_2', 'spikes', 725, 144, '#94A3B8'),
    makeHazardNode('synth-hz-cr2', 'TNT_Crate_2', 'crate', 915, 144, '#D97706'),
    makeHazardNode('synth-hz-saw2', 'BuzzSaw_2', 'saw', 1140, 128, '#CBD5E1'),
    makeHazardNode('synth-hz-sp3', 'FloorSpikes_3', 'spikes', 1355, 144, '#94A3B8'),
    makeHazardNode('synth-hz-cr3', 'TNT_Crate_3', 'crate', 1530, 144, '#D97706'),
  ];

  const portalY = isParkour ? -68 : 6;
  const portal = makePortal('synth-exit-portal', 'StageVictoryPortal', 1805, portalY, '#38BDF8');

  const gemPositions: [number, number][] = [
    [-145, -28], [-25, -52], [165, -104], [390, -26], [590, -100],
    [795, -92], [1015, -14], [1220, -96], [1430, -90], [1650, -12],
  ];
  const collectibles = gemPositions.map(([gx, gy], i) =>
    makeCollectible(`synth-gem-${i}`, `CourseGem_${i + 1}`, gx, gy, '#FACC15')
  );

  const enemyColors = ['#F43F5E', '#38BDF8', '#A855F7', '#FACC15', '#84CC16', '#FB923C'];
  const enemySlots: [number, number][] = [
    [135, -96], [390, -40], [645, 58], [890, -64],
    [1120, 48], [1360, -76], [1565, 42], [1685, -36],
  ];
  const totalEnemies = Math.max(4, Math.min(8, spec.enemyCount + 3));
  const enemies = enemySlots.slice(0, totalEnemies).map(([ex, ey], i) => {
    const isBoss = i === totalEnemies - 1;
    return makeEnemy(
      `synth-en-${i}`,
      isBoss ? 'MEGA_BOSS_TITAN' : `${spec.enemyStyle}_${i + 1}`,
      ex,
      ey,
      isBoss ? '#EF4444' : enemyColors[i % enemyColors.length],
      isBoss ? 1.65 : 0.82
    );
  });

  return {
    nodes: [fgGroup, ...platforms, ...hazards, portal, ...collectibles, ...enemies, ...core],
    hero,
    clips: JSON.parse(JSON.stringify(DEFAULT_CLIPS)),
    samples: 60,
    sceneTitle: spec.title,
    backdropTheme: themeMap[spec.worldStyle],
    worldStyle: spec.worldStyle,
    heroStyle: spec.heroStyle,
    enemyStyle: spec.enemyStyle,
    gameMode: spec.gameMode,
    difficulty: 'hard',
    activeTool: 'bazooka',
    cameraFollowSpeed: 9,
  };
}

export function buildPlatformer2DFromCupheadLevel(
  levelNumber: number,
  heroStyle: HeroStyle2D = 'cup_red',
  difficulty: Difficulty2D = 'hard',
  enemyStyle: EnemyStyle2D = 'obsidian_knight',
  tool?: Tool2D
): Platformer2DState {
  const levels = CUPHEAD_CAMPAIGNS_CATALOG[0]?.levels ?? [];
  const idx = (Math.max(1, levelNumber) - 1) % Math.max(1, levels.length);
  const lv = levels[idx];
  const landmark = lv?.landmark;
  const wp = getWorldBiomeProfile(landmark);
  const worldStyle: WorldStyle2D =
    landmark === 'egypt_pyramids' || landmark === 'jordan_petra' || landmark === 'morocco_marrakech'
      ? 'desert_pyramid'
      : landmark === 'korea_seoul'
        ? 'cyber_metropolis'
        : landmark === 'australia_sydney' || landmark === 'greece_acropolis'
          ? 'ocean_abyss'
          : landmark === 'iceland_aurora' || landmark === 'germany_fortress'
            ? 'volcano_mech'
            : landmark === 'swiss_alps' || landmark === 'algeria_casbah'
              ? 'sky_citadel'
              : 'london_city';

  const themeMap: Record<WorldStyle2D, Platformer2DState['backdropTheme']> = {
    london_city: landmark === 'china_great_wall' || landmark === 'usa_manhattan' || landmark === 'france_paris' ? 'sunset_rooftop' : 'london_day',
    sky_citadel: 'sky_fortress',
    ocean_abyss: 'sky_fortress',
    volcano_mech: 'sunset_rooftop',
    cyber_metropolis: 'neon_night',
    space_nebula: 'neon_night',
    ancient_dungeon: 'sunset_rooftop',
    desert_pyramid: 'sunset_rooftop',
  };

  const resolvedEnemyStyle: EnemyStyle2D =
    landmark === 'korea_seoul' || wp.biomeTheme === 'nordic_frost'
      ? 'void_titan'
      : wp.biomeTheme === 'desert_pharaoh' || wp.biomeTheme === 'east_asian'
        ? 'inferno_wyrm'
        : enemyStyle;

  const resolvedTool: Tool2D =
    tool ??
    (wp.signatureShot === 'spread'
      ? 'triple_spread'
      : wp.signatureShot === 'peashooter' || wp.signatureShot === 'chaser'
        ? 'rapid_blaster'
        : wp.signatureShot === 'lobber' || wp.signatureShot === 'roundabout'
          ? 'plasma_hammer'
          : 'bazooka');

  const heroColor =
    heroStyle === 'mug_blue'
      ? '#2563EB'
      : heroStyle === 'chalice_gold'
        ? '#F59E0B'
        : '#DC2626';

  const healthByDiff =
    difficulty === 'nightmare' ? 90 : difficulty === 'hard' ? 110 : difficulty === 'normal' ? 125 : 150;
  const dmgByDiff =
    difficulty === 'nightmare' ? 35 : difficulty === 'hard' ? 28 : difficulty === 'normal' ? 22 : 15;

  const { nodes: core, hero } = makeBaseHeroAndCamera({
    heroColor,
    heroSpeed: 10.5,
    jumpForce: 1180,
    gravityScale: 1,
    health: healthByDiff,
    damageAmount: dmgByDiff,
  });

  const fgGroup: Scene2DNode = {
    id: 'foregrounds',
    name: 'foregrounds',
    parentId: null,
    kind: 'group',
    visible: true,
    position: { x: 0, y: 0, z: 1 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 },
  };

  const platColor = lv?.palette.bossPrimary ?? '#F59E0B';
  const coursePlatforms: [number, number, 'bridge' | 'platform', string][] = [
    [-225, 58, 'bridge', 'None (Physics Material 2D)'],
    [-20, 6, 'platform', 'None (Physics Material 2D)'],
    [175, -48, 'platform', 'Bouncy2D'],
    [395, 34, 'bridge', 'None (Physics Material 2D)'],
    [595, -42, 'platform', 'None (Physics Material 2D)'],
    [805, -24, 'platform', 'Bouncy2D'],
    [1020, 46, 'bridge', 'None (Physics Material 2D)'],
    [1225, -36, 'platform', 'None (Physics Material 2D)'],
    [1435, -26, 'platform', 'Bouncy2D'],
    [1645, 48, 'bridge', 'None (Physics Material 2D)'],
  ];

  const platforms = coursePlatforms.map(([px, py, kind, mat], i) =>
    makePlatform(`cup-p-${i}`, `${(lv?.country ?? 'World').replace(/\s+/g, '')}_Pad_${i + 1}`, kind, px, py, platColor, 0.9, 1, mat)
  );

  const trapLabel = wp.worldTrapTheme.replace(/[^a-zA-Z0-9]+/g, '_');
  const hazardKindCycle: ('spikes' | 'saw' | 'crate')[] = wp.preferredHazards.map((h) =>
    h === 'sawblade' || h === 'pendulum' ? 'saw' : h === 'flame_jet' || h === 'laser_gate' ? 'crate' : 'spikes'
  );
  const hazardSlots: [number, number][] = [
    [78, 144],
    [300, 144],
    [520, 128],
    [735, 144],
    [925, 144],
    [1145, 128],
    [1365, 144],
    [1535, 144],
  ];
  const hazards: Scene2DNode[] = hazardSlots.map(([hx, hy], i) => {
    const kind = hazardKindCycle[i % hazardKindCycle.length] ?? 'spikes';
    const col = kind === 'saw' ? lv?.palette.bossAccent ?? '#CBD5E1' : kind === 'crate' ? '#EA580C' : lv?.palette.bossSecondary ?? '#94A3B8';
    return makeHazardNode(`cup-hz-${i}`, `${trapLabel}_${i + 1}`, kind, hx, kind === 'saw' ? 128 : hy, col);
  });

  const portal = makePortal('cup-exit-portal', `${wp.worldPuzzleTitle.replace(/[^a-zA-Z0-9]+/g, '_')}_Gate`, 1815, 6, lv?.palette.bossAccent ?? '#FACC15');

  const gemCoords: [number, number][] = [
    [-140, -28], [-20, -52], [175, -104], [395, -26], [595, -98],
    [805, -92], [1020, -14], [1225, -96], [1435, -90], [1645, -12],
  ];
  const toolSlug = wp.worldToolName.replace(/[^a-zA-Z0-9]+/g, '_');
  const collectibles = gemCoords.map(([gx, gy], i) =>
    makeCollectible(
      `cup-gem-${i}`,
      i % 4 === 2 ? `${toolSlug}_${i + 1}` : `WorldCoin_${i + 1}`,
      gx,
      gy,
      i % 4 === 2 ? (lv?.palette.bossAccent ?? '#38BDF8') : '#FACC15'
    )
  );

  const monsterSlug = wp.worldMonsterTheme.replace(/[^a-zA-Z0-9]+/g, '_');
  const monsterCoords: [number, number, string][] = [
    [140, -90, lv?.palette.bossPrimary ?? '#DC2626'],
    [395, -36, lv?.palette.bossSecondary ?? '#7C3AED'],
    [650, 56, '#EA580C'],
    [895, -62, lv?.palette.bossAccent ?? '#EC4899'],
    [1125, 46, '#0EA5E9'],
    [1365, -74, '#F59E0B'],
  ];
  const monsters = monsterCoords.map(([ex, ey, col], i) =>
    makeEnemy(`cup-mon-${i}`, `${monsterSlug}_${i + 1}`, ex, ey, col, 0.84)
  );
  const bossNode = makeEnemy(
    `cup-boss-${lv?.levelNumber ?? 1}`,
    `${(lv?.country ?? 'WORLD').toUpperCase().replace(/\s+/g, '_')}_BOSS_${lv?.levelNumber ?? 1}`,
    1650,
    -32,
    lv?.palette.bossPrimary ?? '#DC2626',
    1.75
  );

  return {
    nodes: [fgGroup, ...platforms, ...hazards, portal, ...collectibles, ...monsters, bossNode, ...core],
    hero,
    clips: JSON.parse(JSON.stringify(DEFAULT_CLIPS)),
    samples: 60,
    sceneTitle: lv ? `${lv.stageTitle} (${lv.country}) — ${lv.bossName}` : 'Cuphead Stage 1 (2D Studio)',
    backdropTheme: themeMap[worldStyle],
    worldStyle,
    heroStyle,
    enemyStyle: resolvedEnemyStyle,
    gameMode: 'boss_rush',
    difficulty,
    activeTool: resolvedTool,
    cupheadSourceLevel: lv?.levelNumber ?? levelNumber,
    landmark,
    cameraFollowSpeed: 9,
  };
}

export function synthesize2DGameFromSpec(spec: Synthesize2DSpec): Platformer2DState {
  const stage1 = buildSingle2DStageFromSpec(spec);
  const roster: GameLevel2D[] = buildTenLevel2DRoster({
    worldStyle: spec.worldStyle,
    backdropTheme: stage1.backdropTheme ?? 'neon_night',
    heroStyle: spec.heroStyle,
    enemyStyle: spec.enemyStyle,
    gameMode: spec.gameMode,
    enemyCount: spec.enemyCount,
    collectibleCount: spec.collectibleCount,
    platformCount: spec.platformCount,
    maxSpeed: spec.maxSpeed,
    jumpForce: spec.jumpForce,
    gravityScale: spec.gravityScale,
    bouncy: spec.bouncy,
    includeBoss: spec.includeBoss,
  });

  const first = roster[0];
  return {
    ...stage1,
    hero: {
      ...stage1.hero,
      health: first.meta.heroEvolution.maxHealth,
      damageAmount: first.meta.weapon.damage,
    },
    levels: roster,
    activeLevelId: first.id,
    activeLevelMeta: first.meta,
  };
}

export function switch2DLevel(state: Platformer2DState, targetLevelId: string): Platformer2DState {
  const levels = state.levels;
  if (!levels || levels.length === 0) return state;
  const target = levels.find((l) => l.id === targetLevelId);
  if (!target) return state;

  const built = buildSingle2DStageFromSpec({
    title: target.name,
    worldStyle: target.worldStyle,
    heroStyle: target.heroStyle,
    enemyStyle: target.enemyStyle,
    gameMode: target.gameMode,
    enemyCount: target.enemyCount,
    collectibleCount: target.collectibleCount,
    platformCount: target.platformCount,
    maxSpeed: target.maxSpeed,
    jumpForce: target.jumpForce,
    gravityScale: target.gravityScale,
    bouncy: target.bouncy,
    includeBoss: target.includeBoss,
  });

  // Scale hero sprite slightly by Hero Evolution rank
  const s = target.meta.heroEvolution.scale;
  const evolvedNodes = built.nodes.map((n) =>
    n.id === 'hero'
      ? { ...n, scale: { x: s, y: s, z: 1 }, color: target.meta.heroEvolution.auraColor }
      : n
  );

  return {
    ...built,
    nodes: evolvedNodes,
    hero: {
      ...built.hero,
      health: target.meta.heroEvolution.maxHealth,
      damageAmount: target.meta.weapon.damage,
    },
    levels,
    activeLevelId: target.id,
    activeLevelMeta: target.meta,
  };
}

