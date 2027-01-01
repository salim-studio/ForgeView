import { StrategyLevelSpec } from '../types/strategy';

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface ArcProjectile {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  progress: number; // 0..1
  speed: number;
  arcHeight: number;
  color: string;
  kind: 'cannonball' | 'arrow' | 'fireball' | 'frost' | 'mortar' | 'bolt';
}

export function hashRand(i: number, seed = 17): number {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * High-craft SVG <defs> providing painterly stone ashlar masonry patterns,
 * timber plank grain, beveled gold/obsidian/arcane gradients, atmospheric haze,
 * warm directional sunlight, crisp rim bloom, and grounded contact occlusion.
 */
export function StrategySvgDefs({ prefix }: { prefix: string }) {
  return (
    <defs>
      {/* Volumetric directional golden-hour light wash */}
      <radialGradient id={`${prefix}-sun`} cx="24%" cy="8%" r="88%">
        <stop offset="0%" stopColor="rgba(255,247,214,0.34)" />
        <stop offset="38%" stopColor="rgba(251,191,36,0.08)" />
        <stop offset="100%" stopColor="rgba(10,15,28,0.42)" />
      </radialGradient>

      {/* Painterly cinema edge vignette */}
      <radialGradient id={`${prefix}-vignette`} cx="50%" cy="48%" r="72%">
        <stop offset="52%" stopColor="rgba(0,0,0,0)" />
        <stop offset="85%" stopColor="rgba(6,10,20,0.28)" />
        <stop offset="100%" stopColor="rgba(4,7,15,0.58)" />
      </radialGradient>

      {/* Soft mist band gradient for atmospheric depth separation */}
      <linearGradient id={`${prefix}-mist`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="rgba(226,232,240,0)" />
        <stop offset="50%" stopColor="rgba(226,232,240,0.18)" />
        <stop offset="100%" stopColor="rgba(226,232,240,0)" />
      </linearGradient>

      {/* Lit limestone & shadowed slate material ramps */}
      <linearGradient id={`${prefix}-stone`} x1="0" y1="0" x2="0.15" y2="1">
        <stop offset="0%" stopColor="#FAF6EA" />
        <stop offset="28%" stopColor="#E4DCCB" />
        <stop offset="72%" stopColor="#A8A194" />
        <stop offset="100%" stopColor="#655F56" />
      </linearGradient>

      <linearGradient id={`${prefix}-darkstone`} x1="0" y1="0" x2="0.1" y2="1">
        <stop offset="0%" stopColor="#7B8AA1" />
        <stop offset="35%" stopColor="#475569" />
        <stop offset="75%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#090E1A" />
      </linearGradient>

      <linearGradient id={`${prefix}-wood`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#D97706" />
        <stop offset="35%" stopColor="#9A3412" />
        <stop offset="100%" stopColor="#3B1506" />
      </linearGradient>

      <linearGradient id={`${prefix}-gold`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="28%" stopColor="#FDE047" />
        <stop offset="68%" stopColor="#D97706" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>

      <linearGradient id={`${prefix}-elixir`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDF4FF" />
        <stop offset="38%" stopColor="#E879F9" />
        <stop offset="74%" stopColor="#A21CAF" />
        <stop offset="100%" stopColor="#3B0764" />
      </linearGradient>

      <linearGradient id={`${prefix}-arcane`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F0F9FF" />
        <stop offset="40%" stopColor="#38BDF8" />
        <stop offset="78%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#1E3A8A" />
      </linearGradient>

      <linearGradient id={`${prefix}-roof-royal`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#60A5FA" />
        <stop offset="36%" stopColor="#2563EB" />
        <stop offset="74%" stopColor="#1E3A8A" />
        <stop offset="100%" stopColor="#0B132B" />
      </linearGradient>

      <linearGradient id={`${prefix}-roof-crimson`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#F87171" />
        <stop offset="36%" stopColor="#DC2626" />
        <stop offset="74%" stopColor="#7F1D1D" />
        <stop offset="100%" stopColor="#2A0505" />
      </linearGradient>

      <linearGradient id={`${prefix}-ray`} x1="0" y1="0" x2="0.4" y2="1">
        <stop offset="0%" stopColor="rgba(255,244,204,0.22)" />
        <stop offset="55%" stopColor="rgba(253,224,71,0.06)" />
        <stop offset="100%" stopColor="rgba(254,243,199,0)" />
      </linearGradient>

      {/* Procedural stone masonry seam pattern */}
      <pattern id={`${prefix}-masonry`} width="16" height="10" patternUnits="userSpaceOnUse">
        <rect width="16" height="10" fill="none" />
        <path d="M 0 5 L 16 5 M 8 0 L 8 5 M 0 5 L 0 10 M 16 5 L 16 10" stroke="rgba(15,23,42,0.18)" strokeWidth="0.7" />
        <line x1="0" y1="1" x2="16" y2="1" stroke="rgba(255,255,255,0.12)" strokeWidth="0.5" />
      </pattern>

      {/* Astra 6.3 Multi-stage luminous bloom filter */}
      <filter id={`${prefix}-glow`} x="-75%" y="-75%" width="250%" height="250%">
        <feGaussianBlur stdDeviation="2.2" result="b1" />
        <feGaussianBlur stdDeviation="5.5" result="b2" />
        <feGaussianBlur stdDeviation="11.0" result="b3" />
        <feMerge>
          <feMergeNode in="b3" />
          <feMergeNode in="b2" />
          <feMergeNode in="b1" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>

      {/* Grounded painterly contact shadow */}
      <filter id={`${prefix}-shadow`} x="-35%" y="-35%" width="170%" height="185%">
        <feDropShadow dx="0" dy="4" stdDeviation="3.4" floodColor="#020617" floodOpacity="0.62" />
      </filter>
    </defs>
  );
}

/**
 * Astra 6.3 Multi-layer diagonal crepuscular god rays with crisp specular streaks.
 */
export function GodRaysOverlay({ width, height, prefix }: { width: number; height: number; prefix: string }) {
  return (
    <g pointerEvents="none" opacity="0.78">
      <polygon points={`${width * 0.04},0 ${width * 0.22},0 ${width * 0.44},${height} ${width * 0.14},${height}`} fill={`url(#${prefix}-ray)`} />
      <polygon points={`${width * 0.30},0 ${width * 0.45},0 ${width * 0.68},${height} ${width * 0.49},${height}`} fill={`url(#${prefix}-ray)`} />
      <polygon points={`${width * 0.56},0 ${width * 0.64},0 ${width * 0.84},${height} ${width * 0.72},${height}`} fill={`url(#${prefix}-ray)`} opacity="0.65" />
      <line x1={width * 0.14} y1={0} x2={width * 0.32} y2={height} stroke="rgba(255, 250, 224, 0.08)" strokeWidth="2.5" />
      <line x1={width * 0.39} y1={0} x2={width * 0.61} y2={height} stroke="rgba(255, 250, 224, 0.07)" strokeWidth="2" />
    </g>
  );
}

/**
 * Layered atmospheric mist strips that separate distant mountains from foreground combat.
 */
export function AtmosphericMistBands({
  width,
  y,
  height = 56,
  prefix,
  time = 0,
}: {
  width: number;
  y: number;
  height?: number;
  prefix: string;
  time?: number;
}) {
  const drift = Math.sin(time * 0.4) * 18;
  return (
    <g pointerEvents="none">
      <rect x={-30 + drift} y={y} width={width + 60} height={height} fill={`url(#${prefix}-mist)`} />
    </g>
  );
}

/**
 * Painterly multi-tiered pine tree with directional sunlight rim, snow/emerald highlights & shadow.
 */
export function FantasyPineTree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="2" cy="14" rx="16" ry="5.5" fill="rgba(2,6,23,0.44)" />
      <path d="M -3 13 L -2.2 1 L 2.2 1 L 3 13 Z" fill="#3B1A08" stroke="#1E0E04" strokeWidth="0.6" />
      <polygon points="-16,5 0,-13 16,5" fill="#053B2C" stroke="#022019" strokeWidth="1" />
      <polygon points="-13,-4 0,-22 13,-4" fill="#065F46" stroke="#022C22" strokeWidth="0.9" />
      <polygon points="-10,-13 0,-30 10,-13" fill="#0D9488" stroke="#064E3B" strokeWidth="0.85" />
      <polygon points="-6,-19 0,-33 6,-19" fill="#10B981" stroke="#064E3B" strokeWidth="0.7" />
      {/* Sunlit left rim edge */}
      <polygon points="-11,-5 0,-22 -2,-5" fill="#6EE7B7" opacity="0.22" />
      <polygon points="-8,-13 0,-30 -1,-13" fill="#A7F3D0" opacity="0.34" />
      <polygon points="-4,-20 0,-33 0,-20" fill="#ECFDF5" opacity="0.45" />
    </g>
  );
}

/**
 * Rich multi-canopy medieval oak tree with warm backlit leaf clusters & textured bark.
 */
export function FantasyOakTree({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="2" cy="14" rx="19" ry="6.2" fill="rgba(2,6,23,0.44)" />
      <path d="M -5 13 Q -2 6 -6 -1 L 6 -1 Q 2 6 5 13 Z" fill="#4A2511" stroke="#231107" strokeWidth="0.8" />
      <line x1="-1.5" y1="2" x2="-1" y2="11" stroke="#78350F" strokeWidth="0.9" opacity="0.6" />
      {/* Deep canopy shadow lobes */}
      <circle cx="-11" cy="-2" r="10.5" fill="#0D3B22" />
      <circle cx="11" cy="-1" r="10.5" fill="#14532D" />
      <circle cx="0" cy="-11" r="13" fill="#15803D" />
      {/* Warm golden-green sunlit leaf crowns */}
      <circle cx="-6" cy="-13" r="8" fill="#22C55E" opacity="0.55" />
      <circle cx="-9" cy="-15" r="4.5" fill="#BBF7D0" opacity="0.42" />
      <circle cx="5" cy="-7" r="5" fill="#4ADE80" opacity="0.36" />
      <circle cx="1" cy="-18" r="4" fill="#FEF08A" opacity="0.22" />
    </g>
  );
}

/**
 * Ancient chiseled stone obelisk / ruin pillar with glowing inlaid fantasy rune & moss tufts.
 */
export function AncientRuinPillar({ x, y, scale = 1, glow }: { x: number; y: number; scale?: number; glow?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="1" cy="11" rx="12" ry="4.6" fill="rgba(2,6,23,0.42)" />
      <rect x="-9" y="6" width="18" height="5" rx="1" fill="#475569" stroke="#0F172A" strokeWidth="1.1" />
      <rect x="-7.5" y="-15" width="15" height="22" rx="1.5" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.2" />
      <rect x="-7.5" y="-15" width="5" height="22" fill="#CBD5E1" opacity="0.45" />
      <polygon points="-9.5,-15 0,-21 9.5,-15" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.1" />
      <path d="M 0 -11 L 3.4 -6 L 0 3 L -3.4 -6 Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.6" filter={glow} />
      <ellipse cx="6" cy="8" rx="4.5" ry="2.4" fill="#15803D" opacity="0.9" />
      <ellipse cx="-6" cy="7" rx="3" ry="1.8" fill="#16A34A" opacity="0.75" />
    </g>
  );
}

/**
 * Prismatic faceted glowing crystal cluster rising from mossy basalt rock.
 */
export function ArcaneCrystalCluster({
  x,
  y,
  scale = 1,
  color = '#38BDF8',
  glow,
}: {
  x: number;
  y: number;
  scale?: number;
  color?: string;
  glow?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="7" rx="13.5" ry="5" fill="rgba(2,6,23,0.42)" />
      <circle cx="0" cy="-6" r="16" fill={color} opacity="0.18" />
      <polygon points="-12,6 -6,-5 6,-4 12,6" fill="#334155" stroke="#0F172A" strokeWidth="1.1" />
      <g filter={glow}>
        <polygon points="-6,3 -11,-10 -2,-13 1,3" fill={color} stroke="#0F172A" strokeWidth="0.9" opacity="0.94" />
        <polygon points="-2,3 2,-19 8,-9 4,3" fill="#F0F9FF" stroke="#0F172A" strokeWidth="0.95" />
        <polygon points="2,-19 8,-9 4,3 2,-5" fill={color} opacity="0.55" />
        <polygon points="3,3 9,-8 12,-2 7,4" fill={color} stroke="#0F172A" strokeWidth="0.9" opacity="0.9" />
      </g>
      <circle cx="2" cy="-16" r="1.4" fill="#FFFFFF" opacity="0.95" />
    </g>
  );
}

/**
 * Wrought-iron medieval street lantern / flame brazier with warm ambient glow halo.
 */
export function MedievalLanternPost({ x, y, time, glow }: { x: number; y: number; time: number; glow?: string }) {
  const pulse = 1 + Math.sin(time * 7 + x) * 0.14;
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="10" rx="5.5" ry="2.4" fill="rgba(2,6,23,0.44)" />
      <rect x="-1.4" y="-14" width="2.8" height="24" rx="0.8" fill="#1E293B" stroke="#0F172A" strokeWidth="0.6" />
      <path d="M 0 -13 L 7 -13 L 7 -9" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="7" cy="-5" r={16 * pulse} fill="rgba(251,191,36,0.14)" />
      <circle cx="7" cy="-5" r={9 * pulse} fill="rgba(251,146,60,0.28)" />
      <rect x="4" y="-8.5" width="6" height="6.8" rx="1.5" fill="#FEF08A" stroke="#78350F" strokeWidth="0.9" filter={glow} />
      <line x1="7" y1="-8.5" x2="7" y2="-1.7" stroke="#92400E" strokeWidth="0.6" opacity="0.65" />
    </g>
  );
}

/**
 * Biome-aware drifting embers, frost crystals, luminous dust motes & golden fireflies.
 */
export function AmbientAtmosphere({
  width,
  height,
  level,
  time,
  count = 22,
}: {
  width: number;
  height: number;
  level: StrategyLevelSpec;
  time: number;
  count?: number;
}) {
  const style = level.vfx.style.toLowerCase();
  const isEmber = style.includes('fire') || style.includes('ember') || style.includes('plasma') || style.includes('lava');
  const isFrost = style.includes('ice') || style.includes('frost') || style.includes('snow');

  return (
    <g pointerEvents="none">
      {Array.from({ length: count }).map((_, i) => {
        const baseX = hashRand(i, 1) * width;
        const baseY = hashRand(i, 2) * height;
        const speed = 7 + hashRand(i, 3) * 18;
        const isFirefly = i % 3 === 0;
        const fill = isEmber ? '#FB923C' : isFrost ? '#E0F2FE' : isFirefly ? '#FEF08A' : '#BAE6FD';
        const size = isFirefly ? 1.8 + hashRand(i, 4) * 1.8 : 1.1 + hashRand(i, 4) * 1.7;
        const x = (baseX + time * speed * (isEmber ? 0.5 : 0.55) + Math.sin(time * 1.15 + i) * 18) % width;
        const y = isEmber
          ? (baseY - time * speed * 1.35 + height * 10) % height
          : (baseY + Math.cos(time * 1.05 + i) * 11 + time * speed * 0.22) % height;
        const opacity = 0.22 + 0.52 * Math.abs(Math.sin(time * 2.0 + i * 1.7));
        return (
          <g key={i} opacity={opacity}>
            {isFirefly && <circle cx={x} cy={y} r={size * 3.1} fill={fill} opacity={0.14} />}
            <circle cx={x} cy={y} r={size} fill={fill} />
          </g>
        );
      })}
    </g>
  );
}

/**
 * Crisp high-contrast floating damage, loot, and combo callouts.
 */
export function FloatingTextLayer({ items }: { items: FloatingText[] }) {
  return (
    <g pointerEvents="none">
      {items.map((it) => {
        const progress = 1 - it.life / it.maxLife;
        const y = it.y - progress * 30;
        const opacity = Math.max(0, Math.min(1, (1 - progress) * 1.55));
        const sc = it.scale ?? 1;
        return (
          <text
            key={it.id}
            x={it.x}
            y={y}
            textAnchor="middle"
            fill={it.color}
            stroke="#020617"
            strokeWidth={3.6}
            strokeLinejoin="round"
            paintOrder="stroke"
            fontSize={12.5 * sc}
            fontWeight={800}
            opacity={opacity}
            className="font-code"
          >
            {it.text}
          </text>
        );
      })}
    </g>
  );
}

/**
 * Cinematic comet-tailed parabolic projectiles with ground shadows, motion ribbons & sparks.
 */
export function ArcProjectileLayer({ items, glowFilter }: { items: ArcProjectile[]; glowFilter?: string }) {
  return (
    <g pointerEvents="none">
      {items.map((p) => {
        const t = Math.max(0, Math.min(1, p.progress));
        const gx = p.x1 + (p.x2 - p.x1) * t;
        const gy = p.y1 + (p.y2 - p.y1) * t;
        const arc = Math.sin(t * Math.PI) * p.arcHeight;
        const py = gy - arc;

        // Compute trailing position for silky motion ribbon
        const tPrev = Math.max(0, t - 0.14);
        const tx = p.x1 + (p.x2 - p.x1) * tPrev;
        const ty = p.y1 + (p.y2 - p.y1) * tPrev - Math.sin(tPrev * Math.PI) * p.arcHeight;
        const angle = (Math.atan2(py - ty, gx - tx) * 180) / Math.PI;

        return (
          <g key={p.id}>
            <ellipse
              cx={gx}
              cy={gy + 6}
              rx={p.kind === 'mortar' || p.kind === 'cannonball' ? 7 : 4.2}
              ry={2.6}
              fill="rgba(2,6,23,0.34)"
            />
            {/* Astra 6.3 Dual-Pass Comet Vapor & Spark Ribbon Trail */}
            <line
              x1={tx}
              y1={ty}
              x2={gx}
              y2={py}
              stroke={p.kind === 'fireball' || p.kind === 'mortar' ? '#FB923C' : p.kind === 'frost' ? '#7DD3FC' : p.color}
              strokeWidth={p.kind === 'fireball' || p.kind === 'mortar' ? 6.5 : 3.4}
              strokeLinecap="round"
              opacity={0.34}
            />
            <line
              x1={(tx + gx) * 0.5}
              y1={(ty + py) * 0.5}
              x2={gx}
              y2={py}
              stroke="#FFFFFF"
              strokeWidth={p.kind === 'fireball' || p.kind === 'mortar' ? 2.2 : 1.2}
              strokeLinecap="round"
              opacity={0.55}
            />
            {p.kind === 'arrow' ? (
              <g transform={`translate(${gx} ${py}) rotate(${angle})`} filter={glowFilter}>
                <line x1="-13" y1="0" x2="8" y2="0" stroke="#78350F" strokeWidth="2.3" strokeLinecap="round" />
                <polygon points="-14,0 -8,-3.5 -8,3.5" fill="#FDE047" />
                <polygon points="12,0 5,-3.2 5,3.2" fill="#FFFFFF" />
              </g>
            ) : p.kind === 'fireball' ? (
              <g transform={`translate(${gx} ${py})`} filter={glowFilter}>
                <circle r="12" fill="#DC2626" opacity="0.45" />
                <circle r="7.5" fill="#F97316" />
                <circle r="4.2" fill="#FEF9C3" />
                <circle r="2" fill="#FFFFFF" />
              </g>
            ) : p.kind === 'frost' ? (
              <g transform={`translate(${gx} ${py}) rotate(${t * 420})`} filter={glowFilter}>
                <circle r="9" fill="#38BDF8" opacity="0.25" />
                <polygon points="0,-8.5 5,0 0,8.5 -5,0" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.2" />
                <circle r="2.4" fill="#FFFFFF" />
              </g>
            ) : p.kind === 'mortar' ? (
              <g transform={`translate(${gx} ${py})`} filter={glowFilter}>
                <circle r="10.5" fill="#EA580C" opacity="0.45" />
                <circle r="6" fill="#1E293B" stroke="#FBBF24" strokeWidth="1.6" />
                <circle cx="-1.8" cy="-1.8" r="2.2" fill="#FFFFFF" />
              </g>
            ) : p.kind === 'cannonball' ? (
              <g transform={`translate(${gx} ${py})`}>
                <circle r="6" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.2" />
                <circle cx="-1.8" cy="-1.8" r="2" fill="#FFFFFF" opacity="0.75" />
              </g>
            ) : (
              <g transform={`translate(${gx} ${py}) rotate(${angle})`} filter={glowFilter}>
                <line x1="-14" y1="0" x2="10" y2="0" stroke={p.color} strokeWidth="5.2" strokeLinecap="round" />
                <line x1="-6" y1="0" x2="10" y2="0" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}
