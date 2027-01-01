import { FighterDefinition } from '../types/streetFighter';
import { SfArtStyleId } from '../data/sfArtStyles';

interface StyledFighterAvatarProps {
  fighter: FighterDefinition;
  styleId: SfArtStyleId;
  size: number;
  facing?: 'right' | 'left';
}

/**
 * Renders a TRUE style-transformed mini character portrait (NOT a CSS filter!)
 * matching the full-body battle character rig in each of the 10 visual styles.
 */
export function StyledFighterAvatar({
  fighter,
  styleId,
  size,
  facing = 'right',
}: StyledFighterAvatarProps) {
  const isMono = styleId === 'manga';
  const isLego = styleId === 'lego';
  const isCN = styleId === 'cartoon_network';
  const isPixar = styleId === 'pixar';
  const isDisney = styleId === 'disney';
  const isNaruto = styleId === 'naruto';
  const isMarvel = styleId === 'marvel';
  const isDC = styleId === 'dc';
  const isCup = styleId === 'cuphead';
  const isCyber = styleId === 'cyberpunk';

  const pri = isMono ? '#F4F4F5' : fighter.primaryColor;
  const sec = isMono ? '#18181B' : fighter.secondaryColor;
  const acc = isMono ? '#52525B' : fighter.accentColor;
  const skin = isMono ? '#FAFAFA' : isLego ? '#FACC15' : fighter.skinTone;
  const hair = isMono ? '#09090B' : fighter.hairColor;
  const glow = isMono ? '#FFFFFF' : fighter.glowColor;
  const ink = isCup ? '#1C1008' : '#09090B';
  const outline = isCN ? 3 : isPixar ? 0.4 : 2;

  const bgGrad = isLego
    ? ['#1D4ED8', '#2563EB']
    : isNaruto
      ? ['#0C4A6E', '#EA580C']
      : isPixar
        ? ['#1E3A8A', '#0EA5E9']
        : isCN
          ? ['#7C3AED', '#EC4899']
          : isDisney
            ? ['#1E1B4B', '#4F46E5']
            : isMarvel
              ? ['#991B1B', '#1D4ED8']
              : isDC
                ? ['#020617', '#1E293B']
                : isMono
                  ? ['#F4F4F5', '#D4D4D8']
                  : isCup
                    ? ['#451A03', '#B45309']
                    : ['#1E1B4B', '#C026D3'];

  const gradId = `sa_${fighter.id}_${styleId}`;
  const borderCol = isCyber
    ? '#22D3EE'
    : isDC
      ? '#FACC15'
      : isMarvel
        ? '#EF4444'
        : isLego
          ? '#FACC15'
          : isDisney
            ? '#FDE68A'
            : isNaruto
              ? '#F97316'
              : isMono
                ? '#09090B'
                : isCup
                  ? '#D97706'
                  : '#38BDF8';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 overflow-hidden shadow-md border-2"
      style={{
        borderColor: borderCol,
        borderRadius: isLego || isMarvel || isDC || isMono || isCyber ? 6 : isPixar || isDisney || isCup ? 16 : 12,
        transform: facing === 'left' ? 'scaleX(-1)' : undefined,
      }}
      aria-label={`${fighter.name} (${styleId})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bgGrad[0]} />
          <stop offset="100%" stopColor={bgGrad[1]} />
        </linearGradient>
        {isPixar && (
          <radialGradient id={`${gradId}_head`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF7ED" />
            <stop offset="60%" stopColor={skin} />
            <stop offset="100%" stopColor="#9A3412" />
          </radialGradient>
        )}
      </defs>

      {/* Styled Backdrop */}
      <rect width="64" height="64" fill={`url(#${gradId})`} />

      {/* Manga speed lines */}
      {isMono && (
        <g stroke="#09090B" strokeWidth="1" opacity="0.28">
          <line x1="0" y1="0" x2="26" y2="26" />
          <line x1="64" y1="0" x2="38" y2="26" />
          <line x1="0" y1="32" x2="18" y2="32" />
          <line x1="64" y1="32" x2="46" y2="32" />
          <line x1="0" y1="64" x2="22" y2="44" />
          <line x1="64" y1="64" x2="42" y2="44" />
        </g>
      )}

      {/* LEGO background studs */}
      {isLego && (
        <g fill="rgba(255,255,255,0.18)">
          <circle cx="14" cy="14" r="5" />
          <circle cx="50" cy="14" r="5" />
          <circle cx="14" cy="50" r="5" />
          <circle cx="50" cy="50" r="5" />
        </g>
      )}

      {/* DC / Disney Cape */}
      {(isDC || isDisney) && (
        <path
          d={isDC ? 'M6 64 L16 38 L48 38 L58 64 L44 58 L32 64 L20 58 Z' : 'M8 64 Q14 40 32 40 Q50 40 56 64 Z'}
          fill={isDC ? '#09090B' : sec}
          stroke={isDC ? '#FACC15' : '#FDE68A'}
          strokeWidth="1.4"
        />
      )}

      {/* =================== SHOULDERS / TORSO =================== */}
      {isLego ? (
        <g>
          {/* Classic Trapezoidal LEGO Torso Brick */}
          <path d="M13 64 L18 41 L46 41 L51 64 Z" fill={pri} stroke={ink} strokeWidth="2.2" />
          <path d="M23 41 L32 54 L41 41" fill="none" stroke={sec} strokeWidth="3.2" />
          <rect x="26" y="36" width="12" height="6" fill={skin} stroke={ink} strokeWidth="1.8" />
          <path d="M19 42 L24 42 L20 62 L15 62 Z" fill="rgba(255,255,255,0.28)" />
        </g>
      ) : isCup ? (
        <g>
          <path d="M16 64 Q18 44 32 44 Q46 44 48 64 Z" fill={pri} stroke={ink} strokeWidth="2.8" />
          <circle cx="26" cy="56" r="2.8" fill="#FEF3C7" stroke={ink} strokeWidth="1.5" />
          <circle cx="38" cy="56" r="2.8" fill="#FEF3C7" stroke={ink} strokeWidth="1.5" />
        </g>
      ) : (
        <g>
          <path
            d={
              isMarvel || isDC
                ? 'M5 64 L12 42 L52 42 L59 64 Z'
                : 'M11 64 C13 46, 21 43, 32 43 C43 43, 51 46, 53 64 Z'
            }
            fill={isDC ? '#1E293B' : isCyber ? '#0F172A' : pri}
            stroke={isCyber ? '#22D3EE' : isDC ? '#FACC15' : ink}
            strokeWidth={outline}
          />
          {isMarvel && (
            <circle cx="32" cy="53" r="5" fill="#FACC15" stroke={ink} strokeWidth="1.5" />
          )}
          {isCyber && (
            <circle cx="32" cy="53" r="4.8" fill="#22D3EE" stroke="#E879F9" strokeWidth="1.4" />
          )}
          {isNaruto && (
            <line x1="32" y1="44" x2="32" y2="64" stroke="#F97316" strokeWidth="3" />
          )}
          {isDisney && (
            <path d="M22 44 L32 54 L42 44" fill="none" stroke="#FDE68A" strokeWidth="2.5" />
          )}
          {isMono && (
            <g stroke="#09090B" strokeWidth="1.2">
              <line x1="20" y1="46" x2="17" y2="62" />
              <line x1="26" y1="46" x2="23" y2="62" />
              <line x1="38" y1="46" x2="35" y2="62" />
            </g>
          )}
        </g>
      )}

      {/* =================== HEAD SHAPE =================== */}
      {isLego ? (
        <g>
          {/* Classic Cylindrical Flat-Topped LEGO Head + Raised Stud */}
          <rect x="25" y="7" width="14" height="7" rx="1.5" fill={skin} stroke={ink} strokeWidth="2" />
          <rect x="17" y="13" width="30" height="26" rx="7" fill={skin} stroke={ink} strokeWidth="2.2" />
          <rect x="20" y="16" width="5" height="20" rx="2" fill="rgba(255,255,255,0.34)" />
        </g>
      ) : isCN ? (
        <rect x="14" y="13" width="36" height="30" rx="9" fill={skin} stroke={ink} strokeWidth="3.2" />
      ) : isDC ? (
        <g>
          {/* Pointed Gotham Cowl Ears! */}
          <path
            d="M17 20 L19 5 L26 14 L38 14 L45 5 L47 20 L45 39 L32 43 L19 39 Z"
            fill="#1E293B"
            stroke="#FACC15"
            strokeWidth="1.8"
          />
          <rect x="23" y="29" width="18" height="10" rx="3" fill={skin} />
        </g>
      ) : isCup ? (
        <ellipse cx="32" cy="27" rx="16" ry="15.5" fill={skin} stroke={ink} strokeWidth="2.8" />
      ) : (
        <ellipse
          cx="32"
          cy="28"
          rx="13.5"
          ry="14.5"
          fill={isPixar ? `url(#${gradId}_head)` : isCyber ? '#334155' : skin}
          stroke={isCyber ? '#22D3EE' : ink}
          strokeWidth={isPixar ? 0.5 : outline}
        />
      )}

      {/* =================== HAIR / HEADBAND / MASK =================== */}
      {!isDC && fighter.headgear === 'conical_hat' && (
        <path
          d="M5 21 L32 5 L59 21 Z"
          fill={fighter.id === 'kung_lao' ? '#1E293B' : isMono ? '#E4E4E7' : '#E5C07B'}
          stroke={ink}
          strokeWidth="2"
        />
      )}
      {!isDC && fighter.headgear === 'war_helm' && (
        <g stroke={ink} strokeWidth="1.6">
          <path d="M16 20 L20 9 L44 9 L48 20 Z" fill={sec} />
          <path d="M19 14 L9 4 L16 17 Z" fill="#E2E8F0" />
          <path d="M45 14 L55 4 L48 17 Z" fill="#E2E8F0" />
        </g>
      )}
      {!isDC && fighter.headgear === 'ox_buns' && (
        <g fill={hair} stroke={ink} strokeWidth="1.6">
          <circle cx="16" cy="18" r="5.5" />
          <circle cx="48" cy="18" r="5.5" />
          <path d="M18 20 Q32 10 46 20 Z" />
        </g>
      )}
      {!isDC && fighter.headgear !== 'conical_hat' && fighter.headgear !== 'war_helm' && fighter.headgear !== 'ox_buns' && (
        <path
          d={
            isNaruto || isMono
              ? 'M16 22 L13 11 L22 15 L27 5 L32 13 L38 5 L42 15 L51 11 L48 22 Z'
              : isLego
                ? 'M16 19 C16 11, 48 11, 48 19 Z'
                : 'M18 22 C18 11, 46 11, 46 22 Z'
          }
          fill={hair}
          stroke={isPixar ? 'none' : ink}
          strokeWidth="1.5"
        />
      )}

      {/* Ninja mask / Naruto Konoha Headband */}
      {(fighter.headgear === 'ninja_mask' || fighter.headgear === 'veil') && (
        <path d="M18 29 L32 33 L46 29 L44 40 Q32 44 20 40 Z" fill={pri} stroke={ink} strokeWidth="1.8" />
      )}
      {isNaruto && (
        <g>
          <rect x="17" y="17" width="30" height="6" rx="1.5" fill="#1E293B" stroke={ink} strokeWidth="1.2" />
          <rect x="26" y="18" width="12" height="4" fill="#CBD5E1" />
        </g>
      )}
      {!isNaruto && fighter.headgear === 'headband' && (
        <rect x="17" y="17" width="30" height="5" rx="1" fill={sec} stroke={ink} strokeWidth="1.4" />
      )}

      {/* =================== STYLE-SPECIFIC EYES =================== */}
      {isCyber || fighter.headgear === 'visor' ? (
        <g>
          <rect x="20" y="23" width="24" height="6.5" rx="2" fill={isCyber ? '#22D3EE' : glow} stroke={ink} strokeWidth="1.2" />
          <line x1="22" y1="25.5" x2="36" y2="25.5" stroke="#FFFFFF" strokeWidth="1.5" />
        </g>
      ) : isDC ? (
        <g fill="#F8FAFC">
          <polygon points="22,22 29,25 22,26.5" />
          <polygon points="42,22 35,25 42,26.5" />
        </g>
      ) : isLego ? (
        <g>
          <circle cx="26" cy="26.5" r="2.6" fill="#09090B" />
          <circle cx="38" cy="26.5" r="2.6" fill="#09090B" />
          <path d="M22 21.5 L29 23.5 M42 21.5 L35 23.5" stroke="#09090B" strokeWidth="2" strokeLinecap="round" />
          {fighter.headgear !== 'ninja_mask' && fighter.headgear !== 'veil' && (
            <path d="M27 33 Q32 36 37 33" fill="none" stroke="#09090B" strokeWidth="2" strokeLinecap="round" />
          )}
        </g>
      ) : isCup ? (
        <g>
          <ellipse cx="26.5" cy="26" rx="4.5" ry="6.2" fill="#FEF3C7" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="37.5" cy="26" rx="4.5" ry="6.2" fill="#FEF3C7" stroke={ink} strokeWidth="1.6" />
          <path d="M27.5 26 m-2.8 0 a2.8 2.8 0 1 0 5.6 0 a2.8 2.8 0 0 0 -5.6 0" fill={ink} />
          <path d="M38.5 26 m-2.8 0 a2.8 2.8 0 1 0 5.6 0 a2.8 2.8 0 0 0 -5.6 0" fill={ink} />
        </g>
      ) : isPixar || isDisney ? (
        <g>
          <ellipse cx="26" cy="27" rx="4.2" ry="5.2" fill="#FFFFFF" />
          <ellipse cx="38" cy="27" rx="4.2" ry="5.2" fill="#FFFFFF" />
          <circle cx="26.6" cy="27.5" r="2.6" fill={glow} />
          <circle cx="38.6" cy="27.5" r="2.6" fill={glow} />
          <circle cx="26.8" cy="27.5" r="1.4" fill="#09090B" />
          <circle cx="38.8" cy="27.5" r="1.4" fill="#09090B" />
          <circle cx="25.5" cy="25.4" r="1.2" fill="#FFFFFF" />
          <circle cx="37.5" cy="25.4" r="1.2" fill="#FFFFFF" />
        </g>
      ) : isCN ? (
        <g>
          <circle cx="25.5" cy="26.5" r="5" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" />
          <circle cx="38.5" cy="26.5" r="5" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" />
          <circle cx="27" cy="27" r="2" fill={ink} />
          <circle cx="40" cy="27" r="2" fill={ink} />
          <path d="M20 20 L30 23 M44 20 L34 23" stroke={ink} strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <polygon points="21,24.5 29.5,24 29,28.5 21.5,28" fill="#FFFFFF" stroke={ink} strokeWidth="1.2" />
          <polygon points="43,24.5 34.5,24 35,28.5 42.5,28" fill="#FFFFFF" stroke={ink} strokeWidth="1.2" />
          <circle cx="26" cy="26.2" r="1.7" fill={isMono ? '#09090B' : glow} />
          <circle cx="38" cy="26.2" r="1.7" fill={isMono ? '#09090B' : glow} />
        </g>
      )}

      {/* Disney golden stardust dot */}
      {isDisney && (
        <g fill="#FEF08A">
          <circle cx="11" cy="14" r="2.2" />
          <circle cx="53" cy="16" r="1.8" />
          <circle cx="49" cy="34" r="1.5" />
        </g>
      )}
      {acc && null}
    </svg>
  );
}
