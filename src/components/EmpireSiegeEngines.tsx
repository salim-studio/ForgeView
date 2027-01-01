import { useEffect, useRef, useState } from 'react';
import { Coins, Flame, Heart, Lock, Shield, Sparkles, Wheat } from 'lucide-react';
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
import arenaHorizonPeaks from '../assets/images/arena_horizon_peaks_1798331197911.jpg';
import {
  AmbientAtmosphere,
  ArcProjectile,
  ArcProjectileLayer,
  ArcaneCrystalCluster,
  AtmosphericMistBands,
  FantasyOakTree,
  FantasyPineTree,
  FloatingText,
  FloatingTextLayer,
  GodRaysOverlay,
  MedievalLanternPost,
  StrategySvgDefs,
} from './strategyVfx';

// =============================================================================
// 1. EMPIRE BUILDER ENGINE (LIVE ANIMATED PANORAMA + ADAPTIVE AI DIRECTOR)
// =============================================================================
interface DirectorCrisis {
  title: string;
  titleAr: string;
  dGold: number;
  dFood: number;
  dArmy: number;
  dMorale: number;
}

export function EmpireBuilderEngine({
  level,
  isAr,
  muted,
  scenario,
  scenarioBuff,
  onWin,
  onLose,
  paused,
}: {
  level: StrategyLevelSpec;
  isAr: boolean;
  muted: boolean;
  scenario?: StrategyScenario;
  scenarioBuff?: ScenarioBuffEvent | null;
  onWin: (score: number) => void;
  onLose: (score: number) => void;
  paused: boolean;
}) {
  const [gold, setGold] = useState(55);
  const [food, setFood] = useState(55);
  const [army, setArmy] = useState(50);
  const [morale, setMorale] = useState(60);
  const [turn, setTurn] = useState(1);
  const [time, setTime] = useState(0);
  const [activeCrisis, setActiveCrisis] = useState<DirectorCrisis | null>(null);
  const [lastEvent, setLastEvent] = useState(
    isAr
      ? `صراع ${scenario?.rivalNameAr ?? 'المتمردين'} — حافظ على كل الموارد فوق 0 حتى الدور ${level.targetTurns}.`
      : `Conflict with ${scenario?.rivalName ?? 'rivals'} — keep all 4 meters above 0 through Turn ${level.targetTurns}.`
  );

  // Apply live mid-battle scenario dilemma buffs
  const lastBuffSeqRef = useRef(0);
  useEffect(() => {
    if (!scenarioBuff || scenarioBuff.seq === lastBuffSeqRef.current) return;
    lastBuffSeqRef.current = scenarioBuff.seq;
    const clampLoc = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
    if (scenarioBuff.choice === 'a') {
      setGold((v) => clampLoc(v + 26));
      setArmy((v) => clampLoc(v + 14));
      setMorale((v) => clampLoc(v - 12));
      setLastEvent(isAr ? 'مصادرة ذهب المتمردين: +26 ذهب · +14 جيش · -12 معنويات' : 'Seized Rebel Gold: +26G · +14 Army · -12 Morale');
    } else {
      setMorale((v) => clampLoc(v + 28));
      setFood((v) => clampLoc(v + 16));
      setGold((v) => clampLoc(v - 10));
      setLastEvent(isAr ? 'عفو ملكي ووليمة: +28 معنويات · +16 غذاء · -10 ذهب' : 'Royal Mercy: +28 Morale · +16 Food · -10G');
    }
    playLevelSfx('levelup', !muted);
  }, [scenarioBuff, isAr, muted]);

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => t + dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused]);

  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));

  // Adaptive AI Director evaluates kingdom imbalance and triggers reactive world events
  const rollDirectorEvent = (g: number, f: number, a: number, m: number): DirectorCrisis | null => {
    if (g > 72 && a < 45) {
      return {
        title: `${scenario?.rivalName ?? 'Bandits'} raiders struck your full treasury! (-12G, -6M)`,
        titleAr: `أغار رجال ${scenario?.rivalNameAr ?? 'اللصوص'} على الخزينة! (-12 ذهب، -6 معنويات)`,
        dGold: -12,
        dFood: 0,
        dArmy: 0,
        dMorale: -6,
      };
    }
    if (f > 74 && m < 65) {
      return {
        title: 'Surplus harvest sparks a royal feast! (+8M)',
        titleAr: 'فائض المحصول أشعل احتفالاً شعبياً! (+8 معنويات)',
        dGold: 0,
        dFood: -4,
        dArmy: 0,
        dMorale: 8,
      };
    }
    if (a > 74) {
      return {
        title: 'Neighboring realm pays peace tribute! (+12G)',
        titleAr: 'مملكة مجاورة دفعت جزية السلام! (+12 ذهب)',
        dGold: 12,
        dFood: 0,
        dArmy: 0,
        dMorale: 3,
      };
    }
    if (m < 32) {
      return {
        title: 'Unrest hits the markets! (-8G, -6F)',
        titleAr: 'اضطرابات شعبية عطلت الأسواق! (-8 ذهب، -6 غذاء)',
        dGold: -8,
        dFood: -6,
        dArmy: 0,
        dMorale: 0,
      };
    }
    return null;
  };

  const chooseDecree = (dGold: number, dFood: number, dArmy: number, dMorale: number, label: string) => {
    if (paused) return;
    const drain = Math.round(7.5 * level.difficultyMult);
    let nGold = clamp(gold + dGold - Math.floor(drain * 0.4));
    let nFood = clamp(food + dFood - Math.floor(drain * 0.6));
    let nArmy = clamp(army + dArmy - Math.floor(drain * 0.5));
    let nMorale = clamp(morale + dMorale - Math.floor(drain * 0.4));

    const crisis = rollDirectorEvent(nGold, nFood, nArmy, nMorale);
    if (crisis) {
      nGold = clamp(nGold + crisis.dGold);
      nFood = clamp(nFood + crisis.dFood);
      nArmy = clamp(nArmy + crisis.dArmy);
      nMorale = clamp(nMorale + crisis.dMorale);
      setActiveCrisis(crisis);
      setLastEvent(isAr ? crisis.titleAr : crisis.title);
    } else {
      setActiveCrisis(null);
      setLastEvent(label);
    }

    setGold(nGold);
    setFood(nFood);
    setArmy(nArmy);
    setMorale(nMorale);

    if (nGold <= 0 || nFood <= 0 || nArmy <= 0 || nMorale <= 0) {
      playLevelSfx('hurt', !muted);
      onLose(turn * 85 + nGold + nFood + nArmy + nMorale);
      return;
    }
    if (turn >= level.targetTurns) {
      playLevelSfx('levelup', !muted);
      onWin(turn * 130 + (nGold + nFood + nArmy + nMorale) * 3);
      return;
    }
    playLevelSfx('collect', !muted);
    setTurn((t) => t + 1);
  };

  // Smart Advisor picks which decree best rescues the lowest meter
  const lowestIdx = [gold, food, army, morale].indexOf(Math.min(gold, food, army, morale));

  const meters = [
    { label: isAr ? 'الذهب' : 'Gold', val: gold, color: '#EAB308', Icon: Coins },
    { label: isAr ? 'الغذاء' : 'Food', val: food, color: '#22C55E', Icon: Wheat },
    { label: isAr ? 'الجيش' : 'Army', val: army, color: '#3B82F6', Icon: Shield },
    { label: isAr ? 'المعنويات' : 'Morale', val: morale, color: '#A855F7', Icon: Heart },
  ];

  const decrees = [
    {
      title: isAr ? 'توسيع الأسواق والضرائب' : 'Expand Trade Markets',
      detail: isAr ? '+22 ذهب · +4 غذاء · -8 معنويات' : '+22 Gold · +4 Food · -8 Morale',
      apply: () => chooseDecree(22, 4, 0, -8, isAr ? 'تم جمع عوائد التجارة.' : 'Trade revenues filled the treasury.'),
    },
    {
      title: isAr ? 'بناء مزارع ومخازن الحبوب' : 'Build Granaries & Farms',
      detail: isAr ? '+24 غذاء · +8 معنويات · -10 ذهب' : '+24 Food · +8 Morale · -10 Gold',
      apply: () => chooseDecree(-10, 24, 0, 8, isAr ? 'امتلأت مخازن المملكة بالمحاصيل.' : 'Harvest surplus stabilized food supplies.'),
    },
    {
      title: isAr ? 'تجنيد فيلق وتحديث الأسلحة' : `Recruit & Arm (${level.weaponName})`,
      detail: isAr ? '+24 جيش · -12 ذهب · -6 غذاء' : '+24 Army · -12 Gold · -6 Food',
      apply: () => chooseDecree(-12, -6, 24, 2, isAr ? 'تعززت دفاعات الإمبراطورية.' : 'New battalions reinforced the border.'),
    },
    {
      title: isAr ? 'إقامة مهرجان النصر' : 'Host Civic Festival',
      detail: isAr ? '+24 معنويات · -10 ذهب · -8 غذاء' : '+24 Morale · -10 Gold · -8 Food',
      apply: () => chooseDecree(-10, -8, 4, 24, isAr ? 'ارتفعت ثقة الشعب بالحكم.' : 'Citizens rallied behind your leadership.'),
    },
  ];

  const skyTop = morale >= 55 ? '#0284C7' : morale >= 30 ? '#475569' : '#1E293B';
  const skyBot = morale >= 55 ? '#BAE6FD' : morale >= 30 ? '#CBD5E1' : '#64748B';
  const cropColor = food >= 50 ? '#EAB308' : food >= 25 ? '#CA8A04' : '#78350F';
  const bannerCount = Math.max(1, Math.min(5, Math.ceil(army / 22)));
  const marketCount = Math.max(1, Math.min(4, Math.ceil(gold / 26)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-code tabular-nums text-[#111827]">
        <span>{isAr ? `الدور ${turn} من ${level.targetTurns}` : `Turn ${turn} / ${level.targetTurns}`}</span>
        <span>
          {level.hasBoss
            ? isAr ? `تهديد: ${level.bossNameAr}` : `Threat: ${level.bossName}`
            : isAr ? `العدو: ${level.enemyNameAr}` : `Threat: ${level.enemyName}`}
        </span>
      </div>

      {/* Live Animated 2.5D Kingdom Panorama */}
      <div className="rounded-xl overflow-hidden border-2 border-[#0F172A] shadow-sm">
        <svg viewBox="0 0 800 228" className="w-full h-auto block select-none">
          <StrategySvgDefs prefix="eb" />
          <defs>
            <linearGradient id="ebSkyLive" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={skyTop} />
              <stop offset="100%" stopColor={skyBot} />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="800" height="228" fill="url(#ebSkyLive)" />

          {/* Glowing Sun */}
          <circle cx="675" cy="52" r="28" fill="#FEF08A" opacity={morale >= 40 ? 0.94 : 0.35} filter="url(#eb-glow)" />

          {/* Drifting Volumetric Clouds */}
          <g fill="#FFFFFF" opacity={morale >= 40 ? 0.78 : 0.4}>
            <g transform={`translate(${(time * 12) % 880 - 60} 46)`}>
              <ellipse cx="0" cy="0" rx="34" ry="12" />
              <ellipse cx="22" cy="-7" rx="22" ry="10" />
            </g>
            <g transform={`translate(${(time * 8 + 380) % 880 - 60} 58)`}>
              <ellipse cx="0" cy="0" rx="40" ry="13" />
              <ellipse cx="-20" cy="-6" rx="22" ry="10" />
            </g>
          </g>

          {/* Tiny Flying Birds */}
          {[0, 1, 2].map((bi) => {
            const bx = (time * (28 + bi * 6) + bi * 180) % 820 - 10;
            const by = 40 + bi * 14 + Math.sin(time * 5 + bi) * 4;
            const flap = Math.sin(time * 12 + bi * 2) * 3;
            return (
              <path
                key={bi}
                d={`M ${bx - 6} ${by + flap} Q ${bx - 2} ${by - 3} ${bx} ${by} Q ${bx + 2} ${by - 3} ${bx + 6} ${by + flap}`}
                fill="none"
                stroke="#0F172A"
                strokeWidth="1.4"
                opacity="0.65"
              />
            );
          })}

          {/* Far Mountain Range & Floating Fantasy Mage Spire */}
          <polygon points="0,152 120,74 250,152" fill="#475569" opacity="0.68" />
          <polygon points="180,152 330,62 490,152" fill="#334155" opacity="0.62" />
          <polygon points="440,152 600,68 740,152" fill="#475569" opacity="0.68" />
          <polygon points="300,82 330,62 362,82 344,86 330,78 316,86" fill="#F8FAFC" opacity="0.88" />
          {/* Hovering Fantasy Mage Citadel in the distant sky */}
          <g transform={`translate(178 ${54 + Math.sin(time * 1.8) * 3.5})`} opacity="0.85">
            <polygon points="-14,8 14,8 0,22" fill="#475569" />
            <rect x="-8" y="-12" width="16" height="20" fill="#CBD5E1" stroke="#1E293B" strokeWidth="1" />
            <polygon points="-10,-12 0,-28 10,-12" fill="url(#eb-roof-royal)" />
            <circle cx="0" cy="-2" r="3" fill="#38BDF8" filter="url(#eb-glow)" />
          </g>

          {/* Rolling Enchanted Valley Ground */}
          <path d="M 0 148 Q 200 130 400 146 T 800 142 L 800 228 L 0 228 Z" fill="#15803D" />
          <rect x="0" y="164" width="800" height="64" fill="#166534" />
          <FantasyPineTree x={18} y={142} scale={0.8} />
          <FantasyOakTree x={294} y={144} scale={0.82} />
          <FantasyOakTree x={506} y={146} scale={0.78} />
          <FantasyPineTree x={776} y={142} scale={0.85} />
          <MedievalLanternPost x={274} y={162} time={time} glow="url(#eb-glow)" />
          <MedievalLanternPost x={524} y={162} time={time} glow="url(#eb-glow)" />

          {/* Left: Animated Farmlands & Spinning Windmill */}
          <g transform="translate(36 146)">
            <rect x="0" y="18" width="220" height="44" rx="6" fill="#78350F" opacity="0.82" />
            {[0, 1, 2, 3].map((r) => (
              <rect
                key={r}
                x="10"
                y={24 + r * 9}
                width={Math.max(40, (food / 100) * 200)}
                height="5"
                rx="2"
                fill={cropColor}
              />
            ))}
            <polygon points="42,20 50,-28 66,-28 74,20" fill="url(#eb-stone)" stroke="#1F2937" strokeWidth="1.5" />
            <polygon points="47,-28 58,-40 69,-28" fill="url(#eb-roof-crimson)" stroke="#1F2937" strokeWidth="1.3" />
            <g transform={`translate(58 -22) rotate(${(time * 38) % 360})`}>
              <rect x="-27" y="-2.8" width="54" height="5.6" rx="1" fill="#FDE68A" stroke="#78350F" strokeWidth="0.9" />
              <rect x="-2.8" y="-27" width="5.6" height="54" rx="1" fill="#FDE68A" stroke="#78350F" strokeWidth="0.9" />
            </g>
          </g>

          {/* Center: Grand Gothic-Fantasy Castle Keep */}
          <g transform="translate(330 68)" filter="url(#eb-shadow)">
            <rect x="0" y="42" width="140" height="68" rx="4" fill="#94A3B8" stroke="#0F172A" strokeWidth="2" />
            <rect x="28" y="14" width="84" height="96" rx="3" fill="url(#eb-stone)" stroke="#0F172A" strokeWidth="2" />
            <rect x="-12" y="24" width="28" height="86" fill="url(#eb-stone)" stroke="#0F172A" strokeWidth="1.8" />
            <polygon points="-16,24 2,-8 20,24" fill="url(#eb-roof-royal)" stroke="#0F172A" strokeWidth="1.6" />
            <rect x="124" y="24" width="28" height="86" fill="url(#eb-stone)" stroke="#0F172A" strokeWidth="1.8" />
            <polygon points="120,24 138,-8 156,24" fill="url(#eb-roof-royal)" stroke="#0F172A" strokeWidth="1.6" />
            <polygon points="22,14 70,-30 118,14" fill="url(#eb-roof-royal)" stroke="#0F172A" strokeWidth="1.8" />
            {/* Stained glass rose window */}
            <circle cx="70" cy="40" r="10" fill={gold >= 60 ? '#FACC15' : '#38BDF8'} stroke="#78350F" strokeWidth="1.6" filter="url(#eb-glow)" />
            <path d="M 52 110 L 52 78 A 18 18 0 0 1 88 78 L 88 110 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
            <line x1="62" y1="68" x2="62" y2="110" stroke="#94A3B8" strokeWidth="1.4" />
            <line x1="70" y1="63" x2="70" y2="110" stroke="#94A3B8" strokeWidth="1.4" />
            <line x1="78" y1="68" x2="78" y2="110" stroke="#94A3B8" strokeWidth="1.4" />
            <circle cx="44" cy="84" r={4 + Math.sin(time * 9) * 1.1} fill="#FB923C" filter="url(#eb-glow)" />
            <circle cx="96" cy="84" r={4 + Math.cos(time * 9) * 1.1} fill="#FB923C" filter="url(#eb-glow)" />
            {Array.from({ length: bannerCount }).map((_, idx) => {
              const wave = Math.sin(time * 5 + idx) * 2.5;
              return (
                <g key={idx} transform={`translate(${14 + idx * 28} 102)`}>
                  <rect x="0" y="-18" width="2" height="22" fill="#0F172A" />
                  <path d={`M 2 -18 Q 9 ${-17 + wave} 16 -13 Q 9 ${-9 + wave} 2 -7 Z`} fill={level.weaponColor} />
                </g>
              );
            })}
          </g>

          {/* Right: Medieval Market Pavilions */}
          <g transform="translate(532 146)">
            {Array.from({ length: marketCount }).map((_, i) => (
              <g key={i} transform={`translate(${i * 58} 10)`}>
                <rect x="4" y="10" width="38" height="26" fill="url(#eb-stone)" stroke="#78350F" strokeWidth="1.4" />
                <polygon points="0,10 23,-10 46,10" fill={i % 2 === 0 ? 'url(#eb-roof-crimson)' : 'url(#eb-roof-royal)'} stroke="#0F172A" strokeWidth="1.4" />
              </g>
            ))}
          </g>

          {morale >= 60 && (
            <path d="M 90 120 Q 210 144 330 100 M 470 100 Q 600 142 740 120" fill="none" stroke="#FACC15" strokeWidth="2.5" strokeDasharray="6 6" />
          )}

          <GodRaysOverlay width={800} height={228} prefix="eb" />
          <AmbientAtmosphere width={800} height={228} level={level} time={time} count={14} />

          {/* Event Banner */}
          <rect x="16" y="188" width="768" height="28" rx="6" fill={activeCrisis ? 'rgba(153,27,27,0.88)' : 'rgba(15,23,42,0.82)'} />
          <text x="400" y="206" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="600">
            {lastEvent}
          </text>
          <rect x="0" y="0" width="800" height="228" fill="url(#eb-sun)" pointerEvents="none" />
        </svg>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {meters.map((m, idx) => (
          <div
            key={m.label}
            className={`rounded-lg border p-3 space-y-2 ${
              idx === lowestIdx && m.val < 40
                ? 'bg-[#FEF2F2] border-[#FCA5A5]'
                : 'bg-[#F8FAFC] border-[#E2E5EA]'
            }`}
          >
            <div className="flex justify-between items-center text-xs font-semibold text-[#111827] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <m.Icon className="w-3.5 h-3.5" style={{ color: m.color }} />
                {m.label}
              </span>
              <span>{m.val}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-[#E2E5EA] overflow-hidden">
              <div className="h-full transition-all duration-200" style={{ width: `${m.val}%`, backgroundColor: m.color }} />
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {decrees.map((d, idx) => {
          const advised = idx === lowestIdx;
          return (
            <button
              key={d.title}
              type="button"
              onClick={d.apply}
              className={`text-start rounded-xl border p-4 transition-colors cursor-pointer ${
                advised
                  ? 'bg-[#F5F3FF] border-[#7C3AED] hover:bg-[#EDE9FE]'
                  : 'bg-white border-[#D8DCE3] hover:border-[#2563EB] hover:bg-[#F8FAFF]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#111827]">{d.title}</span>
                {advised && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#6D28D9]">
                    <Sparkles className="w-3 h-3" />
                    {isAr ? 'مقترح AI' : 'AI Tip'}
                  </span>
                )}
              </div>
              <div className="text-xs font-code text-[#5B6472] mt-1">{d.detail}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// 2. SIEGE COMMAND ENGINE (ZOOMED-OUT 50-ARMY BATTLEFIELD, HAZARDS, TRAPS & MONSTERS)
// =============================================================================
interface LaneUnit {
  id: number;
  team: 'player' | 'enemy';
  x: number; // 0..100
  lane: 0 | 1 | 2; // 0=North Ridge, 1=Main Bridge, 2=South Ford
  hp: number;
  maxHp: number;
  atk: number;
  speed: number;
  size: 'light' | 'ranged' | 'heavy' | 'boss' | 'monster' | 'colossus';
  monsterIdx?: 0 | 1 | 2;
  bob: number;
}

type FortKind = 'castle' | 'fortress' | 'barracks';
type TrapKind = 'spike' | 'fire' | 'frost';
type SiegePlaceTool = 'light' | 'ranged' | 'heavy' | 'monster0' | 'monster1' | 'monster2' | FortKind | 'trap';
type AiTactic = 'bridge_assault' | 'colossus_siege' | 'fortify_defense' | 'counter_push';

interface SiegeFort {
  slotId: number;
  kind: FortKind;
  level: number;
  hp: number;
  maxHp: number;
  cooldown: number;
}

interface EnemyBastion {
  id: number;
  xPct: number;
  lane: 0 | 1 | 2;
  hp: number;
  maxHp: number;
  cd: number;
  label: string;
  labelAr: string;
}

interface SiegeTrap {
  id: number;
  x: number; // 0..100
  lane: 0 | 1 | 2;
  kind: TrapKind;
  charges: number;
  cd: number;
}

const BOARD_W = 1120;
const BOARD_H = 420;
const toSvgX = (pct: number) => (pct / 100) * BOARD_W;
const laneY = (lane: 0 | 1 | 2) => (lane === 0 ? 256 : lane === 1 ? 286 : 318);

const FORT_SLOTS: { id: number; x: number; y: number; label: string; labelAr: string }[] = [
  { id: 0, x: 148, y: 206, label: 'West Ridge', labelAr: 'الهضبة الغربية' },
  { id: 1, x: 162, y: 356, label: 'South Meadow', labelAr: 'السهل الجنوبي' },
  { id: 2, x: 256, y: 214, label: 'North Crag', labelAr: 'جرف الشمال' },
  { id: 3, x: 266, y: 364, label: 'Riverbank Pier', labelAr: 'رصيف النهر' },
  { id: 4, x: 364, y: 202, label: 'Watch Hill', labelAr: 'تل المراقبة' },
  { id: 5, x: 372, y: 358, label: 'Ford Bastion', labelAr: 'معقل المخاضة' },
  { id: 6, x: 560, y: 206, label: 'River Island', labelAr: 'جزيرة النهر' },
  { id: 7, x: 696, y: 216, label: 'East Hill', labelAr: 'تل الشرق' },
];

// Diverse terrain features across the enlarged 1120x420 arena
const HILLS: { cx: number; cy: number; rx: number; ry: number; side: 'p' | 'e' | 'mid' }[] = [
  { cx: 148, cy: 212, rx: 88, ry: 28, side: 'p' },
  { cx: 344, cy: 208, rx: 78, ry: 24, side: 'p' },
  { cx: 560, cy: 212, rx: 64, ry: 22, side: 'mid' },
  { cx: 742, cy: 210, rx: 82, ry: 26, side: 'e' },
  { cx: 952, cy: 214, rx: 94, ry: 30, side: 'e' },
];

const PITS: { xPct: number; lane: 0 | 1 | 2; rx: number; ry: number }[] = [
  { xPct: 29, lane: 2, rx: 22, ry: 9 },
  { xPct: 35, lane: 0, rx: 20, ry: 8 },
  { xPct: 67, lane: 1, rx: 24, ry: 10 },
  { xPct: 74, lane: 2, rx: 20, ry: 9 },
  { xPct: 81, lane: 0, rx: 22, ry: 9 },
];

const OBSTACLES: { x: number; y: number; kind: 'rock' | 'ruin' | 'crystal'; sc: number }[] = [
  { x: 204, y: 238, kind: 'rock', sc: 0.72 },
  { x: 318, y: 344, kind: 'rock', sc: 0.68 },
  { x: 422, y: 240, kind: 'crystal', sc: 0.62 },
  { x: 642, y: 242, kind: 'rock', sc: 0.7 },
  { x: 782, y: 356, kind: 'rock', sc: 0.76 },
  { x: 866, y: 236, kind: 'crystal', sc: 0.6 },
  { x: 912, y: 348, kind: 'rock', sc: 0.74 },
];

interface SiegeBurst {
  id: number;
  x: number;
  y: number;
  color: string;
  radius: number;
  life: number;
  maxLife: number;
}

const makeInitialBastions = (diff: number): EnemyBastion[] => [
  { id: 1, xPct: 68, lane: 1, hp: Math.round(160 * diff), maxHp: Math.round(160 * diff), cd: 1.4, label: 'Bridgehead Tower', labelAr: 'برج الجسر المحصّن' },
  { id: 2, xPct: 76, lane: 0, hp: Math.round(140 * diff), maxHp: Math.round(140 * diff), cd: 1.8, label: 'North Bastion', labelAr: 'حصن الشمال' },
  { id: 3, xPct: 80, lane: 2, hp: Math.round(150 * diff), maxHp: Math.round(150 * diff), cd: 2.1, label: 'South Bastion', labelAr: 'حصن الجنوب' },
];

const getSlotLockState = (
  slotId: number,
  kills: number,
  bastionsDestroyed: number,
  lockdownActive: boolean,
  lockdownKillTarget: number
): { locked: boolean; shortAr: string; shortEn: string; fullAr: string; fullEn: string } => {
  if (lockdownActive && (slotId === 5 || slotId === 6)) {
    const need = Math.max(1, lockdownKillTarget - kills);
    return {
      locked: true,
      shortAr: `إغلاق (${need})`,
      shortEn: `LOCK (${need})`,
      fullAr: `مغلقة ديناميكياً! اقتل ${need} أو دمّر حصناً لفتحها`,
      fullEn: `Dynamic Lockdown! Kill ${need} or destroy a bastion`,
    };
  }
  if (slotId === 4 || slotId === 5) {
    const ok = kills >= 4 || bastionsDestroyed >= 1;
    return ok
      ? { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' }
      : {
          locked: true,
          shortAr: `${kills}/4 · ${bastionsDestroyed}/1`,
          shortEn: `${kills}/4 · ${bastionsDestroyed}/1`,
          fullAr: 'منطقة محظورة! اقتل 4 مقاتلين أو دمّر حصناً واحداً',
          fullEn: 'Locked zone! Slay 4 enemies or destroy 1 bastion',
        };
  }
  if (slotId === 6) {
    const ok = kills >= 8 || bastionsDestroyed >= 2;
    return ok
      ? { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' }
      : {
          locked: true,
          shortAr: `${kills}/8 · ${bastionsDestroyed}/2`,
          shortEn: `${kills}/8 · ${bastionsDestroyed}/2`,
          fullAr: 'منطقة محظورة! اقتل 8 مقاتلين أو دمّر حصنين',
          fullEn: 'Locked zone! Slay 8 enemies or destroy 2 bastions',
        };
  }
  if (slotId === 7) {
    const ok = kills >= 12 || bastionsDestroyed >= 2;
    return ok
      ? { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' }
      : {
          locked: true,
          shortAr: `${kills}/12 · ${bastionsDestroyed}/2`,
          shortEn: `${kills}/12 · ${bastionsDestroyed}/2`,
          fullAr: 'منطقة محظورة! اقتل 12 مقاتلاً أو دمّر حصنين',
          fullEn: 'Locked zone! Slay 12 enemies or destroy 2 bastions',
        };
  }
  return { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' };
};

const getCounterMult = (
  attacker: LaneUnit['size'],
  defender: LaneUnit['size']
): number => {
  if ((attacker === 'light' || attacker === 'heavy') && defender === 'ranged') return 1.32;
  if (attacker === 'ranged' && (defender === 'monster' || defender === 'colossus' || defender === 'boss')) return 1.32;
  if ((attacker === 'monster' || attacker === 'colossus') && defender === 'light') return 1.38;
  return 1;
};

const fortMaxHpFor = (kind: FortKind, lv: number) =>
  Math.round((kind === 'castle' ? 260 : kind === 'fortress' ? 185 : 145) * (1 + (lv - 1) * 0.35));

const DEFAULT_UPGRADES: ArmyUpgrades = { weapons: 1, army: 1, monsters: 1, traps: 1 };

export function SiegeCommandEngine({
  level,
  isAr,
  muted,
  scenario,
  scenarioBuff,
  playerArmy,
  enemyArmy,
  upgrades = DEFAULT_UPGRADES,
  onWin,
  onLose,
  paused,
  simSpeed = 0.1,
}: {
  level: StrategyLevelSpec;
  isAr: boolean;
  muted: boolean;
  scenario?: StrategyScenario;
  scenarioBuff?: ScenarioBuffEvent | null;
  playerArmy?: ArmyDefinition;
  enemyArmy?: ArmyDefinition;
  upgrades?: ArmyUpgrades;
  onWin: (score: number) => void;
  onLose: (score: number) => void;
  paused: boolean;
  simSpeed?: number;
}) {
  const pArmy = playerArmy ?? getArmyById('star-wars');
  const eArmy = enemyArmy ?? getArmyById('marvel-heroes');

  const weaponMult = 1 + (upgrades.weapons - 1) * 0.16;
  const armyMult = 1 + (upgrades.army - 1) * 0.15;
  const monsterMult = 1 + (upgrades.monsters - 1) * 0.2;
  const trapMult = 1 + (upgrades.traps - 1) * 0.22;

  const maxEnemyHp = Math.round(300 * level.difficultyMult);
  const maxBarricadeHp = Math.round((165 + level.levelNumber * 18) * trapMult);

  const [energy, setEnergy] = useState(100);
  const [playerHp, setPlayerHp] = useState(100);
  const [enemyHp, setEnemyHp] = useState(maxEnemyHp);
  const [barricadeHp, setBarricadeHp] = useState(maxBarricadeHp);
  const [bridgeRaised, setBridgeRaised] = useState(false);
  const [bridgeCd, setBridgeCd] = useState(0);
  const [oilActive, setOilActive] = useState(false);
  const [oilCd, setOilCd] = useState(0);
  const [placeTool, setPlaceTool] = useState<SiegePlaceTool>('castle');
  const [activeWeaponIdx, setActiveWeaponIdx] = useState<0 | 1 | 2>(0);
  const [forts, setForts] = useState<SiegeFort[]>([]);
  const [bastions, setBastions] = useState<EnemyBastion[]>(() => makeInitialBastions(level.difficultyMult));
  const [traps, setTraps] = useState<SiegeTrap[]>([
    { id: 901, x: 32, lane: 1, kind: 'spike', charges: 5, cd: 0 },
    { id: 902, x: 64, lane: 0, kind: 'fire', charges: 4, cd: 0 },
    { id: 903, x: 68, lane: 2, kind: 'frost', charges: 4, cd: 0 },
  ]);
  const [units, setUnits] = useState<LaneUnit[]>([]);
  const [arcs, setArcs] = useState<ArcProjectile[]>([]);
  const [bursts, setBursts] = useState<SiegeBurst[]>([]);
  const [floaters, setFloaters] = useState<FloatingText[]>([]);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(0);
  const [shake, setShake] = useState({ x: 0, y: 0 });
  const [frontlineX, setFrontlineX] = useState(50);
  const [kills, setKills] = useState(0);
  const [bastionsDestroyed, setBastionsDestroyed] = useState(0);
  const [lockdownActive, setLockdownActive] = useState(false);
  const [lockdownKillTarget, setLockdownKillTarget] = useState(0);
  const [aiTactic, setAiTactic] = useState<AiTactic>('bridge_assault');
  const [balancePct, setBalancePct] = useState(50);

  const activeWeapon = pArmy.weapons[activeWeaponIdx] ?? pArmy.weapons[0];

  const sRef = useRef({
    energy: 100,
    aiEnergy: 50,
    playerHp: 100,
    enemyHp: maxEnemyHp,
    barricadeHp: maxBarricadeHp,
    bridgeTimer: 0,
    bridgeCd: 0,
    oilTimer: 0,
    oilCd: 0,
    playerTurretCd: 0.9,
    enemyTurretCd: 1.2,
    score: 0,
    kills: 0,
    bastionsDestroyed: 0,
    unlockedMask: 0, // bitmask for slots 4,5,6,7
    lockdownActive: false,
    lockdownKillTarget: 0,
    lockdownTriggeredOnce: false,
    colossus1Spawned: false,
    colossus2Spawned: false,
    colossusTimer: 11,
    aiTactic: 'bridge_assault' as AiTactic,
    spawnTimer: 1.0,
    bossSpawned: false,
    surgeSpawned: false,
    finalSurgeSpawned: false,
    nextId: 20,
    ended: false,
    shakeMag: 0,
    forts: [] as SiegeFort[],
    bastions: makeInitialBastions(level.difficultyMult),
    traps: [
      { id: 901, x: 32, lane: 1, kind: 'spike', charges: 5, cd: 0 },
      { id: 902, x: 64, lane: 0, kind: 'fire', charges: 4, cd: 0 },
      { id: 903, x: 68, lane: 2, kind: 'frost', charges: 4, cd: 0 },
    ] as SiegeTrap[],
    units: [
      { id: 1, team: 'player', x: 20, lane: 1, hp: Math.round(92 * armyMult), maxHp: Math.round(92 * armyMult), atk: Math.round(level.weaponTier.damage * 0.78 * weaponMult), speed: 12.8, size: 'light', bob: 0.2 },
      { id: 2, team: 'player', x: 15, lane: 0, hp: Math.round(62 * armyMult), maxHp: Math.round(62 * armyMult), atk: Math.round(level.weaponTier.damage * 0.95 * weaponMult), speed: 10.2, size: 'ranged', bob: 1.4 },
      { id: 3, team: 'enemy', x: 80, lane: 1, hp: Math.round(70 * level.difficultyMult), maxHp: Math.round(70 * level.difficultyMult), atk: Math.round(13 * level.difficultyMult), speed: 10.8, size: 'light', bob: 0.8 },
      { id: 4, team: 'enemy', x: 85, lane: 2, hp: Math.round(54 * level.difficultyMult), maxHp: Math.round(54 * level.difficultyMult), atk: Math.round(12 * level.difficultyMult), speed: 9.6, size: 'ranged', bob: 2.1 },
    ] as LaneUnit[],
    lastShotSfx: 0,
    arcs: [] as ArcProjectile[],
    bursts: [] as SiegeBurst[],
    floaters: [] as FloatingText[],
  });

  // Live mid-battle scenario dilemma buffs
  const lastBuffSeqRef = useRef(0);
  useEffect(() => {
    if (!scenarioBuff || scenarioBuff.seq === lastBuffSeqRef.current) return;
    lastBuffSeqRef.current = scenarioBuff.seq;
    const s = sRef.current;
    if (s.ended) return;
    if (scenarioBuff.choice === 'a') {
      s.energy = 100;
      const dmg = Math.round((65 + level.weaponTier.damage * 1.5) * weaponMult);
      for (const u of s.units) {
        if (u.team === 'enemy') {
          u.hp -= dmg;
          u.x = Math.min(90, u.x + 8);
        }
      }
      s.shakeMag = Math.max(s.shakeMag, 11);
      s.bursts.push({ id: s.nextId++, x: 560, y: 278, color: activeWeapon.color, radius: 92, life: 0.55, maxLife: 0.55 });
      s.floaters.push({ id: s.nextId++, x: 560, y: 180, text: isAr ? `100 طاقة + ${activeWeapon.nameAr}!` : `100 ENERGY + ${activeWeapon.name}!`, color: '#FACC15', life: 1.4, maxLife: 1.4, scale: 1.25 });
      setEnergy(100);
      playExplosionSfx(!muted, 'mega');
    } else {
      s.playerHp = Math.min(100, s.playerHp + 28);
      s.barricadeHp = maxBarricadeHp;
      s.energy = Math.min(100, s.energy + 30);
      s.floaters.push({ id: s.nextId++, x: 260, y: 180, text: isAr ? 'ترميم القلعة والحاجز!' : 'CITADEL & GATE REPAIRED!', color: '#7DD3FC', life: 1.4, maxLife: 1.4, scale: 1.25 });
      setPlayerHp(Math.ceil(s.playerHp));
      setBarricadeHp(maxBarricadeHp);
      setEnergy(Math.floor(s.energy));
      playLevelSfx('levelup', !muted);
    }
  }, [scenarioBuff, level.weaponTier.damage, weaponMult, activeWeapon.color, activeWeapon.name, activeWeapon.nameAr, maxBarricadeHp, isAr, muted]);

  const deploy = (kind: 'light' | 'ranged' | 'heavy', xPct = 11, lane: 0 | 1 | 2 = 1) => {
    if (paused || sRef.current.ended) return;
    const cost = kind === 'light' ? 20 : kind === 'ranged' ? 35 : 55;
    if (sRef.current.energy < cost) return;
    sRef.current.energy -= cost;
    const pDmg = level.weaponTier.damage * weaponMult;
    const baseHp = kind === 'heavy' ? 136 : kind === 'ranged' ? 60 : 86;
    const hp = Math.round(baseHp * armyMult);
    sRef.current.units.push({
      id: sRef.current.nextId++,
      team: 'player',
      x: Math.max(9, Math.min(44, xPct)),
      lane,
      hp,
      maxHp: hp,
      atk: Math.round(kind === 'heavy' ? pDmg * 1.28 : kind === 'ranged' ? pDmg * 1.0 : pDmg * 0.8),
      speed: kind === 'light' ? 14.2 : kind === 'ranged' ? 10.4 : 8.0,
      size: kind,
      bob: Math.random() * 6,
    });
    const px = toSvgX(Math.max(9, Math.min(44, xPct)));
    sRef.current.bursts.push({ id: sRef.current.nextId++, x: px, y: laneY(lane), color: pArmy.accentColor, radius: 22, life: 0.3, maxLife: 0.3 });
    setEnergy(Math.floor(sRef.current.energy));
    setUnits([...sRef.current.units]);
    setBursts([...sRef.current.bursts]);
    playWeaponSfx(
      kind === 'ranged' ? (activeWeapon.kind === 'arrow' ? 'arrow' : 'beam') : 'blade',
      !muted
    );
  };

  const deployMonster = (monsterIdx: 0 | 1 | 2, xPct = 12, lane: 0 | 1 | 2 = 1) => {
    const s = sRef.current;
    if (paused || s.ended) return;
    const cost = monsterIdx === 0 ? 50 : monsterIdx === 1 ? 65 : 85;
    if (s.energy < cost) return;
    s.energy -= cost;
    const m = pArmy.monsters[monsterIdx];
    const hp = Math.round(138 * m.hpMult * monsterMult);
    const atk = Math.round(level.weaponTier.damage * 1.1 * m.atkMult * monsterMult);
    s.units.push({
      id: s.nextId++,
      team: 'player',
      x: Math.max(10, Math.min(44, xPct)),
      lane,
      hp,
      maxHp: hp,
      atk,
      speed: m.archetype === 'dragon' ? 12.2 : m.archetype === 'walker' ? 7.6 : 9.4,
      size: 'monster',
      monsterIdx,
      bob: Math.random() * 6,
    });
    const px = toSvgX(Math.max(10, Math.min(44, xPct)));
    s.bursts.push({ id: s.nextId++, x: px, y: laneY(lane), color: m.color, radius: 34, life: 0.42, maxLife: 0.42 });
    s.floaters.push({ id: s.nextId++, x: px, y: laneY(lane) - 28, text: isAr ? m.nameAr : m.name, color: '#FACC15', life: 1.0, maxLife: 1.0 });
    setEnergy(Math.floor(s.energy));
    setUnits([...s.units]);
    setBursts([...s.bursts]);
    playMonsterRoarSfx(m.archetype, !muted);
  };

  const placeTrapAt = (xPct: number, lane: 0 | 1 | 2) => {
    const s = sRef.current;
    if (paused || s.ended || s.energy < 22) return;
    s.energy -= 22;
    const kinds: TrapKind[] = ['spike', 'fire', 'frost'];
    const kind = kinds[s.traps.length % 3];
    s.traps.push({ id: s.nextId++, x: xPct, lane, kind, charges: 4 + Math.floor(upgrades.traps / 2), cd: 0 });
    const px = toSvgX(xPct);
    s.bursts.push({ id: s.nextId++, x: px, y: laneY(lane), color: kind === 'fire' ? '#F97316' : kind === 'frost' ? '#38BDF8' : '#E2E8F0', radius: 22, life: 0.3, maxLife: 0.3 });
    s.floaters.push({ id: s.nextId++, x: px, y: laneY(lane) - 18, text: isAr ? 'فخ منصّب!' : 'TRAP SET!', color: '#FACC15', life: 0.9, maxLife: 0.9 });
    setEnergy(Math.floor(s.energy));
    setTraps([...s.traps]);
    playWeaponSfx('trap', !muted);
  };

  const handleFortSlotClick = (slotId: number) => {
    const s = sRef.current;
    if (paused || s.ended) return;
    const slot = FORT_SLOTS.find((fs) => fs.id === slotId);
    if (!slot) return;
    const lockInfo = getSlotLockState(slotId, s.kills, s.bastionsDestroyed, s.lockdownActive, s.lockdownKillTarget);
    if (lockInfo.locked) {
      s.shakeMag = Math.max(s.shakeMag, 4.5);
      s.floaters.push({
        id: s.nextId++,
        x: slot.x,
        y: slot.y - 24,
        text: isAr ? lockInfo.fullAr : lockInfo.fullEn,
        color: '#F87171',
        life: 1.25,
        maxLife: 1.25,
        scale: 0.92,
      });
      setFloaters([...s.floaters]);
      playLevelSfx('hurt', !muted);
      return;
    }
    const existing = s.forts.find((f) => f.slotId === slotId);
    if (existing) {
      if (existing.level >= 3 || s.energy < 45) return;
      s.energy -= 45;
      existing.level += 1;
      existing.maxHp = fortMaxHpFor(existing.kind, existing.level);
      existing.hp = existing.maxHp;
      s.bursts.push({ id: s.nextId++, x: slot.x, y: slot.y, color: '#FACC15', radius: 34, life: 0.4, maxLife: 0.4 });
      s.floaters.push({ id: s.nextId++, x: slot.x, y: slot.y - 26, text: `LV.${existing.level}!`, color: '#FACC15', life: 0.9, maxLife: 0.9 });
      setEnergy(Math.floor(s.energy));
      setForts([...s.forts]);
      playLevelSfx('levelup', !muted);
      return;
    }
    const kind: FortKind =
      placeTool === 'castle' || placeTool === 'fortress' || placeTool === 'barracks' ? placeTool : 'fortress';
    const cost = kind === 'castle' ? 65 : kind === 'fortress' ? 45 : 40;
    if (s.energy < cost) return;
    s.energy -= cost;
    const hpVal = fortMaxHpFor(kind, 1);
    s.forts.push({ slotId, kind, level: 1, hp: hpVal, maxHp: hpVal, cooldown: 0.6 });
    s.bursts.push({
      id: s.nextId++,
      x: slot.x,
      y: slot.y,
      color: kind === 'castle' ? '#FACC15' : kind === 'barracks' ? '#4ADE80' : pArmy.accentColor,
      radius: 36,
      life: 0.45,
      maxLife: 0.45,
    });
    s.floaters.push({
      id: s.nextId++,
      x: slot.x,
      y: slot.y - 28,
      text: kind === 'castle' ? (isAr ? 'قلعة!' : 'CASTLE!') : kind === 'barracks' ? (isAr ? 'ثكنة!' : 'BARRACKS!') : isAr ? 'حصن!' : 'FORTRESS!',
      color: '#FACC15',
      life: 1.0,
      maxLife: 1.0,
    });
    setEnergy(Math.floor(s.energy));
    setForts([...s.forts]);
    playLevelSfx('collect', !muted);
  };

  const toggleDrawbridge = () => {
    const s = sRef.current;
    if (paused || s.ended || s.bridgeCd > 0) return;
    s.bridgeTimer = 4.6;
    s.bridgeCd = 11;
    s.shakeMag = Math.max(s.shakeMag, 6);
    for (const u of s.units) {
      if (u.team === 'enemy' && u.x >= 40 && u.x <= 60) {
        u.x = Math.min(90, u.x + 10);
        u.hp -= Math.round((14 + level.levelNumber * 3) * trapMult);
      }
    }
    s.floaters.push({
      id: s.nextId++,
      x: 560,
      y: 196,
      text: isAr ? 'رفع الجسر — صدّ العدو!' : 'DRAWBRIDGE RAISED!',
      color: '#38BDF8',
      life: 1.4,
      maxLife: 1.4,
      scale: 1.15,
    });
    setBridgeRaised(true);
    setBridgeCd(11);
    playWarHornSfx(!muted);
  };

  const unleashOilTrap = () => {
    const s = sRef.current;
    if (paused || s.ended || s.oilCd > 0 || s.energy < 25) return;
    s.energy -= 25;
    s.oilTimer = 5.2;
    s.oilCd = 9;
    s.shakeMag = Math.max(s.shakeMag, 5);
    s.floaters.push({
      id: s.nextId++,
      x: 560,
      y: 210,
      text: isAr ? 'فخ الزيت المشتعل على الجسر!' : 'BOILING OIL TRAP!',
      color: '#FB923C',
      life: 1.35,
      maxLife: 1.35,
      scale: 1.15,
    });
    setEnergy(Math.floor(s.energy));
    setOilActive(true);
    setOilCd(9);
    playExplosionSfx(!muted, 'big');
  };

  const repairBarricade = () => {
    const s = sRef.current;
    if (paused || s.ended || s.energy < 30 || s.barricadeHp >= maxBarricadeHp) return;
    s.energy -= 30;
    s.barricadeHp = Math.min(maxBarricadeHp, s.barricadeHp + Math.round(maxBarricadeHp * 0.55));
    s.floaters.push({
      id: s.nextId++,
      x: 428,
      y: 224,
      text: isAr ? 'ترميم الحاجز!' : 'GATE REPAIRED!',
      color: '#4ADE80',
      life: 1.0,
      maxLife: 1.0,
    });
    setEnergy(Math.floor(s.energy));
    setBarricadeHp(Math.ceil(s.barricadeHp));
    playLevelSfx('collect', !muted);
  };

  const callWeaponBarrage = () => {
    const s = sRef.current;
    if (paused || s.ended || s.energy < 90) return;
    s.energy -= 90;
    s.shakeMag = 12;
    const dmg = Math.round((90 + level.weaponTier.damage * 2.2) * weaponMult);
    const strikes = [42, 56, 70, 84];
    strikes.forEach((sx) => {
      const px = toSvgX(sx);
      s.bursts.push({ id: s.nextId++, x: px, y: 280, color: activeWeapon.color, radius: 68, life: 0.52, maxLife: 0.52 });
      s.floaters.push({ id: s.nextId++, x: px, y: 230, text: `${activeWeapon.name} -${dmg}`, color: '#FACC15', life: 1.0, maxLife: 1.0 });
    });
    for (const u of s.units) {
      if (u.team === 'enemy') u.hp -= dmg;
    }
    s.enemyHp = Math.max(0, s.enemyHp - Math.round(dmg * 0.3));
    setEnergy(Math.floor(s.energy));
    playExplosionSfx(!muted, 'mega');
  };

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => t + rawDt);
      const dt = rawDt * simSpeed;
      const s = sRef.current;
      if (s.ended) return;

      s.shakeMag = Math.max(0, s.shakeMag - rawDt * 18);
      setShake(
        s.shakeMag > 0.2
          ? { x: (Math.random() - 0.5) * s.shakeMag, y: (Math.random() - 0.5) * s.shakeMag }
          : { x: 0, y: 0 }
      );

      const castleBonus = s.forts.filter((f) => f.kind === 'castle').reduce((acc, f) => acc + f.level * 1.9, 0);
      s.energy = Math.min(100, s.energy + dt * (18 + castleBonus));
      s.aiEnergy = Math.min(100, s.aiEnergy + dt * (11.5 + level.levelNumber * 0.85));

      if (s.bridgeTimer > 0) s.bridgeTimer = Math.max(0, s.bridgeTimer - dt);
      if (s.bridgeCd > 0) s.bridgeCd = Math.max(0, s.bridgeCd - dt);
      if (s.oilTimer > 0) s.oilTimer = Math.max(0, s.oilTimer - dt);
      if (s.oilCd > 0) s.oilCd = Math.max(0, s.oilCd - dt);

      // Update placed traps (damage + knockback enemies stepping on them!)
      for (const tr of s.traps) {
        if (tr.cd > 0) tr.cd -= dt;
        if (tr.cd > 0 || tr.charges <= 0) continue;
        const victim = s.units.find(
          (u) => u.team === 'enemy' && u.lane === tr.lane && Math.abs(u.x - tr.x) <= 3.6
        );
        if (victim) {
          tr.cd = 1.6;
          tr.charges -= 1;
          const tDmg = Math.round((tr.kind === 'fire' ? 46 : tr.kind === 'spike' ? 38 : 26) * trapMult);
          victim.hp -= tDmg;
          if (tr.kind === 'frost') victim.speed = Math.max(3.5, victim.speed * 0.72);
          if (tr.kind === 'spike') victim.x = Math.min(90, victim.x + 2.8);
          const tx = toSvgX(tr.x);
          const ty = laneY(tr.lane);
          s.bursts.push({
            id: s.nextId++,
            x: tx,
            y: ty,
            color: tr.kind === 'fire' ? '#F97316' : tr.kind === 'frost' ? '#38BDF8' : '#E2E8F0',
            radius: 30,
            life: 0.35,
            maxLife: 0.35,
          });
          s.floaters.push({ id: s.nextId++, x: tx, y: ty - 18, text: `TRAP -${tDmg}`, color: '#FACC15', life: 0.85, maxLife: 0.85 });
          playWeaponSfx('trap', !muted);
          playExplosionSfx(!muted, 'small');
        }
      }
      s.traps = s.traps.filter((tr) => tr.charges > 0);

      // Player-placed Castles, Fortresses & Barracks
      for (const ft of s.forts) {
        ft.cooldown -= dt;
        if (ft.cooldown > 0) continue;
        const slot = FORT_SLOTS.find((fs) => fs.id === ft.slotId);
        if (!slot) continue;
        if (ft.kind === 'barracks') {
          ft.cooldown = Math.max(3.2, 6.2 - ft.level * 0.8);
          const xPct = Math.round((slot.x / BOARD_W) * 100);
          const lanePick: 0 | 1 | 2 = slot.y < 225 ? 0 : slot.y > 330 ? 2 : 1;
          const hp = Math.round((78 + ft.level * 18) * armyMult);
          s.units.push({
            id: s.nextId++,
            team: 'player',
            x: xPct,
            lane: lanePick,
            hp,
            maxHp: hp,
            atk: Math.round(level.weaponTier.damage * (0.72 + ft.level * 0.14) * weaponMult),
            speed: 13.0,
            size: 'light',
            bob: Math.random() * 6,
          });
          s.bursts.push({ id: s.nextId++, x: slot.x, y: slot.y, color: '#4ADE80', radius: 22, life: 0.28, maxLife: 0.28 });
        } else {
          const rngPct = ft.kind === 'castle' ? 54 : 44;
          const slotPct = (slot.x / BOARD_W) * 100;
          const target = s.units
            .filter((u) => u.team === 'enemy' && u.hp > 0 && Math.abs(u.x - slotPct) <= rngPct)
            .sort((a, b) => a.x - b.x)[0];
          if (target) {
            ft.cooldown = ft.kind === 'castle' ? Math.max(0.55, 0.95 - ft.level * 0.12) : Math.max(0.45, 0.78 - ft.level * 0.1);
            const dmg = Math.round(((ft.kind === 'castle' ? 22 : 15) * (1 + (ft.level - 1) * 0.35) + level.weaponTier.damage * 0.35) * weaponMult);
            target.hp -= dmg;
            if (ft.kind === 'castle' && target.size !== 'colossus') target.x = Math.min(90, target.x + 1.4);
            s.arcs.push({
              id: s.nextId++,
              x1: slot.x,
              y1: slot.y - 14,
              x2: toSvgX(target.x),
              y2: laneY(target.lane) - 6,
              progress: 0,
              speed: 3.4,
              arcHeight: ft.kind === 'castle' ? 42 : 28,
              color: activeWeapon.color,
              kind: activeWeapon.kind === 'mortar' ? 'mortar' : activeWeapon.kind === 'arrow' ? 'arrow' : 'bolt',
            });
          } else {
            // Fortresses/Castles also bombard nearby enemy fortified bastions
            const bTarget = s.bastions.find((b) => b.hp > 0 && Math.abs(b.xPct - slotPct) <= rngPct + 6);
            if (bTarget) {
              ft.cooldown = ft.kind === 'castle' ? 0.95 : 0.85;
              const dmg = Math.round((ft.kind === 'castle' ? 18 : 12) * weaponMult);
              bTarget.hp -= dmg;
              s.arcs.push({
                id: s.nextId++,
                x1: slot.x,
                y1: slot.y - 14,
                x2: toSvgX(bTarget.xPct),
                y2: laneY(bTarget.lane) - 10,
                progress: 0,
                speed: 3.1,
                arcHeight: 40,
                color: activeWeapon.color,
                kind: 'mortar',
              });
            }
          }
        }
      }

      // Enemy Fortified Bastions fire back at approaching player troops
      for (const bas of s.bastions) {
        if (bas.hp <= 0) continue;
        bas.cd -= dt;
        if (bas.cd > 0) continue;
        const pTarget = s.units
          .filter((u) => u.team === 'player' && u.hp > 0 && Math.abs(u.x - bas.xPct) <= 34)
          .sort((a, b) => b.x - a.x)[0];
        if (pTarget) {
          bas.cd = Math.max(0.95, 1.65 - level.levelNumber * 0.05);
          const dmg = Math.round(11 * level.difficultyMult);
          pTarget.hp -= dmg;
          s.arcs.push({
            id: s.nextId++,
            x1: toSvgX(bas.xPct),
            y1: laneY(bas.lane) - 22,
            x2: toSvgX(pTarget.x),
            y2: laneY(pTarget.lane) - 6,
            progress: 0,
            speed: 3.2,
            arcHeight: 34,
            color: eArmy.accentColor,
            kind: 'fireball',
          });
        }
      }

      // Automated Castle Garrison Fire
      s.playerTurretCd -= dt;
      if (s.playerTurretCd <= 0) {
        const threat = s.units
          .filter((u) => u.team === 'enemy' && u.x <= 56 && u.hp > 0)
          .sort((a, b) => a.x - b.x)[0];
        if (threat) {
          s.playerTurretCd = 0.86;
          const dmg = Math.round((14 + level.weaponTier.damage * 0.45) * weaponMult);
          threat.hp -= dmg;
          if (threat.size !== 'colossus') threat.x = Math.min(90, threat.x + 1.2);
          s.arcs.push({
            id: s.nextId++,
            x1: 92,
            y1: 236,
            x2: toSvgX(threat.x),
            y2: laneY(threat.lane),
            progress: 0,
            speed: 3.2,
            arcHeight: 46,
            color: pArmy.accentColor,
            kind: activeWeapon.kind === 'arrow' ? 'arrow' : 'bolt',
          });
          if (now / 1000 - s.lastShotSfx > 0.3) {
            s.lastShotSfx = now / 1000;
            playWeaponSfx(activeWeapon.kind === 'arrow' ? 'arrow' : activeWeapon.kind === 'mortar' ? 'mortar' : 'beam', !muted);
          }
        }
      }

      s.enemyTurretCd -= dt;
      if (s.enemyTurretCd <= 0) {
        const intruder = s.units
          .filter((u) => u.team === 'player' && u.x >= 54 && u.hp > 0)
          .sort((a, b) => b.x - a.x)[0];
        if (intruder) {
          s.enemyTurretCd = Math.max(0.75, 1.3 - level.levelNumber * 0.04);
          const dmg = Math.round(10 * level.difficultyMult);
          intruder.hp -= dmg;
          s.arcs.push({
            id: s.nextId++,
            x1: 1028,
            y1: 236,
            x2: toSvgX(intruder.x),
            y2: laneY(intruder.lane),
            progress: 0,
            speed: 3.0,
            arcHeight: 46,
            color: eArmy.accentColor,
            kind: 'fireball',
          });
        }
      }

      // Trigger Dynamic Colossal Enemy Siege Monsters (actively target & batter player castles/forts!)
      s.colossusTimer -= dt;
      const triggerColossus = (isSecond: boolean) => {
        const cHp = Math.round((isSecond ? 360 : 300) * level.difficultyMult);
        const cAtk = Math.round((isSecond ? 34 : 28) * level.difficultyMult);
        s.units.push({
          id: s.nextId++,
          team: 'enemy',
          x: 90,
          lane: isSecond ? 0 : 1,
          hp: cHp,
          maxHp: cHp,
          atk: cAtk,
          speed: 5.4,
          size: 'colossus',
          monsterIdx: isSecond ? 1 : 2,
          bob: 0,
        });
        s.shakeMag = Math.max(s.shakeMag, 12);
        s.aiTactic = 'colossus_siege';
        s.floaters.push({
          id: s.nextId++,
          x: 820,
          y: 170,
          text: isAr
            ? `عملاق حصار ضخم من ${eArmy.nameAr} يهاجم قلاعك!`
            : `GIANT ${eArmy.name.toUpperCase()} COLOSSUS ATTACKS YOUR CASTLES!`,
          color: '#EF4444',
          life: 2.1,
          maxLife: 2.1,
          scale: 1.3,
        });
        playWarHornSfx(!muted);
        playMonsterRoarSfx(eArmy.monsters[isSecond ? 1 : 2].archetype, !muted);
        // Trigger a dynamic zone lockdown pulse shifting locked forward areas!
        if (!s.lockdownTriggeredOnce && isSecond) {
          s.lockdownTriggeredOnce = true;
          s.lockdownActive = true;
          s.lockdownKillTarget = s.kills + 3;
          s.floaters.push({
            id: s.nextId++,
            x: 560,
            y: 146,
            text: isAr
              ? 'إغلاق ديناميكي للمناطق الأمامية! اقتل 3 أو دمّر حصناً!'
              : 'FORWARD ZONES LOCKED! SLAY 3 OR DESTROY A BASTION!',
            color: '#FACC15',
            life: 2.2,
            maxLife: 2.2,
            scale: 1.18,
          });
        }
      };
      if (!s.colossus1Spawned && (s.colossusTimer <= 0 || s.enemyHp < maxEnemyHp * 0.88)) {
        s.colossus1Spawned = true;
        triggerColossus(false);
      } else if (!s.colossus2Spawned && s.enemyHp < maxEnemyHp * 0.5) {
        s.colossus2Spawned = true;
        triggerColossus(true);
      }

      // Smart Adaptive Enemy Commander AI
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.aiEnergy >= 25) {
        const pFortsCount = s.forts.length;
        const pHeavy = s.units.filter((u) => u.team === 'player' && (u.size === 'heavy' || u.size === 'monster')).length;
        const pRanged = s.units.filter((u) => u.team === 'player' && u.size === 'ranged').length;
        const enemyColossusAlive = s.units.some((u) => u.team === 'enemy' && u.size === 'colossus');

        const sendBoss = level.hasBoss && !s.bossSpawned && s.enemyHp < maxEnemyHp * 0.65;
        let pick: 'light' | 'ranged' | 'heavy' | 'boss' | 'monster' = 'light';
        let mIdx: 0 | 1 | 2 | undefined;

        if (enemyColossusAlive) {
          s.aiTactic = 'colossus_siege';
        } else if (s.bastionsDestroyed >= 1 && s.enemyHp < maxEnemyHp * 0.72) {
          s.aiTactic = 'fortify_defense';
        } else if (pHeavy > 0 || pRanged > 0) {
          s.aiTactic = 'counter_push';
        } else {
          s.aiTactic = 'bridge_assault';
        }

        if (sendBoss) {
          s.bossSpawned = true;
          pick = 'boss';
          mIdx = 2;
          s.aiEnergy -= 25;
        } else if (!s.surgeSpawned && s.enemyHp < maxEnemyHp * 0.72) {
          s.surgeSpawned = true;
          const surgeHp = Math.round(84 * level.difficultyMult);
          s.units.push(
            { id: s.nextId++, team: 'enemy', x: 90, lane: 0, hp: surgeHp, maxHp: surgeHp, atk: Math.round(16 * level.difficultyMult), speed: 11.8, size: 'monster', monsterIdx: 0, bob: 0 },
            { id: s.nextId++, team: 'enemy', x: 92, lane: 2, hp: surgeHp, maxHp: surgeHp, atk: Math.round(18 * level.difficultyMult), speed: 9.0, size: 'heavy', bob: 1.5 }
          );
          s.shakeMag = Math.max(s.shakeMag, 7);
          s.floaters.push({ id: s.nextId++, x: 860, y: 196, text: isAr ? `هجوم وحوش ${eArmy.nameAr}!` : `${eArmy.name} SURGE!`, color: '#F87171', life: 1.5, maxLife: 1.5, scale: 1.2 });
          playWarHornSfx(!muted);
          playMonsterRoarSfx(eArmy.monsters[0].archetype, !muted);
          pick = 'ranged';
        } else if (!s.finalSurgeSpawned && s.enemyHp < maxEnemyHp * 0.35) {
          s.finalSurgeSpawned = true;
          const eliteHp = Math.round(115 * level.difficultyMult);
          s.units.push(
            { id: s.nextId++, team: 'enemy', x: 88, lane: 1, hp: eliteHp, maxHp: eliteHp, atk: Math.round(20 * level.difficultyMult), speed: 10.6, size: 'monster', monsterIdx: 1, bob: 0.4 },
            { id: s.nextId++, team: 'enemy', x: 91, lane: 0, hp: Math.round(74 * level.difficultyMult), maxHp: Math.round(74 * level.difficultyMult), atk: Math.round(18 * level.difficultyMult), speed: 10.0, size: 'ranged', bob: 1.8 },
            { id: s.nextId++, team: 'enemy', x: 93, lane: 2, hp: Math.round(88 * level.difficultyMult), maxHp: Math.round(88 * level.difficultyMult), atk: Math.round(19 * level.difficultyMult), speed: 12.2, size: 'light', bob: 2.9 }
          );
          s.shakeMag = Math.max(s.shakeMag, 10);
          s.floaters.push({ id: s.nextId++, x: 820, y: 186, text: isAr ? `المقاومة الأخيرة: ${eArmy.nameAr}!` : `FINAL STAND: ${eArmy.name}!`, color: '#FACC15', life: 1.8, maxLife: 1.8, scale: 1.3 });
          playWarHornSfx(!muted);
          playMonsterRoarSfx(eArmy.monsters[1].archetype, !muted);
          pick = 'heavy';
        } else {
          // Counter player composition strategically
          if ((pHeavy > 0 || pFortsCount >= 2) && s.aiEnergy >= 42 && Math.random() < 0.46) {
            pick = 'monster';
            mIdx = (s.nextId % 2) as 0 | 1;
            s.aiEnergy -= 42;
          } else if (pHeavy > 0 && s.aiEnergy >= 35) {
            pick = 'ranged';
            s.aiEnergy -= 35;
          } else if (pRanged > 0 && s.aiEnergy >= 48) {
            pick = 'heavy';
            s.aiEnergy -= 48;
          } else {
            pick = 'light';
            s.aiEnergy -= 22;
          }
        }
        const hpBase = pick === 'boss' ? 230 : pick === 'monster' ? 140 : pick === 'heavy' ? 118 : pick === 'ranged' ? 54 : 64;
        const maxHp = Math.round(hpBase * level.difficultyMult);
        const enemyLane = (s.nextId % 3) as 0 | 1 | 2;
        s.units.push({
          id: s.nextId++,
          team: 'enemy',
          x: 90,
          lane: enemyLane,
          hp: maxHp,
          maxHp,
          atk: Math.round((pick === 'boss' ? 24 : pick === 'monster' ? 20 : pick === 'heavy' ? 18 : 13) * level.difficultyMult),
          speed: pick === 'boss' ? 5.8 : pick === 'monster' ? 8.2 : pick === 'heavy' ? 7.2 : 10.2 + level.levelNumber * 0.35,
          size: pick,
          monsterIdx: mIdx,
          bob: Math.random() * 6,
        });
        if (pick === 'boss') {
          playWarHornSfx(!muted);
          playMonsterRoarSfx(eArmy.monsters[2].archetype, !muted);
        }
        s.spawnTimer = Math.max(1.4, 2.5 - level.levelNumber * 0.08);
      }

      // Oil fire damage on river bridge
      if (s.oilTimer > 0) {
        for (const u of s.units) {
          if (u.team === 'enemy' && u.x >= 40 && u.x <= 60) {
            u.hp -= (28 + level.levelNumber * 3) * trapMult * dt;
          }
        }
      }

      // Unit Movement + Tactical Counter Triangle + Siege Monsters attacking Castles/Forts/Bastions
      for (const u of s.units) {
        u.bob += dt * 9.5;
        const onRiver = u.x >= 40 && u.x <= 60;
        const inPit = PITS.some((p) => p.lane === u.lane && Math.abs(u.x - p.xPct) <= 2.4);
        const foes = s.units.filter((o) => o.team !== u.team && o.hp > 0);
        const range = u.size === 'ranged' ? 19 : u.size === 'colossus' ? 12.5 : u.size === 'monster' ? 9.5 : 7.0;
        const target = foes.find((f) => Math.abs(f.x - u.x) <= range);

        // Enemy giant siege monsters/bosses actively target player forts/castles/barracks
        const nearFort =
          u.team === 'enemy' && (u.size === 'colossus' || u.size === 'boss' || u.size === 'monster')
            ? s.forts.find((f) => {
                const slot = FORT_SLOTS.find((fs) => fs.id === f.slotId);
                if (!slot) return false;
                return Math.abs((slot.x / BOARD_W) * 100 - u.x) <= 9.5;
              })
            : undefined;

        // Player units attack enemy fortified bastions blocking the East Bank
        const nearBastion =
          u.team === 'player'
            ? s.bastions.find((b) => b.hp > 0 && Math.abs(b.xPct - u.x) <= (u.size === 'ranged' ? 18 : 8.5))
            : undefined;

        const blockedByGate = u.team === 'enemy' && s.barricadeHp > 0 && u.x <= 40.5 && u.x >= 36.2;
        const blockedByBridge = u.team === 'enemy' && s.bridgeTimer > 0 && u.x >= 56 && u.x <= 63;

        if (nearFort && (u.size === 'colossus' || !target)) {
          const siegeMult = u.size === 'colossus' ? 1.55 : u.size === 'boss' ? 1.3 : 1.0;
          nearFort.hp -= u.atk * siegeMult * dt;
          if (Math.random() < dt * 2.4) {
            const slot = FORT_SLOTS.find((fs) => fs.id === nearFort.slotId);
            if (slot) {
              s.bursts.push({ id: s.nextId++, x: slot.x, y: slot.y - 6, color: '#EF4444', radius: u.size === 'colossus' ? 28 : 18, life: 0.24, maxLife: 0.24 });
              s.floaters.push({ id: s.nextId++, x: slot.x, y: slot.y - 26, text: isAr ? 'هجوم على القلعة!' : 'FORT UNDER SIEGE!', color: '#F87171', life: 0.72, maxLife: 0.72, scale: 0.85 });
            }
            if (u.size === 'colossus') s.shakeMag = Math.max(s.shakeMag, 4.5);
          }
        } else if (nearBastion && !target) {
          const bMult = u.size === 'monster' || u.size === 'heavy' ? 1.35 : 1.0;
          nearBastion.hp -= u.atk * bMult * dt * 1.1;
          if (Math.random() < dt * 2.4) {
            s.bursts.push({ id: s.nextId++, x: toSvgX(nearBastion.xPct), y: laneY(nearBastion.lane) - 10, color: pArmy.accentColor, radius: 18, life: 0.22, maxLife: 0.22 });
          }
        } else if (target) {
          const counterMult = getCounterMult(u.size, target.size);
          target.hp -= u.atk * counterMult * dt * 1.18;
          if (u.team === 'player' && target.x < 88 && (u.size === 'heavy' || u.size === 'monster') && target.size !== 'colossus') {
            target.x += 2.6 * dt;
          }
          if (Math.random() < dt * (u.size === 'ranged' ? 4.5 : 2.5)) {
            s.arcs.push({
              id: s.nextId++,
              x1: toSvgX(u.x),
              y1: laneY(u.lane) - 10,
              x2: toSvgX(target.x),
              y2: laneY(target.lane) - 8,
              progress: 0,
              speed: 4.2,
              arcHeight: u.size === 'ranged' ? 24 : 5,
              color: counterMult > 1 ? '#FACC15' : u.team === 'player' ? activeWeapon.color : eArmy.accentColor,
              kind: u.size === 'ranged' ? (activeWeapon.kind === 'arrow' ? 'arrow' : 'bolt') : 'bolt',
            });
          }
        } else if (blockedByGate) {
          const gateMult = u.size === 'colossus' ? 1.55 : 0.92;
          s.barricadeHp = Math.max(0, s.barricadeHp - u.atk * gateMult * dt);
          if (Math.random() < dt * 2) {
            s.bursts.push({ id: s.nextId++, x: toSvgX(38.2), y: 280, color: u.size === 'colossus' ? '#EF4444' : '#F59E0B', radius: u.size === 'colossus' ? 22 : 14, life: 0.18, maxLife: 0.18 });
          }
        } else if (blockedByBridge) {
          u.bob += dt * 4;
        } else if (u.team === 'player' && u.x >= 89) {
          s.enemyHp = Math.max(0, s.enemyHp - u.atk * dt * 0.92);
          s.score += dt * 14;
        } else if (u.team === 'enemy' && u.x <= 11) {
          const castleDmg = u.size === 'colossus' ? 1.45 : 0.85;
          s.playerHp = Math.max(0, s.playerHp - u.atk * dt * castleDmg);
          if (u.size === 'colossus' && Math.random() < dt * 2.5) {
            s.shakeMag = Math.max(s.shakeMag, 6);
            s.bursts.push({ id: s.nextId++, x: 96, y: 266, color: '#EF4444', radius: 34, life: 0.3, maxLife: 0.3 });
          }
        } else {
          let speedMult = inPit ? 0.56 : 1;
          if (u.team === 'enemy' && onRiver) speedMult *= s.oilTimer > 0 ? 0.36 : 0.62;
          if (u.team === 'player' && onRiver && s.bridgeTimer > 0) speedMult *= 0.25;
          u.x += (u.team === 'player' ? 1 : -1) * u.speed * speedMult * dt;
        }
      }

      // Check destroyed player forts (by giant enemy siege monsters!)
      const survivingForts: SiegeFort[] = [];
      for (const ft of s.forts) {
        if (ft.hp <= 0) {
          const slot = FORT_SLOTS.find((fs) => fs.id === ft.slotId);
          if (slot) {
            s.bursts.push({ id: s.nextId++, x: slot.x, y: slot.y, color: '#EF4444', radius: 52, life: 0.52, maxLife: 0.52 });
            s.floaters.push({ id: s.nextId++, x: slot.x, y: slot.y - 26, text: isAr ? 'دُمّر الحصن!' : 'FORT DESTROYED!', color: '#F87171', life: 1.4, maxLife: 1.4, scale: 1.15 });
          }
          s.shakeMag = Math.max(s.shakeMag, 9);
          playExplosionSfx(!muted, 'big');
        } else {
          survivingForts.push(ft);
        }
      }
      s.forts = survivingForts;

      // Check destroyed enemy fortified bastions (unlocks restricted zones!)
      for (const bas of s.bastions) {
        if (bas.hp <= 0 && bas.maxHp > 0) {
          bas.hp = 0;
          bas.maxHp = -1; // mark already processed
          s.bastionsDestroyed += 1;
          s.score += 320;
          s.enemyHp = Math.max(0, s.enemyHp - 18);
          const bx = toSvgX(bas.xPct);
          const by = laneY(bas.lane);
          s.bursts.push({ id: s.nextId++, x: bx, y: by - 12, color: '#FACC15', radius: 64, life: 0.62, maxLife: 0.62 });
          s.floaters.push({
            id: s.nextId++,
            x: bx,
            y: by - 36,
            text: isAr ? 'سقط حصن العدو! +320' : 'BASTION DESTROYED! +320',
            color: '#FACC15',
            life: 1.7,
            maxLife: 1.7,
            scale: 1.25,
          });
          s.shakeMag = Math.max(s.shakeMag, 12);
          playExplosionSfx(!muted, 'mega');
          playWarHornSfx(!muted);
          if (s.lockdownActive) {
            s.lockdownActive = false;
            s.floaters.push({
              id: s.nextId++,
              x: 560,
              y: 146,
              text: isAr ? 'انفكّ الإغلاق الديناميكي!' : 'LOCKDOWN BROKEN!',
              color: '#4ADE80',
              life: 1.7,
              maxLife: 1.7,
              scale: 1.2,
            });
          }
        }
      }
      s.bastions = s.bastions.filter((b) => b.maxHp > 0);

      // Process dead units & kill counter
      const alive: LaneUnit[] = [];
      for (const u of s.units) {
        if (u.hp <= 0) {
          const px = toSvgX(u.x);
          const py = laneY(u.lane);
          const isHuge = u.size === 'boss' || u.size === 'colossus';
          s.bursts.push({ id: s.nextId++, x: px, y: py, color: isHuge ? '#FACC15' : '#F97316', radius: u.size === 'colossus' ? 68 : isHuge ? 52 : 28, life: 0.42, maxLife: 0.42 });
          if (u.team === 'enemy') {
            s.kills += u.size === 'colossus' ? 3 : u.size === 'boss' ? 2 : 1;
            const pts = u.size === 'colossus' ? 420 : u.size === 'boss' ? 240 : u.size === 'monster' ? 105 : 42;
            s.score += pts;
            s.floaters.push({ id: s.nextId++, x: px, y: py - 24, text: `+${pts}`, color: '#FACC15', life: 0.85, maxLife: 0.85, scale: isHuge ? 1.2 : 0.9 });
            if (s.lockdownActive && s.kills >= s.lockdownKillTarget) {
              s.lockdownActive = false;
              s.floaters.push({
                id: s.nextId++,
                x: 560,
                y: 148,
                text: isAr ? 'انفكّ الإغلاق! المناطق مفتوحة!' : 'LOCKDOWN LIFTED!',
                color: '#4ADE80',
                life: 1.6,
                maxLife: 1.6,
                scale: 1.2,
              });
              playWarHornSfx(!muted);
            }
          }
          playExplosionSfx(!muted, isHuge ? 'mega' : u.size === 'monster' || u.size === 'heavy' ? 'big' : 'small');
        } else {
          alive.push(u);
        }
      }
      s.units = alive;

      // Announce newly unlocked restricted zones
      [4, 5, 6, 7].forEach((sid, bitIdx) => {
        const bit = 1 << bitIdx;
        if ((s.unlockedMask & bit) === 0) {
          const st = getSlotLockState(sid, s.kills, s.bastionsDestroyed, false, 0);
          if (!st.locked) {
            s.unlockedMask |= bit;
            const slot = FORT_SLOTS.find((fs) => fs.id === sid);
            if (slot) {
              s.bursts.push({ id: s.nextId++, x: slot.x, y: slot.y, color: '#4ADE80', radius: 44, life: 0.55, maxLife: 0.55 });
              s.floaters.push({
                id: s.nextId++,
                x: slot.x,
                y: slot.y - 26,
                text: isAr ? 'تم فتح منطقة محظورة!' : 'ZONE UNLOCKED!',
                color: '#4ADE80',
                life: 1.5,
                maxLife: 1.5,
                scale: 1.12,
              });
            }
            playWarHornSfx(!muted);
          }
        }
      });

      const avgP = s.units.filter((u) => u.team === 'player').reduce((m, u) => Math.max(m, u.x), 12);
      const avgE = s.units.filter((u) => u.team === 'enemy').reduce((m, u) => Math.min(m, u.x), 88);
      const fl = Math.round((avgP + avgE) / 2);
      setFrontlineX(fl);

      // Compute Live Strategic Balance Percentage (0..100, player side)
      const pPower =
        (s.playerHp / 100) * 38 +
        s.forts.length * 7 +
        s.bastionsDestroyed * 9 +
        s.units.filter((u) => u.team === 'player').length * 3.5 +
        (fl - 50) * 0.45;
      const ePower =
        (s.enemyHp / maxEnemyHp) * 38 +
        s.bastions.length * 8 +
        s.units.filter((u) => u.team === 'enemy').reduce((a, u) => a + (u.size === 'colossus' ? 12 : u.size === 'boss' ? 8 : 3.5), 0) +
        (50 - fl) * 0.45;
      const bal = Math.max(8, Math.min(92, Math.round((pPower / Math.max(1, pPower + ePower)) * 100)));
      setBalancePct(bal);

      s.arcs = s.arcs.map((a) => ({ ...a, progress: a.progress + a.speed * rawDt })).filter((a) => a.progress < 1);
      s.bursts = s.bursts.map((bu) => ({ ...bu, life: bu.life - rawDt })).filter((bu) => bu.life > 0);
      s.floaters = s.floaters.map((f) => ({ ...f, life: f.life - rawDt })).filter((f) => f.life > 0);

      setEnergy(Math.floor(s.energy));
      setBridgeRaised(s.bridgeTimer > 0);
      setBridgeCd(Math.ceil(s.bridgeCd));
      setOilActive(s.oilTimer > 0);
      setOilCd(Math.ceil(s.oilCd));
      setBarricadeHp(Math.ceil(s.barricadeHp));
      setForts([...s.forts]);
      setBastions([...s.bastions]);
      setTraps([...s.traps]);
      setUnits([...s.units]);
      setArcs([...s.arcs]);
      setBursts([...s.bursts]);
      setFloaters([...s.floaters]);
      setPlayerHp(Math.ceil(s.playerHp));
      setEnemyHp(Math.ceil(s.enemyHp));
      setScore(Math.round(s.score));
      setKills(s.kills);
      setBastionsDestroyed(s.bastionsDestroyed);
      setLockdownActive(s.lockdownActive);
      setLockdownKillTarget(s.lockdownKillTarget);
      setAiTactic(s.aiTactic);

      if (s.enemyHp <= 0) {
        s.ended = true;
        onWin(Math.round(s.score + 420 + s.playerHp * 3));
        return;
      }
      if (s.playerHp <= 0) {
        s.ended = true;
        onLose(Math.round(s.score));
        return;
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, simSpeed, level, maxEnemyHp, muted, isAr, scenario, pArmy, eArmy, armyMult, weaponMult, monsterMult, trapMult, activeWeapon.color, activeWeapon.kind, onWin, onLose]);

  const playerCount = units.filter((u) => u.team === 'player').length;
  const enemyCount = units.filter((u) => u.team === 'enemy').length;
  const zoneLabel =
    frontlineX < 38
      ? isAr ? 'خط القتال: الضفة الغربية (خطر!)' : 'Frontline: West Bank (Danger!)'
      : frontlineX > 62
        ? isAr ? 'خط القتال: الضفة الشرقية (تقدّم!)' : 'Frontline: East Bank (Pushing!)'
        : isAr ? 'خط القتال: جسر النهر الفاصل' : 'Frontline: Contested River Crossing';

  const isDeployMode =
    placeTool === 'light' ||
    placeTool === 'ranged' ||
    placeTool === 'heavy' ||
    placeTool === 'monster0' ||
    placeTool === 'monster1' ||
    placeTool === 'monster2' ||
    placeTool === 'trap';

  const handleLaneSpotClick = (xPct: number, lane: 0 | 1 | 2) => {
    const s = sRef.current;
    if (xPct >= 36 && placeTool !== 'trap') {
      const fwdLocked = s.lockdownActive || (s.kills < 4 && s.bastionsDestroyed < 1);
      if (fwdLocked) {
        s.shakeMag = Math.max(s.shakeMag, 3.5);
        s.floaters.push({
          id: s.nextId++,
          x: toSvgX(xPct),
          y: laneY(lane) - 22,
          text: isAr
            ? s.lockdownActive
              ? 'إغلاق ديناميكي! اقتل الأعداء لفتحه'
              : 'مغلقة! اقتل 4 أو دمّر حصناً'
            : s.lockdownActive
              ? 'Locked during siege pulse!'
              : 'Locked! Slay 4 or break 1 bastion',
          color: '#F87171',
          life: 1.15,
          maxLife: 1.15,
          scale: 0.9,
        });
        setFloaters([...s.floaters]);
        playLevelSfx('hurt', !muted);
        return;
      }
    }
    if (placeTool === 'light' || placeTool === 'ranged' || placeTool === 'heavy') {
      deploy(placeTool, xPct, lane);
    } else if (placeTool === 'monster0') {
      deployMonster(0, xPct, lane);
    } else if (placeTool === 'monster1') {
      deployMonster(1, xPct, lane);
    } else if (placeTool === 'monster2') {
      deployMonster(2, xPct, lane);
    } else if (placeTool === 'trap') {
      placeTrapAt(xPct, lane);
    }
  };

  const tacticLabel =
    aiTactic === 'colossus_siege'
      ? isAr ? 'تكتيك العدو: حصار العمالقة للقلاع' : 'Enemy AI: Colossus Siege'
      : aiTactic === 'fortify_defense'
        ? isAr ? 'تكتيك العدو: دفاع محصّن' : 'Enemy AI: Fortify Defense'
        : aiTactic === 'counter_push'
          ? isAr ? 'تكتيك العدو: هجوم مضاد ذكي' : 'Enemy AI: Smart Counter'
          : isAr ? 'تكتيك العدو: اقتحام الجسر' : 'Enemy AI: Bridge Assault';

  return (
    <div className="space-y-2.5">
      {/* Twin Faction Status Strip + Live Strategic Tug-of-War Balance Bar */}
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-code tabular-nums text-[#111827]">
          <span className="font-semibold" style={{ color: pArmy.primaryColor }}>
            {isAr ? `${pArmy.nameAr}: ${playerHp}% · جيش: ${playerCount}` : `${pArmy.name}: ${playerHp}% · Army: ${playerCount}`}
          </span>
          <span className="font-sans font-semibold text-[#475569]">{zoneLabel}</span>
          <span className="font-semibold" style={{ color: eArmy.primaryColor }}>
            {isAr ? `${eArmy.nameAr}: ${enemyHp}/${maxEnemyHp} · جيش: ${enemyCount}` : `${eArmy.name}: ${enemyHp}/${maxEnemyHp} · Army: ${enemyCount}`}
          </span>
        </div>

        {/* Live Strategic Balance Tug-of-War Bar + Kills/Bastions Progress */}
        <div className="rounded-lg bg-[#0F172A] px-3 py-1.5 border border-[#334155] flex flex-wrap items-center gap-3 text-[11px] text-[#E2E8F0]">
          <span className="font-bold text-[#7DD3FC] whitespace-nowrap">
            {isAr ? `أنت ${balancePct}%` : `YOU ${balancePct}%`}
          </span>
          <div className="flex-1 min-w-[140px] h-2.5 rounded-full overflow-hidden bg-[#7F1D1D] border border-[#475569] flex">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${balancePct}%`,
                background: `linear-gradient(90deg, ${pArmy.primaryColor}, #38BDF8)`,
              }}
            />
          </div>
          <span className="font-bold text-[#FCA5A5] whitespace-nowrap">
            {isAr ? `العدو ${100 - balancePct}%` : `FOE ${100 - balancePct}%`}
          </span>
          <span className="text-[#475569]">|</span>
          <span className="font-code text-[#FACC15] whitespace-nowrap">
            {isAr ? `قتلى: ${kills} · تحصينات مدمّرة: ${bastionsDestroyed}/3` : `Kills: ${kills} · Bastions: ${bastionsDestroyed}/3`}
          </span>
          <span className="text-[#475569]">|</span>
          <span className="font-sans font-semibold text-[#FCA5A5] whitespace-nowrap">{tacticLabel}</span>
          {lockdownActive && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#7F1D1D] text-[#FEF08A] font-semibold">
              <Lock className="w-3 h-3" />
              {isAr ? `إغلاق (${Math.max(0, lockdownKillTarget - kills)})` : `LOCKED (${Math.max(0, lockdownKillTarget - kills)})`}
            </span>
          )}
        </div>
      </div>

      {/* Large Zoomed-Out 1120x420 Panoramic Battlefield */}
      <div className="rounded-xl overflow-hidden border-2 border-[#1E293B] shadow-xl bg-[#090D16] ring-1 ring-[#FACC15]/20">
        <svg viewBox={`0 0 ${BOARD_W} ${BOARD_H}`} className="w-full h-auto block select-none">
          <StrategySvgDefs prefix="sc" />
          <defs>
            <linearGradient id="scSkyFaction" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={pArmy.skyTop} />
              <stop offset="48%" stopColor={pArmy.skyBottom} />
              <stop offset="100%" stopColor={eArmy.skyBottom} />
            </linearGradient>
            <linearGradient id="scRiverGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" />
              <stop offset="40%" stopColor="#0369A1" />
              <stop offset="100%" stopColor="#082F49" />
            </linearGradient>
          </defs>

          <g transform={`translate(${shake.x} ${shake.y})`}>
            {/* Blended twin-faction dusk sky + Painterly Alpine Horizon Matte Painting */}
            <rect x="-16" y="-16" width={BOARD_W + 32} height={BOARD_H + 32} fill="url(#scSkyFaction)" />
            <image
              href={arenaHorizonPeaks}
              x="-16"
              y="-12"
              width={BOARD_W + 32}
              height="276"
              preserveAspectRatio="xMidYMid slice"
              opacity="0.72"
            />
            <rect x="-16" y="-12" width={BOARD_W + 32} height="276" fill="url(#scSkyFaction)" opacity="0.34" />
            <circle cx="560" cy="84" r="76" fill={pArmy.accentColor} opacity="0.16" filter="url(#sc-glow)" />

            {/* Distant stars / atmosphere shimmer */}
            {(pArmy.atmosphere === 'stars' || eArmy.atmosphere === 'stars') &&
              Array.from({ length: 34 }).map((_, i) => (
                <circle
                  key={`st-${i}`}
                  cx={(i * 97) % BOARD_W}
                  cy={14 + ((i * 53) % 130)}
                  r={1 + (i % 3) * 0.65}
                  fill="#FFFBEB"
                  opacity={0.35 + Math.sin(time * 2 + i) * 0.3}
                />
              ))}

            {/* Drifting sunlit volumetric clouds */}
            <g fill="#FEF3C7" opacity="0.14">
              <ellipse cx={(time * 8) % (BOARD_W + 120) - 60} cy="56" rx="74" ry="15" />
              <ellipse cx={(time * 6 + 520) % (BOARD_W + 120) - 60} cy="82" rx="88" ry="18" />
              <ellipse cx={(time * 5 + 900) % (BOARD_W + 120) - 60} cy="48" rx="64" ry="13" />
            </g>

            {/* Atmospheric Valley Mist Band separating Mountains from Castles */}
            <AtmosphericMistBands width={BOARD_W} y={182} height={74} prefix="sc" time={time} />

            {/* West Bank Terrain (Player Faction) with layered texture */}
            <rect x="0" y="232" width="448" height="188" fill={pArmy.groundA} />
            <rect x="0" y="232" width="448" height="188" fill="url(#sc-masonry)" opacity="0.22" />
            <rect x="0" y="226" width="448" height="9" fill={pArmy.primaryColor} opacity="0.58" />
            <rect x="0" y="225" width="448" height="2" fill="rgba(255,255,255,0.3)" />
            <rect x="0" y="294" width="448" height="44" fill={pArmy.groundB} opacity="0.58" />
            <rect x="424" y="230" width="26" height="190" fill="url(#sc-stone)" stroke="#0F172A" strokeWidth="1.6" />
            <rect x="424" y="230" width="26" height="190" fill="url(#sc-masonry)" opacity="0.7" />
            <rect x="422" y="228" width="30" height="7" rx="1.5" fill="#E4DCCB" stroke="#0F172A" strokeWidth="1.2" />

            {/* East Bank Terrain (Enemy Faction) with dark ashlar wall */}
            <rect x="672" y="232" width="448" height="188" fill={eArmy.groundA} />
            <rect x="672" y="232" width="448" height="188" fill="url(#sc-masonry)" opacity="0.22" />
            <rect x="672" y="226" width="448" height="9" fill={eArmy.primaryColor} opacity="0.58" />
            <rect x="672" y="225" width="448" height="2" fill="rgba(255,255,255,0.22)" />
            <rect x="672" y="294" width="448" height="44" fill={eArmy.groundB} opacity="0.58" />
            <rect x="670" y="230" width="26" height="190" fill="url(#sc-darkstone)" stroke="#0F172A" strokeWidth="1.6" />
            <rect x="670" y="230" width="26" height="190" fill="url(#sc-masonry)" opacity="0.7" />
            <rect x="668" y="228" width="30" height="7" rx="1.5" fill="#475569" stroke="#0F172A" strokeWidth="1.2" />

            {/* Diverse Elevated Hills with warm sunlit rim ridges */}
            {HILLS.map((h, i) => (
              <g key={`hill-${i}`}>
                <ellipse
                  cx={h.cx}
                  cy={h.cy + 14}
                  rx={h.rx + 4}
                  ry={h.ry + 3}
                  fill="rgba(2,6,23,0.34)"
                />
                <ellipse
                  cx={h.cx}
                  cy={h.cy + 12}
                  rx={h.rx}
                  ry={h.ry}
                  fill={h.side === 'p' ? pArmy.groundB : h.side === 'e' ? eArmy.groundB : '#475569'}
                  stroke="rgba(15,23,42,0.52)"
                  strokeWidth="1.5"
                />
                <ellipse cx={h.cx - 8} cy={h.cy + 4} rx={h.rx * 0.68} ry={h.ry * 0.48} fill="rgba(255,247,214,0.14)" />
              </g>
            ))}

            {/* Treacherous Rushing River Separating Both Armies (x: 448..672) */}
            <rect x="448" y="232" width="224" height="188" fill="url(#scRiverGrad)" />
            {/* Bank reflections & deep gorge shadow */}
            <rect x="448" y="232" width="14" height="188" fill="rgba(2,6,23,0.38)" />
            <rect x="658" y="232" width="14" height="188" fill="rgba(2,6,23,0.38)" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
              const rx = 456 + ((i * 31 + time * 40) % 192);
              const ry = 248 + (i % 4) * 34;
              return (
                <path
                  key={i}
                  d={`M ${rx} ${ry} Q ${rx + 14} ${ry - 5} ${rx + 28} ${ry}`}
                  fill="none"
                  stroke="#E0F2FE"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  opacity="0.72"
                />
              );
            })}
            {/* River Boulders with wet foam rings */}
            <g>
              <ellipse cx="513" cy="378" rx="18" ry="5" fill="rgba(186,230,253,0.42)" />
              <polygon points="498,376 512,354 528,378" fill="#475569" stroke="#0F172A" strokeWidth="1.2" />
              <polygon points="502,374 512,354 515,375" fill="#94A3B8" opacity="0.55" />
            </g>
            <g>
              <ellipse cx="619" cy="386" rx="20" ry="5.5" fill="rgba(186,230,253,0.38)" />
              <polygon points="602,384 618,362 634,386" fill="#334155" stroke="#0F172A" strokeWidth="1.2" />
              <polygon points="606,382 618,362 621,383" fill="#64748B" opacity="0.55" />
            </g>

            {/* Pits & Blast Craters on Lanes with scorched bevel rims */}
            {PITS.map((p, i) => (
              <g key={`pit-${i}`} transform={`translate(${toSvgX(p.xPct)} ${laneY(p.lane) + 3})`}>
                <ellipse rx={p.rx + 3} ry={p.ry + 2} fill="rgba(120,53,15,0.28)" />
                <ellipse rx={p.rx} ry={p.ry} fill="rgba(15,23,42,0.82)" stroke="#475569" strokeWidth="1.4" />
                <ellipse rx={p.rx * 0.62} ry={p.ry * 0.52} fill="#05080F" />
              </g>
            ))}

            {/* 3 Subtle Marching Lane Paths */}
            {[0, 1, 2].map((l) => (
              <line
                key={`ln-${l}`}
                x1="88"
                y1={laneY(l as 0 | 1 | 2) + 4}
                x2="1032"
                y2={laneY(l as 0 | 1 | 2) + 4}
                stroke="rgba(255,255,255,0.09)"
                strokeWidth="12"
                strokeLinecap="round"
              />
            ))}

            {/* Obstacles: Trees, Boulders, Arcane Crystals, Lanterns */}
            <FantasyPineTree x={184} y={222} scale={0.62} />
            <FantasyOakTree x={306} y={224} scale={0.58} />
            <MedievalLanternPost x={410} y={230} time={time} glow="url(#sc-glow)" />
            <MedievalLanternPost x={710} y={230} time={time} glow="url(#sc-glow)" />
            <FantasyOakTree x={818} y={224} scale={0.58} />
            <FantasyPineTree x={988} y={222} scale={0.62} />
            {OBSTACLES.map((ob, i) =>
              ob.kind === 'crystal' ? (
                <ArcaneCrystalCluster key={`ob-${i}`} x={ob.x} y={ob.y} scale={ob.sc} color={ob.x < 560 ? pArmy.accentColor : eArmy.accentColor} glow="url(#sc-glow)" />
              ) : (
                <g key={`ob-${i}`} transform={`translate(${ob.x} ${ob.y}) scale(${ob.sc})`}>
                  <ellipse cx="0" cy="7" rx="14" ry="5" fill="rgba(2,6,23,0.4)" />
                  <polygon points="-13,6 -7,-8 5,-10 14,4 7,9" fill="#64748B" stroke="#0F172A" strokeWidth="1.4" />
                  <polygon points="-7,-8 5,-10 2,2 -5,3" fill="#94A3B8" opacity="0.8" />
                </g>
              )
            )}

            {/* Stone-Arch Support Piers & Heavy Iron-Bound Drawbridge */}
            <rect x="494" y="246" width="18" height="174" fill="url(#sc-darkstone)" stroke="#0F172A" strokeWidth="1.3" />
            <rect x="494" y="246" width="18" height="174" fill="url(#sc-masonry)" opacity="0.65" />
            <rect x="608" y="246" width="18" height="174" fill="url(#sc-darkstone)" stroke="#0F172A" strokeWidth="1.3" />
            <rect x="608" y="246" width="18" height="174" fill="url(#sc-masonry)" opacity="0.65" />
            <path d="M 508 328 Q 560 296 612 328 L 612 346 Q 560 314 508 346 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1.3" opacity="0.88" />
            <g
              transform={bridgeRaised ? 'translate(448 286) rotate(-32)' : 'translate(448 286)'}
              style={{ transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)' }}
            >
              <rect x="0" y="-23" width="224" height="60" rx="3" fill="url(#sc-wood)" stroke="#0F172A" strokeWidth="2" opacity="0.96" />
              <rect x="0" y="-23" width="224" height="5" fill="rgba(255,237,213,0.28)" />
              <rect x="0" y="31" width="224" height="6" fill="rgba(15,23,42,0.34)" />
              {[24, 56, 88, 120, 152, 184].map((px) => (
                <line key={px} x1={px} y1="-22" x2={px} y2="36" stroke="#451A03" strokeWidth="1.4" />
              ))}
              {bridgeRaised && (
                <line x1="210" y1="-10" x2="18" y2="-66" stroke="#CBD5E1" strokeWidth="2.6" strokeDasharray="5 3" />
              )}
            </g>

            {/* Flaming Oil Trap Burning on Bridge */}
            {oilActive && (
              <g filter="url(#sc-glow)">
                {[474, 514, 554, 594, 634].map((fx, idx) => (
                  <ellipse
                    key={fx}
                    cx={fx}
                    cy={284 - Math.abs(Math.sin(time * 12 + idx)) * 9}
                    rx="18"
                    ry={10 + Math.sin(time * 14 + idx) * 3}
                    fill={idx % 2 === 0 ? '#F97316' : '#FACC15'}
                    opacity="0.88"
                  />
                ))}
              </g>
            )}

            {/* West Bank Barricade Gate */}
            {barricadeHp > 0 && (
              <g transform="translate(432 286)" filter="url(#sc-shadow)">
                <rect x="-7" y="-42" width="14" height="86" rx="2" fill="url(#sc-wood)" stroke="#0F172A" strokeWidth="1.5" />
                <polygon points="-9,-42 0,-54 9,-42" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.3" />
                <rect x="-18" y="-64" width="36" height="4.5" rx="2" fill="#0F172A" />
                <rect x="-17" y="-63" width={Math.max(2, (barricadeHp / maxBarricadeHp) * 34)} height="2.5" rx="1" fill="#4ADE80" />
              </g>
            )}

            {/* Placed Interactive Battlefield Traps */}
            {traps.map((tr) => (
              <g key={`tr-${tr.id}`} transform={`translate(${toSvgX(tr.x)} ${laneY(tr.lane) + 4})`}>
                <ellipse rx="15" ry="6.5" fill={tr.kind === 'fire' ? 'rgba(249,115,22,0.45)' : tr.kind === 'frost' ? 'rgba(56,189,248,0.42)' : 'rgba(226,232,240,0.38)'} stroke="#0F172A" strokeWidth="1.2" />
                {tr.kind === 'spike' && (
                  <g fill="#CBD5E1" stroke="#0F172A" strokeWidth="0.9">
                    <polygon points="-8,2 -5,-7 -2,2" />
                    <polygon points="-2,3 1,-8 4,3" />
                    <polygon points="4,2 7,-6 10,2" />
                  </g>
                )}
                {tr.kind === 'fire' && <circle r="5" fill="#F97316" opacity="0.85" />}
                {tr.kind === 'frost' && <polygon points="0,-7 6,0 0,7 -6,0" fill="#7DD3FC" opacity="0.85" />}
              </g>
            ))}

            {/* Clear Territory Isolation Zones so Player vs Enemy Castles & Armies are unmistakable from Frame 1 */}
            <g pointerEvents="none">
              <rect x="6" y="198" width="430" height="212" rx="14" fill="rgba(56,189,248,0.06)" stroke="#38BDF8" strokeWidth="2.2" strokeDasharray="8 6" />
              <rect x="684" y="198" width="430" height="212" rx="14" fill="rgba(248,113,113,0.06)" stroke="#F87171" strokeWidth="2.2" strokeDasharray="8 6" />
              <g transform="translate(216 184)">
                <rect x="-112" y="-13" width="224" height="24" rx="12" fill="rgba(12,74,110,0.92)" stroke="#38BDF8" strokeWidth="1.6" />
                <text x="0" y="3" textAnchor="middle" fill="#E0F2FE" fontSize="11.5" fontWeight="800">
                  {isAr ? 'منطقتك وجيشك (أنت) →' : 'YOUR ARMY & CASTLE (YOU) →'}
                </text>
              </g>
              <g transform="translate(560 184)">
                <rect x="-86" y="-12" width="172" height="22" rx="11" fill="rgba(15,23,42,0.88)" stroke="#FACC15" strokeWidth="1.3" />
                <text x="0" y="3" textAnchor="middle" fill="#FEF08A" fontSize="10.5" fontWeight="800">
                  {isAr ? 'منطقة الصراع — الجسر' : 'CONTESTED BRIDGE'}
                </text>
              </g>
              <g transform="translate(904 184)">
                <rect x="-112" y="-13" width="224" height="24" rx="12" fill="rgba(127,29,29,0.92)" stroke="#F87171" strokeWidth="1.6" />
                <text x="0" y="3" textAnchor="middle" fill="#FEE2E2" fontSize="11.5" fontWeight="800">
                  {isAr ? '← العدو وقلعته (اهزمه)' : '← ENEMY CASTLE & ARMY'}
                </text>
              </g>
              {/* Subtle attack direction chevrons */}
              <path d="M 358 286 L 376 286 M 368 279 L 376 286 L 368 293" fill="none" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
              <path d="M 762 286 L 744 286 M 752 279 L 744 286 L 752 293" fill="none" stroke="#F87171" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
            </g>

            {/* Smaller Twin Zoomed-Out Faction Castles */}
            <FactionCastle army={pArmy} x={68} y={248} scale={0.62} hpPct={playerHp / 100} time={time} hpColor="#22C55E" />
            <g transform="translate(68 176)" pointerEvents="none">
              <rect x="-34" y="-10" width="68" height="18" rx="9" fill="#0284C7" stroke="#E0F2FE" strokeWidth="1.3" />
              <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
                {isAr ? 'قلعتك' : 'YOU'}
              </text>
            </g>
            <FactionCastle army={eArmy} x={1052} y={248} scale={0.62} hpPct={enemyHp / maxEnemyHp} time={time} flip hpColor="#EF4444" />
            <g transform="translate(1052 176)" pointerEvents="none">
              <rect x="-36" y="-10" width="72" height="18" rx="9" fill="#B91C1C" stroke="#FEE2E2" strokeWidth="1.3" />
              <text x="0" y="3" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="800">
                {isAr ? 'العدو' : 'ENEMY'}
              </text>
            </g>

            {/* Destructible Enemy Fortified Bastions on East Bank (destroying them unlocks locked zones!) */}
            {bastions.map((bas) => {
              const bx = toSvgX(bas.xPct);
              const by = laneY(bas.lane);
              const hpPct = Math.max(0, bas.hp / bas.maxHp);
              return (
                <g key={`bas-${bas.id}`} transform={`translate(${bx} ${by - 6})`} filter="url(#sc-shadow)">
                  <ellipse cx="0" cy="14" rx="22" ry="7" fill="rgba(2,6,23,0.48)" />
                  <rect x="-18" y="-18" width="36" height="30" rx="3" fill="url(#sc-darkstone)" stroke="#F87171" strokeWidth="1.8" />
                  <rect x="-21" y="-24" width="42" height="8" rx="1.5" fill="#475569" stroke="#0F172A" strokeWidth="1.3" />
                  <polygon points="-14,-24 0,-38 14,-24" fill={eArmy.primaryColor} stroke="#0F172A" strokeWidth="1.2" />
                  <circle cx="0" cy="-6" r="4" fill={eArmy.accentColor} filter="url(#sc-glow)" />
                  <rect x="-20" y="-46" width="40" height="4.5" rx="2" fill="#0F172A" />
                  <rect x="-19" y="-45" width={Math.max(2, hpPct * 38)} height="2.6" rx="1.5" fill="#EF4444" />
                  <text x="0" y="-50" textAnchor="middle" fill="#FEE2E2" fontSize="8.5" fontWeight="800" stroke="#0F172A" strokeWidth="1.8" paintOrder="stroke">
                    {isAr ? bas.labelAr : bas.label}
                  </text>
                </g>
              );
            })}

            {/* 8 Custom Castle/Fortress/Barracks Terrain Slots (with Dynamic Restricted Locks!) */}
            {FORT_SLOTS.map((slot) => {
              const built = forts.find((f) => f.slotId === slot.id);
              const isFortTool = placeTool === 'castle' || placeTool === 'fortress' || placeTool === 'barracks';
              const lockInfo = getSlotLockState(slot.id, kills, bastionsDestroyed, lockdownActive, lockdownKillTarget);
              return (
                <g
                  key={`slot-${slot.id}`}
                  transform={`translate(${slot.x} ${slot.y})`}
                  onClick={() => handleFortSlotClick(slot.id)}
                  className="cursor-pointer"
                >
                  {built ? (
                    <>
                      {built.kind === 'castle' ? (
                        <g transform="scale(0.82)">
                          <rect x="-18" y="-14" width="36" height="24" rx="2" fill={pArmy.armorColor} stroke="#0F172A" strokeWidth="1.6" />
                          <polygon points="-16,-14 0,-34 16,-14" fill={pArmy.primaryColor} stroke="#0F172A" strokeWidth="1.4" />
                          <circle cx="0" cy="-3" r="4" fill={pArmy.accentColor} />
                          <circle cx="15" cy="-24" r="6.5" fill="#0F172A" stroke="#FACC15" strokeWidth="1.1" />
                          <text x="15" y="-21" textAnchor="middle" fill="#FACC15" fontSize="8" fontWeight="800">{built.level}</text>
                        </g>
                      ) : built.kind === 'fortress' ? (
                        <g transform="scale(0.82)">
                          <rect x="-13" y="-18" width="26" height="26" rx="2" fill={pArmy.armorColor} stroke="#0F172A" strokeWidth="1.5" />
                          <polygon points="-12,-18 0,-34 12,-18" fill={pArmy.secondaryColor} stroke="#0F172A" strokeWidth="1.2" />
                          <circle cx="0" cy="-8" r="3" fill={pArmy.accentColor} />
                          <circle cx="13" cy="-22" r="6" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.1" />
                          <text x="13" y="-19" textAnchor="middle" fill="#38BDF8" fontSize="7.5" fontWeight="800">{built.level}</text>
                        </g>
                      ) : (
                        <g transform="scale(0.82)">
                          <rect x="-15" y="-10" width="30" height="18" rx="3" fill="url(#sc-wood)" stroke="#0F172A" strokeWidth="1.5" />
                          <polygon points="-18,-10 0,-26 18,-10" fill={pArmy.primaryColor} stroke="#0F172A" strokeWidth="1.3" />
                          <circle cx="0" cy="-2" r="3" fill="#4ADE80" />
                          <circle cx="14" cy="-18" r="6" fill="#0F172A" stroke="#4ADE80" strokeWidth="1.1" />
                          <text x="14" y="-15" textAnchor="middle" fill="#4ADE80" fontSize="7.5" fontWeight="800">{built.level}</text>
                        </g>
                      )}
                      {/* Player fort HP bar so player sees giant siege monsters damaging it */}
                      <rect x="-18" y="-38" width="36" height="4" rx="2" fill="#0F172A" />
                      <rect
                        x="-17"
                        y="-37"
                        width={Math.max(2, (built.hp / Math.max(1, built.maxHp)) * 34)}
                        height="2.2"
                        rx="1"
                        fill={built.hp / built.maxHp < 0.4 ? '#EF4444' : '#38BDF8'}
                      />
                    </>
                  ) : lockInfo.locked ? (
                    <g>
                      <ellipse
                        cx="0"
                        cy="4"
                        rx="23"
                        ry="11"
                        fill="rgba(127,29,29,0.52)"
                        stroke="#F87171"
                        strokeWidth="1.8"
                        strokeDasharray="4 3"
                      />
                      {/* Crisp SVG Padlock Glyph */}
                      <rect x="-6" y="-4" width="12" height="10" rx="2" fill="#FACC15" stroke="#0F172A" strokeWidth="1.2" />
                      <path d="M -4 -4 V -7 A 4 4 0 0 1 4 -7 V -4" fill="none" stroke="#FEF08A" strokeWidth="1.8" />
                      <rect x="-24" y="12" width="48" height="13" rx="6" fill="rgba(15,23,42,0.9)" stroke="#F87171" strokeWidth="1" />
                      <text x="0" y="21.5" textAnchor="middle" fill="#FEE2E2" fontSize="7.5" fontWeight="800">
                        {isAr ? lockInfo.shortAr : lockInfo.shortEn}
                      </text>
                    </g>
                  ) : (
                    <g opacity={isFortTool ? 0.96 : 0.48}>
                      <ellipse cx="0" cy="4" rx="18" ry="8" fill="rgba(15,23,42,0.5)" stroke={isFortTool ? '#FACC15' : '#94A3B8'} strokeWidth={isFortTool ? 2 : 1.1} strokeDasharray="4 3" />
                      <text x="0" y="7" textAnchor="middle" fill={isFortTool ? '#FACC15' : '#E2E8F0'} fontSize="12" fontWeight="800">+</text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Clickable 3-Lane Deployment / Trap Placement Markers */}
            {isDeployMode &&
              ([0, 1, 2] as const).map((laneIdx) => {
                const ly = laneY(laneIdx);
                const cols = placeTool === 'trap' ? [26, 34, 42, 62, 70] : [13, 21, 29, 36];
                return (
                  <g key={`lz-${laneIdx}`}>
                    {cols.map((xPct) => {
                      const fwdLocked = xPct >= 36 && placeTool !== 'trap' && (lockdownActive || (kills < 4 && bastionsDestroyed < 1));
                      return (
                        <g
                          key={`${laneIdx}-${xPct}`}
                          transform={`translate(${toSvgX(xPct)} ${ly + 3})`}
                          onClick={() => handleLaneSpotClick(xPct, laneIdx)}
                          className="cursor-pointer"
                        >
                          <ellipse
                            cx="0"
                            cy="0"
                            rx="16"
                            ry="6"
                            fill={
                              fwdLocked
                                ? 'rgba(127,29,29,0.42)'
                                : placeTool === 'trap'
                                  ? 'rgba(249,115,22,0.28)'
                                  : 'rgba(56,189,248,0.24)'
                            }
                            stroke={fwdLocked ? '#F87171' : placeTool === 'trap' ? '#F97316' : '#38BDF8'}
                            strokeWidth="1.3"
                            strokeDasharray="3 2"
                          />
                          {fwdLocked && (
                            <text y="3" textAnchor="middle" fill="#FEF08A" fontSize="8" fontWeight="800">×</text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })}

            {/* Zoomed-Out Faction Soldiers, Monsters & Giant Enemy Siege Colossi */}
            {units.map((u) => {
              const ux = toSvgX(u.x);
              const uy = laneY(u.lane) + Math.sin(u.bob) * 2;
              const dir: 1 | -1 = u.team === 'player' ? 1 : -1;
              const army = u.team === 'player' ? pArmy : eArmy;
              const body = army.primaryColor;
              const mIdx = u.monsterIdx ?? 0;
              const isColossus = u.size === 'colossus';
              const isBig = u.size === 'boss' || u.size === 'monster' || isColossus;
              return (
                <g key={u.id} transform={`translate(${ux} ${uy})`}>
                  {isColossus && (
                    <ellipse
                      cx="0"
                      cy="6"
                      rx={29 + Math.sin(time * 6 + u.id) * 3}
                      ry={10}
                      fill="rgba(239,68,68,0.26)"
                      stroke="#EF4444"
                      strokeWidth="2.2"
                      strokeDasharray="6 3"
                    />
                  )}
                  <ellipse
                    cx="0"
                    cy="4"
                    rx={isColossus ? 24 : isBig ? 16 : 11}
                    ry={isColossus ? 8.5 : isBig ? 6 : 4.5}
                    fill={u.team === 'player' ? 'rgba(56,189,248,0.28)' : 'rgba(248,113,113,0.3)'}
                    stroke={u.team === 'player' ? '#38BDF8' : '#F87171'}
                    strokeWidth="1.5"
                  />
                  {isBig ? (
                    <FactionMonsterSprite
                      monster={army.monsters[mIdx] ?? army.monsters[0]}
                      scale={isColossus ? 1.18 : u.size === 'boss' ? 0.88 : 0.68}
                      dir={dir}
                      time={time}
                    />
                  ) : (
                    <g transform="scale(0.7)">
                      {u.size === 'light' && (
                        <g>
                          <rect x="-7" y="-18" width="14" height="20" rx="4" fill={body} stroke="#0F172A" strokeWidth="1.4" />
                          <circle cx="0" cy="-22" r="5.5" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.3" />
                          <FactionUnitHelmet army={army} />
                          <line x1={dir * 8} y1="-8" x2={dir * 18} y2="-18" stroke={army.accentColor} strokeWidth="2.6" strokeLinecap="round" />
                        </g>
                      )}
                      {u.size === 'ranged' && (
                        <g>
                          <polygon points="-8,2 0,-22 8,2" fill={body} stroke="#0F172A" strokeWidth="1.4" />
                          <circle cx="0" cy="-24" r="5" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.3" />
                          <FactionUnitHelmet army={army} size={0.92} />
                          <path d={`M ${dir * 6} -20 Q ${dir * 15} -12 ${dir * 6} -4`} fill="none" stroke={army.accentColor} strokeWidth="2.2" />
                        </g>
                      )}
                      {u.size === 'heavy' && (
                        <g>
                          <rect x="-14" y="-26" width="28" height="28" rx="6" fill={body} stroke="#0F172A" strokeWidth="1.8" />
                          <rect x="-8" y="-32" width="16" height="10" rx="3" fill={army.armorColor} stroke="#0F172A" strokeWidth="1.4" />
                          <FactionUnitHelmet army={army} size={1.1} />
                          <rect x={dir * 6} y="-20" width={dir * 14} height="6" rx="2" fill="#0F172A" />
                        </g>
                      )}
                    </g>
                  )}
                  <rect
                    x={isColossus ? -22 : -11}
                    y={isColossus ? -56 : isBig ? -36 : -28}
                    width={isColossus ? 44 : 22}
                    height={isColossus ? 5 : 3.2}
                    rx="1.8"
                    fill="#0F172A"
                  />
                  <rect
                    x={isColossus ? -21 : -10}
                    y={isColossus ? -55 : isBig ? -35.2 : -27.2}
                    width={Math.max(2, (u.hp / u.maxHp) * (isColossus ? 42 : 20))}
                    height={isColossus ? 3 : 1.6}
                    rx="1.2"
                    fill={isColossus ? '#EF4444' : u.team === 'player' ? '#22C55E' : '#FACC15'}
                  />
                  {isColossus && (
                    <text
                      x="0"
                      y="-61"
                      textAnchor="middle"
                      fill="#FEF08A"
                      fontSize="9"
                      fontWeight="900"
                      stroke="#7F1D1D"
                      strokeWidth="2.2"
                      paintOrder="stroke"
                    >
                      {isAr ? 'عملاق حصار' : 'COLOSSUS'}
                    </text>
                  )}
                </g>
              );
            })}

            <ArcProjectileLayer items={arcs} glowFilter="url(#sc-glow)" />

            {bursts.map((bu) => {
              const p = 1 - bu.life / bu.maxLife;
              return (
                <g key={bu.id} opacity={Math.max(0, 1 - p)}>
                  <circle cx={bu.x} cy={bu.y} r={bu.radius * (0.25 + p * 0.9)} fill={bu.color} opacity={0.5} />
                  <circle cx={bu.x} cy={bu.y} r={bu.radius * (0.22 + p * 1.05)} fill="none" stroke="#FEF08A" strokeWidth={3 * (1 - p) + 1} />
                </g>
              );
            })}

            <AmbientAtmosphere width={BOARD_W} height={BOARD_H} level={level} time={time} count={18} />
            <FloatingTextLayer items={floaters} />
          </g>

          <GodRaysOverlay width={BOARD_W} height={BOARD_H} prefix="sc" />
          <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill="url(#sc-sun)" pointerEvents="none" />
          <rect x="0" y="0" width={BOARD_W} height={BOARD_H} fill="url(#sc-vignette)" pointerEvents="none" />
        </svg>
      </div>

      {/* Live Energy + Forts + Faction Units + 3 Faction Monsters + 3 Weapons + Traps */}
      <div className="space-y-2">
        <div className="h-2 rounded-full bg-[#E2E5EA] overflow-hidden">
          <div className={`h-full transition-all duration-100 ${energy >= 90 ? 'bg-[#F97316]' : 'bg-[#2563EB]'}`} style={{ width: `${energy}%` }} />
        </div>

        {/* Row 1: Forts, Soldiers, and Traps */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#0369A1] px-1">
            {isAr ? '1. بناء:' : '1. Build:'}
          </span>
          {([
            ['castle', isAr ? 'قلعة فرعية (65)' : 'Castle (65)', 'bg-[#7C3AED]'],
            ['fortress', isAr ? 'حصن (45)' : 'Fortress (45)', 'bg-[#0F766E]'],
            ['barracks', isAr ? 'ثكنة (40)' : 'Barracks (40)', 'bg-[#15803D]'],
          ] as [FortKind, string, string][]).map(([tk, lbl, cls]) => (
            <button
              key={tk}
              type="button"
              onClick={() => setPlaceTool(tk)}
              className={`px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold cursor-pointer ${cls} ${placeTool === tk ? 'ring-2 ring-[#FACC15]' : 'opacity-80'}`}
            >
              {lbl}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPlaceTool('trap')}
            className={`px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold cursor-pointer bg-[#B45309] ${placeTool === 'trap' ? 'ring-2 ring-[#FACC15]' : 'opacity-80'}`}
          >
            {isAr ? `فخ ميداني (22) Lv.${upgrades.traps}` : `Trap (22) Lv.${upgrades.traps}`}
          </button>
          <span className="text-[#CBD5E1] px-0.5">|</span>
          <span className="text-[11px] font-bold text-[#1D4ED8] px-1">
            {isAr ? '2. جنود:' : '2. Troops:'}
          </span>
          {([
            ['light', isAr ? `${pArmy.unitNames.lightAr} (20)` : `${pArmy.unitNames.light} (20)`, 'bg-[#2563EB]'],
            ['ranged', isAr ? `${pArmy.unitNames.rangedAr} (35)` : `${pArmy.unitNames.ranged} (35)`, 'bg-[#111827]'],
            ['heavy', isAr ? `${pArmy.unitNames.heavyAr} (55)` : `${pArmy.unitNames.heavy} (55)`, 'bg-[#D97706]'],
          ] as ['light' | 'ranged' | 'heavy', string, string][]).map(([tk, lbl, cls]) => (
            <button
              key={tk}
              type="button"
              onClick={() => {
                setPlaceTool(tk);
                deploy(tk, 12, (Math.floor(Math.random() * 3) as 0 | 1 | 2));
              }}
              className={`px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold cursor-pointer ${cls} ${placeTool === tk ? 'ring-2 ring-[#FACC15]' : ''}`}
            >
              {lbl}
            </button>
          ))}
        </div>

        {/* Row 2: 3 Faction Monsters + 3 Signature Weapons + Bridge/Oil/Gate */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#7C3AED] px-1">
            {isAr ? '3. وحوش وأسلحة:' : '3. Monsters & Weapons:'}
          </span>
          {pArmy.monsters.map((m, mi) => {
            const idx = mi as 0 | 1 | 2;
            const cost = idx === 0 ? 50 : idx === 1 ? 65 : 85;
            const toolKey = `monster${idx}` as SiegePlaceTool;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setPlaceTool(toolKey);
                  deployMonster(idx, 12, idx);
                }}
                disabled={energy < cost}
                className={`px-2.5 py-1.5 rounded-lg text-white text-[11px] font-semibold cursor-pointer disabled:opacity-45 ${placeTool === toolKey ? 'ring-2 ring-[#FACC15]' : ''}`}
                style={{ backgroundColor: m.color }}
              >
                {isAr ? `${m.nameAr} (${cost})` : `${m.name} (${cost})`}
              </button>
            );
          })}
          <span className="text-[#CBD5E1] px-0.5">|</span>
          {pArmy.weapons.map((w, wi) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setActiveWeaponIdx(wi as 0 | 1 | 2)}
              className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                activeWeaponIdx === wi ? 'bg-[#0F172A] text-[#FACC15] border-[#FACC15]' : 'bg-white text-[#1E293B] border-[#CBD5E1]'
              }`}
            >
              {isAr ? w.nameAr : w.name}
            </button>
          ))}
          <button
            type="button"
            onClick={toggleDrawbridge}
            disabled={bridgeCd > 0}
            className="px-2.5 py-1.5 rounded-lg bg-[#0284C7] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-45"
          >
            {bridgeRaised ? (isAr ? 'مرفوع!' : 'Up!') : bridgeCd > 0 ? `${bridgeCd}s` : isAr ? 'رفع الجسر' : 'Bridge'}
          </button>
          <button
            type="button"
            onClick={unleashOilTrap}
            disabled={oilCd > 0 || energy < 25}
            className="px-2.5 py-1.5 rounded-lg bg-[#EA580C] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-45"
          >
            {oilCd > 0 ? `${oilCd}s` : isAr ? 'الزيت (25)' : 'Oil (25)'}
          </button>
          <button
            type="button"
            onClick={repairBarricade}
            disabled={energy < 30 || barricadeHp >= maxBarricadeHp}
            className="px-2.5 py-1.5 rounded-lg bg-[#059669] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-45"
          >
            {isAr ? 'الحاجز (30)' : 'Gate (30)'}
          </button>
          <button
            type="button"
            onClick={callWeaponBarrage}
            disabled={energy < 90}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#DC2626] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-45"
          >
            <Flame className="w-3 h-3" />
            <span>{isAr ? `قصف ${activeWeapon.nameAr} (90)` : `${activeWeapon.name} (90)`}</span>
          </button>
        </div>
        <p className="text-[11px] text-[#475569] flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-semibold text-[#0369A1]">● {isAr ? 'أزرق = أنت وجيشك' : 'Blue = You & Army'}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">● {isAr ? 'أحمر = العدو وعمالقته وحصونه' : 'Red = Enemy, Colossi & Bastions'}</span>
          <span className="inline-flex items-center gap-1 font-semibold text-[#92400E]">🔒 {isAr ? 'مناطق محظورة تفتح بالقتل أو تدمير الحصون' : 'Locked zones open via kills or bastions'}</span>
          <span>·</span>
          <span className="font-semibold text-[#334155]">
            {isAr
              ? 'مثلث استراتيجي: مشاة/مدرع ← رماة ← عمالقة ووحوش ← حصون'
              : 'Counter Triangle: Melee > Ranged > Colossi/Monsters > Forts'}
          </span>
        </p>
      </div>
    </div>
  );
}


