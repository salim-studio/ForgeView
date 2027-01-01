import React, { useMemo, useState } from 'react';
import type { GameProductionConfig } from '../types/productionStudio';
import {
  Calendar,
  CheckCircle2,
  Crosshair,
  Flame,
  Globe,
  MapPin,
  Play,
  Search,
  Shield,
  Shuffle,
  Swords,
  Target,
  Zap,
} from 'lucide-react';
import { Language } from '../types/forge';
import {
  TankClassId,
  TankStoryChapter,
  TankWarProgress,
  WorldRegionId,
} from '../types/tankWar3d';
import {
  generateDynamicWarzoneChapter,
  loadTankWarProgress,
  saveTankWarProgress,
  TANK_CLASSES,
  TANK_STORY_CHAPTERS,
  TANK_WAR_BANNER,
} from '../data/tankWarCampaign';
import { TankWar3dViewport } from './TankWar3dViewport';
import { TankHangarPreview3d } from './TankHangarPreview3d';

interface TankWar3dViewProps {
  language: Language;
  studioConfig?: GameProductionConfig;
}

type RegionFilter = 'all' | WorldRegionId;

export const TankWar3dView: React.FC<TankWar3dViewProps> = ({ language, studioConfig }) => {
  const isAr = language === 'ar';
  const [progress, setProgress] = useState<TankWarProgress>(() => loadTankWarProgress());
  const [briefingChapterId, setBriefingChapterId] = useState<string | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(null);
  const [customBattle, setCustomBattle] = useState<TankStoryChapter | null>(null);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [bannerError, setBannerError] = useState(false);

  const selectedTank = useMemo(() => {
    const base = TANK_CLASSES.find((t) => t.id === progress.selectedTankClass) ?? TANK_CLASSES[0];
    if (!studioConfig) return base;
    return {
      ...base,
      maxHp: Math.max(80, Math.round(studioConfig.playerMaxHp)),
      moveSpeed: +(base.moveSpeed * studioConfig.playerSpeedMult).toFixed(2),
      cannonDamage: Math.max(20, Math.round(base.cannonDamage * studioConfig.damageMult)),
      heavyDamage: Math.max(30, Math.round(base.heavyDamage * studioConfig.damageMult)),
    };
  }, [progress.selectedTankClass, studioConfig]);

  const activeChapter = useMemo(
    () => customBattle ?? (TANK_STORY_CHAPTERS.find((c) => c.id === activeChapterId) ?? null),
    [customBattle, activeChapterId]
  );

  const briefingChapter = useMemo(
    () => TANK_STORY_CHAPTERS.find((c) => c.id === briefingChapterId) ?? null,
    [briefingChapterId]
  );

  const nextRecommended = useMemo(
    () =>
      TANK_STORY_CHAPTERS.find((c) => !progress.completedChapterIds.includes(c.id)) ??
      TANK_STORY_CHAPTERS[0],
    [progress.completedChapterIds]
  );

  const regionCounts = useMemo(() => {
    const counts = { all: TANK_STORY_CHAPTERS.length, arab_mena: 0, europe: 0, asia_africa: 0 };
    for (const c of TANK_STORY_CHAPTERS) {
      counts[c.region] += 1;
    }
    return counts;
  }, []);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TANK_STORY_CHAPTERS.filter((c) => {
      if (regionFilter !== 'all' && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.country.toLowerCase().includes(q) ||
        c.countryAr.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.titleAr.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.locationAr.toLowerCase().includes(q) ||
        c.historicalDate.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, searchQuery]);

  const handleSelectTank = (id: TankClassId) => {
    const next: TankWarProgress = { ...progress, selectedTankClass: id };
    setProgress(next);
    saveTankWarProgress(next);
  };

  const handleCompleteChapter = (chapterId: string, elapsedSec: number, kills: number) => {
    setProgress((prev) => {
      const completedChapterIds = prev.completedChapterIds.includes(chapterId)
        ? prev.completedChapterIds
        : [...prev.completedChapterIds, chapterId];
      const oldBest = prev.bestTimeByChapter[chapterId];
      const bestTimeByChapter = {
        ...prev.bestTimeByChapter,
        [chapterId]: oldBest ? Math.min(oldBest, elapsedSec) : elapsedSec,
      };
      const updated: TankWarProgress = {
        ...prev,
        completedChapterIds,
        bestTimeByChapter,
        totalKills: prev.totalKills + kills,
      };
      saveTankWarProgress(updated);
      return updated;
    });
  };

  const handleLaunchRandomBattle = () => {
    setBriefingChapterId(null);
    setActiveChapterId(null);
    setCustomBattle(generateDynamicWarzoneChapter(Math.floor(Math.random() * 999999) + 1));
  };

  if (activeChapter) {
    const nextIdx = activeChapter.index;
    const nextChap = !customBattle
      ? (TANK_STORY_CHAPTERS.find((c) => c.index === nextIdx + 1) ?? null)
      : null;

    const tunedChapter: TankStoryChapter = studioConfig
      ? {
          ...activeChapter,
          fogDensity: studioConfig.fogDensity,
          sunIntensity: studioConfig.sunIntensity,
        }
      : activeChapter;

    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 space-y-3">
        <TankWar3dViewport
          key={activeChapter.id}
          chapter={tunedChapter}
          tankClass={selectedTank}
          language={language}
          totalChapters={TANK_STORY_CHAPTERS.length}
          onExit={() => {
            setCustomBattle(null);
            setActiveChapterId(null);
          }}
          onComplete={handleCompleteChapter}
          onNewRandomBattle={handleLaunchRandomBattle}
          onNextChapter={
            nextChap
              ? () => {
                  setCustomBattle(null);
                  setActiveChapterId(nextChap.id);
                }
              : null
          }
        />
      </div>
    );
  }

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Cinematic Story Hero Key Art */}
      <section className="relative rounded-2xl overflow-hidden border border-[#1E293B] bg-[#090D16] shadow-xl">
        <div className="relative h-[320px] sm:h-[380px]">
          {!bannerError ? (
            <img
              src={TANK_WAR_BANNER}
              alt={isAr ? 'حرب الدبابات 3D — 40 دولة ومعركة تاريخية' : 'Iron Bastion 3D — 40 Historical Tank Wars'}
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#78350F] via-[#1E293B] to-[#090D16]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#060911] via-[#060911]/68 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-semibold text-amber-300">
                {isAr
                  ? 'Modern Tanks 3D · 40 دولة مختلفة · 40 معركة حقيقية من التاريخ بكل تفاصيلها'
                  : 'Modern Tanks 3D · 40 Distinct Countries · 40 Authentic Historical Battles'}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                {isAr ? 'ملحمة الدرع الحديدي 3D — 40 جبهة تاريخية' : 'Operation Iron Bastion 3D — 40 World Fronts'}
              </h1>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {isAr
                  ? 'خُض 40 معركة تاريخية حقيقية في 40 دولة مختلفة (من العلمين والجولان و73 إيستنغ والكرامة إلى كورسك وأرنهم وأسل أوتار) في ساحات حرب ضخمة 20×.'
                  : 'Fight across 40 distinct nations in historically accurate armored battles—from Kursk, El Alamein, and Golan to Arnhem, 73 Easting, and Asal Uttar on massive 20× battlefields.'}
              </p>
              <div className="text-xs text-[#94A3B8] pt-1 tabular-nums">
                {isAr ? 'الدول المحررة:' : 'Nations Cleared:'} {progress.completedChapterIds.length}/{TANK_STORY_CHAPTERS.length} ·{' '}
                {isAr ? 'المركبات المدمرة:' : 'Total Armor Destroyed:'} {progress.totalKills}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleLaunchRandomBattle}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                <span>{isAr ? 'ساحة حرب عشوائية جديدة' : 'New Random Warzone'}</span>
              </button>

              <button
                type="button"
                onClick={() => setBriefingChapterId(nextRecommended.id)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B0F17] text-sm font-bold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {progress.completedChapterIds.length > 0
                    ? isAr
                      ? `تابع: ${nextRecommended.countryFlag} ${nextRecommended.countryAr}`
                      : `Continue: ${nextRecommended.countryFlag} ${nextRecommended.country}`
                    : isAr
                      ? 'بدء الحملة التاريخية (40 دولة)'
                      : 'Start 40-Nation Campaign'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* World of Tanks Style 3D Interactive Garage & Tank Class Selector */}
      <section className="bg-white rounded-xl border border-[#E2E5EA] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#111827]">
              {isAr ? 'مرآب الدبابات 3D — اختر واستعرض مركبتك' : '3D Tank Garage — Inspect & Select Vehicle'}
            </h2>
            <p className="text-xs text-[#6B7280]">
              {isAr
                ? 'حرّك الكاميرا بالماوس لتفحص التدريع التفاعلي ثلاثي الأبعاد لكل دبابة.'
                : 'Drag the 3D garage turntable to inspect reactive armor, cannon silhouette, and suspension.'}
            </p>
          </div>
          <div className="text-xs text-[#4B5563]">
            {isAr ? 'الاختيار الحالي:' : 'Active:'}{' '}
            <strong className="text-[#111827]">{isAr ? selectedTank.nameAr : selectedTank.name}</strong>
          </div>
        </div>

        <TankHangarPreview3d tankClass={selectedTank} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TANK_CLASSES.map((tc) => {
            const active = tc.id === progress.selectedTankClass;
            return (
              <button
                key={tc.id}
                type="button"
                onClick={() => handleSelectTank(tc.id)}
                className={`text-start rounded-xl border p-4 transition-colors cursor-pointer space-y-2.5 ${
                  active
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-[#F8FAFC] text-[#111827] border-[#E2E8F0] hover:border-amber-500/70'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-semibold ${active ? 'text-amber-300' : 'text-amber-700'}`}>
                    {isAr ? tc.codenameAr : tc.codename}
                  </span>
                  {active && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                </div>
                <div className="text-base font-bold">{isAr ? tc.nameAr : tc.name}</div>
                <p className={`text-xs leading-relaxed ${active ? 'text-[#CBD5E1]' : 'text-[#4B5563]'}`}>
                  {isAr ? tc.descriptionAr : tc.description}
                </p>
                <div className={`pt-2 border-t text-xs tabular-nums flex flex-wrap gap-3 ${active ? 'border-slate-700 text-[#E2E8F0]' : 'border-[#E2E8F0] text-[#475569]'}`}>
                  <span className="inline-flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5" /> {tc.maxHp}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Flame className="w-3.5 h-3.5" /> {tc.cannonDamage}/{tc.heavyDamage}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" /> {Math.round(tc.moveSpeed * 3.2)} km/h
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 40-Nation Historical Campaigns Atlas */}
      <section className="bg-white rounded-xl border border-[#E2E5EA] p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
              <Globe className="w-4 h-4 text-amber-600" />
              <span>
                {isAr
                  ? 'أطلس المعارك التاريخية (40 عالماً في 40 دولة)'
                  : 'World Historical War Atlas (40 Nations · 40 Real Battles)'}
              </span>
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              {isAr
                ? 'اختر أي دولة لاستعراض القصة التاريخية الدقيقة وتفاصيل القوات والتضاريس قبل الانتشار.'
                : 'Select any nation to inspect accurate battle dates, commanders, terrain history, and deploy.'}
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-[#6B7280] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث باسم الدولة أو المعركة أو السنة...' : 'Search country, battle, or year...'}
              className="w-full ps-9 pe-3 py-2 text-xs rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] text-[#111827] focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Region Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Nations (${regionCounts.all})`, labelAr: `كل الدول (${regionCounts.all})` },
              {
                id: 'arab_mena',
                label: `Arab World & MENA (${regionCounts.arab_mena})`,
                labelAr: `الوطن العربي والشرق الأوسط (${regionCounts.arab_mena})`,
              },
              { id: 'europe', label: `Europe (${regionCounts.europe})`, labelAr: `أوروبا (${regionCounts.europe})` },
              {
                id: 'asia_africa',
                label: `Asia & Africa (${regionCounts.asia_africa})`,
                labelAr: `آسيا وإفريقيا (${regionCounts.asia_africa})`,
              },
            ] as const
          ).map((tab) => {
            const active = regionFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setRegionFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F8FAFC] text-[#374151] border-[#E2E8F0] hover:border-amber-500/60'
                }`}
              >
                {isAr ? tab.labelAr : tab.label}
              </button>
            );
          })}
        </div>

        {/* 40 Nations Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredChapters.map((chap) => {
            const cleared = progress.completedChapterIds.includes(chap.id);
            const bestSec = progress.bestTimeByChapter[chap.id];
            return (
              <div
                key={chap.id}
                className="bg-[#FCFCFD] rounded-xl border border-[#E2E5EA] p-4 flex flex-col justify-between gap-3 hover:border-amber-500/70 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-bold text-[#111827]">
                      <span className="text-base leading-none">{chap.countryFlag}</span>
                      <span>{isAr ? chap.countryAr : chap.country}</span>
                      <span className="text-[#6B7280] font-normal tabular-nums">#{chap.index}/40</span>
                    </span>
                    {cleared ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {isAr ? 'محرّر' : 'Cleared'}
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-amber-700">
                        {isAr ? chap.historicalDateAr : chap.historicalDate}
                      </span>
                    )}
                  </div>

                  <h3 className="text-sm font-bold text-[#111827] leading-snug">
                    {isAr ? chap.titleAr : chap.title}
                  </h3>

                  <div className="text-[11px] text-[#4B5563] flex items-center gap-1">
                    <MapPin className="w-3 h-3 shrink-0 text-amber-600" />
                    <span className="truncate">{isAr ? chap.locationAr : chap.location}</span>
                  </div>

                  <p className="text-xs text-[#4B5563] leading-relaxed line-clamp-2">
                    {isAr ? chap.storyBriefAr : chap.storyBrief}
                  </p>

                  <div className="text-[11px] text-[#334155] bg-[#F1F5F9] rounded-md px-2.5 py-1.5 truncate">
                    <Swords className="w-3 h-3 inline me-1 text-slate-600" />
                    {isAr ? chap.belligerentsAr : chap.belligerents}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-[#E5E7EB] flex items-center justify-between gap-2">
                  <div className="text-xs text-[#6B7280] tabular-nums">
                    {bestSec !== undefined
                      ? isAr
                        ? `أفضل وقت: ${bestSec}ث`
                        : `Best: ${bestSec}s`
                      : isAr
                        ? `الهدف: ${chap.parTimeSec}ث`
                        : `Par: ${chap.parTimeSec}s`}
                  </div>

                  <button
                    type="button"
                    onClick={() => setBriefingChapterId(chap.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-amber-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Target className="w-3.5 h-3.5" />
                    <span>{isAr ? 'التفاصيل والانتشار' : 'Dossier & Deploy'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Controls Quick Reference */}
      <section className="bg-[#0F172A] text-[#E2E8F0] rounded-xl border border-[#1E293B] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div>
          <span className="font-bold text-amber-300">W / A / S / D + Shift:</span>{' '}
          <span className="text-[#94A3B8]">
            {isAr ? 'قيادة الدبابة والالتفاف + تسارع توربيني' : 'Drive hull, steer tracks + Nitro boost'}
          </span>
        </div>
        <div>
          <span className="font-bold text-sky-300">Mouse + 1 / 2 / 3 + V:</span>{' '}
          <span className="text-[#94A3B8]">
            {isAr ? 'تصويب البرج + قذائف AP/HE/APCR + رشاش محوري [V]' : 'Aim turret + AP/HE/APCR shells + Coaxial MG [V]'}
          </span>
        </div>
        <div>
          <span className="font-bold text-rose-300">Q / B / E / F:</span>{' '}
          <span className="text-[#94A3B8]">
            {isAr ? 'قذيفة ثقيلة + قصف جوي [B] + إصلاح [E] + دخان [F]' : 'Heavy salvo [Q] + CAS Strike [B] + Repair [E] + Smoke [F]'}
          </span>
        </div>
        <div>
          <span className="font-bold text-emerald-300">C / T / H:</span>{' '}
          <span className="text-[#94A3B8]">
            {isAr ? 'منظار القنص [C] + الرؤية الحرارية FLIR [T] + [H]' : 'Sniper zoom [C] + FLIR Thermal [T] + Hide HUD [H]'}
          </span>
        </div>
      </section>

      {/* Historical Battle Dossier & Briefing Modal */}
      {briefingChapter && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">
          <div className="max-w-2xl w-full bg-[#0F172A] text-white border border-amber-400/40 rounded-2xl p-6 space-y-4 shadow-2xl my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-bold text-amber-300">
                <span className="text-lg">{briefingChapter.countryFlag}</span>
                <span>{isAr ? briefingChapter.countryAr : briefingChapter.country}</span>
                <span>·</span>
                <span>
                  {isAr ? `العالم ${briefingChapter.index}/40` : `World ${briefingChapter.index}/40`}
                </span>
              </span>
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-amber-300" />
                {isAr ? briefingChapter.historicalDateAr : briefingChapter.historicalDate}
              </span>
            </div>

            <div>
              <h2 className="text-2xl font-extrabold">{isAr ? briefingChapter.titleAr : briefingChapter.title}</h2>
              <div className="text-xs text-amber-200/80 mt-0.5">
                {isAr ? briefingChapter.subtitleAr : briefingChapter.subtitle}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs bg-[#1E293B]/80 rounded-xl p-3">
              <div>
                <div className="text-slate-400">{isAr ? 'مسرح المعركة التاريخي:' : 'Historical Location:'}</div>
                <div className="font-semibold text-white mt-0.5">
                  {isAr ? briefingChapter.locationAr : briefingChapter.location}
                </div>
              </div>
              <div>
                <div className="text-slate-400">{isAr ? 'القوات المتواجهة:' : 'Opposing Forces:'}</div>
                <div className="font-semibold text-white mt-0.5">
                  {isAr ? briefingChapter.belligerentsAr : briefingChapter.belligerents}
                </div>
              </div>
            </div>

            <p className="text-sm text-[#CBD5E1] leading-relaxed">
              {isAr ? briefingChapter.storyBriefAr : briefingChapter.storyBrief}
            </p>

            {/* Accurate Historical Tactical Details */}
            <div className="bg-[#0B111E] border border-slate-700/70 rounded-xl p-3.5 space-y-2">
              <div className="text-xs font-bold text-emerald-300">
                {isAr ? 'تفاصيل تاريخية وتكتيكية موثقة:' : 'Verified Historical & Tactical Details:'}
              </div>
              <ul className="space-y-1.5 text-xs text-slate-300 list-disc ps-4">
                {(isAr ? briefingChapter.historicalFactsAr : briefingChapter.historicalFacts).map((fact, idx) => (
                  <li key={idx} className="leading-relaxed">
                    {fact}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#1E293B] rounded-xl p-3.5 text-xs space-y-1.5">
              <div className="font-bold text-amber-300 flex items-center gap-1.5">
                <Crosshair className="w-3.5 h-3.5" />
                <span>{isAr ? 'المهمة الميدانية المطلوبة:' : 'Primary Mission Objective:'}</span>
              </div>
              <div className="text-[#F1F5F9]">
                {isAr ? briefingChapter.objectiveSummaryAr : briefingChapter.objectiveSummary}
              </div>
              <div className="text-[#94A3B8] pt-0.5">
                {isAr ? 'المركبة الجاهزة:' : 'Deployed Tank:'}{' '}
                {isAr ? selectedTank.nameAr : selectedTank.name}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setBriefingChapterId(null)}
                className="px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-semibold cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = briefingChapter.id;
                  setBriefingChapterId(null);
                  setActiveChapterId(id);
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0B0F17] text-xs font-bold cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{isAr ? 'بدء المعركة ثلاثية الأبعاد' : 'Deploy to 3D Battlefield'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
