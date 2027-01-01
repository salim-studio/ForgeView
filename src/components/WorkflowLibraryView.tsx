import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Box,
  Camera,
  CheckCircle2,
  Circle,
  Compass,
  Copy,
  Download,
  Eye,
  FileCode2,
  Film,
  Flag,
  Flame,
  GitBranch,
  Layers,
  Palette,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Shield,
  Sliders,
  Sparkles,
  Sun,
  Swords,
  Trash2,
  Users,
  Wand2,
  Workflow,
} from 'lucide-react';
import { InstantGameGeneratorPanel } from './InstantGameGeneratorPanel';
import { MiniWorkflowDiagram, VisualWorkflowCanvas } from './VisualWorkflowCanvas';
import { WorkflowPreviewPlayer } from './WorkflowPreviewPlayer';
import { Workflow2DPreviewPlayer } from './Workflow2DPreviewPlayer';
import { createCameraEntity, createLightEntity, makeUid } from '../data/forgePresets';
import {
  buildPublishableCupheadHtml,
  generateFullCupheadEdition,
  saveGeneratedCupheadGame,
} from '../data/cupheadWorkflows';
import {
  CUPHEAD_HERO_CATEGORIES,
  CUPHEAD_HERO_ROSTER,
} from '../data/cupheadCatalog';
import {
  buildPublishableHollowHtml,
  generateFullHollowEdition,
  saveGeneratedHollowGame,
} from '../data/hollowWorkflows';
import { HOLLOW_STORY_PRESETS, HollowStoryPreset } from '../data/hollowCatalog';
import {
  loadSaved2DState,
  PLAY_2D_ON_OPEN_KEY,
  save2DState,
  synthesize2DGameFromSpec,
} from '../data/platformer2dWorkflows';
import { ARMIES_CATALOG } from '../data/armiesCatalog';
import {
  generateFullStrategyGame,
  PENDING_STRATEGY_AUTOPLAY_KEY,
  saveGeneratedStrategyGame,
} from '../data/strategyWorkflows';
import {
  DEFAULT_PHYSICS_CONFIG,
  ensureProjectLevels,
  LEVEL_BLUEPRINT_PRESETS,
  switchProjectLevel,
  Synthesize3DTheme,
  synthesize3DGameFromSpec,
  WORKFLOW_TEMPLATES,
} from '../data/workflowCatalog';
import { CupheadGameTemplate, CupheadHeroStyle } from '../types/cuphead';
import { HollowGameEdition, HollowKnightSkin } from '../types/hollow';
import {
  ForgeProject,
  GameEngine,
  GameLevel,
  Language,
  PhysicsConfig,
  WorkspaceTab,
} from '../types/forge';
import {
  EnemyStyle2D,
  GameMode2D,
  HeroStyle2D,
  Platformer2DState,
  WorldStyle2D,
} from '../types/platformer2d';
import { StrategyGameTemplate, StrategyGenre } from '../types/strategy';
import { WorkflowCategoryId, WorkflowTemplate } from '../types/workflow';

interface WorkflowLibraryViewProps {
  project: ForgeProject;
  engine: GameEngine;
  language: Language;
  onEngineChange: (engine: GameEngine) => void;
  onCommitProject: (updater: (prev: ForgeProject) => ForgeProject) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
  onExportEngine: () => void;
  onPlayInEditor: () => void;
  initialVisualWorkflow?: { id: string; nonce: number } | null;
}

type WorkflowMainSubTab = 'generator' | 'visual' | 'library' | 'levels' | 'pipeline';

const CATEGORIES: { id: WorkflowCategoryId; label: string; labelAr: string }[] = [
  { id: 'all', label: 'All Workflows', labelAr: 'الكل' },
  { id: 'cuphead', label: 'Cuphead 40 Bosses', labelAr: 'كاب هيد 40 مستوى' },
  { id: 'hollow', label: 'Hollow Knight 20', labelAr: 'هولو نايت 20 مستوى' },
  { id: 'studio3d', label: '3D Studio', labelAr: 'ستوديو 3D' },
  { id: 'studio2d', label: '2D Studio', labelAr: 'ستوديو 2D' },
  { id: 'strategy', label: 'Strategy Games', labelAr: 'ألعاب الاستراتيجي' },
  { id: 'levels', label: 'Levels', labelAr: 'المستويات' },
  { id: 'characters', label: 'Characters', labelAr: 'الشخصيات' },
  { id: 'props', label: 'Props', labelAr: 'الأشياء' },
  { id: 'physics', label: 'Physics', labelAr: 'الفيزياء' },
  { id: 'cameras', label: 'Cameras', labelAr: 'الكاميرات' },
  { id: 'lighting', label: 'Lighting', labelAr: 'الإضاءات' },
  { id: 'materials', label: 'Materials', labelAr: 'الماتريالز' },
  { id: 'gameplay', label: 'Gameplay Loops', labelAr: 'حلقات اللعب' },
  { id: 'audio_vfx', label: 'VFX & Audio', labelAr: 'المؤثرات والصوت' },
  { id: 'specialized', label: 'Studios', labelAr: 'استوديوهات' },
];

