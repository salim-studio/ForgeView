import {
  createCameraEntity,
  createCharacterEntity,
  createLightEntity,
  createPropEntity,
  makeUid,
} from './forgePresets';
import { STUDIO_2D_WORKFLOWS } from './platformer2dWorkflows';
import { STUDIO_3D_WORKFLOWS } from './studio3dWorkflows';
import { STRATEGY_WORKFLOWS } from './strategyWorkflows';
import { CUPHEAD_WORKFLOWS } from './cupheadWorkflows';
import { HOLLOW_WORKFLOWS } from './hollowWorkflows';
import { buildTenLevel3DGame } from './levelProgression';
import {
  ForgeProject,
  GameLevel,
  LogicRule,
  MaterialAsset,
  PhysicsConfig,
  SceneEntity,
} from '../types/forge';
import {
  LevelBlueprintPreset,
  WorkflowEdgeSpec,
  WorkflowNodeKind,
  WorkflowNodeSpec,
  WorkflowTemplate,
} from '../types/workflow';

export const DEFAULT_PHYSICS_CONFIG: PhysicsConfig = {
  gravity: 9.81,
  jumpMultiplier: 1.0,
  playerSpeedMultiplier: 1.0,
  bounciness: 0.15,
  colliderFriction: 0.6,
  enableRigidBodyDrag: true,
};

export function extractLevelFromProject(project: ForgeProject, id: string, name: string, theme = 'Custom'): GameLevel {
  const existing = project.levels?.find((l) => l.id === id);
  return {
    id,
    name,
    theme,
    skyColor: project.skyColor,
    groundColor: project.groundColor,
    fogDensity: project.fogDensity,
    ambientIntensity: project.ambientIntensity,
    activeCameraId: project.activeCameraId,
    entities: JSON.parse(JSON.stringify(project.entities)) as SceneEntity[],
    logicRules: JSON.parse(JSON.stringify(project.logicRules)) as LogicRule[],
    physics: project.physics ? { ...project.physics } : { ...DEFAULT_PHYSICS_CONFIG },
    levelMeta: project.activeLevelMeta ?? existing?.levelMeta,
  };
}

export function ensureProjectLevels(project: ForgeProject): {
  levels: GameLevel[];
  activeLevelId: string;
} {
  if (project.levels && project.levels.length > 0) {
    const activeId =
      project.activeLevelId && project.levels.some((l) => l.id === project.activeLevelId)
        ? project.activeLevelId
        : project.levels[0].id;
    const synced = project.levels.map((lvl) =>
      lvl.id === activeId
        ? extractLevelFromProject(project, lvl.id, lvl.name, lvl.theme)
        : lvl
    );
    return { levels: synced, activeLevelId: activeId };
  }
  const initial = extractLevelFromProject(project, 'level-1', 'Level 01: Main Stage', 'Core');
  return { levels: [initial], activeLevelId: initial.id };
}

