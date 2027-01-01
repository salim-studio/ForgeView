import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Heart, Play, RotateCcw, Shield, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '../../types/forge';
import { sfx } from './legendAudio';
import {
  attachSafeKeyboard,
  preventButtonFocus,
  readDirectionalInput,
} from './legendInput';

interface WitcherLegendGameProps {
  language: Language;
}

interface Monster {
  id: number;
  x: number;
  z: number; // 0..1 depth lane
  hp: number;
  maxHp: number;
  kind: 'ghoul' | 'wraith' | 'leshen';
  attackTimer: number;
  telegraph: number;
  hitFlash: number;
  burnTimer: number;
}

interface Fx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
  size: number;
}

interface FloatTxt {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const W = 880;
const H = 480;

export function WitcherLegendGame({ language }: WitcherLegendGameProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const soundRef = useRef(true);

  const [phase, setPhase] = useState<'title' | 'playing' | 'won' | 'lost'>('title');
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState({ hp: 100, stamina: 100, quen: false, potions: 3, wave: 1, score: 0, bossHp: 0, bossMax: 0 });
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  soundRef.current = !muted;

  const simRef = useRef({
    px: 190,
    pz: 0.56,
    facing: 1,
    hp: 100,
    stamina: 100,
    quen: false,
    potions: 3,
    comboStep: 0,
    slashTimer: 0,
    dodgeTimer: 0,
    dodgeVx: 0,
    igniTimer: 0,
    wave: 1,
    score: 0,
    invuln: 0,
    hitstop: 0,
    shake: 0,
    time: 0,
    monsters: [] as Monster[],
    fx: [] as Fx[],
    floats: [] as FloatTxt[],
    afterimages: [] as Array<{ x: number; z: number; life: number }>,
  });

  const spawnWave = (wave: number) => {
    const s = simRef.current;
    s.wave = wave;
    if (wave === 1) {
      s.monsters = [
        { id: 1, x: 640, z: 0.35, hp: 65, maxHp: 65, kind: 'ghoul', attackTimer: 1.4, telegraph: 0, hitFlash: 0, burnTimer: 0 },
        { id: 2, x: 740, z: 0.68, hp: 65, maxHp: 65, kind: 'ghoul', attackTimer: 1.8, telegraph: 0, hitFlash: 0, burnTimer: 0 },
      ];
    } else if (wave === 2) {
      s.monsters = [
        { id: 3, x: 600, z: 0.28, hp: 85, maxHp: 85, kind: 'wraith', attackTimer: 1.5, telegraph: 0, hitFlash: 0, burnTimer: 0 },
        { id: 4, x: 760, z: 0.55, hp: 75, maxHp: 75, kind: 'ghoul', attackTimer: 1.3, telegraph: 0, hitFlash: 0, burnTimer: 0 },
        { id: 5, x: 680, z: 0.78, hp: 85, maxHp: 85, kind: 'wraith', attackTimer: 1.9, telegraph: 0, hitFlash: 0, burnTimer: 0 },
      ];
    } else {
      // BOSS: Ancient Leshen
      s.monsters = [
        { id: 9, x: 690, z: 0.52, hp: 280, maxHp: 280, kind: 'leshen', attackTimer: 1.8, telegraph: 0, hitFlash: 0, burnTimer: 0 },
      ];
    }
  };

  const resetGame = useCallback(() => {
    const s = simRef.current;
    s.px = 190;
    s.pz = 0.56;
    s.facing = 1;
    s.hp = 100;
    s.stamina = 100;
    s.quen = false;
    s.potions = 3;
    s.comboStep = 0;
    s.slashTimer = 0;
    s.dodgeTimer = 0;
    s.igniTimer = 0;
    s.score = 0;
    s.invuln = 0;
    s.hitstop = 0;
    s.shake = 0;
    s.fx = [];
    s.floats = [];
    s.afterimages = [];
    spawnWave(1);
    setPhase('playing');
  }, []);

  const spawnBurst = (x: number, y: number, color: string, count = 14) => {
    const s = simRef.current;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      s.fx.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 30, life: 0.4 + Math.random() * 0.25, color, size: 2.5 + Math.random() * 4 });
    }
  };

  const addFloat = (x: number, y: number, text: string, color = '#FEF08A') => {
    simRef.current.floats.push({ x, y, text, color, life: 0.8 });
  };

  const doAction = useCallback((act: 'slash' | 'dodge' | 'igni' | 'quen' | 'heal') => {
    if (phaseRef.current !== 'playing') return;
    const s = simRef.current;
    const py = 250 + s.pz * 185;
    if (act === 'slash' && s.slashTimer <= 0.04) {
      s.comboStep = (s.comboStep + 1) % 3;
      s.slashTimer = 0.22;
      sfx.sword(soundRef.current);
      const dmg = s.comboStep === 2 ? 36 : 22;
      for (const m of s.monsters) {
        const my = 250 + m.z * 185;
        if (Math.abs(m.x - (s.px + s.facing * 58)) < 98 && Math.abs(m.z - s.pz) < 0.26) {
          m.hp -= dmg;
          m.hitFlash = 0.16;
          m.x = Math.max(80, Math.min(W - 80, m.x + s.facing * (m.kind === 'leshen' ? 14 : 38)));
          s.hitstop = s.comboStep === 2 ? 0.055 : 0.03;
          s.shake = s.comboStep === 2 ? 8 : 4;
          spawnBurst(m.x, my - 46, s.comboStep === 2 ? '#38BDF8' : '#E2E8F0', 14);
          addFloat(m.x, my - 88, `${dmg}${s.comboStep === 2 ? ' CRIT!' : ''}`, s.comboStep === 2 ? '#38BDF8' : '#F8FAFC');
          sfx.heavyHit(soundRef.current);
        }
      }
    } else if (act === 'dodge' && s.dodgeTimer <= 0 && s.stamina >= 20) {
      s.stamina -= 20;
      s.dodgeTimer = 0.28;
      s.invuln = 0.36;
      s.dodgeVx = s.facing * 520;
      sfx.dash(soundRef.current);
    } else if (act === 'igni' && s.stamina >= 35) {
      s.stamina -= 35;
      s.igniTimer = 0.38;
      sfx.fireball(soundRef.current);
      s.shake = 7;
      for (const m of s.monsters) {
        const dirOk = (m.x - s.px) * s.facing > -20 && Math.abs(m.x - s.px) < 235;
        if (dirOk && Math.abs(m.z - s.pz) < 0.34) {
          m.hp -= 38;
          m.burnTimer = 2.8;
          m.hitFlash = 0.2;
          const my = 250 + m.z * 185;
          spawnBurst(m.x, my - 48, '#FB923C', 20);
          addFloat(m.x, my - 92, 'IGNI -38!', '#FB923C');
        }
      }
      spawnBurst(s.px + s.facing * 90, py - 42, '#F97316', 24);
    } else if (act === 'quen' && s.stamina >= 30 && !s.quen) {
      s.stamina -= 30;
      s.quen = true;
      sfx.powerup(soundRef.current);
      addFloat(s.px, py - 95, 'QUEN SHIELD', '#FACC15');
    } else if (act === 'heal' && s.potions > 0 && s.hp < 100) {
      s.potions -= 1;
      s.hp = Math.min(100, s.hp + 45);
      sfx.coin(soundRef.current);
      addFloat(s.px, py - 92, '+45 HP', '#4ADE80');
      spawnBurst(s.px, py - 42, '#4ADE80', 16);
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
          resetGame();
          viewportRef.current?.focus();
        }
        return;
      }
      if (!isRepeat) {
        if (code === 'Space' || code === 'KeyJ') doAction('slash');
        if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') doAction('dodge');
        if (code === 'KeyL') doAction('igni');
        if (code === 'KeyU') doAction('quen');
        if (code === 'KeyH') doAction('heal');
      }
    });
  }, [doAction, resetGame]);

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
    let hudT = 0;

    const loop = (now: number) => {
      const rawDt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = simRef.current;
      s.time += rawDt;

      if (s.hitstop > 0) {
        s.hitstop -= rawDt;
      } else {
        const dt = rawDt;
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 28);

        if (phaseRef.current === 'playing') {
          s.stamina = Math.min(100, s.stamina + dt * 22);
          if (s.slashTimer > 0) s.slashTimer -= dt;
          if (s.igniTimer > 0) s.igniTimer -= dt;
          if (s.invuln > 0) s.invuln -= dt;

          if (s.dodgeTimer > 0) {
            s.dodgeTimer -= dt;
            s.afterimages.push({ x: s.px, z: s.pz, life: 0.22 });
            s.px = Math.max(55, Math.min(W - 55, s.px + s.dodgeVx * dt));
          } else {
            const { dx, dz } = readDirectionalInput(keysRef.current);
            if (dx) s.facing = Math.sign(dx);
            s.px = Math.max(55, Math.min(W - 55, s.px + dx * 255 * dt));
            s.pz = Math.max(0.14, Math.min(0.96, s.pz + dz * 0.78 * dt));
          }

          // Monsters AI
          for (let i = s.monsters.length - 1; i >= 0; i--) {
            const m = s.monsters[i];
            if (m.hitFlash > 0) m.hitFlash -= dt;
            if (m.burnTimer > 0) {
              m.burnTimer -= dt;
              m.hp -= 10 * dt;
            }
            if (m.hp <= 0) {
              const my = 250 + m.z * 185;
              spawnBurst(m.x, my - 46, m.kind === 'leshen' ? '#FACC15' : '#A855F7', 24);
              s.score += m.kind === 'leshen' ? 1000 : 250;
              s.monsters.splice(i, 1);
              continue;
            }

            const distX = s.px - m.x;
            const distZ = s.pz - m.z;
            if (m.telegraph > 0) {
              m.telegraph -= dt;
              if (m.telegraph <= 0) {
                // Attack executes!
                const reach = m.kind === 'leshen' ? 128 : 88;
                if (Math.abs(distX) < reach && Math.abs(distZ) < 0.25 && s.invuln <= 0) {
                  if (s.quen) {
                    s.quen = false;
                    s.shake = 7;
                    sfx.powerup(soundRef.current);
                    addFloat(s.px, 250 + s.pz * 185 - 92, 'QUEN BLOCKED!', '#FACC15');
                    spawnBurst(s.px, 250 + s.pz * 185 - 45, '#FACC15', 18);
                  } else {
                    const dmg = m.kind === 'leshen' ? 24 : 14;
                    s.hp = Math.max(0, s.hp - dmg);
                    s.invuln = 0.65;
                    s.shake = 10;
                    sfx.hurt(soundRef.current);
                    addFloat(s.px, 250 + s.pz * 185 - 92, `-${dmg}`, '#FB7185');
                    if (s.hp <= 0) setPhase('lost');
                  }
                }
                m.attackTimer = m.kind === 'leshen' ? 1.5 : 1.7;
              }
            } else {
              const spd = m.kind === 'wraith' ? 105 : m.kind === 'leshen' ? 88 : 82;
              if (Math.abs(distX) > 68 || Math.abs(distZ) > 0.14) {
                m.x += Math.sign(distX) * spd * dt;
                m.z += Math.sign(distZ) * 0.34 * dt;
              } else {
                m.attackTimer -= dt;
                if (m.attackTimer <= 0) m.telegraph = 0.52;
              }
            }
          }

          if (s.monsters.length === 0) {
            if (s.wave < 3) {
              sfx.powerup(soundRef.current);
              addFloat(W / 2, 160, `WAVE ${s.wave + 1}`, '#38BDF8');
              spawnWave(s.wave + 1);
            } else {
              sfx.fanfare(soundRef.current);
              setPhase('won');
            }
          }

          hudT += dt;
          if (hudT > 0.08) {
            hudT = 0;
            const boss = s.monsters.find((m) => m.kind === 'leshen');
            setHud({
              hp: Math.round(s.hp),
              stamina: Math.round(s.stamina),
              quen: s.quen,
              potions: s.potions,
              wave: s.wave,
              score: s.score,
              bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
              bossMax: boss ? boss.maxHp : 0,
            });
          }
        }
      }

      // ======================== 2.5D RENDER ========================
      ctx.save();
      if (s.shake > 0) ctx.translate((Math.random() - 0.5) * s.shake, (Math.random() - 0.5) * s.shake);

      // Moonlit dark fantasy sky
      const sky = ctx.createLinearGradient(0, 0, 0, 260);
      sky.addColorStop(0, '#020617');
      sky.addColorStop(0.65, '#1E293B');
      sky.addColorStop(1, '#334155');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, 260);

      // Glowing full moon
      ctx.save();
      ctx.fillStyle = '#E2E8F0';
      ctx.shadowColor = '#93C5FD';
      ctx.shadowBlur = 50;
      ctx.beginPath();
      ctx.arc(W * 0.52, 92, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Silhouette pines & village huts
      for (let i = 0; i < 16; i++) {
        const tx = i * 62;
        const th = 90 + ((i * 37) % 60);
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(tx, 255);
        ctx.lineTo(tx + 28, 255 - th);
        ctx.lineTo(tx + 56, 255);
        ctx.closePath();
        ctx.fill();
      }
      // Flickering warm village torches
      for (const tx of [140, 440, 740]) {
        ctx.fillStyle = '#451A03';
        ctx.fillRect(tx - 4, 212, 8, 44);
        ctx.save();
        ctx.fillStyle = '#F59E0B';
        ctx.shadowColor = '#F97316';
        ctx.shadowBlur = 32;
        ctx.beginPath();
        ctx.arc(tx, 206 + Math.sin(s.time * 12 + tx) * 2, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Cobblestone bridge ground plane
      const gg = ctx.createLinearGradient(0, 245, 0, H);
      gg.addColorStop(0, '#1E293B');
      gg.addColorStop(1, '#0F172A');
      ctx.fillStyle = gg;
      ctx.fillRect(0, 245, W, H - 245);
      ctx.strokeStyle = 'rgba(148,163,184,0.14)';
      for (let i = 0; i < 8; i++) {
        const y = 250 + i * 28;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }

      // Dodge afterimages
      for (let i = s.afterimages.length - 1; i >= 0; i--) {
        const a = s.afterimages[i];
        a.life -= rawDt;
        if (a.life <= 0) {
          s.afterimages.splice(i, 1);
          continue;
        }
        const ay = 250 + a.z * 185;
        ctx.fillStyle = `rgba(56,189,248,${a.life * 1.4})`;
        ctx.beginPath();
        ctx.roundRect(a.x - 16, ay - 62, 32, 60, 8);
        ctx.fill();
      }

      // Depth-sorted entities
      const drawables: Array<{ z: number; fn: () => void }> = [];

      for (const m of s.monsters) {
        drawables.push({
          z: m.z,
          fn: () => {
            const my = 250 + m.z * 185;
            const sc = m.kind === 'leshen' ? 1.45 : 0.9 + m.z * 0.25;
            // Attack telegraph danger ring!
            if (m.telegraph > 0) {
              ctx.fillStyle = 'rgba(239,68,68,0.28)';
              ctx.strokeStyle = '#EF4444';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.ellipse(m.x, my, 85 * sc, 24 * sc, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
            }
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.48)';
            ctx.beginPath();
            ctx.ellipse(m.x, my + 4, 24 * sc, 8 * sc, 0, 0, Math.PI * 2);
            ctx.fill();
            // Body
            const col = m.hitFlash > 0 ? '#FFFFFF' : m.kind === 'leshen' ? '#365314' : m.kind === 'wraith' ? '#4C1D95' : '#450A0A';
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.roundRect(m.x - 20 * sc, my - 70 * sc, 40 * sc, 68 * sc, 10);
            ctx.fill();
            if (m.kind === 'leshen') {
              // Giant glowing antlers!
              ctx.strokeStyle = '#F59E0B';
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.moveTo(m.x - 14, my - 98);
              ctx.lineTo(m.x - 44, my - 134);
              ctx.moveTo(m.x + 14, my - 98);
              ctx.lineTo(m.x + 44, my - 134);
              ctx.stroke();
            }
            // Glowing eyes
            ctx.fillStyle = m.burnTimer > 0 ? '#FB923C' : '#EF4444';
            ctx.fillRect(m.x - 10 * sc, my - 56 * sc, 6 * sc, 5 * sc);
            ctx.fillRect(m.x + 4 * sc, my - 56 * sc, 6 * sc, 5 * sc);
            // Mini HP bar
            if (m.kind !== 'leshen') {
              ctx.fillStyle = 'rgba(0,0,0,0.6)';
              ctx.fillRect(m.x - 22, my - 82 * sc, 44, 6);
              ctx.fillStyle = '#EF4444';
              ctx.fillRect(m.x - 22, my - 82 * sc, Math.max(0, (m.hp / m.maxHp) * 44), 6);
            }
          },
        });
      }

      drawables.push({
        z: s.pz,
        fn: () => {
          const py = 250 + s.pz * 185;
          const sc = 0.88 + s.pz * 0.25;
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(s.px, py + 4, 22 * sc, 8 * sc, 0, 0, Math.PI * 2);
          ctx.fill();
          // Flowing cloak
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.moveTo(s.px - s.facing * 8, py - 58 * sc);
          ctx.lineTo(s.px - s.facing * 32, py - 8 * sc);
          ctx.lineTo(s.px + s.facing * 12, py - 8 * sc);
          ctx.closePath();
          ctx.fill();
          // Armor torso
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.roundRect(s.px - 15 * sc, py - 60 * sc, 30 * sc, 52 * sc, 7);
          ctx.fill();
          // Silver hair & head
          ctx.fillStyle = '#FDBA74';
          ctx.beginPath();
          ctx.arc(s.px, py - 70 * sc, 12 * sc, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath();
          ctx.arc(s.px, py - 74 * sc, 12.5 * sc, Math.PI, 0);
          ctx.fill();
          // Silver Sword glowing arc
          if (s.slashTimer > 0) {
            ctx.save();
            ctx.strokeStyle = s.comboStep === 2 ? '#38BDF8' : '#E2E8F0';
            ctx.lineWidth = s.comboStep === 2 ? 7 : 4.5;
            ctx.shadowColor = '#38BDF8';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(s.px + s.facing * 26, py - 42 * sc, 58 * sc, s.facing > 0 ? -1.1 : Math.PI - 1.1, s.facing > 0 ? 1.1 : Math.PI + 1.1);
            ctx.stroke();
            ctx.restore();
          }
          // Igni Fire Cone
          if (s.igniTimer > 0) {
            ctx.save();
            const ig = ctx.createRadialGradient(s.px + s.facing * 60, py - 40, 10, s.px + s.facing * 120, py - 40, 125);
            ig.addColorStop(0, 'rgba(254,240,138,0.9)');
            ig.addColorStop(0.5, 'rgba(249,115,22,0.65)');
            ig.addColorStop(1, 'rgba(239,68,68,0)');
            ctx.fillStyle = ig;
            ctx.beginPath();
            ctx.moveTo(s.px + s.facing * 12, py - 40);
            ctx.arc(s.px + s.facing * 12, py - 40, 210, s.facing > 0 ? -0.45 : Math.PI - 0.45, s.facing > 0 ? 0.45 : Math.PI + 0.45);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          // Golden Quen Shield Bubble
          if (s.quen) {
            ctx.save();
            ctx.strokeStyle = '#FACC15';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#FACC15';
            ctx.shadowBlur = 18;
            ctx.beginPath();
            ctx.arc(s.px, py - 40 * sc, 44 * sc, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        },
      });

      drawables.sort((a, b) => a.z - b.z).forEach((d) => d.fn());

      // FX particles & floating damage numbers
      for (let i = s.fx.length - 1; i >= 0; i--) {
        const f = s.fx[i];
        f.x += f.vx * rawDt;
        f.y += f.vy * rawDt;
        f.life -= rawDt;
        if (f.life <= 0) {
          s.fx.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, f.life * 2);
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (let i = s.floats.length - 1; i >= 0; i--) {
        const fl = s.floats[i];
        fl.y -= 42 * rawDt;
        fl.life -= rawDt;
        if (fl.life <= 0) {
          s.floats.splice(i, 1);
          continue;
        }
        ctx.font = 'bold 16px system-ui';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#020617';
        ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
      }

      // Boss HP bar
      if (hud.bossMax > 0) {
        ctx.fillStyle = 'rgba(2,6,23,0.82)';
        ctx.fillRect(W / 2 - 200, 18, 400, 18);
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(W / 2 - 197, 21, (hud.bossHp / hud.bossMax) * 394, 12);
        ctx.fillStyle = '#FDE047';
        ctx.font = 'bold 12px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText('ANCIENT LESHEN', W / 2, 52);
      }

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
          <span className="text-rose-400">HP {hud.hp}/100</span>
          <span className="text-amber-300">STM {hud.stamina}</span>
          <span className="text-emerald-400">POTIONS {hud.potions}</span>
          <span className="text-sky-300">WAVE {hud.wave}/3</span>
          {hud.quen && <span className="text-yellow-300">QUEN ON</span>}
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
              resetGame();
              viewportRef.current?.focus();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 font-semibold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة العقد' : 'Restart'}</span>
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

        {phase === 'title' && (
          <div className="absolute inset-0 bg-[#020617]/70 flex items-center justify-center p-6">
            <div className="max-w-md w-full bg-[#0F172A]/95 border border-amber-500/50 rounded-2xl p-6 text-center text-white space-y-4">
              <div className="text-xs font-bold uppercase tracking-widest text-amber-300">
                {isAr ? 'عقد صيد الوحوش 2.5D' : 'FLAGSHIP DARK FANTASY ARPG'}
              </div>
              <h2 className="text-3xl font-black">{isAr ? 'الذئب الأبيض: عقد الوحوش' : 'White Wolf: Monster Hunt'}</h2>
              <p className="text-xs text-slate-300">
                {isAr
                  ? 'WASD حركة · Space/J سيف الفضة (3 ضربات) · Shift تدحرج · L نار Igni · U درع Quen · H جرعة شفاء'
                  : 'WASD Move · Space/J Silver Sword Combo · Shift Dodge · L Igni Fire · U Quen Shield · H Potion'}
              </p>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  resetGame();
                  viewportRef.current?.focus();
                }}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ عقد الصيد' : 'BEGIN HUNT'}</span>
              </button>
            </div>
          </div>
        )}

        {(phase === 'won' || phase === 'lost') && (
          <div className="absolute inset-0 bg-[#020617]/75 flex items-center justify-center p-6">
            <div className="max-w-sm w-full bg-[#0F172A] border border-white/15 rounded-2xl p-6 text-center text-white space-y-4">
              <h3 className="text-2xl font-black text-amber-300">
                {phase === 'won' ? (isAr ? 'تم إنجاز عقد الصيد!' : 'CONTRACT COMPLETE!') : isAr ? 'سقط الصياد' : 'SLAIN IN BATTLE'}
              </h3>
              <div className="font-code text-lg text-sky-300">{hud.score} PTS</div>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  keysRef.current.clear();
                  resetGame();
                  viewportRef.current?.focus();
                }}
                className="px-6 py-2.5 rounded-xl bg-amber-400 text-slate-950 font-black cursor-pointer"
              >
                {isAr ? 'العب مجدداً' : 'Hunt Again'}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-2.5 bg-[#020617] border-t border-white/10 flex flex-wrap items-center justify-center gap-2 text-xs">
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => doAction('slash')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-slate-200 text-slate-950 font-black cursor-pointer">
          <Sparkles className="w-3.5 h-3.5" /> {isAr ? 'سيف (J)' : 'Slash (J)'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => doAction('dodge')} className="px-3.5 py-1.5 rounded-lg bg-sky-500/80 text-white font-bold cursor-pointer">
          {isAr ? 'تدحرج (Shift)' : 'Dodge'}
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => doAction('igni')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-orange-500 text-white font-bold cursor-pointer">
          <Flame className="w-3.5 h-3.5" /> IGNI (L)
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => doAction('quen')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold cursor-pointer">
          <Shield className="w-3.5 h-3.5" /> QUEN (U)
        </button>
        <button type="button" onMouseDown={preventButtonFocus} onClick={() => doAction('heal')} className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold cursor-pointer">
          <Heart className="w-3.5 h-3.5" /> {isAr ? 'شفاء (H)' : 'Heal (H)'}
        </button>
      </div>
    </div>
  );
}
