/**
 * Dragon Ball Z & Street Fighter Arcade Combat VFX Renderer
 * Draws Super Saiyan Ki Charge aura, levitating rocks, jagged SSJ2 lightning,
 * massive Kamehameha energy beam, Spirit Bomb (Genki Dama), Instant Transmission
 * mirage flash, ground shockwave craters, and bold arcade callouts (COUNTER/PARRY/DRIVE IMPACT).
 */

export interface KamehamehaBeamObj {
  owner: 1 | 2;
  x: number;
  y: number;
  dir: 1 | -1;
  color: string;
  coreColor: string;
  age: number;
  maxAge: number;
  hitTicks: number;
  maxLength: number;
}

export interface SpiritBombObj {
  owner: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  targetRadius: number;
  age: number;
  maxAge: number;
  exploded: boolean;
}

export interface ShockwaveRingObj {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
  maxRadius: number;
  flatY?: boolean;
}

export interface TeleportAfterimageObj {
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
}

export interface CombatCalloutObj {
  text: string;
  x: number;
  y: number;
  color: string;
  age: number;
  maxAge: number;
  size?: number;
}

export interface KiOrbObj {
  owner: 1 | 2;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  age: number;
  originX: number;
}

/**
 * Iconic Super Saiyan golden plasma aura + rising ground rocks + SSJ2 crackling lightning!
 */
