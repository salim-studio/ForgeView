import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Download, Film, Gamepad2, Workflow } from 'lucide-react';
import { LegendsArcadePanel } from './components/legends/LegendsArcadePanel';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { lazyWithRetry, retryDynamicImport } from './utils/lazyWithRetry';
import {
  DEFAULT_PRODUCTION_CATALOG,
  PRODUCTION_GAME_IDS,
  loadStudioConfigs,
  saveStudioConfigs,
} from './data/productionStudioCatalog';
import type {
  GameProductionConfig,
  ProductionGameId,
  StudioConfigMap,
} from './types/productionStudio';
import type {
  Unity3DLayout,
  UnityConsoleEntry,
} from './components/Unity3DMenuBar';
import type { AgentAction } from './components/UnityAiView';
import { playBoundSparkSfx } from './utils/sparkAudio';
import { playLevelSfx } from './utils/gameAudioEngine';
import {
  loadJoystickVisible,
  saveJoystickVisible,
  useUniversalHardwareGamepad,
} from './utils/universalJoystick';
import { UniversalJoystickOverlay } from './components/UniversalJoystickOverlay';
import { cloneMecanimConfig, DEFAULT_MECANIM_CONFIG } from './data/mecanimDefaults';
import {
  cloneForgeProject,
  createCameraEntity,
  createCharacterEntity,
  createLightEntity,
  createPropEntity,
  FORGE_PRESETS,
  makeUid,
} from './data/forgePresets';
import {
  ForgeProject,
  GameEngine,
  GizmoMode,
  Language,
  LogicRule,
  MaterialAsset,
  PropEntity,
  PropKind,
  SceneEntity,
  TransformData,
  WorkspaceTab,
} from './types/forge';
import { type ParsedUrdfRobot } from './utils/roboticsFormats';
import { type OverlayObject } from './types/sceneOverlay';
import { type ArenaItem } from './types/arena';

const STORAGE_KEY = 'forgeview-3d-forge-v3';

const DerbyArenaView = lazyWithRetry(() => import('./components/DerbyArenaView').then((m) => ({ default: m.DerbyArenaView })));
const ForgeLogicView = lazyWithRetry(() => import('./components/ForgeLogicView').then((m) => ({ default: m.ForgeLogicView })));
const ForgeRustView = lazyWithRetry(() => import('./components/ForgeRustView').then((m) => ({ default: m.ForgeRustView })));
const ForgeViewport = lazyWithRetry(() => import('./components/ForgeViewport').then((m) => ({ default: m.ForgeViewport })));
const HierarchyPanel = lazyWithRetry(() => import('./components/HierarchyPanel').then((m) => ({ default: m.HierarchyPanel })));
const InspectorPanel = lazyWithRetry(() => import('./components/InspectorPanel').then((m) => ({ default: m.InspectorPanel })));
const LifecycleTwinView = lazyWithRetry(() => import('./components/LifecycleTwinView').then((m) => ({ default: m.LifecycleTwinView })));
const MaterialsView = lazyWithRetry(() => import('./components/MaterialsView').then((m) => ({ default: m.MaterialsView })));
const Platformer2DView = lazyWithRetry(() => import('./components/Platformer2DView').then((m) => ({ default: m.Platformer2DView })));
const StrategyStudioView = lazyWithRetry(() => import('./components/StrategyStudioView').then((m) => ({ default: m.StrategyStudioView })));
const CupheadStudioView = lazyWithRetry(() => import('./components/CupheadStudioView').then((m) => ({ default: m.CupheadStudioView })));
const HollowStudioView = lazyWithRetry(() => import('./components/HollowStudioView').then((m) => ({ default: m.HollowStudioView })));
const StreetFighterStudioView = lazyWithRetry(() => import('./components/StreetFighterStudioView').then((m) => ({ default: m.StreetFighterStudioView })));
const DragonBall25dView = lazyWithRetry(() => import('./components/DragonBall25dView').then((m) => ({ default: m.DragonBall25dView })));
const RelicShiftView = lazyWithRetry(() => import('./components/RelicShiftView').then((m) => ({ default: m.RelicShiftView })));
const TankWar3dView = lazyWithRetry(() => import('./components/TankWar3dView').then((m) => ({ default: m.TankWar3dView })));
const SniperRuins3dView = lazyWithRetry(() => import('./components/SniperRuins3dView').then((m) => ({ default: m.SniperRuins3dView })));
const BattleRoyaleView = lazyWithRetry(() => import('./components/BattleRoyaleView').then((m) => ({ default: m.BattleRoyaleView })));
const WarfrontView = lazyWithRetry(() => import('./components/WarfrontView').then((m) => ({ default: m.WarfrontView })));
const ProductionStudioView = lazyWithRetry(() => import('./components/ProductionStudioView').then((m) => ({ default: m.ProductionStudioView })));
const Studio2dHubView = lazyWithRetry(() => import('./components/Studio2dHubView').then((m) => ({ default: m.Studio2dHubView })));
const Studio25dHubView = lazyWithRetry(() => import('./components/Studio25dHubView').then((m) => ({ default: m.Studio25dHubView })));
const LiveGameStudioDrawer = lazyWithRetry(() => import('./components/LiveGameStudioDrawer').then((m) => ({ default: m.LiveGameStudioDrawer })));
const LiveStudioWeatherOverlay = lazyWithRetry(() => import('./components/LiveGameStudioDrawer').then((m) => ({ default: m.LiveStudioWeatherOverlay })));
const GameSimulatorView = lazyWithRetry(() => import('./components/GameSimulatorView').then((m) => ({ default: m.GameSimulatorView })));
const RoboticsView = lazyWithRetry(() => import('./components/RoboticsView').then((m) => ({ default: m.RoboticsView })));
const Studio3DWorkflowDrawer = lazyWithRetry(() => import('./components/Studio3DWorkflowDrawer').then((m) => ({ default: m.Studio3DWorkflowDrawer })));
const UaCampaignsView = lazyWithRetry(() => import('./components/UaCampaignsView').then((m) => ({ default: m.UaCampaignsView })));
const Unity3DMenuBar = lazyWithRetry(() => import('./components/Unity3DMenuBar').then((m) => ({ default: m.Unity3DMenuBar })));
const Unity3DConsoleDrawer = lazyWithRetry(() => import('./components/Unity3DMenuBar').then((m) => ({ default: m.Unity3DConsoleDrawer })));
const Unity3DProjectDrawer = lazyWithRetry(() => import('./components/Unity3DMenuBar').then((m) => ({ default: m.Unity3DProjectDrawer })));
const MecanimStudioDrawer = lazyWithRetry(() => import('./components/MecanimStudioDrawer').then((m) => ({ default: m.MecanimStudioDrawer })));
const UnityAiView = lazyWithRetry(() => import('./components/UnityAiView').then((m) => ({ default: m.UnityAiView })));
const UnitySparkView = lazyWithRetry(() => import('./components/UnitySparkView').then((m) => ({ default: m.UnitySparkView })));
const FactoryWorkflowView = lazyWithRetry(() => import('./components/FactoryWorkflowView').then((m) => ({ default: m.FactoryWorkflowView })));
const WorkflowLibraryView = lazyWithRetry(() => import('./components/WorkflowLibraryView').then((m) => ({ default: m.WorkflowLibraryView })));
const WorkflowPreviewPlayer = lazyWithRetry(() => import('./components/WorkflowPreviewPlayer').then((m) => ({ default: m.WorkflowPreviewPlayer })));
const HelpDocsView = lazyWithRetry(() => import('./components/HelpDocsView').then((m) => ({ default: m.HelpDocsView })));

const downloadForEngine = async (project: ForgeProject, engine: GameEngine) => {
  const mod = await retryDynamicImport(() => import('./components/ForgeRustView'));
  return mod.downloadForEngine(project, engine);
};

