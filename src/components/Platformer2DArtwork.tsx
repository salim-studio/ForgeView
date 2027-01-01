import {
  BackdropTheme2D,
  EnemyStyle2D,
  HeroStyle2D,
  Scene2DNode,
  WorldStyle2D,
} from '../types/platformer2d';

const SKY_PALETTES: Record<
  BackdropTheme2D,
  { top: string; mid: string; bottom: string; cloud: string; silhouette: string; mist: string; stars: boolean; sunColor?: string }
> = {
  london_day: {
    top: '#93BDD0',
    mid: '#C9DFE6',
    bottom: '#EDF3F0',
    cloud: '#FFFFFF',
    silhouette: '#B6C6CC',
    mist: '#DCE6E4',
    stars: false,
  },
  neon_night: {
    top: '#090D1A',
    mid: '#161F3B',
    bottom: '#241B4B',
    cloud: '#334155',
    silhouette: '#1E293B',
    mist: '#1E1B4B',
    stars: true,
    sunColor: '#38BDF8',
  },
  sunset_rooftop: {
    top: '#4C1D42',
    mid: '#C2410C',
    bottom: '#FDBA74',
    cloud: '#FED7AA',
    silhouette: '#58223C',
    mist: '#9A3412',
    stars: false,
    sunColor: '#FDE047',
  },
  sky_fortress: {
    top: '#1D4ED8',
    mid: '#60A5FA',
    bottom: '#E0F2FE',
    cloud: '#FFFFFF',
    silhouette: '#93C5FD',
    mist: '#BAE6FD',
    stars: false,
    sunColor: '#FEF9C3',
  },
};

function inferWorldStyle(theme: BackdropTheme2D, worldStyle?: WorldStyle2D): WorldStyle2D {
  if (worldStyle) return worldStyle;
  if (theme === 'neon_night') return 'cyber_metropolis';
  if (theme === 'sunset_rooftop') return 'ancient_dungeon';
  if (theme === 'sky_fortress') return 'sky_citadel';
  return 'london_city';
}

