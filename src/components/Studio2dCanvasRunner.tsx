import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Trophy } from 'lucide-react';
import type { Language } from '../types/forge';
import type { Studio2dChoice, Studio2dGameSpec } from '../types/studio2d';

interface Studio2dCanvasRunnerProps {
  game: Studio2dGameSpec;
  language: Language;
  onFinish: (score: number, won: boolean) => void;
}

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
  life: number;
  color: string;
}

const CANVAS_W = 840;
const CANVAS_H = 490;

let sharedAudioCtx: AudioContext | null = null;
function playBeep(freq: number, dur = 0.08, type: OscillatorType = 'triangle', enabled = true) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    if (!sharedAudioCtx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctx) sharedAudioCtx = new Ctx();
    }
    if (!sharedAudioCtx) return;
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, sharedAudioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, sharedAudioCtx.currentTime + dur);
    gain.gain.setValueAtTime(0.055, sharedAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, sharedAudioCtx.currentTime + dur);
    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start();
    osc.stop(sharedAudioCtx.currentTime + dur);
  } catch {
    // Audio unavailable
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawBevelBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  accent: string,
  r = 6
) {
  ctx.save();
  // Ambient contact shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  drawRoundedRect(ctx, x + 2, y + 4, w, h, r);
  ctx.fill();

  // Base gradient body
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, color);
  g.addColorStop(1, '#0F172A');
  ctx.fillStyle = g;
  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fill();

  // Specular top bevel
  ctx.fillStyle = accent;
  drawRoundedRect(ctx, x + 1, y + 1, w - 2, Math.min(5, h * 0.3), Math.max(2, r - 2));
  ctx.fill();

  // Crisp inner highlight stroke
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, r);
  ctx.stroke();
  ctx.restore();
}

