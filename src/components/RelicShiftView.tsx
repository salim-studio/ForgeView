import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Gem,
  Palette,
  Play,
  Sparkles,
} from 'lucide-react';
import { Language } from '../types/forge';
import { ArtMotionStyleId, RelicShiftProgress } from '../types/relicShift';
import {
  ART_STYLE_OPTIONS,
  loadRelicProgress,
  RELIC_SHIFT_BANNER,
  RELIC_SHIFT_WORLDS,
  saveRelicProgress,
} from '../data/relicShiftWorlds';
import { RelicShiftCanvas } from './RelicShiftCanvas';

interface RelicShiftViewProps {
  language: Language;
}

export const RelicShiftView: React.FC<RelicShiftViewProps> = ({ language }) => {
  const isAr = language === 'ar';
  const [progress, setProgress] = useState<RelicShiftProgress>(() => loadRelicProgress());
  const [activeWorldId, setActiveWorldId] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState(false);

  const activeWorld = useMemo(
    () => RELIC_SHIFT_WORLDS.find((w) => w.id === activeWorldId) ?? null,
    [activeWorldId]
  );

  const nextRecommendedWorld = useMemo(() => {
    const firstOpen = RELIC_SHIFT_WORLDS.find((w) => !progress.completedWorldIds.includes(w.id));
    return firstOpen ?? RELIC_SHIFT_WORLDS[0];
  }, [progress.completedWorldIds]);

  const handleStyleChange = (style: ArtMotionStyleId) => {
    const next: RelicShiftProgress = { ...progress, preferredArtStyle: style };
    setProgress(next);
    saveRelicProgress(next);
  };

  const handleCompleteWorld = (worldId: string, moves: number, gotScarab: boolean) => {
    setProgress((prev) => {
      const completedWorldIds = prev.completedWorldIds.includes(worldId)
        ? prev.completedWorldIds
        : [...prev.completedWorldIds, worldId];
      const scarabWorldIds =
        gotScarab && !prev.scarabWorldIds.includes(worldId)
          ? [...prev.scarabWorldIds, worldId]
          : prev.scarabWorldIds;
      const oldBest = prev.bestMovesByWorld[worldId];
      const bestMovesByWorld = {
        ...prev.bestMovesByWorld,
        [worldId]: oldBest ? Math.min(oldBest, moves) : moves,
      };
      const updated: RelicShiftProgress = {
        ...prev,
        completedWorldIds,
        scarabWorldIds,
        bestMovesByWorld,
        currentWorldId: worldId,
      };
      saveRelicProgress(updated);
      return updated;
    });
  };

  if (activeWorld) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4">
        <RelicShiftCanvas
          world={activeWorld}
          language={language}
          artStyle={progress.preferredArtStyle}
          onChangeArtStyle={handleStyleChange}
          onBack={() => setActiveWorldId(null)}
          onSelectWorld={(id) => setActiveWorldId(id)}
          onCompleteWorld={handleCompleteWorld}
        />
      </div>
    );
  }

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="max-w-[1380px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Painterly Hero Key Art Card */}
      <section className="relative rounded-2xl overflow-hidden border border-[#1E293B] bg-[#0B1020] shadow-xl">
        <div className="relative h-[300px] sm:h-[360px]">
          {!bannerError ? (
            <img
              src={RELIC_SHIFT_BANNER}
              alt={isAr ? 'أطلال الأبعاد 2.5D' : 'Relic Shift 2.5D'}
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1E3A8A] via-[#0F172A] to-[#B45309]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/65 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <div className="text-xs font-semibold tracking-wide text-amber-300">
                {isAr
                  ? 'مغامرة ألغاز أثرية 2.5D · رسم متحرك مستمر'
                  : '2.5D Tomb-Raider Logic Adventure · Continuous Painterly Motion'}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                {isAr ? 'أطلال الأبعاد 2.5D — Relic Shift' : 'Relic Shift 2.5D — Twin Realms'}
              </h1>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">
                {isAr
                  ? 'بدّل بين عصر الشمس وعصر النجوم [Q]، وجّه مرايا الليزر [E]، ادفع الكتل الحجرية فوق الهاويات، وتأرجح بالخطاف [Space] عبر 6 معابد مترابطة.'
                  : 'Shift between the Sun Era and Astral Night [Q], angle rotating sun-mirrors [E], bridge chasms with monoliths, and grapple across ruins [Space] in 6 handcrafted puzzle chambers.'}
              </p>
              <div className="text-xs text-[#94A3B8] pt-1 tabular-nums">
                {isAr ? 'المعابد المكتملة:' : 'Chambers Cleared:'} {progress.completedWorldIds.length}/6 ·{' '}
                {isAr ? 'الجعارين الذهبية:' : 'Golden Scarabs:'} {progress.scarabWorldIds.length}/6
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveWorldId(nextRecommendedWorld.id)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0B0F17] text-sm font-bold shadow-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {progress.completedWorldIds.length > 0
                  ? isAr
                    ? `تابع: ${nextRecommendedWorld.nameAr}`
                    : `Continue: ${nextRecommendedWorld.name}`
                  : isAr
                    ? 'ابدأ الاستكشاف الآن'
                    : 'Begin Expedition'}
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Painterly Brush Style Selector Bar */}
      <section className="bg-white rounded-xl border border-[#E2E5EA] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Palette className="w-5 h-5 text-amber-600 shrink-0" />
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              {isAr ? 'مدرسة الرسم الحركي (Art-Motion)' : 'Art-Motion Brush Aesthetic'}
            </h2>
            <p className="text-xs text-[#6B7280]">
              {isAr
                ? 'اختر أسلوب اللوحة المفضل لكل المعابد أو دع كل عالم يحتفظ بهويته الفنية الخاصة.'
                : 'Keep each chamber’s signature painting style or render every ruin in your chosen master brush style.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ART_STYLE_OPTIONS.map((opt) => {
            const active = progress.preferredArtStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleStyleChange(opt.id)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-[#F8FAFC] text-[#334155] border-[#E2E8F0] hover:bg-[#F1F5F9]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: opt.swatch }}
                />
                <span>{isAr ? opt.labelAr : opt.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 6 Handcrafted World Chambers Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {RELIC_SHIFT_WORLDS.map((w) => {
          const cleared = progress.completedWorldIds.includes(w.id);
          const gotScarab = progress.scarabWorldIds.includes(w.id);
          const bestMoves = progress.bestMovesByWorld[w.id];
          const nativeStyle = ART_STYLE_OPTIONS.find((s) => s.id === w.artStyle);

          return (
            <div
              key={w.id}
              className="bg-white rounded-xl border border-[#E2E5EA] p-5 flex flex-col justify-between gap-4 hover:border-amber-500/60 transition-colors"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs text-[#6B7280]">
                  <span className="font-semibold text-[#111827]">
                    {isAr ? `المعبد ${w.index}` : `Chamber ${w.index}`} ·{' '}
                    {isAr ? nativeStyle?.labelAr : nativeStyle?.label}
                  </span>
                  {cleared && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isAr ? 'مكتمل' : 'Cleared'}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-[#111827]">
                  {isAr ? w.nameAr : w.name}
                </h3>

                <p className="text-xs text-[#4B5563] leading-relaxed">
                  {isAr ? w.subtitleAr : w.subtitle}
                </p>
              </div>

              <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                <div className="text-xs text-[#6B7280] flex items-center gap-2 tabular-nums">
                  <span className="inline-flex items-center gap-1">
                    <Gem className={`w-3.5 h-3.5 ${gotScarab ? 'text-amber-500' : 'text-[#CBD5E1]'}`} />
                    {gotScarab ? (isAr ? 'جعران ✓' : 'Scarab ✓') : isAr ? 'جعران' : 'Scarab'}
                  </span>
                  <span>·</span>
                  <span>
                    {bestMoves !== undefined
                      ? isAr
                        ? `أفضل: ${bestMoves}`
                        : `Best: ${bestMoves}`
                      : `Par ${w.parMoves}`}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveWorldId(w.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111827] hover:bg-amber-600 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>{cleared ? (isAr ? 'إعادة' : 'Replay') : isAr ? 'دخول المعبد' : 'Enter Ruin'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Mechanics Guide Footer */}
      <section className="bg-[#0F172A] text-[#E2E8F0] rounded-xl border border-[#1E293B] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
        <div className="space-y-1">
          <div className="font-bold text-amber-300 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? '[Q] تبديل البُعد الزمني' : '[Q] Twin-Era Phase Shift'}</span>
          </div>
          <p className="text-[#94A3B8] leading-relaxed">
            {isAr
              ? 'جدران الشمس تختفي في عصر النجوم، وجسور النجوم تتجسد ليلاً لتعبر ما كان مستحيلاً.'
              : 'Sun walls vanish in Astral Night while phase bridges solidify—open new paths & beam routes.'}
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-bold text-sky-300">
            {isAr ? '[E] المرايا والرافعات' : '[E] Solar Mirrors & Levers'}
          </div>
          <p className="text-[#94A3B8] leading-relaxed">
            {isAr
              ? 'أدر المرايا بزاوية 45° أو ادفع المرايا المحمولة لعكس شعاع الشمس عبر البوابات.'
              : 'Rotate fixed pedestals or push mirror sleds so beams ricochet onto matching crystal receptors.'}
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-bold text-emerald-300">
            {isAr ? 'الكتل وردم الهاويات' : 'Monolith Push, Pull & Bridge'}
          </div>
          <p className="text-[#94A3B8] leading-relaxed">
            {isAr
              ? 'ادفع الكتل الحجرية إلى الهاويات لإنشاء جسر دائم أو ضعها فوق بلاطات الضغط.'
              : 'Push stone blocks into deep pits to form permanent bridges, or hold Shift to pull them out of corners.'}
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-bold text-orange-300">
            {isAr ? '[Space] خطاف التسلق' : '[Space] Tomb Grapple Anchor'}
          </div>
          <p className="text-[#94A3B8] leading-relaxed">
            {isAr
              ? 'وجّه وجهك نحو عمود الخطاف الذهبي واضغط Space للتأرجح فوق الأنهار والهاويات.'
              : 'Face any golden anchor pillar across water or pits and press Space (or click it) to swing across.'}
          </p>
        </div>
      </section>
    </div>
  );
};
