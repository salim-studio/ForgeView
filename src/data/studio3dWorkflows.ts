import {
  createCameraEntity,
  createCharacterEntity,
  createLightEntity,
  createPropEntity,
  makeUid,
} from './forgePresets';
import { buildTenLevel3DGame } from './levelProgression';
import {
  ForgeProject,
  PhysicsConfig,
  SceneEntity,
} from '../types/forge';
import { WorkflowEdgeSpec, WorkflowNodeKind, WorkflowNodeSpec, WorkflowTemplate } from '../types/workflow';

export type Studio3DTheme =
  | 'space_colony'
  | 'knight_castle'
  | 'cyber_parkour'
  | 'volcano_arena'
  | 'desert_oasis';

export interface Studio3DGameSpec {
  title: string;
  theme: Studio3DTheme;
  heroArchetype: 'explorer' | 'knight';
  enemyCount: number;
  coinCount: number;
  gravity: number;
  jumpMultiplier: number;
  speedMultiplier: number;
}

const DEFAULT_3D_PHYSICS: PhysicsConfig = {
  gravity: 9.81,
  jumpMultiplier: 1.0,
  playerSpeedMultiplier: 1.0,
  bounciness: 0.15,
  colliderFriction: 0.6,
  enableRigidBodyDrag: true,
};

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

interface Dag3DStep {
  title: string;
  titleAr: string;
  kind: WorkflowNodeKind;
  subtitle: string;
  params: Record<string, string | number | boolean>;
}

function build3DDag(
  wfId: string,
  inputTitle: string,
  inputTitleAr: string,
  steps: [Dag3DStep, Dag3DStep, Dag3DStep],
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
        subtitle: '3D Studio Scene Context',
        params: { target: '3D Viewport', undoSnapshot: true },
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
        subtitle: 'Commit 3D Viewport + Video',
        params: { autoPreview3D: true },
        x: 760,
        y: 132,
      },
    ],
    edges: [
      { id: `${wfId}-e1`, from: inId, to: aid, label: 'Build' },
      { id: `${wfId}-e2`, from: inId, to: bid, label: 'Configure' },
      { id: `${wfId}-e3`, from: aid, to: cid, label: 'Merge' },
      { id: `${wfId}-e4`, from: bid, to: cid, label: 'Wire' },
      { id: `${wfId}-e5`, from: cid, to: outId, label: 'Launch 3D' },
    ],
  };
}

export function buildFull3DGameProject(baseProject: ForgeProject, spec: Studio3DGameSpec): ForgeProject {
  return buildTenLevel3DGame(baseProject, {
    title: spec.title,
    startThemeKey: spec.theme,
    heroArchetype: spec.heroArchetype,
    baseSpeedMult: spec.speedMultiplier,
    baseJumpMult: spec.jumpMultiplier,
    baseGravityOverride: spec.gravity,
  });
}

export function synthesize3DFromPrompt(project: ForgeProject, prompt: string): {
  project: ForgeProject;
  summary: string;
} {
  const q = prompt.toLowerCase();
  const nums = prompt.match(/\d+/g)?.map(Number) ?? [];
  const enemyCount = nums[0] ? Math.max(1, Math.min(8, nums[0])) : 4;
  const coinCount = nums[1] ? Math.max(1, Math.min(10, nums[1])) : 6;

  let theme: Studio3DTheme = 'cyber_parkour';
  let heroArchetype: 'explorer' | 'knight' = 'explorer';
  let gravity = 8.8;
  let jumpMultiplier = 1.25;
  let speedMultiplier = 1.2;

  if (q.includes('space') || q.includes('lunar') || q.includes('moon') || q.includes('فضا') || q.includes('قمر')) {
    theme = 'space_colony';
    gravity = 3.2;
    jumpMultiplier = 1.6;
  } else if (q.includes('knight') || q.includes('castle') || q.includes('medieval') || q.includes('فارس') || q.includes('قلع')) {
    theme = 'knight_castle';
    heroArchetype = 'knight';
    gravity = 10.2;
    jumpMultiplier = 1.1;
  } else if (q.includes('volcan') || q.includes('lava') || q.includes('survival') || q.includes('بركان') || q.includes('حمم') || q.includes('صمود')) {
    theme = 'volcano_arena';
    heroArchetype = 'knight';
    speedMultiplier = 1.3;
  } else if (q.includes('desert') || q.includes('oasis') || q.includes('car') || q.includes('rally') || q.includes('صحرا') || q.includes('سيار')) {
    theme = 'desert_oasis';
    speedMultiplier = 1.35;
  }

  const title = prompt.trim().slice(0, 44) || `3D ${theme.replace(/_/g, ' ')}`;
  const next = buildFull3DGameProject(project, {
    title,
    theme,
    heroArchetype,
    enemyCount,
    coinCount,
    gravity,
    jumpMultiplier,
    speedMultiplier,
  });

  return {
    project: next,
    summary: `Generated 3D Scene & Game "${title}" (${theme}, ${enemyCount} enemies, ${coinCount} collectibles, g=${gravity}).`,
  };
}