function drawRichBackdrop(
  ctx: CanvasRenderingContext2D,
  game: Studio2dGameSpec,
  t: number,
  scrollX = 0
) {
  const { bgTop, bgBottom, accent, groundColor } = game.tuning;

  // Deep atmospheric sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  sky.addColorStop(0, bgTop);
  sky.addColorStop(0.7, bgBottom);
  sky.addColorStop(1, '#090D16');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  // Volumetric celestial light orb + god rays
  const orbX = CANVAS_W * 0.78 - (scrollX * 0.04) % 120;
  const orbY = game.theme === 'monsters' ? 88 : 96;
  const orbColor =
    game.theme === 'monsters'
      ? 'rgba(239,68,68,0.85)'
      : game.theme === 'trump_satire' || game.theme === 'business'
        ? 'rgba(250,204,21,0.72)'
        : game.theme === 'police'
          ? 'rgba(56,189,248,0.52)'
          : 'rgba(254,240,138,0.65)';

  const halo = ctx.createRadialGradient(orbX, orbY, 8, orbX, orbY, 170);
  halo.addColorStop(0, orbColor);
  halo.addColorStop(0.32, orbColor.replace(/[\d.]+\)$/, '0.22)'));
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(orbX, orbY, 170, 0, Math.PI * 2);
  ctx.fill();

  // Subtle volumetric diagonal light shafts
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 3; i++) {
    const rx = orbX - 180 + i * 95 + Math.sin(t * 0.4 + i) * 14;
    const rayG = ctx.createLinearGradient(rx, 0, rx - 140, CANVAS_H);
    rayG.addColorStop(0, 'rgba(255,255,255,0.08)');
    rayG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rayG;
    ctx.beginPath();
    ctx.moveTo(rx, 0);
    ctx.lineTo(rx + 60, 0);
    ctx.lineTo(rx - 90, CANVAS_H);
    ctx.lineTo(rx - 180, CANVAS_H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Twinkling stars for dark scenes
  if (
    game.theme === 'monsters' ||
    game.theme === 'police' ||
    game.theme === 'business' ||
    game.engine === 'space' ||
    game.engine === 'tetromino' ||
    game.engine === 'breakout'
  ) {
    for (let i = 0; i < 55; i++) {
      const sx = (i * 113 + Math.floor(scrollX * 0.02)) % CANVAS_W;
      const sy = (i * 61) % (CANVAS_H - 120);
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + (i % 4) * 0.4) + i));
      ctx.fillStyle = `rgba(255,255,255,${twinkle.toFixed(2)})`;
      const s = i % 7 === 0 ? 2.2 : 1.2;
      ctx.fillRect(sx, sy, s, s);
    }
  }

  // Far parallax mountain ridges / skyline silhouettes
  const isUrban =
    game.theme === 'police' ||
    game.theme === 'sherlock' ||
    game.theme === 'superhero' ||
    game.theme === 'trump_satire' ||
    game.theme === 'business' ||
    game.theme === 'funny';

  if (isUrban) {
    // Far skyline
    ctx.fillStyle = 'rgba(10,14,24,0.48)';
    for (let i = -1; i < 16; i++) {
      const bx = i * 68 - ((scrollX * 0.14) % 68);
      const bh = 110 + ((i * 53) & 127);
      ctx.fillRect(bx, CANVAS_H - bh, 54, bh);
    }
    // Mid skyline with glowing lit windows
    for (let i = -1; i < 14; i++) {
      const bx = i * 82 - ((scrollX * 0.28) % 82);
      const bh = 80 + (((i + 3) * 47) & 95);
      const by = CANVAS_H - bh;
      const bg = ctx.createLinearGradient(bx, by, bx, CANVAS_H);
      bg.addColorStop(0, 'rgba(15,23,42,0.82)');
      bg.addColorStop(1, 'rgba(2,6,23,0.92)');
      ctx.fillStyle = bg;
      ctx.fillRect(bx, by, 64, bh);

      // Lit window grid
      ctx.fillStyle =
        game.theme === 'trump_satire'
          ? 'rgba(250,204,21,0.55)'
          : game.theme === 'superhero'
            ? 'rgba(56,189,248,0.5)'
            : 'rgba(254,240,138,0.34)';
      for (let wy = by + 12; wy < CANVAS_H - 60; wy += 16) {
        for (let wx = bx + 10; wx < bx + 54; wx += 14) {
          if ((wx * 7 + wy * 13) % 5 !== 0) {
            ctx.fillRect(wx, wy, 7, 8);
          }
        }
      }
    }
  } else {
    // Layered mountain ranges with atmospheric perspective
    for (let layer = 0; layer < 2; layer++) {
      const parallax = layer === 0 ? 0.12 : 0.26;
      ctx.fillStyle = layer === 0 ? 'rgba(15,23,42,0.38)' : 'rgba(15,23,42,0.62)';
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_H);
      for (let x = 0; x <= CANVAS_W + 40; x += 40) {
        const wx = x + scrollX * parallax;
        const h =
          (layer === 0 ? 155 : 105) +
          Math.sin(wx * 0.008 + layer * 2.1) * 44 +
          Math.cos(wx * 0.019) * 18;
        ctx.lineTo(x, CANVAS_H - h);
      }
      ctx.lineTo(CANVAS_W, CANVAS_H);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Dynamic theme atmosphere particles
  if (game.theme === 'police') {
    ctx.strokeStyle = 'rgba(186,230,253,0.22)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 48; i++) {
      const rx = ((i * 73 + t * 260) % (CANVAS_W + 60)) - 30;
      const ry = ((i * 41 + t * 620) % (CANVAS_H + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 18);
      ctx.stroke();
    }
  } else if (game.theme === 'sherlock' || game.theme === 'scottish' || game.theme === 'feudal') {
    for (let i = 0; i < 6; i++) {
      const mx = ((i * 190 + t * 22) % (CANVAS_W + 240)) - 120;
      const mg = ctx.createRadialGradient(mx, CANVAS_H - 95 - i * 16, 10, mx, CANVAS_H - 95 - i * 16, 140);
      mg.addColorStop(0, 'rgba(226,232,240,0.12)');
      mg.addColorStop(1, 'rgba(226,232,240,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(mx - 140, CANVAS_H - 240, 280, 240);
    }
  } else if (game.theme === 'war' || game.theme === 'monsters') {
    for (let i = 0; i < 24; i++) {
      const ex = ((i * 91 + t * (28 + (i % 3) * 14)) % CANVAS_W);
      const ey = CANVAS_H - ((i * 43 + t * 44) % CANVAS_H);
      ctx.fillStyle = game.theme === 'monsters' ? 'rgba(192,132,252,0.55)' : 'rgba(251,146,60,0.6)';
      ctx.beginPath();
      ctx.arc(ex, ey, 1.8 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Horizon floor with bevelled grass/stone slab and specular glow trim
  if (game.engine === 'platformer' || game.engine === 'shooter2d' || game.engine === 'strategy2d') {
    const fy = CANVAS_H - 60;
    const fg = ctx.createLinearGradient(0, fy, 0, CANVAS_H);
    fg.addColorStop(0, groundColor);
    fg.addColorStop(1, '#090D16');
    ctx.fillStyle = fg;
    ctx.fillRect(0, fy, CANVAS_W, 60);

    // Subtle stone/turf pattern stripes moving with camera
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    for (let x = -40; x < CANVAS_W + 40; x += 48) {
      const sx = x - (scrollX % 48);
      ctx.fillRect(sx, fy + 10, 24, 6);
      ctx.fillRect(sx + 16, fy + 28, 22, 6);
    }

    // Glowing trim line
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 12;
    ctx.fillStyle = accent;
    ctx.fillRect(0, fy, CANVAS_W, 3);
    ctx.restore();
  }
}

function drawCinematicPostPass(ctx: CanvasRenderingContext2D) {
  const vig = ctx.createRadialGradient(
    CANVAS_W / 2,
    CANVAS_H / 2,
    CANVAS_H * 0.34,
    CANVAS_W / 2,
    CANVAS_H / 2,
    CANVAS_W * 0.65
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(2,6,23,0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawArticulatedHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  theme: Studio2dGameSpec['theme'],
  accent: string,
  t: number,
  moving = false,
  facing = 1
) {
  ctx.save();
  ctx.translate(x + w / 2, y + h);
  ctx.scale(facing, 1);

  // Soft ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.62, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const bob = moving ? Math.abs(Math.sin(t * 14)) * 3.5 : Math.sin(t * 3) * 1.2;
  const legSwing = moving ? Math.sin(t * 14) * 6 : 0;

  // Flowing cape / coat tail
  if (theme === 'superhero' || theme === 'sherlock' || theme === 'monsters') {
    ctx.fillStyle = theme === 'superhero' ? '#EF4444' : theme === 'sherlock' ? '#57534E' : '#4C1D95';
    ctx.beginPath();
    ctx.moveTo(-4, -h + 15 - bob);
    ctx.quadraticCurveTo(-22, -h * 0.45 - bob, -18 - Math.sin(t * 9) * 5, -6);
    ctx.lineTo(-4, -12 - bob);
    ctx.closePath();
    ctx.fill();
  }

  // Animated legs/boots
  ctx.fillStyle = '#0F172A';
  drawRoundedRect(ctx, -7 + legSwing, -13, 6, 13, 3);
  ctx.fill();
  drawRoundedRect(ctx, 1 - legSwing, -13, 6, 13, 3);
  ctx.fill();

  // Torso armor / tailored suit with specular sheen
  const coatColor =
    theme === 'trump_satire'
      ? '#1E293B'
      : theme === 'scottish'
        ? '#14532D'
        : theme === 'superhero'
          ? '#0284C7'
          : theme === 'police'
            ? '#1D4ED8'
            : theme === 'sherlock'
              ? '#78350F'
              : theme === 'war'
                ? '#4D7C0F'
                : theme === 'funny'
                  ? '#F8FAFC'
                  : accent;

  const tg = ctx.createLinearGradient(-w / 2, -h + 12, w / 2, -10);
  tg.addColorStop(0, coatColor);
  tg.addColorStop(1, '#0F172A');
  ctx.fillStyle = tg;
  drawRoundedRect(ctx, -w / 2 + 2, -h + 13 - bob, w - 4, h - 22, 6);
  ctx.fill();

  // Rim highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1;
  drawRoundedRect(ctx, -w / 2 + 2.5, -h + 13.5 - bob, w - 5, h - 23, 6);
  ctx.stroke();

  // Theme chest accent
  if (theme === 'trump_satire') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-3, -h + 15 - bob, 6, 12);
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.moveTo(0, -h + 15 - bob);
    ctx.lineTo(3.5, -h + 28 - bob);
    ctx.lineTo(0, -h + 33 - bob);
    ctx.lineTo(-3.5, -h + 28 - bob);
    ctx.closePath();
    ctx.fill();
  } else if (theme === 'scottish') {
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-w / 2 + 3, -19 - bob, w - 6, 8);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-w / 2 + 5, -17 - bob, w - 10, 1.5);
  } else if (theme === 'superhero') {
    ctx.save();
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.moveTo(0, -h + 17 - bob);
    ctx.lineTo(5, -h + 23 - bob);
    ctx.lineTo(0, -h + 28 - bob);
    ctx.lineTo(-5, -h + 23 - bob);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (theme === 'police') {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(4, -h + 20 - bob, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Head with warm shading
  const headY = -h + 7 - bob;
  const hg = ctx.createRadialGradient(2, headY - 2, 1, 0, headY, 10);
  hg.addColorStop(0, '#FEF3C7');
  hg.addColorStop(1, '#F59E0B');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.arc(0, headY, 9.5, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eyes
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(2, headY - 2, 2.5, 3);
  ctx.fillRect(-2.5, headY - 2, 2, 3);

  // Iconic hats & hair
  if (theme === 'trump_satire') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.ellipse(2, headY - 7, 13, 6.2, -0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (theme === 'sherlock') {
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.ellipse(0, headY - 7, 13, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, headY - 7, 8, Math.PI, 0);
    ctx.fill();
  } else if (theme === 'police') {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-10, headY - 11, 20, 5);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(0, headY - 10, 4, 3);
  } else if (theme === 'funny') {
    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, -8, headY - 20, 16, 13, 4);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-5, headY - 20, 5.5, 0, Math.PI * 2);
    ctx.arc(5, headY - 20, 5.5, 0, Math.PI * 2);
    ctx.arc(0, headY - 23, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (theme === 'war' || theme === 'feudal') {
    ctx.fillStyle = theme === 'feudal' ? '#94A3B8' : '#3F6212';
    ctx.beginPath();
    ctx.arc(0, headY - 3, 10.5, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-11, headY - 4, 22, 2.5);
  }

  ctx.restore();
}

export function Studio2dCanvasRunner({
  game,
  language,
  onFinish,
}: Studio2dCanvasRunnerProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gameRef = useRef(game);
  gameRef.current = game;
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const hasIntro = game.storyIntro.length > 0 || game.choices.length > 0;
  const [phase, setPhase] = useState<'intro' | 'playing' | 'won' | 'lost'>(
    hasIntro ? 'intro' : 'playing'
  );
  const [runNonce, setRunNonce] = useState(0);
  const [bonusScore, setBonusScore] = useState(0);
  const [bonusLives, setBonusLives] = useState(0);
  const [choiceSpeedBoost, setChoiceSpeedBoost] = useState(1);
  const [hudScore, setHudScore] = useState(0);
  const [hudLives, setHudLives] = useState(game.tuning.startingLives);
  const [hudGold, setHudGold] = useState(110);
  const [twistShown, setTwistShown] = useState(false);

  const strategyQueueRef = useRef<Array<'soldier' | 'archer' | 'ram'>>([]);

  useEffect(() => {
    setPhase(game.storyIntro.length > 0 || game.choices.length > 0 ? 'intro' : 'playing');
    setBonusScore(0);
    setBonusLives(0);
    setChoiceSpeedBoost(1);
    setTwistShown(false);
    setHudScore(0);
    setHudLives(game.tuning.startingLives);
    setRunNonce((n) => n + 1);
  }, [game.id]);

  const startWithChoice = (choice?: Studio2dChoice) => {
    setBonusScore(choice?.bonusScore ?? 0);
    setBonusLives(choice?.extraLives ?? 0);
    setChoiceSpeedBoost(choice?.speedBoost ?? 1);
    setTwistShown(false);
    setPhase('playing');
    setRunNonce((n) => n + 1);
  };

  const restartRun = () => {
    setTwistShown(false);
    setPhase('playing');
    setRunNonce((n) => n + 1);
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High-DPI razor-sharp canvas setup
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = CANVAS_W * dpr;
    canvas.height = CANVAS_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const keys = new Set<string>();
    const justPressed = new Set<string>();
    let pointerX = CANVAS_W / 2;
    let pointerY = CANVAS_H / 2;
    let pointerClicked = false;

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!keys.has(e.code)) justPressed.add(e.code);
      keys.add(e.code);
      if (e.code === 'Digit1') strategyQueueRef.current.push('soldier');
      if (e.code === 'Digit2') strategyQueueRef.current.push('archer');
      if (e.code === 'Digit3') strategyQueueRef.current.push('ram');
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const onMouseMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * CANVAS_W;
      pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height)) * CANVAS_H;
    };
    const onMouseDown = () => {
      pointerClicked = true;
      justPressed.add('Space');
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('mousemove', onMouseMove);
    canvas.addEventListener('mousedown', onMouseDown);

    let score = bonusScore;
    let lives = Math.max(1, gameRef.current.tuning.startingLives + bonusLives);
    let ended = false;
    let twistTriggered = false;
    let elapsed = 0;
    let shake = 0;
    let lastTs = performance.now();
    let raf = 0;

    const particles: FxParticle[] = [];
    const popups: ScorePopup[] = [];
    const emitBurst = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = 50 + Math.random() * 190;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 40,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.35,
          size: 2.5 + Math.random() * 3.5,
          color,
        });
      }
    };
    const emitPopup = (x: number, y: number, text: string, color = '#FDE047') => {
      popups.push({ x, y, text, life: 0.75, color });
    };

    const finish = (won: boolean) => {
      if (ended) return;
      ended = true;
      playBeep(won ? 660 : 180, 0.25, won ? 'triangle' : 'sawtooth', gameRef.current.tuning.soundEnabled);
      setHudScore(Math.round(score));
      setHudLives(Math.max(0, lives));
      setPhase(won ? 'won' : 'lost');
      onFinishRef.current(Math.round(score), won);
    };

    const addScore = (pts: number, px?: number, py?: number) => {
      score += pts;
      if (px !== undefined && py !== undefined) {
        emitPopup(px, py - 10, `+${pts}`);
      }
      const target = gameRef.current.tuning.targetScore;
      if (!twistTriggered && score >= target * 0.45 && gameRef.current.plotTwistTitle) {
        twistTriggered = true;
        setTwistShown(true);
        playBeep(520, 0.14, 'sine', gameRef.current.tuning.soundEnabled);
      }
      if (score >= target) finish(true);
    };

    const eng = game.engine;

    // Platformer
    const pf = {
      px: 90,
      py: CANVAS_H - 104,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: true,
      scroll: 0,
      coins: Array.from({ length: 14 }, (_, i) => ({
        x: 230 + i * 118,
        y: CANVAS_H - 108 - (i % 3) * 62,
        got: false,
      })),
      foes: Array.from({ length: 6 }, (_, i) => ({
        x: 360 + i * 245,
        y: CANVAS_H - 92,
        vx: i % 2 === 0 ? -95 : -125,
        alive: true,
      })),
      blocks: [
        { x: 250, y: CANVAS_H - 155, w: 140, h: 20 },
        { x: 500, y: CANVAS_H - 220, w: 160, h: 20 },
        { x: 780, y: CANVAS_H - 165, w: 140, h: 20 },
        { x: 1050, y: CANVAS_H - 225, w: 170, h: 20 },
        { x: 1340, y: CANVAS_H - 168, w: 150, h: 20 },
      ],
    };

    // Maze
    const mazeMap = [
      '##################',
      '#........#.......#',
      '#.###.##.#.##.##.#',
      '#o#............#o#',
      '#.#.### ### ##.#.#',
      '#.......P........#',
      '#.##.#.#####.#.#.#',
      '#....#...#...#...#',
      '#.####.#.#.#.###.#',
      '#o..............o#',
      '##################',
    ];
    const mRows = mazeMap.length;
    const mCols = mazeMap[0].length;
    const cell = 38;
    const mOffX = Math.floor((CANVAS_W - mCols * cell) / 2);
    const mOffY = Math.floor((CANVAS_H - mRows * cell) / 2);
    const pellets: Array<{ r: number; c: number; power: boolean; eaten: boolean }> = [];
    let mp = { r: 5, c: 8, dirR: 0, dirC: 0, moveTimer: 0, powerUntil: 0 };
    for (let r = 0; r < mRows; r++) {
      for (let c = 0; c < mCols; c++) {
        const ch = mazeMap[r][c];
        if (ch === '.' || ch === 'o') pellets.push({ r, c, power: ch === 'o', eaten: false });
        if (ch === 'P') mp = { r, c, dirR: 0, dirC: 0, moveTimer: 0, powerUntil: 0 };
      }
    }
    const ghosts = [
      { r: 1, c: 1, color: '#EF4444' },
      { r: 1, c: 16, color: '#EC4899' },
      { r: 9, c: 1, color: '#38BDF8' },
      { r: 9, c: 16, color: '#F97316' },
    ];
    let ghostTimer = 0;

    // Serpent
    const snGrid = 24;
    const snCols = Math.floor(CANVAS_W / snGrid);
    const snRows = Math.floor(CANVAS_H / snGrid);
    const sn = {
      body: [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }],
      dx: 1,
      dy: 0,
      tick: 0,
      food: { x: 19, y: 10 },
    };

    // Breakout
    const br = {
      paddleX: CANVAS_W / 2 - 64,
      pw: 128,
      bx: CANVAS_W / 2,
      by: CANVAS_H - 64,
      vx: 270,
      vy: -280,
      trail: [] as Array<{ x: number; y: number }>,
      bricks: Array.from({ length: 44 }, (_, i) => ({
        x: 34 + (i % 11) * 70,
        y: 52 + Math.floor(i / 11) * 30,
        w: 64,
        h: 22,
        alive: true,
        pts: (4 - Math.floor(i / 11)) * 15,
        color: ['#F43F5E', '#F59E0B', '#38BDF8', '#10B981'][Math.floor(i / 11)],
      })),
    };

    // Space Invaders / Monsters
    const sp = {
      px: CANVAS_W / 2,
      bullets: [] as Array<{ x: number; y: number; vy: number }>,
      enemyBullets: [] as Array<{ x: number; y: number; vy: number }>,
      aliens: Array.from({ length: 28 }, (_, i) => ({
        x: 110 + (i % 7) * 96,
        y: 62 + Math.floor(i / 7) * 48,
        alive: true,
      })),
      dir: 1,
      shootCd: 0,
      enemyShootCd: 1.2,
    };

    // Flappy
    const fl = {
      y: CANVAS_H / 2,
      vy: 0,
      pipes: Array.from({ length: 4 }, (_, i) => ({
        x: 480 + i * 240,
        gapY: 110 + ((i * 67) % 210),
        passed: false,
      })),
    };

    // Pong
    const pg = {
      py: CANVAS_H / 2 - 48,
      aiY: CANVAS_H / 2 - 48,
      bx: CANVAS_W / 2,
      by: CANVAS_H / 2,
      vx: 290,
      vy: 180,
      trail: [] as Array<{ x: number; y: number }>,
    };

    // Highway
    const hw = {
      px: CANVAS_W / 2,
      py: CANVAS_H - 36,
      cars: Array.from({ length: 12 }, (_, i) => ({
        x: (i * 170) % CANVAS_W,
        y: 78 + (i % 5) * 70,
        w: 66 + (i % 3) * 18,
        vx: (i % 2 === 0 ? 1 : -1) * (120 + (i % 5) * 30),
        color: ['#EF4444', '#F59E0B', '#3B82F6', '#A855F7', '#10B981'][i % 5],
      })),
    };

    // Shooter2D
    const sh = {
      px: 90,
      py: CANVAS_H - 104,
      vy: 0,
      onGround: true,
      bullets: [] as Array<{ x: number; y: number; vx: number }>,
      enemies: [] as Array<{ x: number; y: number; hp: number; vx: number }>,
      spawnCd: 0.7,
      shootCd: 0,
    };

    // Strategy2D
    const st = {
      gold: 110,
      myBaseHp: 100,
      enemyBaseHp: 100,
      allies: [] as Array<{ x: number; kind: 'soldier' | 'archer' | 'ram'; hp: number; maxHp: number; cd: number }>,
      foes: [] as Array<{ x: number; hp: number; maxHp: number; cd: number }>,
      foeSpawnCd: 1.8,
    };

    // Tetromino
    const shapes = [
      [[1, 1, 1, 1]],
      [[1, 1], [1, 1]],
      [[0, 1, 0], [1, 1, 1]],
      [[1, 0, 0], [1, 1, 1]],
      [[0, 0, 1], [1, 1, 1]],
      [[1, 1, 0], [0, 1, 1]],
      [[0, 1, 1], [1, 1, 0]],
    ];
    const tetColors = ['#38BDF8', '#FACC15', '#A855F7', '#3B82F6', '#F97316', '#EF4444', '#22C55E'];
    const tCols = 10;
    const tRows = 16;
    const tCell = 27;
    const tOffX = Math.floor((CANVAS_W - tCols * tCell) / 2);
    const tOffY = Math.floor((CANVAS_H - tRows * tCell) / 2);
    const board: number[][] = Array.from({ length: tRows }, () => Array(tCols).fill(-1));
    const spawnPiece = () => {
      const idx = Math.floor(Math.random() * shapes.length);
      return { mat: shapes[idx].map((r) => [...r]), color: idx, x: 3, y: 0 };
    };
    let curPiece = spawnPiece();
    let dropTimer = 0;

    const collidesPiece = (mat: number[][], px: number, py: number) => {
      for (let r = 0; r < mat.length; r++) {
        for (let c = 0; c < mat[r].length; c++) {
          if (!mat[r][c]) continue;
          const nr = py + r;
          const nc = px + c;
          if (nc < 0 || nc >= tCols || nr >= tRows) return true;
          if (nr >= 0 && board[nr][nc] !== -1) return true;
        }
      }
      return false;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      shake = Math.max(0, shake - dt * 18);

      const gNow = gameRef.current;
      const spd = gNow.tuning.speedMult * choiceSpeedBoost;
      const eSpd = gNow.tuning.enemySpeedMult;
      const grav = 880 * gNow.tuning.gravityMult;
      const sfx = gNow.tuning.soundEnabled;

      ctx.save();
      if (shake > 0.2) {
        ctx.translate((Math.random() - 0.5) * shake * 4, (Math.random() - 0.5) * shake * 4);
      }

      drawRichBackdrop(ctx, gNow, elapsed, eng === 'platformer' ? pf.scroll : elapsed * 24);

      if (!ended) {
        if (eng === 'platformer') {
          const move =
            (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) -
            (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
          if (move !== 0) pf.facing = move;
          pf.vx = move * 265 * spd;
          if ((keys.has('Space') || keys.has('KeyW') || keys.has('ArrowUp')) && pf.onGround) {
            pf.vy = -465;
            pf.onGround = false;
            emitBurst(pf.px - pf.scroll + 13, pf.py + 44, gNow.tuning.accent, 6);
            playBeep(420, 0.08, 'triangle', sfx);
          }
          pf.vy += grav * dt;
          pf.px = Math.max(24, Math.min(1560, pf.px + pf.vx * dt));
          pf.py += pf.vy * dt;

          const groundY = CANVAS_H - 104;
          if (pf.py >= groundY) {
            pf.py = groundY;
            pf.vy = 0;
            pf.onGround = true;
          }
          for (const b of pf.blocks) {
            if (
              pf.vy >= 0 &&
              pf.px + 22 > b.x &&
              pf.px + 4 < b.x + b.w &&
              pf.py + 44 >= b.y &&
              pf.py + 44 <= b.y + 18
            ) {
              pf.py = b.y - 44;
              pf.vy = 0;
              pf.onGround = true;
            }
          }

          pf.scroll = Math.max(0, Math.min(760, pf.px - CANVAS_W * 0.36));

          for (const b of pf.blocks) {
            drawBevelBlock(ctx, b.x - pf.scroll, b.y, b.w, b.h, gNow.tuning.groundColor, gNow.tuning.accent, 6);
          }

          let coinsLeft = 0;
          for (const c of pf.coins) {
            if (c.got) continue;
            coinsLeft++;
            const cx = c.x - pf.scroll;
            const cy = c.y + Math.sin(elapsed * 4.5 + c.x * 0.04) * 5;
            ctx.save();
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = 14;
            const cg = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 11);
            cg.addColorStop(0, '#FEF9C3');
            cg.addColorStop(0.6, '#FACC15');
            cg.addColorStop(1, '#B45309');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.arc(cx, cy, 11, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            if (Math.hypot(pf.px + 13 - c.x, pf.py + 22 - c.y) < 32) {
              c.got = true;
              emitBurst(cx, cy, '#FACC15', 14);
              addScore(45, cx, cy);
              playBeep(760, 0.08, 'sine', sfx);
            }
          }
          if (coinsLeft === 0) {
            pf.coins.forEach((c) => { c.got = false; });
            pf.foes.forEach((f, idx) => { f.alive = true; f.x = 360 + idx * 245; });
            addScore(80, CANVAS_W / 2, 120);
          }

          for (const f of pf.foes) {
            if (!f.alive) continue;
            f.x += f.vx * eSpd * dt;
            if (f.x < 160 || f.x > 1520) f.vx *= -1;
            const fx = f.x - pf.scroll;
            drawBevelBlock(ctx, fx, f.y, 32, 32, '#DC2626', '#FCA5A5', 8);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(fx + 6, f.y + 9, 6, 6);
            ctx.fillRect(fx + 19, f.y + 9, 6, 6);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(fx + 8, f.y + 11, 3, 3);
            ctx.fillRect(fx + 21, f.y + 11, 3, 3);

            if (Math.abs(pf.px - f.x) < 26 && Math.abs(pf.py + 16 - f.y) < 32) {
              if (pf.vy > 40) {
                f.alive = false;
                pf.vy = -330;
                shake = 1.2;
                emitBurst(fx + 16, f.y + 16, '#EF4444', 18);
                addScore(75, fx + 16, f.y);
                playBeep(280, 0.1, 'square', sfx);
              } else {
                lives--;
                shake = 2.6;
                pf.px = Math.max(40, pf.px - 80);
                emitBurst(pf.px - pf.scroll, pf.py + 20, '#F87171', 16);
                playBeep(150, 0.16, 'sawtooth', sfx);
                if (lives <= 0) finish(false);
              }
            }
          }

          drawArticulatedHero(
            ctx,
            pf.px - pf.scroll,
            pf.py,
            28,
            44,
            gNow.theme,
            gNow.tuning.accent,
            elapsed,
            Math.abs(pf.vx) > 10,
            pf.facing
          );
        } else if (eng === 'maze') {
          if (justPressed.has('ArrowUp') || justPressed.has('KeyW')) { mp.dirR = -1; mp.dirC = 0; }
          if (justPressed.has('ArrowDown') || justPressed.has('KeyS')) { mp.dirR = 1; mp.dirC = 0; }
          if (justPressed.has('ArrowLeft') || justPressed.has('KeyA')) { mp.dirR = 0; mp.dirC = -1; }
          if (justPressed.has('ArrowRight') || justPressed.has('KeyD')) { mp.dirR = 0; mp.dirC = 1; }

          mp.moveTimer += dt * spd;
          if (mp.moveTimer >= 0.145) {
            mp.moveTimer = 0;
            const nr = mp.r + mp.dirR;
            const nc = mp.c + mp.dirC;
            if (mazeMap[nr]?.[nc] && mazeMap[nr][nc] !== '#') {
              mp.r = nr;
              mp.c = nc;
            }
            for (const p of pellets) {
              if (!p.eaten && p.r === mp.r && p.c === mp.c) {
                p.eaten = true;
                const px = mOffX + p.c * cell + cell / 2;
                const py = mOffY + p.r * cell + cell / 2;
                emitBurst(px, py, p.power ? '#FACC15' : '#38BDF8', p.power ? 16 : 6);
                addScore(p.power ? 50 : 18, p.power ? px : undefined, p.power ? py : undefined);
                if (p.power) mp.powerUntil = elapsed + 6;
                playBeep(p.power ? 880 : 620, 0.05, 'sine', sfx);
              }
            }
          }

          ghostTimer += dt * eSpd;
          if (ghostTimer >= 0.34) {
            ghostTimer = 0;
            for (const g of ghosts) {
              const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]].filter(
                ([dr, dc]) => mazeMap[g.r + dr]?.[g.c + dc] && mazeMap[g.r + dr][g.c + dc] !== '#'
              );
              if (dirs.length) {
                dirs.sort((a, b) => {
                  const da = Math.hypot(g.r + a[0] - mp.r, g.c + a[1] - mp.c);
                  const db = Math.hypot(g.r + b[0] - mp.r, g.c + b[1] - mp.c);
                  return elapsed < mp.powerUntil ? db - da : da - db;
                });
                const pick = Math.random() < 0.72 ? dirs[0] : dirs[Math.floor(Math.random() * dirs.length)];
                g.r += pick[0];
                g.c += pick[1];
              }
              if (g.r === mp.r && g.c === mp.c) {
                const gx = mOffX + g.c * cell + cell / 2;
                const gy = mOffY + g.r * cell + cell / 2;
                if (elapsed < mp.powerUntil) {
                  g.r = 1; g.c = 1;
                  emitBurst(gx, gy, '#38BDF8', 18);
                  addScore(90, gx, gy);
                  playBeep(700, 0.12, 'triangle', sfx);
                } else {
                  lives--;
                  shake = 2.6;
                  mp.r = 5; mp.c = 8;
                  emitBurst(gx, gy, '#EF4444', 18);
                  playBeep(160, 0.18, 'sawtooth', sfx);
                  if (lives <= 0) finish(false);
                }
              }
            }
          }

          for (let r = 0; r < mRows; r++) {
            for (let c = 0; c < mCols; c++) {
              if (mazeMap[r][c] === '#') {
                drawBevelBlock(
                  ctx,
                  mOffX + c * cell + 2,
                  mOffY + r * cell + 2,
                  cell - 4,
                  cell - 4,
                  gNow.tuning.groundColor,
                  'rgba(255,255,255,0.22)',
                  6
                );
              }
            }
          }
          for (const p of pellets) {
            if (p.eaten) continue;
            const px = mOffX + p.c * cell + cell / 2;
            const py = mOffY + p.r * cell + cell / 2;
            ctx.save();
            ctx.shadowColor = p.power ? '#FACC15' : '#38BDF8';
            ctx.shadowBlur = p.power ? 16 : 6;
            ctx.fillStyle = p.power ? '#FDE047' : '#F8FAFC';
            ctx.beginPath();
            ctx.arc(px, py, p.power ? 7 + Math.sin(elapsed * 8) * 1.5 : 3.6, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          // Glowing animated player
          const px = mOffX + mp.c * cell + cell / 2;
          const py = mOffY + mp.r * cell + cell / 2;
          const mouth = 0.12 + Math.abs(Math.sin(elapsed * 12)) * 0.42;
          ctx.save();
          ctx.shadowColor = gNow.tuning.accent;
          ctx.shadowBlur = 14;
          ctx.fillStyle = gNow.tuning.accent;
          ctx.beginPath();
          ctx.arc(px, py, 14, mouth, Math.PI * 2 - mouth);
          ctx.lineTo(px, py);
          ctx.fill();
          ctx.restore();

          // Detailed ghosts
          for (const g of ghosts) {
            const gx = mOffX + g.c * cell + cell / 2;
            const gy = mOffY + g.r * cell + cell / 2;
            ctx.save();
            const gCol = elapsed < mp.powerUntil ? '#38BDF8' : g.color;
            ctx.shadowColor = gCol;
            ctx.shadowBlur = 12;
            ctx.fillStyle = gCol;
            ctx.beginPath();
            ctx.arc(gx, gy - 2, 13, Math.PI, 0);
            ctx.lineTo(gx + 13, gy + 12);
            ctx.lineTo(gx + 6, gy + 8);
            ctx.lineTo(gx, gy + 12);
            ctx.lineTo(gx - 6, gy + 8);
            ctx.lineTo(gx - 13, gy + 12);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(gx - 4.5, gy - 3, 3.5, 0, Math.PI * 2);
            ctx.arc(gx + 4.5, gy - 3, 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#0F172A';
            ctx.beginPath();
            ctx.arc(gx - 3.5, gy - 3, 1.8, 0, Math.PI * 2);
            ctx.arc(gx + 5.5, gy - 3, 1.8, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (eng === 'serpent') {
          if ((justPressed.has('ArrowUp') || justPressed.has('KeyW')) && sn.dy !== 1) { sn.dx = 0; sn.dy = -1; }
          if ((justPressed.has('ArrowDown') || justPressed.has('KeyS')) && sn.dy !== -1) { sn.dx = 0; sn.dy = 1; }
          if ((justPressed.has('ArrowLeft') || justPressed.has('KeyA')) && sn.dx !== 1) { sn.dx = -1; sn.dy = 0; }
          if ((justPressed.has('ArrowRight') || justPressed.has('KeyD')) && sn.dx !== -1) { sn.dx = 1; sn.dy = 0; }

          sn.tick += dt * spd;
          if (sn.tick >= 0.1) {
            sn.tick = 0;
            const head = { x: (sn.body[0].x + sn.dx + snCols) % snCols, y: (sn.body[0].y + sn.dy + snRows) % snRows };
            if (sn.body.some((b) => b.x === head.x && b.y === head.y)) {
              lives--;
              shake = 2.4;
              playBeep(150, 0.2, 'sawtooth', sfx);
              if (lives <= 0) finish(false);
              else sn.body = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
            } else {
              sn.body.unshift(head);
              if (head.x === sn.food.x && head.y === sn.food.y) {
                const fx = sn.food.x * snGrid + snGrid / 2;
                const fy = sn.food.y * snGrid + snGrid / 2;
                emitBurst(fx, fy, '#FACC15', 14);
                addScore(30, fx, fy);
                playBeep(680, 0.08, 'sine', sfx);
                sn.food = {
                  x: 1 + Math.floor(Math.random() * (snCols - 2)),
                  y: 1 + Math.floor(Math.random() * (snRows - 2)),
                };
              } else {
                sn.body.pop();
              }
            }
          }
          // Subtle grid lines
          ctx.strokeStyle = 'rgba(255,255,255,0.04)';
          for (let gx = 0; gx < CANVAS_W; gx += snGrid) {
            ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, CANVAS_H); ctx.stroke();
          }
          // Glowing apple orb
          const fx = sn.food.x * snGrid + snGrid / 2;
          const fy = sn.food.y * snGrid + snGrid / 2;
          ctx.save();
          ctx.shadowColor = '#FACC15';
          ctx.shadowBlur = 18;
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.arc(fx, fy, 9 + Math.sin(elapsed * 8) * 1.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          // Glossy snake body
          sn.body.forEach((seg, idx) => {
            ctx.save();
            ctx.shadowColor = gNow.tuning.accent;
            ctx.shadowBlur = idx === 0 ? 14 : 6;
            ctx.fillStyle = idx === 0 ? '#FFFFFF' : gNow.tuning.accent;
            drawRoundedRect(ctx, seg.x * snGrid + 2, seg.y * snGrid + 2, snGrid - 4, snGrid - 4, 7);
            ctx.fill();
            ctx.restore();
          });
        } else if (eng === 'breakout') {
          if (keys.has('ArrowLeft') || keys.has('KeyA')) br.paddleX -= 420 * spd * dt;
          else if (keys.has('ArrowRight') || keys.has('KeyD')) br.paddleX += 420 * spd * dt;
          else br.paddleX += (pointerX - br.pw / 2 - br.paddleX) * 0.24;
          br.paddleX = Math.max(8, Math.min(CANVAS_W - br.pw - 8, br.paddleX));

          br.bx += br.vx * spd * dt;
          br.by += br.vy * spd * dt;
          br.trail.push({ x: br.bx, y: br.by });
          if (br.trail.length > 10) br.trail.shift();

          if (br.bx < 10 || br.bx > CANVAS_W - 10) { br.vx *= -1; emitBurst(br.bx, br.by, '#FFFFFF', 5); }
          if (br.by < 10) br.vy *= -1;
          if (br.by > CANVAS_H - 42 && br.by < CANVAS_H - 18 && br.bx > br.paddleX && br.bx < br.paddleX + br.pw && br.vy > 0) {
            br.vy = -Math.abs(br.vy);
            br.vx = ((br.bx - (br.paddleX + br.pw / 2)) / (br.pw / 2)) * 310;
            emitBurst(br.bx, CANVAS_H - 36, gNow.tuning.accent, 8);
            playBeep(460, 0.06, 'triangle', sfx);
          }
          if (br.by > CANVAS_H + 12) {
            lives--;
            shake = 2.2;
            br.bx = CANVAS_W / 2; br.by = CANVAS_H - 80; br.vy = -270;
            playBeep(170, 0.16, 'sawtooth', sfx);
            if (lives <= 0) finish(false);
          }

          let aliveBricks = 0;
          for (const b of br.bricks) {
            if (!b.alive) continue;
            aliveBricks++;
            drawBevelBlock(ctx, b.x, b.y, b.w, b.h, b.color, 'rgba(255,255,255,0.4)', 5);
            if (br.bx > b.x && br.bx < b.x + b.w && br.by > b.y && br.by < b.y + b.h) {
              b.alive = false;
              br.vy *= -1;
              shake = 0.8;
              emitBurst(b.x + b.w / 2, b.y + b.h / 2, b.color, 14);
              addScore(b.pts, b.x + b.w / 2, b.y);
              playBeep(640, 0.06, 'sine', sfx);
            }
          }
          if (aliveBricks === 0) br.bricks.forEach((b) => { b.alive = true; });

          // Comet trail
          br.trail.forEach((pt, idx) => {
            ctx.fillStyle = `rgba(255,255,255,${((idx + 1) / br.trail.length) * 0.35})`;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, (idx + 1) * 0.75, 0, Math.PI * 2);
            ctx.fill();
          });
          drawBevelBlock(ctx, br.paddleX, CANVAS_H - 36, br.pw, 16, gNow.tuning.accent, '#FFFFFF', 8);
          ctx.save();
          ctx.shadowColor = '#FFFFFF';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(br.bx, br.by, 9, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (eng === 'space') {
          if (keys.has('ArrowLeft') || keys.has('KeyA')) sp.px -= 360 * spd * dt;
          if (keys.has('ArrowRight') || keys.has('KeyD')) sp.px += 360 * spd * dt;
          sp.px = Math.max(30, Math.min(CANVAS_W - 30, sp.px));
          sp.shootCd = Math.max(0, sp.shootCd - dt);
          if ((keys.has('Space') || pointerClicked) && sp.shootCd <= 0) {
            sp.bullets.push({ x: sp.px, y: CANVAS_H - 64, vy: -520 });
            sp.shootCd = 0.2;
            playBeep(740, 0.06, 'square', sfx);
          }

          let hitEdge = false;
          let aliveCount = 0;
          for (const a of sp.aliens) {
            if (!a.alive) continue;
            aliveCount++;
            a.x += sp.dir * 58 * eSpd * dt;
            if (a.x < 40 || a.x > CANVAS_W - 40) hitEdge = true;
          }
          if (hitEdge) {
            sp.dir *= -1;
            for (const a of sp.aliens) a.y += 14;
          }
          if (aliveCount === 0) {
            sp.aliens.forEach((a, i) => {
              a.alive = true;
              a.x = 110 + (i % 7) * 96;
              a.y = 62 + Math.floor(i / 7) * 48;
            });
          }

          sp.enemyShootCd -= dt * eSpd;
          if (sp.enemyShootCd <= 0 && aliveCount > 0) {
            const alive = sp.aliens.filter((a) => a.alive);
            const shooter = alive[Math.floor(Math.random() * alive.length)];
            sp.enemyBullets.push({ x: shooter.x, y: shooter.y + 12, vy: 240 });
            sp.enemyShootCd = 1.0;
          }

          sp.bullets = sp.bullets.filter((b) => {
            b.y += b.vy * dt;
            for (const a of sp.aliens) {
              if (a.alive && Math.abs(b.x - a.x) < 20 && Math.abs(b.y - a.y) < 16) {
                a.alive = false;
                shake = 0.9;
                emitBurst(a.x, a.y, gNow.theme === 'monsters' ? '#C084FC' : '#34D399', 16);
                addScore(35, a.x, a.y);
                playBeep(360, 0.08, 'triangle', sfx);
                return false;
              }
            }
            ctx.save();
            ctx.shadowColor = '#FACC15'; ctx.shadowBlur = 12;
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(b.x - 2.5, b.y, 5, 16);
            ctx.restore();
            return b.y > -16;
          });

          sp.enemyBullets = sp.enemyBullets.filter((b) => {
            b.y += b.vy * dt;
            ctx.save();
            ctx.shadowColor = '#EF4444'; ctx.shadowBlur = 10;
            ctx.fillStyle = '#FCA5A5';
            ctx.fillRect(b.x - 2.5, b.y, 5, 12);
            ctx.restore();
            if (Math.abs(b.x - sp.px) < 20 && Math.abs(b.y - (CANVAS_H - 46)) < 16) {
              lives--; shake = 2.6;
              emitBurst(sp.px, CANVAS_H - 46, '#EF4444', 18);
              playBeep(140, 0.2, 'sawtooth', sfx);
              if (lives <= 0) finish(false);
              return false;
            }
            return b.y < CANVAS_H + 12;
          });

          for (const a of sp.aliens) {
            if (!a.alive) continue;
            const col = gNow.theme === 'monsters' ? '#A855F7' : '#10B981';
            drawBevelBlock(ctx, a.x - 16, a.y - 12, 32, 24, col, '#FFFFFF', 7);
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(a.x - 8, a.y - 4, 5, 5);
            ctx.fillRect(a.x + 3, a.y - 4, 5, 5);
            if (a.y > CANVAS_H - 64) finish(false);
          }

          // Sleek thruster ship
          ctx.save();
          ctx.shadowColor = '#38BDF8'; ctx.shadowBlur = 14;
          ctx.fillStyle = gNow.tuning.accent;
          ctx.beginPath();
          ctx.moveTo(sp.px, CANVAS_H - 64);
          ctx.lineTo(sp.px - 22, CANVAS_H - 30);
          ctx.lineTo(sp.px, CANVAS_H - 38);
          ctx.lineTo(sp.px + 22, CANVAS_H - 30);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.moveTo(sp.px - 6, CANVAS_H - 34);
          ctx.lineTo(sp.px + 6, CANVAS_H - 34);
          ctx.lineTo(sp.px, CANVAS_H - 22 + Math.sin(elapsed * 30) * 5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (eng === 'flappy') {
          if (justPressed.has('Space') || justPressed.has('ArrowUp') || justPressed.has('KeyW')) {
            fl.vy = -310;
            emitBurst(140, fl.y + 12, gNow.tuning.accent, 6);
            playBeep(520, 0.07, 'sine', sfx);
          }
          fl.vy += grav * 0.84 * dt;
          fl.y += fl.vy * dt;
          if (fl.y < 14 || fl.y > CANVAS_H - 18) {
            lives--; shake = 2.4; fl.y = CANVAS_H / 2; fl.vy = -120;
            playBeep(160, 0.16, 'sawtooth', sfx);
            if (lives <= 0) finish(false);
          }
          for (const p of fl.pipes) {
            p.x -= 190 * eSpd * dt;
            if (p.x < -70) {
              p.x = CANVAS_W + 140;
              p.gapY = 95 + Math.random() * 210;
              p.passed = false;
            }
            const gapH = 136;
            drawBevelBlock(ctx, p.x, 0, 58, p.gapY, gNow.tuning.groundColor, gNow.tuning.accent, 4);
            drawBevelBlock(ctx, p.x, p.gapY + gapH, 58, CANVAS_H - p.gapY - gapH, gNow.tuning.groundColor, gNow.tuning.accent, 4);
            if (!p.passed && p.x + 58 < 140) {
              p.passed = true;
              addScore(35, 160, fl.y - 20);
              playBeep(700, 0.06, 'triangle', sfx);
            }
            if (140 + 12 > p.x && 140 - 12 < p.x + 58 && (fl.y - 12 < p.gapY || fl.y + 12 > p.gapY + gapH)) {
              lives--; shake = 2.6; p.x = CANVAS_W + 180;
              emitBurst(140, fl.y, '#EF4444', 16);
              playBeep(140, 0.18, 'sawtooth', sfx);
              if (lives <= 0) finish(false);
            }
          }
          drawArticulatedHero(ctx, 126, fl.y - 20, 26, 38, gNow.theme, gNow.tuning.accent, elapsed, true, 1);
        } else if (eng === 'pong') {
          if (keys.has('ArrowUp') || keys.has('KeyW')) pg.py -= 360 * spd * dt;
          else if (keys.has('ArrowDown') || keys.has('KeyS')) pg.py += 360 * spd * dt;
          else pg.py += (pointerY - 48 - pg.py) * 0.25;
          pg.py = Math.max(8, Math.min(CANVAS_H - 104, pg.py));

          const aiTarget = pg.by - 48;
          pg.aiY += Math.sign(aiTarget - pg.aiY) * Math.min(Math.abs(aiTarget - pg.aiY), 225 * eSpd * dt);
          pg.aiY = Math.max(8, Math.min(CANVAS_H - 104, pg.aiY));

          pg.bx += pg.vx * spd * dt;
          pg.by += pg.vy * spd * dt;
          pg.trail.push({ x: pg.bx, y: pg.by });
          if (pg.trail.length > 10) pg.trail.shift();

          if (pg.by < 10 || pg.by > CANVAS_H - 10) pg.vy *= -1;
          if (pg.bx < 38 && pg.by > pg.py && pg.by < pg.py + 96 && pg.vx < 0) {
            pg.vx = Math.abs(pg.vx) * 1.05;
            emitBurst(pg.bx, pg.by, gNow.tuning.accent, 8);
            addScore(20, pg.bx + 20, pg.by);
            playBeep(560, 0.06, 'triangle', sfx);
          }
          if (pg.bx > CANVAS_W - 38 && pg.by > pg.aiY && pg.by < pg.aiY + 96 && pg.vx > 0) {
            pg.vx = -Math.abs(pg.vx) * 1.04;
            emitBurst(pg.bx, pg.by, '#F87171', 8);
            playBeep(440, 0.06, 'triangle', sfx);
          }
          if (pg.bx > CANVAS_W + 12) {
            addScore(60, CANVAS_W / 2, CANVAS_H / 2);
            pg.bx = CANVAS_W / 2; pg.by = CANVAS_H / 2; pg.vx = -280;
          }
          if (pg.bx < -12) {
            lives--; shake = 2.0; pg.bx = CANVAS_W / 2; pg.by = CANVAS_H / 2; pg.vx = 280;
            playBeep(150, 0.16, 'sawtooth', sfx);
            if (lives <= 0) finish(false);
          }

          ctx.setLineDash([10, 10]);
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(CANVAS_W / 2, 0); ctx.lineTo(CANVAS_W / 2, CANVAS_H); ctx.stroke();
          ctx.setLineDash([]);

          pg.trail.forEach((pt, idx) => {
            ctx.fillStyle = `rgba(255,255,255,${((idx + 1) / pg.trail.length) * 0.3})`;
            ctx.beginPath(); ctx.arc(pt.x, pt.y, (idx + 1) * 0.8, 0, Math.PI * 2); ctx.fill();
          });

          drawBevelBlock(ctx, 18, pg.py, 16, 96, gNow.tuning.accent, '#FFFFFF', 7);
          drawBevelBlock(ctx, CANVAS_W - 34, pg.aiY, 16, 96, '#EF4444', '#FCA5A5', 7);
          ctx.save();
          ctx.shadowColor = '#FFFFFF'; ctx.shadowBlur = 18;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(pg.bx, pg.by, 10, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (eng === 'highway') {
          const hop = 64;
          if (justPressed.has('ArrowUp') || justPressed.has('KeyW')) { hw.py -= hop; playBeep(460, 0.05, 'triangle', sfx); }
          if (justPressed.has('ArrowDown') || justPressed.has('KeyS')) hw.py = Math.min(CANVAS_H - 36, hw.py + hop);
          if (justPressed.has('ArrowLeft') || justPressed.has('KeyA')) hw.px = Math.max(24, hw.px - hop * 0.85);
          if (justPressed.has('ArrowRight') || justPressed.has('KeyD')) hw.px = Math.min(CANVAS_W - 24, hw.px + hop * 0.85);

          ctx.fillStyle = '#14532D'; ctx.fillRect(0, 0, CANVAS_W, 60);
          ctx.fillStyle = '#1E293B'; ctx.fillRect(0, 62, CANVAS_W, 366);
          ctx.fillStyle = '#15803D'; ctx.fillRect(0, CANVAS_H - 60, CANVAS_W, 60);
          // Lane dashes
          ctx.setLineDash([24, 24]);
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          for (let ly = 132; ly < CANVAS_H - 70; ly += 70) {
            ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(CANVAS_W, ly); ctx.stroke();
          }
          ctx.setLineDash([]);

          if (hw.py < 52) {
            emitBurst(hw.px, hw.py, '#22C55E', 18);
            addScore(100, hw.px, 70);
            hw.py = CANVAS_H - 36;
            playBeep(780, 0.14, 'sine', sfx);
          }

          for (const c of hw.cars) {
            c.x += c.vx * eSpd * dt;
            if (c.x > CANVAS_W + 90) c.x = -100;
            if (c.x < -100) c.x = CANVAS_W + 90;
            // Headlight cone
            ctx.save();
            const hx = c.vx > 0 ? c.x + c.w : c.x;
            const hdir = c.vx > 0 ? 1 : -1;
            const lg = ctx.createLinearGradient(hx, c.y + 18, hx + hdir * 70, c.y + 18);
            lg.addColorStop(0, 'rgba(254,240,138,0.28)');
            lg.addColorStop(1, 'rgba(254,240,138,0)');
            ctx.fillStyle = lg;
            ctx.fillRect(hdir > 0 ? hx : hx - 70, c.y + 2, 70, 34);
            ctx.restore();
            drawBevelBlock(ctx, c.x, c.y, c.w, 38, c.color, 'rgba(255,255,255,0.45)', 8);
            ctx.fillStyle = '#0F172A';
            drawRoundedRect(ctx, c.x + 12, c.y + 6, c.w - 24, 26, 4);
            ctx.fill();
            if (hw.px > c.x - 10 && hw.px < c.x + c.w + 10 && Math.abs(hw.py - (c.y + 19)) < 24) {
              lives--; shake = 2.8; hw.py = CANVAS_H - 36;
              emitBurst(hw.px, c.y + 19, '#EF4444', 18);
              playBeep(140, 0.18, 'sawtooth', sfx);
              if (lives <= 0) finish(false);
            }
          }
          drawArticulatedHero(ctx, hw.px - 14, hw.py - 20, 28, 38, gNow.theme, gNow.tuning.accent, elapsed, true, 1);
        } else if (eng === 'shooter2d') {
          const mv = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0);
          sh.px = Math.max(30, Math.min(CANVAS_W - 60, sh.px + mv * 260 * spd * dt));
          if ((keys.has('ArrowUp') || keys.has('KeyW')) && sh.onGround) {
            sh.vy = -445; sh.onGround = false;
            playBeep(400, 0.07, 'triangle', sfx);
          }
          sh.vy += grav * dt; sh.py += sh.vy * dt;
          if (sh.py >= CANVAS_H - 104) { sh.py = CANVAS_H - 104; sh.vy = 0; sh.onGround = true; }

          sh.shootCd = Math.max(0, sh.shootCd - dt);
          if ((keys.has('Space') || pointerClicked) && sh.shootCd <= 0) {
            sh.bullets.push({ x: sh.px + 28, y: sh.py + 19, vx: 560 });
            sh.shootCd = 0.16;
            emitBurst(sh.px + 30, sh.py + 19, '#FEF08A', 4);
            playBeep(620, 0.05, 'square', sfx);
          }

          sh.spawnCd -= dt * eSpd;
          if (sh.spawnCd <= 0) {
            sh.enemies.push({ x: CANVAS_W + 24, y: CANVAS_H - (Math.random() < 0.35 ? 174 : 102), hp: 2, vx: -(135 + Math.random() * 90) });
            sh.spawnCd = 1.05;
          }

          sh.bullets = sh.bullets.filter((b) => {
            b.x += b.vx * dt;
            for (const e of sh.enemies) {
              if (e.hp > 0 && Math.abs(b.x - e.x) < 22 && Math.abs(b.y - e.y) < 26) {
                e.hp--;
                emitBurst(b.x, b.y, '#FB923C', 8);
                if (e.hp <= 0) {
                  shake = 1.1;
                  emitBurst(e.x, e.y + 18, '#EF4444', 18);
                  addScore(45, e.x, e.y);
                  playBeep(300, 0.08, 'triangle', sfx);
                }
                return false;
              }
            }
            ctx.save();
            ctx.shadowColor = '#FACC15'; ctx.shadowBlur = 10;
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(b.x, b.y - 2, 16, 4.5);
            ctx.restore();
            return b.x < CANVAS_W + 20;
          });

          sh.enemies = sh.enemies.filter((e) => {
            if (e.hp <= 0) return false;
            e.x += e.vx * eSpd * dt;
            drawBevelBlock(ctx, e.x - 15, e.y, 30, 42, '#DC2626', '#FCA5A5', 6);
            if (Math.abs(e.x - sh.px) < 24 && Math.abs(e.y - sh.py) < 34) {
              lives--; shake = 2.6;
              emitBurst(sh.px, sh.py + 20, '#EF4444', 18);
              playBeep(140, 0.18, 'sawtooth', sfx);
              if (lives <= 0) finish(false);
              return false;
            }
            return e.x > -40;
          });
          drawArticulatedHero(ctx, sh.px, sh.py, 28, 44, gNow.theme, gNow.tuning.accent, elapsed, Math.abs(mv) > 0, 1);
        } else if (eng === 'strategy2d') {
          st.gold = Math.min(300, st.gold + 20 * spd * dt);
          while (strategyQueueRef.current.length > 0) {
            const k = strategyQueueRef.current.shift()!;
            const cost = k === 'soldier' ? 25 : k === 'archer' ? 35 : 55;
            if (st.gold >= cost) {
              st.gold -= cost;
              st.allies.push({
                x: 92, kind: k,
                hp: k === 'ram' ? 85 : k === 'soldier' ? 45 : 26,
                maxHp: k === 'ram' ? 85 : k === 'soldier' ? 45 : 26, cd: 0,
              });
              playBeep(500, 0.06, 'triangle', sfx);
            }
          }
          st.foeSpawnCd -= dt * eSpd;
          if (st.foeSpawnCd <= 0) {
            st.foes.push({ x: CANVAS_W - 96, hp: 36, maxHp: 36, cd: 0 });
            st.foeSpawnCd = 2.5;
          }
          for (const a of st.allies) {
            a.cd = Math.max(0, a.cd - dt);
            const target = st.foes.find((f) => f.hp > 0 && Math.abs(f.x - a.x) < (a.kind === 'archer' ? 155 : 36));
            if (target) {
              if (a.cd <= 0) {
                target.hp -= a.kind === 'ram' ? 20 : a.kind === 'archer' ? 11 : 12;
                a.cd = 0.65;
                emitBurst(target.x, CANVAS_H - 76, '#FACC15', 7);
                if (target.hp <= 0) addScore(40, target.x, CANVAS_H - 96);
              }
            } else if (a.x < CANVAS_W - 110) {
              a.x += (a.kind === 'ram' ? 58 : 82) * spd * dt;
            } else if (a.cd <= 0) {
              st.enemyBaseHp -= a.kind === 'ram' ? 14 : 6;
              a.cd = 0.8; shake = 1.2;
              emitBurst(CANVAS_W - 88, CANVAS_H - 96, '#FB923C', 10);
              addScore(25, CANVAS_W - 76, CANVAS_H - 180);
              if (st.enemyBaseHp <= 0) finish(true);
            }
          }
          for (const f of st.foes) {
            f.cd = Math.max(0, f.cd - dt);
            const target = st.allies.find((a) => a.hp > 0 && Math.abs(f.x - a.x) < 34);
            if (target) {
              if (f.cd <= 0) { target.hp -= 10; f.cd = 0.75; }
            } else if (f.x > 104) {
              f.x -= 68 * eSpd * dt;
            } else if (f.cd <= 0) {
              st.myBaseHp -= 8; f.cd = 0.9; shake = 1.4;
              if (st.myBaseHp <= 0) finish(false);
            }
          }
          st.allies = st.allies.filter((a) => a.hp > 0);
          st.foes = st.foes.filter((f) => f.hp > 0);

          drawBevelBlock(ctx, 18, CANVAS_H - 178, 70, 118, gNow.tuning.accent, '#FFFFFF', 6);
          drawBevelBlock(ctx, CANVAS_W - 88, CANVAS_H - 178, 70, 118, '#B91C1C', '#FCA5A5', 6);
          ctx.fillStyle = '#0F172A'; ctx.fillRect(18, CANVAS_H - 196, 70, 10);
          ctx.fillStyle = '#22C55E'; ctx.fillRect(18, CANVAS_H - 196, Math.max(0, (st.myBaseHp / 100) * 70), 10);
          ctx.fillStyle = '#0F172A'; ctx.fillRect(CANVAS_W - 88, CANVAS_H - 196, 70, 10);
          ctx.fillStyle = '#EF4444'; ctx.fillRect(CANVAS_W - 88, CANVAS_H - 196, Math.max(0, (st.enemyBaseHp / 100) * 70), 10);

          for (const a of st.allies) {
            drawBevelBlock(
              ctx, a.x - 12, CANVAS_H - 96, a.kind === 'ram' ? 34 : 24, 36,
              a.kind === 'ram' ? '#F59E0B' : a.kind === 'archer' ? '#38BDF8' : '#22C55E',
              '#FFFFFF', 6
            );
          }
          for (const f of st.foes) {
            drawBevelBlock(ctx, f.x - 12, CANVAS_H - 96, 24, 36, '#DC2626', '#FCA5A5', 6);
          }
          setHudGold(Math.round(st.gold));
        } else if (eng === 'tetromino') {
          if (justPressed.has('ArrowLeft') || justPressed.has('KeyA')) {
            if (!collidesPiece(curPiece.mat, curPiece.x - 1, curPiece.y)) curPiece.x--;
          }
          if (justPressed.has('ArrowRight') || justPressed.has('KeyD')) {
            if (!collidesPiece(curPiece.mat, curPiece.x + 1, curPiece.y)) curPiece.x++;
          }
          if (justPressed.has('ArrowUp') || justPressed.has('KeyW')) {
            const rot = curPiece.mat[0].map((_, i) => curPiece.mat.map((row) => row[i]).reverse());
            if (!collidesPiece(rot, curPiece.x, curPiece.y)) curPiece.mat = rot;
          }
          if (justPressed.has('Space')) {
            while (!collidesPiece(curPiece.mat, curPiece.x, curPiece.y + 1)) curPiece.y++;
            dropTimer = 10;
          }
          dropTimer += dt * (keys.has('ArrowDown') || keys.has('KeyS') ? 10 : 1.4) * eSpd;
          if (dropTimer >= 0.72) {
            dropTimer = 0;
            if (!collidesPiece(curPiece.mat, curPiece.x, curPiece.y + 1)) curPiece.y++;
            else {
              for (let r = 0; r < curPiece.mat.length; r++) {
                for (let c = 0; c < curPiece.mat[r].length; c++) {
                  if (curPiece.mat[r][c] && curPiece.y + r >= 0) board[curPiece.y + r][curPiece.x + c] = curPiece.color;
                }
              }
              let cleared = 0;
              for (let r = tRows - 1; r >= 0; r--) {
                if (board[r].every((v) => v !== -1)) {
                  board.splice(r, 1); board.unshift(Array(tCols).fill(-1));
                  cleared++; r++;
                }
              }
              if (cleared > 0) {
                shake = 1.6;
                emitBurst(CANVAS_W / 2, CANVAS_H / 2, '#FACC15', 24);
                addScore(cleared * 110, CANVAS_W / 2, CANVAS_H / 2 - 20);
                playBeep(760, 0.14, 'triangle', sfx);
              } else addScore(10);
              curPiece = spawnPiece();
              if (collidesPiece(curPiece.mat, curPiece.x, curPiece.y)) finish(false);
            }
          }

          drawBevelBlock(ctx, tOffX - 6, tOffY - 6, tCols * tCell + 12, tRows * tCell + 12, 'rgba(15,23,42,0.88)', 'rgba(255,255,255,0.2)', 8);

          // Ghost drop preview
          let ghostY = curPiece.y;
          while (!collidesPiece(curPiece.mat, curPiece.x, ghostY + 1)) ghostY++;
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          for (let r = 0; r < curPiece.mat.length; r++) {
            for (let c = 0; c < curPiece.mat[r].length; c++) {
              if (curPiece.mat[r][c]) {
                ctx.fillRect(tOffX + (curPiece.x + c) * tCell + 2, tOffY + (ghostY + r) * tCell + 2, tCell - 4, tCell - 4);
              }
            }
          }

          for (let r = 0; r < tRows; r++) {
            for (let c = 0; c < tCols; c++) {
              if (board[r][c] !== -1) {
                drawBevelBlock(ctx, tOffX + c * tCell + 1, tOffY + r * tCell + 1, tCell - 2, tCell - 2, tetColors[board[r][c]], 'rgba(255,255,255,0.4)', 4);
              }
            }
          }
          for (let r = 0; r < curPiece.mat.length; r++) {
            for (let c = 0; c < curPiece.mat[r].length; c++) {
              if (curPiece.mat[r][c]) {
                drawBevelBlock(ctx, tOffX + (curPiece.x + c) * tCell + 1, tOffY + (curPiece.y + r) * tCell + 1, tCell - 2, tCell - 2, tetColors[curPiece.color], 'rgba(255,255,255,0.55)', 4);
              }
            }
          }
        }
      }

      // Render FX particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        const alpha = 1 - pt.life / pt.maxLife;
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * alpha, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Render floating score popups
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      for (let i = popups.length - 1; i >= 0; i--) {
        const pop = popups[i];
        pop.life -= dt;
        if (pop.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        pop.y -= 36 * dt;
        ctx.globalAlpha = Math.min(1, pop.life * 1.4);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.globalAlpha = 1;
      }

      drawCinematicPostPass(ctx);
      ctx.restore();

      justPressed.clear();
      pointerClicked = false;
      setHudScore(Math.round(score));
      setHudLives(Math.max(0, lives));
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mousedown', onMouseDown);
    };
  }, [phase, runNonce, game.id, game.engine, bonusScore, bonusLives, choiceSpeedBoost]);

  return (
    <div className="bg-[#0B111A] rounded-2xl border border-[#24303F] overflow-hidden text-white shadow-2xl">
      <div className="px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-code tabular-nums bg-[#080D14]">
        <div className="flex items-center gap-3">
          <span className="font-bold text-white font-sans">
            {isAr ? game.titleAr : game.title}
          </span>
          <span className="text-amber-300">
            SCORE {hudScore}/{game.tuning.targetScore}
          </span>
          <span className="text-rose-300">LIVES {hudLives}</span>
          {game.engine === 'strategy2d' && <span className="text-emerald-300">GOLD {hudGold}</span>}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-400 text-[11px] font-sans hidden sm:inline">
            {isAr ? game.controlsAr : game.controls}
          </span>
          <button
            type="button"
            onClick={restartRun}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-[11px] font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{isAr ? 'إعادة' : 'Restart'}</span>
          </button>
        </div>
      </div>

      <div className="relative bg-black flex items-center justify-center">
        <canvas
          ref={canvasRef}
          className="w-full max-w-[840px] aspect-[840/490] block select-none"
        />

        {phase === 'intro' && (
          <div className="absolute inset-0 bg-[#0B111A]/90 p-6 flex flex-col justify-center items-center text-center gap-4">
            <div className="max-w-lg space-y-2">
              <div className="text-xs font-semibold text-amber-300">
                {isAr ? game.inspiredByAr : game.inspiredBy}
              </div>
              <h2 className="text-2xl font-extrabold text-white">
                {isAr ? game.titleAr : game.title}
              </h2>
              {game.storyIntro.map((beat, idx) => (
                <p key={idx} className="text-sm text-slate-200 leading-relaxed">
                  <span className="text-amber-300 font-semibold">
                    {isAr ? beat.speakerAr : beat.speaker}:
                  </span>{' '}
                  {isAr ? beat.lineAr : beat.line}
                </p>
              ))}
            </div>

            {game.choices.length > 0 ? (
              <div className="flex flex-wrap justify-center gap-2.5">
                {game.choices.map((ch, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => startWithChoice(ch)}
                    className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-xs font-bold cursor-pointer max-w-[260px]"
                  >
                    <div>{isAr ? ch.labelAr : ch.label}</div>
                    <div className="text-[10px] font-medium opacity-80 mt-0.5">
                      {isAr ? ch.effectTextAr : ch.effectText}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => startWithChoice()}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-sm font-extrabold cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ اللعب' : 'Start Game'}</span>
              </button>
            )}
          </div>
        )}

        {phase === 'playing' && twistShown && (
          <div className="absolute top-3 left-3 right-3 mx-auto max-w-md px-3.5 py-2 rounded-lg bg-[#0F172A]/92 border border-amber-400/60 text-xs pointer-events-none text-center">
            <span className="font-bold text-amber-300">
              {isAr ? game.plotTwistTitleAr : game.plotTwistTitle}:
            </span>{' '}
            <span className="text-slate-100">
              {isAr ? game.plotTwistTextAr : game.plotTwistText}
            </span>
          </div>
        )}

        {phase === 'playing' && game.engine === 'strategy2d' && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => strategyQueueRef.current.push('soldier')}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              [1] {isAr ? 'جندي (25)' : 'Knight (25g)'}
            </button>
            <button
              type="button"
              onClick={() => strategyQueueRef.current.push('archer')}
              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
            >
              [2] {isAr ? 'رامي (35)' : 'Archer (35g)'}
            </button>
            <button
              type="button"
              onClick={() => strategyQueueRef.current.push('ram')}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold cursor-pointer"
            >
              [3] {isAr ? 'مدقّة (55)' : 'Ram (55g)'}
            </button>
          </div>
        )}

        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#0B111A]/90 p-6 flex flex-col justify-center items-center text-center gap-3">
            <Trophy className={`w-10 h-10 ${phase === 'won' ? 'text-amber-400' : 'text-slate-400'}`} />
            <h2 className="text-2xl font-extrabold text-white">
              {phase === 'won'
                ? isAr ? 'فوز رائع!' : 'Victory!'
                : isAr ? 'انتهت المحاولة' : 'Run Complete'}
            </h2>
            <p className="text-sm text-slate-200 max-w-md leading-relaxed">
              {phase === 'won'
                ? isAr ? game.victoryEndingAr : game.victoryEnding
                : isAr ? 'جرّب تعديل السرعة أو القصة من الاستوديو وحاول مجدداً.' : 'Tweak speed, lives, or twists in the studio panel and try again.'}
            </p>
            <div className="text-sm font-code text-amber-300 tabular-nums">
              {isAr ? `النقاط النهائية: ${hudScore}` : `Final Score: ${hudScore}`}
            </div>
            <button
              type="button"
              onClick={restartRun}
              className="mt-1 inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-sm font-extrabold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isAr ? 'إعادة اللعب' : 'Play Again'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
