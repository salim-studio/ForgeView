import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Download,
  Gamepad2,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Smartphone,
  Tablet,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  loadSaved2DState,
  save2DState,
  switch2DLevel,
} from '../data/platformer2dWorkflows';
import { STRATEGY_GAMES_CATALOG } from '../data/strategyCatalog';
import { ensureProjectLevels, switchProjectLevel } from '../data/workflowCatalog';
import { ForgeProject, GameEngine, Language } from '../types/forge';
import { Platformer2DState } from '../types/platformer2d';
import { playLevelSfx, startLevelMusic, stopLevelMusic } from '../utils/gameAudioEngine';
import { ForgeViewport } from './ForgeViewport';
import {
  CollectibleGemSvg,
  CyanBridgePlatformSvg,
  EnemySprite2DSvg,
  ExitPortalSvg,
  HealthCrateHudIcon,
  HeroSprite2DSvg,
  LondonSkylineBackdrop,
  UfoPlatformSvg,
  VictorianTowerSvg,
} from './Platformer2DArtwork';
import { StrategyGameRunner } from './StrategyGameRunner';

type SimTarget = '3d' | '2d' | 'strategy';
type DeviceFrame = 'desktop' | 'tablet' | 'mobile';
type SimState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR';

const UFO_DEFAULT_X = -0.3432384;
const UFO_DEFAULT_Y = -3.317951;

interface GameSimulatorViewProps {
  project: ForgeProject;
  engine: GameEngine;
  language: Language;
  onCommitProject: (updater: (prev: ForgeProject) => ForgeProject) => void;
  onExportEngine: () => void;
}

