import { FormEvent, useMemo, useState } from 'react';
import {
  Globe,
  Loader2,
  MapPin,
  Play,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Swords,
  Wand2,
} from 'lucide-react';
import { CUPHEAD_HERO_ROSTER } from '../data/cupheadCatalog';
import {
  CUPHEAD_EVENT_TIMEFRAMES,
  CUPHEAD_FEATURED_EVENTS,
} from '../data/cupheadEvents';
import {
  buildSfBundleFromCupheadEvent,
  buildSfBundleFromTopicPrompt,
  SfTopicMatchBundle,
} from '../data/sfTopicAdapter';
import {
  getCountryByCode,
  getCountryFlag,
  getRegionMeta,
  WORLD_COUNTRIES,
  WORLD_REGIONS,
  WorldRegionId,
} from '../data/worldRegions';
import {
  CupheadEventSpec,
  CupheadEventTimeframe,
  CupheadHeroStyle,
} from '../types/cuphead';
import { Language } from '../types/forge';
import { CupheadHeroAvatar } from './CupheadHeroSprites';
import { FighterAvatar } from './FighterAvatar';

interface SfTopicCharacterStudioProps {
  language: Language;
  onActivateBundle: (bundle: SfTopicMatchBundle, fightNow: boolean) => void;
}

const SAMPLE_TOPICS_AR = [
  'رونالدو وكأس العالم',
  'رقاقات الذكاء الاصطناعي أمريكا والصين',
  'حفلة الشاب خالد العالمية',
  'باتمان مطاردة الليل في المدينة',
  'تيسلا ومختبر الكهرباء',
  'رحلة الفضاء والمريخ',
  'مستر بين وشارع الموز',
];

const SAMPLE_TOPICS_EN = [
  'Ronaldo World Cup Goal Surge',
  'USA China AI Chip Showdown',
  'Cheb Khaled World Concert',
  'Batman Gotham Night Chase',
  'Tesla Electric Science Lab',
  'Mars Space Mission',
  'Mr. Bean Banana Street',
];

