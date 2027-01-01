import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Swords, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../../types/forge';
import { sfx } from './legendAudio';
import {
  attachSafeKeyboard,
  preventButtonFocus,
  readDirectionalInput,
} from './legendInput';

interface FighterLegendGameProps {
  language: Language;
}

type ArenaStyle = 'dojo' | 'pit';

interface Fighter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  hp: number;
  displayHp: number;
  meter: number;
  state: 'idle' | 'punch' | 'kick' | 'upper' | 'special' | 'hurt' | 'frozen' | 'block';
  stateTimer: number;
  hitDone: boolean;
  combo: number;
  comboTimer: number;
  color: string;
  accent: string;
  name: string;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  owner: 'p1' | 'p2';
  kind: 'fireball' | 'ice' | 'spear' | 'super';
  color: string;
  active: boolean;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

const W = 880;
const H = 480;
const FLOOR_Y = 398;

export function FighterLegendGame({ language }: FighterLegendGameProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const soundRef = useRef(true);

  const [arena, setArena] = useState<ArenaStyle>('dojo');
  const [phase, setPhase] = useState<'title' | 'fighting' | 'ko' | 'victory' | 'defeat'>('title');
  const [muted, setMuted] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [wins, setWins] = useState({ p1: 0, p2: 0 });
  const phaseRef = useRef(phase);
  const arenaRef = useRef(arena);
  phaseRef.current = phase;
  arenaRef.current = arena;
  soundRef.current = !muted;

  const makeFighter = (isP1: boolean, st: ArenaStyle): Fighter => ({
    x: isP1 ? 230 : 650,
    y: FLOOR_Y,
    vx: 0,
    vy: 0,
    facing: isP1 ? 1 : -1,
    hp: 100,
    displayHp: 100,
    meter: isP1 ? 35 : 20,
    state: 'idle',
    stateTimer: 0,
    hitDone: false,
    combo: 0,
    comboTimer: 0,
    color: st === 'dojo' ? (isP1 ? '#F8FAFC' : '#DC2626') : isP1 ? '#FACC15' : '#0EA5E9',
    accent: st === 'dojo' ? (isP1 ? '#EF4444' : '#FACC15') : isP1 ? '#F97316' : '#38BDF8',
    name: st === 'dojo' ? (isP1 ? 'RYU' : 'KEN') : isP1 ? 'SCORPION' : 'SUB-ZERO',
  });

  const simRef = useRef({
    p1: makeFighter(true, 'dojo'),
    p2: makeFighter(false, 'dojo'),
    projectiles: [] as Projectile[],
    sparks: [] as Spark[],
    timer: 99,
    hitstop: 0,
    shake: 0,
    aiCd: 0.4,
    time: 0,
    koCd: 0,
  });

  const flashBanner = useCallback((txt: string, dur = 1100) => {
    setBanner(txt);
    window.setTimeout(() => setBanner((cur) => (cur === txt ? null : cur)), dur);
  }, []);

  const resetRound = useCallback(
    (st: ArenaStyle = arenaRef.current, resetMatch = false) => {
      const s = simRef.current;
      s.p1 = makeFighter(true, st);
      s.p2 = makeFighter(false, st);
      s.projectiles = [];
      s.sparks = [];
      s.timer = 99;
      s.hitstop = 0;
      s.shake = 0;
      s.koCd = 0;
      if (resetMatch) setWins({ p1: 0, p2: 0 });
      setPhase('fighting');
      flashBanner(st === 'dojo' ? 'ROUND — FIGHT!' : 'KOMBAT — FIGHT!', 900);
    },
    [flashBanner]
  );

  const performAction = useCallback(
    (action: 'punch' | 'kick' | 'upper' | 'special' | 'super') => {
      if (phaseRef.current !== 'fighting') return;
      const s = simRef.current;
      const p1 = s.p1;
      if (p1.state !== 'idle' && p1.state !== 'block') return;
      p1.hitDone = false;
      if (action === 'punch') {
        p1.state = 'punch';
        p1.stateTimer = 0.22;
        sfx.punch(soundRef.current);
      } else if (action === 'kick') {
        p1.state = 'kick';
        p1.stateTimer = 0.3;
        p1.vx = p1.facing * 200;
        sfx.punch(soundRef.current);
      } else if (action === 'upper') {
        p1.state = 'upper';
        p1.stateTimer = 0.42;
        p1.vy = -520;
        p1.vx = p1.facing * 160;
        sfx.heavyHit(soundRef.current);
        flashBanner(arenaRef.current === 'dojo' ? 'SHORYUKEN!' : 'UPPERCUT!', 700);
      } else if (action === 'special') {
        p1.state = 'special';
        p1.stateTimer = 0.36;
        if (arenaRef.current === 'dojo') {
          s.projectiles.push({
            x: p1.x + p1.facing * 42,
            y: p1.y - 68,
            vx: p1.facing * 560,
            owner: 'p1',
            kind: 'fireball',
            color: '#38BDF8',
            active: true,
          });
          sfx.fireball(soundRef.current);
          flashBanner('HADOUKEN!', 700);
        } else {
          s.projectiles.push({
            x: p1.x + p1.facing * 44,
            y: p1.y - 66,
            vx: p1.facing * 690,
            owner: 'p1',
            kind: 'spear',
            color: '#FACC15',
            active: true,
          });
          sfx.spear(soundRef.current);
          flashBanner('GET OVER HERE!', 850);
        }
      } else if (action === 'super' && p1.meter >= 50) {
        p1.meter -= 50;
        p1.state = 'special';
        p1.stateTimer = 0.48;
        s.projectiles.push({
          x: p1.x + p1.facing * 46,
          y: p1.y - 68,
          vx: p1.facing * 720,
          owner: 'p1',
          kind: 'super',
          color: '#F97316',
          active: true,
        });
        s.shake = 10;
        sfx.heavyHit(soundRef.current);
        flashBanner(arenaRef.current === 'dojo' ? 'SUPER DRAGON WAVE!' : 'HELLFIRE BURST!', 900);
      }
    },
    [flashBanner]
  );

  useEffect(() => {
    if (phase !== 'fighting') {
      keysRef.current.clear();
    }
  }, [phase]);

  useEffect(() => {
    return attachSafeKeyboard(keysRef.current, (code, isRepeat) => {
      if (phaseRef.current !== 'fighting') {
        if ((code === 'Enter' || code === 'Space') && !isRepeat && phaseRef.current !== 'ko') {
          keysRef.current.clear();
          resetRound(arenaRef.current, true);
          viewportRef.current?.focus();
        }
        return;
      }
      if (!isRepeat) {
        if (code === 'KeyJ') performAction('punch');
        if (code === 'KeyK') performAction('kick');
        if (code === 'KeyI') performAction('upper');
        if (code === 'KeyL' || code === 'Space') performAction('special');
        if (code === 'KeyU') performAction('super');
      }
    });
  }, [performAction, resetRound]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const spawnSparks = (x: number, y: number, color: string, count = 16) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 90 + Math.random() * 260;
        s.sparks.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 60, life: 0.35 + Math.random() * 0.25, color, size: 3 + Math.random() * 4 });
      }
    };

    const applyHit = (att: Fighter, def: Fighter, dmg: number, knock: number, color: string, pullIn = false) => {
      const blocking = def.state === 'block' && !pullIn;
      const finalDmg = blocking ? Math.max(2, Math.round(dmg * 0.25)) : dmg;
      def.hp = Math.max(0, def.hp - finalDmg);
      att.meter = Math.min(100, att.meter + (blocking ? 5 : 14));
      def.meter = Math.min(100, def.meter + 8);
      if (blocking) {
        def.vx = att.facing * knock * 0.45;
        spawnSparks((att.x + def.x) / 2, def.y - 68, '#38BDF8', 10);
        sfx.punch(soundRef.current);
      } else {
        att.combo += 1;
        att.comboTimer = 1.6;
        def.state = 'hurt';
        def.stateTimer = 0.28;
        def.vx = pullIn ? -att.facing * 420 : att.facing * knock;
        if (dmg >= 14) def.vy = -260;
        simRef.current.hitstop = dmg >= 14 ? 0.08 : 0.045;
        simRef.current.shake = dmg >= 14 ? 12 : 6;
        spawnSparks(def.x, def.y - 72, color, 20);
        sfx.heavyHit(soundRef.current);
        if (att.combo >= 2) {
          flashBanner(`${att.combo} HIT COMBO!`, 650);
        }
      }
    };

    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const rawDt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      s.time += rawDt;

      if (s.hitstop > 0) {
        s.hitstop -= rawDt;
      } else {
        const dt = rawDt;
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 32);

        if (phaseRef.current === 'fighting') {
          s.timer = Math.max(0, s.timer - dt);
          const { p1, p2 } = s;
          p1.facing = p1.x <= p2.x ? 1 : -1;
          p2.facing = p2.x < p1.x ? 1 : -1;

          // P1 controls
          const dir = readDirectionalInput(keysRef.current);
          if (p1.state === 'idle' || p1.state === 'block') {
            const move = dir.dx;
            p1.vx = move * 285;
            p1.state = move !== 0 && move === -p1.facing ? 'block' : 'idle';
            if (dir.dz < 0 && p1.y >= FLOOR_Y) {
              p1.vy = -590;
              sfx.jump(soundRef.current);
            }
          }

          // Smart P2 AI
          s.aiCd -= dt;
          if ((p2.state === 'idle' || p2.state === 'block') && s.aiCd <= 0) {
            const dist = Math.abs(p1.x - p2.x);
            s.aiCd = 0.25 + Math.random() * 0.28;
            const r = Math.random();
            if (dist < 105) {
              if (r < 0.28) {
                p2.state = 'punch';
                p2.stateTimer = 0.26;
                p2.hitDone = false;
              } else if (r < 0.52) {
                p2.state = 'kick';
                p2.stateTimer = 0.32;
                p2.vx = p2.facing * 180;
                p2.hitDone = false;
              } else if (r < 0.7) {
                p2.state = 'block';
                p2.stateTimer = 0.4;
              } else {
                p2.vy = -520;
                p2.vx = -p2.facing * 150;
              }
            } else if (dist > 260 && r < 0.28) {
              p2.state = 'special';
              p2.stateTimer = 0.4;
              const isIce = arenaRef.current === 'pit';
              s.projectiles.push({
                x: p2.x + p2.facing * 42,
                y: p2.y - 68,
                vx: p2.facing * 480,
                owner: 'p2',
                kind: isIce ? 'ice' : 'fireball',
                color: isIce ? '#38BDF8' : '#FB923C',
                active: true,
              });
              if (isIce) sfx.freeze(soundRef.current);
              else sfx.fireball(soundRef.current);
            } else {
              p2.vx = p2.facing * 180;
              p2.state = 'idle';
            }
          }

          // Update both fighters
          for (const [att, def] of [
            [p1, p2],
            [p2, p1],
          ] as const) {
            if (att.comboTimer > 0) {
              att.comboTimer -= dt;
              if (att.comboTimer <= 0) att.combo = 0;
            }
            if (att.stateTimer > 0) {
              att.stateTimer -= dt;
              if (att.stateTimer <= 0) att.state = 'idle';
            }
            att.vy += 1500 * dt;
            att.x = Math.max(58, Math.min(W - 58, att.x + att.vx * dt));
            att.y += att.vy * dt;
            if (att.y > FLOOR_Y) {
              att.y = FLOOR_Y;
              att.vy = 0;
              if (att.state === 'idle' || att.state === 'hurt') att.vx *= 0.8;
            }
            att.displayHp += (att.hp - att.displayHp) * Math.min(1, dt * 6);

            // Melee hitboxes
            if (!att.hitDone && (att.state === 'punch' || att.state === 'kick' || att.state === 'upper')) {
              const reach = att.state === 'kick' ? 116 : 98;
              if (Math.abs(att.x - def.x) < reach && Math.abs(att.y - def.y) < 95) {
                att.hitDone = true;
                const dmg = att.state === 'upper' ? 16 : att.state === 'kick' ? 11 : 7;
                applyHit(att, def, dmg, att.state === 'upper' ? 280 : 190, '#FDE047');
              }
            }
          }

          // Projectiles
          for (let i = s.projectiles.length - 1; i >= 0; i--) {
            const pr = s.projectiles[i];
            pr.x += pr.vx * dt;
            const att = pr.owner === 'p1' ? p1 : p2;
            const def = pr.owner === 'p1' ? p2 : p1;
            if (Math.abs(pr.x - def.x) < 42 && Math.abs(pr.y - (def.y - 68)) < 68) {
              if (pr.kind === 'ice') {
                def.state = 'frozen';
                def.stateTimer = 1.05;
                applyHit(att, def, 9, 40, '#38BDF8');
                flashBanner('FROZEN!', 700);
              } else if (pr.kind === 'spear') {
                applyHit(att, def, 10, 0, '#FACC15', true);
              } else if (pr.kind === 'super') {
                applyHit(att, def, 24, 380, '#F97316');
              } else {
                applyHit(att, def, 11, 200, pr.color);
              }
              pr.active = false;
            }
            if (!pr.active || pr.x < -50 || pr.x > W + 50) s.projectiles.splice(i, 1);
          }

          // Check K.O.
          if (p1.hp <= 0 || p2.hp <= 0 || s.timer <= 0) {
            s.koCd = 1.6;
            const p1Won = p1.hp >= p2.hp;
            setWins((prev) => {
              const next = { p1: prev.p1 + (p1Won ? 1 : 0), p2: prev.p2 + (p1Won ? 0 : 1) };
              if (next.p1 >= 2) {
                setPhase('victory');
                sfx.fanfare(soundRef.current);
              } else if (next.p2 >= 2) {
                setPhase('defeat');
              } else {
                setPhase('ko');
              }
              return next;
            });
            flashBanner(p1Won ? 'K.O.! YOU WIN!' : 'K.O.! DEFEATED', 1500);
          }
        } else if (phaseRef.current === 'ko') {
          s.koCd -= rawDt;
          if (s.koCd <= 0) resetRound(arenaRef.current, false);
        }
      }

      // ======================== 2.5D RENDER ========================
      ctx.save();
      if (s.shake > 0) {
        ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);
      }

      const isDojo = arenaRef.current === 'dojo';
      const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      if (isDojo) {
        sky.addColorStop(0, '#7C2D12');
        sky.addColorStop(0.55, '#F97316');
        sky.addColorStop(1, '#FDE047');
      } else {
        sky.addColorStop(0, '#09090B');
        sky.addColorStop(0.6, '#450A0A');
        sky.addColorStop(1, '#DC2626');
      }
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, FLOOR_Y);

      // Sun / Volcanic glow
      ctx.save();
      ctx.fillStyle = isDojo ? 'rgba(255,251,235,0.8)' : 'rgba(249,115,22,0.5)';
      ctx.shadowColor = isDojo ? '#FDE047' : '#EF4444';
      ctx.shadowBlur = 55;
      ctx.beginPath();
      ctx.arc(W / 2, isDojo ? 190 : 250, isDojo ? 85 : 110, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Dojo roof & pillars or Obsidian cliffs
      ctx.fillStyle = isDojo ? '#292524' : '#0C0A09';
      if (isDojo) {
        ctx.fillRect(90, 95, 24, FLOOR_Y - 95);
        ctx.fillRect(W - 114, 95, 24, FLOOR_Y - 95);
        ctx.fillRect(45, 78, W - 90, 26);
        // Hanging lanterns
        for (const lx of [180, 700]) {
          ctx.fillStyle = '#F59E0B';
          ctx.shadowColor = '#FBBF24';
          ctx.shadowBlur = 22;
          ctx.beginPath();
          ctx.ellipse(lx, 138 + Math.sin(s.time * 2.4 + lx) * 4, 15, 22, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      } else {
        // Lava pit glow & jagged rock silhouettes
        ctx.beginPath();
        ctx.moveTo(0, FLOOR_Y);
        ctx.lineTo(130, 170);
        ctx.lineTo(270, FLOOR_Y);
        ctx.lineTo(610, FLOOR_Y);
        ctx.lineTo(760, 140);
        ctx.lineTo(W, FLOOR_Y);
        ctx.closePath();
        ctx.fill();
      }

      // 2.5D perspective floor planks / obsidian bridge
      const fg = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
      fg.addColorStop(0, isDojo ? '#78350F' : '#1C1917');
      fg.addColorStop(1, isDojo ? '#451A03' : '#09090B');
      ctx.fillStyle = fg;
      ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
      ctx.strokeStyle = isDojo ? 'rgba(253,224,71,0.2)' : 'rgba(239,68,68,0.35)';
      for (let i = -5; i <= 5; i++) {
        ctx.beginPath();
        ctx.moveTo(W / 2 + i * 75, FLOOR_Y);
        ctx.lineTo(W / 2 + i * 165, H);
        ctx.stroke();
      }

      // Draw fighters
      const drawFighter = (f: Fighter) => {
        ctx.save();
        // Ground contact shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(f.x, FLOOR_Y + 6, Math.max(18, 42 - (FLOOR_Y - f.y) * 0.12), 10, 0, 0, Math.PI * 2);
        ctx.fill();

        const bob = f.state === 'idle' ? Math.sin(s.time * 6) * 3 : 0;
        const fx = f.x;
        const fy = f.y + bob;

        if (f.state === 'frozen') {
          ctx.fillStyle = 'rgba(56,189,248,0.45)';
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2;
          ctx.fillRect(fx - 34, fy - 128, 68, 128);
          ctx.strokeRect(fx - 34, fy - 128, 68, 128);
        }

        // Legs
        ctx.fillStyle = f.color;
        const kickExt = f.state === 'kick' ? f.facing * 44 : 0;
        ctx.fillRect(fx - 20, fy - 42, 16, 42);
        ctx.fillRect(fx + 4 + (kickExt > 0 ? kickExt * 0.4 : 0), fy - (f.state === 'kick' ? 62 : 42), f.state === 'kick' ? 42 * f.facing : 16, f.state === 'kick' ? 16 : 42);

        // Torso
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.roundRect(fx - 22, fy - 96, 44, 56, 10);
        ctx.fill();
        // Belt / Ninja sash
        ctx.fillStyle = f.accent;
        ctx.fillRect(fx - 23, fy - 52, 46, 9);

        // Arm / Punch / Block
        const punchExt = f.state === 'punch' ? 42 : f.state === 'upper' ? 16 : f.state === 'special' ? 30 : 10;
        const punchY = f.state === 'upper' ? fy - 126 : fy - 82;
        ctx.fillStyle = f.color;
        ctx.fillRect(f.facing > 0 ? fx + 8 : fx - 8 - punchExt, punchY, punchExt, 15);
        // Glowing fist aura on upper/special
        if (f.state === 'upper' || f.state === 'special') {
          ctx.fillStyle = f.accent;
          ctx.shadowColor = f.accent;
          ctx.shadowBlur = 22;
          ctx.beginPath();
          ctx.arc(f.facing > 0 ? fx + 12 + punchExt : fx - 12 - punchExt, punchY + 7, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        // Head
        ctx.fillStyle = arenaRef.current === 'pit' ? '#1E293B' : '#FDBA74';
        ctx.beginPath();
        ctx.arc(fx, fy - 110, 17, 0, Math.PI * 2);
        ctx.fill();
        // Headband / Mask accent
        ctx.fillStyle = f.accent;
        ctx.fillRect(fx - 17, fy - 118, 34, 7);
        // Trailing headband tail
        ctx.beginPath();
        ctx.moveTo(fx - f.facing * 16, fy - 114);
        ctx.lineTo(fx - f.facing * (44 + Math.sin(s.time * 11) * 8), fy - 102);
        ctx.lineTo(fx - f.facing * 38, fy - 92);
        ctx.closePath();
        ctx.fill();

        // Guard shield flash
        if (f.state === 'block') {
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(fx + f.facing * 26, fy - 72, 28, -1.1, 1.1);
          ctx.stroke();
        }
        ctx.restore();
      };

      drawFighter(s.p1);
      drawFighter(s.p2);

      // Projectiles
      for (const pr of s.projectiles) {
        ctx.save();
        if (pr.kind === 'spear') {
          const owner = pr.owner === 'p1' ? s.p1 : s.p2;
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(owner.x, owner.y - 68);
          ctx.lineTo(pr.x, pr.y);
          ctx.stroke();
        }
        ctx.fillStyle = pr.color;
        ctx.shadowColor = pr.color;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.kind === 'super' ? 28 : 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Sparks
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * rawDt;
        sp.y += sp.vy * rawDt;
        sp.vy += 420 * rawDt;
        sp.life -= rawDt;
        if (sp.life <= 0) {
          s.sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life * 2);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Overhead Fighting Game HUD (HP bars + EX meter + Round timer)
      const drawBar = (f: Fighter, x: number, rightAligned: boolean) => {
        ctx.fillStyle = 'rgba(2,6,23,0.75)';
        ctx.fillRect(x, 22, 330, 24);
        // Delayed yellow damage bar
        const dw = (f.displayHp / 100) * 324;
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(rightAligned ? x + 327 - dw : x + 3, 25, dw, 18);
        // Active HP bar
        const hw = (f.hp / 100) * 324;
        ctx.fillStyle = f.hp > 30 ? '#22C55E' : '#EF4444';
        ctx.fillRect(rightAligned ? x + 327 - hw : x + 3, 25, hw, 18);
        // Name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 13px system-ui';
        ctx.textAlign = rightAligned ? 'right' : 'left';
        ctx.fillText(f.name, rightAligned ? x + 328 : x + 4, 62);
        // EX Super meter
        ctx.fillStyle = 'rgba(2,6,23,0.7)';
        ctx.fillRect(x, 68, 200, 9);
        ctx.fillStyle = f.meter >= 50 ? '#F97316' : '#38BDF8';
        ctx.fillRect(rightAligned ? x + 200 - f.meter * 2 : x, 68, f.meter * 2, 9);
      };
      drawBar(s.p1, 24, false);
      drawBar(s.p2, W - 354, true);

      // Center timer
      ctx.fillStyle = 'rgba(2,6,23,0.8)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 34, 18, 68, 42, 10);
      ctx.fill();
      ctx.fillStyle = '#FDE047';
      ctx.font = '900 24px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(String(Math.ceil(s.timer)), W / 2, 47);

      ctx.restore();
      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [flashBanner, resetRound]);

  return (
    <div className="bg-[#0F172A] border border-[#1E293B] rounded-2xl overflow-hidden shadow-2xl">
      <div className="px-4 py-2.5 bg-[#020617] border-b border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-white">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => {
              setArena('dojo');
              resetRound('dojo', true);
              viewportRef.current?.focus();
            }}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
              arena === 'dojo' ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-slate-200'
            }`}
          >
            {isAr ? 'دوجو ستريت فايتر' : 'Street Dojo (Ryu vs Ken)'}
          </button>
          <button
            type="button"
            onMouseDown={preventButtonFocus}
            onClick={() => {
              setArena('pit');
              resetRound('pit', true);
              viewportRef.current?.focus();
            }}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
              arena === 'pit' ? 'bg-rose-500 text-white' : 'bg-white/10 text-slate-200'
            }`}
          >
            {isAr ? 'حلبة مورتال كومبات' : 'Shadow Pit (Scorpion vs Sub-Zero)'}
          </button>
          <span className="font-code text-amber-300 ms-2">
            {wins.p1} - {wins.p2}
          </span>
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
              resetRound(arena, true);
              viewportRef.current?.focus();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'جولة جديدة' : 'New Match'}</span>
          </button>
        </div>
      </div>

      <div
        ref={viewportRef}
        tabIndex={0}
        onPointerDown={() => viewportRef.current?.focus()}
        className="relative aspect-[880/480] w-full bg-[#020617] outline-none"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />

        {banner && (
          <div className="pointer-events-none absolute inset-x-0 top-24 flex justify-center">
            <div className="px-5 py-1.5 rounded-xl bg-black/75 border border-amber-400/70 text-amber-300 font-black text-2xl tracking-wider shadow-2xl">
              {banner}
            </div>
          </div>
        )}

        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#020617]/65 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F172A]/95 border border-rose-500/60 rounded-2xl p-6 text-center text-white space-y-4">
              <Swords className="w-10 h-10 mx-auto text-amber-300" />
              <h2 className="text-3xl font-black">
                {isAr ? 'ستريت فايتر × مورتال كومبات' : 'Street × Mortal 2.5D'}
              </h2>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'A/D حركة وصد · W قفز · J لكمة · K ركلة · I ضربة صاعدة · L حركة خاصة · U ضربة خارقة'
                  : 'A/D Move/Block · W Jump · J Punch · K Kick · I Uppercut · L Special · U EX Super'}
              </p>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  resetRound(arena, true);
                  viewportRef.current?.focus();
                }}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-black cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ القتال' : 'FIGHT!'}</span>
              </button>
            </div>
          </div>
        )}

        {(phase === 'victory' || phase === 'defeat') && (
          <div className="absolute inset-0 bg-[#020617]/75 flex items-center justify-center p-6">
            <div className="max-w-sm w-full bg-[#0F172A] border border-white/15 rounded-2xl p-6 text-center text-white space-y-4">
              <h3 className="text-3xl font-black text-amber-300">
                {phase === 'victory'
                  ? isAr ? 'انتصار ساحق!' : 'CHAMPION!'
                  : isAr ? 'خسرت النزال' : 'DEFEATED'}
              </h3>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  resetRound(arena, true);
                  viewportRef.current?.focus();
                }}
                className="px-6 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black cursor-pointer"
              >
                {isAr ? 'إعادة النزال' : 'Rematch'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Direct clickable special move buttons */}
      <div className="px-4 py-2.5 bg-[#020617] border-t border-white/10 flex flex-wrap items-center justify-center gap-2 text-xs">
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => performAction('punch')} className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer">
          {isAr ? 'لكمة (J)' : 'Punch (J)'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => performAction('kick')} className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer">
          {isAr ? 'ركلة (K)' : 'Kick (K)'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => performAction('upper')} className="px-3.5 py-1.5 rounded-lg bg-amber-500/80 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer">
          {isAr ? 'أبركت (I)' : 'Uppercut (I)'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => performAction('special')} className="px-4 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black cursor-pointer">
          {arena === 'dojo' ? 'HADOUKEN (L)' : 'SPEAR (L)'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => performAction('super')} className="px-4 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-400 text-white font-black cursor-pointer">
          {isAr ? 'سوبر EX (U)' : 'EX SUPER (U)'}
        </button>
      </div>
    </div>
  );
}
