import {
  HollowBiome,
  HollowBossShape,
  HollowEnemyKind,
  HollowKnightSkin,
  HollowPalette,
  HollowPuzzle,
  HollowWeather,
} from '../types/hollow';
import {
  CupheadEventBossTheme,
  CupheadEventObstacleSkin,
  CupheadEventVillainSkin,
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
} from '../types/cuphead';
import { getHollowHeroRivalry, HOLLOW_SKINS } from '../data/hollowCatalog';
import { CLASSIC_CUP_HEROES, CupheadHeroAvatar, drawIconicCharacterHero } from './CupheadHeroSprites';

/** Hand-drawn layered gothic cavern parallax backdrop with biome architecture, weather particles & optional topic skyline */
export function drawHollowCavernBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  time: number,
  biome: HollowBiome,
  weather: HollowWeather,
  palette: HollowPalette,
  topicWorld?: CupheadEventWorldTheme
) {
  // Deep atmospheric vertical gradient
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, palette.skyTop);
  sky.addColorStop(0.65, palette.skyBottom);
  sky.addColorStop(1, palette.stoneBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Deep distant atmospheric mist haze
  const mistBg = ctx.createRadialGradient(width * 0.5, height * 0.72, 40, width * 0.5, height * 0.72, width * 0.72);
  mistBg.addColorStop(0, `${palette.glow}18`);
  mistBg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = mistBg;
  ctx.fillRect(0, 0, width, height);

  // Far distant gothic pillars, rose windows & cathedral arches
  const farOffset = -(camX * 0.14) % 340;
  ctx.fillStyle = palette.farLayer;
  for (let x = farOffset - 340; x < width + 340; x += 340) {
    ctx.fillRect(x + 28, 0, 44, height);
    // Subtle carved stone pillar edge highlight
    ctx.fillStyle = `${palette.accent}18`;
    ctx.fillRect(x + 68, 0, 4, height);
    ctx.fillStyle = palette.farLayer;

    ctx.beginPath();
    ctx.moveTo(x + 72, 130);
    ctx.quadraticCurveTo(x + 198, 22, x + 324, 130);
    ctx.lineTo(x + 324, 0);
    ctx.lineTo(x + 72, 0);
    ctx.closePath();
    ctx.fill();

    // Volumetric slanted cathedral moonlight / void rays
    const rayX = x + 168 + Math.sin(time * 0.35 + x * 0.01) * 14;
    const rayGrad = ctx.createLinearGradient(rayX, 0, rayX + 120, height);
    rayGrad.addColorStop(0, `${palette.glow}22`);
    rayGrad.addColorStop(0.55, `${palette.accent}0E`);
    rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rayGrad;
    ctx.beginPath();
    ctx.moveTo(rayX, 0);
    ctx.lineTo(rayX + 68, 0);
    ctx.lineTo(rayX + 195, height);
    ctx.lineTo(rayX + 52, height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = palette.farLayer;

    // Ornate rose-window tracery or glowing biome monolith
    if (biome === 'city_of_tears' || biome === 'white_palace' || biome === 'dirtmouth') {
      ctx.save();
      ctx.fillStyle = palette.glow;
      ctx.globalAlpha = biome === 'white_palace' ? 0.22 : 0.12;
      ctx.beginPath();
      ctx.moveTo(x + 170, 260);
      ctx.lineTo(x + 170, 128);
      ctx.quadraticCurveTo(x + 198, 86, x + 226, 128);
      ctx.lineTo(x + 226, 260);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = palette.farLayer;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x + 198, 96);
      ctx.lineTo(x + 198, 260);
      ctx.moveTo(x + 170, 178);
      ctx.lineTo(x + 226, 178);
      ctx.stroke();
      ctx.restore();
    } else if (biome === 'crystal_peak') {
      ctx.save();
      ctx.fillStyle = palette.accent;
      ctx.globalAlpha = 0.26;
      ctx.beginPath();
      ctx.moveTo(x + 148, 420);
      ctx.lineTo(x + 182, 224);
      ctx.lineTo(x + 216, 420);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.38;
      ctx.beginPath();
      ctx.moveTo(x + 182, 224);
      ctx.lineTo(x + 198, 420);
      ctx.lineTo(x + 216, 420);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // Midground stalactites, hanging vines, or ruined arches
  const midOffset = -(camX * 0.32) % 240;
  ctx.fillStyle = palette.midLayer;
  for (let x = midOffset - 240; x < width + 240; x += 240) {
    // Stalactites
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 34, 88);
    ctx.lineTo(x + 62, 0);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(x + 128, 0);
    ctx.lineTo(x + 154, 124);
    ctx.lineTo(x + 182, 0);
    ctx.closePath();
    ctx.fill();

    // Biome foreground accents
    if (biome === 'greenpath' || biome === 'fungal_wastes') {
      ctx.save();
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(x + 92, 0);
      ctx.quadraticCurveTo(x + 92 + Math.sin(time * 1.4 + x) * 14, 90, x + 86, 178);
      ctx.stroke();
      ctx.restore();
    }

    // Hanging amber cave lanterns
    if (x % 480 < 240) {
      const lx = x + 195;
      const ly = 112 + Math.sin(time * 1.6 + lx * 0.02) * 4;
      ctx.save();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx, ly - 8);
      ctx.stroke();
      const lg = ctx.createRadialGradient(lx, ly, 2, lx, ly, 58);
      lg.addColorStop(0, palette.glow);
      lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.arc(lx, ly, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = palette.glow;
      ctx.beginPath();
      ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Atmospheric weather layer
  ctx.save();
  if (weather === 'rain') {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.25;
    ctx.globalAlpha = 0.28;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 89 + time * 45 - camX * 0.2) % (width + 80) + width + 80) % (width + 80) - 40;
      const ry = ((i * 61 + time * 520) % (height + 60)) - 30;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 26);
      ctx.stroke();
    }
  } else if (weather === 'sunbeams') {
    for (let i = 0; i < 5; i++) {
      const bx = i * 230 + 60 + Math.sin(time * 0.3 + i) * 18;
      const beam = ctx.createLinearGradient(bx, 0, bx + 95, height);
      beam.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
      beam.addColorStop(1, 'rgba(254, 240, 138, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx + 180, height);
      ctx.lineTo(bx + 65, height);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const count = weather === 'crystal_shards' ? 28 : 34;
    for (let i = 0; i < count; i++) {
      const px =
        ((i * 113 + Math.sin(time * 0.8 + i) * 28 - camX * 0.25) % (width + 60) + width + 60) %
          (width + 60) -
        30;
      const drift = weather === 'ash' ? 42 : weather === 'spores' ? -24 : -14;
      const py = ((i * 73 + time * drift) % height + height) % height;
      ctx.globalAlpha = 0.25 + (Math.sin(time * 2.5 + i) * 0.5 + 0.5) * 0.45;
      ctx.fillStyle =
        weather === 'void_wisps'
          ? '#A78BFA'
          : weather === 'crystal_shards'
            ? '#F0ABFC'
            : weather === 'spores'
              ? palette.glow
              : '#F8FAFC';
      ctx.beginPath();
      ctx.arc(px, py, weather === 'crystal_shards' ? 2.6 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Drifting low cavern mist layering behind foreground action for cinematic depth
  ctx.save();
  const fogGrad = ctx.createLinearGradient(0, height * 0.62, 0, height * 0.88);
  fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
  fogGrad.addColorStop(0.55, `${palette.glow}14`);
  fogGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fogGrad;
  for (let i = 0; i < 4; i++) {
    const fx = ((i * 290 + time * (16 + i * 3) - camX * 0.4) % (width + 320) + width + 320) % (width + 320) - 160;
    ctx.beginPath();
    ctx.ellipse(fx, height * 0.78 + Math.sin(time * 0.7 + i) * 10, 175, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Topic-Specific World Landmark Silhouette & Atmosphere Accent
  if (topicWorld) {
    ctx.save();
    const parallax = -(camX * 0.22) % 420;
    if (topicWorld === 'usa_china_split') {
      for (let x = parallax - 420; x < width + 420; x += 420) {
        // Cyber Pagoda & Twin Tower circuit ribs
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fillRect(x + 60, 140, 26, height - 140);
        ctx.fillStyle = 'rgba(251, 113, 133, 0.16)';
        ctx.beginPath();
        ctx.moveTo(x + 220, 180);
        ctx.lineTo(x + 290, 180);
        ctx.lineTo(x + 275, 162);
        ctx.lineTo(x + 235, 162);
        ctx.closePath();
        ctx.fill();
      }
    } else if (topicWorld === 'stadium_arena' || topicWorld === 'basketball_court' || topicWorld === 'olympic_track') {
      // Dramatic overhead arena floodlights
      for (let i = 0; i < 4; i++) {
        const lx = i * 260 + 90;
        const grad = ctx.createLinearGradient(lx, 0, lx, height * 0.75);
        grad.addColorStop(0, 'rgba(254, 240, 138, 0.22)');
        grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(lx - 18, 0);
        ctx.lineTo(lx + 18, 0);
        ctx.lineTo(lx + 110, height * 0.78);
        ctx.lineTo(lx - 110, height * 0.78);
        ctx.closePath();
        ctx.fill();
      }
    } else if (topicWorld === 'concert_stage') {
      // Crossed laser stage spotlights
      for (let i = 0; i < 5; i++) {
        const sw = Math.sin(time * 2.2 + i) * 90;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(232, 121, 249, 0.26)' : 'rgba(56, 189, 248, 0.24)';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(i * 220 + 60, 0);
        ctx.lineTo(i * 220 + 120 + sw, height * 0.84);
        ctx.stroke();
      }
    } else if (topicWorld === 'space_cosmos') {
      // Ringed alien planet + drifting cosmos stars
      ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
      for (let s = 0; s < 26; s++) {
        const sx = (s * 97 + 40) % width;
        const sy = (s * 43 + 22) % (height * 0.55);
        ctx.fillRect(sx, sy, s % 3 === 0 ? 2.5 : 1.5, s % 3 === 0 ? 2.5 : 1.5);
      }
      ctx.fillStyle = 'rgba(251, 146, 60, 0.24)';
      ctx.beginPath();
      ctx.arc(width * 0.78, 108, 42, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.36)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(width * 0.78, 108, 72, 14, -0.22, 0, Math.PI * 2);
      ctx.stroke();
    } else if (topicWorld === 'science_lab') {
      // Glowing Tesla coil silhouettes & plasma arcs
      for (let x = parallax - 420; x < width + 420; x += 420) {
        ctx.fillStyle = 'rgba(45, 212, 191, 0.16)';
        ctx.fillRect(x + 180, 110, 14, height - 110);
        ctx.beginPath();
        ctx.arc(x + 187, 106, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (topicWorld === 'gotham_night') {
      // Tall midnight city skyline silhouettes + searchlight beam
      ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
      for (let x = parallax - 420; x < width + 420; x += 140) {
        ctx.fillRect(x + 20, 190 + ((x * 7) % 60), 66, height - 190);
      }
    } else if (topicWorld === 'banana_boulevard' || topicWorld === 'comedy_street') {
      // Golden comic crest arcs in background
      ctx.fillStyle = 'rgba(250, 204, 21, 0.16)';
      for (let x = parallax - 420; x < width + 420; x += 320) {
        ctx.beginPath();
        ctx.arc(x + 160, 128, 36, 0.25, Math.PI - 0.25);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

/** Draws the pale horned vessel knight OR an unmistakable character likeness (e.g., Donald Trump, Messi, Einstein) with Nail & Focus aura */
export function drawHollowKnightHero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: 1 | -1,
  skinId: HollowKnightSkin,
  time: number,
  moving: boolean,
  airborne: boolean,
  dashing: boolean,
  focusing: boolean,
  invuln: boolean,
  slashDir: 'none' | 'front' | 'up' | 'down',
  slashProg: number, // 0..1
  nailColor: string,
  nailRange: number,
  topicOpts?: { heroStyle?: CupheadHeroStyle | null; heroAccent?: string; weaponSkin?: CupheadEventWeaponSkin }
) {
  const skin = HOLLOW_SKINS.find((s) => s.id === skinId) ?? HOLLOW_SKINS[0];

  ctx.save();
  ctx.translate(x, y);

  // Subtle hero-centered lantern rim light for authentic cavern depth
  const halo = ctx.createRadialGradient(0, -28, 6, 0, -28, 72);
  halo.addColorStop(0, focusing ? 'rgba(248, 250, 252, 0.42)' : 'rgba(226, 232, 240, 0.14)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, -28, 72, 0, Math.PI * 2);
  ctx.fill();

  if (invuln && Math.floor(time * 18) % 2 === 0) ctx.globalAlpha = 0.45;

  // Render full iconic character likeness (Trump, Messi, Ronaldo, Batman, Einstein, etc.) inside Hollow 20
  if (topicOpts?.heroStyle && !CLASSIC_CUP_HEROES.has(topicOpts.heroStyle)) {
    ctx.save();
    ctx.scale(facing, 1);
    if (dashing) {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-48, -12);
      ctx.lineTo(-10, -44);
      ctx.lineTo(-8, -4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawIconicCharacterHero(ctx, topicOpts.heroStyle, time, moving, false, slashDir === 'up');

    // Nail carried on back for Hollow combat readiness
    ctx.save();
    ctx.translate(-10, -26);
    ctx.rotate(-0.55);
    ctx.fillStyle = nailColor;
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(3, 6);
    ctx.lineTo(-3, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    if (focusing) {
      ctx.save();
      const r = 26 + Math.sin(time * 20) * 5;
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -28, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (slashDir !== 'none' && slashProg > 0) {
      ctx.save();
      const alpha = Math.max(0, 1 - slashProg * 0.92);
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = topicOpts?.heroAccent || nailColor;
      ctx.shadowColor = '#F8FAFC';
      ctx.shadowBlur = 14;
      ctx.lineWidth = 11 * (1 - slashProg * 0.45);
      ctx.lineCap = 'round';
      const r = nailRange * 0.86;
      ctx.beginPath();
      if (slashDir === 'up') {
        ctx.arc(0, -38, r * 0.9, Math.PI + 0.35, -0.35);
      } else if (slashDir === 'down') {
        ctx.arc(0, -16, r * 0.9, 0.3, Math.PI - 0.3);
      } else {
        ctx.arc(14, -27, r, -0.82, 0.82);
      }
      ctx.stroke();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4.2 * (1 - slashProg * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  ctx.scale(facing, 1);

  const bob = moving && !airborne ? Math.abs(Math.sin(time * 14)) * 3.5 : Math.sin(time * 3.2) * 1.4;
  ctx.translate(0, -bob);

  if (dashing) {
    // Void shadow dash streak
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.beginPath();
    ctx.moveTo(-46, -12);
    ctx.lineTo(-10, -40);
    ctx.lineTo(-8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Little ink feet
  ctx.fillStyle = '#090A10';
  const step = moving && !airborne ? Math.sin(time * 14) * 5 : 0;
  ctx.beginPath();
  ctx.ellipse(-5 + step, -3, 4, 4.5, 0, 0, Math.PI * 2);
  ctx.ellipse(6 - step, -3, 4, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Layered billowing cloak
  const flare = dashing ? 14 : moving ? 8 : Math.sin(time * 4) * 2.5;
  ctx.fillStyle = skin.cloakShade;
  ctx.strokeStyle = '#090A10';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-9, -32);
  ctx.quadraticCurveTo(-18 - flare, -16, -15 - flare, -5);
  ctx.lineTo(11, -6);
  ctx.quadraticCurveTo(13, -18, 9, -32);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = skin.cloak;
  ctx.beginPath();
  ctx.moveTo(-8, -32);
  ctx.lineTo(8, -32);
  ctx.lineTo(11, -10);
  ctx.lineTo(-11 - flare * 0.45, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gleaming Nail blade resting on back
  ctx.save();
  ctx.translate(-9, -24);
  ctx.rotate(-0.55);
  ctx.fillStyle = nailColor;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(3, 6);
  ctx.lineTo(-3, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Pale horned vessel mask
  ctx.fillStyle = skin.mask;
  ctx.strokeStyle = '#0B0D14';
  ctx.lineWidth = 2.2;
  // Twin curved horns
  ctx.beginPath();
  ctx.moveTo(-10, -48);
  ctx.quadraticCurveTo(-15, -62, -6, -65);
  ctx.quadraticCurveTo(-4, -55, -2, -49);
  ctx.moveTo(10, -48);
  ctx.quadraticCurveTo(15, -62, 6, -65);
  ctx.quadraticCurveTo(4, -55, 2, -49);
  ctx.fill();
  ctx.stroke();

  // Head shell
  ctx.beginPath();
  ctx.ellipse(0, -41, 13.5, 11.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hollow dark eyes
  ctx.fillStyle = skin.eye;
  ctx.beginPath();
  ctx.ellipse(3.5, -40, 3.6, 4.9, 0.12, 0, Math.PI * 2);
  ctx.ellipse(-4.5, -40, 3.0, 4.5, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Topic Character Crest & Emblem when an Event Topic is active
  if (topicOpts?.heroAccent) {
    ctx.save();
    ctx.fillStyle = topicOpts.heroAccent;
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 1.6;
    if (topicOpts.weaponSkin === 'soccer_ball' || topicOpts.weaponSkin === 'basketball') {
      // Athlete headband stripe
      ctx.fillRect(-13, -49, 26, 4.5);
    } else if (topicOpts.weaponSkin === 'ai_chip' || topicOpts.weaponSkin === 'lightning_bolt') {
      // Glowing cyber/tesla antenna gem between horns
      ctx.beginPath();
      ctx.arc(0, -56, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (topicOpts.weaponSkin === 'music_note') {
      // Stage star crest on cloak
      ctx.beginPath();
      ctx.arc(0, -20, 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Monarch / Heroic gem medallion
      ctx.beginPath();
      ctx.moveTo(0, -55);
      ctx.lineTo(5, -49);
      ctx.lineTo(0, -44);
      ctx.lineTo(-5, -49);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Focus Soul healing ring
  if (focusing) {
    ctx.save();
    const r = 24 + Math.sin(time * 20) * 5;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -28, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Sweeping luminous Nail Slash crescent!
  if (slashDir !== 'none' && slashProg > 0) {
    ctx.save();
    const alpha = Math.max(0, 1 - slashProg * 0.92);
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = topicOpts?.heroAccent || nailColor;
    ctx.shadowColor = '#F8FAFC';
    ctx.shadowBlur = 14;
    ctx.lineWidth = 11 * (1 - slashProg * 0.45);
    ctx.lineCap = 'round';
    const r = nailRange * 0.86;
    ctx.beginPath();
    if (slashDir === 'up') {
      ctx.arc(0, -38, r * 0.9, Math.PI + 0.35, -0.35);
    } else if (slashDir === 'down') {
      ctx.arc(0, -16, r * 0.9, 0.3, Math.PI - 0.3);
    } else {
      ctx.arc(14, -27, r, -0.82, 0.82);
    }
    ctx.stroke();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4.2 * (1 - slashProg * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/** Draws gothic subterranean enemies with shaded shells, elite infection crowns, glowing eyes & topic-driven props */
export function drawHollowEnemy(
  ctx: CanvasRenderingContext2D,
  kind: HollowEnemyKind,
  x: number,
  y: number,
  dir: 1 | -1,
  time: number,
  eyeColor: string,
  hitFlash: number,
  elite?: boolean,
  topicVillain?: CupheadEventVillainSkin
) {
  ctx.save();
  ctx.translate(x, y);
  const scale = elite ? 1.32 : 1;
  ctx.scale(dir * scale, scale);
  const flash = hitFlash > 0;
  ctx.strokeStyle = '#090A10';
  ctx.lineWidth = 2.4;

  // Elite infection / abyssal aura
  if (elite) {
    const eg = ctx.createRadialGradient(0, -24, 4, 0, -24, 42);
    eg.addColorStop(0, `${eyeColor}55`);
    eg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(0, -24, 42, 0, Math.PI * 2);
    ctx.fill();
  }

  switch (kind) {
    case 'crawlid': {
      const scuttle = Math.sin(time * 16) * 2.5;
      const g = ctx.createLinearGradient(0, -24, 0, 0);
      g.addColorStop(0, flash ? '#FFFFFF' : '#475569');
      g.addColorStop(1, flash ? '#F8FAFC' : '#1E293B');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -12, 19, 13, 0, Math.PI, 0);
      ctx.lineTo(19, -3);
      ctx.lineTo(-19, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(9, -10, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.lineTo(-12 + scuttle, 2);
      ctx.moveTo(0, -2);
      ctx.lineTo(2 - scuttle, 2);
      ctx.moveTo(10, -2);
      ctx.lineTo(12 + scuttle, 2);
      ctx.stroke();
      break;
    }
    case 'vengefly': {
      const wing = Math.sin(time * 24) * 14;
      ctx.fillStyle = 'rgba(226,232,240,0.48)';
      ctx.beginPath();
      ctx.ellipse(-6, -14 - wing * 0.35, 16, 8, -0.4, 0, Math.PI * 2);
      ctx.fill();
      const vg = ctx.createRadialGradient(-3, -4, 2, 0, 0, 17);
      vg.addColorStop(0, flash ? '#FFFFFF' : '#64748B');
      vg.addColorStop(1, flash ? '#F8FAFC' : '#1E293B');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.ellipse(0, 0, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(7, -3, 3.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'husk_guard': {
      const stomp = Math.sin(time * 6) * 2;
      const hg = ctx.createLinearGradient(0, -52, 0, 0);
      hg.addColorStop(0, flash ? '#FFFFFF' : '#64748B');
      hg.addColorStop(1, flash ? '#F8FAFC' : '#1E293B');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.roundRect(-20, -48 + stomp, 40, 44, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.ellipse(4, -50 + stomp, 14, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(9, -49 + stomp, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(16, -34 + stomp, 11, 30);
      ctx.strokeRect(16, -34 + stomp, 11, 30);
      break;
    }
    case 'crystal_hunter': {
      const fl = Math.sin(time * 18) * 10;
      const cg = ctx.createLinearGradient(-12, -24, 12, 18);
      cg.addColorStop(0, flash ? '#FFFFFF' : '#E879F9');
      cg.addColorStop(1, flash ? '#F8FAFC' : '#701A75');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(0, -26);
      ctx.lineTo(15, 0);
      ctx.lineTo(0, 19);
      ctx.lineTo(-15, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(240,171,252,0.55)';
      ctx.beginPath();
      ctx.ellipse(-8, -8 - fl * 0.3, 14, 6, -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(6, -2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mantis_youth': {
      const bob = Math.sin(time * 12) * 3;
      ctx.fillStyle = flash ? '#FFFFFF' : '#14532D';
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(-7, -42 + bob);
      ctx.lineTo(7, -42 + bob);
      ctx.lineTo(12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Scythe arms
      ctx.strokeStyle = '#D9F99D';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(6, -28 + bob);
      ctx.quadraticCurveTo(24, -36 + bob, 20, -14 + bob);
      ctx.stroke();
      ctx.strokeStyle = '#090A10';
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-7, -42 + bob);
      ctx.lineTo(-12, -56 + bob);
      ctx.lineTo(0, -45 + bob);
      ctx.lineTo(12, -56 + bob);
      ctx.lineTo(7, -42 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(4, -44 + bob, 2.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stalking_devout': {
      // Heavy armored Deepnest spider shield-bearer
      ctx.fillStyle = flash ? '#FFFFFF' : '#1C1917';
      ctx.beginPath();
      ctx.ellipse(0, -24, 21, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(9, -28, 10, 18, 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(10, -34, 2.5, 0, Math.PI * 2);
      ctx.arc(12, -26, 2.5, 0, Math.PI * 2);
      ctx.arc(10, -18, 2.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    default: {
      // Void Tendril
      const sway = Math.sin(time * 9) * 5;
      ctx.fillStyle = flash ? '#FFFFFF' : '#09090B';
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.quadraticCurveTo(-18 + sway, -38, 0 + sway * 0.5, -48);
      ctx.quadraticCurveTo(18 + sway, -36, 14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(6 + sway * 0.25, -31, 3.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  if (elite) {
    // Glowing Warden Crown above Elite enemies
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-9, -56);
    ctx.lineTo(-5, -66);
    ctx.lineTo(0, -58);
    ctx.lineTo(5, -66);
    ctx.lineTo(9, -56);
    ctx.stroke();
  }

  // Topic-Driven Villain Armor / Emblem Overlay
  if (topicVillain) {
    ctx.save();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#090A10';
    if (topicVillain === 'banana_army') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, -36, 11, Math.PI * 0.15, Math.PI * 0.95);
      ctx.lineTo(-7, -42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (topicVillain === 'ai_chip_bots' || topicVillain === 'radar_drones') {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-10, -40, 20, 8);
      ctx.strokeRect(-10, -40, 20, 8);
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(0, -50);
      ctx.stroke();
    } else if (topicVillain === 'rival_players' || topicVillain === 'hurdle_bots') {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-12, -26, 24, 6);
    } else if (topicVillain === 'vinyl_critics') {
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.arc(0, -38, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (topicVillain === 'traffic_cones') {
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-9, -28);
      ctx.lineTo(0, -52);
      ctx.lineTo(9, -28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (topicVillain === 'meteor_rocks') {
      ctx.fillStyle = '#FB923C';
      ctx.beginPath();
      ctx.arc(0, -24, 12, Math.PI, 0);
      ctx.fill();
    } else if (topicVillain === 'tariff_stamps' || topicVillain === 'debate_mics') {
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-9, -46, 18, 8);
      ctx.strokeRect(-9, -46, 18, 8);
    } else if (topicVillain === 'dragon_envoys') {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.moveTo(-8, -36);
      ctx.lineTo(-14, -50);
      ctx.lineTo(-3, -40);
      ctx.moveTo(8, -36);
      ctx.lineTo(14, -50);
      ctx.lineTo(3, -40);
      ctx.fill();
    } else {
      ctx.fillStyle = eyeColor;
      ctx.beginPath();
      ctx.arc(0, -40, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Draws bespoke Hallownest Guardians with multi-stop gradients, Phase 2/3 infection fissures, Hero-Shell Rivalry relics & taunts */
export function drawHollowBoss(
  ctx: CanvasRenderingContext2D,
  shape: HollowBossShape,
  x: number,
  y: number,
  scale: number,
  phase: 1 | 2 | 3,
  time: number,
  palette: HollowPalette,
  hitFlash: number,
  opts?: {
    skin?: HollowKnightSkin;
    topicLabel?: string;
    mood?: 'evil' | 'laugh' | 'scream' | 'rage';
    tauntText?: string;
    topicBossTheme?: CupheadEventBossTheme;
  }
) {
  ctx.save();
  ctx.translate(x, y);
  const pulse = 1 + Math.sin(time * (phase >= 2 ? 7.5 : 3.5)) * 0.042;
  ctx.scale(scale * pulse, scale * (2 - pulse));

  // Boss glowing atmospheric aura + phase energy rings
  const auraR = (phase === 3 ? 120 : phase === 2 ? 96 : 78) + Math.sin(time * 6) * 6;
  const ag = ctx.createRadialGradient(0, -10, 10, 0, -10, auraR);
  ag.addColorStop(0, phase === 3 ? `${palette.bossEye}99` : phase === 2 ? `${palette.bossEye}66` : `${palette.glow}42`);
  ag.addColorStop(0.55, `${palette.bossEye}22`);
  ag.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = ag;
  ctx.beginPath();
  ctx.arc(0, -10, auraR, 0, Math.PI * 2);
  ctx.fill();

  if (phase >= 2) {
    ctx.save();
    ctx.strokeStyle = phase === 3 ? palette.bossEye : palette.glow;
    ctx.globalAlpha = 0.58;
    ctx.lineWidth = phase === 3 ? 2.8 : 1.9;
    for (let k = 0; k < (phase === 3 ? 4 : 2); k++) {
      const a0 = time * (phase === 3 ? 3.4 : 1.9) + k * 1.57;
      ctx.beginPath();
      ctx.arc(0, -10, 58 + k * 6, a0, a0 + 0.78);
      ctx.stroke();
    }
    ctx.restore();
  }

  const flash = hitFlash > 0;
  const main = flash ? '#FFFFFF' : palette.bossPrimary;
  const sub = flash ? '#FEF08A' : palette.bossSecondary;
  const eye = flash ? '#FEF08A' : palette.bossEye;

  const bodyGrad = ctx.createLinearGradient(-44, -64, 44, 52);
  bodyGrad.addColorStop(0, main);
  bodyGrad.addColorStop(1, sub);

  ctx.strokeStyle = '#090A10';
  ctx.lineWidth = 3;

  switch (shape) {
    case 'radiance': {
      // Luminous winged moth god with rotating golden halo blades
      ctx.save();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.75;
        ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FDE047';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 34, -12 + Math.sin(a) * 34);
        ctx.lineTo(Math.cos(a) * 78, -12 + Math.sin(a) * 78);
        ctx.lineTo(Math.cos(a + 0.14) * 36, -12 + Math.sin(a + 0.14) * 36);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
      const wingFlap = Math.sin(time * 7) * 5;
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(-36, -8 + wingFlap * 0.3, 30, 44, -0.35, 0, Math.PI * 2);
      ctx.ellipse(36, -8 - wingFlap * 0.3, 30, 44, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Crown Antlers
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-14, -40);
      ctx.lineTo(-24, -74);
      ctx.lineTo(-6, -48);
      ctx.lineTo(0, -82);
      ctx.lineTo(6, -48);
      ctx.lineTo(24, -74);
      ctx.lineTo(14, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, -6, 24, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.arc(-8, -16, 4.6, 0, Math.PI * 2);
      ctx.arc(8, -16, 4.6, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hornet': {
      // Agile crimson silk cloak, thread spool & tall curved horns + needle spear
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-28, 44);
      ctx.lineTo(-10, -24);
      ctx.lineTo(10, -24);
      ctx.lineTo(30, 44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // White needle-thread arcs
      ctx.strokeStyle = 'rgba(248,250,252,0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 6, 42, 16, Math.sin(time * 4) * 0.25, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#090A10';
      ctx.lineWidth = 3;
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.quadraticCurveTo(-24, -64, -6, -68);
      ctx.lineTo(-2, -32);
      ctx.moveTo(14, -22);
      ctx.quadraticCurveTo(24, -64, 6, -68);
      ctx.lineTo(2, -32);
      ctx.ellipse(0, -26, 15, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#090A10';
      ctx.beginPath();
      ctx.ellipse(-6, -24, 3.6, 5.2, -0.1, 0, Math.PI * 2);
      ctx.ellipse(6, -24, 3.6, 5.2, 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(-62, 6);
      ctx.lineTo(40, -6);
      ctx.stroke();
      break;
    }
    case 'false_knight': {
      // Massive stag-beetle plate armor + giant iron mace
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 8, 48, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Stag helmet & crest horn
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(-34, -14);
      ctx.quadraticCurveTo(-18, -58, 0, -64);
      ctx.quadraticCurveTo(18, -58, 34, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Giant Spiked Mace swinging
      const swing = Math.sin(time * 4.2) * 0.35;
      ctx.save();
      ctx.rotate(swing);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(-36, 4);
      ctx.lineTo(-68, -28);
      ctx.stroke();
      ctx.fillStyle = sub;
      ctx.strokeStyle = '#090A10';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-72, -32, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(-12, -16, 6, 4.5, 0.2, 0, Math.PI * 2);
      ctx.ellipse(12, -16, 6, 4.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mantis_lords': {
      // Sleek twin-horned Mantis Lord silhouette with crossed scythe lances
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-22, 46);
      ctx.lineTo(-14, -20);
      ctx.lineTo(14, -20);
      ctx.lineTo(22, 46);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Crowned Mantis Head + sweeping antennae horns
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.moveTo(-14, -22);
      ctx.lineTo(-34, -68);
      ctx.lineTo(-4, -34);
      ctx.lineTo(0, -56);
      ctx.lineTo(4, -34);
      ctx.lineTo(34, -68);
      ctx.lineTo(14, -22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Dual Mantis Lances
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-48, 30);
      ctx.lineTo(44, -36);
      ctx.moveTo(48, 30);
      ctx.lineTo(-44, -36);
      ctx.stroke();
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(-6, -24, 4, 3, -0.2, 0, Math.PI * 2);
      ctx.ellipse(6, -24, 4, 3, 0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'soul_master': {
      // Floating scholar cloak, swollen domed skull & orbiting Soul Orbs
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-34, 48);
      ctx.quadraticCurveTo(-28, -16, 0, -24);
      ctx.quadraticCurveTo(28, -16, 34, 48);
      ctx.quadraticCurveTo(0, 34, -34, 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(0, -34, 24, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(-8, -32, 4.8, 3.8, 0.15, 0, Math.PI * 2);
      ctx.ellipse(8, -32, 4.8, 3.8, -0.15, 0, Math.PI * 2);
      ctx.fill();
      // 3 Orbiting Soul Sanctum Orbs
      for (let i = 0; i < 3; i++) {
        const oa = time * 2.6 + (i * Math.PI * 2) / 3;
        const ox = Math.cos(oa) * 52;
        const oy = -10 + Math.sin(oa) * 28;
        ctx.fillStyle = '#BAE6FD';
        ctx.beginPath();
        ctx.arc(ox, oy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'dung_defender': {
      // Royal beetle shell, proud crimson crest & heavy boulder gauntlets
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 6, 40, 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Royal Horned Crest
      ctx.fillStyle = '#E11D48';
      ctx.beginPath();
      ctx.moveTo(-22, -26);
      ctx.lineTo(-28, -62);
      ctx.lineTo(-6, -38);
      ctx.lineTo(0, -68);
      ctx.lineTo(6, -38);
      ctx.lineTo(28, -62);
      ctx.lineTo(22, -26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(-11, -12, 4.5, 0, Math.PI * 2);
      ctx.arc(11, -12, 4.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'crystal_guardian': {
      // Prismatic insectoid covered in jagged pink-amethyst crystal clusters
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.roundRect(-28, -32, 56, 74, 16);
      ctx.fill();
      ctx.stroke();
      // Shoulder & Head Crystal Shards
      ctx.fillStyle = '#F0ABFC';
      const shards = [
        [-32, -10, -54, -44, -14, -28],
        [32, -10, 54, -44, 14, -28],
        [-12, -34, -8, -74, 6, -34],
        [4, -34, 16, -70, 20, -30],
      ];
      for (const [x1, y1, x2, y2, x3, y3] of shards) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x3, y3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Glowing Prism Laser Visor
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-16, -24, 32, 7);
      break;
    }
    case 'nosk': {
      // Inverted uncanny Vessel mask atop 6 chitinous spider legs
      ctx.strokeStyle = sub;
      ctx.lineWidth = 4;
      for (let side of [-1, 1]) {
        for (let leg = 0; leg < 3; leg++) {
          const lift = Math.sin(time * 9 + leg * 1.4 + side) * 6;
          ctx.beginPath();
          ctx.moveTo(side * 16, 4 + leg * 6);
          ctx.lineTo(side * (44 + leg * 8), -12 + lift);
          ctx.lineTo(side * (56 + leg * 8), 38 + lift);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = '#090A10';
      ctx.lineWidth = 3;
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 6, 30, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Twisted Pale Mask
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(-6, -22, 17, 15, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.arc(-11, -22, 4.2, 0, Math.PI * 2);
      ctx.arc(-1, -20, 4.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'watcher_knight': {
      // Heavy pillbug carapace sentinel with spire horns & crimson spear
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.ellipse(0, 4, 38, 44, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      for (let seg = -22; seg <= 22; seg += 14) {
        ctx.beginPath();
        ctx.moveTo(-34, seg);
        ctx.quadraticCurveTo(0, seg + 8, 34, seg);
        ctx.stroke();
      }
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.moveTo(-16, -34);
      ctx.lineTo(-22, -62);
      ctx.lineTo(-6, -38);
      ctx.moveTo(16, -34);
      ctx.lineTo(22, -62);
      ctx.lineTo(6, -38);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = eye;
      ctx.beginPath();
      ctx.ellipse(-11, -18, 5.5, 4, 0.2, 0, Math.PI * 2);
      ctx.ellipse(11, -18, 5.5, 4, -0.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hollow_vessel':
    case 'broken_vessel':
    default: {
      // Tall pale vessel with massive asymmetrical horns & void cloak
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(-32, 48);
      ctx.quadraticCurveTo(-24, -18, 0, -24);
      ctx.quadraticCurveTo(24, -18, 32, 48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(-18, -28);
      ctx.quadraticCurveTo(-38, -74, -10, -78);
      ctx.lineTo(-4, -36);
      ctx.moveTo(18, -28);
      ctx.quadraticCurveTo(38, -74, 10, -78);
      ctx.lineTo(4, -36);
      ctx.ellipse(0, -28, 19, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = shape === 'broken_vessel' ? eye : '#090A10';
      ctx.beginPath();
      ctx.ellipse(-7, -26, 4.5, 6.2, -0.12, 0, Math.PI * 2);
      ctx.ellipse(7, -26, 4.5, 6.2, 0.12, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  // Phase 2/3 glowing infection / Void fissures across boss armor
  if (phase >= 2) {
    ctx.save();
    ctx.strokeStyle = phase === 3 ? '#FDE047' : eye;
    ctx.lineWidth = phase === 3 ? 2.4 : 1.7;
    ctx.shadowColor = eye;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(-14, -4);
    ctx.lineTo(-4, 6);
    ctx.lineTo(8, -2);
    ctx.lineTo(18, 12);
    if (phase === 3) {
      ctx.moveTo(-18, 16);
      ctx.lineTo(-2, 24);
      ctx.lineTo(12, 18);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Hero-Shell Rivalry Counter-Relic orbiting boss
  if (opts?.skin) {
    const rivalry = getHollowHeroRivalry(opts.skin);
    const rx = Math.cos(time * 2.4) * 62;
    const ry = -28 + Math.sin(time * 3.1) * 14;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.fillStyle = rivalry.accentColor;
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 2;
    ctx.shadowColor = rivalry.accentColor;
    ctx.shadowBlur = 10;
    if (rivalry.propKind === 'thread_cutter') {
      // Snapped crimson scissor/spool blades
      ctx.beginPath();
      ctx.moveTo(-10, -8);
      ctx.lineTo(10, 8);
      ctx.moveTo(10, -8);
      ctx.lineTo(-10, 8);
      ctx.stroke();
    } else if (rivalry.propKind === 'lantern_flare') {
      // Golden anti-void prism
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(9, 0);
      ctx.lineTo(0, 11);
      ctx.lineTo(-9, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (rivalry.propKind === 'prism_breaker') {
      // Amethyst spike star
      ctx.beginPath();
      ctx.moveTo(0, -11);
      ctx.lineTo(8, 7);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Cracked Vessel Seal / Chain Link
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Realm Topic Sigil Plaque beneath Guardian
  if (opts?.topicLabel) {
    ctx.save();
    ctx.font = '700 9px system-ui, sans-serif';
    const label = opts.topicLabel.slice(0, 26);
    const tw = Math.min(148, ctx.measureText(label).width + 16);
    ctx.fillStyle = 'rgba(7, 10, 18, 0.85)';
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-tw / 2, 48, tw, 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.glow;
    ctx.textAlign = 'center';
    ctx.fillText(label, 0, 60);
    ctx.restore();
  }

  // Hero-Shell Rivalry Taunt Banner during boss laugh/scream/rage states
  if (opts?.tauntText && (opts.mood === 'laugh' || opts.mood === 'scream' || opts.mood === 'rage')) {
    ctx.save();
    ctx.font = '700 10px system-ui, sans-serif';
    const txt = opts.tauntText;
    const bw = Math.min(250, Math.max(120, ctx.measureText(txt).width + 20));
    ctx.fillStyle = opts.mood === 'rage' ? 'rgba(127, 29, 29, 0.92)' : 'rgba(9, 12, 22, 0.92)';
    ctx.strokeStyle = opts.mood === 'rage' ? '#FDE047' : palette.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-bw / 2, -108, bw, 22, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.fillText(txt, 0, -93);
    ctx.restore();
  }

  // Topic-Specific Final Boss Crown / Armor Prop
  if (opts?.topicBossTheme) {
    ctx.save();
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 2.4;
    if (opts.topicBossTheme === 'banana_king_boss') {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-26, -54);
      ctx.lineTo(-18, -82);
      ctx.lineTo(0, -64);
      ctx.lineTo(18, -82);
      ctx.lineTo(26, -54);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (opts.topicBossTheme === 'china_chip_titan') {
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-16, -24, 32, 22);
      ctx.strokeRect(-16, -24, 32, 22);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(-8, -16, 16, 6);
    } else if (opts.topicBossTheme === 'goalkeeper_titan' || opts.topicBossTheme === 'hoop_titan_boss') {
      ctx.strokeStyle = opts.topicBossTheme === 'goalkeeper_titan' ? '#4ADE80' : '#FB923C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-34, -48);
      ctx.lineTo(34, -48);
      ctx.stroke();
    } else if (opts.topicBossTheme === 'concert_amp_boss') {
      ctx.fillStyle = '#F0ABFC';
      ctx.beginPath();
      ctx.arc(0, -56, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (opts.topicBossTheme === 'quantum_sphinx_boss' || opts.topicBossTheme === 'asteroid_overlord') {
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, -14, 54, 18, time * 1.4, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = palette.glow;
      ctx.beginPath();
      ctx.arc(0, -58, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Draws interactive Hallownest Soul-Seal Puzzles (Dream Seals, Dream Bells, Void Totem Chains) & their linked Barrier Gate */
export function drawHollowPuzzle(
  ctx: CanvasRenderingContext2D,
  puzzle: HollowPuzzle,
  time: number,
  floorY: number,
  palette: HollowPalette,
  nextOrder: number
) {
  ctx.save();

  // Energy Soul Thread connecting nodes to the Barrier Gate
  ctx.strokeStyle = puzzle.solved ? '#4ADE80' : palette.glow;
  ctx.globalAlpha = puzzle.solved ? 0.35 : 0.45 + Math.sin(time * 5) * 0.15;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.beginPath();
  puzzle.nodes.forEach((n, idx) => {
    if (idx === 0) ctx.moveTo(n.x, n.y);
    else ctx.lineTo(n.x, n.y);
  });
  ctx.lineTo(puzzle.gateX, floorY - 70);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.globalAlpha = 1;

  const romans = ['I', 'II', 'III', 'IV', 'V'];

  for (const n of puzzle.nodes) {
    const isNext = !puzzle.solved && !n.activated && n.order === nextOrder;
    const hover = Math.sin(time * 4 + n.order) * 4;
    ctx.save();
    ctx.translate(n.x, n.y + (puzzle.kind === 'void_totem_chain' ? 0 : hover));

    // Glow halo around next target node
    if (isNext || n.activated) {
      const hg = ctx.createRadialGradient(0, 0, 4, 0, 0, isNext ? 34 : 26);
      hg.addColorStop(0, n.activated ? 'rgba(74, 222, 128, 0.55)' : `${palette.glow}66`);
      hg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, isNext ? 34 : 26, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 2.4;

    if (puzzle.kind === 'dream_bells') {
      // Hanging bronze-pale bell
      ctx.strokeStyle = '#475569';
      ctx.beginPath();
      ctx.moveTo(0, -140);
      ctx.lineTo(0, -16);
      ctx.stroke();
      ctx.strokeStyle = '#090A10';
      ctx.fillStyle = n.activated ? '#4ADE80' : isNext ? '#FEF08A' : '#94A3B8';
      ctx.beginPath();
      ctx.moveTo(-14, 12);
      ctx.quadraticCurveTo(-12, -16, 0, -18);
      ctx.quadraticCurveTo(12, -16, 14, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (puzzle.kind === 'void_totem_chain') {
      // Carved obsidian Void Totem pillar
      ctx.fillStyle = n.activated ? '#14532D' : isNext ? '#1E293B' : '#0F172A';
      ctx.beginPath();
      ctx.roundRect(-14, -18, 28, 64, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = n.activated ? '#4ADE80' : isNext ? '#FDE047' : palette.accent;
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Floating Dream Seal diamond sigil
      ctx.fillStyle = n.activated ? '#4ADE80' : isNext ? '#FEF08A' : '#1E293B';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(16, 0);
      ctx.lineTo(0, 18);
      ctx.lineTo(-16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Roman numeral marker
    ctx.font = '700 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#090A10';
    ctx.fillText(romans[n.order - 1] ?? String(n.order), 1, -24);
    ctx.fillStyle = n.activated ? '#86EFAC' : isNext ? '#FEF08A' : '#E2E8F0';
    ctx.fillText(romans[n.order - 1] ?? String(n.order), 0, -25);

    ctx.restore();
  }

  // Sealed Pale/Void Barrier Gate until puzzle solved
  if (!puzzle.solved) {
    ctx.save();
    ctx.fillStyle = 'rgba(248, 250, 252, 0.14)';
    ctx.strokeStyle = palette.glow;
    ctx.lineWidth = 3;
    ctx.shadowColor = palette.glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.roundRect(puzzle.gateX - 10, floorY - 190, 20, 190, 6);
    ctx.fill();
    ctx.stroke();
    // Seal glyph bars
    for (let by = floorY - 160; by < floorY - 20; by += 34) {
      ctx.beginPath();
      ctx.arc(puzzle.gateX, by, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Draws gothic checkpoint benches, Geo deposits, Soul totems, and pickups */
export function drawHollowBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  activated: boolean,
  time: number
) {
  ctx.save();
  ctx.translate(x, y);
  // Warm lantern glow behind bench
  const g = ctx.createRadialGradient(0, -48, 4, 0, -48, activated ? 82 : 48);
  g.addColorStop(0, activated ? 'rgba(253, 224, 71, 0.42)' : 'rgba(248, 250, 252, 0.16)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, -48, activated ? 82 : 48, 0, Math.PI * 2);
  ctx.fill();

  // Lamp post
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -78);
  ctx.stroke();
  ctx.fillStyle = activated ? '#FDE047' : '#CBD5E1';
  ctx.beginPath();
  ctx.arc(0, -78, 6 + Math.sin(time * 4) * 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Wrought-iron bench
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = '#090A10';
  ctx.lineWidth = 2.4;
  ctx.fillRect(-34, -22, 68, 8);
  ctx.strokeRect(-34, -22, 68, 8);
  ctx.fillRect(-30, -14, 6, 14);
  ctx.fillRect(24, -14, 6, 14);
  ctx.restore();
}

export function drawHollowPickup(
  ctx: CanvasRenderingContext2D,
  kind: 'geo' | 'soul_orb' | 'mask_shard' | 'vessel_frag' | 'shield_orb',
  x: number,
  y: number,
  time: number
) {
  ctx.save();
  ctx.translate(x, y + Math.sin(time * 4.5 + x * 0.04) * 5);
  if (kind === 'geo') {
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'soul_orb') {
    ctx.fillStyle = '#FFFFFF';
    ctx.shadowColor = '#BAE6FD';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'shield_orb') {
    ctx.shadowColor = '#38BDF8';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#0EA5E9';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(11, -7);
    ctx.quadraticCurveTo(10, 7, 0, 14);
    ctx.quadraticCurveTo(-10, 7, -11, -7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'mask_shard') {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#FEF08A';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(10, -2);
    ctx.lineTo(0, 12);
    ctx.lineTo(-10, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#7DD3FC';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Draws topic-themed Trap Pit hazards matching active obstacleSkin */
export function drawHollowTrapPit(
  ctx: CanvasRenderingContext2D,
  x: number,
  w: number,
  floorY: number,
  stageH: number,
  time: number,
  obstacleSkin: CupheadEventObstacleSkin,
  palette: HollowPalette
) {
  ctx.save();
  if (obstacleSkin === 'banana_peels') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#713F12';
    ctx.lineWidth = 2;
    for (let kx = x + 8; kx < x + w - 12; kx += 26) {
      ctx.beginPath();
      ctx.arc(kx + 8, floorY + 12, 10, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
    }
  } else if (obstacleSkin === 'lab_coils' || obstacleSkin === 'chip_wafers' || obstacleSkin === 'radar_barriers') {
    ctx.fillStyle = obstacleSkin === 'lab_coils' ? '#2DD4BF' : '#38BDF8';
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 1.6;
    for (let kx = x + 4; kx < x + w - 8; kx += 24) {
      ctx.fillRect(kx, floorY + 4, 8, 22);
      ctx.strokeRect(kx, floorY + 4, 8, 22);
    }
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x + 4, floorY + 8 + Math.sin(time * 24) * 3);
    ctx.lineTo(x + w - 4, floorY + 8 - Math.sin(time * 24) * 3);
    ctx.stroke();
  } else if (obstacleSkin === 'goal_nets' || obstacleSkin === 'basketball_hoops' || obstacleSkin === 'olympic_hurdles') {
    ctx.strokeStyle = obstacleSkin === 'basketball_hoops' ? '#FB923C' : '#F8FAFC';
    ctx.lineWidth = 2.2;
    for (let kx = x + 6; kx < x + w - 6; kx += 16) {
      ctx.beginPath();
      ctx.moveTo(kx, floorY + 2);
      ctx.lineTo(kx + 12, stageH);
      ctx.moveTo(kx + 12, floorY + 2);
      ctx.lineTo(kx, stageH);
      ctx.stroke();
    }
  } else if (obstacleSkin === 'stage_monitors' || obstacleSkin === 'sanction_walls') {
    ctx.fillStyle = obstacleSkin === 'sanction_walls' ? '#DC2626' : '#A855F7';
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 2;
    for (let kx = x + 6; kx < x + w - 12; kx += 26) {
      ctx.fillRect(kx, floorY + 2, 16, 26);
      ctx.strokeRect(kx, floorY + 2, 16, 26);
    }
  } else {
    ctx.fillStyle = palette.glow;
    ctx.strokeStyle = '#090A10';
    ctx.lineWidth = 1.6;
    for (let kx = x; kx < x + w - 10; kx += 16) {
      ctx.beginPath();
      ctx.moveTo(kx, stageH);
      ctx.lineTo(kx + 8, floorY + 6);
      ctx.lineTo(kx + 16, stageH);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** Draws themed topic weapon projectile graphics inside Spell waves */
export function drawHollowTopicProjectile(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  angle: number,
  weaponSkin: CupheadEventWeaponSkin,
  fallbackColor: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#090A10';
  ctx.lineWidth = 2;
  if (weaponSkin === 'soccer_ball' || weaponSkin === 'basketball') {
    ctx.fillStyle = weaponSkin === 'basketball' ? '#EA580C' : '#F8FAFC';
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(20, r * 0.72), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (weaponSkin === 'ai_chip' || weaponSkin === 'law_scroll' || weaponSkin === 'tariff_stamp') {
    const s = Math.min(22, r * 0.8);
    ctx.fillStyle = weaponSkin === 'ai_chip' ? '#22D3EE' : '#FDE047';
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
  } else if (weaponSkin === 'music_note') {
    ctx.fillStyle = '#E879F9';
    ctx.beginPath();
    ctx.arc(-4, 4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeRect(2, -12, 4, 16);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.beginPath();
    ctx.arc(0, 0, Math.min(24, r * 0.8), 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

/** Crisp SVG boss/biome thumbnail for the 20-level Hollow Knight Studio grid */
export function HollowBossThumb({
  palette,
  shape,
  levelNumber,
}: {
  palette: HollowPalette;
  shape: HollowBossShape;
  levelNumber: number;
}) {
  const gradId = `hk-th-${levelNumber}-${shape}`;
  return (
    <svg viewBox="0 0 240 112" className="w-full h-24 block rounded-t-md" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.skyTop} />
          <stop offset="100%" stopColor={palette.skyBottom} />
        </linearGradient>
      </defs>
      <rect width="240" height="112" fill={`url(#${gradId})`} />
      <rect x="18" y="0" width="18" height="112" fill={palette.farLayer} opacity="0.7" />
      <rect x="204" y="0" width="18" height="112" fill={palette.farLayer} opacity="0.7" />
      <path d="M 36 32 Q 120 0 204 32 L 204 0 L 36 0 Z" fill={palette.farLayer} opacity="0.85" />
      <rect x="0" y="92" width="240" height="20" fill={palette.stoneTop} />
      <circle cx="120" cy="54" r="34" fill={palette.glow} opacity="0.16" />
      {shape === 'radiance' ? (
        <g transform="translate(120,54)">
          <ellipse cx="-16" cy="0" rx="14" ry="20" transform="rotate(-18)" fill="#F8FAFC" stroke="#090A10" strokeWidth="2" />
          <ellipse cx="16" cy="0" rx="14" ry="20" transform="rotate(18)" fill="#F8FAFC" stroke="#090A10" strokeWidth="2" />
          <ellipse cx="0" cy="0" rx="10" ry="18" fill="#FFFFFF" stroke="#090A10" strokeWidth="2" />
          <circle cx="-3.5" cy="-4" r="2.2" fill={palette.bossEye} />
          <circle cx="3.5" cy="-4" r="2.2" fill={palette.bossEye} />
        </g>
      ) : shape === 'hornet' || shape === 'hollow_vessel' || shape === 'broken_vessel' ? (
        <g transform="translate(120,62)">
          <polygon points="-16,28 -6,-12 6,-12 16,28" fill={palette.bossPrimary} stroke="#090A10" strokeWidth="2" />
          <ellipse cx="0" cy="-16" rx="11" ry="9" fill="#F8FAFC" stroke="#090A10" strokeWidth="2" />
          <path d="M -8 -22 Q -14 -44 -4 -46 L -1 -24" fill="#F8FAFC" stroke="#090A10" strokeWidth="1.8" />
          <path d="M 8 -22 Q 14 -44 4 -46 L 1 -24" fill="#F8FAFC" stroke="#090A10" strokeWidth="1.8" />
          <ellipse cx="-4" cy="-15" rx="2.3" ry="3.2" fill={shape === 'broken_vessel' ? palette.bossEye : '#090A10'} />
          <ellipse cx="4" cy="-15" rx="2.3" ry="3.2" fill={shape === 'broken_vessel' ? palette.bossEye : '#090A10'} />
        </g>
      ) : shape === 'crystal_guardian' ? (
        <g transform="translate(120,58)">
          <rect x="-14" y="-14" width="28" height="36" rx="7" fill={palette.bossPrimary} stroke="#090A10" strokeWidth="2" />
          <polygon points="-16,-4 -28,-22 -8,-16" fill="#F0ABFC" stroke="#090A10" strokeWidth="1.6" />
          <polygon points="16,-4 28,-22 8,-16" fill="#F0ABFC" stroke="#090A10" strokeWidth="1.6" />
          <polygon points="-6,-14 0,-34 8,-14" fill="#F0ABFC" stroke="#090A10" strokeWidth="1.6" />
          <rect x="-8" y="-10" width="16" height="4" fill="#FEF08A" />
        </g>
      ) : shape === 'soul_master' ? (
        <g transform="translate(120,60)">
          <polygon points="-18,26 -10,-10 10,-10 18,26" fill={palette.bossPrimary} stroke="#090A10" strokeWidth="2" />
          <ellipse cx="0" cy="-14" rx="13" ry="12" fill="#F8FAFC" stroke="#090A10" strokeWidth="2" />
          <circle cx="-4" cy="-13" r="2.3" fill={palette.bossEye} />
          <circle cx="4" cy="-13" r="2.3" fill={palette.bossEye} />
          <circle cx="-26" cy="-6" r="4" fill="#BAE6FD" />
          <circle cx="26" cy="-6" r="4" fill="#BAE6FD" />
        </g>
      ) : shape === 'mantis_lords' ? (
        <g transform="translate(120,60)">
          <polygon points="-11,26 -7,-8 7,-8 11,26" fill={palette.bossPrimary} stroke="#090A10" strokeWidth="2" />
          <polygon points="-7,-8 -18,-34 -2,-16 0,-28 2,-16 18,-34 7,-8" fill="#F1F5F9" stroke="#090A10" strokeWidth="1.8" />
          <line x1="-22" y1="16" x2="22" y2="-16" stroke="#E2E8F0" strokeWidth="2" />
          <line x1="22" y1="16" x2="-22" y2="-16" stroke="#E2E8F0" strokeWidth="2" />
        </g>
      ) : (
        <g transform="translate(120,58)">
          <ellipse cx="0" cy="4" rx="22" ry="24" fill={palette.bossPrimary} stroke="#090A10" strokeWidth="2.2" />
          <polygon points="-18,-8 -11,-28 0,-18 11,-28 18,-8" fill={palette.bossSecondary} stroke="#090A10" strokeWidth="2" />
          <ellipse cx="-7" cy="-2" rx="3.4" ry="2.6" fill={palette.bossEye} />
          <ellipse cx="7" cy="-2" rx="3.4" ry="2.6" fill={palette.bossEye} />
        </g>
      )}
    </svg>
  );
}

/** Crisp Character Portrait Icon for Hollow 20 (shows the selected/event character's likeness or Knight Shell SVG) */
export function HollowCharacterIcon({
  heroStyle,
  skinId = 'vessel_pale',
  size = 42,
}: {
  heroStyle?: CupheadHeroStyle | null;
  skinId?: HollowKnightSkin;
  size?: number;
}) {
  if (heroStyle && !CLASSIC_CUP_HEROES.has(heroStyle)) {
    return <CupheadHeroAvatar heroStyle={heroStyle} size={size} />;
  }
  const sk = HOLLOW_SKINS.find((s) => s.id === skinId) ?? HOLLOW_SKINS[0];
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0" aria-hidden="true">
      <rect width="64" height="64" rx="12" fill={sk.cloak} opacity="0.28" />
      <path d="M 18 40 L 46 40 L 50 60 L 14 60 Z" fill={sk.cloak} stroke="#090A10" strokeWidth="2.2" />
      <path d="M 20 26 Q 14 8 25 6 Q 27 18 28 24 Z" fill={sk.mask} stroke="#090A10" strokeWidth="2" />
      <path d="M 44 26 Q 50 8 39 6 Q 37 18 36 24 Z" fill={sk.mask} stroke="#090A10" strokeWidth="2" />
      <ellipse cx="32" cy="31" rx="14" ry="12" fill={sk.mask} stroke="#090A10" strokeWidth="2.3" />
      <ellipse cx="27" cy="32" rx="3.4" ry="4.5" fill={sk.eye} />
      <ellipse cx="37" cy="32" rx="3.4" ry="4.5" fill={sk.eye} />
    </svg>
  );
}
