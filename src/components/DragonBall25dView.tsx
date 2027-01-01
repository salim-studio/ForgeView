import { useEffect, useMemo, useState } from 'react';
import type { GameProductionConfig } from '../types/productionStudio';
import {
  CheckCircle2,
  Crown,
  Flame,
  Globe,
  Play,
  RotateCcw,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { Language } from '../types/forge';
import { DbzRpgProgress, DbzZoneId } from '../types/dragonBall25d';
import {
  DBZ_25D_BANNER,
  DBZ_HEROES,
  DBZ_WEAPONS,
  DEFAULT_DBZ_PROGRESS,
  clampTargetWorlds,
  getDbzHero,
  getDbzZone,
  getDbzZonesForCampaign,
  getRequiredBallsTotal,
  getWorldIndex,
  loadDbzProgress,
  saveDbzProgress,
  xpForNextDbzLevel,
} from '../data/dbzRpgWorld';
import {
  loadSfDifficulty,
  loadSfGameSpeed,
  saveSfDifficulty,
  saveSfGameSpeed,
  SfDifficultyId,
} from '../data/sfMatchSettings';
import { DbzHeroPortrait } from './DbzHeroPortrait';
import { DragonBall25dCanvas } from './DragonBall25dCanvas';

const WORLD_COUNT_PRESETS = [4, 10, 25, 50, 100];
const WORLDS_PER_PAGE = 12;

export function DragonBall25dView({
  language,
  studioConfig,
}: {
  language: Language;
  studioConfig?: GameProductionConfig;
}) {
  const isAr = language === 'ar';
  const [progress, setProgress] = useState<DbzRpgProgress>(loadDbzProgress);
  const [activeZone, setActiveZone] = useState<DbzZoneId | null>(null);
  const [gameSpeed, setGameSpeed] = useState<number>(loadSfGameSpeed);
  const [difficulty, setDifficulty] = useState<SfDifficultyId>(loadSfDifficulty);
  const [worldPage, setWorldPage] = useState<number>(0);

  useEffect(() => saveDbzProgress(progress), [progress]);
  useEffect(() => saveSfGameSpeed(gameSpeed), [gameSpeed]);
  useEffect(() => saveSfDifficulty(difficulty), [difficulty]);

  useEffect(() => {
    if (!studioConfig) return;
    setGameSpeed(Math.max(0.6, Math.min(2, studioConfig.playerSpeedMult)));
    const mapped: SfDifficultyId =
      studioConfig.difficulty === 'brutal' ? 'extreme' : studioConfig.difficulty;
    setDifficulty(mapped);
  }, [studioConfig?.playerSpeedMult, studioConfig?.difficulty]);

  const hero = getDbzHero(progress.heroId);
  const needXp = xpForNextDbzLevel(progress.level);
  const campaignZones = useMemo(
    () => getDbzZonesForCampaign(progress.targetWorlds),
    [progress.targetWorlds]
  );
  const requiredBallsTotal = getRequiredBallsTotal(progress.targetWorlds);
  const collectedCount =
    progress.collectedBallKeys.length > 0
      ? progress.collectedBallKeys.length
      : progress.targetWorlds === 4
        ? progress.collectedBalls.length
        : 0;
  const campaignComplete = collectedCount >= requiredBallsTotal;
  const powerLevel =
    9000 + progress.level * 1450 + progress.atkBonus * 120 + collectedCount * 2500;

  const totalPages = Math.max(1, Math.ceil(campaignZones.length / WORLDS_PER_PAGE));
  const safePage = Math.min(worldPage, totalPages - 1);
  const visibleZones = campaignZones.slice(
    safePage * WORLDS_PER_PAGE,
    (safePage + 1) * WORLDS_PER_PAGE
  );

  const handleSetTargetWorlds = (rawCount: number) => {
    const nextCount = clampTargetWorlds(rawCount);
    const nextZones = getDbzZonesForCampaign(nextCount);
    const validBallKeys = new Set(nextZones.flatMap((z) => z.dragonBalls.map((b) => b.key)));
    setProgress((prev) => {
      const curIdx = getWorldIndex(prev.currentZone);
      const nextZone = curIdx > nextCount ? 'world_1' : prev.currentZone;
      return {
        ...prev,
        targetWorlds: nextCount,
        currentZone: nextZone,
        collectedBallKeys: prev.collectedBallKeys.filter((k) => validBallKeys.has(k)),
      };
    });
    setWorldPage(0);
  };

  if (activeZone) {
    return (
      <div className="bg-[#0B0D14] text-[#E8ECF4] min-h-[calc(100vh-3.5rem)] py-4">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6">
          <DragonBall25dCanvas
            language={language}
            hero={hero}
            zone={getDbzZone(activeZone, progress.targetWorlds)}
            progress={progress}
            gameSpeed={gameSpeed}
            onGameSpeedChange={setGameSpeed}
            difficulty={difficulty}
            onDifficultyChange={setDifficulty}
            onProgressPatch={(fn) => setProgress(fn)}
            onEnterZone={(zid) => {
              setProgress((prev) => ({ ...prev, currentZone: zid }));
              setActiveZone(zid);
            }}
            onExit={() => setActiveZone(null)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0D14] text-[#E8ECF4] min-h-[calc(100vh-3.5rem)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Hero Key Art Banner */}
        <div className="relative rounded-2xl overflow-hidden border border-[#334155] h-56 sm:h-64">
          <img
            src={DBZ_25D_BANNER}
            alt={isAr ? 'دراغون بول 2.5D عالم زلدا وعمالقة لورد أوف ذا رينغز' : 'Dragon Ball 2.5D Supercontinent World'}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D14]/92 via-[#0B0D14]/65 to-transparent flex flex-col justify-end p-6 sm:p-8 space-y-3">
            <div className="text-xs font-bold text-[#FACC15]">
              {isAr
                ? `مغامرة 2.5D عملاقة (84000×60000) · اختر من 4 إلى 100 عالم · عمالقة بالروغ وغيلان وتنانين · 9 فخاخ و6 ألغاز`
                : `Mega 2.5D World (84000×60000) · 4 to 100 Selectable Realms · LOTR Titans · 9 Traps & 6 Puzzles`}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
              {isAr ? 'دراغون بول: العوالم المحطمة (2.5D)' : 'Dragon Ball: Shattered Realms 2.5D'}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveZone(progress.currentZone)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'ابدأ المغامرة' : 'Start Adventure'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setProgress({ ...DEFAULT_DBZ_PROGRESS });
                  setWorldPage(0);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1E2536] hover:bg-[#2D3750] text-xs font-semibold text-[#CBD5E1] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة التقدم' : 'Reset Save'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* RPG Progress Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-4">
            <div className="text-[11px] text-[#94A3B8]">{isAr ? 'المستوى والخبرة' : 'Hero Level'}</div>
            <div className="text-xl font-extrabold text-white font-code tabular-nums">
              Lv.{progress.level} <span className="text-xs text-[#38BDF8]">({progress.xp}/{needXp})</span>
            </div>
          </div>
          <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-4">
            <div className="text-[11px] text-[#94A3B8]">{isAr ? 'مستوى القوة' : 'Power Level'}</div>
            <div className="text-xl font-extrabold text-[#FACC15] font-code tabular-nums">
              {powerLevel.toLocaleString()}
            </div>
          </div>
          <div className={`rounded-xl bg-[#111521] border p-4 ${campaignComplete ? 'border-[#FACC15]' : 'border-[#1E2536]'}`}>
            <div className="text-[11px] text-[#94A3B8]">
              {isAr ? `كرات التنين (${progress.targetWorlds} عالماً)` : `Dragon Balls (${progress.targetWorlds} Worlds)`}
            </div>
            <div className="text-xl font-extrabold text-[#FB923C] font-code tabular-nums flex items-center gap-1.5">
              {campaignComplete ? <Crown className="w-4 h-4 text-[#FACC15]" /> : <Sparkles className="w-4 h-4" />}
              <span>{collectedCount} / {requiredBallsTotal}</span>
            </div>
          </div>
          <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-4">
            <div className="text-[11px] text-[#94A3B8]">{isAr ? 'الزعماء / الألغاز' : 'Bosses / Puzzles'}</div>
            <div className="text-xl font-extrabold text-[#4ADE80] font-code tabular-nums flex items-center gap-1.5">
              <Trophy className="w-4 h-4" />
              <span>{progress.defeatedBosses.length}/{progress.targetWorlds} · {progress.solvedPuzzles.length}/{progress.targetWorlds}</span>
            </div>
          </div>
        </div>

        {/* Campaign World Count Selector (4 to 100 Worlds) */}
        <section className="rounded-2xl bg-[#111521] border border-[#FACC15]/45 p-5 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                <Globe className="w-5 h-5 text-[#FACC15]" />
                <span>{isAr ? 'اختر عدد العوالم في حملتك (من 4 إلى 100 عالم)' : 'Select Campaign World Count (4 to 100 Realms)'}</span>
              </h2>
              <p className="text-xs text-[#94A3B8]">
                {isAr
                  ? `الهدف المطلوب لإتمام اللعبة: جمع ${requiredBallsTotal} كرة تنين عبر ${progress.targetWorlds} عالماً مترابطاً (كل قارة بحجم 84000×60000 مملوءة بالمدن والآثار والعمالقة والفخاخ).`
                  : `Completion goal: collect ${requiredBallsTotal} Dragon Balls across ${progress.targetWorlds} interconnected 84000×60000 packed continents.`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {WORLD_COUNT_PRESETS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => handleSetTargetWorlds(n)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-extrabold cursor-pointer transition-colors ${
                    progress.targetWorlds === n
                      ? 'bg-[#EA580C] border-[#FACC15] text-white'
                      : 'bg-[#090D16] border-[#1E2536] text-[#CBD5E1] hover:border-[#475569]'
                  }`}
                >
                  {n} {isAr ? (n <= 10 ? 'عوالم' : 'عالماً') : 'Worlds'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-xs font-code text-[#94A3B8] shrink-0">4</span>
            <input
              type="range"
              min={4}
              max={100}
              value={progress.targetWorlds}
              onChange={(e) => handleSetTargetWorlds(Number(e.target.value))}
              className="w-full accent-[#FACC15] cursor-pointer"
              aria-label={isAr ? 'عدد العوالم من 4 إلى 100' : 'Number of worlds from 4 to 100'}
            />
            <span className="text-xs font-code text-[#94A3B8] shrink-0">100</span>
            <span className="px-3 py-1 rounded-lg bg-[#182033] border border-[#FACC15]/60 text-xs font-code font-bold text-[#FEF08A] shrink-0">
              {progress.targetWorlds} {isAr ? 'عالم' : 'W'}
            </span>
          </div>
        </section>

        <div className="rounded-xl bg-[#111521] border border-[#38BDF8]/35 p-4 text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
          <strong className="text-[#FEF08A]">{isAr ? 'طريقة اللعب السريعة: ' : 'Quick Tip: '}</strong>
          {isAr
            ? 'لامس كرات التنين المضيئة لالتقاطها تلقائياً · اضغط [V] للغيمة الطائرة السريعة عبر القارة الشاسعة · قابل جميع الشخصيات الـ 4 في كل عالم بـ [E] لفتح البوابة إلى العالم التالي · افتح الخريطة [M] للتكبير والانتقال عبر 24 مزاراً وتحديد اتجاه الشخصيات · اهزم عمالقة بالروغ والغيلان والتنانين وتجنب الفخاخ الـ 9!'
            : 'Walk over Dragon Balls to collect · Press [V] for high-speed Nimbus flight · Meet all 4 NPCs per realm with [E] to unseal the East Portal · Open [M] Map to zoom 6× & warp across 24 shrines · Defeat colossal LOTR Titans and avoid 9 trap types!'}
        </div>

        {/* 10 Playable Dragon Ball Heroes */}
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-white">
            {isAr ? 'اختر بطلك (10 شخصيات من دراغون بول)' : 'Choose Your Dragon Ball Hero (10 Fighters)'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {DBZ_HEROES.map((h) => {
              const selected = progress.heroId === h.id;
              return (
                <button
                  key={h.id}
                  type="button"
                  onClick={() =>
                    setProgress((prev) => ({
                      ...prev,
                      heroId: h.id,
                      equippedWeapon: h.defaultWeapon,
                    }))
                  }
                  className={`flex flex-col items-center text-center gap-2.5 p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#182033] border-[#FACC15] ring-1 ring-[#FACC15]/50'
                      : 'bg-[#111521] border-[#1E2536] hover:border-[#334155]'
                  }`}
                >
                  <DbzHeroPortrait hero={h} size={64} />
                  <div className="min-w-0 w-full space-y-0.5">
                    <div className="flex items-center justify-center gap-1.5">
                      <h3 className="text-sm font-bold text-white truncate">
                        {isAr ? h.nameAr : h.name}
                      </h3>
                      {selected && <CheckCircle2 className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />}
                    </div>
                    <div className="text-[11px] text-[#38BDF8] truncate">
                      {isAr ? h.beamNameAr : h.beamName}
                    </div>
                    <div className="text-[10px] font-code text-[#94A3B8]">
                      HP {h.baseHp} · ATK {h.baseAtk}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4 Switchable Weapons */}
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Swords className="w-4 h-4 text-[#FACC15]" />
            <span>{isAr ? 'اختر سلاحك (يمكنك التبديل داخل اللعب بـ 1-4)' : 'Choose Your Weapon (Swap In-Game [1-4])'}</span>
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {DBZ_WEAPONS.map((w, idx) => {
              const eq = progress.equippedWeapon === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => setProgress((prev) => ({ ...prev, equippedWeapon: w.id }))}
                  className={`rounded-xl p-3.5 border text-start cursor-pointer ${
                    eq ? 'bg-[#182033] border-[#FACC15]' : 'bg-[#111521] border-[#1E2536] hover:border-[#334155]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-white">[{idx + 1}] {isAr ? w.nameAr : w.name}</span>
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: w.color }} />
                  </div>
                  <div className="text-[11px] text-[#94A3B8] mt-1">{isAr ? w.bonusLabelAr : w.bonusLabel}</div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Interconnected 2.5D Realms Browser (4..100 Worlds) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-white">
              {isAr
                ? `العوالم المترابطة (${progress.targetWorlds} قارة عملاقة 84000×60000)`
                : `Explore ${progress.targetWorlds} Giant Interconnected Continents (84000×60000)`}
            </h2>
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {Array.from({ length: totalPages }).map((_, pIdx) => {
                  const startW = pIdx * WORLDS_PER_PAGE + 1;
                  const endW = Math.min(campaignZones.length, (pIdx + 1) * WORLDS_PER_PAGE);
                  return (
                    <button
                      key={pIdx}
                      type="button"
                      onClick={() => setWorldPage(pIdx)}
                      className={`px-2.5 py-1 rounded-md border text-[11px] font-code font-bold cursor-pointer ${
                        safePage === pIdx
                          ? 'bg-[#CA8A04] border-[#FACC15] text-[#090D16]'
                          : 'bg-[#111521] border-[#1E2536] text-[#94A3B8]'
                      }`}
                    >
                      {startW}–{endW}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {visibleZones.map((z) => {
              const cleared = progress.defeatedBosses.includes(z.id);
              const metCount = z.npcs.filter((n) => progress.metNpcs.includes(n.id)).length;
              const ballsFoundInWorld = z.dragonBalls.filter(
                (b) =>
                  progress.collectedBallKeys.includes(b.key) ||
                  (progress.targetWorlds === 4 &&
                    progress.collectedBallKeys.length === 0 &&
                    progress.collectedBalls.includes(b.stars))
              ).length;
              const isCurrent = progress.currentZone === z.id;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => {
                    setProgress((prev) => ({ ...prev, currentZone: z.id }));
                    setActiveZone(z.id);
                  }}
                  className={`rounded-xl bg-[#111521] border p-4 text-start space-y-2.5 transition-colors cursor-pointer ${
                    isCurrent
                      ? 'border-[#38BDF8] ring-1 ring-[#38BDF8]/40'
                      : 'border-[#1E2536] hover:border-[#FACC15]'
                  }`}
                >
                  <div
                    className="h-3 rounded-full w-full"
                    style={{ background: `linear-gradient(90deg, ${z.groundBase}, ${z.accentColor})` }}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-white truncate">
                      #{z.worldIndex} · {isAr ? z.nameAr : z.name}
                    </h3>
                    {cleared && <Flame className="w-4 h-4 text-[#4ADE80] shrink-0" />}
                  </div>
                  <p className="text-xs text-[#94A3B8] leading-snug line-clamp-2">{isAr ? z.subtitleAr : z.subtitle}</p>
                  <div className="text-[11px] font-semibold text-[#FACC15]">
                    {isAr
                      ? `شخصيات: ${metCount}/${z.npcs.length} · كرات: ${ballsFoundInWorld}/${z.dragonBalls.length}`
                      : `NPCs: ${metCount}/${z.npcs.length} · Balls: ${ballsFoundInWorld}/${z.dragonBalls.length}`}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
