import { ArmyDefinition, ArmyMonster } from '../types/strategy';

/**
 * Museum-grade 2.5D Faction Castle silhouettes with masonry seams, battlements,
 * iron portcullis gates, glowing rose windows, animated flaming braziers,
 * waving heraldic banners, metallic highlights, and brass-rimmed HP gauges.
 */
export function FactionCastle({
  army,
  x,
  y,
  scale = 0.65,
  hpPct,
  time,
  flip = false,
  hpColor = '#22C55E',
}: {
  army: ArmyDefinition;
  x: number;
  y: number;
  scale?: number;
  hpPct: number;
  time: number;
  flip?: boolean;
  hpColor?: string;
}) {
  const wave = Math.sin(time * 5.2) * 2.6;
  const fire = 1 + Math.sin(time * 11 + x) * 0.22;
  const safeHp = Math.max(0, Math.min(1, hpPct));

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      {/* Grounded contact occlusion + soft faction aura */}
      <ellipse cx="0" cy="41" rx="52" ry="13" fill="rgba(2,6,23,0.52)" />
      <ellipse cx="0" cy="39" rx="40" ry="9" fill={army.accentColor} opacity="0.14" />

      <g transform={flip ? 'scale(-1 1)' : undefined}>
        {army.castleStyle === 'scifi' && (
          <g>
            {/* Armored flanking pylons */}
            <rect x="-44" y="-2" width="14" height="42" rx="2.5" fill={army.secondaryColor} stroke="#0F172A" strokeWidth="1.6" />
            <rect x="-42" y="2" width="4" height="36" fill="rgba(255,255,255,0.22)" />
            <rect x="30" y="-2" width="14" height="42" rx="2.5" fill={army.secondaryColor} stroke="#0F172A" strokeWidth="1.6" />
            <rect x="38" y="2" width="4" height="36" fill="rgba(0,0,0,0.25)" />
            {/* Main alloy citadel hull */}
            <rect x="-34" y="-12" width="68" height="52" rx="6" fill={army.armorColor} stroke="#0F172A" strokeWidth="2.2" />
            <rect x="-32" y="-10" width="22" height="48" rx="4" fill="rgba(255,255,255,0.12)" />
            {/* Illuminated energy ribs */}
            <line x1="-26" y1="6" x2="26" y2="6" stroke={army.accentColor} strokeWidth="1.5" opacity="0.65" />
            <line x1="-26" y1="18" x2="26" y2="18" stroke={army.accentColor} strokeWidth="1.2" opacity="0.45" />
            {/* Sloped command spire */}
            <polygon points="-26,-12 -12,-50 12,-50 26,-12" fill={army.primaryColor} stroke="#0F172A" strokeWidth="2" />
            <polygon points="-24,-12 -11,-48 -2,-48 -4,-12" fill="rgba(255,255,255,0.18)" />
            {/* Glowing reactor core */}
            <circle cx="0" cy="-24" r="11" fill="#0F172A" stroke={army.accentColor} strokeWidth="1.6" />
            <circle cx="0" cy="-24" r={7.2 * (0.94 + Math.sin(time * 6) * 0.08)} fill={army.accentColor} />
            <circle cx="-2" cy="-26" r="2.8" fill="#FFFFFF" opacity="0.88" />
            {/* Hangar gate */}
            <path d="M -12 40 L -12 24 L -7 18 L 7 18 L 12 24 L 12 40 Z" fill="#090D16" stroke={army.accentColor} strokeWidth="1.3" />
            {/* Antenna mast */}
            <line x1="0" y1="-50" x2="0" y2="-70" stroke={army.accentColor} strokeWidth="2.8" />
            <circle cx="0" cy="-72" r={4.5 * fire} fill={army.accentColor} opacity="0.32" />
            <circle cx="0" cy="-72" r="3.4" fill="#FFFFFF" />
          </g>
        )}

        {army.castleStyle === 'pyramid' && (
          <g>
            {/* Stepped monumental sandstone pyramid */}
            <polygon points="-50,40 0,-38 50,40" fill={army.primaryColor} stroke="#0F172A" strokeWidth="2.2" />
            <polygon points="-50,40 0,-38 -2,40" fill="rgba(255,255,255,0.18)" />
            <polygon points="0,-38 50,40 -2,40" fill="rgba(15,23,42,0.22)" />
            {/* Stepped masonry terraces */}
            <line x1="-38" y1="22" x2="38" y2="22" stroke="#0F172A" strokeWidth="1.2" opacity="0.45" />
            <line x1="-27" y1="5" x2="27" y2="5" stroke="#0F172A" strokeWidth="1.2" opacity="0.45" />
            <line x1="-16" y1="-12" x2="16" y2="-12" stroke="#0F172A" strokeWidth="1.2" opacity="0.45" />
            {/* Flanking obelisk guards */}
            <polygon points="-46,40 -42,6 -38,40" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.3" />
            <polygon points="38,40 42,6 46,40" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.3" />
            {/* Golden capstone */}
            <polygon points="-9,-23 0,-39 9,-23" fill={army.accentColor} stroke="#78350F" strokeWidth="1.3" />
            <polygon points="-4,-23 0,-38 1,-23" fill="#FFFBEB" opacity="0.65" />
            {/* Shadowed sanctuary entrance */}
            <rect x="-12" y="14" width="24" height="26" fill="#0F172A" stroke={army.accentColor} strokeWidth="1.3" />
            <rect x="-8" y="18" width="16" height="22" fill="#020617" />
          </g>
        )}

        {army.castleStyle === 'dome' && (
          <g>
            {/* Twin soaring minarets */}
            <rect x="-44" y="-18" width="11" height="58" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.5" />
            <rect x="-42" y="-16" width="3.5" height="54" fill="rgba(255,255,255,0.22)" />
            <path d="M -45 -18 Q -38.5 -34 -32 -18 Z" fill={army.accentColor} stroke="#0F172A" strokeWidth="1.2" />
            <rect x="33" y="-18" width="11" height="58" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.5" />
            <path d="M 32 -18 Q 38.5 -34 45 -18 Z" fill={army.accentColor} stroke="#0F172A" strokeWidth="1.2" />
            {/* Main alabaster palace base */}
            <rect x="-35" y="4" width="70" height="36" rx="2" fill={army.armorColor} stroke="#0F172A" strokeWidth="2.1" />
            <rect x="-33" y="6" width="22" height="32" fill="rgba(255,255,255,0.18)" />
            {/* Grand royal dome with sunlit crescent highlight */}
            <path d="M -27 4 A 27 28 0 0 1 27 4 Z" fill={army.primaryColor} stroke="#0F172A" strokeWidth="2" />
            <path d="M -21 2 A 18 22 0 0 1 -2 -18 Q -10 -4 -12 2 Z" fill="rgba(255,255,255,0.24)" />
            <circle cx="0" cy="-29" r="4.2" fill={army.accentColor} stroke="#78350F" strokeWidth="1" />
            {/* Ornate arched gateway */}
            <path d="M -12 40 L -12 22 Q 0 12 12 22 L 12 40 Z" fill="#0F172A" stroke={army.accentColor} strokeWidth="1.4" />
            <rect x="-26" y="16" width="6" height="10" rx="3" fill={army.accentColor} opacity="0.7" />
            <rect x="20" y="16" width="6" height="10" rx="3" fill={army.accentColor} opacity="0.7" />
          </g>
        )}

        {army.castleStyle === 'temple' && (
          <g>
            {/* Lower terraced pavilion */}
            <rect x="-40" y="19" width="80" height="21" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.9" />
            <rect x="-38" y="21" width="24" height="17" fill="rgba(255,255,255,0.18)" />
            {/* Swept pagoda eaves */}
            <path d="M -50 19 Q -28 16 0 2 Q 28 16 50 19 L 44 23 L -44 23 Z" fill={army.primaryColor} stroke="#0F172A" strokeWidth="1.7" />
            <rect x="-26" y="-8" width="52" height="27" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.7" />
            <path d="M -38 -8 Q -18 -12 0 -34 Q 18 -12 38 -8 L 32 -4 L -32 -4 Z" fill={army.secondaryColor} stroke="#0F172A" strokeWidth="1.8" />
            {/* Glowing shrine lanterns */}
            <circle cx="-30" cy="24" r="3" fill={army.accentColor} />
            <circle cx="30" cy="24" r="3" fill={army.accentColor} />
            <rect x="-10" y="22" width="20" height="18" fill="#0F172A" stroke={army.accentColor} strokeWidth="1.2" />
            <circle cx="0" cy="-37" r="4" fill={army.accentColor} />
          </g>
        )}

        {army.castleStyle === 'citadel' && (
          <g>
            {/* Bastion flank towers with battlements */}
            <rect x="-44" y="-24" width="17" height="64" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.8" />
            <rect x="-46" y="-29" width="21" height="7" fill={army.secondaryColor} stroke="#0F172A" strokeWidth="1.4" />
            <rect x="27" y="-24" width="17" height="64" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.8" />
            <rect x="25" y="-29" width="21" height="7" fill={army.secondaryColor} stroke="#0F172A" strokeWidth="1.4" />
            {/* Massive keep wall */}
            <rect x="-36" y="-8" width="72" height="48" rx="1.5" fill={army.armorColor} stroke="#0F172A" strokeWidth="2.1" />
            <rect x="-34" y="-6" width="24" height="44" fill="rgba(255,255,255,0.14)" />
            {/* Central war tower */}
            <rect x="-19" y="-36" width="38" height="32" fill={army.primaryColor} stroke="#0F172A" strokeWidth="1.9" />
            <rect x="-22" y="-42" width="44" height="7" fill={army.secondaryColor} stroke="#0F172A" strokeWidth="1.4" />
            {/* Glowing war rose crest */}
            <circle cx="0" cy="-21" r="6.5" fill="#0F172A" stroke={army.accentColor} strokeWidth="1.5" />
            <circle cx="0" cy="-21" r="4.2" fill={army.accentColor} />
            {/* Iron portcullis gate */}
            <path d="M -12 40 L -12 18 A 12 12 0 0 1 12 18 L 12 40 Z" fill="#090D16" stroke={army.accentColor} strokeWidth="1.5" />
            <line x1="-5" y1="12" x2="-5" y2="40" stroke="#64748B" strokeWidth="1.4" />
            <line x1="0" y1="9" x2="0" y2="40" stroke="#64748B" strokeWidth="1.4" />
            <line x1="5" y1="12" x2="5" y2="40" stroke="#64748B" strokeWidth="1.4" />
            {/* Twin roof flame braziers */}
            <ellipse cx="-36" cy="-32" rx="4.5" ry={6 * fire} fill="#FB923C" opacity="0.88" />
            <ellipse cx="36" cy="-32" rx="4.5" ry={6 * fire} fill="#FB923C" opacity="0.88" />
          </g>
        )}

        {army.castleStyle === 'gothic' && (
          <g>
            {/* Spired flanking gothic turrets */}
            <rect x="-42" y="-20" width="14" height="60" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.7" />
            <rect x="-40" y="-18" width="4.5" height="56" fill="rgba(255,255,255,0.2)" />
            <polygon points="-45,-20 -35,-48 -25,-20" fill={army.primaryColor} stroke="#0F172A" strokeWidth="1.5" />
            <polygon points="-42,-20 -35,-47 -33,-20" fill="rgba(255,255,255,0.22)" />
            <rect x="28" y="-20" width="14" height="60" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.7" />
            <polygon points="25,-20 35,-48 45,-20" fill={army.primaryColor} stroke="#0F172A" strokeWidth="1.5" />
            {/* Main cathedral keep */}
            <rect x="-34" y="0" width="68" height="40" rx="1.5" fill={army.armorColor} stroke="#0F172A" strokeWidth="2.1" />
            <rect x="-32" y="2" width="22" height="36" fill="rgba(255,255,255,0.16)" />
            {/* Soaring central spire */}
            <polygon points="-25,0 0,-44 25,0" fill={army.primaryColor} stroke="#0F172A" strokeWidth="2" />
            <polygon points="-16,0 0,-42 2,0" fill="rgba(255,255,255,0.2)" />
            {/* Stained glass rose window */}
            <circle cx="0" cy="-14" r="6.8" fill="#0F172A" stroke="#FACC15" strokeWidth="1.5" />
            <circle cx="0" cy="-14" r="4.5" fill={army.accentColor} />
            <line x1="0" y1="-19" x2="0" y2="-9" stroke="#0F172A" strokeWidth="0.9" />
            <line x1="-5" y1="-14" x2="5" y2="-14" stroke="#0F172A" strokeWidth="0.9" />
            {/* Portcullis gate */}
            <path d="M -11 40 L -11 18 A 11 11 0 0 1 11 18 L 11 40 Z" fill="#090D16" stroke="#94A3B8" strokeWidth="1.4" />
            <line x1="-4" y1="12" x2="-4" y2="40" stroke="#94A3B8" strokeWidth="1.3" />
            <line x1="4" y1="12" x2="4" y2="40" stroke="#94A3B8" strokeWidth="1.3" />
            {/* Twin warm braziers flanking gate */}
            <ellipse cx="-18" cy="24" rx="3.2" ry={4.8 * fire} fill="#F97316" />
            <ellipse cx="18" cy="24" rx="3.2" ry={4.8 * fire} fill="#F97316" />
          </g>
        )}

        {/* Waving Royal Heraldic Banner with Gold Finial */}
        <rect x="-1.2" y="-70" width="2.4" height="28" fill="#0F172A" />
        <circle cx="0" cy="-71.5" r="2.8" fill="#FACC15" stroke="#78350F" strokeWidth="0.8" />
        <path
          d={`M 1.2 -69 Q 12 ${-67 + wave} 25 -61 Q 12 ${-55 + wave} 1.2 -53 Z`}
          fill={army.primaryColor}
          stroke={army.accentColor}
          strokeWidth="1.1"
        />
        <path
          d={`M 1.2 -63 Q 11 ${-62 + wave * 0.8} 19 -60`}
          fill="none"
          stroke={army.accentColor}
          strokeWidth="1.2"
          opacity="0.8"
        />
      </g>

      {/* Brass-rimmed Castle Health Bar */}
      <rect x="-34" y="-85" width="68" height="7.5" rx="3.5" fill="#090D16" stroke="#CBD5E1" strokeWidth="1" />
      <rect x="-32.5" y="-83.5" width={Math.max(2, safeHp * 65)} height="4.5" rx="2.2" fill={hpColor} />
    </g>
  );
}

