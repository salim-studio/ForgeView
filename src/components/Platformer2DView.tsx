import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileCode2,
  Film,
  Folder,
  Hand,
  Layers,
  Lock,
  Maximize2,
  Move,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Sun,
  Terminal,
  Trash2,
  Undo2,
  Unlock,
  Volume2,
  VolumeX,
  Workflow,
} from 'lucide-react';
import { makeUid } from '../data/forgePresets';
import {
  DEFAULT_SORTING_LAYERS,
  DEFAULT_UFO_COLLIDER_VERTS,
  INITIAL_PLATFORMER_2D_STATE,
  PHYSICS_MATERIALS_2D,
  PROJECT_ASSET_FOLDERS,
  PROJECT_SCRIPTS,
} from '../data/platformer2dDefaults';
import { CUPHEAD_CAMPAIGNS_CATALOG } from '../data/cupheadCatalog';
import {
  buildPlatformer2DFromCupheadLevel,
  clone2DState,
  loadSaved2DState,
  PLAY_2D_ON_OPEN_KEY,
  STORAGE_KEY_2D,
  STUDIO_2D_WORKFLOWS,
  switch2DLevel,
} from '../data/platformer2dWorkflows';
import { playBattleCheerSfx, playExplosionSfx, playLevelSfx, playWarHornSfx, startLevelMusic, stopLevelMusic } from '../utils/gameAudioEngine';
import { ForgeProject, Language } from '../types/forge';
import {
  AnimTrack,
  ClipName,
  Difficulty2D,
  EnemyStyle2D,
  HeroInspector2D,
  HeroStyle2D,
  Joint2DType,
  Node2DKind,
  Platformer2DState,
  Scene2DNode,
  Tool2D as WeaponTool2D,
} from '../types/platformer2d';
import {
  AssetPreviewBox,
  BuzzSawHazard2DSvg,
  CollectibleGemSvg,
  CrateObstacle2DSvg,
  CyanBridgePlatformSvg,
  EnemySprite2DSvg,
  ExitPortalSvg,
  HealthCrateHudIcon,
  HeroSprite2DSvg,
  LondonSkylineBackdrop,
  SpikesHazard2DSvg,
  UfoPlatformSvg,
  VictorianTowerSvg,
} from './Platformer2DArtwork';
import { UnityAnimatorPanel } from './UnityAnimatorPanel';
import { SpriteEditorPanel, SpritePackerPanel } from './Unity2DSpriteTools';
import { Workflow2DPreviewPlayer } from './Workflow2DPreviewPlayer';

const SNAPSHOTS_KEY_2D = 'forgeview-2d-platformer-snaps-v3';
const UFO_DEFAULT_X = -0.3432384;
const UFO_DEFAULT_Y = -3.317951;
const SVG_W = 720;
const SVG_H = 400;

interface Snapshot2D {
  id: string;
  label: string;
  createdAt: string;
  state: Platformer2DState;
}

function loadSnapshots(): Snapshot2D[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SNAPSHOTS_KEY_2D);
    if (raw) {
      const parsed = JSON.parse(raw) as Snapshot2D[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore corrupt snapshots
  }
  return [];
}

function sampleTrack(track: AnimTrack, time: number): number {
  const kfs = [...track.keyframes].sort((a, b) => a.time - b.time);
  if (kfs.length === 0) return 0;
  if (time <= kfs[0].time) return kfs[0].value;
  if (time >= kfs[kfs.length - 1].time) return kfs[kfs.length - 1].value;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (time >= a.time && time <= b.time) {
      const t = (time - a.time) / Math.max(0.0001, b.time - a.time);
      const s = t * t * (3 - 2 * t);
      return a.value + (b.value - a.value) * s;
    }
  }
  return kfs[0].value;
}

function playSynthSfx(kind: 'shoot' | 'boom' | 'hurt' | 'jump', enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;
    if (kind === 'shoot') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    } else if (kind === 'boom') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.28);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (kind === 'hurt') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(180, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.12);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.start(now);
      osc.stop(now + 0.14);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.13);
    }
    window.setTimeout(() => void ctx.close().catch(() => {}), 380);
  } catch {
    // Ignore audio context restrictions
  }
}

type Tool2D = 'hand' | 'move' | 'rotate' | 'scale';
type BottomTab = 'game' | 'animation' | 'animator';
type AnimViewMode = 'curves' | 'dopesheet';
type RightTab = 'inspector' | 'navigation';
type ProjectTab = 'project' | 'versioning' | 'console';
type UnityMenuKey = 'File' | 'Edit' | 'Assets' | 'GameObject' | 'Component' | 'Asset Store Tools' | 'Window' | 'Help';

interface ConsoleEntry {
  id: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  time: string;
  count: number;
}

interface Rocket {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy?: number;
  color?: string;
  damage?: number;
}

interface EnemyShot {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  r: number;
}

interface Bomb {
  id: string;
  x: number;
  y: number;
  fuse: number;
}

interface Explosion {
  id: string;
  x: number;
  y: number;
  life: number;
  maxLife: number;
  radius: number;
}

function is2DBossNode(n: Scene2DNode): boolean {
  return (n.scale.x || 1) >= 1.25 || /boss/i.test(n.name);
}

function get2DEnemyMaxHp(n: Scene2DNode, diff?: Difficulty2D): number {
  const isBoss = is2DBossNode(n);
  const mult = diff === 'nightmare' ? 1.8 : diff === 'hard' ? 1.35 : diff === 'easy' ? 0.7 : 1.0;
  return Math.max(1, Math.round((isBoss ? 10 : 2) * mult));
}

/** Compact Bean Man sprite for Game view / left cyan bridge */
function BeanManMiniSvg({
  color = '#C79B74',
  rot = 0,
  hurt = false,
}: {
  color?: string;
  rot?: number;
  hurt?: boolean;
}) {
  return (
    <g transform={`rotate(${rot})`} opacity={hurt ? 0.6 : 1}>
      {/* Bazooka */}
      <rect x="-10" y="-6" width="38" height="11" rx="4" fill="#2A2320" stroke="#111" strokeWidth="1.8" />
      <ellipse cx="26" cy="-0.5" rx="4.5" ry="7" fill="#DC2626" stroke="#111" strokeWidth="1.6" />
      {/* Feet */}
      <ellipse cx="-6" cy="18" rx="6.5" ry="4" fill="#18181B" />
      <ellipse cx="7" cy="18" rx="6.5" ry="4" fill="#18181B" />
      {/* Body */}
      <path
        d="M -10 -12 C -14 -2, -14 10, -8 17 C -2 21, 7 21, 11 16 C 15 8, 13 -6, 9 -13 C 4 -19, -6 -19, -10 -12 Z"
        fill={color}
        stroke={hurt ? '#EF4444' : '#4A2F1B'}
        strokeWidth="2"
      />
      {/* Hat */}
      <ellipse cx="-3" cy="-16" rx="7" ry="2.2" fill="#18181B" />
      <path d="M -6 -16 Q -6 -24 -2 -24 Q 2 -24 2 -16 Z" fill="#27272A" />
      {/* Monocle eye + mustache */}
      <circle cx="-1" cy="-6" r="4" fill="#FFFFFF" stroke="#111" strokeWidth="1.2" />
      <circle cx="-0.5" cy="-6" r="1.4" fill="#111" />
      <circle cx="6" cy="-6.5" r="2" fill="#111" />
      <path d="M 1 0 C -4 -2, -8 3, -12 -1 C -7 3, -3 2, 1 0 C 5 2, 9 3, 13 -1 C 9 3, 5 -2, 1 0 Z" fill="#171412" />
    </g>
  );
}