/** Multi-World 2D Parallax Backdrop (London, World Landmarks, Cyber Metropolis, Space, Dungeon, Citadel, Desert, Ocean) */
export function LondonSkylineBackdrop({
  idPrefix,
  theme = 'london_day',
  worldStyle,
  landmark,
}: {
  idPrefix: string;
  theme?: BackdropTheme2D;
  worldStyle?: WorldStyle2D;
  landmark?: string;
}) {
  const world = inferWorldStyle(theme, worldStyle);
  const pal = SKY_PALETTES[theme] ?? SKY_PALETTES.london_day;

  if (landmark === 'china_great_wall') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-cn`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#132A2E" />
            <stop offset="55%" stopColor="#7F1D1D" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-cn)`} />
        <path d="M -420 120 Q -190 -10 20 85 Q 230 -25 420 110 L 420 220 L -420 220 Z" fill="#1E3A34" opacity="0.72" />
        {/* Great Wall Pagoda Watchtower */}
        <rect x="-54" y="-42" width="108" height="175" fill="#44403C" stroke="#14110F" strokeWidth="2" />
        <polygon points="-84,-38 0,-96 84,-38" fill="#DC2626" stroke="#14110F" strokeWidth="2" />
        <polygon points="-66,-72 0,-124 66,-72" fill="#B91C1C" stroke="#14110F" strokeWidth="2" />
        {[-250, -145, 145, 250].map((lx, i) => (
          <g key={i} transform={`translate(${lx} ${-95 + (i % 2) * 28})`}>
            <ellipse cx="0" cy="0" rx="14" ry="20" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.5" />
            <rect x="-6" y="-22" width="12" height="4" fill="#FACC15" />
            <rect x="-6" y="18" width="12" height="4" fill="#FACC15" />
          </g>
        ))}
      </g>
    );
  }

  if (landmark === 'usa_manhattan') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-usa`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="65%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-usa)`} />
        <polygon points="-140,140 -260,-220 -90,-220" fill="#FEF08A" opacity="0.1" />
        <polygon points="140,140 240,-220 350,-220" fill="#FEF08A" opacity="0.09" />
        {[
          { x: -310, y: -40, w: 68, h: 200 },
          { x: -220, y: -110, w: 72, h: 270 },
          { x: -130, y: -25, w: 64, h: 185 },
          { x: 165, y: -90, w: 76, h: 250 },
          { x: 255, y: -45, w: 68, h: 205 },
        ].map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#0F172A" opacity="0.88" />
            <rect x={b.x + 12} y={b.y + 18} width={10} height={8} fill="#FACC15" opacity="0.55" />
            <rect x={b.x + b.w - 22} y={b.y + 38} width={10} height={8} fill="#FACC15" opacity="0.45" />
          </g>
        ))}
        {/* Statue of Liberty Torch Silhouette */}
        <g transform="translate(36 0)" opacity="0.86">
          <rect x="-18" y="-30" width="36" height="160" fill="#0F766E" />
          <circle cx="0" cy="-46" r="16" fill="#14B8A6" />
          <line x1="12" y1="-12" x2="34" y2="-88" stroke="#14B8A6" strokeWidth="8" />
          <circle cx="35" cy="-96" r="11" fill="#FACC15" />
        </g>
      </g>
    );
  }

  if (landmark === 'france_paris') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-paris`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2E1065" />
            <stop offset="55%" stopColor="#7E22CE" />
            <stop offset="100%" stopColor="#F472B6" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-paris)`} />
        <path d="M -92 140 Q -26 20 -10 -168 L 10 -168 Q 26 20 92 140 L 52 140 Q 0 58 -52 140 Z" fill="#1E1B4B" stroke="#FEF08A" strokeWidth="1.5" opacity="0.9" />
        <rect x="-52" y="20" width="104" height="8" fill="#FACC15" opacity="0.8" />
        <rect x="-30" y="-58" width="60" height="6" fill="#FACC15" opacity="0.8" />
        <circle cx="0" cy="-174" r="8" fill="#FEF08A" />
        {/* Arc de Triomphe */}
        <rect x="170" y="18" width="120" height="122" fill="#312E81" opacity="0.72" />
        <path d="M 210 140 L 210 78 A 20 20 0 0 1 250 78 L 250 140 Z" fill="#F472B6" opacity="0.55" />
      </g>
    );
  }

  if (landmark === 'italy_rome') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-rome`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7C2D12" />
            <stop offset="55%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#FDE047" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-rome)`} />
        <path d="M -220 140 L -220 -55 L 40 -55 L 180 20 L 180 140 Z" fill="#9A3412" opacity="0.86" />
        {[-195, -135, -75, -15, 45, 105].map((ax) => (
          <path key={ax} d={`M ${ax} 135 L ${ax} 75 A 18 18 0 0 1 ${ax + 36} 75 L ${ax + 36} 135 Z`} fill="#431407" />
        ))}
        {[-195, -135, -75, -15].map((ax) => (
          <path key={ax + 500} d={`M ${ax} 35 L ${ax} -15 A 16 16 0 0 1 ${ax + 32} -15 L ${ax + 32} 35 Z`} fill="#431407" />
        ))}
      </g>
    );
  }

  if (landmark === 'algeria_casbah') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-dz`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0C4A6E" />
            <stop offset="60%" stopColor="#0284C7" />
            <stop offset="100%" stopColor="#7DD3FC" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-dz)`} />
        {/* Maqam Echahid */}
        <path d="M -78 130 Q -26 -25 0 -165 Q -12 -10 -28 130 Z" fill="#F8FAFC" opacity="0.92" />
        <path d="M 78 130 Q 26 -25 0 -165 Q 12 -10 28 130 Z" fill="#E2E8F0" opacity="0.92" />
        <rect x="-10" y="-125" width="20" height="255" fill="#FFFFFF" opacity="0.9" />
        {/* Whitewashed Casbah Terraces */}
        <rect x="-340" y="25" width="160" height="110" fill="#FFFFFF" opacity="0.86" />
        <path d="M -290 135 L -290 75 A 18 18 0 0 1 -254 75 L -254 135 Z" fill="#0284C7" />
        <rect x="175" y="40" width="175" height="95" fill="#F1F5F9" opacity="0.86" />
        <path d="M 245 135 L 245 80 A 18 18 0 0 1 281 80 L 281 135 Z" fill="#0284C7" />
      </g>
    );
  }


  if (world === 'space_nebula') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-space`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#030712" />
            <stop offset="52%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <radialGradient id={`${idPrefix}-nebula`} cx="65%" cy="35%" r="55%">
            <stop offset="0%" stopColor="#A855F7" stopOpacity="0.45" />
            <stop offset="55%" stopColor="#0284C7" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#030712" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-space)`} />
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-nebula)`} />
        {/* Starfield */}
        <g fill="#F8FAFC">
          {[
            [-330, -170, 1.8], [-275, -90, 1.2], [-210, -155, 2.2], [-150, -40, 1.5],
            [-95, -175, 1.9], [-35, -110, 1.3], [28, -162, 2.4], [90, -72, 1.4],
            [148, -178, 1.9], [230, -125, 2.1], [295, -168, 1.5], [340, -60, 1.8],
            [-310, 60, 1.5], [-190, 110, 1.9], [-70, 130, 1.4], [85, 115, 2.0], [240, 88, 1.7],
          ].map(([sx, sy, r], i) => (
            <circle key={i} cx={sx} cy={sy} r={r} opacity={i % 2 === 0 ? 0.9 : 0.55} />
          ))}
        </g>
        {/* Ringed Planet */}
        <g transform="translate(175 -72)" opacity="0.88">
          <circle r="44" fill="#312E81" stroke="#6366F1" strokeWidth="2" />
          <path d="M -32 -12 Q 0 -30 32 -12" fill="none" stroke="#818CF8" strokeWidth="3" opacity="0.5" />
          <ellipse cx="0" cy="4" rx="78" ry="16" transform="rotate(-14)" fill="none" stroke="#38BDF8" strokeWidth="4" opacity="0.7" />
        </g>
        {/* Distant Space Station Silhouette & Asteroids with Astra Rim Glow */}
        <g fill="#1E293B" stroke="#334155" strokeWidth="1.5" opacity="0.82">
          <circle cx="-220" cy="-70" r="24" />
          <circle cx="-270" cy="115" r="32" />
          <rect x="-125" y="138" width="250" height="22" rx="6" fill="#0F172A" stroke="#38BDF8" />
          <line x1="-380" y1="158" x2="380" y2="158" stroke="#38BDF8" strokeWidth="2.4" opacity="0.55" />
          <rect x="-420" y="128" width="840" height="32" fill="#38BDF8" opacity="0.06" stroke="none" />
        </g>
      </g>
    );
  }

  if (world === 'cyber_metropolis') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-cybersky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#050814" />
            <stop offset="55%" stopColor="#121833" />
            <stop offset="100%" stopColor="#2A124C" />
          </linearGradient>
          <radialGradient id={`${idPrefix}-cybersun`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F472B6" stopOpacity="0.6" />
            <stop offset="65%" stopColor="#EC4899" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#EC4899" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-cybersky)`} />
        {/* Synthwave Cyan/Magenta Sun + Bloom Halo */}
        <circle cx="0" cy="-68" r="115" fill={`url(#${idPrefix}-cybersun)`} />
        <circle cx="0" cy="-68" r="62" fill="#EC4899" opacity="0.38" />
        <line x1="-64" y1="-50" x2="64" y2="-50" stroke="#121833" strokeWidth="4" />
        <line x1="-58" y1="-34" x2="58" y2="-34" stroke="#121833" strokeWidth="5" />
        {/* Skyscrapers with Lit Neon Windows */}
        {[
          { x: -345, y: -62, w: 62, h: 220, glow: '#22D3EE' },
          { x: -272, y: -98, w: 74, h: 256, glow: '#F472B6' },
          { x: -188, y: -38, w: 58, h: 196, glow: '#38BDF8' },
          { x: -116, y: -118, w: 66, h: 276, glow: '#A855F7' },
          { x: 64, y: -102, w: 72, h: 260, glow: '#22D3EE' },
          { x: 146, y: -44, w: 60, h: 202, glow: '#F472B6' },
          { x: 218, y: -114, w: 76, h: 272, glow: '#38BDF8' },
          { x: 304, y: -68, w: 58, h: 226, glow: '#A855F7' },
        ].map((b, i) => (
          <g key={i}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="#0F172A" stroke="#1E293B" strokeWidth="1.5" />
            <rect x={b.x + 4} y={b.y + 4} width={b.w - 8} height={3} fill={b.glow} opacity="0.9" />
            <rect x={b.x + 10} y={b.y + 18} width={10} height={6} fill={b.glow} opacity="0.65" />
            <rect x={b.x + 28} y={b.y + 18} width={10} height={6} fill={b.glow} opacity="0.45" />
            <rect x={b.x + 10} y={b.y + 38} width={10} height={6} fill={b.glow} opacity="0.55" />
            <rect x={b.x + 28} y={b.y + 56} width={10} height={6} fill={b.glow} opacity="0.7" />
          </g>
        ))}
        {/* Horizon Haze + Cyber Grid Floor */}
        <rect x="-420" y="84" width="840" height="28" fill="#A855F7" opacity="0.12" />
        <rect x="-420" y="110" width="840" height="120" fill="#090D1A" opacity="0.92" />
        <line x1="-420" y1="110" x2="420" y2="110" stroke="#22D3EE" strokeWidth="2.8" opacity="0.88" />
        <line x1="-420" y1="138" x2="420" y2="138" stroke="#A855F7" strokeWidth="1.2" opacity="0.45" />
        <line x1="-420" y1="168" x2="420" y2="168" stroke="#22D3EE" strokeWidth="1.2" opacity="0.35" />
      </g>
    );
  }

  if (world === 'ancient_dungeon') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-dung`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1C0F13" />
            <stop offset="55%" stopColor="#3B1518" />
            <stop offset="100%" stopColor="#7C2D12" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-dung)`} />
        {/* Stone Cavern Pillars & Hanging Chains */}
        {[-290, -145, 0, 145, 290].map((px, i) => (
          <g key={i} opacity="0.75">
            <rect x={px - 22} y="-220" width="44" height="360" fill="#291E24" stroke="#45323B" strokeWidth="2" />
            <circle cx={px} cy="-64" r="14" fill="#F97316" opacity="0.35" />
            <circle cx={px} cy="-64" r="6" fill="#FDE047" opacity="0.85" />
          </g>
        ))}
        {/* Molten Lava Floor */}
        <rect x="-420" y="132" width="840" height="90" fill="#DC2626" opacity="0.85" />
        <rect x="-420" y="132" width="840" height="10" fill="#FACC15" opacity="0.9" />
      </g>
    );
  }

  if (world === 'sky_citadel') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-skycit`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E40AF" />
            <stop offset="50%" stopColor="#60A5FA" />
            <stop offset="100%" stopColor="#F0F9FF" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-skycit)`} />
        <circle cx="220" cy="-118" r="48" fill="#FEF08A" opacity="0.85" />
        {/* Floating Islands & Waterfalls */}
        {[
          { x: -210, y: 12, w: 92 },
          { x: 180, y: -22, w: 108 },
          { x: -35, y: -90, w: 72 },
        ].map((isl, i) => (
          <g key={i} transform={`translate(${isl.x} ${isl.y})`} opacity="0.82">
            <polygon points={`${-isl.w / 2},0 ${isl.w / 2},0 0,68`} fill="#94A3B8" />
            <rect x={-isl.w / 2 - 4} y="-10" width={isl.w + 8} height="14" rx="5" fill="#4ADE80" />
            <rect x="-8" y="2" width="16" height="96" fill="#7DD3FC" opacity="0.55" />
          </g>
        ))}
        {/* Cloud Sea Bottom */}
        <g fill="#FFFFFF" opacity="0.88">
          <ellipse cx="-240" cy="158" rx="140" ry="42" />
          <ellipse cx="-40" cy="164" rx="165" ry="46" />
          <ellipse cx="180" cy="156" rx="150" ry="44" />
        </g>
      </g>
    );
  }

  if (world === 'ocean_abyss') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-ocean`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0E7490" />
            <stop offset="48%" stopColor="#0F4C75" />
            <stop offset="100%" stopColor="#082F49" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-ocean)`} />
        {/* Sunbeams penetrating surface */}
        <polygon points="-240,-240 -140,-240 -60,200 -210,200" fill="#22D3EE" opacity="0.09" />
        <polygon points="30,-240 130,-240 210,200 60,200" fill="#38BDF8" opacity="0.09" />
        {/* Rising air bubbles */}
        {[
          [-260, -80, 6], [-185, 20, 4], [-90, -120, 7], [40, -50, 5], [140, 10, 8], [260, -90, 5],
        ].map(([bx, by, r], i) => (
          <circle key={i} cx={bx} cy={by} r={r} fill="none" stroke="#A5F3FC" strokeWidth="1.5" opacity="0.55" />
        ))}
        {/* Coral reefs & sunken ruins floor */}
        <rect x="-420" y="138" width="840" height="90" fill="#0C4A6E" />
        <path d="M -320 140 Q -290 88 -260 140 M -220 140 Q -195 96 -170 140 M 140 140 Q 175 76 210 140 M 260 140 Q 290 92 320 140" fill="#EC4899" opacity="0.45" />
        <rect x="-80" y="65" width="32" height="75" fill="#164E63" stroke="#0891B2" strokeWidth="1.5" />
        <rect x="40" y="82" width="32" height="58" fill="#164E63" stroke="#0891B2" strokeWidth="1.5" />
      </g>
    );
  }

  if (world === 'desert_pyramid') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-desert`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#9A3412" />
            <stop offset="48%" stopColor="#EA580C" />
            <stop offset="100%" stopColor="#FDE68A" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-desert)`} />
        <circle cx="-180" cy="-102" r="52" fill="#FEF08A" opacity="0.9" />
        {/* Great Pyramids */}
        <polygon points="-320,130 -160,-52 0,130" fill="#B45309" opacity="0.72" />
        <polygon points="-160,-52 0,130 -88,130" fill="#78350F" opacity="0.55" />
        <polygon points="40,130 190,-76 340,130" fill="#D97706" opacity="0.78" />
        <polygon points="190,-76 340,130 235,130" fill="#92400E" opacity="0.58" />
        {/* Rolling Sand Dunes */}
        <path d="M -420 130 Q -210 92 0 130 Q 210 100 420 130 L 420 220 L -420 220 Z" fill="#F59E0B" opacity="0.88" />
      </g>
    );
  }

  if (world === 'volcano_mech') {
    return (
      <g pointerEvents="none">
        <defs>
          <linearGradient id={`${idPrefix}-mech`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#18181B" />
            <stop offset="58%" stopColor="#27272A" />
            <stop offset="100%" stopColor="#7F1D1D" />
          </linearGradient>
        </defs>
        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-mech)`} />
        {/* Steel Factory Girders */}
        {[-280, -100, 100, 280].map((gx, i) => (
          <g key={i} opacity="0.65">
            <rect x={gx - 18} y="-220" width="36" height="360" fill="#3F3F46" stroke="#52525B" strokeWidth="2" />
            <line x1={gx - 18} y1="-160" x2={gx + 18} y2="-110" stroke="#71717A" strokeWidth="3" />
            <line x1={gx + 18} y1="-160" x2={gx - 18} y2="-110" stroke="#71717A" strokeWidth="3" />
            <circle cx={gx} cy="-40" r="10" fill="#EF4444" opacity="0.7" />
          </g>
        ))}
        {/* Hazard Foundry Floor */}
        <rect x="-420" y="128" width="840" height="100" fill="#18181B" />
        <rect x="-420" y="128" width="840" height="10" fill="#F59E0B" />
      </g>
    );
  }

  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={`${idPrefix}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={pal.top} />
          <stop offset="52%" stopColor={pal.mid} />
          <stop offset="100%" stopColor={pal.bottom} />
        </linearGradient>
      </defs>

        <rect x="-420" y="-240" width="840" height="480" fill={`url(#${idPrefix}-sky)`} />
        {/* Warm Atmospheric Crepuscular Sky Rays */}
        <polygon points="-140,-240 -20,-240 120,160 -70,160" fill="#FFFFFF" opacity="0.14" />
        <polygon points="80,-240 180,-240 310,160 150,160" fill="#FEF9C3" opacity="0.1" />

        {/* Soft painted clouds */}
        <g fill={pal.cloud} opacity="0.76">
          <ellipse cx="-240" cy="-120" rx="110" ry="34" />
          <ellipse cx="-140" cy="-138" rx="90" ry="30" />
          <ellipse cx="45" cy="-118" rx="125" ry="38" />
          <ellipse cx="195" cy="-132" rx="115" ry="32" />
          <ellipse cx="320" cy="-110" rx="95" ry="28" />
          <ellipse cx="-20" cy="-65" rx="170" ry="34" opacity="0.5" />
        </g>

        {/* Distant London cityscape silhouettes */}
        <g fill={pal.silhouette} opacity="0.68">
          <rect x="-340" y="-12" width="44" height="170" />
          <rect x="-288" y="18" width="52" height="140" />
          <rect x="-215" y="-32" width="38" height="190" />
          <rect x="-150" y="12" width="60" height="146" />
          <rect x="65" y="-18" width="55" height="176" />
          <rect x="135" y="12" width="66" height="146" />
          <rect x="260" y="-26" width="58" height="184" />
        </g>

        {/* Gherkin glass tower */}
        <g transform="translate(-145 -52)" opacity="0.86">
          <path d="M -22 160 C -28 80, -24 -12, 0 -38 C 24 -12, 28 80, 22 160 Z" fill="#9BB5C2" stroke="#6E8794" strokeWidth="1.5" />
          <path d="M -18 20 Q 0 10 18 20 M -22 50 Q 0 40 22 50 M -23 82 Q 0 72 23 82 M -22 114 Q 0 104 22 114" fill="none" stroke="#CFE2EB" strokeWidth="1.4" opacity="0.78" />
        </g>

        {/* London Eye Ferris Wheel */}
        <g transform="translate(145 14)" opacity="0.78">
          <line x1="-22" y1="125" x2="0" y2="0" stroke="#A7B8C0" strokeWidth="4" />
          <line x1="22" y1="125" x2="0" y2="0" stroke="#A7B8C0" strokeWidth="4" />
          <circle r="86" fill="none" stroke="#C5D5DC" strokeWidth="5" />
          <circle r="76" fill="none" stroke="#8FA4AE" strokeWidth="1.5" />
          <circle r="7" fill="#EBF4F7" stroke="#7E939E" strokeWidth="1.5" />
        </g>

        {/* Big Ben clock tower */}
        <g transform="translate(238 4)" opacity="0.76">
          <polygon points="0,-96 -14,-56 14,-56" fill="#7D8C7A" />
          <rect x="-15" y="-56" width="30" height="28" fill="#B9AE96" stroke="#7D7563" strokeWidth="1" />
          <circle cx="0" cy="-42" r="9.5" fill="#F8F6EE" stroke="#6B6558" strokeWidth="1.5" />
          <rect x="-13" y="-28" width="26" height="175" fill="#C4B9A2" stroke="#7D7563" strokeWidth="1" />
        </g>

        {/* Layered Horizon Atmospheric Mist Separation */}
        <rect x="-420" y="76" width="840" height="30" fill="#FFFFFF" opacity="0.16" />
        <rect x="-420" y="102" width="840" height="72" fill={pal.mist} opacity="0.68" />
        <rect x="-420" y="102" width="840" height="4" fill="#9BB0AD" opacity="0.62" />
      </g>
  );
}