export function SfTopicCharacterStudio({
  language,
  onActivateBundle,
}: SfTopicCharacterStudioProps) {
  const isAr = language === 'ar';

  // Custom Topic + Character Builder
  const [topicText, setTopicText] = useState<string>('');
  const [selectedHeroStyle, setSelectedHeroStyle] = useState<CupheadHeroStyle | 'auto'>('auto');
  const [heroFilter, setHeroFilter] = useState<string>('all');

  // Live Web Search (Cuphead-style /api/events/search)
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [timeframe, setTimeframe] = useState<CupheadEventTimeframe>('week');
  const [regionId, setRegionId] = useState<WorldRegionId>('all');
  const [countryCode, setCountryCode] = useState<string>('');
  const [searching, setSearching] = useState<boolean>(false);
  const [detectingLoc, setDetectingLoc] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string>('');
  const [searchResults, setSearchResults] = useState<CupheadEventSpec[]>([]);
  const [searchMetaLabel, setSearchMetaLabel] = useState<string>('');
  const [rotationMap, setRotationMap] = useState<Record<string, number>>({});
  const [seenUrlsMap, setSeenUrlsMap] = useState<Record<string, string[]>>({});

  const liveBundle = useMemo(
    () =>
      buildSfBundleFromTopicPrompt(
        topicText,
        selectedHeroStyle === 'auto' ? undefined : selectedHeroStyle
      ),
    [topicText, selectedHeroStyle]
  );

  const filteredHeroes = useMemo(() => {
    if (heroFilter === 'all') return CUPHEAD_HERO_ROSTER;
    return CUPHEAD_HERO_ROSTER.filter((h) => h.category === heroFilter);
  }, [heroFilter]);

  const countriesInRegion = useMemo(() => {
    if (regionId === 'all') return WORLD_COUNTRIES;
    return WORLD_COUNTRIES.filter((c) => c.region === regionId);
  }, [regionId]);

  const runLiveWebSearch = async (opts?: {
    queryOverride?: string;
    timeframeOverride?: CupheadEventTimeframe;
    regionOverride?: WorldRegionId;
    countryOverride?: string;
  }) => {
    const q = (opts?.queryOverride ?? searchQuery).trim();
    const targetTf = opts?.timeframeOverride ?? timeframe;
    const targetRegion = opts?.regionOverride ?? regionId;
    const targetCountry = opts?.countryOverride ?? countryCode;
    const countryMeta = getCountryByCode(targetCountry);
    const regionMeta = getRegionMeta(targetRegion);
    const key = `${targetTf}|${targetRegion}|${targetCountry}|${q.toLowerCase()}`;
    const nextRotation = (rotationMap[key] ?? -1) + 1;
    const prevSeenUrls = seenUrlsMap[key] ?? [];

    setSearching(true);
    setSearchError('');
    try {
      const resp = await fetch('/api/events/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q,
          timeframe: targetTf,
          language,
          rotation: nextRotation,
          excludeUrls: prevSeenUrls,
          countryCode: targetCountry,
          countryName: countryMeta?.name ?? '',
          countryNameAr: countryMeta?.nameAr ?? '',
          regionId: targetRegion,
          regionQueryEn: regionMeta.queryEn,
          regionQueryAr: regionMeta.queryAr,
        }),
      });
      const data = (await resp.json()) as {
        events?: CupheadEventSpec[];
        windowLabel?: string;
        windowLabelAr?: string;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || `HTTP ${resp.status}`);
      }
      const found = Array.isArray(data.events) ? data.events : [];
      setSearchResults(found);
      setRotationMap((prev) => ({ ...prev, [key]: nextRotation }));
      const newUrls = found
        .map((ev) => ev.sources?.[0]?.url)
        .filter((u): u is string => Boolean(u));
      if (newUrls.length > 0) {
        setSeenUrlsMap((prev) => ({
          ...prev,
          [key]: Array.from(new Set([...prevSeenUrls, ...newUrls])).slice(-180),
        }));
      }
      const locLabel = countryMeta
        ? `${getCountryFlag(countryMeta.code)} ${isAr ? countryMeta.nameAr : countryMeta.name}`
        : isAr
          ? regionMeta.labelAr
          : regionMeta.label;
      const winLabel = isAr ? data.windowLabelAr || '' : data.windowLabel || '';
      setSearchMetaLabel([locLabel, winLabel].filter(Boolean).join(' · '));
      if (found.length === 0) {
        setSearchError(
          isAr
            ? 'لم يتم العثور على نتائج مطابقة. جرّب كلمة بحث أخرى أو غيّر النطاق الزمني.'
            : 'No matching web results found. Try a different query or timeframe.'
        );
      }
    } catch (err) {
      setSearchError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر البحث حالياً.'
            : 'Search failed. Please try again.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLiveWebSearch();
  };

  const handleDetectLocation = async () => {
    setDetectingLoc(true);
    try {
      const resp = await fetch('/api/events/detect-region');
      const data = (await resp.json()) as { countryCode?: string };
      const code = (data.countryCode || '').toUpperCase();
      const matched = getCountryByCode(code);
      if (matched) {
        setRegionId(matched.region);
        setCountryCode(matched.code);
        void runLiveWebSearch({ regionOverride: matched.region, countryOverride: matched.code });
      }
    } catch {
      setSearchError(
        isAr ? 'تعذر تحديد الموقع تلقائياً.' : 'Unable to auto-detect location.'
      );
    } finally {
      setDetectingLoc(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Custom Topic + Cuphead Character Builder with Live 4-Element Adaptation Preview */}
      <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#1E2536]">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-white">
              {isAr
                ? 'بحث وإضافة شخصيات مثل كاب هيد مع تكيف المشهد والسلاح والعدو'
                : 'Cuphead-Style Topic Search & Character Builder'}
            </h2>
            <p className="text-xs text-[#94A3B8]">
              {isAr
                ? 'اكتب أي موضوع أو ابحث مباشرة من الويب؛ عند إضافة الشخصية يتغير المشهد والسلاح والعدو تلقائياً على حسب الموضوع.'
                : 'Type any topic or search live events; adding a character automatically adapts the arena scene, weapon, and enemy to match the theme.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onActivateBundle(liveBundle, false)}
              className="px-4 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              {isAr ? 'إضافة للقائمة' : 'Add to Roster'}
            </button>
            <button
              type="button"
              onClick={() => onActivateBundle(liveBundle, true)}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{isAr ? 'إضافة والقتال فوراً' : 'Add & Fight Now'}</span>
            </button>
          </div>
        </div>

        {/* Topic Input + Quick Suggestions */}
        <div className="space-y-2.5">
          <label className="block space-y-1.5">
            <span className="text-xs font-semibold text-[#CBD5E1]">
              {isAr ? 'موضوع الشخصية والقتال (يحدد المشهد والسلاح والعدو تلقائياً)' : 'Character & Battle Topic (auto-adapts scene, weapon & enemy)'}
            </span>
            <input
              type="text"
              value={topicText}
              onChange={(e) => setTopicText(e.target.value)}
              placeholder={
                isAr
                  ? 'مثال: رونالدو كأس العالم، رقاقات الذكاء الاصطناعي الصين، حفلة الشاب خالد، باتمان...'
                  : 'Example: Ronaldo World Cup, China AI chips, Batman night chase, Mars space...'
              }
              className="w-full px-4 py-2.5 rounded-lg border border-[#252E44] bg-[#090D16] text-sm text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
            />
          </label>
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
            <span>{isAr ? 'أمثلة سريعة:' : 'Try:'}</span>
            {(isAr ? SAMPLE_TOPICS_AR : SAMPLE_TOPICS_EN).map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => {
                  setTopicText(sample);
                  setSelectedHeroStyle('auto');
                }}
                className="px-2.5 py-1 rounded-md bg-[#090D16] hover:bg-[#1E293B] border border-[#1E2536] text-[#CBD5E1] cursor-pointer whitespace-nowrap"
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        {/* Live 4-Element Adaptation Preview Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div className="rounded-lg bg-[#090D16] border border-[#1E2536] p-3.5 flex items-center gap-3">
            <FighterAvatar fighter={liveBundle.playerFighter} size={50} facing="right" />
            <div className="min-w-0">
              <div className="text-[11px] text-[#38BDF8]">
                {isAr ? 'الشخصية (P1)' : 'Character (P1)'}
              </div>
              <div className="text-sm font-bold text-white truncate">
                {isAr ? liveBundle.playerFighter.nameAr : liveBundle.playerFighter.name}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#090D16] border border-[#1E2536] p-3.5 flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-lg shrink-0 border border-[#252E44] flex items-center justify-center"
              style={{
                background: `linear-gradient(180deg, ${liveBundle.stage.skyTop}, ${liveBundle.stage.skyBottom} 65%, ${liveBundle.stage.floorTop} 65%, ${liveBundle.stage.floorBottom})`,
              }}
            >
              <Globe className="w-5 h-5 text-white drop-shadow" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-[#4ADE80]">
                {isAr ? 'المشهد تلقائياً' : 'Auto Scene'}
              </div>
              <div className="text-sm font-bold text-white truncate">
                {isAr ? liveBundle.worldLabelAr : liveBundle.worldLabel}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#090D16] border border-[#1E2536] p-3.5 flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-lg shrink-0 border border-[#252E44] flex items-center justify-center"
              style={{ backgroundColor: `${liveBundle.weaponAccent}26` }}
            >
              <Sparkles className="w-5 h-5" style={{ color: liveBundle.weaponAccent }} />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-[#FACC15]">
                {isAr ? 'السلاح تلقائياً' : 'Auto Weapon'}
              </div>
              <div className="text-sm font-bold text-white truncate">
                {isAr ? liveBundle.weaponLabelAr : liveBundle.weaponLabel}
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#090D16] border border-[#1E2536] p-3.5 flex items-center gap-3">
            <FighterAvatar fighter={liveBundle.enemyFighter} size={50} facing="left" />
            <div className="min-w-0">
              <div className="text-[11px] text-[#FB923C]">
                {isAr ? 'العدو تلقائياً (P2)' : 'Auto Enemy (P2)'}
              </div>
              <div className="text-sm font-bold text-white truncate">
                {isAr ? liveBundle.enemyLabelAr : liveBundle.enemyLabel}
              </div>
            </div>
          </div>
        </div>

        {/* 24 Cuphead-Style Character Picker */}
        <div className="space-y-3 pt-2 border-t border-[#1E2536]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#CBD5E1]">
              {isAr
                ? `اختر شخصية من أبطال كاب هيد (${CUPHEAD_HERO_ROSTER.length})`
                : `Pick a Cuphead-Style Character (${CUPHEAD_HERO_ROSTER.length})`}
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#090D16] rounded-lg border border-[#1E2536]">
              {[
                { id: 'all', label: 'All', labelAr: 'الكل' },
                { id: 'classic', label: 'Classic', labelAr: 'كلاسيك' },
                { id: 'sports', label: 'Sports', labelAr: 'رياضة' },
                { id: 'music', label: 'Music', labelAr: 'موسيقى' },
                { id: 'politicians', label: 'Leaders', labelAr: 'سياسيون' },
                { id: 'science', label: 'Science', labelAr: 'علوم' },
                { id: 'cartoon', label: 'Cartoon', labelAr: 'كارتون' },
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setHeroFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                    heroFilter === cat.id
                      ? 'bg-[#F8FAFC] text-[#0B0D14]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {isAr ? cat.labelAr : cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedHeroStyle('auto')}
              className={`p-2.5 rounded-lg border text-start flex items-center gap-2.5 cursor-pointer transition-colors ${
                selectedHeroStyle === 'auto'
                  ? 'bg-[#1D4ED8]/20 border-[#38BDF8] text-white'
                  : 'bg-[#090D16] border-[#1E2536] text-[#CBD5E1] hover:border-[#334155]'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-[#1E293B] flex items-center justify-center shrink-0">
                <Wand2 className="w-4 h-4 text-[#38BDF8]" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">
                  {isAr ? 'تلقائي' : 'Auto Match'}
                </div>
                <div className="text-[10px] text-[#94A3B8] truncate">
                  {isAr ? 'حسب الموضوع' : 'From topic'}
                </div>
              </div>
            </button>

            {filteredHeroes.map((hero) => (
              <button
                key={hero.id}
                type="button"
                onClick={() => setSelectedHeroStyle(hero.id)}
                className={`p-2 rounded-lg border text-start flex items-center gap-2 cursor-pointer transition-colors ${
                  selectedHeroStyle === hero.id
                    ? 'bg-[#1D4ED8]/20 border-[#38BDF8] text-white'
                    : 'bg-[#090D16] border-[#1E2536] text-[#CBD5E1] hover:border-[#334155]'
                }`}
              >
                <CupheadHeroAvatar heroStyle={hero.id} size={38} />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {isAr ? hero.nameAr : hero.name}
                  </div>
                  <div className="text-[10px] text-[#94A3B8] truncate">
                    {isAr ? hero.categoryAr : hero.tag}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 2. Live Web Search (Same /api/events/search Engine as Cuphead 40) */}
      <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white">
              {isAr ? 'البحث المباشر من الويب (مثل كاب هيد)' : 'Live Web Search (Cuphead Engine)'}
            </h3>
            <p className="text-xs text-[#94A3B8]">
              {isAr
                ? 'ابحث عن أي حدث أو شخصية مشهورة أو رياضة في العالم أو بلدك، وأضفها فوراً بمشهدها وسلاحها وعدوها.'
                : 'Search global or local events, icons, or topics and add them directly with their matched scene, weapon, and enemy.'}
            </p>
          </div>
          <button
            type="button"
            disabled={detectingLoc}
            onClick={handleDetectLocation}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#090D16] hover:bg-[#1E293B] border border-[#252E44] text-xs font-medium text-[#CBD5E1] cursor-pointer whitespace-nowrap disabled:opacity-50"
          >
            {detectingLoc ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <MapPin className="w-3.5 h-3.5 text-[#38BDF8]" />
            )}
            <span>{isAr ? 'تحديد موقعي' : 'Detect Location'}</span>
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#94A3B8] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث عن لاعب، فنان، تقنية، رئيس، أو حدث اليوم...'
                    : 'Search athletes, artists, tech, leaders, or trending events...'
                }
                className="w-full ps-9 pe-4 py-2.5 rounded-lg border border-[#252E44] bg-[#090D16] text-sm text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
              />
            </div>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] text-sm font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              {searching ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>{isAr ? 'بحث' : 'Search'}</span>
            </button>
            {searchResults.length > 0 && (
              <button
                type="button"
                disabled={searching}
                onClick={() => void runLiveWebSearch()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-semibold text-white whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${searching ? 'animate-spin' : ''}`} />
                <span>{isAr ? 'المزيد' : 'More'}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#090D16] rounded-lg border border-[#1E2536]">
              {CUPHEAD_EVENT_TIMEFRAMES.map((tf) => (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => setTimeframe(tf.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                    timeframe === tf.id
                      ? 'bg-[#F8FAFC] text-[#0B0D14]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {isAr ? tf.shortLabelAr : tf.shortLabel}
                </button>
              ))}
            </div>

            <select
              value={regionId}
              onChange={(e) => {
                const nextReg = e.target.value as WorldRegionId;
                setRegionId(nextReg);
                setCountryCode('');
              }}
              className="px-3 py-1.5 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white"
            >
              {WORLD_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {isAr ? r.labelAr : r.label}
                </option>
              ))}
            </select>

            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white max-w-[190px]"
            >
              <option value="">{isAr ? 'كل الدول' : 'All Countries'}</option>
              {countriesInRegion.map((c) => (
                <option key={c.code} value={c.code}>
                  {getCountryFlag(c.code)} {isAr ? c.nameAr : c.name}
                </option>
              ))}
            </select>

            {searchMetaLabel && (
              <span className="text-xs text-[#94A3B8]">{searchMetaLabel}</span>
            )}
          </div>
        </form>

        {searchError && (
          <div className="text-xs text-[#FDA4AF]">{searchError}</div>
        )}

        {searchResults.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
            {searchResults.map((ev) => {
              const bundle = buildSfBundleFromCupheadEvent(ev);
              return (
                <div
                  key={ev.id}
                  className="rounded-xl bg-[#090D16] border border-[#1E2536] p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start gap-3">
                      <FighterAvatar fighter={bundle.playerFighter} size={46} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white line-clamp-2 leading-snug">
                          {isAr ? ev.headlineAr || ev.headline : ev.headline}
                        </div>
                        <div className="text-[11px] text-[#94A3B8] mt-0.5 truncate">
                          {isAr ? bundle.playerFighter.nameAr : bundle.playerFighter.name}
                        </div>
                      </div>
                    </div>
                    <div className="text-[11px] text-[#94A3B8] space-y-0.5">
                      <div>
                        <span className="text-[#4ADE80]">{isAr ? 'المشهد:' : 'Scene:'}</span>{' '}
                        {isAr ? bundle.worldLabelAr : bundle.worldLabel}
                      </div>
                      <div>
                        <span className="text-[#FACC15]">{isAr ? 'السلاح:' : 'Weapon:'}</span>{' '}
                        {isAr ? bundle.weaponLabelAr : bundle.weaponLabel}
                      </div>
                      <div>
                        <span className="text-[#FB923C]">{isAr ? 'العدو:' : 'Enemy:'}</span>{' '}
                        {isAr ? bundle.enemyLabelAr : bundle.enemyLabel}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#1E2536]">
                    <button
                      type="button"
                      onClick={() => onActivateBundle(bundle, false)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-medium text-white cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إضافة' : 'Add'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onActivateBundle(bundle, true)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                    >
                      <Swords className="w-3.5 h-3.5" />
                      <span>{isAr ? 'أضف وقاتل' : 'Add & Fight'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Featured Instant Topics */}
      <div className="space-y-3">
        <div className="text-sm font-bold text-white">
          {isAr ? 'مواضيع جاهزة بضغطة واحدة' : 'Ready-Made Topic Fighters'}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {CUPHEAD_FEATURED_EVENTS.slice(0, 6).map((ev) => {
            const bundle = buildSfBundleFromCupheadEvent(ev);
            return (
              <div
                key={ev.id}
                className="rounded-xl bg-[#111521] border border-[#1E2536] p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-3">
                    <FighterAvatar fighter={bundle.playerFighter} size={48} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">
                        {isAr ? ev.headlineAr : ev.headline}
                      </div>
                      <div className="text-[11px] text-[#94A3B8] truncate">
                        {isAr ? bundle.playerFighter.nameAr : bundle.playerFighter.name} ·{' '}
                        {isAr ? bundle.worldLabelAr : bundle.worldLabel}
                      </div>
                    </div>
                  </div>
                  <div className="text-[11px] text-[#94A3B8]">
                    {isAr
                      ? `${bundle.weaponLabelAr} · ضد ${bundle.enemyLabelAr}`
                      : `${bundle.weaponLabel} · vs ${bundle.enemyLabel}`}
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-2 border-t border-[#1E2536]">
                  <button
                    type="button"
                    onClick={() => onActivateBundle(bundle, false)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-medium text-white cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'إضافة للقائمة' : 'Add'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onActivateBundle(bundle, true)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white cursor-pointer whitespace-nowrap"
                  >
                    {isAr ? 'إضافة والقتال' : 'Add & Fight'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
