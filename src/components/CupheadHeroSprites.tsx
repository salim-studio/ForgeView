import React from 'react';
import { CupheadHeroStyle } from '../types/cuphead';

export const CLASSIC_CUP_HEROES: ReadonlySet<CupheadHeroStyle> = new Set([
  'cup_red',
  'mug_blue',
  'chalice_gold',
  'ink_knight',
  'cyber_cup',
  'shadow_cup',
]);

interface CharacterVisualSpec {
  skin: string;
  torso: string;
  torsoAccent: string;
  pants: string;
  shoe: string;
  hair: string;
  tie?: string;
  cape?: string;
  chestNum?: string;
  chestColor?: string;
  glove?: string;
  muzzleColor?: string;
  mustache?: string;
  beard?: boolean;
  glasses?: boolean;
}

const HERO_SPECS: Partial<Record<CupheadHeroStyle, CharacterVisualSpec>> = {
  donald_trump: {
    skin: '#F5C49B',
    torso: '#1E3A8A',
    torsoAccent: '#FFFFFF',
    pants: '#172554',
    shoe: '#111827',
    hair: '#FACC15',
    tie: '#DC2626',
  },
  barack_obama: {
    skin: '#9C6B43',
    torso: '#1E293B',
    torsoAccent: '#FFFFFF',
    pants: '#0F172A',
    shoe: '#111827',
    hair: '#1C1917',
    tie: '#0EA5E9',
  },
  emmanuel_macron: {
    skin: '#F3C8A8',
    torso: '#1E3A8A',
    torsoAccent: '#FFFFFF',
    pants: '#1E293B',
    shoe: '#111827',
    hair: '#5C3A21',
    tie: '#2563EB',
  },
  michael_jackson: {
    skin: '#D4A373',
    torso: '#DC2626',
    torsoAccent: '#111827',
    pants: '#111827',
    shoe: '#111827',
    hair: '#09090B',
    glove: '#FFFFFF',
    muzzleColor: '#FEF08A',
  },
  elvis_presley: {
    skin: '#F3C8A8',
    torso: '#FFFDF7',
    torsoAccent: '#FACC15',
    pants: '#FFFDF7',
    shoe: '#FFFFFF',
    hair: '#09090B',
    cape: '#DC2626',
    muzzleColor: '#FACC15',
  },
  madonna: {
    skin: '#FCE0CB',
    torso: '#DB2777',
    torsoAccent: '#111827',
    pants: '#18181B',
    shoe: '#BE185D',
    hair: '#FDE047',
    muzzleColor: '#F472B6',
  },
  cheb_khaled: {
    skin: '#C68B59',
    torso: '#047857',
    torsoAccent: '#FFFDF7',
    pants: '#1E293B',
    shoe: '#111827',
    hair: '#1C1917',
    mustache: '#1C1917',
    beard: true,
    muzzleColor: '#34D399',
  },
  cheb_mami: {
    skin: '#C9976B',
    torso: '#1E293B',
    torsoAccent: '#F59E0B',
    pants: '#0F172A',
    shoe: '#111827',
    hair: '#1C1917',
    mustache: '#1C1917',
    muzzleColor: '#FBBF24',
  },
  cheb_hasni: {
    skin: '#D4A373',
    torso: '#78350F',
    torsoAccent: '#FFFDF7',
    pants: '#1C1917',
    shoe: '#451A03',
    hair: '#18181B',
    mustache: '#18181B',
    muzzleColor: '#FEF08A',
  },
  cristiano_ronaldo: {
    skin: '#E0AC82',
    torso: '#DC2626',
    torsoAccent: '#FACC15',
    pants: '#15803D',
    shoe: '#FFFFFF',
    hair: '#1C1917',
    chestNum: '7',
    chestColor: '#FEF08A',
    muzzleColor: '#FACC15',
  },
  lionel_messi: {
    skin: '#F3C8A8',
    torso: '#38BDF8',
    torsoAccent: '#FFFFFF',
    pants: '#1E293B',
    shoe: '#0284C7',
    hair: '#3F2718',
    beard: true,
    chestNum: '10',
    chestColor: '#0F172A',
    muzzleColor: '#38BDF8',
  },
  michael_jordan: {
    skin: '#7C4A26',
    torso: '#B91C1C',
    torsoAccent: '#111827',
    pants: '#B91C1C',
    shoe: '#DC2626',
    hair: '#1C1917',
    chestNum: '23',
    chestColor: '#FFFFFF',
    muzzleColor: '#F97316',
  },
  albert_einstein: {
    skin: '#F3C8A8',
    torso: '#78716C',
    torsoAccent: '#FFFDF7',
    pants: '#44403C',
    shoe: '#292524',
    hair: '#F1F5F9',
    mustache: '#E2E8F0',
    muzzleColor: '#38BDF8',
  },
  nikola_tesla: {
    skin: '#F1D4BE',
    torso: '#1E293B',
    torsoAccent: '#E2E8F0',
    pants: '#0F172A',
    shoe: '#111827',
    hair: '#1C1917',
    mustache: '#1C1917',
    tie: '#06B6D4',
    muzzleColor: '#22D3EE',
  },
  marie_curie: {
    skin: '#F8DFCC',
    torso: '#0F766E',
    torsoAccent: '#FFFDF7',
    pants: '#134E4A',
    shoe: '#111827',
    hair: '#451A03',
    muzzleColor: '#34D399',
  },
  batman: {
    skin: '#F3C8A8',
    torso: '#27272A',
    torsoAccent: '#FACC15',
    pants: '#18181B',
    shoe: '#09090B',
    hair: '#09090B',
    cape: '#09090B',
    muzzleColor: '#FACC15',
  },
  superman: {
    skin: '#F3C8A8',
    torso: '#2563EB',
    torsoAccent: '#FACC15',
    pants: '#DC2626',
    shoe: '#DC2626',
    hair: '#09090B',
    cape: '#DC2626',
    muzzleColor: '#38BDF8',
  },
  mr_bean: {
    skin: '#F3C8A8',
    torso: '#78350F',
    torsoAccent: '#FFFDF7',
    pants: '#44403C',
    shoe: '#111827',
    hair: '#1C1917',
    tie: '#DC2626',
    muzzleColor: '#FACC15',
  },
};