export function Platformer2DView({
  language,
  project,
}: {
  language: Language;
  project: ForgeProject;
}) {
  const isAr = language === 'ar';
  const [state, setState] = useState<Platformer2DState>(loadSaved2DState);
  const [workflowDrawerOpen, setWorkflowDrawerOpen] = useState<boolean>(false);
  const [videoPreviewMeta, setVideoPreviewMeta] = useState<{
    title: string;
    titleAr: string;
    summary: string;
    nonce: number;
  } | null>(null);
  const [snapshots, setSnapshots] = useState<Snapshot2D[]>(loadSnapshots);
  const [selectedId, setSelectedId] = useState<string>('hero');
  const [selectedScriptId, setSelectedScriptId] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool2D>('move');
  const [pivotMode, setPivotMode] = useState<'Center' | 'Pivot'>('Center');
  const [spaceMode, setSpaceMode] = useState<'Global' | 'Local'>('Global');
  const [topTab, setTopTab] = useState<'scene' | 'animator' | 'spriteEditor' | 'spritePacker'>('animator');
  const [bottomTab, setBottomTab] = useState<BottomTab>('game');
  const [rightTab, setRightTab] = useState<RightTab>('inspector');
  const [projectTab, setProjectTab] = useState<ProjectTab>('project');
  const [animMode, setAnimMode] = useState<AnimViewMode>('curves');
  const [clipName, setClipName] = useState<ClipName>('Run');
  const [animTime, setAnimTime] = useState<number>(0.2);
  const [animSpeedParam, setAnimSpeedParam] = useState<number>(0.9);
  const [animPlaying, setAnimPlaying] = useState<boolean>(true);
  const [isGamePlaying, setIsGamePlaying] = useState<boolean>(false);
  const [gamePaused, setGamePaused] = useState<boolean>(false);
  const [is2DMode, setIs2DMode] = useState<boolean>(true);
  const [showSceneGrid, setShowSceneGrid] = useState<boolean>(true);
  const [snap2D, setSnap2D] = useState<boolean>(false);
  const [sceneZoom, setSceneZoom] = useState<number>(1);
  const [editColliderMode, setEditColliderMode] = useState<boolean>(false);
  const [sortingLayers, setSortingLayers] = useState<string[]>(DEFAULT_SORTING_LAYERS);
  const [newSortingLayerName, setNewSortingLayerName] = useState<string>('');
  const [gameAspect, setGameAspect] = useState<'Free Aspect' | '16:9' | '4:3'>('Free Aspect');
  const [gameGizmos, setGameGizmos] = useState<boolean>(false);
  const [showGizmos, setShowGizmos] = useState<boolean>(true);
  const [hierarchySearch, setHierarchySearch] = useState<string>('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(['hero'])
  );
  const [selectedFolder, setSelectedFolder] = useState<string>('scripts');
  const [selectedTrackId, setSelectedTrackId] = useState<string>('tr-hero-rot');
  const [createMenuOpen, setCreateMenuOpen] = useState<boolean>(false);
  const [addComponentOpen, setAddComponentOpen] = useState<boolean>(false);
  const [addCurveOpen, setAddCurveOpen] = useState<boolean>(false);
  const [newCurveProp, setNewCurveProp] = useState<'Position' | 'Rotation' | 'Scale'>('Position');
  const [newCurveAxis, setNewCurveAxis] = useState<'x' | 'y' | 'z'>('y');
  const [snapLabel, setSnapLabel] = useState<string>('');

  // Navigation / Patrol settings
  const [patrolRange, setPatrolRange] = useState<number>(72);
  const [enemySpeed, setEnemySpeed] = useState<number>(1.5);
  const [respawnEnemies, setRespawnEnemies] = useState<boolean>(true);

  const [statusMsg, setStatusMsg] = useState<string>(
    isAr
      ? 'Level.unity · شجرة Animator متصلة بالبطل · Score: 100 · اضغط Play أو بدّل إلى #Scene'
      : 'Level.unity · Animator connected · hero selected · Switch to #Scene or press Play'
  );

  // Full Unity editor state (Menus, Console, Undo/Redo, Layers, Layout, Stats, Lock, Wireframe, Mute, Record)
  const [openMenu, setOpenMenu] = useState<UnityMenuKey | null>(null);
  const [layersMenuOpen, setLayersMenuOpen] = useState(false);
  const [hiddenLayers, setHiddenLayers] = useState<Set<string>>(() => new Set());
  const [layoutMode, setLayoutMode] = useState<'tall' | 'wide'>('tall');
  const [inspectorLocked, setInspectorLocked] = useState(false);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [muteAudio, setMuteAudio] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [maximizeOnPlay, setMaximizeOnPlay] = useState(false);
  const [animRecording, setAnimRecording] = useState(false);
  const [fpsEstimate, setFpsEstimate] = useState(60);
  const [selectedKf, setSelectedKf] = useState<{ trackId: string; kfIdx: number } | null>(null);
  const [logs, setLogs] = useState<ConsoleEntry[]>(() => [
    {
      id: makeUid('log'),
      level: 'info',
      message: 'Level.unity loaded · 2DPlatformer-demo initialized',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      count: 1,
    },
  ]);
  const [logFilter, setLogFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');
  const [logCollapse, setLogCollapse] = useState(false);
  const [historyMeta, setHistoryMeta] = useState({ undo: 0, redo: 0 });
  const undoStackRef = useRef<Platformer2DState[]>([]);
  const redoStackRef = useRef<Platformer2DState[]>([]);
  const muteAudioRef = useRef(muteAudio);
  const gamePausedRef = useRef(gamePaused);
  const stepGameFrameRef = useRef(false);
  const frameCounterRef = useRef({ frames: 0, since: performance.now() });

  // Live Playable 2D Platformer state (matches Level.unity screenshot: Score: 100, hero facing left w/ HP bar)
  const [gameScore, setGameScore] = useState(100);
  const [enemiesHit, setEnemiesHit] = useState(0);
  const [gameHp, setGameHp] = useState(100);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [heroGamePos, setHeroGamePos] = useState({ x: -206, y: -32, facing: -1 });
  const [rockets, setRockets] = useState<Rocket[]>([]);
  const [bombs, setBombs] = useState<Bomb[]>([]);
  const [explosions, setExplosions] = useState<Explosion[]>([]);
  const [enemyOffset, setEnemyOffset] = useState(0);
  const [defeatedEnemies, setDefeatedEnemies] = useState<Record<string, number>>({});
  const [collectedGems, setCollectedGems] = useState<Record<string, boolean>>({});
  const [destroyedCrates, setDestroyedCrates] = useState<Record<string, boolean>>({});
  const [portalReached, setPortalReached] = useState(false);
  const [gameCamX, setGameCamX] = useState(0);
  const [scenePan, setScenePan] = useState({ x: 0, y: 0 });
  const [cupImportStage, setCupImportStage] = useState<number>(() => state.cupheadSourceLevel ?? 1);
  const [enemyShots, setEnemyShots] = useState<EnemyShot[]>([]);
  const [enemyHpUi, setEnemyHpUi] = useState<Record<string, { hp: number; maxHp: number }>>({});
  const [shieldCooldownUi, setShieldCooldownUi] = useState<number>(0);

  const keysRef = useRef<Set<string>>(new Set());
  const heroVelRef = useRef({ vx: 0, vy: 0, grounded: true });
  const heroGamePosRef = useRef({ x: -206, y: -32, facing: -1 });
  const gameCamXRef = useRef(0);
  const enemyOffsetRef = useRef(0);
  const defeatedRef = useRef<Record<string, number>>({});
  const collectedRef = useRef<Record<string, boolean>>({});
  const destroyedCratesRef = useRef<Record<string, boolean>>({});
  const portalReachedRef = useRef(false);
  const lastHurtAtRef = useRef(0);
  const enemyHpRef = useRef<Record<string, { hp: number; maxHp: number }>>({});
  const enemyShotsRef = useRef<EnemyShot[]>([]);
  const enemyAttackTimerRef = useRef<Record<string, number>>({});
  const shieldCooldownRef = useRef<number>(0);
  const stateRef = useRef(state);
  const patrolRef = useRef({ patrolRange, enemySpeed, respawnEnemies });
  const svgSceneRef = useRef<SVGSVGElement>(null);
  const svgCurvesRef = useRef<SVGSVGElement>(null);

  const addLog = useCallback((message: string, level: 'info' | 'warn' | 'error' = 'info') => {
    setStatusMsg(message);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setLogs((prev) => {
      if (prev.length > 0 && prev[0].message === message && prev[0].level === level) {
        return [{ ...prev[0], count: prev[0].count + 1, time }, ...prev.slice(1)];
      }
      return [{ id: makeUid('log'), level, message, time, count: 1 }, ...prev].slice(0, 120);
    });
  }, []);

  const pushUndo = useCallback((snapshot?: Platformer2DState) => {
    undoStackRef.current = [...undoStackRef.current.slice(-29), clone2DState(snapshot ?? stateRef.current)];
    redoStackRef.current = [];
    setHistoryMeta({ undo: undoStackRef.current.length, redo: 0 });
  }, []);

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length === 0) return;
    const prev = undoStackRef.current.pop()!;
    redoStackRef.current.push(clone2DState(stateRef.current));
    setState(prev);
    setHistoryMeta({ undo: undoStackRef.current.length, redo: redoStackRef.current.length });
    addLog('Undo last change');
  }, [addLog]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    const next = redoStackRef.current.pop()!;
    undoStackRef.current.push(clone2DState(stateRef.current));
    setState(next);
    setHistoryMeta({ undo: undoStackRef.current.length, redo: redoStackRef.current.length });
    addLog('Redo change');
  }, [addLog]);

  useEffect(() => { muteAudioRef.current = muteAudio; }, [muteAudio]);
  useEffect(() => { gamePausedRef.current = gamePaused; }, [gamePaused]);

  const dragNodeRef = useRef<{
    id: string;
    kind: Node2DKind;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origRot: number;
    origScaleX: number;
    origScaleY: number;
    rectW: number;
    rectH: number;
  } | null>(null);
  const dragColliderVertRef = useRef<{
    nodeId: string;
    vertIdx: number;
    startX: number;
    startY: number;
    origVx: number;
    origVy: number;
    rectW: number;
    rectH: number;
  } | null>(null);
  const panRef = useRef<{ startX: number; startY: number; origX: number; origY: number; rectW: number; rectH: number } | null>(null);
  const dragKfRef = useRef<{
    trackId: string;
    kfIdx: number;
    svgRect: DOMRect;
    mode: 'curves' | 'dopesheet';
  } | null>(null);

  useEffect(() => { stateRef.current = state; }, [state]);
  useEffect(() => { patrolRef.current = { patrolRange, enemySpeed, respawnEnemies }; }, [patrolRange, enemySpeed, respawnEnemies]);
  useEffect(() => { heroGamePosRef.current = heroGamePos; }, [heroGamePos]);
  useEffect(() => { defeatedRef.current = defeatedEnemies; }, [defeatedEnemies]);

  useEffect(() => {
    try { window.localStorage.setItem(STORAGE_KEY_2D, JSON.stringify(state)); } catch { /* ignore */ }
  }, [state]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const flag = window.localStorage.getItem(PLAY_2D_ON_OPEN_KEY);
      if (flag === '1') {
        window.localStorage.removeItem(PLAY_2D_ON_OPEN_KEY);
        setTopTab('scene');
        setBottomTab('game');
        setAnimPlaying(true);
        setIsGamePlaying(true);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  useEffect(() => {
    try { window.localStorage.setItem(SNAPSHOTS_KEY_2D, JSON.stringify(snapshots)); } catch { /* ignore */ }
  }, [snapshots]);

  // Procedural level music synced to active 2D level when Play Mode is running
  useEffect(() => {
    if (isGamePlaying && !gamePaused && state.hero.audioEnabled && !muteAudio) {
      startLevelMusic(state.activeLevelMeta?.music, true);
    } else {
      stopLevelMusic();
    }
    return () => stopLevelMusic();
  }, [isGamePlaying, gamePaused, muteAudio, state.hero.audioEnabled, state.activeLevelId, state.activeLevelMeta]);

  const resetCombatTracking = useCallback(() => {
    enemyHpRef.current = {};
    setEnemyHpUi({});
    enemyShotsRef.current = [];
    setEnemyShots([]);
    enemyAttackTimerRef.current = {};
    shieldCooldownRef.current = 0;
    setShieldCooldownUi(0);
  }, []);

  const switch2DLevelLive = useCallback(
    (levelId: string) => {
      const cur = stateRef.current;
      const next = switch2DLevel(cur, levelId);
      setState(next);
      setCollectedGems({});
      collectedRef.current = {};
      setDestroyedCrates({});
      destroyedCratesRef.current = {};
      setDefeatedEnemies({});
      defeatedRef.current = {};
      setPortalReached(false);
      portalReachedRef.current = false;
      resetCombatTracking();
      setExplosions([]);
      setRockets([]);
      setBombs([]);
      const startPos = { x: -206, y: next.gameMode === 'space_shooter' ? 0 : -32, facing: 1 };
      setHeroGamePos(startPos);
      heroGamePosRef.current = startPos;
      setGameCamX(0);
      gameCamXRef.current = 0;
      heroVelRef.current = { vx: 0, vy: 0, grounded: true };
      setGameHp(next.hero.health);
      const lvl = next.levels?.find((l) => l.id === levelId);
      addLog(`Loaded ${lvl?.name ?? levelId} · Weapon: ${next.activeLevelMeta?.weapon.name ?? 'Standard'}`);
    },
    [addLog, resetCombatTracking]
  );

  const switch2DLevelRef = useRef(switch2DLevelLive);
  switch2DLevelRef.current = switch2DLevelLive;

  const spawnExplosion = useCallback((x: number, y: number, radius = 42) => {
    setExplosions((prev) => [...prev, { id: makeUid('exp'), x, y, life: 0.42, maxLife: 0.42, radius }]);
  }, []);

  const getLiveEnemyPos = useCallback((en: Scene2DNode, idx: number, offset: number) => {
    const { patrolRange: pr } = patrolRef.current;
    const baseX = en.position.x ?? 180;
    const baseY = Math.max(-110, Math.min(82, en.position.y ?? -50));
    return {
      x: baseX + Math.sin(offset + idx * 1.4) * pr,
      y: baseY + Math.cos(offset * 1.4 + idx) * 16,
    };
  }, []);

  // Animation & Live Game Simulation loop
  useEffect(() => {
    if (!animPlaying && !isGamePlaying) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const curState = stateRef.current;
      const sampleRateScale = Math.max(0.2, Math.min(2, curState.samples / 60));

      frameCounterRef.current.frames += 1;
      if (now - frameCounterRef.current.since >= 500) {
        setFpsEstimate(Math.round((frameCounterRef.current.frames * 1000) / Math.max(1, now - frameCounterRef.current.since)));
        frameCounterRef.current = { frames: 0, since: now };
      }

      const shouldStepGame = isGamePlaying && (!gamePausedRef.current || stepGameFrameRef.current);
      if (stepGameFrameRef.current) {
        stepGameFrameRef.current = false;
      }

      if (animPlaying || shouldStepGame) {
        setAnimTime((prev) => (prev + dt * 0.9 * sampleRateScale) % 0.4);
      }

      if (shouldStepGame) {
        const curDiff: Difficulty2D = curState.difficulty ?? 'normal';
        const diffSpeedMult =
          curDiff === 'nightmare' ? 1.62 : curDiff === 'hard' ? 1.28 : curDiff === 'easy' ? 0.78 : 1.0;
        const activeTool: WeaponTool2D = curState.activeTool ?? 'bazooka';

        if (shieldCooldownRef.current > 0) {
          shieldCooldownRef.current = Math.max(0, shieldCooldownRef.current - dt);
          setShieldCooldownUi(Math.ceil(shieldCooldownRef.current));
        }

        const nextOffset = enemyOffsetRef.current + dt * patrolRef.current.enemySpeed * diffSpeedMult;
        enemyOffsetRef.current = nextOffset;
        setEnemyOffset(nextOffset);

        if (patrolRef.current.respawnEnemies) {
          setDefeatedEnemies((prev) => {
            let changed = false;
            const next: Record<string, number> = {};
            for (const [k, rem] of Object.entries(prev)) {
              if (rem - dt > 0) next[k] = rem - dt;
              else changed = true;
            }
            return changed || Object.keys(next).length !== Object.keys(prev).length ? next : prev;
          });
        }

        const ks = keysRef.current;
        const moveInput =
          (ks.has('KeyD') || ks.has('ArrowRight') ? 1 : 0) -
          (ks.has('KeyA') || ks.has('ArrowLeft') ? 1 : 0);
        const toolSpeedMult = activeTool === 'jetpack_boots' ? 1.22 : 1.0;
        const toolJumpMult = activeTool === 'jetpack_boots' ? 1.15 : 1.0;
        const maxSpeedPx = Math.max(80, curState.hero.maxSpeed * 30 * toolSpeedMult);
        const accel = Math.max(220, curState.hero.moveForce * 2.2 * toolSpeedMult) / Math.max(0.2, curState.hero.mass);
        const drag = Math.max(0, curState.hero.linearDrag);

        const surfaceBoxes: { x: number; hw: number; topY: number; friction: number; bounciness: number }[] = [];
        for (const n of curState.nodes) {
          if (!n.visible || n.polygonCollider === false) continue;
          const physMat =
            PHYSICS_MATERIALS_2D.find((pm) => pm.id === n.physicsMaterial || pm.name === n.physicsMaterial) ??
            PHYSICS_MATERIALS_2D[0];
          if (n.kind === 'bridge') {
            surfaceBoxes.push({ x: n.position.x, hw: 105 * (n.scale.x || 1), topY: n.position.y - 6, friction: physMat.friction, bounciness: physMat.bounciness });
          } else if (n.kind === 'platform' && n.id !== 'kill-trigger') {
            surfaceBoxes.push({ x: n.position.x, hw: 130 * (n.scale.x || 1), topY: n.position.y - 6, friction: physMat.friction, bounciness: physMat.bounciness });
          } else if (n.kind === 'ufo_platform') {
            const ufoScreenX = (n.position.x - UFO_DEFAULT_X) * 40;
            const ufoScreenY = 76 - (n.position.y - UFO_DEFAULT_Y) * 40;
            surfaceBoxes.push({ x: ufoScreenX, hw: 170 * (n.scale.x || 1), topY: ufoScreenY - 40 * (n.scale.y || 1), friction: physMat.friction, bounciness: physMat.bounciness });
          }
        }

        const isZeroG = curState.gameMode === 'space_shooter' || curState.hero.gravityScale <= 0.05;
        const isUnderwater = curState.gameMode === 'underwater_swim';
        let groundFriction = 0.4;
        if (moveInput !== 0) {
          heroVelRef.current.vx = Math.max(-maxSpeedPx, Math.min(maxSpeedPx, heroVelRef.current.vx + moveInput * accel * dt));
        } else {
          const damping = Math.max(0.4, groundFriction * 15);
          heroVelRef.current.vx *= Math.max(0, 1 - (damping + drag * 8) * dt);
          if (Math.abs(heroVelRef.current.vx) < 2) heroVelRef.current.vx = 0;
        }

        if (isZeroG || isUnderwater) {
          const vertInput =
            (ks.has('KeyS') || ks.has('ArrowDown') ? 1 : 0) -
            (ks.has('KeyW') || ks.has('ArrowUp') || (isUnderwater && ks.has('Space')) ? 1 : 0);
          if (vertInput !== 0) {
            heroVelRef.current.vy = Math.max(-maxSpeedPx, Math.min(maxSpeedPx, heroVelRef.current.vy + vertInput * accel * dt));
          } else if (isUnderwater) {
            heroVelRef.current.vy = heroVelRef.current.vy * Math.max(0, 1 - 4.5 * dt) + 36 * dt;
          } else {
            heroVelRef.current.vy *= Math.max(0, 1 - 6 * dt);
          }
        } else {
          if ((ks.has('Space') || ks.has('ArrowUp') || ks.has('KeyW')) && heroVelRef.current.grounded) {
            heroVelRef.current.vy = -Math.min(620, Math.max(320, curState.hero.jumpForce * 0.44 * toolJumpMult));
            heroVelRef.current.grounded = false;
            setClipName('Jump');
            playSynthSfx('jump', curState.hero.audioEnabled && !muteAudioRef.current);
          }

          if (!curState.hero.isKinematic) {
            heroVelRef.current.vy += 980 * Math.max(0.1, curState.hero.gravityScale) * dt;
          }
        }

        const prevHero = heroGamePosRef.current;
        const maxCourseX = curState.nodes.reduce(
          (m, n) =>
            n.visible && (n.kind === 'portal' || n.kind === 'platform' || n.kind === 'bridge' || n.kind === 'enemy')
              ? Math.max(m, n.position.x)
              : m,
          310
        );
        const worldMaxX = Math.max(310, maxCourseX + 90);
        const nx = Math.max(-310, Math.min(worldMaxX, prevHero.x + heroVelRef.current.vx * dt));
        let ny = isZeroG
          ? Math.max(-155, Math.min(130, prevHero.y + heroVelRef.current.vy * dt))
          : prevHero.y + heroVelRef.current.vy * dt;
        let grounded = isZeroG;
        const footOffset = 22;

        if (!isZeroG) {
          for (const s of surfaceBoxes) {
            if (
              nx >= s.x - s.hw &&
              nx <= s.x + s.hw &&
              heroVelRef.current.vy >= 0 &&
              prevHero.y + footOffset <= s.topY + 24 &&
              ny + footOffset >= s.topY
            ) {
              ny = s.topY - footOffset;
              groundFriction = s.friction;
              if (s.bounciness > 0.1 && heroVelRef.current.vy > 110) {
                heroVelRef.current.vy = -heroVelRef.current.vy * s.bounciness;
                grounded = false;
                playSynthSfx('jump', curState.hero.audioEnabled && !muteAudioRef.current);
              } else {
                heroVelRef.current.vy = 0;
                grounded = true;
              }
              break;
            }
          }
          if (ny >= 122) {
            ny = 122;
            heroVelRef.current.vy = 0;
            grounded = true;
          }
        }
        heroVelRef.current.grounded = grounded;
        const nextHero = { x: nx, y: ny, facing: moveInput !== 0 ? moveInput : prevHero.facing };
        heroGamePosRef.current = nextHero;
        setHeroGamePos(nextHero);

        const applyHeroHurt = (knockX: number, dmgScale = 1) => {
          lastHurtAtRef.current = now;
          if (activeTool === 'shield_dome' && shieldCooldownRef.current <= 0) {
            shieldCooldownRef.current = 10;
            setShieldCooldownUi(10);
            spawnExplosion(nextHero.x, nextHero.y, 46);
            playLevelSfx('collect', curState.hero.audioEnabled && !muteAudioRef.current);
            addLog('Shield Dome absorbed hit! Recharging (10s)');
            return;
          }
          const dmg = Math.max(0, Math.round(curState.hero.damageAmount * dmgScale));
          heroVelRef.current.vx = knockX;
          heroVelRef.current.vy = -210;
          heroVelRef.current.grounded = false;
          setHurtFlash(true);
          window.setTimeout(() => setHurtFlash(false), 180);
          playSynthSfx('hurt', curState.hero.audioEnabled && !muteAudioRef.current);
          setGameHp((hp) => {
            const nextHp = Math.max(0, hp - dmg);
            return nextHp === 0 ? curState.hero.health : nextHp;
          });
        };

        // Smooth Side-Scrolling Camera Follow during Play Mode
        const targetCamX = worldMaxX > 360 ? Math.max(0, Math.min(worldMaxX - 310, nextHero.x + 85)) : 0;
        const nextCamX = gameCamXRef.current + (targetCamX - gameCamXRef.current) * Math.min(1, dt * 8);
        gameCamXRef.current = nextCamX;
        setGameCamX(nextCamX);

        // Collectibles, Hazards & Exit Portal interaction
        for (const n of curState.nodes) {
          if (!n.visible) continue;
          if (n.kind === 'collectible' && !collectedRef.current[n.id]) {
            if (Math.hypot(nextHero.x - n.position.x, nextHero.y - n.position.y) < 34) {
              collectedRef.current[n.id] = true;
              setCollectedGems((prev) => ({ ...prev, [n.id]: true }));
              setGameScore((s) => s + 50);
              spawnExplosion(n.position.x, n.position.y, 24);
              playSynthSfx('jump', curState.hero.audioEnabled && !muteAudioRef.current);
              addLog(`Collected ${n.name}! +50`);
            }
          } else if (n.kind === 'portal' && !portalReachedRef.current) {
            if (Math.hypot(nextHero.x - n.position.x, nextHero.y - n.position.y) < 42) {
              portalReachedRef.current = true;
              setPortalReached(true);
              setGameScore((s) => s + 500);
              spawnExplosion(n.position.x, n.position.y, 72);
              playBattleCheerSfx(curState.hero.audioEnabled && !muteAudioRef.current);
              playLevelSfx('levelup', curState.hero.audioEnabled && !muteAudioRef.current);
              const lvls = curState.levels ?? [];
              const curIdx = lvls.findIndex((l) => l.id === curState.activeLevelId);
              const nextLvl = curIdx >= 0 && curIdx + 1 < lvls.length ? lvls[curIdx + 1] : null;
              if (nextLvl) {
                setStatusMsg(`Stage Clear! Advancing to ${nextLvl.name}... (+500 Bonus)`);
                addLog(`Stage Clear! Advancing to ${nextLvl.name} (+500)`);
                window.setTimeout(() => {
                  switch2DLevelRef.current(nextLvl.id);
                }, 650);
              } else {
                setStatusMsg(`Victory! Final Stage Clear — Reached ${n.name} (+500 Bonus)`);
                addLog(`Final Stage Clear! Reached ${n.name} (+500)`);
              }
            }
          } else if ((n.kind === 'spikes' || n.kind === 'saw') && now - lastHurtAtRef.current > curState.hero.repeatDamagePeriod * 1000) {
            if (Math.hypot(nextHero.x - n.position.x, nextHero.y + 12 - n.position.y) < 28) {
              applyHeroHurt((nextHero.x <= n.position.x ? -1 : 1) * 260, 1);
            }
          }
        }

        if (grounded && moveInput !== 0 && clipName !== 'Shoot') setClipName('Run');
        else if (grounded && moveInput === 0 && clipName === 'Jump') setClipName('Idle');

        const liveEnemies = curState.nodes
          .filter((n) => n.kind === 'enemy' && n.visible && !defeatedRef.current[n.id])
          .map((en, idx) => ({ node: en, pos: getLiveEnemyPos(en, idx, nextOffset) }));
        const liveCrates = curState.nodes.filter(
          (n) => n.kind === 'crate' && n.visible && !destroyedCratesRef.current[n.id]
        );

        // Enemies & End-of-Level Boss fire counter-projectiles when nearby
        let spawnedAnyEnemyShot = false;
        const bossCanShoot = curDiff === 'nightmare' ? 1.05 : curDiff === 'hard' ? 1.35 : 1.75;
        for (const le of liveEnemies) {
          const dx = nextHero.x - le.pos.x;
          const dy = nextHero.y - le.pos.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 440) continue;
          const isBoss = is2DBossNode(le.node);
          const isTough =
            isBoss ||
            curState.enemyStyle === 'obsidian_knight' ||
            curState.enemyStyle === 'inferno_wyrm' ||
            curState.enemyStyle === 'void_titan' ||
            curDiff === 'hard' ||
            curDiff === 'nightmare';
          if (!isTough) continue;

          const rem = (enemyAttackTimerRef.current[le.node.id] ?? (isBoss ? 0.9 : 1.8)) - dt;
          if (rem <= 0) {
            enemyAttackTimerRef.current[le.node.id] = isBoss ? bossCanShoot : 2.55;
            const baseAng = Math.atan2(dy, dx);
            const angles = isBoss
              ? curDiff === 'hard' || curDiff === 'nightmare'
                ? [-0.26, 0, 0.26]
                : [-0.16, 0.16]
              : [0];
            const shotSpd = isBoss ? 250 * diffSpeedMult : 210 * diffSpeedMult;
            for (const angOff of angles) {
              const ang = baseAng + angOff;
              enemyShotsRef.current.push({
                id: makeUid('es'),
                x: le.pos.x,
                y: le.pos.y,
                vx: Math.cos(ang) * shotSpd,
                vy: Math.sin(ang) * shotSpd,
                color: isBoss ? '#F43F5E' : '#A855F7',
                r: isBoss ? 7.5 : 5.5,
              });
            }
            spawnedAnyEnemyShot = true;
          } else {
            enemyAttackTimerRef.current[le.node.id] = rem;
          }
        }

        if (enemyShotsRef.current.length > 0 || spawnedAnyEnemyShot) {
          const nextShots: EnemyShot[] = [];
          for (const s of enemyShotsRef.current) {
            const sx = s.x + s.vx * dt;
            const sy = s.y + s.vy * dt;
            if (Math.hypot(sx - nextHero.x, sy - nextHero.y) < s.r + 16) {
              if (now - lastHurtAtRef.current > curState.hero.repeatDamagePeriod * 1000) {
                applyHeroHurt((nextHero.x <= sx ? -1 : 1) * 200, 0.85);
              }
              continue;
            }
            if (Math.abs(sx - nextCamX) < 420 && Math.abs(sy) < 220) {
              nextShots.push({ ...s, x: sx, y: sy });
            }
          }
          enemyShotsRef.current = nextShots;
          setEnemyShots(nextShots);
        }

        setRockets((prev) => {
          const surviving: Rocket[] = [];
          const hitIds: string[] = [];
          let hpDirty = false;
          for (const r of prev) {
            const rx = r.x + r.vx * dt;
            const ry = r.y + (r.vy ?? 0) * dt;
            let hit = false;
            for (const cr of liveCrates) {
              if (Math.hypot(rx - cr.position.x, ry - (cr.position.y - 16)) < 26) {
                hit = true;
                destroyedCratesRef.current[cr.id] = true;
                setDestroyedCrates((d) => ({ ...d, [cr.id]: true }));
                spawnExplosion(cr.position.x, cr.position.y - 16, 68);
                playExplosionSfx(curState.hero.audioEnabled && !muteAudioRef.current, 'small');
                setGameScore((s) => s + 75);
                addLog(`Blasted ${cr.name}! +75`);
                break;
              }
            }
            if (!hit) {
              for (const le of liveEnemies) {
                if (hitIds.includes(le.node.id)) continue;
                const isBoss = is2DBossNode(le.node);
                const hitRadius = isBoss ? 54 : 38;
                if (Math.hypot(rx - le.pos.x, ry - le.pos.y) < hitRadius) {
                  hit = true;
                  hitIds.push(le.node.id);
                  const maxHp = enemyHpRef.current[le.node.id]?.maxHp ?? get2DEnemyMaxHp(le.node, curDiff);
                  const prevHp = enemyHpRef.current[le.node.id]?.hp ?? maxHp;
                  const remHp = Math.max(0, prevHp - (r.damage ?? 1));
                  enemyHpRef.current[le.node.id] = { hp: remHp, maxHp };
                  hpDirty = true;

                  if (remHp <= 0) {
                    spawnExplosion(le.pos.x, le.pos.y, isBoss ? 86 : 48);
                    playExplosionSfx(curState.hero.audioEnabled && !muteAudioRef.current, isBoss ? 'big' : 'small');
                    const pts = isBoss ? 500 : 120;
                    setGameScore((s) => s + pts);
                    setEnemiesHit((c) => c + 1);
                    setDefeatedEnemies((d) => ({ ...d, [le.node.id]: isBoss ? 9999 : 4.5 }));
                    addLog(isBoss ? `DEFEATED FINAL BOSS ${le.node.name}! +${pts}` : `Defeated ${le.node.name}! +${pts}`);
                  } else {
                    spawnExplosion(rx, ry, isBoss ? 34 : 24);
                    playExplosionSfx(curState.hero.audioEnabled && !muteAudioRef.current, 'small');
                    setGameScore((s) => s + 40);
                    addLog(`Hit ${le.node.name} (${remHp}/${maxHp} HP)`);
                  }
                  break;
                }
              }
            }
            if (!hit && Math.abs(rx - nextCamX) < 420 && Math.abs(ry) < 220) surviving.push({ ...r, x: rx, y: ry });
          }
          if (hpDirty) setEnemyHpUi({ ...enemyHpRef.current });
          return surviving;
        });

        setBombs((prev) => {
          const surviving: Bomb[] = [];
          for (const b of prev) {
            const nextFuse = b.fuse - dt;
            if (nextFuse <= 0) {
              spawnExplosion(b.x, b.y, 82);
              playExplosionSfx(curState.hero.audioEnabled && !muteAudioRef.current, 'big');
              let blasted = 0;
              const patch: Record<string, number> = {};
              for (const le of liveEnemies) {
                if (Math.hypot(b.x - le.pos.x, b.y - le.pos.y) < 120) {
                  const isBoss = is2DBossNode(le.node);
                  const maxHp = enemyHpRef.current[le.node.id]?.maxHp ?? get2DEnemyMaxHp(le.node, curDiff);
                  const prevHp = enemyHpRef.current[le.node.id]?.hp ?? maxHp;
                  const remHp = Math.max(0, prevHp - 4);
                  enemyHpRef.current[le.node.id] = { hp: remHp, maxHp };
                  if (remHp <= 0) {
                    patch[le.node.id] = isBoss ? 9999 : 4.5;
                    blasted += 1;
                  }
                }
              }
              setEnemyHpUi({ ...enemyHpRef.current });
              if (blasted > 0) {
                setDefeatedEnemies((d) => ({ ...d, ...patch }));
                setEnemiesHit((c) => c + blasted);
                setGameScore((s) => s + blasted * 150);
                addLog(`Bomb blast defeated ${blasted} enemy unit(s)!`);
              }
            } else {
              surviving.push({ ...b, fuse: nextFuse });
            }
          }
          return surviving;
        });

        if (now - lastHurtAtRef.current > curState.hero.repeatDamagePeriod * 1000) {
          for (const le of liveEnemies) {
            const touchRadius = is2DBossNode(le.node) ? 54 : 40;
            if (Math.hypot(nextHero.x - le.pos.x, nextHero.y - le.pos.y) < touchRadius) {
              applyHeroHurt(
                (nextHero.x <= le.pos.x ? -1 : 1) * Math.min(340, curState.hero.hurtForce * 2.2),
                1
              );
              break;
            }
          }
        }

        setExplosions((prev) => prev.map((ex) => ({ ...ex, life: ex.life - dt })).filter((ex) => ex.life > 0));
      }

      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animPlaying, isGamePlaying, clipName, getLiveEnemyPos, spawnExplosion, addLog]);

  const fireRocket = useCallback(() => {
    const pos = heroGamePosRef.current;
    const toolMode: WeaponTool2D = stateRef.current.activeTool ?? 'bazooka';
    const weapon = stateRef.current.activeLevelMeta?.weapon;

    let vys = [0];
    let spd = 450;
    let color = '#EF4444';
    let dmg = 2;

    if (toolMode === 'triple_spread') {
      vys = [-110, 0, 110];
      spd = 490;
      color = '#FACC15';
      dmg = 1;
    } else if (toolMode === 'rapid_blaster') {
      vys = [-24, 24];
      spd = 620;
      color = '#38BDF8';
      dmg = 1;
    } else if (toolMode === 'plasma_hammer') {
      vys = [0];
      spd = 390;
      color = '#A855F7';
      dmg = 3;
    } else if (toolMode === 'shield_dome' || toolMode === 'jetpack_boots') {
      vys = [0];
      spd = 470;
      color = '#06B6D4';
      dmg = 1;
    } else if (weapon) {
      const count = weapon.projectileCount;
      vys = count === 3 ? [-88, 0, 88] : count === 2 ? [-56, 56] : [0];
      spd = 410 + weapon.speed * 14;
      color = weapon.color;
      dmg = 2;
    }

    setRockets((prev) => [
      ...prev,
      ...vys.map((vy) => ({
        id: makeUid('rk'),
        x: pos.x + pos.facing * 26,
        y: pos.y - 2,
        vx: pos.facing * spd,
        vy,
        color,
        damage: dmg,
      })),
    ]);
    setClipName('Shoot');
    playLevelSfx('shoot', stateRef.current.hero.audioEnabled && !muteAudioRef.current, weapon?.toneHz ?? 480);
    setGameScore((s) => s + 10);
  }, []);

  const layBomb = useCallback(() => {
    if (!stateRef.current.hero.layBombsEnabled) {
      addLog('Lay Bombs (Script) is disabled on hero', 'warn');
      return;
    }
    const pos = heroGamePosRef.current;
    setBombs((prev) => [...prev, { id: makeUid('bm'), x: pos.x, y: pos.y + 16, fuse: 2.0 }]);
    addLog('Bomb laid at hero position');
  }, [addLog]);

  const updateNode = useCallback(
    (id: string, patch: Partial<Scene2DNode>, recordUndo = false) => {
      if (recordUndo) pushUndo();
      setState((prev) => {
        const nodes = prev.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n));
        if (!animRecording || (!patch.rotation && !patch.position && !patch.scale)) {
          return { ...prev, nodes };
        }
        const t = Number(animTime.toFixed(2));
        const val = patch.rotation ? patch.rotation.z : patch.position ? patch.position.y * 0.05 : (patch.scale?.x ?? 1) - 1;
        const prop: 'Rotation' | 'Position' | 'Scale' = patch.rotation ? 'Rotation' : patch.position ? 'Position' : 'Scale';
        const clipTracks = prev.clips[clipName];
        const matchIdx = clipTracks.findIndex((tr) => tr.targetNodeId === id && tr.property === prop);
        if (matchIdx < 0) return { ...prev, nodes };
        const updatedTracks = clipTracks.map((tr, i) => {
          if (i !== matchIdx) return tr;
          const kfIdx = tr.keyframes.findIndex((k) => Math.abs(k.time - t) < 0.02);
          const nextKfs =
            kfIdx >= 0
              ? tr.keyframes.map((k, j) => (j === kfIdx ? { time: t, value: Number(val.toFixed(3)) } : k))
              : [...tr.keyframes, { time: t, value: Number(val.toFixed(3)) }].sort((a, b) => a.time - b.time);
          return { ...tr, keyframes: nextKfs };
        });
        return { ...prev, nodes, clips: { ...prev.clips, [clipName]: updatedTracks } };
      });
    },
    [pushUndo, animRecording, animTime, clipName]
  );

  const updateHero = useCallback((patch: Partial<HeroInspector2D>) => {
    setState((prev) => ({ ...prev, hero: { ...prev.hero, ...patch } }));
  }, []);

  const deleteNode = useCallback(
    (id: string) => {
      pushUndo();
      if (id === 'hero') {
        updateNode(id, { visible: false });
        addLog('Hero hidden (toggle visibility or Reset)', 'warn');
        return;
      }
      const target = stateRef.current.nodes.find((n) => n.id === id);
      setState((prev) => ({
        ...prev,
        nodes: prev.nodes.filter((n) => n.id !== id && n.parentId !== id),
      }));
      setSelectedId('env-ufo-platform');
      addLog(`Deleted "${target?.name ?? id}" from Hierarchy`);
    },
    [updateNode, pushUndo, addLog]
  );

  const duplicateNodeRef = useRef<(id: string) => void>(() => {});

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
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
      if (mod && e.code === 'KeyD') {
        e.preventDefault();
        if (selectedId) duplicateNodeRef.current(selectedId);
        return;
      }
      if (isGamePlaying && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
      if (isGamePlaying) {
        if ((e.code === 'KeyF' || (e.code === 'Space' && (stateRef.current.gameMode === 'space_shooter' || stateRef.current.hero.gravityScale <= 0.05))) && !e.repeat) {
          fireRocket();
        }
        if (e.code === 'KeyB' && !e.repeat) layBomb();
      } else {
        if (e.code === 'KeyQ') setTool('hand');
        else if (e.code === 'KeyW') setTool('move');
        else if (e.code === 'KeyE') setTool('rotate');
        else if (e.code === 'KeyR') setTool('scale');
        else if (e.code === 'KeyF') {
          setScenePan({ x: 0, y: 0 });
          addLog('Focused Scene camera');
        } else if ((e.code === 'Delete' || e.code === 'Backspace') && selectedId) {
          deleteNode(selectedId);
        }
      }
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.code);
    const onBlur = () => keysRef.current.clear();
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isGamePlaying, fireRocket, layBomb, deleteNode, selectedId, handleUndo, handleRedo, addLog]);

  const currentTracks = state.clips[clipName];
  const selectedNode = useMemo(
    () => state.nodes.find((n) => n.id === selectedId) ?? state.nodes.find((n) => n.id === 'env-ufo-platform') ?? null,
    [state.nodes, selectedId]
  );

  const animOffsets = useMemo(() => {
    const map: Record<string, { dx: number; dy: number; drot: number; dscale: number }> = {};
    for (const tr of currentTracks) {
      if (!tr.visible) continue;
      const val = sampleTrack(tr, animTime);
      if (!map[tr.targetNodeId]) map[tr.targetNodeId] = { dx: 0, dy: 0, drot: 0, dscale: 0 };
      if (tr.property === 'Rotation') map[tr.targetNodeId].drot += val;
      if (tr.property === 'Position') {
        if (tr.axis === 'x') map[tr.targetNodeId].dx += val * 42;
        else map[tr.targetNodeId].dy += val * 42;
      }
      if (tr.property === 'Scale') map[tr.targetNodeId].dscale += val;
    }
    return map;
  }, [currentTracks, animTime]);

  const addNode = useCallback(
    (kind: Node2DKind, name?: string, parentId: string | null = 'foregrounds') => {
      const count = state.nodes.filter((n) => n.kind === kind).length + 1;
      const next: Scene2DNode = {
        id: makeUid('n2d'),
        name: name || `${kind}_${count}`,
        parentId,
        kind,
        visible: true,
        tag: kind === 'enemy' ? 'Enemy' : kind === 'platform' || kind === 'bridge' || kind === 'ufo_platform' ? 'ground' : 'Untagged',
        layer: kind === 'platform' || kind === 'bridge' || kind === 'ufo_platform' ? 'Ground' : 'Default',
        color:
          kind === 'enemy'
            ? '#84CC16'
            : kind === 'ufo_platform'
              ? '#FFFFFF'
              : kind === 'bridge' || kind === 'platform'
                ? '#19D3E6'
                : kind === 'tower'
                  ? '#C7B89A'
                  : kind === 'cloud'
                    ? '#FFFFFF'
                    : kind === 'light'
                      ? '#FDE047'
                      : '#38BDF8',
        spriteName: name || `${kind}_${count}`,
        materialName: 'Sprites-Default',
        sortingLayer: kind === 'cloud' ? 'Background' : 'Foreground',
        orderInLayer: 1,
        polygonCollider: kind === 'ufo_platform' || kind === 'bridge' || kind === 'platform',
        position: {
          x:
            kind === 'ufo_platform'
              ? UFO_DEFAULT_X + (count - 1) * 1.2
              : kind === 'enemy'
                ? 140 + (count % 3) * 45
                : kind === 'bridge'
                  ? -80 + (count % 3) * 110
                  : kind === 'tower'
                    ? 280
                    : 0,
          y: kind === 'ufo_platform' ? UFO_DEFAULT_Y : kind === 'enemy' ? -55 : kind === 'cloud' ? -120 : 20,
          z: 0,
        },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      };
      pushUndo();
      setState((prev) => ({ ...prev, nodes: [...prev.nodes, next] }));
      if (parentId) setExpandedIds((prev) => new Set(prev).add(parentId));
      if (!inspectorLocked) setSelectedId(next.id);
      setCreateMenuOpen(false);
      addLog(`Added "${next.name}" to Level.unity`);
    },
    [state.nodes, pushUndo, inspectorLocked, addLog]
  );

  const duplicateNode = useCallback(
    (id: string) => {
      pushUndo();
      setState((prev) => {
        const target = prev.nodes.find((n) => n.id === id);
        if (!target) return prev;
        const clone: Scene2DNode = {
          ...(JSON.parse(JSON.stringify(target)) as Scene2DNode),
          id: makeUid('n2d'),
          name: `${target.name}_copy`,
          position: {
            ...target.position,
            x: Number((target.position.x + (target.kind === 'ufo_platform' || target.kind === 'hero' ? 1.2 : 36)).toFixed(2)),
          },
        };
        if (!inspectorLocked) setSelectedId(clone.id);
        return { ...prev, nodes: [...prev.nodes, clone] };
      });
      addLog('Duplicated selected GameObject');
    },
    [pushUndo, inspectorLocked, addLog]
  );
  useEffect(() => { duplicateNodeRef.current = duplicateNode; }, [duplicateNode]);

  const addCurveTrack = () => {
    const target = selectedNode || state.nodes.find((n) => n.id === 'hero')!;
    const colors = ['#A3E635', '#FACC15', '#38BDF8', '#F472B6', '#FB923C', '#34D399'];
    const midVal = newCurveProp === 'Rotation' ? 12 : newCurveProp === 'Scale' ? 0.2 : -0.2;
    const newTrack: AnimTrack = {
      id: makeUid('tr'),
      targetNodeId: target.id,
      targetName: target.name,
      property: newCurveProp,
      axis: newCurveAxis,
      color: colors[currentTracks.length % colors.length],
      visible: true,
      keyframes: [{ time: 0, value: 0 }, { time: 0.2, value: midVal }, { time: 0.4, value: 0 }],
    };
    setState((prev) => ({
      ...prev,
      clips: { ...prev.clips, [clipName]: [...prev.clips[clipName], newTrack] },
    }));
    setSelectedTrackId(newTrack.id);
    setAddCurveOpen(false);
  };

  const deleteTrack = (trackId: string) => {
    setState((prev) => ({
      ...prev,
      clips: { ...prev.clips, [clipName]: prev.clips[clipName].filter((t) => t.id !== trackId) },
    }));
  };

  const saveSnapshot = () => {
    const label = snapLabel.trim() || `Snapshot ${snapshots.length + 1}`;
    setSnapshots((prev) => [
      { id: makeUid('snap'), label, createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), state: clone2DState(state) },
      ...prev,
    ]);
    setSnapLabel('');
    setStatusMsg(`Saved snapshot "${label}"`);
  };

  const exportSceneJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Level_2DPlatformer.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Exported Level_2DPlatformer.json');
  };

  // Drag handlers for Scene viewport
  const handleNodePointerDown = (e: React.PointerEvent, node: Scene2DNode) => {
    e.stopPropagation();
    if (!inspectorLocked) setSelectedId(node.id);
    setSelectedScriptId(null);
    if (isGamePlaying) return;
    pushUndo();
    const svg = svgSceneRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (tool === 'hand') {
      panRef.current = { startX: e.clientX, startY: e.clientY, origX: scenePan.x, origY: scenePan.y, rectW: rect.width, rectH: rect.height };
      return;
    }
    svg.setPointerCapture?.(e.pointerId);
    dragNodeRef.current = {
      id: node.id,
      kind: node.kind,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.position.x,
      origY: node.position.y,
      origRot: node.rotation.z,
      origScaleX: node.scale.x,
      origScaleY: node.scale.y,
      rectW: Math.max(1, rect.width),
      rectH: Math.max(1, rect.height),
    };
  };

  const handleScenePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool !== 'hand' || isGamePlaying) return;
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    panRef.current = { startX: e.clientX, startY: e.clientY, origX: scenePan.x, origY: scenePan.y, rectW: Math.max(1, rect.width), rectH: Math.max(1, rect.height) };
  };

  const handleScenePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (dragColliderVertRef.current) {
      const vc = dragColliderVertRef.current;
      const svgDx = ((e.clientX - vc.startX) * SVG_W) / (vc.rectW * sceneZoom);
      const svgDy = ((e.clientY - vc.startY) * SVG_H) / (vc.rectH * sceneZoom);
      const target = state.nodes.find((n) => n.id === vc.nodeId);
      if (!target) return;
      const verts = [...(target.colliderVertices || DEFAULT_UFO_COLLIDER_VERTS)];
      verts[vc.vertIdx] = {
        x: Math.round(vc.origVx + svgDx / 1.24),
        y: Math.round(vc.origVy + svgDy / 1.24),
      };
      updateNode(vc.nodeId, { colliderVertices: verts });
      return;
    }
    if (panRef.current) {
      const p = panRef.current;
      setScenePan({
        x: Math.max(-240, Math.min(240, p.origX + ((e.clientX - p.startX) * SVG_W) / p.rectW)),
        y: Math.max(-140, Math.min(140, p.origY + ((e.clientY - p.startY) * SVG_H) / p.rectH)),
      });
      return;
    }
    if (!dragNodeRef.current) return;
    const d = dragNodeRef.current;
    const svgDx = ((e.clientX - d.startX) * SVG_W) / (d.rectW * sceneZoom);
    const svgDy = ((e.clientY - d.startY) * SVG_H) / (d.rectH * sceneZoom);
    const node = state.nodes.find((n) => n.id === d.id);
    if (!node) return;
    const snapVal = (v: number, step: number) => (snap2D ? Math.round(v / step) * step : v);
    if (tool === 'rotate') {
      updateNode(d.id, { rotation: { ...node.rotation, z: Number(snapVal(d.origRot + svgDx * 0.65, 15).toFixed(1)) } });
    } else if (tool === 'scale') {
      const delta = svgDx * 0.006;
      updateNode(d.id, {
        scale: {
          ...node.scale,
          x: Math.max(0.25, Math.min(3.5, Number(snapVal(d.origScaleX + delta, 0.25).toFixed(2)))),
          y: Math.max(0.25, Math.min(3.5, Number(snapVal(d.origScaleY + delta, 0.25).toFixed(2)))),
        },
      });
    } else if (d.kind === 'ufo_platform') {
      updateNode(d.id, {
        position: { ...node.position, x: Number(snapVal(d.origX + svgDx / 40, 0.25).toFixed(4)), y: Number(snapVal(d.origY - svgDy / 40, 0.25).toFixed(4)) },
      });
    } else if (d.kind === 'hero') {
      updateNode(d.id, {
        position: { ...node.position, x: Number(snapVal(d.origX + svgDx / 100, 0.25).toFixed(3)), y: Number(snapVal(d.origY - svgDy / 100, 0.25).toFixed(3)) },
      });
    } else {
      updateNode(d.id, {
        position: { ...node.position, x: Number(snapVal(d.origX + svgDx, 16).toFixed(1)), y: Number(snapVal(d.origY + svgDy, 16).toFixed(1)) },
      });
    }
  };

  const handleCurvesPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragKfRef.current || dragKfRef.current.mode !== 'curves') return;
    const { trackId, kfIdx, svgRect } = dragKfRef.current;
    const relX = Math.max(0, Math.min(1, (e.clientX - svgRect.left) / svgRect.width));
    const relY = Math.max(0, Math.min(1, (e.clientY - svgRect.top) / svgRect.height));
    const time = Number((relX * 0.4).toFixed(2));
    const track = currentTracks.find((t) => t.id === trackId);
    if (!track) return;
    const range = track.property === 'Rotation' ? 30 : 1.0;
    const value = Number(((0.5 - relY) * 2 * range).toFixed(3));
    setState((prev) => ({
      ...prev,
      clips: {
        ...prev.clips,
        [clipName]: prev.clips[clipName].map((t) =>
          t.id === trackId ? { ...t, keyframes: t.keyframes.map((k, idx) => (idx === kfIdx ? { time, value } : k)) } : t
        ),
      },
    }));
  };

  const handleDopePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragKfRef.current || dragKfRef.current.mode !== 'dopesheet') return;
    const { trackId, kfIdx, svgRect } = dragKfRef.current;
    const relX = Math.max(0, Math.min(1, (e.clientX - svgRect.left) / Math.max(1, svgRect.width)));
    const time = Number((relX * 0.4).toFixed(2));
    setState((prev) => ({
      ...prev,
      clips: {
        ...prev.clips,
        [clipName]: prev.clips[clipName].map((t) =>
          t.id === trackId ? { ...t, keyframes: t.keyframes.map((k, idx) => (idx === kfIdx ? { ...k, time } : k)) } : t
        ),
      },
    }));
  };

  const ufoNode = state.nodes.find((n) => n.kind === 'ufo_platform');
  const heroNode = state.nodes.find((n) => n.id === 'hero');
  const ufoLegsNode = state.nodes.find((n) => n.id === 'env-ufo-legs');
  const heroRot = (heroNode?.rotation.z || 0) + (animOffsets['hero']?.drot ?? 0);
  const heroBodyColor = state.nodes.find((n) => n.partType === 'body')?.color || heroNode?.color || '#C79B74';

  const handleTogglePlay = () => {
    keysRef.current.clear();
    setIsGamePlaying((prev) => {
      const next = !prev;
      setAnimPlaying(next);
      setBottomTab('game');
      if (next) {
        setGameHp(state.hero.health);
        setGameScore(0);
        setEnemiesHit(0);
        setDefeatedEnemies({});
        defeatedRef.current = {};
        setCollectedGems({});
        collectedRef.current = {};
        setDestroyedCrates({});
        destroyedCratesRef.current = {};
        setPortalReached(false);
        portalReachedRef.current = false;
        resetCombatTracking();
        setExplosions([]);
        const startPos = { x: -206, y: state.gameMode === 'space_shooter' ? 0 : -32, facing: 1 };
        setHeroGamePos(startPos);
        heroGamePosRef.current = startPos;
        setGameCamX(0);
        gameCamXRef.current = 0;
        heroVelRef.current = { vx: 0, vy: 0, grounded: true };
        setRockets([]);
        setBombs([]);
        playWarHornSfx(state.hero.audioEnabled && !muteAudioRef.current);
        setStatusMsg(
          state.gameMode === 'space_shooter'
            ? 'Space Shooter Active · WASD Fly 4-Way · Space / F Laser'
            : 'Playing 2D Course · A/D Move · Space Jump · F Fire · B Bomb'
        );
      } else {
        setStatusMsg('Stopped — returned to Scene edit mode');
      }
      return next;
    });
  };

  const handleReset = () => {
    keysRef.current.clear();
    setState(clone2DState(INITIAL_PLATFORMER_2D_STATE));
    setSelectedId('env-ufo-platform');
    setAnimTime(0.2);
    setAnimPlaying(false);
    setIsGamePlaying(false);
    setScenePan({ x: 0, y: 0 });
    setHeroGamePos({ x: -206, y: -32, facing: 1 });
    setGameScore(0);
    setEnemiesHit(0);
    setRockets([]);
    setBombs([]);
    setExplosions([]);
    setDefeatedEnemies({});
    setStatusMsg('Reset Level.unity to defaults');
  };

  const rootNodes = state.nodes.filter(
    (n) =>
      n.parentId === null &&
      (hierarchySearch === '' ||
        n.name.toLowerCase().includes(hierarchySearch.toLowerCase()) ||
        state.nodes.some((c) => c.parentId === n.id && c.name.toLowerCase().includes(hierarchySearch.toLowerCase())))
  );

  const activeFolder = PROJECT_ASSET_FOLDERS.find((f) => f.id === selectedFolder) || PROJECT_ASSET_FOLDERS[0];
  const isHeroOrPartSelected = selectedNode?.kind === 'hero' || selectedNode?.kind === 'part';
  const activeScript = PROJECT_SCRIPTS.find((s) => s.id === selectedScriptId) ?? null;

  const availableLayers = ['Default', 'Ground', 'Foreground', 'Background', 'Enemy', 'UI'];
  const isLayerVisible = (layer?: string) => !hiddenLayers.has(layer || 'Default');

  const recordKeyframe = () => {
    const tid = selectedTrackId || currentTracks[0]?.id;
    if (!tid) return;
    const t = Number(animTime.toFixed(2));
    setState((prev) => ({
      ...prev,
      clips: {
        ...prev.clips,
        [clipName]: prev.clips[clipName].map((tr) => {
          if (tr.id !== tid) return tr;
          const val = sampleTrack(tr, t);
          const idx = tr.keyframes.findIndex((k) => Math.abs(k.time - t) < 0.015);
          if (idx >= 0) return { ...tr, keyframes: tr.keyframes.map((k, i) => (i === idx ? { time: t, value: val } : k)) };
          return { ...tr, keyframes: [...tr.keyframes, { time: t, value: Number(val.toFixed(3)) }].sort((a, b) => a.time - b.time) };
        }),
      },
    }));
    addLog(`Recorded keyframe at ${t.toFixed(2)}s (${clipName})`);
  };

  const deleteSelectedKeyframe = () => {
    if (!selectedKf) return;
    setState((prev) => ({
      ...prev,
      clips: {
        ...prev.clips,
        [clipName]: prev.clips[clipName].map((tr) =>
          tr.id === selectedKf.trackId && tr.keyframes.length > 1
            ? { ...tr, keyframes: tr.keyframes.filter((_, i) => i !== selectedKf.kfIdx) }
            : tr
        ),
      },
    }));
    setSelectedKf(null);
    addLog('Removed keyframe');
  };

  const getDepthRank = (n: Scene2DNode) => {
    const fallbackLayer =
      n.kind === 'cloud' ? 'Background' : n.kind === 'tower' ? 'Midground' : 'Foreground';
    const layerIdx = sortingLayers.indexOf(n.sortingLayer || fallbackLayer);
    const resolvedIdx = layerIdx >= 0 ? layerIdx : 2;
    return resolvedIdx * 1000 + (n.orderInLayer ?? 0);
  };

  const sortedRenderNodes = [...state.nodes]
    .filter((n) => n.visible && isLayerVisible(n.layer) && n.id !== 'kill-trigger')
    .sort((a, b) => getDepthRank(a) - getDepthRank(b));

  const renderJointAndColliderGizmos = (n: Scene2DNode, cx: number, cy: number) => {
    if (!showGizmos) return null;
    return (
      <g transform={`translate(${cx} ${cy})`} pointerEvents="none">
        {n.hasBoxCollider2D && n.kind !== 'hero' && (
          <rect x="-42" y="-22" width="84" height="44" fill="none" stroke="#86EFAC" strokeWidth="1.4" />
        )}
        {n.hasCircleCollider2D && n.kind !== 'hero' && (
          <circle cx="0" cy="0" r="28" fill="none" stroke="#4ADE80" strokeWidth="1.4" />
        )}
        {n.hasEdgeCollider2D && (
          <polyline points="-54,-8 -18,-14 22,-10 54,-14" fill="none" stroke="#4ADE80" strokeWidth="2" />
        )}
        {n.joint2DType && n.joint2DType !== 'none' && (
          <g stroke="#38BDF8" strokeWidth="1.5" fill="none">
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="-56"
              strokeDasharray={n.joint2DType === 'spring' ? '3 2' : undefined}
            />
            <circle cx="0" cy="-56" r="5" fill="#0EA5E9" />
            <circle cx="0" cy="0" r="4" fill="#FACC15" />
          </g>
        )}
      </g>
    );
  };

  return (
    <section
      className="rounded-xl overflow-hidden border border-[#22262C] bg-[#383838] text-[#D4D4D4] shadow-lg select-none"
      onClick={() => {
        if (openMenu) setOpenMenu(null);
        if (layersMenuOpen) setLayersMenuOpen(false);
      }}
    >
      {/* Unity Top Menu & Playback Bar */}
      <div className="bg-[#2B2B2B] border-b border-[#1E1E1E] px-3 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px] relative">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="font-semibold text-white">Unity 2D</span>
          {(['File', 'Edit', 'Assets', 'GameObject', 'Component', 'Asset Store Tools', 'Window', 'Help'] as UnityMenuKey[]).map((m) => (
            <div key={m} className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => {
                  setLayersMenuOpen(false);
                  setOpenMenu((prev) => (prev === m ? null : m));
                }}
                className={`px-1 py-0.5 rounded whitespace-nowrap cursor-pointer ${
                  openMenu === m ? 'bg-[#2C5D87] text-white' : 'text-[#CCCCCC] hover:text-white hover:bg-[#3A3A3A]'
                }`}
              >
                {m}
              </button>
              {openMenu === m && (
                <div className="absolute left-0 top-full mt-0.5 z-50 w-48 rounded bg-[#2B2B2B] border border-[#171717] shadow-2xl py-1 text-[10.5px] text-[#E5E5E5]">
                  {m === 'File' && (
                    <>
                      <button type="button" onClick={() => { saveSnapshot(); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Save Snapshot</button>
                      <button type="button" onClick={() => { exportSceneJson(); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Export Level JSON</button>
                      <button type="button" onClick={() => { handleReset(); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Reset Level.unity</button>
                    </>
                  )}
                  {m === 'Edit' && (
                    <>
                      <button type="button" disabled={historyMeta.undo === 0} onClick={() => { handleUndo(); setOpenMenu(null); }} className="w-full flex justify-between px-3 py-1 hover:bg-[#2C5D87] disabled:opacity-40 cursor-pointer"><span>Undo</span><span className="opacity-60">Ctrl+Z</span></button>
                      <button type="button" disabled={historyMeta.redo === 0} onClick={() => { handleRedo(); setOpenMenu(null); }} className="w-full flex justify-between px-3 py-1 hover:bg-[#2C5D87] disabled:opacity-40 cursor-pointer"><span>Redo</span><span className="opacity-60">Ctrl+Y</span></button>
                      <div className="my-1 border-t border-[#3E3E3E]" />
                      <button type="button" onClick={() => { duplicateNode(selectedId); setOpenMenu(null); }} className="w-full flex justify-between px-3 py-1 hover:bg-[#2C5D87] cursor-pointer"><span>Duplicate</span><span className="opacity-60">Ctrl+D</span></button>
                      <button type="button" onClick={() => { deleteNode(selectedId); setOpenMenu(null); }} className="w-full flex justify-between px-3 py-1 hover:bg-[#2C5D87] cursor-pointer"><span>Delete</span><span className="opacity-60">Del</span></button>
                      <button type="button" onClick={() => { handleTogglePlay(); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">{isGamePlaying ? 'Stop' : 'Play'}</button>
                    </>
                  )}
                  {m === 'Assets' && (
                    <>
                      <button type="button" onClick={() => { setProjectTab('project'); setSelectedFolder('scripts'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Open Scripts (20)</button>
                      <button type="button" onClick={() => { setProjectTab('project'); setSelectedFolder('env'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Open Sprites &amp; Env</button>
                      <button type="button" onClick={() => { setProjectTab('versioning'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Versioning Snapshots</button>
                    </>
                  )}
                  {m === 'GameObject' && (
                    <>
                      <button type="button" onClick={() => { addNode('group', 'EmptyObject', null); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Create Empty</button>
                      <button type="button" onClick={() => { addNode('ufo_platform', 'env_PlatformUfo'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">2D UFO Platform</button>
                      <button type="button" onClick={() => { addNode('bridge', 'env_PlatformBridge'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">2D Cyan Bridge</button>
                      <button type="button" onClick={() => { addNode('tower', 'env_TowerFull'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">2D Stone Tower</button>
                      <button type="button" onClick={() => { addNode('enemy', 'enemy1(Clone)', 'spawners'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">2D Alien Enemy</button>
                      <button type="button" onClick={() => { addNode('camera', 'Camera2D', null); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Camera</button>
                      <button type="button" onClick={() => { addNode('light', 'Light2D', null); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Light</button>
                      <button type="button" onClick={() => { addNode('audio', 'AudioSource2D', null); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Audio Source</button>
                    </>
                  )}
                  {m === 'Component' && selectedNode && (
                    <>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasRigidbody2D: true }, true); addLog(`Added Rigidbody 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Rigidbody 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasBoxCollider2D: true }, true); addLog(`Added Box Collider 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Box Collider 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasCircleCollider2D: true }, true); addLog(`Added Circle Collider 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Circle Collider 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { polygonCollider: true }, true); addLog(`Added Polygon Collider 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Polygon Collider 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasEdgeCollider2D: true }, true); addLog(`Added Edge Collider 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Edge Collider 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { joint2DType: 'hinge' }, true); addLog(`Added Hinge Joint 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Hinge Joint 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { joint2DType: 'spring' }, true); addLog(`Added Spring Joint 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Spring Joint 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { joint2DType: 'distance' }, true); addLog(`Added Distance Joint 2D to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Physics 2D / Distance Joint 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasAudioSource: true }, true); addLog(`Added Audio Source to ${selectedNode.name}`); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Audio / Audio Source</button>
                    </>
                  )}
                  {m === 'Asset Store Tools' && (
                    <button type="button" onClick={() => { exportSceneJson(); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Package Exporter (JSON)</button>
                  )}
                  {m === 'Window' && (
                    <>
                      <button type="button" onClick={() => { setTopTab('scene'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Scene</button>
                      <button type="button" onClick={() => { setBottomTab('game'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Game</button>
                      <button type="button" onClick={() => { setBottomTab('animation'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Animation</button>
                      <button type="button" onClick={() => { setTopTab('animator'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Animator</button>
                      <button type="button" onClick={() => { setTopTab('spriteEditor'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Sprite Editor</button>
                      <button type="button" onClick={() => { setTopTab('spritePacker'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Sprite Packer</button>
                      <button type="button" onClick={() => { setProjectTab('console'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Console</button>
                      <button type="button" onClick={() => { setRightTab('inspector'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Inspector</button>
                      <button type="button" onClick={() => { setRightTab('navigation'); setOpenMenu(null); }} className="w-full text-left px-3 py-1 hover:bg-[#2C5D87] cursor-pointer">Navigation</button>
                    </>
                  )}
                  {m === 'Help' && (
                    <div className="px-3 py-1.5 space-y-1 text-[10px] text-[#D1D5DB]">
                      <div><b>Q/W/E/R</b>: Pan / Move / Rotate / Scale</div>
                      <div><b>F</b>: Focus Scene (or Fire in Play)</div>
                      <div><b>A/D + Space</b>: Move / Jump</div>
                      <div><b>B</b>: Lay Bomb · <b>Del</b>: Delete</div>
                      <div><b>Ctrl+Z/Y/D</b>: Undo / Redo / Dup</div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        <span className="text-[10px] text-[#9E9E9E] hidden xl:inline font-code">
          Level.unity - 2DPlatformer-demo - PC, Mac &amp; Linux Standalone
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={historyMeta.undo === 0}
            onClick={handleUndo}
            className="p-1 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] disabled:opacity-40 text-white cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            disabled={historyMeta.redo === 0}
            onClick={handleRedo}
            className="p-1 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] disabled:opacity-40 text-white cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              setGamePaused(false);
              handleTogglePlay();
            }}
            className={`px-2.5 py-0.5 rounded text-[11px] flex items-center gap-1 cursor-pointer ${
              isGamePlaying ? 'bg-[#2563EB] text-white' : 'bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white'
            }`}
          >
            {isGamePlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
            <span>{isGamePlaying ? 'Stop' : 'Play'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (isGamePlaying) {
                setGamePaused((p) => {
                  addLog(!p ? 'Game paused' : 'Game resumed');
                  return !p;
                });
              } else {
                setAnimPlaying((p) => !p);
              }
            }}
            className={`p-1 rounded cursor-pointer ${
              (isGamePlaying && gamePaused) || (!isGamePlaying && !animPlaying)
                ? 'bg-[#D97706] text-white'
                : 'bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white'
            }`}
            title={isGamePlaying ? 'Pause / Resume Play Mode' : 'Pause / Play Animation'}
          >
            <Pause className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (isGamePlaying) {
                setGamePaused(true);
                stepGameFrameRef.current = true;
                addLog('Stepped 1 Game physics frame');
              } else {
                setAnimTime((t) => Number(((t + 0.05) % 0.4).toFixed(2)));
              }
            }}
            className="p-1 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer"
            title="Step Frame"
          >
            <SkipForward className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={exportSceneJson}
            className="p-1 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer"
            title="Export JSON"
          >
            <Download className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="p-1 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer"
            title="Reset Level.unity"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Tool Strip */}
      <div className="bg-[#383838] border-b border-[#252525] px-3 py-1 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1">
          {(
            [
              ['hand', Hand, 'Pan'],
              ['move', Move, 'Move'],
              ['rotate', RotateCw, 'Rotate'],
              ['scale', Maximize2, 'Scale'],
            ] as const
          ).map(([k, Icon, lbl]) => (
            <button
              key={k}
              type="button"
              title={lbl}
              onClick={() => setTool(k)}
              className={`p-1 rounded cursor-pointer ${
                tool === k ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#CCCCCC] hover:bg-[#525252]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPivotMode((p) => (p === 'Center' ? 'Pivot' : 'Center'))}
            className="ml-2 px-2 py-0.5 rounded bg-[#464646] hover:bg-[#525252] text-[10px] text-[#E5E5E5] cursor-pointer"
          >
            {pivotMode}
          </button>
          <button
            type="button"
            onClick={() => setSpaceMode((s) => (s === 'Global' ? 'Local' : 'Global'))}
            className="px-2 py-0.5 rounded bg-[#464646] hover:bg-[#525252] text-[10px] text-[#E5E5E5] cursor-pointer"
          >
            {spaceMode}
          </button>
        </div>
        <span className="text-[10px] text-[#BDBDBD] truncate max-w-[46%]">{statusMsg}</span>
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <div className="relative">
            <button
              type="button"
              onClick={() => setLayersMenuOpen((v) => !v)}
              className="px-2 py-0.5 rounded bg-[#464646] hover:bg-[#525252] text-[10px] text-[#E5E5E5] inline-flex items-center gap-1 cursor-pointer"
            >
              <Layers className="w-3 h-3" /> Layers
            </button>
            {layersMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 w-36 rounded bg-[#2B2B2B] border border-[#171717] shadow-xl p-1.5 text-[10px] space-y-1">
                {availableLayers.map((ly) => {
                  const vis = !hiddenLayers.has(ly);
                  return (
                    <label key={ly} className="flex items-center justify-between cursor-pointer hover:bg-[#3A3A3A] px-1 py-0.5 rounded">
                      <span>{ly}</span>
                      <input
                        type="checkbox"
                        checked={vis}
                        onChange={() =>
                          setHiddenLayers((prev) => {
                            const n = new Set(prev);
                            if (n.has(ly)) n.delete(ly);
                            else n.add(ly);
                            return n;
                          })
                        }
                        className="accent-[#38BDF8]"
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setLayoutMode((m) => (m === 'tall' ? 'wide' : 'tall'))}
            className="px-2 py-0.5 rounded bg-[#464646] hover:bg-[#525252] text-[10px] text-[#E5E5E5] capitalize cursor-pointer"
            title="Switch Unity Editor Layout"
          >
            {layoutMode}
          </button>
          <button
            type="button"
            onClick={() => setShowGizmos((v) => !v)}
            className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
              showGizmos ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#CCCCCC]'
            }`}
          >
            Gizmos
          </button>
          <button
            type="button"
            onClick={() => setWorkflowDrawerOpen((v) => !v)}
            className={`px-2 py-0.5 rounded text-[10px] inline-flex items-center gap-1 cursor-pointer ${
              workflowDrawerOpen ? 'bg-[#2563EB] text-white' : 'bg-[#1D4ED8] hover:bg-[#2563EB] text-white'
            }`}
            title={isAr ? 'توليد مشاهد وألعاب 2D بالوورك فلو' : '2D Scene & Game Workflows'}
          >
            <Workflow className="w-3 h-3" />
            <span>{isAr ? 'وورك فلو 2D' : '2D Workflows'}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setVideoPreviewMeta({
                title: state.sceneTitle || '2D Studio Scene',
                titleAr: state.sceneTitle || 'مشهد ستوديو 2D',
                summary: `${state.nodes.filter((n) => n.visible).length} visible nodes · GravityScale ${state.hero.gravityScale}`,
                nonce: Date.now(),
              })
            }
            className="px-2 py-0.5 rounded bg-[#0F172A] hover:bg-[#1E293B] border border-[#334155] text-[10px] text-[#38BDF8] inline-flex items-center gap-1 cursor-pointer"
            title={isAr ? 'عرض فيديو النتيجة 2D' : 'Watch 2D Result Video'}
          >
            <Film className="w-3 h-3" />
            <span>{isAr ? 'فيديو 2D' : 'Video'}</span>
          </button>
        </div>
      </div>

      {workflowDrawerOpen && (
        <div className="bg-[#1E2430] border-b border-[#111827] px-3 py-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-[11px] font-semibold text-white flex items-center gap-1.5">
              <Workflow className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>
                {isAr
                  ? 'مولّد مشاهد وألعاب ستوديو 2D (يولد المشهد ويعرض فيديو النتيجة مباشرة)'
                  : '2D Studio Scene & Game Workflow Generator (Generates Level & Opens Result Video)'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setWorkflowDrawerOpen(false)}
              className="text-[10px] text-[#94A3B8] hover:text-white cursor-pointer"
            >
              {isAr ? 'إخفاء' : 'Close'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {STUDIO_2D_WORKFLOWS.map((wf) => (
              <button
                key={wf.id}
                type="button"
                onClick={() => {
                  pushUndo();
                  const res = wf.run(project, state);
                  if (res.state2D) {
                    setState(res.state2D);
                    setTopTab('scene');
                    setBottomTab('game');
                    setIsGamePlaying(false);
                    setStatusMsg(res.summary);
                    setVideoPreviewMeta({
                      title: wf.title,
                      titleAr: wf.titleAr,
                      summary: res.summary,
                      nonce: Date.now(),
                    });
                  }
                }}
                className="text-left p-2 rounded-lg bg-[#283040] hover:bg-[#334155] border border-[#3B475C] hover:border-[#38BDF8] transition-colors cursor-pointer"
              >
                <div className="text-[11px] font-semibold text-white truncate">
                  {isAr ? wf.titleAr : wf.title}
                </div>
                <div className="text-[10px] text-[#94A3B8] mt-0.5 line-clamp-2">
                  {isAr ? wf.subtitleAr : wf.subtitle}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {videoPreviewMeta && (
        <div className="p-2 bg-[#161B26] border-b border-[#252525]">
          <Workflow2DPreviewPlayer
            key={videoPreviewMeta.nonce}
            state2D={state}
            language={language}
            title={videoPreviewMeta.title}
            titleAr={videoPreviewMeta.titleAr}
            summary={videoPreviewMeta.summary}
            onClose={() => setVideoPreviewMeta(null)}
            onOpen2DStudio={(autoPlay) => {
              setVideoPreviewMeta(null);
              setWorkflowDrawerOpen(false);
              setTopTab('scene');
              setBottomTab('game');
              if (autoPlay && !isGamePlaying) {
                handleTogglePlay();
              }
            }}
          />
        </div>
      )}

      {/* 2D Studio Customizer Bar: Hero · Monsters · Difficulty · Tool · Cuphead Import */}
      <div className="bg-[#232730] border-b border-[#181B22] px-3 py-1.5 flex flex-wrap items-center gap-2 text-[11px]">
        <label className="flex items-center gap-1.5 text-[#CBD5E1]">
          <span className="text-[10px] font-semibold text-[#94A3B8] whitespace-nowrap">{isAr ? 'البطل:' : 'Hero:'}</span>
          <select
            value={state.heroStyle ?? 'bean_man'}
            onChange={(e) => {
              const hs = e.target.value as HeroStyle2D;
              pushUndo();
              setState((prev) => ({ ...prev, heroStyle: hs }));
              addLog(`Changed 2D Hero to ${hs}`);
            }}
            className="px-2 py-0.5 rounded bg-[#333946] border border-[#475569] text-[10.5px] text-white"
          >
            <option value="cup_red">{isAr ? 'كاب هيد الأحمر (Cuphead)' : 'Cuphead Red'}</option>
            <option value="mug_blue">{isAr ? 'ماغ مان الأزرق (Mugman)' : 'Mugman Blue'}</option>
            <option value="chalice_gold">{isAr ? 'الكأس الذهبية (Chalice)' : 'Golden Chalice'}</option>
            <option value="bean_man">{isAr ? 'الرجل الفول (Bean Man)' : 'Bean Man'}</option>
            <option value="cyber_runner">{isAr ? 'عداء السايبر' : 'Cyber Runner'}</option>
            <option value="knight_hero">{isAr ? 'الفارس المدرع' : 'Armored Knight'}</option>
            <option value="ninja_shadow">{isAr ? 'نينجا الظلام' : 'Shadow Ninja'}</option>
            <option value="mech_walker">{isAr ? 'الآلي الثقيل' : 'Mech Walker'}</option>
            <option value="space_ship">{isAr ? 'مقاتلة الفضاء' : 'Starfighter'}</option>
            <option value="sub_diver">{isAr ? 'الغواص' : 'Sub Diver'}</option>
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-[#CBD5E1]">
          <span className="text-[10px] font-semibold text-[#94A3B8] whitespace-nowrap">{isAr ? 'الوحوش:' : 'Monsters:'}</span>
          <select
            value={state.enemyStyle ?? 'ufo_alien'}
            onChange={(e) => {
              const es = e.target.value as EnemyStyle2D;
              pushUndo();
              setState((prev) => ({ ...prev, enemyStyle: es }));
              addLog(`Changed 2D Monster Archetype to ${es}`);
            }}
            className="px-2 py-0.5 rounded bg-[#333946] border border-[#475569] text-[10.5px] text-white"
          >
            <option value="obsidian_knight">{isAr ? 'فارس الأوبسيديان الصعب' : 'Obsidian Knight (Hard)'}</option>
            <option value="inferno_wyrm">{isAr ? 'تنين الجحيم الطائر' : 'Inferno Wyrm (Hard)'}</option>
            <option value="void_titan">{isAr ? 'عملاق الفراغ المدمر' : 'Void Titan (Very Hard)'}</option>
            <option value="ufo_alien">{isAr ? 'صحن فضائي' : 'UFO Alien'}</option>
            <option value="cyber_drone">{isAr ? 'درون السايبر' : 'Cyber Drone'}</option>
            <option value="void_alien">{isAr ? 'كائن الفراغ' : 'Void Alien'}</option>
            <option value="skeleton_guard">{isAr ? 'حارس الهيكل' : 'Skeleton Guard'}</option>
            <option value="shadow_ninja">{isAr ? 'نينجا الظلام' : 'Shadow Ninja'}</option>
            <option value="lava_golem">{isAr ? 'غولم الحمم' : 'Lava Golem'}</option>
            <option value="sea_mine">{isAr ? 'لغم الأعماق' : 'Abyss Mine'}</option>
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-[#CBD5E1]">
          <span className="text-[10px] font-semibold text-[#94A3B8] whitespace-nowrap">{isAr ? 'الصعوبة:' : 'Difficulty:'}</span>
          <select
            value={state.difficulty ?? 'normal'}
            onChange={(e) => {
              const df = e.target.value as Difficulty2D;
              pushUndo();
              setState((prev) => ({ ...prev, difficulty: df }));
              resetCombatTracking();
              addLog(`Set 2D Difficulty to ${df}`);
            }}
            className="px-2 py-0.5 rounded bg-[#333946] border border-[#475569] text-[10.5px] text-[#FCA5A5] font-semibold"
          >
            <option value="easy">{isAr ? 'سهل (Easy)' : 'Easy'}</option>
            <option value="normal">{isAr ? 'عادي (Normal)' : 'Normal'}</option>
            <option value="hard">{isAr ? 'صعب (Hard)' : 'Hard'}</option>
            <option value="nightmare">{isAr ? 'صعب جداً (Nightmare)' : 'Nightmare (Very Hard)'}</option>
          </select>
        </label>

        <label className="flex items-center gap-1.5 text-[#CBD5E1]">
          <span className="text-[10px] font-semibold text-[#94A3B8] whitespace-nowrap">{isAr ? 'الأداة / السلاح:' : 'Tool:'}</span>
          <select
            value={state.activeTool ?? 'bazooka'}
            onChange={(e) => {
              const tl = e.target.value as WeaponTool2D;
              pushUndo();
              setState((prev) => ({ ...prev, activeTool: tl }));
              addLog(`Equipped 2D Tool: ${tl}`);
            }}
            className="px-2 py-0.5 rounded bg-[#333946] border border-[#475569] text-[10.5px] text-[#93C5FD]"
          >
            <option value="bazooka">{isAr ? 'بازوكا ثقيلة' : 'Heavy Bazooka'}</option>
            <option value="rapid_blaster">{isAr ? 'مدفع الليزر السريع' : 'Rapid Laser Blaster'}</option>
            <option value="triple_spread">{isAr ? 'طلقات ثلاثية متشعبة' : 'Triple Spread Shot'}</option>
            <option value="plasma_hammer">{isAr ? 'مطرقة البلازما (ضرر عالي)' : 'Plasma Hammer (High DMG)'}</option>
            <option value="shield_dome">{isAr ? 'قبة الدرع الواقية' : 'Aegis Shield Dome'}</option>
            <option value="jetpack_boots">{isAr ? 'أحذية النفاثة والسرعة' : 'Jetpack Speed Boots'}</option>
          </select>
        </label>

        <div className="flex items-center gap-1.5 ml-auto">
          <select
            value={cupImportStage}
            onChange={(e) => setCupImportStage(Number(e.target.value))}
            className="px-2 py-0.5 rounded bg-[#333946] border border-[#DC2626]/60 text-[10.5px] text-[#FEF08A] max-w-[180px]"
          >
            {(CUPHEAD_CAMPAIGNS_CATALOG[0]?.levels ?? []).map((lv) => (
              <option key={lv.levelNumber} value={lv.levelNumber}>
                {isAr ? `كاب هيد ${lv.levelNumber}: ${lv.bossNameAr}` : `Cuphead ${lv.levelNumber}: ${lv.bossName}`}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              pushUndo();
              const curHero = state.heroStyle;
              const targetHero: HeroStyle2D =
                curHero === 'cup_red' || curHero === 'mug_blue' || curHero === 'chalice_gold'
                  ? curHero
                  : 'cup_red';
              const next2D = buildPlatformer2DFromCupheadLevel(
                cupImportStage,
                targetHero,
                state.difficulty ?? 'hard',
                state.enemyStyle ?? 'obsidian_knight',
                state.activeTool ?? 'bazooka'
              );
              setState(next2D);
              resetCombatTracking();
              setDefeatedEnemies({});
              defeatedRef.current = {};
              setCollectedGems({});
              collectedRef.current = {};
              setDestroyedCrates({});
              destroyedCratesRef.current = {};
              setPortalReached(false);
              portalReachedRef.current = false;
              setTopTab('scene');
              setBottomTab('game');
              setIsGamePlaying(false);
              setHeroGamePos({ x: -206, y: -32, facing: 1 });
              heroGamePosRef.current = { x: -206, y: -32, facing: 1 };
              setGameCamX(0);
              gameCamXRef.current = 0;
              setStatusMsg(
                isAr
                  ? `تم استيراد مرحلة كاب هيد ${cupImportStage} مع الزعيم النهائي إلى ستوديو 2D!`
                  : `Imported Cuphead Stage ${cupImportStage} into 2D Studio for editing!`
              );
            }}
            className="px-2.5 py-0.5 rounded bg-[#DC2626] hover:bg-[#B91C1C] text-[10.5px] font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAr ? 'استيراد كاب هيد للتعديل' : 'Load Cuphead Stage'}
          </button>
        </div>
      </div>

      {state.levels && state.levels.length > 1 && (
        <div className="bg-[#232730] border-b border-[#181B22] px-2.5 py-1.5 space-y-1">
          <div className="flex items-center gap-1 overflow-x-auto">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#94A3B8] shrink-0 mr-1">
              {isAr ? `المستويات (${state.levels.length})` : `Levels (${state.levels.length})`}
            </span>
            {state.levels.map((lvl, idx) => {
              const isAct = lvl.id === state.activeLevelId;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => switch2DLevelLive(lvl.id)}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isAct ? 'bg-[#2563EB] text-white font-semibold' : 'bg-[#333946] text-[#CBD5E1] hover:bg-[#424A5B]'
                  }`}
                >
                  <span className="font-code opacity-75 mr-1">{String(idx + 1).padStart(2, '0')}</span>
                  {isAr && lvl.nameAr ? lvl.nameAr : lvl.name}
                  {lvl.meta.hasBoss ? ' ★' : ''}
                </button>
              );
            })}
          </div>
          {state.activeLevelMeta && (
            <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-[#CBD5E1]">
              <span>
                {isAr ? 'المرحلة:' : 'Stage:'}{' '}
                <strong className="text-white">{state.activeLevelMeta.stageNumber}/10</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr ? 'التطور:' : 'Hero:'}{' '}
                <strong className="text-[#38BDF8]">
                  {isAr ? state.activeLevelMeta.heroEvolution.rankAr : state.activeLevelMeta.heroEvolution.rank}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr ? 'السلاح:' : 'Weapon:'}{' '}
                <strong style={{ color: state.activeLevelMeta.weapon.color }}>
                  {isAr ? state.activeLevelMeta.weapon.nameAr : state.activeLevelMeta.weapon.name} (
                  {state.activeLevelMeta.weapon.projectileCount}x)
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr ? 'الصعوبة:' : 'Difficulty:'}{' '}
                <strong className="text-white">
                  {isAr ? state.activeLevelMeta.difficultyLabelAr : state.activeLevelMeta.difficultyLabel}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>{state.activeLevelMeta.music.title} ({state.activeLevelMeta.music.bpm} BPM)</span>
              <span aria-hidden="true">·</span>
              <span>VFX: {state.activeLevelMeta.vfx.style}</span>
            </div>
          )}
        </div>
      )}

      {/* Main 3-Column Unity 2D IDE */}
      <div className={`grid gap-1 bg-[#222222] p-1 ${layoutMode === 'wide' ? 'grid-cols-1 lg:grid-cols-[1.35fr_220px_280px]' : 'grid-cols-1 lg:grid-cols-[1fr_242px_304px]'}`}>
        {/* LEFT COLUMN: #Scene (top) + #Game / Animation / Animator (bottom) */}
        <div className="flex flex-col gap-1 min-w-0">
          {/* TOP #Scene | Animator | Sprite Editor | Sprite Packer VIEWPORT */}
          <div className="bg-[#383838] border border-[#252525] flex flex-col">
            <div className="bg-[#2F2F2F] px-2 py-1 flex flex-wrap items-center justify-between gap-1 text-[11px] border-b border-[#242424]">
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    ['scene', '#Scene'],
                    ['animator', 'Animator'],
                    ['spriteEditor', 'Sprite Editor'],
                    ['spritePacker', 'Sprite Packer'],
                  ] as const
                ).map(([tt, lbl]) => (
                  <button
                    key={tt}
                    type="button"
                    onClick={() => setTopTab(tt)}
                    className={`px-2 py-0.5 rounded-t cursor-pointer ${
                      topTab === tt ? 'bg-[#3F3F3F] text-white font-semibold' : 'text-[#AAAAAA] hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
                {topTab === 'scene' && (
                  <div className="flex items-center gap-1 ml-1">
                    <button
                      type="button"
                      onClick={() => {
                        setIs2DMode((v) => {
                          addLog(!v ? 'Scene View → 2D Orthographic' : 'Scene View → 3D Z-Layer Depth View');
                          return !v;
                        });
                      }}
                      className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                        is2DMode ? 'bg-[#2563EB] text-white' : 'bg-[#D97706] text-white'
                      }`}
                      title="Toggle 2D Orthographic vs 3D Z-Layer Parallax View"
                    >
                      {is2DMode ? '2D' : '3D'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setWireframeMode((w) => !w)}
                      className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                        wireframeMode ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#D1D5DB] hover:text-white'
                      }`}
                      title="Toggle Textured / Wireframe Shading"
                    >
                      {wireframeMode ? 'Wire' : 'Textured'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSceneGrid((g) => !g)}
                      className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                        showSceneGrid ? 'bg-[#464646] text-sky-300' : 'bg-[#363636] text-[#888]'
                      }`}
                    >
                      Grid
                    </button>
                    <button
                      type="button"
                      onClick={() => setSnap2D((s) => !s)}
                      className={`px-1.5 py-0.5 rounded text-[10px] cursor-pointer ${
                        snap2D ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#D1D5DB]'
                      }`}
                    >
                      Snap
                    </button>
                    <div className="hidden sm:flex items-center gap-0.5 bg-[#3B3B3B] rounded px-1">
                      <button type="button" onClick={() => setSceneZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))} className="px-1 text-[10px] hover:text-white cursor-pointer">-</button>
                      <button type="button" onClick={() => setSceneZoom(1)} className="px-1 text-[9.5px] font-code text-[#D1D5DB] hover:text-white cursor-pointer">{Math.round(sceneZoom * 100)}%</button>
                      <button type="button" onClick={() => setSceneZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))} className="px-1 text-[10px] hover:text-white cursor-pointer">+</button>
                    </div>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {animRecording && (
                  <span className="text-[9.5px] font-semibold text-red-400">● REC</span>
                )}
                <span className="text-[10px] text-[#9E9E9E] truncate max-w-[150px]">
                  {selectedNode ? `${selectedNode.name}` : 'Click any object'}
                </span>
              </div>
            </div>

            {topTab === 'animator' ? (
              <UnityAnimatorPanel
                activeClip={clipName}
                animTime={animTime}
                speedParam={animSpeedParam}
                onSpeedChange={setAnimSpeedParam}
                onSelectClip={(c) => {
                  setClipName(c);
                  setAnimPlaying(true);
                  addLog(`Animator state → ${c}`);
                }}
                onTriggerJump={() => {
                  setClipName('Jump');
                  setAnimPlaying(true);
                  playSynthSfx('jump', state.hero.audioEnabled && !muteAudio);
                  addLog('Animator trigger → Jump');
                }}
                onTriggerShoot={() => {
                  setClipName('Shoot');
                  setAnimPlaying(true);
                  playSynthSfx('shoot', state.hero.audioEnabled && !muteAudio);
                  if (isGamePlaying) fireRocket();
                  addLog('Animator trigger → Shoot (shouting layer)');
                }}
                onTriggerDie={() => {
                  setAnimPlaying(false);
                  setHurtFlash(true);
                  window.setTimeout(() => setHurtFlash(false), 320);
                  playSynthSfx('hurt', state.hero.audioEnabled && !muteAudio);
                  addLog('Animator trigger → Death → Falling', 'warn');
                }}
                onOpenAnimationClip={(c) => {
                  setClipName(c);
                  setBottomTab('animation');
                }}
                onLog={(m) => addLog(m)}
              />
            ) : topTab === 'spriteEditor' ? (
              <SpriteEditorPanel
                selectedNode={selectedNode}
                onApplySliceToNode={(patch, message) => {
                  if (selectedNode && Object.keys(patch).length > 0) {
                    updateNode(selectedNode.id, patch, true);
                  }
                  addLog(message);
                }}
              />
            ) : topTab === 'spritePacker' ? (
              <SpritePackerPanel
                nodes={state.nodes}
                onPackDone={(msg) => addLog(msg)}
              />
            ) : (
            <div className="relative h-[292px] sm:h-[312px] overflow-hidden bg-[#1D242E]">
              <svg
                ref={svgSceneRef}
                viewBox="-360 -200 720 400"
                style={{
                  transform: is2DMode
                    ? undefined
                    : 'perspective(900px) rotateY(-18deg) rotateX(9deg) scale(0.92)',
                  transition: 'transform 260ms ease',
                }}
                className={`w-full h-full block ${tool === 'hand' ? 'cursor-grab active:cursor-grabbing' : ''}`}
                onPointerDown={handleScenePointerDown}
                onPointerMove={handleScenePointerMove}
                onPointerUp={() => { dragNodeRef.current = null; dragColliderVertRef.current = null; panRef.current = null; }}
                onPointerLeave={() => { dragNodeRef.current = null; dragColliderVertRef.current = null; panRef.current = null; }}
              >
                <LondonSkylineBackdrop idPrefix="scn" theme={state.backdropTheme} worldStyle={state.worldStyle} landmark={state.landmark} />

                {showSceneGrid && (
                  <g stroke="rgba(255,255,255,0.14)" strokeWidth="0.7" pointerEvents="none">
                    {[-320, -256, -192, -128, -64, 0, 64, 128, 192, 256, 320].map((gx) => (
                      <line key={`vg-${gx}`} x1={gx} y1="-200" x2={gx} y2="200" />
                    ))}
                    {[-160, -128, -64, 0, 64, 128, 160].map((gy) => (
                      <line key={`hg-${gy}`} x1="-360" y1={gy} x2="360" y2={gy} />
                    ))}
                  </g>
                )}

                <g transform={`translate(${scenePan.x} ${scenePan.y}) scale(${sceneZoom})`} opacity={wireframeMode ? 0.45 : 1}>
                  {/* Depth-sorted Scene 2D Objects by Sorting Layer + Order in Layer */}
                  {sortedRenderNodes.map((n) => {
                    const depthShift = is2DMode ? 0 : (getDepthRank(n) / 1000 - 2) * 20;
                    if (n.kind === 'tower') {
                      return (
                        <g
                          key={n.id}
                          transform={`translate(${n.position.x + depthShift} ${n.position.y}) rotate(${n.rotation.z}) scale(${n.scale.x * (n.flipX ? -1 : 1)} ${n.scale.y * (n.flipY ? -1 : 1)})`}
                          onPointerDown={(e) => handleNodePointerDown(e, n)}
                          className="cursor-move"
                        >
                          <VictorianTowerSvg color={n.color} selected={selectedId === n.id} showGizmos={showGizmos} />
                        </g>
                      );
                    }
                    if (n.kind === 'bridge' || n.kind === 'platform') {
                      return (
                        <g key={n.id}>
                          <g
                            transform={`translate(${n.position.x + depthShift} ${n.position.y}) rotate(${n.rotation.z}) scale(${n.scale.x * (n.flipX ? -1 : 1)} ${n.scale.y * (n.flipY ? -1 : 1)})`}
                            onPointerDown={(e) => handleNodePointerDown(e, n)}
                            className="cursor-move"
                          >
                            <CyanBridgePlatformSvg
                              variant={n.kind === 'bridge' ? 'bridge' : 'top'}
                              color={n.color || '#19D3E6'}
                              width={n.kind === 'bridge' ? 210 : 185}
                              selected={selectedId === n.id}
                              showGizmos={showGizmos}
                              polygonCollider={Boolean(n.polygonCollider)}
                              isTrigger={Boolean(n.polygonIsTrigger)}
                            />
                          </g>
                          {renderJointAndColliderGizmos(n, n.position.x + depthShift, n.position.y)}
                        </g>
                      );
                    }
                    if (n.kind === 'ufo_platform') {
                      const sx = (n.position.x - UFO_DEFAULT_X) * 40 + depthShift;
                      const sy = 42 - (n.position.y - UFO_DEFAULT_Y) * 40;
                      const verts = n.colliderVertices || DEFAULT_UFO_COLLIDER_VERTS;
                      return (
                        <g key={n.id}>
                          <g
                            transform={`translate(${sx} ${sy}) rotate(${n.rotation.z}) scale(${n.scale.x * 1.24 * (n.flipX ? -1 : 1)} ${n.scale.y * 1.24 * (n.flipY ? -1 : 1)})`}
                            onPointerDown={(e) => handleNodePointerDown(e, n)}
                            className="cursor-move"
                          >
                            <UfoPlatformSvg
                              tint={n.color || '#FFFFFF'}
                              showLegs={Boolean(ufoLegsNode?.visible ?? true)}
                              selected={selectedId === n.id}
                              showGizmos={showGizmos}
                              polygonCollider={n.polygonCollider !== false}
                              isTrigger={Boolean(n.polygonIsTrigger)}
                              colliderVertices={verts}
                              idPrefix={`scn-${n.id}`}
                            />
                            {/* Interactive Edit Collider Vertex Handles */}
                            {editColliderMode && selectedId === n.id && n.polygonCollider !== false && (
                              <g>
                                {verts.map((v, vi) => (
                                  <rect
                                    key={vi}
                                    x={v.x - 5}
                                    y={v.y - 5}
                                    width="10"
                                    height="10"
                                    rx="1.5"
                                    fill="#22C55E"
                                    stroke="#FFFFFF"
                                    strokeWidth="1.5"
                                    className="cursor-crosshair"
                                    onPointerDown={(ev) => {
                                      ev.stopPropagation();
                                      const svg = svgSceneRef.current;
                                      if (!svg) return;
                                      const rect = svg.getBoundingClientRect();
                                      svg.setPointerCapture?.(ev.pointerId);
                                      pushUndo();
                                      dragColliderVertRef.current = {
                                        nodeId: n.id,
                                        vertIdx: vi,
                                        startX: ev.clientX,
                                        startY: ev.clientY,
                                        origVx: v.x,
                                        origVy: v.y,
                                        rectW: Math.max(1, rect.width),
                                        rectH: Math.max(1, rect.height),
                                      };
                                    }}
                                  />
                                ))}
                              </g>
                            )}
                          </g>
                          {renderJointAndColliderGizmos(n, sx, sy)}
                        </g>
                      );
                    }
                    if (n.kind === 'hero') {
                      const hx = -212 + (n.position.x + 18.37052) * 35 + depthShift;
                      const hy = -48 - (n.position.y - 3.717227) * 35;
                      return (
                        <g
                          key={n.id}
                          transform={`translate(${hx} ${hy})`}
                          onPointerDown={(e) => handleNodePointerDown(e, n)}
                          className="cursor-move"
                        >
                          <g transform={`scale(${(n.scale.x < 0 ? -1 : 1) * (n.flipX ? -1 : 1) * 1.15} ${1.15 * (n.flipY ? -1 : 1)})`}>
                            <HeroSprite2DSvg heroStyle={state.heroStyle} color={heroBodyColor} rot={heroRot} hurt={hurtFlash} />
                          </g>
                          {showGizmos && state.hero.boxEnabled && (
                            <rect
                              x={state.hero.boxCenterX * 40 - (state.hero.boxSizeX * 40) / 2}
                              y={-state.hero.boxCenterY * 40 - (state.hero.boxSizeY * 40) / 2}
                              width={Math.max(8, state.hero.boxSizeX * 40)}
                              height={Math.max(8, state.hero.boxSizeY * 40)}
                              fill="none"
                              stroke="#86EFAC"
                              strokeWidth="1.4"
                              strokeDasharray={state.hero.boxIsTrigger ? '3 2' : undefined}
                            />
                          )}
                          {showGizmos && state.hero.circleEnabled && (
                            <circle
                              cx={state.hero.circleCenterX * 40}
                              cy={-state.hero.circleCenterY * 40}
                              r={Math.max(4, state.hero.circleRadius * 40)}
                              fill="none"
                              stroke="#4ADE80"
                              strokeWidth="1.4"
                              strokeDasharray={state.hero.circleIsTrigger ? '3 2' : undefined}
                            />
                          )}
                          {showGizmos && selectedId === 'hero' && (
                            <g pointerEvents="none">
                              <line x1="0" y1="0" x2="26" y2="0" stroke="#EF4444" strokeWidth="2" />
                              <polygon points="26,-3.5 33,0 26,3.5" fill="#EF4444" />
                              <line x1="0" y1="0" x2="0" y2="-26" stroke="#22C55E" strokeWidth="2" />
                              <polygon points="-3.5,-26 0,-33 3.5,-26" fill="#22C55E" />
                            </g>
                          )}
                        </g>
                      );
                    }
                    if (n.kind === 'enemy') {
                      const ex = n.position.x + depthShift;
                      return (
                        <g key={n.id}>
                          <g
                            transform={`translate(${ex} ${n.position.y}) rotate(${n.rotation.z}) scale(${n.scale.x * 0.9 * (n.flipX ? -1 : 1)} ${n.scale.y * 0.9 * (n.flipY ? -1 : 1)})`}
                            onPointerDown={(e) => handleNodePointerDown(e, n)}
                            className="cursor-move"
                          >
                            <EnemySprite2DSvg enemyStyle={state.enemyStyle} color={n.color || '#84CC16'} />
                            {selectedId === n.id && showGizmos && <circle r="34" fill="none" stroke="#38BDF8" strokeDasharray="4 3" strokeWidth="2" />}
                          </g>
                          {renderJointAndColliderGizmos(n, ex, n.position.y)}
                        </g>
                      );
                    }
                    if (n.kind === 'collectible') {
                      const cx = n.position.x + depthShift;
                      return (
                        <g
                          key={n.id}
                          transform={`translate(${cx} ${n.position.y})`}
                          onPointerDown={(e) => handleNodePointerDown(e, n)}
                          className="cursor-move"
                        >
                          <CollectibleGemSvg color={n.color || '#FACC15'} />
                        </g>
                      );
                    }
                    if (n.kind === 'portal') {
                      const px = n.position.x + depthShift;
                      return (
                        <g
                          key={n.id}
                          transform={`translate(${px} ${n.position.y})`}
                          onPointerDown={(e) => handleNodePointerDown(e, n)}
                          className="cursor-move"
                        >
                          <ExitPortalSvg color={n.color || '#38BDF8'} />
                        </g>
                      );
                    }
                    if (n.kind === 'spikes') {
                      return (
                        <g key={n.id} transform={`translate(${n.position.x + depthShift} ${n.position.y})`} onPointerDown={(e) => handleNodePointerDown(e, n)} className="cursor-move">
                          <SpikesHazard2DSvg color={n.color || '#94A3B8'} />
                        </g>
                      );
                    }
                    if (n.kind === 'saw') {
                      return (
                        <g key={n.id} transform={`translate(${n.position.x + depthShift} ${n.position.y})`} onPointerDown={(e) => handleNodePointerDown(e, n)} className="cursor-move">
                          <BuzzSawHazard2DSvg rot={enemyOffset * 120} />
                        </g>
                      );
                    }
                    if (n.kind === 'crate') {
                      return (
                        <g key={n.id} transform={`translate(${n.position.x + depthShift} ${n.position.y})`} onPointerDown={(e) => handleNodePointerDown(e, n)} className="cursor-move">
                          <CrateObstacle2DSvg color={n.color || '#D97706'} />
                        </g>
                      );
                    }
                    return null;
                  })}

                  {/* White Unity Camera / Speaker gizmos above the UFO */}
                  {showGizmos && (
                    <g fill="#FFFFFF" opacity="0.95" stroke="#4B5563" strokeWidth="1">
                      <g
                        transform="translate(-140 -62)"
                        className="cursor-pointer"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedId('main-camera');
                        }}
                      >
                        <rect x="-10" y="-7" width="16" height="14" rx="2" />
                        <polygon points="6,-4 12,-7 12,7 6,4" />
                      </g>
                      <g
                        transform="translate(-38 -74)"
                        className="cursor-pointer"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedId('music');
                        }}
                      >
                        <polygon points="-7,-4 -2,-4 4,-9 4,9 -2,4 -7,4" />
                      </g>
                      <g
                        transform="translate(-44 -48)"
                        className="cursor-pointer"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedId('music');
                        }}
                      >
                        <polygon points="-7,-4 -2,-4 4,-9 4,9 -2,4 -7,4" />
                      </g>
                    </g>
                  )}
                </g>
              </svg>
            </div>
            )}
          </div>

          {/* BOTTOM HALF: Game (exact London wide shot w/ Tower, Bean Man, UFO, Score, Health Crate!) | Animation | Animator */}
          <div className="bg-[#383838] border border-[#252525] flex flex-col">
            <div className="bg-[#2F2F2F] px-2 py-1 flex items-center justify-between text-[11px] border-b border-[#242424]">
              <div className="flex items-center gap-1">
                {(['game', 'animation', 'animator'] as BottomTab[]).map((bt) => (
                  <button
                    key={bt}
                    type="button"
                    onClick={() => setBottomTab(bt)}
                    className={`px-2 py-0.5 rounded-t capitalize cursor-pointer ${
                      bottomTab === bt ? 'bg-[#3F3F3F] text-white font-semibold' : 'text-[#AAAAAA]'
                    }`}
                  >
                    {bt}
                  </button>
                ))}
              </div>
              {bottomTab === 'game' ? (
                <div className="flex items-center gap-1.5 text-[10px]">
                  <select
                    value={gameAspect}
                    onChange={(e) => setGameAspect(e.target.value as 'Free Aspect' | '16:9' | '4:3')}
                    className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-[9.5px] text-[#E5E7EB] cursor-pointer"
                    title="Game Aspect Ratio"
                  >
                    <option value="Free Aspect">Free Aspect</option>
                    <option value="16:9">16:9</option>
                    <option value="4:3">4:3</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setGameGizmos((g) => !g)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${gameGizmos ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#D1D5DB]'}`}
                    title="Show Colliders in Game View"
                  >
                    Gizmos
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaximizeOnPlay((v) => !v)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${maximizeOnPlay ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#D1D5DB]'}`}
                    title="Maximize on Play"
                  >
                    Maximize
                  </button>
                  <button
                    type="button"
                    onClick={() => setMuteAudio((m) => !m)}
                    className={`p-0.5 rounded cursor-pointer ${muteAudio ? 'bg-[#DC2626] text-white' : 'bg-[#464646] text-[#D1D5DB]'}`}
                    title={muteAudio ? 'Unmute Audio' : 'Mute Audio'}
                  >
                    {muteAudio ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowStats((s) => !s)}
                    className={`px-1.5 py-0.5 rounded cursor-pointer ${showStats ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#D1D5DB]'}`}
                  >
                    Stats
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setGamePaused(false);
                      handleTogglePlay();
                    }}
                    className={`px-2 py-0.5 rounded text-white cursor-pointer ${isGamePlaying ? 'bg-[#DC2626]' : 'bg-[#2563EB]'}`}
                  >
                    {isGamePlaying ? 'Stop' : 'Play'}
                  </button>
                </div>
              ) : (
                bottomTab === 'animation' && (
                  <div className="flex items-center gap-1.5 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setAnimRecording((r) => !r)}
                      className={`w-4 h-4 rounded-full border flex items-center justify-center cursor-pointer ${
                        animRecording ? 'bg-[#DC2626] border-red-300' : 'bg-[#3A3A3A] border-[#777]'
                      }`}
                      title="Record Keyframes"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-red-300" />
                    </button>
                    <button type="button" onClick={() => setAnimTime((t) => Math.max(0, Number((t - 0.05).toFixed(2))))} className="p-0.5 hover:text-white cursor-pointer"><SkipBack className="w-3 h-3" /></button>
                    <button type="button" onClick={() => setAnimPlaying((p) => !p)} className="p-0.5 hover:text-white cursor-pointer">{animPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}</button>
                    <button type="button" onClick={() => setAnimTime((t) => Number(((t + 0.05) % 0.4).toFixed(2)))} className="p-0.5 hover:text-white cursor-pointer"><SkipForward className="w-3 h-3" /></button>
                    <select value={clipName} onChange={(e) => setClipName(e.target.value as ClipName)} className="bg-[#262626] border border-[#4D4D4D] rounded px-1.5 py-0.5 text-[10px] text-white cursor-pointer">
                      {(['Run', 'Idle', 'Jump', 'Shoot'] as ClipName[]).map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <span className="text-[#9E9E9E] hidden sm:inline">Samples</span>
                    <input
                      type="number"
                      min={12}
                      max={120}
                      value={state.samples}
                      onChange={(e) => setState((prev) => ({ ...prev, samples: Math.max(12, Math.min(120, Number(e.target.value) || 60)) }))}
                      className="w-10 bg-[#262626] border border-[#4D4D4D] rounded px-1 py-0.5 font-code text-right text-white"
                    />
                    <button type="button" onClick={recordKeyframe} className="px-1.5 py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer" title="Add Keyframe at Playhead">+♦</button>
                    {selectedKf && (
                      <button type="button" onClick={deleteSelectedKeyframe} className="p-0.5 rounded bg-[#7F1D1D] text-white cursor-pointer" title="Delete Selected Keyframe">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                    <span className="font-code text-amber-300 tabular-nums">{animTime.toFixed(2)}s</span>
                  </div>
                )
              )}
            </div>

            {bottomTab === 'game' && (
              <div className={`relative overflow-hidden bg-[#181B20] flex items-center justify-center ${maximizeOnPlay && isGamePlaying ? 'h-[460px]' : 'h-[296px] sm:h-[322px]'}`}>
                <svg
                  viewBox={`${(isGamePlaying ? gameCamX : 0) - 360} -200 720 400`}
                  className={
                    gameAspect === '4:3'
                      ? 'h-full aspect-[4/3] block'
                      : gameAspect === '16:9'
                        ? 'h-full aspect-video block'
                        : 'w-full h-full block'
                  }
                >
                  <g transform={`translate(${isGamePlaying ? gameCamX : 0} 0)`}>
                    <LondonSkylineBackdrop idPrefix="gam" theme={state.backdropTheme} worldStyle={state.worldStyle} landmark={state.landmark} />
                    {/* Huge Bold White Outlined "Score" */}
                    <text
                      x="-10"
                      y="-126"
                      textAnchor="middle"
                      fontFamily="'Space Grotesk', system-ui, sans-serif"
                      fontSize="44"
                      fontWeight="800"
                      fill="#FFFFFF"
                      stroke="#2B2E33"
                      strokeWidth="6"
                      paintOrder="stroke"
                      letterSpacing="1"
                    >
                      {portalReached ? `CLEAR! ${gameScore}` : isGamePlaying || gameScore > 0 ? `Score: ${gameScore}` : 'Score'}
                    </text>
                  </g>

                  {/* Continuous scrolling ground deck across the course */}
                  <rect x="-420" y="144" width="2800" height="70" fill="#1E293B" opacity="0.85" />
                  <line x1="-420" y1="144" x2="2380" y2="144" stroke="#475569" strokeWidth="3" />

                  {/* Depth-sorted Level Sprites by Sorting Layer + Order in Layer */}
                  {sortedRenderNodes.map((n, idx) => {
                    if (n.kind === 'tower') {
                      return (
                        <g key={`gm-${n.id}`} transform={`translate(${n.position.x} ${n.position.y}) scale(${n.scale.x * 1.05 * (n.flipX ? -1 : 1)} ${n.scale.y * 1.05 * (n.flipY ? -1 : 1)})`}>
                          <VictorianTowerSvg color={n.color} showGizmos={gameGizmos} />
                        </g>
                      );
                    }
                    if (n.kind === 'bridge' || n.kind === 'platform') {
                      return (
                        <g key={`gm-${n.id}`} transform={`translate(${n.position.x} ${n.position.y}) scale(${n.scale.x * (n.flipX ? -1 : 1)} ${n.scale.y * (n.flipY ? -1 : 1)})`}>
                          <CyanBridgePlatformSvg
                            variant={n.kind === 'bridge' ? 'bridge' : 'top'}
                            color={n.color || '#19D3E6'}
                            width={n.kind === 'bridge' ? 210 : 185}
                            selected={gameGizmos}
                            showGizmos={gameGizmos}
                            polygonCollider={n.polygonCollider !== false}
                            isTrigger={Boolean(n.polygonIsTrigger)}
                          />
                        </g>
                      );
                    }
                    if (n.kind === 'ufo_platform') {
                      return (
                        <g
                          key={`gm-${n.id}`}
                          transform={`translate(${(n.position.x - UFO_DEFAULT_X) * 40} ${76 - (n.position.y - UFO_DEFAULT_Y) * 40}) scale(${n.scale.x * 0.92 * (n.flipX ? -1 : 1)} ${n.scale.y * 0.92 * (n.flipY ? -1 : 1)})`}
                        >
                          <UfoPlatformSvg
                            tint={n.color || '#FFFFFF'}
                            showLegs={Boolean(ufoLegsNode?.visible ?? true)}
                            selected={gameGizmos}
                            showGizmos={gameGizmos}
                            polygonCollider={n.polygonCollider !== false}
                            isTrigger={Boolean(n.polygonIsTrigger)}
                            colliderVertices={n.colliderVertices}
                            idPrefix={`gam-${n.id}`}
                          />
                        </g>
                      );
                    }
                    if (n.kind === 'hero') {
                      return (
                        <g
                          key={`gm-${n.id}`}
                          transform={`translate(${heroGamePos.x} ${heroGamePos.y})`}
                          className="cursor-pointer"
                          onClick={() => setSelectedId('hero')}
                        >
                          <g transform="translate(0 -30)">
                            <rect x="-14" y="-3" width="28" height="5.5" rx="1.5" fill="#1F2937" stroke="#09090B" strokeWidth="1" />
                            <rect
                              x="-13"
                              y="-2"
                              width={Math.max(0, Math.min(26, (gameHp / Math.max(1, state.hero.health)) * 26))}
                              height="3.5"
                              rx="1"
                              fill="#22C55E"
                            />
                          </g>
                          {state.activeTool === 'shield_dome' && shieldCooldownUi <= 0 && (
                            <circle r="28" fill="rgba(56,189,248,0.14)" stroke="#38BDF8" strokeWidth="1.6" strokeDasharray="4 2" />
                          )}
                          <g transform={`scale(${heroGamePos.facing * 0.92 * (n.flipX ? -1 : 1)} ${0.92 * (n.flipY ? -1 : 1)})`}>
                            <HeroSprite2DSvg heroStyle={state.heroStyle} color={heroBodyColor} rot={heroRot * 0.6} hurt={hurtFlash} />
                          </g>
                          {gameGizmos && state.hero.boxEnabled && (
                            <rect
                              x={state.hero.boxCenterX * 32 - (state.hero.boxSizeX * 32) / 2}
                              y={-state.hero.boxCenterY * 32 - (state.hero.boxSizeY * 32) / 2}
                              width={Math.max(8, state.hero.boxSizeX * 32)}
                              height={Math.max(8, state.hero.boxSizeY * 32)}
                              fill="none"
                              stroke="#86EFAC"
                              strokeWidth="1.2"
                            />
                          )}
                        </g>
                      );
                    }
                    if (n.kind === 'enemy') {
                      if (isGamePlaying && defeatedEnemies[n.id]) return null;
                      if (!isGamePlaying && n.id === 'enemy-1') return null;
                      const pos = isGamePlaying ? getLiveEnemyPos(n, idx, enemyOffset) : n.position;
                      const isBoss = is2DBossNode(n);
                      const enemyScale = Math.max(0.65, (n.scale.x || 0.75) * (isGamePlaying ? 1.08 : 0.95));
                      const hpData = enemyHpUi[n.id] ?? {
                        hp: get2DEnemyMaxHp(n, state.difficulty),
                        maxHp: get2DEnemyMaxHp(n, state.difficulty),
                      };
                      const showHpBar = isBoss || hpData.hp < hpData.maxHp;
                      return (
                        <g
                          key={`gm-${n.id}`}
                          transform={`translate(${pos.x} ${pos.y})`}
                          className="cursor-pointer"
                          onClick={() => setSelectedId(n.id)}
                        >
                          <g transform={`scale(${enemyScale})`}>
                            <EnemySprite2DSvg enemyStyle={state.enemyStyle} color={n.color || '#65A30D'} />
                          </g>
                          {showHpBar && (
                            <g transform={`translate(0 ${isBoss ? -52 : -34})`}>
                              {isBoss && (
                                <text
                                  x="0"
                                  y="-8"
                                  textAnchor="middle"
                                  fill="#FEF08A"
                                  fontSize="9"
                                  fontWeight="bold"
                                >
                                  BOSS
                                </text>
                              )}
                              <rect x="-24" y="-4" width="48" height="6" rx="2" fill="#111827" stroke="#FACC15" strokeWidth="1" />
                              <rect
                                x="-23"
                                y="-3"
                                width={Math.max(0, Math.min(46, (hpData.hp / Math.max(1, hpData.maxHp)) * 46))}
                                height="4"
                                rx="1"
                                fill="#DC2626"
                              />
                            </g>
                          )}
                        </g>
                      );
                    }
                    if (n.kind === 'collectible') {
                      if (isGamePlaying && collectedGems[n.id]) return null;
                      return (
                        <g
                          key={`gm-${n.id}`}
                          transform={`translate(${n.position.x} ${n.position.y})`}
                          className="cursor-pointer"
                          onClick={() => setSelectedId(n.id)}
                        >
                          <CollectibleGemSvg color={n.color || '#FACC15'} />
                        </g>
                      );
                    }
                    if (n.kind === 'spikes') {
                      return (
                        <g key={`gm-${n.id}`} transform={`translate(${n.position.x} ${n.position.y})`} className="cursor-pointer" onClick={() => setSelectedId(n.id)}>
                          <SpikesHazard2DSvg color={n.color || '#94A3B8'} />
                        </g>
                      );
                    }
                    if (n.kind === 'saw') {
                      return (
                        <g key={`gm-${n.id}`} transform={`translate(${n.position.x} ${n.position.y})`} className="cursor-pointer" onClick={() => setSelectedId(n.id)}>
                          <BuzzSawHazard2DSvg rot={enemyOffset * 130} />
                        </g>
                      );
                    }
                    if (n.kind === 'crate') {
                      if (isGamePlaying && destroyedCrates[n.id]) return null;
                      return (
                        <g key={`gm-${n.id}`} transform={`translate(${n.position.x} ${n.position.y})`} className="cursor-pointer" onClick={() => setSelectedId(n.id)}>
                          <CrateObstacle2DSvg color={n.color || '#D97706'} />
                        </g>
                      );
                    }
                    if (n.kind === 'portal') {
                      return (
                        <g
                          key={`gm-${n.id}`}
                          transform={`translate(${n.position.x} ${n.position.y})`}
                          className="cursor-pointer"
                          onClick={() => setSelectedId(n.id)}
                        >
                          <ExitPortalSvg color={n.color || '#38BDF8'} />
                        </g>
                      );
                    }
                    return null;
                  })}

                  {/* Rockets, Bombs, Explosions & Atmospheric Level VFX */}
                  {state.activeLevelMeta &&
                    Array.from({ length: 14 }).map((_, vi) => {
                      const t = enemyOffset * 0.65 + vi * 0.9;
                      const camBase = isGamePlaying ? gameCamX : 0;
                      const px = camBase + (((vi * 79 + Math.sin(t) * 28) % 680) - 340);
                      const py = (((vi * 47 - t * 24) % 340) + 340) % 340 - 170;
                      return (
                        <circle
                          key={`vfx-${vi}`}
                          cx={px}
                          cy={py}
                          r={1.6 + (vi % 3) * 0.9}
                          fill={state.activeLevelMeta?.vfx.color || '#38BDF8'}
                          opacity={0.42}
                        />
                      );
                    })}

                  {rockets.map((r) => (
                    <g key={r.id} transform={`translate(${r.x} ${r.y}) scale(${r.vx < 0 ? -1 : 1} 1)`}>
                      <rect x="-10" y="-4" width="20" height="8" rx="3" fill={r.color || '#EF4444'} stroke="#111827" strokeWidth="1.2" />
                      <polygon points="10,-4 18,0 10,4" fill="#FEF08A" />
                    </g>
                  ))}
                  {enemyShots.map((s) => (
                    <g key={s.id} transform={`translate(${s.x} ${s.y})`}>
                      <circle r={s.r + 3} fill={s.color} opacity="0.28" />
                      <circle r={s.r} fill={s.color} stroke="#FFFFFF" strokeWidth="1.4" />
                      <circle r={s.r * 0.4} fill="#FFFFFF" />
                    </g>
                  ))}
                  {bombs.map((b) => (
                    <g key={b.id} transform={`translate(${b.x} ${b.y})`}>
                      <circle r="9" fill={b.fuse < 0.6 && Math.floor(b.fuse * 12) % 2 === 0 ? '#EF4444' : '#18181B'} stroke="#EF4444" strokeWidth="2" />
                    </g>
                  ))}
                  {explosions.map((ex) => {
                    const p = 1 - ex.life / ex.maxLife;
                    return (
                      <g key={ex.id} transform={`translate(${ex.x} ${ex.y})`} opacity={Math.max(0, 1 - p)}>
                        <circle
                          r={ex.radius * (0.4 + p * 1.15)}
                          fill="none"
                          stroke="#FEF08A"
                          strokeWidth={Math.max(1, 3.5 * (1 - p))}
                        />
                        <circle r={ex.radius * (0.4 + p * 0.9)} fill="#F97316" />
                        <circle r={ex.radius * (0.2 + p * 0.55)} fill="#FEF08A" />
                      </g>
                    );
                  })}

                  {/* Olive Green Health Crate HUD (`ui_healthDisplay`) bottom-left pinned to camera */}
                  <g transform={`translate(${isGamePlaying ? gameCamX : 0} 0)`}>
                    <HealthCrateHudIcon hpPercent={(gameHp / Math.max(1, state.hero.health)) * 100} />
                  </g>
                </svg>

                {showStats && (
                  <div className="absolute top-2 right-2 w-44 rounded bg-[#1E1E1E]/90 border border-[#4B5563] p-2 text-[9.5px] font-code text-[#E5E7EB] space-y-0.5 pointer-events-none">
                    <div className="font-semibold text-white border-b border-[#374151] pb-0.5 mb-0.5">Graphics Statistics</div>
                    <div className="flex justify-between"><span>FPS:</span><span className="text-emerald-400">{fpsEstimate} ({(1000 / Math.max(1, fpsEstimate)).toFixed(1)} ms)</span></div>
                    <div className="flex justify-between"><span>Draw Calls:</span><span>{state.nodes.filter((n) => n.visible).length + rockets.length + bombs.length}</span></div>
                    <div className="flex justify-between"><span>Tris / Verts:</span><span>{state.nodes.length * 14} / {state.nodes.length * 22}</span></div>
                    <div className="flex justify-between"><span>Audio:</span><span>{muteAudio ? 'Muted' : 'Active'}</span></div>
                  </div>
                )}

                {state.activeLevelMeta && (
                  <div className="absolute top-2 left-2 rounded bg-[#111827]/85 border border-[#374151] px-2 py-0.5 text-[10px] font-code text-white pointer-events-none">
                    Lv.{state.activeLevelMeta.stageNumber}/10 · {state.activeLevelMeta.heroEvolution.rank} ·{' '}
                    <span style={{ color: state.activeLevelMeta.weapon.color }}>
                      {state.activeLevelMeta.weapon.name} ({state.activeLevelMeta.weapon.projectileCount}x)
                    </span>
                  </div>
                )}

                {isGamePlaying && (
                  <div className="absolute bottom-2 right-2 flex items-center gap-1.5 text-[10px]">
                    <span className="rounded bg-[#111827]/85 px-2 py-1 text-white font-code">
                      A/D Move · Space Jump · F Fire · B Bomb · Hits: {enemiesHit}
                    </span>
                    <button type="button" onClick={fireRocket} className="px-2 py-1 rounded bg-[#DC2626] text-white font-semibold cursor-pointer">Fire</button>
                    <button type="button" onClick={layBomb} className="px-2 py-1 rounded bg-[#374151] text-white font-semibold cursor-pointer">Bomb</button>
                  </div>
                )}
              </div>
            )}

            {bottomTab === 'animation' && (
              <div className="grid grid-cols-[198px_1fr] h-[296px]">
                <div className="border-r border-[#242424] bg-[#333333] flex flex-col">
                  <div className="flex-1 overflow-y-auto divide-y divide-[#2B2B2B] text-[10px]">
                    {currentTracks.map((tr) => (
                      <div
                        key={tr.id}
                        onClick={() => setSelectedTrackId(tr.id)}
                        className={`px-2 py-1 flex items-center justify-between gap-1 cursor-pointer ${
                          selectedTrackId === tr.id ? 'bg-[#2C5D87] text-white' : 'hover:bg-[#3D3D3D]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tr.color }} />
                          <span className="truncate">{tr.targetName} <span className="opacity-65">{tr.property}</span></span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setState((prev) => ({
                                ...prev,
                                clips: {
                                  ...prev.clips,
                                  [clipName]: prev.clips[clipName].map((x) => (x.id === tr.id ? { ...x, visible: !x.visible } : x)),
                                },
                              }));
                            }}
                            className="cursor-pointer opacity-75 hover:opacity-100"
                          >
                            {tr.visible ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                          </button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); deleteTrack(tr.id); }} className="cursor-pointer opacity-55 hover:text-red-300">
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-1.5 border-t border-[#242424] space-y-1 relative">
                    {addCurveOpen && (
                      <div className="absolute bottom-full left-1.5 right-1.5 mb-1 z-30 rounded bg-[#2B2B2B] border border-[#1E1E1E] p-1.5 space-y-1 text-[10px]">
                        <div className="grid grid-cols-2 gap-1">
                          <select value={newCurveProp} onChange={(e) => setNewCurveProp(e.target.value as 'Position' | 'Rotation' | 'Scale')} className="bg-[#383838] rounded px-1 py-0.5 text-white">
                            <option value="Position">Position</option>
                            <option value="Rotation">Rotation</option>
                            <option value="Scale">Scale</option>
                          </select>
                          <select value={newCurveAxis} onChange={(e) => setNewCurveAxis(e.target.value as 'x' | 'y' | 'z')} className="bg-[#383838] rounded px-1 py-0.5 text-white">
                            <option value="x">X</option>
                            <option value="y">Y</option>
                            <option value="z">Z</option>
                          </select>
                        </div>
                        <button type="button" onClick={addCurveTrack} className="w-full py-0.5 rounded bg-[#2563EB] text-white cursor-pointer">Add</button>
                      </div>
                    )}
                    <button type="button" onClick={() => setAddCurveOpen((v) => !v)} className="w-full py-1 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-[10px] font-medium text-white cursor-pointer">
                      Add Curve
                    </button>
                    <div className="grid grid-cols-2 gap-1 text-[10px]">
                      <button type="button" onClick={() => setAnimMode('dopesheet')} className={`py-0.5 rounded cursor-pointer ${animMode === 'dopesheet' ? 'bg-[#2563EB] text-white' : 'bg-[#2B2B2B] text-[#AAAAAA]'}`}>Dope Sheet</button>
                      <button type="button" onClick={() => setAnimMode('curves')} className={`py-0.5 rounded cursor-pointer ${animMode === 'curves' ? 'bg-[#2563EB] text-white' : 'bg-[#2B2B2B] text-[#AAAAAA]'}`}>Curves</button>
                    </div>
                  </div>
                </div>
                <div className="relative bg-[#262626] overflow-hidden flex flex-col">
                  <div className="h-5 bg-[#2F2F2F] border-b border-[#1E1E1E] px-2 flex items-center justify-between text-[9px] font-code text-[#B5B5B5]">
                    {['0:0', '0:1', '0:2', '0:3', '0:4'].map((t) => <span key={t}>{t}</span>)}
                  </div>
                  {animMode === 'curves' ? (
                    <svg
                      ref={svgCurvesRef}
                      viewBox="0 0 400 180"
                      preserveAspectRatio="none"
                      className="flex-1 w-full h-full cursor-crosshair"
                      onPointerDown={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        setAnimTime(Number((Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * 0.4).toFixed(2)));
                      }}
                      onPointerMove={handleCurvesPointerMove}
                      onPointerUp={() => { dragKfRef.current = null; }}
                      onPointerLeave={() => { dragKfRef.current = null; }}
                    >
                      {[30, 60, 90, 120, 150].map((gy) => <line key={gy} x1="0" y1={gy} x2="400" y2={gy} stroke="#363636" strokeWidth="1" />)}
                      {[0, 100, 200, 300, 400].map((gx) => <line key={gx} x1={gx} y1="0" x2={gx} y2="180" stroke="#363636" strokeWidth="1" />)}
                      <line x1="0" y1="90" x2="400" y2="90" stroke="#4D4D4D" strokeWidth="1.5" />
                      {currentTracks.filter((t) => t.visible).map((tr) => {
                        const range = tr.property === 'Rotation' ? 30 : 1.0;
                        const pts: string[] = [];
                        for (let s = 0; s <= 40; s++) {
                          const val = sampleTrack(tr, (s / 40) * 0.4);
                          pts.push(`${(s / 40) * 400},${Math.max(8, Math.min(172, 90 - (val / range) * 76))}`);
                        }
                        return (
                          <g key={tr.id}>
                            <polyline fill="none" stroke={tr.color} strokeWidth={tr.id === selectedTrackId ? 2.2 : 1.2} opacity={tr.id === selectedTrackId ? 1 : 0.65} points={pts.join(' ')} />
                            {tr.keyframes.map((k, ki) => {
                              const kx = (k.time / 0.4) * 400;
                              const ky = Math.max(8, Math.min(172, 90 - (k.value / range) * 76));
                              return (
                                <polygon
                                  key={ki}
                                  points={`${kx},${ky - 5.5} ${kx + 5.5},${ky} ${kx},${ky + 5.5} ${kx - 5.5},${ky}`}
                                  fill={tr.id === selectedTrackId ? '#FFFFFF' : tr.color}
                                  stroke="#111111"
                                  strokeWidth="1"
                                  className="cursor-move"
                                  onPointerDown={(e) => {
                                    e.stopPropagation();
                                    setSelectedTrackId(tr.id);
                                    setSelectedKf({ trackId: tr.id, kfIdx: ki });
                                    const svg = svgCurvesRef.current;
                                    if (svg) {
                                      svg.setPointerCapture?.(e.pointerId);
                                      dragKfRef.current = { trackId: tr.id, kfIdx: ki, svgRect: svg.getBoundingClientRect(), mode: 'curves' };
                                    }
                                  }}
                                />
                              );
                            })}
                          </g>
                        );
                      })}
                      <line x1={(animTime / 0.4) * 400} y1="0" x2={(animTime / 0.4) * 400} y2="180" stroke="#EF4444" strokeWidth="1.8" pointerEvents="none" />
                    </svg>
                  ) : (
                    <div
                      className="flex-1 overflow-y-auto divide-y divide-[#2F2F2F] relative"
                      onPointerMove={handleDopePointerMove}
                      onPointerUp={() => { dragKfRef.current = null; }}
                      onPointerLeave={() => { dragKfRef.current = null; }}
                    >
                      <div className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#EF4444] z-10" style={{ left: `${(animTime / 0.4) * 100}%` }} />
                      {currentTracks.map((tr) => (
                        <div key={tr.id} className="relative h-6 px-2 flex items-center">
                          {tr.keyframes.map((k, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                const row = e.currentTarget.parentElement;
                                if (row) dragKfRef.current = { trackId: tr.id, kfIdx: idx, svgRect: row.getBoundingClientRect(), mode: 'dopesheet' };
                              }}
                              style={{ left: `${(k.time / 0.4) * 94 + 2}%`, backgroundColor: tr.color }}
                              className="absolute w-2.5 h-2.5 rotate-45 border border-black cursor-ew-resize"
                            />
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {bottomTab === 'animator' && (
              <UnityAnimatorPanel
                activeClip={clipName}
                animTime={animTime}
                speedParam={animSpeedParam}
                onSpeedChange={setAnimSpeedParam}
                onSelectClip={(c) => {
                  setClipName(c);
                  setAnimPlaying(true);
                  addLog(`Animator state → ${c}`);
                }}
                onTriggerJump={() => {
                  setClipName('Jump');
                  setAnimPlaying(true);
                  playSynthSfx('jump', state.hero.audioEnabled && !muteAudio);
                  addLog('Animator trigger → Jump');
                }}
                onTriggerShoot={() => {
                  setClipName('Shoot');
                  setAnimPlaying(true);
                  playSynthSfx('shoot', state.hero.audioEnabled && !muteAudio);
                  if (isGamePlaying) fireRocket();
                  addLog('Animator trigger → Shoot (shouting layer)');
                }}
                onTriggerDie={() => {
                  setAnimPlaying(false);
                  setHurtFlash(true);
                  window.setTimeout(() => setHurtFlash(false), 320);
                  playSynthSfx('hurt', state.hero.audioEnabled && !muteAudio);
                  addLog('Animator trigger → Death → Falling', 'warn');
                }}
                onOpenAnimationClip={(c) => {
                  setClipName(c);
                  setBottomTab('animation');
                }}
                onLog={(m) => addLog(m)}
              />
            )}
          </div>
        </div>

        {/* MIDDLE COLUMN: Hierarchy + Project (Favorites, Assets, Scripts, Sprites) */}
        <div className="flex flex-col gap-1 min-w-0">
          <div className="bg-[#383838] border border-[#252525] flex flex-col h-[312px]">
            <div className="bg-[#2F2F2F] px-2 py-1 flex items-center justify-between text-[11px] border-b border-[#242424]">
              <span className="font-semibold text-white">Hierarchy</span>
              <div className="relative">
                <button type="button" onClick={() => setCreateMenuOpen((v) => !v)} className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-[10px] text-white cursor-pointer">
                  <Plus className="w-3 h-3" /><span>Create</span>
                </button>
                {createMenuOpen && (
                  <div onMouseLeave={() => setCreateMenuOpen(false)} className="absolute right-0 top-full mt-1 z-40 w-44 rounded bg-[#2B2B2B] border border-[#1E1E1E] shadow-xl p-1 text-[11px]">
                    <button type="button" onClick={() => addNode('ufo_platform', 'env_PlatformUfo')} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">+ UFO Platform</button>
                    <button type="button" onClick={() => addNode('bridge', 'env_PlatformBridge')} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">+ Cyan Bridge</button>
                    <button type="button" onClick={() => addNode('platform', 'env_PlatformTop')} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">+ Top Platform</button>
                    <button type="button" onClick={() => addNode('tower', 'env_TowerFull')} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">+ Stone Tower</button>
                    <button type="button" onClick={() => addNode('enemy', 'char_enemy_alienShip', 'spawners')} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">+ Alien Enemy</button>
                    <button type="button" onClick={() => addNode('camera', 'customCamera', null)} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">+ Camera</button>
                    <button type="button" onClick={() => addNode('light', 'sceneLight2D', null)} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">+ 2D Light</button>
                  </div>
                )}
              </div>
            </div>
            <div className="p-1.5 border-b border-[#2B2B2B] relative">
              <Search className="w-3 h-3 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={hierarchySearch} onChange={(e) => setHierarchySearch(e.target.value)} placeholder="Search..." className="w-full pl-6 pr-2 py-0.5 rounded bg-[#262626] border border-[#4A4A4A] text-[10px] text-white outline-none" />
            </div>
            <div className="flex-1 overflow-y-auto p-1 text-[10.5px] space-y-0.5">
              {rootNodes.map((node) => {
                const children = state.nodes.filter((c) => c.parentId === node.id);
                const exp = expandedIds.has(node.id);
                return (
                  <div key={node.id}>
                    <div
                      onClick={() => setSelectedId(node.id)}
                      className={`group flex items-center justify-between gap-1 px-1.5 py-0.5 rounded cursor-pointer ${
                        selectedId === node.id ? 'bg-[#2C5D87] text-white' : 'hover:bg-[#444444] text-[#93C5FD]'
                      }`}
                    >
                      <div className="flex items-center gap-1 min-w-0">
                        {children.length > 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setExpandedIds((prev) => {
                                const n = new Set(prev);
                                if (n.has(node.id)) n.delete(node.id);
                                else n.add(node.id);
                                return n;
                              });
                            }}
                            className="cursor-pointer"
                          >
                            {exp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                          </button>
                        ) : <span className="w-3" />}
                        {node.kind === 'camera' && <Camera className="w-3 h-3 text-sky-300 shrink-0" />}
                        {node.kind === 'light' && <Sun className="w-3 h-3 text-amber-300 shrink-0" />}
                        {node.kind === 'audio' && <Volume2 className="w-3 h-3 text-amber-200 shrink-0" />}
                        <span className={`truncate ${node.visible ? '' : 'line-through opacity-45'}`}>{node.name}</span>
                      </div>
                      <button type="button" onClick={(e) => { e.stopPropagation(); deleteNode(node.id); }} className="opacity-0 group-hover:opacity-100 hover:text-red-300 cursor-pointer">
                        <Trash2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                    {exp && children.map((ch) => (
                      <div
                        key={ch.id}
                        onClick={() => setSelectedId(ch.id)}
                        className={`group flex items-center justify-between gap-1 pl-6 pr-1.5 py-0.5 rounded cursor-pointer ${
                          selectedId === ch.id ? 'bg-[#2C5D87] text-white font-medium' : 'hover:bg-[#444444] text-[#D1D5DB]'
                        }`}
                      >
                        <span className={`truncate ${ch.visible ? '' : 'line-through opacity-45'}`}>{ch.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button type="button" onClick={(e) => { e.stopPropagation(); updateNode(ch.id, { visible: !ch.visible }); }} className="opacity-65 hover:opacity-100 cursor-pointer">
                            {ch.visible ? <Eye className="w-2.5 h-2.5" /> : <EyeOff className="w-2.5 h-2.5" />}
                          </button>
                          {ch.kind !== 'part' && (
                            <button type="button" onClick={(e) => { e.stopPropagation(); deleteNode(ch.id); }} className="opacity-0 group-hover:opacity-100 hover:text-red-300 cursor-pointer">
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Project / Versioning / Console panel matching Unity */}
          <div className="bg-[#383838] border border-[#252525] flex flex-col h-[346px]">
            <div className="bg-[#2F2F2F] px-2 py-1 flex items-center gap-2 text-[11px] border-b border-[#242424]">
              {(['project', 'versioning', 'console'] as ProjectTab[]).map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setProjectTab(pt)}
                  className={`capitalize px-1.5 py-0.5 rounded-t inline-flex items-center gap-1 cursor-pointer ${projectTab === pt ? 'bg-[#3F3F3F] text-white font-semibold' : 'text-[#9E9E9E]'}`}
                >
                  {pt === 'console' && <Terminal className="w-3 h-3" />}
                  {pt}
                  {pt === 'console' && logs.length > 0 && (
                    <span className="text-[9px] font-code bg-[#4B5563] text-white rounded px-1">{logs.length}</span>
                  )}
                </button>
              ))}
            </div>
            {projectTab === 'project' ? (
              <div className="grid grid-cols-[106px_1fr] flex-1 overflow-hidden text-[10px]">
                <div className="border-r border-[#242424] bg-[#333333] p-1 overflow-y-auto space-y-0.5">
                  <div className="text-[#EAB308] font-semibold px-1 text-[9px]">Favorites</div>
                  {['All Materials', 'All Models', 'All Prefabs', 'All Scripts'].map((fv) => (
                    <button
                      key={fv}
                      type="button"
                      onClick={() => setSelectedFolder(fv === 'All Scripts' ? 'scripts' : 'env')}
                      className="w-full text-left px-2 py-0.5 rounded hover:bg-[#444444] text-[9px] text-[#D1D5DB] truncate cursor-pointer"
                    >
                      {fv}
                    </button>
                  ))}
                  <div className="text-[#9CA3AF] font-semibold px-1 pt-1 text-[9px]">Assets</div>
                  {PROJECT_ASSET_FOLDERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFolder(f.id)}
                      className={`w-full flex items-center gap-1 px-1.5 py-0.5 rounded text-left cursor-pointer ${
                        selectedFolder === f.id ? 'bg-[#2C5D87] text-white' : 'hover:bg-[#444444]'
                      }`}
                    >
                      <Folder className={`w-2.5 h-2.5 shrink-0 ${f.id === 'scripts' ? 'text-sky-300' : 'text-amber-300'}`} />
                      <span className="truncate">{f.label}</span>
                    </button>
                  ))}
                </div>
                <div className="p-1.5 overflow-y-auto space-y-0.5 bg-[#2B2B2B]">
                  {selectedFolder === 'scripts' ? (
                    <>
                      <div className="text-[9px] text-[#9CA3AF] mb-1">Assets &gt; Scripts ({PROJECT_SCRIPTS.length})</div>
                      {PROJECT_SCRIPTS.map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setSelectedScriptId(sc.id);
                            setStatusMsg(`${sc.name}.cs · ${sc.summary}`);
                          }}
                          className={`w-full flex items-center gap-1.5 text-left px-1.5 py-0.5 rounded text-[10px] truncate cursor-pointer ${
                            selectedScriptId === sc.id ? 'bg-[#2C5D87] text-white' : 'hover:bg-[#383838] text-[#D4D4D4]'
                          }`}
                        >
                          <FileCode2 className="w-2.5 h-2.5 text-sky-300 shrink-0" />
                          <span className="truncate">{sc.name}</span>
                        </button>
                      ))}
                      {activeScript && (
                        <div className="mt-2 p-1.5 rounded bg-[#1F242B] border border-[#3B424D] text-[9px] text-[#BFDBFE] space-y-1.5">
                          <div>{activeScript.summary}</div>
                          {selectedNode && (
                            <button
                              type="button"
                              onClick={() => {
                                const cur = selectedNode.attachedScripts || [];
                                if (!cur.includes(activeScript.name)) {
                                  updateNode(selectedNode.id, { attachedScripts: [...cur, activeScript.name] }, true);
                                  addLog(`Attached ${activeScript.name}.cs to ${selectedNode.name}`);
                                }
                              }}
                              className="w-full py-0.5 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                            >
                              Attach to {selectedNode.name}
                            </button>
                          )}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="text-[9px] text-[#9CA3AF] mb-1">Click to spawn:</div>
                      {activeFolder.items.map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => {
                            if (it.kind === 'hero') {
                              updateNode('hero', { visible: true });
                              setSelectedId('hero');
                              setStatusMsg('Focused Bean Man (hero)');
                            } else {
                              addNode(
                                it.kind === 'prop' ? 'platform' : it.kind,
                                it.name,
                                it.kind === 'enemy' ? 'spawners' : 'foregrounds'
                              );
                            }
                          }}
                          className="w-full text-left px-1.5 py-1 rounded bg-[#383838] hover:bg-[#2C5D87] text-[10px] text-white truncate cursor-pointer"
                        >
                          {it.name}
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </div>
            ) : projectTab === 'versioning' ? (
              <div className="flex-1 p-2 flex flex-col gap-2 bg-[#2B2B2B] text-[10px] overflow-hidden">
                <div className="flex gap-1">
                  <input value={snapLabel} onChange={(e) => setSnapLabel(e.target.value)} placeholder="Snapshot name..." className="flex-1 min-w-0 bg-[#383838] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-white outline-none" />
                  <button type="button" onClick={saveSnapshot} className="px-2 py-0.5 rounded bg-[#2563EB] text-white font-semibold cursor-pointer">Save</button>
                </div>
                <div className="flex-1 overflow-y-auto space-y-1">
                  {snapshots.length === 0 ? (
                    <div className="text-[#9CA3AF] text-center py-6">No saved versions yet.</div>
                  ) : (
                    snapshots.map((sn) => (
                      <div key={sn.id} className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-[#383838]">
                        <div className="min-w-0">
                          <div className="text-white font-medium truncate">{sn.label}</div>
                          <div className="text-[9px] text-[#9CA3AF]">{sn.createdAt}</div>
                        </div>
                        <button type="button" onClick={() => { pushUndo(); setState(clone2DState(sn.state)); addLog(`Restored snapshot "${sn.label}"`); }} className="px-1.5 py-0.5 rounded bg-[#2C5D87] text-white cursor-pointer">Restore</button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col bg-[#262626] text-[10px] overflow-hidden">
                <div className="px-2 py-1 bg-[#303030] border-b border-[#1E1E1E] flex items-center justify-between gap-1 text-[9.5px]">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setLogs([])} className="px-1.5 py-0.5 rounded bg-[#464646] hover:bg-[#5A5A5A] text-white cursor-pointer">Clear</button>
                    <button type="button" onClick={() => setLogCollapse((v) => !v)} className={`px-1.5 py-0.5 rounded cursor-pointer ${logCollapse ? 'bg-[#2563EB] text-white' : 'bg-[#464646] text-[#D1D5DB]'}`}>Collapse</button>
                  </div>
                  <div className="flex items-center gap-1">
                    {(['all', 'info', 'warn', 'error'] as const).map((lv) => (
                      <button
                        key={lv}
                        type="button"
                        onClick={() => setLogFilter(lv)}
                        className={`px-1 py-0.5 rounded capitalize cursor-pointer ${logFilter === lv ? 'bg-[#2C5D87] text-white' : 'text-[#9CA3AF]'}`}
                      >
                        {lv}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto divide-y divide-[#2F2F2F] font-code">
                  {logs
                    .filter((l) => logFilter === 'all' || l.level === logFilter)
                    .filter((l, idx, arr) => !logCollapse || arr.findIndex((x) => x.message === l.message && x.level === l.level) === idx)
                    .map((l) => (
                      <div key={l.id} className={`px-2 py-1 flex items-start justify-between gap-2 ${l.level === 'error' ? 'text-red-300' : l.level === 'warn' ? 'text-amber-300' : 'text-[#D4D4D4]'}`}>
                        <span className="break-words min-w-0">
                          <span className="opacity-50 mr-1.5">[{l.time}]</span>
                          {l.message}
                        </span>
                        {l.count > 1 && <span className="shrink-0 bg-[#4B5563] text-white rounded px-1 text-[8.5px]">{l.count}</span>}
                      </div>
                    ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Full Unity 2D Inspector + Checkerboard Preview */}
        <div className="bg-[#383838] border border-[#252525] flex flex-col h-[662px]">
          <div className="bg-[#2F2F2F] px-2 py-1 flex items-center justify-between text-[11px] border-b border-[#242424]">
            <div className="flex items-center gap-2">
              {(['inspector', 'navigation'] as RightTab[]).map((rt) => (
                <button
                  key={rt}
                  type="button"
                  onClick={() => setRightTab(rt)}
                  className={`capitalize px-1.5 py-0.5 rounded-t cursor-pointer ${rightTab === rt ? 'bg-[#3F3F3F] text-white font-semibold' : 'text-[#9E9E9E]'}`}
                >
                  {rt}
                </button>
              ))}
            </div>
            {rightTab === 'inspector' && selectedNode && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={inspectorLocked ? 'Unlock Inspector' : 'Lock Inspector'}
                  onClick={() => setInspectorLocked((v) => !v)}
                  className={`p-0.5 rounded cursor-pointer ${inspectorLocked ? 'bg-[#2563EB] text-white' : 'hover:text-white'}`}
                >
                  {inspectorLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                </button>
                <button type="button" title="Duplicate (Ctrl+D)" onClick={() => duplicateNode(selectedNode.id)} className="p-0.5 hover:text-white cursor-pointer"><Copy className="w-3 h-3" /></button>
                <button type="button" title="Delete (Del)" onClick={() => deleteNode(selectedNode.id)} className="p-0.5 hover:text-red-400 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
              </div>
            )}
          </div>

          {rightTab === 'navigation' ? (
            <div className="flex-1 overflow-y-auto p-3 space-y-3 text-[10px]">
              <div className="bg-[#313131] rounded p-2.5 space-y-2 border border-[#262626]">
                <div className="font-semibold text-white">Enemy Patrol Navigation 2D</div>
                <label className="grid grid-cols-[1fr_72px] items-center gap-1">
                  <span className="text-[#BDBDBD]">Patrol Radius</span>
                  <input type="number" min={0} max={220} value={patrolRange} onChange={(e) => setPatrolRange(Math.max(0, Math.min(220, Number(e.target.value) || 0)))} className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 font-code text-right text-white" />
                </label>
                <label className="grid grid-cols-[1fr_72px] items-center gap-1">
                  <span className="text-[#BDBDBD]">Patrol Speed</span>
                  <input type="number" step={0.1} min={0} max={6} value={enemySpeed} onChange={(e) => setEnemySpeed(Math.max(0, Math.min(6, Number(e.target.value) || 0)))} className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 font-code text-right text-white" />
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer pt-1">
                  <input type="checkbox" checked={respawnEnemies} onChange={(e) => setRespawnEnemies(e.target.checked)} />
                  <span>Auto-Respawn Defeated Enemies</span>
                </label>
              </div>
            </div>
          ) : (
            selectedNode && (
              <div className="flex-1 overflow-y-auto p-2 space-y-2 text-[10px]">
                {/* Header */}
                <div className="bg-[#313131] rounded p-2 space-y-1.5 border border-[#262626]">
                  <div className="flex items-center gap-1.5">
                    <input type="checkbox" checked={selectedNode.visible} onChange={(e) => updateNode(selectedNode.id, { visible: e.target.checked })} className="accent-[#38BDF8]" />
                    <input value={selectedNode.name} onChange={(e) => updateNode(selectedNode.id, { name: e.target.value })} className="flex-1 min-w-0 bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-white font-semibold" />
                    <label className="flex items-center gap-1 text-[9px] text-[#BDBDBD]">
                      <input type="checkbox" checked={Boolean(selectedNode.isStatic)} onChange={(e) => updateNode(selectedNode.id, { isStatic: e.target.checked })} />
                      Static
                    </label>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[9px]">
                    <label className="flex items-center gap-1">
                      <span className="text-[#9E9E9E]">Tag</span>
                      <input value={selectedNode.tag || 'ground'} onChange={(e) => updateNode(selectedNode.id, { tag: e.target.value })} className="flex-1 min-w-0 bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-white" />
                    </label>
                    <label className="flex items-center gap-1">
                      <span className="text-[#9E9E9E]">Layer</span>
                      <input value={selectedNode.layer || 'Ground'} onChange={(e) => updateNode(selectedNode.id, { layer: e.target.value })} className="flex-1 min-w-0 bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-white" />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-1 pt-0.5 text-[9px]">
                    <button type="button" onClick={() => setStatusMsg(`Prefab selected: ${selectedNode.name}`)} className="py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer">Select</button>
                    <button type="button" onClick={handleReset} className="py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer">Revert</button>
                    <button type="button" onClick={saveSnapshot} className="py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-white cursor-pointer">Apply</button>
                  </div>
                </div>

                {/* Transform */}
                <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">Transform</span>
                    <button
                      type="button"
                      onClick={() => {
                        updateNode(selectedNode.id, { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1 } }, true);
                        addLog(`Reset Transform on ${selectedNode.name}`);
                      }}
                      className="text-[9px] text-[#9CA3AF] hover:text-white inline-flex items-center gap-0.5 cursor-pointer"
                      title="Reset Transform"
                    >
                      <RotateCcw className="w-2.5 h-2.5" /> Reset
                    </button>
                  </div>
                  {(['position', 'rotation', 'scale'] as const).map((prop) => (
                    <div key={prop} className="grid grid-cols-[44px_1fr_1fr_1fr] gap-1 items-center">
                      <span className="capitalize text-[#BDBDBD]">{prop}</span>
                      {(['x', 'y', 'z'] as const).map((ax) => (
                        <input
                          key={ax}
                          type="number"
                          step={prop === 'rotation' ? 1 : 0.1}
                          value={selectedNode[prop][ax]}
                          onChange={(e) => updateNode(selectedNode.id, { [prop]: { ...selectedNode[prop], [ax]: Number(e.target.value) } })}
                          className="w-full bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code tabular-nums text-[9px] text-white"
                        />
                      ))}
                    </div>
                  ))}
                </div>

                {/* Sprite Renderer & Sprite Import Settings */}
                <div className="bg-[#313131] rounded p-2 space-y-1.5 border border-[#262626]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">✓ Sprite Renderer</span>
                    <button
                      type="button"
                      onClick={() => setTopTab('spriteEditor')}
                      className="px-1.5 py-0.5 rounded bg-[#2C5D87] hover:bg-[#3670A3] text-[9px] text-white font-medium cursor-pointer"
                    >
                      Sprite Editor
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#BDBDBD]">Sprite</span>
                    <span className="px-1.5 py-0.5 rounded bg-[#262626] border border-[#4A4A4A] text-white truncate max-w-[165px]">
                      {selectedNode.spriteName || selectedNode.name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#BDBDBD]">Color</span>
                    <div className="flex items-center gap-1 flex-1 justify-end">
                      <input
                        type="color"
                        value={selectedNode.color || '#FFFFFF'}
                        onChange={(e) => updateNode(selectedNode.id, { color: e.target.value })}
                        className="w-full max-w-[130px] h-5 rounded border border-[#4A4A4A] bg-transparent cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#BDBDBD]">Material</span>
                    <select
                      value={selectedNode.materialName || 'Sprites-Default'}
                      onChange={(e) => {
                        const val = e.target.value;
                        const mat = project.materials.find((x) => x.name === val);
                        updateNode(selectedNode.id, {
                          materialName: val,
                          ...(mat ? { color: mat.baseColor } : {}),
                        });
                      }}
                      className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-[9px] text-white max-w-[155px]"
                    >
                      <option value="Sprites-Default">Sprites-Default</option>
                      {project.materials.map((m) => (
                        <option key={m.id} value={m.name}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#BDBDBD]">Sorting Layer</span>
                    <select
                      value={selectedNode.sortingLayer || 'Foreground'}
                      onChange={(e) => updateNode(selectedNode.id, { sortingLayer: e.target.value })}
                      className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-[9px] text-white"
                    >
                      {sortingLayers.map((sl) => (
                        <option key={sl} value={sl}>{sl}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      value={newSortingLayerName}
                      onChange={(e) => setNewSortingLayerName(e.target.value)}
                      placeholder="New sorting layer..."
                      className="flex-1 min-w-0 bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 text-[9px] text-white"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newSortingLayerName.trim();
                        if (!clean || sortingLayers.includes(clean)) return;
                        setSortingLayers((prev) => [...prev, clean]);
                        updateNode(selectedNode.id, { sortingLayer: clean });
                        setNewSortingLayerName('');
                        addLog(`Added Sorting Layer "${clean}"`);
                      }}
                      className="px-1.5 py-0.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] text-[9px] text-white cursor-pointer"
                    >
                      + Layer
                    </button>
                  </div>
                  <label className="grid grid-cols-[1fr_80px] items-center gap-1">
                    <span className="text-[#BDBDBD]">Order in Layer</span>
                    <input
                      type="number"
                      value={selectedNode.orderInLayer ?? 1}
                      onChange={(e) => updateNode(selectedNode.id, { orderInLayer: Number(e.target.value) })}
                      className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 font-code text-right text-white"
                    />
                  </label>
                  <div className="grid grid-cols-2 gap-1 pt-0.5 text-[9px]">
                    <label className="flex items-center justify-between gap-1">
                      <span className="text-[#9E9E9E]">PPU</span>
                      <input
                        type="number"
                        min={1}
                        max={512}
                        value={selectedNode.pixelsPerUnit ?? 100}
                        onChange={(e) => updateNode(selectedNode.id, { pixelsPerUnit: Math.max(1, Number(e.target.value) || 100) })}
                        className="w-12 bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-right text-white"
                      />
                    </label>
                    <select
                      value={selectedNode.filterMode || 'Bilinear'}
                      onChange={(e) => updateNode(selectedNode.id, { filterMode: e.target.value as 'Bilinear' | 'Point' | 'Trilinear' })}
                      className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-white"
                      title="Texture Filter Mode"
                    >
                      <option value="Point">Point (Pixel)</option>
                      <option value="Bilinear">Bilinear</option>
                      <option value="Trilinear">Trilinear</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[#BDBDBD]">Flip</span>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input type="checkbox" checked={Boolean(selectedNode.flipX)} onChange={(e) => updateNode(selectedNode.id, { flipX: e.target.checked })} />
                        X
                      </label>
                      <label className="flex items-center gap-1 cursor-pointer">
                        <input type="checkbox" checked={Boolean(selectedNode.flipY)} onChange={(e) => updateNode(selectedNode.id, { flipY: e.target.checked })} />
                        Y
                      </label>
                    </div>
                  </div>
                </div>

                {/* Polygon Collider 2D w/ Edit Collider + Physics Material 2D! */}
                {!isHeroOrPartSelected && (
                  <div className="bg-[#313131] rounded p-2 space-y-1.5 border border-[#262626]">
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 font-semibold text-white cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedNode.polygonCollider !== false}
                          onChange={(e) => updateNode(selectedNode.id, { polygonCollider: e.target.checked })}
                        />
                        <span>Polygon Collider 2D</span>
                      </label>
                      {selectedNode.kind === 'ufo_platform' && (
                        <button
                          type="button"
                          onClick={() => {
                            setTopTab('scene');
                            setEditColliderMode((v) => !v);
                          }}
                          className={`px-1.5 py-0.5 rounded text-[9px] font-medium cursor-pointer ${
                            editColliderMode ? 'bg-[#22C55E] text-[#111827]' : 'bg-[#464646] hover:bg-[#5A5A5A] text-white'
                          }`}
                        >
                          Edit Collider
                        </button>
                      )}
                    </div>
                    <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-[#BDBDBD]">Is Trigger</span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedNode.polygonIsTrigger)}
                        onChange={(e) => updateNode(selectedNode.id, { polygonIsTrigger: e.target.checked })}
                      />
                    </label>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#BDBDBD]">Material</span>
                      <select
                        value={selectedNode.physicsMaterial || 'None (Physics Material 2D)'}
                        onChange={(e) => {
                          updateNode(selectedNode.id, { physicsMaterial: e.target.value }, true);
                          addLog(`Physics Material 2D → ${e.target.value}`);
                        }}
                        className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-[9px] text-white max-w-[155px]"
                      >
                        {PHYSICS_MATERIALS_2D.map((pm) => (
                          <option key={pm.id} value={pm.id}>{pm.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="text-[9px] text-[#9E9E9E] pt-0.5 flex items-center justify-between">
                      <span>
                        {selectedNode.kind === 'ufo_platform'
                          ? `${(selectedNode.colliderVertices || DEFAULT_UFO_COLLIDER_VERTS).length} verts · 10 tris`
                          : '4 verts · 2 tris'}
                      </span>
                      {selectedNode.kind === 'ufo_platform' && selectedNode.colliderVertices && (
                        <button
                          type="button"
                          onClick={() => updateNode(selectedNode.id, { colliderVertices: undefined }, true)}
                          className="text-sky-300 hover:underline cursor-pointer"
                        >
                          Reset Verts
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Full Bean Man Components when hero or a part is selected (matching screenshot!) */}
                {isHeroOrPartSelected && (
                  <>
                    <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                      <div className="font-semibold text-white">✓ Player Control (Script)</div>
                      {([
                        ['moveForce', 'Move Force'],
                        ['maxSpeed', 'Max Speed'],
                        ['jumpForce', 'Jump Force'],
                        ['tauntProbability', 'Taunt Probability'],
                        ['tauntDelay', 'Taunt Delay'],
                      ] as const).map(([k, lbl]) => (
                        <label key={k} className="grid grid-cols-[1fr_76px] items-center gap-1">
                          <span className="text-[#BDBDBD]">{lbl}</span>
                          <input type="number" value={state.hero[k]} onChange={(e) => updateHero({ [k]: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 font-code text-right text-white" />
                        </label>
                      ))}
                    </div>
                    <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                      <div className="font-semibold text-white">Rigidbody 2D</div>
                      {([
                        ['mass', 'Mass', 0.1],
                        ['linearDrag', 'Linear Drag', 0.05],
                        ['angularDrag', 'Angular Drag', 0.01],
                        ['gravityScale', 'Gravity Scale', 0.1],
                      ] as const).map(([k, lbl, step]) => (
                        <label key={k} className="grid grid-cols-[1fr_76px] items-center gap-1">
                          <span className="text-[#BDBDBD]">{lbl}</span>
                          <input type="number" step={step} value={state.hero[k]} onChange={(e) => updateHero({ [k]: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 font-code text-right text-white" />
                        </label>
                      ))}
                      <div className="flex items-center justify-between pt-0.5">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={state.hero.fixedAngle} onChange={(e) => updateHero({ fixedAngle: e.target.checked })} />
                          Fixed Angle
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={state.hero.isKinematic} onChange={(e) => updateHero({ isKinematic: e.target.checked })} />
                          Is Kinematic
                        </label>
                      </div>
                      <label className="grid grid-cols-[1fr_110px] items-center gap-1">
                        <span className="text-[#BDBDBD]">Interpolate</span>
                        <select value={state.hero.interpolate} onChange={(e) => updateHero({ interpolate: e.target.value })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-[9px] text-white">
                          <option value="None">None</option>
                          <option value="Interpolate">Interpolate</option>
                          <option value="Extrapolate">Extrapolate</option>
                        </select>
                      </label>
                      <label className="grid grid-cols-[1fr_110px] items-center gap-1">
                        <span className="text-[#BDBDBD]">Sleeping Mode</span>
                        <select value={state.hero.sleepingMode} onChange={(e) => updateHero({ sleepingMode: e.target.value })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-[9px] text-white">
                          <option value="Never Sleep">Never Sleep</option>
                          <option value="Start Awake">Start Awake</option>
                          <option value="Start Asleep">Start Asleep</option>
                        </select>
                      </label>
                      <label className="grid grid-cols-[1fr_110px] items-center gap-1">
                        <span className="text-[#BDBDBD]">Collision Detect</span>
                        <select value={state.hero.collisionDetection} onChange={(e) => updateHero({ collisionDetection: e.target.value })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-[9px] text-white">
                          <option value="Discrete">Discrete</option>
                          <option value="Continuous">Continuous</option>
                        </select>
                      </label>
                    </div>
                    <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                      <label className="flex items-center gap-1.5 font-semibold text-white cursor-pointer">
                        <input type="checkbox" checked={state.hero.boxEnabled} onChange={(e) => updateHero({ boxEnabled: e.target.checked })} />
                        <span>Box Collider 2D</span>
                      </label>
                      <div className="grid grid-cols-[44px_1fr_1fr] gap-1 items-center">
                        <span className="text-[#BDBDBD]">Size</span>
                        <input type="number" step={0.05} value={state.hero.boxSizeX} onChange={(e) => updateHero({ boxSizeX: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white" />
                        <input type="number" step={0.05} value={state.hero.boxSizeY} onChange={(e) => updateHero({ boxSizeY: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white" />
                      </div>
                      <div className="grid grid-cols-[44px_1fr_1fr] gap-1 items-center">
                        <span className="text-[#BDBDBD]">Center</span>
                        <input type="number" step={0.05} value={state.hero.boxCenterX} onChange={(e) => updateHero({ boxCenterX: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white" />
                        <input type="number" step={0.05} value={state.hero.boxCenterY} onChange={(e) => updateHero({ boxCenterY: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white" />
                      </div>
                    </div>
                    <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                      <label className="flex items-center gap-1.5 font-semibold text-white cursor-pointer">
                        <input type="checkbox" checked={state.hero.circleEnabled} onChange={(e) => updateHero({ circleEnabled: e.target.checked })} />
                        <span>Circle Collider 2D</span>
                      </label>
                      <label className="grid grid-cols-[44px_1fr] items-center gap-1">
                        <span className="text-[#BDBDBD]">Radius</span>
                        <input type="number" step={0.02} value={state.hero.circleRadius} onChange={(e) => updateHero({ circleRadius: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 font-code text-white" />
                      </label>
                      <div className="grid grid-cols-[44px_1fr_1fr] gap-1 items-center">
                        <span className="text-[#BDBDBD]">Center</span>
                        <input type="number" step={0.05} value={state.hero.circleCenterX} onChange={(e) => updateHero({ circleCenterX: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white" />
                        <input type="number" step={0.05} value={state.hero.circleCenterY} onChange={(e) => updateHero({ circleCenterY: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 font-code text-white" />
                      </div>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span className="text-[#BDBDBD]">Is Trigger</span>
                        <input type="checkbox" checked={state.hero.circleIsTrigger} onChange={(e) => updateHero({ circleIsTrigger: e.target.checked })} />
                      </label>
                    </div>
                    <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                      <div className="font-semibold text-white">✓ Animator</div>
                      <div className="flex justify-between text-[#BDBDBD]">
                        <span>Controller</span>
                        <span className="text-white">{state.hero.animatorController}</span>
                      </div>
                      <div className="flex justify-between pt-0.5">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={state.hero.applyRootMotion} onChange={(e) => updateHero({ applyRootMotion: e.target.checked })} />
                          Root Motion
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input type="checkbox" checked={state.hero.animatePhysics} onChange={(e) => updateHero({ animatePhysics: e.target.checked })} />
                          Animate Physics
                        </label>
                      </div>
                      <label className="grid grid-cols-[1fr_110px] items-center gap-1">
                        <span className="text-[#BDBDBD]">Culling Mode</span>
                        <select value={state.hero.cullingMode} onChange={(e) => updateHero({ cullingMode: e.target.value })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1 py-0.5 text-[9px] text-white">
                          <option value="Always Animate">Always Animate</option>
                          <option value="Based On Renderers">Based On Renderers</option>
                        </select>
                      </label>
                    </div>
                    <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                      <div className="font-semibold text-white">✓ Player Health (Script)</div>
                      {([
                        ['health', 'Health'],
                        ['repeatDamagePeriod', 'Repeat Damage Period'],
                        ['hurtForce', 'Hurt Force'],
                        ['damageAmount', 'Damage Amount'],
                      ] as const).map(([k, lbl]) => (
                        <label key={k} className="grid grid-cols-[1fr_68px] items-center gap-1">
                          <span className="text-[#BDBDBD]">{lbl}</span>
                          <input type="number" step={k === 'repeatDamagePeriod' ? 0.05 : 1} value={state.hero[k]} onChange={(e) => updateHero({ [k]: Number(e.target.value) })} className="bg-[#262626] border border-[#4A4A4A] rounded px-1.5 py-0.5 font-code text-right text-white" />
                        </label>
                      ))}
                    </div>
                    <div className="bg-[#313131] rounded p-2 space-y-1 border border-[#262626]">
                      <label className="flex items-center gap-1.5 font-semibold text-white cursor-pointer">
                        <input type="checkbox" checked={state.hero.layBombsEnabled} onChange={(e) => updateHero({ layBombsEnabled: e.target.checked })} />
                        <span>Lay Bombs (Script)</span>
                      </label>
                      <label className="flex items-center gap-1.5 font-semibold text-white cursor-pointer">
                        <input type="checkbox" checked={state.hero.audioEnabled} onChange={(e) => updateHero({ audioEnabled: e.target.checked })} />
                        <span>Audio Source</span>
                      </label>
                    </div>
                  </>
                )}

                {/* Dynamically added components on non-hero GameObjects */}
                {!isHeroOrPartSelected && selectedNode.hasRigidbody2D && (
                  <div className="bg-[#313131] rounded p-2 flex items-center justify-between border border-[#262626]">
                    <span className="font-semibold text-white">✓ Rigidbody 2D</span>
                    <button type="button" onClick={() => updateNode(selectedNode.id, { hasRigidbody2D: false }, true)} className="text-[9px] text-red-300 hover:text-red-200 cursor-pointer">Remove</button>
                  </div>
                )}
                {!isHeroOrPartSelected && selectedNode.hasBoxCollider2D && (
                  <div className="bg-[#313131] rounded p-2 flex items-center justify-between border border-[#262626]">
                    <span className="font-semibold text-white">✓ Box Collider 2D</span>
                    <button type="button" onClick={() => updateNode(selectedNode.id, { hasBoxCollider2D: false }, true)} className="text-[9px] text-red-300 hover:text-red-200 cursor-pointer">Remove</button>
                  </div>
                )}
                {!isHeroOrPartSelected && selectedNode.hasCircleCollider2D && (
                  <div className="bg-[#313131] rounded p-2 flex items-center justify-between border border-[#262626]">
                    <span className="font-semibold text-white">✓ Circle Collider 2D</span>
                    <button type="button" onClick={() => updateNode(selectedNode.id, { hasCircleCollider2D: false }, true)} className="text-[9px] text-red-300 hover:text-red-200 cursor-pointer">Remove</button>
                  </div>
                )}
                {!isHeroOrPartSelected && selectedNode.hasEdgeCollider2D && (
                  <div className="bg-[#313131] rounded p-2 flex items-center justify-between border border-[#262626]">
                    <span className="font-semibold text-white">✓ Edge Collider 2D</span>
                    <button type="button" onClick={() => updateNode(selectedNode.id, { hasEdgeCollider2D: false }, true)} className="text-[9px] text-red-300 hover:text-red-200 cursor-pointer">Remove</button>
                  </div>
                )}
                {!isHeroOrPartSelected && selectedNode.joint2DType && selectedNode.joint2DType !== 'none' && (
                  <div className="bg-[#313131] rounded p-2 flex items-center justify-between border border-[#262626]">
                    <span className="font-semibold text-sky-300 capitalize">✓ {selectedNode.joint2DType} Joint 2D</span>
                    <button type="button" onClick={() => updateNode(selectedNode.id, { joint2DType: 'none' }, true)} className="text-[9px] text-red-300 hover:text-red-200 cursor-pointer">Remove</button>
                  </div>
                )}
                {!isHeroOrPartSelected && selectedNode.hasAudioSource && (
                  <div className="bg-[#313131] rounded p-2 flex items-center justify-between border border-[#262626]">
                    <span className="font-semibold text-white">✓ Audio Source</span>
                    <button type="button" onClick={() => updateNode(selectedNode.id, { hasAudioSource: false }, true)} className="text-[9px] text-red-300 hover:text-red-200 cursor-pointer">Remove</button>
                  </div>
                )}
                {(selectedNode.attachedScripts || []).map((scName) => (
                  <div key={scName} className="bg-[#313131] rounded p-2 flex items-center justify-between border border-[#262626]">
                    <span className="font-semibold text-sky-300 truncate">✓ {scName} (Script)</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateNode(selectedNode.id, { attachedScripts: (selectedNode.attachedScripts || []).filter((s) => s !== scName) }, true)
                      }
                      className="text-[9px] text-red-300 hover:text-red-200 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}

                {/* Add Component working button */}
                <div className="relative pt-1">
                  <button
                    type="button"
                    onClick={() => setAddComponentOpen((v) => !v)}
                    className="w-full py-1.5 rounded bg-[#4A4A4A] hover:bg-[#5A5A5A] border border-[#262626] text-white font-semibold cursor-pointer"
                  >
                    Add Component
                  </button>
                  {addComponentOpen && (
                    <div onMouseLeave={() => setAddComponentOpen(false)} className="absolute left-0 right-0 bottom-full mb-1 z-30 rounded bg-[#2B2B2B] border border-[#1E1E1E] shadow-xl p-1 text-[10px] space-y-0.5">
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { polygonCollider: true }, true); addLog(`Added Polygon Collider 2D to ${selectedNode.name}`); setAddComponentOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">Polygon Collider 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasRigidbody2D: true }, true); addLog(`Added Rigidbody 2D to ${selectedNode.name}`); setAddComponentOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">Rigidbody 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasBoxCollider2D: true }, true); addLog(`Added Box Collider 2D to ${selectedNode.name}`); setAddComponentOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">Box Collider 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasCircleCollider2D: true }, true); addLog(`Added Circle Collider 2D to ${selectedNode.name}`); setAddComponentOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">Circle Collider 2D</button>
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasEdgeCollider2D: true }, true); addLog(`Added Edge Collider 2D to ${selectedNode.name}`); setAddComponentOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">Edge Collider 2D</button>
                      {(['hinge', 'spring', 'distance'] as Joint2DType[]).map((jt) => (
                        <button
                          key={jt}
                          type="button"
                          onClick={() => {
                            updateNode(selectedNode.id, { joint2DType: jt }, true);
                            addLog(`Added ${jt} Joint 2D to ${selectedNode.name}`);
                            setAddComponentOpen(false);
                          }}
                          className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] capitalize cursor-pointer"
                        >
                          {jt} Joint 2D
                        </button>
                      ))}
                      <button type="button" onClick={() => { updateNode(selectedNode.id, { hasAudioSource: true }, true); addLog(`Added Audio Source to ${selectedNode.name}`); setAddComponentOpen(false); }} className="w-full text-left px-2 py-1 rounded hover:bg-[#2C5D87] cursor-pointer">Audio Source</button>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Bottom-Right Checkerboard Preview (exact env_PlatformUfo preview from screenshot!) */}
          <AssetPreviewBox node={selectedNode} />
        </div>
      </div>
    </section>
  );
}