/** 4 Distinct Playable Hero Sprites for 2D Studio */
export function HeroSprite2DSvg({
  heroStyle = 'bean_man',
  color = '#C79B74',
  rot = 0,
  hurt = false,
}: {
  heroStyle?: HeroStyle2D;
  color?: string;
  rot?: number;
  hurt?: boolean;
}) {
  if (heroStyle === 'space_ship') {
    return (
      <g transform={`rotate(${rot})`} opacity={hurt ? 0.55 : 1}>
        <polygon points="-22,-10 -8,-4 -8,4 -22,10" fill="#F97316" />
        <polygon points="28,0 -14,-16 -6,0 -14,16" fill={color || '#38BDF8'} stroke="#0F172A" strokeWidth="2.2" />
        <ellipse cx="4" cy="0" rx="10" ry="5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
        <rect x="6" y="-12" width="14" height="3" rx="1" fill="#EF4444" />
        <rect x="6" y="9" width="14" height="3" rx="1" fill="#EF4444" />
      </g>
    );
  }
  if (heroStyle === 'cyber_runner') {
    return (
      <g transform={`rotate(${rot})`} opacity={hurt ? 0.55 : 1}>
        <path d="M -8 -8 L -28 -2 L -16 6 Z" fill="#EC4899" />
        <rect x="-6" y="10" width="6" height="10" rx="2" fill="#0F172A" />
        <rect x="4" y="10" width="6" height="10" rx="2" fill="#0F172A" />
        <rect x="-10" y="-14" width="20" height="26" rx="6" fill={color || '#1E293B'} stroke="#22D3EE" strokeWidth="2" />
        <rect x="-2" y="-10" width="14" height="6" rx="2" fill="#22D3EE" />
        <rect x="4" y="-1" width="24" height="7" rx="2" fill="#334155" stroke="#38BDF8" strokeWidth="1.4" />
      </g>
    );
  }
  if (heroStyle === 'knight_hero') {
    return (
      <g transform={`rotate(${rot})`} opacity={hurt ? 0.55 : 1}>
        <rect x="-8" y="11" width="7" height="9" rx="2" fill="#475569" />
        <rect x="4" y="11" width="7" height="9" rx="2" fill="#475569" />
        <rect x="-11" y="-14" width="22" height="26" rx="5" fill={color || '#F59E0B'} stroke="#78350F" strokeWidth="2" />
        <polygon points="-10,-14 -14,-24 -4,-15" fill="#FDE68A" />
        <polygon points="10,-14 14,-24 4,-15" fill="#FDE68A" />
        <rect x="-5" y="-8" width="14" height="5" fill="#1E293B" />
        <rect x="10" y="-8" width="20" height="4" fill="#E2E8F0" stroke="#475569" strokeWidth="1" />
        <circle cx="30" cy="-6" r="4.5" fill="#F97316" />
      </g>
    );
  }
  if (heroStyle === 'sub_diver') {
    return (
      <g transform={`rotate(${rot})`} opacity={hurt ? 0.55 : 1}>
        <polygon points="-24,-7 -12,0 -24,7" fill="#38BDF8" />
        <ellipse cx="0" cy="0" rx="20" ry="14" fill={color || '#FACC15'} stroke="#0F172A" strokeWidth="2.2" />
        <rect x="-6" y="-19" width="8" height="7" rx="2" fill="#334155" />
        <circle cx="8" cy="-1" r="7" fill="#A5F3FC" stroke="#0E7490" strokeWidth="2" />
        <rect x="14" y="3" width="14" height="5" rx="2" fill="#0EA5E9" />
      </g>
    );
  }
  if (heroStyle === 'ninja_shadow') {
    return (
      <g transform={`rotate(${rot})`} opacity={hurt ? 0.55 : 1}>
        <path d="M -8 -10 L -30 -16 L -14 0 Z" fill="#EF4444" />
        <rect x="-6" y="10" width="6" height="10" rx="2" fill="#09090B" />
        <rect x="4" y="10" width="6" height="10" rx="2" fill="#09090B" />
        <rect x="-10" y="-15" width="20" height="27" rx="5" fill={color || '#18181B'} stroke="#EF4444" strokeWidth="1.8" />
        <rect x="-2" y="-10" width="13" height="5" rx="2" fill="#FDE047" />
        <polygon points="18,-2 24,-8 26,-2 24,4" fill="#E2E8F0" />
      </g>
    );
  }
  if (heroStyle === 'mech_walker') {
    return (
      <g transform={`rotate(${rot})`} opacity={hurt ? 0.55 : 1}>
        <rect x="-10" y="10" width="8" height="12" rx="2" fill="#3F3F46" />
        <rect x="4" y="10" width="8" height="12" rx="2" fill="#3F3F46" />
        <rect x="-15" y="-18" width="30" height="30" rx="5" fill={color || '#EA580C'} stroke="#18181B" strokeWidth="2.4" />
        <rect x="-6" y="-12" width="18" height="7" rx="2" fill="#38BDF8" />
        <rect x="8" y="-2" width="22" height="9" rx="2" fill="#52525B" stroke="#18181B" strokeWidth="1.6" />
      </g>
    );
  }
  if (heroStyle === 'cup_red' || heroStyle === 'mug_blue' || heroStyle === 'chalice_gold') {
    const primary =
      heroStyle === 'mug_blue' ? '#2563EB' : heroStyle === 'chalice_gold' ? '#FACC15' : '#DC2626';
    const strawCol =
      heroStyle === 'mug_blue' ? '#38BDF8' : heroStyle === 'chalice_gold' ? '#FDE047' : '#EF4444';
    return (
      <g transform={`rotate(${rot})`} opacity={hurt ? 0.55 : 1}>
        {/* Bent Cartoon Straw */}
        <path
          d="M -6 -22 L -9 -32 L -18 -34"
          fill="none"
          stroke={strawCol}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Shoes */}
        <ellipse cx="-6" cy="20" rx="6" ry="3.8" fill="#78350F" stroke="#14110F" strokeWidth="1.4" />
        <ellipse cx="6" cy="20" rx="6" ry="3.8" fill="#78350F" stroke="#14110F" strokeWidth="1.4" />
        {/* Shorts & Torso */}
        <rect x="-8" y="8" width="16" height="9" rx="3" fill={primary} stroke="#14110F" strokeWidth="1.8" />
        <rect x="-7" y="-2" width="14" height="11" rx="3" fill="#18181B" stroke="#14110F" strokeWidth="1.6" />
        {/* Cup Handle */}
        <path d="M -11 -14 C -18 -14, -18 -4, -11 -4" fill="none" stroke="#FFFDF5" strokeWidth="3.5" />
        <path d="M -11 -14 C -18 -14, -18 -4, -11 -4" fill="none" stroke="#14110F" strokeWidth="1.4" />
        {/* Porcelain Cup Head */}
        <path
          d="M -12 -22 L 12 -22 L 9 -3 C 7 0, -7 0, -9 -3 Z"
          fill={color && heroStyle === 'chalice_gold' ? '#FEF08A' : '#FFFDF5'}
          stroke="#14110F"
          strokeWidth="2.2"
        />
        {/* Brim */}
        <ellipse cx="0" cy="-22" rx="12" ry="3" fill="#E7E5E4" stroke="#14110F" strokeWidth="1.6" />
        {/* Pie-Cut Cartoon Eyes */}
        <ellipse cx="2" cy="-12" rx="3.8" ry="4.8" fill="#FFFFFF" stroke="#14110F" strokeWidth="1.3" />
        <circle cx="3.2" cy="-12" r="1.6" fill="#14110F" />
        <ellipse cx="8.5" cy="-12" rx="3.2" ry="4.4" fill="#FFFFFF" stroke="#14110F" strokeWidth="1.3" />
        <circle cx="9.4" cy="-12" r="1.4" fill="#14110F" />
        {/* Nose */}
        <circle cx="11" cy="-9" r="2.2" fill={primary} stroke="#14110F" strokeWidth="1.2" />
        {/* Shooting Glove & Finger Spark */}
        <circle cx="14" cy="4" r="5" fill="#FFFFFF" stroke="#14110F" strokeWidth="1.8" />
        <circle cx="20" cy="4" r="2.8" fill={strawCol} />
      </g>
    );
  }
  return (
    <g transform={`rotate(${rot})`} opacity={hurt ? 0.6 : 1}>
      <rect x="-10" y="-6" width="38" height="11" rx="4" fill="#2A2320" stroke="#111" strokeWidth="1.8" />
      <ellipse cx="26" cy="-0.5" rx="4.5" ry="7" fill="#DC2626" stroke="#111" strokeWidth="1.6" />
      <ellipse cx="-6" cy="18" rx="6.5" ry="4" fill="#18181B" />
      <ellipse cx="7" cy="18" rx="6.5" ry="4" fill="#18181B" />
      <path d="M -10 -12 C -14 -2, -14 10, -8 17 C -2 21, 7 21, 11 16 C 15 8, 13 -6, 9 -13 C 4 -19, -6 -19, -10 -12 Z" fill={color} stroke="#4A2F1B" strokeWidth="2" />
      <ellipse cx="-3" cy="-16" rx="7" ry="2.2" fill="#18181B" />
      <path d="M -6 -16 Q -6 -24 -2 -24 Q 2 -24 2 -16 Z" fill="#27272A" />
      <ellipse cx="3" cy="-5" rx="4" ry="4.5" fill="#FFFFFF" stroke="#111" strokeWidth="1.2" />
      <circle cx="4" cy="-5" r="1.6" fill="#111" />
      <rect x="-4" y="0" width="14" height="4" rx="1.5" fill="#171412" />
    </g>
  );
}