export function drawSuperSaiyanAura(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  floorY: number,
  t: number,
  intensity = 1,
  variant: 'gold' | 'blue' | 'ultra' = 'gold'
): void {
  const outerCol =
    variant === 'blue' ? '#0EA5E9' : variant === 'ultra' ? '#E0F2FE' : '#F59E0B';
  const midCol =
    variant === 'blue' ? '#38BDF8' : variant === 'ultra' ? '#93C5FD' : '#FDE047';
  const coreCol = '#FFFFFF';

  ctx.save();

  // Rising ground dust & crater shock ring
  const ringR = 54 + Math.sin(t * 20) * 10;
  const gGrad = ctx.createRadialGradient(x, floorY + 2, 10, x, floorY + 2, ringR * 1.4);
  gGrad.addColorStop(0, variant === 'blue' ? 'rgba(56,189,248,0.55)' : 'rgba(250,204,21,0.58)');
  gGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gGrad;
  ctx.beginPath();
  ctx.ellipse(x, floorY + 2, ringR * 1.4, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layered jagged upward Ki flame tongues
  for (let layer = 0; layer < 2; layer++) {
    ctx.fillStyle = layer === 0 ? outerCol : midCol;
    ctx.globalAlpha = (layer === 0 ? 0.56 : 0.72) * Math.min(1, intensity);
    ctx.beginPath();
    const baseW = (layer === 0 ? 52 : 36) * (0.95 + Math.sin(t * 26) * 0.1);
    const height = (layer === 0 ? 196 : 162) * (0.9 + Math.cos(t * 22) * 0.1);
    ctx.moveTo(x - baseW, y + 4);
    const spikes = 7;
    for (let i = 0; i <= spikes; i++) {
      const f = i / spikes;
      const sx = x - baseW + f * baseW * 2;
      const bell = Math.sin(f * Math.PI);
      const jitter = Math.sin(t * 36 + i * 2.7 + layer * 4) * 22;
      const sy = y - height * bell - 24 + jitter;
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(x + baseW, y + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Hot white vertical power pillar flash
  ctx.globalAlpha = 0.25 * Math.min(1, intensity);
  const beam = ctx.createLinearGradient(x - 24, y, x + 24, y);
  beam.addColorStop(0, 'rgba(255,255,255,0)');
  beam.addColorStop(0.5, coreCol);
  beam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(x - 24, y - 240, 48, 245);

  // Levitating ground pebbles/rocks rising around the fighter!
  ctx.globalAlpha = 0.92;
  for (let i = 0; i < 9; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const rx = x + side * (26 + ((i * 19) % 48)) + Math.sin(t * 5 + i) * 4;
    const lift = ((t * (75 + (i % 3) * 28) + i * 32) % 150);
    const ry = floorY - lift;
    const sz = 4 + (i % 3) * 2.4;
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = midCol;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rx - sz, ry);
    ctx.lineTo(rx - sz * 0.4, ry - sz * 0.9);
    ctx.lineTo(rx + sz * 0.8, ry - sz * 0.3);
    ctx.lineTo(rx + sz * 0.5, ry + sz * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Crackling SSJ2 jagged electric lightning arcs!
  ctx.strokeStyle = variant === 'gold' ? '#67E8F9' : '#FFFFFF';
  ctx.lineWidth = 2.4;
  ctx.shadowColor = variant === 'gold' ? '#38BDF8' : midCol;
  ctx.shadowBlur = 10;
  for (let b = 0; b < 4; b++) {
    const active = Math.sin(t * 32 + b * 2.1) > 0.1;
    if (!active) continue;
    let lx = x + Math.sin(t * 17 + b * 5) * 42;
    let ly = y - 140 + (b % 2) * 32;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    for (let s = 0; s < 5; s++) {
      lx += Math.sin(t * 48 + b + s * 3) * 20;
      ly += 18 + Math.cos(t * 31 + s) * 8;
      ctx.lineTo(lx, ly);
    }
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Massive full-arena Dragon Ball KAMEHAMEHA energy beam with cupped-hand plasma sphere,
 * swirling spiral helices, white-hot core, and violent impact dome!
 */
export function drawKamehamehaBeam(
  ctx: CanvasRenderingContext2D,
  b: KamehamehaBeamObj,
  t: number
): void {
  const progress = b.age / b.maxAge;
  const fade = progress > 0.78 ? Math.max(0, 1 - (progress - 0.78) / 0.22) : 1;
  const grow = Math.min(1, progress * 7);
  const beamLen = b.maxLength * grow;
  const endX = b.x + b.dir * beamLen;
  const pulse = 1 + Math.sin(t * 52) * 0.14;
  const halfH = 34 * pulse * fade;

  ctx.save();
  ctx.globalAlpha = fade;

  // Outer electric blue energy halo
  ctx.fillStyle = b.color;
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 28;
  const startX = Math.min(b.x, endX);
  const width = Math.abs(endX - b.x);
  ctx.beginPath();
  ctx.roundRect(startX, b.y - halfH, width, halfH * 2, halfH * 0.7);
  ctx.fill();

  // Mid cyan beam shaft
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.roundRect(startX, b.y - halfH * 0.68, width, halfH * 1.36, halfH * 0.5);
  ctx.fill();

  // Blinding white-hot core
  ctx.shadowBlur = 12;
  ctx.fillStyle = b.coreColor;
  ctx.beginPath();
  ctx.roundRect(startX, b.y - halfH * 0.36, width, halfH * 0.72, halfH * 0.3);
  ctx.fill();

  // Swirling helix energy rings shooting down the beam!
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  for (let i = 0; i < 7; i++) {
    const f = ((i / 7) + t * 4.2) % 1;
    const rx = b.x + b.dir * beamLen * f;
    ctx.globalAlpha = fade * (0.45 + 0.5 * (1 - f));
    ctx.beginPath();
    ctx.ellipse(rx, b.y, 11, halfH * 1.24, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crackling electric plasma arcs snaking along the Kamehameha shaft!
  ctx.globalAlpha = fade * 0.92;
  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 2.4;
  ctx.shadowColor = '#38BDF8';
  ctx.shadowBlur = 14;
  for (let arc = 0; arc < 2; arc++) {
    ctx.beginPath();
    const steps = 10;
    for (let s = 0; s <= steps; s++) {
      const f = s / steps;
      const ax = b.x + b.dir * beamLen * f;
      const wave =
        Math.sin(t * 46 + s * 2.4 + arc * Math.PI) *
        halfH *
        (arc === 0 ? 1.05 : -1.05) *
        Math.sin(f * Math.PI);
      const ay = b.y + wave;
      if (s === 0) ctx.moveTo(ax, ay);
      else ctx.lineTo(ax, ay);
    }
    ctx.stroke();
  }

  // Swept wind pressure flare cone behind the cupped hands
  ctx.globalAlpha = fade * 0.42;
  const coneGrad = ctx.createLinearGradient(b.x - b.dir * 38, b.y, b.x + b.dir * 75, b.y);
  coneGrad.addColorStop(0, 'rgba(56,189,248,0)');
  coneGrad.addColorStop(1, '#BAE6FD');
  ctx.fillStyle = coneGrad;
  ctx.beginPath();
  ctx.moveTo(b.x - b.dir * 26, b.y - halfH * 1.85);
  ctx.lineTo(b.x + b.dir * 70, b.y - halfH * 0.72);
  ctx.lineTo(b.x + b.dir * 70, b.y + halfH * 0.72);
  ctx.lineTo(b.x - b.dir * 26, b.y + halfH * 1.85);
  ctx.closePath();
  ctx.fill();

  // Cupped-hands origin sphere
  ctx.globalAlpha = fade;
  const orbR = 52 * pulse;
  const oGrad = ctx.createRadialGradient(b.x, b.y, 4, b.x, b.y, orbR);
  oGrad.addColorStop(0, '#FFFFFF');
  oGrad.addColorStop(0.5, '#7DD3FC');
  oGrad.addColorStop(1, 'rgba(14,165,233,0)');
  ctx.fillStyle = oGrad;
  ctx.beginPath();
  ctx.arc(b.x, b.y, orbR, 0, Math.PI * 2);
  ctx.fill();

  // Impact cap dome flare at beam tip with starburst cross
  const tipR = 64 * pulse;
  const tGrad = ctx.createRadialGradient(endX, b.y, 6, endX, b.y, tipR);
  tGrad.addColorStop(0, '#FFFFFF');
  tGrad.addColorStop(0.45, '#38BDF8');
  tGrad.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = tGrad;
  ctx.beginPath();
  ctx.arc(endX, b.y, tipR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(endX - tipR * 1.15, b.y);
  ctx.lineTo(endX + tipR * 1.15, b.y);
  ctx.moveTo(endX, b.y - tipR * 1.15);
  ctx.lineTo(endX, b.y + tipR * 1.15);
  ctx.stroke();

  ctx.restore();
}

/**
 * Colossal Spirit Bomb (Genki Dama) sphere pulling radiant energy from across the sky!
 */
export function drawSpiritBomb(
  ctx: CanvasRenderingContext2D,
  sb: SpiritBombObj,
  t: number
): void {
  ctx.save();
  const r = sb.radius * (1 + Math.sin(t * 28) * 0.05);

  // Converging spirit rays pulled into the orb while charging
  if (!sb.exploded) {
    ctx.strokeStyle = 'rgba(224,242,254,0.55)';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 10; i++) {
      const ang = (Math.PI * 2 * i) / 10 + t * 1.4;
      const distIn = r + 10;
      const distOut = r + 52 + ((t * 140 + i * 23) % 60);
      ctx.beginPath();
      ctx.moveTo(sb.x + Math.cos(ang) * distOut, sb.y + Math.sin(ang) * distOut);
      ctx.lineTo(sb.x + Math.cos(ang) * distIn, sb.y + Math.sin(ang) * distIn);
      ctx.stroke();
    }
  }

  const grad = ctx.createRadialGradient(sb.x, sb.y, r * 0.12, sb.x, sb.y, r * 1.4);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.38, '#E0F2FE');
  grad.addColorStop(0.68, '#38BDF8');
  grad.addColorStop(0.86, '#0284C7');
  grad.addColorStop(1, 'rgba(2,132,199,0)');
  ctx.fillStyle = grad;
  ctx.shadowColor = '#38BDF8';
  ctx.shadowBlur = 40;
  ctx.beginPath();
  ctx.arc(sb.x, sb.y, r * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Rotating orbital plasma bands encircling the Genki Dama
  ctx.strokeStyle = 'rgba(255,255,255,0.82)';
  ctx.lineWidth = 2.6;
  for (let band = 0; band < 3; band++) {
    ctx.save();
    ctx.translate(sb.x, sb.y);
    ctx.rotate(t * (2.2 + band * 0.7) + band * 1.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.02, r * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(sb.x, sb.y, r * 0.85, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

/**
 * Rapid-fire golden Dragon Ball Ki Blast orb with speed comet tail.
 */
export function drawKiOrb(ctx: CanvasRenderingContext2D, orb: KiOrbObj): void {
  const dir = orb.vx >= 0 ? 1 : -1;
  ctx.save();
  const tail = ctx.createLinearGradient(orb.x - dir * 48, orb.y, orb.x, orb.y);
  tail.addColorStop(0, 'rgba(250,204,21,0)');
  tail.addColorStop(1, orb.color);
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(orb.x, orb.y - 12);
  ctx.lineTo(orb.x - dir * 52, orb.y);
  ctx.lineTo(orb.x, orb.y + 12);
  ctx.closePath();
  ctx.fill();

  const g = ctx.createRadialGradient(orb.x, orb.y, 2, orb.x, orb.y, 17);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.55, orb.color);
  g.addColorStop(1, 'rgba(245,158,11,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(orb.x, orb.y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawShockwaveRing(ctx: CanvasRenderingContext2D, sw: ShockwaveRingObj): void {
  const p = sw.age / sw.maxAge;
  const eased = 1 - Math.pow(1 - p, 2);
  const r = 14 + eased * sw.maxRadius;
  const alpha = Math.max(0, 1 - p);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = sw.color;
  ctx.shadowColor = sw.color;
  ctx.shadowBlur = 16;
  ctx.lineWidth = Math.max(2, 11 * (1 - p));
  ctx.beginPath();
  if (sw.flatY) {
    ctx.ellipse(sw.x, sw.y, r, r * 0.28, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(sw.x, sw.y, r, 0, Math.PI * 2);
  }
  ctx.stroke();

  // Sharp inner blinding white blast wave
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1, 4.5 * (1 - p));
  ctx.beginPath();
  if (sw.flatY) {
    ctx.ellipse(sw.x, sw.y, r * 0.82, r * 0.22, 0, 0, Math.PI * 2);
  } else {
    ctx.arc(sw.x, sw.y, r * 0.82, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawTeleportAfterimage(
  ctx: CanvasRenderingContext2D,
  ai: TeleportAfterimageObj
): void {
  const p = ai.age / ai.maxAge;
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - p);
  // Classic DBZ Instant Transmission vanishing horizontal lines
  ctx.strokeStyle = ai.color;
  ctx.lineWidth = 3;
  for (let i = -3; i <= 3; i++) {
    const yy = ai.y - 78 + i * 18;
    const len = 36 + Math.abs(i % 2) * 26;
    ctx.beginPath();
    ctx.moveTo(ai.x - len, yy);
    ctx.lineTo(ai.x + len, yy);
    ctx.stroke();
  }
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(ai.x, ai.y - 78, 28 * (1 + p * 0.8), 64 * (1 - p * 0.4), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/**
 * Bold Capcom Street Fighter × Dragon Ball floating arcade callout
 * (e.g. COUNTER!, PARRY!, KAMEHAMEHA!, GENKI DAMA!, DRIVE IMPACT!, K.O.!)
 */
export function drawCombatCallout(ctx: CanvasRenderingContext2D, c: CombatCalloutObj): void {
  const p = c.age / c.maxAge;
  const slam = p < 0.14 ? 1.65 - (p / 0.14) * 0.65 : 1;
  const alpha = p > 0.7 ? Math.max(0, 1 - (p - 0.7) / 0.3) : 1;
  const rise = p * 42;
  const fs = (c.size ?? 24) * slam;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(c.x, c.y - rise);
  ctx.transform(1, -0.05, -0.18, 1, 0, 0);
  ctx.font = `900 ${Math.round(fs)}px system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';

  // Comic starburst backing flash during slam-in
  if (p < 0.25) {
    ctx.globalAlpha = alpha * (1 - p / 0.25) * 0.7;
    ctx.strokeStyle = c.color;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * (fs * 0.6), Math.sin(ang) * (fs * 0.35));
      ctx.lineTo(Math.cos(ang) * (fs * 1.4), Math.sin(ang) * (fs * 0.8));
      ctx.stroke();
    }
    ctx.globalAlpha = alpha;
  }

  // Deep arcade drop shadow + heavy outline + metallic gradient fill
  ctx.lineWidth = 8;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#09090B';
  ctx.strokeText(c.text, 2, 3);
  ctx.strokeText(c.text, 0, 0);

  const grad = ctx.createLinearGradient(0, -fs * 0.85, 0, fs * 0.2);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.45, c.color);
  grad.addColorStop(1, c.color);
  ctx.fillStyle = grad;
  ctx.fillText(c.text, 0, 0);
  ctx.restore();
}