export function drawIconicCharacterHero(
  ctx: CanvasRenderingContext2D,
  heroStyle: CupheadHeroStyle,
  time: number,
  isMoving: boolean,
  isDucking: boolean,
  aimUp: boolean
) {
  const s = HERO_SPECS[heroStyle];
  if (!s) return;

  const bob = isMoving ? Math.abs(Math.sin(time * 16)) * 4 : Math.sin(time * 6) * 1.8;
  const legSwing = isMoving ? Math.sin(time * 18) * 9 : 0;

  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#14110F';
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Flowing cape (Batman, Superman, Elvis)
  if (s.cape) {
    const wave = Math.sin(time * 10) * 5;
    ctx.fillStyle = s.cape;
    ctx.beginPath();
    ctx.moveTo(-6, -30 + bob * 0.4);
    ctx.quadraticCurveTo(-28, -18 + wave, -32, -2 + bob * 0.3);
    ctx.lineTo(-10, -4 + bob * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Rubber-hose legs
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-6, -11);
  ctx.quadraticCurveTo(-8, -4, -8 + legSwing, 0);
  ctx.moveTo(6, -11);
  ctx.quadraticCurveTo(8, -4, 8 - legSwing, 0);
  ctx.stroke();

  // Shoes
  ctx.fillStyle = s.shoe;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(-9 + legSwing, -1, 7.2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(9 - legSwing, -1, 7.2, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Pants / Lower outfit
  ctx.fillStyle = s.pants;
  ctx.beginPath();
  ctx.roundRect(-11, -22 + bob * 0.3, 22, 12, 4);
  ctx.fill();
  ctx.stroke();

  // Batman utility belt
  if (heroStyle === 'batman') {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-11, -23 + bob * 0.3, 22, 4.5);
    ctx.strokeRect(-11, -23 + bob * 0.3, 22, 4.5);
  }

  // Torso jacket / jersey
  ctx.fillStyle = s.torso;
  ctx.beginPath();
  ctx.roundRect(-11, -34 + bob * 0.4, 22, 14, 4);
  ctx.fill();
  ctx.stroke();

  // Torso signature emblems & details
  if (heroStyle === 'lionel_messi') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5, -33 + bob * 0.4, 4, 12);
    ctx.fillRect(3, -33 + bob * 0.4, 4, 12);
  } else if (heroStyle === 'michael_jackson') {
    // Diagonal white/black thriller band + gold stripe
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -33 + bob * 0.4);
    ctx.lineTo(6, -21 + bob * 0.4);
    ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-2, -33 + bob * 0.4);
    ctx.lineTo(-2, -21 + bob * 0.4);
    ctx.stroke();
  } else if (heroStyle === 'cheb_khaled' || heroStyle === 'cheb_hasni') {
    // Open shirt V-front over bright tee
    ctx.fillStyle = s.torsoAccent;
    ctx.beginPath();
    ctx.moveTo(-4, -34 + bob * 0.4);
    ctx.lineTo(4, -34 + bob * 0.4);
    ctx.lineTo(0, -22 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
  } else if (heroStyle === 'superman') {
    // Iconic S diamond
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -32 + bob * 0.4);
    ctx.lineTo(7, -27 + bob * 0.4);
    ctx.lineTo(0, -21 + bob * 0.4);
    ctx.lineTo(-7, -27 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (heroStyle === 'batman') {
    // Bat chest emblem
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(0, -27 + bob * 0.4, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#09090B';
    ctx.beginPath();
    ctx.ellipse(0, -27 + bob * 0.4, 5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (s.tie) {
    // Crisp shirt collar V + tie
    ctx.fillStyle = s.torsoAccent;
    ctx.beginPath();
    ctx.moveTo(-4, -34 + bob * 0.4);
    ctx.lineTo(4, -34 + bob * 0.4);
    ctx.lineTo(0, -23 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = s.tie;
    ctx.beginPath();
    ctx.moveTo(-2, -33 + bob * 0.4);
    ctx.lineTo(2, -33 + bob * 0.4);
    ctx.lineTo(3, -23 + bob * 0.4);
    ctx.lineTo(0, -20 + bob * 0.4);
    ctx.lineTo(-3, -23 + bob * 0.4);
    ctx.closePath();
    ctx.fill();
    if (heroStyle === 'emmanuel_macron') {
      // Subtle tricolor lapel dot
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(5, -31 + bob * 0.4, 2, 2.5);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(7, -31 + bob * 0.4, 2, 2.5);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(9, -31 + bob * 0.4, 2, 2.5);
    }
  } else if (s.chestNum) {
    ctx.fillStyle = s.chestColor ?? '#FFFFFF';
    ctx.font = 'bold 10px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.chestNum, 1, -27 + bob * 0.4);
  }

  // Head group
  ctx.save();
  ctx.translate(0, -45 + bob);
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.4;

  // Back hair for Einstein / Madonna / Marie Curie / Cheb Khaled
  if (heroStyle === 'albert_einstein') {
    ctx.fillStyle = '#F1F5F9';
    for (const [hx, hy, hr] of [[-12, -4, 7], [-14, 2, 6], [11, -5, 6], [-4, -12, 8], [5, -11, 7]] as const) {
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (heroStyle === 'madonna') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(-10, -2, 8, 0, Math.PI * 2);
    ctx.arc(9, -4, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (heroStyle === 'marie_curie') {
    ctx.fillStyle = '#451A03';
    ctx.beginPath();
    ctx.arc(-11, -5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Head / Face
  ctx.fillStyle = s.skin;
  ctx.beginPath();
  ctx.ellipse(1, -1, 13, 13.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Batman cowl
  if (heroStyle === 'batman') {
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.moveTo(-12, -1);
    ctx.arc(1, -1, 13.2, Math.PI, 0);
    ctx.lineTo(14, -1);
    ctx.lineTo(14, -14);
    ctx.lineTo(9, -24);
    ctx.lineTo(4, -13);
    ctx.lineTo(-4, -13);
    ctx.lineTo(-9, -24);
    ctx.lineTo(-12, -10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Glowing white bat eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -4); ctx.lineTo(6, -2); ctx.lineTo(5, -6); ctx.closePath();
    ctx.moveTo(8, -4); ctx.lineTo(13, -3); ctx.lineTo(12, -6.5); ctx.closePath();
    ctx.fill();
  } else {
    // Hair tops per character
    ctx.fillStyle = s.hair;
    if (heroStyle === 'donald_trump') {
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.quadraticCurveTo(-8, -20, 10, -17);
      ctx.quadraticCurveTo(20, -14, 15, -7);
      ctx.quadraticCurveTo(2, -12, -12, -6);
      ctx.fill();
      ctx.stroke();
    } else if (heroStyle === 'elvis_presley' || heroStyle === 'cristiano_ronaldo') {
      ctx.beginPath();
      ctx.moveTo(-12, -6);
      ctx.quadraticCurveTo(-8, -22, 10, -18);
      ctx.quadraticCurveTo(18, -14, 12, -7);
      ctx.quadraticCurveTo(2, -11, -12, -6);
      ctx.fill();
      ctx.stroke();
    } else if (heroStyle === 'michael_jackson') {
      // Hair + tilted black fedora
      ctx.beginPath();
      ctx.ellipse(-6, -1, 6, 10, -0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090B';
      ctx.beginPath();
      ctx.ellipse(0, -12, 18, 4.2, -0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-9, -22, 18, 10, 3);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-9, -15, 18, 2.5);
    } else if (heroStyle === 'superman') {
      ctx.beginPath();
      ctx.arc(0, -5, 13, Math.PI * 0.95, Math.PI * 0.08);
      ctx.fill();
      ctx.stroke();
      // Iconic forehead S-curl
      ctx.strokeStyle = '#09090B';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(8, -7, 3, Math.PI * 1.1, Math.PI * 2.4);
      ctx.stroke();
    } else if (heroStyle === 'madonna') {
      ctx.fillStyle = '#DB2777';
      ctx.beginPath();
      ctx.ellipse(-2, -14, 7, 4, -0.2, 0, Math.PI * 2);
      ctx.ellipse(8, -14, 7, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (heroStyle === 'albert_einstein') {
      // Keep bushy outer hair puffs already drawn
    } else if (heroStyle === 'cheb_khaled' || heroStyle === 'cheb_hasni') {
      ctx.beginPath();
      ctx.moveTo(-13, -3);
      ctx.quadraticCurveTo(-11, -18, 2, -17);
      ctx.quadraticCurveTo(15, -17, 13, -5);
      ctx.quadraticCurveTo(4, -10, -13, -3);
      ctx.fill();
      ctx.stroke();
    } else {
      // Neat cropped hair
      ctx.beginPath();
      ctx.arc(0, -5, 12.8, Math.PI * 1.02, Math.PI * 0.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Classic expressive cartoon eyes
    ctx.fillStyle = '#FFFDF5';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(2, -2, 4.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(9.5, -2, 3.8, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#14110F';
    ctx.beginPath();
    ctx.arc(3.5, -2, 2, 0, Math.PI * 2);
    ctx.arc(10.8, -2, 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Expressive thick eyebrows for Mr. Bean
    if (heroStyle === 'mr_bean') {
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-2, -9); ctx.lineTo(5, -7);
      ctx.moveTo(6, -7); ctx.lineTo(13, -9.5);
      ctx.stroke();
    }

    // Mustache / Beard
    if (s.mustache) {
      ctx.fillStyle = s.mustache;
      ctx.beginPath();
      ctx.ellipse(6.5, 4.5, heroStyle === 'albert_einstein' ? 8.5 : 5.5, heroStyle === 'albert_einstein' ? 3.2 : 2.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (s.beard) {
      ctx.fillStyle = s.hair;
      ctx.beginPath();
      ctx.arc(4, 5, 8.2, 0.15, Math.PI * 0.85);
      ctx.fill();
    } else {
      // Friendly smile
      ctx.strokeStyle = '#14110F';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(6.5, 4.5, 4.5, 0.15, Math.PI * 0.82);
      ctx.stroke();
    }
  }

  // Tiny Teddy bear beside Mr. Bean!
  if (heroStyle === 'mr_bean') {
    ctx.fillStyle = '#92400E';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-18, 22, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-22, 17, 2.2, 0, Math.PI * 2);
    ctx.arc(-14, 17, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Marie Curie glowing emerald flask hint
  if (heroStyle === 'marie_curie') {
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = '#14110F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-16, 20, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Pointing hand / weapon muzzle flare (matches aiming direction)
  ctx.save();
  ctx.translate(10, 17);
  if (aimUp) ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = s.glove ?? '#FFFDF7';
  ctx.strokeStyle = '#14110F';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(0, -4, 13, 7, 3);
  ctx.fill();
  ctx.stroke();
  const flarePulse = 0.75 + Math.abs(Math.sin(time * 28)) * 0.55;
  ctx.fillStyle = s.muzzleColor ?? '#FACC15';
  ctx.globalAlpha = 0.36;
  ctx.beginPath();
  ctx.arc(16, -0.5, 6.5 * flarePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(15, -0.5, 3.2 * flarePulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.restore();
  void isDucking;
}

/** Crisp SVG portrait avatar for every playable hero (Classic + Politicians + Music/Raï + Sports + Science + Cartoon) */
export function CupheadHeroAvatar({
  heroStyle,
  size = 44,
}: {
  heroStyle: CupheadHeroStyle;
  size?: number;
}) {
  if (CLASSIC_CUP_HEROES.has(heroStyle)) {
    const color =
      heroStyle === 'mug_blue'
        ? '#2563EB'
        : heroStyle === 'chalice_gold'
          ? '#D97706'
          : heroStyle === 'ink_knight'
            ? '#475569'
            : heroStyle === 'cyber_cup'
              ? '#06B6D4'
              : heroStyle === 'shadow_cup'
                ? '#7C3AED'
                : '#DC2626';
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0">
        <rect width="64" height="64" rx="12" fill={color} opacity="0.16" />
        <rect x="20" y="42" width="24" height="14" rx="4" fill={color} stroke="#14110F" strokeWidth="2.4" />
        <path d="M 18 22 L 46 22 Q 47 44 32 45 Q 17 44 18 22 Z" fill="#FFFDF7" stroke="#14110F" strokeWidth="2.5" />
        <rect x="22" y="10" width="6" height="13" fill="#FFFFFF" stroke="#14110F" strokeWidth="2" transform="rotate(-14 25 16)" />
        <rect x="22" y="14" width="6" height="3.5" fill={color} transform="rotate(-14 25 16)" />
        <circle cx="29" cy="31" r="3.4" fill="#14110F" />
        <circle cx="38" cy="31" r="3.2" fill="#14110F" />
        <circle cx="36" cy="37" r="3.5" fill={color} stroke="#14110F" strokeWidth="1.5" />
      </svg>
    );
  }

  const s = HERO_SPECS[heroStyle] ?? HERO_SPECS.donald_trump!;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className="shrink-0">
      <rect width="64" height="64" rx="12" fill={s.torso} opacity="0.18" />
      {s.cape && <polygon points="16,38 48,38 56,62 8,62" fill={s.cape} stroke="#14110F" strokeWidth="2" />}
      {/* Shoulders */}
      <rect x="14" y="42" width="36" height="18" rx="8" fill={s.torso} stroke="#14110F" strokeWidth="2.4" />
      {s.tie && <polygon points="29,42 35,42 32,57" fill={s.tie} />}
      {s.chestNum && (
        <text x="32" y="55" textAnchor="middle" fontSize="11" fontWeight="900" fill={s.chestColor ?? '#FFFFFF'} fontFamily="monospace">
          {s.chestNum}
        </text>
      )}
      {heroStyle === 'superman' && (
        <polygon points="32,44 41,50 32,57 23,50" fill="#DC2626" stroke="#FACC15" strokeWidth="1.8" />
      )}
      {heroStyle === 'batman' && (
        <ellipse cx="32" cy="51" rx="9" ry="5" fill="#FACC15" stroke="#14110F" strokeWidth="1.4" />
      )}
      {/* Back hair */}
      {heroStyle === 'albert_einstein' && (
        <>
          <circle cx="17" cy="24" r="9" fill="#F1F5F9" stroke="#14110F" strokeWidth="1.8" />
          <circle cx="47" cy="24" r="9" fill="#F1F5F9" stroke="#14110F" strokeWidth="1.8" />
          <circle cx="32" cy="14" r="10" fill="#F1F5F9" stroke="#14110F" strokeWidth="1.8" />
        </>
      )}
      {heroStyle === 'madonna' && (
        <>
          <circle cx="18" cy="26" r="9" fill="#FDE047" stroke="#14110F" strokeWidth="1.8" />
          <circle cx="46" cy="26" r="9" fill="#FDE047" stroke="#14110F" strokeWidth="1.8" />
        </>
      )}
      {/* Head */}
      <circle cx="32" cy="28" r="14.5" fill={s.skin} stroke="#14110F" strokeWidth="2.5" />
      {heroStyle === 'batman' ? (
        <>
          <path d="M 18 28 A 14 14 0 0 1 46 28 L 46 10 L 39 20 L 25 20 L 18 10 Z" fill="#18181B" stroke="#14110F" strokeWidth="2" />
          <polygon points="23,26 29,29 24,30" fill="#FFFFFF" />
          <polygon points="41,26 35,29 40,30" fill="#FFFFFF" />
        </>
      ) : (
        <>
          {heroStyle === 'michael_jackson' ? (
            <>
              <ellipse cx="32" cy="15" rx="20" ry="4.5" fill="#09090B" stroke="#14110F" strokeWidth="1.8" />
              <rect x="21" y="5" width="22" height="10" rx="3" fill="#09090B" stroke="#14110F" strokeWidth="1.8" />
              <rect x="21" y="12" width="22" height="2.6" fill="#FFFFFF" />
            </>
          ) : heroStyle === 'donald_trump' || heroStyle === 'elvis_presley' || heroStyle === 'cristiano_ronaldo' ? (
            <path d="M 18 23 Q 20 7 42 12 Q 50 15 45 23 Q 33 17 18 23 Z" fill={s.hair} stroke="#14110F" strokeWidth="2" />
          ) : heroStyle === 'madonna' ? (
            <>
              <ellipse cx="26" cy="12" rx="7" ry="4" fill="#DB2777" stroke="#14110F" strokeWidth="1.6" />
              <ellipse cx="38" cy="12" rx="7" ry="4" fill="#DB2777" stroke="#14110F" strokeWidth="1.6" />
            </>
          ) : heroStyle !== 'albert_einstein' ? (
            <path d="M 18 24 A 14 14 0 0 1 46 24 Q 32 17 18 24 Z" fill={s.hair} stroke="#14110F" strokeWidth="2" />
          ) : null}
          {heroStyle === 'superman' && (
            <path d="M 32 18 Q 36 22 33 25" fill="none" stroke="#09090B" strokeWidth="2.2" strokeLinecap="round" />
          )}
          <circle cx="27" cy="28" r="2.4" fill="#14110F" />
          <circle cx="37" cy="28" r="2.4" fill="#14110F" />
          {heroStyle === 'mr_bean' && (
            <path d="M 22 23 L 30 25 M 34 25 L 42 23" stroke="#14110F" strokeWidth="2.5" strokeLinecap="round" />
          )}
          {s.mustache && (
            <ellipse cx="32" cy="34.5" rx={heroStyle === 'albert_einstein' ? 9 : 6} ry={heroStyle === 'albert_einstein' ? 3.2 : 2.2} fill={s.mustache} stroke="#14110F" strokeWidth="1.2" />
          )}
          {s.beard ? (
            <path d="M 22 33 A 10 9 0 0 0 42 33 Z" fill={s.hair} opacity="0.88" />
          ) : (
            <path d="M 27 35 Q 32 39 37 35" fill="none" stroke="#14110F" strokeWidth="2" strokeLinecap="round" />
          )}
        </>
      )}
    </svg>
  );
}
