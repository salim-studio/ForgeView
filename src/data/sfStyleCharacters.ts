import { FighterDefinition } from '../types/streetFighter';
import { SfArtStyleId } from './sfArtStyles';

export interface StyledPoseInput {
  pose:
    | 'idle'
    | 'walk'
    | 'jump'
    | 'crouch'
    | 'block'
    | 'punch'
    | 'kick'
    | 'special'
    | 'projectile'
    | 'super'
    | 'hit'
    | 'knockdown'
    | 'ko'
    | 'victory';
  animTime: number;
  punchP: number;
  kickP: number;
  projP: number;
  specP: number;
  hitP: number;
  walkPhase: number;
  idlePulse: number;
}

interface PoseAngles {
  torsoLean: number;
  bodyY: number;
  armF: number; // front arm angle in rad (0 = down, -PI/2 = forward)
  armB: number; // back arm angle
  legF: number; // front leg angle
  legB: number; // back leg angle
  headTilt: number;
  armFStretch: number;
  legFStretch: number;
}

function computePoseAngles(p: StyledPoseInput): PoseAngles {
  const { pose, walkPhase, idlePulse, punchP, kickP, projP, specP, hitP, animTime } = p;
  let torsoLean = 0.04;
  let bodyY = Math.sin(animTime * 6) * 2.5;
  let armF = -0.85 + idlePulse * 0.08;
  let armB = -0.35 - idlePulse * 0.08;
  let legF = -0.18;
  let legB = 0.22;
  let headTilt = 0;
  let armFStretch = 1;
  let legFStretch = 1;

  if (pose === 'walk') {
    const s = Math.sin(walkPhase);
    torsoLean = 0.14;
    bodyY = -Math.abs(s) * 7;
    legF = s * 0.55;
    legB = -s * 0.55;
    armF = -s * 0.6 - 0.35;
    armB = s * 0.55 - 0.25;
  } else if (pose === 'jump') {
    torsoLean = -0.06;
    legF = -0.6;
    legB = 0.55;
    armF = -2.1;
    armB = -0.8;
  } else if (pose === 'crouch' || pose === 'block') {
    torsoLean = pose === 'block' ? -0.12 : 0.22;
    bodyY = 18;
    legF = -0.55;
    legB = 0.55;
    armF = pose === 'block' ? -1.85 : -0.7;
    armB = pose === 'block' ? -1.6 : -0.3;
  } else if (pose === 'punch') {
    torsoLean = 0.24 * punchP;
    armF = -1.55;
    armFStretch = 1 + 0.52 * punchP;
    armB = 0.45 * punchP;
    legF = -0.36;
    legB = 0.38;
  } else if (pose === 'kick') {
    torsoLean = -0.32 * kickP;
    legF = -1.48 * kickP;
    legFStretch = 1 + 0.38 * kickP;
    legB = 0.18;
    armF = -0.45;
    armB = 0.6;
  } else if (pose === 'projectile') {
    torsoLean = 0.18 * projP;
    armF = -1.52;
    armB = -1.42;
    armFStretch = 1 + 0.22 * projP;
  } else if (pose === 'special' || pose === 'super') {
    const surge = Math.sin(specP * Math.PI);
    torsoLean = 0.22 * surge;
    bodyY = -16 * surge;
    armF = -2.35;
    armB = -1.25;
    armFStretch = 1 + 0.35 * surge;
    legF = -0.52;
    legB = 0.48;
  } else if (pose === 'hit') {
    torsoLean = -0.35 * hitP;
    headTilt = -0.22 * hitP;
    armF = 0.45;
    armB = -2.2;
  } else if (pose === 'knockdown' || pose === 'ko') {
    torsoLean = -1.35;
    bodyY = 48;
    armF = -2.5;
    armB = 0.4;
    legF = -0.25;
    legB = 0.18;
  } else if (pose === 'victory') {
    bodyY = -Math.abs(Math.sin(animTime * 8)) * 11;
    armF = -2.65;
    armB = -2.35;
  }

  return { torsoLean, bodyY, armF, armB, legF, legB, headTilt, armFStretch, legFStretch };
}

