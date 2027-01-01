import { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CloudRain,
  CloudSnow,
  Crown,
  Flame,
  KeyRound,
  Lightbulb,
  Play,
  Search,
  Skull,
  Sparkles,
  Sun,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { Language } from '../../types/forge';
import {
  BIOME_PALETTES,
  type LegendLevelSpec,
  type LegendWeatherId,
} from '../../data/legendLevels';
import { ZELDA_STORY_CATEGORIES, type ZeldaAudienceTag, type ZeldaStoryCategory } from '../../data/zelda100Scenarios';
import { preventButtonFocus } from './legendInput';

interface LegendLevelModalProps {
  open: boolean;
  language: Language;
  gameTitle: string;
  levels: LegendLevelSpec[];
  selectedLevel: number;
  clearedLevels: Record<number, number>; // level -> best score
  onSelect: (level: number) => void;
  onClose: () => void;
}

function WeatherIcon({ weather }: { weather: LegendWeatherId }) {
  if (weather === 'rain') return <CloudRain className="w-3 h-3 text-sky-400" />;
  if (weather === 'snow') return <CloudSnow className="w-3 h-3 text-cyan-200" />;
  if (weather === 'embers') return <Flame className="w-3 h-3 text-orange-400" />;
  if (weather === 'storm') return <Zap className="w-3 h-3 text-yellow-400" />;
  if (weather === 'fireflies') return <Sparkles className="w-3 h-3 text-lime-300" />;
  if (weather === 'ash' || weather === 'sakura') return <Wind className="w-3 h-3 text-amber-300" />;
  return <Sun className="w-3 h-3 text-amber-300" />;
}

export function LegendLevelModal({
  open,
  language,
  gameTitle,
  levels,
  selectedLevel,
  clearedLevels,
  onSelect,
  onClose,
}: LegendLevelModalProps) {
  const isAr = language === 'ar';
  const [actFilter, setActFilter] = useState<number>(0); // 0 = all
  const [catFilter, setCatFilter] = useState<'all' | ZeldaStoryCategory>('all');
  const [audFilter, setAudFilter] = useState<'all' | ZeldaAudienceTag>('all');
  const [query, setQuery] = useState('');

  const totalLevels = levels.length;
  const hasStories = levels.some((l) => Boolean(l.storyCategory));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return levels.filter((l) => {
      if (actFilter !== 0 && l.act !== actFilter) return false;
      if (catFilter !== 'all' && l.storyCategory !== catFilter) return false;
      if (audFilter !== 'all' && l.storyAudience !== audFilter) return false;
      if (q) {
        const hay = `${l.titleEn} ${l.titleAr} ${l.scenarioEn} ${l.scenarioAr} ${l.sagaActEn ?? ''} ${l.sagaActAr ?? ''} ${l.riddleHintEn ?? ''} ${l.riddleHintAr ?? ''} ${l.prevBridgeEn ?? ''} ${l.prevBridgeAr ?? ''} ${l.storyOriginEn ?? ''} ${l.storyOriginAr ?? ''} ${l.storyMoralEn ?? ''} ${l.storyMoralAr ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [levels, actFilter, catFilter, audFilter, query]);

  if (!open) return null;

  const clearedCount = Object.keys(clearedLevels).length;
  const milestoneEvery = totalLevels === 100 ? 25 : 10;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-6xl max-h-[92vh] bg-[#0b1120] border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="px-5 py-4 bg-[#020617] border-b border-white/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-400">
                {isAr
                  ? `ملحمة متصلة من ${totalLevels} فصلاً حتى النهاية السعيدة الكبرى · مكتمل ${clearedCount}/${totalLevels}`
                  : `CONTINUOUS ${totalLevels}-CHAPTER SAGA TO THE GRAND HAPPY ENDING · ${clearedCount}/${totalLevels} CLEARED`}
              </div>
              <h3 className="text-lg sm:text-xl font-black">{gameTitle}</h3>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!hasStories &&
                [
                  { id: 0, en: `All ${totalLevels}`, ar: `الكل ${totalLevels}` },
                  { id: 1, en: 'Act I (1–10)', ar: 'فصل 1' },
                  { id: 2, en: 'Act II (11–20)', ar: 'فصل 2' },
                  { id: 3, en: 'Act III (21–30)', ar: 'فصل 3' },
                  { id: 4, en: 'Act IV (31–40)', ar: 'فصل 4' },
                  { id: 5, en: 'Act V (41–50)', ar: 'فصل 5' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActFilter(tab.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      actFilter === tab.id
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                  >
                    {isAr ? tab.ar : tab.en}
                  </button>
                ))}
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer ms-1"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Story Genre + Audience + Search Bar for Zelda 100 World Scenarios */}
          {hasStories && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setCatFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    catFilter === 'all' ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                  }`}
                >
                  {isAr ? `جميع القصص (${totalLevels})` : `All Stories (${totalLevels})`}
                </button>
                {ZELDA_STORY_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCatFilter(cat.id)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      catFilter === cat.id ? 'text-slate-950' : 'bg-white/10 text-slate-200 hover:bg-white/20'
                    }`}
                    style={catFilter === cat.id ? { backgroundColor: cat.accent } : undefined}
                  >
                    {isAr ? cat.labelAr : cat.labelEn}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', en: 'All Ages', ar: 'كل الأعمار' },
                    { id: 'kids', en: 'Kids', ar: 'للأطفال' },
                    { id: 'family', en: 'Family', ar: 'للعائلة' },
                    { id: 'adult', en: 'Adults', ar: 'للكبار' },
                  ] as const
                ).map((aud) => (
                  <button
                    key={aud.id}
                    type="button"
                    onClick={() => setAudFilter(aud.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                      audFilter === aud.id ? 'bg-sky-400 text-slate-950' : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    }`}
                  >
                    {isAr ? aud.ar : aud.en}
                  </button>
                ))}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={isAr ? 'ابحث عن قصة أو عبرة...' : 'Search story or moral...'}
                    className="ps-8 pe-3 py-1 rounded-lg bg-white/10 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-400 w-44 sm:w-52"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Grid of Levels / Stories */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((lvl) => {
            const pal = BIOME_PALETTES[lvl.biome];
            const active = lvl.level === selectedLevel;
            const best = clearedLevels[lvl.level];
            const isFinale = Boolean(lvl.isGrandFinale);
            const isBossMilestone = lvl.level % milestoneEvery === 0;
            const catMeta = ZELDA_STORY_CATEGORIES.find((c) => c.id === lvl.storyCategory);
            const audLabel =
              lvl.storyAudience === 'kids'
                ? isAr ? 'أطفال' : 'Kids'
                : lvl.storyAudience === 'adult'
                  ? isAr ? 'كبار' : 'Adults'
                  : isAr ? 'للجميع' : 'Family';

            return (
              <button
                key={lvl.id}
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => {
                  onSelect(lvl.level);
                  onClose();
                }}
                className={`group relative text-start rounded-xl border p-3.5 transition-all cursor-pointer overflow-hidden flex flex-col justify-between ${
                  isFinale
                    ? 'border-amber-400 bg-gradient-to-br from-amber-950/60 via-slate-900 to-slate-900 shadow-lg'
                    : active
                      ? 'border-amber-400 bg-slate-900 shadow-lg'
                      : isBossMilestone
                        ? 'border-rose-500/60 bg-slate-900/90 hover:border-rose-400'
                        : 'border-white/10 bg-slate-900/75 hover:border-white/35'
                }`}
              >
                <div>
                  {/* Top Biome Color Strip */}
                  <div
                    className="absolute inset-x-0 top-0 h-1.5"
                    style={{
                      background: isFinale
                        ? 'linear-gradient(90deg, #f59e0b, #fde68a, #34d399)'
                        : `linear-gradient(90deg, ${pal.skyTop}, ${pal.skyMid}, ${catMeta?.accent ?? pal.accentHex})`,
                    }}
                  />
                  <div className="pt-1 flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="shrink-0 w-8 h-8 rounded-lg font-black text-xs flex items-center justify-center text-slate-950"
                        style={{
                          backgroundColor: isFinale
                            ? '#fbbf24'
                            : isBossMilestone
                              ? '#fb7185'
                              : catMeta?.accent ?? pal.accentHex,
                        }}
                      >
                        {isFinale ? <Crown className="w-4 h-4 text-slate-950" /> : lvl.level}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold text-amber-300 truncate">
                            {isAr
                              ? `${isFinale ? 'النهاية السعيدة الكبرى' : `الفصل ${lvl.level}`} · ${lvl.sagaActAr ?? ''}`
                              : `${isFinale ? 'Grand Happy Ending' : `Ch. ${lvl.level}`} · ${lvl.sagaActEn ?? ''}`}
                          </span>
                        </div>
                        <div className="text-xs font-black truncate text-white">
                          {isAr ? lvl.titleAr : lvl.titleEn}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                          <WeatherIcon weather={lvl.weather} />
                          <span>{isAr ? (lvl.storyOriginAr ?? pal.nameAr) : (lvl.storyOriginEn ?? pal.nameEn)}</span>
                          {lvl.storyAudience && (
                            <span className="px-1.5 py-0.2 rounded bg-white/10 text-emerald-300 font-bold">
                              {audLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    {best !== undefined ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <Play className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-300 shrink-0" />
                    )}
                  </div>

                  {/* Unique Scenario Plot */}
                  <p className="mt-2 text-[11px] leading-snug text-slate-300 line-clamp-2">
                    {isAr ? lvl.scenarioAr : lvl.scenarioEn}
                  </p>

                  {/* Story Riddle Clue Preview */}
                  {(lvl.riddleHintAr || lvl.riddleHintEn) && (
                    <div className="mt-2 px-2 py-1 rounded-lg bg-amber-950/40 border border-amber-500/25 flex items-start gap-1.5 text-[10px] leading-snug text-amber-200">
                      <Lightbulb className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-1">
                        {isAr ? lvl.riddleHintAr : lvl.riddleHintEn}
                      </span>
                    </div>
                  )}

                  {/* Meaningful Moral Lesson */}
                  {(lvl.storyMoralAr || lvl.storyMoralEn) && (
                    <div className="mt-1.5 px-2 py-1.5 rounded-lg bg-emerald-950/55 border border-emerald-500/25 flex items-start gap-1.5 text-[10px] leading-snug text-emerald-200">
                      <BookOpen className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">
                        {isAr ? lvl.storyMoralAr : lvl.storyMoralEn}
                      </span>
                    </div>
                  )}
                </div>

                {/* Metrics Footer */}
                <div className="mt-2.5 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <KeyRound className="w-3 h-3" />
                    {isAr ? lvl.puzzleGoal.labelAr : lvl.puzzleGoal.labelEn}
                  </span>
                  <div className="flex items-center gap-2 text-slate-300">
                    <span className="inline-flex items-center gap-0.5 text-rose-300">
                      <Swords className="w-3 h-3" /> {lvl.monsterCount}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-orange-300">
                      <Flame className="w-3 h-3" /> {lvl.trapCount}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-amber-300">
                      {Array.from({ length: lvl.difficulty }).map((_, k) => (
                        <Skull key={k} className="w-2.5 h-2.5" />
                      ))}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
