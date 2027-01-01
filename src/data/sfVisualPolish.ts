import { ArenaStageSpec } from '../types/streetFighter';

/**
 * High-craft 2D fighting game lighting, contact shadows, dynamic camera FX,
 * radial anime speedlines, motion-trail slash arcs, and foreground bokeh depth.
 */

export function drawStageGroundShadowAndGlow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  floorY: number,
  glowColor: string,
  intensity: number,
  isAirborne: boolean
): void {
  const height = Math.max(0, floorY - y);
  const scale = Math.max(0.45, 1 - height / 340);

  ctx.save();

  // Dynamic colored energy bounce light cast onto the stone floor
  if (intensity > 0.04) {
    const radX = (74 + intensity * 46) * scale;
    const radY = (14 + intensity * 9) * scale;
    const bounce = ctx.createRadialGradient(x, floorY + 2, 4, x, floorY + 2, radX);
    bounce.addColorStop(0, glowColor);
    bounce.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = Math.min(0.68, intensity * 0.55) * scale;
    ctx.fillStyle = bounce;
    ctx.beginPath();
    ctx.ellipse(x, floorY + 2, radX, radY, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Grounded elliptical contact shadow beneath fighter feet
  ctx.globalAlpha = (isAirborne ? 0.3 : 0.52) * scale;
  const shadowGrad = ctx.createRadialGradient(x, floorY + 3, 2, x, floorY + 3, 56 * scale);
  shadowGrad.addColorStop(0, 'rgba(0,0,0,0.88)');
  shadowGrad.addColorStop(0.65, 'rgba(0,0,0,0.42)');
  shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(x, floorY + 3, 56 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawSuperReadySparks(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  color: string
): void {
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const phase = (t * 1.9 + i * 0.17) % 1;
    const px = x + Math.sin(t * 4.5 + i * 2.1) * (28 + phase * 18);
    const py = y - 10 - phase * 145;
    const alpha = Math.sin(phase * Math.PI) * 0.88;
    const r = 2 + (1 - phase) * 2.5;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = i % 2 === 0 ? '#FFFFFF' : color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawAttackSlashArc(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  pose: string,
  progress: number,
  color: string
): void {
  if (progress <= 0 || progress >= 1) return;
  if (pose !== 'punch' && pose !== 'kick' && pose !== 'special' && pose !== 'super') {
    return;
  }

  const alpha = Math.sin(progress * Math.PI) * 0.82;
  if (alpha <= 0.03) return;

  ctx.save();
  ctx.translate(x + facing * 18, y - (pose === 'kick' ? 56 : 92));
  ctx.scale(facing, 1);
  ctx.globalAlpha = alpha;

  const isHeavy = pose === 'special' || pose === 'super';
  const radius = pose === 'super' ? 88 : pose === 'special' ? 76 : pose === 'kick' ? 68 : 56;
  const startA = pose === 'kick' ? 0.55 - progress * 0.8 : -1.05 + progress * 0.6;
  const endA = pose === 'kick' ? -0.95 - progress * 0.45 : 0.72 + progress * 0.42;

  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = isHeavy ? 22 : 12;
  ctx.lineWidth = (isHeavy ? 18 : 11) * (1 - progress * 0.45);
  ctx.beginPath();
  ctx.arc(0, 0, radius, Math.min(startA, endA), Math.max(startA, endA));
  ctx.stroke();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = (isHeavy ? 6.5 : 4) * (1 - progress * 0.5);
  ctx.beginPath();
  ctx.arc(0, 0, radius, Math.min(startA, endA), Math.max(startA, endA));
  ctx.stroke();

  ctx.restore();
}

export function drawAnimeSpeedLines(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  t: number,
  intensity: number,
  color = '#FFFFFF'
): void {
  if (intensity <= 0.02) return;
  const cx = W * 0.5;
  const cy = H * 0.46;
  const rays = 36;

  ctx.save();
  ctx.globalAlpha = Math.min(0.65, intensity * 0.58);
  ctx.fillStyle = color;
  for (let i = 0; i < rays; i++) {
    const jitter = Math.sin(t * 48 + i * 7.3);
    if (jitter < -0.15) continue;
    const ang = (Math.PI * 2 * i) / rays + Math.sin(t * 14 + i) * 0.025;
    const innerR = 190 + ((i * 53 + Math.floor(t * 28) * 19) % 140);
    const outerR = Math.hypot(W, H) * 0.65;
    const spread = 0.014 + (Math.abs(jitter) * 0.018);

    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * innerR, cy + Math.sin(ang) * innerR);
    ctx.lineTo(cx + Math.cos(ang - spread) * outerR, cy + Math.sin(ang - spread) * outerR);
    ctx.lineTo(cx + Math.cos(ang + spread) * outerR, cy + Math.sin(ang + spread) * outerR);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawImpactFlash(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  alpha: number,
  color = '#FFFFFF'
): void {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = Math.min(0.46, alpha);
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export function drawAmbientForegroundFX(
  ctx: CanvasRenderingContext2D,
  stage: ArenaStageSpec,
  W: number,
  H: number,
  floorY: number,
  t: number
): void {
  ctx.save();

  // Warm / cool atmospheric floor sheen reflection
  const sheen = ctx.createLinearGradient(0, floorY, 0, H);
  sheen.addColorStop(0, 'rgba(255,255,255,0.09)');
  sheen.addColorStop(0.28, 'rgba(255,255,255,0.02)');
  sheen.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, floorY, W, H - floorY);

  // Foreground out-of-focus bokeh particles drifting across bottom edge
  const isIce = stage.id === 'lin_kuei_temple' || stage.id === 'the_pit_bridge';
  const isSakura = stage.id === 'suzaku_rooftop' || stage.id === 'china_market';
  const bokehCol = isIce ? '#7DD3FC' : isSakura ? '#FDA4AF' : stage.accentColor;

  for (let i = 0; i < 8; i++) {
    const seed = i * 149.3;
    const bx = ((seed + t * (16 + (i % 3) * 9)) % (W + 120)) - 60;
    const by =
      isIce || isSakura
        ? ((seed * 1.4 + t * (22 + (i % 2) * 14)) % (H + 40)) - 20
        : H - ((seed * 1.2 + t * (34 + (i % 3) * 12)) % (H * 0.72));
    const br = 6 + (i % 4) * 5;
    const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    bg.addColorStop(0, bokehCol);
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.22 + Math.sin(t * 2.2 + i) * 0.08;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle cinematic edge vignette framing the fighters without muting vibrancy
  ctx.globalAlpha = 1;
  const vig = ctx.createRadialGradient(
    W * 0.5,
    H * 0.48,
    W * 0.34,
    W * 0.5,
    H * 0.5,
    W * 0.66
  );
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(4,6,12,0.44)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  ctx.restore();
}