/** 4 Distinct Enemy Sprites for 2D Studio */
export function EnemySprite2DSvg({
  enemyStyle = 'alien_pod',
  color = '#84CC16',
}: {
  enemyStyle?: EnemyStyle2D;
  color?: string;
}) {
  if (enemyStyle === 'cyber_drone') {
    return (
      <g>
        <polygon points="0,-20 22,0 0,20 -22,0" fill="#1E293B" stroke={color} strokeWidth="3" />
        <circle cx="0" cy="0" r="8" fill={color} />
        <circle cx="0" cy="0" r="3.5" fill="#FFFFFF" />
      </g>
    );
  }
  if (enemyStyle === 'meteor_turret') {
    return (
      <g>
        <polygon points="-24,-6 -12,-20 14,-18 26,0 16,18 -10,20" fill="#475569" stroke={color} strokeWidth="2.6" />
        <circle cx="-4" cy="-3" r="5" fill={color} />
        <circle cx="8" cy="6" r="4" fill="#0F172A" />
      </g>
    );
  }
  if (enemyStyle === 'gargoyle_bat') {
    return (
      <g>
        <path d="M -28 -6 Q -14 -22 0 -6 Q 14 -22 28 -6 Q 16 10 0 6 Q -16 10 -28 -6 Z" fill={color} stroke="#450A0A" strokeWidth="2.4" />
        <circle cx="-5" cy="-2" r="3.2" fill="#FEF08A" />
        <circle cx="5" cy="-2" r="3.2" fill="#FEF08A" />
      </g>
    );
  }
  if (enemyStyle === 'abyss_jelly') {
    return (
      <g>
        <path d="M -18 2 Q -18 -20 0 -20 Q 18 -20 18 2 Z" fill={color || '#EC4899'} stroke="#A5F3FC" strokeWidth="2.2" />
        <line x1="-10" y1="2" x2="-12" y2="18" stroke="#A5F3FC" strokeWidth="2.2" />
        <line x1="0" y1="2" x2="0" y2="20" stroke="#A5F3FC" strokeWidth="2.2" />
        <line x1="10" y1="2" x2="12" y2="18" stroke="#A5F3FC" strokeWidth="2.2" />
        <circle cx="-6" cy="-6" r="2.8" fill="#FFFFFF" />
        <circle cx="6" cy="-6" r="2.8" fill="#FFFFFF" />
      </g>
    );
  }
  if (enemyStyle === 'sand_scarab') {
    return (
      <g>
        <ellipse cx="0" cy="0" rx="20" ry="15" fill={color || '#F59E0B'} stroke="#78350F" strokeWidth="2.5" />
        <circle cx="0" cy="-2" r="6" fill="#22D3EE" />
        <line x1="-24" y1="-8" x2="-14" y2="-4" stroke="#78350F" strokeWidth="3" />
        <line x1="24" y1="-8" x2="14" y2="-4" stroke="#78350F" strokeWidth="3" />
        <line x1="-24" y1="6" x2="-14" y2="4" stroke="#78350F" strokeWidth="3" />
        <line x1="24" y1="6" x2="14" y2="4" stroke="#78350F" strokeWidth="3" />
      </g>
    );
  }
  if (enemyStyle === 'sentry_mech') {
    return (
      <g>
        <rect x="-22" y="-16" width="44" height="30" rx="6" fill="#27272A" stroke={color || '#EF4444'} strokeWidth="2.8" />
        <rect x="-12" y="-6" width="24" height="8" rx="2" fill={color || '#EF4444'} />
        <rect x="-26" y="4" width="10" height="6" fill="#71717A" />
        <rect x="16" y="4" width="10" height="6" fill="#71717A" />
      </g>
    );
  }
  if (enemyStyle === 'obsidian_knight') {
    return (
      <g>
        <polygon points="-14,-16 -19,-28 -7,-18" fill="#FACC15" stroke="#111827" strokeWidth="1.5" />
        <polygon points="14,-16 19,-28 7,-18" fill="#FACC15" stroke="#111827" strokeWidth="1.5" />
        <rect x="-18" y="-17" width="36" height="34" rx="7" fill={color || '#312E81'} stroke="#0F172A" strokeWidth="2.8" />
        <rect x="-11" y="-7" width="22" height="7" rx="2" fill="#0F172A" />
        <circle cx="-5" cy="-3.5" r="2.4" fill="#EF4444" />
        <circle cx="5" cy="-3.5" r="2.4" fill="#EF4444" />
        <polygon points="-24,0 -18,-8 -18,10 -24,14" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.6" />
      </g>
    );
  }
  if (enemyStyle === 'inferno_wyrm') {
    return (
      <g>
        <path d="M -28 -8 Q -14 -26 -2 -8 L 2 -8 Q 14 -26 28 -8 L 16 4 L -16 4 Z" fill="#991B1B" stroke="#450A0A" strokeWidth="2" />
        <ellipse cx="0" cy="4" rx="19" ry="15" fill={color || '#EA580C'} stroke="#450A0A" strokeWidth="2.6" />
        <polygon points="-9,-10 -5,-22 -1,-10" fill="#FDE047" />
        <polygon points="1,-10 5,-22 9,-10" fill="#FDE047" />
        <circle cx="-6" cy="0" r="3.4" fill="#FEF08A" />
        <circle cx="6" cy="0" r="3.4" fill="#FEF08A" />
        <path d="M -7 9 L -3 6 L 0 9 L 3 6 L 7 9" fill="none" stroke="#FEF9C3" strokeWidth="2" />
      </g>
    );
  }
  if (enemyStyle === 'void_titan') {
    return (
      <g>
        <circle r="23" fill="#1E1B4B" stroke={color || '#A855F7'} strokeWidth="3.2" />
        <polygon points="-18,-18 -24,-28 -8,-21" fill="#C084FC" />
        <polygon points="18,-18 24,-28 8,-21" fill="#C084FC" />
        <circle cx="0" cy="-2" r="9.5" fill="#FDF4FF" stroke="#4C1D95" strokeWidth="2" />
        <circle cx="0" cy="-2" r="4.5" fill="#DC2626" />
        <rect x="-11" y="10" width="22" height="5" rx="2" fill="#E879F9" />
      </g>
    );
  }
  return (
    <g>
      <ellipse cx="0" cy="4" rx="22" ry="18" fill={color} stroke="#1A2E05" strokeWidth="3" />
      <circle cx="-6" cy="-2" r="5" fill="#FFFFFF" />
      <circle cx="-5" cy="-2" r="2.2" fill="#111827" />
      <circle cx="8" cy="-2" r="4" fill="#FFFFFF" />
      <circle cx="8" cy="-2" r="2" fill="#111827" />
      <path d="M -8 10 Q 0 15 8 10" fill="none" stroke="#1A2E05" strokeWidth="2.5" />
    </g>
  );
}

