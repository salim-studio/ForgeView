import { useCallback, useMemo, useState } from 'react';
import type { GameProductionConfig } from '../types/productionStudio';
import {
  BookOpen,
  Check,
  Crosshair,
  MapPin,
  Play,
  Search,
  Shield,
  Shuffle,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import type { Language } from '../types/forge';
import type {
  SniperChapterSpec,
  SniperEraId,
  SniperLoadoutId,
  SniperPrimaryModelId,
  SniperSecondaryModelId,
} from '../types/sniperRuins3d';
import {
  SNIPER_LOADOUTS,
  SNIPER_PRIMARY_WEAPONS,
  SNIPER_RUINS_BANNER,
  SNIPER_SECONDARY_WEAPONS,
  SNIPER_STORY_CHAPTERS,
  generateProceduralSniperWorld,
  loadSniperProgress,
  saveSniperProgress,
} from '../data/sniperRuinsCampaign';
import { SniperRuins3dViewport } from './SniperRuins3dViewport';

interface SniperRuins3dViewProps {
  language: Language;
  studioConfig?: GameProductionConfig;
}

type EraFilterId = 'all' | SniperEraId;

const ERA_LABELS: Record<EraFilterId, { ar: string; en: string }> = {
  all: { ar: 'كل العوالم', en: 'All Eras' },
  ancient: { ar: 'البطولات القديمة والإسلامية', en: 'Ancient & Islamic' },
  ww1: { ar: 'الحرب العالمية الأولى', en: 'World War I' },
  ww2: { ar: 'الحرب العالمية الثانية', en: 'World War II' },
  modern: { ar: 'الحروب الحديثة', en: 'Modern Warfare' },
};

export function SniperRuins3dView({ language, studioConfig }: SniperRuins3dViewProps) {
  const isAr = language === 'ar';
  const [progress, setProgress] = useState(loadSniperProgress);
  const [activeChapter, setActiveChapter] = useState<SniperChapterSpec | null>(null);
  const [briefingChapter, setBriefingChapter] = useState<SniperChapterSpec | null>(null);
  const [bannerBroken, setBannerBroken] = useState(false);
  const [eraFilter, setEraFilter] = useState<EraFilterId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const selectedLoadout = useMemo(() => {
    const base = SNIPER_LOADOUTS.find((l) => l.id === progress.selectedLoadout) ?? SNIPER_LOADOUTS[0];
    if (!studioConfig) return base;
    return {
      ...base,
      maxHp: Math.max(40, Math.round(studioConfig.playerMaxHp)),
      moveSpeed: +(base.moveSpeed * studioConfig.playerSpeedMult).toFixed(2),
      medkits: studioConfig.startingMedkits,
      grenades: studioConfig.startingGrenades,
      sniperDamage: Math.round(base.sniperDamage * studioConfig.damageMult),
      smgDamage: Math.round(base.smgDamage * studioConfig.damageMult),
    };
  }, [progress.selectedLoadout, studioConfig]);

  const selectedPrimary = useMemo(() => {
    const base =
      SNIPER_PRIMARY_WEAPONS.find((w) => w.id === progress.selectedPrimary) ??
      SNIPER_PRIMARY_WEAPONS[0];
    if (!studioConfig) return base;
    const ov = studioConfig.weapons[0];
    return {
      ...base,
      damage: Math.max(10, Math.round((ov?.damage ?? base.damage) * studioConfig.damageMult)),
      magSize: Math.max(1, Math.round(ov?.magSize ?? base.magSize)),
    };
  }, [progress.selectedPrimary, studioConfig]);

  const selectedSecondary = useMemo(() => {
    const base =
      SNIPER_SECONDARY_WEAPONS.find((w) => w.id === progress.selectedSecondary) ??
      SNIPER_SECONDARY_WEAPONS[0];
    if (!studioConfig) return base;
    const ov = studioConfig.weapons[1];
    return {
      ...base,
      damage: Math.max(5, Math.round((ov?.damage ?? base.damage) * studioConfig.damageMult)),
      magSize: Math.max(1, Math.round(ov?.magSize ?? base.magSize)),
    };
  }, [progress.selectedSecondary, studioConfig]);

  const nextStoryChapter = useMemo(() => {
    const firstPending = SNIPER_STORY_CHAPTERS.find(
      (c) => !progress.completedChapterIds.includes(c.id)
    );
    return firstPending ?? SNIPER_STORY_CHAPTERS[0];
  }, [progress.completedChapterIds]);

  const eraCounts = useMemo(() => {
    const counts: Record<EraFilterId, number> = {
      all: SNIPER_STORY_CHAPTERS.length,
      ancient: 0,
      ww1: 0,
      ww2: 0,
      modern: 0,
    };
    for (const ch of SNIPER_STORY_CHAPTERS) {
      counts[ch.era] += 1;
    }
    return counts;
  }, []);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SNIPER_STORY_CHAPTERS.filter((ch) => {
      if (eraFilter !== 'all' && ch.era !== eraFilter) return false;
      if (!q) return true;
      const haystack = [
        ch.title,
        ch.titleAr,
        ch.heroName,
        ch.heroNameAr,
        ch.country,
        ch.countryAr,
        ch.location,
        ch.locationAr,
        ch.biomeLabel,
        ch.biomeLabelAr,
        ch.dateLabel,
        ch.dateLabelAr,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [eraFilter, searchQuery]);

  const handleSelectLoadout = (id: SniperLoadoutId) => {
    setProgress((prev) => {
      const next = { ...prev, selectedLoadout: id };
      saveSniperProgress(next);
      return next;
    });
  };

  const handleSelectPrimary = (id: SniperPrimaryModelId) => {
    setProgress((prev) => {
      const next = { ...prev, selectedPrimary: id };
      saveSniperProgress(next);
      return next;
    });
  };

  const handleSelectSecondary = (id: SniperSecondaryModelId) => {
    setProgress((prev) => {
      const next = { ...prev, selectedSecondary: id };
      saveSniperProgress(next);
      return next;
    });
  };

  const handleMissionWin = useCallback(
    (stats: {
      chapterId: string;
      timeSec: number;
      kills: number;
      headshots: number;
      isProcedural: boolean;
    }) => {
      setProgress((prev) => {
        const completed = prev.completedChapterIds.includes(stats.chapterId)
          ? prev.completedChapterIds
          : [...prev.completedChapterIds, stats.chapterId];
        const prevBest = prev.bestTimeByChapter[stats.chapterId];
        const bestTimeByChapter = {
          ...prev.bestTimeByChapter,
          [stats.chapterId]:
            prevBest === undefined ? stats.timeSec : Math.min(prevBest, stats.timeSec),
        };
        const next = {
          ...prev,
          completedChapterIds: stats.isProcedural ? prev.completedChapterIds : completed,
          bestTimeByChapter,
          totalKills: prev.totalKills + stats.kills,
          totalHeadshots: prev.totalHeadshots + stats.headshots,
          proceduralMissionsCleared:
            prev.proceduralMissionsCleared + (stats.isProcedural ? 1 : 0),
        };
        saveSniperProgress(next);
        return next;
      });
    },
    []
  );

  const handleLaunchRandomWorld = () => {
    const stageNum =
      progress.completedChapterIds.length + progress.proceduralMissionsCleared + 1;
    const seed = Math.floor(Date.now() % 9000000) + stageNum * 7919;
    const generated = generateProceduralSniperWorld(seed, stageNum);
    setBriefingChapter(null);
    setActiveChapter(generated);
  };

  const hasNextStoryChapter = useMemo(() => {
    if (!activeChapter || activeChapter.isProcedural) return false;
    return activeChapter.index + 1 < SNIPER_STORY_CHAPTERS.length;
  }, [activeChapter]);

  const handleNextChapter = () => {
    if (!activeChapter) return;
    const nextIdx = activeChapter.index + 1;
    if (nextIdx < SNIPER_STORY_CHAPTERS.length) {
      setActiveChapter(SNIPER_STORY_CHAPTERS[nextIdx]);
    } else {
      handleLaunchRandomWorld();
    }
  };

  if (activeChapter) {
    const tunedChapter: SniperChapterSpec = studioConfig
      ? {
          ...activeChapter,
          enemyCount: Math.max(4, Math.min(35, Math.round(studioConfig.enemyCountBase))),
          fogDensity: studioConfig.fogDensity,
          sunIntensity: studioConfig.sunIntensity,
        }
      : activeChapter;
    return (
      <SniperRuins3dViewport
        chapter={tunedChapter}
        loadout={selectedLoadout}
        primaryWeapon={selectedPrimary}
        secondaryWeapon={selectedSecondary}
        language={language}
        hasNextChapter={hasNextStoryChapter}
        onExit={() => setActiveChapter(null)}
        onMissionWin={handleMissionWin}
        onNextChapter={handleNextChapter}
        onNewRandomWorld={handleLaunchRandomWorld}
      />
    );
  }

  const eraKeys: EraFilterId[] = ['all', 'ancient', 'ww1', 'ww2', 'modern'];

  return (
    <div className="bg-[#0E1217] text-slate-100 rounded-2xl border border-[#232A35] overflow-hidden shadow-xl">
      {/* Hero Showcase Banner */}
      <section className="relative min-h-[360px] flex items-end overflow-hidden bg-gradient-to-br from-[#1B222C] via-[#12171E] to-[#0B0E13]">
        {!bannerBroken && (
          <img
            src={SNIPER_RUINS_BANNER}
            alt={isAr ? 'أرشيف 41 عالماً لبطولات حقيقية 3D' : '41 Real Heroic Worlds Sniper 3D'}
            referrerPolicy="no-referrer"
            onError={() => setBannerBroken(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-50"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,14,19,0.28) 0%, rgba(11,14,19,0.72) 52%, rgba(14,18,23,0.99) 100%)',
          }}
        />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
              {isAr
                ? '41 عالماً ثلاثي الأبعاد · قصص بطولات حقيقية · ترسانة أسلحة حديثة'
                : '41 REAL HEROIC 3D WORLDS · 10 BIOMES · MODERN TACTICAL ARSENAL'}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
              {isAr ? 'ملحمة الأبطال: قناص 41 عالماً' : 'Chronicles of Valor: 41 Worlds'}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {isAr
                ? 'خُض 41 معركة حقيقية موثّقة من مختلف الدول والعصور ببيئات وتضاريس ومناخات متجددة بالكامل، مستعيناً بترسانة قناصات وأسلحة حديثة مع المنظار الحراري والدرون الاستطلاعي وقصف الهاون.'
                : 'Play through 41 documented real-life heroic stands across 10 distinct 3D biomes and historical eras, equipped with selectable modern rifles, FLIR thermal optics, recon drone pings, and mortar support.'}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-slate-300 font-code tabular-nums">
              <span>
                {isAr ? 'العوالم المنجزة:' : 'Worlds Cleared:'}{' '}
                <strong className="text-white">
                  {progress.completedChapterIds.length}/{SNIPER_STORY_CHAPTERS.length}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr ? 'عمليات حرة:' : 'Dynamic Ops:'}{' '}
                <strong className="text-emerald-400">{progress.proceduralMissionsCleared}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {isAr ? 'القتلى / الرأس:' : 'Kills / Headshots:'}{' '}
                <strong className="text-amber-300">
                  {progress.totalKills} / {progress.totalHeadshots}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setBriefingChapter(nextStoryChapter)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {progress.completedChapterIds.length > 0
                  ? isAr
                    ? `متابعة العالم (${nextStoryChapter.index + 1})`
                    : `Continue World #${nextStoryChapter.index + 1}`
                  : isAr
                    ? 'ابدأ البطولة الأولى'
                    : 'Start First Heroic World'}
              </span>
            </button>
            <button
              type="button"
              onClick={handleLaunchRandomWorld}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="w-4 h-4" />
              <span>{isAr ? 'عالم ومهمة عشوائية' : 'Random World & Mission'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Modern Tactical Armory */}
      <section className="p-6 sm:p-8 border-t border-[#1E2530] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-amber-400" />
              <span>{isAr ? 'الترسانة الحديثة وعتاد القتال' : 'Modern Weapons Armory & Loadout'}</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isAr
                ? 'اختر بندقية القنص الحديثة، سلاح الاقتحام الثانوي، وفئة المقاتل قبل الإنزال في أي عالم.'
                : 'Customize your primary modern sniper, secondary assault/PDW rifle, and operator class.'}
            </p>
          </div>
          <div className="text-[11px] text-slate-400 font-code">
            {isAr
              ? '[T] حراري · [Q] درون استطلاع · [B] قصف هاون · [X] إسعاف · [G] قنابل'
              : '[T] Thermal · [Q] Recon Drone · [B] Mortar · [X] Medkit · [G] Frag'}
          </div>
        </div>

        {/* Primary Modern Snipers */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {isAr ? '1 · بندقية القنص الأساسية' : '1 · Primary Modern Sniper'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {SNIPER_PRIMARY_WEAPONS.map((w) => {
              const active = w.id === progress.selectedPrimary;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleSelectPrimary(w.id)}
                  className={`text-start p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#19212D] border-amber-500/80'
                      : 'bg-[#131820] border-[#242C38] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">
                      {isAr ? w.nameAr : w.name}
                    </span>
                    {active && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                  </div>
                  <div className="text-[11px] font-code text-amber-400 mt-0.5">{w.caliber}</div>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {isAr ? w.summaryAr : w.summary}
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-white/10 text-[11px] text-slate-400 font-code tabular-nums flex flex-wrap items-center gap-2">
                    <span>
                      {isAr ? 'ضرر' : 'DMG'} {w.damage}
                    </span>
                    <span>·</span>
                    <span>
                      {isAr ? 'خزنة' : 'MAG'} {w.magSize}
                    </span>
                    {w.penetration && w.penetration > 1 && (
                      <>
                        <span>·</span>
                        <span className="text-amber-300">
                          {isAr ? `اختراق ×${w.penetration}` : `Pierce ×${w.penetration}`}
                        </span>
                      </>
                    )}
                    {w.suppressed && (
                      <>
                        <span>·</span>
                        <span className="text-emerald-400">{isAr ? 'كاتم صوت' : 'Suppressed'}</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Modern Rifles / PDW */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {isAr ? '2 · سلاح الاقتحام الثانوي' : '2 · Secondary Assault / PDW'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {SNIPER_SECONDARY_WEAPONS.map((w) => {
              const active = w.id === progress.selectedSecondary;
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => handleSelectSecondary(w.id)}
                  className={`text-start p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#19212D] border-sky-400/80'
                      : 'bg-[#131820] border-[#242C38] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">
                      {isAr ? w.nameAr : w.name}
                    </span>
                    {active && <Check className="w-4 h-4 text-sky-400 shrink-0" />}
                  </div>
                  <div className="text-[11px] font-code text-sky-400 mt-0.5">{w.caliber}</div>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {isAr ? w.summaryAr : w.summary}
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-white/10 text-[11px] text-slate-400 font-code tabular-nums flex flex-wrap items-center gap-2">
                    <span>
                      {isAr ? 'ضرر' : 'DMG'} {w.damage}
                    </span>
                    <span>·</span>
                    <span>
                      {isAr ? 'خزنة' : 'MAG'} {w.magSize}
                    </span>
                    {w.suppressed && (
                      <>
                        <span>·</span>
                        <span className="text-emerald-400">{isAr ? 'كاتم صوت' : 'Suppressed'}</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Operator Classes */}
        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
            {isAr ? '3 · فئة المقاتل والتجهيز التكتيكي' : '3 · Operator Class'}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {SNIPER_LOADOUTS.map((l) => {
              const active = l.id === progress.selectedLoadout;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => handleSelectLoadout(l.id)}
                  className={`text-start p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#19212D] border-emerald-400/80'
                      : 'bg-[#131820] border-[#242C38] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-white">
                      {isAr ? l.nameAr : l.name}
                    </span>
                    {active && <Check className="w-4 h-4 text-emerald-400 shrink-0" />}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-400 mt-0.5">
                    {isAr ? l.roleLabelAr : l.roleLabel}
                  </div>
                  <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                    {isAr ? l.descriptionAr : l.description}
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-white/10 text-[11px] text-slate-400 font-code tabular-nums flex flex-wrap items-center gap-2">
                    <span>HP {l.maxHp}</span>
                    <span>·</span>
                    <span>
                      {isAr ? 'قنابل' : 'FRAGS'} {l.grenades}
                    </span>
                    <span>·</span>
                    <span>
                      {isAr ? 'إسعاف' : 'MEDS'} {l.medkits}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 41 Real Heroic Worlds Archive */}
      <section className="p-6 sm:p-8 border-t border-[#1E2530] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-amber-400" />
              <span>
                {isAr
                  ? `أرشيف البطولات الحقيقية (${SNIPER_STORY_CHAPTERS.length} عالماً مختلفاً)`
                  : `Real Heroic Stands Archive (${SNIPER_STORY_CHAPTERS.length} Distinct Worlds)`}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {isAr
                ? 'كل عالم مستوحى من قصة بطولة حقيقية وقعت بالفعل مع اسم البطل والدولة والتضاريس المميزة.'
                : 'Every world recreates a real historical stand with verified context, hero name, country, and unique terrain biome.'}
            </p>
          </div>

          <div className="relative w-full lg:w-72 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث باسم البطل أو الدولة أو المعركة...' : 'Search hero, country, or battle...'}
              className="w-full ps-9 pe-8 py-2 rounded-lg bg-[#141921] border border-[#2A3342] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-500/70"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                className="absolute top-1/2 -translate-y-1/2 end-2.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Era Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {eraKeys.map((key) => {
            const active = eraFilter === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setEraFilter(key)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  active
                    ? 'bg-amber-500 text-black border-amber-500'
                    : 'bg-[#141921] text-slate-300 border-[#242C38] hover:border-slate-500'
                }`}
              >
                {isAr ? ERA_LABELS[key].ar : ERA_LABELS[key].en} ({eraCounts[key]})
              </button>
            );
          })}
        </div>

        {/* Worlds Grid */}
        {filteredChapters.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-400 bg-[#12171F] rounded-xl border border-[#242C38]">
            {isAr
              ? 'لا توجد معركة تطابق بحثك الحالي. جرّب مسح البحث أو اختيار عصر آخر.'
              : 'No worlds match your search filter. Clear the query or switch eras.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredChapters.map((ch) => {
              const done = progress.completedChapterIds.includes(ch.id);
              const best = progress.bestTimeByChapter[ch.id];
              return (
                <div
                  key={ch.id}
                  className="bg-[#131820] border border-[#242C38] hover:border-slate-500 rounded-xl p-4 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                      <span className="text-amber-400 font-code tabular-nums">
                        {isAr ? ch.chapterBadgeAr : ch.chapterBadge} · {isAr ? ch.dateLabelAr : ch.dateLabel}
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 text-emerald-400 shrink-0">
                          <Trophy className="w-3.5 h-3.5" />
                          <span>{isAr ? 'مكتمل' : 'Cleared'}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="text-base font-bold text-white leading-snug">
                      {isAr ? ch.titleAr : ch.title}
                    </h3>

                    <div className="text-[11px] text-slate-300 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{isAr ? ch.heroNameAr : ch.heroName}</span>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {isAr ? ch.countryAr : ch.country} · {isAr ? ch.biomeLabelAr : ch.biomeLabel}
                      </span>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      {isAr ? ch.storyIntroAr : ch.storyIntro}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                    <div className="text-[11px] text-slate-400 font-code tabular-nums">
                      {best !== undefined
                        ? `${isAr ? 'أفضل وقت:' : 'Best:'} ${Math.floor(best / 60)}:${String(best % 60).padStart(2, '0')}`
                        : `${ch.enemyCount} ${isAr ? 'أعداء' : 'Hostiles'}`}
                    </div>
                    <button
                      type="button"
                      onClick={() => setBriefingChapter(ch)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>{isAr ? 'استعراض وإنزال' : 'Brief & Deploy'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Historical Briefing Modal */}
      {briefingChapter && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#12171F] border border-[#2A3342] rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4 shadow-2xl">
            <div className="text-xs font-bold uppercase tracking-wider text-amber-400 font-code">
              {isAr ? briefingChapter.chapterBadgeAr : briefingChapter.chapterBadge} ·{' '}
              {isAr ? briefingChapter.countryAr : briefingChapter.country} ·{' '}
              {isAr ? briefingChapter.dateLabelAr : briefingChapter.dateLabel}
            </div>

            <div className="space-y-1">
              <h3 className="text-2xl font-extrabold text-white">
                {isAr ? briefingChapter.titleAr : briefingChapter.title}
              </h3>
              <div className="text-xs text-slate-300 flex flex-wrap items-center gap-2">
                <span className="text-emerald-400 font-semibold">
                  {isAr ? briefingChapter.heroNameAr : briefingChapter.heroName}
                </span>
                <span aria-hidden="true">·</span>
                <span>{isAr ? briefingChapter.locationAr : briefingChapter.location}</span>
                <span aria-hidden="true">·</span>
                <span>{isAr ? briefingChapter.biomeLabelAr : briefingChapter.biomeLabel}</span>
              </div>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed">
              {isAr ? briefingChapter.storyIntroAr : briefingChapter.storyIntro}
            </p>

            <div className="p-3.5 rounded-xl bg-[#18202B] border border-amber-500/25 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wide text-amber-400 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isAr ? 'حقيقة تاريخية موثّقة' : 'Verified Historical Fact'}</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                {isAr ? briefingChapter.realFactAr : briefingChapter.realFact}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-black/35 border border-white/10 space-y-1">
              <div className="text-[11px] font-bold uppercase tracking-wide text-emerald-400">
                {isAr ? 'هدف المهمة الرئيسي' : 'PRIMARY OBJECTIVE'}
              </div>
              <div className="text-xs sm:text-sm font-semibold text-white">
                {isAr ? briefingChapter.objectiveSummaryAr : briefingChapter.objectiveSummary}
              </div>
            </div>

            <div className="text-[11px] text-slate-400 font-code">
              {isAr ? 'التسليح الجاهز:' : 'Equipped:'}{' '}
              <span className="text-slate-200">
                {isAr ? selectedPrimary.nameAr : selectedPrimary.name}
              </span>{' '}
              ·{' '}
              <span className="text-slate-200">
                {isAr ? selectedSecondary.nameAr : selectedSecondary.name}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setBriefingChapter(null)}
                className="px-4 py-2 rounded-lg border border-white/15 text-xs font-semibold text-slate-300 hover:text-white cursor-pointer"
              >
                {isAr ? 'إغلاق' : 'Close'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = briefingChapter;
                  setBriefingChapter(null);
                  setActiveChapter(target);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <Crosshair className="w-4 h-4" />
                <span>{isAr ? 'بدء الإنزال 3D' : 'Launch 3D Mission'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