export function switchProjectLevel(project: ForgeProject, targetLevelId: string): ForgeProject {
  const { levels } = ensureProjectLevels(project);
  const target = levels.find((l) => l.id === targetLevelId);
  if (!target) return { ...project, levels };
  return {
    ...project,
    levels,
    activeLevelId: target.id,
    activeLevelMeta: target.levelMeta,
    skyColor: target.skyColor,
    groundColor: target.groundColor,
    fogDensity: target.fogDensity,
    ambientIntensity: target.ambientIntensity,
    activeCameraId: target.activeCameraId,
    entities: JSON.parse(JSON.stringify(target.entities)) as SceneEntity[],
    logicRules: JSON.parse(JSON.stringify(target.logicRules)) as LogicRule[],
    physics: target.physics ? { ...target.physics } : { ...DEFAULT_PHYSICS_CONFIG },
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

interface DagStepInput {
  title: string;
  titleAr: string;
  kind: WorkflowNodeKind;
  subtitle: string;
  params: Record<string, string | number | boolean>;
}

/**
 * Generates a structured 4-node or 5-node Visual DAG topology (Input -> Parallel/Serial Nodes -> Output Commit)
 * so every single workflow across the library renders a rich visual node graph with real parameter payloads.
 */
function buildWorkflowDag(
  wfId: string,
  inputLabel: string,
  inputLabelAr: string,
  steps: DagStepInput[],
  outputLabel: string,
  outputLabelAr: string
): { nodes: WorkflowNodeSpec[]; edges: WorkflowEdgeSpec[] } {
  const nodes: WorkflowNodeSpec[] = [];
  const edges: WorkflowEdgeSpec[] = [];

  const inId = `${wfId}-in`;
  nodes.push({
    id: inId,
    title: inputLabel,
    titleAr: inputLabelAr,
    kind: 'input',
    subtitle: 'Active Level Context',
    params: { target: 'Active ForgeProject', undoSnapshot: true },
    x: 36,
    y: 132,
  });

  if (steps.length === 1) {
    const s = steps[0];
    const sid = `${wfId}-n1`;
    nodes.push({ ...s, id: sid, x: 310, y: 132 });
    edges.push({ id: `${wfId}-e1`, from: inId, to: sid, label: 'Trigger' });

    const outId = `${wfId}-out`;
    nodes.push({
      id: outId,
      title: outputLabel,
      titleAr: outputLabelAr,
      kind: 'output',
      subtitle: 'Commit 3D Viewport',
      params: { syncHierarchy: true, autoSave: true },
      x: 590,
      y: 132,
    });
    edges.push({ id: `${wfId}-e2`, from: sid, to: outId, label: 'Apply' });
    return { nodes, edges };
  }

  if (steps.length === 2) {
    const [a, b] = steps;
    const aid = `${wfId}-n1`;
    const bid = `${wfId}-n2`;
    nodes.push({ ...a, id: aid, x: 290, y: 52 });
    nodes.push({ ...b, id: bid, x: 290, y: 212 });
    edges.push({ id: `${wfId}-e1`, from: inId, to: aid, label: 'Branch A' });
    edges.push({ id: `${wfId}-e2`, from: inId, to: bid, label: 'Branch B' });

    const outId = `${wfId}-out`;
    nodes.push({
      id: outId,
      title: outputLabel,
      titleAr: outputLabelAr,
      kind: 'output',
      subtitle: 'Merge into 3D Scene',
      params: { syncHierarchy: true, autoSave: true },
      x: 570,
      y: 132,
    });
    edges.push({ id: `${wfId}-e3`, from: aid, to: outId, label: 'Inject' });
    edges.push({ id: `${wfId}-e4`, from: bid, to: outId, label: 'Bind' });
    return { nodes, edges };
  }

  // 3+ steps: parallel fan-out then merge node then final commit
  const [a, b, c] = steps;
  const aid = `${wfId}-n1`;
  const bid = `${wfId}-n2`;
  const cid = `${wfId}-n3`;
  nodes.push({ ...a, id: aid, x: 270, y: 46 });
  nodes.push({ ...b, id: bid, x: 270, y: 216 });
  nodes.push({ ...c, id: cid, x: 520, y: 132 });
  edges.push({ id: `${wfId}-e1`, from: inId, to: aid, label: 'Spawn' });
  edges.push({ id: `${wfId}-e2`, from: inId, to: bid, label: 'Configure' });
  edges.push({ id: `${wfId}-e3`, from: aid, to: cid, label: 'Link' });
  edges.push({ id: `${wfId}-e4`, from: bid, to: cid, label: 'Wire' });

  const outId = `${wfId}-out`;
  nodes.push({
    id: outId,
    title: outputLabel,
    titleAr: outputLabelAr,
    kind: 'output',
    subtitle: 'Commit 3D Viewport',
    params: { syncHierarchy: true, autoSave: true },
    x: 765,
    y: 132,
  });
  edges.push({ id: `${wfId}-e5`, from: cid, to: outId, label: 'Publish' });

  return { nodes, edges };
}

export const LEVEL_BLUEPRINT_PRESETS: LevelBlueprintPreset[] = [
  {
    id: 'lvl-neon-rooftop',
    name: 'Level 02: Neon Rooftop Run',
    nameAr: 'المستوى 02: أسطح النيون الليلية',
    theme: 'Cyberpunk',
    description: 'Night city sky, stepped glowing platforms, 2 fast patrol bots, and high-altitude coins.',
    build: (materials) => {
      const id = makeUid('lvl');
      const matId = materials[3]?.id ?? materials[0]?.id ?? 'mat-slate';
      const goldId = materials[4]?.id ?? materials[0]?.id ?? 'mat-gold';
      const player = createCharacterEntity('explorer', 1, materials[0]?.id ?? 'mat-cobalt');
      player.role = 'player';
      player.name = 'Runner Hero';
      player.transform.position = [-4.5, 0, 3.5];

      const bot1 = createCharacterEntity('robot', 2, matId);
      bot1.role = 'enemy';
      bot1.name = 'Rooftop Drone A';
      bot1.patrol = true;
      bot1.patrolRadius = 2.6;
      bot1.transform.position = [1, 0, -1];

      const bot2 = createCharacterEntity('robot', 3, matId);
      bot2.role = 'enemy';
      bot2.name = 'Rooftop Drone B';
      bot2.patrol = true;
      bot2.patrolRadius = 2.2;
      bot2.transform.position = [4, 0, 2];

      const p1 = createPropEntity('platform', 4, matId);
      p1.name = 'Neon Deck A';
      p1.transform.position = [-1.5, 0.8, 1.5];
      const p2 = createPropEntity('platform', 5, matId);
      p2.name = 'Neon Deck B';
      p2.transform.position = [2.2, 1.6, -0.5];

      const coin1 = createPropEntity('coin', 6, goldId);
      coin1.name = 'Cyber Core 1';
      coin1.collectible = true;
      coin1.scoreValue = 100;
      coin1.transform.position = [-1.5, 1.5, 1.5];

      const coin2 = createPropEntity('coin', 7, goldId);
      coin2.name = 'Cyber Core 2';
      coin2.collectible = true;
      coin2.scoreValue = 150;
      coin2.transform.position = [2.2, 2.3, -0.5];

      const light = createLightEntity(8);
      light.lightKind = 'spot';
      light.name = 'Neon Cyan Spot';
      light.color = '#38BDF8';
      light.intensity = 28;
      light.transform.position = [0, 7, 1];

      const cam = createCameraEntity(9);
      cam.name = 'Rooftop Follow Cam';
      cam.cameraMode = 'follow';
      cam.fov = 56;
      cam.transform.position = [-4.5, 5.5, 10.5];

      return {
        id,
        name: 'Level 02: Neon Rooftop Run',
        theme: 'Cyberpunk',
        skyColor: '#0F172A',
        groundColor: '#1E293B',
        fogDensity: 0.02,
        ambientIntensity: 0.55,
        activeCameraId: cam.id,
        entities: [player, bot1, bot2, p1, p2, coin1, coin2, light, cam],
        logicRules: [
          {
            id: makeUid('rule'),
            name: 'Welcome Rooftop Prompt',
            enabled: true,
            trigger: 'on_play_start',
            triggerParam: 'start',
            action: 'show_message',
            targetEntityId: player.id,
            actionValue: 'Level 02: Reach the Cyber Cores!',
          },
        ],
        physics: { ...DEFAULT_PHYSICS_CONFIG, jumpMultiplier: 1.18, playerSpeedMultiplier: 1.15 },
      };
    },
  },
  {
    id: 'lvl-dungeon-vault',
    name: 'Level 03: Obsidian Vault',
    nameAr: 'المستوى 03: قبو الأوبسيديان',
    theme: 'Fantasy',
    description: 'Ancient stone pillars, warm amber torchlights, knight sentinels, and vault treasures.',
    build: (materials) => {
      const id = makeUid('lvl');
      const stoneId = materials[1]?.id ?? 'mat-concrete';
      const goldId = materials[4]?.id ?? materials[0]?.id ?? 'mat-gold';
      const player = createCharacterEntity('knight', 1, materials[0]?.id ?? 'mat-cobalt');
      player.role = 'player';
      player.name = 'Vault Explorer';
      player.transform.position = [0, 0, 5];

      const guard = createCharacterEntity('knight', 2, stoneId);
      guard.role = 'enemy';
      guard.name = 'Vault Sentinel';
      guard.patrol = true;
      guard.patrolRadius = 3.2;
      guard.transform.position = [0, 0, -2];

      const arch = createPropEntity('arch', 3, stoneId);
      arch.name = 'Sanctum Gate';
      arch.transform.position = [0, 0, -5];

      const pilL = createPropEntity('pillar', 4, stoneId);
      pilL.transform.position = [-3.5, 0, 0];
      const pilR = createPropEntity('pillar', 5, stoneId);
      pilR.transform.position = [3.5, 0, 0];

      const relic = createPropEntity('coin', 6, goldId);
      relic.name = 'Crown Relic';
      relic.collectible = true;
      relic.scoreValue = 300;
      relic.transform.position = [0, 0.8, -3.8];

      const torch = createLightEntity(7);
      torch.lightKind = 'point';
      torch.name = 'Amber Brazier';
      torch.color = '#F59E0B';
      torch.intensity = 26;
      torch.transform.position = [0, 4.2, -1];

      const cam = createCameraEntity(8);
      cam.name = 'Vault Camera';
      cam.cameraMode = 'follow';
      cam.fov = 52;
      cam.transform.position = [0, 6, 11];

      return {
        id,
        name: 'Level 03: Obsidian Vault',
        theme: 'Fantasy',
        skyColor: '#1E1B2E',
        groundColor: '#332E3C',
        fogDensity: 0.018,
        ambientIntensity: 0.6,
        activeCameraId: cam.id,
        entities: [player, guard, arch, pilL, pilR, relic, torch, cam],
        logicRules: [],
        physics: { ...DEFAULT_PHYSICS_CONFIG, gravity: 10.5 },
      };
    },
  },
  {
    id: 'lvl-sunlit-meadow',
    name: 'Level 04: Sunlit Island Trials',
    nameAr: 'المستوى 04: جزيرة التجارب المشمسة',
    theme: 'Adventure',
    description: 'Bright daylight world with stylized trees, boulder maze, GT vehicle, and open camera.',
    build: (materials) => {
      const id = makeUid('lvl');
      const woodId = materials[2]?.id ?? materials[0]?.id ?? 'mat-timber';
      const goldId = materials[4]?.id ?? materials[0]?.id ?? 'mat-gold';
      const player = createCharacterEntity('explorer', 1, materials[0]?.id ?? 'mat-cobalt');
      player.role = 'player';
      player.name = 'Island Scout';
      player.transform.position = [-4, 0, 4];

      const tree1 = createPropEntity('tree', 2, woodId);
      tree1.transform.position = [-4.5, 0, -2.5];
      const tree2 = createPropEntity('tree', 3, woodId);
      tree2.transform.position = [4.5, 0, -3.5];
      const rock = createPropEntity('rock', 4, materials[1]?.id ?? woodId);
      rock.transform.position = [1.5, 0, 1];
      const car = createPropEntity('vehicle', 5, materials[0]?.id ?? woodId);
      car.name = 'Trail Rover';
      car.transform.position = [4, 0, 3.5];

      const coin = createPropEntity('coin', 6, goldId);
      coin.name = 'Sun Medallion';
      coin.collectible = true;
      coin.scoreValue = 200;
      coin.transform.position = [0, 0.8, -3];

      const sun = createLightEntity(7);
      sun.lightKind = 'directional';
      sun.name = 'Daylight Sun';
      sun.color = '#FFF7ED';
      sun.intensity = 2.0;
      sun.transform.position = [9, 14, 7];

      const cam = createCameraEntity(8);
      cam.name = 'Island Overview Cam';
      cam.cameraMode = 'follow';
      cam.fov = 55;
      cam.transform.position = [0, 6.5, 11.5];

      return {
        id,
        name: 'Level 04: Sunlit Island Trials',
        theme: 'Adventure',
        skyColor: '#DBEAFE',
        groundColor: '#D9F99D',
        fogDensity: 0.006,
        ambientIntensity: 0.95,
        activeCameraId: cam.id,
        entities: [player, tree1, tree2, rock, car, coin, sun, cam],
        logicRules: [],
        physics: { ...DEFAULT_PHYSICS_CONFIG },
      };
    },
  },
  {
    id: 'lvl-orbital-station',
    name: 'Level 05: Orbital Zero-G Station',
    nameAr: 'المستوى 05: المحطة المدارية (جاذبية منخفضة)',
    theme: 'Sci-Fi',
    description: 'Zero-G space deck with elevated catwalks, hovering security bots, and boosted jumps.',
    build: (materials) => {
      const id = makeUid('lvl');
      const slateId = materials[3]?.id ?? materials[0]?.id ?? 'mat-slate';
      const goldId = materials[4]?.id ?? slateId;
      const player = createCharacterEntity('explorer', 1, materials[0]?.id ?? 'mat-cobalt');
      player.role = 'player';
      player.name = 'Orbital Astronaut';
      player.jumpForce = 12.2;
      player.transform.position = [0, 0, 4.5];

      const deck1 = createPropEntity('platform', 2, slateId);
      deck1.name = 'Docking Catwalk A';
      deck1.transform.position = [-3, 1.1, 0];
      const deck2 = createPropEntity('platform', 3, slateId);
      deck2.name = 'Docking Catwalk B';
      deck2.transform.position = [3, 2.0, -1.5];

      const bot = createCharacterEntity('robot', 4, slateId);
      bot.name = 'Orbital Sentry';
      bot.role = 'enemy';
      bot.patrol = true;
      bot.patrolRadius = 3.0;
      bot.transform.position = [0, 0, -2.5];

      const cell = createPropEntity('coin', 5, goldId);
      cell.name = 'Fusion Cell';
      cell.collectible = true;
      cell.scoreValue = 250;
      cell.transform.position = [3, 2.8, -1.5];

      const cyanLight = createLightEntity(6);
      cyanLight.lightKind = 'point';
      cyanLight.color = '#22D3EE';
      cyanLight.intensity = 28;
      cyanLight.transform.position = [0, 6, 0];

      const cam = createCameraEntity(7);
      cam.name = 'Station Follow Cam';
      cam.cameraMode = 'follow';
      cam.fov = 60;
      cam.transform.position = [0, 5.5, 11];

      return {
        id,
        name: 'Level 05: Orbital Zero-G Station',
        theme: 'Sci-Fi',
        skyColor: '#020617',
        groundColor: '#1E293B',
        fogDensity: 0.015,
        ambientIntensity: 0.65,
        activeCameraId: cam.id,
        entities: [player, deck1, deck2, bot, cell, cyanLight, cam],
        logicRules: [],
        physics: {
          gravity: 4.2,
          jumpMultiplier: 1.55,
          playerSpeedMultiplier: 1.1,
          bounciness: 0.35,
          colliderFriction: 0.4,
          enableRigidBodyDrag: false,
        },
      };
    },
  },
  {
    id: 'lvl-canyon-rally',
    name: 'Level 06: Desert Canyon Rally',
    nameAr: 'المستوى 06: سباق الوادي الصحراوي',
    theme: 'Racing',
    description: 'Golden sunset canyon track with checkpoint gates, twin GT racers, and rocky hazards.',
    build: (materials) => {
      const id = makeUid('lvl');
      const woodId = materials[2]?.id ?? materials[0]?.id ?? 'mat-timber';
      const goldId = materials[4]?.id ?? woodId;
      const player = createCharacterEntity('explorer', 1, materials[0]?.id ?? 'mat-cobalt');
      player.role = 'player';
      player.name = 'Rally Driver';
      player.transform.position = [0, 0, 5];

      const car1 = createPropEntity('vehicle', 2, materials[0]?.id ?? woodId);
      car1.name = 'Apex Rally GT';
      car1.transform.position = [-2.2, 0, 2];
      const car2 = createPropEntity('vehicle', 3, materials[3]?.id ?? woodId);
      car2.name = 'Rival Coupe';
      car2.transform.position = [2.2, 0, 2];

      const gate = createPropEntity('arch', 4, materials[1]?.id ?? woodId);
      gate.name = 'Canyon Checkpoint';
      gate.transform.position = [0, 0, -4];

      const coin = createPropEntity('coin', 5, goldId);
      coin.name = 'Nitro Boost Core';
      coin.collectible = true;
      coin.scoreValue = 200;
      coin.transform.position = [0, 0.9, -4];

      const sun = createLightEntity(6);
      sun.lightKind = 'directional';
      sun.color = '#FDBA74';
      sun.intensity = 2.2;
      sun.transform.position = [-9, 7, 8];

      const cam = createCameraEntity(7);
      cam.name = 'Canyon Chase Cam';
      cam.cameraMode = 'follow';
      cam.fov = 62;
      cam.transform.position = [0, 5, 11];

      return {
        id,
        name: 'Level 06: Desert Canyon Rally',
        theme: 'Racing',
        skyColor: '#FDE7CC',
        groundColor: '#D6D3D1',
        fogDensity: 0.01,
        ambientIntensity: 0.9,
        activeCameraId: cam.id,
        entities: [player, car1, car2, gate, coin, sun, cam],
        logicRules: [],
        physics: { ...DEFAULT_PHYSICS_CONFIG, playerSpeedMultiplier: 1.35 },
      };
    },
  },
];

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: 'wf-end-to-end-full-game',
    category: 'gameplay',
    targetDimension: '3d',
    title: 'End-to-End Full Game Builder (Start → Finish 1→6)',
    titleAr: 'صناعة لعبة كاملة من البداية إلى النهاية (1 ← 6)',
    subtitle: 'Runs all 6 stages automatically: 2 playable levels, 3-point lighting, player hero, patrol enemies, collectibles, goal gate, dual cameras, and 4 logic rules.',
    subtitleAr: 'ينفذ المراحل الـ6 تلقائياً لبناء لعبة متكاملة بمستويين وإضاءة وبطل وأعداء وعملات وبوابة فوز وكاميرتين و4 قواعد لعب.',
    outputsLabel: '2 Levels · Hero · Squad · 4 Rules',
    actionLabel: 'Build Full Game (1→6)',
    actionLabelAr: 'توليد اللعبة كاملة (1←6)',
    ...buildWorkflowDag(
      'wf-end-to-end-full-game',
      '1→6 Concept & Multi-Level Plan',
      'خطة اللعبة الشاملة (1←6)',
      [
        {
          title: 'Stage 1-2: Levels, Theme & Lighting',
          titleAr: 'مرحلة 1-2: المستويات والجو والإضاءة',
          kind: 'level',
          subtitle: '2 Stages + Sun + Rim Lights',
          params: { theme: 'cyber_parkour', multiLevel: true },
        },
        {
          title: 'Stage 3: Hero, Enemies & Physics',
          titleAr: 'مرحلة 3: البطل والأعداء والفيزياء',
          kind: 'physics',
          subtitle: 'Player + Patrol Bots + Gravity',
          params: { enemies: 5, gravity: 8.8 },
        },
        {
          title: 'Stage 4-6: Collectibles, Cams & Rules',
          titleAr: 'مرحلة 4-6: العملات والكاميرات والقواعد',
          kind: 'logic',
          subtitle: 'Dual Cameras + 4 Interactive Rules',
          params: { coins: 7, speedMultiplier: 1.25 },
        },
      ],
      'Complete Game Ready',
      'اللعبة الكاملة جاهزة'
    ),
    run: (project, _c, p) => {
      const themeRaw = typeof p?.theme === 'string' ? p.theme : 'cyber_parkour';
      const validThemes: Synthesize3DTheme[] = [
        'space_colony',
        'knight_castle',
        'cyber_parkour',
        'volcano_arena',
        'desert_oasis',
      ];
      const theme: Synthesize3DTheme = validThemes.includes(themeRaw as Synthesize3DTheme)
        ? (themeRaw as Synthesize3DTheme)
        : 'cyber_parkour';
      const enemies = Math.max(2, Math.min(8, Math.round(Number(p?.enemies ?? 5))));
      const coins = Math.max(3, Math.min(10, Math.round(Number(p?.coins ?? 7))));
      const gravity = Math.max(1.5, Math.min(16, Number(p?.gravity ?? 8.8)));
      const speedMultiplier = Math.max(0.6, Math.min(2.2, Number(p?.speedMultiplier ?? 1.25)));
      const multiLevel = typeof p?.multiLevel === 'boolean' ? p.multiLevel : true;
      const heroArchetype: 'explorer' | 'knight' =
        theme === 'knight_castle' || theme === 'volcano_arena' ? 'knight' : 'explorer';
      const title = `Complete ${theme.replace(/_/g, ' ')} Game`;

      const next = synthesize3DGameFromSpec(project, {
        title,
        theme,
        heroArchetype,
        enemyCount: enemies,
        coinCount: coins,
        gravity,
        jumpMultiplier: theme === 'space_colony' ? 1.55 : 1.25,
        speedMultiplier,
        multiLevel,
      });
      return {
        project: next,
        summary: `Built Complete 10-Level Game "${title}" (10 Biomes · 10 Weapons · Hero Evolution Lv1→10 · Bosses Lv5 & Lv10 · Music & VFX).`,
      };
    },
  },
  ...STUDIO_3D_WORKFLOWS,
  ...STUDIO_2D_WORKFLOWS,
  ...STRATEGY_WORKFLOWS,
  ...CUPHEAD_WORKFLOWS,
  ...HOLLOW_WORKFLOWS,
  // =========================================================================
  // 1) LEVELS & WORLD
  // =========================================================================
  {
    id: 'wf-add-level-rooftop',
    category: 'levels',
    title: 'Add New Playable Level (Neon Rooftop)',
    titleAr: 'إضافة مستوى جديد (أسطح النيون)',
    subtitle: 'Appends Level 02 with its own sky, platforms, drone enemies, coins, and switches straight into it.',
    subtitleAr: 'يضيف مستوى ثانياً متكاملاً بالمنصات والأعداء والعملات وينقلك إليه فوراً.',
    outputsLabel: '+1 Level · +9 Entities · +1 Rule',
    actionLabel: 'Add & Switch Level',
    actionLabelAr: 'إضافة وتشغيل المستوى',
    ...buildWorkflowDag(
      'wf-add-level-rooftop',
      'Project Level Registry',
      'سجل مستويات اللعبة',
      [
        {
          title: 'Generate Rooftop Geometry',
          titleAr: 'توليد منصات النيون',
          kind: 'level',
          subtitle: '2 Platforms · 2 Drones · 2 Cores',
          params: { skyColor: '#0F172A', fogDensity: 0.02, enemies: 2 },
        },
        {
          title: 'Setup Rooftop Physics & Cam',
          titleAr: 'ضبط فيزياء وكاميرا المستوى',
          kind: 'physics',
          subtitle: 'Jump 1.18x · Speed 1.15x',
          params: { jumpMultiplier: 1.18, cameraFov: 56, spotLight: '#38BDF8' },
        },
        {
          title: 'Register & Switch Level',
          titleAr: 'تسجيل وتفعيل المستوى',
          kind: 'logic',
          subtitle: 'on_play_start banner rule',
          params: { switchActiveLevel: true },
        },
      ],
      'Activate Neon Level',
      'تفعيل مستوى النيون'
    ),
    run: (project) => {
      const { levels } = ensureProjectLevels(project);
      const nextLvl = LEVEL_BLUEPRINT_PRESETS[0].build(project.materials);
      nextLvl.name = `Level 0${levels.length + 1}: Neon Rooftop`;
      const updated = switchProjectLevel({ ...project, levels: [...levels, nextLvl] }, nextLvl.id);
      return {
        project: updated,
        summary: `Created and activated "${nextLvl.name}" (${levels.length + 1} levels total).`,
      };
    },
  },
  {
    id: 'wf-add-level-vault',
    category: 'levels',
    title: 'Add Obsidian Vault Dungeon Level',
    titleAr: 'إضافة مستوى قبو الأوبسيديان الأثري',
    subtitle: 'Creates a dark fantasy dungeon stage with stone pillars, Sanctum Gate, sentinel knight & amber brazier.',
    subtitleAr: 'يضيف مرحلة سرداب خيالي بأعمدة حجرية وحارس ومصابيح دافئة.',
    outputsLabel: '+1 Level · +8 Entities',
    actionLabel: 'Add Vault Level',
    actionLabelAr: 'إضافة مستوى القبو',
    ...buildWorkflowDag(
      'wf-add-level-vault',
      'Level Blueprint Bank',
      'بنك قوالب المستويات',
      [
        {
          title: 'Build Sanctum Pillars & Arch',
          titleAr: 'بناء الأعمدة والبوابة الحجرية',
          kind: 'level',
          subtitle: 'Archway + Twin Pillars',
          params: { theme: 'Fantasy', skyColor: '#1E1B2E', ground: '#332E3C' },
        },
        {
          title: 'Amber Brazier + Sentinel AI',
          titleAr: 'إضاءة الشعلة وحارس القبو',
          kind: 'light',
          subtitle: 'Point #F59E0B · Knight Sentinel',
          params: { patrolRadius: 3.2, relicScore: 300 },
        },
      ],
      'Load Vault Stage',
      'تشغيل مستوى القبو'
    ),
    run: (project) => {
      const { levels } = ensureProjectLevels(project);
      const nextLvl = LEVEL_BLUEPRINT_PRESETS[1].build(project.materials);
      nextLvl.name = `Level 0${levels.length + 1}: Obsidian Vault`;
      const updated = switchProjectLevel({ ...project, levels: [...levels, nextLvl] }, nextLvl.id);
      return {
        project: updated,
        summary: `Created and activated "${nextLvl.name}".`,
      };
    },
  },
  {
    id: 'wf-add-level-zerog',
    category: 'levels',
    title: 'Add Orbital Zero-G Space Station Level',
    titleAr: 'إضافة مستوى المحطة الفضائية (Zero-G)',
    subtitle: 'Appends an orbital sci-fi level tuned with 4.2 m/s² low gravity and high-jump catwalks.',
    subtitleAr: 'مرحلة خيال علمي بجاذبية فضائية منخفضة ومنصات مرتفعة.',
    outputsLabel: '+1 Sci-Fi Level · Low-G Physics',
    actionLabel: 'Add Space Station',
    actionLabelAr: 'إضافة المحطة المدارية',
    ...buildWorkflowDag(
      'wf-add-level-zerog',
      'Level Blueprint Bank',
      'بنك قوالب المستويات',
      [
        {
          title: 'Docking Catwalks & Sentry',
          titleAr: 'ممرات المحطة والحارس الآلي',
          kind: 'level',
          subtitle: 'Elevated Decks + Fusion Cell',
          params: { skyColor: '#020617', catwalks: 2 },
        },
        {
          title: 'Zero-G Physics Profile',
          titleAr: 'ضبط فيزياء انعدام الجاذبية',
          kind: 'physics',
          subtitle: 'Gravity 4.2 · Jump 1.55x',
          params: { gravity: 4.2, jumpMultiplier: 1.55, bounciness: 0.35 },
        },
      ],
      'Launch Orbital Level',
      'تشغيل المحطة المدارية'
    ),
    run: (project) => {
      const { levels } = ensureProjectLevels(project);
      const nextLvl = LEVEL_BLUEPRINT_PRESETS[3].build(project.materials);
      nextLvl.name = `Level 0${levels.length + 1}: Orbital Station`;
      const updated = switchProjectLevel({ ...project, levels: [...levels, nextLvl] }, nextLvl.id);
      return {
        project: updated,
        summary: `Created and activated "${nextLvl.name}" with 4.2 m/s² Zero-G physics.`,
      };
    },
  },
  {
    id: 'wf-parkour-course',
    category: 'levels',
    title: 'Build 5-Step Parkour Obstacle Course',
    titleAr: 'بناء مسار باركور تصاعدي من 5 منصات',
    subtitle: 'Spawns 5 ascending platforms with collectible coins crowning the summit.',
    subtitleAr: 'ينشئ 5 منصات متدرجة الارتفاع مع مكافآت ذهبية في القمة.',
    outputsLabel: '+5 Platforms · +3 Coins',
    actionLabel: 'Build Parkour',
    actionLabelAr: 'بناء الباركور',
    ...buildWorkflowDag(
      'wf-parkour-course',
      'Scene Ground Plane',
      'أرضية المشهد',
      [
        {
          title: 'Array 5 Ascending Steps',
          titleAr: 'توليد 5 منصات متدرجة',
          kind: 'prop',
          subtitle: 'Stepped Y+0.75m Progression',
          params: { count: 5, stepY: 0.75, scaleX: 1.4 },
        },
        {
          title: 'Crown Summit Collectibles',
          titleAr: 'توزيع عملات القمة',
          kind: 'prop',
          subtitle: '3 Collectible Gold Coins',
          params: { scoreValue: 100, offsetY: 0.85 },
        },
      ],
      'Inject Parkour Course',
      'إضافة مسار الباركور'
    ),
    run: (project) => {
      const matId = project.materials[0]?.id ?? 'mat-cobalt';
      const goldId = project.materials[4]?.id ?? matId;
      const added: SceneEntity[] = [];
      for (let i = 0; i < 5; i++) {
        const plat = createPropEntity('platform', project.entities.length + added.length + 1, matId);
        plat.name = `Parkour Step ${i + 1}`;
        plat.transform.position = [Number((-4 + i * 2.1).toFixed(1)), Number((0.6 + i * 0.75).toFixed(2)), -2.5];
        plat.transform.scale = [1.4, 0.4, 1.4];
        added.push(plat);
        if (i % 2 === 0) {
          const c = createPropEntity('coin', project.entities.length + added.length + 1, goldId);
          c.name = `Summit Coin ${i + 1}`;
          c.collectible = true;
          c.scoreValue = 100;
          c.transform.position = [plat.transform.position[0], plat.transform.position[1] + 0.85, plat.transform.position[2]];
          added.push(c);
        }
      }
      return {
        project: { ...project, entities: [...project.entities, ...added] },
        summary: 'Built 5 ascending parkour platforms with 3 elevated collectibles.',
      };
    },
  },
  {
    id: 'wf-arena-perimeter',
    category: 'levels',
    title: 'Build Arena Perimeter Walls & Corner Towers',
    titleAr: 'بناء أسوار الساحة وأبراج الزوايا الأربع',
    subtitle: 'Frames the playable arena with 4 boundary walls and 4 tall corner pillars.',
    subtitleAr: 'يحيط الساحة بـ 4 جدران حدودية و4 أعمدة زوايا هندسية.',
    outputsLabel: '+4 Walls · +4 Pillars',
    actionLabel: 'Build Perimeter',
    actionLabelAr: 'بناء الأسوار',
    ...buildWorkflowDag(
      'wf-arena-perimeter',
      'Arena Bounds [-8..+8]',
      'حدود الساحة',
      [
        {
          title: 'Extrude 4 Perimeter Walls',
          titleAr: 'بناء 4 جدران محيطية',
          kind: 'prop',
          subtitle: 'N/S/E/W Concrete Barriers',
          params: { radius: 8.5, wallScaleX: 3.2 },
        },
        {
          title: 'Anchor 4 Corner Pillars',
          titleAr: 'تثبيت 4 أعمدة زوايا',
          kind: 'prop',
          subtitle: 'Symmetrical Corner Towers',
          params: { towers: 4, scaleY: 1.6 },
        },
      ],
      'Frame Playable Arena',
      'تأطير الساحة'
    ),
    run: (project) => {
      const matId = project.materials[1]?.id ?? project.materials[0]?.id ?? 'mat-concrete';
      const added: SceneEntity[] = [];
      const wallDefs: [string, [number, number, number], [number, number, number]][] = [
        ['North Wall', [0, 0, -8.5], [0, 0, 0]],
        ['South Wall', [0, 0, 8.5], [0, 0, 0]],
        ['West Wall', [-8.5, 0, 0], [0, 90, 0]],
        ['East Wall', [8.5, 0, 0], [0, 90, 0]],
      ];
      wallDefs.forEach(([name, pos, rot], i) => {
        const w = createPropEntity('wall', project.entities.length + i + 1, matId);
        w.name = name;
        w.transform.position = pos;
        w.transform.rotation = rot;
        w.transform.scale = [3.2, 1.2, 1];
        added.push(w);
      });
      const corners: [number, number][] = [[-8.2, -8.2], [8.2, -8.2], [-8.2, 8.2], [8.2, 8.2]];
      corners.forEach(([x, z], i) => {
        const p = createPropEntity('pillar', project.entities.length + added.length + i + 1, matId);
        p.name = `Corner Tower ${i + 1}`;
        p.transform.position = [x, 0, z];
        p.transform.scale = [1.3, 1.6, 1.3];
        added.push(p);
      });
      return {
        project: { ...project, entities: [...project.entities, ...added] },
        summary: 'Built 4 perimeter boundary walls and 4 corner towers around the arena.',
      };
    },
  },
  {
    id: 'wf-level-exit-portal',
    category: 'levels',
    title: 'Add Level Goal Gate & Victory Rule',
    titleAr: 'إضافة بوابة نهاية المستوى وقاعدة الفوز',
    subtitle: 'Places an Archway goal portal + glowing orb pickup that awards +500 score and triggers victory message.',
    subtitleAr: 'يضع بوابة نهاية المستوى مع جائزة نقاط ورسالة إتمام المرحلة.',
    outputsLabel: '+1 Arch · +1 Goal Coin · +1 Rule',
    actionLabel: 'Place Goal Gate',
    actionLabelAr: 'إضافة بوابة النهاية',
    ...buildWorkflowDag(
      'wf-level-exit-portal',
      'Level End Coordinates',
      'نقطة نهاية المرحلة',
      [
        {
          title: 'Spawn Sanctum Archway',
          titleAr: 'إنشاء بوابة العبور',
          kind: 'prop',
          subtitle: 'Arch Mesh at [0, 0, -6]',
          params: { propKind: 'arch', z: -6 },
        },
        {
          title: 'Place Victory Orb (+500)',
          titleAr: 'وضع جوهرة الفوز',
          kind: 'prop',
          subtitle: 'Collectible Trigger Core',
          params: { scoreValue: 500, collectible: true },
        },
        {
          title: 'Bind on_collect Victory Rule',
          titleAr: 'ربط قاعدة النصر التلقائية',
          kind: 'logic',
          subtitle: 'Show Stage Cleared Banner',
          params: { trigger: 'on_collect', action: 'show_message' },
        },
      ],
      'Lock Level Goal Loop',
      'اعتماد هدف المستوى'
    ),
    run: (project) => {
      const matId = project.materials[1]?.id ?? project.materials[0]?.id ?? 'mat-concrete';
      const goldId = project.materials[4]?.id ?? matId;
      const arch = createPropEntity('arch', project.entities.length + 1, matId);
      arch.name = 'Level Exit Gate';
      arch.transform.position = [0, 0, -6];

      const orb = createPropEntity('coin', project.entities.length + 2, goldId);
      orb.name = 'Victory Orb';
      orb.collectible = true;
      orb.scoreValue = 500;
      orb.transform.position = [0, 1.1, -6];

      const rule: LogicRule = {
        id: makeUid('rule'),
        name: 'Level Complete Banner',
        enabled: true,
        trigger: 'on_collect',
        triggerParam: orb.id,
        action: 'show_message',
        targetEntityId: orb.id,
        actionValue: 'Stage Cleared! +500 Bonus',
      };
      return {
        project: {
          ...project,
          entities: [...project.entities, arch, orb],
          logicRules: [...project.logicRules, rule],
        },
        summary: 'Added Level Exit Gate, Victory Orb (+500), and completion message rule.',
      };
    },
  },

  // =========================================================================
  // 2) CHARACTERS & AI
  // =========================================================================
  {
    id: 'wf-player-hero-rig',
    category: 'characters',
    title: 'Spawn Player Hero + Follow Camera',
    titleAr: 'إضافة بطل اللاعب مع كاميرا متابعة',
    subtitle: 'Creates a Player-controlled Explorer rig with Mecanim Animator and sets a Follow Camera active.',
    subtitleAr: 'يضيف شخصية البطل القابلة للتحكم بـ WASD مع ربط كاميرا متابعة تلقائية.',
    outputsLabel: '+1 Player · +1 Follow Cam',
    actionLabel: 'Spawn Hero Rig',
    actionLabelAr: 'إضافة البطل',
    ...buildWorkflowDag(
      'wf-player-hero-rig',
      'Character Rig Template',
      'قالب هيكل الشخصية',
      [
        {
          title: 'Instantiate Explorer Hero',
          titleAr: 'إنشاء بطل المستكشف',
          kind: 'character',
          subtitle: 'WASD + Sprint + Jump Rig',
          params: { role: 'player', moveSpeed: 5.5, jumpForce: 9.0 },
        },
        {
          title: 'Mount 3rd-Person Follow Cam',
          titleAr: 'تركيب كاميرا التتبع',
          kind: 'camera',
          subtitle: 'Active Follow Camera FOV 56',
          params: { mode: 'follow', fov: 56 },
        },
      ],
      'Playable Hero Ready',
      'البطل جاهز للتحكم'
    ),
    run: (project) => {
      const hero = createCharacterEntity('explorer', project.entities.length + 1, project.materials[0]?.id ?? 'mat-cobalt');
      hero.role = 'player';
      hero.name = 'Player Hero';
      hero.moveSpeed = 5.5;
      hero.jumpForce = 9.0;
      hero.transform.position = [0, 0, 3.5];

      const cam = createCameraEntity(project.entities.length + 2);
      cam.name = 'Hero Follow Cam';
      cam.cameraMode = 'follow';
      cam.fov = 56;
      cam.transform.position = [0, 5.5, 10];

      return {
        project: {
          ...project,
          activeCameraId: cam.id,
          entities: [...project.entities, hero, cam],
        },
        summary: 'Spawned Player Hero and activated Hero Follow Cam.',
      };
    },
  },
  {
    id: 'wf-enemy-patrol-squad',
    category: 'characters',
    title: 'Add Patrol Enemy Squad (3 Bots)',
    titleAr: 'إضافة فرقة أعداء بدوريات تلقائية (3 روبوتات)',
    subtitle: 'Spawns 3 patrolling Robot units in tactical formation with Mecanim patrol radii.',
    subtitleAr: 'ينشر 3 روبوتات معادية تتحرك في دوريات مستمرة داخل المشهد.',
    outputsLabel: '+3 Patrol Enemies',
    actionLabel: 'Spawn Squad',
    actionLabelAr: 'نشر الفرقة',
    ...buildWorkflowDag(
      'wf-enemy-patrol-squad',
      'Enemy AI Spawner',
      'مولد الذكاء الاصطناعي',
      [
        {
          title: 'Deploy 3 Robot Units',
          titleAr: 'نشر 3 وحدات روبوتية',
          kind: 'character',
          subtitle: 'Triangle Formation [-3.5..3.5]',
          params: { archetype: 'robot', count: 3, role: 'enemy' },
        },
        {
          title: 'Attach Mecanim Patrol Loop',
          titleAr: 'تفعيل دوريات Mecanim',
          kind: 'logic',
          subtitle: 'Patrol Radius 2.4m · Speed 3.2',
          params: { patrol: true, patrolRadius: 2.4, accent: '#EF4444' },
        },
      ],
      'Activate Enemy Squad',
      'تفعيل فرقة الأعداء'
    ),
    run: (project) => {
      const matId = project.materials[3]?.id ?? project.materials[0]?.id ?? 'mat-slate';
      const coords: [number, number][] = [[-3.5, -2.5], [0, -4], [3.5, -2.5]];
      const bots = coords.map(([x, z], idx) => {
        const b = createCharacterEntity('robot', project.entities.length + idx + 1, matId);
        b.name = `Patrol Bot ${idx + 1}`;
        b.role = 'enemy';
        b.patrol = true;
        b.patrolRadius = 2.4;
        b.moveSpeed = 3.2;
        b.accentColor = '#EF4444';
        b.transform.position = [x, 0, z];
        return b;
      });
      return {
        project: { ...project, entities: [...project.entities, ...bots] },
        summary: 'Spawned 3 patrolling Robot enemies in formation.',
      };
    },
  },
  {
    id: 'wf-boss-guardian',
    category: 'characters',
    title: 'Spawn Armored Titan Boss + Spotlight',
    titleAr: 'إضافة زعيم المرحلة المدرع (Titan Boss)',
    subtitle: 'Creates a 1.85x scaled Knight Boss with dramatic crimson spotlight and defeat click trigger.',
    subtitleAr: 'يضيف شخصية زعيم عملاقة بحجم مضاعف مع كشاف درامي وقاعدة تفاعل.',
    outputsLabel: '+1 Boss · +1 Spot · +1 Rule',
    actionLabel: 'Spawn Boss',
    actionLabelAr: 'استدعاء الزعيم',
    ...buildWorkflowDag(
      'wf-boss-guardian',
      'Boss Encounter Slot',
      'نقطة مواجهة الزعيم',
      [
        {
          title: 'Scale Titan Knight (1.85x)',
          titleAr: 'تكبير الفارس العملاق',
          kind: 'character',
          subtitle: 'Patrol Radius 2.0m · Crimson',
          params: { scale: 1.85, role: 'enemy', accent: '#DC2626' },
        },
        {
          title: 'Overhead Boss Spotlight',
          titleAr: 'كشاف إضاءة الزعيم',
          kind: 'light',
          subtitle: 'Spot #FCA5A5 Intensity 32',
          params: { lightKind: 'spot', intensity: 32 },
        },
        {
          title: 'Bind Challenge Message',
          titleAr: 'ربط رسالة التحدي',
          kind: 'logic',
          subtitle: 'Click Boss -> Alert Banner',
          params: { trigger: 'on_entity_click' },
        },
      ],
      'Lock Boss Encounter',
      'تفعيل مواجهة الزعيم'
    ),
    run: (project) => {
      const matId = project.materials[3]?.id ?? project.materials[0]?.id ?? 'mat-slate';
      const boss = createCharacterEntity('knight', project.entities.length + 1, matId);
      boss.name = 'Obsidian Titan Boss';
      boss.role = 'enemy';
      boss.patrol = true;
      boss.patrolRadius = 2.0;
      boss.moveSpeed = 2.4;
      boss.accentColor = '#DC2626';
      boss.transform.position = [0, 0, -4.5];
      boss.transform.scale = [1.85, 1.85, 1.85];

      const spot = createLightEntity(project.entities.length + 2);
      spot.lightKind = 'spot';
      spot.name = 'Boss Arena Spot';
      spot.color = '#FCA5A5';
      spot.intensity = 32;
      spot.transform.position = [0, 8, -4.5];

      const rule: LogicRule = {
        id: makeUid('rule'),
        name: 'Titan Boss Taunt',
        enabled: true,
        trigger: 'on_entity_click',
        triggerParam: boss.id,
        action: 'show_message',
        targetEntityId: boss.id,
        actionValue: 'Titan Boss engaged! Strike its weak spot!',
      };
      return {
        project: {
          ...project,
          entities: [...project.entities, boss, spot],
          logicRules: [...project.logicRules, rule],
        },
        summary: 'Spawned Obsidian Titan Boss with overhead spotlight and encounter rule.',
      };
    },
  },
  {
    id: 'wf-companion-drone',
    category: 'characters',
    title: 'Add Friendly Companion Helper Drone',
    titleAr: 'إضافة درون مرافق صديق للاعب',
    subtitle: 'Adds a compact floating cyan scout drone NPC that orbits near the player spawn.',
    subtitleAr: 'يضيف درون استكشاف صغير صديق يرافق اللاعب ويدور حوله.',
    outputsLabel: '+1 Companion Drone',
    actionLabel: 'Add Companion',
    actionLabelAr: 'إضافة المرافق',
    ...buildWorkflowDag(
      'wf-companion-drone',
      'Player Spawn Anchor',
      'موقع انطلاق اللاعب',
      [
        {
          title: 'Spawn Mini Scout Drone',
          titleAr: 'توليد الدرون المصغر',
          kind: 'character',
          subtitle: 'Scale 0.65x · Floating Y=1.2',
          params: { role: 'npc', scale: 0.65, patrolRadius: 1.8 },
        },
        {
          title: 'Assign Cobalt Telemetry Accent',
          titleAr: 'تلوين وإضاءة الدرون',
          kind: 'material',
          subtitle: 'Cyan Accent #06B6D4',
          params: { accentColor: '#06B6D4' },
        },
      ],
      'Attach Companion',
      'إلحاق المرافق بالمشهد'
    ),
    run: (project) => {
      const drone = createCharacterEntity('robot', project.entities.length + 1, project.materials[0]?.id ?? 'mat-cobalt');
      drone.name = 'Buddy Scout Drone';
      drone.role = 'npc';
      drone.patrol = true;
      drone.patrolRadius = 1.8;
      drone.moveSpeed = 4.2;
      drone.accentColor = '#06B6D4';
      drone.transform.position = [1.8, 0.8, 2.8];
      drone.transform.scale = [0.65, 0.65, 0.65];
      return {
        project: { ...project, entities: [...project.entities, drone] },
        summary: 'Added Buddy Scout Drone friendly NPC companion.',
      };
    },
  },
  {
    id: 'wf-quest-npc',
    category: 'characters',
    title: 'Add Interactive Quest NPC + Dialogue',
    titleAr: 'إضافة شخصية NPC تفاعلية مع حوار عند النقر',
    subtitle: 'Adds a friendly Knight NPC and binds a click trigger displaying quest instructions.',
    subtitleAr: 'يضيف شخصية فارس صديقة مع قاعدة إظهار رسالة مهمة عند النقر عليها.',
    outputsLabel: '+1 Knight NPC · +1 Click Rule',
    actionLabel: 'Add Quest NPC',
    actionLabelAr: 'إضافة شخصية المهمة',
    ...buildWorkflowDag(
      'wf-quest-npc',
      'NPC Spawn Point',
      'نقطة ظهور الشخصية',
      [
        {
          title: 'Create Elder Guardian NPC',
          titleAr: 'إنشاء الحارس الحكيم',
          kind: 'character',
          subtitle: 'Friendly Knight · Emerald Accent',
          params: { role: 'npc', archetype: 'knight', accent: '#10B981' },
        },
        {
          title: 'Bind Click-to-Talk Rule',
          titleAr: 'ربط الحوار عند النقر',
          kind: 'logic',
          subtitle: 'on_entity_click -> Quest Banner',
          params: { trigger: 'on_entity_click', action: 'show_message' },
        },
      ],
      'Enable Quest Giver',
      'تفعيل مانح المهمة'
    ),
    run: (project) => {
      const npc = createCharacterEntity('knight', project.entities.length + 1, project.materials[0]?.id ?? 'mat-cobalt');
      npc.name = 'Elder Guardian';
      npc.role = 'npc';
      npc.patrol = false;
      npc.accentColor = '#10B981';
      npc.transform.position = [-2.5, 0, 2.2];

      const rule: LogicRule = {
        id: makeUid('rule'),
        name: 'Guardian Dialogue',
        enabled: true,
        trigger: 'on_entity_click',
        triggerParam: npc.id,
        action: 'show_message',
        targetEntityId: npc.id,
        actionValue: 'Quest: Collect all Golden Cores to unlock the gate!',
      };
      return {
        project: {
          ...project,
          entities: [...project.entities, npc],
          logicRules: [...project.logicRules, rule],
        },
        summary: 'Added Elder Guardian NPC with click-to-talk quest rule.',
      };
    },
  },

  // =========================================================================
  // 3) PROPS & COLLECTIBLES
  // =========================================================================
  {
    id: 'wf-coin-ring',
    category: 'props',
    title: 'Ring of 6 Collectible Gold Coins',
    titleAr: 'حلقة من 6 عملات ذهبية قابلة للجمع',
    subtitle: 'Generates 6 glowing collectible coins in a symmetric circle around the arena center.',
    subtitleAr: 'يرتب 6 عملات ذهبية متوهجة بشكل دائري مع نقاط تلقائية.',
    outputsLabel: '+6 Collectible Coins',
    actionLabel: 'Spawn Coin Ring',
    actionLabelAr: 'إضافة حلقة العملات',
    ...buildWorkflowDag(
      'wf-coin-ring',
      'Polar Ring Generator',
      'مولد التوزيع الدائري',
      [
        {
          title: 'Compute 6 Polar Coordinates',
          titleAr: 'حساب 6 مواقع دائرية',
          kind: 'prop',
          subtitle: 'Radius 4.2m · 60° Intervals',
          params: { radius: 4.2, count: 6, y: 0.75 },
        },
        {
          title: 'Enable Pickup Colliders (+100)',
          titleAr: 'تفعيل الالتقاط والنقاط',
          kind: 'logic',
          subtitle: 'Collectible Score +100 Each',
          params: { collectible: true, scoreValue: 100 },
        },
      ],
      'Populate Coin Ring',
      'نشر حلقة العملات'
    ),
    run: (project) => {
      const goldId = project.materials[4]?.id ?? project.materials[0]?.id ?? 'mat-gold';
      const coins: SceneEntity[] = Array.from({ length: 6 }).map((_, i) => {
        const ang = (i / 6) * Math.PI * 2;
        const c = createPropEntity('coin', project.entities.length + i + 1, goldId);
        c.name = `Gold Ring Coin ${i + 1}`;
        c.collectible = true;
        c.scoreValue = 100;
        c.transform.position = [Number((Math.cos(ang) * 4.2).toFixed(2)), 0.75, Number((Math.sin(ang) * 4.2).toFixed(2))];
        return c;
      });
      return {
        project: { ...project, entities: [...project.entities, ...coins] },
        summary: 'Spawned 6 collectible Gold Coins in a 4.2m ring.',
      };
    },
  },
  {
    id: 'wf-tactical-cover',
    category: 'props',
    title: 'Build Tactical Crate & Wall Cover',
    titleAr: 'بناء متاريس وجدران تكتيكية في الساحة',
    subtitle: 'Places balanced walls, pillars, and wooden crates for shooter or stealth cover.',
    subtitleAr: 'يوزع جدراناً وأعمدة وصناديق لتغطية القتال والحركة.',
    outputsLabel: '+5 Architecture Props',
    actionLabel: 'Place Cover Set',
    actionLabelAr: 'وضع المتاريس',
    ...buildWorkflowDag(
      'wf-tactical-cover',
      'Combat Layout Grid',
      'شبكة التغطية التكتيكية',
      [
        {
          title: 'Spawn Concrete Walls & Pillar',
          titleAr: 'وضع الجدران والعمود الأوسط',
          kind: 'prop',
          subtitle: '2 Side Walls + Center Pillar',
          params: { material: 'Concrete', walls: 2, pillars: 1 },
        },
        {
          title: 'Place Timber Cover Crates',
          titleAr: 'توزيع الصناديق الخشبية',
          kind: 'prop',
          subtitle: '2 Forward Cover Crates',
          params: { material: 'Timber', crates: 2 },
        },
      ],
      'Commit Cover Props',
      'اعتماد المتاريس'
    ),
    run: (project) => {
      const concreteId = project.materials[1]?.id ?? 'mat-concrete';
      const woodId = project.materials[2]?.id ?? concreteId;
      const w1 = createPropEntity('wall', project.entities.length + 1, concreteId);
      w1.transform.position = [-3.2, 0, -1.2];
      const w2 = createPropEntity('wall', project.entities.length + 2, concreteId);
      w2.transform.position = [3.2, 0, -1.2];
      const c1 = createPropEntity('crate', project.entities.length + 3, woodId);
      c1.transform.position = [-1.8, 0, 1.5];
      const c2 = createPropEntity('crate', project.entities.length + 4, woodId);
      c2.transform.position = [1.8, 0, 1.5];
      const p1 = createPropEntity('pillar', project.entities.length + 5, concreteId);
      p1.transform.position = [0, 0, -3.5];
      return {
        project: { ...project, entities: [...project.entities, w1, w2, c1, c2, p1] },
        summary: 'Placed 2 walls, 2 crates, and 1 center pillar for arena cover.',
      };
    },
  },
  {
    id: 'wf-forest-cluster',
    category: 'props',
    title: 'Generate Stylized Forest & Boulder Grove',
    titleAr: 'توليد غابة أشجار وصخور طبيعية',
    subtitle: 'Scatters 6 stylized trees and 4 weathered rocks around the perimeter for outdoor adventures.',
    subtitleAr: 'ينثر 6 أشجار و4 صخور متوازنة في محيط الساحة لألعاب المغامرات.',
    outputsLabel: '+6 Trees · +4 Rocks',
    actionLabel: 'Grow Forest Grove',
    actionLabelAr: 'توليد الغابة',
    ...buildWorkflowDag(
      'wf-forest-cluster',
      'Biome Scatter Seed',
      'بذرة توزيع الطبيعة',
      [
        {
          title: 'Scatter 6 Stylized Trees',
          titleAr: 'توزيع 6 أشجار حول المحيط',
          kind: 'prop',
          subtitle: 'Varied Scale Foliage',
          params: { trees: 6, radius: 6.8 },
        },
        {
          title: 'Place 4 Field Boulders',
          titleAr: 'إضافة 4 صخور ميدانية',
          kind: 'prop',
          subtitle: 'Natural Stone Clusters',
          params: { rocks: 4, material: 'Concrete' },
        },
      ],
      'Populate Nature Biome',
      'إضافة البيئة الطبيعية'
    ),
    run: (project) => {
      const woodId = project.materials[2]?.id ?? project.materials[0]?.id ?? 'mat-timber';
      const rockMat = project.materials[1]?.id ?? woodId;
      const added: SceneEntity[] = [];
      const treeCoords: [number, number, number][] = [
        [-6.5, -5.5, 1.1], [6.5, -5.5, 1.2], [-7, 2.5, 0.95],
        [7, 2.5, 1.15], [-3.8, -6.8, 1.0], [3.8, -6.8, 1.05],
      ];
      treeCoords.forEach(([x, z, sc], i) => {
        const t = createPropEntity('tree', project.entities.length + i + 1, woodId);
        t.name = `Pine Tree ${i + 1}`;
        t.transform.position = [x, 0, z];
        t.transform.scale = [sc, sc, sc];
        added.push(t);
      });
      const rockCoords: [number, number][] = [[-5.2, -1.5], [5.2, -1.5], [-2.5, 5.8], [2.5, 5.8]];
      rockCoords.forEach(([x, z], i) => {
        const r = createPropEntity('rock', project.entities.length + added.length + i + 1, rockMat);
        r.name = `Field Boulder ${i + 1}`;
        r.transform.position = [x, 0, z];
        added.push(r);
      });
      return {
        project: { ...project, entities: [...project.entities, ...added] },
        summary: 'Populated outdoor grove with 6 stylized trees and 4 boulders.',
      };
    },
  },
  {
    id: 'wf-racing-track-gates',
    category: 'props',
    title: 'Build Checkpoint Slalom (3 Gates + Coins)',
    titleAr: 'مسار بوابات تتابع مع نقاط سرعة (3 بوابات)',
    subtitle: 'Places 3 sequential checkpoint arches with boost pickups along a racing slalom line.',
    subtitleAr: 'يضع 3 بوابات سباق متتابعة مع عملات تجميع في منتصف كل بوابة.',
    outputsLabel: '+3 Arch Gates · +3 Boost Coins',
    actionLabel: 'Build Checkpoints',
    actionLabelAr: 'بناء البوابات',
    ...buildWorkflowDag(
      'wf-racing-track-gates',
      'Track Spline Points',
      'نقاط مسار السباق',
      [
        {
          title: 'Align 3 Slalom Arch Gates',
          titleAr: 'صف 3 بوابات متعرجة',
          kind: 'prop',
          subtitle: 'Checkpoints 1 → 2 → 3',
          params: { gates: 3, spacingZ: 4.5 },
        },
        {
          title: 'Center Boost Coins (+150)',
          titleAr: 'وضع عملات التسارع',
          kind: 'prop',
          subtitle: 'Collectible Score +150',
          params: { scoreValue: 150, collectible: true },
        },
      ],
      'Activate Checkpoint Course',
      'تفعيل مسار البوابات'
    ),
    run: (project) => {
      const stoneId = project.materials[1]?.id ?? project.materials[0]?.id ?? 'mat-concrete';
      const goldId = project.materials[4]?.id ?? stoneId;
      const added: SceneEntity[] = [];
      const points: [number, number][] = [[-2.5, 2], [2.5, -2.5], [0, -7]];
      points.forEach(([x, z], i) => {
        const g = createPropEntity('arch', project.entities.length + added.length + 1, stoneId);
        g.name = `Checkpoint Gate ${i + 1}`;
        g.transform.position = [x, 0, z];
        added.push(g);
        const c = createPropEntity('coin', project.entities.length + added.length + 1, goldId);
        c.name = `Boost Core ${i + 1}`;
        c.collectible = true;
        c.scoreValue = 150;
        c.transform.position = [x, 0.9, z];
        added.push(c);
      });
      return {
        project: { ...project, entities: [...project.entities, ...added] },
        summary: 'Built 3 slalom checkpoint arches with 3 Boost Core pickups.',
      };
    },
  },
  {
    id: 'wf-pavilion-vehicle',
    category: 'props',
    title: 'Glass Pavilion & GT Vehicle Showcase',
    titleAr: 'جناح زجاجي مع مركبة GT استعراضية',
    subtitle: 'Adds a translucent architectural pavilion alongside a stylized GT vehicle prop.',
    subtitleAr: 'يضيف مبنى زجاجياً حديثاً مع سيارة GT داخل المشهد.',
    outputsLabel: '+1 Pavilion · +1 Vehicle',
    actionLabel: 'Add Showcase',
    actionLabelAr: 'إضافة العرض',
    ...buildWorkflowDag(
      'wf-pavilion-vehicle',
      'Showroom Coordinates',
      'إحداثيات العرض',
      [
        {
          title: 'Construct Glass Pavilion',
          titleAr: 'بناء الجناح الزجاجي',
          kind: 'prop',
          subtitle: 'Clearcoat Translucent Canopy',
          params: { propKind: 'pavilion', posX: -4.2 },
        },
        {
          title: 'Park Forge GT Vehicle',
          titleAr: 'وضع مركبة Forge GT',
          kind: 'prop',
          subtitle: 'Metallic Showroom Finish',
          params: { propKind: 'vehicle', posX: 4.2 },
        },
      ],
      'Render Showroom Duo',
      'إضافة عرض السيارة'
    ),
    run: (project) => {
      const glassMatId = project.materials[5]?.id ?? project.materials[0]?.id ?? 'mat-cobalt';
      const pav = createPropEntity('pavilion', project.entities.length + 1, glassMatId);
      pav.name = 'Showroom Pavilion';
      pav.transform.position = [-4.2, 0, -3.8];

      const car = createPropEntity('vehicle', project.entities.length + 2, project.materials[0]?.id ?? glassMatId);
      car.name = 'Forge GT Vehicle';
      car.transform.position = [4.2, 0, 2.5];
      return {
        project: { ...project, entities: [...project.entities, pav, car] },
        summary: 'Added Glass Pavilion and GT Vehicle to the 3D scene.',
      };
    },
  },

  // =========================================================================
  // 4) PHYSICS & COLLIDERS
  // =========================================================================
  {
    id: 'wf-physics-moon',
    category: 'physics',
    title: 'Apply Low-Gravity Moon Physics',
    titleAr: 'تطبيق فيزياء الجاذبية المنخفضة (القمر)',
    subtitle: 'Sets level gravity to 3.8 m/s², boosts character jumpForce to 13.5, and enables high bounce.',
    subtitleAr: 'يخفض الجاذبية ويرفع قوة القفز والارتداد لجميع الشخصيات.',
    outputsLabel: 'Gravity 3.8 · Jump 13.5',
    actionLabel: 'Apply Moon Physics',
    actionLabelAr: 'تفعيل فيزياء القمر',
    ...buildWorkflowDag(
      'wf-physics-moon',
      'Level Physics Solver',
      'محرك فيزياء المستوى',
      [
        {
          title: 'Set Lunar Gravity (3.8 m/s²)',
          titleAr: 'ضبط الجاذبية القمرية',
          kind: 'physics',
          subtitle: 'Low Drag · High Restitution 0.45',
          params: { gravity: 3.8, bounciness: 0.45, airDrag: false },
        },
        {
          title: 'Scale Character Jump Impulse',
          titleAr: 'تضخيم قوة قفز الشخصيات',
          kind: 'character',
          subtitle: 'JumpScale 1.65x · Force 13.5',
          params: { jumpMultiplier: 1.65, jumpForce: 13.5 },
        },
      ],
      'Commit Lunar Simulation',
      'تطبيق فيزياء القمر'
    ),
    run: (project) => {
      const nextEntities = project.entities.map((e) =>
        e.kind === 'character' ? { ...e, jumpForce: 13.5, moveSpeed: Math.max(e.moveSpeed, 5.2) } : e
      );
      return {
        project: {
          ...project,
          entities: nextEntities,
          physics: {
            gravity: 3.8,
            jumpMultiplier: 1.65,
            playerSpeedMultiplier: 1.15,
            bounciness: 0.45,
            colliderFriction: 0.35,
            enableRigidBodyDrag: false,
          },
        },
        summary: 'Configured Low-Gravity Moon Physics (3.8 m/s²) and boosted character jump height.',
      };
    },
  },
  {
    id: 'wf-physics-arcade',
    category: 'physics',
    title: 'Snappy Arcade Platformer Physics',
    titleAr: 'فيزياء منصات أركيد سريعة الاستجابة',
    subtitle: 'Sets crisp 14.2 m/s² gravity, fast acceleration, and tight zero-bounce landing colliders.',
    subtitleAr: 'يضبط جاذبية عالية الدقة وحركة سريعة مخصصة لألعاب البلاتفورمر.',
    outputsLabel: 'Gravity 14.2 · Tight Colliders',
    actionLabel: 'Apply Arcade Physics',
    actionLabelAr: 'تفعيل فيزياء الأركيد',
    ...buildWorkflowDag(
      'wf-physics-arcade',
      'Level Physics Solver',
      'محرك فيزياء المستوى',
      [
        {
          title: 'Crisp Fall Gravity (14.2 m/s²)',
          titleAr: 'جاذبية سقوط حادة',
          kind: 'physics',
          subtitle: 'Zero Bounce · Friction 0.85',
          params: { gravity: 14.2, bounciness: 0, colliderFriction: 0.85 },
        },
        {
          title: 'Boost Locomotion Speed (1.35x)',
          titleAr: 'تسريع استجابة الحركة',
          kind: 'character',
          subtitle: 'MoveSpeed 6.4 · Air Control',
          params: { playerSpeedMultiplier: 1.35, jumpMultiplier: 1.25 },
        },
      ],
      'Lock Arcade Feel',
      'اعتماد تحكم الأركيد'
    ),
    run: (project) => {
      const nextEntities = project.entities.map((e) =>
        e.kind === 'character' ? { ...e, jumpForce: 9.2, moveSpeed: 6.4 } : e
      );
      return {
        project: {
          ...project,
          entities: nextEntities,
          physics: {
            gravity: 14.2,
            jumpMultiplier: 1.25,
            playerSpeedMultiplier: 1.35,
            bounciness: 0.0,
            colliderFriction: 0.85,
            enableRigidBodyDrag: true,
          },
        },
        summary: 'Applied Snappy Arcade Platformer Physics across characters and colliders.',
      };
    },
  },
  {
    id: 'wf-physics-trampoline',
    category: 'physics',
    title: 'Bouncy Trampoline Arena Physics',
    titleAr: 'فيزياء الحلبة المطاطية والارتداد العالي',
    subtitle: 'Sets high collider restitution (0.78) so every landing springs characters back into the air.',
    subtitleAr: 'يرفع معامل الارتداد ليقفز اللاعب تلقائياً عند ملامسة الأرضية.',
    outputsLabel: 'Bounce 0.78 · Jump 1.45x',
    actionLabel: 'Enable Bounce Physics',
    actionLabelAr: 'تفعيل الارتداد المطاطي',
    ...buildWorkflowDag(
      'wf-physics-trampoline',
      'Collider Material Tuning',
      'خصائص أسطح التصادم',
      [
        {
          title: 'High Restitution Surface (0.78)',
          titleAr: 'معامل ارتداد عالٍ 0.78',
          kind: 'physics',
          subtitle: 'Spring Rebound on Landing',
          params: { bounciness: 0.78, gravity: 8.5 },
        },
        {
          title: 'Amplify Jump Velocity (1.45x)',
          titleAr: 'رفع طاقة القفزة',
          kind: 'character',
          subtitle: 'Airborne Acrobatic Scale',
          params: { jumpMultiplier: 1.45 },
        },
      ],
      'Activate Bounce Mode',
      'تفعيل وضع الارتداد'
    ),
    run: (project) => ({
      project: {
        ...project,
        physics: {
          gravity: 8.5,
          jumpMultiplier: 1.45,
          playerSpeedMultiplier: 1.15,
          bounciness: 0.78,
          colliderFriction: 0.45,
          enableRigidBodyDrag: false,
        },
      },
      summary: 'Activated Bouncy Trampoline Physics (restitution 0.78) for Play Mode.',
    }),
  },
  {
    id: 'wf-physics-heavy-sim',
    category: 'physics',
    title: 'Heavy Tactical Simulation Physics',
    titleAr: 'فيزياء المحاكاة العسكرية والوزن الثقيل',
    subtitle: 'Calibrates grounded 11.8 m/s² gravity, high surface friction (0.92), and deliberate movement.',
    subtitleAr: 'وزن ثقيل وحركة متزنة مع احتكاك أرضي عالٍ لمحاكاة التكتيك.',
    outputsLabel: 'Gravity 11.8 · Friction 0.92',
    actionLabel: 'Apply Heavy Sim',
    actionLabelAr: 'تطبيق المحاكاة الثقيلة',
    ...buildWorkflowDag(
      'wf-physics-heavy-sim',
      'RigidBody Constraint Set',
      'قيود الأجسام الصلبة',
      [
        {
          title: 'Heavy Mass Gravity & Friction',
          titleAr: 'جاذبية واحتكاك الوزن الثقيل',
          kind: 'physics',
          subtitle: 'Friction 0.92 · Drag ON',
          params: { gravity: 11.8, colliderFriction: 0.92, enableRigidBodyDrag: true },
        },
        {
          title: 'Grounded Gait Scale (0.85x)',
          titleAr: 'ضبط سرعة المشي المتزن',
          kind: 'character',
          subtitle: 'Tactical Weight Locomotion',
          params: { playerSpeedMultiplier: 0.85, jumpMultiplier: 0.85 },
        },
      ],
      'Commit Heavy Physics',
      'اعتماد الفيزياء الثقيلة'
    ),
    run: (project) => ({
      project: {
        ...project,
        physics: {
          gravity: 11.8,
          jumpMultiplier: 0.85,
          playerSpeedMultiplier: 0.85,
          bounciness: 0.04,
          colliderFriction: 0.92,
          enableRigidBodyDrag: true,
        },
      },
      summary: 'Applied Heavy Tactical Simulation Physics (high friction, grounded jump).',
    }),
  },
  {
    id: 'wf-physics-elevator',
    category: 'physics',
    title: 'Kinetic Elevator Lift Rule (KeyE)',
    titleAr: 'مصعد فيزيائي متحرك عند الضغط على KeyE',
    subtitle: 'Spawns a Lift Platform prop and attaches a kinetic move_entity_up physics rule on KeyE.',
    subtitleAr: 'يضيف منصة مصعد وترفعها عند الضغط على زر E أثناء اللعب.',
    outputsLabel: '+1 Lift Platform · +1 Logic Rule',
    actionLabel: 'Create Lift Trigger',
    actionLabelAr: 'إنشاء المصعد',
    ...buildWorkflowDag(
      'wf-physics-elevator',
      'Play Mode Input Listener',
      'مستقبل أزرار اللعب',
      [
        {
          title: 'Spawn Kinetic Lift Pad',
          titleAr: 'توليد منصة المصعد',
          kind: 'prop',
          subtitle: 'Platform at [2.5, 0.25, 2.5]',
          params: { propKind: 'platform', posX: 2.5, posZ: 2.5 },
        },
        {
          title: 'Bind KeyE -> Elevate +1.5m',
          titleAr: 'ربط زر E برفع المنصة',
          kind: 'logic',
          subtitle: 'on_key_press(KeyE) -> move_entity_up',
          params: { triggerParam: 'KeyE', deltaY: 1.5 },
        },
      ],
      'Wire Kinetic Lift',
      'تفعيل المصعد المتحرك'
    ),
    run: (project) => {
      const plat = createPropEntity('platform', project.entities.length + 1, project.materials[0]?.id ?? 'mat-cobalt');
      plat.name = 'Kinetic Lift Pad';
      plat.transform.position = [2.5, 0.25, 2.5];
      const rule: LogicRule = {
        id: makeUid('rule'),
        name: 'Elevate Platform (KeyE)',
        enabled: true,
        trigger: 'on_key_press',
        triggerParam: 'KeyE',
        action: 'move_entity_up',
        targetEntityId: plat.id,
        actionValue: '1.5',
      };
      return {
        project: {
          ...project,
          entities: [...project.entities, plat],
          logicRules: [...project.logicRules, rule],
        },
        summary: 'Created Kinetic Lift Pad controlled by KeyE in Play Mode.',
      };
    },
  },

  // =========================================================================
  // 5) CAMERAS & CINEMATICS
  // =========================================================================
  {
    id: 'wf-cam-follow',
    category: 'cameras',
    title: '3rd-Person Follow Camera Rig',
    titleAr: 'كاميرا تتبع الشخص الثالث (Follow Cam)',
    subtitle: 'Creates a smooth third-person Follow Camera at FOV 58 and sets it as the active camera.',
    subtitleAr: 'ينشئ كاميرا تتبع خلف اللاعب ويجعلها الكاميرا النشطة.',
    outputsLabel: '+1 Follow Camera (Active)',
    actionLabel: 'Setup Follow Cam',
    actionLabelAr: 'ضبط كاميرا التتبع',
    ...buildWorkflowDag(
      'wf-cam-follow',
      'Player Tracking Target',
      'هدف تتبع اللاعب',
      [
        {
          title: 'Create Smooth Follow Rig',
          titleAr: 'إنشاء كاميرا التتبع',
          kind: 'camera',
          subtitle: 'Mode: follow · FOV 58°',
          params: { cameraMode: 'follow', fov: 58, offsetY: 5.2, offsetZ: 9.5 },
        },
        {
          title: 'Set Active Main Camera',
          titleAr: 'تعيين ككاميرا رئيسية',
          kind: 'logic',
          subtitle: 'Override activeCameraId',
          params: { setActive: true },
        },
      ],
      'Lock Follow Framing',
      'تثبيت كاميرا التتبع'
    ),
    run: (project) => {
      const cam = createCameraEntity(project.entities.length + 1);
      cam.name = '3rd-Person Follow Cam';
      cam.cameraMode = 'follow';
      cam.fov = 58;
      cam.transform.position = [0, 5.2, 9.5];
      return {
        project: { ...project, activeCameraId: cam.id, entities: [...project.entities, cam] },
        summary: 'Added and activated 3rd-Person Follow Camera.',
      };
    },
  },
  {
    id: 'wf-cam-isometric',
    category: 'cameras',
    title: 'Isometric Tactical Camera (FOV 36)',
    titleAr: 'كاميرا تكتيكية أيزومترك (FOV 36)',
    subtitle: 'Places a high-angle narrow-FOV isometric overview camera ideal for strategy or factory games.',
    subtitleAr: 'كاميرا علوية بزاوية مائلة مثالية لألعاب الاستراتيجية والمصانع.',
    outputsLabel: '+1 Isometric Camera',
    actionLabel: 'Setup Iso Cam',
    actionLabelAr: 'ضبط الأيزومترك',
    ...buildWorkflowDag(
      'wf-cam-isometric',
      'Diagonal Elevation [11, 13, 11]',
      'موقع الارتفاع المائل',
      [
        {
          title: 'Narrow Telephoto Lens (FOV 36)',
          titleAr: 'عدسة ضيقة بزاوية 36°',
          kind: 'camera',
          subtitle: 'Quasi-Orthographic Perspective',
          params: { cameraMode: 'overview', fov: 36 },
        },
      ],
      'Activate Isometric View',
      'تفعيل المنظور الأيزومتري'
    ),
    run: (project) => {
      const cam = createCameraEntity(project.entities.length + 1);
      cam.name = 'Isometric Overview Cam';
      cam.cameraMode = 'overview';
      cam.fov = 36;
      cam.transform.position = [11, 13, 11];
      return {
        project: { ...project, activeCameraId: cam.id, entities: [...project.entities, cam] },
        summary: 'Added and activated Isometric Tactical Camera.',
      };
    },
  },
  {
    id: 'wf-cam-topdown',
    category: 'cameras',
    title: 'Top-Down Twin-Stick Arcade Camera',
    titleAr: 'كاميرا علوية لألعاب الأركيد (Top-Down)',
    subtitle: 'Positions an elevated overhead camera [0, 15, 6] with 42° FOV for arena action.',
    subtitleAr: 'تثبت كاميرا علوية شاملة لرؤية كاملة لساحة القتال.',
    outputsLabel: '+1 Top-Down Camera',
    actionLabel: 'Setup Top-Down',
    actionLabelAr: 'تفعيل الكاميرا العلوية',
    ...buildWorkflowDag(
      'wf-cam-topdown',
      'Arena Center Overhead',
      'مركز الساحة العلوي',
      [
        {
          title: 'Mount High Overhead Rig',
          titleAr: 'تثبيت الحامل العلوي Y=15',
          kind: 'camera',
          subtitle: 'Overview Mode · FOV 42°',
          params: { posY: 15, posZ: 6, fov: 42 },
        },
      ],
      'Activate Overhead Cam',
      'تفعيل الرؤية العلوية'
    ),
    run: (project) => {
      const cam = createCameraEntity(project.entities.length + 1);
      cam.name = 'Top-Down Arcade Cam';
      cam.cameraMode = 'overview';
      cam.fov = 42;
      cam.transform.position = [0, 15, 6];
      return {
        project: { ...project, activeCameraId: cam.id, entities: [...project.entities, cam] },
        summary: 'Added and activated Top-Down Twin-Stick Arcade Camera.',
      };
    },
  },
  {
    id: 'wf-cam-hero-closeup',
    category: 'cameras',
    title: 'Over-the-Shoulder Action Cam (FOV 64)',
    titleAr: 'كاميرا أكشن قريبة فوق الكتف (Shoulder Cam)',
    subtitle: 'Tight cinematic over-the-shoulder follow cam for immersive exploration and combat.',
    subtitleAr: 'كاميرا متابعة قريبة وواسعة الزاوية لتجربة أكشن غامرة.',
    outputsLabel: '+1 Close Action Camera',
    actionLabel: 'Setup Action Cam',
    actionLabelAr: 'تفعيل كاميرا الكتف',
    ...buildWorkflowDag(
      'wf-cam-hero-closeup',
      'Player Shoulder Offset',
      'إزاحة كتف اللاعب',
      [
        {
          title: 'Wide-Angle Close Rig (FOV 64)',
          titleAr: 'عدسة أكشن 64° قريبة',
          kind: 'camera',
          subtitle: 'Offset [1.6, 2.4, 5.2]',
          params: { cameraMode: 'follow', fov: 64 },
        },
      ],
      'Activate Action Cam',
      'تفعيل كاميرا الأكشن'
    ),
    run: (project) => {
      const cam = createCameraEntity(project.entities.length + 1);
      cam.name = 'Shoulder Action Cam';
      cam.cameraMode = 'follow';
      cam.fov = 64;
      cam.transform.position = [1.6, 2.4, 5.2];
      return {
        project: { ...project, activeCameraId: cam.id, entities: [...project.entities, cam] },
        summary: 'Added and activated Over-the-Shoulder Action Camera.',
      };
    },
  },
  {
    id: 'wf-cam-switcher',
    category: 'cameras',
    title: 'Dual-Camera Live Switcher (KeyF)',
    titleAr: 'تبديل الكاميرا المباشر أثناء اللعب (KeyF)',
    subtitle: 'Creates a wide cinematic overview camera and binds KeyF to switch cameras dynamically.',
    subtitleAr: 'يضيف كاميرا سينمائية ثانية ويربط زر F للتبديل بين الكاميرات في وضع اللعب.',
    outputsLabel: '+1 Cinematic Cam · +1 Switch Rule',
    actionLabel: 'Add Cam Switcher',
    actionLabelAr: 'إضافة التبديل',
    ...buildWorkflowDag(
      'wf-cam-switcher',
      'Play Mode KeyF Event',
      'حدث الضغط على F',
      [
        {
          title: 'Create Wide Overview Camera',
          titleAr: 'إنشاء كاميرا سينمائية واسعة',
          kind: 'camera',
          subtitle: 'Position [-10, 8, 12] · FOV 48',
          params: { fov: 48, mode: 'overview' },
        },
        {
          title: 'Bind switch_camera Action',
          titleAr: 'ربط أمر تبديل الكاميرا',
          kind: 'logic',
          subtitle: 'on_key_press(KeyF) -> Switch',
          params: { triggerParam: 'KeyF', action: 'switch_camera' },
        },
      ],
      'Enable Live Cam Cut',
      'تفعيل القطع السينمائي'
    ),
    run: (project) => {
      const cam = createCameraEntity(project.entities.length + 1);
      cam.name = 'Cinematic Wide Cam';
      cam.cameraMode = 'overview';
      cam.fov = 48;
      cam.transform.position = [-10, 8, 12];
      const rule: LogicRule = {
        id: makeUid('rule'),
        name: 'Switch to Wide Cam (KeyF)',
        enabled: true,
        trigger: 'on_key_press',
        triggerParam: 'KeyF',
        action: 'switch_camera',
        targetEntityId: cam.id,
        actionValue: cam.id,
      };
      return {
        project: {
          ...project,
          entities: [...project.entities, cam],
          logicRules: [...project.logicRules, rule],
        },
        summary: 'Added Cinematic Wide Cam and KeyF camera switch rule.',
      };
    },
  },

  // =========================================================================
  // 6) LIGHTING & ATMOSPHERE
  // =========================================================================
  {
    id: 'wf-light-3point',
    category: 'lighting',
    title: '3-Point Studio Lighting Rig',
    titleAr: 'إضاءة استوديو ثلاثية النقاط (Key + Fill + Rim)',
    subtitle: 'Adds warm key directional light, cool rim point light, and overhead fill spotlight.',
    subtitleAr: 'يضيف إضاءة رئيسية دافئة، وإضاءة خلفية باردة، وكشافاً علوياً متوازناً.',
    outputsLabel: '+3 Calibrated Lights',
    actionLabel: 'Add 3-Point Rig',
    actionLabelAr: 'إضافة الإضاءة الثلاثية',
    ...buildWorkflowDag(
      'wf-light-3point',
      '3-Point Illumination Spec',
      'مواصفات الإضاءة الثلاثية',
      [
        {
          title: 'Key Directional Sun (#FFF5E1)',
          titleAr: 'الإضاءة الرئيسية الدافئة',
          kind: 'light',
          subtitle: 'Intensity 1.9 · Shadows ON',
          params: { kind: 'directional', color: '#FFF5E1', intensity: 1.9 },
        },
        {
          title: 'Cool Cyan Rim + Overhead Spot',
          titleAr: 'إضاءة الحواف والكشاف العلوي',
          kind: 'light',
          subtitle: 'Cyan #38BDF8 + Fill #FDE68A',
          params: { rimIntensity: 22, fillIntensity: 18 },
        },
      ],
      'Bake Studio Lighting',
      'اعتماد إضاءة الاستوديو'
    ),
    run: (project) => {
      const key = createLightEntity(project.entities.length + 1);
      key.lightKind = 'directional';
      key.name = 'Studio Key Sun';
      key.color = '#FFF5E1';
      key.intensity = 1.9;
      key.transform.position = [8, 12, 7];

      const rim = createLightEntity(project.entities.length + 2);
      rim.lightKind = 'point';
      rim.name = 'Cool Cyan Rim';
      rim.color = '#38BDF8';
      rim.intensity = 22;
      rim.transform.position = [-6, 4.5, -6];

      const fill = createLightEntity(project.entities.length + 3);
      fill.lightKind = 'spot';
      fill.name = 'Overhead Accent Spot';
      fill.color = '#FDE68A';
      fill.intensity = 18;
      fill.transform.position = [0, 7.5, 2];

      return {
        project: { ...project, entities: [...project.entities, key, rim, fill] },
        summary: 'Added 3-Point Studio Lighting (Key Sun, Cyan Rim, Overhead Spot).',
      };
    },
  },
  {
    id: 'wf-light-cyberpunk',
    category: 'lighting',
    title: 'Cyberpunk Neon Night Atmosphere',
    titleAr: 'أجواء سايبربانك ليلية بإضاءة النيون',
    subtitle: 'Switches sky to deep midnight, enables exponential fog, and places cyan/magenta point lights.',
    subtitleAr: 'يحوّل السماء للون الليلي مع ضباب خفيف وإضاءات سيان وأرجوانية.',
    outputsLabel: 'Night Sky · Fog · +2 Neon Lights',
    actionLabel: 'Apply Neon Night',
    actionLabelAr: 'تطبيق ليل النيون',
    ...buildWorkflowDag(
      'wf-light-cyberpunk',
      'Environment Mood Pipeline',
      'مسار أجواء البيئة',
      [
        {
          title: 'Set Midnight Sky & Fog (0.024)',
          titleAr: 'تعيين السماء الليلية والضباب',
          kind: 'light',
          subtitle: 'Sky #0F172A · Ambient 0.45',
          params: { skyColor: '#0F172A', fogDensity: 0.024 },
        },
        {
          title: 'Twin Cyan & Magenta Lamps',
          titleAr: 'مصابيح السيان والأرجواني',
          kind: 'light',
          subtitle: '#06B6D4 + #EC4899 Point Lights',
          params: { cyanIntensity: 30, magentaIntensity: 28 },
        },
      ],
      'Apply Neon Atmosphere',
      'تطبيق أجواء النيون'
    ),
    run: (project) => {
      const cyan = createLightEntity(project.entities.length + 1);
      cyan.lightKind = 'point';
      cyan.name = 'Neon Cyan Lamp';
      cyan.color = '#06B6D4';
      cyan.intensity = 30;
      cyan.transform.position = [-4.5, 4, 2];

      const mag = createLightEntity(project.entities.length + 2);
      mag.lightKind = 'point';
      mag.name = 'Neon Magenta Lamp';
      mag.color = '#EC4899';
      mag.intensity = 28;
      mag.transform.position = [4.5, 4, -2];

      return {
        project: {
          ...project,
          skyColor: '#0F172A',
          groundColor: '#1E293B',
          fogDensity: 0.024,
          ambientIntensity: 0.45,
          entities: [...project.entities, cyan, mag],
        },
        summary: 'Transformed atmosphere to Cyberpunk Neon Night with dual neon lights.',
      };
    },
  },
  {
    id: 'wf-light-sunset',
    category: 'lighting',
    title: 'Golden Hour Sunset Mood',
    titleAr: 'إضاءة الغروب الذهبية الدافئة',
    subtitle: 'Sets warm horizon sky, gentle sunset haze, and golden directional lighting.',
    subtitleAr: 'يضبط سماء دافئة وإضاءة شمس ذهبية ناعمة.',
    outputsLabel: 'Golden Sky · Sunset Light',
    actionLabel: 'Apply Sunset Mood',
    actionLabelAr: 'تطبيق الغروب',
    ...buildWorkflowDag(
      'wf-light-sunset',
      'Sun Horizon Solver',
      'زاوية شمس الغروب',
      [
        {
          title: 'Warm Sky + Sunset Haze',
          titleAr: 'سماء ذهبية وضباب دافئ',
          kind: 'light',
          subtitle: 'Sky #FDE7CC · Fog 0.012',
          params: { skyColor: '#FDE7CC', ambientIntensity: 0.85 },
        },
        {
          title: 'Low-Angle Golden Directional Sun',
          titleAr: 'شمس غروب مائلة',
          kind: 'light',
          subtitle: 'Color #FDBA74 · Intensity 2.1',
          params: { intensity: 2.1, posY: 6 },
        },
      ],
      'Render Golden Hour',
      'تطبيق ساعة الغروب'
    ),
    run: (project) => {
      const sun = createLightEntity(project.entities.length + 1);
      sun.lightKind = 'directional';
      sun.name = 'Golden Sunset Sun';
      sun.color = '#FDBA74';
      sun.intensity = 2.1;
      sun.transform.position = [-10, 6, 8];
      return {
        project: {
          ...project,
          skyColor: '#FDE7CC',
          groundColor: '#D6D3D1',
          fogDensity: 0.012,
          ambientIntensity: 0.85,
          entities: [...project.entities, sun],
        },
        summary: 'Applied Golden Hour Sunset atmosphere and directional sun.',
      };
    },
  },
  {
    id: 'wf-light-horror-fog',
    category: 'lighting',
    title: 'Atmospheric Dungeon Fog & Spotlight',
    titleAr: 'إضاءة الرعب والضباب الكثيف مع كشاف درامي',
    subtitle: 'Drops ambient light to 0.28, boosts dense fog (0.036), and mounts an eerie amber overhead spot.',
    subtitleAr: 'يضفي أجواء غموض بضباب كثيف وإضاءة محيطية منخفضة.',
    outputsLabel: 'Dense Fog 0.036 · Low Ambient',
    actionLabel: 'Apply Moody Fog',
    actionLabelAr: 'تطبيق الضباب الغامض',
    ...buildWorkflowDag(
      'wf-light-horror-fog',
      'Atmosphere Fog Controller',
      'متحكم الضباب الكثيف',
      [
        {
          title: 'Dense Exponential Fog (0.036)',
          titleAr: 'ضباب كثيف 0.036',
          kind: 'light',
          subtitle: 'Low Ambient 0.28 · Slate Sky',
          params: { fogDensity: 0.036, ambientIntensity: 0.28 },
        },
        {
          title: 'Mount Dramatic Amber Spot',
          titleAr: 'كشاف درامي مركز',
          kind: 'light',
          subtitle: 'Spotlight Intensity 34',
          params: { color: '#F59E0B', intensity: 34 },
        },
      ],
      'Apply Mystery Mood',
      'اعتماد أجواء الغموض'
    ),
    run: (project) => {
      const spot = createLightEntity(project.entities.length + 1);
      spot.lightKind = 'spot';
      spot.name = 'Mystery Overhead Spot';
      spot.color = '#F59E0B';
      spot.intensity = 34;
      spot.transform.position = [0, 8, 0];
      return {
        project: {
          ...project,
          skyColor: '#111827',
          groundColor: '#1F2937',
          fogDensity: 0.036,
          ambientIntensity: 0.28,
          entities: [...project.entities, spot],
        },
        summary: 'Applied Atmospheric Dungeon Fog (0.036) and mystery spotlight.',
      };
    },
  },
  {
    id: 'wf-light-daylight-clear',
    category: 'lighting',
    title: 'Crisp Clear Noon Daylight Setup',
    titleAr: 'إضاءة نهارية صافية بدون ضباب',
    subtitle: 'Resets to crisp #DBEAFE sky, clean zero fog, balanced ambient 1.0, and bright noon sun.',
    subtitleAr: 'يضبط سماء زرقاء صافية وإضاءة شمس قوية للوضوح العالي.',
    outputsLabel: 'Clear Sky · Zero Fog · Sun',
    actionLabel: 'Apply Clear Daylight',
    actionLabelAr: 'تطبيق إضاءة النهار',
    ...buildWorkflowDag(
      'wf-light-daylight-clear',
      'Solar Daylight Preset',
      'ضبط ضوء النهار',
      [
        {
          title: 'Clear Sky & Zero Fog',
          titleAr: 'سماء صافية بدون ضباب',
          kind: 'light',
          subtitle: 'Sky #DBEAFE · Ambient 1.0',
          params: { skyColor: '#DBEAFE', fogDensity: 0, ambientIntensity: 1.0 },
        },
      ],
      'Activate Daylight',
      'تفعيل ضوء النهار'
    ),
    run: (project) => {
      const sun = createLightEntity(project.entities.length + 1);
      sun.lightKind = 'directional';
      sun.name = 'Clear Noon Sun';
      sun.color = '#FFFFFF';
      sun.intensity = 2.0;
      sun.transform.position = [8, 15, 6];
      return {
        project: {
          ...project,
          skyColor: '#DBEAFE',
          groundColor: '#E2E8F0',
          fogDensity: 0,
          ambientIntensity: 1.0,
          entities: [...project.entities, sun],
        },
        summary: 'Applied Crisp Clear Noon Daylight lighting setup.',
      };
    },
  },

  // =========================================================================
  // 7) MATERIALS & SHADERS
  // =========================================================================
  {
    id: 'wf-mat-titanium',
    category: 'materials',
    title: 'PBR Titanium & Neon Trim Pack',
    titleAr: 'حزمة خامات التيتانيوم المعدني والنيون',
    subtitle: 'Adds high-metalness brushed carbon and glowing cyan Standard PBR materials with panel normals.',
    subtitleAr: 'تضيف خامات معدنية احترافية مع خرائط Normal Map وإضاءة ذاتية.',
    outputsLabel: '+2 PBR Standard Materials',
    actionLabel: 'Create Metal Pack',
    actionLabelAr: 'إضافة الخامات المعدنية',
    ...buildWorkflowDag(
      'wf-mat-titanium',
      'PBR Shader Pipeline',
      'مسار مظللات PBR',
      [
        {
          title: 'Brushed Titanium (Metal 0.86)',
          titleAr: 'تيتانيوم مصقول (معدني 0.86)',
          kind: 'material',
          subtitle: 'Carbon Albedo + Panel Normal Map',
          params: { metalness: 0.86, roughness: 0.28, tiling: '2x2' },
        },
        {
          title: 'Reactor Cyan Emissive Trim',
          titleAr: 'خامة نيون سيان متوهجة',
          kind: 'material',
          subtitle: 'Emissive 1.15 · Clearcoat 0.7',
          params: { emissive: '#38BDF8', emissiveIntensity: 1.15 },
        },
      ],
      'Add to Material Library',
      'إضافة لمكتبة الخامات'
    ),
    run: (project) => {
      const m1: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Brushed Titanium Panel',
        baseColor: '#475569',
        emissive: '#000000',
        emissiveIntensity: 0,
        roughness: 0.28,
        metalness: 0.86,
        clearcoat: 0.35,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Opaque',
        albedoMap: 'carbon',
        normalMap: 'panel',
        normalScale: 1.1,
        tiling: [2, 2],
      };
      const m2: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Reactor Cyan Glow',
        baseColor: '#0EA5E9',
        emissive: '#38BDF8',
        emissiveIntensity: 1.15,
        roughness: 0.22,
        metalness: 0.4,
        clearcoat: 0.7,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Opaque',
        albedoMap: 'grid',
      };
      return {
        project: { ...project, materials: [...project.materials, m1, m2] },
        summary: 'Added Brushed Titanium Panel and Reactor Cyan Glow PBR materials.',
      };
    },
  },
  {
    id: 'wf-mat-cutout-glass',
    category: 'materials',
    title: 'Cutout Grille & Transparent Glass Set',
    titleAr: 'خامات الشبكة الشفافة (Cutout) والزجاج المصقول',
    subtitle: 'Creates Unity Cutout alpha-tested mesh material and physical clearcoat glass material.',
    subtitleAr: 'تضيف خامة Cutout للأسيجة وخامة زجاج شفاف مصقول.',
    outputsLabel: '+2 Transparent/Cutout Mats',
    actionLabel: 'Create Alpha Pack',
    actionLabelAr: 'إضافة خامات الشفافية',
    ...buildWorkflowDag(
      'wf-mat-cutout-glass',
      'Unity Rendering Modes',
      'أوضاع الشفافية في يونيتي',
      [
        {
          title: 'Cutout Alpha-Tested Grille',
          titleAr: 'خامة Cutout للشبكات',
          kind: 'material',
          subtitle: 'Alpha Cutoff 0.48 · Tiling 3x3',
          params: { renderingMode: 'Cutout', alphaCutoff: 0.48 },
        },
        {
          title: 'Transparent Clearcoat Glass',
          titleAr: 'زجاج معماري شفاف',
          kind: 'material',
          subtitle: 'Opacity 0.45 · Clearcoat 0.9',
          params: { renderingMode: 'Transparent', opacity: 0.45 },
        },
      ],
      'Register Alpha Materials',
      'تسجيل خامات الشفافية'
    ),
    run: (project) => {
      const m1: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Industrial Cutout Grille',
        baseColor: '#94A3B8',
        emissive: '#000000',
        emissiveIntensity: 0,
        roughness: 0.4,
        metalness: 0.75,
        clearcoat: 0.1,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Cutout',
        alphaCutoff: 0.48,
        albedoMap: 'cutout_grille',
        tiling: [3, 3],
      };
      const m2: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Frosted Architectural Glass',
        baseColor: '#BAE6FD',
        emissive: '#0284C7',
        emissiveIntensity: 0.12,
        roughness: 0.1,
        metalness: 0.08,
        clearcoat: 0.9,
        opacity: 0.45,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Transparent',
      };
      return {
        project: { ...project, materials: [...project.materials, m1, m2] },
        summary: 'Added Industrial Cutout Grille and Frosted Architectural Glass materials.',
      };
    },
  },
  {
    id: 'wf-mat-brick-timber',
    category: 'materials',
    title: 'Brick & Timber Normal-Mapped Set',
    titleAr: 'خامات الطوب والخشب مع خرائط البروز Normal Map',
    subtitle: 'Adds realistic terracotta brick and natural wood grain materials with tiling UVs.',
    subtitleAr: 'تضيف خامات طوب وخشب طبيعي جاهزة للجدران والمنصات.',
    outputsLabel: '+2 Environment PBR Mats',
    actionLabel: 'Create Env Mats',
    actionLabelAr: 'إضافة خامات البيئة',
    ...buildWorkflowDag(
      'wf-mat-brick-timber',
      'Procedural Texture Maps',
      'خرائط الأنسجة المعمارية',
      [
        {
          title: 'Terracotta Brick + Bump',
          titleAr: 'طوب معماري مع بروز',
          kind: 'material',
          subtitle: 'NormalScale 1.35 · Roughness 0.82',
          params: { albedoMap: 'brick', normalScale: 1.35 },
        },
        {
          title: 'Polished Cedar Wood Grain',
          titleAr: 'خشب الأرز المصقول',
          kind: 'material',
          subtitle: 'Grain Normal 0.9 · Clearcoat 0.15',
          params: { albedoMap: 'timber', normalMap: 'grain' },
        },
      ],
      'Add Environment Mats',
      'إضافة خامات البيئة'
    ),
    run: (project) => {
      const m1: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Terracotta Brick Wall',
        baseColor: '#B45309',
        emissive: '#000000',
        emissiveIntensity: 0,
        roughness: 0.82,
        metalness: 0.04,
        clearcoat: 0,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Opaque',
        albedoMap: 'brick',
        normalMap: 'brick',
        normalScale: 1.35,
        tiling: [2, 2],
      };
      const m2: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Polished Cedar Timber',
        baseColor: '#92400E',
        emissive: '#000000',
        emissiveIntensity: 0,
        roughness: 0.62,
        metalness: 0.02,
        clearcoat: 0.15,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Opaque',
        albedoMap: 'timber',
        normalMap: 'grain',
        normalScale: 0.9,
      };
      return {
        project: { ...project, materials: [...project.materials, m1, m2] },
        summary: 'Added Terracotta Brick Wall and Polished Cedar Timber PBR materials.',
      };
    },
  },
  {
    id: 'wf-mat-lava-crystal',
    category: 'materials',
    title: 'Magma Emissive & Emerald Crystal Pack',
    titleAr: 'خامات الحمم المتوهجة والكريستال الزمردي',
    subtitle: 'Creates glowing volcanic magma shader material and translucent faceted emerald crystal.',
    subtitleAr: 'خامات خاصة للعناصر السحرية والحمم البركانية والأحجار الكريمة.',
    outputsLabel: '+2 FX Materials',
    actionLabel: 'Create FX Mats',
    actionLabelAr: 'إضافة خامات المؤثرات',
    ...buildWorkflowDag(
      'wf-mat-lava-crystal',
      'Emissive & Transmissive Shaders',
      'مظللات التوهج والكريستال',
      [
        {
          title: 'Molten Magma Core',
          titleAr: 'خامة الحمم البركانية',
          kind: 'material',
          subtitle: 'Emissive #F97316 · Intensity 1.6',
          params: { emissive: '#F97316', emissiveIntensity: 1.6 },
        },
        {
          title: 'Translucent Emerald Crystal',
          titleAr: 'كريستال زمردي شفاف',
          kind: 'material',
          subtitle: 'Opacity 0.65 · Clearcoat 0.95',
          params: { renderingMode: 'Transparent', opacity: 0.65 },
        },
      ],
      'Add FX Materials',
      'إضافة خامات المؤثرات'
    ),
    run: (project) => {
      const m1: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Molten Magma Core',
        baseColor: '#7C2D12',
        emissive: '#F97316',
        emissiveIntensity: 1.6,
        roughness: 0.72,
        metalness: 0.1,
        clearcoat: 0.2,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Opaque',
        albedoMap: 'marble',
      };
      const m2: MaterialAsset = {
        id: makeUid('mat'),
        name: 'Emerald Crystal Shard',
        baseColor: '#10B981',
        emissive: '#059669',
        emissiveIntensity: 0.45,
        roughness: 0.12,
        metalness: 0.15,
        clearcoat: 0.95,
        opacity: 0.65,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Transparent',
      };
      return {
        project: { ...project, materials: [...project.materials, m1, m2] },
        summary: 'Added Molten Magma Core and Emerald Crystal Shard materials.',
      };
    },
  },

  // =========================================================================
  // 8) GAMEPLAY LOOPS & LOGIC (NEW)
  // =========================================================================
  {
    id: 'wf-loop-wave-survival',
    category: 'gameplay',
    title: 'Wave Survival Loop (4 Bots + Scoring)',
    titleAr: 'حلقة لعب البقاء (4 أعداء + نقاط + رسالة البداية)',
    subtitle: 'Drops 4 patrolling enemy bots at perimeter corners, 4 score orbs, and an on_play_start mission rule.',
    subtitleAr: 'ينشر 4 أعداء بدوريات حول الساحة مع 4 مكافآت ورسالة بدء الموجة.',
    outputsLabel: '+4 Enemies · +4 Coins · +1 Rule',
    actionLabel: 'Build Wave Loop',
    actionLabelAr: 'بناء موجة البقاء',
    ...buildWorkflowDag(
      'wf-loop-wave-survival',
      'Gameplay Wave Config',
      'إعدادات موجة القتال',
      [
        {
          title: 'Spawn 4 Corner Enemy Bots',
          titleAr: 'نشر 4 روبوتات في الزوايا',
          kind: 'character',
          subtitle: 'Patrol Radius 2.5m · Red Accent',
          params: { bots: 4, role: 'enemy', moveSpeed: 3.4 },
        },
        {
          title: 'Place 4 Energy Core Pickups',
          titleAr: 'توزيع 4 مكافآت طاقة',
          kind: 'prop',
          subtitle: '+125 Points Each',
          params: { coins: 4, scoreValue: 125 },
        },
        {
          title: 'Wire Wave Start Banner',
          titleAr: 'ربط رسالة بدء الموجة',
          kind: 'logic',
          subtitle: 'on_play_start -> Alert',
          params: { trigger: 'on_play_start' },
        },
      ],
      'Activate Survival Wave',
      'تفعيل موجة البقاء'
    ),
    run: (project) => {
      const matId = project.materials[3]?.id ?? project.materials[0]?.id ?? 'mat-slate';
      const goldId = project.materials[4]?.id ?? matId;
      const added: SceneEntity[] = [];
      const corners: [number, number][] = [[-5, -5], [5, -5], [-5, 5], [5, 5]];
      corners.forEach(([x, z], i) => {
        const b = createCharacterEntity('robot', project.entities.length + i + 1, matId);
        b.name = `Wave Raider ${i + 1}`;
        b.role = 'enemy';
        b.patrol = true;
        b.patrolRadius = 2.5;
        b.moveSpeed = 3.4;
        b.accentColor = '#EF4444';
        b.transform.position = [x, 0, z];
        added.push(b);

        const c = createPropEntity('coin', project.entities.length + 4 + i + 1, goldId);
        c.name = `Wave Core ${i + 1}`;
        c.collectible = true;
        c.scoreValue = 125;
        c.transform.position = [x * 0.55, 0.8, z * 0.55];
        added.push(c);
      });
      const rule: LogicRule = {
        id: makeUid('rule'),
        name: 'Wave 01 Start Prompt',
        enabled: true,
        trigger: 'on_play_start',
        triggerParam: 'start',
        action: 'show_message',
        targetEntityId: added[0].id,
        actionValue: 'Wave 01 Active: Evade Raiders & Collect 4 Cores!',
      };
      return {
        project: {
          ...project,
          entities: [...project.entities, ...added],
          logicRules: [...project.logicRules, rule],
        },
        summary: 'Generated Wave Survival Loop with 4 Raiders, 4 Cores, and start rule.',
      };
    },
  },
  {
    id: 'wf-loop-key-doors',
    category: 'gameplay',
    title: 'Interactive Switch & Gate Puzzle Loop',
    titleAr: 'لغز المفتاح والبوابة التفاعلي (KeyQ / Click)',
    subtitle: 'Creates a Pillar Switch, Target Light, and Obstacle Wall wired with 2 Visual Logic rules.',
    subtitleAr: 'يضيف عمود تحكم ومصباحاً وجداراً مع قاعدتي منطق للفتح والإضاءة.',
    outputsLabel: '+3 Entities · +2 Logic Rules',
    actionLabel: 'Build Puzzle Loop',
    actionLabelAr: 'بناء لغز المفتاح',
    ...buildWorkflowDag(
      'wf-loop-key-doors',
      'Puzzle Trigger Input',
      'إشارة حل اللغز',
      [
        {
          title: 'Spawn Switch Pillar & Barrier',
          titleAr: 'وضع عمود المفتاح والحاجز',
          kind: 'prop',
          subtitle: 'Switch Pillar + Target Wall',
          params: { switchPos: '[-2,0,2]', wallPos: '[0,0,-3]' },
        },
        {
          title: 'Toggle Light + Hide Barrier Rules',
          titleAr: 'قواعد الإضاءة وفتح البوابة',
          kind: 'logic',
          subtitle: 'Click Switch / KeyQ -> Open',
          params: { rules: 2, trigger: 'on_entity_click' },
        },
      ],
      'Activate Puzzle Loop',
      'تفعيل لغز البوابة'
    ),
    run: (project) => {
      const matId = project.materials[1]?.id ?? project.materials[0]?.id ?? 'mat-concrete';
      const sw = createPropEntity('pillar', project.entities.length + 1, project.materials[0]?.id ?? matId);
      sw.name = 'Puzzle Switch Pillar';
      sw.transform.position = [-2.2, 0, 2.2];
      sw.transform.scale = [0.7, 0.75, 0.7];

      const barrier = createPropEntity('wall', project.entities.length + 2, matId);
      barrier.name = 'Sealed Vault Barrier';
      barrier.transform.position = [0, 0, -3.2];

      const beacon = createLightEntity(project.entities.length + 3);
      beacon.lightKind = 'point';
      beacon.name = 'Puzzle Beacon Light';
      beacon.color = '#10B981';
      beacon.intensity = 25;
      beacon.enabled = false;
      beacon.transform.position = [0, 4, -3.2];

      const r1: LogicRule = {
        id: makeUid('rule'),
        name: 'Unlock Barrier on Switch Click',
        enabled: true,
        trigger: 'on_entity_click',
        triggerParam: sw.id,
        action: 'toggle_visibility',
        targetEntityId: barrier.id,
        actionValue: '1',
      };
      const r2: LogicRule = {
        id: makeUid('rule'),
        name: 'Ignite Beacon (KeyQ)',
        enabled: true,
        trigger: 'on_key_press',
        triggerParam: 'KeyQ',
        action: 'toggle_light',
        targetEntityId: beacon.id,
        actionValue: '1',
      };
      return {
        project: {
          ...project,
          entities: [...project.entities, sw, barrier, beacon],
          logicRules: [...project.logicRules, r1, r2],
        },
        summary: 'Created Interactive Switch & Gate Puzzle (click pillar or press KeyQ).',
      };
    },
  },
  {
    id: 'wf-loop-speedrun-timer',
    category: 'gameplay',
    title: 'Speedrun Coin Rush (8 Coins + Turbo Speed)',
    titleAr: 'سباق جمع العملات السريع (8 عملات + سرعة 1.45x)',
    subtitle: 'Scatters 8 high-value coins along a figure-8 path and boosts locomotion speed multiplier to 1.45x.',
    subtitleAr: 'يوزع 8 عملات في مسار سريع ويرفع سرعة حركة اللاعب بنسبة 45%.',
    outputsLabel: '+8 Coins · Speed 1.45x',
    actionLabel: 'Build Speedrun',
    actionLabelAr: 'بناء سباق السرعة',
    ...buildWorkflowDag(
      'wf-loop-speedrun-timer',
      'Speedrun Track Curve',
      'مسار سباق السرعة',
      [
        {
          title: 'Place 8 Figure-8 Gold Coins',
          titleAr: 'توزيع 8 عملات في المسار',
          kind: 'prop',
          subtitle: '150 Score Each · Figure-8',
          params: { coins: 8, totalScore: 1200 },
        },
        {
          title: 'Boost Speed Multiplier (1.45x)',
          titleAr: 'تفعيل السرعة الفائقة',
          kind: 'physics',
          subtitle: 'Turbo Locomotion Profile',
          params: { playerSpeedMultiplier: 1.45 },
        },
      ],
      'Start Coin Rush',
      'تفعيل سباق العملات'
    ),
    run: (project) => {
      const goldId = project.materials[4]?.id ?? project.materials[0]?.id ?? 'mat-gold';
      const coins: SceneEntity[] = Array.from({ length: 8 }).map((_, i) => {
        const t = (i / 8) * Math.PI * 2;
        const c = createPropEntity('coin', project.entities.length + i + 1, goldId);
        c.name = `Rush Coin ${i + 1}`;
        c.collectible = true;
        c.scoreValue = 150;
        c.transform.position = [Number((Math.sin(t) * 5.2).toFixed(2)), 0.75, Number((Math.sin(t * 2) * 3.2).toFixed(2))];
        return c;
      });
      const basePhys = project.physics ?? DEFAULT_PHYSICS_CONFIG;
      return {
        project: {
          ...project,
          entities: [...project.entities, ...coins],
          physics: { ...basePhys, playerSpeedMultiplier: 1.45 },
        },
        summary: 'Generated 8-Coin Figure-8 Speedrun Rush with 1.45x movement speed.',
      };
    },
  },

  // =========================================================================
  // 9) VFX & AUDIO (NEW)
  // =========================================================================
  {
    id: 'wf-vfx-neon-beacons',
    category: 'audio_vfx',
    title: 'Emissive Arena Beacons & Glow Pillars',
    titleAr: 'أعمدة إضاءة النيون وتوهج الساحة',
    subtitle: 'Creates an emissive cyan beacon material and spawns 4 illuminated waypoint pillars + point lights.',
    subtitleAr: 'يضيف مادة متوهجة و4 أعمدة توجيه مضيئة في زوايا الساحة.',
    outputsLabel: '+1 Glow Mat · +4 Pillars · +2 Lights',
    actionLabel: 'Deploy Beacons',
    actionLabelAr: 'نشر منارات التوهج',
    ...buildWorkflowDag(
      'wf-vfx-neon-beacons',
      'VFX Glow Pipeline',
      'مسار الإضاءة والتوهج',
      [
        {
          title: 'Synthesize Beacon Emissive Mat',
          titleAr: 'إنشاء خامة التوهج',
          kind: 'material',
          subtitle: 'Emissive #22D3EE · Intensity 1.5',
          params: { emissive: '#22D3EE', emissiveIntensity: 1.5 },
        },
        {
          title: 'Mount 4 Pillars + 2 Point Lights',
          titleAr: 'تثبيت 4 أعمدة ومصباحين',
          kind: 'light',
          subtitle: 'Symmetrical Glow Framing',
          params: { pillars: 4, pointLights: 2 },
        },
      ],
      'Ignite Arena Beacons',
      'إشعال منارات الساحة'
    ),
    run: (project) => {
      const mat: MaterialAsset = {
        id: makeUid('mat'),
        name: 'VFX Beacon Cyan',
        baseColor: '#0891B2',
        emissive: '#22D3EE',
        emissiveIntensity: 1.5,
        roughness: 0.2,
        metalness: 0.35,
        clearcoat: 0.8,
        opacity: 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: 'Opaque',
      };
      const added: SceneEntity[] = [];
      const locs: [number, number][] = [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]];
      locs.forEach(([x, z], i) => {
        const p = createPropEntity('pillar', project.entities.length + i + 1, mat.id);
        p.name = `Glow Beacon ${i + 1}`;
        p.transform.position = [x, 0, z];
        p.transform.scale = [0.65, 1.35, 0.65];
        added.push(p);
      });
      const l1 = createLightEntity(project.entities.length + 5);
      l1.lightKind = 'point';
      l1.name = 'Beacon Glow East';
      l1.color = '#22D3EE';
      l1.intensity = 24;
      l1.transform.position = [5.5, 4.2, 0];
      const l2 = createLightEntity(project.entities.length + 6);
      l2.lightKind = 'point';
      l2.name = 'Beacon Glow West';
      l2.color = '#22D3EE';
      l2.intensity = 24;
      l2.transform.position = [-5.5, 4.2, 0];
      return {
        project: {
          ...project,
          materials: [...project.materials, mat],
          entities: [...project.entities, ...added, l1, l2],
        },
        summary: 'Added VFX Beacon Cyan material, 4 illuminated pillars, and 2 cyan lights.',
      };
    },
  },
  {
    id: 'wf-vfx-sound-hooks',
    category: 'audio_vfx',
    title: 'Bind Gameplay WebAudio SFX Triggers',
    titleAr: 'ربط المؤثرات الصوتية بأحداث اللعب (WebAudio)',
    subtitle: 'Attaches on_play_start, Spacebar jump, and pickup collect rules so Spark WebAudio SFX fire live.',
    subtitleAr: 'يربط بدء اللعب والقفز وجمع العملات بتشغيل أصوات WebAudio التفاعلية.',
    outputsLabel: '+3 Audio Trigger Rules',
    actionLabel: 'Bind SFX Triggers',
    actionLabelAr: 'ربط المؤثرات الصوتية',
    ...buildWorkflowDag(
      'wf-vfx-sound-hooks',
      'Spark WebAudio Bus',
      'ناقل الصوتيات الفوري',
      [
        {
          title: 'Hook on_play_start Fanfare',
          titleAr: 'صوت بدء المرحلة',
          kind: 'audio',
          subtitle: 'Play Start Audio Chime',
          params: { trigger: 'on_play_start', sfxBank: 'SparkSynth' },
        },
        {
          title: 'Hook Space Jump + Collect SFX',
          titleAr: 'ربط صوت القفز والالتقاط',
          kind: 'logic',
          subtitle: 'on_key_press(Space) + on_collect',
          params: { spaceRule: true, collectRule: true },
        },
      ],
      'Enable Live Game Audio',
      'تفعيل صوتيات اللعب'
    ),
    run: (project) => {
      const targetId = project.entities[0]?.id ?? 'char-player';
      const r1: LogicRule = {
        id: makeUid('rule'),
        name: 'Audio Cue: Play Start Fanfare',
        enabled: true,
        trigger: 'on_play_start',
        triggerParam: 'start',
        action: 'show_message',
        targetEntityId: targetId,
        actionValue: 'Audio SFX Active · Jump (Space) & Collect!',
      };
      const r2: LogicRule = {
        id: makeUid('rule'),
        name: 'Audio Cue: Jump Impulse (Space)',
        enabled: true,
        trigger: 'on_key_press',
        triggerParam: 'Space',
        action: 'add_score',
        targetEntityId: targetId,
        actionValue: '5',
      };
      const r3: LogicRule = {
        id: makeUid('rule'),
        name: 'Audio Cue: Pickup Chime',
        enabled: true,
        trigger: 'on_collect',
        triggerParam: '',
        action: 'add_score',
        targetEntityId: targetId,
        actionValue: '25',
      };
      return {
        project: {
          ...project,
          logicRules: [...project.logicRules, r1, r2, r3],
        },
        summary: 'Bound 3 live WebAudio SFX gameplay trigger rules (Play, Jump, Collect).',
      };
    },
  },

  // =========================================================================
  // 10) DIVERSE SPECIALIZED STUDIOS
  // =========================================================================
  {
    id: 'wf-spec-factory',
    category: 'specialized',
    title: 'Fakutori Automation & Alchemy Studio',
    titleAr: 'وورك فلو ألعاب المصانع والأتمتة (Fakutori)',
    subtitle: 'Jump to the 3D Conveyor Grid, Element Recipe Book, Waka Helpers & Unity Factory C# exporter.',
    subtitleAr: 'الانتقال مباشرة لاستوديو بناء خطوط الإنتاج ووصفات العناصر وعمال Waka.',
    outputsLabel: '3D Grid · 24 Recipes · C#',
    actionLabel: 'Open Factory Studio',
    actionLabelAr: 'فتح استوديو المصانع',
    ...buildWorkflowDag(
      'wf-spec-factory',
      'Factory Grid Blueprint',
      'مخطط شبكة المصنع',
      [
        {
          title: '3D Conveyor & Machine Grid',
          titleAr: 'شبكة السيور والآلات 3D',
          kind: 'prop',
          subtitle: 'Source, Splitter, Combiner, Seller',
          params: { grid: '10x10', buildings: 8 },
        },
        {
          title: '24 Element Recipes + Waka AI',
          titleAr: '24 وصفة دمج وعمال Waka',
          kind: 'logic',
          subtitle: 'Auto-Craft + Unity C# Export',
          params: { recipes: 24, helpers: 'Waka' },
        },
      ],
      'Enter Factory Studio',
      'فتح استوديو المصانع'
    ),
    run: (project) => ({
      project,
      summary: 'Switched to Fakutori-style Automation Factory Studio.',
      navigateTo: 'factory',
    }),
  },
  {
    id: 'wf-spec-spark',
    category: 'specialized',
    title: 'Unity Spark AI Prompt-to-Game Studio',
    titleAr: 'وورك فلو Unity Spark بالذكاء الاصطناعي',
    subtitle: 'Build worlds via natural language prompts, Spatial Point & Prompt, Web Audio SFX & WebGPU WGSL.',
    subtitleAr: 'بناء المشاهد بالأوامر وتوليد المؤثرات الصوتية ومظللات WebGPU.',
    outputsLabel: 'Prompt AI · SFX · WGSL',
    actionLabel: 'Open Unity Spark',
    actionLabelAr: 'فتح Unity Spark',
    ...buildWorkflowDag(
      'wf-spec-spark',
      'Natural Language Prompt',
      'أمر بناء بالذكاء الاصطناعي',
      [
        {
          title: 'Gemini Prompt-to-Scene Engine',
          titleAr: 'محرك تحويل النص لمشهد',
          kind: 'logic',
          subtitle: 'Spatial Point & Prompt Builder',
          params: { model: 'Gemini', spatialMode: true },
        },
        {
          title: 'WebGPU WGSL + WebAudio Synth',
          titleAr: 'مظللات WebGPU والصوتيات',
          kind: 'audio',
          subtitle: 'Zero-Asset Procedural Output',
          params: { webgpu: true, proceduralAudio: true },
        },
      ],
      'Enter Spark Studio',
      'فتح استوديو سبارك'
    ),
    run: (project) => ({
      project,
      summary: 'Switched to Unity Spark AI Studio.',
      navigateTo: 'spark',
    }),
  },
  {
    id: 'wf-spec-2d',
    category: 'specialized',
    title: 'Unity 2D Platformer & Sprite Workflow',
    titleAr: 'وورك فلو ألعاب 2D والسبرايت والأنيميتور',
    subtitle: 'Open the 2D Platformer playground with Sprite Editor, Polygon Collider 2D, and 2D Physics.',
    subtitleAr: 'الانتقال لبيئة تطوير ألعاب 2D مع تقطيع السبرايت والفيزياء الثنائية.',
    outputsLabel: '2D Physics · Sprites · VFX',
    actionLabel: 'Open 2D Studio',
    actionLabelAr: 'فتح ستوديو 2D',
    ...buildWorkflowDag(
      'wf-spec-2d',
      '2D Sprite Sheet Asset',
      'ملف رسوميات 2D',
      [
        {
          title: 'Sprite Slicer & Animator 2D',
          titleAr: 'مقطع السبرايت والأنيميتور',
          kind: 'character',
          subtitle: 'Frame Slicing + State Machine',
          params: { dimension: '2D', polygonCollider: true },
        },
        {
          title: 'Rigidbody2D + Particle Burst',
          titleAr: 'فيزياء 2D والمؤثرات',
          kind: 'physics',
          subtitle: 'Live 2D Playable Canvas',
          params: { gravity2D: 9.8, doubleJump: true },
        },
      ],
      'Enter 2D Studio',
      'فتح ستوديو 2D'
    ),
    run: (project) => ({
      project,
      summary: 'Switched to Unity 2D Platformer Studio.',
      navigateTo: 'platformer2d',
    }),
  },
  {
    id: 'wf-spec-robotics',
    category: 'specialized',
    title: 'Robotics URDF & Digital Twin Workflow',
    titleAr: 'وورك فلو الروبوتات والتوأم الرقمي (URDF)',
    subtitle: 'Inspect articulated robot kinematics, ROS2 bridges, and send bots straight into the 3D Editor.',
    subtitleAr: 'استعراض حركية الروبوتات وتصديرها إلى المشهد ثلاثي الأبعاد.',
    outputsLabel: 'URDF · Kinematics · Twins',
    actionLabel: 'Open Robotics Studio',
    actionLabelAr: 'فتح ستوديو الروبوتات',
    ...buildWorkflowDag(
      'wf-spec-robotics',
      'URDF / ROS2 Manifest',
      'ملف تعريف الروبوت URDF',
      [
        {
          title: 'Parse Joint Kinematics Tree',
          titleAr: 'تحليل مفاصل وحركة الروبوت',
          kind: 'character',
          subtitle: 'AGV & Articulated Arms',
          params: { format: 'URDF', ros2Bridge: true },
        },
      ],
      'Enter Robotics Studio',
      'فتح ستوديو الروبوتات'
    ),
    run: (project) => ({
      project,
      summary: 'Switched to Robotics & Digital Twin Studio.',
      navigateTo: 'robotics',
    }),
  },
  {
    id: 'wf-spec-derby',
    category: 'specialized',
    title: 'Demolition Derby 3D Vehicle Arena',
    titleAr: 'وورك فلو حلبة تصادم المركبات (Demolition Arena)',
    subtitle: 'Configure custom physics cars, rival AI vehicles, floodlights, and send them into the 3D Editor.',
    subtitleAr: 'تجهيز سيارات التصادم وحلبة المنافسة وإرسالها للمحرر.',
    outputsLabel: 'Vehicles · Rival AI · Arena',
    actionLabel: 'Open Derby Arena',
    actionLabelAr: 'فتح حلبة السيارات',
    ...buildWorkflowDag(
      'wf-spec-derby',
      'Derby Garage Config',
      'كراج سيارات الحلبة',
      [
        {
          title: 'Vehicle Chassis + Rival Bots',
          titleAr: 'هيكل المركبات والخصوم',
          kind: 'prop',
          subtitle: 'Floodlights + Gate Obstacles',
          params: { cars: 4, arena: 'Derby' },
        },
      ],
      'Enter Derby Arena',
      'فتح حلبة السيارات'
    ),
    run: (project) => ({
      project,
      summary: 'Switched to 3D Demolition Derby Arena Studio.',
      navigateTo: 'arena',
    }),
  },
  {
    id: 'wf-spec-ai',
    category: 'specialized',
    title: 'AI Scene Co-Pilot & Batch Generator',
    titleAr: 'وورك فلو المساعد الذكي وتوليد المشاهد (AI)',
    subtitle: 'Use the AI Scene Agent to spawn characters, materials, lights, and gameplay rules from text.',
    subtitleAr: 'استخدام وكيل الذكاء الاصطناعي لتوليد الكائنات والقواعد نصياً.',
    outputsLabel: 'AI Agent · Batch Actions',
    actionLabel: 'Open AI Assistant',
    actionLabelAr: 'فتح مساعد الذكاء',
    ...buildWorkflowDag(
      'wf-spec-ai',
      'Scene Graph Context',
      'سياق المشهد الحالي',
      [
        {
          title: 'AI Action Batch Planner',
          titleAr: 'مخطط الأوامر الذكي',
          kind: 'logic',
          subtitle: 'Characters + Mats + Lights',
          params: { batchMode: true },
        },
      ],
      'Enter AI Studio',
      'فتح استوديو الذكاء'
    ),
    run: (project) => ({
      project,
      summary: 'Switched to AI Scene Generator & Assistant.',
      navigateTo: 'ai',
    }),
  },
  {
    id: 'wf-3d-game-space-colony',
    category: 'gameplay',
    targetDimension: '3d',
    title: '3D Game: Lunar Crater Low-G Colony',
    titleAr: 'لعبة 3D كاملة: مستعمرة القمر (جاذبية منخفضة + روبوتات)',
    subtitle: 'Generates a complete playable 3D lunar sci-fi stage with low moon gravity, Explorer hero, orbiting drones, neon pillars, and moon cores.',
    subtitleAr: 'يولد لعبة فضائية 3D متكاملة بجاذبية القمر المنخفضة وبطل مستكشف وروبوتات دورية ومنصات ومكافآت طاقة.',
    outputsLabel: 'Complete 3D Sci-Fi Game',
    actionLabel: 'Generate 3D Space Game',
    actionLabelAr: 'توليد لعبة الفضاء 3D',
    ...buildWorkflowDag(
      'wf-3d-game-space-colony',
      'Lunar Colony Architect',
      'مهندس مستعمرة القمر',
      [
        {
          title: 'Low-G Lunar Physics + Atmosphere',
          titleAr: 'جاذبية القمر والجو الفضائي',
          kind: 'physics',
          subtitle: 'gravity=3.2 · jumpMultiplier=1.6',
          params: { gravity: 3.2, jumpMultiplier: 1.6, playerSpeedMultiplier: 1.2 },
        },
        {
          title: 'Space Drones + Energy Cores',
          titleAr: 'روبوتات الدوريات ونواة الطاقة',
          kind: 'character',
          subtitle: 'Adjustable Enemy & Coin Counts',
          params: { enemies: 4, coins: 6 },
        },
        {
          title: 'Spotlights + Follow Cam + Exit Gate',
          titleAr: 'إضاءة فضائية + كاميرا + بوابة',
          kind: 'camera',
          subtitle: 'Playable 3D Sci-Fi Loop',
          params: { fov: 56 },
        },
      ],
      'Play Lunar 3D Game',
      'تشغيل لعبة القمر 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(Number(p?.enemies ?? 4))));
      const coins = Math.max(1, Math.min(10, Math.round(Number(p?.coins ?? 6))));
      const gravity = Math.max(1.5, Math.min(16, Number(p?.gravity ?? 3.2)));
      const jumpMultiplier = Math.max(0.6, Math.min(2.5, Number(p?.jumpMultiplier ?? 1.6)));
      const playerSpeedMultiplier = Math.max(0.6, Math.min(2.2, Number(p?.playerSpeedMultiplier ?? 1.2)));
      const next = synthesize3DGameFromSpec(project, {
        title: 'Lunar Crater Colony 3D',
        theme: 'space_colony',
        heroArchetype: 'explorer',
        enemyCount: enemies,
        coinCount: coins,
        gravity,
        jumpMultiplier,
        speedMultiplier: playerSpeedMultiplier,
      });
      return {
        project: next,
        summary: `Generated Complete 3D Space Game: Lunar Crater Colony (${enemies} drones, ${coins} cores, g=${gravity}).`,
      };
    },
  },
  {
    id: 'wf-3d-game-knight-citadel',
    category: 'gameplay',
    targetDimension: '3d',
    title: '3D Game: Obsidian Knight Citadel Quest',
    titleAr: 'لعبة 3D كاملة: قلعة الفارس والأوبسيديان',
    subtitle: 'Generates an atmospheric medieval castle courtyard with Knight hero, guard sentinels, ancient stone pillars, warm torches, and treasure crowns.',
    subtitleAr: 'يولد لعبة قلعة فرسان 3D كاملة بفارس مدرع وأعمدة حجرية وإضاءات مشاعل وكنوز ذهبية وحراس.',
    outputsLabel: 'Complete 3D Knight Game',
    actionLabel: 'Generate 3D Knight Game',
    actionLabelAr: 'توليد لعبة الفارس 3D',
    ...buildWorkflowDag(
      'wf-3d-game-knight-citadel',
      'Citadel Fortress Builder',
      'باني قلعة الفرسان',
      [
        {
          title: 'Medieval Stone Pillars + Arch Gate',
          titleAr: 'أعمدة القلعة وبوابة النصر',
          kind: 'prop',
          subtitle: 'Vault Courtyard Architecture',
          params: { pillars: 6, coins: 6 },
        },
        {
          title: 'Knight Hero + Guard Sentinels',
          titleAr: 'الفارس والحراس الأعداء',
          kind: 'character',
          subtitle: 'Knight Rig + Patrol AI',
          params: { enemies: 4 },
        },
        {
          title: 'Torch Amber Spotlights + Cam',
          titleAr: 'مشاعل دافئة وكاميرا تتبع',
          kind: 'light',
          subtitle: 'Warm Dramatic Shadows',
          params: { gravity: 10.2 },
        },
      ],
      'Play Knight Citadel 3D',
      'تشغيل قلعة الفارس 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(Number(p?.enemies ?? 4))));
      const coins = Math.max(1, Math.min(10, Math.round(Number(p?.coins ?? 6))));
      const gravity = Math.max(3, Math.min(18, Number(p?.gravity ?? 10.2)));
      const next = synthesize3DGameFromSpec(project, {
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
        summary: `Generated Complete 3D Knight Citadel Game with ${enemies} sentinels & ${coins} treasure coins.`,
      };
    },
  },
  {
    id: 'wf-3d-game-cyber-parkour',
    category: 'levels',
    targetDimension: '3d',
    title: '3D Game: Neon Cyberpunk Sky Parkour',
    titleAr: 'لعبة 3D كاملة: باركور أبراج النيون الليلية',
    subtitle: 'Builds a high-altitude neon night arena with stepped glowing platforms, bouncy jumps, cyber patrol drones, and summit coins.',
    subtitleAr: 'يولد مدينة باركور ليلية 3D بمنصات نيون متدرجة وقفز عالٍ وطائرات درون وعملات متوهجة.',
    outputsLabel: 'Complete 3D Parkour Game',
    actionLabel: 'Generate 3D Parkour Game',
    actionLabelAr: 'توليد لعبة باركور 3D',
    ...buildWorkflowDag(
      'wf-3d-game-cyber-parkour',
      'Neon Parkour Synthesizer',
      'مولد باركور النيون',
      [
        {
          title: 'Stepped Neon Platforms + Arch',
          titleAr: 'منصات النيون المتصاعدة',
          kind: 'level',
          subtitle: 'Vertical 3D Parkour Track',
          params: { coins: 7 },
        },
        {
          title: 'Snappy Parkour Physics + Patrols',
          titleAr: 'فيزياء القفز السريع والأعداء',
          kind: 'physics',
          subtitle: 'jumpMultiplier=1.45 · Speed 1.25x',
          params: { enemies: 3, jumpMultiplier: 1.45, playerSpeedMultiplier: 1.25 },
        },
      ],
      'Play Cyber Parkour 3D',
      'تشغيل باركور النيون 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(Number(p?.enemies ?? 3))));
      const coins = Math.max(2, Math.min(10, Math.round(Number(p?.coins ?? 7))));
      const jumpMultiplier = Math.max(0.7, Math.min(2.5, Number(p?.jumpMultiplier ?? 1.45)));
      const speedMultiplier = Math.max(0.7, Math.min(2.2, Number(p?.playerSpeedMultiplier ?? 1.25)));
      const next = synthesize3DGameFromSpec(project, {
        title: 'Neon Cyber Parkour 3D',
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
        summary: `Generated Complete 3D Cyber Parkour Game: ${coins} coins, ${enemies} drones & jump=${jumpMultiplier}x.`,
      };
    },
  },
  {
    id: 'wf-3d-game-volcano-raid',
    category: 'gameplay',
    targetDimension: '3d',
    title: '3D Game: Volcanic Mech Survival Raid',
    titleAr: 'لعبة 3D كاملة: غارة الحمم والصمود (Survival Arena)',
    subtitle: 'Generates a crimson volcanic battleground with tactical crate cover, 5 aggressive raider bots, embers lighting, and victory beacons.',
    subtitleAr: 'يولد ساحة صمود بركانية 3D مع متاريس وصناديق و5 أعداء مهاجمين وإضاءات حمم ومكافآت.',
    outputsLabel: 'Complete 3D Survival Game',
    actionLabel: 'Generate 3D Survival Raid',
    actionLabelAr: 'توليد لعبة الصمود 3D',
    ...buildWorkflowDag(
      'wf-3d-game-volcano-raid',
      'Survival Raid Generator',
      'مولد غارة الصمود',
      [
        {
          title: 'Volcanic Arena + Crate Cover',
          titleAr: 'ساحة الحمم والمتاريس',
          kind: 'prop',
          subtitle: 'Tactical Cover Walls & Crates',
          params: { coins: 5 },
        },
        {
          title: '5 Aggressive Raider Bots',
          titleAr: '5 روبوتات مهاجمة في الساحة',
          kind: 'character',
          subtitle: 'Fast Patrol Waves',
          params: { enemies: 5, playerSpeedMultiplier: 1.3 },
        },
      ],
      'Play Volcanic Raid 3D',
      'تشغيل غارة الصمود 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(Number(p?.enemies ?? 5))));
      const coins = Math.max(1, Math.min(10, Math.round(Number(p?.coins ?? 5))));
      const speedMultiplier = Math.max(0.7, Math.min(2.2, Number(p?.playerSpeedMultiplier ?? 1.3)));
      const next = synthesize3DGameFromSpec(project, {
        title: 'Volcanic Survival Raid 3D',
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
        summary: `Generated Complete 3D Volcanic Survival Game with ${enemies} raiders & tactical cover.`,
      };
    },
  },
  {
    id: 'wf-3d-game-oasis-quest',
    category: 'levels',
    targetDimension: '3d',
    title: '3D Game: Sunlit Oasis & Vehicle Rally Quest',
    titleAr: 'لعبة 3D كاملة: مغامرة الواحة المشمسة والمركبات',
    subtitle: 'Generates a vibrant daylight desert oasis with temple pillars, GT rover vehicles, golden sun coins, and smooth speedrun physics.',
    subtitleAr: 'يولد عالماً مشمساً 3D بالواحة الذهبية والسيارات السريعة والأعمدة والعملات الوفيرة.',
    outputsLabel: 'Complete 3D Oasis Game',
    actionLabel: 'Generate 3D Oasis Game',
    actionLabelAr: 'توليد لعبة الواحة 3D',
    ...buildWorkflowDag(
      'wf-3d-game-oasis-quest',
      'Oasis Quest Architect',
      'مهندس مغامرة الواحة',
      [
        {
          title: 'Daylight Oasis + GT Rovers',
          titleAr: 'الواحة المشمسة والسيارات',
          kind: 'level',
          subtitle: 'Trees, Rocks, Vehicles & Gate',
          params: { coins: 8 },
        },
        {
          title: 'Turbo Explorer + Guardians',
          titleAr: 'البطل السريع والحراس',
          kind: 'physics',
          subtitle: 'Speed 1.35x + Spotlights',
          params: { enemies: 3, playerSpeedMultiplier: 1.35 },
        },
      ],
      'Play Oasis Quest 3D',
      'تشغيل لعبة الواحة 3D'
    ),
    run: (project, _c, p) => {
      const enemies = Math.max(1, Math.min(8, Math.round(Number(p?.enemies ?? 3))));
      const coins = Math.max(2, Math.min(10, Math.round(Number(p?.coins ?? 8))));
      const speedMultiplier = Math.max(0.7, Math.min(2.2, Number(p?.playerSpeedMultiplier ?? 1.35)));
      const next = synthesize3DGameFromSpec(project, {
        title: 'Golden Oasis Expedition 3D',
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
        summary: `Generated Complete 3D Oasis Expedition: GT Vehicles, ${coins} Gold Coins & ${enemies} guardians.`,
      };
    },
  },
];

export type Synthesize3DTheme =
  | 'space_colony'
  | 'knight_castle'
  | 'cyber_parkour'
  | 'volcano_arena'
  | 'desert_oasis';

export interface Synthesize3DSpec {
  title: string;
  theme: Synthesize3DTheme;
  heroArchetype: 'explorer' | 'knight';
  enemyCount: number;
  coinCount: number;
  gravity: number;
  jumpMultiplier: number;
  speedMultiplier: number;
  multiLevel?: boolean;
}

export function synthesize3DGameFromSpec(baseProject: ForgeProject, spec: Synthesize3DSpec): ForgeProject {
  return buildTenLevel3DGame(baseProject, {
    title: spec.title,
    startThemeKey: spec.theme,
    heroArchetype: spec.heroArchetype,
    baseSpeedMult: spec.speedMultiplier,
    baseJumpMult: spec.jumpMultiplier,
    baseGravityOverride: spec.gravity,
  });
}

