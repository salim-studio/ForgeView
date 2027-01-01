import {
  CupheadCourseHazard,
  CupheadEventObstacleSkin,
  CupheadEventVillainSkin,
  CupheadEventWeaponSkin,
  CupheadPathMonster,
  CupheadShotType,
} from '../types/cuphead';

export interface EventBulletLike {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  radius: number;
  kind: CupheadShotType | 'ex';
}

export function drawEventBulletSprite(
  ctx: CanvasRenderingContext2D,
  b: EventBulletLike,
  skin: CupheadEventWeaponSkin,
  time: number
) {
  ctx.save();
  const isEx = b.kind === 'ex';
  const spd = Math.hypot(b.vx, b.vy) || 1;
  const scale = isEx ? 1.85 : 1.0;
  const r = Math.max(isEx ? 14 : 9, b.radius * 1.25);

  // Subtle ribbon trail
  const trailLen = isEx ? 48 : 22;
  ctx.strokeStyle = skin === 'heat_vision' ? '#EF4444' : skin === 'radium_orb' ? '#10B981' : b.color;
  ctx.globalAlpha = isEx ? 0.5 : 0.28;
  ctx.lineWidth = r * 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - (b.vx / spd) * trailLen, b.y - (b.vy / spd) * trailLen);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.translate(b.x, b.y);
  const spin = time * (b.vx >= 0 ? 11 : -11);

  if (skin === 'soccer_ball') {
    ctx.rotate(spin);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Classic pentagon patch
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r * 0.42;
      const py = Math.sin(a) * r * 0.42;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42);
      ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      ctx.stroke();
    }
  } else if (skin === 'basketball') {
    ctx.rotate(spin);
    ctx.fillStyle = '#F97316';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.lineTo(r, 0);
    ctx.moveTo(0, -r);
    ctx.lineTo(0, r);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-r * 0.55, 0, r * 0.65, -0.9, 0.9);
    ctx.stroke();
  } else if (skin === 'banana_zap') {
    ctx.rotate(spin * 0.8);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0.35, Math.PI * 1.65);
    ctx.quadraticCurveTo(-r * 0.15, 0, Math.cos(0.35) * r * 1.15, Math.sin(0.35) * r * 1.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#713F12';
    ctx.fillRect(-r * 0.25, -r * 1.2, 4, 4);
  } else if (skin === 'music_note') {
    ctx.rotate(Math.sin(time * 16 + b.x * 0.05) * 0.25);
    ctx.fillStyle = isEx ? '#FACC15' : '#8B5CF6';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-2 * scale, 4 * scale, 6.5 * scale, 4.8 * scale, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 2.6 * Math.min(1.5, scale);
    ctx.beginPath();
    ctx.moveTo(3 * scale, 3 * scale);
    ctx.lineTo(3 * scale, -11 * scale);
    ctx.quadraticCurveTo(10 * scale, -9 * scale, 9 * scale, -2 * scale);
    ctx.stroke();
  } else if (skin === 'batarang') {
    ctx.rotate(spin * 1.3);
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -5 * scale);
    ctx.lineTo(13 * scale, -9 * scale);
    ctx.quadraticCurveTo(8 * scale, 2 * scale, 3 * scale, 6 * scale);
    ctx.lineTo(0, 2 * scale);
    ctx.lineTo(-3 * scale, 6 * scale);
    ctx.quadraticCurveTo(-8 * scale, 2 * scale, -13 * scale, -9 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (skin === 'lightning_bolt') {
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-12 * scale, -3 * scale);
    ctx.lineTo(-1 * scale, -7 * scale);
    ctx.lineTo(-3 * scale, 0);
    ctx.lineTo(13 * scale, -2 * scale);
    ctx.lineTo(1 * scale, 7 * scale);
    ctx.lineTo(3 * scale, 1 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (skin === 'heat_vision') {
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.9, r * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.35, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'teddy_toss') {
    ctx.rotate(spin * 0.65);
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 1.8;
    // ears
    ctx.beginPath();
    ctx.arc(-6 * scale, -6 * scale, 3.6 * scale, 0, Math.PI * 2);
    ctx.arc(6 * scale, -6 * scale, 3.6 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // head
    ctx.beginPath();
    ctx.arc(0, 0, 7.5 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // muzzle
    ctx.fillStyle = '#FDE68A';
    ctx.beginPath();
    ctx.ellipse(0, 2 * scale, 3.8 * scale, 2.8 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'formula_e') {
    ctx.fillStyle = '#15803D';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(-12 * scale, -8 * scale, 24 * scale, 16 * scale, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.round(9 * scale)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E=mc²', 0, 0.5);
  } else if (skin === 'radium_orb') {
    ctx.shadowColor = '#10B981';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = '#065F46';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ECFDF5';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.25, r * 0.42, spin * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  } else if (skin === 'ai_chip') {
    ctx.rotate(spin * 0.6);
    // Gold pins
    ctx.fillStyle = '#FACC15';
    for (let p = -1; p <= 1; p++) {
      ctx.fillRect(p * 6 - 1.5, -r * 1.15, 3, r * 2.3);
      ctx.fillRect(-r * 1.15, p * 6 - 1.5, r * 2.3, 3);
    }
    // Silicon body
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.fillRect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
    ctx.strokeRect(-r * 0.78, -r * 0.78, r * 1.56, r * 1.56);
    ctx.fillStyle = '#22D3EE';
    ctx.font = `bold ${Math.round(7.5 * scale)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AI', 0, 0.5);
  } else if (skin === 'law_scroll') {
    ctx.rotate(Math.atan2(b.vy, b.vx) * 0.4 + Math.sin(time * 10) * 0.15);
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-12 * scale, -7 * scale, 24 * scale, 14 * scale, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-5 * scale, -2.5 * scale, 10 * scale, 5 * scale);
  } else if (skin === 'tariff_stamp') {
    ctx.rotate(spin * 0.75);
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 1.8;
    ctx.fillRect(-12 * scale, -7 * scale, 24 * scale, 14 * scale);
    ctx.strokeRect(-12 * scale, -7 * scale, 24 * scale, 14 * scale);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.round(7.5 * scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LAW', 0, 0.5);
  } else if (skin === 'precision_beacon') {
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(15 * scale, 0);
    ctx.lineTo(-9 * scale, -7 * scale);
    ctx.lineTo(-5 * scale, 0);
    ctx.lineTo(-9 * scale, 7 * scale);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pulsing cyan target ring
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(2 * scale, 0, (5 + Math.sin(time * 22) * 1.6) * scale, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // golden_star
    ctx.rotate(spin * 0.8);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 1.22 : r * 0.52;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawEventVillainSprite(
  ctx: CanvasRenderingContext2D,
  m: CupheadPathMonster,
  time: number,
  skin: CupheadEventVillainSkin,
  hitFlash: number
) {
  ctx.save();
  ctx.translate(m.x, m.y);
  const eliteScale = m.elite ? 1.28 : 1.0;
  ctx.scale(eliteScale, eliteScale);
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';

  const variant = Math.abs(Math.floor(m.patrolMinX + m.maxHp)) % 3;
  const hop = Math.abs(Math.sin(time * 7 + m.x * 0.04)) * 5;
  const flash = hitFlash > 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(20,17,15,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (skin === 'banana_army') {
    ctx.translate(0, -hop);
    // 3 banana types: Ninja (0), Rotten (1), King (2)
    const bodyColor = flash
      ? '#FFFFFF'
      : variant === 1
        ? '#A16207'
        : '#FACC15';
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    ctx.moveTo(-4, -44);
    ctx.quadraticCurveTo(-22, -24, -14, -2);
    ctx.quadraticCurveTo(-2, 4, 10, -2);
    ctx.quadraticCurveTo(22, -24, 4, -44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // brown tip
    ctx.fillStyle = '#451A03';
    ctx.fillRect(-3, -48, 6, 6);
    // Variant flair
    if (variant === 0) {
      // Ninja headband
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-13, -32, 26, 6);
      ctx.strokeRect(-13, -32, 26, 6);
    } else if (variant === 1) {
      // Rotten spots
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.arc(-6, -12, 3, 0, Math.PI * 2);
      ctx.arc(7, -20, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // King crown
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-10, -45);
      ctx.lineTo(-10, -56);
      ctx.lineTo(-4, -50);
      ctx.lineTo(0, -58);
      ctx.lineTo(4, -50);
      ctx.lineTo(10, -56);
      ctx.lineTo(10, -45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Mischievous cartoon eyes & grin
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-5, -24, 4.2, 0, Math.PI * 2);
    ctx.arc(5, -24, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14110F';
    ctx.beginPath();
    ctx.arc(-4.5, -23.5, 1.8, 0, Math.PI * 2);
    ctx.arc(5.5, -23.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -16, 6, 0.15, Math.PI - 0.15);
    ctx.stroke();
  } else if (skin === 'rival_players') {
    const jerseyColors = ['#DC2626', '#2563EB', '#15803D'];
    const numLabels = ['4', '5', '19'];
    ctx.translate(0, -hop * 0.6);
    // Legs
    const stride = Math.sin(time * 12 + m.x * 0.05) * 6;
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-5, -14);
    ctx.lineTo(-5 + stride, -2);
    ctx.moveTo(5, -14);
    ctx.lineTo(5 - stride, -2);
    ctx.stroke();
    // Shorts
    ctx.lineWidth = 2.2;
    ctx.fillStyle = flash ? '#FFFFFF' : '#1E293B';
    ctx.fillRect(-11, -20, 22, 9);
    ctx.strokeRect(-11, -20, 22, 9);
    // Jersey
    ctx.fillStyle = flash ? '#FFFFFF' : jerseyColors[variant];
    ctx.beginPath();
    ctx.roundRect(-13, -38, 26, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(numLabels[variant], 0, -25);
    // Head
    ctx.fillStyle = flash ? '#FFFFFF' : '#FCD34D';
    ctx.beginPath();
    ctx.arc(0, -47, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Angry brows
    ctx.fillStyle = '#14110F';
    ctx.fillRect(-4.5, -49, 2.5, 2.5);
    ctx.fillRect(2, -49, 2.5, 2.5);
    ctx.beginPath();
    ctx.moveTo(-6, -52);
    ctx.lineTo(-1, -50);
    ctx.moveTo(6, -52);
    ctx.lineTo(1, -50);
    ctx.stroke();
  } else if (skin === 'paparazzi_drones') {
    const hover = Math.sin(time * 6 + m.x * 0.04) * 7;
    ctx.translate(0, -24 + hover);
    // Rotors
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-22, -16, 14, 3);
    ctx.fillRect(8, -16, 14, 3);
    // Camera body
    ctx.fillStyle = flash ? '#FFFFFF' : '#334155';
    ctx.beginPath();
    ctx.roundRect(-16, -12, 32, 22, 6);
    ctx.fill();
    ctx.stroke();
    // Lens
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, -1, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const flashPulse = Math.sin(time * 14 + m.x) > 0.65;
    ctx.fillStyle = flashPulse ? '#FEF08A' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -1, flashPulse ? 6.5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'vinyl_critics') {
    ctx.translate(0, -24 + Math.sin(time * 6 + m.x) * 4);
    ctx.rotate(time * 5);
    ctx.fillStyle = flash ? '#FFFFFF' : '#18181B';
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#3F3F46';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = variant === 0 ? '#DC2626' : variant === 1 ? '#7C3AED' : '#D97706';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14110F';
    ctx.beginPath();
    ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'meteor_rocks') {
    ctx.translate(0, -22 + Math.sin(time * 5 + m.x) * 5);
    // Fire halo
    ctx.fillStyle = 'rgba(249, 115, 22, 0.55)';
    ctx.beginPath();
    ctx.arc(3, 0, 23 + Math.sin(time * 16) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = flash ? '#FFFFFF' : '#57534E';
    ctx.beginPath();
    ctx.moveTo(-18, -8);
    ctx.lineTo(-4, -20);
    ctx.lineTo(15, -14);
    ctx.lineTo(19, 6);
    ctx.lineTo(4, 18);
    ctx.lineTo(-15, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-5, -4, 3, 0, Math.PI * 2);
    ctx.arc(6, 2, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'traffic_cones') {
    ctx.translate(0, -hop);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-16, -6, 32, 6);
    ctx.fillStyle = flash ? '#FFFFFF' : '#F97316';
    ctx.beginPath();
    ctx.moveTo(-13, -6);
    ctx.lineTo(-4, -42);
    ctx.lineTo(4, -42);
    ctx.lineTo(13, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-9, -24, 18, 6);
    ctx.fillStyle = '#14110F';
    ctx.beginPath();
    ctx.arc(-4, -30, 2.2, 0, Math.PI * 2);
    ctx.arc(4, -30, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'equation_gremlins') {
    ctx.translate(0, -24 + Math.sin(time * 8 + m.x) * 4);
    ctx.fillStyle = flash ? '#FFFFFF' : variant === 0 ? '#15803D' : '#1D4ED8';
    ctx.beginPath();
    ctx.roundRect(-18, -18, 36, 36, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 18px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(variant === 0 ? 'π' : variant === 1 ? '∑' : '√', 0, -2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-8, 8, 16, 4);
  } else if (skin === 'debate_mics') {
    ctx.translate(0, -hop * 1.15);
    // stand
    ctx.fillStyle = '#334155';
    ctx.fillRect(-3, -24, 6, 24);
    ctx.fillRect(-11, -5, 22, 5);
    // mic head
    ctx.fillStyle = flash ? '#FFFFFF' : '#94A3B8';
    ctx.beginPath();
    ctx.ellipse(0, -34, 12, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#14110F';
    ctx.beginPath();
    ctx.arc(-4, -36, 2.5, 0, Math.PI * 2);
    ctx.arc(4, -36, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'ai_chip_bots') {
    ctx.translate(0, -hop * 0.7);
    // Gold legs/pins
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-13, -10, 4, 10);
    ctx.fillRect(-2, -10, 4, 10);
    ctx.fillRect(9, -10, 4, 10);
    // Dark silicon chip body
    ctx.fillStyle = flash ? '#FFFFFF' : '#0F172A';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.4;
    ctx.fillRect(-18, -44, 36, 36);
    ctx.strokeRect(-18, -44, 36, 36);
    // Red/cyan AI label & glowing eyes
    ctx.fillStyle = variant === 1 ? '#DC2626' : '#06B6D4';
    ctx.fillRect(-12, -37, 24, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(variant === 1 ? 'LAW' : 'CHIP', 0, -29);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-6, -18, 3, 0, Math.PI * 2);
    ctx.arc(6, -18, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'dragon_envoys') {
    const hover = Math.sin(time * 7 + m.x * 0.04) * 6;
    ctx.translate(0, -24 + hover);
    // Lantern dragon body
    ctx.fillStyle = flash ? '#FFFFFF' : '#DC2626';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(-8, -21, 16, 5);
    ctx.fillRect(-8, 16, 16, 5);
    // Glowing eyes
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-6, -3, 3.2, 0, Math.PI * 2);
    ctx.arc(6, -3, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'tariff_stamps') {
    ctx.translate(0, -hop * 1.1);
    // Handle
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-5, -48, 10, 16);
    ctx.strokeRect(-5, -48, 10, 16);
    // Stamp block
    ctx.fillStyle = flash ? '#FFFFFF' : '#DC2626';
    ctx.fillRect(-19, -32, 38, 22);
    ctx.strokeRect(-19, -32, 38, 22);
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(variant === 0 ? 'BILL' : variant === 1 ? 'LAW' : 'TAX', 0, -18);
  } else if (skin === 'radar_drones') {
    const hover = Math.sin(time * 6 + m.x * 0.05) * 6;
    ctx.translate(0, -18 + hover);
    // Spinning radar dish on top
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(0, -28);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(Math.sin(time * 8) * 3, -30, 8, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    // Armored fuselage
    ctx.fillStyle = flash ? '#FFFFFF' : variant === 0 ? '#0F766E' : variant === 1 ? '#B91C1C' : '#334155';
    ctx.beginPath();
    ctx.ellipse(0, -6, 22, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing radar visor eye
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-8, -6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(8, -6, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // hurdle_bots
    ctx.translate(0, -hop * 0.5);
    ctx.fillStyle = flash ? '#FFFFFF' : '#2563EB';
    ctx.beginPath();
    ctx.roundRect(-15, -36, 30, 28, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-15, -24, 30, 7);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(-6, -30, 3, 0, Math.PI * 2);
    ctx.arc(6, -30, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14110F';
    ctx.fillRect(-12, -8, 8, 8);
    ctx.fillRect(4, -8, 8, 8);
  }

  // HP Bar for damaged enemies
  if (m.hp < m.maxHp) {
    const w = 36;
    ctx.fillStyle = 'rgba(20,17,15,0.72)';
    ctx.fillRect(-w / 2, -60, w, 5);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-w / 2 + 1, -59, (w - 2) * Math.max(0, m.hp / m.maxHp), 3);
  }

  ctx.restore();
}

export function drawEventObstacleSprite(
  ctx: CanvasRenderingContext2D,
  hz: CupheadCourseHazard,
  time: number,
  skin: CupheadEventObstacleSkin
) {
  ctx.save();
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.2;
  ctx.lineJoin = 'round';
  const w = hz.w ?? 72;

  if (skin === 'banana_peels') {
    const count = Math.max(1, Math.min(3, Math.round(w / 32)));
    for (let i = 0; i < count; i++) {
      const px = hz.x + (i - (count - 1) / 2) * 30;
      const py = hz.kind === 'sawblade' || hz.kind === 'pendulum' ? hz.y : hz.y - 2;
      ctx.save();
      ctx.translate(px, py);
      if (hz.kind === 'sawblade') ctx.rotate(time * 5);
      // 3 splayed banana peel flaps
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(-18, -14, -20, 0);
      ctx.quadraticCurveTo(-8, -4, 0, -6);
      ctx.quadraticCurveTo(8, -4, 20, 0);
      ctx.quadraticCurveTo(18, -14, 0, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#451A03';
      ctx.fillRect(-2, -21, 4, 5);
      ctx.restore();
    }
  } else if (skin === 'goal_nets') {
    const netW = Math.max(46, Math.min(90, w));
    const netH = hz.kind === 'flame_jet' || hz.kind === 'laser_gate' ? 68 : 42;
    const x0 = hz.x - netW / 2;
    const y0 = hz.y - netH;
    // White mesh background
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(x0, y0, netW, netH);
    ctx.strokeStyle = 'rgba(248,250,252,0.88)';
    ctx.lineWidth = 1.4;
    for (let gx = x0 + 8; gx < x0 + netW; gx += 10) {
      ctx.beginPath();
      ctx.moveTo(gx, y0);
      ctx.lineTo(gx, y0 + netH);
      ctx.stroke();
    }
    for (let gy = y0 + 8; gy < y0 + netH; gy += 10) {
      ctx.beginPath();
      ctx.moveTo(x0, gy);
      ctx.lineTo(x0 + netW, gy);
      ctx.stroke();
    }
    // White goalposts
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(x0, y0 + netH);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0 + netW, y0);
    ctx.lineTo(x0 + netW, y0 + netH);
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else if (skin === 'basketball_hoops') {
    ctx.translate(hz.x, hz.y - (hz.kind === 'spikes' ? 28 : 10));
    // Backboard
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-18, -28, 36, 26);
    ctx.strokeRect(-18, -28, 36, 26);
    ctx.strokeStyle = '#DC2626';
    ctx.strokeRect(-8, -16, 16, 12);
    // Orange rim
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    // Net
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-14, 2);
    ctx.lineTo(-9, 18);
    ctx.moveTo(0, 4);
    ctx.lineTo(0, 19);
    ctx.moveTo(14, 2);
    ctx.lineTo(9, 18);
    ctx.stroke();
  } else if (skin === 'stage_monitors') {
    const h = 44;
    ctx.fillStyle = '#1F2937';
    ctx.beginPath();
    ctx.roundRect(hz.x - 24, hz.y - h, 48, h, 5);
    ctx.fill();
    ctx.stroke();
    const thump = 1 + Math.abs(Math.sin(time * 9)) * 0.14;
    ctx.fillStyle = '#374151';
    ctx.beginPath();
    ctx.arc(hz.x, hz.y - 22, 13 * thump, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(hz.x, hz.y - 22, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (skin === 'lab_coils') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(hz.x - 10, hz.y - 46, 20, 46);
    ctx.strokeRect(hz.x - 10, hz.y - 46, 20, 46);
    // glowing orb
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(hz.x, hz.y - 52, 11 + Math.sin(time * 16) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // spark arcs
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(hz.x - 10, hz.y - 52);
    ctx.lineTo(hz.x - 22, hz.y - 44 + Math.sin(time * 30) * 6);
    ctx.moveTo(hz.x + 10, hz.y - 52);
    ctx.lineTo(hz.x + 22, hz.y - 44 - Math.sin(time * 28) * 6);
    ctx.stroke();
  } else if (skin === 'comic_barriers') {
    const bw = Math.max(48, Math.min(84, w));
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(hz.x - bw / 2, hz.y - 28, bw, 16);
    ctx.strokeRect(hz.x - bw / 2, hz.y - 28, bw, 16);
    ctx.fillStyle = '#14110F';
    for (let sx = -bw / 2; sx < bw / 2 - 8; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(hz.x + sx, hz.y - 28);
      ctx.lineTo(hz.x + sx + 8, hz.y - 28);
      ctx.lineTo(hz.x + sx + 2, hz.y - 12);
      ctx.lineTo(hz.x + sx - 6, hz.y - 12);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#475569';
    ctx.fillRect(hz.x - bw / 2 + 6, hz.y - 12, 6, 12);
    ctx.fillRect(hz.x + bw / 2 - 12, hz.y - 12, 6, 12);
  } else if (skin === 'meteor_spikes') {
    const teeth = 4;
    const step = w / teeth;
    for (let i = 0; i < teeth; i++) {
      const tx = hz.x - w / 2 + i * step;
      ctx.fillStyle = i % 2 === 0 ? '#7C2D12' : '#DC2626';
      ctx.beginPath();
      ctx.moveTo(tx, hz.y);
      ctx.lineTo(tx + step * 0.5, hz.y - 34);
      ctx.lineTo(tx + step, hz.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (skin === 'sanction_walls') {
    const bw = Math.max(48, Math.min(82, w));
    // Red & Gold sanction / law barrier wall
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(hz.x - bw / 2, hz.y - 46, bw, 46);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.strokeRect(hz.x - bw / 2, hz.y - 46, bw, 46);
    // Warning stripes
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(hz.x - bw / 2 + 4, hz.y - 12, bw - 8, 6);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BILL·LAW', hz.x, hz.y - 24);
  } else if (skin === 'chip_wafers') {
    ctx.save();
    ctx.translate(hz.x, hz.y - (hz.kind === 'sawblade' ? 0 : 20));
    ctx.rotate(time * 4.5);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-3, -24, 6, 8);
    }
    ctx.restore();
  } else if (skin === 'radar_barriers') {
    // Coastal harbor signal buoy / radar hazard barrier
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(hz.x - 22, hz.y - 38, 44, 38);
    ctx.strokeRect(hz.x - 22, hz.y - 38, 44, 38);
    // Hazard stripes
    ctx.fillStyle = '#F59E0B';
    for (let sx = -18; sx <= 10; sx += 14) {
      ctx.fillRect(hz.x + sx, hz.y - 36, 7, 12);
    }
    // Pulsing radar beacon lamp
    const pulse = 0.55 + 0.45 * Math.sin(time * 8 + hz.x * 0.04);
    ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
    ctx.beginPath();
    ctx.arc(hz.x, hz.y - 44, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(hz.x, hz.y - 44, 11 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // olympic_hurdles
    ctx.fillStyle = '#2563EB';
    ctx.fillRect(hz.x - 20, hz.y - 36, 40, 11);
    ctx.strokeRect(hz.x - 20, hz.y - 36, 40, 11);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(hz.x - 12, hz.y - 36, 8, 11);
    ctx.fillRect(hz.x + 4, hz.y - 36, 8, 11);
    ctx.fillStyle = '#475569';
    ctx.fillRect(hz.x - 18, hz.y - 25, 4, 25);
    ctx.fillRect(hz.x + 14, hz.y - 25, 4, 25);
  }

  ctx.restore();
}