/**
 * High-detail articulated Faction Monster Sprites for all 6 archetypes:
 * dragon (ribbed wings + flame breath), walker (armored mech), serpent (coiled coils),
 * golem (rune fissures), titan / behemoth (crowned colossus + war blade).
 */
export function FactionMonsterSprite({
  monster,
  scale = 0.72,
  dir = 1,
  time,
}: {
  monster: ArmyMonster;
  scale?: number;
  dir?: 1 | -1;
  time: number;
}) {
  const wing = Math.sin(time * 10.5) * 9;
  const breath = 0.9 + Math.sin(time * 8) * 0.25;
  return (
    <g transform={`scale(${scale * dir} ${scale})`}>
      {monster.archetype === 'dragon' && (
        <g>
          {/* Rear ribbed wing */}
          <path d={`M -2 -14 Q -16 ${-26 + wing} -28 ${-10 + wing} L -16 ${-4 + wing * 0.4} L -4 -6 Z`} fill="#0F172A" opacity="0.55" />
          {/* Main sweeping dragon wing */}
          <path d={`M -4 -14 Q -20 ${-30 + wing} -32 ${-12 + wing} L -18 ${-3 + wing * 0.5} L -10 -7 L -2 -3 Z`} fill={monster.color} stroke="#0F172A" strokeWidth="1.5" />
          <line x1="-8" y1="-12" x2="-26" y2={-12 + wing} stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          {/* Tail */}
          <path d="M -8 -6 Q -18 -2 -24 6" fill="none" stroke={monster.color} strokeWidth="4.5" strokeLinecap="round" />
          {/* Armored chest & head */}
          <ellipse cx="0" cy="-11" rx="11.5" ry="9.5" fill={monster.color} stroke="#0F172A" strokeWidth="1.8" />
          <ellipse cx="-2" cy="-14" rx="5.5" ry="3.5" fill="rgba(255,255,255,0.25)" />
          {/* Curved horns */}
          <path d="M -4 -19 L -10 -28 L 0 -21" fill="#FDE68A" stroke="#78350F" strokeWidth="0.9" />
          {/* Fierce glowing eye */}
          <circle cx="5.5" cy="-13" r="2.5" fill="#FEF08A" stroke="#0F172A" strokeWidth="0.6" />
          {/* Animated fire breath */}
          <polygon points={`10,-10 ${24 * breath},-7 10,-2`} fill="#F97316" opacity="0.88" />
          <polygon points={`11,-8.5 ${18 * breath},-6.5 11,-4`} fill="#FEF08A" />
        </g>
      )}
      {monster.archetype === 'walker' && (
        <g>
          {/* Articulated hydraulic legs */}
          <path d="M -8 -10 L -14 3 M -10 3 L -6 3" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
          <path d="M 8 -10 L 14 3 M 10 3 L 6 3" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
          <path d="M -8 -10 L -13 2" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          <path d="M 8 -10 L 13 2" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          {/* Sloped armored cockpit hull */}
          <rect x="-15" y="-30" width="30" height="21" rx="4" fill={monster.color} stroke="#0F172A" strokeWidth="1.8" />
          <rect x="-13" y="-28" width="12" height="15" rx="2" fill="rgba(255,255,255,0.22)" />
          <rect x="-8" y="-24" width="12" height="6" rx="1.5" fill="#0F172A" stroke="#94A3B8" strokeWidth="0.8" />
          {/* Twin barrel laser cannon */}
          <rect x="8" y="-22" width="16" height="5.5" rx="1.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.2" />
          <circle cx="24" cy="-19.2" r={3.2 * breath} fill="#FACC15" opacity="0.6" />
          <circle cx="24" cy="-19.2" r="1.9" fill="#FFFFFF" />
        </g>
      )}
      {monster.archetype === 'serpent' && (
        <g>
          {/* Coiled iridescent body */}
          <path d="M -22 1 Q -12 -16 -2 -3 Q 9 6 16 -14" fill="none" stroke="#0F172A" strokeWidth="12" strokeLinecap="round" />
          <path d="M -22 1 Q -12 -16 -2 -3 Q 9 6 16 -14" fill="none" stroke={monster.color} strokeWidth="9" strokeLinecap="round" />
          <path d="M -18 -2 Q -11 -13 -3 -4" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.4" strokeLinecap="round" />
          {/* Crested head */}
          <circle cx="16" cy="-17" r="8" fill={monster.color} stroke="#0F172A" strokeWidth="1.6" />
          <polygon points="10,-23 14,-31 19,-23" fill="#FACC15" stroke="#78350F" strokeWidth="0.8" />
          <circle cx="19" cy="-19" r="2.2" fill="#FEF08A" />
        </g>
      )}
      {monster.archetype === 'golem' && (
        <g>
          {/* Monolithic stone torso with luminous rune cracks */}
          <polygon points="-16,3 -20,-22 0,-32 20,-22 16,3" fill={monster.color} stroke="#0F172A" strokeWidth="2" />
          <polygon points="-14,1 -17,-20 0,-29 -2,1" fill="rgba(255,255,255,0.18)" />
          <path d="M -6 -20 L 0 -10 L 8 -18 M 0 -10 L 0 -2" fill="none" stroke="#7DD3FC" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="4" cy="-20" r="3.6" fill="#0F172A" stroke="#38BDF8" strokeWidth="1" />
          <circle cx="4" cy="-20" r="2.2" fill="#E0F2FE" />
          {/* Massive stone fist */}
          <rect x="13" y="-12" width="10" height="10" rx="2.5" fill={monster.color} stroke="#0F172A" strokeWidth="1.5" />
        </g>
      )}
      {(monster.archetype === 'titan' || monster.archetype === 'behemoth') && (
        <g>
          {/* Colossal shoulder pauldrons & cape */}
          <polygon points="-14,-24 -22,2 -10,0" fill="#7F1D1D" opacity="0.72" />
          <rect x="-17" y="-33" width="34" height="35" rx="8" fill={monster.color} stroke="#0F172A" strokeWidth="2" />
          <rect x="-15" y="-31" width="12" height="28" rx="5" fill="rgba(255,255,255,0.18)" />
          {/* Armored head + royal battle crown */}
          <circle cx="0" cy="-36" r="9.2" fill={monster.color} stroke="#0F172A" strokeWidth="1.7" />
          <polygon points="-8,-43 -4,-51 0,-44 4,-51 8,-43" fill="#FACC15" stroke="#78350F" strokeWidth="0.9" />
          <circle cx="3.5" cy="-37" r="2.1" fill="#FEF08A" />
          {/* Heavy glowing greatsword */}
          <path d="M 10 -22 L 28 -30 L 30 -25 L 12 -16 Z" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.2" />
          <line x1="12" y1="-20" x2="26" y2="-26" stroke="#FACC15" strokeWidth="1.5" />
        </g>
      )}
    </g>
  );
}

