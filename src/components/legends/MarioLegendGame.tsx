import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../../types/forge';
import { sfx } from './legendAudio';
import {
  attachSafeKeyboard,
  preventButtonFocus,
  readDirectionalInput,
} from './legendInput';

interface MarioLegendGameProps {
  language: Language;
}

interface Block {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'ground' | 'brick' | 'question' | 'pipe' | 'stone';
  hit?: boolean;
  reward?: 'coin' | 'fire';
  bump?: number;
}

interface Enemy {
  id: number;
  x: number;
  y: number;
  vx: number;
  kind: 'goomba' | 'koopa';
  alive: boolean;
  shell?: boolean;
  squishTimer?: number;
}

interface Coin {
  x: number;
  y: number;
  vy: number;
  life: number;
  collected?: boolean;
  static?: boolean;
}

interface Fireball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const W = 880;
const H = 480;
const WORLD_W = 3150;
const GROUND_Y = 408;

function buildLevel(): { blocks: Block[]; enemies: Enemy[]; coins: Coin[] } {
  const blocks: Block[] = [];
  let id = 1;
  // Ground segments with fun jumpable pits
  const groundSegs = [
    [0, 980],
    [1080, 1820],
    [1930, 3150],
  ];
  for (const [x1, x2] of groundSegs) {
    blocks.push({ id: id++, x: x1, y: GROUND_Y, w: x2 - x1, h: H - GROUND_Y, kind: 'ground' });
  }

  // Question & brick clusters
  const addQ = (x: number, y: number, reward: 'coin' | 'fire' = 'coin') =>
    blocks.push({ id: id++, x, y, w: 46, h: 46, kind: 'question', hit: false, reward, bump: 0 });
  const addB = (x: number, y: number) =>
    blocks.push({ id: id++, x, y, w: 46, h: 46, kind: 'brick', bump: 0 });
  const addPipe = (x: number, h: number) =>
    blocks.push({ id: id++, x, y: GROUND_Y - h, w: 68, h, kind: 'pipe' });

  addQ(280, 290, 'coin');
  addB(390, 290);
  addQ(436, 290, 'fire');
  addB(482, 290);
  addQ(436, 175, 'coin');

  addPipe(640, 76);
  addPipe(840, 112);

  addB(1160, 295);
  addQ(1206, 295, 'coin');
  addB(1252, 295);
  addB(1340, 210);
  addB(1386, 210);
  addQ(1432, 210, 'fire');
  addB(1478, 210);

  addPipe(1650, 96);

  // Floating coin bridge over pit 2
  addB(1845, 310);

  addB(2040, 295);
  addQ(2086, 295, 'coin');
  addB(2132, 295);
  addPipe(2260, 82);

  // Staircase before flagpole
  for (let step = 0; step < 5; step++) {
    for (let col = 0; col <= step; col++) {
      blocks.push({
        id: id++,
        x: 2460 + step * 44,
        y: GROUND_Y - (step - col + 1) * 40,
        w: 44,
        h: 40,
        kind: 'stone',
      });
    }
  }

  const enemies: Enemy[] = [
    { id: 1, x: 520, y: GROUND_Y - 34, vx: -72, kind: 'goomba', alive: true },
    { id: 2, x: 750, y: GROUND_Y - 34, vx: -65, kind: 'goomba', alive: true },
    { id: 3, x: 1240, y: GROUND_Y - 40, vx: -85, kind: 'koopa', alive: true },
    { id: 4, x: 1520, y: GROUND_Y - 34, vx: -75, kind: 'goomba', alive: true },
    { id: 5, x: 1590, y: GROUND_Y - 34, vx: -75, kind: 'goomba', alive: true },
    { id: 6, x: 2090, y: GROUND_Y - 40, vx: -90, kind: 'koopa', alive: true },
    { id: 7, x: 2380, y: GROUND_Y - 34, vx: -82, kind: 'goomba', alive: true },
  ];

  // Static collectible coin arcs
  const coins: Coin[] = [];
  for (let i = 0; i < 4; i++) {
    coins.push({ x: 380 + i * 44, y: 236, vy: 0, life: 999, static: true });
    coins.push({ x: 995 + i * 28, y: 290 - Math.sin((i / 3) * Math.PI) * 55, vy: 0, life: 999, static: true });
    coins.push({ x: 1345 + i * 44, y: 156, vy: 0, life: 999, static: true });
    coins.push({ x: 2045 + i * 44, y: 240, vy: 0, life: 999, static: true });
  }

  return { blocks, enemies, coins };
}

