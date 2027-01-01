import { useState } from 'react';
import { FighterDefinition } from '../types/streetFighter';
import { CupheadHeroAvatar } from './CupheadHeroSprites';
import { getAvatarStyleCSS, SfArtStyleId } from '../data/sfArtStyles';
import { StyledFighterAvatar } from './StyledFighterAvatar';

interface FighterAvatarProps {
  fighter: FighterDefinition;
  size?: number;
  facing?: 'right' | 'left';
  variant?: 'avatar' | 'fullbody';
  artStyle?: SfArtStyleId;
}

export function FighterAvatar({
  fighter,
  size = 48,
  facing = 'right',
  variant = 'avatar',
  artStyle = 'street_fighter',
}: FighterAvatarProps) {
  if (artStyle !== 'street_fighter') {
    return (
      <StyledFighterAvatar
        fighter={fighter}
        styleId={artStyle}
        size={size}
        facing={facing}
      />
    );
  }
  const styleFx = getAvatarStyleCSS(artStyle);
  const {
    id,
    franchise,
    primaryColor,
    secondaryColor,
    accentColor,
    skinTone,
    hairColor,
    glowColor,
    headgear,
    fusedFrom,
    portraitUrl,
    stripCrop,
  } = fighter;

  const [imgFailed, setImgFailed] = useState(false);

  const isFusion = franchise === 'fusion' || Boolean(fusedFrom);
  const bgTop =
    franchise === 'mk' ? '#1E1014' : isFusion ? '#1E102F' : franchise === 'custom' ? '#0F1F2E' : '#0F172A';
  const ringStroke = isFusion ? '#C084FC' : franchise === 'mk' ? '#F97316' : '#38BDF8';
  const isEyeGlow =
    id === 'raiden' ||
    id === 'akuma' ||
    id === 'scorpion' ||
    id === 'sub_zero' ||
    id === 'noob_saibot' ||
    id === 'ermac' ||
    id === 'juri' ||
    isFusion;

  const isSplashPng = Boolean(
    portraitUrl && (portraitUrl.startsWith('/assets/aistudio/') || portraitUrl.startsWith('data:image/'))
  );
  const flipDir =
    (facing === 'left' ? -1 : 1) * (fighter.naturalFacing === 'left' ? -1 : 1);

  if (portraitUrl && !imgFailed) {
    return (
      <div
        className="shrink-0 rounded-xl overflow-hidden shadow-md border relative transition-all"
        style={{
          width: size,
          height: size,
          borderColor: styleFx.outlineColor || ringStroke,
          borderRadius: styleFx.borderRadius,
          background: isSplashPng
            ? `radial-gradient(circle at 50% 35%, #1E293B 15%, #0F172A 72%, ${glowColor}44 100%)`
            : bgTop,
        }}
      >
        <img
          src={portraitUrl}
          alt={fighter.name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`w-full h-full ${variant === 'fullbody' ? 'object-contain p-0.5' : 'object-cover object-top'}`}
          style={{
            transform: flipDir === -1 ? 'scaleX(-1)' : undefined,
            filter: styleFx.filter,
          }}
        />
        {styleFx.overlayBg && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: styleFx.overlayBg }}
          />
        )}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: `inset 0 0 12px ${glowColor}55`,
          }}
        />
      </div>
    );
  }

  if (fighter.cupheadHeroStyle) {
    return (
      <div
        className="shrink-0 rounded-xl overflow-hidden shadow-md border relative flex items-center justify-center transition-all"
        style={{
          width: size,
          height: size,
          borderColor: styleFx.outlineColor || glowColor || ringStroke,
          borderRadius: styleFx.borderRadius,
          background: `radial-gradient(circle at 50% 35%, ${primaryColor}55 0%, ${bgTop} 78%)`,
          transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          filter: styleFx.filter,
        }}
      >
        <CupheadHeroAvatar heroStyle={fighter.cupheadHeroStyle} size={Math.max(24, size - 4)} />
        {styleFx.overlayBg && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: styleFx.overlayBg }}
          />
        )}
      </div>
    );
  }

  if (stripCrop && !imgFailed) {
    const { src, col, totalCols } = stripCrop;
    return (
      <div
        className="shrink-0 rounded-xl overflow-hidden shadow-md border relative"
        style={{
          width: size,
          height: size,
          borderColor: ringStroke,
          backgroundColor: bgTop,
        }}
      >
        <div
          className="w-full h-full relative overflow-hidden"
          style={{
            transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          }}
        >
          <img
            src={src}
            alt={fighter.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute max-w-none select-none pointer-events-none"
            style={{
              width: `${totalCols * 106}%`,
              height: 'auto',
              top: '-4%',
              left: `calc(-${col * 100}% - ${totalCols * 1.8}%)`,
            }}
          />
        </div>
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: `inset 0 0 12px ${glowColor}55`,
          }}
        />
      </div>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 rounded-xl overflow-hidden shadow-sm border"
      style={{
        borderColor: styleFx.outlineColor || ringStroke,
        borderRadius: styleFx.borderRadius,
        backgroundColor: bgTop,
        transform: facing === 'left' ? 'scaleX(-1)' : undefined,
        filter: styleFx.filter,
      }}
      aria-label={fighter.name}
    >
      <defs>
        <linearGradient id={`bg_${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={primaryColor} stopOpacity="0.45" />
          <stop offset="100%" stopColor={secondaryColor} stopOpacity="0.32" />
        </linearGradient>
        <radialGradient id={`aura_${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.38" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="64" height="64" fill={bgTop} />
      <rect width="64" height="64" fill={`url(#bg_${id})`} />
      <circle cx="32" cy="34" r="28" fill={`url(#aura_${id})`} />
      <circle cx="32" cy="34" r="24" fill="none" stroke={glowColor} strokeOpacity="0.42" strokeWidth="1.8" />

      {/* Shoulders / Gi / Armor */}
      <path d="M9 64 C11 47, 21 43, 32 43 C43 43, 53 47, 55 64 Z" fill={primaryColor} stroke="#090D16" strokeWidth="2" />
      <path d="M9 64 C11 47, 21 43, 27 43 L27 64 Z" fill="#090D16" opacity="0.16" />
      <path d="M22 45 L32 58 L42 45" fill="none" stroke={secondaryColor} strokeWidth="3.5" strokeLinecap="round" />
      {fighter.bodyStyle === 'warlord' && (
        <>
          <path d="M11 48 L22 43 L20 53 Z" fill={secondaryColor} stroke="#090D16" strokeWidth="1.5" />
          <path d="M53 48 L42 43 L44 53 Z" fill={secondaryColor} stroke="#090D16" strokeWidth="1.5" />
        </>
      )}
      {id === 'akuma' && (
        <g fill="#7F1D1D" stroke="#090D16" strokeWidth="1">
          <circle cx="24" cy="48" r="2.6" />
          <circle cx="28" cy="51" r="2.6" />
          <circle cx="32" cy="52" r="2.6" />
          <circle cx="36" cy="51" r="2.6" />
          <circle cx="40" cy="48" r="2.6" />
        </g>
      )}

      {/* Neck */}
      <rect x="27" y="38" width="10" height="8" rx="3" fill={skinTone} />

      {/* Ninja Hood Back */}
      {(headgear === 'ninja_mask' || headgear === 'veil') && (
        <path
          d="M17 34 C16 18, 22 13, 32 13 C42 13, 48 18, 47 34 Z"
          fill={secondaryColor}
          stroke="#090D16"
          strokeWidth="1.8"
        />
      )}

      {/* Head Base with cel shading */}
      <ellipse cx="32" cy="29" rx="12" ry="13.5" fill={skinTone} stroke="#090D16" strokeWidth="1.8" />
      <path d="M20 29 C20 21, 25 16, 30 15.5 C24 22, 24 36, 30 42 C24 41.5, 20 36, 20 29 Z" fill="#090D16" opacity="0.16" />

      {/* Kabuki / Beast details */}
      {id === 'e_honda' && (
        <>
          <path d="M22 25 Q26 22 29 25" stroke="#DC2626" strokeWidth="2.4" fill="none" />
          <path d="M35 25 Q38 22 42 25" stroke="#DC2626" strokeWidth="2.4" fill="none" />
        </>
      )}
      {(id === 'zangief' || id === 'jp' || id === 'arjun') && (
        <path d="M21 31 Q32 45 43 31 L41 39 Q32 44 23 39 Z" fill={hairColor} />
      )}
      {id === 'dhalsim' && (
        <>
          <path d="M23 21 L28 21 M36 21 L41 21" stroke="#DC2626" strokeWidth="2.5" />
          <circle cx="32" cy="21" r="1.8" fill="#FACC15" />
        </>
      )}
      {id === 'baraka' && (
        <path d="M23 34 L25 38 L27.5 34 L30 38 L32.5 34 L35 38 L37.5 34 L40 38 L42 34" fill="#F8FAFC" stroke="#090D16" strokeWidth="0.9" />
      )}

      {/* Eyes / Shades / Cyber Eye / Visor / Blindfold */}
      {headgear === 'shades' ? (
        <g>
          <rect x="21" y="23.5" width="9.5" height="5.5" rx="1.5" fill="#090D16" stroke="#94A3B8" strokeWidth="1" />
          <rect x="33.5" y="23.5" width="9.5" height="5.5" rx="1.5" fill="#090D16" stroke="#94A3B8" strokeWidth="1" />
          <line x1="30.5" y1="25.5" x2="33.5" y2="25.5" stroke="#94A3B8" strokeWidth="1.4" />
        </g>
      ) : headgear === 'visor' ? (
        <g>
          <rect x="21" y="23" width="22" height="6" rx="2" fill={glowColor} stroke="#090D16" strokeWidth="1.3" />
          <line x1="23" y1="25" x2="34" y2="25" stroke="#FFFFFF" strokeWidth="1.3" opacity="0.75" />
        </g>
      ) : headgear === 'blindfold' ? (
        <g>
          <rect x="19.5" y="23.5" width="25" height="6.2" rx="1.5" fill={secondaryColor} stroke="#090D16" strokeWidth="1.3" />
        </g>
      ) : headgear === 'cyber_eye' ? (
        <g>
          <ellipse cx="26.5" cy="26.5" rx="2.6" ry="1.8" fill="#FFFFFF" />
          <circle cx="27.2" cy="26.5" r="1.1" fill="#090D16" />
          <circle cx="38" cy="26.5" r="6.2" fill="#94A3B8" stroke="#090D16" strokeWidth="1.4" />
          <circle cx="38" cy="26.5" r="2.7" fill="#EF4444" />
          <path d="M23 23.5 L29.5 25" stroke="#090D16" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <ellipse
            cx="26.5"
            cy="26.5"
            rx="2.6"
            ry="1.8"
            fill={isEyeGlow ? glowColor : '#FFFFFF'}
          />
          {!isEyeGlow && <circle cx="27.2" cy="26.5" r="1.1" fill="#090D16" />}
          {headgear === 'eyepatch' ? (
            <>
              <line x1="23" y1="19" x2="43" y2="28" stroke="#090D16" strokeWidth="2.2" />
              <ellipse cx="37.5" cy="26.5" rx="3.4" ry="2.6" fill="#090D16" />
            </>
          ) : (
            <>
              <ellipse
                cx="37.5"
                cy="26.5"
                rx="2.6"
                ry="1.8"
                fill={isEyeGlow ? glowColor : '#FFFFFF'}
              />
              {!isEyeGlow && <circle cx="38" cy="26.5" r="1.1" fill="#090D16" />}
            </>
          )}
          <path d="M23 23.5 L29.5 25" stroke="#090D16" strokeWidth="2" strokeLinecap="round" />
          <path d="M41 23.5 L34.5 25" stroke="#090D16" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* Mask / Veil / Matador Mask / Mouth */}
      {headgear === 'ninja_mask' || headgear === 'veil' ? (
        <path
          d="M20.5 30 L32 34 L43.5 30 L42 40 Q32 44 22 40 Z"
          fill={primaryColor}
          stroke="#090D16"
          strokeWidth="1.6"
        />
      ) : headgear === 'matador_mask' ? (
        <path
          d="M21 20 C24 15, 40 15, 43 20 L42 39 L32 43 L22 39 Z"
          fill="#F8FAFC"
          stroke="#7C3AED"
          strokeWidth="1.5"
        />
      ) : id !== 'baraka' ? (
        <path d="M28 35.5 Q32 34 36 35.5" stroke="#7C2D12" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      ) : null}

      {/* Hair & Headgear Variants */}
      {headgear === 'flattop' && (
        <path d="M20 22 L17 9 L47 9 L44 22 L38 19 L26 19 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.6" />
      )}
      {headgear === 'mohawk' && (
        <path d="M28 20 L30 7 L34 7 L36 20 Z" fill={hairColor} stroke="#090D16" strokeWidth="1.4" />
      )}
      {headgear === 'demon_mane' && (
        <path
          d="M17 25 L14 14 L23 17 L27 7 L32 14 L37 7 L41 17 L50 14 L47 25 Z"
          fill={hairColor}
          stroke="#090D16"
          strokeWidth="1.4"
        />
      )}
      {headgear === 'ox_buns' && (
        <>
          <circle cx="19" cy="19" r="5.5" fill={hairColor} stroke={secondaryColor} strokeWidth="1.6" />
          <circle cx="45" cy="19" r="5.5" fill={hairColor} stroke={secondaryColor} strokeWidth="1.6" />
          <path d="M21 22 C23 15, 41 15, 43 22 Z" fill={hairColor} />
        </>
      )}
      {(headgear === 'none' || headgear === 'headband' || headgear === 'shades' || headgear === 'visor' || headgear === 'blindfold' || headgear === 'cyber_eye') &&
        id !== 'dhalsim' &&
        id !== 'sagat' &&
        id !== 'baraka' && (
          <path
            d="M19.5 23 C19 14, 26 11, 32 12 C38 11, 45 14, 44.5 23 C40 18, 24 18, 19.5 23 Z"
            fill={hairColor}
          />
        )}
      {headgear === 'headband' && (
        <>
          <rect x="19" y="18.5" width="26" height="4.2" rx="1.5" fill={secondaryColor} stroke="#090D16" strokeWidth="1.2" />
          <path d="M19 21 L11 26 L14 28 Z" fill={secondaryColor} />
        </>
      )}
      {headgear === 'beret' && (
        <path d="M18 20 C20 11, 42 10, 46 18 L43 22 L19 22 Z" fill={secondaryColor} stroke="#090D16" strokeWidth="1.5" />
      )}
      {headgear === 'shadaloo_cap' && (
        <g>
          <path d="M17 20 L21 10 L43 10 L47 20 Z" fill={primaryColor} stroke="#090D16" strokeWidth="1.5" />
          <rect x="17" y="19" width="30" height="3.5" fill="#090D16" />
          <polygon points="32,12 29,17 35,17" fill={accentColor} />
        </g>
      )}
      {headgear === 'conical_hat' && (
        <g>
          <path d="M6 21 L32 6 L58 21 Z" fill={id === 'kung_lao' ? '#1E293B' : '#E5C07B'} stroke="#090D16" strokeWidth="1.8" />
          {id === 'kung_lao' && <path d="M6 21 L58 21" stroke="#CBD5E1" strokeWidth="2.5" />}
        </g>
      )}
      {headgear === 'war_helm' && (
        <g>
          <path d="M18 23 L22 10 L32 13 L42 10 L46 23 Z" fill={secondaryColor} stroke="#090D16" strokeWidth="1.6" />
          <path d="M21 14 L12 6 L18 18 Z" fill="#E2E8F0" stroke="#090D16" strokeWidth="1.2" />
          <path d="M43 14 L52 6 L46 18 Z" fill="#E2E8F0" stroke="#090D16" strokeWidth="1.2" />
          <path d="M25 22 L32 18 L39 22 L37 31 L27 31 Z" fill="#CBD5E1" stroke="#090D16" strokeWidth="1.3" />
        </g>
      )}

      {/* Dual Fusion Split Accent Corner */}
      {isFusion && (
        <polygon points="50,0 64,0 64,14" fill={glowColor} opacity="0.9" />
      )}
    </svg>
  );
}
