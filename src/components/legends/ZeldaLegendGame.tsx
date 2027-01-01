import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyRound, Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../../types/forge';
import { sfx } from './legendAudio';
import {
  attachSafeKeyboard,
  preventButtonFocus,
  readDirectionalInput,
} from './legendInput';

interface ZeldaLegendGameProps {
  language: Language;
}

interface Obstacle {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'tree' | 'ruin' | 'water' | 'pot' | 'gate';
  broken?: boolean;
}

interface Enemy {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  kind: 'slime' | 'knight' | 'guardian';
  stunTimer: number;
  hitFlash: number;
  vx: number;
  vy: number;
}

interface Pickup {
  x: number;
  y: number;
  kind: 'rupee' | 'heart' | 'key';
  active: boolean;
}

const W = 880;
const H = 480;

function makeWorld() {
  const obstacles: Obstacle[] = [
    // River across middle with stone bridge
    { x: 0, y: 215, w: 340, h: 48, kind: 'water' },
    { x: 470, y: 215, w: 410, h: 48, kind: 'water' },
    // Extruded ruins & sacred temple walls
    { x: 80, y: 80, w: 72, h: 52, kind: 'ruin' },
    { x: 670, y: 78, w: 80, h: 52, kind: 'ruin' },
    { x: 355, y: 36, w: 110, h: 36, kind: 'gate' }, // locked until 3 keys
    // Lush trees
    { x: 24, y: 290, w: 54, h: 54, kind: 'tree' },
    { x: 780, y: 310, w: 54, h: 54, kind: 'tree' },
    { x: 220, y: 340, w: 54, h: 54, kind: 'tree' },
    { x: 620, y: 340, w: 54, h: 54, kind: 'tree' },
    // Breakable ceramic pots dropping hearts & rupees
    { x: 160, y: 330, w: 30, h: 30, kind: 'pot' },
    { x: 194, y: 330, w: 30, h: 30, kind: 'pot' },
    { x: 540, y: 320, w: 30, h: 30, kind: 'pot' },
    { x: 575, y: 320, w: 30, h: 30, kind: 'pot' },
    { x: 250, y: 120, w: 30, h: 30, kind: 'pot' },
  ];

  const enemies: Enemy[] = [
    { id: 1, x: 520, y: 390, hp: 3, maxHp: 3, kind: 'slime', stunTimer: 0, hitFlash: 0, vx: 55, vy: 0 },
    { id: 2, x: 260, y: 150, hp: 4, maxHp: 4, kind: 'knight', stunTimer: 0, hitFlash: 0, vx: 70, vy: 0 },
    { id: 3, x: 710, y: 165, hp: 4, maxHp: 4, kind: 'knight', stunTimer: 0, hitFlash: 0, vx: -65, vy: 0 },
  ];

  const pickups: Pickup[] = [
    { x: 120, y: 165, kind: 'key', active: true },
    { x: 785, y: 145, kind: 'key', active: true },
    { x: 700, y: 400, kind: 'key', active: true },
    { x: 380, y: 360, kind: 'rupee', active: true },
    { x: 430, y: 360, kind: 'rupee', active: true },
  ];

  return { obstacles, enemies, pickups };
}