/** Crisp specular-shaded faction helmets & headgear */
export function FactionUnitHelmet({
  army,
  size = 1,
}: {
  army: ArmyDefinition;
  size?: number;
}) {
  return (
    <g transform={`scale(${size})`}>
      {army.helmetStyle === 'plume' && (
        <path d="M -2 -23 Q 0 -33 6 -27 Q 3 -24 2 -22 Z" fill={army.secondaryColor} stroke="#0F172A" strokeWidth="0.8" />
      )}
      {army.helmetStyle === 'horn' && (
        <g>
          <path d="M -5 -22 L -11 -30 L -3 -24 Z" fill="#FEF3C7" stroke="#78350F" strokeWidth="0.7" />
          <path d="M 5 -22 L 11 -30 L 3 -24 Z" fill="#FEF3C7" stroke="#78350F" strokeWidth="0.7" />
        </g>
      )}
      {army.helmetStyle === 'crown' && (
        <polygon points="-5.5,-24 -3.5,-31 0,-26.5 3.5,-31 5.5,-24" fill="#FACC15" stroke="#78350F" strokeWidth="0.8" />
      )}
      {army.helmetStyle === 'visor' && (
        <g>
          <rect x="-5.5" y="-24.5" width="11" height="3.6" rx="1.2" fill={army.accentColor} stroke="#0F172A" strokeWidth="0.7" />
          <line x1="-3.5" y1="-23.5" x2="1.5" y2="-23.5" stroke="#FFFFFF" strokeWidth="1" opacity="0.85" />
        </g>
      )}
      {army.helmetStyle === 'hood' && (
        <path d="M -6.5 -19 Q 0 -31 6.5 -19 Z" fill={army.primaryColor} stroke="#0F172A" strokeWidth="0.8" />
      )}
      {army.helmetStyle === 'mask' && (
        <g>
          <rect x="-5" y="-24" width="10" height="5.4" rx="1.6" fill="#0F172A" stroke="#64748B" strokeWidth="0.7" />
          <circle cx="-2" cy="-21.4" r="0.9" fill={army.accentColor} />
          <circle cx="2" cy="-21.4" r="0.9" fill={army.accentColor} />
        </g>
      )}
    </g>
  );
}