/** Collectible Gem / Star Crystal */
export function CollectibleGemSvg({ color = '#FACC15' }: { color?: string }) {
  return (
    <g>
      <polygon points="0,-13 11,0 0,13 -11,0" fill={color} stroke="#78350F" strokeWidth="2" />
      <polygon points="0,-7 6,0 0,7 -6,0" fill="#FEF9C3" opacity="0.7" />
    </g>
  );
}

/** Exit Dimension Portal */
export function ExitPortalSvg({ color = '#38BDF8' }: { color?: string }) {
  return (
    <g>
      <ellipse cx="0" cy="0" rx="18" ry="28" fill="#0F172A" stroke={color} strokeWidth="4" />
      <ellipse cx="0" cy="0" rx="10" ry="18" fill={color} opacity="0.75" />
      <ellipse cx="0" cy="0" rx="4" ry="9" fill="#FFFFFF" opacity="0.9" />
    </g>
  );
}

/** Victorian Stone Tower Bridge Tower (`env_TowerFull`) */
export function VictorianTowerSvg({
  color = '#C7B89A',
  selected = false,
  showGizmos = true,
}: {
  color?: string;
  selected?: boolean;
  showGizmos?: boolean;
}) {
  return (
    <g>
      {/* Left/Right spires */}
      <polygon points="-46,-132 -32,-176 -18,-132" fill="#6F7D85" stroke="#454E54" strokeWidth="1.5" />
      <polygon points="18,-132 32,-176 46,-132" fill="#6F7D85" stroke="#454E54" strokeWidth="1.5" />
      {/* Center pointed roof */}
      <polygon points="-28,-128 0,-188 28,-128" fill="#768792" stroke="#454E54" strokeWidth="1.5" />
      {/* Main stone body */}
      <rect x="-48" y="-128" width="96" height="260" fill={color} stroke="#6E634F" strokeWidth="2" />
      {/* Turret side columns */}
      <rect x="-56" y="-134" width="22" height="266" fill={color} stroke="#6E634F" strokeWidth="1.8" />
      <rect x="34" y="-134" width="22" height="266" fill={color} stroke="#6E634F" strokeWidth="1.8" />
      {/* Horizontal stone bands */}
      <rect x="-58" y="-92" width="116" height="8" fill="#A99B80" stroke="#6E634F" strokeWidth="1.2" />
      <rect x="-58" y="-32" width="116" height="8" fill="#A99B80" stroke="#6E634F" strokeWidth="1.2" />
      <rect x="-58" y="34" width="116" height="8" fill="#A99B80" stroke="#6E634F" strokeWidth="1.2" />
      {/* Arched Gothic windows */}
      {[-74, -14].map((wy) => (
        <g key={wy}>
          <path d={`M -16 ${wy + 20} L -16 ${wy} Q 0 ${wy - 14} 16 ${wy} L 16 ${wy + 20} Z`} fill="#5B5346" />
          <path d={`M -11 ${wy + 18} L -11 ${wy + 2} Q 0 ${wy - 8} 11 ${wy + 2} L 11 ${wy + 18} Z`} fill="#7A94A3" opacity="0.65" />
        </g>
      ))}
      {/* Large bottom bridge arch */}
      <path d="M -26 132 L -26 78 Q 0 48 26 78 L 26 132 Z" fill="#4E483E" />
      {selected && showGizmos && (
        <rect x="-60" y="-190" width="120" height="325" fill="none" stroke="#38BDF8" strokeDasharray="5 3" strokeWidth="1.8" />
      )}
    </g>
  );
}

