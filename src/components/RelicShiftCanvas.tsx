import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronLeft,
  Compass,
  Lightbulb,
  Magnet,
  Palette,
  RefreshCw,
  RotateCw,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Language } from '../types/forge';
import {
  ArtMotionStyleId,
  CardinalDir,
  RelicWorldLevel,
  ResolvedArtStyle,
} from '../types/relicShift';
import { ART_STYLE_OPTIONS, RELIC_SHIFT_WORLDS } from '../data/relicShiftWorlds';
import {
  attemptGrapple,
  attemptInteract,
  attemptMoveOrPush,
  attemptPhaseShift,
  createInitialChamberState,
  findGrappleTarget,
  RelicChamberState,
  RelicSnapshot,
  restoreSnapshot,
  StepOutcome,
  takeSnapshot,
} from '../data/relicShiftEngine';
import { drawRelicShiftScene, getGridMetrics, RelicRenderFx } from '../data/relicShiftRenderer';
import { playLevelSfx, startLevelMusic, stopLevelMusic } from '../utils/gameAudioEngine';

const CANVAS_W = 920;
const CANVAS_H = 560;

interface RelicShiftCanvasProps {
  world: RelicWorldLevel;
  language: Language;
  artStyle: ArtMotionStyleId;
  onChangeArtStyle: (style: ArtMotionStyleId) => void;
  onBack: () => void;
  onSelectWorld: (worldId: string) => void;
  onCompleteWorld: (worldId: string, moves: number, gotScarab: boolean) => void;
}

