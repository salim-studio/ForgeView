import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Hammer, Shield, Sparkles, Star, Swords } from 'lucide-react';
import {
  playExplosionSfx,
  playLevelSfx,
  playMonsterRoarSfx,
  playWarHornSfx,
  playWeaponSfx,
} from '../utils/gameAudioEngine';
import { ArmyDefinition, ArmyUpgrades, ScenarioBuffEvent, StrategyLevelSpec, StrategyScenario } from '../types/strategy';
import { getArmyById } from '../data/armiesCatalog';
import { FactionCastle, FactionMonsterSprite, FactionUnitHelmet } from './factionSprites';
import {
  AmbientAtmosphere,
  AncientRuinPillar,
  ArcProjectile,
  ArcProjectileLayer,
  ArcaneCrystalCluster,
  FantasyOakTree,
  FantasyPineTree,
  FloatingText,
  FloatingTextLayer,
  GodRaysOverlay,
  MedievalLanternPost,
  StrategySvgDefs,
  hashRand,
} from './strategyVfx';

export type BuildingKind =
  | 'townhall'
  | 'cannon'
  | 'archer_tower'
  | 'gold_mine'
  | 'elixir_pump'
  | 'wall'
  | 'storage'
  | 'fortress'
  | 'castle';
export type TroopKind = 'barbarian' | 'archer' | 'giant' | 'dragon' | 'monster';
type RaidPlaceTool = TroopKind | 'camp' | 'trap';

interface RaidTrap {
  id: number;
  col: number;
  row: number;
  kind: 'spike' | 'fire' | 'frost';
  charges: number;
  cd: number;
}

const CR_HILLS: [number, number, number, number][] = [
  [54, 152, 46, 26],
  [908, 174, 52, 30],
  [60, 412, 48, 28],
  [902, 404, 54, 28],
];

const CR_PITS: [number, number, number, number][] = [
  [122, 272, 18, 8],
  [842, 284, 20, 9],
  [482, 514, 22, 8],
];

const CR_DEFAULT_UPGRADES: ArmyUpgrades = { weapons: 1, army: 1, monsters: 1, traps: 1 };

interface RaidCamp {
  id: number;
  col: number;
  row: number;
  cooldown: number;
  spawnCd: number;
}

interface VillageBuilding {
  id: string;
  kind: BuildingKind;
  col: number;
  row: number;
  level: number;
  hp: number;
  maxHp: number;
  cooldown?: number;
  aimAngle?: number;
  recoil?: number;
}

interface RubbleMark {
  id: string;
  x: number;
  y: number;
  size: number;
}

interface RaidTroop {
  id: number;
  team: 'player' | 'enemy';
  kind: TroopKind;
  monsterIdx?: 0 | 1 | 2;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  speed: number;
  range: number;
  cooldown: number;
  bob: number;
  facing: number; // 1 or -1
  isAir: boolean;
  isColossus?: boolean;
}