/** Ornate Glowing Cyan-Blue Iron Bridge Platform (`env_PlatformBridge` & `env_PlatformTop`) */
export function CyanBridgePlatformSvg({
  variant = 'bridge',
  color = '#19D3E6',
  width = 210,
  selected = false,
  showGizmos = true,
  polygonCollider = true,
  isTrigger = false,
}: {
  variant?: 'bridge' | 'top';
  color?: string;
  width?: number;
  selected?: boolean;
  showGizmos?: boolean;
  polygonCollider?: boolean;
  isTrigger?: boolean;
}) {
  const hw = width / 2;
  return (
    <g>
      {/* Ornate underside curved iron bracket */}
      <path
        d={`M ${-hw + 12} 10 Q ${-hw * 0.45} 48 ${-hw * 0.1} 12 Q ${hw * 0.45} 48 ${hw - 12} 10 Z`}
        fill="#087E8B"
        stroke="#043940"
        strokeWidth="2"
      />
      {/* Diagonal lattice braces */}
      {variant === 'bridge' && (
        <g stroke={color} strokeWidth="2.4" opacity="0.92">
          <line x1={-hw + 16} y1="-26" x2={hw - 16} y2="-26" />
          <line x1={-hw + 20} y1="-26" x2={-hw + 42} y2="0" />
          <line x1={-hw + 42} y1="-26" x2={-hw + 20} y2="0" />
          <line x1={-hw + 64} y1="-26" x2={-hw + 88} y2="0" />
          <line x1={-hw + 88} y1="-26" x2={-hw + 64} y2="0" />
          <line x1={hw - 64} y1="-26" x2={hw - 88} y2="0" />
          <line x1={hw - 88} y1="-26" x2={hw - 64} y2="0" />
          <line x1={hw - 20} y1="-26" x2={hw - 42} y2="0" />
          <line x1={hw - 42} y1="-26" x2={hw - 20} y2="0" />
          <line x1={-hw + 16} y1="-26" x2={-hw + 16} y2="0" strokeWidth="3.2" />
          <line x1={hw - 16} y1="-26" x2={hw - 16} y2="0" strokeWidth="3.2" />
        </g>
      )}
      {/* Top glowing steel beam */}
      <rect x={-hw} y="-6" width={width} height="16" rx="4" fill={color} stroke="#05414A" strokeWidth="2.2" />
      <rect x={-hw + 4} y="-4" width={width - 8} height="5" rx="2" fill="#A5F3FC" opacity="0.82" />
      {selected && showGizmos && (
        <rect
          x={-hw - 4}
          y={variant === 'bridge' ? -30 : -10}
          width={width + 8}
          height={variant === 'bridge' ? 68 : 44}
          fill="none"
          stroke={isTrigger ? '#FACC15' : polygonCollider ? '#86EFAC' : '#38BDF8'}
          strokeWidth="1.6"
        />
      )}
    </g>
  );
}

