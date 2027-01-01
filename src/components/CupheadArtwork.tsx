import { getHeroRivalryData, getWorldBiomeProfile, HeroRivalryPropKind } from '../data/cupheadCatalog';
import { CLASSIC_CUP_HEROES, drawIconicCharacterHero } from './CupheadHeroSprites';
import {
  CupheadBiomeTheme,
  CupheadBossMood,
  CupheadBossShape,
  CupheadCourseCrate,
  CupheadCourseHazard,
  CupheadCoursePickup,
  CupheadCoursePuzzle,
  CupheadHeroStyle,
  CupheadLevelConfig,
  CupheadPalette,
  CupheadPathMonster,
  CupheadWorldLandmark,
} from '../types/cuphead';

function drawPieEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  enraged: boolean
) {
  ctx.save();
  // Subtle sclera gradient for depth
  const scleraGrad = ctx.createRadialGradient(x - rx * 0.2, y - ry * 0.25, rx * 0.1, x, y, Math.max(rx, ry));
  scleraGrad.addColorStop(0, '#FFFFFF');
  scleraGrad.addColorStop(0.75, enraged ? '#FEE2E2' : '#FFFBEB');
  scleraGrad.addColorStop(1, enraged ? '#FCA5A5' : '#E7E5E4');
  ctx.fillStyle = scleraGrad;
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pie-cut black or crimson-enraged pupil
  ctx.fillStyle = enraged ? '#991B1B' : '#14110F';
  ctx.beginPath();
  ctx.moveTo(x - rx * 0.22, y);
  ctx.arc(x - rx * 0.22, y, rx * 0.54, 0.35, Math.PI * 1.85);
  ctx.closePath();
  ctx.fill();

  // Crisp glossy eye catchlight
  ctx.fillStyle = enraged ? '#FEF08A' : '#FFFFFF';
  ctx.beginPath();
  ctx.arc(x - rx * 0.42, y - ry * 0.28, Math.max(1.8, rx * 0.16), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawRubberHoseHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  heroStyle: CupheadHeroStyle,
  time: number,
  isMoving: boolean,
  isDucking: boolean,
  isDashing: boolean,
  invuln: boolean,
  aimUp: boolean
) {
  if (invuln && Math.floor(time * 22) % 2 === 0) return;

  ctx.save();
  // Grounded ink contact shadow with soft outer penumbra
  ctx.fillStyle = 'rgba(20, 17, 15, 0.16)';
  ctx.beginPath();
  ctx.ellipse(x, y + 4, isDashing ? 28 : 21, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(20, 17, 15, 0.42)';
  ctx.beginPath();
  ctx.ellipse(x, y + 3, isDashing ? 20 : 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dash speed-streak echo silhouettes
  if (isDashing) {
    ctx.save();
    for (let g = 1; g <= 2; g++) {
      ctx.globalAlpha = 0.24 / g;
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.ellipse(x - facing * g * 18, y - 28, 15, 22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.translate(x, y);
  if (isDashing) {
    ctx.globalAlpha = 0.62;
  }
  ctx.scale(facing, 1);

  const bob = isMoving ? Math.abs(Math.sin(time * 16)) * 4 : Math.sin(time * 6) * 2;
  const squashY = isDucking ? 0.66 : 1 + Math.sin(time * 6) * 0.04;
  const stretchX = isDucking ? 1.25 : 1 / squashY;
  ctx.scale(stretchX, squashY);

  if (!CLASSIC_CUP_HEROES.has(heroStyle)) {
    drawIconicCharacterHero(ctx, heroStyle, time, isMoving, isDucking, aimUp);
    ctx.restore();
    return;
  }

  const pantsColor =
    heroStyle === 'mug_blue'
      ? '#2563EB'
      : heroStyle === 'chalice_gold'
        ? '#D97706'
        : heroStyle === 'ink_knight'
          ? '#475569'
          : heroStyle === 'cyber_cup'
            ? '#0891B2'
            : heroStyle === 'shadow_cup'
              ? '#6D28D9'
              : '#DC2626';
  const pantsShadow =
    heroStyle === 'mug_blue'
      ? '#1E3A8A'
      : heroStyle === 'chalice_gold'
        ? '#92400E'
        : heroStyle === 'ink_knight'
          ? '#1E293B'
          : heroStyle === 'cyber_cup'
            ? '#164E63'
            : heroStyle === 'shadow_cup'
              ? '#4C1D95'
              : '#991B1B';
  const strawStripe =
    heroStyle === 'mug_blue'
      ? '#3B82F6'
      : heroStyle === 'chalice_gold'
        ? '#F59E0B'
        : heroStyle === 'ink_knight'
          ? '#94A3B8'
          : heroStyle === 'cyber_cup'
            ? '#22D3EE'
            : heroStyle === 'shadow_cup'
              ? '#C084FC'
              : '#EF4444';

  ctx.lineWidth = 2.8;
  ctx.strokeStyle = '#14110F';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Rubber-hose legs
  const legSwing = isMoving ? Math.sin(time * 18) * 9 : 0;
  ctx.beginPath();
  ctx.moveTo(-6, -10);
  ctx.quadraticCurveTo(-8, -3, -8 + legSwing, 0);
  ctx.moveTo(6, -10);
  ctx.quadraticCurveTo(8, -3, 8 - legSwing, 0);
  ctx.stroke();

  // Shoes with warm leather specular highlight
  ctx.fillStyle = '#5C3A21';
  ctx.beginPath();
  ctx.ellipse(-9 + legSwing, -1, 7.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(9 - legSwing, -1, 7.5, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 240, 210, 0.42)';
  ctx.beginPath();
  ctx.ellipse(11 - legSwing, -2.5, 3, 1.3, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Shorts with subtle bottom cel shade
  ctx.fillStyle = pantsColor;
  ctx.beginPath();
  ctx.roundRect(-11, -22 + bob * 0.3, 22, 13, 4);
  ctx.fill();
  ctx.fillStyle = pantsShadow;
  ctx.beginPath();
  ctx.roundRect(-11, -14 + bob * 0.3, 22, 5, [0, 0, 4, 4]);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-11, -22 + bob * 0.3, 22, 13, 4);
  ctx.stroke();

  // Black sweater torso with crisp collar rim
  ctx.fillStyle = '#1C1917';
  ctx.beginPath();
  ctx.roundRect(-9, -31 + bob * 0.4, 18, 12, 4);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 253, 245, 0.25)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-6, -29 + bob * 0.4);
  ctx.lineTo(6, -29 + bob * 0.4);
  ctx.stroke();
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.8;

  // Cup / Mug / Chalice head
  ctx.save();
  ctx.translate(0, -43 + bob);

  // Cup handle on back
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.arc(-15, 0, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.strokeStyle = heroStyle === 'chalice_gold' ? '#FDE68A' : '#FFFBEB';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(-15, 0, 7, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();

  // Main porcelain cup head with Opus 5.6 radial enamel shading
  const cupGrad = ctx.createRadialGradient(-4, -6, 2, 0, 0, 18);
  cupGrad.addColorStop(0, heroStyle === 'shadow_cup' ? '#EDE9FE' : '#FFFFFF');
  cupGrad.addColorStop(
    0.68,
    heroStyle === 'chalice_gold'
      ? '#FEF3C7'
      : heroStyle === 'ink_knight'
        ? '#CBD5E1'
        : heroStyle === 'cyber_cup'
          ? '#CFFAFE'
          : heroStyle === 'shadow_cup'
            ? '#A78BFA'
            : '#FFFDF7'
  );
  cupGrad.addColorStop(
    1,
    heroStyle === 'chalice_gold'
      ? '#F59E0B'
      : heroStyle === 'ink_knight'
        ? '#475569'
        : heroStyle === 'cyber_cup'
          ? '#06B6D4'
          : heroStyle === 'shadow_cup'
            ? '#5B21B6'
            : '#E7E5E4'
  );
  ctx.fillStyle = cupGrad;
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-15, -13);
  ctx.lineTo(15, -13);
  ctx.quadraticCurveTo(16, 12, 0, 14);
  ctx.quadraticCurveTo(-16, 12, -15, -13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Porcelain specular rim crescent along left cheek & top rim
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(-8, -3, 3.2, 7.5, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20, 17, 15, 0.16)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-12, -10.5);
  ctx.lineTo(12, -10.5);
  ctx.stroke();
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.6;

  // Straw (bent 1930s) with crisp bevel
  ctx.save();
  ctx.translate(-5, -13);
  ctx.rotate(-0.2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-3, -12, 5.5, 12);
  ctx.strokeRect(-3, -12, 5.5, 12);
  ctx.fillStyle = strawStripe;
  ctx.fillRect(-3, -9, 5.5, 3);
  ctx.fillRect(-3, -3, 5.5, 3);
  ctx.restore();

  // Eyes (facing forward-right)
  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.ellipse(2, -2, 5.5, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(10, -2, 5, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pie-cut pupils + catchlights
  ctx.fillStyle = '#14110F';
  ctx.beginPath();
  ctx.arc(4, -2, 2.5, 0.3, Math.PI * 1.8);
  ctx.lineTo(4, -2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(11.5, -2, 2.3, 0.3, Math.PI * 1.8);
  ctx.lineTo(11.5, -2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(3.1, -3.2, 0.9, 0, Math.PI * 2);
  ctx.arc(10.7, -3.1, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Glossy Nose
  ctx.fillStyle = strawStripe;
  ctx.beginPath();
  ctx.arc(13, 3, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.arc(12.2, 2.1, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Finger gun glove pointing forward or up + animated muzzle flare
  ctx.save();
  ctx.translate(10, 17);
  if (aimUp) ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#FFFDF7';
  ctx.beginPath();
  ctx.roundRect(0, -4, 14, 7.5, 3);
  ctx.fill();
  ctx.stroke();
  // Animated golden starburst muzzle spark
  const flarePulse = 0.75 + Math.abs(Math.sin(time * 28)) * 0.6;
  ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
  ctx.beginPath();
  ctx.arc(16, -0.5, 7 * flarePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(15.5, -0.5, 3.4 * flarePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(15.5, -0.5, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
  ctx.restore();
}

const ICONIC_FACE_ANCHORS: Partial<
  Record<
    CupheadBossShape,
    { cx: number; eyeY: number; eyeDx: number; mouthY: number; headW: number; templeX: number; templeY: number }[]
  >
> = {
  laurel_hardy: [
    { cx: -26, eyeY: -16, eyeDx: 5, mouthY: -4, headW: 14, templeX: -36, templeY: -26 },
    { cx: 22, eyeY: -17, eyeDx: 7, mouthY: -2, headW: 19, templeX: 35, templeY: -27 },
  ],
  charlie_chaplin: [{ cx: 0, eyeY: -28, eyeDx: 8, mouthY: -12, headW: 20, templeX: 17, templeY: -36 }],
  al_capone: [{ cx: 0, eyeY: -26, eyeDx: 10, mouthY: -9, headW: 22, templeX: 19, templeY: -33 }],
  jerry_mouse: [{ cx: 0, eyeY: -24, eyeDx: 10, mouthY: -3, headW: 26, templeX: 22, templeY: -34 }],
  bugs_bunny: [{ cx: 0, eyeY: -24, eyeDx: 8, mouthY: -7, headW: 22, templeX: 19, templeY: -36 }],
  popeye_sailor: [{ cx: 0, eyeY: -24, eyeDx: 9, mouthY: -7, headW: 23, templeX: 21, templeY: -33 }],
  tom_cat: [{ cx: 0, eyeY: -24, eyeDx: 10, mouthY: -2, headW: 26, templeX: 22, templeY: -34 }],
  groucho_marx: [{ cx: 0, eyeY: -23, eyeDx: 10, mouthY: -6, headW: 22, templeX: 20, templeY: -34 }],
  betty_boop: [{ cx: 0, eyeY: -19, eyeDx: 10, mouthY: -4, headW: 23, templeX: 20, templeY: -31 }],
  mighty_mouse: [{ cx: 0, eyeY: -24, eyeDx: 9, mouthY: -6, headW: 22, templeX: 20, templeY: -33 }],
  w_c_fields: [{ cx: 0, eyeY: -21, eyeDx: 10, mouthY: -5, headW: 24, templeX: 21, templeY: -29 }],
  woody_woodpecker: [{ cx: 0, eyeY: -22, eyeDx: 9, mouthY: -6, headW: 21, templeX: 18, templeY: -34 }],
  marilyn_monroe: [{ cx: 0, eyeY: -22, eyeDx: 9, mouthY: -6, headW: 21, templeX: 19, templeY: -32 }],
  daffy_duck: [{ cx: 0, eyeY: -28, eyeDx: 8, mouthY: -10, headW: 21, templeX: 18, templeY: -38 }],
  frankenstein_monster: [{ cx: 0, eyeY: -18, eyeDx: 11, mouthY: -2, headW: 23, templeX: 20, templeY: -31 }],
  james_dean: [{ cx: 0, eyeY: -24, eyeDx: 9, mouthY: -8, headW: 20, templeX: 17, templeY: -34 }],
  bela_dracula: [{ cx: 0, eyeY: -22, eyeDx: 9, mouthY: -7, headW: 20, templeX: 18, templeY: -34 }],
  humphrey_bogart: [{ cx: 0, eyeY: -22, eyeDx: 9, mouthY: -8, headW: 20, templeX: 18, templeY: -31 }],
  elvis_presley: [{ cx: 0, eyeY: -22, eyeDx: 8, mouthY: -8, headW: 20, templeX: 18, templeY: -34 }],
  king_kong: [{ cx: 0, eyeY: -28, eyeDx: 11, mouthY: -8, headW: 28, templeX: 25, templeY: -40 }],
};

function drawAngerVein(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, time: number) {
  const pulse = 1 + Math.sin(time * 24) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * pulse, s * pulse);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, -2); ctx.quadraticCurveTo(-2, -2, -2, -6);
  ctx.moveTo(6, -2); ctx.quadraticCurveTo(2, -2, 2, -6);
  ctx.moveTo(-6, 2); ctx.quadraticCurveTo(-2, 2, -2, 6);
  ctx.moveTo(6, 2); ctx.quadraticCurveTo(2, 2, 2, 6);
  ctx.stroke();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

export function drawRubberHoseBoss(
  ctx: CanvasRenderingContext2D,
  shape: CupheadBossShape,
  x: number,
  y: number,
  scale: number,
  phase: 1 | 2 | 3,
  time: number,
  palette: CupheadPalette,
  hitFlash: number,
  isLaughing = false,
  laughLang: 'en' | 'ar' = 'en',
  landmark?: CupheadWorldLandmark,
  mood?: CupheadBossMood,
  heroStyle: CupheadHeroStyle = 'cup_red',
  topicLabel?: string
) {
  const activeMood: CupheadBossMood = mood ?? (isLaughing ? 'laugh' : 'evil');
  const isLaugh = activeMood === 'laugh';
  const isScream = activeMood === 'scream';
  const isRage = activeMood === 'rage';
  const heroRivalry = getHeroRivalryData(heroStyle, topicLabel);

  ctx.save();
  ctx.translate(x, y);

  // Expressive body squash/stretch, bounce, shake, & forward lean driven by activeMood
  const bounce = isLaugh
    ? Math.abs(Math.sin(time * 26)) * 8.5
    : isScream
      ? Math.sin(time * 48) * 3.5
      : isRage
        ? Math.abs(Math.sin(time * 18)) * 5.5
        : Math.abs(Math.sin(time * 5.2)) * 2.5;
  const shakeX = isScream
    ? Math.sin(time * 62) * 5.2
    : isRage
      ? Math.sin(time * 44) * 3.4
      : 0;
  const tilt = isLaugh
    ? Math.sin(time * 20) * 0.095
    : isScream
      ? Math.sin(time * 38) * 0.06
      : isRage
        ? -0.055 + Math.sin(time * 28) * 0.045
        : Math.sin(time * 3.1) * 0.025;
  ctx.translate(shakeX, -bounce);
  ctx.rotate(tilt);

  const pulse = isScream
    ? 1 + Math.sin(time * 36) * 0.085
    : isRage
      ? 1.035 + Math.sin(time * 24) * 0.065
      : isLaugh
        ? 1 + Math.sin(time * 24) * 0.075
        : 1 + Math.sin(time * (phase === 3 ? 8 : 4.5)) * 0.045;
  // Scream stretches vertically; rage widens powerfully; laugh bounces rhythmically
  const sx = isScream ? scale * (2 - pulse) : scale * pulse;
  const sy = isScream ? scale * pulse : scale * (2 - pulse);
  ctx.scale(sx, sy);

  ctx.lineWidth = 3.2;
  ctx.strokeStyle = palette.inkColor;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const enraged = phase >= 2 || isRage || isScream;
  const fillMain = hitFlash > 0 ? '#FFFDF7' : palette.bossPrimary;
  const fillSub = hitFlash > 0 ? '#FEF08A' : palette.bossSecondary;
  const fillAcc = hitFlash > 0 ? '#FFFFFF' : palette.bossAccent;

  // Sinister dark-crimson villain aura pulsing behind EVERY final boss (intensified by mood!)
  ctx.save();
  const auraR =
    (isRage ? 104 : isScream ? 100 : isLaugh ? 94 : phase === 3 ? 86 : phase === 2 ? 74 : 66) +
    Math.sin(time * (isRage ? 22 : isScream ? 28 : 9)) * 7;
  const auraGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, auraR);
  if (isRage) {
    auraGrad.addColorStop(0, 'rgba(220, 38, 38, 0.72)');
    auraGrad.addColorStop(0.5, 'rgba(234, 88, 12, 0.42)');
  } else if (isScream) {
    auraGrad.addColorStop(0, 'rgba(190, 18, 60, 0.68)');
    auraGrad.addColorStop(0.5, 'rgba(126, 34, 206, 0.36)');
  } else if (isLaugh) {
    auraGrad.addColorStop(0, 'rgba(220, 38, 38, 0.58)');
    auraGrad.addColorStop(0.58, 'rgba(202, 138, 4, 0.25)');
  } else {
    auraGrad.addColorStop(0, phase === 3 ? 'rgba(239, 68, 68, 0.48)' : 'rgba(153, 27, 27, 0.34)');
    auraGrad.addColorStop(0.58, phase === 3 ? 'rgba(127, 29, 29, 0.26)' : 'rgba(88, 28, 135, 0.16)');
  }
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(0, 0, auraR, 0, Math.PI * 2);
  ctx.fill();

  // Articulated Biomechanical Boss Throne & Phase 2/3 Armored Wings/Cannons behind every boss
  ctx.save();
  ctx.rotate(Math.sin(time * 1.9) * 0.04);
  const rigSpikes = phase === 3 ? 8 : phase === 2 ? 6 : 4;
  for (let i = 0; i < rigSpikes; i++) {
    const a = (i * Math.PI * 2) / rigSpikes + time * (phase >= 2 ? 0.55 : 0.25);
    ctx.save();
    ctx.rotate(a);
    const bladeGrad = ctx.createLinearGradient(42, 0, 74, 0);
    bladeGrad.addColorStop(0, palette.bossSecondary);
    bladeGrad.addColorStop(1, phase >= 2 ? heroRivalry.accentColor : palette.bossAccent);
    ctx.fillStyle = bladeGrad;
    ctx.strokeStyle = palette.inkColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(44, -7);
    ctx.lineTo(70 + (phase === 3 ? 12 : 0), 0);
    ctx.lineTo(44, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();

  // Rising sinister ember sparks around the boss
  const sparkCount = isRage ? 10 : isScream || isLaugh ? 8 : 6;
  for (let sp = 0; sp < sparkCount; sp++) {
    const prog = (time * (isRage ? 1.8 : 0.95) + sp * (1 / sparkCount)) % 1;
    const ang = sp * ((Math.PI * 2) / sparkCount) + Math.sin(time * 2 + sp) * 0.3;
    const ex = Math.cos(ang) * (42 + prog * 30);
    const ey = 34 - prog * 108;
    ctx.globalAlpha = (1 - prog) * (isRage || isScream || isLaugh ? 0.95 : 0.55);
    ctx.fillStyle = isRage ? (sp % 2 === 0 ? '#FF4500' : '#FEF08A') : sp % 2 === 0 ? '#EF4444' : '#FACC15';
    ctx.beginPath();
    ctx.arc(ex, ey, isRage ? 3.8 : isLaugh || isScream ? 3.2 : 2.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Sonic SCREAM shockwave rings expanding from behind the boss
  if (isScream) {
    for (let r = 0; r < 3; r++) {
      const wave = (time * 2.5 + r * 0.33) % 1;
      ctx.globalAlpha = (1 - wave) * 0.78;
      ctx.strokeStyle = r % 2 === 0 ? '#FFFFFF' : '#FB7185';
      ctx.lineWidth = 4 - wave * 2.5;
      ctx.beginPath();
      ctx.arc(0, -10, 38 + wave * 68, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // RAGE crimson lightning bolts & erupting fury steam clouds from both shoulders
  if (isRage) {
    for (const dir of [-1, 1]) {
      for (let st = 0; st < 2; st++) {
        const sp = (time * 2.2 + st * 0.5) % 1;
        const px = dir * (40 + sp * 24);
        const py = -14 - sp * 46;
        ctx.globalAlpha = (1 - sp) * 0.82;
        ctx.fillStyle = st === 0 ? '#FFFDF5' : '#FCA5A5';
        ctx.beginPath();
        ctx.arc(px, py, 7 + sp * 10, 0, Math.PI * 2);
        ctx.fill();
      }
      // Jagged crimson rage bolt
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.6;
      const jit = Math.sin(time * 40 + dir) * 4;
      ctx.beginPath();
      ctx.moveTo(dir * 38, -28);
      ctx.lineTo(dir * 54 + jit, -44);
      ctx.lineTo(dir * 46 - jit, -54);
      ctx.lineTo(dir * 62 + jit, -70);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // Rotating rim energy ticks in Phase 3 or during active moods
  if (phase === 3 || isLaugh || isRage || isScream) {
    ctx.strokeStyle = isRage
      ? 'rgba(255, 69, 0, 0.78)'
      : isScream
        ? 'rgba(244, 114, 182, 0.75)'
        : isLaugh
          ? 'rgba(248, 113, 113, 0.65)'
          : 'rgba(254, 240, 138, 0.55)';
    ctx.lineWidth = 2.4;
    for (let r = 0; r < 6; r++) {
      const ang = time * (isRage ? 4.8 : isScream ? 4.2 : isLaugh ? 3.6 : 2.2) + (r / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(0, 0, 62, ang, ang + 0.36);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Subtle rim bloom around main body outline
  ctx.shadowColor =
    hitFlash > 0
      ? '#FEF08A'
      : isRage
        ? 'rgba(255, 59, 48, 0.75)'
        : isScream
          ? 'rgba(225, 29, 72, 0.7)'
          : phase === 3
            ? 'rgba(239, 68, 68, 0.48)'
            : 'rgba(20, 17, 15, 0.30)';
  ctx.shadowBlur = hitFlash > 0 ? 18 : isRage || isScream ? 16 : phase === 3 ? 12 : 6;

  switch (shape) {
    case 'root_carrot': {
      // Giant Carrot with green leafy crown & third psychic eye in Phase 2+
      ctx.fillStyle = fillSub;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(i * 12, -62 + Math.sin(time * 5 + i) * 3, 10, 24, i * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.moveTo(-42, -45);
      ctx.quadraticCurveTo(45, -52, 42, -32);
      ctx.quadraticCurveTo(22, 55, 0, 64);
      ctx.quadraticCurveTo(-30, 52, -42, -45);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -16, -12, 11, 14, enraged);
      drawPieEye(ctx, 14, -12, 11, 14, enraged);
      if (phase >= 2) {
        ctx.fillStyle = fillAcc;
        ctx.beginPath();
        ctx.arc(-1, -33, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.arc(0, 14, 18, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'slime_blob': {
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.moveTo(-54, 42);
      ctx.quadraticCurveTo(-56, -48, 0, -48);
      ctx.quadraticCurveTo(56, -48, 54, 42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (phase >= 2) {
        // Boxing glove / crown bump
        ctx.fillStyle = fillAcc;
        ctx.beginPath();
        ctx.moveTo(-22, -46);
        ctx.lineTo(-14, -68);
        ctx.lineTo(0, -52);
        ctx.lineTo(14, -68);
        ctx.lineTo(22, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      drawPieEye(ctx, -18, -10, 12, 16, enraged);
      drawPieEye(ctx, 16, -10, 12, 16, enraged);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-24, 12, 48, 16, 6);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'frog_boxer': {
      // Big Boxer Frog with crimson boxing gloves
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.ellipse(0, 4, 48, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(0, 18, 32, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPieEye(ctx, -18, -32, 12, 13, enraged);
      drawPieEye(ctx, 14, -32, 12, 13, enraged);
      // Boxing gloves swinging
      const punch = Math.sin(time * 8) * 14;
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.arc(-52 - punch, 8, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(46 + punch, 18, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'blimp_queen': {
      // Zeppelin + crescent moon grin
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.ellipse(0, -4, 58, 36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.fillRect(-16, 32, 32, 16);
      ctx.strokeRect(-16, 32, 32, 16);
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.moveTo(46, -24);
      ctx.lineTo(70, -34);
      ctx.lineTo(62, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -20, -8, 11, 13, enraged);
      drawPieEye(ctx, 10, -8, 11, 13, enraged);
      break;
    }

    case 'flower_sun': {
      // Giant Carnation Flower with 8 petals
      ctx.fillStyle = fillSub;
      ctx.fillRect(-8, 18, 16, 44);
      ctx.strokeRect(-8, 18, 16, 44);
      ctx.fillStyle = fillMain;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.6;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 34, -10 + Math.sin(a) * 34, 17, 11, a, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.arc(0, -10, 29, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -11, -14, 9, 12, enraged);
      drawPieEye(ctx, 11, -14, 9, 12, enraged);
      break;
    }

    case 'genie_lamp': {
      // Djimmi Genie floating out of brass lamp
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.ellipse(0, 42, 34, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.ellipse(0, -6, 38, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Turban + feather
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.ellipse(0, -40, 32, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.arc(0, -44, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -13, -12, 10, 12, enraged);
      drawPieEye(ctx, 13, -12, 10, 12, enraged);
      break;
    }

    case 'clown_coaster': {
      // Beppi Clown Balloon & Coaster smile
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.arc(0, -8, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.moveTo(-24, -40);
      ctx.lineTo(0, -72);
      ctx.lineTo(24, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -14, -14, 10, 13, enraged);
      drawPieEye(ctx, 14, -14, 10, 13, enraged);
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(0, -2, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'dragon_fire': {
      // Multi-headed green dragon
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.ellipse(6, 12, 42, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Horn + flame snout
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.ellipse(-28, -16, 26, 18, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.moveTo(14, -36);
      ctx.lineTo(30, -64);
      ctx.lineTo(36, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -18, -22, 10, 12, enraged);
      drawPieEye(ctx, 6, -24, 10, 12, enraged);
      break;
    }

    case 'bird_house': {
      // Giant Wooden Cuckoo Birdhouse
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.roundRect(-42, -26, 84, 72, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.moveTo(-54, -22);
      ctx.lineTo(0, -64);
      ctx.lineTo(54, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Beak jutting left
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.lineTo(-68, 12);
      ctx.lineTo(-36, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -14, -4, 11, 13, enraged);
      drawPieEye(ctx, 16, -4, 11, 13, enraged);
      break;
    }

    case 'honey_queen': {
      // Queen Bee with Crown & Stripes
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.ellipse(0, 4, 44, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.fillRect(-38, 10, 76, 11);
      ctx.fillRect(-34, 28, 68, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath();
      ctx.ellipse(38, -24, 22, 13, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.moveTo(-18, -42);
      ctx.lineTo(-10, -62);
      ctx.lineTo(0, -48);
      ctx.lineTo(10, -62);
      ctx.lineTo(18, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -15, -14, 11, 13, enraged);
      drawPieEye(ctx, 14, -14, 11, 13, enraged);
      break;
    }

    case 'pirate_ship': {
      // Living Pirate Galleon Ship with Cannon Mouth
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.moveTo(-58, 0);
      ctx.lineTo(56, 0);
      ctx.lineTo(40, 46);
      ctx.lineTo(-42, 46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Mast & Sail
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.roundRect(-18, -62, 44, 52, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.arc(-44, 20, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -16, -24, 10, 12, enraged);
      drawPieEye(ctx, 12, -24, 10, 12, enraged);
      break;
    }

    case 'phantom_train': {
      // Ghost Locomotive with Glowing Chimney
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.roundRect(-52, -32, 104, 72, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.fillRect(-38, -62, 22, 30);
      ctx.strokeRect(-38, -62, 22, 30);
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.arc(-28, 42, 16, 0, Math.PI * 2);
      ctx.arc(24, 42, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -20, -6, 12, 14, enraged);
      drawPieEye(ctx, 14, -6, 12, 14, enraged);
      break;
    }

    case 'dice_king': {
      // King Dice Cube Head + Purple Tuxedo Suit
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.roundRect(-34, 14, 68, 42, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.roundRect(-34, -46, 68, 62, 10);
      ctx.fill();
      ctx.stroke();
      // Dice pips on forehead
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.arc(-18, -32, 4, 0, Math.PI * 2);
      ctx.arc(18, -32, 4, 0, Math.PI * 2);
      ctx.fill();
      drawPieEye(ctx, -14, -14, 10, 12, enraged);
      drawPieEye(ctx, 14, -14, 10, 12, enraged);
      // Mustache
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(-10, 4, 12, 4, -0.2, 0, Math.PI * 2);
      ctx.ellipse(10, 4, 12, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'devil_throne': {
      // Final Inkwell Devil with giant curved horns & trident glow
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.ellipse(0, 6, 46, 50, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Horns
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.moveTo(-28, -34);
      ctx.quadraticCurveTo(-56, -70, -18, -68);
      ctx.lineTo(-10, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(28, -34);
      ctx.quadraticCurveTo(56, -70, 18, -68);
      ctx.lineTo(10, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -17, -14, 12, 15, true);
      drawPieEye(ctx, 17, -14, 12, 15, true);
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.roundRect(-24, 14, 48, 16, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'robot_mech': {
      // Dr Kahl Giant Steel Robot
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.roundRect(-48, -42, 96, 92, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.arc(0, 22, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Antenna
      ctx.fillStyle = fillAcc;
      ctx.fillRect(-4, -68, 8, 26);
      ctx.strokeRect(-4, -68, 8, 26);
      drawPieEye(ctx, -18, -14, 11, 13, enraged);
      drawPieEye(ctx, 18, -14, 11, 13, enraged);
      break;
    }

    case 'mermaid_gorgon': {
      // Cala Maria Gorgon Sea Queen
      ctx.fillStyle = fillMain;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.quadraticCurveTo(i * 18, -68, i * 24 + Math.sin(time * 7 + i) * 6, -42);
        ctx.lineTo(i * 10, -28);
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.ellipse(0, 8, 42, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -15, -6, 11, 13, enraged);
      drawPieEye(ctx, 15, -6, 11, 13, enraged);
      break;
    }

    case 'candy_castle': {
      // Whipped Cream Castle + Baroness Spire
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.roundRect(-44, -22, 88, 68, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillAcc;
      ctx.beginPath();
      ctx.ellipse(0, -24, 48, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.moveTo(-20, -34);
      ctx.lineTo(0, -68);
      ctx.lineTo(20, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -15, -2, 10, 12, enraged);
      drawPieEye(ctx, 15, -2, 10, 12, enraged);
      break;
    }

    case 'theater_marionette': {
      // Velvet Puppet Star with Crown
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.ellipse(0, 4, 38, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.arc(0, -44, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -14, -10, 10, 13, enraged);
      drawPieEye(ctx, 14, -10, 10, 13, enraged);
      break;
    }

    case 'rat_tank': {
      // Tin Can Tank + Rat Ears
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.roundRect(-48, -14, 96, 48, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.arc(-22, -32, 16, 0, Math.PI * 2);
      ctx.arc(22, -32, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1C1917';
      ctx.fillRect(-62, 4, 24, 12);
      ctx.strokeRect(-62, 4, 24, 12);
      drawPieEye(ctx, -14, -10, 9, 11, enraged);
      drawPieEye(ctx, 14, -10, 9, 11, enraged);
      break;
    }

    case 'clock_phantom': {
      // Brass Pendulum Clock Boss
      ctx.fillStyle = fillMain;
      ctx.beginPath();
      ctx.arc(0, -4, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = fillSub;
      ctx.beginPath();
      ctx.arc(0, -4, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Clock hands
      ctx.strokeStyle = fillAcc;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(Math.cos(time * 4) * 22, -4 + Math.sin(time * 4) * 22);
      ctx.stroke();
      drawPieEye(ctx, -13, -12, 9, 11, enraged);
      drawPieEye(ctx, 13, -12, 9, 11, enraged);
      break;
    }

    case 'laurel_hardy': {
      // LAUREL & HARDY: Slim Stan Laurel (left) + Plump Oliver Hardy (right) in iconic bowler hats
      const laughGap = isLaughing ? 8 + Math.abs(Math.sin(time * 24)) * 7 : 4;
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#FDE6D2';

      // === STAN LAUREL (Left, slim, tall, tilted bowler hat, necktie) ===
      ctx.save();
      ctx.translate(-26, 2);
      // Slim dark jacket & trousers
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#334155';
      ctx.beginPath();
      ctx.roundRect(-14, 2, 28, 50, 7);
      ctx.fill();
      ctx.stroke();
      // White shirt & crooked blue necktie
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.moveTo(-6, 3);
      ctx.lineTo(6, 3);
      ctx.lineTo(0, 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#2563EB';
      ctx.beginPath();
      ctx.moveTo(-2.5, 5);
      ctx.lineTo(2.5, 5);
      ctx.lineTo(5, 28);
      ctx.lineTo(0, 34);
      ctx.lineTo(-4, 27);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tall narrow head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -16, 15, 21, -0.05, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tuft of messy hair sticking out
      ctx.fillStyle = '#92400E';
      ctx.beginPath();
      ctx.moveTo(-14, -27);
      ctx.lineTo(-20, -34);
      ctx.lineTo(-10, -32);
      ctx.closePath();
      ctx.fill();
      // Tilted black Bowler Hat
      ctx.save();
      ctx.rotate(-0.14);
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, -32, 20, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -33, 14, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      // Evil grinning eyes + goofy Stan laugh
      drawPieEye(ctx, -5, -18, 4.5, 6, true);
      drawPieEye(ctx, 5, -18, 4.5, 6, true);
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.ellipse(0, -4, 7.5, laughGap * 0.65, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // === OLIVER HARDY (Right, wide plump belly, bushy mustache, bow tie, bowler hat) ===
      ctx.save();
      ctx.translate(22, 0);
      // Wide plump dark suit
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#1E1B18';
      ctx.beginPath();
      ctx.ellipse(0, 28, 28, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White vest + red polka bow tie
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.ellipse(0, 22, 13, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(0, 11);
      ctx.lineTo(-10, 16);
      ctx.closePath();
      ctx.moveTo(10, 6);
      ctx.lineTo(0, 11);
      ctx.lineTo(10, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Round plump head with double chin
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -14, 21, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Classic Ollie Bowler Hat
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, -30, 26, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -31, 18, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Menacing slanted brows + glowing eyes
      drawPieEye(ctx, -7, -17, 5.2, 6.5, true);
      drawPieEye(ctx, 7, -17, 5.2, 6.5, true);
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-15, -24);
      ctx.lineTo(-3, -20);
      ctx.moveTo(15, -24);
      ctx.lineTo(3, -20);
      ctx.stroke();
      // Signature Hardy wide toothbrush mustache
      ctx.fillStyle = '#1C1917';
      ctx.beginPath();
      ctx.roundRect(-8.5, -10, 17, 5.5, 2);
      ctx.fill();
      // Maniacal laughing mouth
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.ellipse(0, -1, 10, laughGap * 0.85, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'charlie_chaplin': {
      // CHARLIE CHAPLIN ("The Tramp"): small bowler, toothbrush mustache, tight coat, baggy trousers, big shoes, spinning cane!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#FDE6D2';
      const caneSwing = Math.sin(time * (isLaughing ? 12 : 5)) * 0.35;
      const laughGap = isLaughing ? 10 + Math.abs(Math.sin(time * 24)) * 7 : 5;

      // Oversized classic Tramp clown shoes pointing outward
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(-20, 56, 17, 7.5, -0.1, 0, Math.PI * 2);
      ctx.ellipse(20, 56, 17, 7.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Baggy Tramp trousers
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#292524';
      ctx.beginPath();
      ctx.roundRect(-22, 22, 18, 32, 6);
      ctx.roundRect(4, 22, 18, 32, 6);
      ctx.fill();
      ctx.stroke();

      // Tight black frock coat + white shirt & dark tie
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#14110F';
      ctx.beginPath();
      ctx.moveTo(-22, -4);
      ctx.lineTo(22, -4);
      ctx.lineTo(18, 28);
      ctx.lineTo(-18, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.lineTo(8, -3);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.lineTo(2, -1);
      ctx.lineTo(4, 15);
      ctx.lineTo(0, 19);
      ctx.lineTo(-4, 15);
      ctx.closePath();
      ctx.fill();

      // Twirling bamboo cane with curved handle (left hand)
      ctx.save();
      ctx.translate(-34, 16);
      ctx.rotate(-0.2 + caneSwing);
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(0, 44);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-6, -16, 6, Math.PI, 0);
      ctx.stroke();
      // Tiny glowing lantern hanging off cane in China stage
      if (landmark === 'china_great_wall') {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.ellipse(-10, -2, 6, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();

      // Expressive face
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -24, 21, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Iconic curly hair tufts on sides
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.arc(-20, -26, 7, 0, Math.PI * 2);
      ctx.arc(20, -26, 7, 0, Math.PI * 2);
      ctx.fill();

      // Iconic SMALL round Bowler Hat
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, -44, 25, 5.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -45, 16.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Expressive slanted brows & glowing crimson-tinted pie eyes
      drawPieEye(ctx, -8, -28, 5.5, 7, true);
      drawPieEye(ctx, 8, -28, 5.5, 7, true);
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-16, -37);
      ctx.lineTo(-4, -33);
      ctx.moveTo(16, -37);
      ctx.lineTo(4, -33);
      ctx.stroke();

      // Unmistakable tiny square TOOTHBRUSH MUSTACHE
      ctx.fillStyle = '#090808';
      ctx.fillRect(-5.5, -18, 11, 6.5);

      // Evil laughing grin under mustache
      ctx.fillStyle = '#140507';
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, -10);
      ctx.quadraticCurveTo(0, -10 + laughGap * 1.4, 12, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'al_capone': {
      // AL CAPONE: Broad pinstripe gangster suit, tilted fedora, iconic cheek scar, lit cigar & smoke, Tommy-gun!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#F3C8A8';
      const laughGap = isLaughing ? 10 + Math.abs(Math.sin(time * 22)) * 7 : 5;

      // Wide double-breasted pinstripe gangster coat
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-38, -2, 76, 56, 12);
      ctx.fill();
      ctx.stroke();
      // Vertical pinstripes
      ctx.strokeStyle = 'rgba(226,232,240,0.3)';
      ctx.lineWidth = 1.4;
      for (let px = -28; px <= 28; px += 11) {
        ctx.beginPath();
        ctx.moveTo(px, 2);
        ctx.lineTo(px, 50);
        ctx.stroke();
      }
      ctx.strokeStyle = palette.inkColor;
      ctx.lineWidth = 3;
      // White shirt + crimson mobster tie
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.moveTo(-11, -1);
      ctx.lineTo(11, -1);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-4, 0);
      ctx.lineTo(4, 0);
      ctx.lineTo(6, 26);
      ctx.lineTo(0, 32);
      ctx.lineTo(-6, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White silk pocket square
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(16, 12, 11, 7);

      // Classic 1920s Tommy-Gun silhouette pointing left
      ctx.save();
      ctx.translate(-34, 24);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-34, -5, 42, 9);
      ctx.strokeRect(-34, -5, 42, 9);
      // Round drum magazine
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(-8, 10, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Square heavy gangster jaw/head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.roundRect(-24, -44, 48, 44, 16);
      ctx.fill();
      ctx.stroke();

      // Iconic diagonal CHEEK SCAR ("Scarface")
      ctx.strokeStyle = '#991B1B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(8, -22);
      ctx.lineTo(19, -9);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, -19);
      ctx.lineTo(13, -21);
      ctx.moveTo(14, -14);
      ctx.lineTo(17, -16);
      ctx.stroke();

      // Tilted Pinstripe Mobster Fedora with crimson band
      ctx.save();
      ctx.rotate(-0.09);
      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, -40, 38, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-22, -40);
      ctx.lineTo(-17, -64);
      ctx.quadraticCurveTo(0, -58, 17, -64);
      ctx.lineTo(22, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crimson hatband
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-20, -46, 40, 6);
      ctx.restore();

      // Menacing gangster eyes & angry V-brows
      drawPieEye(ctx, -10, -26, 6, 7.5, true);
      drawPieEye(ctx, 10, -26, 6, 7.5, true);
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-20, -34);
      ctx.lineTo(-4, -29);
      ctx.moveTo(20, -34);
      ctx.lineTo(4, -29);
      ctx.stroke();

      // Evil smirk/laugh + thick glowing CIGAR + rising cartoon smoke rings
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-14, -11);
      ctx.quadraticCurveTo(0, -10 + laughGap * 1.4, 14, -11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Cigar
      ctx.fillStyle = '#78350F';
      ctx.save();
      ctx.translate(-12, -10);
      ctx.rotate(0.22);
      ctx.fillRect(-22, -4, 22, 8);
      ctx.strokeRect(-22, -4, 22, 8);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-22, -4, 4, 8);
      ctx.restore();
      // Smoke puffs
      ctx.fillStyle = 'rgba(226,232,240,0.65)';
      const sRise = (time * 24) % 28;
      ctx.beginPath();
      ctx.arc(-38, -16 - sRise * 0.7, 6, 0, Math.PI * 2);
      ctx.arc(-44, -28 - sRise * 0.85, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'jerry_mouse': {
      // JERRY (Tom & Jerry): Warm brown mischievous cartoon mouse, huge round pink-lined ears, whiskers, tail, golden Swiss cheese!
      const furMain = hitFlash > 0 ? '#FFFFFF' : '#B45309';
      const furBelly = hitFlash > 0 ? '#FEF08A' : '#FDE68A';
      const earPink = '#F472B6';
      const laughGap = isLaughing ? 12 + Math.abs(Math.sin(time * 26)) * 8 : 6;

      // Long waving mouse tail behind
      ctx.strokeStyle = '#92400E';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(22, 36);
      ctx.bezierCurveTo(64, 34, 58, -8 + Math.sin(time * 6) * 14, 72, -16);
      ctx.stroke();
      ctx.strokeStyle = palette.inkColor;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Golden Swiss Cheese wedge prop in hand
      ctx.save();
      ctx.translate(-38, 22);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = palette.inkColor;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-22, 16);
      ctx.lineTo(14, 16);
      ctx.lineTo(10, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(-2, 6, 4, 0, Math.PI * 2);
      ctx.arc(6, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Plump playful mouse torso + cream belly
      ctx.fillStyle = furMain;
      ctx.beginPath();
      ctx.ellipse(0, 24, 29, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = furBelly;
      ctx.beginPath();
      ctx.ellipse(-2, 26, 17, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      // HUGE iconic round Jerry ears with pink insides
      ctx.fillStyle = furMain;
      ctx.beginPath();
      ctx.arc(-28, -42, 23, 0, Math.PI * 2);
      ctx.arc(28, -42, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = earPink;
      ctx.beginPath();
      ctx.arc(-28, -42, 15, 0, Math.PI * 2);
      ctx.arc(28, -42, 15, 0, Math.PI * 2);
      ctx.fill();

      // Cute wide cartoon mouse head + cheek tufts
      ctx.fillStyle = furMain;
      ctx.beginPath();
      ctx.ellipse(0, -18, 28, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = furBelly;
      ctx.beginPath();
      ctx.ellipse(0, -10, 22, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // Expressive mischievous eyes + angry brows
      drawPieEye(ctx, -10, -24, 8, 11, true);
      drawPieEye(ctx, 10, -24, 8, 11, true);
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-20, -35);
      ctx.lineTo(-4, -31);
      ctx.moveTo(20, -35);
      ctx.lineTo(4, -31);
      ctx.stroke();

      // Shiny black button nose
      ctx.fillStyle = '#0F0A0A';
      ctx.beginPath();
      ctx.ellipse(0, -14, 6.5, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Long twitching whiskers
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 2;
      const wTw = Math.sin(time * 12) * 2;
      ctx.beginPath();
      ctx.moveTo(-18, -11);
      ctx.lineTo(-42, -16 + wTw);
      ctx.moveTo(-18, -8);
      ctx.lineTo(-44, -6 - wTw);
      ctx.moveTo(18, -11);
      ctx.lineTo(42, -16 + wTw);
      ctx.moveTo(18, -8);
      ctx.lineTo(44, -6 - wTw);
      ctx.stroke();

      // Wide mischievous laughing mouth
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.quadraticCurveTo(0, -6 + laughGap * 1.4, 14, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(0, -2 + laughGap * 0.4, 6, 3.2, 0, 0, Math.PI);
      ctx.fill();
      break;
    }

    case 'bugs_bunny': {
      // BUGS BUNNY: Tall upright grey-white ears, fluffy cheek tufts, iconic buck teeth, white gloves, leafy carrot!
      const furGrey = hitFlash > 0 ? '#FFFFFF' : '#94A3B8';
      const furWhite = '#FFFDF8';
      const earPink = '#F472B6';
      const laughGap = isLaughing ? 12 + Math.abs(Math.sin(time * 24)) * 8 : 6;

      // Iconic tall upright rabbit ears (one slightly bent playfully!)
      ctx.save();
      ctx.fillStyle = furGrey;
      ctx.beginPath();
      ctx.ellipse(-14, -68, 10, 36, -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = earPink;
      ctx.beginPath();
      ctx.ellipse(-14, -66, 5.2, 26, -0.14, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = furGrey;
      ctx.beginPath();
      ctx.ellipse(16, -64, 10, 34, 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = earPink;
      ctx.beginPath();
      ctx.ellipse(16, -62, 5.2, 25, 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Tall lean bunny torso + white chest belly
      ctx.fillStyle = furGrey;
      ctx.beginPath();
      ctx.ellipse(0, 26, 25, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = furWhite;
      ctx.beginPath();
      ctx.ellipse(-2, 28, 16, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      // White cartoon glove holding giant leafy CARROT
      ctx.save();
      ctx.translate(-34, 14);
      ctx.rotate(-0.45);
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(-9, -34);
      ctx.lineTo(0, -28);
      ctx.lineTo(9, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-10, -18);
      ctx.lineTo(10, -18);
      ctx.lineTo(0, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-28, 18, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Bunny head + fluffy signature white cheek tufts
      ctx.fillStyle = furGrey;
      ctx.beginPath();
      ctx.ellipse(0, -20, 23, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = furWhite;
      ctx.beginPath();
      ctx.moveTo(-36, -12);
      ctx.lineTo(-18, -20);
      ctx.lineTo(-22, -4);
      ctx.closePath();
      ctx.moveTo(36, -12);
      ctx.lineTo(18, -20);
      ctx.lineTo(22, -4);
      ctx.closePath();
      ctx.ellipse(0, -10, 19, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Mischievous Bugs eyes + slanted brows
      drawPieEye(ctx, -8, -24, 6.5, 9.5, true);
      drawPieEye(ctx, 8, -24, 6.5, 9.5, true);
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-17, -36);
      ctx.lineTo(-3, -32);
      ctx.moveTo(17, -36);
      ctx.lineTo(3, -32);
      ctx.stroke();

      // Little pink triangle nose
      ctx.fillStyle = '#EC4899';
      ctx.beginPath();
      ctx.moveTo(-6, -15);
      ctx.lineTo(6, -15);
      ctx.lineTo(0, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wide cocky grin + unmistakable twin BUCK TEETH
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-15, -6);
      ctx.quadraticCurveTo(0, -6 + laughGap * 1.45, 15, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-7, -6, 6.5, 9);
      ctx.strokeRect(-7, -6, 6.5, 9);
      ctx.fillRect(0.5, -6, 6.5, 9);
      ctx.strokeRect(0.5, -6, 6.5, 9);
      break;
    }

    case 'popeye_sailor': {
      // POPEYE THE SAILOR (Iconic 1930s Fleischer legend!): Sailor cap, squinting eye, giant anchor-tattooed forearms, corncob pipe, spinach tin!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#F3C8A8';
      const laughGap = isLaughing ? 10 + Math.abs(Math.sin(time * 24)) * 7 : 5;
      const flex = Math.sin(time * (isLaughing ? 12 : 4.5)) * 5;

      // Navy sailor shirt + red sailor collar
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-30, -2, 60, 56, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(24, 0);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Gold brass buttons
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-8, 28, 3.2, 0, Math.PI * 2);
      ctx.arc(8, 28, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // HUGE iconic bulging Popeye forearms with black anchor tattoo
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(-44, 18 - flex * 0.5, 22, 16, -0.35, 0, Math.PI * 2);
      ctx.ellipse(44, 18 + flex * 0.5, 22, 16, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Anchor tattoo on forearm
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-44, 11 - flex * 0.5);
      ctx.lineTo(-44, 24 - flex * 0.5);
      ctx.moveTo(-50, 19 - flex * 0.5);
      ctx.quadraticCurveTo(-44, 26 - flex * 0.5, -38, 19 - flex * 0.5);
      ctx.stroke();
      ctx.strokeStyle = palette.inkColor;
      ctx.lineWidth = 3;

      // Glowing green SPINACH CAN held in right fist
      ctx.save();
      ctx.translate(46, 0 + flex * 0.5);
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(-10, -14, 20, 22);
      ctx.strokeRect(-10, -14, 20, 22);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(-10, -5, 20, 6);
      ctx.restore();

      // Classic strong square jaw + jutting chin
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -19, 25, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -4, 11, 0, Math.PI);
      ctx.fill();
      ctx.stroke();

      // White Sailor Captain Cap tilted jauntily
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, -40, 26, 12, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E3A8A';
      ctx.fillRect(-20, -42, 40, 6);

      // Iconic SQUINTING left eye + bold open right eye
      drawPieEye(ctx, -9, -24, 6, 7.5, true);
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(4, -24);
      ctx.lineTo(17, -26);
      ctx.moveTo(5, -21);
      ctx.lineTo(16, -21);
      ctx.stroke();

      // Bulbous sailor nose
      ctx.fillStyle = '#E5B490';
      ctx.beginPath();
      ctx.arc(0, -16, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Evil laugh mouth + signature CORNCOB PIPE puffing steam
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.quadraticCurveTo(0, -6 + laughGap * 1.4, 14, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#92400E';
      ctx.fillRect(-34, -10, 22, 5);
      ctx.strokeRect(-34, -10, 22, 5);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-38, -20, 10, 14);
      ctx.strokeRect(-38, -20, 10, 14);
      // Pipe steam puffs
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      const stRise = (time * 22) % 24;
      ctx.beginPath();
      ctx.arc(-34, -26 - stRise, 5.5, 0, Math.PI * 2);
      ctx.arc(-40, -35 - stRise * 0.8, 7, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'tom_cat': {
      // TOM CAT (1940s Tom & Jerry): Blue-grey tuxedo cat, tall pointed ears, white muzzle/belly, angry brows, whiskers, golden bell!
      const furMain = hitFlash > 0 ? '#FFFFFF' : '#475569';
      const furLight = '#F8FAFC';
      const laughGap = isLaughing ? 12 + Math.abs(Math.sin(time * 24)) * 8 : 6;
      // Swishing cat tail
      ctx.strokeStyle = furMain;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(22, 34);
      ctx.bezierCurveTo(64, 30, 58, -10 + Math.sin(time * 7) * 14, 70, -24);
      ctx.stroke();
      ctx.strokeStyle = palette.inkColor;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // Torso + white chest
      ctx.fillStyle = furMain;
      ctx.beginPath();
      ctx.ellipse(0, 24, 30, 32, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = furLight;
      ctx.beginPath();
      ctx.ellipse(0, 25, 16, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      // Tall pointed cat ears
      for (const s of [-1, 1]) {
        ctx.fillStyle = furMain;
        ctx.beginPath();
        ctx.moveTo(s * 10, -34);
        ctx.lineTo(s * 30, -68);
        ctx.lineTo(s * 32, -26);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.moveTo(s * 15, -36);
        ctx.lineTo(s * 26, -58);
        ctx.lineTo(s * 27, -30);
        ctx.closePath();
        ctx.fill();
      }
      // Head + cheek fur tufts
      ctx.fillStyle = furMain;
      ctx.beginPath();
      ctx.ellipse(0, -18, 28, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = furLight;
      ctx.beginPath();
      ctx.ellipse(0, -9, 23, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bright yellow cat eyes with angry slant
      drawPieEye(ctx, -10, -24, 7.5, 10, true);
      drawPieEye(ctx, 10, -24, 7.5, 10, true);
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(-22, -35);
      ctx.lineTo(-3, -30);
      ctx.moveTo(22, -35);
      ctx.lineTo(3, -30);
      ctx.stroke();
      // White muzzle nose & whiskers
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, -14, 6.5, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0F0A0A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-18, -11); ctx.lineTo(-42, -16);
      ctx.moveTo(-18, -7); ctx.lineTo(-44, -4);
      ctx.moveTo(18, -11); ctx.lineTo(42, -16);
      ctx.moveTo(18, -7); ctx.lineTo(44, -4);
      ctx.stroke();
      // Evil wide grin
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.quadraticCurveTo(0, -5 + laughGap * 1.4, 16, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(0, -1 + laughGap * 0.4, 7, 3.2, 0, 0, Math.PI);
      ctx.fill();
      break;
    }

    case 'groucho_marx': {
      // GROUCHO MARX (1930s): Round spectacles, huge painted greasepaint eyebrows & mustache, tuxedo, lit cigar!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#FDE6D2';
      const laughGap = isLaughing ? 10 + Math.abs(Math.sin(time * 24)) * 6 : 5;
      // Dark tailcoat & white bowtie
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#18181B';
      ctx.beginPath();
      ctx.roundRect(-28, -2, 56, 56, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.moveTo(-10, -1); ctx.lineTo(10, -1); ctx.lineTo(0, 22); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-8, 2); ctx.lineTo(0, 6); ctx.lineTo(-8, 10); ctx.closePath();
      ctx.moveTo(8, 2); ctx.lineTo(0, 6); ctx.lineTo(8, 10); ctx.closePath();
      ctx.fill();
      // Oval head + slicked hair
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -22, 23, 25, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.arc(0, -32, 22, Math.PI, 0);
      ctx.fill();
      // Thick unmistakable Groucho EYEBROWS
      ctx.fillStyle = '#0B0909';
      ctx.beginPath();
      ctx.roundRect(-20, -36, 16, 7.5, 3);
      ctx.roundRect(4, -36, 16, 7.5, 3);
      ctx.fill();
      // Round wire spectacles + glowing eyes
      drawPieEye(ctx, -10, -23, 6.2, 7.2, true);
      drawPieEye(ctx, 10, -23, 6.2, 7.2, true);
      ctx.strokeStyle = '#18181B';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-10, -23, 9.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(10, -23, 9.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-1, -23); ctx.lineTo(1, -23);
      ctx.stroke();
      // Signature wide greasepaint MUSTACHE
      ctx.fillStyle = '#090808';
      ctx.beginPath();
      ctx.roundRect(-17, -14, 34, 8, 2);
      ctx.fill();
      // Laughing mouth + cigar
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.quadraticCurveTo(0, -4 + laughGap * 1.3, 12, -5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-34, -8, 22, 6);
      ctx.strokeRect(-34, -8, 22, 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-34, -8, 4, 6);
      break;
    }

    case 'betty_boop': {
      // BETTY BOOP (1930s Fleischer icon): Glossy black curled bob, huge expressive lashed eyes, hoop earrings, red dress!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#FFF1E6';
      const laughGap = isLaughing ? 9 + Math.abs(Math.sin(time * 24)) * 6 : 4;
      // Red sleeveless flapper dress
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-18, 2);
      ctx.lineTo(18, 2);
      ctx.lineTo(28, 52);
      ctx.lineTo(-28, 52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Glossy black curly bob curls
      ctx.fillStyle = '#0F0E13';
      for (const ang of [-2.7, -2.1, -1.5, -0.9, -0.4, 0.1, 3.0]) {
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 24, -22 + Math.sin(ang) * 19, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      // Large cute stylized Betty head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -18, 25, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold hoop earrings
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-25, -10, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(25, -10, 6, 0, Math.PI * 2);
      ctx.stroke();
      // Iconic big eyes with thick curved eyelashes
      drawPieEye(ctx, -10, -19, 7.5, 9.5, true);
      drawPieEye(ctx, 10, -19, 7.5, 9.5, true);
      ctx.strokeStyle = '#090808';
      ctx.lineWidth = 2.4;
      for (const ex of [-10, 10]) {
        ctx.beginPath();
        ctx.moveTo(ex - 6, -26); ctx.lineTo(ex - 10, -32);
        ctx.moveTo(ex, -28); ctx.lineTo(ex, -34);
        ctx.moveTo(ex + 6, -26); ctx.lineTo(ex + 10, -32);
        ctx.stroke();
      }
      // Tiny cupid-bow crimson evil grin
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.ellipse(0, -4, 9, laughGap * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      break;
    }

    case 'mighty_mouse': {
      // MIGHTY MOUSE (1940s): Yellow superhero suit, flowing red cape, big round mouse ears, hero "M" emblem!
      const laughGap = isLaughing ? 11 + Math.abs(Math.sin(time * 24)) * 7 : 5;
      // Billowing red superhero cape
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.quadraticCurveTo(-56, 22 + Math.sin(time * 8) * 8, -42, 54);
      ctx.lineTo(42, 54);
      ctx.quadraticCurveTo(56, 22 - Math.sin(time * 8) * 8, 18, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Yellow heroic torso + red shorts + chest emblem
      ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#FACC15';
      ctx.beginPath();
      ctx.roundRect(-24, -2, 48, 48, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.roundRect(-22, 30, 44, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.font = 'bold 14px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('M', 0, 20);
      // Giant round mouse ears
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.arc(-26, -42, 18, 0, Math.PI * 2);
      ctx.arc(26, -42, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F472B6';
      ctx.beginPath();
      ctx.arc(-26, -42, 11, 0, Math.PI * 2);
      ctx.arc(26, -42, 11, 0, Math.PI * 2);
      ctx.fill();
      // Hero mouse head
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, -20, 24, 21, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE6D2';
      ctx.beginPath();
      ctx.ellipse(0, -12, 19, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPieEye(ctx, -9, -24, 6.5, 8.5, true);
      drawPieEye(ctx, 9, -24, 6.5, 8.5, true);
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.arc(0, -15, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-13, -7);
      ctx.quadraticCurveTo(0, -6 + laughGap * 1.35, 13, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'w_c_fields': {
      // W.C. FIELDS (1930s): Tall black top hat, jovial rosy bulbous nose, stern showman suit, cigar & fanned cards!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#F3C8A8';
      const laughGap = isLaughing ? 10 + Math.abs(Math.sin(time * 22)) * 7 : 5;
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#334155';
      ctx.beginPath();
      ctx.ellipse(0, 26, 36, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-12, 2); ctx.lineTo(12, 2); ctx.lineTo(0, 26); ctx.closePath();
      ctx.fill();
      // Wide rosy showman face
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -16, 26, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tall classic top hat
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, -35, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-18, -66, 36, 31);
      ctx.strokeRect(-18, -66, 36, 31);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-18, -42, 36, 6);
      drawPieEye(ctx, -10, -21, 5.5, 6.5, true);
      drawPieEye(ctx, 10, -21, 5.5, 6.5, true);
      // Iconic bulbous rosy nose
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -12, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-15, -2);
      ctx.quadraticCurveTo(0, -1 + laughGap * 1.4, 15, -2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'woody_woodpecker': {
      // WOODY WOODPECKER (1940s): Wild spiky bright-red head crest, royal blue wings, white belly, sharp yellow beak!
      const laughGap = isLaughing ? 12 + Math.abs(Math.sin(time * 28)) * 9 : 6;
      // Blue feathered body + white chest
      ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#2563EB';
      ctx.beginPath();
      ctx.ellipse(0, 24, 24, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(0, 25, 14, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      // Iconic swept-back SPIKY RED CREST & head
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-16, -24);
      ctx.lineTo(-4, -72);
      ctx.lineTo(10, -48);
      ctx.lineTo(28, -64);
      ctx.lineTo(22, -26);
      ctx.arc(0, -18, 22, -0.3, Math.PI * 1.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Big manic laughing eyes
      drawPieEye(ctx, -9, -22, 8, 11, true);
      drawPieEye(ctx, 9, -22, 8, 11, true);
      // Long sharp open yellow beak laughing!
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-18, -10);
      ctx.lineTo(-54, -4);
      ctx.lineTo(-14, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-16, 2);
      ctx.lineTo(-46, 4 + laughGap * 0.9);
      ctx.lineTo(-12, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'marilyn_monroe': {
      // MARILYN MONROE (1950s): Platinum blonde curled hair, flowing white halter dress, beauty mark, crimson lips!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#FFF1E6';
      const laughGap = isLaughing ? 8 + Math.abs(Math.sin(time * 20)) * 5 : 4;
      // Billowing iconic white 1950s pleated skirt
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#FFFDF7';
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.quadraticCurveTo(46, 36, 40, 56);
      ctx.lineTo(-40, 56);
      ctx.quadraticCurveTo(-46, 36, -18, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Platinum blonde wavy bob
      ctx.fillStyle = '#FEF08A';
      for (const [cx, cy, r] of [
        [-22, -26, 13], [22, -26, 13], [-24, -10, 11], [24, -10, 11], [0, -40, 18],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Face
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -18, 22, 23, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -9, -22, 6, 7.5, true);
      drawPieEye(ctx, 9, -22, 6, 7.5, true);
      // Iconic Marilyn beauty mark on cheek
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.arc(10, -11, 2.3, 0, Math.PI * 2);
      ctx.fill();
      // Glamorous crimson smiling lips
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.ellipse(0, -6, 10, laughGap * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'daffy_duck': {
      // DAFFY DUCK (1930s-40s): Sleek black duck, white neck ring, huge curved orange bill, manic grin!
      const laughGap = isLaughing ? 12 + Math.abs(Math.sin(time * 26)) * 8 : 6;
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, 26, 26, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Iconic white priest-like neck collar ring
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(-16, -2, 32, 8, 4);
      ctx.fill();
      ctx.stroke();
      // Head + wild tuft
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#14110F';
      ctx.beginPath();
      ctx.ellipse(0, -22, 22, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -8, -28, 7.5, 10, true);
      drawPieEye(ctx, 8, -28, 7.5, 10, true);
      // Wide expressive bright ORANGE duck bill
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.ellipse(-18, -12, 28, 9, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.ellipse(-14, -4 + laughGap * 0.4, 20, laughGap * 0.65, 0, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'frankenstein_monster': {
      // FRANKENSTEIN'S MONSTER (1931 Boris Karloff): Flat-topped olive-green square head, forehead stitches, steel neck bolts!
      const skinGreen = hitFlash > 0 ? '#FFFFFF' : '#4D7C0F';
      const laughGap = isLaughing ? 11 + Math.abs(Math.sin(time * 18)) * 7 : 5;
      // Heavy dark wool coat
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-38, -2, 76, 56, 8);
      ctx.fill();
      ctx.stroke();
      // Steel electric neck bolts sticking out both sides
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-38, -8, 16, 10);
      ctx.strokeRect(-38, -8, 16, 10);
      ctx.fillRect(22, -8, 16, 10);
      ctx.strokeRect(22, -8, 16, 10);
      // Iconic square flat-top green head
      ctx.fillStyle = skinGreen;
      ctx.beginPath();
      ctx.roundRect(-26, -48, 52, 48, 6);
      ctx.fill();
      ctx.stroke();
      // Flat black jagged hair cap
      ctx.fillStyle = '#0F0E0E';
      ctx.fillRect(-26, -50, 52, 14);
      // Stitches across forehead
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-16, -30); ctx.lineTo(14, -26);
      for (const sx of [-10, -2, 6]) {
        ctx.moveTo(sx, -32); ctx.lineTo(sx, -24);
      }
      ctx.stroke();
      drawPieEye(ctx, -11, -18, 6.2, 7.5, true);
      drawPieEye(ctx, 11, -18, 6.2, 7.5, true);
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.roundRect(-16, -7, 32, laughGap + 3, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'james_dean': {
      // JAMES DEAN (1950s): Swept-back pompadour hair, crimson zip rebel jacket, crisp white tee, cool grin!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#F3C8A8';
      const laughGap = isLaughing ? 9 + Math.abs(Math.sin(time * 22)) * 6 : 4;
      // Red 1950s Harrington jacket over white shirt
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#DC2626';
      ctx.beginPath();
      ctx.roundRect(-30, -2, 60, 56, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-10, -1, 20, 54);
      ctx.strokeRect(-10, -1, 20, 54);
      // Sharp jawline head
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.roundRect(-21, -44, 42, 44, 14);
      ctx.fill();
      ctx.stroke();
      // Swept-back 1950s POMPADOUR hair wave
      ctx.fillStyle = '#451A03';
      ctx.beginPath();
      ctx.moveTo(-24, -32);
      ctx.quadraticCurveTo(-22, -62, 16, -58);
      ctx.quadraticCurveTo(32, -48, 22, -32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -9, -24, 5.8, 6.8, true);
      drawPieEye(ctx, 9, -24, 5.8, 6.8, true);
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-12, -9);
      ctx.quadraticCurveTo(0, -8 + laughGap * 1.3, 12, -9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'bela_dracula': {
      // COUNT DRACULA (1931 Bela Lugosi): Widow's peak slicked hair, high-collared crimson opera cape, pale face, twin fangs!
      const laughGap = isLaughing ? 12 + Math.abs(Math.sin(time * 22)) * 8 : 6;
      // Giant flared black & crimson vampire opera collar
      ctx.fillStyle = '#14110F';
      ctx.beginPath();
      ctx.moveTo(-42, -34);
      ctx.lineTo(42, -34);
      ctx.lineTo(36, 54);
      ctx.lineTo(-36, 54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(-32, -26);
      ctx.lineTo(32, -26);
      ctx.lineTo(0, 32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Pale vampire head
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#E2E8F0';
      ctx.beginPath();
      ctx.ellipse(0, -22, 21, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Iconic sharp black widow's peak hairline
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.moveTo(-21, -28);
      ctx.quadraticCurveTo(-12, -52, 0, -48);
      ctx.quadraticCurveTo(12, -52, 21, -28);
      ctx.lineTo(0, -34);
      ctx.closePath();
      ctx.fill();
      drawPieEye(ctx, -9, -22, 6, 7.5, true);
      drawPieEye(ctx, 9, -22, 6, 7.5, true);
      // Evil open laugh with sharp vampire fangs
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.quadraticCurveTo(0, -6 + laughGap * 1.4, 14, -7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-10, -7); ctx.lineTo(-6, 4); ctx.lineTo(-2, -7); ctx.closePath();
      ctx.moveTo(2, -7); ctx.lineTo(6, 4); ctx.lineTo(10, -7); ctx.closePath();
      ctx.fill();
      break;
    }

    case 'humphrey_bogart': {
      // HUMPHREY BOGART (1940s Noir): Tan trench coat with popped collar, tilted noir fedora, cigarette smoke, sly smirk!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#F3C8A8';
      const laughGap = isLaughing ? 9 + Math.abs(Math.sin(time * 22)) * 6 : 4;
      // Tan trench coat & wide popped collar
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#D6D3D1';
      ctx.beginPath();
      ctx.roundRect(-34, -2, 68, 56, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#A8A29E';
      ctx.beginPath();
      ctx.moveTo(-26, -10); ctx.lineTo(-6, 16); ctx.lineTo(-34, 10); ctx.closePath();
      ctx.moveTo(26, -10); ctx.lineTo(6, 16); ctx.lineTo(34, 10); ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Classic noir face
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.roundRect(-21, -40, 42, 40, 12);
      ctx.fill();
      ctx.stroke();
      // Tilted dark grey noir fedora
      ctx.save();
      ctx.rotate(-0.12);
      ctx.fillStyle = '#44403C';
      ctx.beginPath();
      ctx.ellipse(0, -38, 34, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-18, -58, 36, 20);
      ctx.strokeRect(-18, -58, 36, 20);
      ctx.fillStyle = '#14110F';
      ctx.fillRect(-18, -43, 36, 5);
      ctx.restore();
      drawPieEye(ctx, -9, -22, 5.5, 6.5, true);
      drawPieEye(ctx, 9, -22, 5.5, 6.5, true);
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.quadraticCurveTo(0, -7 + laughGap * 1.3, 12, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Classic noir cigarette + curling smoke
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(-30, -8, 18, 3.8);
      ctx.strokeRect(-30, -8, 18, 3.8);
      break;
    }

    case 'elvis_presley': {
      // ELVIS PRESLEY (1950s King of Rock): Towering black pompadour, sideburns, jeweled white-gold suit, guitar!
      const skinTone = hitFlash > 0 ? '#FFFFFF' : '#FDE6D2';
      const laughGap = isLaughing ? 11 + Math.abs(Math.sin(time * 24)) * 7 : 5;
      // Jeweled white Elvis jumpsuit with high gold collar
      ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#FFFDF8';
      ctx.beginPath();
      ctx.roundRect(-28, -2, 56, 56, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-24, -6); ctx.lineTo(-8, 14); ctx.lineTo(-28, 10); ctx.closePath();
      ctx.moveTo(24, -6); ctx.lineTo(8, 14); ctx.lineTo(28, 10); ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rock guitar diagonally across chest
      ctx.save();
      ctx.translate(-14, 24);
      ctx.rotate(-0.45);
      ctx.fillStyle = '#D97706';
      ctx.beginPath();
      ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#78350F';
      ctx.fillRect(-44, -3, 30, 6);
      ctx.restore();
      // Face + thick black sideburns
      ctx.fillStyle = skinTone;
      ctx.beginPath();
      ctx.ellipse(0, -22, 21, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090808';
      ctx.fillRect(-20, -24, 6, 16);
      ctx.fillRect(14, -24, 6, 16);
      // Huge towering jet-black ELVIS POMPADOUR
      ctx.fillStyle = '#090808';
      ctx.beginPath();
      ctx.moveTo(-22, -30);
      ctx.quadraticCurveTo(-24, -66, 8, -64);
      ctx.quadraticCurveTo(34, -56, 22, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawPieEye(ctx, -8, -22, 5.5, 6.8, true);
      drawPieEye(ctx, 8, -22, 5.5, 6.8, true);
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.moveTo(-12, -8);
      ctx.quadraticCurveTo(0, -7 + laughGap * 1.35, 12, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'king_kong': {
      // KING KONG (1933): Colossal roaring dark gorilla, broad silverback shoulders, massive clenched fists, jagged fangs!
      const furDark = hitFlash > 0 ? '#FFFFFF' : '#27272A';
      const laughGap = isLaughing ? 15 + Math.abs(Math.sin(time * 20)) * 9 : 8;
      // Colossal muscular chest & swinging giant fists
      ctx.fillStyle = furDark;
      ctx.beginPath();
      ctx.ellipse(0, 20, 48, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#52525B';
      ctx.beginPath();
      ctx.ellipse(0, 22, 28, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      const beat = Math.sin(time * 10) * 6;
      ctx.fillStyle = furDark;
      ctx.beginPath();
      ctx.arc(-50, 12 + beat, 18, 0, Math.PI * 2);
      ctx.arc(50, 12 - beat, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Broad ape head + heavy brow ridge
      ctx.fillStyle = furDark;
      ctx.beginPath();
      ctx.ellipse(0, -24, 30, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3F3F46';
      ctx.beginPath();
      ctx.ellipse(0, -14, 22, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      drawPieEye(ctx, -11, -28, 6.8, 7.8, true);
      drawPieEye(ctx, 11, -28, 6.8, 7.8, true);
      // Giant roaring laughing jaws + jagged white fangs
      ctx.fillStyle = '#140507';
      ctx.beginPath();
      ctx.ellipse(0, -8, 18, laughGap, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      for (const fx of [-10, -4, 4, 10]) {
        ctx.beginPath();
        ctx.moveTo(fx - 3, -10); ctx.lineTo(fx, -3); ctx.lineTo(fx + 3, -10); ctx.closePath();
        ctx.fill();
      }
      break;
    }
  }

  // Country / World Style Overlay applied onto EVERY Boss (Levels 1-40!)
  if (landmark) {
    drawBossWorldStyleOverlay(ctx, landmark, shape, time);
  }

  const isCustomIcon = Boolean(ICONIC_FACE_ANCHORS[shape]);

  // Dynamic EVIL / LAUGH / SCREAM / RAGE facial expression overlay aligned precisely on ALL 20 iconic characters!
  if (isCustomIcon) {
    const anchors = ICONIC_FACE_ANCHORS[shape] ?? [
      { cx: 0, eyeY: -22, eyeDx: 9, mouthY: -6, headW: 22, templeX: 19, templeY: -32 },
    ];
    ctx.save();
    ctx.shadowBlur = 0;

    for (const a of anchors) {
      const wScale = a.headW / 21;

      // Angry crimson cheek/face fury tint during RAGE or SCREAM
      if (isRage || isScream) {
        ctx.fillStyle = isRage ? 'rgba(220, 38, 38, 0.26)' : 'rgba(159, 18, 57, 0.20)';
        ctx.beginPath();
        ctx.ellipse(a.cx, a.eyeY + 6, a.headW * 0.92, a.headW * 0.85, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dramatic animated evil eyebrows
      const browTilt = isRage ? 6.2 : isScream ? -3.8 : isLaugh ? 4.2 + Math.sin(time * 26) * 1.8 : 2.8;
      const browY = a.eyeY - (isScream ? 10 : 8.5);
      ctx.strokeStyle = '#090707';
      ctx.lineWidth = Math.max(2.6, 3.8 * wScale);
      ctx.lineCap = 'round';
      ctx.beginPath();
      if (isScream) {
        // Twisted horrified-furious arched screaming brows
        ctx.moveTo(a.cx - a.eyeDx - 6.5 * wScale, browY + 2);
        ctx.lineTo(a.cx - a.eyeDx + 4.5 * wScale, browY + browTilt);
        ctx.moveTo(a.cx + a.eyeDx + 6.5 * wScale, browY + 2);
        ctx.lineTo(a.cx + a.eyeDx - 4.5 * wScale, browY + browTilt);
      } else {
        // Menacing sharp V-slanted evil/rage brows
        ctx.moveTo(a.cx - a.eyeDx - 6.5 * wScale, browY - 2.2);
        ctx.lineTo(a.cx - a.eyeDx + 5.2 * wScale, browY + browTilt);
        ctx.moveTo(a.cx + a.eyeDx + 6.5 * wScale, browY - 2.2);
        ctx.lineTo(a.cx + a.eyeDx - 5.2 * wScale, browY + browTilt);
      }
      ctx.stroke();

      // Glowing sinister eye flare (intensifies sharply on Rage / Scream / Laugh)
      const eyeGlowColor = isRage ? '#FF2D20' : isScream ? '#FFFFFF' : isLaugh ? '#FACC15' : '#EF4444';
      ctx.fillStyle = eyeGlowColor;
      ctx.shadowColor = isRage ? '#FF0000' : isScream ? '#FB7185' : '#EF4444';
      ctx.shadowBlur = isRage ? 14 : isScream ? 12 : isLaugh ? 10 : 6;
      const glintR = (isRage ? 3.1 : isScream ? 2.6 : isLaugh ? 2.8 : 2.1) * wScale;
      ctx.beginPath();
      ctx.arc(a.cx - a.eyeDx, a.eyeY, glintR, 0, Math.PI * 2);
      ctx.arc(a.cx + a.eyeDx, a.eyeY, glintR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isScream ? '#DC2626' : '#FEF08A';
      ctx.beginPath();
      ctx.arc(a.cx - a.eyeDx, a.eyeY, Math.max(1, glintR * 0.48), 0, Math.PI * 2);
      ctx.arc(a.cx + a.eyeDx, a.eyeY, Math.max(1, glintR * 0.48), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Dynamic expressive mouth transformation when Laughing, Screaming, or Raging!
      if (isScream) {
        const mw = 11.5 * wScale + Math.sin(time * 42) * 1.4;
        const mh = 11.5 * wScale + Math.abs(Math.sin(time * 38)) * 4.5;
        ctx.fillStyle = '#140507';
        ctx.strokeStyle = '#0B0909';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(a.cx, a.mouthY + 1, mw, mh, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Vibrating crimson throat / screaming tongue
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.ellipse(a.cx, a.mouthY + mh * 0.42, mw * 0.56, mh * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();
        // Upper & lower jagged white fangs
        ctx.fillStyle = '#FFFFFF';
        for (const t of [-0.55, 0, 0.55]) {
          ctx.beginPath();
          ctx.moveTo(a.cx + t * mw - 2.2, a.mouthY - mh + 2);
          ctx.lineTo(a.cx + t * mw, a.mouthY - mh + 6.5);
          ctx.lineTo(a.cx + t * mw + 2.2, a.mouthY - mh + 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(a.cx + t * mw - 2.2, a.mouthY + mh);
          ctx.lineTo(a.cx + t * mw, a.mouthY + mh - 4.8);
          ctx.lineTo(a.cx + t * mw + 2.2, a.mouthY + mh);
          ctx.fill();
        }
        // Flying scream droplets!
        ctx.fillStyle = '#FFFDF5';
        for (let d = 0; d < 3; d++) {
          const dp = (time * 3.8 + d * 0.33) % 1;
          ctx.globalAlpha = 1 - dp;
          ctx.beginPath();
          ctx.arc(a.cx - mw - dp * 14, a.mouthY + (d - 1) * 7 + dp * 4, 2.2 * wScale, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (isRage) {
        // Snarling clenched-tooth fury grimace packed with jagged white fangs
        const mw = 13.5 * wScale;
        const mh = 6.8 * wScale + Math.abs(Math.sin(time * 28)) * 2.2;
        ctx.fillStyle = '#140507';
        ctx.strokeStyle = '#090707';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(a.cx - mw, a.mouthY - mh * 0.5, mw * 2, mh * 1.45, 4);
        ctx.fill();
        ctx.stroke();
        // Clenched grimacing teeth grid
        ctx.fillStyle = '#FFFDF5';
        ctx.fillRect(a.cx - mw + 2, a.mouthY - mh * 0.5 + 1.5, mw * 2 - 4, mh * 0.62);
        ctx.fillRect(a.cx - mw + 2, a.mouthY + mh * 0.32, mw * 2 - 4, mh * 0.52);
        ctx.strokeStyle = '#140507';
        ctx.lineWidth = 1.4;
        for (let tx = -2; tx <= 2; tx++) {
          ctx.beginPath();
          ctx.moveTo(a.cx + tx * (mw * 0.36), a.mouthY - mh * 0.5 + 1);
          ctx.lineTo(a.cx + tx * (mw * 0.36), a.mouthY + mh * 0.88);
          ctx.stroke();
        }
        // Pulsing comic red anger vein on temple!
        drawAngerVein(ctx, a.templeX, a.templeY, 0.95 * wScale, time);
      } else if (isLaugh) {
        // Wide maniacal open cackling grin + waving crimson tongue
        const mw = 12.8 * wScale;
        const mh = 7.5 * wScale + Math.abs(Math.sin(time * 26)) * 5.2;
        ctx.fillStyle = '#140507';
        ctx.strokeStyle = '#0B0909';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(a.cx - mw, a.mouthY - 2);
        ctx.quadraticCurveTo(a.cx, a.mouthY - 5, a.cx + mw, a.mouthY - 2);
        ctx.quadraticCurveTo(a.cx + mw * 0.72, a.mouthY + mh * 1.25, a.cx, a.mouthY + mh * 1.3);
        ctx.quadraticCurveTo(a.cx - mw * 0.72, a.mouthY + mh * 1.25, a.cx - mw, a.mouthY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.ellipse(a.cx, a.mouthY + mh * 0.82, mw * 0.48, Math.max(2.6, mh * 0.34), 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        for (const f of [-0.55, 0, 0.55]) {
          ctx.beginPath();
          ctx.moveTo(a.cx + f * mw - 2.4, a.mouthY - 2);
          ctx.lineTo(a.cx + f * mw, a.mouthY + 3.2);
          ctx.lineTo(a.cx + f * mw + 2.4, a.mouthY - 2);
          ctx.fill();
        }
      } else if (phase === 3) {
        drawAngerVein(ctx, a.templeX, a.templeY, 0.78 * wScale, time);
      }
    }
    ctx.restore();
  }

  if (!isCustomIcon) {
    ctx.save();
    ctx.shadowBlur = 0;

    // Sharp V-slanted angry evil eyebrows
    const browDrop = isRage ? 6.5 : isScream ? -3.5 : isLaugh ? 4.5 + Math.sin(time * 24) * 2 : phase === 3 ? 4 : 2.5;
    ctx.strokeStyle = '#0B0909';
    ctx.lineWidth = 4.4;
    ctx.beginPath();
    ctx.moveTo(-29, -29 - browDrop * 0.2);
    ctx.lineTo(-4, -17 + browDrop);
    ctx.moveTo(29, -29 - browDrop * 0.2);
    ctx.lineTo(4, -17 + browDrop);
    ctx.stroke();

    // Glowing crimson/amber demonic eye glints
    ctx.fillStyle = isRage ? '#FF2D20' : isScream ? '#FFFFFF' : isLaugh ? '#FF3B30' : '#EF4444';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = isRage || isScream || isLaugh ? 14 : 7;
    ctx.beginPath();
    ctx.arc(-14, -12, isRage || isScream || isLaugh ? 4.5 : 3.0, 0, Math.PI * 2);
    ctx.arc(14, -12, isRage || isScream || isLaugh ? 4.5 : 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = isScream ? '#DC2626' : '#FEF08A';
    ctx.beginPath();
    ctx.arc(-14, -12, isLaugh || isRage ? 1.9 : 1.3, 0, Math.PI * 2);
    ctx.arc(14, -12, isLaugh || isRage ? 1.9 : 1.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Maniacal laughing / screaming / raging mouth with wide dark throat, waving crimson tongue, & jagged fangs
    const mouthOpen = isScream
      ? 20 + Math.abs(Math.sin(time * 34)) * 10
      : isLaugh
        ? 14 + Math.abs(Math.sin(time * 26)) * 12
        : isRage
          ? 12 + Math.abs(Math.sin(time * 22)) * 5
          : 8 + Math.abs(Math.sin(time * 6.5)) * 4;
    ctx.fillStyle = '#140507';
    ctx.strokeStyle = '#0B0909';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    if (isScream) {
      ctx.ellipse(0, 18, 22, mouthOpen * 0.9, 0, 0, Math.PI * 2);
    } else {
      ctx.moveTo(-25, 11);
      ctx.quadraticCurveTo(0, 6, 25, 11);
      ctx.quadraticCurveTo(18, 12 + mouthOpen * 1.45, 0, 13 + mouthOpen * 1.5);
      ctx.quadraticCurveTo(-18, 12 + mouthOpen * 1.45, -25, 11);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    // Crimson laughing tongue
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.ellipse(0, 12 + mouthOpen * 0.92, 11, Math.max(3.5, mouthOpen * 0.34), 0, 0, Math.PI);
    ctx.fill();

    // Upper sharp white fangs
    ctx.fillStyle = '#FFFDF5';
    const teeth = [-16, -8, 0, 8, 16];
    for (const tx of teeth) {
      const fLen = Math.abs(tx) === 16 ? 7.5 : 5.2;
      ctx.beginPath();
      ctx.moveTo(tx - 4, 10.5);
      ctx.lineTo(tx, 10.5 + fLen);
      ctx.lineTo(tx + 4, 10.5);
      ctx.closePath();
      ctx.fill();
    }
    if (isRage || phase === 3) drawAngerVein(ctx, 26, -36, 1.0, time);
    ctx.restore();
  }

  // Orbiting Hero-Rivalry Counter-Weapon & Topic Plaque on every Final Boss
  drawBossHeroRivalryRig(
    ctx,
    heroRivalry.rivalryProp,
    heroRivalry.accentColor,
    palette.inkColor,
    time,
    phase,
    topicLabel
  );

  ctx.restore();

  // Un-scaled crisp floating comic mood words & Hero-Rivalry Taunt banner around boss head
  ctx.save();
  ctx.translate(x, y);
  const moodWords =
    activeMood === 'scream'
      ? laughLang === 'ar'
        ? ['آآآآآه!', heroRivalry.tauntsAr[1], 'أااارغ!']
        : ['AAARGH!', heroRivalry.tauntsEn[1], 'ROOOAR!']
      : activeMood === 'rage'
        ? laughLang === 'ar'
          ? ['غرررر!', heroRivalry.tauntsAr[2], 'جنون!']
          : ['GRRRR!', heroRivalry.tauntsEn[2], 'FURY!']
        : activeMood === 'laugh'
          ? laughLang === 'ar'
            ? ['ها!', heroRivalry.tauntsAr[0], 'هااا!']
            : ['HA!', heroRivalry.tauntsEn[0], 'HAAA!']
          : laughLang === 'ar'
            ? [heroRivalry.rivalryTagAr, 'شر!']
            : [heroRivalry.rivalryTagEn, 'EVIL!'];
  const wordCount = activeMood === 'evil' ? 1 : 3;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < wordCount; i++) {
    const speed = activeMood === 'evil' ? 0.85 : activeMood === 'scream' ? 2.6 : activeMood === 'rage' ? 2.3 : 2.1;
    const cycle = (time * speed + i * 0.34) % 1;
    const spreadX = Math.min(180, 52 * scale * 0.65);
    const spreadY = Math.min(144, 38 * scale * 0.58);
    const lx = -spreadX - i * 16 - cycle * (activeMood === 'evil' ? 8 : 24);
    const ly = -spreadY - i * 18 - cycle * (activeMood === 'evil' ? 10 : 24);
    const alpha = (1 - cycle * 0.82) * (activeMood === 'evil' ? 0.78 : 1);
    const textVal = moodWords[i % moodWords.length];
    const isLongTaunt = textVal.length > 14;
    const fontSize = isLongTaunt
      ? 12
      : Math.round((activeMood === 'evil' ? 12 : 18) + (1 - cycle) * 5);
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(isLongTaunt ? -0.05 : -0.18 + Math.sin(time * (isScream ? 22 : 12) + i) * 0.1);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = `900 ${fontSize}px system-ui, sans-serif`;
    ctx.lineWidth = 4.2;
    ctx.strokeStyle = '#0F0A0A';
    ctx.strokeText(textVal, 0, 0);
    ctx.fillStyle =
      isLongTaunt
        ? '#FEF08A'
        : activeMood === 'rage'
          ? i % 2 === 0
            ? '#FF4500'
            : '#FEF08A'
          : activeMood === 'scream'
            ? i % 2 === 0
              ? '#FFFFFF'
              : '#FB7185'
            : i % 2 === 0
              ? '#FEF08A'
              : '#FCA5A5';
    ctx.fillText(textVal, 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

function drawBossHeroRivalryRig(
  ctx: CanvasRenderingContext2D,
  prop: HeroRivalryPropKind,
  accent: string,
  inkColor: string,
  time: number,
  phase: 1 | 2 | 3,
  topicLabel?: string
) {
  ctx.save();
  const px = -58 + Math.cos(time * 2.4) * 5;
  const py = -12 + Math.sin(time * 3.8) * 7;

  // Pulsing laser/dark tether from boss torso to rivalry weapon
  ctx.save();
  ctx.strokeStyle = accent;
  ctx.lineWidth = phase >= 2 ? 2.8 : 1.8;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(-22, 0);
  ctx.lineTo(px + 10, py);
  ctx.stroke();
  ctx.restore();

  ctx.translate(px, py);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.4;

  if (prop === 'kryptonite_shard') {
    const kg = ctx.createLinearGradient(0, -18, 0, 18);
    kg.addColorStop(0, '#A7F3D0');
    kg.addColorStop(0.5, '#10B981');
    kg.addColorStop(1, '#064E3B');
    ctx.fillStyle = kg;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(10, -4);
    ctx.lineTo(7, 16);
    ctx.lineTo(-9, 14);
    ctx.lineTo(-10, -5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'soccer_trap') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-9, -9);
    ctx.lineTo(9, 9);
    ctx.moveTo(9, -9);
    ctx.lineTo(-9, 9);
    ctx.stroke();
  } else if (prop === 'hoop_cage') {
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, -3, 15, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, -1);
    ctx.lineTo(-8, 15);
    ctx.moveTo(12, -1);
    ctx.lineTo(8, 15);
    ctx.stroke();
  } else if (prop === 'vinyl_shatter') {
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'veto_stamp') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(-15, -10, 30, 20, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('VETO', 0, 3);
  } else if (prop === 'atom_breaker') {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 6, Math.PI / 4, 0, Math.PI * 2);
    ctx.ellipse(0, 0, 15, 6, -Math.PI / 4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(-10, -10);
    ctx.lineTo(10, 10);
    ctx.stroke();
  } else if (prop === 'bat_jammer') {
    ctx.fillStyle = '#1E1B4B';
    ctx.beginPath();
    ctx.roundRect(-13, -10, 26, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#A855F7';
    ctx.beginPath();
    ctx.arc(0, -12, 7, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else if (prop === 'teddy_snare') {
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.arc(-8, -8, 5, 0, Math.PI * 2);
    ctx.arc(8, -8, 5, 0, Math.PI * 2);
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#CBD5E1';
    ctx.strokeRect(-12, -11, 24, 22);
  } else {
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-11, -10, 22, 18, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-7, -5, 14, 6);
  }

  if (topicLabel) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-34, 22, 68, 14, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 7px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(topicLabel.slice(0, 12), 0, 31);
  }
  ctx.restore();
}

/** Adds unmistakable country/world style attire, crowns, emblems & props directly onto every boss! */
function drawBossWorldStyleOverlay(
  ctx: CanvasRenderingContext2D,
  landmark: CupheadWorldLandmark,
  shape: CupheadBossShape,
  time: number
) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  switch (landmark) {
    case 'egypt_pyramids': {
      // Golden Pharaonic Sun-Disc Halo + Turquoise Collar + Ankh Emblem
      ctx.strokeStyle = '#FACC15';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -48, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Flared blue-gold Egyptian collar stripes across shoulders
      ctx.strokeStyle = '#0284C7';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 4, shape === 'laurel_hardy' ? 46 : 34, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 9, shape === 'laurel_hardy' ? 48 : 36, 0.3, Math.PI - 0.3);
      ctx.stroke();
      // Royal golden uraeus cobra crest on forehead
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -46);
      ctx.lineTo(-5, -36);
      ctx.lineTo(5, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'china_great_wall': {
      // Imperial Crimson & Gold floating Festival Lanterns + Jade Emblem
      for (const side of [-1, 1]) {
        const lx = side * 46;
        const ly = -22 + Math.sin(time * 3.5 + side) * 5;
        ctx.fillStyle = '#DC2626';
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 9, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDE047';
        ctx.fillRect(lx - 4, ly - 13, 8, 3);
        ctx.fillRect(lx - 2, ly + 11, 4, 8);
      }
      // Golden dragon coin emblem on chest
      ctx.fillStyle = '#10B981';
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 14, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'usa_manhattan': {
      // Statue of Liberty jade-spiked crown halo + golden stars ribbon
      ctx.save();
      ctx.translate(0, -56);
      ctx.fillStyle = '#5EEAD4';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.34 - Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 14, Math.sin(a) * 10);
        ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 22);
        ctx.lineTo(Math.cos(a + 0.18) * 14, Math.sin(a + 0.18) * 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
      // Art Deco brass star pin
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-18, 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'france_paris': {
      // Tilted Parisian Crimson Beret + Tricolor scarf ribbon
      ctx.save();
      ctx.translate(0, -40);
      ctx.rotate(-0.18);
      ctx.fillStyle = '#BE123C';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(-2, -12, 4, 6);
      ctx.restore();
      // French tricolor ribbon (blue / white / red)
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(-20, 4, 13, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-7, 4, 14, 6);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(7, 4, 13, 6);
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(-20, 4, 40, 6);
      break;
    }
    case 'italy_rome': {
      // Golden Roman Laurel Wreath crowning the head + Crimson Centurion Cape trim
      ctx.save();
      ctx.translate(0, -44);
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.5;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.ellipse(s * (12 + i * 5), -i * 2.5, 5.5, 2.8, s * -0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.restore();
      // Crimson Roman shoulder cape clasp
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-20, 12, 6, 0, Math.PI * 2);
      ctx.arc(20, 12, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'uk_london': {
      // Union Jack Royal Crest medallion + Golden Big Ben Pocket-Watch charm
      ctx.save();
      ctx.translate(0, 16);
      ctx.fillStyle = '#1E3A8A';
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-14, -9, 28, 18, 3);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 8);
      ctx.stroke();
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-13, 0);
      ctx.lineTo(13, 0);
      ctx.moveTo(0, -8);
      ctx.lineTo(0, 8);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'algeria_casbah':
    case 'morocco_marrakech':
    case 'turkey_istanbul': {
      // North African / Ottoman red Fez/Chechia + glowing gold crescent aura
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-14, -46);
      ctx.lineTo(-10, -64);
      ctx.lineTo(10, -64);
      ctx.lineTo(14, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -56, 5, 0.4, Math.PI * 1.7);
      ctx.stroke();
      break;
    }
    case 'japan_tokyo': {
      // Golden Samurai Kabuto crescent horns + drifting sakura petals
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -48);
      ctx.lineTo(-24, -68);
      ctx.lineTo(-8, -46);
      ctx.lineTo(8, -46);
      ctx.lineTo(24, -68);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'brazil_rio': {
      // Vibrant Carnival feathered crown
      const featherColors = ['#22C55E', '#FACC15', '#3B82F6', '#EC4899', '#F97316'];
      featherColors.forEach((fc, idx) => {
        const a = -Math.PI * 0.8 + idx * 0.35;
        ctx.fillStyle = fc;
        ctx.strokeStyle = '#14110F';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 28, -40 + Math.sin(a) * 20, 6, 16, a + Math.PI / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      break;
    }
    case 'korea_seoul': {
      // Neon Cyber Visor glow across eyes
      ctx.fillStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-24, -22, 48, 12, 4);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'iceland_aurora':
    case 'swiss_alps':
    case 'russia_kremlin': {
      // Frost / Royal Aurora Crystal Crown
      ctx.fillStyle = landmark === 'iceland_aurora' ? '#2DD4BF' : '#BAE6FD';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-22, -46);
      ctx.lineTo(-14, -66);
      ctx.lineTo(0, -54);
      ctx.lineTo(14, -66);
      ctx.lineTo(22, -46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    default: {
      // Golden World Emblem Halo for Greece / Venice / Germany / Australia / Petra
      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(0, -48, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }
  }
  ctx.restore();
}

function MiniWorldLandmarkSvg({
  landmark,
  inkColor,
  accent,
}: {
  landmark: CupheadWorldLandmark;
  inkColor: string;
  accent: string;
}) {
  switch (landmark) {
    case 'egypt_pyramids':
      return (
        <g opacity="0.72">
          <polygon points="32,88 76,34 120,88" fill="#B45309" stroke={inkColor} strokeWidth="1" />
          <polygon points="76,34 120,88 86,88" fill="#78350F" opacity="0.65" />
          <polygon points="96,88 136,42 178,88" fill="#D97706" stroke={inkColor} strokeWidth="1" />
          <polygon points="154,88 184,56 214,88" fill="#92400E" />
          <circle cx="195" cy="22" r="12" fill={accent} opacity="0.7" />
        </g>
      );
    case 'china_great_wall':
      return (
        <g opacity="0.78">
          <path d="M 0 74 Q 60 54 120 68 Q 180 48 240 66 L 240 88 L 0 88 Z" fill="#1E293B" opacity="0.55" />
          <rect x="64" y="42" width="38" height="46" fill="#44403C" stroke={inkColor} strokeWidth="1" />
          <path d="M 54 44 L 83 26 L 112 44 Z" fill="#DC2626" stroke={inkColor} strokeWidth="1" />
          <path d="M 58 58 L 83 45 L 108 58 Z" fill="#B91C1C" stroke={inkColor} strokeWidth="1" />
          <circle cx="132" cy="30" r="6" fill="#EF4444" stroke={accent} strokeWidth="1" />
          <circle cx="152" cy="24" r="5" fill="#F97316" stroke={accent} strokeWidth="1" />
        </g>
      );
    case 'usa_manhattan':
      return (
        <g opacity="0.78">
          <rect x="52" y="34" width="18" height="54" fill="#1E293B" />
          <rect x="74" y="18" width="22" height="70" fill="#0F172A" />
          <polygon points="85,6 81,18 89,18" fill="#FACC15" />
          <rect x="102" y="40" width="20" height="48" fill="#1E293B" />
          <g transform="translate(142 36)">
            <rect x="-4" y="16" width="8" height="36" fill="#14B8A6" />
            <circle cx="0" cy="12" r="5" fill="#2DD4BF" />
            <line x1="6" y1="18" x2="10" y2="2" stroke="#2DD4BF" strokeWidth="2.4" />
            <circle cx="10" cy="1" r="4" fill="#FACC15" />
          </g>
        </g>
      );
    case 'france_paris':
      return (
        <g opacity="0.82">
          <path
            d="M 100 88 Q 114 54 117 16 L 123 16 Q 126 54 140 88 L 130 88 Q 120 68 110 88 Z"
            fill="#1E1B4B"
            stroke={accent}
            strokeWidth="1"
          />
          <line x1="109" y1="62" x2="131" y2="62" stroke={accent} strokeWidth="1.5" />
          <line x1="114" y1="42" x2="126" y2="42" stroke={accent} strokeWidth="1.5" />
          <circle cx="120" cy="14" r="3.5" fill="#FEF08A" />
          <rect x="38" y="58" width="32" height="30" fill="#312E81" opacity="0.65" />
          <path d="M 48 88 L 48 68 A 6 6 0 0 1 60 68 L 60 88 Z" fill="#1E1B4B" />
        </g>
      );
    case 'italy_rome':
      return (
        <g opacity="0.8">
          <path d="M 55 88 L 55 42 L 118 42 L 154 56 L 154 88 Z" fill="#9A3412" stroke={inkColor} strokeWidth="1" />
          {[64, 80, 96, 112, 128].map((ax) => (
            <path key={ax} d={`M ${ax} 84 L ${ax} 68 A 5 5 0 0 1 ${ax + 10} 68 L ${ax + 10} 84 Z`} fill="#431407" />
          ))}
          {[64, 80, 96, 112].map((ax) => (
            <path key={ax + 200} d={`M ${ax} 60 L ${ax} 49 A 4 4 0 0 1 ${ax + 8} 49 L ${ax + 8} 60 Z`} fill="#431407" />
          ))}
        </g>
      );
    case 'uk_london':
      return (
        <g opacity="0.8">
          <rect x="64" y="22" width="18" height="66" fill="#334155" stroke={inkColor} strokeWidth="1" />
          <polygon points="62,22 73,6 84,22" fill="#1E293B" />
          <circle cx="73" cy="34" r="6" fill="#FEF08A" stroke={inkColor} strokeWidth="1" />
          <rect x="114" y="42" width="12" height="46" fill="#475569" />
          <rect x="148" y="42" width="12" height="46" fill="#475569" />
          <line x1="114" y1="62" x2="160" y2="62" stroke="#94A3B8" strokeWidth="3" />
        </g>
      );
    case 'algeria_casbah':
      return (
        <g opacity="0.86">
          {/* Maqam Echahid Monument */}
          <path d="M 102 84 Q 112 46 118 14 Q 116 54 114 84 Z" fill="#F8FAFC" stroke={inkColor} strokeWidth="1" />
          <path d="M 134 84 Q 124 46 118 14 Q 120 54 122 84 Z" fill="#E2E8F0" stroke={inkColor} strokeWidth="1" />
          {/* Whitewashed Casbah Terraces & Moorish Arches */}
          <rect x="28" y="60" width="46" height="28" fill="#F8FAFC" opacity="0.88" />
          <rect x="44" y="48" width="26" height="14" fill="#E2E8F0" opacity="0.9" />
          <path d="M 36 88 L 36 72 A 5 5 0 0 1 46 72 L 46 88 Z" fill="#0284C7" />
          <path d="M 54 88 L 54 72 A 5 5 0 0 1 64 72 L 64 88 Z" fill="#0284C7" />
        </g>
      );
    case 'morocco_marrakech':
      return (
        <g opacity="0.82">
          <rect x="86" y="24" width="22" height="64" fill="#9A3412" stroke={inkColor} strokeWidth="1" />
          <rect x="91" y="14" width="12" height="10" fill="#B45309" />
          <circle cx="97" cy="10" r="2.5" fill={accent} />
          <rect x="44" y="58" width="42" height="30" fill="#7C2D12" />
        </g>
      );
    case 'swiss_alps':
      return (
        <g opacity="0.84">
          <polygon points="20,88 74,24 128,88" fill="#475569" />
          <polygon points="56,45 74,24 92,45 81,42 74,48 67,41" fill="#F8FAFC" />
          <polygon points="94,88 144,18 198,88" fill="#334155" />
          <polygon points="124,46 144,18 166,46 154,42 144,50 135,43" fill="#FFFFFF" />
        </g>
      );
    case 'japan_tokyo':
      return (
        <g opacity="0.84">
          <polygon points="72,88 124,26 176,88" fill="#312E81" />
          <polygon points="107,46 124,26 141,46 132,43 124,49 116,42" fill="#FFFDF7" />
          <rect x="52" y="52" width="4" height="36" fill="#DC2626" />
          <rect x="82" y="52" width="4" height="36" fill="#DC2626" />
          <rect x="44" y="50" width="50" height="5" rx="2" fill="#EF4444" />
          <rect x="48" y="60" width="42" height="3" fill="#B91C1C" />
        </g>
      );
    case 'turkey_istanbul':
      return (
        <g opacity="0.8">
          <path d="M 74 88 L 74 58 A 28 24 0 0 1 130 58 L 130 88 Z" fill="#451A03" />
          <rect x="64" y="28" width="5" height="60" fill="#78350F" />
          <polygon points="62,28 66.5,14 71,28" fill={accent} />
          <rect x="135" y="28" width="5" height="60" fill="#78350F" />
          <polygon points="133,28 137.5,14 142,28" fill={accent} />
        </g>
      );
    case 'australia_sydney':
      return (
        <g opacity="0.82">
          <path d="M 52 88 Q 66 36 92 60 Q 80 76 76 88 Z" fill="#F8FAFC" stroke={inkColor} strokeWidth="1" />
          <path d="M 78 88 Q 98 28 124 58 Q 108 76 104 88 Z" fill="#E2E8F0" stroke={inkColor} strokeWidth="1" />
          <path d="M 106 88 Q 124 44 144 68 L 132 88 Z" fill="#F1F5F9" stroke={inkColor} strokeWidth="1" />
        </g>
      );
    case 'greece_acropolis':
      return (
        <g opacity="0.8">
          <polygon points="56,46 105,30 154,46" fill="#E7E5E4" stroke={inkColor} strokeWidth="1" />
          {[66, 82, 98, 114, 130, 144].map((cx) => (
            <rect key={cx} x={cx} y="46" width="5" height="42" fill="#F5F5F4" />
          ))}
        </g>
      );
    case 'italy_venice':
      return (
        <g opacity="0.8">
          <rect x="64" y="20" width="14" height="68" fill="#881337" />
          <polygon points="62,20 71,6 80,20" fill="#FDE047" />
          <path d="M 96 88 Q 126 56 156 88 L 146 88 Q 126 68 106 88 Z" fill="#92400E" />
        </g>
      );
    case 'germany_fortress':
      return (
        <g opacity="0.82">
          <rect x="66" y="42" width="18" height="46" fill="#44403C" />
          <polygon points="64,42 75,18 86,42" fill="#1E293B" />
          <rect x="88" y="34" width="38" height="54" fill="#57534E" />
          <rect x="130" y="46" width="16" height="42" fill="#44403C" />
          <polygon points="128,46 138,24 148,46" fill="#1E293B" />
        </g>
      );
    case 'korea_seoul':
      return (
        <g opacity="0.84">
          <rect x="52" y="38" width="22" height="50" fill="#1E293B" stroke="#22D3EE" strokeWidth="1" />
          <polygon points="104,88 112,12 122,88" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
          <rect x="138" y="44" width="24" height="44" fill="#1E293B" stroke="#F472B6" strokeWidth="1" />
        </g>
      );
    case 'russia_kremlin':
      return (
        <g opacity="0.84">
          <rect x="68" y="46" width="16" height="42" fill="#7E22CE" />
          <path d="M 66 46 Q 76 22 86 46 Z" fill="#FACC15" />
          <rect x="96" y="36" width="22" height="52" fill="#DC2626" />
          <path d="M 94 36 Q 107 12 120 36 Z" fill="#38BDF8" />
          <rect x="128" y="48" width="16" height="40" fill="#4C1D95" />
          <path d="M 126 48 Q 136 26 146 48 Z" fill="#F472B6" />
        </g>
      );
    case 'jordan_petra':
      return (
        <g opacity="0.82">
          <rect x="64" y="30" width="76" height="58" fill="#BE123C" opacity="0.7" />
          <polygon points="68,46 102,32 136,46" fill="#FB7185" />
          {[74, 90, 112, 126].map((cx) => (
            <rect key={cx} x={cx} y="46" width="5" height="42" fill="#FDA4AF" />
          ))}
        </g>
      );
    case 'brazil_rio':
      return (
        <g opacity="0.82">
          <path d="M 38 88 Q 76 16 116 88 Z" fill="#065F46" />
          <path d="M 96 88 Q 136 32 178 88 Z" fill="#047857" />
          <polygon points="76,12 94,88 58,88" fill="rgba(254,240,138,0.16)" />
        </g>
      );
    case 'iceland_aurora':
      return (
        <g opacity="0.86">
          <path d="M 0 32 Q 70 8 135 28 Q 190 42 240 16" fill="none" stroke="#34D399" strokeWidth="6" opacity="0.45" />
          <polygon points="36,88 78,34 122,88" fill="#1E293B" />
          <polygon points="104,88 148,28 192,88" fill="#0F172A" />
          <polygon points="139,40 148,28 157,40" fill="#EF4444" opacity="0.8" />
        </g>
      );
  }
}

export function CupheadBossThumb({ level }: { level: CupheadLevelConfig }) {
  const p = level.palette;
  const uid = `cup-th-${level.bossId.replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg
      viewBox="0 0 240 112"
      className="w-full h-28 rounded-lg block border border-[#14110F]/25 shadow-inner"
      style={{ backgroundColor: p.skyTop }}
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.skyTop} />
          <stop offset="100%" stopColor={p.skyBottom} />
        </linearGradient>
        <linearGradient id={`${uid}-spot`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor="rgba(255,250,220,0.28)" />
          <stop offset="100%" stopColor="rgba(255,250,220,0)" />
        </linearGradient>
        <radialGradient id={`${uid}-bossglow`} cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor={p.bossAccent} stopOpacity="0.42" />
          <stop offset="100%" stopColor={p.bossAccent} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-vig`} cx="50%" cy="45%" r="70%">
          <stop offset="52%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(20,14,10,0.48)" />
        </radialGradient>
      </defs>

      <rect x="0" y="0" width="240" height="112" fill={`url(#${uid}-sky)`} />
      {/* Volumetric 1930s theater spotlight cone */}
      <polygon points="74,0 112,0 218,90 128,90" fill={`url(#${uid}-spot)`} />
      {/* Unique Country Landmark Silhouette */}
      <MiniWorldLandmarkSvg landmark={level.landmark} inkColor={p.inkColor} accent={p.bossAccent} />
      {/* Rolling 1930s hills */}
      <ellipse cx="55" cy="95" rx="70" ry="22" fill={p.hillColor} opacity="0.82" stroke={p.inkColor} strokeWidth="1" strokeOpacity="0.25" />
      <ellipse cx="185" cy="97" rx="78" ry="24" fill={p.hillColor} opacity="0.88" stroke={p.inkColor} strokeWidth="1" strokeOpacity="0.25" />
      {/* Stage Floor + subtle trim */}
      <rect x="0" y="88" width="240" height="24" fill={p.floorTop} stroke="#14110F" strokeWidth="1.8" />
      <rect x="0" y="89" width="240" height="3" fill="rgba(255,253,245,0.22)" />

      {/* Cuppy Hero silhouette on left */}
      <g transform="translate(48 78)">
        <ellipse cx="0" cy="2" rx="12" ry="3.5" fill="rgba(20,17,15,0.32)" />
        <rect x="-7" y="-12" width="14" height="9" rx="2" fill="#DC2626" stroke="#14110F" strokeWidth="1.6" />
        <ellipse cx="0" cy="-22" rx="10" ry="9" fill="#FFFDF7" stroke="#14110F" strokeWidth="1.8" />
        <ellipse cx="-3" cy="-24" rx="2.5" ry="5" fill="#FFFFFF" opacity="0.7" />
        <rect x="-4" y="-36" width="3.5" height="8" fill="#EF4444" stroke="#14110F" strokeWidth="1.2" transform="rotate(-14)" />
        <circle cx="4" cy="-23" r="2.5" fill="#14110F" />
        <line x1="8" y1="-12" x2="28" y2="-16" stroke="#FACC15" strokeWidth="2.8" strokeDasharray="4 3" />
      </g>

      {/* Boss Portrait silhouette on right with character-accurate icons + world flair */}
      <g transform="translate(174 56)">
        <circle cx="0" cy="0" r="38" fill={`url(#${uid}-bossglow)`} />
        <ellipse cx="0" cy="34" rx="26" ry="5" fill="rgba(20,17,15,0.28)" />
        {level.shape === 'laurel_hardy' ? (
          <>
            <rect x="-25" y="-1" width="16" height="28" rx="4" fill="#334155" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="-17" cy="-10" rx="8" ry="11" fill="#FDE6D2" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="-17" cy="-21" rx="11" ry="3" fill="#14110F" />
            <path d="M -25 -21 A 8 8 0 0 1 -9 -21 Z" fill="#14110F" />
            <ellipse cx="14" cy="14" rx="16" ry="17" fill="#1E1B18" stroke="#14110F" strokeWidth="2" />
            <circle cx="14" cy="-10" r="11" fill="#FDE6D2" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="14" cy="-21" rx="13" ry="3" fill="#14110F" />
            <path d="M 5 -21 A 9 9 0 0 1 23 -21 Z" fill="#14110F" />
            <rect x="9" y="-8" width="10" height="3" fill="#14110F" />
            <circle cx="0" cy="-32" r="5.5" fill="rgba(250,204,21,0.5)" stroke="#FACC15" strokeWidth="1.5" />
          </>
        ) : level.shape === 'charlie_chaplin' ? (
          <>
            <ellipse cx="0" cy="14" rx="17" ry="18" fill="#14110F" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-10" r="13" fill="#FDE6D2" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="-22" rx="15" ry="3.5" fill="#14110F" />
            <path d="M -9 -22 A 9 9 0 0 1 9 -22 Z" fill="#14110F" />
            <rect x="-4" y="-8" width="8" height="4" fill="#14110F" />
            <line x1="-22" y1="0" x2="-22" y2="28" stroke="#D97706" strokeWidth="3" />
            <circle cx="-28" cy="10" r="4.5" fill="#DC2626" stroke="#FDE047" strokeWidth="1.2" />
          </>
        ) : level.shape === 'al_capone' ? (
          <>
            <rect x="-22" y="0" width="44" height="30" rx="6" fill="#1E293B" stroke="#14110F" strokeWidth="2" />
            <polygon points="-4,1 4,1 0,18" fill="#DC2626" />
            <rect x="-14" y="-22" width="28" height="24" rx="8" fill="#F3C8A8" stroke="#14110F" strokeWidth="2" />
            <line x1="6" y1="-12" x2="11" y2="-4" stroke="#991B1B" strokeWidth="2" />
            <ellipse cx="0" cy="-21" rx="22" ry="4" fill="#0F172A" />
            <rect x="-12" y="-33" width="24" height="12" fill="#0F172A" />
            <rect x="-12" y="-25" width="24" height="3.5" fill="#DC2626" />
            <rect x="-28" y="-6" width="14" height="4.5" fill="#78350F" />
            <circle cx="-29" cy="-4" r="2.2" fill="#EF4444" />
          </>
        ) : level.shape === 'jerry_mouse' ? (
          <>
            <circle cx="-18" cy="-22" r="13" fill="#B45309" stroke="#14110F" strokeWidth="2" />
            <circle cx="-18" cy="-22" r="8" fill="#F472B6" />
            <circle cx="18" cy="-22" r="13" fill="#B45309" stroke="#14110F" strokeWidth="2" />
            <circle cx="18" cy="-22" r="8" fill="#F472B6" />
            <ellipse cx="0" cy="14" rx="18" ry="18" fill="#B45309" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-8" r="15" fill="#B45309" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="-22" rx="14" ry="5" fill="#BE123C" transform="rotate(-12)" stroke="#14110F" strokeWidth="1.5" />
            <circle cx="0" cy="-6" r="3.5" fill="#14110F" />
            <polygon points="-24,18 -8,18 -14,2" fill="#FACC15" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'bugs_bunny' ? (
          <>
            <ellipse cx="-8" cy="-34" rx="6" ry="19" fill="#94A3B8" stroke="#14110F" strokeWidth="1.8" transform="rotate(-10)" />
            <ellipse cx="9" cy="-32" rx="6" ry="18" fill="#94A3B8" stroke="#14110F" strokeWidth="1.8" transform="rotate(14)" />
            <ellipse cx="0" cy="14" rx="16" ry="19" fill="#94A3B8" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-10" r="14" fill="#94A3B8" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="-4" rx="12" ry="7" fill="#FFFDF8" />
            <rect x="-4" y="-3" width="4" height="5.5" fill="#FFFFFF" stroke="#14110F" strokeWidth="1" />
            <rect x="0.5" y="-3" width="4" height="5.5" fill="#FFFFFF" stroke="#14110F" strokeWidth="1" />
            <polygon points="-26,4 -16,4 -21,24" fill="#F97316" stroke="#14110F" strokeWidth="1.5" />
          </>
        ) : level.shape === 'popeye_sailor' ? (
          <>
            <rect x="-20" y="0" width="40" height="28" rx="6" fill="#0F172A" stroke="#14110F" strokeWidth="2" />
            <polygon points="-14,0 14,0 0,12" fill="#DC2626" />
            <ellipse cx="-26" cy="12" rx="12" ry="9" fill="#F3C8A8" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="26" cy="12" rx="12" ry="9" fill="#F3C8A8" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-12" r="14" fill="#F3C8A8" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="-24" rx="15" ry="6" fill="#FFFFFF" stroke="#14110F" strokeWidth="1.8" />
            <rect x="-18" y="-8" width="12" height="3.5" fill="#92400E" />
            <rect x="-21" y="-14" width="6" height="8" fill="#F59E0B" stroke="#14110F" strokeWidth="1" />
          </>
        ) : level.shape === 'tom_cat' ? (
          <>
            <polygon points="-16,-14 -20,-34 -4,-20" fill="#475569" stroke="#14110F" strokeWidth="1.8" />
            <polygon points="16,-14 20,-34 4,-20" fill="#475569" stroke="#14110F" strokeWidth="1.8" />
            <ellipse cx="0" cy="12" rx="18" ry="18" fill="#475569" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="14" rx="10" ry="13" fill="#F8FAFC" />
            <circle cx="0" cy="-10" r="15" fill="#475569" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="-5" rx="12" ry="6" fill="#F8FAFC" />
            <circle cx="0" cy="-8" r="3" fill="#14110F" />
          </>
        ) : level.shape === 'groucho_marx' ? (
          <>
            <rect x="-20" y="0" width="40" height="28" rx="6" fill="#18181B" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-12" r="15" fill="#FDE6D2" stroke="#14110F" strokeWidth="2" />
            <rect x="-12" y="-22" width="10" height="4.5" fill="#0B0909" />
            <rect x="2" y="-22" width="10" height="4.5" fill="#0B0909" />
            <circle cx="-6" cy="-13" r="5" fill="none" stroke="#18181B" strokeWidth="1.8" />
            <circle cx="6" cy="-13" r="5" fill="none" stroke="#18181B" strokeWidth="1.8" />
            <rect x="-11" y="-7" width="22" height="5" fill="#090808" />
          </>
        ) : level.shape === 'betty_boop' ? (
          <>
            <polygon points="-12,2 12,2 19,30 -19,30" fill="#DC2626" stroke="#14110F" strokeWidth="2" />
            <circle cx="-13" cy="-14" r="9" fill="#0F0E13" />
            <circle cx="13" cy="-14" r="9" fill="#0F0E13" />
            <circle cx="0" cy="-12" r="14" fill="#FFF1E6" stroke="#14110F" strokeWidth="2" />
            <circle cx="-5" cy="-14" r="3.5" fill="#14110F" />
            <circle cx="5" cy="-14" r="3.5" fill="#14110F" />
            <ellipse cx="0" cy="-5" rx="4.5" ry="2.5" fill="#E11D48" />
          </>
        ) : level.shape === 'mighty_mouse' ? (
          <>
            <polygon points="-14,0 14,0 26,30 -26,30" fill="#DC2626" stroke="#14110F" strokeWidth="1.8" />
            <rect x="-14" y="0" width="28" height="24" rx="5" fill="#FACC15" stroke="#14110F" strokeWidth="2" />
            <circle cx="-15" cy="-24" r="10" fill="#14110F" />
            <circle cx="15" cy="-24" r="10" fill="#14110F" />
            <circle cx="0" cy="-11" r="13" fill="#14110F" stroke="#14110F" strokeWidth="1.8" />
            <ellipse cx="0" cy="-7" rx="10" ry="6" fill="#FDE6D2" />
          </>
        ) : level.shape === 'w_c_fields' ? (
          <>
            <ellipse cx="0" cy="14" rx="22" ry="16" fill="#334155" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-10" r="15" fill="#F3C8A8" stroke="#14110F" strokeWidth="2" />
            <rect x="-12" y="-36" width="24" height="17" fill="#14110F" />
            <ellipse cx="0" cy="-20" rx="20" ry="3.5" fill="#14110F" />
            <circle cx="0" cy="-8" r="6" fill="#EF4444" stroke="#14110F" strokeWidth="1.5" />
          </>
        ) : level.shape === 'woody_woodpecker' ? (
          <>
            <ellipse cx="0" cy="14" rx="15" ry="16" fill="#2563EB" stroke="#14110F" strokeWidth="2" />
            <polygon points="-10,-10 -2,-36 10,-20 18,-30 14,-6" fill="#DC2626" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="0" cy="-10" r="12" fill="#DC2626" stroke="#14110F" strokeWidth="1.8" />
            <polygon points="-6,-10 -30,-6 -6,-1" fill="#FACC15" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'marilyn_monroe' ? (
          <>
            <polygon points="-12,2 12,2 25,30 -25,30" fill="#FFFDF7" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-13" cy="-14" r="10" fill="#FEF08A" stroke="#14110F" strokeWidth="1.5" />
            <circle cx="13" cy="-14" r="10" fill="#FEF08A" stroke="#14110F" strokeWidth="1.5" />
            <circle cx="0" cy="-22" r="11" fill="#FEF08A" />
            <circle cx="0" cy="-11" r="13" fill="#FFF1E6" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="6" cy="-7" r="1.6" fill="#14110F" />
            <ellipse cx="0" cy="-4" rx="5" ry="2.2" fill="#E11D48" />
          </>
        ) : level.shape === 'daffy_duck' ? (
          <>
            <ellipse cx="0" cy="14" rx="16" ry="16" fill="#14110F" stroke="#14110F" strokeWidth="2" />
            <rect x="-10" y="-1" width="20" height="4.5" fill="#FFFFFF" />
            <circle cx="0" cy="-12" r="13" fill="#14110F" />
            <ellipse cx="-14" cy="-8" rx="16" ry="5.5" fill="#F97316" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'frankenstein_monster' ? (
          <>
            <rect x="-22" y="0" width="44" height="28" rx="5" fill="#1E293B" stroke="#14110F" strokeWidth="2" />
            <rect x="-24" y="-6" width="10" height="6" fill="#94A3B8" stroke="#14110F" strokeWidth="1.2" />
            <rect x="14" y="-6" width="10" height="6" fill="#94A3B8" stroke="#14110F" strokeWidth="1.2" />
            <rect x="-16" y="-28" width="32" height="28" rx="4" fill="#4D7C0F" stroke="#14110F" strokeWidth="2" />
            <rect x="-16" y="-30" width="32" height="9" fill="#0F0E0E" />
            <line x1="-10" y1="-16" x2="10" y2="-16" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'james_dean' ? (
          <>
            <rect x="-20" y="0" width="40" height="28" rx="6" fill="#DC2626" stroke="#14110F" strokeWidth="2" />
            <rect x="-6" y="1" width="12" height="26" fill="#FFFFFF" />
            <rect x="-13" y="-22" width="26" height="24" rx="8" fill="#F3C8A8" stroke="#14110F" strokeWidth="2" />
            <path d="M -15 -18 Q -12 -36 10 -32 Q 19 -28 14 -16 Z" fill="#451A03" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'bela_dracula' ? (
          <>
            <polygon points="-24,-18 24,-18 20,30 -20,30" fill="#14110F" stroke="#14110F" strokeWidth="1.8" />
            <polygon points="-18,-12 18,-12 0,20" fill="#DC2626" />
            <circle cx="0" cy="-12" r="13" fill="#E2E8F0" stroke="#14110F" strokeWidth="1.8" />
            <path d="M -13 -16 Q -6 -30 0 -24 Q 6 -30 13 -16 L 0 -20 Z" fill="#09090B" />
          </>
        ) : level.shape === 'humphrey_bogart' ? (
          <>
            <rect x="-20" y="0" width="40" height="28" rx="5" fill="#D6D3D1" stroke="#14110F" strokeWidth="2" />
            <rect x="-13" y="-22" width="26" height="23" rx="7" fill="#F3C8A8" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="-21" rx="22" ry="4" fill="#44403C" stroke="#14110F" strokeWidth="1.4" />
            <rect x="-11" y="-33" width="22" height="12" fill="#44403C" stroke="#14110F" strokeWidth="1.4" />
          </>
        ) : level.shape === 'elvis_presley' ? (
          <>
            <rect x="-18" y="0" width="36" height="28" rx="6" fill="#FFFDF8" stroke="#14110F" strokeWidth="2" />
            <polygon points="-14,-2 -4,8 -16,8" fill="#FACC15" />
            <polygon points="14,-2 4,8 16,8" fill="#FACC15" />
            <circle cx="0" cy="-11" r="13" fill="#FDE6D2" stroke="#14110F" strokeWidth="2" />
            <path d="M -14 -16 Q -14 -36 6 -34 Q 20 -30 14 -16 Z" fill="#090808" stroke="#14110F" strokeWidth="1.5" />
          </>
        ) : level.shape === 'king_kong' ? (
          <>
            <ellipse cx="0" cy="12" rx="26" ry="20" fill="#27272A" stroke="#14110F" strokeWidth="2" />
            <circle cx="-28" cy="10" r="9" fill="#27272A" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="28" cy="10" r="9" fill="#27272A" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="0" cy="-12" r="17" fill="#27272A" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="-7" rx="12" ry="7" fill="#3F3F46" />
            <circle cx="-6" cy="-15" r="3" fill="#EF4444" />
            <circle cx="6" cy="-15" r="3" fill="#EF4444" />
          </>
        ) : level.shape === 'root_carrot' ? (
          <>
            <ellipse cx="-10" cy="-30" rx="5" ry="13" fill="#16A34A" stroke="#14110F" strokeWidth="1.6" transform="rotate(-18)" />
            <ellipse cx="0" cy="-33" rx="5" ry="14" fill="#22C55E" stroke="#14110F" strokeWidth="1.6" />
            <ellipse cx="10" cy="-30" rx="5" ry="13" fill="#16A34A" stroke="#14110F" strokeWidth="1.6" transform="rotate(18)" />
            <path d="M -21 -20 Q 22 -24 20 -12 Q 11 28 0 33 Q -15 27 -21 -20 Z" fill="#EA580C" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-14" r="5" fill="#FDE047" stroke="#14110F" strokeWidth="1.4" />
            <circle cx="-8" cy="-4" r="3.2" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.2" />
            <circle cx="8" cy="-4" r="3.2" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.2" />
          </>
        ) : level.shape === 'slime_blob' ? (
          <>
            <path d="M -28 24 Q -30 -24 0 -24 Q 30 -24 28 24 Z" fill="#38BDF8" stroke="#14110F" strokeWidth="2" />
            <polygon points="-11,-23 -7,-35 0,-27 7,-35 11,-23" fill="#FACC15" stroke="#14110F" strokeWidth="1.5" />
            <circle cx="-9" cy="-4" r="4" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.4" />
            <circle cx="9" cy="-4" r="4" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.4" />
            <path d="M -10 8 Q 0 16 10 8" fill="none" stroke="#14110F" strokeWidth="2" />
          </>
        ) : level.shape === 'frog_boxer' ? (
          <>
            <ellipse cx="0" cy="6" rx="24" ry="21" fill="#22C55E" stroke="#14110F" strokeWidth="2" />
            <circle cx="-26" cy="8" r="9" fill="#DC2626" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="26" cy="8" r="9" fill="#DC2626" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-11" cy="-16" r="7" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="11" cy="-16" r="7" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-11" cy="-16" r="2.6" fill="#14110F" />
            <circle cx="11" cy="-16" r="2.6" fill="#14110F" />
          </>
        ) : level.shape === 'blimp_queen' ? (
          <>
            <ellipse cx="0" cy="-2" rx="30" ry="18" fill="#94A3B8" stroke="#14110F" strokeWidth="2" />
            <polygon points="-28,-2 -40,-14 -38,10" fill="#F43F5E" stroke="#14110F" strokeWidth="1.6" />
            <circle cx="22" cy="-2" r="10" fill="#FDE047" stroke="#14110F" strokeWidth="1.6" />
            <rect x="-8" y="16" width="16" height="10" rx="2" fill="#475569" stroke="#14110F" strokeWidth="1.5" />
          </>
        ) : level.shape === 'flower_sun' ? (
          <>
            <rect x="-10" y="14" width="20" height="16" rx="2" fill="#92400E" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="0" cy="-8" r="22" fill="#FACC15" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-8" r="13" fill="#F97316" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-5" cy="-11" r="2.5" fill="#14110F" />
            <circle cx="5" cy="-11" r="2.5" fill="#14110F" />
            <path d="M -7 -2 Q 0 5 7 -2" fill="none" stroke="#14110F" strokeWidth="2" />
          </>
        ) : level.shape === 'genie_lamp' ? (
          <>
            <ellipse cx="0" cy="14" rx="18" ry="12" fill="#FACC15" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="0" cy="-10" r="16" fill="#DC2626" stroke="#14110F" strokeWidth="2" />
            <path d="M -16 -16 Q 0 -36 16 -16 Z" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="0" cy="-26" r="4.5" fill="#38BDF8" stroke="#14110F" strokeWidth="1.2" />
            <circle cx="-6" cy="-10" r="2.5" fill="#FEF08A" />
            <circle cx="6" cy="-10" r="2.5" fill="#FEF08A" />
          </>
        ) : level.shape === 'clown_coaster' ? (
          <>
            <rect x="-24" y="12" width="48" height="16" rx="5" fill="#38BDF8" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-8" r="16" fill="#FFFDF5" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="-5" r="5" fill="#EC4899" stroke="#14110F" strokeWidth="1.4" />
            <polygon points="-14,-18 0,-36 14,-18" fill="#FACC15" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'dragon_fire' ? (
          <>
            <ellipse cx="0" cy="10" rx="22" ry="19" fill="#10B981" stroke="#14110F" strokeWidth="2" />
            <circle cx="-8" cy="-14" r="11" fill="#10B981" stroke="#14110F" strokeWidth="2" />
            <polygon points="-14,-23 -18,-36 -4,-25" fill="#FACC15" stroke="#14110F" strokeWidth="1.4" />
            <polygon points="0,-24 6,-36 10,-22" fill="#FACC15" stroke="#14110F" strokeWidth="1.4" />
            <path d="M 10 -12 Q 26 -18 30 -8 Q 22 0 10 -6 Z" fill="#EF4444" stroke="#FDE047" strokeWidth="1.2" />
          </>
        ) : level.shape === 'bird_house' ? (
          <>
            <rect x="-20" y="-8" width="40" height="36" rx="4" fill="#DC2626" stroke="#14110F" strokeWidth="2" />
            <polygon points="-26,-8 0,-32 26,-8" fill="#78350F" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="8" r="10" fill="#14110F" />
            <polygon points="-14,6 -28,11 -14,15" fill="#FACC15" stroke="#14110F" strokeWidth="1.3" />
          </>
        ) : level.shape === 'honey_queen' ? (
          <>
            <ellipse cx="-22" cy="-6" rx="13" ry="8" fill="rgba(255,253,245,0.8)" stroke="#14110F" strokeWidth="1.5" transform="rotate(-20 -22 -6)" />
            <ellipse cx="22" cy="-6" rx="13" ry="8" fill="rgba(255,253,245,0.8)" stroke="#14110F" strokeWidth="1.5" transform="rotate(20 22 -6)" />
            <ellipse cx="0" cy="8" rx="18" ry="20" fill="#FACC15" stroke="#14110F" strokeWidth="2" />
            <rect x="-17" y="4" width="34" height="5" fill="#1C1917" />
            <rect x="-15" y="14" width="30" height="5" fill="#1C1917" />
            <polygon points="-10,-12 -6,-26 0,-18 6,-26 10,-12" fill="#F97316" stroke="#14110F" strokeWidth="1.4" />
          </>
        ) : level.shape === 'pirate_ship' ? (
          <>
            <path d="M -30 4 L 30 4 L 22 26 L -22 26 Z" fill="#92400E" stroke="#14110F" strokeWidth="2" />
            <line x1="-2" y1="4" x2="-2" y2="-32" stroke="#14110F" strokeWidth="3" />
            <path d="M -2 -30 Q 22 -18 -2 -2 Z" fill="#F8FAFC" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-12" cy="14" r="3" fill="#FACC15" />
            <circle cx="0" cy="14" r="3" fill="#FACC15" />
            <circle cx="12" cy="14" r="3" fill="#FACC15" />
          </>
        ) : level.shape === 'phantom_train' ? (
          <>
            <rect x="-26" y="-8" width="52" height="30" rx="5" fill="#334155" stroke="#14110F" strokeWidth="2" />
            <rect x="-22" y="-28" width="14" height="20" fill="#1E293B" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-12" cy="24" r="7" fill="#34D399" stroke="#14110F" strokeWidth="1.6" />
            <circle cx="12" cy="24" r="7" fill="#34D399" stroke="#14110F" strokeWidth="1.6" />
            <circle cx="14" cy="6" r="6" fill="#F97316" stroke="#FEF08A" strokeWidth="1.4" />
          </>
        ) : level.shape === 'theater_marionette' ? (
          <>
            <polygon points="-24,-24 24,-24 18,28 -18,28" fill="#EC4899" stroke="#14110F" strokeWidth="1.8" opacity="0.4" />
            <circle cx="0" cy="-10" r="13" fill="#F8FAFC" stroke="#14110F" strokeWidth="2" />
            <polygon points="-14,6 14,6 20,28 -20,28" fill="#EC4899" stroke="#14110F" strokeWidth="2" />
            <line x1="-10" y1="-34" x2="-4" y2="-22" stroke="#FACC15" strokeWidth="1.4" />
            <line x1="10" y1="-34" x2="4" y2="-22" stroke="#FACC15" strokeWidth="1.4" />
          </>
        ) : level.shape === 'mermaid_gorgon' ? (
          <>
            <circle cx="-16" cy="-18" r="7" fill="#7C3AED" stroke="#14110F" strokeWidth="1.5" />
            <circle cx="16" cy="-18" r="7" fill="#7C3AED" stroke="#14110F" strokeWidth="1.5" />
            <circle cx="0" cy="-22" r="9" fill="#7C3AED" stroke="#14110F" strokeWidth="1.5" />
            <circle cx="0" cy="-6" r="14" fill="#2DD4BF" stroke="#14110F" strokeWidth="2" />
            <path d="M -20 26 Q 0 6 20 26 Z" fill="#0F766E" stroke="#14110F" strokeWidth="2" />
            <circle cx="-5" cy="-8" r="2.6" fill="#FEF08A" />
            <circle cx="5" cy="-8" r="2.6" fill="#FEF08A" />
          </>
        ) : level.shape === 'candy_castle' ? (
          <>
            <rect x="-24" y="-6" width="48" height="34" rx="4" fill="#EC4899" stroke="#14110F" strokeWidth="2" />
            <rect x="-22" y="-22" width="12" height="16" fill="#FFFFFF" stroke="#14110F" strokeWidth="1.6" />
            <rect x="10" y="-22" width="12" height="16" fill="#FFFFFF" stroke="#14110F" strokeWidth="1.6" />
            <polygon points="-24,-22 -16,-34 -8,-22" fill="#FACC15" stroke="#14110F" strokeWidth="1.5" />
            <polygon points="8,-22 16,-34 24,-22" fill="#FACC15" stroke="#14110F" strokeWidth="1.5" />
            <path d="M -8 28 L -8 10 A 8 8 0 0 1 8 10 L 8 28 Z" fill="#7C2D12" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'rat_tank' ? (
          <>
            <rect x="-28" y="4" width="56" height="20" rx="8" fill="#64748B" stroke="#14110F" strokeWidth="2" />
            <rect x="-14" y="-14" width="28" height="18" rx="4" fill="#DC2626" stroke="#14110F" strokeWidth="2" />
            <rect x="-34" y="-10" width="22" height="7" rx="2" fill="#1E293B" stroke="#14110F" strokeWidth="1.6" />
            <circle cx="0" cy="-22" r="8" fill="#94A3B8" stroke="#14110F" strokeWidth="1.6" />
          </>
        ) : level.shape === 'robot_mech' ? (
          <>
            <rect x="-22" y="-14" width="44" height="40" rx="6" fill="#94A3B8" stroke="#14110F" strokeWidth="2" />
            <circle cx="0" cy="6" r="9" fill="#22D3EE" stroke="#14110F" strokeWidth="1.8" />
            <rect x="-12" y="-30" width="24" height="16" rx="4" fill="#64748B" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-5" cy="-22" r="3" fill="#EF4444" />
            <circle cx="5" cy="-22" r="3" fill="#EF4444" />
          </>
        ) : level.shape === 'clock_phantom' ? (
          <>
            <circle cx="0" cy="0" r="24" fill="#F59E0B" stroke="#14110F" strokeWidth="2.4" />
            <circle cx="0" cy="0" r="18" fill="#FEF08A" stroke="#14110F" strokeWidth="1.6" />
            <line x1="0" y1="0" x2="0" y2="-13" stroke="#14110F" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="0" y1="0" x2="10" y2="5" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" />
          </>
        ) : level.shape === 'dice_king' ? (
          <>
            <rect x="-20" y="2" width="40" height="28" rx="6" fill="#7E22CE" stroke="#14110F" strokeWidth="2" />
            <rect x="-18" y="-30" width="36" height="32" rx="6" fill="#F8FAFC" stroke="#14110F" strokeWidth="2.2" />
            <circle cx="-7" cy="-18" r="3" fill="#14110F" />
            <circle cx="7" cy="-18" r="3" fill="#14110F" />
            <path d="M -11 -6 Q 0 3 11 -6" fill="none" stroke="#14110F" strokeWidth="2.4" />
            <circle cx="-10" cy="-24" r="2.2" fill="#FACC15" />
            <circle cx="10" cy="-24" r="2.2" fill="#FACC15" />
          </>
        ) : level.shape === 'devil_throne' ? (
          <>
            <polygon points="-24,-10 -16,-36 -4,-14" fill="#EF4444" stroke="#14110F" strokeWidth="2" />
            <polygon points="24,-10 16,-36 4,-14" fill="#EF4444" stroke="#14110F" strokeWidth="2" />
            <ellipse cx="0" cy="10" rx="26" ry="21" fill="#18181B" stroke="#14110F" strokeWidth="2.2" />
            <circle cx="0" cy="-8" r="15" fill="#18181B" stroke="#EF4444" strokeWidth="2" />
            <circle cx="-6" cy="-10" r="3.5" fill="#FACC15" />
            <circle cx="6" cy="-10" r="3.5" fill="#FACC15" />
            <path d="M -9 0 Q 0 9 9 0" fill="none" stroke="#EF4444" strokeWidth="2.5" />
          </>
        ) : (
          <>
            <circle cx="0" cy="0" r="27" fill={p.bossPrimary} stroke="#14110F" strokeWidth="2.5" />
            <path d="M -18 -14 A 20 20 0 0 1 8 -21" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="0" cy="-25" r="9" fill={p.bossSecondary} stroke="#14110F" strokeWidth="2" />
            <circle cx="-19" cy="14" r="10" fill={p.bossAccent} stroke="#14110F" strokeWidth="2" />
            <ellipse cx="-8" cy="-4" rx="5" ry="7" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.8" />
            <ellipse cx="7" cy="-4" rx="5" ry="7" fill="#FFFDF5" stroke="#14110F" strokeWidth="1.8" />
            <circle cx="-7" cy="-4" r="2.4" fill="#14110F" />
            <circle cx="8" cy="-4" r="2.4" fill="#14110F" />
            <path d="M -10 10 Q 0 18 10 10" fill="none" stroke="#14110F" strokeWidth="2.2" />
          </>
        )}
      </g>

      {/* Level & Country Frame */}
      <rect x="0" y="0" width="240" height="112" fill={`url(#${uid}-vig)`} pointerEvents="none" />
      <rect x="3" y="3" width="234" height="106" rx="5" fill="none" stroke="rgba(254, 240, 138, 0.28)" strokeWidth="1" pointerEvents="none" />
      <rect x="8" y="8" width="96" height="18" rx="4" fill="#14110F" opacity="0.84" stroke="rgba(250,204,21,0.45)" strokeWidth="0.8" />
      <text x="56" y="20" textAnchor="middle" fill="#FEF08A" fontSize="9.5" fontWeight="bold" fontFamily="monospace">
        LV {String(level.levelNumber).padStart(2, '0')} · {level.country.slice(0, 10).toUpperCase()}
      </text>
    </svg>
  );
}

export function drawCourseHazard(
  ctx: CanvasRenderingContext2D,
  hz: CupheadCourseHazard,
  time: number,
  inkColor = '#14110F',
  landmark?: CupheadWorldLandmark
) {
  const biome: CupheadBiomeTheme = getWorldBiomeProfile(landmark).biomeTheme;
  ctx.save();
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.4;
  ctx.lineJoin = 'round';

  if (hz.kind === 'spikes') {
    const w = hz.w ?? 76;
    const teeth = Math.max(4, Math.floor(w / 14));
    const step = w / teeth;
    const baseColor =
      biome === 'desert_pharaoh'
        ? '#B45309'
        : biome === 'east_asian'
          ? '#166534'
          : biome === 'nordic_frost'
            ? '#0284C7'
            : biome === 'maghreb_casbah'
              ? '#9A3412'
              : '#334155';
    const tipTop =
      biome === 'desert_pharaoh'
        ? '#FDE047'
        : biome === 'east_asian'
          ? '#86EFAC'
          : biome === 'nordic_frost'
            ? '#E0F2FE'
            : '#F8FAFC';
    const tipBot =
      biome === 'desert_pharaoh'
        ? '#D97706'
        : biome === 'east_asian'
          ? '#15803D'
          : biome === 'nordic_frost'
            ? '#38BDF8'
            : '#475569';

    ctx.fillStyle = baseColor;
    ctx.fillRect(hz.x, hz.y - 6, w, 8);
    ctx.strokeRect(hz.x, hz.y - 6, w, 8);
    for (let i = 0; i < teeth; i++) {
      const tx = hz.x + i * step;
      const g = ctx.createLinearGradient(tx, hz.y - 26, tx + step, hz.y - 6);
      g.addColorStop(0, tipTop);
      g.addColorStop(0.55, '#CBD5E1');
      g.addColorStop(1, tipBot);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(tx + 1, hz.y - 6);
      ctx.lineTo(tx + step * 0.5, hz.y - 26);
      ctx.lineTo(tx + step - 1, hz.y - 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (hz.kind === 'sawblade') {
    const r = hz.radius ?? 22;
    const spin = time * hz.speed * 3.5 + hz.phaseOffset;
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(hz.x - r - 6, hz.y + 10, (r + 6) * 2, 10, 4);
    ctx.fill();
    ctx.stroke();

    ctx.translate(hz.x, hz.y);
    ctx.rotate(spin);
    const teeth = biome === 'east_asian' ? 4 : biome === 'desert_pharaoh' || biome === 'maghreb_casbah' ? 12 : 10;
    const sawGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, r);
    if (biome === 'desert_pharaoh' || biome === 'med_roman') {
      sawGrad.addColorStop(0, '#FEF08A');
      sawGrad.addColorStop(0.6, '#F59E0B');
      sawGrad.addColorStop(1, '#B45309');
    } else if (biome === 'east_asian') {
      sawGrad.addColorStop(0, '#DCFCE7');
      sawGrad.addColorStop(0.6, '#10B981');
      sawGrad.addColorStop(1, '#065F46');
    } else if (biome === 'nordic_frost') {
      sawGrad.addColorStop(0, '#FFFFFF');
      sawGrad.addColorStop(0.6, '#7DD3FC');
      sawGrad.addColorStop(1, '#0369A1');
    } else {
      sawGrad.addColorStop(0, '#F8FAFC');
      sawGrad.addColorStop(0.6, '#CBD5E1');
      sawGrad.addColorStop(1, '#64748B');
    }
    ctx.fillStyle = sawGrad;
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r + (biome === 'east_asian' ? 8 : 5) : r - 3;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = biome === 'americas_metro' || landmark === 'korea_seoul' ? '#22D3EE' : '#DC2626';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (hz.kind === 'pendulum') {
    const len = hz.swingLen ?? 235;
    const r = hz.radius ?? 21;
    const angle = Math.sin(time * hz.speed + hz.phaseOffset) * 0.62;
    const bx = hz.x + Math.sin(angle) * len;
    const by = hz.y + Math.cos(angle) * len;

    ctx.fillStyle = biome === 'desert_pharaoh' || biome === 'maghreb_casbah' ? '#B45309' : '#3F3F46';
    ctx.beginPath();
    ctx.arc(hz.x, hz.y, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = biome === 'desert_pharaoh' ? '#D97706' : '#18181B';
    ctx.lineWidth = 4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(hz.x, hz.y);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.4;

    ctx.translate(bx, by);
    if (biome === 'east_asian') {
      // Swinging spiked red lantern mace
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.ellipse(0, 0, r + 2, r + 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-r * 0.6, -r - 4, r * 1.2, 6);
      ctx.fillRect(-r * 0.6, r - 2, r * 1.2, 6);
    } else if (biome === 'euro_royal') {
      // Clockwork brass gear pendulum
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFBEB';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      for (let i = 0; i < 8; i++) {
        const sa = (i * Math.PI) / 4 + time * 1.2;
        ctx.fillStyle = biome === 'nordic_frost' ? '#BAE6FD' : '#E2E8F0';
        ctx.beginPath();
        ctx.moveTo(Math.cos(sa - 0.18) * (r - 2), Math.sin(sa - 0.18) * (r - 2));
        ctx.lineTo(Math.cos(sa) * (r + 9), Math.sin(sa) * (r + 9));
        ctx.lineTo(Math.cos(sa + 0.18) * (r - 2), Math.sin(sa + 0.18) * (r - 2));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      const ballGrad = ctx.createRadialGradient(-5, -6, 3, 0, 0, r);
      ballGrad.addColorStop(
        0,
        biome === 'desert_pharaoh' || biome === 'maghreb_casbah'
          ? '#FDE047'
          : biome === 'nordic_frost'
            ? '#38BDF8'
            : '#71717A'
      );
      ballGrad.addColorStop(1, biome === 'desert_pharaoh' ? '#92400E' : '#18181B');
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (hz.kind === 'flame_jet') {
    const cycle = (time * hz.speed + hz.phaseOffset) % 3.2;
    const isActive = cycle > 1.75 && cycle < 2.9;
    const isWarn = cycle >= 1.25 && cycle <= 1.75;
    ctx.fillStyle = biome === 'east_asian' ? '#DC2626' : biome === 'americas_metro' ? '#334155' : '#B45309';
    ctx.beginPath();
    ctx.roundRect(hz.x - 18, hz.y - 12, 36, 14, 4);
    ctx.fill();
    ctx.stroke();

    if (isWarn) {
      ctx.fillStyle = Math.floor(time * 16) % 2 === 0 ? '#FACC15' : '#EF4444';
      ctx.beginPath();
      ctx.arc(hz.x, hz.y - 18, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (isActive) {
      const h = 118 + Math.sin(time * 24) * 14;
      const fg = ctx.createLinearGradient(hz.x, hz.y - 12, hz.x, hz.y - 12 - h);
      if (landmark === 'korea_seoul' || biome === 'americas_metro') {
        fg.addColorStop(0, '#E0F2FE');
        fg.addColorStop(0.45, '#06B6D4');
        fg.addColorStop(1, 'rgba(59,130,246,0)');
      } else if (biome === 'east_asian') {
        fg.addColorStop(0, '#FEF08A');
        fg.addColorStop(0.45, '#10B981');
        fg.addColorStop(1, 'rgba(16,185,129,0)');
      } else {
        fg.addColorStop(0, '#FEF08A');
        fg.addColorStop(0.45, '#F97316');
        fg.addColorStop(1, 'rgba(220,38,38,0)');
      }
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(hz.x - 16, hz.y - 12);
      ctx.quadraticCurveTo(hz.x - 22, hz.y - 12 - h * 0.55, hz.x, hz.y - 12 - h);
      ctx.quadraticCurveTo(hz.x + 22, hz.y - 12 - h * 0.55, hz.x + 16, hz.y - 12);
      ctx.closePath();
      ctx.fill();
    }
  } else if (hz.kind === 'laser_gate') {
    const cycle = (time * hz.speed + hz.phaseOffset) % 3.0;
    const isActive = cycle > 1.65 && cycle < 2.75;
    const isWarn = cycle >= 1.15 && cycle <= 1.65;
    const beamColor =
      biome === 'desert_pharaoh' || biome === 'med_roman'
        ? '#FACC15'
        : biome === 'east_asian'
          ? '#F43F5E'
          : biome === 'nordic_frost'
            ? '#34D399'
            : '#38BDF8';
    ctx.fillStyle = biome === 'desert_pharaoh' ? '#92400E' : '#334155';
    ctx.beginPath();
    ctx.roundRect(hz.x - 13, hz.y - 18, 26, 20, 4);
    ctx.roundRect(hz.x - 13, hz.y - 188, 26, 20, 4);
    ctx.fill();
    ctx.stroke();

    if (isWarn) {
      ctx.strokeStyle = beamColor;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(hz.x, hz.y - 18);
      ctx.lineTo(hz.x, hz.y - 168);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (isActive) {
      ctx.shadowColor = beamColor;
      ctx.shadowBlur = 14;
      ctx.strokeStyle = beamColor;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(hz.x, hz.y - 18);
      ctx.lineTo(hz.x, hz.y - 168);
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 3.5;
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawCourseCrate(
  ctx: CanvasRenderingContext2D,
  crate: CupheadCourseCrate,
  time: number,
  inkColor = '#14110F',
  landmark?: CupheadWorldLandmark
) {
  const biome: CupheadBiomeTheme = getWorldBiomeProfile(landmark).biomeTheme;
  ctx.save();
  ctx.translate(crate.x, crate.y);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.5;

  if (crate.kind === 'tnt_barrel') {
    const pulse = 1 + Math.sin(time * 8) * 0.03;
    ctx.scale(pulse, 1 / pulse);
    const bg = ctx.createLinearGradient(-18, -40, 18, 0);
    if (biome === 'americas_metro' || landmark === 'korea_seoul') {
      bg.addColorStop(0, '#38BDF8');
      bg.addColorStop(1, '#1E3A8A');
    } else if (biome === 'desert_pharaoh') {
      bg.addColorStop(0, '#F59E0B');
      bg.addColorStop(1, '#92400E');
    } else {
      bg.addColorStop(0, '#EF4444');
      bg.addColorStop(0.55, '#DC2626');
      bg.addColorStop(1, '#991B1B');
    }
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(-18, -42, 36, 42, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-19, -34, 38, 5);
    ctx.strokeRect(-19, -34, 38, 5);
    ctx.fillRect(-19, -12, 38, 5);
    ctx.strokeRect(-19, -12, 38, 5);
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(biome === 'americas_metro' ? 'ARC' : 'TNT', 0, -19);
    ctx.fillStyle = Math.floor(time * 18) % 2 === 0 ? '#FACC15' : '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, -47, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const cg = ctx.createLinearGradient(-19, -40, 19, 0);
    if (biome === 'desert_pharaoh' || biome === 'maghreb_casbah') {
      cg.addColorStop(0, '#FCD34D');
      cg.addColorStop(1, '#B45309');
    } else if (biome === 'east_asian') {
      cg.addColorStop(0, '#10B981');
      cg.addColorStop(1, '#064E3B');
    } else if (biome === 'nordic_frost') {
      cg.addColorStop(0, '#BAE6FD');
      cg.addColorStop(1, '#0369A1');
    } else {
      cg.addColorStop(0, '#D97706');
      cg.addColorStop(1, '#92400E');
    }
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.roundRect(-19, -40, 38, 40, 4);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-17, -38);
    ctx.lineTo(17, -2);
    ctx.moveTo(17, -38);
    ctx.lineTo(-17, -2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCoursePickup(
  ctx: CanvasRenderingContext2D,
  pk: CupheadCoursePickup,
  time: number,
  inkColor = '#14110F',
  landmark?: CupheadWorldLandmark
) {
  const biome: CupheadBiomeTheme = getWorldBiomeProfile(landmark).biomeTheme;
  ctx.save();
  const bob = Math.sin(time * 5 + pk.x * 0.03) * 5;
  ctx.translate(pk.x, pk.y + bob);
  ctx.strokeStyle = inkColor;
  ctx.lineWidth = 2.2;

  if (pk.kind === 'coin') {
    const spinW = Math.max(0.32, Math.abs(Math.cos(time * 4 + pk.x)));
    ctx.scale(spinW, 1);
    const cg = ctx.createRadialGradient(-4, -5, 2, 0, 0, 14);
    cg.addColorStop(0, '#FEF08A');
    cg.addColorStop(0.6, '#FACC15');
    cg.addColorStop(1, '#CA8A04');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFBEB';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('$', 0, 4);
  } else if (pk.kind === 'tool_relic') {
    const glowColor =
      biome === 'desert_pharaoh'
        ? '#FACC15'
        : biome === 'east_asian'
          ? '#10B981'
          : biome === 'nordic_frost'
            ? '#38BDF8'
            : biome === 'maghreb_casbah'
              ? '#F97316'
              : '#A855F7';
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 14;
    ctx.rotate(Math.sin(time * 3) * 0.25);
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(14, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    const glyph =
      biome === 'desert_pharaoh'
        ? '☥'
        : biome === 'maghreb_casbah'
          ? '☪'
          : biome === 'east_asian'
            ? '◈'
            : biome === 'nordic_frost'
              ? '❄'
              : '⚙';
    ctx.fillText(glyph, 0, 4);
  } else if (pk.kind === 'parry_bell') {
    ctx.shadowColor = '#EC4899';
    ctx.shadowBlur = 12;
    const bg = ctx.createRadialGradient(-3, -4, 2, 0, 0, 15);
    bg.addColorStop(0, '#FBCFE8');
    bg.addColorStop(0.6, '#EC4899');
    bg.addColorStop(1, '#9D174D');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★', 0, 4);
  } else if (pk.kind === 'heart') {
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(0, 11);
    ctx.bezierCurveTo(-16, -2, -16, -15, 0, -6);
    ctx.bezierCurveTo(16, -15, 16, -2, 0, 11);
    ctx.fill();
    ctx.stroke();
  } else if (pk.kind === 'life_potion') {
    // Ruby Health / Lifespan Elixir Bottle (+Max HP & Heal)
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 14;
    // Cork & neck
    ctx.fillStyle = '#B45309';
    ctx.fillRect(-4.5, -20, 9, 6);
    ctx.strokeRect(-4.5, -20, 9, 6);
    ctx.fillStyle = '#FEF2F2';
    ctx.fillRect(-6, -14, 12, 6);
    ctx.strokeRect(-6, -14, 12, 6);
    // Flask body
    const lg = ctx.createRadialGradient(-4, 0, 2, 0, 4, 16);
    lg.addColorStop(0, '#FCA5A5');
    lg.addColorStop(0.5, '#EF4444');
    lg.addColorStop(1, '#991B1B');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(0, 4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Specular highlight & white cross
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.ellipse(-5, -1, 3, 5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-2, 0, 4, 10);
    ctx.fillRect(-5, 3, 10, 4);
  } else if (pk.kind === 'energy_potion') {
    // Electric Cyan / Amber Energy Drink Canister (+EX & Speed Surge)
    ctx.shadowColor = '#06B6D4';
    ctx.shadowBlur = 15;
    // Cap
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-5.5, -21, 11, 6);
    ctx.strokeRect(-5.5, -21, 11, 6);
    // Bottle cylinder
    const eg = ctx.createLinearGradient(-11, -15, 11, 16);
    eg.addColorStop(0, '#CFFAFE');
    eg.addColorStop(0.45, '#06B6D4');
    eg.addColorStop(1, '#0E7490');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.roundRect(-11, -15, 22, 31, 7);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Lightning bolt emblem
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.moveTo(2, -9);
    ctx.lineTo(-5, 1);
    ctx.lineTo(0, 1);
    ctx.lineTo(-2, 11);
    ctx.lineTo(6, -1);
    ctx.lineTo(1, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (pk.kind === 'upgrade_shrine') {
    // Golden Weapon Upgrade Shrine Pedestal
    ctx.shadowColor = '#FACC15';
    ctx.shadowBlur = 18;
    // Outer rotating halo ring
    ctx.save();
    ctx.rotate(time * 1.4);
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    // Golden Anvil / Diamond Altar
    const ug = ctx.createLinearGradient(-14, -18, 14, 18);
    ug.addColorStop(0, '#FEF9C3');
    ug.addColorStop(0.5, '#FACC15');
    ug.addColorStop(1, '#B45309');
    ctx.fillStyle = ug;
    ctx.beginPath();
    ctx.moveTo(-14, 14);
    ctx.lineTo(-10, -4);
    ctx.lineTo(-16, -10);
    ctx.lineTo(16, -10);
    ctx.lineTo(10, -4);
    ctx.lineTo(14, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Up chevron
    ctx.fillStyle = '#14110F';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('▲ UP', 0, 6);
  } else if (pk.kind === 'shield_orb') {
    const pulse = 1 + Math.sin(time * 5.2) * 0.08;
    ctx.scale(pulse, pulse);
    // Soft glowing outer halo
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating accent ring
    ctx.save();
    ctx.rotate(time * 1.4);
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Classic Hero Shield Crest
    const sg = ctx.createLinearGradient(-12, -16, 12, 16);
    sg.addColorStop(0, '#E0F2FE');
    sg.addColorStop(0.45, '#38BDF8');
    sg.addColorStop(1, '#0284C7');
    ctx.fillStyle = sg;
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(12, -10);
    ctx.lineTo(11, 2);
    ctx.quadraticCurveTo(8, 11, 0, 16);
    ctx.quadraticCurveTo(-8, 11, -11, 2);
    ctx.lineTo(-12, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.shadowBlur = 0;
    // Inner cross/star highlight
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(3, -2);
    ctx.lineTo(9, 0);
    ctx.lineTo(3, 2);
    ctx.lineTo(0, 9);
    ctx.lineTo(-3, 2);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-3, -2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function drawCheckpointBanner(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  activated: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(x, floorY);
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.8;
  // Pole
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(-3, -96, 6, 96);
  ctx.strokeRect(-3, -96, 6, 96);
  // Wave flag
  const wave = Math.sin(time * 6) * 4;
  ctx.fillStyle = activated ? '#22C55E' : '#FACC15';
  ctx.beginPath();
  ctx.moveTo(3, -94);
  ctx.quadraticCurveTo(28, -94 + wave, 52, -82);
  ctx.quadraticCurveTo(28, -70 + wave, 3, -64);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Top star orb
  ctx.fillStyle = activated ? '#86EFAC' : '#FEF08A';
  ctx.beginPath();
  ctx.arc(0, -100, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawPathMonster(
  ctx: CanvasRenderingContext2D,
  m: CupheadPathMonster,
  time: number,
  palette: CupheadPalette,
  hitFlash: number,
  landmark?: CupheadWorldLandmark
) {
  const biome: CupheadBiomeTheme = getWorldBiomeProfile(landmark).biomeTheme;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.5;
  ctx.lineJoin = 'round';

  const fillMain = hitFlash > 0 ? '#FFFFFF' : palette.bossPrimary;
  const fillSub = hitFlash > 0 ? '#FEF08A' : palette.bossSecondary;

  if (m.kind === 'patrol_imp') {
    const hop = Math.abs(Math.sin(time * 8 + m.x * 0.05)) * 5;
    // Contact shadow
    ctx.fillStyle = 'rgba(20,17,15,0.28)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -hop);
    // Body
    ctx.fillStyle = fillMain;
    ctx.beginPath();
    ctx.ellipse(0, -20, 18, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Little horns
    ctx.fillStyle = fillSub;
    ctx.beginPath();
    ctx.moveTo(-12, -34);
    ctx.lineTo(-16, -48);
    ctx.lineTo(-4, -38);
    ctx.closePath();
    ctx.moveTo(12, -34);
    ctx.lineTo(16, -48);
    ctx.lineTo(4, -38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -6, -22, 5, 6.5, true);
    drawPieEye(ctx, 6, -22, 5, 6.5, true);
  } else if (m.kind === 'flyer_bat') {
    const flap = Math.sin(time * 16 + m.x * 0.04) * 14;
    ctx.fillStyle = fillSub;
    // Left & right wings
    ctx.beginPath();
    ctx.moveTo(-8, -4);
    ctx.quadraticCurveTo(-28, -22 - flap, -34, 4 - flap * 0.4);
    ctx.quadraticCurveTo(-18, 8, -8, 4);
    ctx.closePath();
    ctx.moveTo(8, -4);
    ctx.quadraticCurveTo(28, -22 - flap, 34, 4 - flap * 0.4);
    ctx.quadraticCurveTo(18, 8, 8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Body
    ctx.fillStyle = fillMain;
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -5, -2, 4.5, 5.5, true);
    drawPieEye(ctx, 5, -2, 4.5, 5.5, true);
  } else if (m.kind === 'cannon_turret') {
    // Tripod base
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-20, -16, 40, 16, 4);
    ctx.fill();
    ctx.stroke();
    // Barrel pointing left toward player
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-34, -36, 26, 15, 5);
    ctx.fill();
    ctx.stroke();
    // Turret dome
    ctx.fillStyle = fillMain;
    ctx.beginPath();
    ctx.arc(0, -26, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -6, -28, 5.5, 6.5, true);
  } else if (m.kind === 'shield_brute') {
    ctx.fillStyle = 'rgba(20,17,15,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 28, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    const stomp = Math.abs(Math.sin(time * 5.5)) * 4;
    ctx.translate(0, -stomp);
    // Heavy armor torso
    ctx.fillStyle = fillMain;
    ctx.beginPath();
    ctx.roundRect(-24, -58, 48, 54, 12);
    ctx.fill();
    ctx.stroke();
    // Iron shield plate in front
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.roundRect(-32, -48, 16, 42, 6);
    ctx.fill();
    ctx.stroke();
    // Crown/helmet crest
    ctx.fillStyle = fillSub;
    ctx.beginPath();
    ctx.moveTo(-14, -58);
    ctx.lineTo(0, -76);
    ctx.lineTo(14, -58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -4, -36, 7, 8, true);
    drawPieEye(ctx, 11, -36, 7, 8, true);
  } else if (m.kind === 'shadow_stalker') {
    const glide = Math.sin(time * 12 + m.x * 0.03) * 4;
    ctx.fillStyle = 'rgba(20,17,15,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 3, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, -glide);
    // Razor dark cloak & scythe blades
    ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#1E1B4B';
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(-14, -56, 0, -58);
    ctx.quadraticCurveTo(18, -54, 24, 0);
    ctx.lineTo(10, -8);
    ctx.lineTo(-10, -8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing twin curved blades
    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.moveTo(-20, -24);
    ctx.lineTo(-38, -36);
    ctx.lineTo(-22, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -6, -34, 5.5, 7, true);
    drawPieEye(ctx, 7, -34, 5.5, 7, true);
  } else if (m.kind === 'ember_wyrm') {
    const beat = Math.sin(time * 14 + m.x * 0.03) * 16;
    // Dragon wings
    ctx.fillStyle = hitFlash > 0 ? '#FEF08A' : '#DC2626';
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.quadraticCurveTo(-34, -34 - beat, -44, 6 - beat * 0.4);
    ctx.quadraticCurveTo(-22, 10, -8, 4);
    ctx.closePath();
    ctx.moveTo(8, -6);
    ctx.quadraticCurveTo(34, -34 - beat, 44, 6 - beat * 0.4);
    ctx.quadraticCurveTo(22, 10, 8, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Armored dragon torso & horns
    ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#991B1B';
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-10, -14);
    ctx.lineTo(-18, -32);
    ctx.lineTo(-3, -18);
    ctx.moveTo(10, -14);
    ctx.lineTo(18, -32);
    ctx.lineTo(3, -18);
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -7, -2, 5.5, 6.5, true);
    drawPieEye(ctx, 7, -2, 5.5, 6.5, true);
  } else if (m.kind === 'arcane_wizard') {
    const hover = Math.sin(time * 5 + m.x * 0.02) * 8;
    ctx.translate(0, -hover);
    ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#312E81';
    ctx.beginPath();
    ctx.moveTo(-19, -4);
    ctx.lineTo(-11, -46);
    ctx.lineTo(11, -46);
    ctx.lineTo(19, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Pointed wizard hat
    ctx.fillStyle = '#4F46E5';
    ctx.beginPath();
    ctx.ellipse(0, -44, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-13, -45);
    ctx.lineTo(2, -74);
    ctx.lineTo(13, -45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Orbiting arcane sigil sphere
    const ox = Math.cos(time * 6) * 26;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(ox, -28, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -6, -28, 5, 6, true);
    drawPieEye(ctx, 6, -28, 5, 6, true);
  } else if (m.kind === 'iron_juggernaut') {
    ctx.fillStyle = 'rgba(20,17,15,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    const scaleG = m.elite ? 1.18 : 1.0;
    ctx.scale(scaleG, scaleG);
    // Heavy mech hull + twin shoulder cannons
    ctx.fillStyle = hitFlash > 0 ? '#FFFFFF' : '#3F3F46';
    ctx.beginPath();
    ctx.roundRect(-28, -68, 56, 64, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#18181B';
    ctx.fillRect(-38, -56, 16, 16);
    ctx.strokeRect(-38, -56, 16, 16);
    ctx.fillRect(22, -56, 16, 16);
    ctx.strokeRect(22, -56, 16, 16);
    // Glowing reactor core
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -24, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawPieEye(ctx, -10, -48, 7, 8, true);
    drawPieEye(ctx, 10, -48, 7, 8, true);
  }

  // Country & World Biome Signature Crest / Armor Overlay
  const topY =
    m.kind === 'ember_wyrm' || m.kind === 'flyer_bat'
      ? -18
      : m.kind === 'iron_juggernaut'
        ? -70
        : m.kind === 'arcane_wizard'
          ? -74
          : m.kind === 'shield_brute'
            ? -62
            : -46;
  ctx.save();
  if (biome === 'desert_pharaoh') {
    // Golden Pharaonic Nemes Crest
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-14, topY + 6);
    ctx.lineTo(-18, topY - 12);
    ctx.lineTo(0, topY - 6);
    ctx.lineTo(18, topY - 12);
    ctx.lineTo(14, topY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'east_asian') {
    // Conical Bamboo / Samurai Crest (Korea gets Neon Cyber Visor)
    if (landmark === 'korea_seoul') {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-15, topY + 12, 30, 5);
      ctx.strokeRect(-15, topY + 12, 30, 5);
    } else {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-22, topY + 4);
      ctx.lineTo(0, topY - 13);
      ctx.lineTo(22, topY + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (biome === 'maghreb_casbah') {
    // Crimson Fez + Crescent Crest
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-10, topY - 11, 20, 14);
    ctx.strokeRect(-10, topY - 11, 20, 14);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, topY - 5, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (biome === 'med_roman') {
    // Red Roman Centurion Plume
    ctx.fillStyle = '#E11D48';
    ctx.beginPath();
    ctx.ellipse(0, topY - 6, 15, 8, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'euro_royal') {
    // London / Paris Top Hat
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-16, topY - 1, 32, 5);
    ctx.fillRect(-10, topY - 15, 20, 14);
    ctx.strokeRect(-10, topY - 15, 20, 14);
  } else if (biome === 'nordic_frost') {
    // Frosted Crystal Crown
    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.moveTo(-12, topY + 4);
    ctx.lineTo(-6, topY - 12);
    ctx.lineTo(0, topY - 4);
    ctx.lineTo(6, topY - 12);
    ctx.lineTo(12, topY + 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (biome === 'americas_metro') {
    // 1930s Art-Deco Gangster Fedora
    ctx.fillStyle = '#475569';
    ctx.fillRect(-18, topY - 1, 36, 4);
    ctx.fillRect(-11, topY - 12, 22, 11);
    ctx.strokeRect(-11, topY - 12, 22, 11);
  } else if (biome === 'tropical_carnival') {
    // Rio Carnival Plume Feathers
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(-6, topY - 6, 5, 11, -0.35, 0, Math.PI * 2);
    ctx.ellipse(6, topY - 6, 5, 11, 0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  // Elite Boss Guardian Golden Crown
  if (m.elite) {
    const crownY = m.kind === 'ember_wyrm' ? -40 : m.kind === 'iron_juggernaut' ? -92 : -84;
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-14, crownY + 12);
    ctx.lineTo(-14, crownY);
    ctx.lineTo(-5, crownY + 7);
    ctx.lineTo(0, crownY - 4);
    ctx.lineTo(5, crownY + 7);
    ctx.lineTo(14, crownY);
    ctx.lineTo(14, crownY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Mini HP bar above damaged path monsters (always visible for Elite Guardians)
  if (m.hp < m.maxHp || m.elite) {
    const barY =
      m.kind === 'iron_juggernaut'
        ? -106
        : m.kind === 'shield_brute' || m.kind === 'arcane_wizard'
          ? -92
          : m.kind === 'flyer_bat' || m.kind === 'ember_wyrm'
            ? -34
            : -66;
    const barW = m.elite ? 52 : 36;
    const pct = Math.max(0, m.hp / Math.max(1, m.maxHp));
    ctx.fillStyle = '#14110F';
    ctx.fillRect(-barW / 2, barY, barW, 7);
    ctx.fillStyle = m.elite ? '#FACC15' : '#EF4444';
    ctx.fillRect(-barW / 2 + 1, barY + 1, (barW - 2) * pct, 5);
  }
  ctx.restore();
}

export function drawCoursePuzzle(
  ctx: CanvasRenderingContext2D,
  puzzle: CupheadCoursePuzzle,
  time: number,
  floorY: number,
  inkColor = '#14110F'
) {
  ctx.save();
  const beamColor =
    puzzle.kind === 'runic_switches'
      ? '#F59E0B'
      : puzzle.kind === 'bell_chime'
        ? '#EC4899'
        : puzzle.kind === 'lantern_match'
          ? '#EF4444'
          : '#06B6D4';

  // Energy tether conduits linking unsolved nodes to the Seal Gate
  if (!puzzle.solved) {
    ctx.save();
    for (const node of puzzle.nodes) {
      if (node.activated) continue;
      ctx.strokeStyle = node.orderIndex === puzzle.nextExpected ? '#FACC15' : `${beamColor}66`;
      ctx.lineWidth = node.orderIndex === puzzle.nextExpected ? 3.2 : 1.8;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(puzzle.gateX, floorY - 115);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Puzzle Barrier Portal at gateX (vanishes with green shimmer when solved)
  if (!puzzle.solved) {
    ctx.save();
    const beamGrad = ctx.createLinearGradient(puzzle.gateX, floorY - 196, puzzle.gateX, floorY - 6);
    beamGrad.addColorStop(0, '#FEF08A');
    beamGrad.addColorStop(0.5, beamColor);
    beamGrad.addColorStop(1, '#FFFFFF');
    ctx.strokeStyle = beamGrad;
    ctx.lineWidth = 7;
    ctx.setLineDash([12, 6]);
    ctx.beginPath();
    ctx.moveTo(puzzle.gateX, floorY - 190);
    ctx.lineTo(puzzle.gateX, floorY - 6);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#14110F';
    ctx.fillRect(puzzle.gateX - 22, floorY - 212, 44, 24);
    ctx.strokeStyle = beamColor;
    ctx.lineWidth = 2.4;
    ctx.strokeRect(puzzle.gateX - 22, floorY - 212, 44, 24);
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`SEAL ${puzzle.nextExpected + 1}/${puzzle.nodes.length}`, puzzle.gateX, floorY - 196);
    ctx.restore();
  }

  // Interactive Puzzle Nodes (1 -> 2 -> 3 -> ...)
  for (const node of puzzle.nodes) {
    const isTarget = !puzzle.solved && node.orderIndex === puzzle.nextExpected;
    const pulse = isTarget ? 1 + Math.sin(time * 9) * 0.14 : 1;
    ctx.save();
    ctx.translate(node.x, node.y);
    ctx.scale(pulse, pulse);

    if (isTarget) {
      const targetGlow = ctx.createRadialGradient(0, 0, 6, 0, 0, 32);
      targetGlow.addColorStop(0, 'rgba(250, 204, 21, 0.45)');
      targetGlow.addColorStop(1, 'rgba(250, 204, 21, 0)');
      ctx.fillStyle = targetGlow;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, 0, 25 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = inkColor;
    ctx.lineWidth = 2.6;
    if (puzzle.kind === 'runic_switches') {
      ctx.fillStyle = node.activated ? '#22C55E' : isTarget ? '#F59E0B' : '#78350F';
      ctx.beginPath();
      ctx.moveTo(-14, 16);
      ctx.lineTo(-9, -18);
      ctx.lineTo(0, -25);
      ctx.lineTo(9, -18);
      ctx.lineTo(14, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (puzzle.kind === 'bell_chime') {
      ctx.fillStyle = node.activated ? '#22C55E' : isTarget ? '#EC4899' : '#F472B6';
      ctx.beginPath();
      ctx.arc(0, -2, 16, Math.PI, 0);
      ctx.lineTo(19, 14);
      ctx.lineTo(-19, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (puzzle.kind === 'lantern_match') {
      ctx.fillStyle = node.activated ? '#FACC15' : isTarget ? '#EF4444' : '#7F1D1D';
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = node.activated ? '#22C55E' : isTarget ? '#22D3EE' : '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-15, -15, 30, 30, 6);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = node.activated ? '#FFFFFF' : '#FEF08A';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(node.activated ? '✓' : node.label, 0, 5);
    ctx.restore();
  }
  ctx.restore();
}

/**
 * Opus 5.6 Architectural World Backdrop Painter
 * Renders iconic parallax silhouettes & lighting tailored to every country destination.
 */
export function drawWorldLandmarkBackdrop(
  ctx: CanvasRenderingContext2D,
  landmark: CupheadWorldLandmark,
  camX: number,
  elapsed: number,
  floorY: number,
  palette: CupheadPalette
) {
  ctx.save();
  const tileW = 760;
  const off = -(((camX * 0.32) % tileW + tileW) % tileW);

  if (landmark === 'iceland_aurora') {
    ctx.save();
    for (let a = 0; a < 2; a++) {
      const grad = ctx.createLinearGradient(0, 40, 0, 210);
      grad.addColorStop(0, a === 0 ? 'rgba(52, 211, 153, 0.38)' : 'rgba(167, 139, 250, 0.3)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, 95 + a * 24);
      for (let x = 0; x <= 980; x += 60) {
        const y = 78 + a * 24 + Math.sin(elapsed * 0.9 + x * 0.008 + a) * 26;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(980, 230);
      ctx.lineTo(0, 230);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  for (let tile = 0; tile < 3; tile++) {
    const ox = off + tile * tileW;
    ctx.save();

    switch (landmark) {
      case 'egypt_pyramids': {
        const drawPy = (cx: number, w: number, h: number, light: string, dark: string) => {
          ctx.fillStyle = light;
          ctx.beginPath();
          ctx.moveTo(cx - w / 2, floorY - 24);
          ctx.lineTo(cx, floorY - 24 - h);
          ctx.lineTo(cx + 12, floorY - 24);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = dark;
          ctx.beginPath();
          ctx.moveTo(cx, floorY - 24 - h);
          ctx.lineTo(cx + w / 2, floorY - 24);
          ctx.lineTo(cx + 12, floorY - 24);
          ctx.closePath();
          ctx.fill();
        };
        drawPy(ox + 190, 250, 178, 'rgba(217, 119, 6, 0.58)', 'rgba(120, 53, 15, 0.68)');
        drawPy(ox + 410, 210, 145, 'rgba(245, 158, 11, 0.5)', 'rgba(146, 64, 14, 0.62)');
        drawPy(ox + 580, 140, 96, 'rgba(180, 83, 9, 0.52)', 'rgba(120, 53, 15, 0.6)');
        // Sphinx & Date Palm silhouettes
        ctx.fillStyle = 'rgba(120, 53, 15, 0.74)';
        ctx.fillRect(ox + 510, floorY - 62, 86, 38);
        ctx.beginPath();
        ctx.arc(ox + 528, floorY - 74, 20, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'china_great_wall': {
        ctx.fillStyle = 'rgba(15, 35, 30, 0.62)';
        ctx.beginPath();
        ctx.moveTo(ox, floorY - 40);
        ctx.quadraticCurveTo(ox + 190, floorY - 125, ox + 380, floorY - 82);
        ctx.quadraticCurveTo(ox + 560, floorY - 138, ox + tileW, floorY - 40);
        ctx.lineTo(ox + tileW, floorY);
        ctx.lineTo(ox, floorY);
        ctx.closePath();
        ctx.fill();
        for (const tx of [ox + 165, ox + 525]) {
          ctx.fillStyle = 'rgba(68, 64, 60, 0.88)';
          ctx.fillRect(tx - 24, floorY - 140, 48, 92);
          ctx.fillStyle = '#991B1B';
          ctx.beginPath();
          ctx.moveTo(tx - 38, floorY - 136);
          ctx.lineTo(tx, floorY - 172);
          ctx.lineTo(tx + 38, floorY - 136);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(tx - 30, floorY - 160);
          ctx.lineTo(tx, floorY - 190);
          ctx.lineTo(tx + 30, floorY - 160);
          ctx.closePath();
          ctx.fill();
        }
        for (let l = 0; l < 4; l++) {
          const lx = ox + 90 + l * 185;
          const ly = floorY - 195 + Math.sin(elapsed * 2 + l) * 6;
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.ellipse(lx, ly, 9, 13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(lx - 4, ly - 15, 8, 3);
          ctx.fillRect(lx - 4, ly + 12, 8, 3);
        }
        break;
      }

      case 'usa_manhattan': {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.1)';
        const sweep = Math.sin(elapsed * 1.1) * 70;
        ctx.beginPath();
        ctx.moveTo(ox + 210, floorY);
        ctx.lineTo(ox + 150 + sweep, 10);
        ctx.lineTo(ox + 260 + sweep, 10);
        ctx.closePath();
        ctx.fill();
        const bldgs = [
          { x: 60, w: 62, h: 175 },
          { x: 145, w: 58, h: 245 },
          { x: 230, w: 72, h: 145 },
          { x: 465, w: 66, h: 190 },
          { x: 560, w: 74, h: 155 },
        ];
        for (const b of bldgs) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
          ctx.fillRect(ox + b.x, floorY - b.h, b.w, b.h);
          ctx.fillStyle = 'rgba(250, 204, 21, 0.45)';
          for (let wy = floorY - b.h + 16; wy < floorY - 36; wy += 18) {
            ctx.fillRect(ox + b.x + 10, wy, 9, 8);
            ctx.fillRect(ox + b.x + b.w - 22, wy, 9, 8);
          }
        }
        ctx.fillStyle = 'rgba(30, 41, 59, 0.88)';
        ctx.fillRect(ox + 170, floorY - 285, 8, 40);
        const lx = ox + 365;
        ctx.fillStyle = 'rgba(20, 184, 166, 0.68)';
        ctx.fillRect(lx - 14, floorY - 115, 28, 115);
        ctx.beginPath();
        ctx.arc(lx, floorY - 126, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(20, 184, 166, 0.82)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lx + 8, floorY - 105);
        ctx.lineTo(lx + 24, floorY - 155);
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(lx + 25, floorY - 160, 7 + Math.sin(elapsed * 8) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'france_paris': {
        const ex = ox + 260;
        ctx.fillStyle = 'rgba(30, 27, 75, 0.78)';
        ctx.beginPath();
        ctx.moveTo(ex - 68, floorY);
        ctx.quadraticCurveTo(ex - 20, floorY - 140, ex - 6, floorY - 285);
        ctx.lineTo(ex + 6, floorY - 285);
        ctx.quadraticCurveTo(ex + 20, floorY - 140, ex + 68, floorY);
        ctx.lineTo(ex + 38, floorY);
        ctx.quadraticCurveTo(ex, floorY - 56, ex - 38, floorY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.fillRect(ex - 36, floorY - 82, 72, 6);
        ctx.fillRect(ex - 20, floorY - 152, 40, 5);
        ctx.beginPath();
        ctx.arc(ex, floorY - 290, 6 + Math.sin(elapsed * 5) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(49, 46, 129, 0.68)';
        ctx.fillRect(ox + 510, floorY - 115, 96, 115);
        ctx.fillStyle = palette.skyBottom;
        ctx.beginPath();
        ctx.moveTo(ox + 540, floorY);
        ctx.lineTo(ox + 540, floorY - 52);
        ctx.arc(ox + 558, floorY - 52, 18, Math.PI, 0);
        ctx.lineTo(ox + 576, floorY);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'italy_rome': {
        const cx = ox + 170;
        ctx.fillStyle = 'rgba(154, 52, 18, 0.72)';
        ctx.beginPath();
        ctx.moveTo(cx, floorY);
        ctx.lineTo(cx, floorY - 165);
        ctx.lineTo(cx + 185, floorY - 165);
        ctx.lineTo(cx + 280, floorY - 115);
        ctx.lineTo(cx + 280, floorY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = palette.skyBottom;
        for (let row = 0; row < 3; row++) {
          const ry = floorY - 46 - row * 44;
          const cols = row === 2 ? 5 : 7;
          for (let col = 0; col < cols; col++) {
            const ax = cx + 22 + col * 36;
            ctx.beginPath();
            ctx.moveTo(ax, ry + 28);
            ctx.lineTo(ax, ry + 10);
            ctx.arc(ax + 10, ry + 10, 10, Math.PI, 0);
            ctx.lineTo(ax + 20, ry + 28);
            ctx.closePath();
            ctx.fill();
          }
        }
        for (const px of [ox + 85, ox + 555, ox + 635]) {
          ctx.fillStyle = 'rgba(20, 83, 45, 0.68)';
          ctx.beginPath();
          ctx.ellipse(px, floorY - 70, 15, 62, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'uk_london': {
        const bx = ox + 145;
        ctx.fillStyle = 'rgba(30, 41, 59, 0.82)';
        ctx.fillRect(bx - 24, floorY - 235, 48, 235);
        ctx.beginPath();
        ctx.moveTo(bx - 28, floorY - 235);
        ctx.lineTo(bx, floorY - 295);
        ctx.lineTo(bx + 28, floorY - 235);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(bx, floorY - 205, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1E293B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx, floorY - 205);
        ctx.lineTo(bx + 8, floorY - 213);
        ctx.moveTo(bx, floorY - 205);
        ctx.lineTo(bx, floorY - 216);
        ctx.stroke();
        ctx.fillStyle = 'rgba(51, 65, 85, 0.78)';
        ctx.fillRect(ox + 380, floorY - 175, 34, 175);
        ctx.fillRect(ox + 540, floorY - 175, 34, 175);
        ctx.fillRect(ox + 380, floorY - 138, 194, 14);
        ctx.fillRect(ox + 340, floorY - 62, 270, 14);
        break;
      }

      case 'algeria_casbah': {
        const mx = ox + 260;
        ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
        ctx.beginPath();
        ctx.moveTo(mx - 48, floorY - 20);
        ctx.quadraticCurveTo(mx - 20, floorY - 155, mx, floorY - 245);
        ctx.quadraticCurveTo(mx - 6, floorY - 135, mx - 20, floorY - 20);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(mx + 48, floorY - 20);
        ctx.quadraticCurveTo(mx + 20, floorY - 155, mx, floorY - 245);
        ctx.quadraticCurveTo(mx + 6, floorY - 135, mx + 20, floorY - 20);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(mx - 7, floorY - 215, 14, 195);
        const blocks = [
          { x: 420, w: 96, h: 120 },
          { x: 500, w: 112, h: 155 },
          { x: 590, w: 90, h: 95 },
        ];
        for (const bl of blocks) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.84)';
          ctx.fillRect(ox + bl.x, floorY - bl.h, bl.w, bl.h);
          ctx.fillStyle = '#0284C7';
          ctx.beginPath();
          ctx.arc(ox + bl.x + bl.w * 0.5, floorY - bl.h * 0.45, 11, Math.PI, 0);
          ctx.lineTo(ox + bl.x + bl.w * 0.5 + 11, floorY - bl.h * 0.15);
          ctx.lineTo(ox + bl.x + bl.w * 0.5 - 11, floorY - bl.h * 0.15);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'morocco_marrakech': {
        ctx.fillStyle = 'rgba(124, 45, 18, 0.78)';
        ctx.fillRect(ox + 210, floorY - 240, 56, 240);
        ctx.fillRect(ox + 224, floorY - 266, 28, 26);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(ox + 238, floorY - 278, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(154, 52, 18, 0.74)';
        ctx.fillRect(ox + 410, floorY - 112, 180, 112);
        for (let m = 0; m < 6; m++) {
          ctx.fillRect(ox + 412 + m * 30, floorY - 126, 16, 14);
        }
        break;
      }

      case 'swiss_alps': {
        for (const [cx, h] of [[ox + 170, 235], [ox + 455, 265]] as const) {
          ctx.fillStyle = 'rgba(51, 65, 85, 0.74)';
          ctx.beginPath();
          ctx.moveTo(cx - 145, floorY);
          ctx.lineTo(cx, floorY - h);
          ctx.lineTo(cx + 145, floorY);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
          ctx.beginPath();
          ctx.moveTo(cx - 52, floorY - h + 85);
          ctx.lineTo(cx, floorY - h);
          ctx.lineTo(cx + 52, floorY - h + 85);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'japan_tokyo': {
        ctx.fillStyle = 'rgba(49, 46, 129, 0.7)';
        ctx.beginPath();
        ctx.moveTo(ox + 120, floorY);
        ctx.lineTo(ox + 330, floorY - 235);
        ctx.lineTo(ox + 540, floorY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 253, 247, 0.86)';
        ctx.beginPath();
        ctx.moveTo(ox + 264, floorY - 162);
        ctx.lineTo(ox + 330, floorY - 235);
        ctx.lineTo(ox + 396, floorY - 162);
        ctx.lineTo(ox + 362, floorY - 172);
        ctx.lineTo(ox + 330, floorY - 152);
        ctx.lineTo(ox + 298, floorY - 172);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#DC2626';
        ctx.fillRect(ox + 530, floorY - 145, 12, 145);
        ctx.fillRect(ox + 610, floorY - 145, 12, 145);
        ctx.fillRect(ox + 508, floorY - 154, 136, 14);
        ctx.fillRect(ox + 520, floorY - 122, 112, 9);
        break;
      }

      case 'turkey_istanbul': {
        ctx.fillStyle = 'rgba(69, 26, 3, 0.75)';
        ctx.beginPath();
        ctx.arc(ox + 350, floorY - 110, 82, Math.PI, 0);
        ctx.lineTo(ox + 432, floorY);
        ctx.lineTo(ox + 268, floorY);
        ctx.closePath();
        ctx.fill();
        for (const mx of [ox + 235, ox + 465]) {
          ctx.fillRect(mx - 8, floorY - 235, 16, 235);
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(mx - 10, floorY - 235);
          ctx.lineTo(mx, floorY - 275);
          ctx.lineTo(mx + 10, floorY - 235);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(69, 26, 3, 0.75)';
        }
        break;
      }

      case 'australia_sydney': {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.68)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(ox + 500, floorY - 25, 145, Math.PI, 0);
        ctx.stroke();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.84)';
        for (const [sx, sh] of [[155, 130], [225, 165], [295, 110]] as const) {
          ctx.beginPath();
          ctx.moveTo(ox + sx - 45, floorY - 12);
          ctx.quadraticCurveTo(ox + sx - 10, floorY - sh, ox + sx + 48, floorY - 56);
          ctx.quadraticCurveTo(ox + sx + 22, floorY - 16, ox + sx - 45, floorY - 12);
          ctx.fill();
        }
        break;
      }

      case 'greece_acropolis': {
        ctx.fillStyle = 'rgba(245, 245, 244, 0.78)';
        ctx.beginPath();
        ctx.moveTo(ox + 165, floorY - 145);
        ctx.lineTo(ox + 320, floorY - 195);
        ctx.lineTo(ox + 475, floorY - 145);
        ctx.closePath();
        ctx.fill();
        for (let c = 0; c < 7; c++) {
          ctx.fillRect(ox + 185 + c * 42, floorY - 145, 14, 135);
        }
        break;
      }

      case 'italy_venice': {
        ctx.fillStyle = 'rgba(136, 19, 55, 0.76)';
        ctx.fillRect(ox + 160, floorY - 240, 36, 240);
        ctx.fillStyle = '#FDE047';
        ctx.beginPath();
        ctx.moveTo(ox + 155, floorY - 240);
        ctx.lineTo(ox + 178, floorY - 285);
        ctx.lineTo(ox + 201, floorY - 240);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(146, 64, 14, 0.76)';
        ctx.beginPath();
        ctx.moveTo(ox + 340, floorY);
        ctx.quadraticCurveTo(ox + 460, floorY - 135, ox + 580, floorY);
        ctx.lineTo(ox + 530, floorY);
        ctx.quadraticCurveTo(ox + 460, floorY - 76, ox + 390, floorY);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'germany_fortress': {
        ctx.fillStyle = 'rgba(68, 64, 60, 0.8)';
        ctx.fillRect(ox + 240, floorY - 165, 140, 165);
        for (const [tx, th] of [[ox + 205, 230], [ox + 415, 210]] as const) {
          ctx.fillRect(tx - 22, floorY - th, 44, th);
          ctx.fillStyle = '#1E293B';
          ctx.beginPath();
          ctx.moveTo(tx - 28, floorY - th);
          ctx.lineTo(tx, floorY - th - 58);
          ctx.lineTo(tx + 28, floorY - th);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(68, 64, 60, 0.8)';
        }
        break;
      }

      case 'korea_seoul': {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(ox + 120, floorY - 190, 64, 190);
        ctx.fillRect(ox + 490, floorY - 170, 56, 170);
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 2;
        ctx.strokeRect(ox + 120, floorY - 190, 64, 190);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(ox + 335, floorY - 265, 18, 265);
        ctx.fillStyle = '#F472B6';
        ctx.fillRect(ox + 318, floorY - 210, 52, 18);
        break;
      }

      case 'russia_kremlin': {
        ctx.fillStyle = 'rgba(126, 34, 206, 0.72)';
        ctx.fillRect(ox + 190, floorY - 135, 38, 135);
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(ox + 209, floorY - 155, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(220, 38, 38, 0.8)';
        ctx.fillRect(ox + 350, floorY - 170, 44, 170);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(ox + 372, floorY - 195, 28, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'jordan_petra': {
        ctx.fillStyle = 'rgba(159, 18, 57, 0.74)';
        ctx.fillRect(ox + 210, floorY - 215, 230, 215);
        ctx.fillStyle = 'rgba(251, 113, 133, 0.78)';
        ctx.beginPath();
        ctx.moveTo(ox + 230, floorY - 145);
        ctx.lineTo(ox + 325, floorY - 185);
        ctx.lineTo(ox + 420, floorY - 145);
        ctx.closePath();
        ctx.fill();
        for (let col = 0; col < 6; col++) {
          ctx.fillRect(ox + 242 + col * 32, floorY - 145, 14, 135);
        }
        break;
      }

      case 'brazil_rio': {
        ctx.fillStyle = 'rgba(6, 95, 70, 0.78)';
        ctx.beginPath();
        ctx.moveTo(ox + 90, floorY);
        ctx.quadraticCurveTo(ox + 225, floorY - 295, ox + 360, floorY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(4, 120, 87, 0.72)';
        ctx.beginPath();
        ctx.moveTo(ox + 380, floorY);
        ctx.quadraticCurveTo(ox + 510, floorY - 195, ox + 640, floorY);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'iceland_aurora': {
        for (const [vx, vh, glowing] of [[ox + 185, 210, false], [ox + 480, 245, true]] as const) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
          ctx.beginPath();
          ctx.moveTo(vx - 125, floorY);
          ctx.lineTo(vx - 26, floorY - vh);
          ctx.lineTo(vx + 26, floorY - vh);
          ctx.lineTo(vx + 125, floorY);
          ctx.closePath();
          ctx.fill();
          if (glowing) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.72)';
            ctx.fillRect(vx - 22, floorY - vh - 6, 44, 10);
          }
        }
        break;
      }
    }

    ctx.restore();
  }
  ctx.restore();
}


