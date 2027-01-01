import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../../types/forge';
import { sfx } from './legendAudio';
import {
  attachSafeKeyboard,
  preventButtonFocus,
  readDirectionalInput,
} from './legendInput';

interface CastlevaniaLegendGameProps {
  language: Language;
}

const W = 880;
const H = 480;
const FLOOR_Y = 412;

export function CastlevaniaLegendGame({ language }: CastlevaniaLegendGameProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const soundRef = useRef(true);

  const [phase, setPhase] = useState<'title' | 'playing' | 'won' | 'lost'>('title');
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState({ hp: 100, bossHp: 220, score: 0 });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  soundRef.current = !muted;

  const simRef = useRef({
    px: 140,
    py: FLOOR_Y - 54,
    vx: 0,
    vy: 0,
    facing: 1,
    jumpsLeft: 2,
    dashTimer: 0,
    whipTimer: 0,
    hp: 100,
    invuln: 0,
    score: 0,
    bossX: 700,
    bossY: 220,
    bossHp: 220,
    bossCd: 2.0,
    bossFlash: 0,
    orbs: [] as Array<{ x: number; y: number; vx: number; vy: number }>,
    bats: [] as Array<{ x: number; y: number; vx: number; alive: boolean }>,
    fx: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }>,
    time: 0,
    shake: 0,
  });

  const reset = useCallback(() => {
    const s = simRef.current;
    s.px = 140;
    s.py = FLOOR_Y - 54;
    s.vx = 0;
    s.vy = 0;
    s.facing = 1;
    s.jumpsLeft = 2;
    s.dashTimer = 0;
    s.whipTimer = 0;
    s.hp = 100;
    s.invuln = 0;
    s.score = 0;
    s.bossX = 700;
    s.bossY = 210;
    s.bossHp = 220;
    s.bossCd = 1.6;
    s.bossFlash = 0;
    s.orbs = [];
    s.bats = [
      { x: 460, y: 180, vx: -120, alive: true },
      { x: 640, y: 310, vx: 110, alive: true },
    ];
    s.fx = [];
    s.shake = 0;
    setHud({ hp: 100, bossHp: 220, score: 0 });
    setPhase('playing');
  }, []);

  const burst = (x: number, y: number, color: string, n = 14) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      simRef.current.fx.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.4, color });
    }
  };

  const act = useCallback((kind: 'jump' | 'dash' | 'whip') => {
    if (phaseRef.current !== 'playing') return;
    const s = simRef.current;
    if (kind === 'jump' && s.jumpsLeft > 0) {
      s.vy = -560;
      s.jumpsLeft -= 1;
      sfx.jump(soundRef.current);
      burst(s.px + 14, s.py + 50, '#E2E8F0', 6);
    } else if (kind === 'dash' && s.dashTimer <= 0) {
      s.dashTimer = 0.22;
      s.invuln = Math.max(s.invuln, 0.28);
      s.vx = s.facing * 600;
      sfx.dash(soundRef.current);
    } else if (kind === 'whip' && s.whipTimer <= 0) {
      s.whipTimer = 0.2;
      sfx.sword(soundRef.current);
      const wx = s.px + s.facing * 85;
      const wy = s.py + 22;
      if (Math.hypot(wx - s.bossX, wy - s.bossY) < 92) {
        s.bossHp = Math.max(0, s.bossHp - 18);
        s.bossFlash = 0.16;
        s.score += 120;
        s.shake = 7;
        burst(s.bossX, s.bossY, '#FB7185', 16);
        sfx.heavyHit(soundRef.current);
        if (s.bossHp <= 0) {
          sfx.fanfare(soundRef.current);
          setPhase('won');
        }
      }
      for (const b of s.bats) {
        if (b.alive && Math.hypot(wx - b.x, wy - b.y) < 76) {
          b.alive = false;
          s.score += 150;
          burst(b.x, b.y, '#A855F7', 12);
          sfx.stomp(soundRef.current);
        }
      }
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
          reset();
          viewportRef.current?.focus();
        }
        return;
      }
      if (!isRepeat) {
        if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') act('jump');
        if (code === 'KeyJ') act('whip');
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') act('dash');
      }
    });
  }, [act, reset]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const plats = [
      { x: 160, y: 315, w: 160, h: 20 },
      { x: 560, y: 315, w: 160, h: 20 },
      { x: 360, y: 235, w: 160, h: 20 },
    ];

    let raf = 0;
    let last = performance.now();
    let hudT = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      s.time += dt;
      if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);

      if (phaseRef.current === 'playing') {
        if (s.whipTimer > 0) s.whipTimer -= dt;
        if (s.invuln > 0) s.invuln -= dt;
        if (s.bossFlash > 0) s.bossFlash -= dt;

        if (s.dashTimer > 0) {
          s.dashTimer -= dt;
        } else {
          const { dx: dir } = readDirectionalInput(keysRef.current);
          if (dir) s.facing = dir;
          s.vx = dir * 270;
        }

        s.vy += 1400 * dt;
        s.px = Math.max(24, Math.min(W - 52, s.px + s.vx * dt));
        s.py += s.vy * dt;

        // Ground & platforms
        if (s.py + 54 >= FLOOR_Y) {
          s.py = FLOOR_Y - 54;
          s.vy = 0;
          s.jumpsLeft = 2;
        }
        for (const p of plats) {
          if (s.vy >= 0 && s.px + 22 > p.x && s.px < p.x + p.w && s.py + 54 >= p.y && s.py + 54 <= p.y + 22) {
            s.py = p.y - 54;
            s.vy = 0;
            s.jumpsLeft = 2;
          }
        }

        // Boss AI: teleport & cast crimson orbs
        s.bossCd -= dt;
        s.bossY += Math.sin(s.time * 3) * 45 * dt;
        if (s.bossCd <= 0) {
          s.bossCd = 2.0;
          s.bossX = 160 + Math.random() * 580;
          s.bossY = 140 + Math.random() * 140;
          burst(s.bossX, s.bossY, '#DC2626', 18);
          for (let i = -1; i <= 1; i++) {
            const ang = Math.atan2(s.py + 22 - s.bossY, s.px + 14 - s.bossX) + i * 0.28;
            s.orbs.push({ x: s.bossX, y: s.bossY, vx: Math.cos(ang) * 280, vy: Math.sin(ang) * 280 });
          }
          sfx.fireball(soundRef.current);
        }

        for (let i = s.orbs.length - 1; i >= 0; i--) {
          const o = s.orbs[i];
          o.x += o.vx * dt;
          o.y += o.vy * dt;
          if (s.invuln <= 0 && Math.hypot(o.x - (s.px + 14), o.y - (s.py + 26)) < 22) {
            s.hp = Math.max(0, s.hp - 14);
            s.invuln = 0.8;
            s.shake = 8;
            sfx.hurt(soundRef.current);
            s.orbs.splice(i, 1);
            if (s.hp <= 0) setPhase('lost');
            continue;
          }
          if (o.x < -30 || o.x > W + 30 || o.y < -30 || o.y > H + 30) s.orbs.splice(i, 1);
        }

        for (const b of s.bats) {
          if (!b.alive) continue;
          b.x += b.vx * dt;
          if (b.x < 50 || b.x > W - 50) b.vx *= -1;
          if (s.invuln <= 0 && Math.hypot(b.x - (s.px + 14), b.y - (s.py + 26)) < 26) {
            s.hp = Math.max(0, s.hp - 10);
            s.invuln = 0.8;
            sfx.hurt(soundRef.current);
            if (s.hp <= 0) setPhase('lost');
          }
        }

        hudT += dt;
        if (hudT > 0.08) {
          hudT = 0;
          setHud({ hp: s.hp, bossHp: s.bossHp, score: s.score });
        }
      }

      // Render Gothic Cathedral
      ctx.save();
      if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0F0A1F');
      bg.addColorStop(0.65, '#3B0764');
      bg.addColorStop(1, '#1E1B4B');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Giant stained glass rose window
      ctx.save();
      ctx.strokeStyle = 'rgba(251,113,133,0.35)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(W / 2, 160, 110, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Floor & platforms
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, FLOOR_Y, W, 6);
      for (const p of plats) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(p.x + 5, p.y - 5, p.w, p.h);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(p.x, p.y, p.w, p.h);
      }

      // Vampire Lord Boss
      ctx.save();
      ctx.fillStyle = s.bossFlash > 0 ? '#FFFFFF' : '#881337';
      ctx.shadowColor = '#E11D48';
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(s.bossX, s.bossY - 46);
      ctx.lineTo(s.bossX + 42, s.bossY + 38);
      ctx.lineTo(s.bossX - 42, s.bossY + 38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(s.bossX - 10, s.bossY - 12, 5, 5);
      ctx.fillRect(s.bossX + 5, s.bossY - 12, 5, 5);
      ctx.restore();

      // Orbs
      for (const o of s.orbs) {
        ctx.save();
        ctx.fillStyle = '#FB7185';
        ctx.shadowColor = '#E11D48';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(o.x, o.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Bats
      for (const b of s.bats) {
        if (!b.alive) continue;
        ctx.fillStyle = '#9333EA';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Hero Hunter
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.roundRect(s.px, s.py + 12, 28, 42, 6);
      ctx.fill();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(s.px + 14, s.py + 6, 11, 0, Math.PI * 2);
      ctx.fill();
      // Glowing Whip/Blade Arc
      if (s.whipTimer > 0) {
        ctx.save();
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 6;
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.moveTo(s.px + 14, s.py + 26);
        ctx.lineTo(s.px + s.facing * 125, s.py + 22);
        ctx.stroke();
        ctx.restore();
      }

      // FX
      for (let i = s.fx.length - 1; i >= 0; i--) {
        const f = s.fx[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.life -= dt;
        if (f.life <= 0) {
          s.fx.splice(i, 1);
          continue;
        }
        ctx.fillStyle = f.color;
        ctx.globalAlpha = Math.max(0, f.life * 2.2);
        ctx.beginPath();
        ctx.arc(f.x, f.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Boss HP bar
      ctx.fillStyle = 'rgba(2,6,23,0.8)';
      ctx.fillRect(W / 2 - 190, 16, 380, 16);
      ctx.fillStyle = '#E11D48';
      ctx.fillRect(W / 2 - 187, 19, (s.bossHp / 220) * 374, 10);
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
          <span className="text-sky-300">HP {hud.hp}/100</span>
          <span className="text-rose-400">BOSS {hud.bossHp}/220</span>
          <span className="text-amber-300">SCORE {hud.score}</span>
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
              reset();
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
        className="relative aspect-[880/480] w-full bg-[#0F0A1F] outline-none"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#020617]/70 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F172A]/95 border border-rose-500/60 rounded-2xl p-6 text-center text-white space-y-4">
              <h2 className="text-3xl font-black">{isAr ? 'القلعة القرمزية: هولو بليد' : 'Crimson Keep 2.5D'}</h2>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'A/D حركة · Space/W قفز مزدوج · Shift اندفاع هوائي · J سوط/نصل الضوء ضد سيد مصاصي الدماء!'
                  : 'A/D Move · Space/W Double Jump · Shift Air Dash · J Light Whip vs the Vampire Lord!'}
              </p>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  reset();
                  viewportRef.current?.focus();
                }}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ القتال' : 'CHALLENGE BOSS'}</span>
              </button>
            </div>
          </div>
        )}
        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#020617]/75 flex items-center justify-center p-6">
            <div className="max-w-sm w-full bg-[#0F172A] border border-white/15 rounded-2xl p-6 text-center text-white space-y-4">
              <h3 className="text-2xl font-black text-amber-300">
                {phase === 'won' ? (isAr ? 'سقط سيد القلعة!' : 'BOSS VANQUISHED!') : isAr ? 'انتهت المحاولة' : 'DEFEATED'}
              </h3>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  reset();
                  viewportRef.current?.focus();
                }}
                className="px-6 py-2.5 rounded-xl bg-rose-500 text-white font-black cursor-pointer"
              >
                {isAr ? 'إعادة النزال' : 'Play Again'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#020617] border-t border-white/10 flex flex-wrap items-center justify-center gap-2 text-xs">
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => act('jump')} className="px-4 py-1.5 rounded-lg bg-white/10 text-white font-bold cursor-pointer">
          {isAr ? 'قفز مزدوج (Space)' : 'DOUBLE JUMP'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => act('dash')} className="px-4 py-1.5 rounded-lg bg-purple-600 text-white font-bold cursor-pointer">
          {isAr ? 'اندفاع (Shift)' : 'DASH'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => act('whip')} className="inline-flex items-center gap-1 px-4 py-1.5 rounded-lg bg-sky-400 text-slate-950 font-black cursor-pointer">
          <Sparkles className="w-3.5 h-3.5" /> {isAr ? 'ضربة النصل (J)' : 'WHIP / BLADE (J)'}
        </button>
      </div>
    </div>
  );
}