const getRaidColLock = (
  col: number,
  destroyedCount: number,
  ambushKills: number,
  sealActive: boolean
): { locked: boolean; shortAr: string; shortEn: string; fullAr: string; fullEn: string } => {
  if (sealActive && col >= 6) {
    return {
      locked: true,
      shortAr: 'تعزيز!',
      shortEn: 'SEAL!',
      fullAr: 'مغلقة بسبب تعزيزات العدو! اهزم العملاق أو دمّر مبنى',
      fullEn: 'Sealed by enemy reinforcement! Slay the Titan or break a building',
    };
  }
  if (col === 5 || col === 6) {
    const ok = destroyedCount >= 2 || ambushKills >= 2;
    return ok
      ? { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' }
      : {
          locked: true,
          shortAr: `${destroyedCount}/2`,
          shortEn: `${destroyedCount}/2`,
          fullAr: 'منطقة محظورة! دمّر مبنيين أو اقتل 2 من الكمين',
          fullEn: 'Locked zone! Destroy 2 buildings or slay 2 defenders',
        };
  }
  if (col === 7) {
    const ok = destroyedCount >= 4 || ambushKills >= 3;
    return ok
      ? { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' }
      : {
          locked: true,
          shortAr: `${destroyedCount}/4`,
          shortEn: `${destroyedCount}/4`,
          fullAr: 'منطقة محظورة! دمّر 4 مبانٍ أو اقتل 3 مدافعين',
          fullEn: 'Locked zone! Destroy 4 buildings or slay 3 defenders',
        };
  }
  return { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' };
};

interface RaidBurst {
  id: number;
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  radius: number;
}

const COLS = 8;
const ROWS = 6;
const TILE_W = 84;
const TILE_H = 60;
const BOARD_X = 64;
const BOARD_Y = 52;

const cellCenter = (col: number, row: number) => ({
  x: BOARD_X + col * TILE_W + TILE_W / 2,
  y: BOARD_Y + row * TILE_H + TILE_H / 2,
});

function buildDefaultPlayerVillage(): VillageBuilding[] {
  return [
    { id: 'v-th', kind: 'townhall', col: 3, row: 2, level: 2, hp: 480, maxHp: 480, cooldown: 0.5 },
    { id: 'v-c1', kind: 'cannon', col: 2, row: 2, level: 1, hp: 200, maxHp: 200, cooldown: 0.4, aimAngle: -10 },
    { id: 'v-a1', kind: 'archer_tower', col: 4, row: 2, level: 1, hp: 180, maxHp: 180, cooldown: 0.4 },
    { id: 'v-gm', kind: 'gold_mine', col: 2, row: 3, level: 1, hp: 145, maxHp: 145 },
    { id: 'v-ep', kind: 'elixir_pump', col: 4, row: 3, level: 1, hp: 145, maxHp: 145 },
    { id: 'v-w1', kind: 'wall', col: 3, row: 1, level: 1, hp: 220, maxHp: 220 },
    { id: 'v-w2', kind: 'wall', col: 3, row: 3, level: 1, hp: 220, maxHp: 220 },
  ];
}

function buildEnemyClanBase(level: StrategyLevelSpec): VillageBuilding[] {
  const m = level.difficultyMult;
  const lv = level.levelNumber;
  const list: VillageBuilding[] = [
    {
      id: 'e-th',
      kind: 'townhall',
      col: 4,
      row: 2,
      level: Math.min(4, Math.ceil(lv / 2.5)),
      hp: Math.round(560 * m),
      maxHp: Math.round(560 * m),
      cooldown: 0.7,
    },
    { id: 'e-c1', kind: 'cannon', col: 2, row: 2, level: Math.min(4, 1 + Math.floor(lv / 3)), hp: Math.round(145 * m), maxHp: Math.round(145 * m), cooldown: 0.5, aimAngle: 170 },
    { id: 'e-a1', kind: 'archer_tower', col: 5, row: 1, level: Math.min(4, 1 + Math.floor(lv / 3)), hp: Math.round(130 * m), maxHp: Math.round(130 * m), cooldown: 0.4 },
    { id: 'e-st1', kind: 'storage', col: 3, row: 3, level: 1, hp: Math.round(115 * m), maxHp: Math.round(115 * m) },
    { id: 'e-st2', kind: 'storage', col: 5, row: 3, level: 1, hp: Math.round(115 * m), maxHp: Math.round(115 * m) },
    { id: 'e-w1', kind: 'wall', col: 3, row: 1, level: 1, hp: Math.round(135 * m), maxHp: Math.round(135 * m) },
    { id: 'e-w2', kind: 'wall', col: 4, row: 1, level: 1, hp: Math.round(135 * m), maxHp: Math.round(135 * m) },
    { id: 'e-w3', kind: 'wall', col: 3, row: 2, level: 1, hp: Math.round(135 * m), maxHp: Math.round(135 * m) },
  ];
  if (lv >= 3) {
    list.push({ id: 'e-c2', kind: 'cannon', col: 6, row: 3, level: Math.min(4, Math.ceil(lv / 3)), hp: Math.round(150 * m), maxHp: Math.round(150 * m), cooldown: 0.5, aimAngle: 170 });
  }
  if (lv >= 5) {
    list.push({ id: 'e-a2', kind: 'archer_tower', col: 2, row: 4, level: Math.min(4, Math.ceil(lv / 3)), hp: Math.round(155 * m), maxHp: Math.round(155 * m), cooldown: 0.4 });
    list.push({ id: 'e-w4', kind: 'wall', col: 4, row: 4, level: 2, hp: Math.round(175 * m), maxHp: Math.round(175 * m) });
  }
  if (lv >= 7) {
    list.push({ id: 'e-c3', kind: 'cannon', col: 5, row: 4, level: 3, hp: Math.round(185 * m), maxHp: Math.round(185 * m), cooldown: 0.45, aimAngle: 170 });
  }
  if (lv >= 9) {
    list.push({ id: 'e-a3', kind: 'archer_tower', col: 6, row: 1, level: 4, hp: Math.round(205 * m), maxHp: Math.round(205 * m), cooldown: 0.35 });
  }
  return list;
}

const BUILDING_COSTS: Record<Exclude<BuildingKind, 'townhall' | 'storage'>, { gold: number; elixir: number; en: string; ar: string }> = {
  castle: { gold: 240, elixir: 0, en: 'Outpost Castle', ar: 'قلعة فرعية' },
  fortress: { gold: 160, elixir: 0, en: 'Fortress', ar: 'حصن ملكي' },
  cannon: { gold: 100, elixir: 0, en: 'Cannon', ar: 'مدفع' },
  archer_tower: { gold: 120, elixir: 0, en: 'Archer Tower', ar: 'برج رماة' },
  gold_mine: { gold: 0, elixir: 80, en: 'Gold Mine', ar: 'منجم ذهب' },
  elixir_pump: { gold: 80, elixir: 0, en: 'Elixir Pump', ar: 'جامع إكسير' },
  wall: { gold: 30, elixir: 0, en: 'Stone Wall', ar: 'سور حجري' },
};

const TROOP_STATS: Record<
  TroopKind,
  { cost: number; hp: number; atk: number; speed: number; range: number; color: string; en: string; ar: string; isAir: boolean }
> = {
  barbarian: { cost: 15, hp: 96, atk: 25, speed: 60, range: 26, color: '#F59E0B', en: 'Barbarian', ar: 'بربري', isAir: false },
  archer: { cost: 20, hp: 66, atk: 22, speed: 64, range: 118, color: '#EC4899', en: 'Archer', ar: 'رامية', isAir: false },
  giant: { cost: 45, hp: 280, atk: 36, speed: 40, range: 30, color: '#B45309', en: 'Giant', ar: 'عملاق', isAir: false },
  dragon: { cost: 65, hp: 200, atk: 58, speed: 70, range: 124, color: '#DC2626', en: 'Dragon', ar: 'تنين', isAir: true },
  monster: { cost: 70, hp: 265, atk: 64, speed: 62, range: 72, color: '#7C3AED', en: 'Army Monster', ar: 'وحش الجيش', isAir: false },
};

function BuildingSprite({
  b,
  enemy,
  showHp,
  time,
  selected,
}: {
  b: VillageBuilding;
  enemy: boolean;
  showHp: boolean;
  time: number;
  selected?: boolean;
}) {
  const { x, y } = cellCenter(b.col, b.row);
  const roof = enemy ? '#B91C1C' : '#1D4ED8';
  const roofLight = enemy ? '#F87171' : '#60A5FA';
  const hpPct = Math.max(0, Math.min(1, b.hp / b.maxHp));
  const flagWave = Math.sin(time * 5 + b.col) * 2.5;
  const bubbleY = (time * 16 + b.col * 7) % 14;
  const recoilOff = (b.recoil ?? 0) * -4;

  return (
    <g transform={`translate(${x} ${y}) scale(0.84)`} filter="url(#cr-shadow)">
      {selected && (
        <ellipse cx="0" cy="12" rx="34" ry="15" fill="none" stroke="#FACC15" strokeWidth="2.4" strokeDasharray="5 3" />
      )}
      {/* Ambient ground contact shadow */}
      <ellipse cx="0" cy="15" rx={b.kind === 'townhall' ? 32 : 24} ry="10.5" fill="rgba(2,6,23,0.38)" />

      {b.kind === 'townhall' && (
        <g>
          {/* Twin flanking medieval turrets */}
          <rect x="-32" y="-20" width="12" height="34" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.4" />
          <polygon points="-34,-20 -26,-36 -18,-20" fill={enemy ? 'url(#cr-roof-crimson)' : 'url(#cr-roof-royal)'} stroke="#0F172A" strokeWidth="1.3" />
          <rect x="20" y="-20" width="12" height="34" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.4" />
          <polygon points="18,-20 26,-36 34,-20" fill={enemy ? 'url(#cr-roof-crimson)' : 'url(#cr-roof-royal)'} stroke="#0F172A" strokeWidth="1.3" />

          {/* Grand Citadel stone keep */}
          <rect x="-25" y="-6" width="50" height="24" rx="3" fill="#57534E" stroke="#0F172A" strokeWidth="1.8" />
          <rect x="-23" y="-21" width="46" height="25" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.8" />
          <line x1="-22" y1="-9" x2="22" y2="-9" stroke="rgba(15,23,42,0.22)" strokeWidth="1" />
          {/* Wooden drawbridge + iron portcullis gate */}
          <path d="M -9 6 L -9 -7 A 9 9 0 0 1 9 -7 L 9 6 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
          <line x1="-4" y1="-10" x2="-4" y2="6" stroke="#94A3B8" strokeWidth="1.2" />
          <line x1="0" y1="-12" x2="0" y2="6" stroke="#94A3B8" strokeWidth="1.2" />
          <line x1="4" y1="-10" x2="4" y2="6" stroke="#94A3B8" strokeWidth="1.2" />
          <rect x="-10" y="5" width="20" height="6" rx="1" fill="url(#cr-wood)" stroke="#0F172A" strokeWidth="1.1" />
          {/* Glowing stained-glass rose window */}
          <circle cx="0" cy="-16" r="5" fill={enemy ? '#F87171' : '#38BDF8'} stroke="#FACC15" strokeWidth="1.4" filter="url(#cr-glow)" />
          {/* Soaring gothic pitched roof */}
          <polygon points="-27,-20 0,-46 27,-20" fill={enemy ? 'url(#cr-roof-crimson)' : 'url(#cr-roof-royal)'} stroke="#0F172A" strokeWidth="1.8" />
          <polygon points="-14,-20 0,-46 4,-20" fill={roofLight} opacity="0.32" />
          {/* Lv.3+ Hovering Arcane Defense Crystal */}
          {b.level >= 3 && (
            <polygon points="0,-54 -4.5,-47 0,-40 4.5,-47" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1" filter="url(#cr-glow)" />
          )}
          {/* Animated Royal Heraldic Banner */}
          <rect x="-1" y="-58" width="2.2" height="14" fill="#0F172A" />
          <path
            d={`M 1.2 -58 Q 9 ${-57 + flagWave} 17 -53 Q 9 ${-49 + flagWave * 0.6} 1.2 -47 Z`}
            fill="url(#cr-gold)"
            stroke="#78350F"
            strokeWidth="0.9"
          />
          <text x="0" y="-22" textAnchor="middle" fill="#FEF08A" fontSize="8" fontWeight="800" stroke="#0F172A" strokeWidth="1.6" paintOrder="stroke">
            TH {b.level}
          </text>
        </g>
      )}

      {b.kind === 'cannon' && (
        <g>
          {/* Enchanted Runic Bombard */}
          <rect x="-20" y="-1" width="40" height="15" rx="4" fill="#57534E" stroke="#0F172A" strokeWidth="1.6" />
          <rect x="-15" y="-8" width="30" height="13" rx="3" fill="url(#cr-wood)" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx="-11" cy="5" r="5.6" fill="#78350F" stroke="#FACC15" strokeWidth="1.1" />
          <circle cx="11" cy="5" r="5.6" fill="#78350F" stroke="#FACC15" strokeWidth="1.1" />
          <g transform={`translate(0 -7) rotate(${b.aimAngle ?? -16})`}>
            <rect x={-7 + recoilOff} y="-5.6" width="26" height="11.2" rx="4" fill="url(#cr-darkstone)" stroke="#FACC15" strokeWidth="1.1" />
            <circle cx={4 + recoilOff} cy="0" r="2.2" fill={enemy ? '#FB923C' : '#38BDF8'} filter="url(#cr-glow)" />
          </g>
        </g>
      )}

      {b.kind === 'archer_tower' && (
        <g>
          {/* Stone & Timber Medieval Watchtower */}
          <polygon points="-18,15 -13,-16 13,-16 18,15" fill="url(#cr-wood)" stroke="#0F172A" strokeWidth="1.6" />
          <line x1="-14" y1="3" x2="14" y2="3" stroke="#451A03" strokeWidth="1.5" />
          <line x1="-10" y1="14" x2="10" y2="-15" stroke="#451A03" strokeWidth="1.2" />
          <rect x="-17" y="-22" width="34" height="9" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.4" />
          <rect x="-13" y="-30" width="26" height="9" fill={roof} stroke="#0F172A" strokeWidth="1.4" />
          <polygon points="-17,-29 0,-42 17,-29" fill={enemy ? 'url(#cr-roof-crimson)' : 'url(#cr-roof-royal)'} stroke="#0F172A" strokeWidth="1.3" />
          <circle cx="0" cy="-21" r="3.6" fill="#FEF3C7" stroke="#0F172A" strokeWidth="1.1" />
          <path d="M 4 -24 Q 9 -20 4 -16" fill="none" stroke="#4ADE80" strokeWidth="1.6" filter="url(#cr-glow)" />
          {/* Flickering torch brazier */}
          <circle cx="-13" cy="-22" r={3.2 + Math.sin(time * 9 + b.col) * 0.9} fill="#FB923C" filter="url(#cr-glow)" />
        </g>
      )}

      {b.kind === 'gold_mine' && (
        <g>
          <rect x="-19" y="-8" width="38" height="22" rx="4" fill="#78350F" stroke="#0F172A" strokeWidth="1.6" />
          <ellipse cx="0" cy="-8" rx="17" ry="7.5" fill="#451A03" stroke="#0F172A" strokeWidth="1.4" />
          <polygon points="-9,-5 -3,-17 6,-13 11,-4" fill="url(#cr-gold)" stroke="#78350F" strokeWidth="1.2" />
          {/* Animated gold gleam */}
          <circle cx={Math.sin(time * 2 + b.col) * 6} cy={-12 + Math.cos(time * 2.5) * 2} r="2.2" fill="#FEF9C3" filter="url(#cr-glow)" />
        </g>
      )}

      {b.kind === 'elixir_pump' && (
        <g>
          <rect x="-17" y="-2" width="34" height="16" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
          <rect x="-11" y="-24" width="22" height="26" rx="9" fill="url(#cr-elixir)" stroke="#4A044E" strokeWidth="1.6" />
          <rect x="-7" y="-20" width="4" height="16" rx="2" fill="#FAE8FF" opacity="0.6" />
          {/* Rising bubbles inside pump */}
          <circle cx="-2" cy={-4 - bubbleY} r="2.2" fill="#F5D0FE" opacity="0.8" />
          <circle cx="4" cy={-2 - ((bubbleY + 7) % 14)} r="1.6" fill="#FFFFFF" opacity="0.7" />
          <ellipse cx="0" cy="-24" rx="11" ry="4" fill="#F0ABFC" stroke="#4A044E" strokeWidth="1.2" />
        </g>
      )}

      {b.kind === 'storage' && (
        <g>
          <rect x="-19" y="-6" width="38" height="20" rx="4" fill="#92400E" stroke="#0F172A" strokeWidth="1.6" />
          <rect x="-15" y="-14" width="30" height="13" rx="3" fill="url(#cr-gold)" stroke="#78350F" strokeWidth="1.3" />
          <circle cx="0" cy="-8" r="4" fill="#FEF9C3" />
        </g>
      )}

      {b.kind === 'wall' && (
        <g>
          <rect x="-25" y="-5" width="50" height="20" rx="2.5" fill="#64748B" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="-25" y="-14" width="50" height="11" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.5" />
          <rect x="-21" y="-20" width="9" height="7" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="-4.5" y="-20" width="9" height="7" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="12" y="-20" width="9" height="7" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.2" />
        </g>
      )}

      {b.kind === 'fortress' && (
        <g>
          <rect x="-20" y="-12" width="40" height="26" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.6" />
          <rect x="-24" y="-18" width="48" height="9" fill="#475569" stroke="#0F172A" strokeWidth="1.5" />
          <polygon points="-16,-18 0,-36 16,-18" fill="#0F766E" stroke="#0F172A" strokeWidth="1.4" />
          <circle cx="0" cy="-4" r="4" fill="#4ADE80" filter="url(#cr-glow)" />
        </g>
      )}

      {b.kind === 'castle' && (
        <g>
          <rect x="-26" y="-16" width="11" height="30" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.3" />
          <polygon points="-28,-16 -20.5,-30 -13,-16" fill="url(#cr-roof-royal)" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="15" y="-16" width="11" height="30" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.3" />
          <polygon points="13,-16 20.5,-30 28,-16" fill="url(#cr-roof-royal)" stroke="#0F172A" strokeWidth="1.2" />
          <rect x="-20" y="-14" width="40" height="28" rx="2" fill="url(#cr-stone)" stroke="#0F172A" strokeWidth="1.6" />
          <polygon points="-20,-14 0,-38 20,-14" fill="url(#cr-roof-royal)" stroke="#0F172A" strokeWidth="1.5" />
          <circle cx="0" cy="-3" r="4.5" fill="#FACC15" filter="url(#cr-glow)" />
        </g>
      )}

      {b.kind !== 'wall' && b.kind !== 'storage' && (
        <g transform="translate(20 -15)">
          <circle r="7.5" fill="#0F172A" stroke="#FACC15" strokeWidth="1.3" />
          <text x="0" y="3" textAnchor="middle" fill="#FACC15" fontSize="8.5" fontWeight="800">
            {b.level}
          </text>
        </g>
      )}

      {(showHp || hpPct < 0.99) && (
        <g transform="translate(0 -44)">
          <rect x="-20" y="0" width="40" height="5.5" rx="2.5" fill="#0F172A" stroke="rgba(255,255,255,0.2)" strokeWidth="0.6" />
          <rect x="-19" y="1" width={Math.max(2, 38 * hpPct)} height="3.5" rx="2" fill={enemy ? '#EF4444' : '#22C55E'} />
        </g>
      )}
    </g>
  );
}

function TroopSprite({
  t,
  time,
  army,
}: {
  t: RaidTroop;
  time: number;
  army: ArmyDefinition;
}) {
  const isAir = t.isAir;
  const airHover = isAir ? -16 + Math.sin(time * 7 + t.id) * 4 : Math.sin(t.bob) * 2.5;
  const wingFlap = Math.sin(time * 14 + t.id) * 8;
  const hpPct = Math.max(0, Math.min(1, t.hp / t.maxHp));
  const outline = t.team === 'enemy' ? '#7F1D1D' : '#0F172A';

  return (
    <g transform={`translate(${t.x} ${t.y})`}>
      <ellipse
        cx="0"
        cy={isAir ? 16 : 9}
        rx={t.kind === 'giant' || t.kind === 'dragon' || t.kind === 'monster' ? 14 : 9.5}
        ry={isAir ? 5 : 4.5}
        fill={t.team === 'enemy' ? 'rgba(248,113,113,0.3)' : 'rgba(56,189,248,0.28)'}
        stroke={t.team === 'enemy' ? '#F87171' : '#38BDF8'}
        strokeWidth="1.4"
      />

      <g transform={`translate(0 ${airHover})`}>
        {t.kind === 'monster' ? (
          <g>
            {t.isColossus && (
              <ellipse
                cx="0"
                cy="12"
                rx={26 + Math.sin(time * 6 + t.id) * 3}
                ry={9}
                fill="rgba(239,68,68,0.28)"
                stroke="#EF4444"
                strokeWidth="2.2"
                strokeDasharray="6 3"
              />
            )}
            <FactionMonsterSprite
              monster={army.monsters[t.monsterIdx ?? 1] ?? army.monsters[0]}
              scale={t.isColossus ? 1.06 : 0.68}
              dir={t.facing >= 0 ? 1 : -1}
              time={time}
            />
            {t.isColossus && (
              <text
                x="0"
                y="-44"
                textAnchor="middle"
                fill="#FEF08A"
                fontSize="8.5"
                fontWeight="900"
                stroke="#7F1D1D"
                strokeWidth="2"
                paintOrder="stroke"
              >
                COLOSSUS
              </text>
            )}
          </g>
        ) : (
          <g transform={`scale(${t.facing * 0.78} 0.78)`}>
            {t.kind === 'barbarian' && (
              <g>
                <circle cx="0" cy="-2" r="8.5" fill={army.primaryColor} stroke={outline} strokeWidth="1.5" />
                <circle cx="0" cy="-9.5" r="5.2" fill={army.armorColor} stroke={outline} strokeWidth="1.3" />
                <FactionUnitHelmet army={army} size={0.88} />
                <line x1="7" y1="0" x2="16" y2="-14" stroke={army.accentColor} strokeWidth="3" strokeLinecap="round" filter="url(#cr-glow)" />
              </g>
            )}
            {t.kind === 'archer' && (
              <g>
                <polygon points="-7.5,8 0,-9 7.5,8" fill={army.secondaryColor} stroke={outline} strokeWidth="1.4" />
                <circle cx="0" cy="-9.5" r="4.6" fill={army.armorColor} stroke={outline} strokeWidth="1.2" />
                <FactionUnitHelmet army={army} size={0.82} />
                <path d="M 6 -12 Q 15 -2 6 7" fill="none" stroke={army.accentColor} strokeWidth="2" filter="url(#cr-glow)" />
              </g>
            )}
            {t.kind === 'giant' && (
              <g>
                <rect x="-13" y="-13" width="26" height="24" rx="7" fill={army.primaryColor} stroke={outline} strokeWidth="1.8" />
                <circle cx="0" cy="-17" r="7.5" fill={army.armorColor} stroke={outline} strokeWidth="1.5" />
                <FactionUnitHelmet army={army} size={1.0} />
                <rect x="9" y="-23" width="12" height="7" rx="2" fill="#64748B" stroke="#0F172A" strokeWidth="1.2" />
              </g>
            )}
            {t.kind === 'dragon' && (
              <g>
                <polygon points={`-26,${-6 + wingFlap} -5,-11 0,2`} fill={army.primaryColor} stroke="#F97316" strokeWidth="1.2" />
                <polygon points={`26,${-6 + wingFlap} 5,-11 0,2`} fill={army.secondaryColor} stroke="#F97316" strokeWidth="1.2" />
                <circle cx="0" cy="-5" r="10.8" fill={army.primaryColor} stroke={outline} strokeWidth="1.6" />
                <polygon points="-5,-15 0,-25 5,-15" fill="url(#cr-gold)" stroke="#78350F" strokeWidth="0.9" />
              </g>
            )}
          </g>
        )}
      </g>

      <rect x="-11" y={airHover - 25} width="22" height="3.5" rx="1.6" fill="#0F172A" />
      <rect
        x="-10"
        y={airHover - 24}
        width={Math.max(2, hpPct * 20)}
        height="1.8"
        rx="1"
        fill={t.team === 'enemy' ? '#F43F5E' : '#22C55E'}
      />
    </g>
  );
}

export function ClanRaidEngine({
  gameId,
  level,
  isAr,
  muted,
  paused,
  simSpeed = 0.1,
  scenario,
  scenarioBuff,
  playerArmy,
  enemyArmy,
  upgrades = CR_DEFAULT_UPGRADES,
  onWin,
  onLose,
}: {
  gameId: string;
  level: StrategyLevelSpec;
  isAr: boolean;
  muted: boolean;
  paused: boolean;
  simSpeed?: number;
  scenario?: StrategyScenario;
  scenarioBuff?: ScenarioBuffEvent | null;
  playerArmy?: ArmyDefinition;
  enemyArmy?: ArmyDefinition;
  upgrades?: ArmyUpgrades;
  onWin: (score: number) => void;
  onLose: (score: number) => void;
}) {
  const pArmy = playerArmy ?? getArmyById('star-wars');
  const eArmy = enemyArmy ?? getArmyById('marvel-heroes');

  const weaponMult = 1 + (upgrades.weapons - 1) * 0.16;
  const armyMult = 1 + (upgrades.army - 1) * 0.15;
  const monsterMult = 1 + (upgrades.monsters - 1) * 0.2;
  const trapMult = 1 + (upgrades.traps - 1) * 0.22;

  const storageKey = `forgeview-clan-village-${gameId}`;
  const [mode, setMode] = useState<'RAID' | 'BUILD'>('RAID');
  const [testingDefense, setTestingDefense] = useState(false);
  const [gold, setGold] = useState(640);
  const [elixir, setElixir] = useState(460);
  const [buildPick, setBuildPick] = useState<Exclude<BuildingKind, 'townhall' | 'storage'>>('castle');
  const [troopPick, setTroopPick] = useState<RaidPlaceTool>('barbarian');
  const [raidCamps, setRaidCamps] = useState<RaidCamp[]>([]);
  const [raidTraps, setRaidTraps] = useState<RaidTrap[]>([]);
  const [selectedVillageId, setSelectedVillageId] = useState<string | null>(null);
  const [time, setTime] = useState(0);
  const [shake, setShake] = useState({ x: 0, y: 0 });

  const [village, setVillage] = useState<VillageBuilding[]>(() => {
    if (typeof window === 'undefined') return buildDefaultPlayerVillage();
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as VillageBuilding[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return buildDefaultPlayerVillage();
  });

  const initialEnemyBase = useMemo(() => buildEnemyClanBase(level), [level]);
  const [activeBuildings, setActiveBuildings] = useState<VillageBuilding[]>(initialEnemyBase);
  const [rubble, setRubble] = useState<RubbleMark[]>([]);
  const [troops, setTroops] = useState<RaidTroop[]>([]);
  const [projectiles, setProjectiles] = useState<ArcProjectile[]>([]);
  const [bursts, setBursts] = useState<RaidBurst[]>([]);
  const [floaters, setFloaters] = useState<FloatingText[]>([]);
  const [destructionPct, setDestructionPct] = useState(0);
  const [lootEarned, setLootEarned] = useState(0);
  const [destroyedTotal, setDestroyedTotal] = useState(0);
  const [ambushKills, setAmbushKills] = useState(0);
  const [sealActive, setSealActive] = useState(false);

  const simRef = useRef({
    buildings: initialEnemyBase.map((b) => ({ ...b })),
    camps: [] as RaidCamp[],
    traps: [] as RaidTrap[],
    rubble: [] as RubbleMark[],
    troops: [] as RaidTroop[],
    projectiles: [] as ArcProjectile[],
    bursts: [] as RaidBurst[],
    floaters: [] as FloatingText[],
    nextId: 1,
    elixir: 460,
    loot: 0,
    ended: false,
    deployedAny: false,
    ambushTriggered: false,
    ambush2Triggered: false,
    ambushKills: 0,
    sealActive: false,
    unlockedColsMask: 0,
    initialCount: initialEnemyBase.length,
    shakeMag: 0,
    lastShotSfx: 0,
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(village));
    } catch {
      // ignore
    }
  }, [village, storageKey]);

  // Passive Gold & Elixir production from your village mines
  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      const mines = village.filter((b) => b.kind === 'gold_mine').reduce((a, b) => a + b.level, 0);
      const pumps = village.filter((b) => b.kind === 'elixir_pump').reduce((a, b) => a + b.level, 0);
      setGold((g) => Math.min(3000, g + 5 + mines * 4));
      setElixir((e) => {
        const next = Math.min(1200, e + 7 + pumps * 4);
        simRef.current.elixir = next;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [paused, village]);

  const resetRaid = (freshBuildings: VillageBuilding[]) => {
    simRef.current = {
      buildings: freshBuildings.map((b) => ({ ...b })),
      camps: [],
      traps: [],
      rubble: [],
      troops: [],
      projectiles: [],
      bursts: [],
      floaters: [],
      nextId: 1,
      elixir: Math.max(420, elixir),
      loot: 0,
      ended: false,
      deployedAny: false,
      ambushTriggered: false,
      ambush2Triggered: false,
      ambushKills: 0,
      sealActive: false,
      unlockedColsMask: 0,
      initialCount: freshBuildings.length,
      shakeMag: 0,
      lastShotSfx: 0,
    };
    setActiveBuildings(freshBuildings);
    setRaidCamps([]);
    setRaidTraps([]);
    setRubble([]);
    setTroops([]);
    setProjectiles([]);
    setBursts([]);
    setFloaters([]);
    setDestructionPct(0);
    setLootEarned(0);
    setDestroyedTotal(0);
    setAmbushKills(0);
    setSealActive(false);
  };

  useEffect(() => {
    if (mode === 'RAID') {
      setTestingDefense(false);
      resetRaid(buildEnemyClanBase(level));
    } else if (!testingDefense) {
      setActiveBuildings(village);
      setRubble([]);
      setTroops([]);
      setProjectiles([]);
      setBursts([]);
    }
  }, [level, mode]);

  // Apply live mid-battle scenario dilemma buffs
  const lastBuffSeqRef = useRef(0);
  useEffect(() => {
    if (!scenarioBuff || scenarioBuff.seq === lastBuffSeqRef.current) return;
    lastBuffSeqRef.current = scenarioBuff.seq;
    const s = simRef.current;
    if (s.ended || mode !== 'RAID') return;
    if (scenarioBuff.choice === 'a') {
      s.elixir += 160;
      setElixir(s.elixir);
      const { x, y } = cellCenter(0, 2);
      spawnTroop('dragon', x, y, 'player');
      s.deployedAny = true;
      s.shakeMag = Math.max(s.shakeMag, 8);
      s.floaters.push({
        id: s.nextId++,
        x: 400,
        y: 86,
        text: isAr ? '+160 إكسير + تنين!' : '+160 ELIXIR + DRAGON!',
        color: '#FACC15',
        life: 1.5,
        maxLife: 1.5,
        scale: 1.25,
      });
      playExplosionSfx(!muted, 'big');
    } else {
      for (const t of s.troops) {
        if (t.team === 'player') {
          t.hp = t.maxHp;
          s.bursts.push({ id: s.nextId++, x: t.x, y: t.y, color: '#38BDF8', life: 0.35, maxLife: 0.35, radius: 22 });
        }
      }
      s.floaters.push({
        id: s.nextId++,
        x: 400,
        y: 86,
        text: isAr ? 'شفاء كامل + +20ث!' : 'SQUAD HEALED +20s!',
        color: '#38BDF8',
        life: 1.5,
        maxLife: 1.5,
        scale: 1.25,
      });
      playLevelSfx('levelup', !muted);
    }
  }, [scenarioBuff, mode, isAr, muted]);

  // Helper to spawn a faction troop, monster, or giant siege titan colossus at a given coordinate
  const spawnTroop = (kind: TroopKind, x: number, y: number, team: 'player' | 'enemy', isColossus = false) => {
    const stats = TROOP_STATS[kind];
    const isMonster = kind === 'monster';
    const mIdx = isMonster ? ((simRef.current.nextId % 3) as 0 | 1 | 2) : undefined;
    const baseScale = team === 'player' ? 1 + (level.levelNumber - 1) * 0.08 : 0.85 * level.difficultyMult;
    const colMult = isColossus ? 1.85 : 1;
    const hpScale = team === 'player' ? baseScale * (isMonster ? monsterMult : armyMult) : baseScale * colMult;
    const atkScale = team === 'player' ? (1 + (level.levelNumber - 1) * 0.12) * (isMonster ? monsterMult : weaponMult) : 0.8 * level.difficultyMult * (isColossus ? 1.45 : 1);
    simRef.current.troops.push({
      id: simRef.current.nextId++,
      team,
      kind,
      monsterIdx: mIdx,
      x,
      y,
      hp: Math.round(stats.hp * hpScale),
      maxHp: Math.round(stats.hp * hpScale),
      atk: Math.round(stats.atk * atkScale),
      speed: isColossus ? 42 : stats.speed,
      range: isColossus ? 52 : stats.range,
      cooldown: 0.22,
      bob: Math.random() * 6,
      facing: x < BOARD_X + (COLS * TILE_W) / 2 ? 1 : -1,
      isAir: stats.isAir,
      isColossus,
    });
    simRef.current.bursts.push({
      id: simRef.current.nextId++,
      x,
      y,
      color: isColossus ? '#EF4444' : team === 'enemy' ? eArmy.accentColor : pArmy.accentColor,
      life: 0.34,
      maxLife: 0.34,
      radius: isColossus ? 48 : isMonster ? 32 : 19,
    });
  };

  // One-click Smart Coordinated Raid Plan (Clash Funnel Strategy!)
  const launchSmartRaidPlan = () => {
    if (paused || mode !== 'RAID' || simRef.current.ended) return;
    const plan: { kind: TroopKind; col: number; row: number }[] = [
      { kind: 'giant', col: 0, row: 2 },
      { kind: 'giant', col: 0, row: 3 },
      { kind: 'archer', col: 0, row: 1 },
      { kind: 'archer', col: 0, row: 4 },
      { kind: 'barbarian', col: 1, row: 5 },
      { kind: 'dragon', col: 7, row: 2 },
    ];
    let deployed = 0;
    for (const step of plan) {
      const cost = TROOP_STATS[step.kind].cost;
      if (simRef.current.elixir < cost) continue;
      simRef.current.elixir -= cost;
      const { x, y } = cellCenter(step.col, step.row);
      spawnTroop(step.kind, x, y, 'player');
      deployed += 1;
    }
    if (deployed > 0) {
      simRef.current.deployedAny = true;
      setElixir(simRef.current.elixir);
      simRef.current.floaters.push({
        id: simRef.current.nextId++,
        x: 400,
        y: 80,
        text: isAr ? 'هجوم منسّق ذكي!' : 'SMART FUNNEL RAID!',
        color: '#FACC15',
        life: 1.3,
        maxLife: 1.3,
        scale: 1.2,
      });
      playWarHornSfx(!muted);
    }
  };

  // Test Defense: AI launches a smart raiding party against your custom village!
  const startTestDefense = () => {
    if (paused) return;
    setTestingDefense(true);
    resetRaid(village.map((b) => ({ ...b })));
    const enemyWave: [TroopKind, number, number][] = [
      ['giant', 0, 2],
      ['barbarian', 0, 1],
      ['barbarian', 0, 3],
      ['archer', 7, 1],
      ['archer', 7, 4],
      ['dragon', 7, 2],
    ];
    enemyWave.forEach(([k, c, r]) => {
      const { x, y } = cellCenter(c, r);
      spawnTroop(k, x, y, 'enemy');
    });
    const titanPos = cellCenter(0, 3);
    spawnTroop('monster', titanPos.x, titanPos.y, 'enemy', true);
    simRef.current.deployedAny = true;
    playWarHornSfx(!muted);
    playMonsterRoarSfx(eArmy.monsters[2].archetype, !muted);
  };

  // Main Real-Time Combat & Animation Loop
  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => t + rawDt);
      const dt = rawDt * simSpeed; // 10× slower default battle pace while scenery flows smoothly

      const combatActive = mode === 'RAID' || (mode === 'BUILD' && testingDefense);
      if (!combatActive) {
        raf = requestAnimationFrame(tick);
        return;
      }

      const s = simRef.current;
      if (s.ended) return;

      // Decay screen shake & cannon recoil
      s.shakeMag = Math.max(0, s.shakeMag - rawDt * 18);
      if (s.shakeMag > 0.2) {
        setShake({
          x: (Math.random() - 0.5) * s.shakeMag,
          y: (Math.random() - 0.5) * s.shakeMag,
        });
      } else {
        setShake({ x: 0, y: 0 });
      }
      for (const b of s.buildings) {
        if (b.recoil && b.recoil > 0) b.recoil = Math.max(0, b.recoil - rawDt * 5);
      }

      // 0. Player-placed Forward Siege Forts (fire support bolts + auto-spawn knights!)
      for (const c of s.camps) {
        const cc = cellCenter(c.col, c.row);
        c.cooldown -= dt;
        c.spawnCd -= dt;
        if (c.spawnCd <= 0 && s.troops.filter((t) => t.team === 'player').length < 18) {
          c.spawnCd = 5.6;
          spawnTroop('barbarian', cc.x + 12, cc.y, 'player');
          s.deployedAny = true;
        }
        if (c.cooldown <= 0) {
          const enemyThreat = s.troops
            .filter((tr) => tr.team === 'enemy' && tr.hp > 0 && Math.hypot(tr.x - cc.x, tr.y - cc.y) <= 220)
            .sort((a, b) => Math.hypot(a.x - cc.x, a.y - cc.y) - Math.hypot(b.x - cc.x, b.y - cc.y))[0];
          if (enemyThreat) {
            c.cooldown = 0.85;
            enemyThreat.hp -= 32;
            s.projectiles.push({
              id: s.nextId++,
              x1: cc.x,
              y1: cc.y - 16,
              x2: enemyThreat.x,
              y2: enemyThreat.y - 8,
              progress: 0,
              speed: 3.6,
              arcHeight: 22,
              color: '#38BDF8',
              kind: 'bolt',
            });
          } else {
            const alive = s.buildings.filter((b) => b.hp > 0);
            if (alive.length > 0) {
              alive.sort((a, b) => {
                const ca = cellCenter(a.col, a.row);
                const cb = cellCenter(b.col, b.row);
                return Math.hypot(ca.x - cc.x, ca.y - cc.y) - Math.hypot(cb.x - cc.x, cb.y - cc.y);
              });
              const tgt = alive[0];
              const tc = cellCenter(tgt.col, tgt.row);
              if (Math.hypot(tc.x - cc.x, tc.y - cc.y) <= 270) {
                c.cooldown = 1.05;
                tgt.hp -= 24;
                s.projectiles.push({
                  id: s.nextId++,
                  x1: cc.x,
                  y1: cc.y - 16,
                  x2: tc.x,
                  y2: tc.y - 8,
                  progress: 0,
                  speed: 3.4,
                  arcHeight: 30,
                  color: '#FACC15',
                  kind: 'bolt',
                });
              }
            }
          }
        }
      }

      // 1. Smart Troop AI (targeting priorities, wall-skipping, flying, splash fire)
      for (const t of s.troops) {
        t.bob += dt * 10;
        t.cooldown -= dt;
        const alive = s.buildings.filter((b) => b.hp > 0);
        if (alive.length === 0) continue;

        let pool = alive;
        if (t.kind === 'giant') {
          const defenses = alive.filter((b) => b.kind === 'cannon' || b.kind === 'archer_tower');
          if (defenses.length > 0) pool = defenses;
        } else if (t.kind === 'archer' || t.kind === 'dragon') {
          const nonWalls = alive.filter((b) => b.kind !== 'wall');
          if (nonWalls.length > 0) pool = nonWalls;
        }

        pool.sort((a, b) => {
          const ca = cellCenter(a.col, a.row);
          const cb = cellCenter(b.col, b.row);
          return Math.hypot(ca.x - t.x, ca.y - t.y) - Math.hypot(cb.x - t.x, cb.y - t.y);
        });
        const target = pool[0];
        const tc = cellCenter(target.col, target.row);
        const dist = Math.hypot(tc.x - t.x, tc.y - t.y);
        t.facing = tc.x >= t.x ? 1 : -1;

        if (dist > t.range) {
          t.x += ((tc.x - t.x) / dist) * t.speed * dt;
          t.y += ((tc.y - t.y) / dist) * t.speed * dt;
        } else if (t.cooldown <= 0) {
          t.cooldown = t.kind === 'archer' ? 0.62 : t.kind === 'dragon' ? 0.85 : 0.7;
          target.hp -= t.atk;
          if (t.kind === 'dragon') {
            // Splash fire damages nearby structures!
            for (const adj of alive) {
              if (adj.id === target.id) continue;
              const ac = cellCenter(adj.col, adj.row);
              if (Math.hypot(ac.x - tc.x, ac.y - tc.y) <= 78) {
                adj.hp -= Math.round(t.atk * 0.45);
              }
            }
            s.projectiles.push({
              id: s.nextId++,
              x1: t.x,
              y1: t.y - 16,
              x2: tc.x,
              y2: tc.y - 8,
              progress: 0,
              speed: 3.1,
              arcHeight: 20,
              color: '#F97316',
              kind: 'fireball',
            });
            s.shakeMag = Math.max(s.shakeMag, 4.5);
          } else if (t.kind === 'archer') {
            s.projectiles.push({
              id: s.nextId++,
              x1: t.x,
              y1: t.y - 8,
              x2: tc.x,
              y2: tc.y - 10,
              progress: 0,
              speed: 3.6,
              arcHeight: 26,
              color: '#FEF08A',
              kind: 'arrow',
            });
          } else {
            s.bursts.push({ id: s.nextId++, x: tc.x, y: tc.y, color: '#FEF08A', life: 0.22, maxLife: 0.22, radius: 14 });
          }

          s.floaters.push({
            id: s.nextId++,
            x: tc.x + (Math.random() - 0.5) * 14,
            y: tc.y - 24,
            text: `-${t.atk}`,
            color: t.kind === 'dragon' ? '#FB923C' : '#FFFFFF',
            life: 0.65,
            maxLife: 0.65,
            scale: 0.85,
          });
          if (now / 1000 - s.lastShotSfx > 0.22) {
            s.lastShotSfx = now / 1000;
            playWeaponSfx(t.kind === 'dragon' ? 'mortar' : t.kind === 'archer' ? 'arrow' : 'blade', !muted);
          }
        }
      }

      // 2. Smart Defense AI (Cannon=Ground Only/Tank First, Archer Tower=Air+Ground, Fortress/Castle=Heavy Royal Bolt)
      for (const b of s.buildings) {
        if (b.hp <= 0) continue;
        const canShoot =
          b.kind === 'cannon' ||
          b.kind === 'archer_tower' ||
          b.kind === 'fortress' ||
          b.kind === 'castle' ||
          (b.kind === 'townhall' && b.level >= 3);
        if (!canShoot) continue;

        b.cooldown = (b.cooldown ?? 0.4) - dt;
        const bc = cellCenter(b.col, b.row);
        const rng = b.kind === 'castle' ? 245 : b.kind === 'fortress' ? 225 : b.kind === 'archer_tower' ? 205 : b.kind === 'townhall' ? 185 : 160;
        const valid = s.troops.filter(
          (tr) => tr.hp > 0 && Math.hypot(tr.x - bc.x, tr.y - bc.y) <= rng && (b.kind !== 'cannon' || !tr.isAir)
        );
        if (valid.length === 0) continue;

        // Cannons smartly prioritize high-HP tanks (Giants); Archer Towers prioritize nearest air/ground
        if (b.kind === 'cannon') {
          valid.sort((a, z) => z.maxHp - a.maxHp);
        } else {
          valid.sort((a, z) => Math.hypot(a.x - bc.x, a.y - bc.y) - Math.hypot(z.x - bc.x, z.y - bc.y));
        }
        const target = valid[0];
        b.aimAngle = (Math.atan2(target.y - bc.y, target.x - bc.x) * 180) / Math.PI;

        if (b.cooldown > 0) continue;
        b.cooldown = b.kind === 'archer_tower' ? 0.78 : b.kind === 'townhall' ? 0.95 : 1.05;
        b.recoil = 1;

        const dmg = Math.round(
          (b.kind === 'cannon' ? 26 : b.kind === 'townhall' ? 22 : 17) * (1 + (b.level - 1) * 0.22) * (testingDefense ? 1 : level.difficultyMult)
        );
        target.hp -= dmg;
        s.projectiles.push({
          id: s.nextId++,
          x1: bc.x,
          y1: bc.y - 12,
          x2: target.x,
          y2: target.y - (target.isAir ? 16 : 4),
          progress: 0,
          speed: b.kind === 'cannon' ? 2.6 : 3.7,
          arcHeight: b.kind === 'cannon' ? 30 : 22,
          color: b.kind === 'townhall' ? '#FACC15' : b.kind === 'cannon' ? '#0F172A' : '#FCA5A5',
          kind: b.kind === 'cannon' ? 'cannonball' : b.kind === 'townhall' ? 'bolt' : 'arrow',
        });
      }

      // 3. Remove destroyed buildings -> Rubble + Loot + Explosion Shake
      const aliveBuildings: VillageBuilding[] = [];
      for (const b of s.buildings) {
        if (b.hp <= 0) {
          const bc = cellCenter(b.col, b.row);
          s.rubble.push({ id: b.id, x: bc.x, y: bc.y, size: b.kind === 'townhall' ? 28 : 20 });
          s.bursts.push({ id: s.nextId++, x: bc.x, y: bc.y, color: '#F97316', life: 0.5, maxLife: 0.5, radius: b.kind === 'townhall' ? 56 : 42 });
          s.shakeMag = Math.max(s.shakeMag, b.kind === 'townhall' ? 11 : 6.5);
          if (!testingDefense) {
            const reward = b.kind === 'townhall' ? 260 : b.kind === 'storage' ? 130 : 65;
            s.loot += reward;
            s.floaters.push({
              id: s.nextId++,
              x: bc.x,
              y: bc.y - 16,
              text: `+${reward}G`,
              color: '#FACC15',
              life: 1.05,
              maxLife: 1.05,
              scale: 1.15,
            });
          }
          playExplosionSfx(!muted, b.kind === 'townhall' ? 'mega' : 'big');
        } else {
          aliveBuildings.push(b);
        }
      }
      s.buildings = aliveBuildings;

      const destroyedCount = s.initialCount - aliveBuildings.length;
      const pct = Math.round((destroyedCount / Math.max(1, s.initialCount)) * 100);
      const thAlive = aliveBuildings.some((b) => b.kind === 'townhall');

      // Dramatic mid-raid ambush: rival defending troops + GIANT SIEGE TITAN rush from Town Hall!
      if (!testingDefense && !s.ambushTriggered && pct >= 35 && thAlive) {
        s.ambushTriggered = true;
        s.sealActive = true;
        const th = aliveBuildings.find((b) => b.kind === 'townhall');
        if (th) {
          const tc = cellCenter(th.col, th.row);
          const extra: TroopKind[] = level.difficultyMult >= 1.7 ? ['barbarian', 'barbarian', 'archer'] : ['barbarian', 'archer'];
          extra.forEach((k, idx) => {
            spawnTroop(k, tc.x + (idx - 1) * 26, tc.y + 18, 'enemy');
          });
          spawnTroop('monster', tc.x + 12, tc.y + 14, 'enemy', true);
          s.shakeMag = Math.max(s.shakeMag, 10);
          s.floaters.push({
            id: s.nextId++,
            x: tc.x,
            y: tc.y - 38,
            text: isAr ? `عملاق حصار + كمين ${scenario?.rivalNameAr ?? 'العدو'}! (قُفل العمود الأخير)` : `SIEGE TITAN + ${scenario?.rivalName ?? 'RIVAL'} AMBUSH!`,
            color: '#F87171',
            life: 1.9,
            maxLife: 1.9,
            scale: 1.2,
          });
          playWarHornSfx(!muted);
          playMonsterRoarSfx(eArmy.monsters[2].archetype, !muted);
        }
      }

      // Second elite ambush wave at 65% destruction with Siege Titan!
      if (!testingDefense && !s.ambush2Triggered && pct >= 65 && thAlive) {
        s.ambush2Triggered = true;
        s.sealActive = true;
        const th = aliveBuildings.find((b) => b.kind === 'townhall');
        if (th) {
          const tc = cellCenter(th.col, th.row);
          const extra2: TroopKind[] =
            level.levelNumber >= 4 || level.difficultyMult >= 1.55
              ? ['barbarian', 'archer', 'dragon']
              : ['barbarian', 'barbarian', 'archer'];
          extra2.forEach((k, idx) => {
            spawnTroop(k, tc.x + (idx - 1) * 28, tc.y + 12, 'enemy');
          });
          spawnTroop('monster', tc.x - 10, tc.y + 16, 'enemy', true);
          s.shakeMag = Math.max(s.shakeMag, 11);
          s.floaters.push({
            id: s.nextId++,
            x: tc.x,
            y: tc.y - 40,
            text: isAr ? `حرس القلعة الأخير + عملاق!` : `LAST GUARD + COLOSSUS!`,
            color: '#FACC15',
            life: 1.9,
            maxLife: 1.9,
            scale: 1.28,
          });
          playWarHornSfx(!muted);
          playMonsterRoarSfx(eArmy.monsters[1].archetype, !muted);
        }
      }

      // Enemy ambush defenders strike nearby player troops
      for (const def of s.troops) {
        if (def.team !== 'enemy' || def.hp <= 0) continue;
        const foes = s.troops.filter((p) => p.team === 'player' && p.hp > 0);
        if (foes.length === 0) continue;
        foes.sort((a, b) => Math.hypot(a.x - def.x, a.y - def.y) - Math.hypot(b.x - def.x, b.y - def.y));
        const tgt = foes[0];
        const d = Math.hypot(tgt.x - def.x, tgt.y - def.y);
        if (d > def.range) {
          // Slow enemy ambush defenders trying to wade across the river moat (col 1 -> 2)!
          const inMoat = def.x >= BOARD_X + TILE_W * 0.7 && def.x <= BOARD_X + TILE_W * 1.45;
          const spd = def.speed * (inMoat ? 0.52 : 1);
          def.x += ((tgt.x - def.x) / d) * spd * dt;
          def.y += ((tgt.y - def.y) / d) * spd * dt;
          def.facing = tgt.x >= def.x ? 1 : -1;
        } else if (def.cooldown <= 0) {
          def.cooldown = 0.72;
          tgt.hp -= def.atk;
          s.bursts.push({ id: s.nextId++, x: tgt.x, y: tgt.y, color: '#EF4444', life: 0.2, maxLife: 0.2, radius: 13 });
        }
      }

      // Update placed Raid Traps (damage & knockback enemy ambushers/raiders!)
      for (const tr of s.traps) {
        if (tr.cd > 0) tr.cd -= dt;
        if (tr.cd > 0 || tr.charges <= 0) continue;
        const tc = cellCenter(tr.col, tr.row);
        const foe = s.troops.find((e) => e.team === 'enemy' && e.hp > 0 && Math.hypot(e.x - tc.x, e.y - tc.y) <= 44);
        if (foe) {
          tr.cd = 1.4;
          tr.charges -= 1;
          const tDmg = Math.round(62 * trapMult);
          foe.hp -= tDmg;
          s.bursts.push({ id: s.nextId++, x: tc.x, y: tc.y, color: '#F97316', life: 0.36, maxLife: 0.36, radius: 34 });
          s.floaters.push({ id: s.nextId++, x: tc.x, y: tc.y - 18, text: `TRAP -${tDmg}`, color: '#FACC15', life: 0.85, maxLife: 0.85 });
          playWeaponSfx('trap', !muted);
          playExplosionSfx(!muted, 'small');
        }
      }
      s.traps = s.traps.filter((tr) => tr.charges > 0);

      // Count defeated enemy ambushers/titans and dynamically unlock columns
      for (const tr of s.troops) {
        if (tr.hp <= 0 && tr.team === 'enemy') {
          s.ambushKills += tr.isColossus ? 2 : 1;
          if (tr.isColossus) {
            s.sealActive = false;
            s.shakeMag = Math.max(s.shakeMag, 9);
            s.floaters.push({
              id: s.nextId++,
              x: tr.x,
              y: tr.y - 26,
              text: isAr ? 'سقط عملاق العدو — انفتحت المنطقة!' : 'TITAN SLAIN — ZONE OPEN!',
              color: '#4ADE80',
              life: 1.6,
              maxLife: 1.6,
              scale: 1.15,
            });
            playExplosionSfx(!muted, 'mega');
            playWarHornSfx(!muted);
          }
        }
      }
      if (!testingDefense) {
        [5, 6, 7].forEach((cIdx, bIdx) => {
          const bit = 1 << bIdx;
          if ((s.unlockedColsMask & bit) === 0 && !getRaidColLock(cIdx, destroyedCount, s.ambushKills, false).locked) {
            s.unlockedColsMask |= bit;
            const uc = cellCenter(cIdx, 2);
            s.floaters.push({
              id: s.nextId++,
              x: uc.x,
              y: uc.y - 40,
              text: isAr ? `تم فتح العمود ${cIdx + 1}!` : `COL ${cIdx + 1} UNLOCKED!`,
              color: '#4ADE80',
              life: 1.5,
              maxLife: 1.5,
              scale: 1.1,
            });
            playWarHornSfx(!muted);
          }
        });
      }

      s.troops = s.troops.filter((t) => t.hp > 0);
      s.projectiles = s.projectiles
        .map((p) => ({ ...p, progress: p.progress + p.speed * rawDt }))
        .filter((p) => p.progress < 1);
      s.bursts = s.bursts.map((bu) => ({ ...bu, life: bu.life - rawDt })).filter((bu) => bu.life > 0);
      s.floaters = s.floaters.map((f) => ({ ...f, life: f.life - rawDt })).filter((f) => f.life > 0);

      setActiveBuildings(aliveBuildings.map((b) => ({ ...b })));
      setRaidCamps([...s.camps]);
      setRaidTraps([...s.traps]);
      setRubble([...s.rubble]);
      setTroops([...s.troops]);
      setProjectiles([...s.projectiles]);
      setBursts([...s.bursts]);
      setFloaters([...s.floaters]);
      setDestructionPct(pct);
      setLootEarned(s.loot);
      setDestroyedTotal(destroyedCount);
      setAmbushKills(s.ambushKills);
      setSealActive(s.sealActive);

      if (testingDefense) {
        if (s.troops.length === 0 || !thAlive || pct >= 100) {
          s.ended = true;
          s.floaters.push({
            id: s.nextId++,
            x: 400,
            y: 90,
            text: thAlive ? (isAr ? 'صمدت دفاعات قريتك!' : 'VILLAGE DEFENSE HELD!') : (isAr ? 'تم اختراق قريتك — عزّز الأبراج!' : 'DEFENSE BREACHED — UPGRADE!'),
            color: thAlive ? '#4ADE80' : '#F87171',
            life: 1.8,
            maxLife: 1.8,
            scale: 1.2,
          });
          setFloaters([...s.floaters]);
          window.setTimeout(() => {
            setTestingDefense(false);
            setActiveBuildings(village);
            setRubble([]);
            setTroops([]);
            setDestructionPct(0);
          }, 1600);
        }
        return;
      }

      if (pct >= 100 || !thAlive) {
        s.ended = true;
        setGold((g) => g + s.loot);
        setElixir((e) => e + Math.round(s.loot * 0.75));
        onWin(s.loot + pct * 9);
        return;
      }

      if (s.deployedAny && s.troops.length === 0 && s.elixir < 15 && pct < 50) {
        s.ended = true;
        onLose(s.loot + pct * 4);
        return;
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, simSpeed, mode, testingDefense, level, muted, onWin, onLose, village, isAr]);

  const handleTileClick = (col: number, row: number) => {
    if (paused || testingDefense) return;
    if (mode === 'BUILD') {
      const existing = village.find((b) => b.col === col && b.row === row);
      if (existing) {
        setSelectedVillageId(existing.id);
        return;
      }
      const cost = BUILDING_COSTS[buildPick];
      if (gold < cost.gold || elixir < cost.elixir) return;
      setGold((g) => g - cost.gold);
      setElixir((e) => e - cost.elixir);
      const hpVal =
        buildPick === 'castle' ? 520 : buildPick === 'fortress' ? 360 : buildPick === 'wall' ? 230 : 180;
      const next = [
        ...village,
        {
          id: `vb-${Date.now()}`,
          kind: buildPick,
          col,
          row,
          level: 1,
          hp: hpVal,
          maxHp: hpVal,
        },
      ];
      setVillage(next);
      setActiveBuildings(next);
      playLevelSfx('collect', !muted);
      return;
    }

    // Dynamic locked drop columns in RAID mode
    const destroyedNow = simRef.current.initialCount - simRef.current.buildings.length;
    const lockInfo = getRaidColLock(col, destroyedNow, simRef.current.ambushKills, simRef.current.sealActive);
    if (lockInfo.locked) {
      const { x, y } = cellCenter(col, row);
      simRef.current.shakeMag = Math.max(simRef.current.shakeMag, 4);
      simRef.current.floaters.push({
        id: simRef.current.nextId++,
        x,
        y: y - 20,
        text: isAr ? lockInfo.fullAr : lockInfo.fullEn,
        color: '#F87171',
        life: 1.3,
        maxLife: 1.3,
        scale: 0.92,
      });
      setFloaters([...simRef.current.floaters]);
      playLevelSfx('hurt', !muted);
      return;
    }

    if (troopPick === 'camp') {
      if (simRef.current.elixir < 60) return;
      const occupied = simRef.current.camps.some((c) => c.col === col && c.row === row);
      if (occupied) return;
      simRef.current.elixir -= 60;
      simRef.current.deployedAny = true;
      simRef.current.camps.push({ id: simRef.current.nextId++, col, row, cooldown: 0.6, spawnCd: 4.5 });
      const { x, y } = cellCenter(col, row);
      simRef.current.bursts.push({ id: simRef.current.nextId++, x, y, color: '#FACC15', life: 0.4, maxLife: 0.4, radius: 34 });
      setElixir(simRef.current.elixir);
      setRaidCamps([...simRef.current.camps]);
      playLevelSfx('levelup', !muted);
      return;
    }

    if (troopPick === 'trap') {
      if (simRef.current.elixir < 30) return;
      simRef.current.elixir -= 30;
      const kinds: ('spike' | 'fire' | 'frost')[] = ['spike', 'fire', 'frost'];
      simRef.current.traps.push({ id: simRef.current.nextId++, col, row, kind: kinds[simRef.current.traps.length % 3], charges: 4 + Math.floor(upgrades.traps / 2), cd: 0 });
      const { x, y } = cellCenter(col, row);
      simRef.current.bursts.push({ id: simRef.current.nextId++, x, y, color: '#F97316', life: 0.32, maxLife: 0.32, radius: 26 });
      setElixir(simRef.current.elixir);
      setRaidTraps([...simRef.current.traps]);
      playWeaponSfx('trap', !muted);
      return;
    }

    const stats = TROOP_STATS[troopPick];
    if (simRef.current.elixir < stats.cost) return;
    const { x, y } = cellCenter(col, row);
    simRef.current.elixir -= stats.cost;
    simRef.current.deployedAny = true;
    setElixir(simRef.current.elixir);
    spawnTroop(troopPick, x, y, 'player');
    setTroops([...simRef.current.troops]);
    if (troopPick === 'monster' || troopPick === 'dragon') {
      playMonsterRoarSfx(troopPick === 'dragon' ? 'dragon' : pArmy.monsters[0].archetype, !muted);
    } else {
      playWeaponSfx(troopPick === 'archer' ? 'arrow' : 'blade', !muted);
    }
  };

  const selectedBuilding = village.find((b) => b.id === selectedVillageId) ?? null;
  const upgradeSelected = () => {
    if (!selectedBuilding || selectedBuilding.level >= 4) return;
    const upCost = 90 + selectedBuilding.level * 60;
    if (gold < upCost) return;
    setGold((g) => g - upCost);
    const next = village.map((b) =>
      b.id === selectedBuilding.id
        ? { ...b, level: b.level + 1, hp: b.maxHp + 85, maxHp: b.maxHp + 85 }
        : b
    );
    setVillage(next);
    setActiveBuildings(next);
    playLevelSfx('levelup', !muted);
  };

  const stars = destructionPct >= 100 ? 3 : destructionPct >= 70 ? 2 : destructionPct >= 50 ? 1 : 0;

  // Depth-sorted entities so front walls/towers properly overlap units behind them
  const depthQueue = useMemo(() => {
    const items: Array<{ sortY: number; key: string; node: ReactNode }> = [];
    for (const b of activeBuildings) {
      const { y } = cellCenter(b.col, b.row);
      items.push({
        sortY: y,
        key: `b-${b.id}`,
        node: (
          <g
            onClick={() => mode === 'BUILD' && !testingDefense && setSelectedVillageId(b.id)}
            className="cursor-pointer"
          >
            <BuildingSprite
              b={b}
              enemy={mode === 'RAID'}
              showHp={mode === 'RAID' || testingDefense}
              time={time}
              selected={mode === 'BUILD' && b.id === selectedVillageId}
            />
          </g>
        ),
      });
    }
    for (const t of troops) {
      items.push({
        sortY: t.y + (t.isAir ? 140 : 4),
        key: `t-${t.id}`,
        node: <TroopSprite t={t} time={time} army={t.team === 'enemy' ? eArmy : pArmy} />,
      });
    }
    items.sort((a, b) => a.sortY - b.sortY);
    return items;
  }, [activeBuildings, troops, mode, testingDefense, time, selectedVillageId, pArmy, eArmy]);

  return (
    <div className="space-y-3">
      {/* Top Resource & Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 font-code tabular-nums text-[#111827]">
          <span className="font-semibold text-[#B45309]">{isAr ? 'الذهب:' : 'Gold:'} {gold}</span>
          <span>·</span>
          <span className="font-semibold text-[#A21CAF]">{isAr ? 'الإكسير:' : 'Elixir:'} {elixir}</span>
          <span>·</span>
          <span>{isAr ? 'الدمار:' : 'Destruction:'} <strong>{destructionPct}%</strong></span>
          <span>·</span>
          <span className="inline-flex items-center gap-0.5 text-[#EAB308]">
            {[1, 2, 3].map((st) => (
              <Star key={st} className={`w-3.5 h-3.5 ${st <= stars ? 'fill-current' : 'opacity-30'}`} />
            ))}
          </span>
          {mode === 'RAID' && (
            <>
              <span>·</span>
              <span>{isAr ? 'الغنائم:' : 'Loot:'} <strong>+{lootEarned}</strong></span>
              <span>·</span>
              <span className="font-semibold text-[#7C3AED]">
                {isAr ? `مبانٍ مدمّرة: ${destroyedTotal} · قتلى كمين: ${ambushKills}` : `Razed: ${destroyedTotal} · Ambush KO: ${ambushKills}`}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('RAID')}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'RAID' ? 'bg-[#DC2626] text-white' : 'text-[#5B6472] hover:text-[#111827]'
            }`}
          >
            <Swords className="w-3.5 h-3.5" />
            <span>{isAr ? 'غارة (Raid)' : 'Raid Base'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('BUILD')}
            className={`inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
              mode === 'BUILD' ? 'bg-[#2563EB] text-white' : 'text-[#5B6472] hover:text-[#111827]'
            }`}
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>{isAr ? 'قريتي (Build)' : 'My Village'}</span>
          </button>
        </div>
      </div>

      {/* Large Zoomed-Out 960x540 Battlefield with Hills, Craters, Obstacles & Twin Faction Outposts */}
      <div className="rounded-xl overflow-hidden border-2 border-[#1E293B] shadow-xl ring-1 ring-[#FACC15]/20" style={{ backgroundColor: pArmy.skyTop }}>
        <svg viewBox="0 0 960 540" className="w-full h-auto block select-none">
          <StrategySvgDefs prefix="cr" />
          <rect x="0" y="0" width="960" height="540" fill={mode === 'RAID' ? eArmy.groundB : pArmy.groundB} />
          <rect x="0" y="0" width="960" height="540" fill="url(#cr-masonry)" opacity="0.2" />
          {CR_HILLS.map(([hx, hy, rx, ry], hi) => (
            <g key={`crh-${hi}`}>
              <ellipse cx={hx} cy={hy + 3} rx={rx + 4} ry={ry + 3} fill="rgba(2,6,23,0.34)" />
              <ellipse cx={hx} cy={hy} rx={rx} ry={ry} fill={hi % 2 === 0 ? pArmy.groundA : eArmy.groundA} opacity="0.78" stroke="rgba(15,23,42,0.4)" strokeWidth="1.2" />
              <ellipse cx={hx - 6} cy={hy - 4} rx={rx * 0.6} ry={ry * 0.42} fill="rgba(255,247,214,0.1)" />
            </g>
          ))}
          {CR_PITS.map(([px, py, rx, ry], pi) => (
            <ellipse key={`crp-${pi}`} cx={px} cy={py} rx={rx} ry={ry} fill="#0F172A" opacity="0.58" />
          ))}
          <g transform={`translate(${80 + shake.x} ${38 + shake.y})`}>
            {/* Outer lush forest & river backdrop */}
            <rect x="-12" y="-12" width="824" height="488" fill={level.palette.boardBg} opacity="0.92" />
            {/* Enchanted Medieval Castle Moat Stream + Wooden Bridge + Lily Pads */}
            <path d="M 0 0 L 800 0 L 800 34 Q 600 46 400 28 T 0 36 Z" fill="#0369A1" opacity="0.68" />
            {[80, 210, 360, 520, 690].map((rx, i) => (
              <line
                key={i}
                x1={rx + Math.sin(time * 2 + i) * 8}
                y1={14 + (i % 2) * 6}
                x2={rx + 28 + Math.sin(time * 2 + i) * 8}
                y2={14 + (i % 2) * 6}
                stroke="#BAE6FD"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.6"
              />
            ))}
            <ellipse cx="148" cy="20" rx="8" ry="4" fill="#15803D" />
            <ellipse cx="610" cy="22" rx="7" ry="3.5" fill="#16A34A" />
            <rect x="378" y="4" width="44" height="34" rx="2" fill="url(#cr-wood)" stroke="#0F172A" strokeWidth="1.4" />

            {/* Deep Enchanted Pine & Oak Forest + Mossy Ruins + Arcane Crystals */}
            <FantasyPineTree x={28} y={64} scale={1.1} />
            <FantasyOakTree x={30} y={176} scale={1.0} />
            <AncientRuinPillar x={32} y={248} scale={0.9} glow="url(#cr-glow)" />
            <FantasyPineTree x={28} y={316} scale={1.15} />
            <ArcaneCrystalCluster x={32} y={396} scale={1.0} color="#38BDF8" glow="url(#cr-glow)" />

            <FantasyOakTree x={772} y={68} scale={1.05} />
            <ArcaneCrystalCluster x={770} y={142} scale={0.95} color="#A855F7" glow="url(#cr-glow)" />
            <FantasyPineTree x={772} y={214} scale={1.15} />
            <AncientRuinPillar x={768} y={292} scale={0.9} glow="url(#cr-glow)" />
            <FantasyOakTree x={772} y={388} scale={1.05} />

            <FantasyPineTree x={160} y={442} scale={0.95} />
            <MedievalLanternPost x={260} y={432} time={time} glow="url(#cr-glow)" />
            <FantasyOakTree x={410} y={442} scale={0.92} />
            <MedievalLanternPost x={550} y={432} time={time} glow="url(#cr-glow)" />
            <FantasyPineTree x={660} y={442} scale={0.95} />

            {/* Beveled Timber-Framed Village Ground */}
            <rect x={BOARD_X - 8} y={BOARD_Y - 8} width={COLS * TILE_W + 16} height={ROWS * TILE_H + 18} rx="14" fill="rgba(2,6,23,0.44)" />
            <rect x={BOARD_X - 5} y={BOARD_Y - 5} width={COLS * TILE_W + 10} height={ROWS * TILE_H + 10} rx="11" fill="#78350F" opacity="0.55" />

            {/* 8x6 Grid Tiles with subtle grass tufts & flowers */}
            {Array.from({ length: ROWS }).map((_, r) =>
              Array.from({ length: COLS }).map((__, c) => {
                const isEdge = r === 0 || r === ROWS - 1 || c === 0 || c === COLS - 1;
                const tx = BOARD_X + c * TILE_W;
                const ty = BOARD_Y + r * TILE_H;
                const dotSeed = hashRand(r * COLS + c, 9);
                return (
                  <g key={`${c}-${r}`} className="cursor-pointer" onClick={() => handleTileClick(c, r)}>
                    <rect
                      x={tx}
                      y={ty}
                      width={TILE_W}
                      height={TILE_H}
                      fill={(c + r) % 2 === 0 ? level.palette.tileA : level.palette.tileB}
                      stroke={mode === 'RAID' && isEdge ? 'rgba(250,204,21,0.52)' : 'rgba(255,255,255,0.06)'}
                      strokeWidth={mode === 'RAID' && isEdge ? 1.5 : 0.9}
                    />
                    {dotSeed > 0.72 && (
                      <circle cx={tx + 18 + dotSeed * 36} cy={ty + 14 + (dotSeed * 19) % 28} r={2} fill="#FEF08A" opacity="0.35" />
                    )}
                  </g>
                );
              })
            )}

            {/* Dynamic Restricted Drop-Zone Column Barriers in RAID mode */}
            {mode === 'RAID' &&
              ([5, 6, 7] as const).map((colIdx) => {
                const lockInfo = getRaidColLock(colIdx, destroyedTotal, ambushKills, sealActive);
                if (!lockInfo.locked) return null;
                const x = BOARD_X + colIdx * TILE_W;
                return (
                  <g key={`lock-col-${colIdx}`} pointerEvents="none">
                    <rect
                      x={x + 1}
                      y={BOARD_Y + 1}
                      width={TILE_W - 2}
                      height={ROWS * TILE_H - 2}
                      fill="rgba(127,29,29,0.28)"
                      stroke="#F87171"
                      strokeWidth="1.8"
                      strokeDasharray="6 4"
                    />
                    <g transform={`translate(${x + TILE_W / 2} ${BOARD_Y + 26})`}>
                      <rect x="-26" y="-11" width="52" height="20" rx="10" fill="rgba(15,23,42,0.9)" stroke="#F87171" strokeWidth="1.1" />
                      <text y="3" textAnchor="middle" fill="#FEE2E2" fontSize="8.5" fontWeight="800">
                        {isAr ? `🔒 ${lockInfo.shortAr}` : `🔒 ${lockInfo.shortEn}`}
                      </text>
                    </g>
                  </g>
                );
              })}

            {/* Dividing Rushing River Stream & Wooden Crossing Bridge + Player West Bank Keep (RAID mode) */}
            {mode === 'RAID' && (
              <g pointerEvents="none">
                <rect x={BOARD_X + TILE_W * 1.15} y={BOARD_Y} width={28} height={ROWS * TILE_H} fill="#0284C7" opacity="0.62" />
                {[0, 1, 2, 3, 4].map((ri) => {
                  const ry = BOARD_Y + ((ri * 74 + time * 36) % (ROWS * TILE_H - 18));
                  return (
                    <line
                      key={ri}
                      x1={BOARD_X + TILE_W * 1.15 + 8}
                      y1={ry}
                      x2={BOARD_X + TILE_W * 1.15 + 18}
                      y2={ry + 16}
                      stroke="#BAE6FD"
                      strokeWidth="2"
                      strokeLinecap="round"
                      opacity="0.72"
                    />
                  );
                })}
                {/* Twin Wooden Crossing Bridges */}
                {[BOARD_Y + TILE_H * 1.6, BOARD_Y + TILE_H * 3.6].map((by, bi) => (
                  <g key={bi} transform={`translate(${BOARD_X + TILE_W * 1.15 - 6} ${by})`}>
                    <rect x="0" y="0" width="40" height="36" rx="2" fill="url(#cr-wood)" stroke="#0F172A" strokeWidth="1.5" />
                    <line x1="8" y1="0" x2="8" y2="36" stroke="#451A03" strokeWidth="1.2" />
                    <line x1="20" y1="0" x2="20" y2="36" stroke="#451A03" strokeWidth="1.2" />
                    <line x1="32" y1="0" x2="32" y2="36" stroke="#451A03" strokeWidth="1.2" />
                  </g>
                ))}
                {/* Clear Territory Isolation Boxes in RAID Mode */}
                <rect x={BOARD_X + 2} y={BOARD_Y + 2} width={TILE_W * 1.1} height={ROWS * TILE_H - 4} rx="8" fill="rgba(56,189,248,0.1)" stroke="#38BDF8" strokeWidth="2" strokeDasharray="6 4" />
                <rect x={BOARD_X + TILE_W * 1.54} y={BOARD_Y + 2} width={COLS * TILE_W - TILE_W * 1.56} height={ROWS * TILE_H - 4} rx="8" fill="rgba(248,113,113,0.06)" stroke="#F87171" strokeWidth="2.2" strokeDasharray="7 5" />
                <g transform={`translate(${BOARD_X + 46} ${BOARD_Y - 12})`}>
                  <rect x="-58" y="-12" width="116" height="22" rx="11" fill="rgba(12,74,110,0.92)" stroke="#38BDF8" strokeWidth="1.4" />
                  <text x="0" y="3" textAnchor="middle" fill="#E0F2FE" fontSize="9.8" fontWeight="800">
                    {isAr ? 'منطقتك →' : 'YOUR SIDE →'}
                  </text>
                </g>
                <g transform={`translate(${BOARD_X + TILE_W * 4.7} ${BOARD_Y - 12})`}>
                  <rect x="-112" y="-12" width="224" height="22" rx="11" fill="rgba(127,29,29,0.92)" stroke="#F87171" strokeWidth="1.4" />
                  <text x="0" y="3" textAnchor="middle" fill="#FEE2E2" fontSize="10" fontWeight="800">
                    {isAr ? 'قاعدة العدو — دمّرها!' : 'ENEMY BASE — DESTROY!'}
                  </text>
                </g>
                {/* Smaller Player Faction Bastion on the West Bank */}
                <FactionCastle army={pArmy} x={34} y={222} scale={0.48} hpPct={1} time={time} hpColor="#22C55E" />
                <g transform="translate(34 156)">
                  <rect x="-28" y="-9" width="56" height="16" rx="8" fill="#0284C7" stroke="#E0F2FE" strokeWidth="1.1" />
                  <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="8.8" fontWeight="800">
                    {isAr ? 'أنت' : 'YOU'}
                  </text>
                </g>
              </g>
            )}

            {/* Rubble craters & rising smoke from destroyed buildings */}
            {rubble.map((rb) => {
              const smokeY = (time * 22 + rb.x) % 24;
              return (
                <g key={rb.id} transform={`translate(${rb.x} ${rb.y})`}>
                  <ellipse cx="0" cy="6" rx={rb.size} ry={rb.size * 0.45} fill="#1E293B" opacity="0.72" />
                  <polygon points="-10,6 -4,-2 4,3 10,8" fill="#475569" />
                  <polygon points="-2,10 6,4 12,10" fill="#64748B" />
                  <circle cx={Math.sin(time * 2 + rb.x) * 4} cy={-4 - smokeY} r={6 + smokeY * 0.2} fill="#334155" opacity={Math.max(0, 0.42 - smokeY / 60)} />
                </g>
              );
            })}

            {/* Placed Interactive Raid Traps */}
            {raidTraps.map((tr) => {
              const tc = cellCenter(tr.col, tr.row);
              return (
                <g key={`rt-${tr.id}`} transform={`translate(${tc.x} ${tc.y})`}>
                  <ellipse rx="16" ry="8" fill={tr.kind === 'fire' ? 'rgba(249,115,22,0.5)' : 'rgba(226,232,240,0.4)'} stroke="#0F172A" strokeWidth="1.2" />
                  <polygon points="-7,2 0,-8 7,2" fill="#FACC15" />
                </g>
              );
            })}

            {/* Player-Placed Forward Siege Forts (in RAID mode) */}
            {mode === 'RAID' &&
              raidCamps.map((c) => {
                const cc = cellCenter(c.col, c.row);
                return (
                  <g key={`rc-${c.id}`} transform={`translate(${cc.x} ${cc.y}) scale(0.84)`} filter="url(#cr-shadow)">
                    <ellipse cx="0" cy="12" rx="22" ry="9" fill="rgba(2,6,23,0.4)" />
                    <rect x="-16" y="-12" width="32" height="22" rx="2" fill={pArmy.armorColor} stroke="#FACC15" strokeWidth="1.6" />
                    <polygon points="-19,-12 0,-32 19,-12" fill={pArmy.primaryColor} stroke="#0F172A" strokeWidth="1.4" />
                    <circle cx="0" cy="-2" r="3.6" fill={pArmy.accentColor} filter="url(#cr-glow)" />
                  </g>
                );
              })}

            {/* Depth-sorted 2.5D Buildings & Troops */}
            {depthQueue.map((item) => (
              <g key={item.key}>{item.node}</g>
            ))}

            {/* Arcing Cannonballs, Arrows, Fireballs & Bolts */}
            <ArcProjectileLayer items={projectiles} glowFilter="url(#cr-glow)" />

            {/* Explosion Shockwaves */}
            {bursts.map((bu) => {
              const p = 1 - bu.life / bu.maxLife;
              return (
                <g key={bu.id} opacity={Math.max(0, 1 - p)}>
                  <circle cx={bu.x} cy={bu.y} r={bu.radius * (0.28 + p * 0.9)} fill={bu.color} opacity={0.55} />
                  <circle cx={bu.x} cy={bu.y} r={bu.radius * (0.25 + p * 1.05)} fill="none" stroke="#FEF08A" strokeWidth={3.5 * (1 - p) + 1} />
                </g>
              );
            })}

            {/* Ambient Biome Particles */}
            <AmbientAtmosphere width={800} height={464} level={level} time={time} count={14} />

            {/* Floating Damage / Gold / Callout Text */}
            <FloatingTextLayer items={floaters} />
          </g>

          <GodRaysOverlay width={960} height={540} prefix="cr" />
          <rect x="0" y="0" width="960" height="540" fill="url(#cr-sun)" pointerEvents="none" />
          <rect x="0" y="0" width="960" height="540" fill="url(#cr-vignette)" pointerEvents="none" />
        </svg>
      </div>

      {/* Bottom Controls: Troops + Smart Raid Plan OR Village Builder + Test Defense */}
      {mode === 'RAID' ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(TROOP_STATS) as TroopKind[]).map((tk) => {
              const st = TROOP_STATS[tk];
              return (
                <button
                  key={tk}
                  type="button"
                  onClick={() => setTroopPick(tk)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                    troopPick === tk
                      ? 'bg-[#111827] text-white border-[#111827]'
                      : 'bg-white text-[#111827] border-[#D8DCE3] hover:bg-[#F4F5F7]'
                  }`}
                >
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: st.color }} />
                  <span>{isAr ? st.ar : st.en}</span>
                  <span className="font-code opacity-75">({st.cost})</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setTroopPick('trap')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                troopPick === 'trap'
                  ? 'bg-[#B45309] text-white border-[#FACC15]'
                  : 'bg-[#FFFBEB] text-[#92400E] border-[#FCD34D] hover:bg-[#FEF3C7]'
              }`}
            >
              <span>{isAr ? `فخ (30)` : `Trap (30)`}</span>
            </button>
            <button
              type="button"
              onClick={() => setTroopPick('camp')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                troopPick === 'camp'
                  ? 'bg-[#7C3AED] text-white border-[#FACC15]'
                  : 'bg-[#F5F3FF] text-[#6D28D9] border-[#C4B5FD] hover:bg-[#EDE9FE]'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{isAr ? 'حصن هجومي (60)' : 'Siege Fort (60)'}</span>
            </button>
            <button
              type="button"
              onClick={launchSmartRaidPlan}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-[#FACC15] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAr ? 'خطة هجوم ذكية' : 'Smart Raid AI'}</span>
            </button>
          </div>
          <span className="text-[11px] text-[#475569] flex flex-wrap items-center gap-2">
            <span className="font-semibold text-[#0369A1]">● {isAr ? 'أزرق = جنودك' : 'Blue = Your Troops'}</span>
            <span className="font-semibold text-[#B91C1C]">● {isAr ? 'أحمر = مباني ودفاع العدو' : 'Red = Enemy Base'}</span>
            <span>·</span>
            <span>{isAr ? 'انقر في أي خانة لإنزال جنودك أو حصن هجومي يدعمك بالنيران!' : 'Click any tile to deploy troops or a Forward Siege Fort!'}</span>
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(BUILDING_COSTS) as Exclude<BuildingKind, 'townhall' | 'storage'>[]).map((bk) => {
              const c = BUILDING_COSTS[bk];
              return (
                <button
                  key={bk}
                  type="button"
                  onClick={() => setBuildPick(bk)}
                  className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                    buildPick === bk
                      ? 'bg-[#2563EB] text-white border-[#2563EB]'
                      : 'bg-white text-[#111827] border-[#D8DCE3] hover:bg-[#F4F5F7]'
                  }`}
                >
                  {isAr ? c.ar : c.en} ({c.gold > 0 ? `${c.gold}G` : `${c.elixir}E`})
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2">
            {selectedBuilding && (
              <button
                type="button"
                onClick={upgradeSelected}
                disabled={selectedBuilding.level >= 4}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer disabled:opacity-45"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>
                  {selectedBuilding.level >= 4
                    ? isAr ? 'أقصى مستوى' : 'Max Level'
                    : isAr
                      ? `ترقية إلى م${selectedBuilding.level + 1} (${90 + selectedBuilding.level * 60}G)`
                      : `Upgrade Lv.${selectedBuilding.level + 1} (${90 + selectedBuilding.level * 60}G)`}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={startTestDefense}
              disabled={testingDefense}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>{testingDefense ? (isAr ? 'جاري الهجوم...' : 'Under Attack...') : isAr ? 'اختبر دفاعك ضد AI' : 'Test Defense AI'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