export function WorkflowLibraryView({
  project,
  engine,
  language,
  onEngineChange,
  onCommitProject,
  onNavigateTab,
  onExportEngine,
  onPlayInEditor,
  initialVisualWorkflow,
}: WorkflowLibraryViewProps) {
  const isAr = language === 'ar';
  const [subTab, setSubTab] = useState<WorkflowMainSubTab>('generator');
  const [category, setCategory] = useState<WorkflowCategoryId>('all');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');
  const [activeStage, setActiveStage] = useState<number>(0);
  const [selectedVisualWfId, setSelectedVisualWfId] = useState<string>(WORKFLOW_TEMPLATES[0].id);

  useEffect(() => {
    if (!initialVisualWorkflow) return;
    setSelectedVisualWfId(initialVisualWorkflow.id);
    setSubTab('visual');
  }, [initialVisualWorkflow]);
  const [chainIds, setChainIds] = useState<string[]>([
    'wf-add-level-rooftop',
    'wf-light-3point',
    'wf-player-hero-rig',
    'wf-coin-ring',
    'wf-level-exit-portal',
  ]);
  const [autoVideoPreview, setAutoVideoPreview] = useState(true);
  const [previewSession, setPreviewSession] = useState<{
    title: string;
    titleAr: string;
    summary: string;
    category: Exclude<WorkflowCategoryId, 'all'> | 'chain';
    state2D?: Platformer2DState;
    nonce: number;
  } | null>(null);
  const [pipelineDim, setPipelineDim] = useState<'3d' | '2d' | 'strategy' | 'cuphead' | 'hollow'>('strategy');
  const [pipelineTheme3d, setPipelineTheme3d] = useState<Synthesize3DTheme>('cyber_parkour');
  const [pipelineWorld2d, setPipelineWorld2d] = useState<WorldStyle2D>('cyber_metropolis');
  const [pipelineStrategyGenre, setPipelineStrategyGenre] = useState<StrategyGenre>('siege_command');
  const [pipelinePlayerArmy, setPipelinePlayerArmy] = useState<string>(ARMIES_CATALOG[0]?.id || 'star-wars');
  const [pipelineEnemyArmy, setPipelineEnemyArmy] = useState<string>(
    ARMIES_CATALOG.find((a) => a.id === 'marvel-heroes')?.id || ARMIES_CATALOG[1]?.id || 'star-trek'
  );
  const [pipelineCupHero, setPipelineCupHero] = useState<CupheadHeroStyle>('cup_red');
  const [pipelineCupDiff, setPipelineCupDiff] = useState<number>(1);
  const [pipelineHollowSkin, setPipelineHollowSkin] = useState<HollowKnightSkin>('vessel_pale');
  const [pipelineHollowDiff, setPipelineHollowDiff] = useState<number>(1);
  const [pipelineHollowStory, setPipelineHollowStory] = useState<HollowStoryPreset['id']>('hallownest_classic');
  const [showHollowPipelinePreview, setShowHollowPipelinePreview] = useState(false);
  const [pipelineTitle, setPipelineTitle] = useState('');
  const [pipelineBuilding, setPipelineBuilding] = useState(false);
  const [pipelineBuiltBanner, setPipelineBuiltBanner] = useState<{
    dim: '2d' | '3d' | 'strategy' | 'cuphead' | 'hollow';
    title: string;
    summary: string;
    state2D?: Platformer2DState;
    strategyGame?: StrategyGameTemplate;
    cupheadGame?: CupheadGameTemplate;
    hollowGame?: HollowGameEdition;
  } | null>(null);

  const { levels, activeLevelId } = useMemo(() => ensureProjectLevels(project), [project]);
  const currentPhysics: PhysicsConfig = project.physics ?? DEFAULT_PHYSICS_CONFIG;

  const stats = useMemo(() => {
    const chars = project.entities.filter((e) => e.kind === 'character').length;
    const props = project.entities.filter((e) => e.kind === 'prop').length;
    const lights = project.entities.filter((e) => e.kind === 'light').length;
    const cameras = project.entities.filter((e) => e.kind === 'camera').length;
    const players = project.entities.filter((e) => e.kind === 'character' && e.role === 'player').length;
    const collectibles = project.entities.filter((e) => e.kind === 'prop' && e.collectible).length;
    return { chars, props, lights, cameras, players, collectibles };
  }, [project.entities]);

  const filteredWorkflows = useMemo(() => {
    return WORKFLOW_TEMPLATES.filter((w) => {
      if (category !== 'all' && w.category !== category) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          w.title.toLowerCase().includes(q) ||
          w.titleAr.includes(search) ||
          w.subtitle.toLowerCase().includes(q) ||
          w.subtitleAr.includes(search)
        );
      }
      return true;
    });
  }, [category, search]);

  const executeWorkflow = (
    wf: WorkflowTemplate,
    paramOverrides?: Record<string, string | number | boolean>
  ) => {
    let navTarget: WorkspaceTab | undefined;
    let msg = '';
    let generated2D: Platformer2DState | undefined;
    const base2D = loadSaved2DState();
    onCommitProject((prev) => {
      const res = wf.run(prev, base2D, paramOverrides);
      navTarget = res.navigateTo;
      msg = res.summary;
      if (res.state2D) generated2D = res.state2D;
      return {
        ...res.project,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    });
    if (msg) setNotice(msg);
    if (navTarget) {
      onNavigateTab(navTarget);
      return;
    }
    if (autoVideoPreview) {
      setPreviewSession({
        title: wf.title,
        titleAr: wf.titleAr,
        summary: msg || wf.subtitle,
        category: wf.category,
        state2D: generated2D,
        nonce: Date.now(),
      });
    }
  };

  const executeChain = (chain: WorkflowTemplate[]) => {
    if (chain.length === 0) return;
    let navTarget: WorkspaceTab | undefined;
    let generated2D: Platformer2DState | undefined;
    let generatedStrategy: StrategyGameTemplate | undefined;
    let generatedCuphead: CupheadGameTemplate | undefined;
    let generatedHollow: HollowGameEdition | undefined;
    let current2D = loadSaved2DState();
    onCommitProject((prev) => {
      let current = prev;
      for (const wf of chain) {
        const res = wf.run(current, current2D);
        current = res.project;
        if (res.state2D) {
          current2D = res.state2D;
          generated2D = res.state2D;
        }
        if (res.strategyGame) {
          generatedStrategy = res.strategyGame;
        }
        if (res.cupheadGame) {
          generatedCuphead = res.cupheadGame;
        }
        if (res.hollowGame) {
          generatedHollow = res.hollowGame;
        }
        if (res.navigateTo) navTarget = res.navigateTo;
      }
      return {
        ...current,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    });
    const msg = generatedHollow
      ? isAr
        ? `تم توليد لعبة هولو نايت 20 مستوى (${chain.length} خطوات متصلة): "${generatedHollow.titleAr}".`
        : `Executed Hollow Knight 20 Workflow Chain (${chain.length} connected steps): "${generatedHollow.title}".`
      : generatedCuphead
        ? isAr
          ? `تم توليد لعبة كاب هيد 40 مستوى (${chain.length} خطوات متصلة): "${generatedCuphead.titleAr}".`
          : `Executed Cuphead 40 Workflow Chain (${chain.length} connected steps): "${generatedCuphead.title}".`
        : generatedStrategy
        ? isAr
          ? `تم توليد لعبة استراتيجي كاملة (${chain.length} خطوات متصلة): "${(generatedStrategy as StrategyGameTemplate).titleAr}".`
          : `Executed Strategy Workflow Chain (${chain.length} connected steps) into Strategy Studio.`
        : generated2D
          ? isAr
            ? `تم توليد لعبة ومشهد 2D (${chain.length} خطوات متصلة).`
            : `Executed 2D Studio Chain (${chain.length} connected steps) into 2D Studio.`
          : isAr
            ? `تم تنفيذ السلسلة المرئية بنجاح (${chain.length} خطوات متصلة).`
            : `Executed Visual Workflow Chain (${chain.length} connected steps) into the 3D scene.`;
    setNotice(msg);
    if (navTarget) {
      onNavigateTab(navTarget);
      return;
    }
    if (autoVideoPreview) {
      setPreviewSession({
        title: generated2D ? `2D Workflow Chain (${chain.length} Steps)` : `Visual Chain (${chain.length} Steps)`,
        titleAr: generated2D ? `سلسلة ستوديو 2D (${chain.length} خطوات)` : `سلسلة مرئية (${chain.length} خطوات)`,
        summary: msg,
        category: 'chain',
        state2D: generated2D,
        nonce: Date.now(),
      });
    }
  };

  const runById = (id: string) => {
    const wf = WORKFLOW_TEMPLATES.find((w) => w.id === id);
    if (wf) executeWorkflow(wf);
  };

  // Multi-Level handlers
  const handleSwitchLevel = (levelId: string) => {
    onCommitProject((prev) => switchProjectLevel(prev, levelId));
    const target = levels.find((l) => l.id === levelId);
    setNotice(`Switched active level to "${target?.name ?? levelId}".`);
  };

  const handleAddPresetLevel = (presetId: string) => {
    const preset = LEVEL_BLUEPRINT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onCommitProject((prev) => {
      const { levels: synced } = ensureProjectLevels(prev);
      const nextLvl = preset.build(prev.materials);
      nextLvl.name = `Level 0${synced.length + 1}: ${preset.name.replace(/^Level \d+:\s*/i, '')}`;
      return switchProjectLevel({ ...prev, levels: [...synced, nextLvl] }, nextLvl.id);
    });
    setNotice(`Created and loaded new level from "${preset.name}".`);
  };

  const handleCreateBlankLevel = () => {
    onCommitProject((prev) => {
      const { levels: synced } = ensureProjectLevels(prev);
      const cam = createCameraEntity(1);
      cam.cameraMode = 'follow';
      const sun = createLightEntity(2);
      sun.lightKind = 'directional';
      sun.transform.position = [8, 12, 6];
      const blank: GameLevel = {
        id: makeUid('lvl'),
        name: `Level 0${synced.length + 1}: Custom Stage`,
        theme: 'Custom',
        skyColor: '#E6ECF5',
        groundColor: '#CBD5E1',
        fogDensity: 0,
        ambientIntensity: 0.85,
        activeCameraId: cam.id,
        entities: [cam, sun],
        logicRules: [],
        physics: { ...DEFAULT_PHYSICS_CONFIG },
      };
      return switchProjectLevel({ ...prev, levels: [...synced, blank] }, blank.id);
    });
    setNotice('Created a fresh custom level.');
  };

  const handleDuplicateLevel = (lvlId: string) => {
    onCommitProject((prev) => {
      const { levels: synced } = ensureProjectLevels(prev);
      const src = synced.find((l) => l.id === lvlId);
      if (!src) return prev;
      const copy: GameLevel = {
        ...(JSON.parse(JSON.stringify(src)) as GameLevel),
        id: makeUid('lvl'),
        name: `${src.name} (Copy)`,
      };
      return switchProjectLevel({ ...prev, levels: [...synced, copy] }, copy.id);
    });
  };

  const handleRenameLevel = (lvlId: string, name: string) => {
    onCommitProject((prev) => {
      const { levels: synced, activeLevelId: aid } = ensureProjectLevels(prev);
      return {
        ...prev,
        activeLevelId: aid,
        levels: synced.map((l) => (l.id === lvlId ? { ...l, name } : l)),
      };
    });
  };

  const handleReorderLevel = (lvlId: string, delta: -1 | 1) => {
    onCommitProject((prev) => {
      const { levels: synced, activeLevelId: aid } = ensureProjectLevels(prev);
      const idx = synced.findIndex((l) => l.id === lvlId);
      const nextIdx = idx + delta;
      if (idx < 0 || nextIdx < 0 || nextIdx >= synced.length) return prev;
      const arr = [...synced];
      const [item] = arr.splice(idx, 1);
      arr.splice(nextIdx, 0, item);
      return { ...prev, levels: arr, activeLevelId: aid };
    });
  };

  const handleDeleteLevel = (lvlId: string) => {
    onCommitProject((prev) => {
      const { levels: synced, activeLevelId: aid } = ensureProjectLevels(prev);
      if (synced.length <= 1) return prev;
      const remaining = synced.filter((l) => l.id !== lvlId);
      if (aid === lvlId) {
        return switchProjectLevel({ ...prev, levels: remaining }, remaining[0].id);
      }
      return { ...prev, levels: remaining, activeLevelId: aid };
    });
  };

  const patchPhysics = (patch: Partial<PhysicsConfig>) => {
    onCommitProject((prev) => ({
      ...prev,
      physics: { ...(prev.physics ?? DEFAULT_PHYSICS_CONFIG), ...patch },
    }));
  };

  const handleBuildStartToFinish = () => {
    if (pipelineBuilding) return;
    setPipelineBuilding(true);
    setPipelineBuiltBanner(null);
    setActiveStage(0);

    [1, 2, 3, 4, 5].forEach((stageIdx, step) => {
      window.setTimeout(() => setActiveStage(stageIdx), (step + 1) * 160);
    });

    window.setTimeout(() => {
      if (pipelineDim === 'hollow') {
        const edition = generateFullHollowEdition({
          title: pipelineTitle.trim() || undefined,
          skin: pipelineHollowSkin,
          difficultyMult: pipelineHollowDiff,
          storyPresetId: pipelineHollowStory,
          version: 1,
        });
        saveGeneratedHollowGame(edition, { autoPlay: false });
        setShowHollowPipelinePreview(true);
        const summary = isAr
          ? `اكتمل خط الإنتاج (1←6): لعبة هولو نايت "${edition.titleAr}" (20 مستوى وزعيم + سيناريو قصة قابل للتعديل + نسخة HTML5 جاهزة للنشر v1).`
          : `End-to-End Pipeline Complete (1→6): "${edition.title}" (20 Realms & Guardians, Editable Story, Publishable HTML5 Build v1).`;
        setNotice(summary);
        setPipelineBuiltBanner({
          dim: 'hollow',
          title: isAr ? edition.titleAr : edition.title,
          summary,
          hollowGame: edition,
        });
      } else if (pipelineDim === 'cuphead') {
        const game = generateFullCupheadEdition({
          title: pipelineTitle.trim() || undefined,
          heroStyle: pipelineCupHero,
          difficultyMult: pipelineCupDiff,
          version: 1,
        });
        saveGeneratedCupheadGame(game, { autoPlay: false });
        const summary = isAr
          ? `اكتمل خط الإنتاج (1←6): لعبة كاب هيد "${game.titleAr}" (40 مستوى وزعيم + سيناريو قصة قابل للتعديل + نسخة HTML5 جاهزة للنشر v1).`
          : `End-to-End Pipeline Complete (1→6): "${game.title}" (40 Bosses, 8 Editable Story Acts, Standalone HTML5 Publishable Build v1).`;
        setNotice(summary);
        setPipelineBuiltBanner({
          dim: 'cuphead',
          title: isAr ? game.titleAr : game.title,
          summary,
          cupheadGame: game,
        });
      } else if (pipelineDim === 'strategy') {
        const game = generateFullStrategyGame({
          title: pipelineTitle.trim() || undefined,
          genre: pipelineStrategyGenre,
          playerArmyId: pipelinePlayerArmy,
          enemyArmyId: pipelineEnemyArmy,
          pace: 'epic_slow',
          enableColossi: true,
          enableLockedZones: true,
          enableCinematicScenario: true,
        });
        saveGeneratedStrategyGame(game, {
          playerArmyId: pipelinePlayerArmy,
          enemyArmyId: pipelineEnemyArmy,
          autoPlay: false,
        });
        const summary = isAr
          ? `تم توليد لعبة استراتيجي كاملة بـ 10 مراحل "${game.titleAr}" (قلعتين، وحوش ضخمة، مناطق محظورة، سيناريو سينمائي وصوتيات).`
          : `Built Complete 10-Level Strategy Game "${game.title}" (Twin Castles, Siege Colossi, Dynamic Locked Zones, 3-Act Scenario & War SFX).`;
        setNotice(summary);
        setPipelineBuiltBanner({
          dim: 'strategy',
          title: isAr ? game.titleAr : game.title,
          summary,
          strategyGame: game,
        });
      } else if (pipelineDim === '3d') {
        const defaultName =
          pipelineTitle.trim() ||
          (isAr ? `لعبة ${pipelineTheme3d.replace(/_/g, ' ')} الكاملة` : `Complete ${pipelineTheme3d.replace(/_/g, ' ')} 3D`);
        const heroArch: 'explorer' | 'knight' =
          pipelineTheme3d === 'knight_castle' || pipelineTheme3d === 'volcano_arena'
            ? 'knight'
            : 'explorer';
        const grav =
          pipelineTheme3d === 'space_colony'
            ? 3.2
            : pipelineTheme3d === 'cyber_parkour'
              ? 8.5
              : 9.81;

        onCommitProject((prev) =>
          synthesize3DGameFromSpec(prev, {
            title: defaultName,
            theme: pipelineTheme3d,
            heroArchetype: heroArch,
            enemyCount: 5,
            coinCount: 7,
            gravity: grav,
            jumpMultiplier: pipelineTheme3d === 'space_colony' ? 1.55 : 1.25,
            speedMultiplier: 1.25,
            multiLevel: true,
          })
        );

        const summary = isAr
          ? `تم توليد لعبة 3D كاملة بـ 10 مستويات مختلفة "${defaultName}" (10 ديكورات، 10 أسلحة متطورة، زعماء Lv5 & Lv10، موسيقى ومؤثرات صوتية وبصرية).`
          : `Built Complete 10-Level Start-to-Finish 3D Game "${defaultName}" (10 Biomes, 10 Weapons, Hero Evolution, Bosses Lv5 & Lv10, Music & VFX).`;
        setNotice(summary);
        setPipelineBuiltBanner({ dim: '3d', title: defaultName, summary });
        if (autoVideoPreview) {
          setPreviewSession({
            title: defaultName,
            titleAr: defaultName,
            summary,
            category: 'studio3d',
            nonce: Date.now(),
          });
        }
      } else {
        const map2D: Record<
          WorldStyle2D,
          { hero: HeroStyle2D; enemy: EnemyStyle2D; mode: GameMode2D; grav: number }
        > = {
          space_nebula: { hero: 'space_ship', enemy: 'meteor_turret', mode: 'space_shooter', grav: 0 },
          ocean_abyss: { hero: 'sub_diver', enemy: 'abyss_jelly', mode: 'underwater_swim', grav: 0.25 },
          cyber_metropolis: { hero: 'cyber_runner', enemy: 'cyber_drone', mode: 'shooter', grav: 0.95 },
          desert_pyramid: { hero: 'ninja_shadow', enemy: 'sand_scarab', mode: 'platformer', grav: 0.95 },
          volcano_mech: { hero: 'mech_walker', enemy: 'sentry_mech', mode: 'boss_rush', grav: 0.95 },
          ancient_dungeon: { hero: 'knight_hero', enemy: 'gargoyle_bat', mode: 'dungeon_crawler', grav: 0.95 },
          sky_citadel: { hero: 'cyber_runner', enemy: 'alien_pod', mode: 'parkour_climb', grav: 0.62 },
          london_city: { hero: 'bean_man', enemy: 'alien_pod', mode: 'platformer', grav: 0.95 },
        };
        const preset = map2D[pipelineWorld2d];
        const title2d =
          pipelineTitle.trim() ||
          (isAr ? `لعبة ${pipelineWorld2d.replace(/_/g, ' ')} الكاملة 2D` : `Complete ${pipelineWorld2d.replace(/_/g, ' ')} 2D`);
        const next2D = synthesize2DGameFromSpec({
          title: title2d,
          worldStyle: pipelineWorld2d,
          heroStyle: preset.hero,
          enemyStyle: preset.enemy,
          gameMode: preset.mode,
          enemyCount: 5,
          collectibleCount: 6,
          platformCount: 5,
          maxSpeed: 11.5,
          jumpForce: 1150,
          gravityScale: preset.grav,
          bouncy: true,
          includeBoss: true,
        });
        save2DState(next2D);

        const summary = isAr
          ? `تم توليد لعبة 2D كاملة بـ 10 مستويات مختلفة "${title2d}" (10 بيئات وأعداء، 10 أسلحة، تطور البطل، موسيقى ومؤثرات بصرية وصوتية).`
          : `Built Complete 10-Level Start-to-Finish 2D Game "${title2d}" (10 Biomes, 10 Weapons, Hero Evolution, Bosses, Music & VFX).`;
        setNotice(summary);
        setPipelineBuiltBanner({ dim: '2d', title: title2d, summary, state2D: next2D });
        if (autoVideoPreview) {
          setPreviewSession({
            title: title2d,
            titleAr: title2d,
            summary,
            category: 'studio2d',
            state2D: next2D,
            nonce: Date.now(),
          });
        }
      }
      setPipelineBuilding(false);
    }, 980);
  };

  // End-to-End Pipeline stages completion calculation
  const pipelineStages = [
    {
      id: 0,
      title: isAr ? '01. التأسيس وتعدد المستويات' : '01. Concept & Multi-Level Plan',
      done: Boolean(project.name.trim()) && levels.length >= 1,
      detail: `${project.name} · ${levels.length} level(s) · Engine: ${engine.toUpperCase()}`,
    },
    {
      id: 1,
      title: isAr ? '02. البيئة والإضاءات والخامات' : '02. World, Lighting & PBR Materials',
      done: stats.lights >= 1 && project.materials.length >= 4,
      detail: `${stats.lights} lights · ${project.materials.length} PBR materials`,
    },
    {
      id: 2,
      title: isAr ? '03. الشخصيات والفيزياء' : '03. Characters, Mecanim & Physics',
      done: stats.players >= 1 && stats.chars >= 1,
      detail: `${stats.players} player · ${stats.chars} characters · g=${currentPhysics.gravity.toFixed(1)}`,
    },
    {
      id: 3,
      title: isAr ? '04. العناصر والمقتنيات والكاميرات' : '04. Props, Collectibles & Cameras',
      done: stats.props >= 2 && stats.cameras >= 1,
      detail: `${stats.props} props (${stats.collectibles} collectibles) · ${stats.cameras} cameras`,
    },
    {
      id: 4,
      title: isAr ? '05. منطق اللعب والتفاعل' : '05. Gameplay Logic & Playtest',
      done: project.logicRules.length >= 1,
      detail: `${project.logicRules.length} visual logic rules active`,
    },
    {
      id: 5,
      title: isAr ? '06. الفحص النهائي وتصدير اللعبة' : '06. Final QA & Build Export',
      done: stats.players >= 1 && stats.cameras >= 1 && stats.lights >= 1,
      detail: 'Ready for Unity 6 / Rust Bevy / Unreal 5.4 build package',
    },
  ];

  const completedStagesCount = pipelineStages.filter((s) => s.done).length;

  return (
    <section className="space-y-4">
      {/* Header + SubTab Switcher */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Workflow className="w-4 h-4 text-[#2563EB] shrink-0" />
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] truncate">
              {isAr ? 'مكتبة الوورك فلو وصناعة الألعاب المتكاملة' : 'Game Production Workflow Library'}
            </h1>
          </div>
          <p className="text-[11px] text-[#5B6472] mt-0.5 truncate">
            {isAr
              ? 'تعدد المستويات · الشخصيات · الأشياء · الفيزياء · الكاميرات · الإضاءات · الخامات · وورك فلو من البداية للنهاية'
              : 'Multi-Level Manager · Characters · Props · Physics · Cameras · Lighting · Materials · Start-to-Finish Game Pipeline'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
          {(
            [
              ['generator', isAr ? 'مولد الألعاب الفوري' : 'Game Generator', Wand2],
              ['visual', isAr ? 'الفزيال وورك فلو' : 'Visual Workflow', GitBranch],
              ['library', isAr ? `المكتبة (${WORKFLOW_TEMPLATES.length})` : `Library (${WORKFLOW_TEMPLATES.length})`, Compass],
              ['levels', isAr ? `المستويات (${levels.length})` : `Levels (${levels.length})`, Layers],
              ['pipeline', isAr ? 'صناعة اللعبة (1→6)' : 'Start-to-Finish (1→6)', Rocket],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                subTab === id
                  ? 'bg-white text-[#111827] shadow-sm font-semibold'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Live Project Metrics & Quick Actions Strip */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-[#5B6472]">
          <span className="font-semibold text-[#111827]">
            {levels.find((l) => l.id === activeLevelId)?.name ?? 'Level 01'}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-code tabular-nums">{stats.chars} Characters</span>
          <span aria-hidden="true">·</span>
          <span className="font-code tabular-nums">{stats.props} Props</span>
          <span aria-hidden="true">·</span>
          <span className="font-code tabular-nums">{stats.lights} Lights</span>
          <span aria-hidden="true">·</span>
          <span className="font-code tabular-nums">{stats.cameras} Cameras</span>
          <span aria-hidden="true">·</span>
          <span className="font-code tabular-nums">{project.materials.length} Materials</span>
          <span aria-hidden="true">·</span>
          <span className="font-code tabular-nums">g={currentPhysics.gravity.toFixed(1)} m/s²</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#F8F9FB] border border-[#E2E5EA] text-[11px] font-medium text-[#374151] cursor-pointer whitespace-nowrap">
            <input
              type="checkbox"
              checked={autoVideoPreview}
              onChange={(e) => setAutoVideoPreview(e.target.checked)}
              className="accent-[#2563EB]"
            />
            <span>{isAr ? 'معاينة الفيديو تلقائياً' : 'Auto Result Video'}</span>
          </label>
          <button
            type="button"
            onClick={() =>
              setPreviewSession({
                title: levels.find((l) => l.id === activeLevelId)?.name ?? project.name,
                titleAr: levels.find((l) => l.id === activeLevelId)?.name ?? project.name,
                summary: `${project.entities.length} objects · ${project.materials.length} materials`,
                category: 'chain',
                nonce: Date.now(),
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Film className="w-3.5 h-3.5 text-[#38BDF8]" />
            <span>{isAr ? 'عرض فيديو المشهد' : 'Watch Scene Video'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('editor')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
          >
            <Box className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{isAr ? 'معاينة في المحرر' : 'Open 3D Editor'}</span>
          </button>
          <button
            type="button"
            onClick={onPlayInEditor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{isAr ? 'تجربة اللعب' : 'Playtest'}</span>
          </button>
        </div>
      </div>

      {previewSession && previewSession.state2D && (
        <Workflow2DPreviewPlayer
          key={previewSession.nonce}
          state2D={previewSession.state2D}
          language={language}
          title={previewSession.title}
          titleAr={previewSession.titleAr}
          summary={previewSession.summary}
          onClose={() => setPreviewSession(null)}
          onOpen2DStudio={(autoPlay) => {
            if (autoPlay && typeof window !== 'undefined') {
              try {
                window.localStorage.setItem(PLAY_2D_ON_OPEN_KEY, '1');
              } catch {
                // ignore
              }
            }
            onNavigateTab('platformer2d');
          }}
        />
      )}

      {previewSession && !previewSession.state2D && (
        <WorkflowPreviewPlayer
          key={previewSession.nonce}
          project={project}
          language={language}
          title={previewSession.title}
          titleAr={previewSession.titleAr}
          summary={previewSession.summary}
          category={previewSession.category}
          onClose={() => setPreviewSession(null)}
          onOpenEditor={() => onNavigateTab('editor')}
          onPlayInEditor={onPlayInEditor}
        />
      )}

      {notice && !previewSession && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2 text-xs text-[#1E3A8A] flex items-center justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-[11px] font-semibold text-[#2563EB] hover:underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* -1) INSTANT AI GAME GENERATOR STUDIO */}
      {subTab === 'generator' && (
        <InstantGameGeneratorPanel
          project={project}
          engine={engine}
          language={language}
          onGenerated2D={(state2D, title, titleAr, summary) => {
            setNotice(summary);
            if (autoVideoPreview) {
              setPreviewSession({
                title,
                titleAr,
                summary,
                category: 'studio2d',
                state2D,
                nonce: Date.now(),
              });
            }
          }}
          onGenerated3D={(nextProject, title, titleAr, summary) => {
            onCommitProject(() => ({
              ...nextProject,
              updatedAt: new Date().toISOString().slice(0, 10),
            }));
            setNotice(summary);
            if (autoVideoPreview) {
              setPreviewSession({
                title,
                titleAr,
                summary,
                category: 'studio3d',
                nonce: Date.now(),
              });
            }
          }}
          onGeneratedStrategy={(_game, _title, _titleAr, summary) => {
            setNotice(summary);
          }}
          onGeneratedCuphead={(_game, _title, _titleAr, summary) => {
            setNotice(summary);
          }}
          onOpen2DStudio={(autoPlay) => {
            if (autoPlay && typeof window !== 'undefined') {
              try {
                window.localStorage.setItem(PLAY_2D_ON_OPEN_KEY, '1');
              } catch {
                // ignore
              }
            }
            onNavigateTab('platformer2d');
          }}
          onOpenStrategyStudio={(autoPlay) => {
            if (autoPlay && typeof window !== 'undefined') {
              try {
                window.localStorage.setItem(PENDING_STRATEGY_AUTOPLAY_KEY, '1');
              } catch {
                // ignore
              }
            }
            onNavigateTab('strategy');
          }}
          onOpenCupheadStudio={(autoPlay) => {
            if (typeof window !== 'undefined') {
              try {
                window.localStorage.setItem(
                  'forgeview-cuphead-autoplay-v1',
                  autoPlay ? '0' : ''
                );
              } catch {
                // ignore
              }
            }
            onNavigateTab('cuphead');
          }}
          onOpen3DEditor={() => onNavigateTab('editor')}
          onPlay3D={onPlayInEditor}
          onExportEngine={onExportEngine}
        />
      )}

      {/* 0) VISUAL WORKFLOW NODE CANVAS */}
      {subTab === 'visual' && (
        <VisualWorkflowCanvas
          workflows={WORKFLOW_TEMPLATES}
          categories={CATEGORIES}
          language={language}
          selectedWorkflowId={selectedVisualWfId}
          onSelectWorkflowId={setSelectedVisualWfId}
          chainIds={chainIds}
          onChangeChainIds={setChainIds}
          onExecuteSingle={executeWorkflow}
          onExecuteChain={executeChain}
        />
      )}

      {/* 1) WORKFLOW LIBRARY */}
      {subTab === 'library' && (
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1 bg-white border border-[#E2E5EA] p-1 rounded-lg">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    category === cat.id
                      ? 'bg-[#111827] text-white font-semibold'
                      : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  {isAr ? cat.labelAr : cat.label}
                </button>
              ))}
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث عن وورك فلو (مستوى، فيزياء، كاميرا، إضاءة...)' : 'Filter workflows (level, physics, camera, lighting...)'}
              className="px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs w-full lg:w-72 outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredWorkflows.map((wf) => (
              <div
                key={wf.id}
                className="rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6472]">
                    <span className="font-semibold uppercase tracking-wide text-[#2563EB]">
                      {wf.category}
                    </span>
                    <span className="font-code tabular-nums">{wf.outputsLabel}</span>
                  </div>
                  <h2 className="text-sm font-semibold text-[#111827]">
                    {isAr ? wf.titleAr : wf.title}
                  </h2>
                  <p className="text-xs text-[#5B6472] leading-relaxed">
                    {isAr ? wf.subtitleAr : wf.subtitle}
                  </p>
                  <MiniWorkflowDiagram wf={wf} />
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedVisualWfId(wf.id);
                      setSubTab('visual');
                    }}
                    className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-[11px] font-medium text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title={isAr ? 'فتح المخطط المرئي' : 'Inspect Visual Graph'}
                  >
                    <GitBranch className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{isAr ? 'المخطط' : 'Flow'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChainIds((prev) => [...prev, wf.id]);
                      setNotice(
                        isAr
                          ? `تمت إضافة "${wf.titleAr}" إلى السلسلة المرئية.`
                          : `Added "${wf.title}" to Visual Chain Builder.`
                      );
                    }}
                    className="inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-[11px] font-medium text-[#111827] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    title={isAr ? 'إضافة للسلسلة' : 'Add to Visual Chain'}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'سلسلة' : 'Chain'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => executeWorkflow(wf)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{isAr ? wf.actionLabelAr : wf.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2) MULTI-LEVEL STUDIO & PHYSICS */}
      {subTab === 'levels' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: Levels Stack */}
          <div className="lg:col-span-6 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ECEEF2]">
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">
                  {isAr ? 'مستويات اللعبة المتعددة' : 'Game Levels Stack'}
                </h2>
                <p className="text-[11px] text-[#5B6472]">
                  Each level stores independent entities, sky/ground mood, active camera, logic rules, and physics.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCreateBlankLevel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Blank Level</span>
              </button>
            </div>

            <div className="space-y-2">
              {levels.map((lvl, idx) => {
                const isActive = lvl.id === activeLevelId;
                return (
                  <div
                    key={lvl.id}
                    className={`rounded-lg border p-3 space-y-2 transition-colors ${
                      isActive
                        ? 'bg-[#EFF6FF] border-[#2563EB]'
                        : 'bg-[#F8F9FB] border-[#E2E5EA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={lvl.name}
                        onChange={(e) => handleRenameLevel(lvl.id, e.target.value)}
                        className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-[#111827] border-b border-transparent focus:border-[#2563EB] outline-none"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleReorderLevel(lvl.id, -1)}
                          className="p-1 rounded hover:bg-white disabled:opacity-30 cursor-pointer"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === levels.length - 1}
                          onClick={() => handleReorderLevel(lvl.id, 1)}
                          className="p-1 rounded hover:bg-white disabled:opacity-30 cursor-pointer"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateLevel(lvl.id)}
                          className="p-1 rounded hover:bg-white cursor-pointer"
                          title="Duplicate Level"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={levels.length <= 1}
                          onClick={() => handleDeleteLevel(lvl.id)}
                          className="p-1 rounded hover:bg-red-50 hover:text-red-700 disabled:opacity-30 cursor-pointer"
                          title="Delete Level"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B6472]">
                      <span className="font-code tabular-nums">
                        {lvl.theme} · {lvl.entities.length} objects · {lvl.logicRules.length} rules
                      </span>
                      <button
                        type="button"
                        onClick={() => handleSwitchLevel(lvl.id)}
                        className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          isActive
                            ? 'bg-[#111827] text-white'
                            : 'bg-white border border-[#D8DCE3] text-[#111827] hover:border-[#2563EB]'
                        }`}
                      >
                        {isActive ? 'Active in 3D Editor' : 'Load Level'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Level Preset Templates */}
            <div className="pt-2 border-t border-[#ECEEF2] space-y-2">
              <div className="text-xs font-semibold text-[#111827]">
                {isAr ? 'إضافة مستوى جاهز من القوالب' : 'Append Ready Level Template'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {LEVEL_BLUEPRINT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleAddPresetLevel(preset.id)}
                    className="text-left p-2.5 rounded-lg bg-[#F8F9FB] hover:bg-[#EFF6FF] border border-[#E2E5EA] hover:border-[#93C5FD] transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[#111827] truncate">
                      {isAr ? preset.nameAr : preset.name}
                    </div>
                    <div className="text-[10.5px] text-[#5B6472] mt-0.5 line-clamp-2">
                      {preset.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Active Level Physics & Atmosphere Tuning */}
          <div className="lg:col-span-6 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-[#ECEEF2]">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-sm font-semibold text-[#111827]">
                  Active Level Physics &amp; Atmosphere
                </h2>
              </div>
              <button
                type="button"
                onClick={() => patchPhysics(DEFAULT_PHYSICS_CONFIG)}
                className="text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
              >
                Reset Physics
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {(
                [
                  ['gravity', 'World Gravity (m/s²)', 1.5, 22, 0.2],
                  ['jumpMultiplier', 'Jump Impulse Scale', 0.5, 2.2, 0.05],
                  ['playerSpeedMultiplier', 'Locomotion Speed Scale', 0.5, 2.2, 0.05],
                  ['bounciness', 'Collider Restitution (Bounce)', 0, 0.95, 0.05],
                  ['colliderFriction', 'Surface Friction', 0.05, 1.0, 0.05],
                ] as const
              ).map(([key, label, min, max, step]) => (
                <label key={key} className="space-y-1 block">
                  <div className="flex justify-between text-xs text-[#374151]">
                    <span>{label}</span>
                    <span className="font-code font-semibold tabular-nums">
                      {Number(currentPhysics[key]).toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={currentPhysics[key]}
                    onChange={(e) => patchPhysics({ [key]: Number(e.target.value) })}
                    className="studio-slider w-full"
                  />
                </label>
              ))}

              <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-xs text-[#111827] cursor-pointer">
                <span>RigidBody Air Drag</span>
                <input
                  type="checkbox"
                  checked={currentPhysics.enableRigidBodyDrag}
                  onChange={(e) => patchPhysics({ enableRigidBodyDrag: e.target.checked })}
                  className="accent-[#2563EB]"
                />
              </label>
            </div>

            <div className="pt-3 border-t border-[#ECEEF2] grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Sky Color</span>
                <input
                  type="color"
                  value={project.skyColor}
                  onChange={(e) => onCommitProject((p) => ({ ...p, skyColor: e.target.value }))}
                  className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Ground Color</span>
                <input
                  type="color"
                  value={project.groundColor}
                  onChange={(e) => onCommitProject((p) => ({ ...p, groundColor: e.target.value }))}
                  className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Fog ({project.fogDensity.toFixed(3)})</span>
                <input
                  type="range"
                  min={0}
                  max={0.05}
                  step={0.002}
                  value={project.fogDensity}
                  onChange={(e) =>
                    onCommitProject((p) => ({ ...p, fogDensity: Number(e.target.value) }))
                  }
                  className="studio-slider w-full mt-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Ambient ({project.ambientIntensity.toFixed(1)})</span>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.05}
                  value={project.ambientIntensity}
                  onChange={(e) =>
                    onCommitProject((p) => ({ ...p, ambientIntensity: Number(e.target.value) }))
                  }
                  className="studio-slider w-full mt-2"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* 3) START-TO-FINISH END-TO-END GAME CREATION PIPELINE */}
      {subTab === 'pipeline' && (
        <div className="space-y-4">
          {/* 1-Click Complete Start-to-Finish Game Builder */}
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-[#111827] flex items-center gap-2">
                  <Rocket className="w-4 h-4 text-[#2563EB]" />
                  <span>
                    {isAr
                      ? 'توليد لعبة كاملة من البداية إلى النهاية (تنفيذ المراحل 1 ← 6 تلقائياً)'
                      : 'Generate Complete Game From Start to Finish (Auto-Build Stages 1 → 6)'}
                  </span>
                </h2>
                <p className="text-xs text-[#5B6472] mt-0.5">
                  {isAr
                    ? 'يبني المشروع الكامل في ضغطة واحدة: المستويات المتعددة + الإضاءة + البطل والأعداء والزعيم + العملات والكاميرات + منطق اللعب + جاهز للتشغيل والتصدير.'
                    : 'Builds a complete playable game end-to-end in one click: multi-level worlds, lighting, hero & enemies, collectibles, dual cameras, gameplay logic, and QA.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg self-start shrink-0">
                <button
                  type="button"
                  onClick={() => setPipelineDim('3d')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    pipelineDim === '3d' ? 'bg-[#111827] text-white' : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>{isAr ? 'لعبة 3D كاملة' : 'Full 3D Game'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineDim('2d')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    pipelineDim === '2d' ? 'bg-[#2563EB] text-white' : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAr ? 'لعبة 2D كاملة' : 'Full 2D Game'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineDim('strategy')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    pipelineDim === 'strategy' ? 'bg-[#059669] text-white' : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>{isAr ? 'استراتيجي كاملة' : 'Full Strategy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineDim('cuphead')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    pipelineDim === 'cuphead' ? 'bg-[#DC2626] text-white' : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>{isAr ? 'كاب هيد 40 كاملة' : 'Full Cuphead 40'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPipelineDim('hollow')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    pipelineDim === 'hollow' ? 'bg-[#0F172A] text-white' : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>{isAr ? 'هولو نايت 20 كاملة' : 'Full Hollow Knight 20'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
              <input
                type="text"
                value={pipelineTitle}
                onChange={(e) => setPipelineTitle(e.target.value)}
                placeholder={isAr ? 'اسم اللعبة الكاملة (اختياري)...' : 'Complete Game Title (optional)...'}
                className="md:col-span-4 px-3 py-2 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs text-[#111827]"
              />

              {pipelineDim === 'hollow' ? (
                <div className="md:col-span-4 grid grid-cols-3 gap-1.5">
                  <select
                    value={pipelineHollowSkin}
                    onChange={(e) => setPipelineHollowSkin(e.target.value as HollowKnightSkin)}
                    className="px-2 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    <option value="vessel_pale">{isAr ? 'الفارس الشاحب' : 'Pale Vessel'}</option>
                    <option value="hornet_crimson">{isAr ? 'حارسة القرمز' : 'Crimson Weaver'}</option>
                    <option value="shadow_lord">{isAr ? 'سيد الظلال' : 'Shade Lord'}</option>
                    <option value="crystal_knight">{isAr ? 'الكريستال' : 'Crystal'}</option>
                    <option value="pure_vessel">{isAr ? 'الوعاء النقي' : 'Pure Vessel'}</option>
                  </select>
                  <select
                    value={pipelineHollowStory}
                    onChange={(e) => setPipelineHollowStory(e.target.value as HollowStoryPreset['id'])}
                    className="px-2 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {HOLLOW_STORY_PRESETS.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {isAr ? pr.labelAr : pr.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={pipelineHollowDiff}
                    onChange={(e) => setPipelineHollowDiff(Number(e.target.value))}
                    className="px-2 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    <option value={0.8}>{isAr ? 'مستكشف 80%' : '80%'}</option>
                    <option value={1}>{isAr ? 'فارس 100%' : '100%'}</option>
                    <option value={1.35}>{isAr ? 'فولاذ 135%' : '135%'}</option>
                  </select>
                </div>
              ) : pipelineDim === 'cuphead' ? (
                <div className="md:col-span-4 grid grid-cols-2 gap-2">
                  <select
                    value={pipelineCupHero}
                    onChange={(e) => setPipelineCupHero(e.target.value as CupheadHeroStyle)}
                    className="px-2.5 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_HERO_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                      <optgroup key={cat.id} label={isAr ? cat.labelAr : cat.label}>
                        {CUPHEAD_HERO_ROSTER.filter((h) => h.category === cat.id).map((h) => (
                          <option key={h.id} value={h.id}>
                            {isAr ? h.nameAr : h.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <select
                    value={pipelineCupDiff}
                    onChange={(e) => setPipelineCupDiff(Number(e.target.value))}
                    className="px-2.5 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    <option value={0.85}>{isAr ? 'بسيط 85%' : 'Simple 85%'}</option>
                    <option value={1}>{isAr ? 'عادي 100%' : 'Regular 100%'}</option>
                    <option value={1.25}>{isAr ? 'خبير 125%' : 'Expert 125%'}</option>
                  </select>
                </div>
              ) : pipelineDim === 'strategy' ? (
                <select
                  value={pipelineStrategyGenre}
                  onChange={(e) => setPipelineStrategyGenre(e.target.value as StrategyGenre)}
                  className="md:col-span-4 px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                >
                  <option value="siege_command">{isAr ? 'حصار القلعتين + عمالقة ومناطق محظورة' : 'Twin-Castle Siege + Colossi'}</option>
                  <option value="tower_defense">{isAr ? 'دفاع الأبراج + منصات مغلقة' : 'Tower Defense + Locked Pads'}</option>
                  <option value="clan_raid">{isAr ? 'غارات العشائر + عمالقة الكمائن' : 'Clan Raid + Siege Titans'}</option>
                  <option value="empire_builder">{isAr ? 'بناء الإمبراطورية والأزمات' : 'Empire Builder Kingdom'}</option>
                  <option value="grid_tactics">{isAr ? 'تكتيك الرقعة والفرق' : 'Grid Tactics Squads'}</option>
                </select>
              ) : pipelineDim === '3d' ? (
                <select
                  value={pipelineTheme3d}
                  onChange={(e) => setPipelineTheme3d(e.target.value as Synthesize3DTheme)}
                  className="md:col-span-4 px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                >
                  <option value="cyber_parkour">{isAr ? 'باركور النيون الليلي 3D' : 'Neon Cyberpunk Sky Parkour 3D'}</option>
                  <option value="space_colony">{isAr ? 'مستعمرة القمر منخفضة الجاذبية 3D' : 'Lunar Low-G Space Colony 3D'}</option>
                  <option value="knight_castle">{isAr ? 'قلعة الفارس والأوبسيديان 3D' : 'Obsidian Knight Citadel 3D'}</option>
                  <option value="volcano_arena">{isAr ? 'ساحة الحمم والصمود 3D' : 'Volcanic Siege Survival 3D'}</option>
                  <option value="desert_oasis">{isAr ? 'سباق الواحة الذهبية 3D' : 'Golden Desert Oasis Rally 3D'}</option>
                </select>
              ) : (
                <select
                  value={pipelineWorld2d}
                  onChange={(e) => setPipelineWorld2d(e.target.value as WorldStyle2D)}
                  className="md:col-span-4 px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                >
                  <option value="cyber_metropolis">{isAr ? 'المدينة السيبرانية 2D' : 'Cyber Metropolis 2D'}</option>
                  <option value="space_nebula">{isAr ? 'سديم الفضاء العميق 2D' : 'Deep Space Nebula 2D'}</option>
                  <option value="ocean_abyss">{isAr ? 'أعماق المحيط والشعاب 2D' : 'Ocean Coral Abyss 2D'}</option>
                  <option value="volcano_mech">{isAr ? 'مصنع الحمم البركاني 2D' : 'Volcanic Mech Foundry 2D'}</option>
                  <option value="ancient_dungeon">{isAr ? 'دهليز الحمم القديم 2D' : 'Ancient Lava Dungeon 2D'}</option>
                  <option value="desert_pyramid">{isAr ? 'الأهرامات والصحراء 2D' : 'Desert Pyramid 2D'}</option>
                  <option value="sky_citadel">{isAr ? 'قلعة السماء السحابية 2D' : 'Sky Cloud Citadel 2D'}</option>
                  <option value="london_city">{isAr ? 'لندن الكلاسيكية 2D' : 'Classic London City 2D'}</option>
                </select>
              )}

              <button
                type="button"
                disabled={pipelineBuilding}
                onClick={handleBuildStartToFinish}
                className="md:col-span-4 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
              >
                <Wand2 className="w-4 h-4" />
                <span>
                  {pipelineBuilding
                    ? isAr
                      ? 'جارٍ تنفيذ المراحل (1 ← 6)...'
                      : 'Building Stages (1 → 6)...'
                    : isAr
                      ? `توليد ${pipelineDim === 'hollow' ? 'هولو نايت 20' : pipelineDim === 'cuphead' ? 'كاب هيد 40' : pipelineDim === 'strategy' ? 'استراتيجي' : pipelineDim.toUpperCase()} كاملة (1 ← 6)`
                      : `Build Complete ${pipelineDim === 'hollow' ? 'Hollow Knight 20' : pipelineDim === 'cuphead' ? 'Cuphead 40' : pipelineDim === 'strategy' ? 'Strategy' : pipelineDim.toUpperCase()} (1 → 6)`}
                </span>
              </button>
            </div>

            {pipelineDim === 'strategy' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'جيشك (من 50 جيشاً)' : 'Player Army (50 Armies)'}
                  </span>
                  <select
                    value={pipelinePlayerArmy}
                    onChange={(e) => setPipelinePlayerArmy(e.target.value)}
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
                    {isAr ? 'جيش العدو (من 50 جيشاً)' : 'Enemy Army (50 Armies)'}
                  </span>
                  <select
                    value={pipelineEnemyArmy}
                    onChange={(e) => setPipelineEnemyArmy(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {ARMIES_CATALOG.map((a) => (
                      <option key={a.id} value={a.id}>
                        {isAr ? `${a.nameAr} (${a.name})` : a.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            {pipelineBuiltBanner && (
              <div className="space-y-3">
              <div className="rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <div className="text-xs text-[#065F46] font-semibold">
                    {pipelineBuiltBanner.title}
                    {pipelineBuiltBanner.hollowGame ? ` · v${pipelineBuiltBanner.hollowGame.version ?? 1}` : ''}
                    {pipelineBuiltBanner.cupheadGame ? ` · v${pipelineBuiltBanner.cupheadGame.version ?? 1}` : ''}
                  </div>
                  <div className="text-xs text-[#065F46]">
                    {pipelineBuiltBanner.summary}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {pipelineBuiltBanner.dim === 'hollow' && pipelineBuiltBanner.hollowGame && (
                    <>
                      <button
                        type="button"
                        onClick={() => setShowHollowPipelinePreview((v) => !v)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#A7F3D0] text-xs font-semibold text-[#065F46] cursor-pointer whitespace-nowrap"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{showHollowPipelinePreview ? (isAr ? 'إخفاء المعاينة' : 'Hide Preview') : (isAr ? 'رؤية النتيجة الحية' : 'Live Preview')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const hg = pipelineBuiltBanner.hollowGame!;
                          const html = buildPublishableHollowHtml(hg);
                          const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${hg.id}-publishable-v${hg.version ?? 1}.html`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#A7F3D0] text-xs font-semibold text-[#065F46] cursor-pointer whitespace-nowrap"
                      >
                        <FileCode2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تصدير للنشر HTML5' : 'Publish HTML5'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const prev = pipelineBuiltBanner.hollowGame!;
                          const nextVer = (prev.version ?? 1) + 1;
                          const reproduced = generateFullHollowEdition({
                            title: `${prev.title.replace(/\s+v\d+$/i, '')} v${nextVer}`,
                            skin: pipelineHollowSkin,
                            difficultyMult: pipelineHollowDiff,
                            customStory: prev.story,
                            version: nextVer,
                          });
                          saveGeneratedHollowGame(reproduced, { autoPlay: false });
                          setShowHollowPipelinePreview(true);
                          setPipelineBuiltBanner({
                            dim: 'hollow',
                            title: isAr ? reproduced.titleAr : reproduced.title,
                            summary: isAr
                              ? `تمت إعادة الإنتاج بنسخة v${nextVer} مع 20 مستوى جاهزة للنشر!`
                              : `Re-produced new build v${nextVer} with 20 publishable Hollow Knight realms!`,
                            hollowGame: reproduced,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إعادة الإنتاج' : 'Re-produce'}</span>
                      </button>
                    </>
                  )}
                  {pipelineBuiltBanner.dim === 'cuphead' && pipelineBuiltBanner.cupheadGame && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const cg = pipelineBuiltBanner.cupheadGame!;
                          const html = buildPublishableCupheadHtml(cg);
                          const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `${cg.id}-publishable-v${cg.version ?? 1}.html`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-white border border-[#A7F3D0] text-xs font-semibold text-[#065F46] cursor-pointer whitespace-nowrap"
                      >
                        <FileCode2 className="w-3.5 h-3.5" />
                        <span>{isAr ? 'تصدير للنشر HTML5' : 'Publish HTML5'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const prev = pipelineBuiltBanner.cupheadGame!;
                          const nextVer = (prev.version ?? 1) + 1;
                          const reproduced = generateFullCupheadEdition({
                            title: `${prev.title.replace(/\s+v\d+$/i, '')} v${nextVer}`,
                            heroStyle: pipelineCupHero,
                            difficultyMult: pipelineCupDiff,
                            customStory: prev.story,
                            version: nextVer,
                          });
                          saveGeneratedCupheadGame(reproduced, { autoPlay: false });
                          setPipelineBuiltBanner({
                            dim: 'cuphead',
                            title: isAr ? reproduced.titleAr : reproduced.title,
                            summary: isAr
                              ? `تمت إعادة الإنتاج بنسخة v${nextVer} مع 40 مستوى جاهزة للنشر!`
                              : `Re-produced new build v${nextVer} with 40 publishable boss stages!`,
                            cupheadGame: reproduced,
                          });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إعادة الإنتاج' : 'Re-produce'}</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (pipelineBuiltBanner.dim === 'hollow') {
                        if (pipelineBuiltBanner.hollowGame) {
                          saveGeneratedHollowGame(pipelineBuiltBanner.hollowGame, { autoPlay: false });
                        }
                        onNavigateTab('hollow');
                      } else if (pipelineBuiltBanner.dim === 'cuphead') {
                        if (pipelineBuiltBanner.cupheadGame) {
                          saveGeneratedCupheadGame(pipelineBuiltBanner.cupheadGame, { autoPlay: false });
                        }
                        onNavigateTab('cuphead');
                      } else if (pipelineBuiltBanner.dim === 'strategy') {
                        if (typeof window !== 'undefined' && pipelineBuiltBanner.strategyGame) {
                          saveGeneratedStrategyGame(pipelineBuiltBanner.strategyGame, {
                            playerArmyId: pipelinePlayerArmy,
                            enemyArmyId: pipelineEnemyArmy,
                            autoPlay: false,
                          });
                        }
                        onNavigateTab('strategy');
                      } else if (pipelineBuiltBanner.dim === '2d') {
                        onNavigateTab('platformer2d');
                      } else {
                        onNavigateTab('editor');
                      }
                    }}
                    className="px-3 py-1.5 rounded-md bg-white border border-[#A7F3D0] text-xs font-semibold text-[#065F46] cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'فتح في الاستوديو' : 'Open Studio'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (pipelineBuiltBanner.dim === 'hollow') {
                        if (pipelineBuiltBanner.hollowGame) {
                          saveGeneratedHollowGame(pipelineBuiltBanner.hollowGame, {
                            autoPlay: true,
                            startLevelIndex: 0,
                          });
                        }
                        onNavigateTab('hollow');
                      } else if (pipelineBuiltBanner.dim === 'cuphead') {
                        if (pipelineBuiltBanner.cupheadGame) {
                          saveGeneratedCupheadGame(pipelineBuiltBanner.cupheadGame, {
                            autoPlay: true,
                            startLevelIndex: 0,
                          });
                        }
                        onNavigateTab('cuphead');
                      } else if (pipelineBuiltBanner.dim === 'strategy') {
                        if (typeof window !== 'undefined' && pipelineBuiltBanner.strategyGame) {
                          saveGeneratedStrategyGame(pipelineBuiltBanner.strategyGame, {
                            playerArmyId: pipelinePlayerArmy,
                            enemyArmyId: pipelineEnemyArmy,
                            autoPlay: true,
                          });
                        }
                        onNavigateTab('strategy');
                      } else if (pipelineBuiltBanner.dim === '2d') {
                        if (typeof window !== 'undefined') {
                          try {
                            window.localStorage.setItem(PLAY_2D_ON_OPEN_KEY, '1');
                          } catch {
                            // ignore
                          }
                        }
                        onNavigateTab('platformer2d');
                      } else {
                        onPlayInEditor();
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#059669] hover:bg-[#047857] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isAr ? 'العب اللعبة الكاملة الآن' : 'Play Complete Game'}</span>
                  </button>
                </div>
              </div>
              {showHollowPipelinePreview && pipelineBuiltBanner.dim === 'hollow' && pipelineBuiltBanner.hollowGame && (
                <div className="rounded-xl overflow-hidden border border-[#1E293B] bg-[#07090F]">
                  <iframe
                    title={pipelineBuiltBanner.hollowGame.title}
                    srcDoc={buildPublishableHollowHtml(pipelineBuiltBanner.hollowGame)}
                    sandbox="allow-scripts"
                    className="w-full h-[600px] border-0 block"
                  />
                </div>
              )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left: 6 Stages Stepper */}
          <aside className="lg:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-2.5">
            <div className="flex items-center justify-between pb-2 border-b border-[#ECEEF2]">
              <span className="text-xs font-semibold text-[#111827]">
                {isAr ? 'مراحل بناء اللعبة (1 ← 6)' : 'End-to-End Pipeline'}
              </span>
              <span className="font-code text-xs font-semibold text-[#2563EB] tabular-nums">
                {completedStagesCount}/6 Complete
              </span>
            </div>

            {pipelineStages.map((st) => {
              const active = activeStage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveStage(st.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer flex items-start gap-2.5 ${
                    active
                      ? 'bg-[#EFF6FF] border-[#2563EB]'
                      : 'bg-[#F8F9FB] border-[#E2E5EA] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {st.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-4 h-4 text-[#9CA3AF] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111827] truncate">{st.title}</div>
                    <div className="text-[11px] text-[#5B6472] truncate mt-0.5">{st.detail}</div>
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Right: Active Stage Interactive Workbench */}
          <div className="lg:col-span-8 rounded-xl bg-white border border-[#E2E5EA] p-5 flex flex-col justify-between gap-5">
            {activeStage === 0 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#111827]">
                    {isAr
                      ? 'المرحلة 01 · فكرة اللعبة والمحرك وتعدد المستويات'
                      : 'Stage 01 · Game Concept, Target Engine & Multi-Level Setup'}
                  </h2>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    {isAr
                      ? 'حدد عنوان لعبتك والمحرك المستهدف وأنشئ مستويات اللعب المتعددة.'
                      : 'Define your project identity, pick your export target engine, and structure multiple playable stages.'}
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#5B6472]">Game Title</span>
                    <input
                      type="text"
                      value={project.name}
                      onChange={(e) => onCommitProject((p) => ({ ...p, name: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#5B6472]">Target Engine</span>
                    <select
                      value={engine}
                      onChange={(e) => onEngineChange(e.target.value as GameEngine)}
                      className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs"
                    >
                      <option value="unity">Unity 6 (C# + URP)</option>
                      <option value="rust">Rust / Bevy 0.14</option>
                      <option value="unreal">Unreal Engine 5.4 (C++)</option>
                    </select>
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => runById('wf-add-level-rooftop')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Add Level 02 (Neon Rooftop)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('levels')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer"
                  >
                    <span>Manage All Levels ({levels.length})</span>
                  </button>
                </div>
              </div>
            )}

            {activeStage === 1 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#111827]">
                    Stage 02 · Atmosphere, Lighting &amp; Standard PBR Materials
                  </h2>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    Establish visual mood with 3-point studio lights, cyberpunk neon or golden sunset skies, and normal-mapped materials.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => runById('wf-light-3point')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Sun className="w-4 h-4" />
                    <span>Apply 3-Point Studio Lighting</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-light-cyberpunk')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#38BDF8]" />
                    <span>Apply Cyberpunk Neon Mood</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-mat-titanium')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <Palette className="w-4 h-4 text-[#2563EB]" />
                    <span>Add Titanium &amp; Cyan Materials</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('materials')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>Open Full Materials Inspector</span>
                  </button>
                </div>
              </div>
            )}

            {activeStage === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#111827]">
                    Stage 03 · Characters, Mecanim &amp; Physics Tuning
                  </h2>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    Add your playable Player rig, enemy patrol squads, friendly NPCs, and calibrate world gravity &amp; jump physics.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => runById('wf-player-hero-rig')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Users className="w-4 h-4" />
                    <span>Spawn Player Hero + Follow Cam</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-enemy-patrol-squad')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Add 3-Bot Enemy Patrol Squad</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-physics-arcade')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>Apply Snappy Arcade Physics</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-physics-moon')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>Apply Low-Gravity Moon Physics</span>
                  </button>
                </div>
              </div>
            )}

            {activeStage === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#111827]">
                    Stage 04 · Level Props, Collectibles &amp; Cameras
                  </h2>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    Populate architectural cover, parkour steps, collectible gold rings, and configure camera framing.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => runById('wf-coin-ring')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Spawn 6-Coin Collectible Ring</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-parkour-course')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>Build 5-Step Parkour Course</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-tactical-cover')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>Place Walls &amp; Crates Cover</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-cam-isometric')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#2563EB]" />
                    <span>Setup Isometric Overview Camera</span>
                  </button>
                </div>
              </div>
            )}

            {activeStage === 4 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#111827]">
                    Stage 05 · Gameplay Logic, Triggers &amp; Audio SFX
                  </h2>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    Add level completion gates, interactive NPCs, elevator triggers, and bind Web Audio SFX before playtesting.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => runById('wf-level-exit-portal')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Flag className="w-4 h-4" />
                    <span>Add Level Goal Gate (+500 Rule)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => runById('wf-physics-elevator')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>Add Kinetic Elevator (KeyE)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('logic')}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer"
                  >
                    <span>Open Visual Logic Builder</span>
                  </button>
                  <button
                    type="button"
                    onClick={onPlayInEditor}
                    className="inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Launch Live 3D Playtest</span>
                  </button>
                </div>
              </div>
            )}

            {activeStage === 5 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-base font-semibold text-[#111827]">
                    Stage 06 · Final QA Audit &amp; Ship Game Build
                  </h2>
                  <p className="text-xs text-[#5B6472] mt-0.5">
                    Verify core playable invariants across your scene and export the full engine project package.
                  </p>
                </div>
                <div className="space-y-2 text-xs">
                  {[
                    ['Player Character Spawned', stats.players >= 1],
                    ['Active Scene Camera Ready', stats.cameras >= 1],
                    ['Directional / Point Lighting Present', stats.lights >= 1],
                    ['Collectible / Objective Loop Configured', stats.collectibles >= 1 || project.logicRules.length >= 1],
                    ['Multi-Level Ready', levels.length >= 1],
                  ].map(([label, ok]) => (
                    <div
                      key={String(label)}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA]"
                    >
                      <span className="text-[#111827] font-medium">{label}</span>
                      <span className={ok ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                        {ok ? 'Ready' : 'Pending'}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onExportEngine}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Export Full {engine.toUpperCase()} Build</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('spark')}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>Publish WebGPU Build in Spark</span>
                  </button>
                </div>
              </div>
            )}

            {/* Wizard Footer Navigation */}
            <div className="pt-3 border-t border-[#ECEEF2] flex items-center justify-between">
              <button
                type="button"
                disabled={activeStage === 0}
                onClick={() => setActiveStage((s) => Math.max(0, s - 1))}
                className="px-3 py-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer disabled:opacity-40"
              >
                {isAr ? 'المرحلة السابقة' : 'Previous Stage'}
              </button>
              <span className="font-code text-xs text-[#5B6472] tabular-nums">
                {isAr ? `المرحلة ${activeStage + 1} / 6` : `Stage ${activeStage + 1} / 6`}
              </span>
              <button
                type="button"
                disabled={activeStage === 5}
                onClick={() => setActiveStage((s) => Math.min(5, s + 1))}
                className="px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
              >
                {isAr ? 'المرحلة التالية' : 'Next Stage'}
              </button>
            </div>
          </div>
        </div>
        </div>
      )}
    </section>
  );
}