export const RelicShiftCanvas: React.FC<RelicShiftCanvasProps> = ({
  world,
  language,
  artStyle,
  onChangeArtStyle,
  onBack,
  onSelectWorld,
  onCompleteWorld,
}) => {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [chamber, setChamber] = useState<RelicChamberState>(() => createInitialChamberState(world));
  const chamberRef = useRef<RelicChamberState>(chamber);
  chamberRef.current = chamber;

  const undoStackRef = useRef<RelicSnapshot[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [pullMode, setPullMode] = useState(false);
  const pullModeRef = useRef(false);
  pullModeRef.current = pullMode;

  const [showHint, setShowHint] = useState(false);
  const [muted, setMuted] = useState(false);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const [feedback, setFeedback] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const victoryRecordedRef = useRef(false);

  const resolvedStyle: ResolvedArtStyle = useMemo(
    () => (artStyle === 'auto' ? world.artStyle : artStyle),
    [artStyle, world.artStyle]
  );
  const resolvedStyleRef = useRef<ResolvedArtStyle>(resolvedStyle);
  resolvedStyleRef.current = resolvedStyle;

  const fxRef = useRef<RelicRenderFx>({
    animTime: 0,
    playerVisX: world.spawn.x,
    playerVisY: world.spawn.y,
    playerArcZ: 0,
    movableVis: {},
    mirrorAngles: {},
    shiftWave: { active: false, progress: 0, cx: CANVAS_W * 0.5, cy: CANVAS_H * 0.5 },
    grappleLine: null,
    particles: [],
    shakeX: 0,
    shakeY: 0,
  });
  const shakeMagRef = useRef(0);

  // Ambient music per realm/style
  useEffect(() => {
    const scale =
      world.artStyle === 'kurzgesagt_prism'
        ? 'space'
        : world.artStyle === 'dunhuang_fresco'
          ? 'dungeon'
          : 'heroic';
    startLevelMusic(
      {
        title: world.name,
        bpm: 84,
        scale,
        wave: 'triangle',
        baseHz: 220,
      },
      !muted
    );
    return () => stopLevelMusic();
  }, [world.id, world.name, world.artStyle, muted]);

  // Reset state whenever world changes
  useEffect(() => {
    const fresh = createInitialChamberState(world);
    chamberRef.current = fresh;
    setChamber(fresh);
    undoStackRef.current = [];
    setUndoCount(0);
    setShowHint(false);
    setFeedback(null);
    setPullMode(false);
    victoryRecordedRef.current = false;

    const mVis: Record<string, { x: number; y: number }> = {};
    for (const m of fresh.movables) mVis[m.id] = { x: m.x, y: m.y };

    const mAng: Record<string, number> = {};
    for (const [k, dir] of Object.entries(fresh.fixedMirrors)) {
      mAng[k] = dir === 'slash' ? -Math.PI / 4 : Math.PI / 4;
    }
    for (const m of fresh.movables) {
      if (m.kind === 'push_mirror') {
        mAng[m.id] = m.mirrorDir === 'slash' ? -Math.PI / 4 : Math.PI / 4;
      }
    }

    fxRef.current = {
      animTime: 0,
      playerVisX: fresh.player.x,
      playerVisY: fresh.player.y,
      playerArcZ: 0,
      movableVis: mVis,
      mirrorAngles: mAng,
      shiftWave: { active: false, progress: 0, cx: CANVAS_W * 0.5, cy: CANVAS_H * 0.5 },
      grappleLine: null,
      particles: [],
      shakeX: 0,
      shakeY: 0,
    };
  }, [world]);

  const showTimedFeedback = useCallback((msg: string) => {
    setFeedback(msg);
    if (feedbackTimerRef.current) window.clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 3200);
  }, []);

  const spawnBurst = useCallback((gx: number, gy: number, color: string, count = 14) => {
    const m = getGridMetrics(
      chamberRef.current.world.cols,
      chamberRef.current.world.rows,
      CANVAS_W,
      CANVAS_H
    );
    const cx = m.originX + (gx + 0.5) * m.tileW;
    const cy = m.originY + (gy + 0.5) * m.tileH;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const dist = 6 + Math.random() * 24;
      fxRef.current.particles.push({
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist - 8,
        r: 2 + Math.random() * 3.5,
        color,
        alpha: 0.95,
      });
    }
  }, []);

  const applyOutcome = useCallback(
    (outcome: StepOutcome, prev: RelicChamberState) => {
      const soundOn = !mutedRef.current;

      if (outcome.feedback || outcome.feedbackAr) {
        showTimedFeedback(isAr ? outcome.feedbackAr ?? outcome.feedback! : outcome.feedback!);
      }

      if (!outcome.changed) {
        if (outcome.sfx === 'blocked') {
          shakeMagRef.current = 4;
          playLevelSfx('hurt', soundOn);
        }
        if (outcome.state.player.facing !== prev.player.facing) {
          chamberRef.current = outcome.state;
          setChamber(outcome.state);
        }
        return;
      }

      // Push snapshot for Undo
      undoStackRef.current.push(takeSnapshot(prev));
      setUndoCount(undoStackRef.current.length);

      chamberRef.current = outcome.state;
      setChamber(outcome.state);

      if (outcome.sfx === 'pit_fill' && outcome.pitFillSpot) {
        shakeMagRef.current = 6;
        spawnBurst(outcome.pitFillSpot.x, outcome.pitFillSpot.y, '#CBD5E1', 18);
        playLevelSfx('boom', soundOn);
      } else if (outcome.sfx === 'push') {
        playLevelSfx('jump', soundOn);
      } else if (outcome.sfx === 'interact') {
        spawnBurst(outcome.state.player.x, outcome.state.player.y, '#FACC15', 10);
        playLevelSfx('shoot', soundOn, 760);
      } else if (outcome.sfx === 'shift') {
        const m = getGridMetrics(
          outcome.state.world.cols,
          outcome.state.world.rows,
          CANVAS_W,
          CANVAS_H
        );
        fxRef.current.shiftWave = {
          active: true,
          progress: 0.02,
          cx: m.originX + (outcome.state.player.x + 0.5) * m.tileW,
          cy: m.originY + (outcome.state.player.y + 0.5) * m.tileH,
        };
        playLevelSfx('shoot', soundOn, 520);
      } else if (outcome.sfx === 'grapple' && outcome.grappleLine) {
        fxRef.current.grappleLine = {
          ...outcome.grappleLine,
          age: 0,
          maxAge: 0.28,
        };
        spawnBurst(outcome.grappleLine.toX, outcome.grappleLine.toY, '#FACC15', 14);
        playLevelSfx('jump', soundOn);
      } else if (outcome.sfx === 'collect') {
        spawnBurst(outcome.state.player.x, outcome.state.player.y, '#FACC15', 22);
        playLevelSfx('collect', soundOn);
      } else if (outcome.sfx === 'win') {
        spawnBurst(outcome.state.player.x, outcome.state.player.y, '#38BDF8', 28);
        playLevelSfx('levelup', soundOn);
      } else if (outcome.sfx === 'step') {
        playLevelSfx('jump', soundOn);
      }

      if (outcome.state.won && !victoryRecordedRef.current) {
        victoryRecordedRef.current = true;
        onCompleteWorld(
          outcome.state.world.id,
          outcome.state.moves,
          outcome.state.scarabCollected
        );
      }
    },
    [isAr, onCompleteWorld, showTimedFeedback, spawnBurst]
  );

  const handleMove = useCallback(
    (dx: number, dy: number, forcePull?: boolean) => {
      const prev = chamberRef.current;
      const outcome = attemptMoveOrPush(prev, dx, dy, forcePull ?? pullModeRef.current);
      applyOutcome(outcome, prev);
    },
    [applyOutcome]
  );

  const handleShift = useCallback(() => {
    const prev = chamberRef.current;
    const outcome = attemptPhaseShift(prev);
    applyOutcome(outcome, prev);
  }, [applyOutcome]);

  const handleInteract = useCallback(
    (targetCoord?: { x: number; y: number }) => {
      const prev = chamberRef.current;
      const outcome = attemptInteract(prev, targetCoord);
      if (!outcome.changed) {
        showTimedFeedback(
          isAr
            ? 'اقترب من مرآة أو رافعة للتفاعل معها [E]'
            : 'Stand next to a mirror or lever to interact [E]'
        );
      }
      applyOutcome(outcome, prev);
    },
    [applyOutcome, isAr, showTimedFeedback]
  );

  const handleGrapple = useCallback(
    (preferDir?: CardinalDir) => {
      const prev = chamberRef.current;
      const outcome = attemptGrapple(prev, preferDir);
      applyOutcome(outcome, prev);
    },
    [applyOutcome]
  );

  const handleUndo = useCallback(() => {
    const snap = undoStackRef.current.pop();
    if (!snap) return;
    setUndoCount(undoStackRef.current.length);
    const restored = restoreSnapshot(chamberRef.current.world, snap);
    chamberRef.current = restored;
    setChamber(restored);
    victoryRecordedRef.current = restored.won;
    playLevelSfx('jump', !mutedRef.current);
  }, []);

  const handleReset = useCallback(() => {
    const fresh = createInitialChamberState(chamberRef.current.world);
    undoStackRef.current = [];
    setUndoCount(0);
    chamberRef.current = fresh;
    setChamber(fresh);
    victoryRecordedRef.current = false;
    setFeedback(null);
    fxRef.current.playerVisX = fresh.player.x;
    fxRef.current.playerVisY = fresh.player.y;
    for (const m of fresh.movables) {
      fxRef.current.movableVis[m.id] = { x: m.x, y: m.y };
    }
    playLevelSfx('hurt', !mutedRef.current);
  }, []);

  // Keyboard listener (WASD / Arrows / Q / E / Space / Z / R / H / Shift)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        handleMove(0, -1, e.shiftKey || pullModeRef.current);
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        handleMove(0, 1, e.shiftKey || pullModeRef.current);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        handleMove(-1, 0, e.shiftKey || pullModeRef.current);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        handleMove(1, 0, e.shiftKey || pullModeRef.current);
      } else if (e.code === 'KeyQ') {
        e.preventDefault();
        handleShift();
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        handleInteract();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleGrapple();
      } else if (e.code === 'KeyZ') {
        e.preventDefault();
        handleUndo();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        handleReset();
      } else if (e.code === 'KeyH') {
        e.preventDefault();
        setShowHint((h) => !h);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleGrapple, handleInteract, handleMove, handleReset, handleShift, handleUndo]);

  // Continuous 60fps animation & Huashu-Art-Motion canvas render loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const cur = chamberRef.current;
      const fx = fxRef.current;
      fx.animTime += dt;

      // Smooth player interpolation
      const lerpSpeed = Math.min(1, dt * 16);
      fx.playerVisX += (cur.player.x - fx.playerVisX) * lerpSpeed;
      fx.playerVisY += (cur.player.y - fx.playerVisY) * lerpSpeed;

      // Grapple parabolic arc
      if (fx.grappleLine) {
        fx.grappleLine.age += dt;
        const p = Math.min(1, fx.grappleLine.age / fx.grappleLine.maxAge);
        fx.playerArcZ = Math.sin(p * Math.PI) * 56;
        if (p >= 1) {
          fx.grappleLine = null;
          fx.playerArcZ = 0;
        }
      } else {
        fx.playerArcZ *= 0.8;
      }

      // Movables interpolation
      for (const m of cur.movables) {
        const curV = fx.movableVis[m.id] ?? { x: m.x, y: m.y };
        curV.x += (m.x - curV.x) * lerpSpeed;
        curV.y += (m.y - curV.y) * lerpSpeed;
        fx.movableVis[m.id] = curV;

        if (m.kind === 'push_mirror') {
          const targetAng = m.mirrorDir === 'slash' ? -Math.PI / 4 : Math.PI / 4;
          const prevAng = fx.mirrorAngles[m.id] ?? targetAng;
          fx.mirrorAngles[m.id] = prevAng + (targetAng - prevAng) * Math.min(1, dt * 14);
        }
      }

      // Fixed mirror blade rotation animation
      for (const [k, dir] of Object.entries(cur.fixedMirrors)) {
        const targetAng = dir === 'slash' ? -Math.PI / 4 : Math.PI / 4;
        const prevAng = fx.mirrorAngles[k] ?? targetAng;
        fx.mirrorAngles[k] = prevAng + (targetAng - prevAng) * Math.min(1, dt * 14);
      }

      // Dimensional ripple wipe
      if (fx.shiftWave.active) {
        fx.shiftWave.progress += dt * 1.9;
        if (fx.shiftWave.progress >= 1) fx.shiftWave.active = false;
      }

      // Ambient floating dust motes (continuous living artwork!)
      if (Math.random() < dt * 7) {
        fx.particles.push({
          x: Math.random() * CANVAS_W,
          y: Math.random() * CANVAS_H,
          r: 1.2 + Math.random() * 2,
          color: cur.realm === 'A' ? '#FEF08A' : '#7DD3FC',
          alpha: 0.45,
        });
      }

      // Update particles
      for (let i = fx.particles.length - 1; i >= 0; i--) {
        const pt = fx.particles[i];
        pt.y -= dt * 18;
        pt.x += Math.sin(fx.animTime * 2 + i) * dt * 8;
        pt.alpha -= dt * 0.65;
        if (pt.alpha <= 0.02) fx.particles.splice(i, 1);
      }

      // Shake decay
      if (shakeMagRef.current > 0.1) {
        fx.shakeX = (Math.random() - 0.5) * shakeMagRef.current * 2;
        fx.shakeY = (Math.random() - 0.5) * shakeMagRef.current * 2;
        shakeMagRef.current *= 0.85;
      } else {
        fx.shakeX = 0;
        fx.shakeY = 0;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          drawRelicShiftScene(ctx, cur, resolvedStyleRef.current, fx, CANVAS_W, CANVAS_H);
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Mouse click on canvas for direct puzzle tile control
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
      const my = ((e.clientY - rect.top) / rect.height) * CANVAS_H;

      const cur = chamberRef.current;
      const met = getGridMetrics(cur.world.cols, cur.world.rows, CANVAS_W, CANVAS_H);
      const tx = Math.floor((mx - met.originX) / met.tileW);
      const ty = Math.floor((my - met.originY) / met.tileH);
      if (tx < 0 || ty < 0 || tx >= cur.world.cols || ty >= cur.world.rows) return;

      const dx = tx - cur.player.x;
      const dy = ty - cur.player.y;
      const manhattan = Math.abs(dx) + Math.abs(dy);

      // Click aligned grapple anchor across chasm
      if (manhattan >= 2 && (dx === 0 || dy === 0)) {
        const dir: CardinalDir = dx > 0 ? 'E' : dx < 0 ? 'W' : dy > 0 ? 'S' : 'N';
        const target = findGrappleTarget(cur, dir);
        if (target && target.x === tx && target.y === ty) {
          handleGrapple(dir);
          return;
        }
      }

      // Click adjacent tile
      if (manhattan === 1) {
        const clickedTile = cur.world.tiles.find((t) => t.x === tx && t.y === ty);
        if (clickedTile?.kind === 'mirror' || clickedTile?.kind === 'lever') {
          handleInteract({ x: tx, y: ty });
          return;
        }
        handleMove(dx, dy);
        return;
      }

      // Click self tile toggles dimension shift
      if (manhattan === 0) {
        handleShift();
      }
    },
    [handleGrapple, handleInteract, handleMove, handleShift]
  );

  const canGrappleNow = useMemo(() => findGrappleTarget(chamber) !== null, [chamber]);
  const nextWorld = useMemo(
    () => RELIC_SHIFT_WORLDS.find((w) => w.index === world.index + 1) ?? null,
    [world.index]
  );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="bg-[#0B0F17] text-[#F1F5F9] rounded-xl border border-[#1E293B] overflow-hidden shadow-2xl"
    >
      {/* Top Studio Control Header */}
      <div className="px-4 py-3 bg-[#111827] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-medium text-[#E2E8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ChevronLeft className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
            <span>{isAr ? 'العوالم' : 'Worlds'}</span>
          </button>

          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">
              {world.index}/6 · {isAr ? world.nameAr : world.name}
            </div>
            <div className="text-xs text-[#94A3B8] truncate">
              {isAr ? world.subtitleAr : world.subtitle}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Era Indicator & Direct [Q] Switch */}
          <button
            type="button"
            onClick={handleShift}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              chamber.realm === 'A'
                ? 'bg-amber-500/15 border-amber-400/50 text-amber-300 hover:bg-amber-500/25'
                : 'bg-sky-500/15 border-sky-400/50 text-sky-300 hover:bg-sky-500/25'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {chamber.realm === 'A'
                ? isAr
                  ? 'عصر الشمس [Q]'
                  : 'Sun Era [Q]'
                : isAr
                  ? 'عصر النجوم [Q]'
                  : 'Astral Night [Q]'}
            </span>
          </button>

          {/* Art-Motion Brush Style Switcher */}
          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1E293B] border border-[#334155] text-xs text-[#E2E8F0]">
            <Palette className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <select
              value={artStyle}
              onChange={(e) => onChangeArtStyle(e.target.value as ArtMotionStyleId)}
              className="bg-transparent text-xs font-medium text-white focus:outline-none cursor-pointer"
            >
              {ART_STYLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#0F172A] text-white">
                  {isAr ? opt.labelAr : opt.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            onClick={handleUndo}
            disabled={undoCount === 0}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] disabled:opacity-40 text-xs font-medium text-[#E2E8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'تراجع [Z]' : 'Undo [Z]'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-medium text-[#E2E8F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة [R]' : 'Reset [R]'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showHint
                ? 'bg-amber-500 text-[#0B0F17]'
                : 'bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0]'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            <span>{isAr ? 'تلميح [H]' : 'Hint [H]'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? 'Unmute' : 'Mute'}
            className="p-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-[#E2E8F0] transition-colors shrink-0 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          </button>
        </div>
      </div>

      {/* Live Mission Objective & Telemetry Bar */}
      <div className="px-4 py-2 bg-[#0F172A] border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 text-[#CBD5E1]">
          <span className={chamber.relicCollected ? 'text-amber-300 font-semibold' : ''}>
            {isAr ? 'الأثر المقدس:' : 'Sacred Relic:'}{' '}
            {chamber.relicCollected
              ? isAr
                ? `تم الاستحواذ (${world.relic.nameAr})`
                : `Claimed (${world.relic.name})`
              : isAr
                ? `${world.relic.nameAr} — مطلوب لفتح البوابة`
                : `${world.relic.name} — Required for Portal`}
          </span>
          <span className="text-[#475569]">·</span>
          <span className={chamber.scarabCollected ? 'text-orange-300 font-semibold' : 'text-[#94A3B8]'}>
            {isAr ? 'الجعران الذهبي:' : 'Golden Scarab:'}{' '}
            {chamber.scarabCollected ? (isAr ? 'مكتمل ✓' : 'Found ✓') : isAr ? 'اختياري' : 'Optional'}
          </span>
        </div>

        <div className="flex items-center gap-3 tabular-nums font-medium text-[#E2E8F0]">
          <span>
            {isAr ? 'الخطوات:' : 'Moves:'} {chamber.moves} / {world.parMoves}
          </span>
          <span className="text-[#475569]">·</span>
          <span className={chamber.relicCollected ? 'text-sky-300 font-semibold' : 'text-[#94A3B8]'}>
            {chamber.relicCollected
              ? isAr
                ? 'البوابة الزمنية مفتوحة — ادخل إليها!'
                : 'Stargate Awakened — Enter the Portal!'
              : isAr
                ? 'التقط الأثر أولاً ثم توجه للبوابة'
                : 'Claim the Relic, then reach the Portal'}
          </span>
        </div>
      </div>

      {/* Collapsible Smart Hint Banner */}
      {showHint && (
        <div className="px-4 py-2.5 bg-amber-500/10 border-b border-amber-400/30 text-xs text-amber-100 leading-relaxed">
          <strong className="text-amber-300 me-1.5">
            {isAr ? 'دليل الأثري الذكي:' : 'Explorer Tactician Hint:'}
          </strong>
          {isAr ? world.hintAr : world.hint}
        </div>
      )}

      {/* Living Painterly 2.5D Canvas */}
      <div className="relative bg-[#070A10] flex items-center justify-center p-2 sm:p-3">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onClick={handleCanvasClick}
          className="w-full max-w-[920px] aspect-[920/560] rounded-lg border border-[#1E293B] shadow-inner cursor-pointer"
        />

        {/* Subtle Non-Intrusive Feedback Toast */}
        {feedback && !chamber.won && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-[#0F172A]/95 border border-amber-400/50 text-xs font-medium text-amber-200 shadow-lg pointer-events-none">
            {feedback}
          </div>
        )}

        {/* Chamber Cleared Overlay */}
        {chamber.won && (
          <div className="absolute inset-0 bg-[#050811]/82 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-[#111827] border border-amber-400/40 rounded-xl p-6 text-center shadow-2xl space-y-4">
              <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
                <Trophy className="w-6 h-6" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {isAr ? 'اكتمل اللغز الأثري' : 'Chamber Conquered'}
                </div>
                <h3 className="text-xl font-bold text-white mt-1">
                  {isAr ? world.nameAr : world.name}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-1">
                  {isAr ? world.relic.nameAr : world.relic.name} ·{' '}
                  {chamber.moves} {isAr ? 'خطوة' : 'moves'} (Par {world.parMoves}) ·{' '}
                  {chamber.scarabCollected
                    ? isAr
                      ? 'الجعران الذهبي ✓'
                      : 'Scarab Claimed ✓'
                    : isAr
                      ? 'بدون الجعران'
                      : 'Scarab Missed'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {nextWorld && (
                  <button
                    type="button"
                    onClick={() => onSelectWorld(nextWorld.id)}
                    className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0B0F17] text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isAr ? `العالم التالي: ${nextWorld.nameAr}` : `Next World: ${nextWorld.name}`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAr ? 'إعادة اللعب' : 'Replay'}
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-[#CBD5E1] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAr ? 'قائمة العوالم' : 'All Worlds'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Interactive Controls Strip (Touch, Mouse & Keyboard Legend) */}
      <div className="px-4 py-3 bg-[#111827] border-t border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleMove(-1, 0)}
            aria-label="Move West"
            className="p-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleMove(0, -1)}
            aria-label="Move North"
            className="p-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-white transition-colors cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleMove(0, 1)}
            aria-label="Move South"
            className="p-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-white transition-colors cursor-pointer"
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleMove(1, 0)}
            aria-label="Move East"
            className="p-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-white transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <span className="text-xs text-[#94A3B8] ms-2 hidden sm:inline">
            {isAr ? 'تحرك بالأسهم / WASD أو انقر على البلاطات' : 'Move with WASD / Arrows or click adjacent tiles'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPullMode((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              pullMode
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                : 'bg-[#1E293B] border-[#334155] text-[#CBD5E1] hover:bg-[#334155]'
            }`}
          >
            <Magnet className="w-3.5 h-3.5" />
            <span>{isAr ? 'سحب [Shift]' : 'Pull [Shift]'}</span>
          </button>

          <button
            type="button"
            onClick={handleShift}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/50 text-sky-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{isAr ? 'بدّل البُعد [Q]' : 'Shift Realm [Q]'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleInteract()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{isAr ? 'تدوير / رافعة [E]' : 'Rotate / Lever [E]'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleGrapple()}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              canGrappleNow
                ? 'bg-amber-400 text-[#0B0F17] border-amber-300 hover:bg-amber-300'
                : 'bg-[#1E293B] border-[#334155] text-[#CBD5E1] hover:bg-[#334155]'
            }`}
          >
            <Anchor className="w-3.5 h-3.5" />
            <span>{isAr ? 'خطاف [Space]' : 'Grapple [Space]'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
