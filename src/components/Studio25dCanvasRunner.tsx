import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../types/forge';
import type { Studio25dChoice, Studio25dGameSpec } from '../types/studio25d';

interface Studio25dCanvasRunnerProps {
  game: Studio25dGameSpec;
  language: Language;
  onFinish: (score: number, won: boolean) => void;
}

type RunnerPhase = 'intro' | 'playing' | 'twist' | 'won' | 'lost';

interface FxParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface ScorePopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface WeatherDrop {
  x: number;
  y: number;
  speed: number;
  size: number;
  drift: number;
}

const W = 840;
const H = 490;

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(56,189,248,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(parseInt(clean.slice(0, 2), 16) * factor);
  const g = clamp(parseInt(clean.slice(2, 4), 16) * factor);
  const b = clamp(parseInt(clean.slice(4, 6), 16) * factor);
  return `rgb(${r},${g},${b})`;
}

function playSfx(enabled: boolean, freq: number, dur = 0.09, type: OscillatorType = 'triangle') {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.6), ctx.currentTime + dur);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    window.setTimeout(() => ctx.close().catch(() => undefined), (dur + 0.05) * 1000);
  } catch {
    // ignore audio restrictions
  }
}

// 12x10 bunker/corridor map for raycast_fps
const FPS_MAP = [
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  [1, 0, 2, 0, 0, 0, 0, 0, 0, 2, 0, 1],
  [1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 2, 0, 0, 1, 1, 0, 0, 2, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 1],
  [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
];

export function Studio25dCanvasRunner({ game, language, onFinish }: Studio25dCanvasRunnerProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const phaseRef = useRef<RunnerPhase>('intro');
  const gameRef = useRef<Studio25dGameSpec>(game);
  gameRef.current = game;

  const [phase, setPhase] = useState<RunnerPhase>('intro');
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(game.tuning.startingLives);
  const [muted, setMuted] = useState(false);
  const [chosenTwist, setChosenTwist] = useState<string | null>(null);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const stateRef = useRef({
    score: 0,
    lives: 4,
    speedBoost: 0,
    twistShown: false,
    time: 0,
    shake: 0,
    actionCooldown: 0,
    slashTimer: 0,
    muzzleTimer: 0,
    particles: [] as FxParticle[],
    popups: [] as ScorePopup[],
    weather: [] as WeatherDrop[],

    // raycast_fps
    fpsX: 1.8,
    fpsY: 4.5,
    fpsAngle: 0,
    fpsEnemies: [] as Array<{ x: number; y: number; hp: number; alive: boolean; phase: number }>,
    fpsCells: [] as Array<{ x: number; y: number; active: boolean }>,

    // iso_dungeon
    isoX: 4.5,
    isoY: 4.5,
    isoEnemies: [] as Array<{ x: number; y: number; phase: number; hp: number }>,
    isoGems: [] as Array<{ x: number; y: number; active: boolean }>,

    // iso_strategy
    stratLane: 1,
    stratAllies: [] as Array<{ lane: number; prog: number; hp: number }>,
    stratEnemies: [] as Array<{ lane: number; prog: number; hp: number }>,
    stratSpawnTimer: 0,
    stratEnergy: 100,

    // brawler_25d
    brawlX: 200,
    brawlZ: 0.55,
    brawlY: 0,
    brawlVy: 0,
    brawlDir: 1,
    brawlEnemies: [] as Array<{ x: number; z: number; hp: number; hitFlash: number }>,
    brawlPickups: [] as Array<{ x: number; z: number; active: boolean }>,
    brawlScroll: 0,

    // horizon_race
    raceX: 0, // -1..1
    racePos: 0,
    raceCurve: 0,
    raceSpeed: 1,
    raceObjects: [] as Array<{ z: number; x: number; kind: 'gate' | 'rival' }>,

    // tunnel_runner
    tunLane: 0, // -1, 0, 1
    tunLaneVis: 0,
    tunEntities: [] as Array<{ z: number; lane: number; kind: 'ring' | 'barrier' | 'enemy' }>,
    tunShots: [] as Array<{ z: number; lane: number }>,
    tunSpawn: 0,

    // platform_25d
    platX: 120,
    platY: 260,
    platVx: 0,
    platVy: 0,
    platGround: false,
    platGems: [] as Array<{ x: number; y: number; active: boolean }>,
    platEnemies: [] as Array<{ x: number; y: number; vx: number; minX: number; maxX: number }>,
  });

  const setPhaseBoth = (next: RunnerPhase) => {
    phaseRef.current = next;
    setPhase(next);
  };

  const spawnBurst = (x: number, y: number, color: string, count = 14) => {
    const s = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 145;
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 20,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        size: 2.5 + Math.random() * 4,
        color,
      });
    }
  };

  const addPopup = (x: number, y: number, text: string, color = '#FDE047') => {
    stateRef.current.popups.push({ x, y, text, color, life: 0.85 });
  };

  const resetWorld = useCallback(() => {
    const g = gameRef.current;
    const s = stateRef.current;
    s.score = 0;
    s.lives = g.tuning.startingLives;
    s.speedBoost = 0;
    s.twistShown = false;
    s.time = 0;
    s.shake = 0;
    s.actionCooldown = 0;
    s.slashTimer = 0;
    s.muzzleTimer = 0;
    s.particles = [];
    s.popups = [];
    s.weather = Array.from({ length: 55 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      speed: 80 + Math.random() * 200,
      size: 1.5 + Math.random() * 2.5,
      drift: (Math.random() - 0.5) * 40,
    }));

    // FPS
    s.fpsX = 1.8;
    s.fpsY = 4.5;
    s.fpsAngle = 0;
    s.fpsEnemies = [
      { x: 4.5, y: 1.8, hp: 2, alive: true, phase: 0 },
      { x: 8.5, y: 4.5, hp: 2, alive: true, phase: 1.2 },
      { x: 6.5, y: 7.5, hp: 2, alive: true, phase: 2.4 },
      { x: 9.8, y: 2.2, hp: 2, alive: true, phase: 3.1 },
    ];
    s.fpsCells = [
      { x: 3.5, y: 4.5, active: true },
      { x: 5.5, y: 2.5, active: true },
      { x: 7.5, y: 4.5, active: true },
      { x: 9.5, y: 6.5, active: true },
      { x: 2.5, y: 7.5, active: true },
    ];

    // Iso dungeon
    s.isoX = 4.5;
    s.isoY = 4.5;
    s.isoEnemies = [
      { x: 1.5, y: 1.5, phase: 0, hp: 2 },
      { x: 7.5, y: 1.8, phase: 1.4, hp: 2 },
      { x: 7.2, y: 7.2, phase: 2.8, hp: 2 },
      { x: 1.8, y: 7.1, phase: 4.1, hp: 2 },
    ];
    s.isoGems = Array.from({ length: 7 }, (_, i) => ({
      x: 1.3 + ((i * 2.3) % 6.4),
      y: 1.2 + ((i * 3.1) % 6.4),
      active: true,
    }));

    // Iso strategy
    s.stratLane = 1;
    s.stratAllies = [];
    s.stratEnemies = [
      { lane: 0, prog: 0.92, hp: 2 },
      { lane: 2, prog: 0.85, hp: 2 },
    ];
    s.stratSpawnTimer = 1.6;
    s.stratEnergy = 100;

    // Brawler
    s.brawlX = 210;
    s.brawlZ = 0.56;
    s.brawlY = 0;
    s.brawlVy = 0;
    s.brawlDir = 1;
    s.brawlScroll = 0;
    s.brawlEnemies = [
      { x: 520, z: 0.35, hp: 2, hitFlash: 0 },
      { x: 640, z: 0.65, hp: 2, hitFlash: 0 },
      { x: 760, z: 0.45, hp: 2, hitFlash: 0 },
    ];
    s.brawlPickups = [
      { x: 390, z: 0.42, active: true },
      { x: 610, z: 0.72, active: true },
    ];

    // Horizon race
    s.raceX = 0;
    s.racePos = 0;
    s.raceCurve = 0;
    s.raceSpeed = 1;
    s.raceObjects = [
      { z: 0.45, x: -0.35, kind: 'gate' },
      { z: 0.72, x: 0.32, kind: 'rival' },
      { z: 0.95, x: 0.0, kind: 'gate' },
    ];

    // Tunnel runner
    s.tunLane = 0;
    s.tunLaneVis = 0;
    s.tunEntities = [
      { z: 0.35, lane: 0, kind: 'ring' },
      { z: 0.62, lane: -1, kind: 'barrier' },
      { z: 0.85, lane: 1, kind: 'enemy' },
    ];
    s.tunShots = [];
    s.tunSpawn = 0.7;

    // Platform 2.5D
    s.platX = 110;
    s.platY = 260;
    s.platVx = 0;
    s.platVy = 0;
    s.platGround = false;
    s.platGems = [
      { x: 250, y: 268, active: true },
      { x: 430, y: 205, active: true },
      { x: 615, y: 165, active: true },
      { x: 735, y: 265, active: true },
      { x: 340, y: 345, active: true },
    ];
    s.platEnemies = [
      { x: 400, y: 382, vx: 75, minX: 240, maxX: 560 },
      { x: 650, y: 215, vx: -65, minX: 560, maxX: 745 },
    ];

    setScore(0);
    setLives(s.lives);
    setChosenTwist(null);
  }, []);

  useEffect(() => {
    resetWorld();
    setPhaseBoth('intro');
  }, [game.id, resetWorld]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      keysRef.current.add(e.code);
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const addScore = (pts: number, px = W / 2, py = H / 2 - 40, label?: string) => {
    const s = stateRef.current;
    const g = gameRef.current;
    s.score += pts;
    setScore(s.score);
    addPopup(px, py, label ?? `+${pts}`, g.tuning.accent);
    playSfx(g.tuning.soundEnabled && !mutedRef.current, 620, 0.08, 'triangle');

    if (!s.twistShown && g.choices.length > 0 && s.score >= Math.round(g.tuning.targetScore * 0.45)) {
      s.twistShown = true;
      setPhaseBoth('twist');
      return;
    }
    if (s.score >= g.tuning.targetScore) {
      setPhaseBoth('won');
      playSfx(g.tuning.soundEnabled && !mutedRef.current, 880, 0.25, 'sine');
      onFinish(s.score, true);
    }
  };

  const takeDamage = (px = W / 2, py = H / 2) => {
    const s = stateRef.current;
    const g = gameRef.current;
    s.lives = Math.max(0, s.lives - 1);
    s.shake = 10;
    setLives(s.lives);
    spawnBurst(px, py, '#F43F5E', 18);
    addPopup(px, py - 24, '-1 ❤️', '#FB7185');
    playSfx(g.tuning.soundEnabled && !mutedRef.current, 160, 0.16, 'sawtooth');
    if (s.lives <= 0) {
      setPhaseBoth('lost');
      onFinish(s.score, false);
    }
  };

  const handleChoice = (choice: Studio25dChoice) => {
    const s = stateRef.current;
    s.score += choice.bonusScore;
    if (choice.speedBoost) s.speedBoost += choice.speedBoost;
    if (choice.extraLives) {
      s.lives += choice.extraLives;
      setLives(s.lives);
    }
    setScore(s.score);
    setChosenTwist(isAr ? choice.labelAr : choice.label);
    spawnBurst(W / 2, H / 2, gameRef.current.tuning.accent, 28);
    playSfx(gameRef.current.tuning.soundEnabled && !mutedRef.current, 740, 0.16, 'sine');
    if (s.score >= gameRef.current.tuning.targetScore) {
      setPhaseBoth('won');
      onFinish(s.score, true);
    } else {
      setPhaseBoth('playing');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;
    let last = performance.now();

    const drawWeather = (dt: number, g: Studio25dGameSpec) => {
      if (g.tuning.weather === 'clear') return;
      const s = stateRef.current;
      ctx.save();
      for (const p of s.weather) {
        if (phaseRef.current === 'playing') {
          p.y += (g.tuning.weather === 'embers' ? -p.speed * 0.45 : p.speed) * dt;
          p.x += p.drift * dt;
          if (p.y > H + 10) {
            p.y = -10;
            p.x = Math.random() * W;
          }
          if (p.y < -15) {
            p.y = H + 10;
            p.x = Math.random() * W;
          }
          if (p.x < -10) p.x = W + 10;
          if (p.x > W + 10) p.x = -10;
        }
        if (g.tuning.weather === 'rain') {
          ctx.strokeStyle = 'rgba(186,230,253,0.38)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + 14);
          ctx.stroke();
        } else if (g.tuning.weather === 'embers') {
          ctx.fillStyle = 'rgba(251,146,60,0.85)';
          ctx.shadowColor = '#FB923C';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (g.tuning.weather === 'golddust') {
          ctx.fillStyle = 'rgba(253,224,71,0.55)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    };

    const drawParticlesAndPopups = (dt: number) => {
      const s = stateRef.current;
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          s.particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pop = s.popups[i];
        pop.y -= 42 * dt;
        pop.life -= dt;
        if (pop.life <= 0) {
          s.popups.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, pop.life / 0.85);
        ctx.font = 'bold 17px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    };

    const drawVignette = () => {
      const grad = ctx.createRadialGradient(W / 2, H / 2, W * 0.25, W / 2, H / 2, W * 0.65);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(2,6,23,0.52)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    };

    const drawExtrudedBox = (
      x: number,
      y: number,
      w: number,
      h: number,
      depth: number,
      baseColor: string
    ) => {
      // Front face
      ctx.fillStyle = baseColor;
      ctx.fillRect(x, y, w, h);
      // Top bevel face
      ctx.fillStyle = shadeHex(baseColor, 1.32);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + depth * 0.7, y - depth * 0.45);
      ctx.lineTo(x + w + depth * 0.7, y - depth * 0.45);
      ctx.lineTo(x + w, y);
      ctx.closePath();
      ctx.fill();
      // Right side face
      ctx.fillStyle = shadeHex(baseColor, 0.7);
      ctx.beginPath();
      ctx.moveTo(x + w, y);
      ctx.lineTo(x + w + depth * 0.7, y - depth * 0.45);
      ctx.lineTo(x + w + depth * 0.7, y + h - depth * 0.45);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      // Specular highlight edge
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();
    };

    // Isometric helper
    const isoProj = (gx: number, gy: number, gz: number, tilt: number) => {
      const tw = 58;
      const th = 29 * tilt;
      return {
        sx: W / 2 + (gx - gy) * (tw / 2),
        sy: 118 + (gx + gy) * (th / 2) - gz * 28,
      };
    };

    const drawIsoTile = (gx: number, gy: number, height: number, color: string, tilt: number) => {
      const tw = 58;
      const th = 29 * tilt;
      const top = isoProj(gx, gy, height, tilt);
      const depth = 22 + height * 28;
      // Top diamond
      ctx.fillStyle = shadeHex(color, 1.15);
      ctx.beginPath();
      ctx.moveTo(top.sx, top.sy - th / 2);
      ctx.lineTo(top.sx + tw / 2, top.sy);
      ctx.lineTo(top.sx, top.sy + th / 2);
      ctx.lineTo(top.sx - tw / 2, top.sy);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();
      // Left extruded face
      ctx.fillStyle = shadeHex(color, 0.76);
      ctx.beginPath();
      ctx.moveTo(top.sx - tw / 2, top.sy);
      ctx.lineTo(top.sx, top.sy + th / 2);
      ctx.lineTo(top.sx, top.sy + th / 2 + depth);
      ctx.lineTo(top.sx - tw / 2, top.sy + depth);
      ctx.closePath();
      ctx.fill();
      // Right extruded face
      ctx.fillStyle = shadeHex(color, 0.56);
      ctx.beginPath();
      ctx.moveTo(top.sx + tw / 2, top.sy);
      ctx.lineTo(top.sx, top.sy + th / 2);
      ctx.lineTo(top.sx, top.sy + th / 2 + depth);
      ctx.lineTo(top.sx + tw / 2, top.sy + depth);
      ctx.closePath();
      ctx.fill();
    };

    const drawSkyAndRays = (g: Studio25dGameSpec, t: number) => {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, g.tuning.bgTop);
      sky.addColorStop(1, g.tuning.bgBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
      // Soft atmospheric sun/moon
      const sunX = W * 0.74;
      const sunY = H * 0.24;
      const orb = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 180);
      orb.addColorStop(0, 'rgba(255,251,235,0.55)');
      orb.addColorStop(0.35, hexToRgba(g.tuning.accent, 0.25));
      orb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, W, H);
      // Diagonal volumetric god rays
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 3; i++) {
        const bx = W * (0.2 + i * 0.28) + Math.sin(t * 0.4 + i) * 18;
        const rGrad = ctx.createLinearGradient(bx, 0, bx - 120, H);
        rGrad.addColorStop(0, hexToRgba(g.tuning.accent, 0.12));
        rGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rGrad;
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx + 70, 0);
        ctx.lineTo(bx - 110, H);
        ctx.lineTo(bx - 180, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    };

    // ==================== ENGINE 1: RAYCAST 2.5D FPS ====================
    const tickRaycast = (dt: number, g: Studio25dGameSpec) => {
      const s = stateRef.current;
      const keys = keysRef.current;
      const spd = (2.6 + s.speedBoost * 2.2) * g.tuning.speedMult;
      const rotSpd = 2.4;

      if (phaseRef.current === 'playing') {
        if (keys.has('KeyA') || keys.has('ArrowLeft')) s.fpsAngle -= rotSpd * dt;
        if (keys.has('KeyD') || keys.has('ArrowRight')) s.fpsAngle += rotSpd * dt;
        let move = 0;
        if (keys.has('KeyW') || keys.has('ArrowUp')) move += 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) move -= 1;
        const nx = s.fpsX + Math.cos(s.fpsAngle) * move * spd * dt;
        const ny = s.fpsY + Math.sin(s.fpsAngle) * move * spd * dt;
        if (FPS_MAP[Math.floor(s.fpsY)]?.[Math.floor(nx)] === 0) s.fpsX = nx;
        if (FPS_MAP[Math.floor(ny)]?.[Math.floor(s.fpsX)] === 0) s.fpsY = ny;

        if (s.muzzleTimer > 0) s.muzzleTimer -= dt;
        if (s.actionCooldown > 0) s.actionCooldown -= dt;
        if (keys.has('Space') && s.actionCooldown <= 0) {
          s.actionCooldown = 0.25;
          s.muzzleTimer = 0.1;
          s.shake = 4;
          playSfx(g.tuning.soundEnabled && !mutedRef.current, 280, 0.1, 'sawtooth');
          // Hit check forward cone
          for (const en of s.fpsEnemies) {
            if (!en.alive) continue;
            const dx = en.x - s.fpsX;
            const dy = en.y - s.fpsY;
            const dist = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx) - s.fpsAngle;
            const diff = Math.atan2(Math.sin(ang), Math.cos(ang));
            if (Math.abs(diff) < 0.26 && dist < 7.5) {
              en.hp -= 1;
              spawnBurst(W / 2, H / 2 - 20, g.tuning.accent, 14);
              if (en.hp <= 0) {
                en.alive = false;
                addScore(110, W / 2, H / 2 - 40, '+110 HIT!');
                // respawn elsewhere
                window.setTimeout(() => {
                  en.x = 2 + Math.random() * 8;
                  en.y = 2 + Math.random() * 6;
                  if (FPS_MAP[Math.floor(en.y)]?.[Math.floor(en.x)] === 0) {
                    en.hp = 2;
                    en.alive = true;
                  }
                }, 2600);
              } else {
                addPopup(W / 2, H / 2 - 50, 'DAMAGE!', '#F97316');
              }
              break;
            }
          }
        }

        // Collect cells & enemy movement
        for (const c of s.fpsCells) {
          if (!c.active) continue;
          if (Math.hypot(c.x - s.fpsX, c.y - s.fpsY) < 0.65) {
            c.active = false;
            addScore(75, W / 2, H / 2 + 10);
            spawnBurst(W / 2, H / 2, '#FDE047', 16);
          }
        }
        for (const en of s.fpsEnemies) {
          if (!en.alive) continue;
          en.phase += dt * g.tuning.enemySpeedMult;
          const dx = s.fpsX - en.x;
          const dy = s.fpsY - en.y;
          const d = Math.hypot(dx, dy);
          if (d > 0.65 && d < 6.5) {
            const ex = en.x + (dx / d) * 0.55 * g.tuning.enemySpeedMult * dt;
            const ey = en.y + (dy / d) * 0.55 * g.tuning.enemySpeedMult * dt;
            if (FPS_MAP[Math.floor(en.y)]?.[Math.floor(ex)] === 0) en.x = ex;
            if (FPS_MAP[Math.floor(ey)]?.[Math.floor(en.x)] === 0) en.y = ey;
          } else if (d <= 0.65) {
            en.x = Math.max(1.5, Math.min(10.2, en.x - dx * 2));
            en.y = Math.max(1.5, Math.min(8.2, en.y - dy * 2));
            takeDamage(W / 2, H / 2);
          }
        }
      }

      // Ceiling & Floor
      const horizon = H / 2 + (g.tuning.depthTilt - 1) * 40;
      const ceilGrad = ctx.createLinearGradient(0, 0, 0, horizon);
      ceilGrad.addColorStop(0, g.tuning.bgTop);
      ceilGrad.addColorStop(1, shadeHex(g.tuning.bgBottom, 0.7));
      ctx.fillStyle = ceilGrad;
      ctx.fillRect(0, 0, W, horizon);

      const floorGrad = ctx.createLinearGradient(0, horizon, 0, H);
      floorGrad.addColorStop(0, shadeHex(g.tuning.floorColor, 0.45));
      floorGrad.addColorStop(1, g.tuning.floorColor);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, horizon, W, H - horizon);

      // Raycasting columns
      const numRays = 210;
      const fov = 1.05;
      const colW = W / numRays;
      const zBuffer = new Float32Array(numRays);

      for (let i = 0; i < numRays; i++) {
        const rayAngle = s.fpsAngle - fov / 2 + (i / numRays) * fov;
        const rdx = Math.cos(rayAngle);
        const rdy = Math.sin(rayAngle);
        let dist = 0.08;
        let hit = 0;
        let sideShade = 1;
        let texX = 0;
        while (dist < 14 && hit === 0) {
          dist += 0.05;
          const rx = s.fpsX + rdx * dist;
          const ry = s.fpsY + rdy * dist;
          const mx = Math.floor(rx);
          const my = Math.floor(ry);
          hit = FPS_MAP[my]?.[mx] ?? 1;
          if (hit > 0) {
            const fx = rx - mx;
            const fy = ry - my;
            sideShade = Math.abs(fx - 0.5) > Math.abs(fy - 0.5) ? 0.78 : 1.0;
            texX = Math.abs(fx - 0.5) > Math.abs(fy - 0.5) ? fy : fx;
          }
        }
        const perp = Math.max(0.2, dist * Math.cos(rayAngle - s.fpsAngle));
        zBuffer[i] = perp;
        const wallH = Math.min(H * 1.4, (H * 0.92) / perp);
        const wallTop = horizon - wallH / 2;
        const fog = Math.max(0.18, 1 - (perp / 11) * (0.4 + g.tuning.fogStrength * 0.6));
        const baseWall = hit === 2 ? g.tuning.accent : g.tuning.wallColor;
        const panel = Math.sin(texX * Math.PI * 4) * 0.08 + 1;
        ctx.fillStyle = shadeHex(baseWall, fog * sideShade * panel);
        ctx.fillRect(i * colW, wallTop, colW + 1, wallH);
        // Subtle glowing trim line along walls
        if (hit === 2 || Math.floor(texX * 8) % 4 === 0) {
          ctx.fillStyle = hexToRgba(g.tuning.accent, fog * 0.25);
          ctx.fillRect(i * colW, wallTop + wallH * 0.12, colW + 1, Math.max(2, wallH * 0.04));
        }
      }

      // Billboard sprites (cells & enemies) sorted by distance
      const sprites: Array<{ x: number; y: number; kind: 'enemy' | 'cell'; dist: number }> = [];
      for (const c of s.fpsCells) {
        if (c.active) sprites.push({ x: c.x, y: c.y, kind: 'cell', dist: Math.hypot(c.x - s.fpsX, c.y - s.fpsY) });
      }
      for (const en of s.fpsEnemies) {
        if (en.alive) sprites.push({ x: en.x, y: en.y, kind: 'enemy', dist: Math.hypot(en.x - s.fpsX, en.y - s.fpsY) });
      }
      sprites.sort((a, b) => b.dist - a.dist);

      for (const sp of sprites) {
        const dx = sp.x - s.fpsX;
        const dy = sp.y - s.fpsY;
        const ang = Math.atan2(dy, dx) - s.fpsAngle;
        const norm = Math.atan2(Math.sin(ang), Math.cos(ang));
        if (Math.abs(norm) > fov * 0.72) continue;
        const sx = (0.5 + norm / fov) * W;
        const rayIdx = Math.max(0, Math.min(numRays - 1, Math.floor((sx / W) * numRays)));
        if (sp.dist > zBuffer[rayIdx] + 0.15) continue;
        const sz = Math.min(220, (H * 0.56) / Math.max(0.4, sp.dist));
        const bob = Math.sin(s.time * 4 + sp.x) * 6;
        if (sp.kind === 'cell') {
          ctx.save();
          ctx.fillStyle = '#FDE047';
          ctx.shadowColor = '#FDE047';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(sx, horizon + bob, sz * 0.22, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          ctx.fillStyle = shadeHex('#EF4444', Math.max(0.35, 1 - sp.dist / 12));
          ctx.shadowColor = '#F43F5E';
          ctx.shadowBlur = 12;
          // Body silhouette
          ctx.beginPath();
          ctx.roundRect(sx - sz * 0.26, horizon - sz * 0.42 + bob, sz * 0.52, sz * 0.85, 12);
          ctx.fill();
          // Glowing visor
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(sx - sz * 0.18, horizon - sz * 0.26 + bob, sz * 0.36, sz * 0.1);
          ctx.restore();
        }
      }

      // First-person tactical rifle + bob + muzzle flash
      const bobX = Math.sin(s.time * 8) * (keysRef.current.has('KeyW') ? 8 : 2);
      const bobY = Math.abs(Math.cos(s.time * 8)) * (keysRef.current.has('KeyW') ? 8 : 2);
      if (s.muzzleTimer > 0) {
        ctx.save();
        ctx.fillStyle = '#FEF08A';
        ctx.shadowColor = '#F97316';
        ctx.shadowBlur = 32;
        ctx.beginPath();
        ctx.arc(W / 2 + bobX, H - 140 + bobY, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(W / 2 + 65 + bobX, H - 145 + bobY, 64, 155);
      ctx.fillStyle = '#475569';
      ctx.fillRect(W / 2 + 82 + bobX, H - 178 + bobY, 26, 54);
      ctx.fillStyle = g.tuning.accent;
      ctx.fillRect(W / 2 + 88 + bobX, H - 172 + bobY, 14, 10);

      // Crosshair
      ctx.strokeStyle = hexToRgba(g.tuning.accent, 0.9);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(W / 2, horizon, 10, 0, Math.PI * 2);
      ctx.stroke();

      // Minimap (top right)
      const mmX = W - 134;
      const mmY = 14;
      ctx.fillStyle = 'rgba(2,6,23,0.72)';
      ctx.fillRect(mmX - 4, mmY - 4, 128, 108);
      for (let r = 0; r < FPS_MAP.length; r++) {
        for (let c = 0; c < FPS_MAP[r].length; c++) {
          if (FPS_MAP[r][c] > 0) {
            ctx.fillStyle = FPS_MAP[r][c] === 2 ? g.tuning.accent : '#475569';
            ctx.fillRect(mmX + c * 10, mmY + r * 10, 9, 9);
          }
        }
      }
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(mmX + s.fpsX * 10, mmY + s.fpsY * 10, 3.5, 0, Math.PI * 2);
      ctx.fill();
    };

    // ==================== ENGINE 2: ISOMETRIC DUNGEON RPG ====================
    const tickIsoDungeon = (dt: number, g: Studio25dGameSpec) => {
      const s = stateRef.current;
      const keys = keysRef.current;
      const spd = (3.4 + s.speedBoost * 2.2) * g.tuning.speedMult;

      if (phaseRef.current === 'playing') {
        let dx = 0;
        let dy = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) { dx -= 1; dy += 1; }
        if (keys.has('KeyD') || keys.has('ArrowRight')) { dx += 1; dy -= 1; }
        if (keys.has('KeyW') || keys.has('ArrowUp')) { dx -= 1; dy -= 1; }
        if (keys.has('KeyS') || keys.has('ArrowDown')) { dx += 1; dy += 1; }
        if (dx || dy) {
          const l = Math.hypot(dx, dy);
          s.isoX = Math.max(0.5, Math.min(7.5, s.isoX + (dx / l) * spd * dt));
          s.isoY = Math.max(0.5, Math.min(7.5, s.isoY + (dy / l) * spd * dt));
        }

        if (s.slashTimer > 0) s.slashTimer -= dt;
        if (s.actionCooldown > 0) s.actionCooldown -= dt;
        if (keys.has('Space') && s.actionCooldown <= 0) {
          s.actionCooldown = 0.35;
          s.slashTimer = 0.25;
          const p = isoProj(s.isoX, s.isoY, 0.3, g.tuning.depthTilt);
          spawnBurst(p.sx, p.sy, g.tuning.accent, 18);
          playSfx(g.tuning.soundEnabled && !mutedRef.current, 500, 0.1, 'triangle');
          for (const en of s.isoEnemies) {
            if (Math.hypot(en.x - s.isoX, en.y - s.isoY) < 1.9) {
              en.x = Math.random() > 0.5 ? 0.9 : 7.1;
              en.y = Math.random() > 0.5 ? 0.9 : 7.1;
              addScore(95, p.sx, p.sy - 28, '+95 SLASH!');
            }
          }
        }

        for (const gem of s.isoGems) {
          if (!gem.active) continue;
          if (Math.hypot(gem.x - s.isoX, gem.y - s.isoY) < 0.72) {
            const p = isoProj(gem.x, gem.y, 0.3, g.tuning.depthTilt);
            gem.x = 1 + Math.random() * 6;
            gem.y = 1 + Math.random() * 6;
            addScore(65, p.sx, p.sy - 20);
            spawnBurst(p.sx, p.sy, '#FDE047', 14);
          }
        }
        for (const en of s.isoEnemies) {
          const ex = s.isoX - en.x;
          const ey = s.isoY - en.y;
          const d = Math.hypot(ex, ey);
          if (d > 0.55) {
            en.x += (ex / d) * 1.15 * g.tuning.enemySpeedMult * dt;
            en.y += (ey / d) * 1.15 * g.tuning.enemySpeedMult * dt;
          } else {
            const p = isoProj(s.isoX, s.isoY, 0.3, g.tuning.depthTilt);
            en.x = 1 + Math.random() * 6;
            en.y = 1 + Math.random() * 6;
            takeDamage(p.sx, p.sy);
          }
        }
      }

      drawSkyAndRays(g, s.time);

      // Draw extruded 8x8 isometric grid
      for (let gx = 0; gx < 8; gx++) {
        for (let gy = 0; gy < 8; gy++) {
          const isPillar = (gx === 0 || gx === 7) && (gy === 0 || gy === 7);
          const h = isPillar ? 0.65 : (gx + gy) % 5 === 0 ? 0.14 : 0;
          const col = (gx + gy) % 2 === 0 ? g.tuning.floorColor : shadeHex(g.tuning.floorColor, 1.2);
          drawIsoTile(gx, gy, h, isPillar ? g.tuning.wallColor : col, g.tuning.depthTilt);
          if (isPillar) {
            const lp = isoProj(gx, gy, h + 0.3, g.tuning.depthTilt);
            ctx.save();
            ctx.fillStyle = g.tuning.accent;
            ctx.shadowColor = g.tuning.accent;
            ctx.shadowBlur = 22;
            ctx.beginPath();
            ctx.arc(lp.sx, lp.sy - 8, 6 + Math.sin(s.time * 5 + gx) * 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // Draw gems
      for (const gem of s.isoGems) {
        const p = isoProj(gem.x, gem.y, 0.32 + Math.sin(s.time * 4 + gem.x) * 0.12, g.tuning.depthTilt);
        ctx.save();
        ctx.fillStyle = '#FDE047';
        ctx.shadowColor = '#FDE047';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(p.sx, p.sy - 12);
        ctx.lineTo(p.sx + 9, p.sy);
        ctx.lineTo(p.sx, p.sy + 12);
        ctx.lineTo(p.sx - 9, p.sy);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Slash shockwave
      if (s.slashTimer > 0) {
        const p = isoProj(s.isoX, s.isoY, 0.25, g.tuning.depthTilt);
        ctx.save();
        ctx.strokeStyle = g.tuning.accent;
        ctx.lineWidth = 4;
        ctx.shadowColor = g.tuning.accent;
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy, 58, 28 * g.tuning.depthTilt, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Enemies
      for (const en of s.isoEnemies) {
        const p = isoProj(en.x, en.y, 0.15, g.tuning.depthTilt);
        ctx.fillStyle = 'rgba(0,0,0,0.42)';
        ctx.beginPath();
        ctx.ellipse(p.sx, p.sy + 4, 15, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.roundRect(p.sx - 12, p.sy - 30, 24, 30, 8);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(p.sx - 6, p.sy - 21, 4, 4);
        ctx.fillRect(p.sx + 2, p.sy - 21, 4, 4);
      }

      // Articulated 2.5D hero
      const hp = isoProj(s.isoX, s.isoY, 0.2, g.tuning.depthTilt);
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(hp.sx, hp.sy + 5, 16, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = g.tuning.accent;
      ctx.shadowColor = g.tuning.accent;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.roundRect(hp.sx - 11, hp.sy - 28, 22, 26, 7);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(hp.sx, hp.sy - 34, 9, 0, Math.PI * 2);
      ctx.fill();
    };

    // ==================== ENGINE 3: ISOMETRIC STRATEGY ====================
    const tickIsoStrategy = (dt: number, g: Studio25dGameSpec) => {
      const s = stateRef.current;
      const keys = keysRef.current;

      if (phaseRef.current === 'playing') {
        s.stratEnergy = Math.min(100, s.stratEnergy + dt * 32);
        if (s.actionCooldown > 0) s.actionCooldown -= dt;
        if ((keys.has('KeyW') || keys.has('ArrowUp')) && s.actionCooldown <= 0) {
          s.stratLane = Math.max(0, s.stratLane - 1);
          s.actionCooldown = 0.18;
        }
        if ((keys.has('KeyS') || keys.has('ArrowDown')) && s.actionCooldown <= 0) {
          s.stratLane = Math.min(2, s.stratLane + 1);
          s.actionCooldown = 0.18;
        }
        if (keys.has('Space') && s.actionCooldown <= 0 && s.stratEnergy >= 25) {
          s.stratEnergy -= 25;
          s.actionCooldown = 0.24;
          s.stratAllies.push({ lane: s.stratLane, prog: 0.08, hp: 2 });
          playSfx(g.tuning.soundEnabled && !mutedRef.current, 460, 0.08, 'triangle');
        }
        s.stratSpawnTimer -= dt * g.tuning.enemySpeedMult;
        if (s.stratSpawnTimer <= 0) {
          s.stratSpawnTimer = 1.9 + Math.random() * 0.9;
          s.stratEnemies.push({ lane: Math.floor(Math.random() * 3), prog: 0.94, hp: 2 });
        }

        const marchSpd = (0.28 + s.speedBoost * 0.12) * g.tuning.speedMult;
        for (const a of s.stratAllies) a.prog += marchSpd * dt;
        for (const e of s.stratEnemies) e.prog -= 0.16 * g.tuning.enemySpeedMult * dt;

        // Collisions
        for (let i = s.stratAllies.length - 1; i >= 0; i--) {
          const a = s.stratAllies[i];
          let hit = false;
          for (let j = s.stratEnemies.length - 1; j >= 0; j--) {
            const e = s.stratEnemies[j];
            if (a.lane === e.lane && Math.abs(a.prog - e.prog) < 0.07) {
              const p = isoProj(a.prog * 7, a.lane * 2.2 + 1.2, 0.25, g.tuning.depthTilt);
              spawnBurst(p.sx, p.sy, g.tuning.accent, 12);
              addScore(70, p.sx, p.sy - 20);
              s.stratEnemies.splice(j, 1);
              hit = true;
              break;
            }
          }
          if (hit) {
            s.stratAllies.splice(i, 1);
          } else if (a.prog >= 0.96) {
            const p = isoProj(7, a.lane * 2.2 + 1.2, 0.4, g.tuning.depthTilt);
            spawnBurst(p.sx, p.sy, '#FDE047', 16);
            addScore(95, p.sx, p.sy - 24, '+95 SIEGE!');
            s.stratAllies.splice(i, 1);
          }
        }
        for (let j = s.stratEnemies.length - 1; j >= 0; j--) {
          if (s.stratEnemies[j].prog <= 0.05) {
            const p = isoProj(0.4, s.stratEnemies[j].lane * 2.2 + 1.2, 0.35, g.tuning.depthTilt);
            takeDamage(p.sx, p.sy);
            s.stratEnemies.splice(j, 1);
          }
        }
      }

      drawSkyAndRays(g, s.time);

      for (let gx = 0; gx < 8; gx++) {
        for (let lane = 0; lane < 3; lane++) {
          const gy = lane * 2.2 + 1.2;
          const active = lane === s.stratLane;
          drawIsoTile(
            gx,
            gy,
            active ? 0.16 : 0,
            active ? shadeHex(g.tuning.accent, 0.65) : g.tuning.floorColor,
            g.tuning.depthTilt
          );
        }
      }

      // Draw HQ & Enemy towers
      for (let lane = 0; lane < 3; lane++) {
        const gy = lane * 2.2 + 1.2;
        const pAlly = isoProj(0.2, gy, 0.5, g.tuning.depthTilt);
        ctx.fillStyle = lane === s.stratLane ? g.tuning.accent : '#38BDF8';
        ctx.fillRect(pAlly.sx - 12, pAlly.sy - 30, 24, 34);
        const pEnemy = isoProj(7.4, gy, 0.5, g.tuning.depthTilt);
        ctx.fillStyle = '#E11D48';
        ctx.fillRect(pEnemy.sx - 12, pEnemy.sy - 34, 24, 38);
      }

      for (const a of s.stratAllies) {
        const p = isoProj(a.prog * 7, a.lane * 2.2 + 1.2, 0.35, g.tuning.depthTilt);
        ctx.save();
        ctx.fillStyle = g.tuning.accent;
        ctx.shadowColor = g.tuning.accent;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy - 12, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const e of s.stratEnemies) {
        const p = isoProj(e.prog * 7, e.lane * 2.2 + 1.2, 0.35, g.tuning.depthTilt);
        ctx.save();
        ctx.fillStyle = '#F43F5E';
        ctx.shadowColor = '#F43F5E';
        ctx.shadowBlur = 10;
        ctx.fillRect(p.sx - 10, p.sy - 24, 20, 22);
        ctx.restore();
      }

      // Energy bar
      ctx.fillStyle = 'rgba(2,6,23,0.72)';
      ctx.fillRect(20, H - 30, 200, 12);
      ctx.fillStyle = g.tuning.accent;
      ctx.fillRect(20, H - 30, s.stratEnergy * 2, 12);
    };

    // ==================== ENGINE 4: 2.5D BELT-SCROLL BRAWLER ====================
    const tickBrawler = (dt: number, g: Studio25dGameSpec) => {
      const s = stateRef.current;
      const keys = keysRef.current;
      const spd = (240 + s.speedBoost * 120) * g.tuning.speedMult;

      if (phaseRef.current === 'playing') {
        if (keys.has('KeyA') || keys.has('ArrowLeft')) { s.brawlX -= spd * dt; s.brawlDir = -1; }
        if (keys.has('KeyD') || keys.has('ArrowRight')) { s.brawlX += spd * dt; s.brawlDir = 1; s.brawlScroll += spd * 0.45 * dt; }
        if (keys.has('KeyW') || keys.has('ArrowUp')) s.brawlZ -= 0.72 * dt;
        if (keys.has('KeyS') || keys.has('ArrowDown')) s.brawlZ += 0.72 * dt;
        s.brawlX = Math.max(55, Math.min(W - 55, s.brawlX));
        s.brawlZ = Math.max(0.15, Math.min(0.95, s.brawlZ));

        if ((keys.has('ShiftLeft') || keys.has('ShiftRight')) && s.brawlY <= 0.1) s.brawlVy = 360;
        s.brawlY += s.brawlVy * dt;
        if (s.brawlY > 0) s.brawlVy -= 980 * dt;
        if (s.brawlY < 0) { s.brawlY = 0; s.brawlVy = 0; }

        if (s.slashTimer > 0) s.slashTimer -= dt;
        if (s.actionCooldown > 0) s.actionCooldown -= dt;
        if (keys.has('Space') && s.actionCooldown <= 0) {
          s.actionCooldown = 0.28;
          s.slashTimer = 0.18;
          const py = 230 + s.brawlZ * 215 - s.brawlY;
          spawnBurst(s.brawlX + s.brawlDir * 44, py - 34, g.tuning.accent, 14);
          playSfx(g.tuning.soundEnabled && !mutedRef.current, 320, 0.08, 'square');
          for (const en of s.brawlEnemies) {
            if (Math.abs(en.x - s.brawlX) < 92 && Math.abs(en.z - s.brawlZ) < 0.22) {
              en.hp -= 1;
              en.hitFlash = 0.2;
              en.x += s.brawlDir * 42;
              if (en.hp <= 0) {
                en.x = W + 60 + Math.random() * 140;
                en.z = 0.2 + Math.random() * 0.7;
                en.hp = 2;
                addScore(95, s.brawlX, py - 60, '+95 K.O.!');
              }
            }
          }
        }

        for (const p of s.brawlPickups) {
          if (!p.active) continue;
          if (Math.abs(p.x - s.brawlX) < 42 && Math.abs(p.z - s.brawlZ) < 0.18) {
            const py = 230 + p.z * 215;
            p.x = W + 80 + Math.random() * 200;
            p.z = 0.2 + Math.random() * 0.7;
            addScore(65, s.brawlX, py - 50);
          } else {
            p.x -= 40 * dt;
            if (p.x < -30) p.x = W + 80;
          }
        }

        for (const en of s.brawlEnemies) {
          if (en.hitFlash > 0) en.hitFlash -= dt;
          const dx = s.brawlX - en.x;
          const dz = s.brawlZ - en.z;
          if (Math.abs(dx) > 48 || Math.abs(dz) > 0.12) {
            en.x += Math.sign(dx) * 85 * g.tuning.enemySpeedMult * dt;
            en.z += Math.sign(dz) * 0.25 * g.tuning.enemySpeedMult * dt;
          } else {
            en.x = W + 60;
            takeDamage(s.brawlX, 230 + s.brawlZ * 215 - 30);
          }
        }
      }

      drawSkyAndRays(g, s.time);

      // Parallax city skyline
      for (let i = 0; i < 16; i++) {
        const bx = ((i * 86 - s.brawlScroll * 0.25) % (W + 160) + (W + 160)) % (W + 160) - 80;
        const bh = 95 + ((i * 47) % 100);
        ctx.fillStyle = shadeHex(g.tuning.wallColor, 0.55);
        ctx.fillRect(bx, 235 - bh, 64, bh);
        ctx.fillStyle = hexToRgba(g.tuning.accent, 0.3);
        ctx.fillRect(bx + 10, 245 - bh, 44, 6);
      }

      // Perspective asphalt street plane
      const roadGrad = ctx.createLinearGradient(0, 230, 0, H);
      roadGrad.addColorStop(0, shadeHex(g.tuning.floorColor, 0.65));
      roadGrad.addColorStop(1, g.tuning.floorColor);
      ctx.fillStyle = roadGrad;
      ctx.fillRect(0, 230, W, H - 230);
      // Perspective stripes
      ctx.strokeStyle = hexToRgba(g.tuning.accent, 0.35);
      ctx.lineWidth = 3;
      ctx.setLineDash([28, 22]);
      ctx.lineDashOffset = s.brawlScroll;
      ctx.beginPath();
      ctx.moveTo(0, 345);
      ctx.lineTo(W, 345);
      ctx.stroke();
      ctx.setLineDash([]);

      // Y-sorted render list
      const list: Array<{ z: number; draw: () => void }> = [];
      for (const p of s.brawlPickups) {
        list.push({
          z: p.z,
          draw: () => {
            const y = 230 + p.z * 215;
            ctx.save();
            ctx.fillStyle = '#FDE047';
            ctx.shadowColor = '#FDE047';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            ctx.arc(p.x, y - 18 + Math.sin(s.time * 5 + p.x) * 5, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          },
        });
      }
      for (const en of s.brawlEnemies) {
        list.push({
          z: en.z,
          draw: () => {
            const y = 230 + en.z * 215;
            const sc = 0.78 + en.z * 0.36;
            ctx.fillStyle = 'rgba(0,0,0,0.45)';
            ctx.beginPath();
            ctx.ellipse(en.x, y, 20 * sc, 7 * sc, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = en.hitFlash > 0 ? '#FFFFFF' : '#E11D48';
            ctx.beginPath();
            ctx.roundRect(en.x - 16 * sc, y - 54 * sc, 32 * sc, 52 * sc, 8);
            ctx.fill();
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(en.x - 8 * sc, y - 44 * sc, 16 * sc, 6 * sc);
          },
        });
      }
      list.push({
        z: s.brawlZ,
        draw: () => {
          const y = 230 + s.brawlZ * 215;
          const sc = 0.8 + s.brawlZ * 0.38;
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(s.brawlX, y, Math.max(8, 22 * sc - s.brawlY * 0.08), 8 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          // Hero body
          const hy = y - s.brawlY;
          ctx.fillStyle = g.tuning.accent;
          ctx.shadowColor = g.tuning.accent;
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.roundRect(s.brawlX - 16 * sc, hy - 56 * sc, 32 * sc, 50 * sc, 8);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#F8FAFC';
          ctx.beginPath();
          ctx.arc(s.brawlX, hy - 66 * sc, 12 * sc, 0, Math.PI * 2);
          ctx.fill();
          if (s.slashTimer > 0) {
            ctx.fillStyle = '#FDE047';
            ctx.beginPath();
            ctx.arc(s.brawlX + s.brawlDir * 44 * sc, hy - 34 * sc, 20 * sc, 0, Math.PI * 2);
            ctx.fill();
          }
        },
      });
      list.sort((a, b) => a.z - b.z).forEach((item) => item.draw());
    };

    // ==================== ENGINE 5: MODE-7 HORIZON RACE ====================
    const tickHorizonRace = (dt: number, g: Studio25dGameSpec) => {
      const s = stateRef.current;
      const keys = keysRef.current;

      if (phaseRef.current === 'playing') {
        const boost = keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space') ? 1.45 : 1.0;
        s.raceSpeed = (1 + s.speedBoost * 0.6) * boost * g.tuning.speedMult;
        s.racePos += s.raceSpeed * dt * 2.4;
        s.raceCurve = Math.sin(s.time * 0.7) * 0.55;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) s.raceX -= 1.65 * dt;
        if (keys.has('KeyD') || keys.has('ArrowRight')) s.raceX += 1.65 * dt;
        s.raceX = Math.max(-0.92, Math.min(0.92, s.raceX));

        for (const obj of s.raceObjects) {
          obj.z -= s.raceSpeed * 0.52 * dt;
          if (obj.z <= 0.08) {
            if (Math.abs(obj.x - s.raceX) < 0.28) {
              if (obj.kind === 'gate') {
                addScore(80, W / 2 + s.raceX * 180, H - 120, '+80 APEX!');
                spawnBurst(W / 2 + s.raceX * 180, H - 90, '#22D3EE', 16);
              } else {
                takeDamage(W / 2 + s.raceX * 180, H - 90);
              }
            }
            obj.z = 1.0;
            obj.x = (Math.random() - 0.5) * 1.25;
            obj.kind = Math.random() > 0.48 ? 'gate' : 'rival';
          }
        }
      }

      drawSkyAndRays(g, s.time);

      // Glowing horizon sun
      const horY = H * 0.46 + (g.tuning.depthTilt - 1) * 35;
      ctx.save();
      ctx.fillStyle = '#FDE047';
      ctx.shadowColor = '#F97316';
      ctx.shadowBlur = 45;
      ctx.beginPath();
      ctx.arc(W / 2, horY - 12, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Mode-7 segmented curving highway
      const slices = 58;
      for (let i = 0; i < slices; i++) {
        const p0 = i / slices;
        const p1 = (i + 1) / slices;
        const y0 = horY + p0 * p0 * (H - horY);
        const y1 = horY + p1 * p1 * (H - horY);
        const w0 = 32 + p0 * 390;
        const w1 = 32 + p1 * 390;
        const c0 = W / 2 + s.raceCurve * (1 - p0) * (1 - p0) * 140;
        const c1 = W / 2 + s.raceCurve * (1 - p1) * (1 - p1) * 140;
        const band = Math.floor(s.racePos * 4 + i * 0.6) % 2 === 0;

        // Grass/side ground
        ctx.fillStyle = band ? shadeHex(g.tuning.wallColor, 0.45) : shadeHex(g.tuning.wallColor, 0.35);
        ctx.fillRect(0, y0, W, y1 - y0 + 1);
        // Road asphalt
        ctx.fillStyle = band ? g.tuning.floorColor : shadeHex(g.tuning.floorColor, 1.25);
        ctx.beginPath();
        ctx.moveTo(c0 - w0, y0);
        ctx.lineTo(c0 + w0, y0);
        ctx.lineTo(c1 + w1, y1 + 1);
        ctx.lineTo(c1 - w1, y1 + 1);
        ctx.closePath();
        ctx.fill();
        // Neon rumble edge
        ctx.fillStyle = band ? g.tuning.accent : '#F8FAFC';
        ctx.fillRect(c1 - w1 - 6 * p1, y0, 8 * p1, y1 - y0 + 1);
        ctx.fillRect(c1 + w1 - 2 * p1, y0, 8 * p1, y1 - y0 + 1);
      }

      // Objects projected on road
      for (const obj of s.raceObjects) {
        const p = 1 - obj.z;
        const y = horY + p * p * (H - horY);
        const rw = 32 + p * 390;
        const cx = W / 2 + s.raceCurve * (1 - p) * (1 - p) * 140;
        const ox = cx + obj.x * rw * 0.72;
        const sc = 0.25 + p * 0.9;
        if (obj.kind === 'gate') {
          ctx.save();
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 4 * sc;
          ctx.shadowColor = '#22D3EE';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(ox, y - 24 * sc, 26 * sc, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          drawExtrudedBox(ox - 24 * sc, y - 26 * sc, 48 * sc, 26 * sc, 14 * sc, '#E11D48');
        }
      }

      // Player sleek 2.5D vehicle
      const carX = W / 2 + s.raceX * 260;
      const carY = H - 68;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(carX, carY + 18, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      drawExtrudedBox(carX - 38, carY - 12, 76, 30, 20, g.tuning.accent);
      // Glowing tail lights
      ctx.fillStyle = '#FB7185';
      ctx.shadowColor = '#FB7185';
      ctx.shadowBlur = 18;
      ctx.fillRect(carX - 30, carY + 2, 16, 6);
      ctx.fillRect(carX + 14, carY + 2, 16, 6);
      ctx.restore();
    };

    // ==================== ENGINE 6: PERSPECTIVE TUNNEL RUNNER ====================
    const tickTunnelRunner = (dt: number, g: Studio25dGameSpec) => {
      const s = stateRef.current;
      const keys = keysRef.current;
      const vpX = W / 2;
      const vpY = H * 0.34;

      if (phaseRef.current === 'playing') {
        if (s.actionCooldown > 0) s.actionCooldown -= dt;
        if ((keys.has('KeyA') || keys.has('ArrowLeft')) && s.actionCooldown <= 0) {
          s.tunLane = Math.max(-1, s.tunLane - 1);
          s.actionCooldown = 0.14;
        }
        if ((keys.has('KeyD') || keys.has('ArrowRight')) && s.actionCooldown <= 0) {
          s.tunLane = Math.min(1, s.tunLane + 1);
          s.actionCooldown = 0.14;
        }
        if (keys.has('Space') && s.actionCooldown <= 0) {
          s.actionCooldown = 0.22;
          s.tunShots.push({ z: 0.1, lane: s.tunLane });
          playSfx(g.tuning.soundEnabled && !mutedRef.current, 680, 0.08, 'square');
        }
        s.tunLaneVis += (s.tunLane - s.tunLaneVis) * Math.min(1, dt * 12);

        s.tunSpawn -= dt * g.tuning.enemySpeedMult;
        if (s.tunSpawn <= 0) {
          s.tunSpawn = 0.65;
          const r = Math.random();
          s.tunEntities.push({
            z: 1.0,
            lane: Math.floor(Math.random() * 3) - 1,
            kind: r < 0.45 ? 'ring' : r < 0.78 ? 'barrier' : 'enemy',
          });
        }

        for (let i = s.tunShots.length - 1; i >= 0; i--) {
          s.tunShots[i].z += dt * 1.4;
          if (s.tunShots[i].z > 1.05) s.tunShots.splice(i, 1);
        }

        const spd = (0.56 + s.speedBoost * 0.25) * g.tuning.speedMult;
        for (let i = s.tunEntities.length - 1; i >= 0; i--) {
          const e = s.tunEntities[i];
          e.z -= spd * dt;
          // Shot collision
          let destroyed = false;
          if (e.kind === 'enemy') {
            for (let j = s.tunShots.length - 1; j >= 0; j--) {
              const sh = s.tunShots[j];
              if (sh.lane === e.lane && Math.abs(sh.z - e.z) < 0.14) {
                const p = 1 - e.z;
                spawnBurst(vpX + e.lane * (20 + p * 220), vpY + p * p * (H - vpY), g.tuning.accent, 14);
                addScore(95, vpX + e.lane * 120, H / 2, '+95 BLAST!');
                s.tunShots.splice(j, 1);
                destroyed = true;
                break;
              }
            }
          }
          if (destroyed) {
            s.tunEntities.splice(i, 1);
            continue;
          }
          if (e.z <= 0.1) {
            if (Math.abs(e.lane - s.tunLaneVis) < 0.52) {
              if (e.kind === 'ring') {
                addScore(75, vpX + s.tunLaneVis * 180, H - 105);
                spawnBurst(vpX + s.tunLaneVis * 180, H - 80, '#FDE047', 16);
              } else {
                takeDamage(vpX + s.tunLaneVis * 180, H - 80);
              }
            }
            s.tunEntities.splice(i, 1);
          }
        }
      }

      drawSkyAndRays(g, s.time);

      // Perspective 3-lane rail grid
      ctx.strokeStyle = hexToRgba(g.tuning.accent, 0.55);
      ctx.lineWidth = 2;
      for (let l = -1.5; l <= 1.5; l += 1) {
        ctx.beginPath();
        ctx.moveTo(vpX + l * 22, vpY);
        ctx.lineTo(vpX + l * 240, H);
        ctx.stroke();
      }
      for (let r = 0; r < 10; r++) {
        const t = ((r / 10) + s.time * 0.65) % 1;
        const y = vpY + t * t * (H - vpY);
        const w = 33 + t * 360;
        ctx.strokeStyle = hexToRgba(g.tuning.accent, 0.18 + t * 0.35);
        ctx.beginPath();
        ctx.moveTo(vpX - w, y);
        ctx.lineTo(vpX + w, y);
        ctx.stroke();
      }

      for (const e of s.tunEntities) {
        const p = 1 - e.z;
        const y = vpY + p * p * (H - vpY);
        const x = vpX + e.lane * (22 + p * 215);
        const sc = 0.22 + p * 0.95;
        if (e.kind === 'ring') {
          ctx.save();
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 5 * sc;
          ctx.shadowColor = '#FDE047';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(x, y - 24 * sc, 24 * sc, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else if (e.kind === 'barrier') {
          drawExtrudedBox(x - 36 * sc, y - 34 * sc, 72 * sc, 34 * sc, 16 * sc, g.tuning.wallColor);
        } else {
          drawExtrudedBox(x - 24 * sc, y - 38 * sc, 48 * sc, 36 * sc, 14 * sc, '#E11D48');
        }
      }

      // Laser shots
      for (const sh of s.tunShots) {
        const p = 1 - sh.z;
        const y = vpY + p * p * (H - vpY);
        const x = vpX + sh.lane * (22 + p * 215);
        ctx.save();
        ctx.fillStyle = g.tuning.accent;
        ctx.shadowColor = g.tuning.accent;
        ctx.shadowBlur = 16;
        ctx.fillRect(x - 4, y - 20, 8, 22);
        ctx.restore();
      }

      // Player banking ship / runner
      const px = vpX + s.tunLaneVis * 185;
      const py = H - 62;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((s.tunLane - s.tunLaneVis) * 0.35);
      ctx.fillStyle = g.tuning.accent;
      ctx.shadowColor = g.tuning.accent;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(36, 16);
      ctx.lineTo(0, 6);
      ctx.lineTo(-36, 16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    // ==================== ENGINE 7: DEPTH 2.5D PLATFORMER ====================
    const tickPlatform25d = (dt: number, g: Studio25dGameSpec) => {
      const s = stateRef.current;
      const keys = keysRef.current;
      const platforms = [
        { x: 0, y: 410, w: W, h: 80, d: 28 },
        { x: 170, y: 315, w: 170, h: 24, d: 24 },
        { x: 375, y: 248, w: 150, h: 24, d: 24 },
        { x: 550, y: 210, w: 210, h: 24, d: 24 },
      ];

      if (phaseRef.current === 'playing') {
        const spd = (260 + s.speedBoost * 110) * g.tuning.speedMult;
        s.platVx = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) s.platVx = -spd;
        if (keys.has('KeyD') || keys.has('ArrowRight')) s.platVx = spd;
        if ((keys.has('KeyW') || keys.has('ArrowUp') || keys.has('Space')) && s.platGround) {
          s.platVy = -530;
          s.platGround = false;
          playSfx(g.tuning.soundEnabled && !mutedRef.current, 420, 0.08, 'triangle');
        }
        s.platVy += 1180 * dt;
        s.platX = Math.max(24, Math.min(W - 44, s.platX + s.platVx * dt));
        s.platY += s.platVy * dt;
        s.platGround = false;
        for (const pl of platforms) {
          if (
            s.platVy >= 0 &&
            s.platX + 20 > pl.x &&
            s.platX < pl.x + pl.w &&
            s.platY + 34 >= pl.y &&
            s.platY + 34 <= pl.y + 24
          ) {
            s.platY = pl.y - 34;
            s.platVy = 0;
            s.platGround = true;
          }
        }

        for (const gem of s.platGems) {
          if (!gem.active) continue;
          if (Math.hypot(gem.x - (s.platX + 12), gem.y - (s.platY + 16)) < 32) {
            gem.x = 80 + Math.random() * 680;
            gem.y = 140 + Math.random() * 230;
            addScore(75, s.platX, s.platY - 20);
            spawnBurst(s.platX + 12, s.platY + 16, '#FDE047', 16);
          }
        }

        for (const en of s.platEnemies) {
          en.x += en.vx * g.tuning.enemySpeedMult * dt;
          if (en.x < en.minX || en.x > en.maxX) en.vx *= -1;
          if (Math.hypot(en.x - (s.platX + 12), en.y - (s.platY + 16)) < 28) {
            en.x = en.vx > 0 ? en.maxX : en.minX;
            takeDamage(s.platX + 12, s.platY);
          }
        }
      }

      drawSkyAndRays(g, s.time);

      // Far parallax mountains
      ctx.fillStyle = hexToRgba(g.tuning.wallColor, 0.35);
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i <= 6; i++) {
        ctx.lineTo((i * W) / 6, 210 + Math.sin(i * 1.6) * 55);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fill();

      // Extruded 3D-faced platforms
      for (const pl of platforms) {
        drawExtrudedBox(pl.x, pl.y, pl.w, pl.h, pl.d * g.tuning.depthTilt, pl.y === 410 ? g.tuning.floorColor : g.tuning.wallColor);
      }

      // Collectibles
      for (const gem of s.platGems) {
        const bob = Math.sin(s.time * 4.5 + gem.x) * 6;
        ctx.save();
        ctx.fillStyle = '#FDE047';
        ctx.shadowColor = '#FDE047';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.arc(gem.x, gem.y + bob, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Enemies
      for (const en of s.platEnemies) {
        drawExtrudedBox(en.x - 14, en.y - 16, 28, 28, 12, '#E11D48');
      }

      // Articulated 2.5D hero
      drawExtrudedBox(s.platX, s.platY + 8, 24, 26, 12, g.tuning.accent);
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(s.platX + 12, s.platY + 2, 10, 0, Math.PI * 2);
      ctx.fill();
    };

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      const s = stateRef.current;
      s.time += dt;

      ctx.save();
      if (s.shake > 0) {
        s.shake = Math.max(0, s.shake - dt * 28);
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
      }

      switch (g.engine) {
        case 'raycast_fps':
          tickRaycast(dt, g);
          break;
        case 'iso_dungeon':
          tickIsoDungeon(dt, g);
          break;
        case 'iso_strategy':
          tickIsoStrategy(dt, g);
          break;
        case 'brawler_25d':
          tickBrawler(dt, g);
          break;
        case 'horizon_race':
          tickHorizonRace(dt, g);
          break;
        case 'tunnel_runner':
          tickTunnelRunner(dt, g);
          break;
        default:
          tickPlatform25d(dt, g);
      }

      drawWeather(dt, g);
      drawParticlesAndPopups(dt);
      drawVignette();
      ctx.restore();

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [game.id, onFinish]);

  const progressPct = Math.min(100, Math.round((score / Math.max(1, game.tuning.targetScore)) * 100));

  return (
    <div className="bg-[#0F172A] border border-[#1E293B] rounded-2xl overflow-hidden shadow-xl">
      {/* Compact HUD strip */}
      <div className="px-4 py-2.5 bg-[#020617]/90 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200">
        <div className="flex items-center gap-4">
          <div className="font-code font-bold text-sm" style={{ color: game.tuning.accent }}>
            {score} / {game.tuning.targetScore}
          </div>
          <div className="w-28 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full transition-all duration-200"
              style={{ width: `${progressPct}%`, backgroundColor: game.tuning.accent }}
            />
          </div>
          <div className="font-semibold text-rose-400">{'♥'.repeat(Math.max(0, lives))}</div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline text-slate-400">
            {isAr ? game.controlsAr : game.controls}
          </span>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-200 cursor-pointer"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => {
              resetWorld();
              setPhaseBoth('playing');
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة' : 'Restart'}</span>
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className="relative aspect-[840/490] w-full bg-[#020617]">
        <canvas ref={canvasRef} className="w-full h-full block" />

        {/* Story Intro Overlay */}
        {phase === 'intro' && (
          <div className="absolute inset-0 bg-[#020617]/75 flex items-center justify-center p-6">
            <div className="max-w-lg w-full bg-[#0F172A]/95 border border-white/15 rounded-2xl p-6 text-white space-y-4 shadow-2xl">
              <div className="text-[11px] font-bold uppercase tracking-wider" style={{ color: game.tuning.accent }}>
                {isAr ? game.inspiredByAr : game.inspiredBy}
              </div>
              <h2 className="text-2xl font-bold">{isAr ? game.titleAr : game.title}</h2>
              <div className="space-y-2 text-sm text-slate-200">
                {game.storyIntro.map((beat, idx) => (
                  <p key={idx} className="bg-white/5 rounded-xl px-3.5 py-2.5 border border-white/10">
                    <strong className="text-white me-1.5">{isAr ? beat.speakerAr : beat.speaker}:</strong>
                    {isAr ? beat.lineAr : beat.line}
                  </p>
                ))}
              </div>
              <div className="text-xs text-slate-400">
                {isAr ? game.controlsAr : game.controls}
              </div>
              <button
                type="button"
                onClick={() => setPhaseBoth('playing')}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl font-bold text-slate-950 cursor-pointer"
                style={{ backgroundColor: game.tuning.accent }}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ اللعب 2.5D' : 'Play 2.5D Now'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Interactive Plot Twist Choice Modal */}
        {phase === 'twist' && (
          <div className="absolute inset-0 bg-[#020617]/80 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F172A] border rounded-2xl p-6 text-white space-y-4 shadow-2xl" style={{ borderColor: game.tuning.accent }}>
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide" style={{ color: game.tuning.accent }}>
                <Sparkles className="w-4 h-4" />
                <span>{isAr ? 'تحول مفاجئ في الحبكة' : 'Plot Twist!'}</span>
              </div>
              <h3 className="text-xl font-bold">{isAr ? game.plotTwistTitleAr : game.plotTwistTitle}</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {isAr ? game.plotTwistTextAr : game.plotTwistText}
              </p>
              <div className="grid gap-2.5">
                {game.choices.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleChoice(ch)}
                    className="text-start px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 cursor-pointer transition-colors"
                  >
                    <div className="font-bold text-sm text-white">{isAr ? ch.labelAr : ch.label}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{isAr ? ch.effectTextAr : ch.effectText}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Victory / Defeat Overlay */}
        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#020617]/80 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F172A] border border-white/15 rounded-2xl p-6 text-center text-white space-y-4 shadow-2xl">
              <div className="w-12 h-12 mx-auto rounded-full flex items-center justify-center bg-white/10" style={{ color: phase === 'won' ? '#FDE047' : '#FB7185' }}>
                <Trophy className="w-6 h-6" />
              </div>
              <h3 className="text-2xl font-bold">
                {phase === 'won'
                  ? isAr ? 'انتصار 2.5D!' : '2.5D Victory!'
                  : isAr ? 'انتهت الجولة' : 'Round Over'}
              </h3>
              <p className="text-sm text-slate-300">
                {phase === 'won'
                  ? isAr ? game.victoryEndingAr : game.victoryEnding
                  : isAr ? 'حاول مجدداً أو عدّل الإعدادات مباشرة من الاستوديو.' : 'Try again or tweak physics live from the Studio panel.'}
              </p>
              <div className="font-code text-lg font-bold" style={{ color: game.tuning.accent }}>
                {score} {isAr ? 'نقطة' : 'PTS'}
                {chosenTwist ? ` · ${chosenTwist}` : ''}
              </div>
              <button
                type="button"
                onClick={() => {
                  resetWorld();
                  setPhaseBoth('playing');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-slate-950 cursor-pointer"
                style={{ backgroundColor: game.tuning.accent }}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'العب مجدداً' : 'Play Again'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