function drawHeadgearOverlay(
  ctx: CanvasRenderingContext2D,
  fighter: FighterDefinition,
  headY: number,
  headR: number,
  styleId: SfArtStyleId
): void {
  const isMono = styleId === 'manga';
  const isLego = styleId === 'lego';
  const ink = isMono ? '#09090B' : '#0F172A';
  const hair = isMono ? '#18181B' : fighter.hairColor;
  const sec = isMono ? '#52525B' : fighter.secondaryColor;
  const pri = isMono ? '#27272A' : fighter.primaryColor;
  const acc = isMono ? '#F4F4F5' : fighter.accentColor;
  const glow = isMono ? '#FFFFFF' : fighter.glowColor;
  const lw = styleId === 'cartoon_network' ? 3.5 : styleId === 'pixar' ? 0.6 : 2.2;

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = lw;

  const hg = fighter.headgear;

  // Classic LEGO yellow stud right on crown when uncovered/minimal headgear
  if (isLego && hg !== 'conical_hat' && hg !== 'war_helm' && hg !== 'shadaloo_cap') {
    ctx.fillStyle = fighter.skinTone || '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-headR * 0.42, headY - headR - 10, headR * 0.84, 11, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-headR * 0.3, headY - headR - 8, headR * 0.25, 7);
  }

  // Hair variants
  if (hg === 'demon_mane') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-headR * 1.05, headY - 2);
    ctx.lineTo(-headR * 1.35, headY - headR * 0.9);
    ctx.lineTo(-headR * 0.55, headY - headR * 0.72);
    ctx.lineTo(-headR * 0.2, headY - headR * 1.55);
    ctx.lineTo(headR * 0.28, headY - headR * 0.95);
    ctx.lineTo(headR * 0.78, headY - headR * 1.48);
    ctx.lineTo(headR * 1.05, headY - headR * 0.55);
    ctx.lineTo(headR * 1.15, headY - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hg === 'flattop') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.95, headY - headR * 0.15);
    ctx.lineTo(-headR * 1.1, headY - headR * 1.25);
    ctx.lineTo(headR * 1.1, headY - headR * 1.25);
    ctx.lineTo(headR * 0.95, headY - headR * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hg === 'mohawk') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.35, headY - headR * 0.6);
    ctx.lineTo(-headR * 0.15, headY - headR * 1.65);
    ctx.lineTo(headR * 0.25, headY - headR * 1.58);
    ctx.lineTo(headR * 0.42, headY - headR * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (hg === 'ox_buns') {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(-headR * 0.95, headY - headR * 0.68, headR * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(headR * 0.95, headY - headR * 0.68, headR * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, headY - headR * 0.28, headR * 0.96, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
  } else if (
    hg === 'none' ||
    hg === 'headband' ||
    hg === 'shades' ||
    hg === 'visor' ||
    hg === 'blindfold' ||
    hg === 'cyber_eye' ||
    hg === 'eyepatch'
  ) {
    if (fighter.id !== 'dhalsim' && fighter.id !== 'sagat' && fighter.id !== 'baraka') {
      ctx.fillStyle = hair;
      ctx.beginPath();
      if (isLego) {
        ctx.roundRect(-headR * 1.02, headY - headR * 1.08, headR * 2.04, headR * 0.72, 7);
      } else if (styleId === 'naruto' || styleId === 'manga') {
        ctx.moveTo(-headR * 1.05, headY - 2);
        ctx.lineTo(-headR * 1.25, headY - headR * 0.8);
        ctx.lineTo(-headR * 0.65, headY - headR * 0.65);
        ctx.lineTo(-headR * 0.3, headY - headR * 1.38);
        ctx.lineTo(headR * 0.15, headY - headR * 0.88);
        ctx.lineTo(headR * 0.62, headY - headR * 1.32);
        ctx.lineTo(headR * 1.05, headY - headR * 0.55);
        ctx.lineTo(headR * 0.98, headY - headR * 0.1);
      } else {
        ctx.arc(0, headY - headR * 0.26, headR * 1.0, Math.PI * 0.95, Math.PI * 0.05);
      }
      ctx.closePath();
      ctx.fill();
      if (styleId !== 'pixar') ctx.stroke();
    }
  }

  // Headgear pieces
  if (hg === 'headband' || styleId === 'naruto') {
    ctx.fillStyle = styleId === 'naruto' && !isMono ? '#1E293B' : sec;
    ctx.beginPath();
    ctx.roundRect(-headR * 1.02, headY - headR * 0.56, headR * 2.04, headR * 0.32, 3);
    ctx.fill();
    ctx.stroke();
    if (styleId === 'naruto') {
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(-headR * 0.45, headY - headR * 0.53, headR * 0.9, headR * 0.24);
      ctx.strokeRect(-headR * 0.45, headY - headR * 0.53, headR * 0.9, headR * 0.24);
    }
  }
  if (hg === 'ninja_mask' || hg === 'veil') {
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.arc(0, headY - headR * 0.2, headR * 1.06, Math.PI * 0.85, Math.PI * 0.15);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pri;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.96, headY + 2, headR * 1.92, headR * 0.88, 6);
    ctx.fill();
    ctx.stroke();
  }
  if (hg === 'conical_hat') {
    ctx.fillStyle = fighter.id === 'kung_lao' ? '#1E293B' : isMono ? '#E4E4E7' : '#E5C07B';
    ctx.beginPath();
    ctx.moveTo(-headR * 2.1, headY - headR * 0.35);
    ctx.lineTo(0, headY - headR * 1.65);
    ctx.lineTo(headR * 2.1, headY - headR * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (hg === 'war_helm') {
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.roundRect(-headR * 1.06, headY - headR * 1.05, headR * 2.12, headR * 0.88, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(-headR * 0.8, headY - headR * 0.9);
    ctx.lineTo(-headR * 1.65, headY - headR * 1.65);
    ctx.lineTo(-headR * 0.45, headY - headR * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(headR * 0.8, headY - headR * 0.9);
    ctx.lineTo(headR * 1.65, headY - headR * 1.65);
    ctx.lineTo(headR * 0.45, headY - headR * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  if (hg === 'shadaloo_cap') {
    ctx.fillStyle = pri;
    ctx.beginPath();
    ctx.moveTo(-headR * 1.05, headY - headR * 0.4);
    ctx.lineTo(-headR * 0.82, headY - headR * 1.32);
    ctx.lineTo(headR * 0.88, headY - headR * 1.32);
    ctx.lineTo(headR * 1.05, headY - headR * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-headR * 1.0, headY - headR * 0.46, headR * 2.25, headR * 0.24);
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(0, headY - headR * 0.9, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (hg === 'beret') {
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.ellipse(-2, headY - headR * 0.88, headR * 1.15, headR * 0.45, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (hg === 'shades') {
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-headR * 0.72, headY - headR * 0.22, headR * 0.62, headR * 0.34);
    ctx.fillRect(headR * 0.1, headY - headR * 0.22, headR * 0.62, headR * 0.34);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(-headR * 0.6, headY - headR * 0.17, 5, 4);
    ctx.fillRect(headR * 0.22, headY - headR * 0.17, 5, 4);
  }
  if (hg === 'visor' || styleId === 'cyberpunk') {
    ctx.fillStyle = styleId === 'cyberpunk' ? '#22D3EE' : glow;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.82, headY - headR * 0.22, headR * 1.72, headR * 0.34, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.globalAlpha = 0.7;
    ctx.fillRect(-headR * 0.55, headY - headR * 0.15, headR * 0.9, 4);
    ctx.globalAlpha = 1;
  }
  if (hg === 'blindfold') {
    ctx.fillStyle = sec;
    ctx.fillRect(-headR * 1.0, headY - headR * 0.25, headR * 2.0, headR * 0.36);
    ctx.strokeRect(-headR * 1.0, headY - headR * 0.25, headR * 2.0, headR * 0.36);
  }
  if (hg === 'cyber_eye') {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(headR * 0.42, headY - 2, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(headR * 0.42, headY - 2, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStyleEyes(
  ctx: CanvasRenderingContext2D,
  fighter: FighterDefinition,
  headY: number,
  headR: number,
  styleId: SfArtStyleId
): void {
  if (fighter.headgear === 'shades' || fighter.headgear === 'visor' || fighter.headgear === 'blindfold' || styleId === 'cyberpunk') {
    return;
  }
  ctx.save();
  const ey = headY - headR * 0.04;
  if (styleId === 'lego') {
    // Classic crisp black LEGO printed dot eyes + bold eyebrows
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.arc(-headR * 0.34, ey, 3.4, 0, Math.PI * 2);
    ctx.arc(headR * 0.34, ey, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.56, ey - 8);
    ctx.lineTo(-headR * 0.14, ey - 5);
    ctx.moveTo(headR * 0.56, ey - 8);
    ctx.lineTo(headR * 0.14, ey - 5);
    ctx.stroke();
    if (fighter.headgear !== 'ninja_mask' && fighter.headgear !== 'veil') {
      ctx.beginPath();
      ctx.moveTo(-headR * 0.28, ey + 10);
      ctx.quadraticCurveTo(0, ey + 14, headR * 0.3, ey + 10);
      ctx.stroke();
    }
  } else if (styleId === 'pixar' || styleId === 'disney') {
    // Huge glossy expressive 3D / fairytale eyes with dual catchlights
    for (const ex of [-headR * 0.34, headR * 0.34]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ex, ey, 6.2, 7.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = fighter.glowColor || '#2563EB';
      ctx.beginPath();
      ctx.arc(ex + 1.2, ey + 0.8, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.arc(ex + 1.4, ey + 0.8, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey - 2.4, 1.8, 0, Math.PI * 2);
      ctx.arc(ex + 2.4, ey + 2.6, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    if (fighter.headgear !== 'ninja_mask' && fighter.headgear !== 'veil') {
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, ey + 9, 5.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (styleId === 'cuphead') {
    // Iconic 1930s big pie-cut cartoon eyes
    for (const ex of [-headR * 0.28, headR * 0.32]) {
      ctx.fillStyle = '#FEF3C7';
      ctx.strokeStyle = '#1C1008';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ex, ey - 1, 6.8, 9.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1C1008';
      ctx.beginPath();
      ctx.moveTo(ex + 1.6, ey);
      ctx.arc(ex + 1.6, ey, 4.4, 0.35, Math.PI * 1.9);
      ctx.closePath();
      ctx.fill();
    }
    if (fighter.headgear !== 'ninja_mask' && fighter.headgear !== 'veil') {
      ctx.strokeStyle = '#1C1008';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, ey + 11, 7, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }
  } else if (styleId === 'dc') {
    // Fierce glowing white Batman-style cowl slit eyes
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-headR * 0.58, ey - 3);
    ctx.lineTo(-headR * 0.14, ey + 1);
    ctx.lineTo(-headR * 0.52, ey + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(headR * 0.58, ey - 3);
    ctx.lineTo(headR * 0.14, ey + 1);
    ctx.lineTo(headR * 0.52, ey + 4);
    ctx.closePath();
    ctx.fill();
  } else if (styleId === 'cartoon_network') {
    // Exaggerated huge CN half-moon eyes + thick black brows
    for (const ex of [-headR * 0.34, headR * 0.34]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(ex, ey, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.arc(ex + 2, ey + 1, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.65, ey - 10);
    ctx.lineTo(-headR * 0.08, ey - 5);
    ctx.moveTo(headR * 0.65, ey - 10);
    ctx.lineTo(headR * 0.08, ey - 5);
    ctx.stroke();
  } else {
    // Naruto / Marvel / Manga fierce sharp angular shonen/comic eyes
    for (const ex of [-headR * 0.34, headR * 0.34]) {
      ctx.fillStyle = styleId === 'marvel' ? '#FFFFFF' : '#FFFFFF';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(ex - 6, ey - 2);
      ctx.lineTo(ex + 6, ey - 3.5);
      ctx.lineTo(ex + 5, ey + 3.5);
      ctx.lineTo(ex - 5, ey + 3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (styleId !== 'marvel') {
        ctx.fillStyle = styleId === 'manga' ? '#09090B' : fighter.glowColor;
        ctx.beginPath();
        ctx.arc(ex + 1, ey, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.6, ey - 6);
    ctx.lineTo(-headR * 0.12, ey - 3);
    ctx.moveTo(headR * 0.6, ey - 6);
    ctx.lineTo(headR * 0.12, ey - 3);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Renders a COMPLETELY DISTINCT, FULL-BODY articulated 2D character rig
 * transforming every fighter into the true selected visual style
 * (LEGO minifigure, Naruto Shinobi, Pixar 3D, Cartoon Network, Disney,
 * Marvel Comic Hero, DC Vigilante, B&W Manga, Cuphead 1930s, Cyberpunk Mecha).
 */
export function drawStyledFullFighter(
  ctx: CanvasRenderingContext2D,
  fighter: FighterDefinition,
  styleId: SfArtStyleId,
  p: StyledPoseInput
): void {
  const a = computePoseAngles(p);
  const isMono = styleId === 'manga';
  const pri = isMono ? '#F4F4F5' : fighter.primaryColor;
  const sec = isMono ? '#18181B' : fighter.secondaryColor;
  const acc = isMono ? '#52525B' : fighter.accentColor;
  const skin = isMono ? '#FAFAFA' : styleId === 'lego' ? '#FACC15' : fighter.skinTone;
  const glow = isMono ? '#09090B' : fighter.glowColor;
  const ink = isMono ? '#09090B' : styleId === 'cuphead' ? '#1C1008' : '#09090B';

  ctx.save();
  ctx.translate(0, a.bodyY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // =================== 1. TRUE FULL LEGO MINIFIGURE ===================
  if (styleId === 'lego') {
    const drawLegoLeg = (hipX: number, ang: number, stretch: number, back: boolean) => {
      ctx.save();
      ctx.translate(hipX, -56);
      ctx.rotate(ang);
      ctx.scale(1, stretch);
      ctx.fillStyle = back ? sec : pri;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      // Upper rectangular brick leg
      ctx.beginPath();
      ctx.roundRect(-12, 0, 24, 48, 3);
      ctx.fill();
      ctx.stroke();
      // Iconic molded LEGO flat foot block protruding forward
      ctx.beginPath();
      ctx.roundRect(-12, 42, 31, 14, 2);
      ctx.fill();
      ctx.stroke();
      // ABS plastic vertical shine stripe
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      ctx.fillRect(-8, 4, 6, 36);
      ctx.restore();
    };

    const drawLegoArm = (shX: number, ang: number, stretch: number, back: boolean) => {
      ctx.save();
      ctx.translate(shX, -106);
      ctx.rotate(ang);
      ctx.scale(1, stretch);
      // Curved tubular plastic arm
      ctx.fillStyle = back ? sec : pri;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.roundRect(-9, 0, 18, 38, 8);
      ctx.fill();
      ctx.stroke();
      // Iconic yellow/skin C-shaped claw hand!
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(0, 44, 10, 0.25 * Math.PI, 1.75 * Math.PI);
      ctx.lineWidth = 6.5;
      ctx.strokeStyle = skin;
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = ink;
      ctx.beginPath();
      ctx.arc(0, 44, 13, 0.22 * Math.PI, 1.78 * Math.PI);
      ctx.stroke();
      ctx.restore();
    };

    drawLegoLeg(-11, a.legB, 1, true);
    drawLegoArm(-22, a.armB, 1, true);

    // Torso & Head rotate together
    ctx.save();
    ctx.translate(0, -56);
    ctx.rotate(a.torsoLean);

    // LEGO Hip / Belt connector brick
    ctx.fillStyle = sec;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-24, -8, 48, 12, 2);
    ctx.fill();
    ctx.stroke();
    // Center leg divider stud
    ctx.fillRect(-4, -2, 8, 12);

    // Iconic Trapezoidal Sloped LEGO Torso Brick!
    ctx.fillStyle = pri;
    ctx.beginPath();
    ctx.moveTo(-24, -8);
    ctx.lineTo(-19, -56);
    ctx.lineTo(19, -56);
    ctx.lineTo(24, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Printed fighter chest gi / armor V-decal on torso
    ctx.strokeStyle = sec;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-12, -55);
    ctx.lineTo(0, -32);
    ctx.lineTo(12, -55);
    ctx.stroke();
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(0, -28, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Glossy ABS plastic sheen on torso
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(-16, -54);
    ctx.lineTo(-9, -54);
    ctx.lineTo(-12, -10);
    ctx.lineTo(-20, -10);
    ctx.closePath();
    ctx.fill();

    // Cylindrical LEGO neck stud
    ctx.fillStyle = skin;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.4;
    ctx.fillRect(-10, -64, 20, 10);
    ctx.strokeRect(-10, -64, 20, 10);

    // Iconic Cylindrical Flat-Topped LEGO Head!
    ctx.save();
    ctx.translate(0, -82);
    ctx.rotate(a.headTilt);
    ctx.fillStyle = skin;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(-21, -20, 42, 38, 10);
    ctx.fill();
    ctx.stroke();
    // Glossy plastic head highlight
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ctx.beginPath();
    ctx.roundRect(-16, -16, 8, 28, 4);
    ctx.fill();

    drawStyleEyes(ctx, fighter, 0, 21, 'lego');
    drawHeadgearOverlay(ctx, fighter, 0, 21, 'lego');
    ctx.restore();
    ctx.restore();

    drawLegoLeg(11, a.legF, a.legFStretch, false);
    drawLegoArm(20, a.armF, a.armFStretch, false);
    ctx.restore();
    return;
  }

  // =================== 2. TRUE FULL 1930s CUPHEAD RUBBER-HOSE ===================
  if (styleId === 'cuphead') {
    const drawRubberLimb = (ox: number, oy: number, ang: number, len: number, isArm: boolean, isFront: boolean) => {
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(ang);
      // Curved black ink rubber-hose tube
      ctx.strokeStyle = ink;
      ctx.lineWidth = isArm ? 10 : 11;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(isArm ? 8 : -8, len * 0.5, 0, len);
      ctx.stroke();

      if (isArm) {
        // Iconic oversized white 1930s cartoon glove!
        ctx.fillStyle = '#FFFBEB';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(0, len + 7, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-10, len + 4, 6, 4.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        // Chunky vintage 1930s rounded cartoon boot
        ctx.fillStyle = isFront ? '#D97706' : '#92400E';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(8, len + 5, 16, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };

    drawRubberLimb(-8, -58, a.legB, 52, false, false);
    drawRubberLimb(-12, -96, a.armB, 42, true, false);

    ctx.save();
    ctx.translate(0, -58);
    ctx.rotate(a.torsoLean);
    // Vintage pear-shaped rubber-hose torso + shorts with buttons
    ctx.fillStyle = pri;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(0, -24, 21, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = sec;
    ctx.beginPath();
    ctx.ellipse(0, -6, 22, 14, 0, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
    // Classic yellow cartoon shorts buttons
    ctx.fillStyle = '#FEF3C7';
    ctx.beginPath();
    ctx.arc(-6, -4, 3.6, 0, Math.PI * 2);
    ctx.arc(6, -4, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Oversized bouncy rubber-hose head
    ctx.save();
    ctx.translate(0, -76);
    ctx.rotate(a.headTilt);
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawStyleEyes(ctx, fighter, 0, 28, 'cuphead');
    drawHeadgearOverlay(ctx, fighter, 0, 28, 'cuphead');
    ctx.restore();
    ctx.restore();

    drawRubberLimb(8, -58, a.legF, 52 * a.legFStretch, false, true);
    drawRubberLimb(12, -96, a.armF, 42 * a.armFStretch, true, true);
    ctx.restore();
    return;
  }

  // =================== 3. SHARED FULL-CHARACTER ARTICULATED ENGINE FOR 8 DISTINCT STYLES ===================
  const isCN = styleId === 'cartoon_network';
  const isPixar = styleId === 'pixar';
  const isDisney = styleId === 'disney';
  const isNaruto = styleId === 'naruto';
  const isMarvel = styleId === 'marvel';
  const isDC = styleId === 'dc';
  const isCyber = styleId === 'cyberpunk';

  const outlineW = isCN ? 4.4 : isPixar ? 0.8 : isMono ? 3.2 : isMarvel || isDC ? 3.0 : 2.2;
  const headR = isCN ? 28 : isPixar ? 27 : isDisney ? 23 : isNaruto ? 22 : isMarvel ? 19 : isDC ? 20 : 21;
  const shoulderW = isMarvel ? 30 : isDC ? 27 : isCyber ? 26 : isCN ? 19 : isPixar ? 24 : 21;
  const waistW = isMarvel ? 15 : isDC ? 16 : isDisney ? 14 : isPixar ? 22 : 16;
  const torsoH = isDC ? 58 : isMarvel ? 56 : isCN ? 46 : isPixar ? 50 : 52;
  const legLen = isCN ? 48 : isPixar ? 48 : isDC || isMarvel ? 62 : 56;
  const armLen = isMarvel || isDC ? 50 : isCyber ? 52 : isCN ? 44 : 46;
  const limbW = isMarvel ? 15 : isDC ? 14 : isCyber ? 13 : isPixar ? 15 : isCN ? 11 : 12;

  // Dramatic billowing cape BEHIND body for DC, Disney, Naruto, Marvel
  if (isDC || isDisney) {
    ctx.save();
    ctx.fillStyle = isDC ? '#0F172A' : sec;
    ctx.strokeStyle = isDC ? '#FACC15' : '#FDE68A';
    ctx.lineWidth = isDC ? 1.8 : 1.5;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.5, -legLen - torsoH + 10);
    ctx.quadraticCurveTo(
      -shoulderW * 2.1,
      -legLen - 16,
      -shoulderW * 2.5 - Math.sin(p.animTime * 6) * 8,
      -6
    );
    if (isDC) {
      // Classic scalloped Gotham bat-cape hem!
      ctx.quadraticCurveTo(-28, -22, -16, -8);
      ctx.quadraticCurveTo(0, -24, 16, -12);
    } else {
      ctx.lineTo(14, -10);
    }
    ctx.lineTo(shoulderW * 0.4, -legLen - torsoH + 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Naruto swirling orange chakra cloak behind shoulders
  if (isNaruto) {
    ctx.save();
    const grad = ctx.createRadialGradient(0, -legLen - torsoH * 0.6, 12, 0, -legLen - torsoH * 0.6, 72);
    grad.addColorStop(0, 'rgba(253,224,71,0.46)');
    grad.addColorStop(0.6, 'rgba(249,115,22,0.34)');
    grad.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, -legLen - torsoH * 0.6, 56 + Math.sin(p.animTime * 14) * 5, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    // Fluttering Konoha headband ribbon tails
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-headR * 0.8, -legLen - torsoH - headR);
    ctx.quadraticCurveTo(-48, -legLen - torsoH - headR + Math.sin(p.animTime * 15) * 10, -70, -legLen - torsoH - headR + 12);
    ctx.stroke();
    ctx.restore();
  }

  const drawStyledLeg = (hx: number, ang: number, stretch: number, back: boolean) => {
    ctx.save();
    ctx.translate(hx, -legLen);
    ctx.rotate(ang);
    ctx.scale(1, stretch);
    if (isPixar || (!isMono && !isCyber)) {
      const legGrad = ctx.createLinearGradient(-limbW * 0.6, 0, limbW * 0.6, 0);
      legGrad.addColorStop(0, back ? sec : pri);
      legGrad.addColorStop(0.35, back ? pri : acc === pri ? pri : '#FFFFFF33');
      legGrad.addColorStop(0.42, back ? sec : pri);
      legGrad.addColorStop(1, sec);
      ctx.fillStyle = legGrad;
    } else {
      ctx.fillStyle = back ? sec : pri;
    }
    ctx.strokeStyle = isCyber ? '#22D3EE' : ink;
    ctx.lineWidth = outlineW;
    ctx.beginPath();
    ctx.roundRect(-limbW * 0.55, 0, limbW * 1.1, legLen - 8, isPixar ? 9 : isCyber ? 2 : 5);
    ctx.fill();
    if (outlineW > 1) ctx.stroke();

    // Specular shin highlight stripe for crisp 3D volume
    if (!isMono) {
      ctx.fillStyle = back ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.24)';
      ctx.beginPath();
      ctx.roundRect(-limbW * 0.34, 4, limbW * 0.24, legLen - 22, 3);
      ctx.fill();
    }

    // Boots / Shinobi sandals / Cyber piston feet with sculpted sole
    ctx.fillStyle = isNaruto ? '#1E293B' : isCyber ? '#0F172A' : isMono ? '#09090B' : sec;
    ctx.beginPath();
    ctx.roundRect(-limbW * 0.65, legLen - 16, limbW * 1.82, 16, isPixar ? 8 : 3);
    ctx.fill();
    if (outlineW > 1) ctx.stroke();
    ctx.fillStyle = isCyber ? '#22D3EE' : isDC ? '#FACC15' : 'rgba(255,255,255,0.2)';
    ctx.fillRect(-limbW * 0.55, legLen - 4, limbW * 1.62, 3);
    if (isCyber) {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-limbW * 0.4, legLen - 22, limbW * 0.9, 4);
    }
    if (isNaruto) {
      // Shinobi white ankle wraps
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(-limbW * 0.55, legLen - 26, limbW * 1.1, 10);
      ctx.strokeRect(-limbW * 0.55, legLen - 26, limbW * 1.1, 10);
    }
    ctx.restore();
  };

  const drawStyledArm = (sx: number, ang: number, stretch: number, back: boolean) => {
    ctx.save();
    ctx.translate(sx, -legLen - torsoH + 10);
    ctx.rotate(ang);
    ctx.scale(1, stretch);
    if (!isMono && !isCyber) {
      const armGrad = ctx.createLinearGradient(-limbW * 0.5, 0, limbW * 0.5, 0);
      armGrad.addColorStop(0, back ? sec : pri);
      armGrad.addColorStop(1, sec);
      ctx.fillStyle = armGrad;
    } else {
      ctx.fillStyle = back ? sec : pri;
    }
    ctx.strokeStyle = isCyber ? '#E879F9' : ink;
    ctx.lineWidth = outlineW;
    ctx.beginPath();
    ctx.roundRect(-limbW * 0.5, 0, limbW, armLen - 8, isPixar ? 8 : isCyber ? 2 : 5);
    ctx.fill();
    if (outlineW > 1) ctx.stroke();

    // Rim-light highlight strip along forearm/bicep
    if (!isMono) {
      ctx.fillStyle = back ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.28)';
      ctx.beginPath();
      ctx.roundRect(-limbW * 0.3, 4, limbW * 0.22, armLen - 18, 3);
      ctx.fill();
    }

    // Sculpted fighting wrist cuff
    if (!isPixar) {
      ctx.fillStyle = isCyber ? '#E879F9' : isDC || isMarvel ? '#FACC15' : acc;
      ctx.fillRect(-limbW * 0.52, armLen - 18, limbW * 1.04, 6);
      if (outlineW > 1) ctx.strokeRect(-limbW * 0.52, armLen - 18, limbW * 1.04, 6);
    }

    // Hand / Gauntlet / Plasma Fist with knuckle specular gloss
    ctx.fillStyle = isMarvel || isDC ? sec : isCyber ? '#22D3EE' : skin;
    ctx.beginPath();
    ctx.arc(0, armLen - 4, isCN ? 10 : isPixar ? 9.5 : 8.4, 0, Math.PI * 2);
    ctx.fill();
    if (outlineW > 1) ctx.stroke();
    if (!isMono) {
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.beginPath();
      ctx.arc(-2.5, armLen - 6.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isCyber && p.pose === 'punch') {
      ctx.fillStyle = '#E879F9';
      ctx.shadowColor = '#E879F9';
      ctx.shadowBlur = 14;
      ctx.fillRect(-3.5, armLen + 2, 7, 28);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  };

  drawStyledLeg(-waistW * 0.55, a.legB, 1, true);
  drawStyledArm(-shoulderW * 0.85, a.armB, 1, true);

  // Main Torso
  ctx.save();
  ctx.translate(0, -legLen);
  ctx.rotate(a.torsoLean);

  if (isPixar) {
    // Soft volumetric 3D shaded gradient torso (zero flat black ink!)
    const g = ctx.createRadialGradient(-8, -torsoH * 0.65, 4, 0, -torsoH * 0.5, shoulderW * 1.45);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.28, pri);
    g.addColorStop(1, sec);
    ctx.fillStyle = g;
  } else if (isMono) {
    ctx.fillStyle = pri;
  } else {
    // Sculpted 3-tone studio torso shading for crisp comic/anime/hero volume!
    const tg = ctx.createLinearGradient(-shoulderW, -torsoH, shoulderW, 0);
    const baseCol = isDC ? '#1E293B' : isCyber ? '#0F172A' : pri;
    tg.addColorStop(0, baseCol);
    tg.addColorStop(0.55, isDC ? '#334155' : isCyber ? '#1E293B' : pri);
    tg.addColorStop(1, isDC ? '#090D16' : isCyber ? '#020617' : sec);
    ctx.fillStyle = tg;
  }
  ctx.strokeStyle = isCyber ? '#22D3EE' : isDC ? '#FACC15' : ink;
  ctx.lineWidth = isPixar ? 0.6 : outlineW;

  ctx.beginPath();
  if (isMarvel || isDC) {
    // Heavy heroic V-taper comic chest!
    ctx.moveTo(-waistW, 0);
    ctx.lineTo(-shoulderW, -torsoH);
    ctx.lineTo(shoulderW, -torsoH);
    ctx.lineTo(waistW, 0);
    ctx.closePath();
  } else if (isPixar || isDisney) {
    ctx.roundRect(-shoulderW * 0.9, -torsoH, shoulderW * 1.8, torsoH, isPixar ? 18 : 10);
  } else {
    ctx.moveTo(-waistW, 0);
    ctx.lineTo(-shoulderW * 0.95, -torsoH);
    ctx.lineTo(shoulderW * 0.95, -torsoH);
    ctx.lineTo(waistW, 0);
    ctx.closePath();
  }
  ctx.fill();
  if (!isPixar) ctx.stroke();

  // Upper pectoral specular highlight & dramatic rim sheen on torso
  if (!isMono) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.72, -torsoH + 4);
    ctx.lineTo(shoulderW * 0.25, -torsoH + 4);
    ctx.lineTo(0, -torsoH * 0.56);
    ctx.lineTo(-shoulderW * 0.52, -torsoH * 0.56);
    ctx.closePath();
    ctx.fill();
  }

  // Style-specific chest armor / emblem / sash / energy core
  if (isMarvel) {
    // Heroic comic chest emblem star/crest!
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -torsoH * 0.66, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = acc;
    ctx.beginPath();
    ctx.arc(0, -torsoH * 0.66, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (isDC) {
    // Tactical gold Gotham utility belt & armored chest emblem
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-waistW - 1, -8, (waistW + 1) * 2, 7);
    ctx.beginPath();
    ctx.ellipse(0, -torsoH * 0.66, 11, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isCyber) {
    // Glowing neon chest arc reactor & conduits
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(0, -torsoH * 0.64, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E879F9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.7, -torsoH * 0.7);
    ctx.lineTo(-7, -torsoH * 0.64);
    ctx.moveTo(shoulderW * 0.7, -torsoH * 0.7);
    ctx.lineTo(7, -torsoH * 0.64);
    ctx.stroke();
  } else if (isMono) {
    // Japanese manga ink hatching lines & black obi sash
    ctx.fillStyle = '#09090B';
    ctx.fillRect(-waistW, -10, waistW * 2, 9);
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 1.4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, -torsoH + 8);
      ctx.lineTo(i * 6 - 5, -torsoH + 26);
      ctx.stroke();
    }
  } else if (isNaruto) {
    // High-collar shinobi jacket zipper & sash
    ctx.strokeStyle = sec;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -torsoH);
    ctx.lineTo(0, -4);
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-waistW, -11, waistW * 2, 9);
  } else if (isDisney) {
    // Golden royal chest trim
    ctx.strokeStyle = '#FDE68A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-shoulderW * 0.6, -torsoH + 4);
    ctx.lineTo(0, -torsoH * 0.55);
    ctx.lineTo(shoulderW * 0.6, -torsoH + 4);
    ctx.stroke();
  }

  // Head
  ctx.save();
  ctx.translate(0, -torsoH - headR + 2);
  ctx.rotate(a.headTilt);

  if (isPixar) {
    const hg = ctx.createRadialGradient(-headR * 0.3, -headR * 0.35, 3, 0, 0, headR * 1.15);
    hg.addColorStop(0, '#FFF7ED');
    hg.addColorStop(0.55, skin);
    hg.addColorStop(1, '#9A3412');
    ctx.fillStyle = hg;
  } else if (isMono) {
    ctx.fillStyle = skin;
  } else {
    const hg = ctx.createRadialGradient(-headR * 0.32, -headR * 0.35, 2, 0, 0, headR * 1.18);
    if (isDC) {
      hg.addColorStop(0, '#475569');
      hg.addColorStop(0.65, '#1E293B');
      hg.addColorStop(1, '#090D16');
    } else if (isCyber) {
      hg.addColorStop(0, '#64748B');
      hg.addColorStop(0.6, '#334155');
      hg.addColorStop(1, '#0F172A');
    } else {
      hg.addColorStop(0, '#FFF7ED');
      hg.addColorStop(0.32, skin);
      hg.addColorStop(1, skin);
    }
    ctx.fillStyle = hg;
  }
  ctx.strokeStyle = isCyber ? '#22D3EE' : isDC ? '#FACC15' : ink;
  ctx.lineWidth = isPixar ? 0.5 : outlineW;

  ctx.beginPath();
  if (isCN) {
    // Chunky square-bean Cartoon Network head!
    ctx.roundRect(-headR, -headR * 0.92, headR * 2, headR * 1.85, 14);
  } else if (isDC) {
    // Sharp angular Batman/vigilante cowl with pointed ears!
    ctx.moveTo(-headR, -headR * 0.8);
    ctx.lineTo(-headR * 0.9, -headR * 1.45);
    ctx.lineTo(-headR * 0.4, -headR * 0.92);
    ctx.lineTo(headR * 0.4, -headR * 0.92);
    ctx.lineTo(headR * 0.9, -headR * 1.45);
    ctx.lineTo(headR, -headR * 0.8);
    ctx.lineTo(headR * 0.86, headR * 0.88);
    ctx.lineTo(0, headR * 1.0);
    ctx.lineTo(-headR * 0.86, headR * 0.88);
    ctx.closePath();
  } else {
    ctx.ellipse(0, 0, headR, headR * 1.05, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  if (!isPixar) ctx.stroke();

  // Exposed jawline on DC cowl
  if (isDC) {
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.roundRect(-headR * 0.55, 4, headR * 1.1, headR * 0.78, 5);
    ctx.fill();
  }

  drawStyleEyes(ctx, fighter, 0, headR, styleId);
  drawHeadgearOverlay(ctx, fighter, 0, headR, styleId);

  ctx.restore();
  ctx.restore();

  drawStyledLeg(waistW * 0.55, a.legF, a.legFStretch, false);
  drawStyledArm(shoulderW * 0.85, a.armF, a.armFStretch, false);

  // Foreground glow ring for Disney & Cyber & Naruto
  if (isCyber) {
    ctx.strokeStyle = 'rgba(34,211,238,0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -legLen - torsoH * 0.4, 42, 9, 0.14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (isDisney) {
    for (let i = 0; i < 4; i++) {
      const sx = Math.cos(p.animTime * 2.5 + i * 1.55) * 40;
      const sy = -legLen - torsoH * 0.5 + Math.sin(p.animTime * 3 + i * 1.7) * 52;
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Manga impact speed lines directly around fighter
  if (isMono && (p.pose === 'punch' || p.pose === 'kick' || p.pose === 'special' || p.pose === 'super')) {
    ctx.strokeStyle = '#09090B';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const yy = -135 + i * 24;
      ctx.beginPath();
      ctx.moveTo(-48, yy);
      ctx.lineTo(-14, yy);
      ctx.stroke();
    }
  }

  ctx.restore();
  void glow;
}