export const STUDIO_3D_WORKFLOWS: WorkflowTemplate[] = [
  {
    id: 'wf-3d-studio-cyber-city',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Game: Neon Cyberpunk Sky Parkour',
    titleAr: 'لعبة 3D كاملة: مدينة النيون والباركور السماوي',
    subtitle: 'Generates a complete playable night city 3D parkour arena with elevated neon decks, cyber bots, energy cores, and follow camera.',
    subtitleAr: 'يولد لعبة باركور نيون 3D متكاملة بمنصات متوهجة وروبوتات دورية وعملات طاقة وكاميرا تتبع.',
    outputsLabel: '3D Neon Parkour Game',
    actionLabel: 'Generate 3D Cyber Game',
    actionLabelAr: 'توليد لعبة النيون 3D',
    ...build3DDag(
      'wf-3d-studio-cyber-city',
      'Cyber City 3D Blueprint',
      'مخطط مدينة النيون 3D',
      [
        {
          title: 'Build Neon Decks & Goal Gate',
          titleAr: 'بناء منصات النيون والبوابة',
          kind: 'level',
          subtitle: '4 Elevated Glowing Platforms',
          params: { coins: 7 },
        },
        {
          title: 'Spawn Cyber Patrol Bots',
          titleAr: 'نشر روبوتات الدورية',
          kind: 'character',
          subtitle: 'Patrolling Enemy Squad',
          params: { enemies: 4 },
        },
        {
          title: 'Snappy Jump & Follow Camera',
          titleAr: 'فيزياء القفز وكاميرا التتبع',
          kind: 'physics',
          subtitle: 'jumpMultiplier=1.45 · Speed 1.25x',
          params: { jumpMultiplier: 1.45, playerSpeedMultiplier: 1.25 },
        },
      ],
      'Launch 3D Cyber Game',
      'تشغيل لعبة النيون 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 4))));
      const coins = Math.max(2, Math.min(10, Math.round(numParam(p, 'coins', 7))));
      const jumpMultiplier = Math.max(0.6, Math.min(2.4, numParam(p, 'jumpMultiplier', 1.45)));
      const speedMultiplier = Math.max(0.6, Math.min(2.2, numParam(p, 'playerSpeedMultiplier', 1.25)));
      const next = buildFull3DGameProject(project, {
        title: 'Cyber Metropolis Parkour 3D',
        theme: 'cyber_parkour',
        heroArchetype: 'explorer',
        enemyCount: enemies,
        coinCount: coins,
        gravity: 8.6,
        jumpMultiplier,
        speedMultiplier,
      });
      return {
        project: next,
        summary: `Generated 3D Cyber Parkour Game (${enemies} bots, ${coins} cores, jump=${jumpMultiplier}x).`,
      };
    },
  },
  {
    id: 'wf-3d-studio-space-station',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Game: Lunar Low-G Space Colony',
    titleAr: 'لعبة 3D كاملة: مستعمرة القمر (جاذبية منخفضة)',
    subtitle: 'Generates a low-gravity sci-fi lunar base with moon jumps, hovering sentinel bots, energy cores, and cyan orbital spotlights.',
    subtitleAr: 'يولد مستعمرة فضائية 3D بجاذبية القمر المنخفضة وقفز عالٍ وأعداء آليين وإضاءة مدارية زرقاء.',
    outputsLabel: '3D Low-G Space Game',
    actionLabel: 'Generate 3D Space Colony',
    actionLabelAr: 'توليد مستعمرة القمر 3D',
    ...build3DDag(
      'wf-3d-studio-space-station',
      'Lunar Base Context',
      'بيانات مستعمرة القمر',
      [
        {
          title: 'Low-G Lunar Physics Calibration',
          titleAr: 'ضبط جاذبية القمر المنخفضة',
          kind: 'physics',
          subtitle: 'gravity=3.2 · jumpMultiplier=1.6',
          params: { gravity: 3.2, jumpMultiplier: 1.6 },
        },
        {
          title: 'Orbital Drones & Moon Cores',
          titleAr: 'نشر الدرون ونواة الطاقة',
          kind: 'character',
          subtitle: 'Sci-Fi Enemy & Pickup Wave',
          params: { enemies: 4, coins: 6 },
        },
        {
          title: 'Cyan Beacon Spotlights & Cam',
          titleAr: 'إضاءة مدارية وكاميرا تتبع',
          kind: 'light',
          subtitle: 'Deep Space Atmosphere',
          params: { fov: 56 },
        },
      ],
      'Play Lunar 3D Colony',
      'تشغيل مستعمرة القمر 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 4))));
      const coins = Math.max(1, Math.min(10, Math.round(numParam(p, 'coins', 6))));
      const gravity = Math.max(1.5, Math.min(16, numParam(p, 'gravity', 3.2)));
      const jumpMultiplier = Math.max(0.6, Math.min(2.5, numParam(p, 'jumpMultiplier', 1.6)));
      const next = buildFull3DGameProject(project, {
        title: 'Lunar Low-G Colony 3D',
        theme: 'space_colony',
        heroArchetype: 'explorer',
        enemyCount: enemies,
        coinCount: coins,
        gravity,
        jumpMultiplier,
        speedMultiplier: 1.2,
      });
      return {
        project: next,
        summary: `Generated 3D Lunar Colony Game (${enemies} sentinels, ${coins} cores, gravity=${gravity} m/s²).`,
      };
    },
  },
  {
    id: 'wf-3d-studio-knight-fortress',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Game: Obsidian Knight Citadel',
    titleAr: 'لعبة 3D كاملة: قلعة الفارس والأوبسيديان',
    subtitle: 'Builds a medieval fortress courtyard with armored Knight Hero, patrol sentinels, stone pillars, victory arch, and warm amber lighting.',
    subtitleAr: 'يولد قلعة فرسان 3D كاملة مع فارس مدرع وأعمدة حجرية وحراس وإضاءة مشاعل دافئة وكنوز.',
    outputsLabel: '3D Knight Quest Game',
    actionLabel: 'Generate 3D Knight Castle',
    actionLabelAr: 'توليد قلعة الفارس 3D',
    ...build3DDag(
      'wf-3d-studio-knight-fortress',
      'Fortress Courtyard Blueprint',
      'مخطط فناء القلعة',
      [
        {
          title: 'Castle Stone Pillars & Arch',
          titleAr: 'أعمدة القلعة وبوابة النصر',
          kind: 'prop',
          subtitle: 'Medieval Courtyard Layout',
          params: { coins: 6 },
        },
        {
          title: 'Knight Sovereign + Guards',
          titleAr: 'الفارس والحراس الأعداء',
          kind: 'character',
          subtitle: 'Armored Melee Duelists',
          params: { enemies: 4 },
        },
        {
          title: 'Amber Torchlights & Physics',
          titleAr: 'إضاءة المشاعل والفيزياء',
          kind: 'light',
          subtitle: 'Warm Dramatic Courtyard',
          params: { gravity: 10.2 },
        },
      ],
      'Play Knight Citadel 3D',
      'تشغيل قلعة الفارس 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 4))));
      const coins = Math.max(1, Math.min(10, Math.round(numParam(p, 'coins', 6))));
      const gravity = Math.max(3, Math.min(18, numParam(p, 'gravity', 10.2)));
      const next = buildFull3DGameProject(project, {
        title: 'Obsidian Knight Citadel 3D',
        theme: 'knight_castle',
        heroArchetype: 'knight',
        enemyCount: enemies,
        coinCount: coins,
        gravity,
        jumpMultiplier: 1.08,
        speedMultiplier: 1.05,
      });
      return {
        project: next,
        summary: `Generated 3D Knight Citadel (${enemies} guards, ${coins} treasures).`,
      };
    },
  },
  {
    id: 'wf-3d-studio-volcano-survival',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Game: Volcanic Siege Survival',
    titleAr: 'لعبة 3D كاملة: ساحة الحمم والصمود (Survival)',
    subtitle: 'Builds a volcanic crimson combat arena with tactical crate cover, 5 aggressive raider bots, embers lighting, and fast dodge speed.',
    subtitleAr: 'يولد حلبة صمود بركانية 3D مع متاريس وصناديق و5 أعداء مهاجمين وإضاءة نارية.',
    outputsLabel: '3D Survival Arena',
    actionLabel: 'Generate 3D Survival Game',
    actionLabelAr: 'توليد لعبة الصمود 3D',
    ...build3DDag(
      'wf-3d-studio-volcano-survival',
      'Siege Arena Architect',
      'مهندس حلبة الحصار',
      [
        {
          title: 'Crate & Wall Cover Ring',
          titleAr: 'حلقة المتاريس والصناديق',
          kind: 'prop',
          subtitle: 'Tactical 4-Side Cover',
          params: { coins: 5 },
        },
        {
          title: 'Aggressive Raider Squad',
          titleAr: 'فرقة المهاجمين السريعة',
          kind: 'character',
          subtitle: 'High-Speed Enemy Wave',
          params: { enemies: 5 },
        },
        {
          title: 'Volcanic Embers + Speed Boost',
          titleAr: 'إضاءة الحمم وسرعة المراوغة',
          kind: 'physics',
          subtitle: 'playerSpeedMultiplier=1.3',
          params: { playerSpeedMultiplier: 1.3 },
        },
      ],
      'Play Volcanic Survival 3D',
      'تشغيل ساحة الصمود 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 5))));
      const coins = Math.max(1, Math.min(10, Math.round(numParam(p, 'coins', 5))));
      const speedMultiplier = Math.max(0.6, Math.min(2.2, numParam(p, 'playerSpeedMultiplier', 1.3)));
      const next = buildFull3DGameProject(project, {
        title: 'Volcanic Siege Survival 3D',
        theme: 'volcano_arena',
        heroArchetype: 'knight',
        enemyCount: enemies,
        coinCount: coins,
        gravity: 9.81,
        jumpMultiplier: 1.15,
        speedMultiplier,
      });
      return {
        project: next,
        summary: `Generated 3D Volcanic Survival Arena (${enemies} raiders, ${coins} cores, speed=${speedMultiplier}x).`,
      };
    },
  },
  {
    id: 'wf-3d-studio-desert-rally',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Game: Desert Oasis & Vehicle Rally',
    titleAr: 'لعبة 3D كاملة: سباق الواحة الذهبية والمركبات',
    subtitle: 'Generates a bright sunlit desert oasis stage with GT vehicle, palm trees, temple gate, patrolling sentinels, and gold coins.',
    subtitleAr: 'يولد مشهداً صحراوياً مشمساً 3D مع سيارة سباق GT وأشجار وبوابة ومعادن ذهبية.',
    outputsLabel: '3D Oasis Rally Game',
    actionLabel: 'Generate 3D Oasis Game',
    actionLabelAr: 'توليد سباق الواحة 3D',
    ...build3DDag(
      'wf-3d-studio-desert-rally',
      'Oasis Terrain Builder',
      'مولد تضاريس الواحة',
      [
        {
          title: 'Spawn GT Vehicle & Trees',
          titleAr: 'إضافة سيارة السباق والأشجار',
          kind: 'prop',
          subtitle: 'Daylight Oasis Props',
          params: { coins: 8 },
        },
        {
          title: 'Desert Guards & Checkpoint',
          titleAr: 'حراس الصحراء وبوابة العبور',
          kind: 'character',
          subtitle: 'Patrol Bots + Finish Gate',
          params: { enemies: 3 },
        },
        {
          title: 'Golden Sun + Rally Speed',
          titleAr: 'شمس ذهبية وسرعة عالية',
          kind: 'physics',
          subtitle: 'playerSpeedMultiplier=1.35',
          params: { playerSpeedMultiplier: 1.35 },
        },
      ],
      'Play Desert Rally 3D',
      'تشغيل سباق الواحة 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(numParam(p, 'enemies', 3))));
      const coins = Math.max(2, Math.min(10, Math.round(numParam(p, 'coins', 8))));
      const speedMultiplier = Math.max(0.6, Math.min(2.2, numParam(p, 'playerSpeedMultiplier', 1.35)));
      const next = buildFull3DGameProject(project, {
        title: 'Desert Oasis Rally 3D',
        theme: 'desert_oasis',
        heroArchetype: 'explorer',
        enemyCount: enemies,
        coinCount: coins,
        gravity: 9.81,
        jumpMultiplier: 1.2,
        speedMultiplier,
      });
      return {
        project: next,
        summary: `Generated 3D Desert Oasis Rally (${coins} gold coins, GT vehicle, ${enemies} guards).`,
      };
    },
  },
  {
    id: 'wf-3d-studio-scene-architect',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Scene Builder: Procedural Architecture & Coins',
    titleAr: 'بناء مشهد 3D: توليد هياكل ومنصات وعملات فوق المشهد الحالي',
    subtitle: 'Adds procedural 3D pillars, platforms, crates, and gold coins onto your active 3D Studio scene using ring, stairs, fortress, or maze layouts.',
    subtitleAr: 'يضيف فوق المشهد 3D الحالي منصات وأعمدة وعملات بتوزيعات هندسية (حلقة، درج باركور، حصن، متاهة).',
    outputsLabel: 'Additive 3D Layout',
    actionLabel: 'Build 3D Scene Layout',
    actionLabelAr: 'توليد تخطيط المشهد 3D',
    ...build3DDag(
      'wf-3d-studio-scene-architect',
      'Active 3D Scene Graph',
      'مشهد 3D الحالي',
      [
        {
          title: 'Choose Procedural Layout Pattern',
          titleAr: 'اختيار نمط التوزيع الهندسي',
          kind: 'prop',
          subtitle: 'ring / parkour_stairs / fortress_grid / obstacle_maze',
          params: { layoutPattern: 'parkour_stairs', propCount: 6 },
        },
        {
          title: 'Scatter Collectible Coins + Gate',
          titleAr: 'نشر العملات وبوابة النهاية',
          kind: 'level',
          subtitle: 'Auto-Height Alignment',
          params: { coinCount: 5, addGoalGate: true },
        },
        {
          title: 'Sync 3D Hierarchy & Preview',
          titleAr: 'مزامنة شجرة الكائنات 3D',
          kind: 'logic',
          subtitle: 'Non-Destructive Layer Add',
          params: { autoAlign: true },
        },
      ],
      'Inject 3D Architecture',
      'إضافة الهياكل للمشهد 3D'
    ),
    run: (project, _c, p) => {
      const pattern = strParam(p, 'layoutPattern', 'parkour_stairs');
      const propCount = Math.max(2, Math.min(12, Math.round(numParam(p, 'propCount', 6))));
      const coinCount = Math.max(0, Math.min(10, Math.round(numParam(p, 'coinCount', 5))));
      const addGoalGate = boolParam(p, 'addGoalGate', true);

      const matStone = project.materials[1]?.id ?? project.materials[0]?.id ?? 'mat-concrete';
      const matSlate = project.materials[3]?.id ?? matStone;
      const matGold = project.materials[4]?.id ?? matStone;

      const kept = project.entities.filter((e) => !e.name.startsWith('Arch3D_'));
      const added: SceneEntity[] = [];

      for (let i = 0; i < propCount; i++) {
        if (pattern === 'parkour_stairs') {
          const plat = createPropEntity('platform', kept.length + i + 1, matSlate);
          plat.name = `Arch3D_Step_${i + 1}`;
          plat.transform.position = [
            Number((-4.5 + i * 1.8).toFixed(2)),
            Number((0.6 + i * 0.55).toFixed(2)),
            Number((Math.sin(i * 0.9) * 2.2).toFixed(2)),
          ];
          added.push(plat);
        } else if (pattern === 'fortress_grid') {
          const pil = createPropEntity('pillar', kept.length + i + 1, matStone);
          pil.name = `Arch3D_Pillar_${i + 1}`;
          const row = Math.floor(i / 2);
          const side = i % 2 === 0 ? -4.2 : 4.2;
          pil.transform.position = [side, 0, Number((-4 + row * 2.8).toFixed(2))];
          added.push(pil);
        } else if (pattern === 'obstacle_maze') {
          const crate = createPropEntity(i % 2 === 0 ? 'crate' : 'wall', kept.length + i + 1, matStone);
          crate.name = `Arch3D_Cover_${i + 1}`;
          const ang = (i / propCount) * Math.PI * 2;
          crate.transform.position = [Number((Math.cos(ang) * 4.2).toFixed(2)), 0, Number((Math.sin(ang) * 4.2).toFixed(2))];
          added.push(crate);
        } else {
          // ring
          const pil = createPropEntity('pillar', kept.length + i + 1, matSlate);
          pil.name = `Arch3D_Ring_${i + 1}`;
          const ang = (i / propCount) * Math.PI * 2;
          pil.transform.position = [Number((Math.cos(ang) * 5.2).toFixed(2)), 0, Number((Math.sin(ang) * 5.2).toFixed(2))];
          added.push(pil);
        }
      }

      for (let i = 0; i < coinCount; i++) {
        const c = createPropEntity('coin', kept.length + 50 + i, matGold);
        c.name = `Arch3D_Coin_${i + 1}`;
        c.collectible = true;
        c.scoreValue = 120;
        if (pattern === 'parkour_stairs') {
          c.transform.position = [
            Number((-4.5 + i * 1.8).toFixed(2)),
            Number((1.3 + i * 0.55).toFixed(2)),
            Number((Math.sin(i * 0.9) * 2.2).toFixed(2)),
          ];
        } else {
          const ang = (i / Math.max(1, coinCount)) * Math.PI * 2;
          c.transform.position = [Number((Math.cos(ang) * 3.1).toFixed(2)), 0.85, Number((Math.sin(ang) * 3.1).toFixed(2))];
        }
        added.push(c);
      }

      if (addGoalGate) {
        const arch = createPropEntity('arch', kept.length + 90, matGold);
        arch.name = 'Arch3D_GoalGate';
        arch.transform.position = [0, 0, -5.8];
        added.push(arch);
      }

      return {
        project: {
          ...project,
          entities: [...kept, ...added],
        },
        summary: `Added ${propCount} architectural 3D props (${pattern}) & ${coinCount} coins to current 3D Studio scene.`,
      };
    },
  },
  {
    id: 'wf-3d-studio-lighting-atmosphere',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Scene Builder: Cinematic Lighting, Sky & Fog',
    titleAr: 'إضاءة وجو 3D: تبديل السماء والضباب والإضاءة السينمائية',
    subtitle: 'Updates the active 3D scene sky, ground, volumetric fog, directional sunlight, and dual rim spotlights for instant mood shifts.',
    subtitleAr: 'يغيّر جو مشهد 3D الحالي (نيون ليلي، غروب ذهبي، مشاعل قلعة، قمر بارد، أو استوديو نهاري) مع إضاءة ثلاثية.',
    outputsLabel: '3D Mood + 2 Lights',
    actionLabel: 'Apply 3D Atmosphere',
    actionLabelAr: 'تطبيق جو وإضاءة 3D',
    ...build3DDag(
      'wf-3d-studio-lighting-atmosphere',
      '3D Sky & Fog Rig',
      'إعدادات السماء والضباب 3D',
      [
        {
          title: 'Select Lighting Mood Preset',
          titleAr: 'اختيار مزاج الإضاءة 3D',
          kind: 'light',
          subtitle: 'cyber_neon / sunset_golden / obsidian_torch / lunar_cold / daylight_studio',
          params: { atmosphereMood: 'cyber_neon', fogDensity: 0.016, lightIntensity: 28 },
        },
        {
          title: 'Mount Key & Rim Spotlights',
          titleAr: 'تثبيت كشافات الإضاءة الجانبية',
          kind: 'material',
          subtitle: '3-Point PBR Contrast',
          params: { ambientIntensity: 0.65 },
        },
        {
          title: 'Update Skybox & Ground Tint',
          titleAr: 'تحديث لون السماء والأرضية',
          kind: 'level',
          subtitle: 'Real-Time Three.js Env',
          params: { syncFog: true },
        },
      ],
      'Render 3D Atmosphere',
      'تطبيق الجو في المحرر 3D'
    ),
    run: (project, _c, p) => {
      const mood = strParam(p, 'atmosphereMood', 'cyber_neon');
      const fogDensity = Math.max(0, Math.min(0.05, numParam(p, 'fogDensity', 0.016)));
      const intensity = Math.max(5, Math.min(60, numParam(p, 'lightIntensity', 28)));

      const moodMap: Record<string, { sky: string; ground: string; ambient: number; key: string; rim: string }> = {
        cyber_neon: { sky: '#090D1A', ground: '#1E293B', ambient: 0.55, key: '#22D3EE', rim: '#EC4899' },
        sunset_golden: { sky: '#43142B', ground: '#78350F', ambient: 0.72, key: '#F59E0B', rim: '#FB7185' },
        obsidian_torch: { sky: '#181424', ground: '#2E2836', ambient: 0.58, key: '#F97316', rim: '#FACC15' },
        lunar_cold: { sky: '#070B19', ground: '#334155', ambient: 0.6, key: '#93C5FD', rim: '#38BDF8' },
        daylight_studio: { sky: '#DBEAFE', ground: '#E2E8F0', ambient: 0.98, key: '#FFFBEB', rim: '#60A5FA' },
      };
      const cfg = moodMap[mood] ?? moodMap.cyber_neon;

      const kept = project.entities.filter((e) => !e.name.startsWith('Mood3D_'));
      const keySpot = createLightEntity(kept.length + 1);
      keySpot.lightKind = 'spot';
      keySpot.name = 'Mood3D_KeySpot';
      keySpot.color = cfg.key;
      keySpot.intensity = intensity;
      keySpot.transform.position = [-5.5, 8.5, 4.5];

      const rimSpot = createLightEntity(kept.length + 2);
      rimSpot.lightKind = 'spot';
      rimSpot.name = 'Mood3D_RimSpot';
      rimSpot.color = cfg.rim;
      rimSpot.intensity = Math.round(intensity * 0.85);
      rimSpot.transform.position = [5.5, 7.5, -4.5];

      return {
        project: {
          ...project,
          skyColor: cfg.sky,
          groundColor: cfg.ground,
          fogDensity,
          ambientIntensity: cfg.ambient,
          entities: [...kept, keySpot, rimSpot],
        },
        summary: `Applied "${mood}" 3D atmosphere, sky/ground palette & dual cinematic spotlights.`,
      };
    },
  },
  {
    id: 'wf-3d-studio-camera-physics',
    category: 'studio3d',
    targetDimension: '3d',
    title: '3D Camera Rig & Gameplay Physics Calibrator',
    titleAr: 'ضبط كاميرا 3D وفيزياء الحركة والجاذبية',
    subtitle: 'Updates or creates the active 3D scene camera (follow, orbit, top_down, first_person) and tunes gravity, jump force & player speed.',
    subtitleAr: 'يضبط الكاميرا النشطة في ستوديو 3D (تتبع، مدارية، علوية، منظور أول) مع الجاذبية والقفز والسرعة.',
    outputsLabel: 'Camera Rig + Physics',
    actionLabel: 'Calibrate 3D Cam & Physics',
    actionLabelAr: 'ضبط كاميرا وفيزياء 3D',
    ...build3DDag(
      'wf-3d-studio-camera-physics',
      'Active Camera3D & Physics',
      'الكاميرا والفيزياء 3D',
      [
        {
          title: 'Set Camera Mode & Field of View',
          titleAr: 'تحديد وضع الكاميرا وزاوية الرؤية',
          kind: 'camera',
          subtitle: 'follow / perspective / overview',
          params: { cameraMode: 'follow', fov: 56 },
        },
        {
          title: 'Tune Gravity, Jump & Speed',
          titleAr: 'تعديل الجاذبية والقفز والسرعة',
          kind: 'physics',
          subtitle: 'Live Three.js Playtest Loop',
          params: { gravity: 9.81, jumpMultiplier: 1.25, playerSpeedMultiplier: 1.15 },
        },
        {
          title: 'Bind Active Camera ID',
          titleAr: 'تفعيل الكاميرا في المشهد',
          kind: 'logic',
          subtitle: 'POV & Drone Video Sync',
          params: { setActive: true },
        },
      ],
      'Commit 3D Rig Config',
      'اعتماد الكاميرا والفيزياء 3D'
    ),
    run: (project, _c, p) => {
      const rawCamMode = strParam(p, 'cameraMode', 'follow');
      const cameraMode: 'follow' | 'perspective' | 'overview' =
        rawCamMode === 'perspective' || rawCamMode === 'overview' ? rawCamMode : 'follow';
      const fov = Math.max(30, Math.min(100, Math.round(numParam(p, 'fov', 56))));
      const gravity = Math.max(1.5, Math.min(20, numParam(p, 'gravity', 9.81)));
      const jumpMultiplier = Math.max(0.5, Math.min(2.5, numParam(p, 'jumpMultiplier', 1.25)));
      const playerSpeedMultiplier = Math.max(0.5, Math.min(2.5, numParam(p, 'playerSpeedMultiplier', 1.15)));

      const posMap: Record<'follow' | 'perspective' | 'overview', [number, number, number]> = {
        follow: [0, 6.2, 11.5],
        perspective: [8.5, 6.8, 8.5],
        overview: [0, 15.5, 4.5],
      };

      const existingCam = project.entities.find((e) => e.kind === 'camera');
      const camEntity = existingCam
        ? {
            ...existingCam,
            cameraMode,
            fov,
            transform: { ...existingCam.transform, position: posMap[cameraMode] },
          }
        : (() => {
            const c = createCameraEntity(project.entities.length + 1);
            c.cameraMode = cameraMode;
            c.fov = fov;
            c.transform.position = posMap[cameraMode];
            return c;
          })();

      const nextEntities = existingCam
        ? project.entities.map((e) => (e.id === existingCam.id ? camEntity : e))
        : [...project.entities, camEntity];

      return {
        project: {
          ...project,
          activeCameraId: camEntity.id,
          entities: nextEntities,
          physics: {
            ...(project.physics ?? DEFAULT_3D_PHYSICS),
            gravity,
            jumpMultiplier,
            playerSpeedMultiplier,
          },
        },
        summary: `Configured 3D Camera (${cameraMode}, FOV ${fov}°) & Physics (g=${gravity}, jump=${jumpMultiplier}x, speed=${playerSpeedMultiplier}x).`,
      };
    },
  },
];
