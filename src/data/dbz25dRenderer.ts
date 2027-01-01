import {
  DbzBoostPadSpec,
  DbzDragonBallSpot,
  DbzEnemySpawn,
  DbzHeroSpec,
  DbzNpcSpec,
  DbzPuzzleSwitchSpec,
  DbzTrapSpec,
  DbzWeaponSpec,
  DbzWorldProp,
  DbzZoneSpec,
} from '../types/dragonBall25d';
import { DBZ_BOSS_X, DBZ_BOSS_Y } from './dbzRpgWorld';

export interface DbzActiveEnemy extends DbzEnemySpawn {
  curHp: number;
  maxHp: number;
  vx: number;
  vy: number;
  facing: number;
  flashTimer: number;
  attackCd: number;
  telegraphTimer: number;
  telegraphX: number;
  telegraphY: number;
  telegraphR: number;
  enraged: boolean;
  hitCooldown: number;
}

export interface DbzBeamObj {
  x: number;
  y: number;
  angle: number;
  length: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface DbzProjectileObj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  fromPlayer: boolean;
  dmg: number;
  age: number;
  maxAge: number;
  isUlt?: boolean;
  isDisc?: boolean;
}

export interface DbzShockwaveObj {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
  maxRadius: number;
}

export interface DbzFloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  age: number;
  maxAge: number;
  big?: boolean;
}

export interface DbzParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface DbzAfterimage {
  x: number;
  y: number;
  facingAngle: number;
  alpha: number;
}

export interface DbzPlayerRenderState {
  x: number;
  y: number;
  facingAngle: number;
  moving: boolean;
  rolling: boolean;
  rollTimer: number;
  attackTimer: number;
  comboStep: number;
  superSaiyan: boolean;
  nimbus: boolean;
  flashTimer: number;
  animTime: number;
  kiPose: 'none' | 'one_hand' | 'two_hand' | 'dash';
  kiPoseTimer: number;
  kiHandSide: 0 | 1;
  afterimages?: DbzAfterimage[];
}

export function getTrapWorldState(
  trap: DbzTrapSpec,
  t: number
): { x: number; y: number; active: boolean; warning: boolean; phaseNorm: number; angle: number } {
  const safeT = Number.isFinite(t) ? Math.max(0, t) : 0;
  const period = Math.max(0.8, trap.period);
  const p = (((safeT + trap.phase) % period) + period) % period / period;

  if (trap.kind === 'saw' || trap.kind === 'boulder' || trap.kind === 'pendulum_axe') {
    const osc = Math.sin(((safeT + trap.phase) / period) * Math.PI * 2);
    return {
      x: trap.x + (trap.moveX ?? 0) * osc,
      y: trap.y + (trap.moveY ?? 0) * osc,
      active: true,
      warning: false,
      phaseNorm: p,
      angle: osc * 1.15,
    };
  }
  if (trap.kind === 'laser') {
    return {
      x: trap.x,
      y: trap.y,
      active: true,
      warning: false,
      phaseNorm: p,
      angle: ((safeT + trap.phase) / period) * Math.PI * 2,
    };
  }
  if (trap.kind === 'poison_pool') {
    return {
      x: trap.x,
      y: trap.y,
      active: true,
      warning: false,
      phaseNorm: p,
      angle: 0,
    };
  }
  return {
    x: trap.x,
    y: trap.y,
    active: p >= 0.62 && p < 0.9,
    warning: p >= 0.4 && p < 0.62,
    phaseNorm: p,
    angle: 0,
  };
}

function drawWorldHintPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  accent: string
): void {
  ctx.save();
  ctx.font = '700 12px system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const pw = tw + 16;
  const ph = 22;
  ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x - pw * 0.5, y - ph * 0.5, pw, ph, 7);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawLightningRing(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  color: string,
  t: number
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.shadowColor = color;
  ctx.shadowBlur = 10;
  for (let i = 0; i < 3; i++) {
    const a = t * 14 + i * 2.1;
    const x1 = cx + Math.cos(a) * radius * 0.72;
    const y1 = cy + Math.sin(a) * radius * 0.92;
    const xm = cx + Math.cos(a + 0.35) * radius * 1.15;
    const ym = cy + Math.sin(a + 0.35) * radius * 1.1;
    const x2 = cx + Math.cos(a + 0.65) * radius * 0.78;
    const y2 = cy + Math.sin(a + 0.65) * radius * 0.9;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(xm, ym);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDbz25dTerrain(
  ctx: CanvasRenderingContext2D,
  zone: DbzZoneSpec,
  t: number,
  camX: number,
  camY: number,
  visW: number,
  visH: number
): void {
  const safeT = Math.max(0, t);
  const pad = 160;
  const vx0 = Math.max(0, camX - pad);
  const vy0 = Math.max(0, camY - pad);
  const vx1 = Math.min(zone.width, camX + visW + pad);
  const vy1 = Math.min(zone.height, camY + visH + pad);

  // Visible plateau base surface (fast viewport-culled fill for 18800x13400 continent!)
  const pg = ctx.createLinearGradient(0, vy0, 0, vy1);
  pg.addColorStop(0, zone.groundBase);
  pg.addColorStop(1, zone.groundAlt);
  ctx.fillStyle = pg;
  ctx.fillRect(vx0, vy0, Math.max(0, vx1 - vx0), Math.max(0, vy1 - vy0));

  // Elevated 2.5D cliff skirt ONLY when south edge is visible
  if (vy1 >= zone.height - 40) {
    ctx.fillStyle = zone.cliffSide;
    ctx.fillRect(vx0, zone.height, Math.max(0, vx1 - vx0), 108);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    const startX = Math.floor(vx0 / 80) * 80;
    for (let x = startX; x < vx1; x += 80) {
      ctx.fillRect(x, zone.height, 34, 108);
    }
    // Tumbling edge waterfalls every 1800px
    const firstWf = Math.floor(vx0 / 1800) * 1800 + 900;
    for (let wx = firstWf; wx < vx1; wx += 1800) {
      if (wx < 200 || wx > zone.width - 200) continue;
      const wg = ctx.createLinearGradient(wx, zone.height - 4, wx, zone.height + 112);
      wg.addColorStop(0, '#E0F2FE');
      wg.addColorStop(0.5, zone.waterColor);
      wg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = wg;
      ctx.fillRect(wx - 42, zone.height - 4, 84, 116);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 6; i++) {
        const fy = zone.height + (((safeT * 85 + i * 20) % 98) + 98) % 98;
        ctx.fillRect(wx - 28 + i * 11, fy, 4, 16);
      }
    }
  }

  // Culled painterly Zelda meadow/stone tiles
  const tile = 160;
  const c0 = Math.max(0, Math.floor(vx0 / tile));
  const c1 = Math.min(Math.ceil(zone.width / tile), Math.ceil(vx1 / tile));
  const r0 = Math.max(0, Math.floor(vy0 / tile));
  const r1 = Math.min(Math.ceil(zone.height / tile), Math.ceil(vy1 / tile));
  ctx.fillStyle = zone.groundAlt;
  for (let r = r0; r < r1; r++) {
    for (let c = c0; c < c1; c++) {
      if ((r + c) % 2 === 0) {
        ctx.globalAlpha = 0.24;
        ctx.fillRect(c * tile + 4, r * tile + 4, tile - 8, tile - 8);
      }
      // Deterministic grass/wildflowers/stone flecks inside visible tiles only!
      const h = (r * 73856093) ^ (c * 19349663);
      if (Math.abs(h) % 2 === 0) {
        const gx = c * tile + 32 + (Math.abs(h * 13) % 96);
        const gy = r * tile + 36 + (Math.abs(h * 29) % 92);
        const sway = Math.sin(safeT * 2.4 + c + r) * 2.5;
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx - 5 + sway, gy - 11);
        ctx.moveTo(gx + 6, gy);
        ctx.lineTo(gx + 9 + sway, gy - 12);
        ctx.stroke();
        if (Math.abs(h) % 4 === 0) {
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = Math.abs(h) % 8 === 0 ? '#FEF08A' : zone.id === 'namek' ? '#5EEAD4' : '#FBCFE8';
          ctx.beginPath();
          ctx.arc(gx + sway, gy - 12, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  ctx.globalAlpha = 1;

  // Continental Road Network (culled to segments intersecting viewport)
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const seg of zone.roads) {
    const minX = Math.min(seg.x1, seg.x2) - seg.width;
    const maxX = Math.max(seg.x1, seg.x2) + seg.width;
    const minY = Math.min(seg.y1, seg.y2) - seg.width;
    const maxY = Math.max(seg.y1, seg.y2) + seg.width;
    if (maxX < vx0 || minX > vx1 || maxY < vy0 || minY > vy1) continue;

    // Road curb shadow
    ctx.strokeStyle = 'rgba(9,13,22,0.28)';
    ctx.lineWidth = seg.width + 18;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Main stone/dirt boulevard
    ctx.strokeStyle = zone.pathColor;
    ctx.globalAlpha = 0.62;
    ctx.lineWidth = seg.width;
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();

    // Crisp dashed lane centerline
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 5;
    ctx.setLineDash([28, 30]);
    ctx.beginPath();
    ctx.moveTo(seg.x1, seg.y1);
    ctx.lineTo(seg.x2, seg.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Grand District Plazas across 84000x60000 supercontinent
  const plazas: [number, number, number][] = [
    [zone.spawnX + 200, zone.spawnY, 340],
    [14000, 30000, 380],
    [28000, 30000, 420],
    [42000, 30000, 560],
    [56000, 30000, 420],
    [42000, 18000, 400],
    [42000, 42000, 400],
    [DBZ_BOSS_X, DBZ_BOSS_Y, 580],
  ];
  ctx.fillStyle = 'rgba(241,245,249,0.2)';
  for (const [px, py, pr] of plazas) {
    if (px + pr < vx0 || px - pr > vx1 || py + pr < vy0 || py - pr > vy1) continue;
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Boss Sanctum glowing Elden Ring rune circle
  if (DBZ_BOSS_X + 420 > vx0 && DBZ_BOSS_X - 420 < vx1 && DBZ_BOSS_Y + 320 > vy0 && DBZ_BOSS_Y - 320 < vy1) {
    ctx.save();
    ctx.strokeStyle = zone.accentColor;
    ctx.globalAlpha = 0.55 + Math.sin(safeT * 2.8) * 0.14;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(DBZ_BOSS_X, DBZ_BOSS_Y, 340, 240, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(DBZ_BOSS_X, DBZ_BOSS_Y, 220, 154, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Continental rim border
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, zone.width - 8, zone.height - 8);
}

export function drawDbzBoostPad25d(
  ctx: CanvasRenderingContext2D,
  pad: DbzBoostPadSpec,
  t: number
): void {
  const safeT = Math.max(0, t);
  ctx.save();
  ctx.translate(pad.x, pad.y);
  ctx.rotate(pad.angle);
  ctx.fillStyle = 'rgba(14,165,233,0.22)';
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(-pad.radius, -pad.radius * 0.65, pad.radius * 2, pad.radius * 1.3, 12);
  ctx.fill();
  ctx.stroke();

  // Animated speed chevrons
  for (let i = -1; i <= 1; i++) {
    const shift = (((safeT * 55 + (i + 1) * 18) % 54) - 27);
    ctx.strokeStyle = '#FEF08A';
    ctx.globalAlpha = 0.5 + 0.45 * (1 - Math.abs(shift) / 28);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(shift - 10, -14);
    ctx.lineTo(shift + 6, 0);
    ctx.lineTo(shift - 10, 14);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDbzPuzzleLayer(
  ctx: CanvasRenderingContext2D,
  switches: DbzPuzzleSwitchSpec[],
  props: DbzWorldProp[],
  activatedSwitchIds: string[],
  unlockedVaultIds: string[],
  t: number,
  isAr: boolean,
  camX: number,
  camY: number,
  visW: number,
  visH: number
): void {
  const safeT = Math.max(0, t);
  const pad = 280;
  const inView = (x: number, y: number) =>
    x >= camX - pad && x <= camX + visW + pad && y >= camY - pad && y <= camY + visH + pad;

  // Glowing tether lines from each switch to its linked vault chest
  for (const sw of switches) {
    const vault = props.find((p) => p.sealedByPuzzle && (!sw.vaultId || p.label === sw.vaultId));
    if (vault && (inView(sw.x, sw.y) || inView(vault.x, vault.y))) {
      const on = activatedSwitchIds.includes(sw.id) || (sw.vaultId ? unlockedVaultIds.includes(sw.vaultId) : false);
      ctx.save();
      ctx.strokeStyle = on ? '#4ADE80' : '#FACC15';
      ctx.globalAlpha = on ? 0.65 : 0.36 + Math.sin(safeT * 4) * 0.14;
      ctx.lineWidth = on ? 4 : 2.5;
      ctx.setLineDash([12, 12]);
      ctx.beginPath();
      ctx.moveTo(sw.x, sw.y);
      ctx.lineTo(vault.x, vault.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  for (const sw of switches) {
    if (!inView(sw.x, sw.y)) continue;
    const on = activatedSwitchIds.includes(sw.id) || (sw.vaultId ? unlockedVaultIds.includes(sw.vaultId) : false);
    ctx.save();
    ctx.translate(sw.x, sw.y);
    if (sw.kind === 'plate') {
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = on ? '#4ADE80' : '#FACC15';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, sw.radius + 4, (sw.radius + 4) * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = on ? '#22C55E' : '#CA8A04';
      ctx.beginPath();
      ctx.ellipse(0, on ? 1 : -3, sw.radius - 6, (sw.radius - 6) * 0.68, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!on) drawWorldHintPill(ctx, isAr ? 'قف هنا (لغز)' : 'Step Here', 0, -36, '#FACC15');
    } else if (sw.kind === 'crystal') {
      const bob = Math.sin(safeT * 5) * 4;
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 20, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = on ? '#4ADE80' : '#38BDF8';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.shadowColor = on ? '#4ADE80' : '#38BDF8';
      ctx.shadowBlur = on ? 20 : 12;
      ctx.beginPath();
      ctx.moveTo(0, -48 + bob);
      ctx.lineTo(16, -22 + bob);
      ctx.lineTo(0, 0 + bob);
      ctx.lineTo(-16, -22 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      if (!on) drawWorldHintPill(ctx, isAr ? 'اضربها [J/Space]' : 'Hit [J/Space]', 0, -64, '#38BDF8');
    } else if (sw.kind === 'totem') {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = on ? '#4ADE80' : '#C084FC';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(-14, -56, 28, 60, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = on ? '#4ADE80' : '#E879F9';
      ctx.shadowColor = on ? '#4ADE80' : '#C084FC';
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(0, -34, 9 + Math.sin(safeT * 6) * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      if (!on) drawWorldHintPill(ctx, isAr ? 'طاقة [Space/K]' : 'Ki Blast [Space/K]', 0, -72, '#C084FC');
    } else if (sw.kind === 'rune_dial') {
      // LOTR Elvish Spinning Ring Dial ([E] or [J]!)
      ctx.strokeStyle = on ? '#4ADE80' : '#FACC15';
      ctx.fillStyle = '#0F172A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.save();
      ctx.rotate(on ? 0 : safeT * 2.5);
      ctx.strokeStyle = on ? '#86EFAC' : '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -18, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = on ? '#4ADE80' : '#FACC15';
      ctx.fillRect(-3, -38, 6, 10);
      ctx.restore();
      if (!on) drawWorldHintPill(ctx, isAr ? 'قرص سحري [E/J]' : 'Rune Dial [E/J]', 0, -54, '#FACC15');
    } else if (sw.kind === 'obelisk') {
      // Towering Runic Obelisk charged with Ki Beam [K] or [Space]!
      ctx.fillStyle = '#1E293B';
      ctx.strokeStyle = on ? '#4ADE80' : '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-16, 4);
      ctx.lineTo(-10, -68);
      ctx.lineTo(0, -84);
      ctx.lineTo(10, -68);
      ctx.lineTo(16, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = on ? '#4ADE80' : '#38BDF8';
      ctx.fillRect(-3, -64, 6, 44);
      if (!on) drawWorldHintPill(ctx, isAr ? 'اشحن المسلة [Space/K]' : 'Charge Obelisk [Space/K]', 0, -96, '#38BDF8');
    } else {
      ctx.fillStyle = '#44403C';
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 2;
      ctx.fillRect(-6, -34, 12, 38);
      ctx.beginPath();
      ctx.ellipse(0, -34, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (on) {
        const fh = 26 + Math.sin(safeT * 18) * 5;
        const fg = ctx.createRadialGradient(0, -44, 2, 0, -44, fh);
        fg.addColorStop(0, '#FFFFFF');
        fg.addColorStop(0.4, '#FACC15');
        fg.addColorStop(1, 'rgba(249,115,22,0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(0, -46, fh, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawWorldHintPill(ctx, isAr ? 'أشعلها [E/J]' : 'Light [E/J]', 0, -58, '#FB923C');
      }
    }
    ctx.restore();
  }
}

export function drawDbzTrap25d(
  ctx: CanvasRenderingContext2D,
  trap: DbzTrapSpec,
  t: number
): void {
  const safeT = Math.max(0, t);
  const st = getTrapWorldState(trap, safeT);
  ctx.save();
  ctx.translate(st.x, st.y);

  if (trap.kind === 'spikes') {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = st.warning ? '#FACC15' : st.active ? '#EF4444' : '#475569';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-trap.radius, -trap.radius * 0.65, trap.radius * 2, trap.radius * 1.3, 8);
    ctx.fill();
    ctx.stroke();
    const spikeH = st.active ? 28 : st.warning ? 8 + Math.sin(safeT * 40) * 2 : 2;
    ctx.fillStyle = st.active ? '#F8FAFC' : '#94A3B8';
    for (let rx = -1; rx <= 1; rx++) {
      for (let ry = -1; ry <= 1; ry++) {
        const px = rx * 18;
        const py = ry * 12;
        ctx.beginPath();
        ctx.moveTo(px - 6, py + 4);
        ctx.lineTo(px, py - spikeH);
        ctx.lineTo(px + 6, py + 4);
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (trap.kind === 'fire_jet') {
    ctx.fillStyle = '#44403C';
    ctx.strokeStyle = st.active ? '#FB923C' : '#78716C';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, trap.radius, trap.radius * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (st.warning) {
      ctx.fillStyle = 'rgba(251,146,60,0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 0, trap.radius * 0.76, trap.radius * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (st.active) {
      const fh = Math.max(10, 56 + Math.sin(safeT * 36) * 12);
      const fg = ctx.createRadialGradient(0, -22, 4, 0, -22, fh);
      fg.addColorStop(0, '#FEF08A');
      fg.addColorStop(0.5, '#F97316');
      fg.addColorStop(1, 'rgba(239,68,68,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, -26, trap.radius * 1.35, fh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (trap.kind === 'frost_rune') {
    // Expanding LOTR/Elden Cryo Rune Circle!
    ctx.fillStyle = st.active ? 'rgba(56,189,248,0.34)' : st.warning ? 'rgba(186,230,253,0.2)' : 'rgba(15,23,42,0.4)';
    ctx.strokeStyle = st.active ? '#E0F2FE' : st.warning ? '#38BDF8' : '#0284C7';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, trap.radius, trap.radius * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (st.active) {
      ctx.strokeStyle = '#BAE6FD';
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * i) / 3 + safeT * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * trap.radius * 0.9, Math.sin(a) * trap.radius * 0.58 - 18);
        ctx.stroke();
      }
    }
  } else if (trap.kind === 'lightning_pylon') {
    // Crackling Tesla lightning coil pylon
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = st.active ? '#FEF08A' : '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-12, -52, 24, 56, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = st.active ? '#FEF08A' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -56, 11, 0, Math.PI * 2);
    ctx.fill();
    if (st.active) {
      drawLightningRing(ctx, 0, -14, trap.radius, '#FEF08A', safeT);
      ctx.strokeStyle = 'rgba(254,240,138,0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, trap.radius, trap.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (st.warning) {
      ctx.strokeStyle = 'rgba(250,204,21,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, trap.radius, trap.radius * 0.65, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (trap.kind === 'pendulum_axe') {
    // Giant swinging fortress crescent battle-axe!
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 10, trap.radius * 0.9, trap.radius * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.rotate(st.angle);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-5, -90, 10, 90);
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-trap.radius * 0.9, -12);
    ctx.quadraticCurveTo(0, 26, trap.radius * 0.9, -12);
    ctx.quadraticCurveTo(0, 4, -trap.radius * 0.9, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (trap.kind === 'laser') {
    const len = trap.length ?? 180;
    ctx.save();
    ctx.rotate(st.angle);
    ctx.strokeStyle = '#EF4444';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-len, 0);
    ctx.lineTo(len, 0);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FCA5A5';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (trap.kind === 'poison_pool') {
    const r = Math.max(10, trap.radius);
    const pg = ctx.createRadialGradient(0, 0, 6, 0, 0, r);
    pg.addColorStop(0, '#A3E635');
    pg.addColorStop(0.55, '#65A30D');
    pg.addColorStop(1, 'rgba(54,83,20,0.2)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 4; i++) {
      const br = Math.max(2, 4 + (((safeT * 10 + i * 3) % 7) + 7) % 7);
      const bx = Math.cos(i * 1.7 + safeT * 0.5) * r * 0.45;
      const by = Math.sin(i * 2.1 + safeT * 0.4) * r * 0.3;
      ctx.strokeStyle = '#ECFCCB';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (trap.kind === 'boulder') {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(4, 12, trap.radius * 0.95, trap.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(safeT * 5.2);
    const bg = ctx.createRadialGradient(-10, -14, 4, 0, 0, trap.radius);
    bg.addColorStop(0, '#D6D3D1');
    bg.addColorStop(0.6, '#78716C');
    bg.addColorStop(1, '#292524');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#1C1917';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -10, trap.radius * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-trap.radius * 0.5, -18);
    ctx.lineTo(trap.radius * 0.4, -2);
    ctx.stroke();
  } else {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 6, trap.radius, trap.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(safeT * 14);
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    const teeth = 8;
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (Math.PI * i) / teeth;
      const rad = i % 2 === 0 ? trap.radius : trap.radius * 0.62;
      if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDbzNpc25d(
  ctx: CanvasRenderingContext2D,
  npc: DbzNpcSpec,
  met: boolean,
  t: number,
  isAr: boolean
): void {
  const safeT = Math.max(0, t);
  const bob = Math.sin(safeT * 3.5 + npc.x * 0.01) * 3;
  ctx.save();
  ctx.translate(npc.x, npc.y);

  // Soft beacon aura ring on the ground
  const ringR = 40 + Math.sin(safeT * 4) * 4;
  ctx.strokeStyle = met ? '#4ADE80' : '#FACC15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 8, ringR, ringR * 0.45, 0, 0, Math.PI * 2);
  ctx.stroke();

  if (!met) {
    // Tall golden light pillar so unvisited quest NPCs stand out clearly!
    const beam = ctx.createLinearGradient(0, 0, 0, -180);
    beam.addColorStop(0, 'rgba(250,204,21,0.34)');
    beam.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(-16, -180, 32, 180);
  }

  ctx.translate(0, bob);

  // Role-specific accessories behind body
  if (npc.role === 'roshi') {
    // Turtle shell!
    ctx.fillStyle = '#7E22CE';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-6, -34, 18, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (npc.role === 'whis') {
    // Angel halo ring!
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -82, 18, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Body robe / gi
  ctx.fillStyle = npc.color;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.roundRect(-16, -50, 32, 42, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = npc.accentColor;
  ctx.fillRect(-14, -28, 28, 6);

  // Head
  ctx.fillStyle = npc.skinColor;
  ctx.beginPath();
  ctx.arc(0, -60, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Distinct character details
  if (npc.role === 'roshi') {
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-10, -65, 9, 5);
    ctx.fillRect(1, -65, 9, 5);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-10, -54);
    ctx.lineTo(0, -40);
    ctx.lineTo(10, -54);
    ctx.closePath();
    ctx.fill();
  } else if (npc.role === 'bulma') {
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(0, -65, 16, Math.PI, 0, false);
    ctx.lineTo(16, -56);
    ctx.lineTo(-16, -56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (npc.role === 'beerus') {
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.moveTo(-12, -70);
    ctx.lineTo(-18, -96);
    ctx.lineTo(-3, -74);
    ctx.moveTo(12, -70);
    ctx.lineTo(18, -96);
    ctx.lineTo(3, -74);
    ctx.fill();
    ctx.stroke();
  } else if (npc.role === 'korin') {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-12, -70);
    ctx.lineTo(-14, -84);
    ctx.lineTo(-4, -72);
    ctx.moveTo(12, -70);
    ctx.lineTo(14, -84);
    ctx.lineTo(4, -72);
    ctx.fill();
    ctx.stroke();
  }

  // Eyes
  ctx.fillStyle = '#09090B';
  ctx.fillRect(-6, -63, 3.5, 3.5);
  ctx.fillRect(3, -63, 3.5, 3.5);

  // Floating Quest Badge (! or ✓)
  const badgeY = -98 + Math.sin(safeT * 6) * 4;
  ctx.fillStyle = met ? '#16A34A' : '#FACC15';
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, badgeY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = met ? '#FFFFFF' : '#09090B';
  ctx.font = '900 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(met ? '✓' : '!', 0, badgeY + 1);

  drawWorldHintPill(
    ctx,
    met ? (isAr ? `${npc.nameAr} ✓` : `${npc.name} ✓`) : (isAr ? `[E] قابل ${npc.nameAr}` : `[E] Meet ${npc.name}`),
    0,
    badgeY - 26,
    met ? '#4ADE80' : '#FACC15'
  );

  ctx.restore();
}

export function drawDbzWorldProp(
  ctx: CanvasRenderingContext2D,
  prop: DbzWorldProp,
  zone: DbzZoneSpec,
  t: number,
  isOpened: boolean,
  isLocked: boolean,
  isAr: boolean,
  portalNpcMet = 4,
  portalNpcTotal = 4
): void {
  const safeT = Math.max(0, t);
  ctx.save();
  ctx.translate(prop.x, prop.y);

  if (prop.kind === 'pool') {
    const r = Math.max(8, prop.radius);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 6, r + 8, r * 0.68, 0, 0, Math.PI * 2);
    ctx.fill();
    const wg = ctx.createRadialGradient(-r * 0.2, -r * 0.15, 6, 0, 0, r);
    wg.addColorStop(0, '#BAE6FD');
    wg.addColorStop(0.55, zone.waterColor);
    wg.addColorStop(1, '#0C4A6E');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.64, 0, 0, Math.PI * 2);
    ctx.fill();
    const ripple = Math.max(1, (((safeT * 34) % r) + r) % r);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = Math.max(0, Math.min(1, 1 - ripple / r));
    ctx.beginPath();
    ctx.ellipse(0, 0, ripple, ripple * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (prop.kind === 'tree' || prop.kind === 'namek_tree') {
    const isNamek = prop.kind === 'namek_tree';
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(6, 12, 48, 19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNamek ? '#D6D3D1' : '#5C3A21';
    ctx.beginPath();
    ctx.roundRect(-11, -60, 22, 68, 6);
    ctx.fill();
    const sway = Math.sin(safeT * 2 + prop.x * 0.02) * 3.5;
    ctx.fillStyle = isNamek ? '#0F766E' : '#14532D';
    ctx.beginPath();
    ctx.ellipse(sway, -68, isNamek ? 34 : 50, isNamek ? 44 : 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNamek ? '#14B8A6' : '#16A34A';
    ctx.beginPath();
    ctx.ellipse(sway - 6, -78, isNamek ? 28 : 40, isNamek ? 34 : 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isNamek ? '#5EEAD4' : '#4ADE80';
    ctx.beginPath();
    ctx.ellipse(sway - 12, -86, isNamek ? 18 : 26, isNamek ? 20 : 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(4, 10, prop.radius + 6, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.moveTo(-prop.radius, 8);
    ctx.lineTo(-prop.radius * 0.72, -prop.radius * 0.9);
    ctx.lineTo(prop.radius * 0.25, -prop.radius * 1.1);
    ctx.lineTo(prop.radius, -prop.radius * 0.2);
    ctx.lineTo(prop.radius * 0.85, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(-prop.radius * 0.65, -prop.radius * 0.8);
    ctx.lineTo(prop.radius * 0.2, -prop.radius * 1.0);
    ctx.lineTo(prop.radius * 0.45, -prop.radius * 0.2);
    ctx.lineTo(-prop.radius * 0.5, -prop.radius * 0.15);
    ctx.closePath();
    ctx.fill();
  } else if (prop.kind === 'dead_tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.beginPath();
    ctx.ellipse(4, 10, 36, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#44403C';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-2, -62);
    ctx.moveTo(-2, -38);
    ctx.lineTo(-28, -72);
    ctx.moveTo(-1, -46);
    ctx.lineTo(26, -78);
    ctx.stroke();
  } else if (prop.kind === 'ruin_arch') {
    // LOTR-inspired weathered ancient stone gateway arch!
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 10, 68, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    ctx.fillRect(-52, -98, 22, 106);
    ctx.strokeRect(-52, -98, 22, 106);
    ctx.fillRect(30, -98, 22, 106);
    ctx.strokeRect(30, -98, 22, 106);
    ctx.beginPath();
    ctx.roundRect(-62, -118, 124, 24, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = zone.accentColor;
    ctx.fillRect(-20, -110, 40, 6);
  } else if (prop.kind === 'statue') {
    // Ancient Ring-Guardian Hero Stone Monument
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(4, 10, 40, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-28, -24, 56, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.roundRect(-16, -84, 32, 60, 8);
    ctx.arc(0, -96, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Carved Greatsword held in front
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-3, -78, 6, 52);
    ctx.fillRect(-12, -70, 24, 5);
  } else if (prop.kind === 'campfire') {
    const glow = ctx.createRadialGradient(0, -10, 4, 0, -10, 62);
    glow.addColorStop(0, 'rgba(251,146,60,0.55)');
    glow.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(0, 0, 62, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-18, -3, 36, 7);
    const fh = 22 + Math.sin(safeT * 20 + prop.x) * 5;
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(0, -fh);
    ctx.lineTo(12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -8, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'pillar') {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(6, 10, 34, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    const pg = ctx.createLinearGradient(-22, 0, 22, 0);
    pg.addColorStop(0, '#E2E8F0');
    pg.addColorStop(0.5, '#94A3B8');
    pg.addColorStop(1, '#334155');
    ctx.fillStyle = pg;
    ctx.fillRect(-20, -112, 40, 120);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(-26, -120, 52, 14);
    ctx.fillStyle = zone.accentColor;
    ctx.fillRect(-16, -64, 32, 7);
  } else if (prop.kind === 'shrine') {
    const pulse = 1 + Math.sin(safeT * 4) * 0.12;
    const beam = ctx.createLinearGradient(0, 0, 0, -250);
    beam.addColorStop(0, 'rgba(253,224,71,0.58)');
    beam.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(-26 * pulse, 0);
    ctx.lineTo(26 * pulse, 0);
    ctx.lineTo(8, -250);
    ctx.lineTo(-8, -250);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 4, 44 * pulse, 18 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#44403C';
    ctx.beginPath();
    ctx.roundRect(-24, -14, 48, 20, 6);
    ctx.fill();
    const floatY = -44 + Math.sin(safeT * 5) * 6;
    ctx.fillStyle = '#FEF08A';
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(0, floatY, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    drawWorldHintPill(ctx, isAr ? `[E] مزار: ${prop.label || ''}` : `[E] ${prop.label || 'Grace'}`, 0, -82, '#FACC15');
  } else if (prop.kind === 'chest') {
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(2, 8, 28, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isOpened ? '#57534E' : prop.sealedByPuzzle ? '#7C3AED' : '#92400E';
    ctx.strokeStyle = isLocked ? '#38BDF8' : '#FACC15';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-24, -28, 48, 32, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-5, -16, 10, 10);
    if (isLocked && !isOpened) {
      ctx.fillStyle = 'rgba(56,189,248,0.22)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, -14, 44, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawWorldHintPill(ctx, isAr ? 'مقفل! حل الألغاز القريبة' : 'Sealed! Solve Nearby Puzzle', 0, -64, '#38BDF8');
    } else if (!isOpened) {
      ctx.globalAlpha = 0.4 + Math.sin(safeT * 6) * 0.25;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(0, -14, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      drawWorldHintPill(ctx, isAr ? 'اقترب لفتح الصندوق' : 'Walk Over to Open', 0, -52, '#FACC15');
    }
  } else if (prop.kind === 'house') {
    ctx.fillStyle = 'rgba(0,0,0,0.36)';
    ctx.beginPath();
    ctx.ellipse(6, 12, 76, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-64, -52, 128, 62, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = zone.accentColor;
    ctx.fillRect(-64, -22, 128, 9);
    const rg = ctx.createRadialGradient(-20, -82, 8, 0, -56, 70);
    rg.addColorStop(0, '#FFFFFF');
    rg.addColorStop(0.55, '#CBD5E1');
    rg.addColorStop(1, '#475569');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(0, -50, 66, 46, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(-14, -18, 28, 28, 6);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-44, -40, 20, 14);
    ctx.fillRect(24, -40, 20, 14);
  } else if (prop.kind === 'tower') {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath();
    ctx.ellipse(8, 12, 62, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    const tg = ctx.createLinearGradient(-46, 0, 46, 0);
    tg.addColorStop(0, '#F1F5F9');
    tg.addColorStop(0.5, '#94A3B8');
    tg.addColorStop(1, '#334155');
    ctx.fillStyle = tg;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-44, -148, 88, 158, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = zone.accentColor;
    ctx.beginPath();
    ctx.moveTo(-54, -144);
    ctx.lineTo(0, -214);
    ctx.lineTo(54, -144);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(-20, -118, 14, 24);
    ctx.fillRect(6, -118, 14, 24);
    ctx.fillRect(-20, -68, 14, 24);
    ctx.fillRect(6, -68, 14, 24);
    const bg = ctx.createRadialGradient(0, -218, 2, 0, -218, 28);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.4, zone.accentColor);
    bg.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, -218, 28, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop.kind === 'fountain') {
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 10, prop.radius + 12, (prop.radius + 12) * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, prop.radius, prop.radius * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.ellipse(0, -4, prop.radius * 0.84, prop.radius * 0.46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(-10, -52, 20, 48);
    ctx.fillStyle = '#E0F2FE';
    const sp = 18 + Math.sin(safeT * 8) * 5;
    ctx.beginPath();
    ctx.arc(0, -54, sp * 0.65, 0, Math.PI * 2);
    ctx.fill();
    const rr = Math.max(4, 24 + (((safeT * 32) % 34) + 34) % 34);
    ctx.strokeStyle = 'rgba(224,242,254,0.85)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(0, -4, rr, rr * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (prop.kind === 'lamp') {
    ctx.fillStyle = 'rgba(253,224,71,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 38, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-4, -58, 8, 62);
    ctx.fillStyle = '#FEF08A';
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(0, -60, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (prop.kind === 'portal') {
    const sealed = isLocked;
    const spin = safeT * 2.4;
    const glow = ctx.createRadialGradient(0, -34, 4, 0, -34, 88);
    glow.addColorStop(0, '#FFFFFF');
    glow.addColorStop(0.4, sealed ? '#EF4444' : '#38BDF8');
    glow.addColorStop(1, sealed ? 'rgba(239,68,68,0)' : 'rgba(56,189,248,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -34, 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = sealed ? '#FCA5A5' : '#FEF08A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, -34, 42, 62, Math.sin(spin) * 0.08, 0, Math.PI * 2);
    ctx.stroke();

    // 4 glowing seal runes around the portal showing met NPC progress!
    for (let i = 0; i < portalNpcTotal; i++) {
      const a = -Math.PI * 0.5 + (Math.PI * 2 * i) / Math.max(1, portalNpcTotal);
      const rx = Math.cos(a) * 62;
      const ry = -34 + Math.sin(a) * 74;
      const lit = i < portalNpcMet;
      ctx.fillStyle = lit ? '#4ADE80' : '#475569';
      ctx.strokeStyle = lit ? '#FFFFFF' : '#EF4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, ry, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawWorldHintPill(
      ctx,
      sealed
        ? (isAr ? `مقفلة! قابل الشخصيات (${portalNpcMet}/${portalNpcTotal})` : `Locked! Meet NPCs (${portalNpcMet}/${portalNpcTotal})`)
        : (isAr ? `[E] بوابة: ${prop.label || ''}` : `[E] Portal: ${prop.label || ''}`),
      0,
      -126,
      sealed ? '#EF4444' : '#38BDF8'
    );
  }
  ctx.restore();
}

export function drawDragonBallOrb(
  ctx: CanvasRenderingContext2D,
  ball: DbzDragonBallSpot,
  t: number,
  isAr: boolean
): void {
  const safeT = Math.max(0, t);
  const floatY = -18 + Math.sin(safeT * 4.5 + ball.stars) * 6;
  ctx.save();
  ctx.translate(ball.x, ball.y);

  const beam = ctx.createLinearGradient(0, 8, 0, -160);
  beam.addColorStop(0, 'rgba(250,204,21,0.46)');
  beam.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(-18, -160, 36, 168);

  const halo = ctx.createRadialGradient(0, 6, 4, 0, 6, 46);
  halo.addColorStop(0, 'rgba(250,204,21,0.75)');
  halo.addColorStop(1, 'rgba(250,204,21,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.ellipse(0, 6, 46, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  const r = 20;
  const g = ctx.createRadialGradient(-6, floatY - 6, 2, 0, floatY, r);
  g.addColorStop(0, '#FEF08A');
  g.addColorStop(0.45, '#F59E0B');
  g.addColorStop(1, '#B45309');
  ctx.fillStyle = g;
  ctx.shadowColor = '#F59E0B';
  ctx.shadowBlur = 22;
  ctx.beginPath();
  ctx.arc(0, floatY, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#DC2626';
  for (let i = 0; i < ball.stars; i++) {
    const ang = (Math.PI * 2 * i) / Math.max(1, ball.stars);
    const dist = ball.stars === 1 ? 0 : 7;
    ctx.beginPath();
    ctx.arc(Math.cos(ang) * dist, floatY + Math.sin(ang) * dist, 2.7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.beginPath();
  ctx.ellipse(-6, floatY - 7, 5, 3, -0.5, 0, Math.PI * 2);
  ctx.fill();

  const arrowY = -58 + Math.sin(safeT * 8) * 5;
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(0, arrowY + 12);
  ctx.lineTo(-8, arrowY);
  ctx.lineTo(8, arrowY);
  ctx.closePath();
  ctx.fill();
  drawWorldHintPill(
    ctx,
    isAr ? `اقترب لأخذ الكرة ★${ball.stars}` : `Walk over ★${ball.stars}`,
    0,
    arrowY - 14,
    '#FACC15'
  );
  ctx.restore();
}

export function drawDbzHero25d(
  ctx: CanvasRenderingContext2D,
  hero: DbzHeroSpec,
  weapon: DbzWeaponSpec,
  state: DbzPlayerRenderState
): void {
  const dirX = Math.cos(state.facingAngle);
  const flip = dirX < -0.15 ? -1 : 1;
  const bob = state.nimbus
    ? -18 + Math.sin(state.animTime * 6) * 5
    : state.moving && state.kiPose !== 'dash'
      ? Math.abs(Math.sin(state.animTime * 14)) * -6
      : Math.sin(state.animTime * 4) * -2;

  if (state.afterimages && state.afterimages.length > 0) {
    for (const img of state.afterimages) {
      if (img.alpha <= 0.02) continue;
      const gFlip = Math.cos(img.facingAngle) < -0.15 ? -1 : 1;
      ctx.save();
      ctx.translate(img.x, img.y);
      ctx.scale(gFlip, 1);
      ctx.rotate(0.28);
      ctx.globalAlpha = img.alpha * 0.48;
      ctx.fillStyle = state.superSaiyan ? '#FACC15' : hero.beamColor;
      ctx.beginPath();
      ctx.roundRect(-14, -52, 28, 42, 10);
      ctx.arc(2, -62, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.save();
  ctx.translate(state.x, state.y);

  // Subtle player locator ring
  ctx.strokeStyle = state.nimbus ? '#FDE047' : state.superSaiyan ? '#FACC15' : 'rgba(56,189,248,0.68)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 6, state.nimbus ? 40 : 30, 13, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.beginPath();
  ctx.ellipse(0, 6, state.nimbus ? 40 : state.kiPose === 'dash' ? 34 : 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated Flying Nimbus (Kinto-un) golden cloud!
  if (state.nimbus) {
    ctx.save();
    ctx.translate(0, bob + 14);
    ctx.fillStyle = '#FACC15';
    ctx.shadowColor = '#FEF08A';
    ctx.shadowBlur = 18;
    const puff = Math.sin(state.animTime * 10) * 2;
    ctx.beginPath();
    ctx.arc(-22, 0, 14 + puff * 0.4, 0, Math.PI * 2);
    ctx.arc(0, -6, 18, 0, Math.PI * 2);
    ctx.arc(22, 0, 14 - puff * 0.4, 0, Math.PI * 2);
    ctx.arc(-10, 6, 13, 0, Math.PI * 2);
    ctx.arc(10, 6, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, -8, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (state.superSaiyan || state.kiPose === 'two_hand') {
    const pulse = 1 + Math.sin(state.animTime * 22) * 0.14;
    const auraCol = state.superSaiyan ? hero.auraColor : hero.beamColor;
    const ag = ctx.createRadialGradient(0, -34 + bob, 6, 0, -34 + bob, (state.superSaiyan ? 74 : 54) * pulse);
    ag.addColorStop(0, '#FEF08A');
    ag.addColorStop(0.45, auraCol);
    ag.addColorStop(1, 'rgba(250,204,21,0)');
    ctx.fillStyle = ag;
    ctx.globalAlpha = state.superSaiyan ? 0.92 : 0.6;
    ctx.beginPath();
    ctx.ellipse(0, -36 + bob, 52 * pulse, 70 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (state.superSaiyan) {
      drawLightningRing(ctx, 0, -38 + bob, 46, '#E0F2FE', state.animTime);
    }
  }

  ctx.translate(0, bob);
  ctx.scale(flip, 1);

  if (hero.id === 'broly') ctx.scale(1.16, 1.14);
  if (hero.id === 'krillin') ctx.scale(0.92, 0.9);

  if (state.kiPose === 'dash' || (state.nimbus && state.moving)) {
    ctx.rotate(0.28);
    const cone = ctx.createLinearGradient(-10, -34, -92, -34);
    cone.addColorStop(0, state.nimbus ? 'rgba(253,224,71,0.75)' : state.superSaiyan ? 'rgba(250,204,21,0.72)' : 'rgba(56,189,248,0.68)');
    cone.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(-6, -58);
    ctx.lineTo(-92, -34);
    ctx.lineTo(-6, -12);
    ctx.closePath();
    ctx.fill();
  } else if (state.kiPose === 'two_hand') ctx.rotate(0.14);
  else if (state.kiPose === 'one_hand') ctx.rotate(0.08);
  else if (state.attackTimer > 0) ctx.rotate(0.12);

  if (hero.id === 'piccolo' || hero.id === 'buu') {
    ctx.fillStyle = hero.id === 'buu' ? '#7E22CE' : '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14, -46);
    ctx.lineTo(state.kiPose === 'dash' ? -44 : -30, -2);
    ctx.lineTo(14, -8);
    ctx.lineTo(12, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (hero.id === 'frieza') {
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -18);
    ctx.quadraticCurveTo(-36, -10 + Math.sin(state.animTime * 6) * 8, -42, -32);
    ctx.stroke();
  }

  const drawArm = (
    sx: number,
    sy: number,
    angle: number,
    length: number,
    hasEnergy: boolean,
    energyRadius: number
  ) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(angle);
    ctx.fillStyle = state.flashTimer > 0 ? '#FFFFFF' : hero.skinColor;
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.roundRect(0, -5, length, 10, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = weapon.id === 'ki_gauntlets' ? '#FACC15' : hero.secondaryColor;
    ctx.fillRect(Math.max(4, length - 12), -5.5, weapon.id === 'ki_gauntlets' ? 12 : 8, 11);
    ctx.strokeRect(Math.max(4, length - 12), -5.5, weapon.id === 'ki_gauntlets' ? 12 : 8, 11);
    ctx.fillStyle = state.flashTimer > 0 ? '#FFFFFF' : weapon.id === 'ki_gauntlets' ? '#FEF08A' : hero.skinColor;
    ctx.beginPath();
    ctx.arc(length + 2, 0, hasEnergy ? 6.5 : 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (hasEnergy && energyRadius > 1) {
      const eg = ctx.createRadialGradient(length + 8, 0, 2, length + 8, 0, energyRadius);
      eg.addColorStop(0, '#FFFFFF');
      eg.addColorStop(0.45, state.superSaiyan ? '#FEF08A' : hero.beamColor);
      eg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(length + 8, 0, energyRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const swingGuard = state.moving ? Math.sin(state.animTime * 14) * 0.25 : Math.sin(state.animTime * 4) * 0.08;
  const energyColPulse = 18 + Math.sin(state.animTime * 40) * 5;
  if (state.kiPose === 'two_hand') drawArm(4, -42, -0.14, 30, true, energyColPulse);
  else if (state.kiPose === 'one_hand' && state.kiHandSide === 1) drawArm(4, -41, 0, 32, true, energyColPulse * 1.1);
  else if (state.kiPose === 'one_hand') drawArm(-6, -38, 2.4, 20, false, 0);
  else if (state.kiPose === 'dash') drawArm(-4, -38, 2.55, 22, false, 0);
  else drawArm(4, -39, 0.35 - swingGuard, 20, false, 0);

  const stride = state.kiPose === 'dash'
    ? 12
    : state.nimbus
      ? 4
      : state.kiPose === 'two_hand' || state.kiPose === 'one_hand'
        ? 9
        : state.moving
          ? Math.sin(state.animTime * 14) * 8
          : 0;
  ctx.fillStyle = hero.secondaryColor;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-12 - stride * 0.45, -18, 10, 20, 4);
  ctx.roundRect(2 + stride * 0.45, -18, 10, 20, 4);
  ctx.fill();
  ctx.stroke();

  const tg = ctx.createLinearGradient(-16, -50, 16, -18);
  tg.addColorStop(0, hero.giColor);
  tg.addColorStop(1, hero.secondaryColor);
  ctx.fillStyle = state.flashTimer > 0 ? '#FFFFFF' : tg;
  ctx.beginPath();
  ctx.roundRect(-16, -50, 32, 34, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = hero.accentColor;
  ctx.fillRect(-16, -24, 32, 6);

  ctx.fillStyle = state.flashTimer > 0 ? '#FFFFFF' : hero.skinColor;
  ctx.beginPath();
  ctx.arc(0, -60, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const hairCol = state.superSaiyan ? '#FACC15' : hero.hairColor;
  ctx.fillStyle = hairCol;
  if (hero.id === 'piccolo') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(-17, -80, 34, 15, 7);
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'frieza') {
    ctx.fillStyle = '#7E22CE';
    ctx.beginPath();
    ctx.ellipse(0, -67, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'krillin') {
    ctx.fillStyle = '#7C2D12';
    ctx.fillRect(2, -70, 2, 2);
    ctx.fillRect(7, -70, 2, 2);
    ctx.fillRect(2, -66, 2, 2);
    ctx.fillRect(7, -66, 2, 2);
  } else if (hero.id === 'android18') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.moveTo(-17, -54);
    ctx.lineTo(-16, -74);
    ctx.lineTo(0, -80);
    ctx.lineTo(17, -73);
    ctx.lineTo(18, -52);
    ctx.lineTo(11, -64);
    ctx.lineTo(-10, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'buu') {
    ctx.fillStyle = '#F472B6';
    ctx.beginPath();
    ctx.moveTo(-2, -74);
    ctx.quadraticCurveTo(4, -96, 16, -80);
    ctx.quadraticCurveTo(8, -76, 4, -72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'broly') {
    ctx.fillStyle = '#84CC16';
    ctx.beginPath();
    ctx.moveTo(-18, -62);
    ctx.lineTo(-28, -76);
    ctx.lineTo(-14, -84);
    ctx.lineTo(-8, -100);
    ctx.lineTo(4, -86);
    ctx.lineTo(18, -98);
    ctx.lineTo(16, -78);
    ctx.lineTo(28, -70);
    ctx.lineTo(16, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'vegeta') {
    ctx.beginPath();
    ctx.moveTo(-15, -64);
    ctx.lineTo(-10, -90);
    ctx.lineTo(0, -96);
    ctx.lineTo(10, -88);
    ctx.lineTo(15, -64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hero.id === 'trunks') {
    ctx.beginPath();
    ctx.moveTo(-16, -60);
    ctx.lineTo(-14, -79);
    ctx.lineTo(0, -82);
    ctx.lineTo(15, -77);
    ctx.lineTo(16, -60);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-16, -62);
    ctx.lineTo(-24, -72);
    ctx.lineTo(-12, -76);
    ctx.lineTo(-8, -92);
    ctx.lineTo(2, -80);
    ctx.lineTo(16, -90);
    ctx.lineTo(14, -74);
    ctx.lineTo(24, -68);
    ctx.lineTo(15, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.fillStyle = hero.id === 'broly' ? '#FEF08A' : state.superSaiyan ? '#22D3EE' : '#09090B';
  ctx.fillRect(3, -63, 4, 4);
  ctx.fillRect(10, -63, 4, 4);

  if (state.kiPose === 'two_hand') {
    drawArm(6, -34, 0.14, 30, true, energyColPulse * 1.25);
    ctx.strokeStyle = state.superSaiyan ? '#FEF08A' : '#FFFFFF';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(42, -37, 8, Math.max(4, 22 + Math.sin(state.animTime * 45) * 4), 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (state.kiPose === 'one_hand' && state.kiHandSide === 0) {
    drawArm(6, -35, -0.05, 34, true, energyColPulse * 1.15);
  } else if (state.kiPose === 'one_hand') {
    drawArm(-4, -34, 2.3, 20, false, 0);
  } else if (state.kiPose === 'dash') {
    drawArm(-2, -34, 2.35, 23, true, 12);
  } else if (state.attackTimer > 0) {
    drawArm(6, -35, -0.25 + state.comboStep * 0.18, 30, true, 14);
  } else {
    drawArm(-2, -35, 0.45 + swingGuard, 21, false, 0);
  }

  ctx.save();
  ctx.translate(10, -34);
  const swing = state.attackTimer > 0 ? -1.45 + state.comboStep * 0.55 : -0.45;
  ctx.rotate(swing);
  if (weapon.id === 'power_pole') {
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    ctx.fillRect(0, -4, 52, 8);
    ctx.strokeRect(0, -4, 52, 8);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(46, -4, 6, 8);
  } else if (weapon.id === 'z_sword') {
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(42, -3);
    ctx.lineTo(54, 0);
    ctx.lineTo(42, 3);
    ctx.lineTo(0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-4, -9, 6, 18);
  } else if (weapon.id === 'destructo_disc') {
    ctx.strokeStyle = '#FEF08A';
    ctx.fillStyle = 'rgba(245,158,11,0.75)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(24, 0, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.restore();

  if (state.attackTimer > 0) {
    const p = state.attackTimer / 0.24;
    ctx.save();
    ctx.translate(state.x, state.y - 26 + bob);
    ctx.rotate(state.facingAngle);
    ctx.globalAlpha = Math.min(1, p * 1.4);
    ctx.strokeStyle = state.superSaiyan ? '#FEF08A' : weapon.glowColor;
    ctx.shadowColor = weapon.color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = 10 + state.comboStep * 3;
    ctx.beginPath();
    ctx.arc(0, 0, 56 + weapon.rangeBonus * 0.65 + state.comboStep * 8, -1.0, 1.0);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawDbzEnemy25d(
  ctx: CanvasRenderingContext2D,
  e: DbzActiveEnemy,
  t: number
): void {
  const safeT = Math.max(0, t);
  if (e.telegraphTimer > 0) {
    ctx.save();
    ctx.fillStyle = 'rgba(239,68,68,0.24)';
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(e.telegraphX, e.telegraphY, e.telegraphR, e.telegraphR * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(e.x, e.y);

  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath();
  ctx.ellipse(0, 8, e.radius * 1.15, e.radius * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  if (e.isBoss && e.enraged) {
    const r = e.radius * 1.9 + Math.sin(safeT * 20) * 8;
    const g = ctx.createRadialGradient(0, -e.radius, 6, 0, -e.radius, r);
    g.addColorStop(0, 'rgba(239,68,68,0.68)');
    g.addColorStop(1, 'rgba(239,68,68,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -e.radius, r, 0, Math.PI * 2);
    ctx.fill();
    drawLightningRing(ctx, 0, -e.radius, e.radius * 1.5, '#FCA5A5', safeT);
  }

  const s = e.isBoss ? 1.72 : e.isTitan ? 1.92 : 1;
  ctx.scale(s, s);
  const floatY = e.kind === 'mecha_sniper' || e.kind === 'titan_wyvern'
    ? -24 + Math.sin(safeT * 6 + e.x) * 8
    : Math.sin(safeT * 6 + e.x) * -2.5;
  ctx.translate(0, floatY);

  const bodyCol = e.flashTimer > 0 ? '#FFFFFF' : e.color;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2.4;

  if (e.kind === 'titan_balrog') {
    // Huge LOTR Balrog Flame-Daemon Titan!
    const wg = Math.sin(safeT * 8 + e.x) * 10;
    ctx.fillStyle = 'rgba(127,29,29,0.85)';
    ctx.beginPath();
    ctx.moveTo(-14, -46); ctx.lineTo(-56, -78 + wg); ctx.lineTo(-42, -22); ctx.closePath();
    ctx.moveTo(14, -46); ctx.lineTo(56, -78 + wg); ctx.lineTo(42, -22); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-24, -58, 48, 52, 12);
    ctx.fill();
    ctx.stroke();
    // Blazing molten ribs
    ctx.fillStyle = '#FB923C';
    ctx.fillRect(-14, -46, 28, 6);
    ctx.fillRect(-10, -34, 20, 6);
    // Horned demon skull
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.arc(0, -68, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-12, -78); ctx.quadraticCurveTo(-30, -104, -18, -110); ctx.lineTo(-6, -82);
    ctx.moveTo(12, -78); ctx.quadraticCurveTo(30, -104, 18, -110); ctx.lineTo(6, -82);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(-7, -71, 5, 4);
    ctx.fillRect(3, -71, 5, 4);
  } else if (e.kind === 'titan_troll') {
    // Towering LOTR Olog-hai Armored War Troll with giant spiked club!
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-28, -62, 56, 56, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-26, -56, 16, 18);
    ctx.fillRect(10, -56, 16, 18);
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.arc(0, -70, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Giant iron club
    ctx.fillStyle = '#475569';
    ctx.save();
    ctx.translate(28, -36);
    ctx.rotate(Math.sin(safeT * 5) * 0.25);
    ctx.fillRect(-6, -52, 14, 54);
    ctx.strokeRect(-6, -52, 14, 54);
    ctx.restore();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-6, -73, 4, 4);
    ctx.fillRect(3, -73, 4, 4);
  } else if (e.kind === 'titan_wyvern') {
    // LOTR Shadow Fell-Wyvern dragon with flapping wings!
    const flap = Math.sin(safeT * 9) * 18;
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-12, -32); ctx.lineTo(-64, -56 + flap); ctx.lineTo(-34, -14); ctx.closePath();
    ctx.moveTo(12, -32); ctx.lineTo(64, -56 + flap); ctx.lineTo(34, -14); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -30, 18, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-12, -52); ctx.lineTo(0, -78); ctx.lineTo(12, -52);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E879F9';
    ctx.fillRect(-6, -62, 4, 4);
    ctx.fillRect(3, -62, 4, 4);
  } else if (e.kind === 'titan_ent') {
    // Ancient Ironwood Ent Forest Colossus!
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-22, -74, 44, 70, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.ellipse(-18, -76, 22, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(18, -78, 20, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -90, 26, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#86EFAC';
    ctx.fillRect(-8, -56, 5, 5);
    ctx.fillRect(4, -56, 5, 5);
  } else if (e.kind === 'orc_raider') {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-16, -46, 32, 38, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#71717A';
    ctx.beginPath();
    ctx.arc(0, -54, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-6, -57, 4, 4);
    ctx.fillRect(3, -57, 4, 4);
    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(14, -44, 6, 28);
  } else if (e.kind === 'crystal_wraith') {
    // Hooded Nazgul / Ring Wraith
    ctx.fillStyle = '#09090B';
    ctx.strokeStyle = e.accentColor;
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.lineTo(-20, -4);
    ctx.lineTo(20, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.accentColor;
    ctx.fillRect(-6, -54, 4, 3);
    ctx.fillRect(2, -54, 4, 3);
  } else if (e.kind === 'dino_beast') {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-26, -16);
    ctx.lineTo(-48, -28 + Math.sin(safeT * 6) * 4);
    ctx.lineTo(-22, -36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, -28, 28, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.accentColor;
    ctx.beginPath();
    ctx.moveTo(-14, -48); ctx.lineTo(-6, -62); ctx.lineTo(2, -48);
    ctx.moveTo(2, -48); ctx.lineTo(10, -60); ctx.lineTo(16, -46);
    ctx.fill();
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(12, -56, 26, 20, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(26, -50, 5, 5);
  } else if (e.kind === 'namek_golem') {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-28, -56, 56, 48, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.accentColor;
    ctx.beginPath();
    ctx.arc(0, -34, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-38, -52, 16, 30, 6);
    ctx.roundRect(22, -52, 16, 30, 6);
    ctx.fill();
    ctx.stroke();
  } else if (e.kind === 'lava_slime') {
    const sq = 1 + Math.sin(safeT * 10 + e.x) * 0.1;
    const lg = ctx.createRadialGradient(0, -18, 4, 0, -16, 26);
    lg.addColorStop(0, '#FEF08A');
    lg.addColorStop(0.55, bodyCol);
    lg.addColorStop(1, '#7C2D12');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.ellipse(0, -16, 22 * sq, 20 / sq, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-7, -21, 5, 5);
    ctx.fillRect(3, -21, 5, 5);
  } else if (e.kind === 'mecha_sniper') {
    ctx.strokeStyle = e.accentColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -24, 24, 10, safeT * 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.strokeStyle = '#09090B';
    ctx.beginPath();
    ctx.arc(0, -24, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -24, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'void_knight') {
    ctx.fillStyle = '#4C1D95';
    ctx.beginPath();
    ctx.moveTo(-16, -54); ctx.lineTo(-28, -4); ctx.lineTo(18, -6); ctx.lineTo(16, -54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-18, -54, 36, 42, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -64, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.accentColor;
    ctx.beginPath();
    ctx.moveTo(-10, -72); ctx.lineTo(-20, -90); ctx.lineTo(-4, -76);
    ctx.moveTo(10, -72); ctx.lineTo(20, -90); ctx.lineTo(4, -76);
    ctx.fill();
    ctx.fillStyle = '#E879F9';
    ctx.fillRect(-7, -66, 4, 4);
    ctx.fillRect(3, -66, 4, 4);
  } else {
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-16, -46, 32, 36, 9);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.accentColor;
    ctx.fillRect(-14, -40, 28, 10);
    ctx.fillStyle = e.flashTimer > 0 ? '#FFFFFF' : e.kind === 'boss_raditz' || e.kind === 'boss_broly' ? '#FDBA74' : e.color;
    ctx.beginPath();
    ctx.arc(0, -54, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = e.enraged ? '#EF4444' : '#FEF08A';
    ctx.fillRect(-7, -57, 4, 4);
    ctx.fillRect(3, -57, 4, 4);
  }

  ctx.restore();

  if (!e.isBoss && (e.curHp < e.maxHp || e.isTitan)) {
    const bw = e.isTitan ? 76 : 46;
    const pct = Math.max(0, e.curHp / e.maxHp);
    const barY = e.isTitan ? e.y - 165 : e.y - 88;
    ctx.fillStyle = 'rgba(9,13,22,0.85)';
    ctx.fillRect(e.x - bw * 0.5, barY, bw, 7);
    ctx.fillStyle = e.isTitan ? '#FB923C' : '#EF4444';
    ctx.fillRect(e.x - bw * 0.5 + 1, barY + 1, (bw - 2) * pct, 5);
  }
}

export function drawDbzBeam25d(
  ctx: CanvasRenderingContext2D,
  b: DbzBeamObj,
  t: number
): void {
  const p = b.age / b.maxAge;
  const fade = p > 0.72 ? Math.max(0, 1 - (p - 0.72) / 0.28) : 1;
  const halfH = Math.max(0, (32 + Math.sin(t * 50) * 6) * fade);
  if (halfH <= 0.5) return;

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.globalAlpha = fade;
  ctx.fillStyle = b.color;
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 28;
  ctx.beginPath();
  ctx.roundRect(0, -halfH, b.length, halfH * 2, halfH * 0.7);
  ctx.fill();

  // Blinding core + spiral energy helix ribbons!
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(0, -halfH * 0.42, b.length, halfH * 0.84, halfH * 0.4);
  ctx.fill();

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let x = 0; x <= b.length; x += 24) {
    const yy = Math.sin(x * 0.045 - t * 34) * halfH * 0.9;
    if (x === 0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();

  // Muzzle blast flare
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, halfH * 1.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawDbzAmbientMotes(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  t: number,
  accent: string,
  weather: DbzZoneSpec['weather']
): void {
  const safeT = Math.max(0, t);
  ctx.save();

  // Subtle sunlit atmospheric diagonal light shafts
  ctx.fillStyle = weather === 'embers' ? 'rgba(251,146,60,0.05)' : weather === 'stars' ? 'rgba(129,140,248,0.07)' : 'rgba(254,240,138,0.055)';
  for (let i = 0; i < 3; i++) {
    const sx = ((i * 420 + safeT * 18) % (viewW + 400)) - 200;
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx + 130, 0);
    ctx.lineTo(sx - 60, viewH);
    ctx.lineTo(sx - 190, viewH);
    ctx.closePath();
    ctx.fill();
  }

  const count = weather === 'stars' ? 32 : 24;
  for (let i = 0; i < count; i++) {
    const speedX = weather === 'pollen' ? 18 : weather === 'spores' ? 10 : 6;
    const speedY = weather === 'embers' ? -24 : weather === 'spores' ? -12 : 8;
    const mx = (((i * 97 + safeT * (speedX + (i % 5) * 4)) % (viewW + 40)) + viewW + 40) % (viewW + 40) - 20;
    const my = (((i * 61 + safeT * (speedY + (i % 4) * 3)) % (viewH + 40)) + viewH + 40) % (viewH + 40) - 20;
    const a = 0.25 + Math.sin(safeT * 3.2 + i) * 0.22;
    ctx.globalAlpha = Math.max(0.06, a);
    ctx.fillStyle =
      weather === 'embers' ? (i % 2 === 0 ? '#FB923C' : '#FEF08A')
      : weather === 'spores' ? (i % 2 === 0 ? '#5EEAD4' : '#86EFAC')
      : weather === 'stars' ? '#FFFFFF'
      : (i % 2 === 0 ? '#FEF08A' : accent);
    ctx.beginPath();
    ctx.arc(mx, my, 2 + (i % 3) * 0.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawDragonRadarPointer(
  ctx: CanvasRenderingContext2D,
  targetWorldX: number,
  targetWorldY: number,
  camX: number,
  camY: number,
  camZoom: number,
  viewW: number,
  viewH: number,
  label: string,
  color = '#FACC15'
): void {
  const sx = (targetWorldX - camX) * camZoom;
  const sy = (targetWorldY - camY) * camZoom;
  if (sx > 48 && sx < viewW - 48 && sy > 48 && sy < viewH - 48) return;

  const cx = viewW * 0.5;
  const cy = viewH * 0.5;
  const ang = Math.atan2(sy - cy, sx - cx);
  const pad = 48;
  const ex = Math.max(pad, Math.min(viewW - pad, cx + Math.cos(ang) * (viewW * 0.44)));
  const ey = Math.max(84, Math.min(viewH - pad, cy + Math.sin(ang) * (viewH * 0.42)));

  ctx.save();
  ctx.translate(ex, ey);
  ctx.save();
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#09090B';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-9, -9);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-9, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  drawWorldHintPill(ctx, label, 0, 22, color);
  ctx.restore();
}

export function drawDbzMinimap(
  ctx: CanvasRenderingContext2D,
  zone: DbzZoneSpec,
  playerX: number,
  playerY: number,
  playerFacing: number,
  enemies: DbzActiveEnemy[],
  balls: DbzDragonBallSpot[],
  switches: DbzPuzzleSwitchSpec[],
  activatedIds: string[],
  metNpcs: string[],
  waypoint: { x: number; y: number } | null,
  viewW: number,
  isAr: boolean
): void {
  const mw = 172;
  const mh = 122;
  const mx = viewW - mw - 14;
  const my = 14;
  const sx = mw / zone.width;
  const sy = mh / zone.height;

  ctx.save();
  ctx.fillStyle = 'rgba(9,13,22,0.88)';
  ctx.strokeStyle = 'rgba(250,204,21,0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 10);
  ctx.fill();
  ctx.stroke();

  // Road lines from zone data
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  for (const r of zone.roads) {
    ctx.lineWidth = Math.max(1.2, r.width * sx);
    ctx.beginPath();
    ctx.moveTo(mx + r.x1 * sx, my + r.y1 * sy);
    ctx.lineTo(mx + r.x2 * sx, my + r.y2 * sy);
    ctx.stroke();
  }

  for (const p of zone.props) {
    if (p.kind === 'shrine') {
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(mx + p.x * sx - 2.2, my + p.y * sy - 2.2, 4.4, 4.4);
    } else if (p.kind === 'chest' && p.sealedByPuzzle) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(mx + p.x * sx - 2.5, my + p.y * sy - 2.5, 5, 5);
    }
  }

  for (const sw of switches) {
    ctx.fillStyle = activatedIds.includes(sw.id) ? '#4ADE80' : '#22D3EE';
    ctx.fillRect(mx + sw.x * sx - 1.5, my + sw.y * sy - 1.5, 3, 3);
  }

  // Required Story NPCs on radar (bright magenta/amber unvisited, green met)
  for (const n of zone.npcs) {
    const met = metNpcs.includes(n.id);
    ctx.fillStyle = met ? '#4ADE80' : '#F472B6';
    ctx.beginPath();
    ctx.arc(mx + n.x * sx, my + n.y * sy, met ? 2.5 : 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (waypoint) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(mx + waypoint.x * sx, my + waypoint.y * sy, 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#FACC15';
  for (const b of balls) {
    ctx.beginPath();
    ctx.arc(mx + b.x * sx, my + b.y * sy, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const e of enemies) {
    if (!e.isBoss && Math.hypot(e.x - playerX, e.y - playerY) > 4800) continue;
    ctx.fillStyle = e.isBoss ? '#EF4444' : '#FB7185';
    ctx.beginPath();
    ctx.arc(mx + e.x * sx, my + e.y * sy, e.isBoss ? 4.4 : 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.translate(mx + playerX * sx, my + playerY * sy);
  ctx.rotate(playerFacing);
  ctx.fillStyle = '#38BDF8';
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(6.5, 0);
  ctx.lineTo(-4.5, -4);
  ctx.lineTo(-2.5, 0);
  ctx.lineTo(-4.5, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '800 9px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isAr ? 'ش' : 'N', mx + mw * 0.5, my + 10);
  ctx.fillText(isAr ? 'ج' : 'S', mx + mw * 0.5, my + mh - 4);
  ctx.fillText(isAr ? 'ق' : 'E', mx + mw - 8, my + mh * 0.5 + 3);
  ctx.fillText(isAr ? 'غ' : 'W', mx + 8, my + mh * 0.5 + 3);

  ctx.fillStyle = 'rgba(9,13,22,0.88)';
  ctx.beginPath();
  ctx.roundRect(mx + mw * 0.5 - 40, my + mh + 4, 80, 17, 6);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillText(isAr ? '[M] الخريطة' : '[M] Map', mx + mw * 0.5, my + mh + 15);
  ctx.restore();
}
