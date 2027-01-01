import type { BrWeaponId, BrWeaponSpec } from '../types/battleRoyale';

export function getBrWeaponTypeLabel(category: BrWeaponSpec['category']): {
  full: string;
  short: string;
  badgeColor: string;
} {
  switch (category) {
    case 'ar':
      return { full: 'Assault Rifle', short: 'AR', badgeColor: '#3B82F6' };
    case 'smg':
      return { full: 'Submachine Gun', short: 'SMG', badgeColor: '#10B981' };
    case 'shotgun':
      return { full: 'Shotgun', short: 'SG', badgeColor: '#F97316' };
    case 'sniper':
      return { full: 'Sniper Rifle', short: 'SR', badgeColor: '#A855F7' };
    case 'pistol':
    default:
      return { full: 'Heavy Pistol', short: 'HG', badgeColor: '#EAB308' };
  }
}

interface BrWeaponIconProps {
  weaponId: BrWeaponId;
  color?: string;
  className?: string;
}

/** Crisp custom vector silhouette for every Free Fire-inspired weapon in the arsenal */
export function BrWeaponIcon({ weaponId, color = '#FFFFFF', className = 'w-12 h-5' }: BrWeaponIconProps) {
  switch (weaponId) {
    case 'ak47':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M8 14L23 14L26 11L58 11L62 12L88 12L88 15L66 15L66 17L58 17L58 18L47 18L49 28L43 29L40 18L34 18L31 27L25 26L27 18L19 18L8 21Z" fill={color} />
          <path d="M62 12L66 7L69 7L67 12Z" fill={color} />
        </svg>
      );
    case 'scar':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M8 12L26 12L28 9L54 9L56 12L88 12L88 15L64 15L62 18L50 18L51 28L45 28L44 18L34 18L31 27L25 26L27 18L10 21Z" fill={color} />
          <rect x="34" y="6" width="12" height="3" rx="1" fill={color} opacity="0.85" />
        </svg>
      );
    case 'mp40':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M12 13L30 13L32 10L62 10L64 13L82 13L82 16L62 16L62 29L56 29L56 16L40 16L37 26L31 25L33 16L12 18Z" fill={color} />
          <line x1="12" y1="15" x2="26" y2="15" stroke="#0B121B" strokeWidth="1.5" />
        </svg>
      );
    case 'm1887':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M8 17L24 12L86 12L86 15L48 15L48 18L30 19L23 27L17 25L20 19L8 22Z" fill={color} />
          <rect x="44" y="15.5" width="42" height="2.4" fill={color} opacity="0.72" />
        </svg>
      );
    case 'm1014':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M6 14L24 14L28 11L66 11L88 11L88 14L68 14L68 17L38 17L36 26L30 25L31 18L18 18L7 22Z" fill={color} />
          <rect x="44" y="16" width="26" height="3.2" rx="1" fill={color} opacity="0.82" />
        </svg>
      );
    case 'awm':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M4 13L22 13L26 11L56 11L58 13L92 13L92 15.5L60 15.5L56 18L44 18L44 25L38 25L38 18L26 18L22 25L16 25L18 19L4 21Z" fill={color} />
          <path d="M31 6L52 6L54 11L29 11Z" fill={color} opacity="0.9" />
          <rect x="26" y="7" width="4" height="2.8" fill={color} />
          <rect x="52" y="7" width="4" height="2.8" fill={color} />
          <line x1="78" y1="15.5" x2="86" y2="23" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'groza':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M16 11L58 11L62 13L84 13L84 16L62 16L58 19L46 19L46 27L40 27L40 19L29 19L26 28L20 27L22 19L16 19Z" fill={color} />
          <path d="M32 6L58 6L60 11L30 11Z" fill={color} opacity="0.85" />
        </svg>
      );
    case 'deagle':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M24 9L74 9L76 11L74 16L44 16L40 28L30 28L34 16L24 16Z" fill={color} />
          <rect x="44" y="16" width="10" height="4" rx="1" fill={color} opacity="0.65" />
        </svg>
      );
    case 'p90':
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M14 11L62 11L76 13L76 16L60 16L58 21L38 21L36 27L29 27L31 20L14 21Z" fill={color} />
          <rect x="28" y="7" width="32" height="3.6" rx="1.5" fill={color} opacity="0.85" />
          <rect x="46" y="15" width="7" height="3.5" rx="1" fill="#0B121B" />
        </svg>
      );
    case 'pistol':
    default:
      return (
        <svg viewBox="0 0 96 32" fill="none" className={className} aria-hidden="true">
          <path d="M26 10L66 10L66 15L44 15L41 26L33 26L36 15L26 15Z" fill={color} />
        </svg>
      );
  }
}