export function MarioLegendGame({ language }: MarioLegendGameProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const soundRef = useRef(true);

  const [mode, setMode] = useState<'title' | 'playing' | 'won' | 'lost'>('title');
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState({ score: 0, coins: 0, lives: 3, fire: false, time: 180 });
  const modeRef = useRef(mode);
  modeRef.current = mode;
  soundRef.current = !muted;

  const worldRef = useRef({
    px: 100,
    py: GROUND_Y - 56,
    pvx: 0,
    pvy: 0,
    facing: 1,
    onGround: false,
    coyote: 0,
    jumpBuf: 0,
    hasFire: false,
    invuln: 0,
    fireCd: 0,
    stompCombo: 0,
    anim: 0,
    camX: 0,
    score: 0,
    coins: 0,
    lives: 3,
    timeLeft: 180,
    shake: 0,
    flagSlide: 0,
    blocks: buildLevel().blocks,
    enemies: buildLevel().enemies,
    levelCoins: buildLevel().coins,
    fireballs: [] as Fireball[],
    particles: [] as Particle[],
    popups: [] as Popup[],
  });

  const resetAll = useCallback((keepLives = false) => {
    const w = worldRef.current;
    const prevLives = keepLives ? w.lives : 3;
    const prevScore = keepLives ? w.score : 0;
    const lvl = buildLevel();
    w.px = 100;
    w.py = GROUND_Y - 56;
    w.pvx = 0;
    w.pvy = 0;
    w.facing = 1;
    w.onGround = false;
    w.coyote = 0;
    w.jumpBuf = 0;
    w.hasFire = false;
    w.invuln = 1.0;
    w.fireCd = 0;
    w.stompCombo = 0;
    w.camX = 0;
    w.score = prevScore;
    w.coins = keepLives ? w.coins : 0;
    w.lives = prevLives;
    w.timeLeft = 180;
    w.shake = 0;
    w.flagSlide = 0;
    w.blocks = lvl.blocks;
    w.enemies = lvl.enemies;
    w.levelCoins = lvl.coins;
    w.fireballs = [];
    w.particles = [];
    w.popups = [];
    setHud({ score: w.score, coins: w.coins, lives: w.lives, fire: false, time: 180 });
  }, []);

  useEffect(() => {
    resetAll(false);
  }, [resetAll]);

  useEffect(() => {
    if (mode !== 'playing') {
      keysRef.current.clear();
    }
  }, [mode]);

  useEffect(() => {
    return attachSafeKeyboard(keysRef.current, (code, isRepeat) => {
      if (modeRef.current !== 'playing') {
        if ((code === 'Enter' || code === 'Space') && !isRepeat) {
          keysRef.current.clear();
          resetAll(false);
          setMode('playing');
          viewportRef.current?.focus();
        }
        return;
      }
      if ((code === 'Space' || code === 'KeyW' || code === 'ArrowUp') && !isRepeat) {
        worldRef.current.jumpBuf = 0.13;
      }
    });
  }, [resetAll]);

  const triggerTouch = (code: string, down: boolean) => {
    if (down) {
      if (modeRef.current !== 'playing') return;
      if (code === 'Space') worldRef.current.jumpBuf = 0.13;
      keysRef.current.add(code);
    } else {
      keysRef.current.delete(code);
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

    const addParticles = (x: number, y: number, color: string, count = 12) => {
      const w = worldRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 70 + Math.random() * 160;
        w.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          life: 0.42 + Math.random() * 0.25,
          color,
          size: 3 + Math.random() * 3.5,
        });
      }
    };

    const addPop = (x: number, y: number, text: string, color = '#FEF08A') => {
      worldRef.current.popups.push({ x, y, text, color, life: 0.8 });
    };

    let raf = 0;
    let last = performance.now();
    let hudTimer = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const w = worldRef.current;
      const keys = keysRef.current;
      const levelCoins = ((w as unknown as { levelCoins?: Coin[] }).levelCoins ??= buildLevel().coins);

      w.anim += dt;
      if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 30);

      if (modeRef.current === 'playing') {
        w.timeLeft = Math.max(0, w.timeLeft - dt);
        if (w.invuln > 0) w.invuln -= dt;
        if (w.fireCd > 0) w.fireCd -= dt;
        if (w.coyote > 0) w.coyote -= dt;
        if (w.jumpBuf > 0) w.jumpBuf -= dt;

        const dir = readDirectionalInput(keys);
        const runMult = dir.sprint ? 1.38 : 1.0;
        const maxSpeed = 290 * runMult;
        const moveDir = dir.dx;

        if (moveDir !== 0) {
          w.facing = moveDir;
          w.pvx += moveDir * 1950 * dt;
          if (Math.abs(w.pvx) > maxSpeed) w.pvx = Math.sign(w.pvx) * maxSpeed;
        } else {
          w.pvx *= Math.pow(0.001, dt);
          if (Math.abs(w.pvx) < 8) w.pvx = 0;
        }

        // Fireball shooting
        if (w.hasFire && (keys.has('KeyF') || keys.has('KeyJ') || keys.has('KeyK')) && w.fireCd <= 0) {
          w.fireCd = 0.28;
          w.fireballs.push({
            x: w.px + (w.facing > 0 ? 34 : 0),
            y: w.py + 20,
            vx: w.facing * 490,
            vy: 60,
            life: 2.2,
          });
          sfx.fireball(soundRef.current);
        }

        // Jump with coyote time & jump buffer
        if (w.jumpBuf > 0 && w.coyote > 0) {
          w.pvy = -610;
          w.onGround = false;
          w.coyote = 0;
          w.jumpBuf = 0;
          sfx.jump(soundRef.current);
          addParticles(w.px + 17, w.py + 52, '#FFFFFF', 6);
        }
        // Variable jump cut
        if (!(keys.has('Space') || keys.has('KeyW') || keys.has('ArrowUp')) && w.pvy < -220) {
          w.pvy += 1200 * dt;
        }

        // Physics horizontal
        w.px = Math.max(0, Math.min(WORLD_W - 60, w.px + w.pvx * dt));
        for (const b of w.blocks) {
          if (
            w.px + 34 > b.x &&
            w.px < b.x + b.w &&
            w.py + 52 > b.y + 4 &&
            w.py + 4 < b.y + b.h
          ) {
            if (w.pvx > 0) w.px = b.x - 34;
            else if (w.pvx < 0) w.px = b.x + b.w;
            w.pvx = 0;
          }
        }

        // Physics vertical
        w.pvy += 1450 * dt;
        w.py += w.pvy * dt;
        w.onGround = false;
        for (const b of w.blocks) {
          if (b.bump && b.bump > 0) b.bump = Math.max(0, b.bump - dt * 45);
          if (
            w.px + 32 > b.x &&
            w.px + 2 < b.x + b.w &&
            w.py + 52 > b.y &&
            w.py < b.y + b.h
          ) {
            if (w.pvy >= 0) {
              w.py = b.y - 52;
              w.pvy = 0;
              w.onGround = true;
              w.coyote = 0.11;
              w.stompCombo = 0;
            } else if (w.pvy < 0) {
              w.py = b.y + b.h;
              w.pvy = 60;
              if (b.kind === 'question' && !b.hit) {
                b.hit = true;
                b.bump = 10;
                if (b.reward === 'fire') {
                  w.hasFire = true;
                  w.score += 300;
                  sfx.powerup(soundRef.current);
                  addPop(b.x + 23, b.y - 16, 'FIRE POWER!', '#FB923C');
                  addParticles(b.x + 23, b.y, '#FB923C', 18);
                } else {
                  w.coins += 1;
                  w.score += 100;
                  sfx.coin(soundRef.current);
                  levelCoins.push({ x: b.x + 23, y: b.y - 12, vy: -260, life: 0.55 });
                  addPop(b.x + 23, b.y - 18, '+100', '#FDE047');
                }
              } else if (b.kind === 'brick') {
                b.bump = 8;
                sfx.stomp(soundRef.current);
                addParticles(b.x + 23, b.y + 12, '#D97706', 8);
              }
            }
          }
        }

        // Fall into pit
        if (w.py > H + 80) {
          w.lives -= 1;
          sfx.hurt(soundRef.current);
          if (w.lives <= 0) {
            setMode('lost');
          } else {
            resetAll(true);
          }
        }

        // Flagpole Victory!
        if (w.px >= 2820) {
          w.score += Math.round(w.timeLeft * 5) + 500;
          sfx.fanfare(soundRef.current);
          addParticles(2830, GROUND_Y - 180, '#FDE047', 32);
          setMode('won');
        }

        // Coins
        for (let i = levelCoins.length - 1; i >= 0; i--) {
          const c = levelCoins[i];
          if (!c.static) {
            c.y += c.vy * dt;
            c.vy += 760 * dt;
            c.life -= dt;
            if (c.life <= 0) {
              levelCoins.splice(i, 1);
            }
            continue;
          }
          if (c.collected) continue;
          if (Math.hypot(c.x - (w.px + 17), c.y - (w.py + 26)) < 32) {
            c.collected = true;
            w.coins += 1;
            w.score += 100;
            sfx.coin(soundRef.current);
            addParticles(c.x, c.y, '#FDE047', 10);
          }
        }

        // Fireballs
        for (let i = w.fireballs.length - 1; i >= 0; i--) {
          const fb = w.fireballs[i];
          fb.x += fb.vx * dt;
          fb.y += fb.vy * dt;
          fb.vy += 1200 * dt;
          fb.life -= dt;
          if (fb.y > GROUND_Y - 8) {
            fb.y = GROUND_Y - 8;
            fb.vy = -340;
          }
          let hit = false;
          for (const en of w.enemies) {
            if (!en.alive) continue;
            if (Math.hypot(en.x + 18 - fb.x, en.y + 18 - fb.y) < 28) {
              en.alive = false;
              w.score += 200;
              w.shake = 5;
              sfx.stomp(soundRef.current);
              addParticles(en.x + 18, en.y + 18, '#FB923C', 16);
              addPop(en.x + 18, en.y - 10, '+200', '#FB923C');
              hit = true;
              break;
            }
          }
          if (hit || fb.life <= 0) w.fireballs.splice(i, 1);
        }

        // Enemies
        for (const en of w.enemies) {
          if (!en.alive) {
            if (en.squishTimer && en.squishTimer > 0) en.squishTimer -= dt;
            continue;
          }
          en.x += en.vx * dt;
          // Bounce off pipes or pits
          if (en.x < 180 || en.x > 2430) en.vx *= -1;
          for (const b of w.blocks) {
            if (b.kind === 'pipe' || b.kind === 'stone') {
              if (en.x + 34 > b.x && en.x < b.x + b.w && en.y + 34 > b.y) {
                en.vx *= -1;
                en.x += Math.sign(en.vx) * 6;
              }
            }
          }
          // Shell knocks out other enemies
          if (en.shell && Math.abs(en.vx) > 150) {
            for (const other of w.enemies) {
              if (other !== en && other.alive && Math.abs(other.x - en.x) < 30) {
                other.alive = false;
                w.score += 250;
                addParticles(other.x + 18, other.y + 18, '#FDE047', 12);
                addPop(other.x + 18, other.y - 8, '+250 SHELL!', '#34D399');
              }
            }
          }
          // Player collision
          const overlap =
            w.px + 30 > en.x && w.px + 4 < en.x + 34 && w.py + 52 > en.y && w.py + 6 < en.y + 34;
          if (overlap) {
            if (w.pvy > 40 && w.py + 28 < en.y + 18) {
              // Stomp!
              w.stompCombo += 1;
              const pts = 100 * Math.pow(2, Math.min(3, w.stompCombo - 1));
              w.score += pts;
              w.pvy = -440;
              w.shake = 5;
              sfx.stomp(soundRef.current);
              addPop(en.x + 17, en.y - 14, `+${pts}${w.stompCombo > 1 ? '!' : ''}`, '#FDE047');
              if (en.kind === 'koopa' && !en.shell) {
                en.shell = true;
                en.vx = w.facing * 260;
              } else {
                en.alive = false;
                en.squishTimer = 0.45;
              }
              addParticles(en.x + 17, en.y + 17, '#F59E0B', 14);
            } else if (w.invuln <= 0) {
              if (w.hasFire) {
                w.hasFire = false;
                w.invuln = 1.6;
                w.pvy = -320;
                w.shake = 8;
                sfx.hurt(soundRef.current);
                addPop(w.px + 17, w.py - 12, 'SHIELD LOST', '#FB7185');
              } else {
                w.lives -= 1;
                w.invuln = 1.6;
                w.shake = 10;
                sfx.hurt(soundRef.current);
                if (w.lives <= 0) {
                  setMode('lost');
                } else {
                  resetAll(true);
                }
              }
            }
          }
        }

        // Camera smooth follow
        const targetCam = Math.max(0, Math.min(WORLD_W - W, w.px - W * 0.34));
        w.camX += (targetCam - w.camX) * Math.min(1, dt * 8);

        hudTimer += dt;
        if (hudTimer > 0.08) {
          hudTimer = 0;
          setHud({
            score: w.score,
            coins: w.coins,
            lives: w.lives,
            fire: w.hasFire,
            time: Math.ceil(w.timeLeft),
          });
        }
      }

      // ======================== 2.5D RENDER ========================
      ctx.save();
      if (w.shake > 0) {
        ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
      }

      // Bright sunlit sky gradient
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0284C7');
      sky.addColorStop(0.65, '#38BDF8');
      sky.addColorStop(1, '#BAE6FD');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Sunbeams
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sunGrad = ctx.createRadialGradient(W * 0.82, 76, 12, W * 0.82, 76, 220);
      sunGrad.addColorStop(0, 'rgba(254,249,195,0.85)');
      sunGrad.addColorStop(1, 'rgba(254,249,195,0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // Parallax clouds
      for (let i = 0; i < 10; i++) {
        const cx = ((i * 290 - w.camX * 0.2 + w.anim * 12) % (W + 260) + (W + 260)) % (W + 260) - 130;
        const cy = 62 + (i % 3) * 48;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 10, 30, 0, Math.PI * 2);
        ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax hills
      for (let i = 0; i < 8; i++) {
        const hx = ((i * 340 - w.camX * 0.35) % (W + 400) + (W + 400)) % (W + 400) - 200;
        const hillG = ctx.createLinearGradient(hx, GROUND_Y - 170, hx, GROUND_Y);
        hillG.addColorStop(0, '#22C55E');
        hillG.addColorStop(1, '#15803D');
        ctx.fillStyle = hillG;
        ctx.beginPath();
        ctx.arc(hx + 120, GROUND_Y + 30, 145, Math.PI, 0);
        ctx.fill();
      }

      ctx.translate(-w.camX, 0);

      // Goal Flagpole & Castle
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(2830, GROUND_Y - 250, 10, 250);
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(2835, GROUND_Y - 256, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.moveTo(2830, GROUND_Y - 240);
      ctx.lineTo(2775, GROUND_Y - 216);
      ctx.lineTo(2830, GROUND_Y - 192);
      ctx.closePath();
      ctx.fill();

      // Brick Castle
      ctx.fillStyle = '#B45309';
      ctx.fillRect(2915, GROUND_Y - 160, 180, 160);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(2955, GROUND_Y - 220, 100, 65);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(2915 + i * 32, GROUND_Y - 174, 20, 16);
      }
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(3005, GROUND_Y - 26, 28, Math.PI, 0);
      ctx.fillRect(2977, GROUND_Y - 26, 56, 26);
      ctx.fill();

      // Extruded 2.5D Blocks
      for (const b of w.blocks) {
        if (b.x + b.w < w.camX - 80 || b.x > w.camX + W + 80) continue;
        const by = b.y - (b.bump ?? 0);
        if (b.kind === 'ground') {
          ctx.fillStyle = '#92400E';
          ctx.fillRect(b.x, by, b.w, b.h);
          ctx.fillStyle = '#16A34A';
          ctx.fillRect(b.x, by, b.w, 16);
          ctx.fillStyle = '#4ADE80';
          ctx.fillRect(b.x, by, b.w, 5);
        } else if (b.kind === 'pipe') {
          // 2.5D cylindrical emerald pipe
          const pg = ctx.createLinearGradient(b.x, by, b.x + b.w, by);
          pg.addColorStop(0, '#14532D');
          pg.addColorStop(0.32, '#4ADE80');
          pg.addColorStop(0.7, '#16A34A');
          pg.addColorStop(1, '#052E16');
          ctx.fillStyle = pg;
          ctx.fillRect(b.x + 5, by + 22, b.w - 10, b.h - 22);
          ctx.fillRect(b.x, by, b.w, 24);
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(b.x + 1, by + 1, b.w - 2, 22);
        } else if (b.kind === 'question') {
          const glow = !b.hit ? '#FACC15' : '#78716C';
          ctx.fillStyle = shadeColor(glow, 0.72);
          ctx.fillRect(b.x + 5, by - 5, b.w, b.h);
          ctx.fillStyle = glow;
          ctx.fillRect(b.x, by, b.w, b.h);
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(b.x, by, b.w, b.h);
          if (!b.hit) {
            ctx.fillStyle = '#78350F';
            ctx.font = 'bold 26px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText('?', b.x + b.w / 2, by + 32);
          }
        } else if (b.kind === 'brick') {
          ctx.fillStyle = '#7C2D12';
          ctx.fillRect(b.x + 5, by - 5, b.w, b.h);
          ctx.fillStyle = '#C2410C';
          ctx.fillRect(b.x, by, b.w, b.h);
          ctx.strokeStyle = '#431407';
          ctx.lineWidth = 2;
          ctx.strokeRect(b.x, by, b.w, b.h);
          ctx.beginPath();
          ctx.moveTo(b.x, by + 23);
          ctx.lineTo(b.x + b.w, by + 23);
          ctx.stroke();
        } else {
          ctx.fillStyle = '#475569';
          ctx.fillRect(b.x + 4, by - 4, b.w, b.h);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(b.x, by, b.w, b.h);
          ctx.strokeStyle = '#334155';
          ctx.strokeRect(b.x, by, b.w, b.h);
        }
      }

      // Coins
      for (const c of levelCoins) {
        if (c.collected) continue;
        const rx = 10 * Math.abs(Math.cos(w.anim * 4 + c.x * 0.04));
        ctx.save();
        ctx.fillStyle = '#FACC15';
        ctx.shadowColor = '#FDE047';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(c.x, c.y + Math.sin(w.anim * 4 + c.x) * 4, Math.max(3, rx), 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Enemies
      for (const en of w.enemies) {
        if (!en.alive && (!en.squishTimer || en.squishTimer <= 0)) continue;
        if (en.kind === 'goomba') {
          const sh = !en.alive ? 10 : 34;
          const sy = !en.alive ? en.y + 24 : en.y;
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.arc(en.x + 17, sy + sh * 0.45, 17, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#FDE68A';
          ctx.fillRect(en.x + 7, sy + sh * 0.45, 20, sh * 0.55);
          if (en.alive) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(en.x + 9, sy + 12, 6, 7);
            ctx.fillRect(en.x + 19, sy + 12, 6, 7);
            ctx.fillStyle = '#0F172A';
            ctx.fillRect(en.x + 11, sy + 14, 3, 5);
            ctx.fillRect(en.x + 21, sy + 14, 3, 5);
          }
        } else {
          ctx.fillStyle = en.shell ? '#15803D' : '#16A34A';
          ctx.beginPath();
          ctx.roundRect(en.x, en.y + (en.shell ? 12 : 4), 34, en.shell ? 22 : 30, 10);
          ctx.fill();
          if (!en.shell) {
            ctx.fillStyle = '#FDE047';
            ctx.beginPath();
            ctx.arc(en.vx > 0 ? en.x + 30 : en.x + 4, en.y + 4, 10, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Fireballs
      for (const fb of w.fireballs) {
        ctx.save();
        ctx.fillStyle = '#FB923C';
        ctx.shadowColor = '#F97316';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Articulated Hero (Red Cap / Fire White Outfit)
      if (w.invuln <= 0 || Math.floor(w.invuln * 16) % 2 === 0) {
        const leg = w.onGround && Math.abs(w.pvx) > 15 ? Math.sin(w.anim * 18) * 7 : 0;
        const suit = w.hasFire ? '#FFFFFF' : '#2563EB';
        const cap = w.hasFire ? '#F97316' : '#EF4444';
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(w.px + 17, w.py + 53, 16, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Boots
        ctx.fillStyle = '#451A03';
        ctx.fillRect(w.px + 5 + leg, w.py + 44, 11, 9);
        ctx.fillRect(w.px + 18 - leg, w.py + 44, 11, 9);
        // Overalls
        ctx.fillStyle = suit;
        ctx.beginPath();
        ctx.roundRect(w.px + 5, w.py + 21, 24, 24, 6);
        ctx.fill();
        // Head
        ctx.fillStyle = '#FDBA74';
        ctx.beginPath();
        ctx.arc(w.px + 17, w.py + 14, 13, 0, Math.PI * 2);
        ctx.fill();
        // Iconic Cap
        ctx.fillStyle = cap;
        ctx.beginPath();
        ctx.arc(w.px + 17, w.py + 10, 13, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(w.facing > 0 ? w.px + 14 : w.px - 2, w.py + 6, 22, 5);
        // Mustache & Eye
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(w.facing > 0 ? w.px + 21 : w.px + 9, w.py + 11, 4, 4);
        ctx.fillStyle = '#451A03';
        ctx.fillRect(w.facing > 0 ? w.px + 18 : w.px + 6, w.py + 18, 12, 3);
      }

      // Particles & Popups
      for (let i = w.particles.length - 1; i >= 0; i--) {
        const pt = w.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 500 * dt;
        pt.life -= dt;
        if (pt.life <= 0) {
          w.particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, pt.life * 1.8);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = w.popups.length - 1; i >= 0; i--) {
        const p = w.popups[i];
        p.y -= 48 * dt;
        p.life -= dt;
        if (p.life <= 0) {
          w.popups.splice(i, 1);
          continue;
        }
        ctx.font = 'bold 16px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(p.text, p.x + 1, p.y + 1);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
      }

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [resetAll]);

  return (
    <div className="bg-[#0F172A] border border-[#1E293B] rounded-2xl overflow-hidden shadow-2xl">
      <div className="px-4 py-2.5 bg-[#020617]/95 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white">
        <div className="flex items-center gap-4 font-code font-bold">
          <span className="text-amber-300">SCORE {hud.score}</span>
          <span className="text-yellow-300">● {hud.coins}</span>
          <span className="text-rose-400">{'♥'.repeat(Math.max(0, hud.lives))}</span>
          {hud.fire && (
            <span className="inline-flex items-center gap-1 text-orange-400">
              <Flame className="w-3.5 h-3.5" /> FIRE (F)
            </span>
          )}
          <span className="text-sky-300">TIME {hud.time}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => setMuted((m) => !m)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => {
              keysRef.current.clear();
              resetAll(false);
              setMode('playing');
              viewportRef.current?.focus();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة' : 'Restart'}</span>
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        tabIndex={0}
        onPointerDown={() => viewportRef.current?.focus()}
        className="relative aspect-[880/480] w-full bg-[#0284C7] outline-none"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {mode === 'title' && (
          <div className="absolute inset-0 bg-[#020617]/60 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F172A]/95 border border-amber-400/50 rounded-2xl p-6 text-center text-white space-y-4">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                {isAr ? 'مغامرة منصات كلاسيكية 2.5D' : 'FLAGSHIP 2.5D PLATFORMER'}
              </div>
              <h2 className="text-3xl font-black tracking-tight">
                {isAr ? 'سوبر كينغدوم 2.5D' : 'Super Kingdom 2.5D'}
              </h2>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'A/D أو الأسهم للحركة · Space/W للقفز · Shift للجري السريع · F لإطلاق النار بعد أخذ الزهرة!'
                  : 'A/D or Arrows Move · Space/W Jump · Shift Sprint · F Fireball after Fire Power!'}
              </p>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  resetAll(false);
                  setMode('playing');
                  viewportRef.current?.focus();
                }}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ المغامرة' : 'START STAGE 1-1'}</span>
              </button>
            </div>
          </div>
        )}

        {(mode === 'won' || mode === 'lost') && (
          <div className="absolute inset-0 bg-[#020617]/75 flex items-center justify-center p-6">
            <div className="max-w-sm w-full bg-[#0F172A] border border-white/15 rounded-2xl p-6 text-center text-white space-y-4">
              <Trophy className={`w-10 h-10 mx-auto ${mode === 'won' ? 'text-amber-300' : 'text-rose-400'}`} />
              <h3 className="text-2xl font-black">
                {mode === 'won'
                  ? isAr ? 'وصلت للقلعة!' : 'COURSE CLEAR!'
                  : isAr ? 'انتهت المحاولات' : 'GAME OVER'}
              </h3>
              <div className="font-code text-lg font-bold text-amber-300">{hud.score} PTS</div>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  resetAll(false);
                  setMode('playing');
                  viewportRef.current?.focus();
                }}
                className="px-6 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-bold cursor-pointer"
              >
                {isAr ? 'العب مجدداً' : 'Play Again'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch / Click Arcade Controls */}
      <div className="px-4 py-2.5 bg-[#020617] border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div className="flex items-center gap-2" dir="ltr">
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              triggerTouch('ArrowLeft', true);
            }}
            onPointerUp={() => triggerTouch('ArrowLeft', false)}
            onPointerLeave={() => triggerTouch('ArrowLeft', false)}
            onPointerCancel={() => triggerTouch('ArrowLeft', false)}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:bg-amber-400 active:text-slate-950 font-bold cursor-pointer select-none touch-none"
          >
            ◀
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              triggerTouch('ArrowRight', true);
            }}
            onPointerUp={() => triggerTouch('ArrowRight', false)}
            onPointerLeave={() => triggerTouch('ArrowRight', false)}
            onPointerCancel={() => triggerTouch('ArrowRight', false)}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 active:bg-amber-400 active:text-slate-950 font-bold cursor-pointer select-none touch-none"
          >
            ▶
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              triggerTouch('KeyF', true);
            }}
            onPointerUp={() => triggerTouch('KeyF', false)}
            onPointerLeave={() => triggerTouch('KeyF', false)}
            onPointerCancel={() => triggerTouch('KeyF', false)}
            className="px-3.5 py-1.5 rounded-lg bg-orange-600/80 hover:bg-orange-500 text-white font-bold cursor-pointer select-none touch-none"
          >
            {isAr ? 'نار (F)' : 'FIRE (F)'}
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onPointerDown={(e) => {
              e.preventDefault();
              triggerTouch('Space', true);
            }}
            onPointerUp={() => triggerTouch('Space', false)}
            onPointerLeave={() => triggerTouch('Space', false)}
            onPointerCancel={() => triggerTouch('Space', false)}
            className="px-5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black cursor-pointer select-none touch-none"
          >
            {isAr ? 'قفز (Space)' : 'JUMP'}
          </button>
        </div>
      </div>
    </div>
  );
}

function shadeColor(hex: string, f: number): string {
  const c = hex.replace('#', '');
  if (c.length !== 6) return hex;
  const r = Math.min(255, Math.round(parseInt(c.slice(0, 2), 16) * f));
  const g = Math.min(255, Math.round(parseInt(c.slice(2, 4), 16) * f));
  const b = Math.min(255, Math.round(parseInt(c.slice(4, 6), 16) * f));
  return `rgb(${r},${g},${b})`;
}