/** Giant Purple Metallic UFO Platform (`env_PlatformUfo`) with exact green Polygon Collider 2D mesh! */
export function UfoPlatformSvg({
  tint = '#FFFFFF',
  showLegs = true,
  selected = false,
  showGizmos = true,
  polygonCollider = true,
  isTrigger = false,
  colliderVertices,
  idPrefix = 'ufo',
}: {
  tint?: string;
  showLegs?: boolean;
  selected?: boolean;
  showGizmos?: boolean;
  polygonCollider?: boolean;
  isTrigger?: boolean;
  colliderVertices?: { x: number; y: number }[];
  idPrefix?: string;
}) {
  const hullStroke = isTrigger ? '#FACC15' : '#86EFAC';
  const defaultVerts = [
    { x: -272, y: 6 },
    { x: -170, y: -28 },
    { x: -96, y: -58 },
    { x: 0, y: -60 },
    { x: 96, y: -58 },
    { x: 170, y: -28 },
    { x: 272, y: 6 },
    { x: 250, y: 24 },
    { x: 128, y: 44 },
    { x: 0, y: 46 },
    { x: -128, y: 44 },
    { x: -250, y: 24 },
  ];
  const verts = colliderVertices && colliderVertices.length >= 3 ? colliderVertices : defaultVerts;
  const polyPoints = verts.map((v) => `${v.x},${v.y}`).join(' ');

  return (
    <g>
      <defs>
        <linearGradient id={`${idPrefix}-hull`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9A8EB3" />
          <stop offset="48%" stopColor="#6E6188" />
          <stop offset="100%" stopColor="#3B334C" />
        </linearGradient>
        <radialGradient id={`${idPrefix}-glow`} cx="45%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#A7FFEB" />
          <stop offset="55%" stopColor="#22F7D6" />
          <stop offset="100%" stopColor="#0891B2" />
        </radialGradient>
      </defs>

      {/* Sleek metallic landing legs (`env_UfoLegs`) */}
      {showLegs && (
        <g fill="#4E4561" stroke="#231D2E" strokeWidth="2.2">
          {/* Far outer left leg */}
          <path d="M -180 28 L -212 96 L -200 98 L -162 32 Z" />
          <ellipse cx="-208" cy="99" rx="14" ry="4" fill="#6D6380" />
          {/* Inner left leg */}
          <path d="M -112 34 L -128 96 L -118 98 L -98 36 Z" />
          <ellipse cx="-124" cy="99" rx="11" ry="3.5" fill="#6D6380" />
          {/* Inner right leg */}
          <path d="M 112 34 L 128 96 L 118 98 L 98 36 Z" />
          <ellipse cx="124" cy="99" rx="11" ry="3.5" fill="#6D6380" />
          {/* Far outer right leg */}
          <path d="M 180 28 L 212 96 L 200 98 L 162 32 Z" />
          <ellipse cx="208" cy="99" rx="14" ry="4" fill="#6D6380" />
        </g>
      )}

      {/* Lower dark armored saucer belly */}
      <path
        d="M -255 18 Q -150 48 0 48 Q 150 48 255 18 L 270 10 Q 150 24 0 24 Q -150 24 -270 10 Z"
        fill="#393047"
        stroke="#1C1724"
        strokeWidth="2.4"
      />

      {/* Main wide purple saucer hull */}
      <path
        d="M -276 8 C -276 -8, -210 -22, -162 -30 C -118 -50, -64 -62, 0 -62 C 64 -62, 118 -50, 162 -30 C 210 -22, 276 -8, 276 8 C 240 22, 130 28, 0 28 C -130 28, -240 22, -276 8 Z"
        fill={`url(#${idPrefix}-hull)`}
        stroke="#221C2C"
        strokeWidth="2.8"
      />

      {/* Optional tint overlay when Inspector Color != white */}
      {tint.toLowerCase() !== '#ffffff' && (
        <path
          d="M -276 8 C -276 -8, -210 -22, -162 -30 C -118 -50, -64 -62, 0 -62 C 64 -62, 118 -50, 162 -30 C 210 -22, 276 -8, 276 8 C 240 22, 130 28, 0 28 C -130 28, -240 22, -276 8 Z"
          fill={tint}
          opacity="0.28"
          pointerEvents="none"
        />
      )}

      {/* Metallic rim specular highlight */}
      <path d="M -262 2 C -150 14, 150 14, 262 2" fill="none" stroke="#C9BFE0" strokeWidth="2.4" opacity="0.55" />
      <path d="M -112 -48 C -45 -58, 45 -58, 112 -48" fill="none" stroke="#E0D8F0" strokeWidth="2.5" opacity="0.45" />

      {/* Glowing Cyan-Mint Porthole Windows */}
      <ellipse cx="-142" cy="-22" rx="22" ry="12" transform="rotate(-10 -142 -22)" fill={`url(#${idPrefix}-glow)`} stroke="#2E263D" strokeWidth="3" />
      <ellipse cx="-78" cy="-30" rx="10" ry="7" fill={`url(#${idPrefix}-glow)`} stroke="#2E263D" strokeWidth="2.5" />
      <ellipse cx="0" cy="-22" rx="26" ry="20" fill={`url(#${idPrefix}-glow)`} stroke="#2E263D" strokeWidth="3.5" />
      <ellipse cx="-6" cy="-28" rx="9" ry="5" fill="#FFFFFF" opacity="0.5" />
      <ellipse cx="78" cy="-30" rx="10" ry="7" fill={`url(#${idPrefix}-glow)`} stroke="#2E263D" strokeWidth="2.5" />
      <ellipse cx="142" cy="-22" rx="22" ry="12" transform="rotate(10 142 -22)" fill={`url(#${idPrefix}-glow)`} stroke="#2E263D" strokeWidth="3" />

      {/* Unity Polygon Collider 2D Green Triangulation Mesh Gizmo */}
      {selected && showGizmos && polygonCollider && (
        <g fill="none" stroke={hullStroke} strokeWidth="1.25" strokeDasharray={isTrigger ? '5 3' : undefined} opacity="0.92" pointerEvents="none">
          <polygon points={polyPoints} />
          {/* Internal triangulation edges */}
          {verts.slice(1, -1).map((v, i) => (
            <line key={i} x1={verts[0].x} y1={verts[0].y} x2={v.x} y2={v.y} opacity="0.6" />
          ))}
          <rect x="-284" y="-66" width="568" height="122" stroke="#60A5FA" strokeWidth="1" opacity="0.55" />
        </g>
      )}
    </g>
  );
}

/** Green olive health medkit icon for bottom-left of `#Game` view */
export function HealthCrateHudIcon({ hpPercent = 100 }: { hpPercent?: number }) {
  return (
    <g transform="translate(-318 148)">
      <rect x="-26" y="-20" width="52" height="40" rx="8" fill="#6F8C58" stroke="#2D3B23" strokeWidth="3" />
      <rect x="-12" y="-28" width="24" height="10" rx="4" fill="none" stroke="#2D3B23" strokeWidth="4" />
      <rect x="-14" y="-5" width="28" height="10" rx="2" fill="#2D3B23" opacity="0.4" />
      <rect x="-5" y="-14" width="10" height="28" rx="2" fill="#2D3B23" opacity="0.4" />
      {/* Mini health fill bar */}
      <rect x="-20" y="23" width="40" height="5" rx="2" fill="#1F2937" />
      <rect x="-19" y="24" width={Math.max(0, Math.min(38, (hpPercent / 100) * 38))} height="3" rx="1.5" fill={hpPercent > 40 ? '#22C55E' : '#EF4444'} />
    </g>
  );
}

/** Bottom-right Unity Inspector checkerboard asset Preview */
export function AssetPreviewBox({ node }: { node: Scene2DNode | null }) {
  if (!node) return null;
  return (
    <div className="border-t border-[#242424] bg-[#2D2D2D] flex flex-col shrink-0">
      <div className="px-2 py-0.5 text-[10px] font-semibold text-[#D4D4D4] border-b border-[#222222] flex items-center justify-between">
        <span>Preview</span>
        <span className="text-[9px] text-[#9E9E9E] truncate max-w-[160px]">{node.spriteName || node.name}</span>
      </div>
      <div
        className="h-[118px] relative overflow-hidden flex items-center justify-center"
        style={{
          backgroundImage:
            'linear-gradient(45deg, #3C3C3C 25%, transparent 25%), linear-gradient(-45deg, #3C3C3C 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #3C3C3C 75%), linear-gradient(-45deg, transparent 75%, #3C3C3C 75%)',
          backgroundSize: '14px 14px',
          backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0px',
          backgroundColor: '#2B2B2B',
        }}
      >
        <svg viewBox="-160 -70 320 140" className="w-full h-full">
          {node.kind === 'ufo_platform' ? (
            <g transform="translate(0 6) scale(0.45)">
              <UfoPlatformSvg tint={node.color || '#FFFFFF'} showLegs idPrefix="prev-ufo" />
            </g>
          ) : node.kind === 'bridge' ? (
            <g transform="translate(0 8) scale(0.95)">
              <CyanBridgePlatformSvg variant="bridge" color={node.color || '#19D3E6'} width={180} />
            </g>
          ) : node.kind === 'platform' ? (
            <g transform="translate(0 4) scale(0.95)">
              <CyanBridgePlatformSvg variant="top" color={node.color || '#16C6D8'} width={180} />
            </g>
          ) : node.kind === 'tower' ? (
            <g transform="translate(0 14) scale(0.32)">
              <VictorianTowerSvg color={node.color || '#C7B89A'} />
            </g>
          ) : node.kind === 'enemy' ? (
            <g transform="scale(1.1)">
              <ellipse cx="0" cy="4" rx="36" ry="18" fill={node.color || '#84CC16'} stroke="#1A2E05" strokeWidth="3" />
              <path d="M -20 0 Q 0 -30 20 0 Z" fill="#67E8F9" stroke="#155E75" strokeWidth="2.5" opacity="0.85" />
              <circle cx="-12" cy="5" r="5" fill="#1F2937" />
              <circle cx="12" cy="5" r="5" fill="#1F2937" />
            </g>
          ) : (
            <g transform="scale(0.58)">
              <rect x="-46" y="-12" width="76" height="24" rx="8" fill="#2A2320" stroke="#111" strokeWidth="3" />
              <path d="M -30 -44 C -40 -14, -42 28, -24 52 C -8 66, 22 64, 34 46 C 46 24, 38 -22, 26 -48 C 12 -66, -18 -66, -30 -44 Z" fill={node.color || '#C79B74'} stroke="#4A2F1B" strokeWidth="3.5" />
              <ellipse cx="-6" cy="-16" rx="10" ry="12" fill="#FFFFFF" stroke="#111" strokeWidth="2" />
              <circle cx="-4" cy="-15" r="3.5" fill="#111" />
              <ellipse cx="14" cy="-18" rx="4" ry="6" fill="#111" />
              <path d="M 0 -2 C -14 -8, -28 8, -36 -4 C -24 4, -12 4, 0 -2 C 12 4, 24 4, 36 -4 C 28 8, 14 -8, 0 -2 Z" fill="#171412" />
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}

export function SpikesHazard2DSvg({ color = '#94A3B8' }: { color?: string }) {
  return (
    <g>
      <rect x="-26" y="-4" width="52" height="7" rx="2" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
      {[-22, -11, 0, 11].map((sx, i) => (
        <polygon
          key={i}
          points={`${sx},-4 ${sx + 5.5},-20 ${sx + 11},-4`}
          fill={color}
          stroke="#0F172A"
          strokeWidth="1.5"
        />
      ))}
    </g>
  );
}

export function BuzzSawHazard2DSvg({ rot = 0 }: { rot?: number }) {
  return (
    <g>
      <rect x="-22" y="10" width="44" height="7" rx="3" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
      <g transform={`rotate(${rot})`}>
        {Array.from({ length: 8 }).map((_, i) => (
          <polygon
            key={i}
            points="-4,-15 0,-23 4,-15"
            fill="#E2E8F0"
            stroke="#0F172A"
            strokeWidth="1.3"
            transform={`rotate(${i * 45})`}
          />
        ))}
        <circle r="15" fill="#CBD5E1" stroke="#0F172A" strokeWidth="2" />
        <circle r="6" fill="#EF4444" stroke="#0F172A" strokeWidth="1.5" />
      </g>
    </g>
  );
}

export function CrateObstacle2DSvg({ color = '#D97706' }: { color?: string }) {
  return (
    <g>
      <rect x="-17" y="-34" width="34" height="34" rx="4" fill={color} stroke="#1C1917" strokeWidth="2" />
      <line x1="-15" y1="-32" x2="15" y2="-2" stroke="#1C1917" strokeWidth="2" />
      <line x1="15" y1="-32" x2="-15" y2="-2" stroke="#1C1917" strokeWidth="2" />
      <rect x="-13" y="-20" width="26" height="8" rx="2" fill="#EF4444" opacity="0.85" />
    </g>
  );
}