export function ZeldaLegendGame({ language }: ZeldaLegendGameProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const soundRef = useRef(true);

  const [phase, setPhase] = useState<'title' | 'playing' | 'won' | 'lost'>('title');
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState({ hearts: 5, rupees: 0, keys: 0, gateOpen: false });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  soundRef.current = !muted;

  const simRef = useRef({
    px: 405,
    py: 410,
    dx: 0,
    dy: -1,
    hearts: 5,
    rupees: 0,
    keys: 0,
    invuln: 0,
    spinTimer: 0,
    boomActive: false,
    boomX: 0,
    boomY: 0,
    boomVx: 0,
    boomVy: 0,
    boomRet: false,
    gateOpen: false,
    time: 0,
    shake: 0,
    ...makeWorld(),
    sparks: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
  });

  const resetWorld = useCallback(() => {
    const s = simRef.current;
    const w = makeWorld();
    s.px = 405;
    s.py = 410;
    s.dx = 0;
    s.dy = -1;
    s.hearts = 5;
    s.rupees = 0;
    s.keys = 0;
    s.invuln = 0;
    s.spinTimer = 0;
    s.boomActive = false;
    s.gateOpen = false;
    s.shake = 0;
    s.obstacles = w.obstacles;
    s.enemies = w.enemies;
    s.pickups = w.pickups;
    s.sparks = [];
    setHud({ hearts: 5, rupees: 0, keys: 0, gateOpen: false });
    setPhase('playing');
  }, []);

  const addSparks = (x: number, y: number, color: string, count = 12) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 140;
      simRef.current.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.35 + Math.random() * 0.2, color });
    }
  };

  const doAction = useCallback((act: 'spin' | 'boom') => {
    if (phaseRef.current !== 'playing') return;
    const s = simRef.current;
    if (act === 'spin' && s.spinTimer <= 0.05) {
      s.spinTimer = 0.26;
      sfx.sword(soundRef.current);
      // Break pots
      for (const o of s.obstacles) {
        if (o.kind === 'pot' && !o.broken && Math.hypot(o.x + 15 - s.px, o.y + 15 - s.py) < 62) {
          o.broken = true;
          addSparks(o.x + 15, o.y + 15, '#D97706', 12);
          s.pickups.push({ x: o.x + 15, y: o.y + 15, kind: Math.random() > 0.45 ? 'rupee' : 'heart', active: true });
          sfx.stomp(soundRef.current);
        }
      }
      // Hit enemies
      for (const e of s.enemies) {
        if (Math.hypot(e.x - s.px, e.y - s.py) < 74) {
          e.hp -= 1;
          e.hitFlash = 0.2;
          s.shake = 5;
          addSparks(e.x, e.y, '#38BDF8', 12);
          sfx.heavyHit(soundRef.current);
        }
      }
    } else if (act === 'boom' && !s.boomActive) {
      s.boomActive = true;
      s.boomRet = false;
      s.boomX = s.px;
      s.boomY = s.py;
      const len = Math.hypot(s.dx, s.dy) || 1;
      s.boomVx = (s.dx / len) * 440;
      s.boomVy = (s.dy / len) * 440;
      sfx.dash(soundRef.current);
    }
  }, []);

  useEffect(() => {
    if (phase !== 'playing') {
      keysRef.current.clear();
    }
  }, [phase]);

  useEffect(() => {
    return attachSafeKeyboard(keysRef.current, (code, isRepeat) => {
      if (phaseRef.current !== 'playing') {
        if ((code === 'Enter' || code === 'Space') && !isRepeat) {
          keysRef.current.clear();
          resetWorld();
          viewportRef.current?.focus();
        }
        return;
      }
      if (!isRepeat) {
        if (code === 'Space' || code === 'KeyJ') doAction('spin');
        if (code === 'KeyK' || code === 'KeyL') doAction('boom');
      }
    });
  }, [doAction, resetWorld]);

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

    const hitsSolid = (nx: number, ny: number) => {
      for (const o of simRef.current.obstacles) {
        if (o.kind === 'pot' && o.broken) continue;
        if (o.kind === 'gate' && simRef.current.gateOpen) continue;
        if (nx + 14 > o.x && nx - 14 < o.x + o.w && ny + 14 > o.y && ny - 10 < o.y + o.h) return true;
      }
      return false;
    };

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      s.time += dt;
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 26);

      if (phaseRef.current === 'playing') {
        if (s.spinTimer > 0) s.spinTimer -= dt;
        if (s.invuln > 0) s.invuln -= dt;

        const { dx: mx, dz: my } = readDirectionalInput(keysRef.current);
        if (mx || my) {
          s.dx = mx;
          s.dy = my;
          const l = Math.hypot(mx, my);
          const nx = Math.max(24, Math.min(W - 24, s.px + (mx / l) * 210 * dt));
          const ny = Math.max(24, Math.min(H - 24, s.py + (my / l) * 210 * dt));
          if (!hitsSolid(nx, s.py)) s.px = nx;
          if (!hitsSolid(s.px, ny)) s.py = ny;
        }

        // Boomerang arc & return
        if (s.boomActive) {
          if (!s.boomRet) {
            s.boomX += s.boomVx * dt;
            s.boomY += s.boomVy * dt;
            if (Math.hypot(s.boomX - s.px, s.boomY - s.py) > 210) s.boomRet = true;
          } else {
            const ang = Math.atan2(s.py - s.boomY, s.px - s.boomX);
            s.boomX += Math.cos(ang) * 460 * dt;
            s.boomY += Math.sin(ang) * 460 * dt;
            if (Math.hypot(s.boomX - s.px, s.boomY - s.py) < 22) s.boomActive = false;
          }
          for (const e of s.enemies) {
            if (Math.hypot(e.x - s.boomX, e.y - s.boomY) < 28) {
              e.stunTimer = 2.0;
              e.hitFlash = 0.2;
              addSparks(e.x, e.y, '#FACC15', 8);
            }
          }
          for (const p of s.pickups) {
            if (p.active && Math.hypot(p.x - s.boomX, p.y - s.boomY) < 28) {
              p.x = s.px;
              p.y = s.py;
            }
          }
        }

        // Pickups
        for (const p of s.pickups) {
          if (!p.active) continue;
          if (Math.hypot(p.x - s.px, p.y - s.py) < 28) {
            p.active = false;
            if (p.kind === 'rupee') {
              s.rupees += 20;
              sfx.coin(soundRef.current);
            } else if (p.kind === 'heart') {
              s.hearts = Math.min(6, s.hearts + 1);
              sfx.powerup(soundRef.current);
            } else {
              s.keys += 1;
              sfx.powerup(soundRef.current);
              addSparks(p.x, p.y, '#FACC15', 22);
              if (s.keys >= 3 && !s.gateOpen) {
                s.gateOpen = true;
                sfx.fanfare(soundRef.current);
              }
            }
            setHud({ hearts: s.hearts, rupees: s.rupees, keys: s.keys, gateOpen: s.gateOpen });
          }
        }

        // Reach Sacred Triforce Altar!
        if (s.gateOpen && s.py < 68 && Math.abs(s.px - 410) < 60) {
          sfx.fanfare(soundRef.current);
          setPhase('won');
        }

        // Enemies
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const e = s.enemies[i];
          if (e.hp <= 0) {
            addSparks(e.x, e.y, '#34D399', 18);
            s.pickups.push({ x: e.x, y: e.y, kind: 'rupee', active: true });
            s.enemies.splice(i, 1);
            continue;
          }
          if (e.hitFlash > 0) e.hitFlash -= dt;
          if (e.stunTimer > 0) {
            e.stunTimer -= dt;
          } else {
            e.x += e.vx * dt;
            if (e.x < 90 || e.x > W - 90) e.vx *= -1;
          }
          if (s.invuln <= 0 && Math.hypot(e.x - s.px, e.y - s.py) < 28) {
            s.hearts -= 1;
            s.invuln = 1.1;
            s.shake = 8;
            sfx.hurt(soundRef.current);
            setHud({ hearts: s.hearts, rupees: s.rupees, keys: s.keys, gateOpen: s.gateOpen });
            if (s.hearts <= 0) setPhase('lost');
          }
        }
      }

      // ======================== 2.5D RENDER ========================
      ctx.save();
      if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

      // Emerald sunlit meadow
      const mg = ctx.createLinearGradient(0, 0, 0, H);
      mg.addColorStop(0, '#16A34A');
      mg.addColorStop(1, '#15803D');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, W, H);

      // Subtle grass texture tufts
      ctx.fillStyle = 'rgba(74,222,128,0.22)';
      for (let i = 0; i < 42; i++) {
        ctx.fillRect((i * 197) % W, (i * 113) % H, 10, 5);
      }

      // Wooden bridge over river
      ctx.fillStyle = '#92400E';
      ctx.fillRect(340, 208, 130, 62);
      ctx.strokeStyle = '#451A03';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.moveTo(340 + i * 20, 208);
        ctx.lineTo(340 + i * 20, 270);
        ctx.stroke();
      }

      // Golden Triforce Shrine behind gate
      ctx.save();
      ctx.fillStyle = '#FACC15';
      ctx.shadowColor = '#FDE047';
      ctx.shadowBlur = 28;
      ctx.beginPath();
      ctx.moveTo(410, 8);
      ctx.lineTo(432, 34);
      ctx.lineTo(388, 34);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Obstacles (extruded 2.5D look)
      for (const o of s.obstacles) {
        if (o.kind === 'pot' && o.broken) continue;
        if (o.kind === 'gate' && s.gateOpen) continue;
        if (o.kind === 'water') {
          const wg = ctx.createLinearGradient(o.x, o.y, o.x, o.y + o.h);
          wg.addColorStop(0, '#0284C7');
          wg.addColorStop(1, '#0EA5E9');
          ctx.fillStyle = wg;
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = 'rgba(255,255,255,0.28)';
          ctx.fillRect(o.x + ((s.time * 40) % 120), o.y + 12, 48, 4);
        } else if (o.kind === 'ruin') {
          ctx.fillStyle = '#475569';
          ctx.fillRect(o.x, o.y + 12, o.w, o.h - 12);
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(o.x, o.y, o.w, o.h - 16);
        } else if (o.kind === 'gate') {
          ctx.fillStyle = '#78350F';
          ctx.fillRect(o.x, o.y, o.w, o.h);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(o.x + 42, o.y + 10, 26, 18);
        } else if (o.kind === 'tree') {
          ctx.fillStyle = 'rgba(0,0,0,0.28)';
          ctx.beginPath();
          ctx.ellipse(o.x + 27, o.y + 52, 26, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#14532D';
          ctx.beginPath();
          ctx.arc(o.x + 27, o.y + 24, 28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#22C55E';
          ctx.beginPath();
          ctx.arc(o.x + 22, o.y + 16, 18, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.kind === 'pot') {
          ctx.fillStyle = '#B45309';
          ctx.beginPath();
          ctx.arc(o.x + 15, o.y + 16, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.ellipse(o.x + 15, o.y + 7, 9, 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pickups
      for (const p of s.pickups) {
        if (!p.active) continue;
        const bob = Math.sin(s.time * 5 + p.x) * 3;
        ctx.save();
        if (p.kind === 'key') {
          ctx.fillStyle = '#FACC15';
          ctx.shadowColor = '#FDE047';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 6 + bob, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(p.x - 3, p.y + bob, 6, 12);
        } else if (p.kind === 'rupee') {
          ctx.fillStyle = '#22D3EE';
          ctx.shadowColor = '#38BDF8';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 11 + bob);
          ctx.lineTo(p.x + 8, p.y + bob);
          ctx.lineTo(p.x, p.y + 11 + bob);
          ctx.lineTo(p.x - 8, p.y + bob);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = '#FB7185';
          ctx.beginPath();
          ctx.arc(p.x, p.y + bob, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Enemies
      for (const e of s.enemies) {
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.beginPath();
        ctx.ellipse(e.x, e.y + 14, 16, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = e.hitFlash > 0 ? '#FFFFFF' : e.stunTimer > 0 ? '#FACC15' : e.kind === 'knight' ? '#6D28D9' : '#06B6D4';
        ctx.beginPath();
        ctx.roundRect(e.x - 16, e.y - 22, 32, 34, 9);
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(e.x - 8, e.y - 12, 5, 5);
        ctx.fillRect(e.x + 3, e.y - 12, 5, 5);
      }

      // Boomerang
      if (s.boomActive) {
        ctx.save();
        ctx.translate(s.boomX, s.boomY);
        ctx.rotate(s.time * 18);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      }

      // Emerald Hero
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(s.px, s.py + 14, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.roundRect(s.px - 13, s.py - 18, 26, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.arc(s.px, s.py - 22, 11, 0, Math.PI * 2);
      ctx.fill();
      // Classic pointed emerald cap
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.moveTo(s.px - 12, s.py - 24);
      ctx.lineTo(s.px + 12, s.py - 24);
      ctx.lineTo(s.px - 8, s.py - 40);
      ctx.closePath();
      ctx.fill();

      // Master Sword Spin Attack Ring!
      if (s.spinTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 7;
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(s.px, s.py - 6, 56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Sparks
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) {
          s.sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life * 2);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="bg-[#0F172A] border border-[#1E293B] rounded-2xl overflow-hidden shadow-2xl">
      <div className="px-4 py-2.5 bg-[#020617] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white">
        <div className="flex items-center gap-4 font-code font-bold">
          <span className="text-rose-400">{'♥'.repeat(Math.max(0, hud.hearts))}</span>
          <span className="text-cyan-300">◆ {hud.rupees}</span>
          <span className="inline-flex items-center gap-1 text-amber-300">
            <KeyRound className="w-3.5 h-3.5" /> {hud.keys}/3
          </span>
          {hud.gateOpen && <span className="text-emerald-300">{isAr ? 'البوابة مفتوحة! اصعد للمعبد!' : 'GATE OPEN! REACH THE SHRINE!'}</span>}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onMouseDown={preventButtonFocus} onClick={() => setMuted((m) => !m)} className="p-1.5 rounded-lg bg-white/10 cursor-pointer">
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => {
              keysRef.current.clear();
              resetWorld();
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
        className="relative aspect-[880/480] w-full bg-[#15803D] outline-none"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#020617]/65 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F172A]/95 border border-emerald-400/60 rounded-2xl p-6 text-center text-white space-y-4">
              <div className="text-xs font-bold uppercase tracking-widest text-emerald-300">
                {isAr ? 'عالم مغامرات مفتوح 2.5D' : 'FLAGSHIP 2.5D OPEN ADVENTURE'}
              </div>
              <h2 className="text-3xl font-black">{isAr ? 'أصداء هايرول: عالم زيلدا' : 'Echoes of Hyrule 2.5D'}</h2>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'اجمع 3 مفاتيح ذهبية لفتح بوابة المعبد المقدس! WASD حركة · Space/J ضربة السيف الدوارة · K/L البوميرانغ'
                  : 'Collect 3 Golden Keys to unlock the Triforce Shrine! WASD Move · Space/J Spin Sword · K/L Boomerang'}
              </p>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  resetWorld();
                  viewportRef.current?.focus();
                }}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-black cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ المغامرة' : 'EXPLORE WORLD'}</span>
              </button>
            </div>
          </div>
        )}

        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#020617]/75 flex items-center justify-center p-6">
            <div className="max-w-sm w-full bg-[#0F172A] border border-white/15 rounded-2xl p-6 text-center text-white space-y-4">
              <h3 className="text-2xl font-black text-amber-300">
                {phase === 'won' ? (isAr ? 'اكتملت الأسطورة!' : 'TRIFORCE CLAIMED!') : isAr ? 'انتهت المغامرة' : 'FALLEN HERO'}
              </h3>
              <div className="font-code text-cyan-300">◆ {hud.rupees} RUPEES</div>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  resetWorld();
                  viewportRef.current?.focus();
                }}
                className="px-6 py-2.5 rounded-xl bg-emerald-400 text-slate-950 font-black cursor-pointer"
              >
                {isAr ? 'العب مجدداً' : 'Play Again'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#020617] border-t border-white/10 flex flex-wrap items-center justify-center gap-2 text-xs">
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => doAction('spin')} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-black cursor-pointer">
          <Sparkles className="w-3.5 h-3.5" /> {isAr ? 'ضربة دوارة (Space/J)' : 'SPIN SLASH (J)'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => doAction('boom')} className="px-4 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black cursor-pointer">
          {isAr ? 'بوميرانغ (K)' : 'BOOMERANG (K)'}
        </button>
      </div>
    </div>
  );
}