function loadInitialForgeProject(): ForgeProject {
  if (typeof window === 'undefined') return cloneForgeProject(FORGE_PRESETS.arena);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneForgeProject(FORGE_PRESETS.arena);
    const parsed = JSON.parse(raw) as ForgeProject;
    if (
      parsed &&
      Array.isArray(parsed.entities) &&
      Array.isArray(parsed.materials) &&
      parsed.materials.length > 0
    ) {
      return parsed;
    }
  } catch {
    // Ignore malformed saved state.
  }
  return cloneForgeProject(FORGE_PRESETS.arena);
}

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [tab, setTab] = useState<WorkspaceTab>('legends');
  const [wfHelpers, setWfHelpers] = useState<typeof import('./data/workflowCatalog') | null>(null);
  useEffect(() => {
    if (tab === 'editor' && !wfHelpers) {
      void retryDynamicImport(() => import('./data/workflowCatalog')).then((m) => setWfHelpers(m));
    }
  }, [tab, wfHelpers]);
  const [engine, setEngine] = useState<GameEngine>('rust');
  const [studioConfigs, setStudioConfigs] = useState<StudioConfigMap>(loadStudioConfigs);
  const [studioGameId, setStudioGameId] = useState<ProductionGameId>('warfront3d');
  const [project, setProject] = useState<ForgeProject>(loadInitialForgeProject);
  const [selectedId, setSelectedId] = useState<string | null>('char-player');
  const [gizmoMode, setGizmoMode] = useState<GizmoMode>('translate');
  const [handMode, setHandMode] = useState(false);
  const [gizmoSpace, setGizmoSpace] = useState<'world' | 'local'>('world');
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [wireframe, setWireframe] = useState(false);
  const [showGizmos, setShowGizmos] = useState(true);
  const [showStats, setShowStats] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [stepNonce, setStepNonce] = useState(0);
  const [inspectorLocked, setInspectorLocked] = useState(false);
  const [hiddenCategories, setHiddenCategories] = useState<string[]>([]);
  const [layout, setLayout] = useState<Unity3DLayout>('default');
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const [mecanimOpen, setMecanimOpen] = useState(false);
  const [studio3dWorkflowOpen, setStudio3dWorkflowOpen] = useState(false);
  const [jumpVisualWf, setJumpVisualWf] = useState<{ id: string; nonce: number } | null>(null);
  const [preview3DSession, setPreview3DSession] = useState<{
    title: string;
    titleAr: string;
    summary: string;
    nonce: number;
  } | null>(null);
  const [logs, setLogs] = useState<UnityConsoleEntry[]>(() => [
    {
      id: makeUid('log'),
      level: 'info',
      message: 'ForgeView 3D Editor initialized · Unity 3D menus ready',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      count: 1,
    },
  ]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playScore, setPlayScore] = useState(0);
  const [playMessage, setPlayMessage] = useState<string | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);
  const [resetCameraNonce, setResetCameraNonce] = useState(0);
  const [previewCameraNonce, setPreviewCameraNonce] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [joystickVisible, setJoystickVisible] = useState<boolean>(loadJoystickVisible);
  const gamepadInfo = useUniversalHardwareGamepad(tab);
  const [historyMeta, setHistoryMeta] = useState({ undo: 0, redo: 0 });
  const undoStackRef = useRef<ForgeProject[]>([]);
  const redoStackRef = useRef<ForgeProject[]>([]);
  const projectRef = useRef(project);
  projectRef.current = project;

  const pushLog = useCallback((message: string, level: 'info' | 'warn' | 'error' = 'info') => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs((prev) => {
      if (prev.length > 0 && prev[0].message === message && prev[0].level === level) {
        return [{ ...prev[0], count: prev[0].count + 1, time }, ...prev.slice(1)];
      }
      return [{ id: makeUid('log'), level, message, time, count: 1 }, ...prev].slice(0, 120);
    });
  }, []);

  useEffect(() => {
    saveStudioConfigs(studioConfigs);
  }, [studioConfigs]);

  const updateStudioConfig = useCallback(
    (id: ProductionGameId, updater: (prev: GameProductionConfig) => GameProductionConfig) => {
      setStudioConfigs((prev) => ({ ...prev, [id]: updater(prev[id]) }));
    },
    []
  );

  const openStudioFor = useCallback((id: WorkspaceTab) => {
    if ((PRODUCTION_GAME_IDS as string[]).includes(id)) {
      setStudioGameId(id as ProductionGameId);
    }
    setTab('studio');
  }, []);

  const pushUndo = useCallback(() => {
    undoStackRef.current = [...undoStackRef.current.slice(-24), cloneForgeProject(projectRef.current)];
    redoStackRef.current = [];
    setHistoryMeta({ undo: undoStackRef.current.length, redo: 0 });
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current.pop()!;
    redoStackRef.current.push(cloneForgeProject(projectRef.current));
    setProject(prev);
    setHistoryMeta({ undo: undoStackRef.current.length, redo: redoStackRef.current.length });
    pushLog('Undo last 3D scene action');
  }, [pushLog]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current.pop()!;
    undoStackRef.current.push(cloneForgeProject(projectRef.current));
    setProject(next);
    setHistoryMeta({ undo: undoStackRef.current.length, redo: redoStackRef.current.length });
    pushLog('Redo 3D scene action');
  }, [pushLog]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    saveJoystickVisible(joystickVisible);
  }, [joystickVisible]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // Ignore storage quota issues.
    }
  }, [project]);

  const flashPlayMessage = useCallback((msg: string) => {
    setPlayMessage(msg);
    window.setTimeout(() => setPlayMessage(null), 2600);
  }, []);

  const selectEntity = useCallback(
    (id: string | null) => {
      if (!inspectorLocked) setSelectedId(id);
    },
    [inspectorLocked]
  );

  const updateProject = useCallback((patch: Partial<ForgeProject>) => {
    setProject((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString().slice(0, 10),
    }));
  }, []);

  const updateEntity = useCallback((id: string, patch: Partial<SceneEntity>) => {
    setProject((prev) => ({
      ...prev,
      entities: prev.entities.map((e) => (e.id === id ? ({ ...e, ...patch } as SceneEntity) : e)),
      updatedAt: new Date().toISOString().slice(0, 10),
    }));
  }, []);

  const handleTransformCommit = useCallback(
    (id: string, transform: TransformData) => {
      pushUndo();
      updateEntity(id, { transform });
    },
    [updateEntity, pushUndo]
  );

  const duplicateEntity = useCallback((id: string) => {
    pushUndo();
    setProject((prev) => {
      const target = prev.entities.find((e) => e.id === id);
      if (!target) return prev;
      const clone: SceneEntity = {
        ...(JSON.parse(JSON.stringify(target)) as SceneEntity),
        id: makeUid(target.kind),
        name: `${target.name} Copy`,
        transform: {
          ...target.transform,
          position: [
            Number((target.transform.position[0] + 1.5).toFixed(2)),
            target.transform.position[1],
            target.transform.position[2],
          ],
        },
      };
      if (clone.kind === 'character' && clone.role === 'player') {
        clone.role = 'npc';
      }
      setSelectedId(clone.id);
      return { ...prev, entities: [...prev.entities, clone] };
    });
    pushLog('Duplicated GameObject');
  }, [pushUndo, pushLog]);

  const deleteEntity = useCallback((id: string) => {
    pushUndo();
    setProject((prev) => ({
      ...prev,
      entities: prev.entities.filter((e) => e.id !== id),
    }));
    setSelectedId((cur) => (cur === id ? null : cur));
    pushLog('Deleted GameObject from Hierarchy');
  }, [pushUndo, pushLog]);

  const toggleVisibility = useCallback((id: string) => {
    setProject((prev) => ({
      ...prev,
      entities: prev.entities.map((e) => (e.id === id ? { ...e, visible: !e.visible } : e)),
    }));
  }, []);

  const addCharacter = (archetype: 'robot' | 'knight' = 'robot') => {
    pushUndo();
    const count = project.entities.filter((e) => e.kind === 'character').length + 1;
    const matId = project.materials[0]?.id ?? 'mat-cobalt';
    const next = createCharacterEntity(archetype, count, matId);
    setProject((prev) => ({ ...prev, entities: [...prev.entities, next] }));
    setSelectedId(next.id);
    pushLog(`GameObject → Created ${next.name}`);
  };

  const addProp = (kind: PropKind) => {
    pushUndo();
    const count = project.entities.filter((e) => e.kind === 'prop').length + 1;
    const matId = project.materials[1]?.id ?? project.materials[0]?.id ?? 'mat-concrete';
    const next = createPropEntity(kind, count, matId);
    setProject((prev) => ({ ...prev, entities: [...prev.entities, next] }));
    setSelectedId(next.id);
    pushLog(`GameObject → Created ${next.name}`);
  };

  const addLight = (lightKind: 'point' | 'spot' | 'directional' = 'point') => {
    pushUndo();
    const count = project.entities.filter((e) => e.kind === 'light').length + 1;
    const next = createLightEntity(count);
    next.lightKind = lightKind;
    setProject((prev) => ({ ...prev, entities: [...prev.entities, next] }));
    setSelectedId(next.id);
    pushLog(`GameObject → Created ${lightKind} light`);
  };

  const addCamera = (cameraMode: 'perspective' | 'follow' | 'overview' = 'perspective') => {
    pushUndo();
    const count = project.entities.filter((e) => e.kind === 'camera').length + 1;
    const next = createCameraEntity(count);
    next.cameraMode = cameraMode;
    setProject((prev) => ({ ...prev, entities: [...prev.entities, next] }));
    setSelectedId(next.id);
    pushLog(`GameObject → Created ${cameraMode} camera`);
  };

  const handleSetActiveCamera = (cameraId: string) => {
    updateProject({ activeCameraId: cameraId });
    setPreviewCameraNonce((n) => n + 1);
  };

  const exportSceneJson = useCallback(() => {
    const blob = new Blob([JSON.stringify(projectRef.current, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectRef.current.name.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushLog(`Exported ${projectRef.current.name}.json`);
  }, [pushLog]);

  const handleSaveScene = useCallback(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projectRef.current));
    } catch {
      // Ignore quota errors
    }
    flashPlayMessage('Scene saved locally');
    pushLog('Scene saved locally');
  }, [flashPlayMessage, pushLog]);

  const handleNewEmptyScene = useCallback(() => {
    pushUndo();
    const cam = createCameraEntity(1);
    const sun = createLightEntity(1);
    sun.lightKind = 'directional';
    sun.transform.position = [8, 12, 6];
    setProject((prev) => ({
      ...prev,
      name: 'Untitled 3D Scene',
      entities: [cam, sun],
      activeCameraId: cam.id,
      updatedAt: new Date().toISOString().slice(0, 10),
    }));
    setSelectedId(cam.id);
    pushLog('Created new empty 3D scene');
  }, [pushUndo, pushLog]);

  const handleLoadPreset = (key: keyof typeof FORGE_PRESETS) => {
    if (!FORGE_PRESETS[key]) return;
    pushUndo();
    const next = cloneForgeProject(FORGE_PRESETS[key]);
    setProject(next);
    setSelectedId(next.entities[0]?.id ?? null);
    pushLog(`Loaded preset: ${next.name}`);
  };

  const handleCycleSky = () => {
    const presets = ['#E6ECF5', '#FDE7CC', '#E8ECEF', '#1B2335'];
    const idx = Math.max(0, presets.indexOf(project.skyColor));
    const nextSky = presets[(idx + 1) % presets.length];
    updateProject({ skyColor: nextSky });
    pushLog(`Sky atmosphere updated → ${nextSky}`);
  };

  const handleCreateQuickMaterial = () => {
    pushUndo();
    const idx = project.materials.length + 1;
    const mat: MaterialAsset = {
      id: makeUid('mat'),
      name: `New Material ${idx}`,
      baseColor: '#3B82F6',
      emissive: '#000000',
      emissiveIntensity: 0,
      roughness: 0.4,
      metalness: 0.35,
      clearcoat: 0.2,
      opacity: 1,
      wireframe: false,
    };
    setProject((prev) => ({ ...prev, materials: [...prev.materials, mat] }));
    pushLog(`Assets → Created PBR material "${mat.name}"`);
    setTab('materials');
  };

  // Execute Visual Logic Rules live in Play Mode
  const runMatchingRules = useCallback(
    (trigger: 'on_play_start' | 'on_key_press' | 'on_entity_click' | 'on_collect', param: string) => {
      playBoundSparkSfx(trigger);
      const matching = project.logicRules.filter(
        (r) =>
          r.enabled &&
          r.trigger === trigger &&
          (trigger === 'on_play_start' || r.triggerParam === '' || r.triggerParam === param)
      );
      for (const rule of matching) {
        switch (rule.action) {
          case 'toggle_light':
            setProject((prev) => ({
              ...prev,
              entities: prev.entities.map((e) =>
                e.id === rule.targetEntityId && e.kind === 'light'
                  ? { ...e, enabled: !e.enabled }
                  : e
              ),
            }));
            flashPlayMessage(rule.name);
            break;
          case 'set_material':
            setProject((prev) => ({
              ...prev,
              entities: prev.entities.map((e) =>
                e.id === rule.targetEntityId && (e.kind === 'character' || e.kind === 'prop')
                  ? { ...e, materialId: rule.actionValue }
                  : e
              ),
            }));
            flashPlayMessage(rule.name);
            break;
          case 'switch_camera':
            updateProject({ activeCameraId: rule.targetEntityId });
            setPreviewCameraNonce((n) => n + 1);
            flashPlayMessage(rule.name);
            break;
          case 'toggle_visibility':
            toggleVisibility(rule.targetEntityId);
            break;
          case 'destroy_entity':
            updateEntity(rule.targetEntityId, { visible: false });
            break;
          case 'move_entity_up':
            setProject((prev) => ({
              ...prev,
              entities: prev.entities.map((e) =>
                e.id === rule.targetEntityId
                  ? {
                      ...e,
                      transform: {
                        ...e.transform,
                        position: [
                          e.transform.position[0],
                          Number((e.transform.position[1] + 1.5).toFixed(2)),
                          e.transform.position[2],
                        ],
                      },
                    }
                  : e
              ),
            }));
            break;
          case 'add_score':
            setPlayScore((s) => s + (Number(rule.actionValue) || 50));
            break;
          case 'show_message':
            flashPlayMessage(rule.actionValue);
            break;
        }
      }
    },
    [project.logicRules, flashPlayMessage, updateProject, toggleVisibility, updateEntity]
  );

  const togglePlayMode = useCallback(() => {
    if (!isPlaying) {
      setTab('editor');
      setPlayScore(0);
      setIsPaused(false);
      setIsPlaying(true);
      flashPlayMessage('Play Mode Active — WASD to move, Space to jump');
      pushLog('Entered Play Mode');
      window.setTimeout(() => runMatchingRules('on_play_start', 'start'), 80);
    } else {
      setIsPlaying(false);
      setIsPaused(false);
      setPlayMessage(null);
      pushLog('Stopped Play Mode');
    }
  }, [isPlaying, flashPlayMessage, pushLog, runMatchingRules]);

  // Global Unity 3D keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (tab !== 'editor') return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.code === 'KeyP') {
        e.preventDefault();
        if (e.shiftKey) {
          if (isPlaying) {
            setIsPaused((p) => {
              pushLog(!p ? 'Play Mode paused' : 'Play Mode resumed');
              return !p;
            });
          }
        } else {
          togglePlayMode();
        }
        return;
      }
      if (e.altKey && e.code === 'KeyN') {
        e.preventDefault();
        handleNewEmptyScene();
        return;
      }
      if (mod && e.code === 'KeyZ' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((mod && e.code === 'KeyY') || (mod && e.shiftKey && e.code === 'KeyZ')) {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (mod && e.code === 'KeyD' && selectedId) {
        e.preventDefault();
        duplicateEntity(selectedId);
        return;
      }
      if (mod && e.code === 'KeyS') {
        e.preventDefault();
        handleSaveScene();
        return;
      }
      if (isPlaying) return;
      if (e.code === 'KeyQ') setHandMode(true);
      if (e.code === 'KeyW' || e.code === 'KeyG') {
        setHandMode(false);
        setGizmoMode('translate');
      }
      if (e.code === 'KeyE' || e.code === 'KeyR') {
        setHandMode(false);
        setGizmoMode(e.code === 'KeyE' ? 'rotate' : 'scale');
      }
      if (e.code === 'KeyS') {
        setHandMode(false);
        setGizmoMode('scale');
      }
      if (e.code === 'KeyF' && selectedId) setFocusNonce((n) => n + 1);
      if ((e.code === 'Delete' || e.code === 'Backspace') && selectedId) {
        deleteEntity(selectedId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    isPlaying,
    tab,
    selectedId,
    deleteEntity,
    duplicateEntity,
    handleUndo,
    handleRedo,
    handleSaveScene,
    handleNewEmptyScene,
    togglePlayMode,
    pushLog,
  ]);

  const handlePlayCollect = useCallback(
    (prop: PropEntity) => {
      setPlayScore((s) => s + (prop.scoreValue || 100));
      flashPlayMessage(`Collected ${prop.name} (+${prop.scoreValue || 100})`);
      runMatchingRules('on_collect', prop.id);
    },
    [flashPlayMessage, runMatchingRules]
  );

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadForEngine(project, engine);
    } finally {
      setExporting(false);
    }
  };

  const handleImportRobotToScene = useCallback(
    (robot: ParsedUrdfRobot) => {
      const matId = project.materials[0]?.id ?? 'mat-cobalt';
      const isAgv = /agv/i.test(robot.name);
      const count = project.entities.filter((e) => e.kind === 'character').length + 1;
      const entity = createCharacterEntity('robot', count, matId);
      entity.name = robot.name.replace(/_/g, ' ');
      entity.patrol = isAgv;
      entity.patrolRadius = isAgv ? 3.5 : 0;
      entity.accentColor = isAgv ? '#F59E0B' : '#2563EB';
      setProject((prev) => ({ ...prev, entities: [...prev.entities, entity] }));
      setSelectedId(entity.id);
    },
    [project.entities, project.materials]
  );

  const handleAddMaterial = useCallback((mat: MaterialAsset) => {
    setProject((prev) => ({
      ...prev,
      materials: [...prev.materials, mat],
    }));
  }, []);

  const handleAddLogicRule = useCallback((rule: LogicRule) => {
    setProject((prev) => ({
      ...prev,
      logicRules: [...prev.logicRules, rule],
    }));
  }, []);

  const handleSendOverlayToEditor = useCallback(
    (item: OverlayObject) => {
      const matId = item.materialId || project.materials[0]?.id || 'mat-concrete';
      let entity: SceneEntity;
      if (item.kind === 'character') {
        entity = createCharacterEntity(
          item.archetype || 'robot',
          project.entities.length + 1,
          matId
        );
      } else if (item.kind === 'light') {
        const l = createLightEntity(project.entities.length + 1);
        l.lightKind = item.lightKind || 'point';
        l.color = item.lightColor || '#FDE68A';
        l.intensity = item.lightIntensity ?? 22;
        l.distance = item.lightDistance ?? 20;
        l.enabled = item.lightEnabled ?? true;
        l.castShadow = Boolean(item.castShadow);
        entity = l;
      } else if (item.kind === 'camera') {
        const c = createCameraEntity(project.entities.length + 1);
        c.cameraMode = item.cameraMode || 'perspective';
        c.fov = item.fov ?? 48;
        entity = c;
      } else {
        entity = createPropEntity(item.propKind || 'crate', project.entities.length + 1, matId);
      }
      entity.name = item.name;
      entity.visible = item.visible;
      entity.transform = JSON.parse(JSON.stringify(item.transform)) as TransformData;
      setProject((prev) => ({ ...prev, entities: [...prev.entities, entity] }));
      setSelectedId(entity.id);
      setTab('editor');
    },
    [project.entities.length, project.materials]
  );

  const handleSendArenaToEditor = useCallback(
    (item: ArenaItem) => {
      const mapped: OverlayObject = {
        id: item.id,
        name: item.name,
        kind:
          item.kind === 'light'
            ? 'light'
            : item.kind === 'camera'
              ? 'camera'
              : item.kind === 'character'
                ? 'character'
                : 'prop',
        visible: item.visible,
        transform: item.transform,
        materialId: item.materialId,
        accentColor: item.accentColor,
        propKind:
          item.kind === 'car' || item.kind === 'rival_car'
            ? 'vehicle'
            : item.kind === 'gate'
              ? 'arch'
              : item.kind === 'floodlight'
                ? 'pillar'
                : item.propKind || 'crate',
        archetype: item.archetype,
        lightKind: item.lightKind,
        lightColor: item.lightColor,
        lightIntensity: item.lightIntensity,
        lightDistance: item.lightDistance,
        lightEnabled: item.lightEnabled,
        castShadow: item.castShadow,
        cameraMode: item.cameraMode,
        fov: item.fov,
      };
      handleSendOverlayToEditor(mapped);
    },
    [handleSendOverlayToEditor]
  );

  const handleApplyAgentActions = useCallback((actions: AgentAction[]) => {
    setProject((prev) => {
      const nextEntities = [...prev.entities];
      const nextMaterials = [...prev.materials];
      for (const act of actions) {
        const pos: [number, number, number] = [
          Number((act.x ?? 0).toFixed(2)),
          Number((act.y ?? 0).toFixed(2)),
          Number((act.z ?? 0).toFixed(2)),
        ];
        if (act.type === 'add_material') {
          nextMaterials.push({
            id: makeUid('mat'),
            name: act.name || 'AI Material',
            baseColor: /^#[0-9a-f]{6}$/i.test(act.baseColor || act.color || '')
              ? String(act.baseColor || act.color)
              : '#2563EB',
            emissive: /^#[0-9a-f]{6}$/i.test(act.emissive || '') ? String(act.emissive) : '#000000',
            emissiveIntensity: Math.min(2, Math.max(0, act.emissiveIntensity ?? 0)),
            roughness: Math.min(1, Math.max(0, act.roughness ?? 0.45)),
            metalness: Math.min(1, Math.max(0, act.metalness ?? 0.25)),
            clearcoat: Math.min(1, Math.max(0, act.clearcoat ?? 0)),
            opacity: 1,
            wireframe: false,
          });
        } else if (act.type === 'add_character') {
          const c = createCharacterEntity(
            act.archetype || 'robot',
            nextEntities.length + 1,
            nextMaterials[nextMaterials.length - 1]?.id ?? 'mat-cobalt'
          );
          if (act.name) c.name = act.name;
          if (act.role) c.role = act.role;
          c.transform.position = pos;
          nextEntities.push(c);
        } else if (act.type === 'add_prop') {
          const p = createPropEntity(
            act.propKind || 'crate',
            nextEntities.length + 1,
            nextMaterials[0]?.id ?? 'mat-concrete'
          );
          if (act.name) p.name = act.name;
          if (typeof act.collectible === 'boolean') p.collectible = act.collectible;
          p.transform.position = pos;
          nextEntities.push(p);
        } else if (act.type === 'add_light') {
          const l = createLightEntity(nextEntities.length + 1);
          if (act.name) l.name = act.name;
          if (act.lightKind) l.lightKind = act.lightKind;
          if (act.color && /^#[0-9a-f]{6}$/i.test(act.color)) l.color = act.color;
          if (typeof act.intensity === 'number') l.intensity = Math.max(0.5, act.intensity);
          l.transform.position = [pos[0], pos[1] > 0.5 ? pos[1] : 4.2, pos[2]];
          nextEntities.push(l);
        } else if (act.type === 'add_camera') {
          const cam = createCameraEntity(nextEntities.length + 1);
          if (act.name) cam.name = act.name;
          if (act.cameraMode) cam.cameraMode = act.cameraMode;
          if (typeof act.fov === 'number') cam.fov = Math.min(85, Math.max(25, act.fov));
          cam.transform.position = [pos[0], pos[1] > 0.5 ? pos[1] : 5.0, pos[2]];
          nextEntities.push(cam);
        } else if (act.type === 'delete_entity' && act.targetId) {
          const idx = nextEntities.findIndex((e) => e.id === act.targetId);
          if (idx >= 0) nextEntities.splice(idx, 1);
        }
      }
      return {
        ...prev,
        entities: nextEntities,
        materials: nextMaterials,
        updatedAt: new Date().toISOString().slice(0, 10),
      };
    });
  }, []);

  const selectedEntity = project.entities.find((e) => e.id === selectedId) ?? null;

  const isAr = language === 'ar';
  const engineShortName = engine === 'unity' ? 'Unity' : engine === 'unreal' ? 'Unreal' : 'Rust';
  const navItems: { key: WorkspaceTab; label: string }[] = [
    { key: 'legends', label: isAr ? 'زيلدا والأساطير' : 'Zelda & Legends' },
    { key: 'editor', label: isAr ? 'المحرر' : 'Editor' },
    { key: 'studio', label: isAr ? 'ستوديو الإنتاج' : 'Prod Studio' },
    { key: 'studio2d', label: isAr ? 'ستوديو 2D' : '2D Arcade' },
    { key: 'studio25d', label: isAr ? 'ستوديو 2.5D' : '2.5D Studio' },
    { key: 'workflows', label: isAr ? 'الوورك فلو' : 'Workflows' },
    { key: 'spark', label: isAr ? 'سبارك' : 'Spark' },
    { key: 'factory', label: isAr ? 'المصانع' : 'Factory' },
    { key: 'arena', label: isAr ? 'الحلبة' : 'Arena' },
    { key: 'platformer2d', label: isAr ? '2D ستوديو' : '2D Studio' },
    { key: 'strategy', label: isAr ? 'الاستراتيجيات' : 'Strategy' },
    { key: 'cuphead', label: isAr ? 'كاب هيد 40' : 'Cuphead 40' },
    { key: 'hollow', label: isAr ? 'هولو نايت 20' : 'Hollow 20' },
    { key: 'streetfighter', label: isAr ? 'ستريت × مورتال' : 'SF × MK' },
    { key: 'dragonball25d', label: isAr ? 'دراغون بول 2.5D' : 'DBZ 2.5D' },
    { key: 'relicshift', label: isAr ? 'أطلال الأبعاد 2.5D' : 'Relic Shift 2.5D' },
    { key: 'tankwar3d', label: isAr ? 'حرب الدبابات 3D' : 'Tank War 3D' },
    { key: 'sniper3d', label: isAr ? 'قناص ستالينغراد 3D' : 'Sniper 3D' },
    { key: 'battleroyale', label: isAr ? 'باتل رويال أونلاين' : 'Battle Royale' },
    { key: 'warfront3d', label: isAr ? 'حروب العالم 3D' : 'Warfront 3D' },
    { key: 'simulator', label: isAr ? 'المحاكي' : 'Simulator' },
    { key: 'materials', label: isAr ? 'الماتريالز' : 'Materials' },
    { key: 'logic', label: isAr ? 'اللوجيك' : 'Logic' },
    { key: 'robotics', label: isAr ? 'الروبوتات' : 'Robotics' },
    { key: 'lifecycle', label: isAr ? 'الأصول' : 'Lifecycle' },
    { key: 'ua', label: isAr ? 'الحملات' : 'UA Ads' },
    { key: 'ai', label: isAr ? 'الذكاء' : 'AI' },
    { key: 'rust', label: isAr ? 'التصدير' : 'Export' },
    { key: 'help', label: isAr ? 'المساعدة' : 'Help' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F5F7] text-[#111827]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#E2E5EA]">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setTab('editor')}
            className="font-display text-xl font-bold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer"
          >
            ForgeView
          </button>

          <nav aria-label="Workspace navigation" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {navItems.map((item) => {
              const active = tab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    if (isPlaying && item.key !== 'editor') setIsPlaying(false);
                    setTab(item.key);
                  }}
                  className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-[#111827] border-[#2563EB] font-semibold'
                      : 'text-[#5B6472] border-transparent hover:text-[#111827]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setJoystickVisible((v) => !v)}
              title={
                gamepadInfo.count > 0
                  ? isAr
                    ? `جوي ستيك متصل (${gamepadInfo.count}) · اضغط لإظهار/إخفاء التحكم باللمس`
                    : `Gamepad connected (${gamepadInfo.count}) · Toggle virtual stick`
                  : isAr
                    ? 'إظهار/إخفاء الجوي ستيك لكامل الألعاب'
                    : 'Toggle Universal Joystick for all games'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                joystickVisible
                  ? 'bg-[#111827] border-[#111827] text-white'
                  : gamepadInfo.count > 0
                    ? 'bg-[#ECFDF5] border-[#10B981] text-[#047857]'
                    : 'bg-white border-[#E2E5EA] text-[#374151] hover:bg-[#F3F4F6]'
              }`}
            >
              <Gamepad2 className="w-4 h-4 shrink-0" />
              <span>
                {isAr ? 'جوي ستيك' : 'Joystick'}
                {gamepadInfo.count > 0 ? ` (${gamepadInfo.count})` : ''}
              </span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>
                {exporting
                  ? isAr
                    ? 'جاري التجهيز...'
                    : 'Packaging...'
                  : isAr
                    ? `تصدير ${engineShortName}`
                    : `Export ${engineShortName}`}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {(() => {
        const activeId = (PRODUCTION_GAME_IDS as string[]).includes(tab)
          ? (tab as ProductionGameId)
          : null;
        const activeCfg = activeId ? studioConfigs[activeId] : null;
        const activeDef = activeId ? DEFAULT_PRODUCTION_CATALOG[activeId] : null;
        const isNative3dSun =
          activeId === 'warfront3d' ||
          activeId === 'battleroyale' ||
          activeId === 'sniper3d' ||
          activeId === 'tankwar3d';
        const hasCustomSun = Boolean(
          !isNative3dSun &&
            activeCfg &&
            activeDef &&
            Math.abs(activeCfg.sunIntensity - activeDef.sunIntensity) > 0.02
        );
        const brightness =
          hasCustomSun && activeCfg && activeDef
            ? Math.max(0.6, Math.min(1.45, activeCfg.sunIntensity / Math.max(0.5, activeDef.sunIntensity)))
            : 1;
        return (
          <main
            className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4"
            style={hasCustomSun ? { filter: `brightness(${brightness.toFixed(2)})` } : undefined}
          >
            <AppErrorBoundary
              resetKey={tab}
              fallbackTitle={isAr ? 'تعذر تحميل هذا القسم' : 'Failed to load this tab'}
            >
            <Suspense
              fallback={
                <div className="flex-1 min-h-[360px] flex items-center justify-center rounded-2xl border border-[#E2E5EA] bg-white text-sm font-semibold text-[#5B6472]">
                  {isAr ? 'جاري التحميل…' : 'Loading…'}
                </div>
              }
            >
        {tab === 'editor' && (
          <>
            <Unity3DMenuBar
              isAr={isAr}
              gizmoMode={gizmoMode}
              handMode={handMode}
              gizmoSpace={gizmoSpace}
              snapEnabled={snapEnabled}
              showGrid={showGrid}
              wireframe={wireframe}
              showGizmos={showGizmos}
              showStats={showStats}
              isPlaying={isPlaying}
              isPaused={isPaused}
              canUndo={historyMeta.undo > 0}
              canRedo={historyMeta.redo > 0}
              selectedEntity={selectedEntity}
              hiddenCategories={hiddenCategories}
              layout={layout}
              consoleOpen={consoleOpen}
              projectOpen={projectOpen}
              mecanimOpen={mecanimOpen}
              logsCount={logs.length}
              onSetHandMode={setHandMode}
              onSetGizmoMode={setGizmoMode}
              onToggleSpace={() => setGizmoSpace((s) => (s === 'world' ? 'local' : 'world'))}
              onToggleSnap={() => {
                setSnapEnabled((v) => {
                  pushLog(`Grid snapping ${!v ? 'enabled' : 'disabled'}`);
                  return !v;
                });
              }}
              onToggleGrid={() => setShowGrid((g) => !g)}
              onToggleWireframe={() => setWireframe((w) => !w)}
              onToggleGizmos={() => setShowGizmos((v) => !v)}
              onToggleStats={() => setShowStats((s) => !s)}
              onTogglePlay={togglePlayMode}
              onTogglePause={() => {
                setIsPaused((p) => {
                  pushLog(!p ? 'Play Mode paused' : 'Play Mode resumed');
                  return !p;
                });
              }}
              onStepFrame={() => {
                if (!isPlaying) return;
                setIsPaused(true);
                setStepNonce((n) => n + 1);
                pushLog('Stepped 1 simulation frame');
              }}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onNewEmptyScene={handleNewEmptyScene}
              onLoadPreset={handleLoadPreset}
              onSaveScene={handleSaveScene}
              onExportJson={exportSceneJson}
              onExportEngine={(eng) => {
                setEngine(eng);
                void downloadForEngine(project, eng);
                pushLog(`Built & exported project for ${eng.toUpperCase()}`);
              }}
              onDuplicateSelected={() => {
                if (selectedId) duplicateEntity(selectedId);
              }}
              onDeleteSelected={() => {
                if (selectedId) deleteEntity(selectedId);
              }}
              onFocusSelected={() => {
                if (selectedId) setFocusNonce((n) => n + 1);
              }}
              onResetCamera={() => {
                setResetCameraNonce((n) => n + 1);
                pushLog('Scene camera reset to default view');
              }}
              onResetSelectedTransform={() => {
                if (!selectedId) return;
                pushUndo();
                updateEntity(selectedId, {
                  transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
                });
                pushLog('Reset Transform to origin (0, 0, 0)');
              }}
              onAddCharacter={addCharacter}
              onAddProp={addProp}
              onAddLight={addLight}
              onAddCamera={addCamera}
              onCreateMaterial={handleCreateQuickMaterial}
              onToggleCategory={(cat) => {
                setHiddenCategories((prev) =>
                  prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
                );
              }}
              onSetLayout={setLayout}
              onToggleConsole={() => setConsoleOpen((v) => !v)}
              onToggleProject={() => setProjectOpen((v) => !v)}
              onToggleMecanim={() => {
                setMecanimOpen((v) => {
                  const next = !v;
                  if (next) {
                    const targetChar =
                      project.entities.find(
                        (e) => e.kind === 'character' && e.id === selectedId
                      ) ?? project.entities.find((e) => e.kind === 'character');
                    if (targetChar && targetChar.kind === 'character' && !targetChar.mecanim) {
                      updateEntity(targetChar.id, {
                        mecanim: cloneMecanimConfig(DEFAULT_MECANIM_CONFIG),
                      });
                    }
                    pushLog('Opened Mecanim Animation Studio');
                  }
                  return next;
                });
              }}
              onClearConsole={() => setLogs([])}
              onCycleSky={handleCycleSky}
              onToggleFog={() => {
                const nextFog = project.fogDensity > 0 ? 0 : 0.015;
                updateProject({ fogDensity: nextFog });
                pushLog(`Distance fog ${nextFog > 0 ? 'enabled' : 'disabled'}`);
              }}
              onNavigateTab={(t) => {
                if (isPlaying && t !== 'editor') setIsPlaying(false);
                setTab(t);
              }}
              onUpdateSelected={(patch) => {
                if (!selectedId) return;
                pushUndo();
                updateEntity(selectedId, patch);
              }}
              onShowShortcuts={() => {
                setConsoleOpen(true);
                pushLog('Shortcuts: Q Hand · W/G Move · E Rotate · R/S Scale · F Focus · Ctrl+P Play · Ctrl+Shift+P Pause · Alt+N New Scene · Ctrl+Z/Y Undo/Redo · Ctrl+D Dup · Ctrl+S Save · Del Delete');
              }}
            />

            {/* Compact Multi-Level Switcher Strip */}
            {wfHelpers && (() => {
              const normalized = wfHelpers.ensureProjectLevels(project);
              const levels = normalized.levels ?? [];
              const activeId = normalized.activeLevelId;
              const meta = project.activeLevelMeta;
              return (
                <div className="bg-white border border-[#E2E5EA] rounded-xl px-3 py-2 space-y-2">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5 overflow-x-auto">
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#5B6472] whitespace-nowrap shrink-0 me-1">
                        {isAr ? 'المستويات' : 'Levels'} ({levels.length})
                      </span>
                      {levels.map((lvl, idx) => {
                        const isActive = lvl.id === activeId;
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            onClick={() => {
                              if (isActive) return;
                              pushUndo();
                              const next = wfHelpers.switchProjectLevel(project, lvl.id);
                              setProject(next);
                              setSelectedId(next.entities[0]?.id ?? null);
                              pushLog(`Switched to level "${lvl.name}"`);
                            }}
                            className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#111827] text-white'
                                : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E5E7EB]'
                            }`}
                          >
                            <span className="font-code tabular-nums opacity-70 me-1">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            {lvl.name}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => setStudio3dWorkflowOpen((v) => !v)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          studio3dWorkflowOpen
                            ? 'bg-[#2563EB] text-white'
                            : 'bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                        }`}
                      >
                        <Workflow className="w-3.5 h-3.5" />
                        <span>{isAr ? 'وورك فلو توليد 3D' : '3D Workflows'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPreview3DSession({
                            title: project.name,
                            titleAr: project.name,
                            summary: isAr
                              ? 'معاينة الفيديو التفاعلي لمشهد 3D الحالي بكامل الشخصيات والإضاءة والفيزياء.'
                              : 'Live animated 3D result video of the active scene, physics & camera rig.',
                            nonce: Date.now(),
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-[#111827] hover:bg-[#1F2937] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5" />
                        <span>{isAr ? 'فيديو المشهد' : '3D Video'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (isPlaying) setIsPlaying(false);
                          setTab('simulator');
                        }}
                        className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#059669] hover:bg-[#047857] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isAr ? 'محاكي اللعبة' : 'Simulate Game'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('workflows')}
                        className="px-2.5 py-1 rounded-md text-xs font-medium text-[#2563EB] hover:bg-[#EFF6FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {isAr ? '+ إدارة المستويات والوورك فلو' : '+ Levels & Workflows'}
                      </button>
                    </div>
                  </div>
                  {meta && (
                    <div className="pt-1.5 border-t border-[#ECEEF2] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4B5563]">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-semibold text-[#111827]">
                          {isAr ? `المرحلة ${meta.stageNumber}/10` : `Stage ${meta.stageNumber}/10`}
                          {meta.hasBoss ? (isAr ? ' · زعيم' : ' · BOSS') : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isAr ? 'التطور:' : 'Hero:'}{' '}
                          <strong className="text-[#1D4ED8]">{isAr ? meta.heroEvolution.rankAr : meta.heroEvolution.rank}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isAr ? 'السلاح:' : 'Weapon:'}{' '}
                          <strong className="text-[#111827]">
                            {isAr ? meta.weapon.nameAr : meta.weapon.name} ({meta.weapon.projectileCount}x)
                          </strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {isAr ? 'الصعوبة:' : 'Difficulty:'}{' '}
                          <strong className="font-code tabular-nums">{isAr ? meta.difficultyLabelAr : meta.difficultyLabel}</strong>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{meta.music.title} ({meta.music.bpm} BPM)</span>
                        <span aria-hidden="true">·</span>
                        <span>VFX: {meta.vfx.style}</span>
                      </div>
                      {levels.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const curIdx = levels.findIndex((l) => l.id === activeId);
                            const nextLvl = levels[(curIdx + 1) % levels.length];
                            if (!nextLvl || !wfHelpers) return;
                            const next = wfHelpers.switchProjectLevel(project, nextLvl.id);
                            setProject(next);
                            setSelectedId(next.entities[0]?.id ?? null);
                            playLevelSfx('levelup', true);
                            flashPlayMessage(`${nextLvl.name}`);
                            pushLog(`Advanced to ${nextLvl.name}`);
                          }}
                          className="px-2 py-0.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                        >
                          {isAr ? 'المستوى التالي →' : 'Next Level →'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 3-Column IDE Workspace */}
            <div
              className={`grid gap-4 flex-1 min-h-[580px] items-stretch ${
                layout === 'wide'
                  ? 'grid-cols-1 lg:grid-cols-[200px_1fr_240px]'
                  : layout === 'tall'
                    ? 'grid-cols-1 lg:grid-cols-[248px_1fr_320px]'
                    : 'grid-cols-1 lg:grid-cols-[248px_1fr_288px]'
              }`}
            >
              <div className="order-2 lg:order-1 lg:h-[620px]">
                <HierarchyPanel
                  entities={project.entities}
                  selectedId={selectedId}
                  activeCameraId={project.activeCameraId}
                  onSelect={selectEntity}
                  onToggleVisible={toggleVisibility}
                  onDuplicate={duplicateEntity}
                  onDelete={deleteEntity}
                  onCreateCharacter={() => addCharacter('robot')}
                  onCreateProp={addProp}
                  onCreateLight={() => addLight('point')}
                  onCreateCamera={() => addCamera('perspective')}
                />
              </div>

              <div className="order-1 lg:order-2 h-[520px] lg:h-[620px]">
                <ForgeViewport
                  project={project}
                  selectedId={selectedId}
                  gizmoMode={gizmoMode}
                  isPlaying={isPlaying}
                  isPaused={isPaused}
                  gizmoSpace={gizmoSpace}
                  snapEnabled={snapEnabled}
                  showGrid={showGrid}
                  wireframe={wireframe}
                  showStats={showStats}
                  hiddenCategories={hiddenCategories}
                  showGizmo={showGizmos}
                  gizmoEnabled={!handMode}
                  stepNonce={stepNonce}
                  focusNonce={focusNonce}
                  resetCameraNonce={resetCameraNonce}
                  previewCameraNonce={previewCameraNonce}
                  mecanimOpen={mecanimOpen}
                  onSelect={selectEntity}
                  onTransformCommit={handleTransformCommit}
                  onPlayKeyEvent={(code) => runMatchingRules('on_key_press', code)}
                  onPlayCollectEvent={handlePlayCollect}
                  onPlayEntityClick={(id) => runMatchingRules('on_entity_click', id)}
                  onWeaponHitEnemy={(enemyName, pts) => {
                    setPlayScore((s) => s + pts);
                    flashPlayMessage(`Hit ${enemyName} (+${pts})`);
                  }}
                  onNextLevel={() => {
                    if (!wfHelpers) return;
                    const normalized = wfHelpers.ensureProjectLevels(project);
                    const lvls = normalized.levels ?? [];
                    if (lvls.length <= 1) return;
                    const idx = lvls.findIndex((l) => l.id === normalized.activeLevelId);
                    const nextLvl = lvls[(idx + 1) % lvls.length];
                    if (!nextLvl) return;
                    const next = wfHelpers.switchProjectLevel(project, nextLvl.id);
                    setProject(next);
                    setSelectedId(next.entities[0]?.id ?? null);
                    playLevelSfx('levelup', true);
                    flashPlayMessage(`Level Up → ${nextLvl.name}`);
                    pushLog(`Advanced to ${nextLvl.name}`);
                  }}
                  playMessage={playMessage}
                  playScore={playScore}
                />
              </div>

              <div className="order-3 lg:h-[620px]">
                <InspectorPanel
                  project={project}
                  entity={selectedEntity}
                  locked={inspectorLocked}
                  onToggleLock={() => setInspectorLocked((v) => !v)}
                  onOpenMecanim={() => {
                    if (selectedEntity?.kind === 'character' && !selectedEntity.mecanim) {
                      updateEntity(selectedEntity.id, {
                        mecanim: cloneMecanimConfig(DEFAULT_MECANIM_CONFIG),
                      });
                    }
                    setMecanimOpen(true);
                  }}
                  onOpenMaterials={() => {
                    if (isPlaying) setIsPlaying(false);
                    setTab('materials');
                  }}
                  onUpdateEntity={updateEntity}
                  onUpdateProject={updateProject}
                  onDuplicate={duplicateEntity}
                  onDelete={deleteEntity}
                  onFocus={() => setFocusNonce((n) => n + 1)}
                  onSetActiveCamera={handleSetActiveCamera}
                />
              </div>
            </div>

            {mecanimOpen && (() => {
              const targetChar =
                (selectedEntity?.kind === 'character' ? selectedEntity : null) ??
                project.entities.find(
                  (e): e is import('./types/forge').CharacterEntity =>
                    e.kind === 'character' && e.role === 'player'
                ) ??
                project.entities.find(
                  (e): e is import('./types/forge').CharacterEntity => e.kind === 'character'
                );
              if (!targetChar) return null;
              return (
                <MecanimStudioDrawer
                  config={targetChar.mecanim ?? DEFAULT_MECANIM_CONFIG}
                  characterName={targetChar.name}
                  archetype={targetChar.archetype}
                  isPlaying={isPlaying}
                  onChange={(nextMec) => updateEntity(targetChar.id, { mecanim: nextMec })}
                  onChangeArchetype={(arch) => updateEntity(targetChar.id, { archetype: arch })}
                  onClose={() => setMecanimOpen(false)}
                />
              );
            })()}

            {projectOpen && (
              <Unity3DProjectDrawer
                materials={project.materials}
                selectedEntity={selectedEntity}
                onAssignMaterial={(materialId) => {
                  if (
                    !selectedEntity ||
                    (selectedEntity.kind !== 'character' && selectedEntity.kind !== 'prop')
                  ) {
                    return;
                  }
                  pushUndo();
                  updateEntity(selectedEntity.id, { materialId });
                  const matName =
                    project.materials.find((m) => m.id === materialId)?.name ?? materialId;
                  pushLog(`Assigned material "${matName}" to ${selectedEntity.name}`);
                }}
                onCreateMaterial={handleCreateQuickMaterial}
                onSpawnProp={addProp}
                onSpawnCharacter={addCharacter}
                onClose={() => setProjectOpen(false)}
              />
            )}

            {studio3dWorkflowOpen && (
              <Studio3DWorkflowDrawer
                project={project}
                language={language}
                onApplyProject={(nextProject, meta) => {
                  pushUndo();
                  setProject(nextProject);
                  const focusEnt =
                    nextProject.entities.find(
                      (e) => e.kind === 'character' && e.role === 'player'
                    ) ?? nextProject.entities[0];
                  setSelectedId(focusEnt?.id ?? null);
                  pushLog(meta.summary);
                  if (meta.autoPlay) {
                    setPreview3DSession(null);
                    if (!isPlaying) togglePlayMode();
                  } else if (meta.openVideo) {
                    setPreview3DSession({
                      title: meta.title,
                      titleAr: meta.titleAr,
                      summary: meta.summary,
                      nonce: Date.now(),
                    });
                  }
                }}
                onOpenVisualWorkflow={(wfId) => {
                  if (isPlaying) setIsPlaying(false);
                  setJumpVisualWf({ id: wfId, nonce: Date.now() });
                  setTab('workflows');
                }}
                onOpenCurrentVideo={() =>
                  setPreview3DSession({
                    title: project.name,
                    titleAr: project.name,
                    summary: isAr
                      ? 'معاينة الفيديو التفاعلي لمشهد 3D الحالي بكامل الشخصيات والإضاءة والفيزياء.'
                      : 'Live animated 3D result video of the active scene, physics & camera rig.',
                    nonce: Date.now(),
                  })
                }
                onClose={() => setStudio3dWorkflowOpen(false)}
              />
            )}

            {preview3DSession && (
              <WorkflowPreviewPlayer
                key={preview3DSession.nonce}
                project={project}
                language={language}
                title={preview3DSession.title}
                titleAr={preview3DSession.titleAr}
                summary={preview3DSession.summary}
                category="studio3d"
                onClose={() => setPreview3DSession(null)}
                onOpenEditor={() => setPreview3DSession(null)}
                onPlayInEditor={() => {
                  setPreview3DSession(null);
                  if (!isPlaying) togglePlayMode();
                }}
              />
            )}

            {consoleOpen && (
              <Unity3DConsoleDrawer
                logs={logs}
                onClear={() => setLogs([])}
                onClose={() => setConsoleOpen(false)}
              />
            )}
          </>
        )}

        {tab === 'workflows' && (
          <WorkflowLibraryView
            project={project}
            engine={engine}
            language={language}
            onEngineChange={setEngine}
            onCommitProject={(updater) => {
              pushUndo();
              setProject(updater);
            }}
            onNavigateTab={(t) => {
              if (isPlaying && t !== 'editor') setIsPlaying(false);
              setTab(t);
            }}
            onExportEngine={handleExport}
            onPlayInEditor={() => {
              if (!isPlaying) {
                togglePlayMode();
              } else {
                setTab('editor');
              }
            }}
            initialVisualWorkflow={jumpVisualWf}
          />
        )}

        {tab === 'spark' && (
          <UnitySparkView
            project={project}
            language={language}
            onUpdateProject={updateProject}
            onCommitProject={(updater) => {
              pushUndo();
              setProject(updater);
            }}
            onOpenEditor={() => setTab('editor')}
          />
        )}

        {tab === 'factory' && (
          <FactoryWorkflowView
            project={project}
            language={language}
            onCommitProject={(updater) => {
              pushUndo();
              setProject(updater);
            }}
            onOpenEditor={() => setTab('editor')}
          />
        )}

        {tab === 'arena' && (
          <DerbyArenaView
            language={language}
            project={project}
            onAddMaterial={handleAddMaterial}
            onUpdateProject={updateProject}
            onSendToEditor={handleSendArenaToEditor}
          />
        )}

        {tab === 'platformer2d' && <Platformer2DView language={language} project={project} />}

        {tab === 'strategy' && <StrategyStudioView language={language} />}

        {tab === 'cuphead' && (
          <CupheadStudioView
            language={language}
            onEditIn2DStudio={() => setTab('platformer2d')}
          />
        )}

        {tab === 'hollow' && (
          <HollowStudioView language={language} onNavigateTab={setTab} />
        )}

        {tab === 'streetfighter' && <StreetFighterStudioView language={language} />}

        {tab === 'dragonball25d' && (
          <DragonBall25dView language={language} studioConfig={studioConfigs.dragonball25d} />
        )}

        {tab === 'relicshift' && <RelicShiftView language={language} />}

        {tab === 'tankwar3d' && (
          <TankWar3dView language={language} studioConfig={studioConfigs.tankwar3d} />
        )}

        {tab === 'sniper3d' && (
          <SniperRuins3dView language={language} studioConfig={studioConfigs.sniper3d} />
        )}

        {tab === 'battleroyale' && (
          <BattleRoyaleView language={language} studioConfig={studioConfigs.battleroyale} />
        )}

        {tab === 'studio2d' && <Studio2dHubView language={language} />}

        {tab === 'legends' && <LegendsArcadePanel language={language} />}

        {tab === 'studio25d' && <Studio25dHubView language={language} />}

        {tab === 'studio' && (
          <ProductionStudioView
            key={studioGameId}
            language={language}
            configs={studioConfigs}
            onUpdateConfig={updateStudioConfig}
            onReplaceAllConfigs={setStudioConfigs}
            initialGameId={studioGameId}
            forgeProject={project}
            onLaunchGame={(t) => {
              if (isPlaying && t !== 'editor') setIsPlaying(false);
              setTab(t);
            }}
            onExportEngine={(eng) => {
              setEngine(eng);
              void downloadForEngine(project, eng);
              pushLog(`Exporting ${eng.toUpperCase()} project from Production Studio`);
            }}
            onOpenExportTab={() => setTab('rust')}
            onNotify={(msg) => pushLog(msg)}
          />
        )}

        {tab === 'warfront3d' && (
          <WarfrontView
            language={language}
            studioConfig={studioConfigs.warfront3d}
            onOpenStudio={() => openStudioFor('warfront3d')}
          />
        )}

        {tab === 'simulator' && (
          <GameSimulatorView
            project={project}
            engine={engine}
            language={language}
            onCommitProject={(updater) => {
              pushUndo();
              setProject(updater);
            }}
            onExportEngine={handleExport}
          />
        )}

        {tab === 'materials' && (
          <MaterialsView project={project} onUpdateProject={updateProject} />
        )}

        {tab === 'logic' && (
          <ForgeLogicView project={project} onUpdateProject={updateProject} />
        )}

        {tab === 'robotics' && (
          <RoboticsView
            project={project}
            language={language}
            onImportRobotToScene={handleImportRobotToScene}
            onAddMaterial={handleAddMaterial}
            onUpdateProject={updateProject}
            onSendOverlayToEditor={handleSendOverlayToEditor}
          />
        )}

        {tab === 'lifecycle' && (
          <LifecycleTwinView
            language={language}
            project={project}
            onAddMaterial={handleAddMaterial}
            onUpdateProject={updateProject}
            onSendOverlayToEditor={handleSendOverlayToEditor}
          />
        )}

        {tab === 'ua' && <UaCampaignsView project={project} language={language} />}

        {tab === 'ai' && (
          <UnityAiView
            project={project}
            language={language}
            onApplyAgentActions={handleApplyAgentActions}
            onAddMaterial={handleAddMaterial}
            onAddLogicRule={handleAddLogicRule}
          />
        )}

        {tab === 'rust' && (
          <ForgeRustView
            project={project}
            engine={engine}
            language={language}
            onEngineChange={setEngine}
          />
        )}

        {tab === 'help' && (
          <HelpDocsView
            project={project}
            language={language}
            onCommitProject={(updater) => {
              pushUndo();
              setProject(updater);
            }}
            onNavigateTab={(t) => {
              if (isPlaying && t !== 'editor') setIsPlaying(false);
              setTab(t);
            }}
            onPlayInEditor={() => {
              if (!isPlaying) {
                togglePlayMode();
              } else {
                setTab('editor');
              }
            }}
          />
        )}
            </Suspense>
            </AppErrorBoundary>
          </main>
        );
      })()}

      <footer className="border-t border-[#E2E5EA] bg-white">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5B6472]">
          <span>ForgeView · 3D Forge Engine for Rust/Bevy, Unity 6 & Unreal Engine 5</span>
          <div className="flex items-center gap-3">
            <span>Auto-saved locally</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLanguage((prev) => (prev === 'en' ? 'ar' : 'en'))}
              className="font-medium text-[#111827] hover:text-[#2563EB] cursor-pointer"
            >
              {language === 'en' ? 'العربية' : 'English'}
            </button>
          </div>
        </div>
      </footer>
      <UniversalJoystickOverlay
        tab={tab}
        language={language}
        visible={joystickVisible}
        gamepadInfo={gamepadInfo}
        onClose={() => setJoystickVisible(false)}
      />
      {(PRODUCTION_GAME_IDS as string[]).includes(tab) && (() => {
        const gameId = tab as ProductionGameId;
        const cfg = studioConfigs[gameId];
        const def = DEFAULT_PRODUCTION_CATALOG[gameId];
        const weatherActive = cfg.weather !== def.weather && cfg.weather !== 'clear';
        return (
          <Suspense fallback={null}>
            <LiveStudioWeatherOverlay weather={cfg.weather} active={weatherActive} />
            <LiveGameStudioDrawer
              key={gameId}
              language={language}
              config={cfg}
              defaultConfig={def}
              forgeProject={project}
              onUpdate={(updater) => updateStudioConfig(gameId, updater)}
              onOpenFullStudio={() => openStudioFor(gameId)}
              onExportEngine={(eng) => {
                setEngine(eng);
                void downloadForEngine(project, eng);
                pushLog(`Exporting ${eng.toUpperCase()} project from Live Edit Studio`);
              }}
              onNotify={(msg) => pushLog(msg)}
            />
          </Suspense>
        );
      })()}
    </div>
  );
}