function Playable2DSimulator({
  state2D,
  onChangeState2D,
  language,
  paused,
  muted,
  onScoreChange,
  onClearStage,
}: {
  state2D: Platformer2DState;
  onChangeState2D: (next: Platformer2DState) => void;
  language: Language;
  paused: boolean;
  muted: boolean;
  onScoreChange: (score: number) => void;
  onClearStage: (nextLevelName?: string) => void;
}) {
  const isAr = language === 'ar';
  const [heroPos, setHeroPos] = useState({ x: -206, y: state2D.gameMode === 'space_shooter' ? 0 : -32, facing: 1 });
  const [hp, setHp] = useState(state2D.hero.health || 100);
  const [score, setScore] = useState(0);
  const [collected, setCollected] = useState<Record<string, boolean>>({});
  const [defeated, setDefeated] = useState<Record<string, boolean>>({});
  const [rockets, setRockets] = useState<{ id: string; x: number; y: number; vx: number; vy: number; color: string }[]>([]);
  const [explosions, setExplosions] = useState<{ id: string; x: number; y: number; life: number }[]>([]);
  const [offset, setOffset] = useState(0);

  const keysRef = useRef<Set<string>>(new Set());
  const velRef = useRef({ vx: 0, vy: 0, grounded: true });
  const heroRef = useRef(heroPos);
  heroRef.current = heroPos;
  const scoreRef = useRef(0);
  const clearedRef = useRef(false);
  const stateRef = useRef(state2D);
  stateRef.current = state2D;
  const collectedRef = useRef<Record<string, boolean>>({});
  const defeatedRef = useRef<Record<string, boolean>>({});
  const offsetRef = useRef(0);

  useEffect(() => {
    setHeroPos({ x: -206, y: state2D.gameMode === 'space_shooter' ? 0 : -32, facing: 1 });
    setHp(state2D.hero.health || 100);
    setCollected({});
    collectedRef.current = {};
    setDefeated({});
    defeatedRef.current = {};
    setRockets([]);
    setExplosions([]);
    clearedRef.current = false;
  }, [state2D.activeLevelId, state2D.gameMode, state2D.hero.health]);

  const fireWeapon = useCallback(() => {
    const pos = heroRef.current;
    const weapon = stateRef.current.activeLevelMeta?.weapon;
    const count = weapon?.projectileCount ?? 1;
    const spd = weapon ? 400 + weapon.speed * 14 : 430;
    const color = weapon?.color ?? '#EF4444';
    const vys = count === 3 ? [-84, 0, 84] : count === 2 ? [-52, 52] : [0];
    setRockets((prev) => [
      ...prev,
      ...vys.map((vy, i) => ({
        id: `${Date.now()}-${i}-${Math.random()}`,
        x: pos.x + pos.facing * 24,
        y: pos.y - 2,
        vx: pos.facing * spd,
        vy,
        color,
      })),
    ]);
    playLevelSfx('shoot', !muted, weapon?.toneHz ?? 480);
  }, [muted]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
      if (e.code === 'KeyF' && !e.repeat && !paused) fireWeapon();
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
  }, [fireWeapon, paused]);

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const cur = stateRef.current;
      const ks = keysRef.current;

      offsetRef.current += dt * 1.4;
      setOffset(offsetRef.current);

      const moveIn = (ks.has('KeyD') || ks.has('ArrowRight') ? 1 : 0) - (ks.has('KeyA') || ks.has('ArrowLeft') ? 1 : 0);
      const isZeroG = cur.gameMode === 'space_shooter' || cur.hero.gravityScale <= 0.05;
      const maxSpd = Math.max(150, cur.hero.maxSpeed * 22);

      velRef.current.vx = moveIn !== 0 ? moveIn * maxSpd : velRef.current.vx * Math.max(0, 1 - 10 * dt);

      if (isZeroG) {
        const vertIn = (ks.has('KeyS') || ks.has('ArrowDown') ? 1 : 0) - (ks.has('KeyW') || ks.has('ArrowUp') ? 1 : 0);
        velRef.current.vy = vertIn !== 0 ? vertIn * maxSpd : velRef.current.vy * Math.max(0, 1 - 8 * dt);
      } else {
        if ((ks.has('Space') || ks.has('KeyW') || ks.has('ArrowUp')) && velRef.current.grounded) {
          velRef.current.vy = -420;
          velRef.current.grounded = false;
          playLevelSfx('jump', !muted);
        }
        velRef.current.vy += 940 * Math.max(0.2, cur.hero.gravityScale) * dt;
      }

      const prev = heroRef.current;
      const nx = Math.max(-310, Math.min(310, prev.x + velRef.current.vx * dt));
      let ny = isZeroG ? Math.max(-155, Math.min(130, prev.y + velRef.current.vy * dt)) : prev.y + velRef.current.vy * dt;
      let grounded = isZeroG;

      if (!isZeroG) {
        for (const n of cur.nodes) {
          if (!n.visible || n.polygonCollider === false) continue;
          if (n.kind === 'bridge' || (n.kind === 'platform' && n.id !== 'kill-trigger')) {
            const hw = (n.kind === 'bridge' ? 105 : 130) * (n.scale.x || 1);
            const topY = n.position.y - 6;
            if (nx >= n.position.x - hw && nx <= n.position.x + hw && velRef.current.vy >= 0 && prev.y + 22 <= topY + 24 && ny + 22 >= topY) {
              ny = topY - 22;
              velRef.current.vy = 0;
              grounded = true;
              break;
            }
          } else if (n.kind === 'ufo_platform') {
            const sx = (n.position.x - UFO_DEFAULT_X) * 40;
            const sy = 76 - (n.position.y - UFO_DEFAULT_Y) * 40 - 40 * (n.scale.y || 1);
            const hw = 170 * (n.scale.x || 1);
            if (nx >= sx - hw && nx <= sx + hw && velRef.current.vy >= 0 && prev.y + 22 <= sy + 24 && ny + 22 >= sy) {
              ny = sy - 22;
              velRef.current.vy = 0;
              grounded = true;
              break;
            }
          }
        }
        if (ny >= 122) {
          ny = 122;
          velRef.current.vy = 0;
          grounded = true;
        }
      }

      velRef.current.grounded = grounded;
      const nextHero = { x: nx, y: ny, facing: moveIn !== 0 ? moveIn : prev.facing };
      heroRef.current = nextHero;
      setHeroPos(nextHero);

      // Collectibles & Exit Portal
      for (const n of cur.nodes) {
        if (!n.visible) continue;
        if (n.kind === 'collectible' && !collectedRef.current[n.id]) {
          if (Math.hypot(nx - n.position.x, ny - n.position.y) < 34) {
            collectedRef.current[n.id] = true;
            setCollected({ ...collectedRef.current });
            scoreRef.current += 50;
            setScore(scoreRef.current);
            onScoreChange(scoreRef.current);
            playLevelSfx('collect', !muted);
          }
        } else if (n.kind === 'portal' && !clearedRef.current) {
          if (Math.hypot(nx - n.position.x, ny - n.position.y) < 38) {
            clearedRef.current = true;
            scoreRef.current += 500;
            setScore(scoreRef.current);
            onScoreChange(scoreRef.current);
            playLevelSfx('levelup', !muted);
            const lvls = cur.levels ?? [];
            const idx = lvls.findIndex((l) => l.id === cur.activeLevelId);
            const nextLvl = idx >= 0 && idx + 1 < lvls.length ? lvls[idx + 1] : null;
            if (nextLvl) {
              onClearStage(isAr ? nextLvl.nameAr : nextLvl.name);
              const switched = switch2DLevel(cur, nextLvl.id);
              save2DState(switched);
              onChangeState2D(switched);
            } else {
              onClearStage(undefined);
            }
          }
        }
      }

      // Live enemy positions & weapon hits
      const liveEnemies = cur.nodes
        .filter((n) => n.kind === 'enemy' && n.visible && !defeatedRef.current[n.id])
        .map((en, idx) => ({
          node: en,
          x: Math.max(-220, Math.min(240, en.position.x || 160)) + Math.sin(offsetRef.current + idx * 1.4) * 58,
          y: Math.max(-110, Math.min(40, en.position.y || -40)) + Math.cos(offsetRef.current * 1.4 + idx) * 14,
        }));

      setRockets((prevR) => {
        const keep: typeof prevR = [];
        for (const r of prevR) {
          const rx = r.x + r.vx * dt;
          const ry = r.y + r.vy * dt;
          let hit = false;
          for (const en of liveEnemies) {
            if (Math.hypot(rx - en.x, ry - en.y) < 36) {
              hit = true;
              defeatedRef.current[en.node.id] = true;
              setDefeated({ ...defeatedRef.current });
              setExplosions((ex) => [...ex, { id: `${Date.now()}-${Math.random()}`, x: en.x, y: en.y, life: 0.4 }]);
              scoreRef.current += 100;
              setScore(scoreRef.current);
              onScoreChange(scoreRef.current);
              playLevelSfx('boom', !muted);
              break;
            }
          }
          if (!hit && Math.abs(rx) < 380 && Math.abs(ry) < 220) keep.push({ ...r, x: rx, y: ry });
        }
        return keep;
      });

      setExplosions((ex) => ex.map((e) => ({ ...e, life: e.life - dt })).filter((e) => e.life > 0));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, muted, isAr, onChangeState2D, onClearStage, onScoreChange]);

  const holdKey = (code: string, down: boolean) => {
    if (down) keysRef.current.add(code);
    else keysRef.current.delete(code);
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-[#111827] select-none">
      <div className="flex-1 relative overflow-hidden flex items-center justify-center">
        <svg viewBox="-360 -200 720 400" className="w-full h-full block">
          <LondonSkylineBackdrop idPrefix="sim2d" theme={state2D.backdropTheme} worldStyle={state2D.worldStyle} landmark={state2D.landmark} />

          {/* Score Header */}
          <text
            x="0"
            y="-148"
            textAnchor="middle"
            fontFamily="system-ui, sans-serif"
            fontSize="26"
            fontWeight="800"
            fill="#FFFFFF"
            stroke="#111827"
            strokeWidth="5"
            paintOrder="stroke"
          >
            {`Score: ${score}`}
          </text>

          {state2D.nodes.filter((n) => n.visible).map((n, idx) => {
            if (n.kind === 'tower') {
              return (
                <g key={n.id} transform={`translate(${n.position.x} ${n.position.y}) scale(${n.scale.x})`}>
                  <VictorianTowerSvg color={n.color} />
                </g>
              );
            }
            if (n.kind === 'bridge' || n.kind === 'platform') {
              return (
                <g key={n.id} transform={`translate(${n.position.x} ${n.position.y}) scale(${n.scale.x})`}>
                  <CyanBridgePlatformSvg variant={n.kind === 'bridge' ? 'bridge' : 'top'} color={n.color || '#19D3E6'} width={n.kind === 'bridge' ? 210 : 185} />
                </g>
              );
            }
            if (n.kind === 'ufo_platform') {
              return (
                <g key={n.id} transform={`translate(${(n.position.x - UFO_DEFAULT_X) * 40} ${76 - (n.position.y - UFO_DEFAULT_Y) * 40}) scale(${n.scale.x * 0.92})`}>
                  <UfoPlatformSvg tint={n.color || '#FFFFFF'} idPrefix={`sim-${n.id}`} />
                </g>
              );
            }
            if (n.kind === 'collectible' && !collected[n.id]) {
              return (
                <g key={n.id} transform={`translate(${n.position.x} ${n.position.y})`}>
                  <CollectibleGemSvg color={n.color || '#FACC15'} />
                </g>
              );
            }
            if (n.kind === 'portal') {
              return (
                <g key={n.id} transform={`translate(${n.position.x} ${n.position.y})`}>
                  <ExitPortalSvg color={n.color || '#38BDF8'} />
                </g>
              );
            }
            if (n.kind === 'enemy' && !defeated[n.id]) {
              const ex = Math.max(-220, Math.min(240, n.position.x || 160)) + Math.sin(offset + idx * 1.4) * 58;
              const ey = Math.max(-110, Math.min(40, n.position.y || -40)) + Math.cos(offset * 1.4 + idx) * 14;
              return (
                <g key={n.id} transform={`translate(${ex} ${ey}) scale(${Math.max(0.75, n.scale.x || 0.85)})`}>
                  <EnemySprite2DSvg enemyStyle={state2D.enemyStyle} color={n.color || '#EF4444'} />
                </g>
              );
            }
            if (n.kind === 'hero') {
              return (
                <g key={n.id} transform={`translate(${heroPos.x} ${heroPos.y}) scale(${heroPos.facing * 0.92} 0.92)`}>
                  <HeroSprite2DSvg heroStyle={state2D.heroStyle} color={n.color || '#C79B74'} />
                </g>
              );
            }
            return null;
          })}

          {rockets.map((r) => (
            <g key={r.id} transform={`translate(${r.x} ${r.y}) scale(${r.vx < 0 ? -1 : 1} 1)`}>
              <rect x="-10" y="-4" width="20" height="8" rx="3" fill={r.color} stroke="#111827" strokeWidth="1.2" />
              <polygon points="10,-4 18,0 10,4" fill="#FEF08A" />
            </g>
          ))}
          {explosions.map((ex) => (
            <circle key={ex.id} cx={ex.x} cy={ex.y} r={(1 - ex.life / 0.4) * 34 + 8} fill="#F97316" opacity={ex.life * 2.2} />
          ))}

          {/* Atmospheric Level VFX */}
          {state2D.activeLevelMeta &&
            Array.from({ length: 10 }).map((_, vi) => {
              const t = offset * 0.7 + vi;
              return (
                <circle
                  key={`svfx-${vi}`}
                  cx={((vi * 73 + Math.sin(t) * 28) % 660) - 330}
                  cy={(((vi * 53 - t * 22) % 340) + 340) % 340 - 170}
                  r={2}
                  fill={state2D.activeLevelMeta?.vfx.color || '#38BDF8'}
                  opacity={0.45}
                />
              );
            })}

          <HealthCrateHudIcon hpPercent={(hp / Math.max(1, state2D.hero.health || 100)) * 100} />
        </svg>
      </div>

      {/* On-screen Touch / Virtual Controller Bar */}
      <div className="bg-[#0F172A] border-t border-[#1E293B] px-3 py-2 flex items-center justify-between gap-2 text-xs text-white">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={() => holdKey('KeyA', true)}
            onPointerUp={() => holdKey('KeyA', false)}
            onPointerLeave={() => holdKey('KeyA', false)}
            className="p-2.5 rounded-lg bg-[#1E293B] active:bg-[#334155] cursor-pointer"
            aria-label="Move Left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => holdKey('KeyD', true)}
            onPointerUp={() => holdKey('KeyD', false)}
            onPointerLeave={() => holdKey('KeyD', false)}
            className="p-2.5 rounded-lg bg-[#1E293B] active:bg-[#334155] cursor-pointer"
            aria-label="Move Right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <span className="hidden sm:inline text-[11px] text-[#94A3B8]">
          {isAr ? 'A/D للتحرك · Space للقفز · F لإطلاق النار' : 'A/D Move · Space Jump · F Fire Weapon'}
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onPointerDown={() => holdKey('Space', true)}
            onPointerUp={() => holdKey('Space', false)}
            onPointerLeave={() => holdKey('Space', false)}
            className="px-3 py-2 rounded-lg bg-[#2563EB] active:bg-[#1D4ED8] font-semibold cursor-pointer"
          >
            {isAr ? 'قفز' : 'Jump'}
          </button>
          <button
            type="button"
            onClick={fireWeapon}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#DC2626] active:bg-[#B91C1C] font-semibold cursor-pointer"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>{isAr ? 'إطلاق' : 'Fire'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function GameSimulatorView({
  project,
  engine,
  language,
  onCommitProject,
  onExportEngine,
}: GameSimulatorViewProps) {
  const isAr = language === 'ar';
  const [target, setTarget] = useState<SimTarget>('3d');
  const [device, setDevice] = useState<DeviceFrame>('desktop');
  const [simState, setSimState] = useState<SimState>('TITLE_MENU');
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [score, setScore] = useState(0);
  const [playMessage, setPlayMessage] = useState<string | null>(null);
  const [state2D, setState2D] = useState<Platformer2DState>(loadSaved2DState);
  const [strategyId, setStrategyId] = useState<string>(STRATEGY_GAMES_CATALOG[0].id);
  const [strategyLevelIdx, setStrategyLevelIdx] = useState<number>(0);

  const normalized3D = useMemo(() => ensureProjectLevels(project), [project]);
  const levels3D = normalized3D.levels ?? [];
  const activeStrategyGame = useMemo(
    () => STRATEGY_GAMES_CATALOG.find((g) => g.id === strategyId) ?? STRATEGY_GAMES_CATALOG[0],
    [strategyId]
  );

  // Sync procedural music for 2D simulator
  useEffect(() => {
    if (target === '2d' && simState === 'PLAYING' && !muted) {
      startLevelMusic(state2D.activeLevelMeta?.music, true);
    } else if (target === '2d') {
      stopLevelMusic();
    }
    return () => {
      if (target === '2d') stopLevelMusic();
    };
  }, [target, simState, muted, state2D.activeLevelId, state2D.activeLevelMeta]);

  // Refresh saved 2D game when switching to 2D target
  useEffect(() => {
    if (target === '2d') {
      setState2D(loadSaved2DState());
    }
  }, [target]);

  const flashMsg = useCallback((msg: string) => {
    setPlayMessage(msg);
    window.setTimeout(() => setPlayMessage(null), 2000);
  }, []);

  const handleRestart = () => {
    setScore(0);
    setSimState('PLAYING');
    if (target === '2d') {
      setState2D(loadSaved2DState());
    }
    flashMsg(isAr ? 'تمت إعادة تشغيل اللعبة من البداية' : 'Game restarted');
  };

  const frameClass =
    device === 'mobile'
      ? 'w-full max-w-[390px] h-[640px] mx-auto rounded-[28px] border-[8px] border-[#111827] shadow-2xl'
      : device === 'tablet'
        ? 'w-full max-w-[768px] h-[600px] mx-auto rounded-[20px] border-[6px] border-[#1F2937] shadow-xl'
        : 'w-full min-h-[560px] h-[620px] rounded-xl border border-[#CBD5E1] shadow-sm';

  const resolutionLabel =
    device === 'mobile' ? '390 × 844' : device === 'tablet' ? '768 × 1024' : '1280 × 720';

  const activeTitle =
    target === '3d'
      ? project.name
      : target === '2d'
        ? state2D.sceneTitle || (isAr ? 'لعبة 2D المولدة' : 'Generated 2D Game')
        : isAr
          ? activeStrategyGame.titleAr
          : activeStrategyGame.title;

  const activeMeta =
    target === '3d'
      ? project.activeLevelMeta
      : target === '2d'
        ? state2D.activeLevelMeta
        : null;

  return (
    <section className={fullscreen ? 'fixed inset-0 z-50 bg-[#F4F5F7] p-4 overflow-y-auto space-y-4' : 'space-y-4'}>
      {/* Simulator Top Control Bar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] truncate">
            {isAr ? 'محاكي تجربة اللعبة النهائية المولدة' : 'Final Generated Game Simulator'}
          </h1>
          <p className="text-xs text-[#5B6472] truncate">
            {isAr
              ? 'جرّب لعبتك النهائية كما يراها اللاعب على سطح المكتب أو التابلت أو الجوال.'
              : 'Playtest the exact final game build across Desktop, Tablet, and Mobile viewports.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Target Game Switcher */}
          <div className="flex items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
            {([
              ['3d', isAr ? 'لعبة 3D' : '3D Game', Box],
              ['2d', isAr ? 'لعبة 2D' : '2D Game', Gamepad2],
              ['strategy', isAr ? 'الاستراتيجية' : 'Strategy', Shield],
            ] as [SimTarget, string, typeof Box][]).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  stopLevelMusic();
                  setTarget(id);
                  setScore(0);
                  setSimState('TITLE_MENU');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                  target === id ? 'bg-white text-[#111827] shadow-sm font-semibold' : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Device Viewport Switcher */}
          <div className="flex items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
            {([
              ['desktop', Monitor, 'Desktop'],
              ['tablet', Tablet, 'Tablet'],
              ['mobile', Smartphone, 'Mobile'],
            ] as [DeviceFrame, typeof Monitor, string][]).map(([id, Icon, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDevice(id)}
                className={`p-1.5 rounded-md cursor-pointer transition-colors ${
                  device === id ? 'bg-white text-[#111827] shadow-sm' : 'text-[#5B6472] hover:text-[#111827]'
                }`}
                title={lbl}
              >
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </div>

          {/* Playback Controls */}
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setSimState((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {simState === 'PLAYING' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
            <span>{simState === 'PLAYING' ? (isAr ? 'إيقاف مؤقت' : 'Pause') : (isAr ? 'تشغيل' : 'Play')}</span>
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer"
            title={isAr ? 'إعادة التشغيل' : 'Restart'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer"
            title={fullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Strategy Picker when Strategy target is active */}
      {target === 'strategy' && (
        <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-medium text-[#5B6472]">{isAr ? 'اختر اللعبة:' : 'Strategy Game:'}</span>
            <select
              value={strategyId}
              onChange={(e) => {
                setStrategyId(e.target.value);
                setStrategyLevelIdx(0);
              }}
              className="px-3 py-1.5 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
            >
              {STRATEGY_GAMES_CATALOG.map((g) => (
                <option key={g.id} value={g.id}>
                  {isAr ? `${g.titleAr} (${g.genreLabelAr})` : `${g.title} (${g.genreLabel})`}
                </option>
              ))}
            </select>
          </div>
          <span className="text-[#5B6472] tabular-nums">
            {isAr ? '20 لعبة × 10 مستويات جاهزة للتجربة' : '20 games × 10 levels ready for simulation'}
          </span>
        </div>
      )}

      {/* Simulator Stage Container */}
      <div className="rounded-xl bg-[#E8ECF2] border border-[#D4D9E2] p-3 sm:p-5 overflow-x-auto">
        <div className={`relative overflow-hidden bg-[#111827] transition-all duration-200 ${frameClass}`}>
          {target === 'strategy' ? (
            <div className="w-full h-full overflow-y-auto bg-[#F4F5F7] p-3">
              <StrategyGameRunner
                game={activeStrategyGame}
                levelIndex={strategyLevelIdx}
                language={language}
                onSelectLevel={setStrategyLevelIdx}
                onLevelCleared={(lv, pts) => {
                  setScore((s) => s + pts);
                  flashMsg(isAr ? `تم إكمال المستوى ${lv}!` : `Cleared Level ${lv}!`);
                }}
                onExit={() => setTarget('3d')}
              />
            </div>
          ) : target === '3d' ? (
            <div className="w-full h-full">
              <ForgeViewport
                project={project}
                selectedId={null}
                gizmoMode="translate"
                isPlaying={simState === 'PLAYING' || simState === 'PAUSED'}
                isPaused={simState !== 'PLAYING'}
                showGrid={false}
                showGizmo={false}
                showStats={true}
                focusNonce={0}
                previewCameraNonce={0}
                onSelect={() => {}}
                onTransformCommit={() => {}}
                onPlayKeyEvent={() => {}}
                onPlayCollectEvent={(prop) => {
                  setScore((s) => s + (prop.scoreValue || 100));
                  flashMsg(`+${prop.scoreValue || 100} ${prop.name}`);
                }}
                onPlayEntityClick={() => {}}
                onWeaponHitEnemy={(name, pts) => {
                  setScore((s) => s + pts);
                  flashMsg(`Hit ${name} (+${pts})`);
                }}
                onNextLevel={() => {
                  if (levels3D.length <= 1) return;
                  const idx = levels3D.findIndex((l) => l.id === normalized3D.activeLevelId);
                  const next = levels3D[(idx + 1) % levels3D.length];
                  onCommitProject((prev) => switchProjectLevel(prev, next.id));
                  playLevelSfx('levelup', !muted);
                  flashMsg(`→ ${next.name}`);
                }}
                playMessage={playMessage}
                playScore={score}
              />
            </div>
          ) : (
            <Playable2DSimulator
              state2D={state2D}
              onChangeState2D={setState2D}
              language={language}
              paused={simState !== 'PLAYING'}
              muted={muted}
              onScoreChange={setScore}
              onClearStage={(nextName) =>
                flashMsg(
                  nextName
                    ? isAr
                      ? `فزت! الانتقال إلى ${nextName}`
                      : `Stage Clear! Next: ${nextName}`
                    : isAr
                      ? 'أنهيت جميع المستويات العشرة!'
                      : 'All 10 Levels Cleared!'
                )
              }
            />
          )}

          {/* Clean Player Title Screen Overlay (3D / 2D only before pressing Start) */}
          {target !== 'strategy' && simState === 'TITLE_MENU' && (
            <div className="absolute inset-0 z-30 bg-[#0F172A]/82 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center text-white space-y-4">
              <div className="text-xs font-code text-[#93C5FD]">
                {target.toUpperCase()} BUILD · {resolutionLabel}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold max-w-md text-balance">
                {activeTitle}
              </h2>
              {activeMeta && (
                <p className="text-xs sm:text-sm text-[#CBD5E1] max-w-md">
                  {isAr
                    ? `المرحلة ${activeMeta.stageNumber}/10 · ${activeMeta.heroEvolution.rankAr} · ${activeMeta.weapon.nameAr} · ${activeMeta.difficultyLabelAr}`
                    : `Stage ${activeMeta.stageNumber}/10 · ${activeMeta.heroEvolution.rank} · ${activeMeta.weapon.name} · ${activeMeta.difficultyLabel}`}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  setSimState('PLAYING');
                  playLevelSfx('levelup', !muted);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold shadow-lg cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ اللعب الآن' : 'Start Game'}</span>
              </button>
              <p className="text-[11px] text-[#94A3B8]">
                {isAr ? 'WASD / الأسهم للتحرك · Space للقفز · F لإطلاق السلاح' : 'WASD / Arrows Move · Space Jump · F Fire Weapon'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom QA Summary & Export Bar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-[#5B6472] tabular-nums">
          <span>
            {isAr ? 'الوضع:' : 'Mode:'} <strong className="text-[#111827]">{target.toUpperCase()}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? 'الشاشة:' : 'Viewport:'} <strong className="font-code text-[#111827]">{resolutionLabel}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? 'النقاط:' : 'Score:'} <strong className="font-code text-[#111827]">{score}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isAr ? 'المستويات:' : 'Levels:'}{' '}
            <strong className="font-code text-[#111827]">
              {target === '3d' ? levels3D.length : target === '2d' ? state2D.levels?.length ?? 1 : 10}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>{isAr ? 'الصوت:' : 'Audio:'} {muted ? (isAr ? 'مكتوم' : 'Muted') : (isAr ? 'مفعّل' : 'Active')}</span>
        </div>

        <button
          type="button"
          onClick={onExportEngine}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isAr ? `اعتماد وتصدير ${engine.toUpperCase()}` : `Approve & Export ${engine.toUpperCase()}`}</span>
        </button>
      </div>
    </section>
  );
}
