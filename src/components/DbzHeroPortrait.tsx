import { DbzHeroSpec } from '../types/dragonBall25d';

export function DbzHeroPortrait({
  hero,
  size = 64,
}: {
  hero: DbzHeroSpec;
  size?: number;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      className="shrink-0 rounded-xl border border-white/15"
      style={{
        background: `radial-gradient(circle at 50% 30%, ${hero.auraColor}55 0%, #0F172A 78%)`,
      }}
    >
      {/* Aura glow */}
      <ellipse cx="40" cy="46" rx="28" ry="30" fill={hero.auraColor} opacity="0.2" />

      {/* Cape for Piccolo / Majin Buu */}
      {(hero.id === 'piccolo' || hero.id === 'buu') && (
        <path
          d="M16 48 L10 76 L29 70 L29 48 Z"
          fill={hero.id === 'buu' ? '#7E22CE' : '#F8FAFC'}
          stroke="#09090B"
          strokeWidth="2"
        />
      )}

      {/* Torso */}
      <rect x="21" y="47" width="38" height="29" rx="10" fill={hero.giColor} stroke="#09090B" strokeWidth="2.4" />
      <rect x="22" y="61" width="36" height="6" fill={hero.accentColor} />

      {/* Head */}
      <circle cx="40" cy="34" r="16" fill={hero.skinColor} stroke="#09090B" strokeWidth="2.4" />

      {/* Iconic hair / turban / bald dots / antenna */}
      {hero.id === 'piccolo' ? (
        <rect x="21" y="13" width="38" height="15" rx="7" fill="#F8FAFC" stroke="#09090B" strokeWidth="2.2" />
      ) : hero.id === 'frieza' ? (
        <ellipse cx="40" cy="24" rx="13" ry="8" fill="#7E22CE" stroke="#09090B" strokeWidth="2.2" />
      ) : hero.id === 'krillin' ? (
        <g fill="#7C2D12">
          <circle cx="35" cy="23" r="1.4" />
          <circle cx="45" cy="23" r="1.4" />
          <circle cx="35" cy="27" r="1.4" />
          <circle cx="45" cy="27" r="1.4" />
          <circle cx="40" cy="23" r="1.4" />
          <circle cx="40" cy="27" r="1.4" />
        </g>
      ) : hero.id === 'android18' ? (
        <path
          d="M21 36 L22 18 L40 12 L58 18 L59 38 L52 44 L50 28 L40 24 L28 28 L26 42 Z"
          fill="#FDE047"
          stroke="#09090B"
          strokeWidth="2.2"
        />
      ) : hero.id === 'buu' ? (
        <path
          d="M36 18 Q42 2 52 14 Q46 18 42 20 Z"
          fill="#F472B6"
          stroke="#09090B"
          strokeWidth="2.2"
        />
      ) : hero.id === 'broly' ? (
        <path
          d="M20 32 L10 18 L24 14 L26 2 L40 12 L54 2 L56 14 L70 20 L58 34 Q40 20 20 32 Z"
          fill="#84CC16"
          stroke="#09090B"
          strokeWidth="2.3"
        />
      ) : hero.id === 'vegeta' ? (
        <path
          d="M24 30 L28 6 L40 2 L52 8 L56 30 Q40 22 24 30 Z"
          fill={hero.hairColor}
          stroke="#09090B"
          strokeWidth="2.2"
        />
      ) : hero.id === 'trunks' ? (
        <path
          d="M22 33 L24 14 L40 10 L56 15 L58 33 L50 24 L40 26 L30 24 Z"
          fill={hero.hairColor}
          stroke="#09090B"
          strokeWidth="2.2"
        />
      ) : (
        <path
          d="M22 32 L14 22 L27 19 L31 4 L42 15 L55 6 L54 21 L66 26 L56 34 Q40 22 22 32 Z"
          fill={hero.hairColor}
          stroke="#09090B"
          strokeWidth="2.2"
        />
      )}

      {/* Eyes */}
      <rect x="31" y="31" width="5" height="4" rx="1" fill="#09090B" />
      <rect x="44" y="31" width="5" height="4" rx="1" fill="#09090B" />
      <rect x="32" y="32" width="2" height="2" fill={hero.id === 'broly' ? '#FEF08A' : hero.beamColor} />
      <rect x="45" y="32" width="2" height="2" fill={hero.id === 'broly' ? '#FEF08A' : hero.beamColor} />

      {/* Confident smirk */}
      <path d="M35 41 Q40 44 45 40" stroke="#09090B" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}
