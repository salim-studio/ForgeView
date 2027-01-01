import type { WarWeaponCategory } from '../types/warfront';

interface WarfrontWeaponIconProps {
  category: WarWeaponCategory;
  color?: string;
  className?: string;
}

/** Crisp category-specific vector weapon silhouette for historical and modern firearms */
export function WarfrontWeaponIcon({
  category,
  color = '#FFFFFF',
  className = 'w-14 h-5',
}: WarfrontWeaponIconProps) {
  switch (category) {
    case 'smg':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M10 13L28 13L30 10L62 10L65 13L84 13L84 16L62 16L62 28L56 28L56 16L38 16L35 26L29 25L31 16L10 19Z"
            fill={color}
          />
          <rect x="44" y="16" width="8" height="10" rx="1" fill={color} opacity="0.82" />
        </svg>
      );
    case 'ar':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 12L25 12L28 9L56 9L59 12L90 12L90 15L66 15L64 18L51 18L54 29L47 29L44 18L34 18L31 27L25 26L27 18L8 21Z"
            fill={color}
          />
          <rect x="35" y="6" width="13" height="3" rx="1" fill={color} opacity="0.85" />
        </svg>
      );
    case 'rifle':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 17L24 12L92 12L92 14.8L60 15L58 18L30 19L16 25L4 23Z"
            fill={color}
          />
          <rect x="38" y="15" width="10" height="4" rx="1" fill={color} opacity="0.72" />
        </svg>
      );
    case 'lmg':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 13L24 13L27 10L64 10L67 12L91 12L91 15L68 15L66 18L44 18L41 26L34 26L36 18L20 18L6 21Z"
            fill={color}
          />
          <rect x="46" y="17" width="13" height="9" rx="1.5" fill={color} opacity="0.86" />
          <line x1="78" y1="15" x2="86" y2="26" stroke={color} strokeWidth="2.2" />
        </svg>
      );
    case 'shotgun':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M6 15L26 12L89 12L89 15L56 15L56 18L30 18L22 26L16 24L20 18L6 22Z"
            fill={color}
          />
          <rect x="48" y="16" width="24" height="3.2" rx="1" fill={color} opacity="0.8" />
        </svg>
      );
    case 'sniper':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path
            d="M4 14L22 13L26 11L56 11L58 13L93 13L93 15.2L60 15.2L56 18L44 18L43 24L38 24L39 18L26 18L22 25L15 24L18 19L4 21Z"
            fill={color}
          />
          <path d="M30 6L52 6L54 11L28 11Z" fill={color} opacity="0.92" />
          <line x1="76" y1="15.2" x2="85" y2="24" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'pistol':
    default:
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M24 9L72 9L74 11L72 16L44 16L40 28L30 28L34 16L24 16Z" fill={color} />
          <rect x="45" y="16" width="10" height="4" rx="1" fill={color} opacity="0.65" />
        </svg>
      );
  }
}
