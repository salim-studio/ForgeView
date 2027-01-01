import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Dice5,
  Download,
  Droplet,
  ExternalLink,
  Eye,
  FileCode2,
  Globe,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  buildDefaultStoryForGame,
  CUPHEAD_CAMPAIGNS_CATALOG,
  CUPHEAD_CHARMS,
  CUPHEAD_DIFFICULTY_TIERS,
  CUPHEAD_HERO_CATEGORIES,
  CUPHEAD_HERO_ROSTER,
  CUPHEAD_MONSTER_PACKS,
  CUPHEAD_WEAPONS,
  getCupheadHeroMeta,
  getLevelArsenal,
  getWorldBiomeProfile,
  synthesizeCustomCupheadGame,
} from '../data/cupheadCatalog';
import {
  suggestThemeForCharacterAndTopic,
  suggestThemeFromTopicText,
} from '../data/hollowTopicTheme';
import {
  buildPublishableCupheadHtml,
  consumePendingCupheadLaunch,
  CUSTOM_CUPHEAD_KEY,
  generateFullCupheadEdition,
  saveGeneratedCupheadGame,
} from '../data/cupheadWorkflows';
import {
  buildPlatformer2DFromCupheadLevel,
  save2DState,
} from '../data/platformer2dWorkflows';
import {
  detectCountryCodeFromBrowser,
  getCountryByCode,
  getCountryFlag,
  getRegionMeta,
  loadSavedLocationPref,
  saveLocationPref,
  WORLD_COUNTRIES,
  WORLD_REGIONS,
  type WorldRegionId,
} from '../data/worldRegions';
import {
  CUPHEAD_BOSS_THEMES,
  CUPHEAD_EVENT_TIMEFRAMES,
  CUPHEAD_FEATURED_EVENTS,
  CUPHEAD_OBSTACLE_SKINS,
  CUPHEAD_SOUND_THEMES,
  CUPHEAD_VILLAIN_SKINS,
  CUPHEAD_WEAPON_SKINS,
  CUPHEAD_WORLD_THEMES,
  getBossThemeMeta,
  getObstacleSkinMeta,
  getSoundThemeMeta,
  getVillainSkinMeta,
  getWeaponSkinMeta,
  getWorldThemeMeta,
  loadActiveCupheadEventId,
  loadCustomCupheadEvents,
  resolveEventBossTheme,
  resolveEventSoundTheme,
  resolveEventWorldTheme,
  saveActiveCupheadEventId,
  saveCustomCupheadEvents,
} from '../data/cupheadEvents';
import {
  CupheadCampaignProgress,
  CupheadCharmType,
  CupheadCustomDropSpec,
  CupheadDifficultyTier,
  CupheadEventBossTheme,
  CupheadEventObstacleSkin,
  CupheadEventSoundTheme,
  CupheadEventSource,
  CupheadEventSpec,
  CupheadEventTimeframe,
  CupheadEventVillainSkin,
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadGameTemplate,
  CupheadHeroCategory,
  CupheadHeroStyle,
  CupheadMonsterPack,
  CupheadShotType,
  CupheadStoryBeat,
  CupheadStoryScenario,
  CupheadUpgradeMode,
} from '../types/cuphead';
import { Language } from '../types/forge';
import { CupheadBossThumb } from './CupheadArtwork';
import { CLASSIC_CUP_HEROES, CupheadHeroAvatar } from './CupheadHeroSprites';
import { CupheadCanvasEngine } from './CupheadCanvasEngine';

const CUPHEAD_PROGRESS_KEY = 'forgeview-cuphead-progress-v1';
const CUPHEAD_LOADOUT_KEY = 'forgeview-cuphead-loadout-v1';
const CUPHEAD_STORIES_KEY = 'forgeview-cuphead-stories-v1';
const CUPHEAD_DROPS_KEY = 'forgeview-cuphead-custom-drops-v1';
const CUPHEAD_UPGRADE_MODE_KEY = 'forgeview-cuphead-upgrade-mode-v1';

type StudioSubTab = 'stages' | 'events' | 'story' | 'publish';

function loadCupheadProgress(): Record<string, CupheadCampaignProgress> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUPHEAD_PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CupheadCampaignProgress>) : {};
  } catch {
    return {};
  }
}

function loadCustomCupheadGames(): CupheadGameTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_CUPHEAD_KEY);
    return raw ? (JSON.parse(raw) as CupheadGameTemplate[]) : [];
  } catch {
    return [];
  }
}

function loadStoryOverrides(): Record<string, CupheadStoryScenario> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(CUPHEAD_STORIES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CupheadStoryScenario>) : {};
  } catch {
    return {};
  }
}

export function CupheadStudioView({
  language,
  onEditIn2DStudio,
}: {
  language: Language;
  onEditIn2DStudio?: () => void;
}) {
  const isAr = language === 'ar';
  const [customGames, setCustomGames] = useState<CupheadGameTemplate[]>(loadCustomCupheadGames);
  const [progressMap, setProgressMap] = useState<Record<string, CupheadCampaignProgress>>(loadCupheadProgress);
  const [storyOverrides, setStoryOverrides] = useState<Record<string, CupheadStoryScenario>>(loadStoryOverrides);

  const [studioTab, setStudioTab] = useState<StudioSubTab>('stages');
  const [shotA, setShotA] = useState<CupheadShotType>('peashooter');
  const [shotB, setShotB] = useState<CupheadShotType>('spread');
  const [charm, setCharm] = useState<CupheadCharmType>('smoke_dash');
  const [heroStyle, setHeroStyle] = useState<CupheadHeroStyle>('cup_red');
  const [monsterPack, setMonsterPack] = useState<CupheadMonsterPack>('mixed_legion');
  const [difficultyTier, setDifficultyTier] = useState<CupheadDifficultyTier>('regular');
  const [upgradeMode, setUpgradeMode] = useState<CupheadUpgradeMode>(() => {
    if (typeof window === 'undefined') return 'auto';
    const saved = window.localStorage.getItem(CUPHEAD_UPGRADE_MODE_KEY);
    return saved === 'optional' ? 'optional' : 'auto';
  });
  const [customDropsMap, setCustomDropsMap] = useState<Record<number, CupheadCustomDropSpec[]>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem(CUPHEAD_DROPS_KEY);
      return raw ? (JSON.parse(raw) as Record<number, CupheadCustomDropSpec[]>) : {};
    } catch {
      return {};
    }
  });

  const [actFilter, setActFilter] = useState<'all' | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8>('all');
  const [heroPickerOpen, setHeroPickerOpen] = useState(false);
  const [heroCategoryFilter, setHeroCategoryFilter] = useState<CupheadHeroCategory | 'all'>('all');
  const [heroAutoAdapt, setHeroAutoAdapt] = useState(true);
  const [customEvents, setCustomEvents] = useState<CupheadEventSpec[]>(loadCustomCupheadEvents);
  const [activeEventId, setActiveEventId] = useState<string | null>(loadActiveCupheadEventId);
  const [eventTimeframe, setEventTimeframe] = useState<CupheadEventTimeframe>('day');
  const [showEventCreator, setShowEventCreator] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventSummary, setNewEventSummary] = useState('');
  const [newEventTimeframe, setNewEventTimeframe] = useState<CupheadEventTimeframe>('day');
  const [newEventHero, setNewEventHero] = useState<CupheadHeroStyle>('donald_trump');
  const [newEventWeapon, setNewEventWeapon] = useState<CupheadEventWeaponSkin>('ai_chip');
  const [newEventVillain, setNewEventVillain] = useState<CupheadEventVillainSkin>('ai_chip_bots');
  const [newEventObstacle, setNewEventObstacle] = useState<CupheadEventObstacleSkin>('sanction_walls');
  const [newEventWorld, setNewEventWorld] = useState<CupheadEventWorldTheme>('usa_china_split');
  const [newEventBoss, setNewEventBoss] = useState<CupheadEventBossTheme>('china_chip_titan');
  const [newEventSound, setNewEventSound] = useState<CupheadEventSoundTheme>('tech_chip');
  const [webSearchQuery, setWebSearchQuery] = useState('');
  const [webSearchLoading, setWebSearchLoading] = useState(false);
  const [webSearchError, setWebSearchError] = useState('');
  const [webSearchResults, setWebSearchResults] = useState<CupheadEventSpec[]>([]);
  const [webSearchSources, setWebSearchSources] = useState<CupheadEventSource[]>([]);
  const [webSearchCategoryFilter, setWebSearchCategoryFilter] = useState<string>('all');
  const [selectedRegionId, setSelectedRegionId] = useState<WorldRegionId>(() => {
    if (typeof window === 'undefined') return 'all';
    return loadSavedLocationPref().regionId;
  });
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(() => {
    if (typeof window === 'undefined') return 'GLOBAL';
    return loadSavedLocationPref().countryCode;
  });
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [webSearchRotationMap, setWebSearchRotationMap] = useState<Record<string, number>>({});
  const [webSearchSeenUrlsMap, setWebSearchSeenUrlsMap] = useState<Record<string, string[]>>({});
  const [webSearchWindowInfo, setWebSearchWindowInfo] = useState<{
    label: string;
    labelAr: string;
    batch: number;
    total: number;
    timeframe: CupheadEventTimeframe;
    targetCount?: number;
    locationLabel?: string;
    locationLabelAr?: string;
  } | null>(null);
  const [search, setSearch] = useState('');
  const [prompt, setPrompt] = useState('');
  const difficultyMult =
    CUPHEAD_DIFFICULTY_TIERS.find((d) => d.id === difficultyTier)?.mult ?? 1.0;
  const [studioNotice, setStudioNotice] = useState<string>('');

  const buildCharacterAutoEvent = (hId: CupheadHeroStyle): CupheadEventSpec => {
    const match = suggestThemeForCharacterAndTopic(hId, '');
    const heroMeta = getCupheadHeroMeta(hId);
    const wMeta = getWeaponSkinMeta(match.weaponSkin);
    const vMeta = getVillainSkinMeta(match.villainSkin);
    const oMeta = getObstacleSkinMeta(match.obstacleSkin);
    const worldMeta = getWorldThemeMeta(match.worldTheme);
    const bossMeta = getBossThemeMeta(match.bossTheme);
    const soundMeta = getSoundThemeMeta(match.soundTheme);
    const recShot: CupheadShotType =
      match.weaponSkin === 'heat_vision' ||
      match.weaponSkin === 'lightning_bolt' ||
      match.weaponSkin === 'formula_e' ||
      match.weaponSkin === 'ai_chip' ||
      match.weaponSkin === 'precision_beacon'
        ? 'laser_rail'
        : match.weaponSkin === 'batarang' || match.weaponSkin === 'music_note'
          ? 'roundabout'
          : match.weaponSkin === 'basketball' || match.weaponSkin === 'teddy_toss'
            ? 'lobber'
            : match.weaponSkin === 'radium_orb'
              ? 'plasma_mortar'
              : match.weaponSkin === 'banana_zap' || match.weaponSkin === 'tariff_stamp'
                ? 'spread'
                : 'peashooter';
    return {
      id: `char_auto_${hId}`,
      timeframe: 'day',
      heroStyle: hId,
      eventCategory: heroMeta.category === 'classic' ? 'world' : heroMeta.category,
      headline: `${heroMeta.name} — Custom World Edition`,
      headlineAr: `${heroMeta.nameAr} — عالم وتحدي مخصص`,
      summary: `${worldMeta.label}: ${wMeta.label} vs ${vMeta.label} & ${bossMeta.label} over ${oMeta.label}.`,
      summaryAr: `${worldMeta.labelAr}: سلاح ${wMeta.labelAr} ضد ${vMeta.labelAr} والوحش ${bossMeta.labelAr} وسط عقبات ${oMeta.labelAr}.`,
      weaponSkin: match.weaponSkin,
      weaponLabel: wMeta.label,
      weaponLabelAr: wMeta.labelAr,
      villainSkin: match.villainSkin,
      villainLabel: vMeta.label,
      villainLabelAr: vMeta.labelAr,
      obstacleSkin: match.obstacleSkin,
      obstacleLabel: oMeta.label,
      obstacleLabelAr: oMeta.labelAr,
      worldTheme: match.worldTheme,
      worldLabel: worldMeta.label,
      worldLabelAr: worldMeta.labelAr,
      bossTheme: match.bossTheme,
      bossName: bossMeta.label,
      bossNameAr: bossMeta.labelAr,
      soundTheme: match.soundTheme,
      soundLabel: soundMeta.label,
      soundLabelAr: soundMeta.labelAr,
      recommendedShot: recShot,
      accentColor: wMeta.accent,
    };
  };

  const allEvents = useMemo(
    () => [...customEvents, ...CUPHEAD_FEATURED_EVENTS],
    [customEvents]
  );
  const activeEvent = useMemo(() => {
    if (!activeEventId) return null;
    if (activeEventId.startsWith('char_auto_')) {
      const hId = activeEventId.slice('char_auto_'.length) as CupheadHeroStyle;
      if (CUPHEAD_HERO_ROSTER.some((h) => h.id === hId)) {
        return buildCharacterAutoEvent(hId);
      }
    }
    return allEvents.find((ev) => ev.id === activeEventId) ?? null;
  }, [allEvents, activeEventId]);

  useEffect(() => {
    saveCustomCupheadEvents(customEvents);
  }, [customEvents]);

  useEffect(() => {
    saveActiveCupheadEventId(activeEventId);
  }, [activeEventId]);

  useEffect(() => {
    saveLocationPref({ regionId: selectedRegionId, countryCode: selectedCountryCode });
  }, [selectedRegionId, selectedCountryCode]);

  const filteredCountries = useMemo(() => {
    const base =
      selectedRegionId === 'all'
        ? WORLD_COUNTRIES
        : WORLD_COUNTRIES.filter((c) => c.region === selectedRegionId);
    return [...base].sort((a, b) =>
      isAr ? a.nameAr.localeCompare(b.nameAr, 'ar') : a.name.localeCompare(b.name, 'en')
    );
  }, [selectedRegionId, isAr]);

  const handleActivateEvent = (ev: CupheadEventSpec, launchNow = false) => {
    setActiveEventId(ev.id);
    setHeroStyle(ev.heroStyle);
    setShotA(ev.recommendedShot);
    setStudioNotice(
      isAr
        ? `تم تفعيل حدث: ${ev.headlineAr} (${ev.weaponLabelAr} / ${ev.villainLabelAr} / ${ev.obstacleLabelAr})`
        : `Activated event: ${ev.headline} (${ev.weaponLabel} / ${ev.villainLabel} / ${ev.obstacleLabel})`
    );
    if (launchNow) {
      setPlaying({
        campaignId: selectedCampaignId,
        levelIndex: Math.max(0, selectedLevelNum - 1),
      });
    }
  };

  const handleClearEvent = () => {
    setActiveEventId(null);
    setStudioNotice(
      isAr ? 'تمت العودة إلى الوضع القياسي للمراحل.' : 'Cleared event theme and returned to standard mode.'
    );
  };

  const handleWebSearchEvents = async (
    customQueryOverride?: string,
    timeframeOverride?: CupheadEventTimeframe,
    regionOverride?: WorldRegionId,
    countryOverride?: string
  ) => {
    const q = (customQueryOverride ?? webSearchQuery).trim();
    const targetTf = timeframeOverride ?? eventTimeframe;
    const targetRegion = regionOverride ?? selectedRegionId;
    const targetCountry = countryOverride ?? selectedCountryCode;
    const countryMeta = getCountryByCode(targetCountry);
    const regionMeta = getRegionMeta(targetRegion);
    const key = `${targetTf}|${targetRegion}|${targetCountry}|${q.toLowerCase()}`;
    const nextRotation = (webSearchRotationMap[key] ?? -1) + 1;
    const prevSeenUrls = webSearchSeenUrlsMap[key] ?? [];

    setWebSearchLoading(true);
    setWebSearchError('');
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
        sources?: CupheadEventSource[];
        windowLabel?: string;
        windowLabelAr?: string;
        totalAvailable?: number;
        targetCount?: number;
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || `HTTP ${resp.status}`);
      }
      const found = Array.isArray(data.events) ? data.events : [];
      const srcs = Array.isArray(data.sources) ? data.sources : [];
      setWebSearchResults(found);
      setWebSearchSources(srcs);
      setWebSearchCategoryFilter('all');
      setWebSearchRotationMap((prev) => ({ ...prev, [key]: nextRotation }));

      const newUrls = found
        .map((ev) => ev.sources?.[0]?.url)
        .filter((u): u is string => Boolean(u));
      const overlapsAll =
        newUrls.length > 0 && newUrls.every((u) => prevSeenUrls.includes(u));
      setWebSearchSeenUrlsMap((prev) => ({
        ...prev,
        [key]: overlapsAll ? newUrls : Array.from(new Set([...prevSeenUrls, ...newUrls])).slice(-240),
      }));
      const activeLocLabel = countryMeta
        ? `${getCountryFlag(countryMeta.code)} ${countryMeta.name}`
        : `🌍 ${regionMeta.label}`;
      const activeLocLabelAr = countryMeta
        ? `${getCountryFlag(countryMeta.code)} ${countryMeta.nameAr}`
        : `🌍 ${regionMeta.labelAr}`;
      setWebSearchWindowInfo({
        label: data.windowLabel || targetTf,
        labelAr: data.windowLabelAr || targetTf,
        batch: nextRotation + 1,
        total: data.totalAvailable ?? found.length,
        timeframe: targetTf,
        targetCount: data.targetCount,
        locationLabel: activeLocLabel,
        locationLabelAr: activeLocLabelAr,
      });

      if (found.length === 0) {
        setWebSearchError(
          isAr
            ? 'لم يتم العثور على أحداث مطابقة. جرّب كلمات بحث أخرى.'
            : 'No matching events were found. Try another search term.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setWebSearchError(
        isAr ? `تعذر البحث في الإنترنت: ${msg}` : `Web search failed: ${msg}`
      );
    } finally {
      setWebSearchLoading(false);
    }
  };

  const handleDetectMyLocation = async () => {
    setDetectingLocation(true);
    try {
      let detectedCode: string | null = detectCountryCodeFromBrowser();
      try {
        const resp = await fetch('/api/events/detect-region');
        if (resp.ok) {
          const data = (await resp.json()) as { countryCode?: string | null };
          if (data.countryCode && getCountryByCode(data.countryCode)) {
            detectedCode = data.countryCode.toUpperCase();
          }
        }
      } catch {
        // Keep browser timezone/locale detection fallback
      }
      if (detectedCode) {
        const country = getCountryByCode(detectedCode);
        if (country) {
          setSelectedRegionId(country.region);
          setSelectedCountryCode(country.code);
          setStudioNotice(
            isAr
              ? `تم تحديد موقعك: ${getCountryFlag(country.code)} ${country.nameAr}`
              : `Detected location: ${getCountryFlag(country.code)} ${country.name}`
          );
          if (webSearchResults.length > 0 || webSearchWindowInfo !== null) {
            void handleWebSearchEvents(undefined, undefined, country.region, country.code);
          }
          return;
        }
      }
      setSelectedRegionId('all');
      setSelectedCountryCode('GLOBAL');
      setStudioNotice(
        isAr
          ? 'تعذر تحديد الدولة تلقائياً؛ يمكنك اختيار دولتك أو منطقتك يدوياً من القائمة.'
          : 'Could not detect country automatically; please pick your country or region from the list.'
      );
    } finally {
      setDetectingLocation(false);
    }
  };

  const handleSaveWebEvent = (ev: CupheadEventSpec, playNow = false) => {
    const uniqueEv: CupheadEventSpec = {
      ...ev,
      id: ev.id.startsWith('web_ev_') ? ev.id : `web_ev_${Date.now()}`,
      custom: true,
      fromWebSearch: true,
    };
    setCustomEvents((prev) => {
      if (prev.some((x) => x.id === uniqueEv.id)) return prev;
      return [uniqueEv, ...prev];
    });
    setEventTimeframe(uniqueEv.timeframe);
    setActiveEventId(uniqueEv.id);
    setHeroStyle(uniqueEv.heroStyle);
    setShotA(uniqueEv.recommendedShot);
    setStudioNotice(
      isAr
        ? `تمت إضافة الحدث من الإنترنت وتفعيله: ${uniqueEv.headlineAr}`
        : `Added & activated web event: ${uniqueEv.headline}`
    );
    if (playNow) {
      setPlaying({
        campaignId: selectedCampaignId,
        levelIndex: Math.max(0, selectedLevelNum - 1),
      });
    }
  };

  const handleCreateCustomEvent = () => {
    const trimmed = newEventTitle.trim();
    if (!trimmed) return;
    const wMeta = getWeaponSkinMeta(newEventWeapon);
    const vMeta = getVillainSkinMeta(newEventVillain);
    const oMeta = getObstacleSkinMeta(newEventObstacle);
    const worldMeta = getWorldThemeMeta(newEventWorld);
    const bossMeta = getBossThemeMeta(newEventBoss);
    const soundMeta = getSoundThemeMeta(newEventSound);
    const recShot: CupheadShotType =
      newEventWeapon === 'heat_vision' ||
      newEventWeapon === 'lightning_bolt' ||
      newEventWeapon === 'formula_e' ||
      newEventWeapon === 'ai_chip' ||
      newEventWeapon === 'precision_beacon'
        ? 'laser_rail'
        : newEventWeapon === 'batarang' || newEventWeapon === 'music_note'
          ? 'roundabout'
          : newEventWeapon === 'basketball' || newEventWeapon === 'teddy_toss'
            ? 'lobber'
            : newEventWeapon === 'radium_orb'
              ? 'plasma_mortar'
              : newEventWeapon === 'banana_zap' || newEventWeapon === 'tariff_stamp'
                ? 'spread'
                : 'peashooter';
    const created: CupheadEventSpec = {
      id: `custom_ev_${Date.now()}`,
      timeframe: newEventTimeframe,
      heroStyle: newEventHero,
      headline: trimmed,
      headlineAr: trimmed,
      summary:
        newEventSummary.trim() ||
        `${worldMeta.label}: ${wMeta.label} vs ${vMeta.label} & ${bossMeta.label} over ${oMeta.label}.`,
      summaryAr:
        newEventSummary.trim() ||
        `${worldMeta.labelAr}: سلاح ${wMeta.labelAr} ضد ${vMeta.labelAr} والوحش ${bossMeta.labelAr} وسط عقبات ${oMeta.labelAr}.`,
      weaponSkin: newEventWeapon,
      weaponLabel: wMeta.label,
      weaponLabelAr: wMeta.labelAr,
      villainSkin: newEventVillain,
      villainLabel: vMeta.label,
      villainLabelAr: vMeta.labelAr,
      obstacleSkin: newEventObstacle,
      obstacleLabel: oMeta.label,
      obstacleLabelAr: oMeta.labelAr,
      worldTheme: newEventWorld,
      worldLabel: worldMeta.label,
      worldLabelAr: worldMeta.labelAr,
      bossTheme: newEventBoss,
      bossName: bossMeta.label,
      bossNameAr: bossMeta.labelAr,
      soundTheme: newEventSound,
      soundLabel: soundMeta.label,
      soundLabelAr: soundMeta.labelAr,
      recommendedShot: recShot,
      accentColor: wMeta.accent,
      custom: true,
    };
    setCustomEvents((prev) => [created, ...prev]);
    setEventTimeframe(newEventTimeframe);
    setActiveEventId(created.id);
    setHeroStyle(created.heroStyle);
    setShotA(created.recommendedShot);
    setNewEventTitle('');
    setNewEventSummary('');
    setShowEventCreator(false);
    setStudioNotice(
      isAr ? `تم إنشاء وتفعيل الحدث المخصص: ${trimmed}` : `Created and activated custom event: ${trimmed}`
    );
  };

  const handleDeleteCustomEvent = (id: string) => {
    setCustomEvents((prev) => prev.filter((e) => e.id !== id));
    if (activeEventId === id) setActiveEventId(null);
  };

  const allCampaigns = useMemo(() => {
    const baselineLevels = CUPHEAD_CAMPAIGNS_CATALOG[0]?.levels ?? [];
    return [...customGames, ...CUPHEAD_CAMPAIGNS_CATALOG].map((c) => {
      const mergedLevels =
        c.levels.length < baselineLevels.length
          ? [...c.levels, ...baselineLevels.slice(c.levels.length)]
          : c.levels;
      return {
        ...c,
        levels: mergedLevels.map((lv, idx) => {
          const base = baselineLevels[idx] ?? baselineLevels[0];
          return {
            ...lv,
            country: lv.country ?? base?.country ?? 'Global',
            countryAr: lv.countryAr ?? base?.countryAr ?? 'العالم',
            city: lv.city ?? base?.city ?? 'Capital',
            cityAr: lv.cityAr ?? base?.cityAr ?? 'العاصمة',
            landmark: lv.landmark ?? base?.landmark ?? 'egypt_pyramids',
            weatherFx: lv.weatherFx ?? base?.weatherFx ?? 'golden_dust',
            scenarioSummary: lv.scenarioSummary ?? base?.scenarioSummary ?? lv.stageTitle,
            scenarioSummaryAr: lv.scenarioSummaryAr ?? base?.scenarioSummaryAr ?? lv.stageTitleAr,
            biomeTheme: lv.biomeTheme ?? base?.biomeTheme,
            signatureShot: lv.signatureShot ?? base?.signatureShot,
            signatureCharm: lv.signatureCharm ?? base?.signatureCharm,
            puzzleKind: lv.puzzleKind ?? base?.puzzleKind,
            worldToolName: lv.worldToolName ?? base?.worldToolName,
            worldToolNameAr: lv.worldToolNameAr ?? base?.worldToolNameAr,
            worldMonsterTheme: lv.worldMonsterTheme ?? base?.worldMonsterTheme,
            worldMonsterThemeAr: lv.worldMonsterThemeAr ?? base?.worldMonsterThemeAr,
            worldTrapTheme: lv.worldTrapTheme ?? base?.worldTrapTheme,
            worldTrapThemeAr: lv.worldTrapThemeAr ?? base?.worldTrapThemeAr,
            worldPuzzleTitle: lv.worldPuzzleTitle ?? base?.worldPuzzleTitle,
            worldPuzzleTitleAr: lv.worldPuzzleTitleAr ?? base?.worldPuzzleTitleAr,
            worldVfxLabel: lv.worldVfxLabel ?? base?.worldVfxLabel,
            worldVfxLabelAr: lv.worldVfxLabelAr ?? base?.worldVfxLabelAr,
          };
        }),
        story: storyOverrides[c.id] ?? c.story ?? buildDefaultStoryForGame(c.title, c.heroStyle),
      };
    });
  }, [customGames, storyOverrides]);

  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    () => customGames[0]?.id ?? CUPHEAD_CAMPAIGNS_CATALOG[0].id
  );
  const [selectedLevelNum, setSelectedLevelNum] = useState<number>(1);
  const [playing, setPlaying] = useState<{
    campaignId: string;
    levelIndex: number;
    startAtBoss?: boolean;
  } | null>(null);

  // Consume workflow / generator pending Cuphead launch
  useEffect(() => {
    const launch = consumePendingCupheadLaunch();
    if (!launch) return;
    const latestCustom = loadCustomCupheadGames();
    setCustomGames(latestCustom);
    setSelectedCampaignId(launch.gameId);
    const matched = latestCustom.find((c) => c.id === launch.gameId);
    if (matched) setHeroStyle(matched.heroStyle);
    if (launch.autoPlayIndex !== null) {
      setSelectedLevelNum(launch.autoPlayIndex + 1);
      setPlaying({ campaignId: launch.gameId, levelIndex: launch.autoPlayIndex });
    }
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CUPHEAD_LOADOUT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          shotA?: CupheadShotType;
          shotB?: CupheadShotType;
          charm?: CupheadCharmType;
          heroStyle?: CupheadHeroStyle;
        };
        if (parsed.shotA) setShotA(parsed.shotA);
        if (parsed.shotB) setShotB(parsed.shotB);
        if (parsed.charm) setCharm(parsed.charm);
        if (parsed.heroStyle) setHeroStyle(parsed.heroStyle);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        CUPHEAD_LOADOUT_KEY,
        JSON.stringify({ shotA, shotB, charm, heroStyle })
      );
    } catch {
      // ignore
    }
  }, [shotA, shotB, charm, heroStyle]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUPHEAD_PROGRESS_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_CUPHEAD_KEY, JSON.stringify(customGames.slice(0, 12)));
    } catch {
      // ignore
    }
  }, [customGames]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUPHEAD_STORIES_KEY, JSON.stringify(storyOverrides));
    } catch {
      // ignore
    }
  }, [storyOverrides]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUPHEAD_UPGRADE_MODE_KEY, upgradeMode);
    } catch {
      // ignore
    }
  }, [upgradeMode]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUPHEAD_DROPS_KEY, JSON.stringify(customDropsMap));
    } catch {
      // ignore
    }
  }, [customDropsMap]);

  const addCustomDropToLevel = (
    levelNumber: number,
    kind: 'life_potion' | 'energy_potion' | 'upgrade_shrine'
  ) => {
    setCustomDropsMap((prev) => {
      const list = prev[levelNumber] ?? [];
      const xOffsetPct = Math.min(0.76, 0.14 + (list.length % 7) * 0.095);
      const nextItem: CupheadCustomDropSpec = {
        id: `cdrop-${levelNumber}-${Date.now().toString(36)}-${list.length}`,
        kind,
        xOffsetPct,
      };
      return { ...prev, [levelNumber]: [...list, nextItem].slice(-15) };
    });
  };

  const activeCampaign =
    allCampaigns.find((c) => c.id === selectedCampaignId) ?? allCampaigns[0];
  const activeStory =
    activeCampaign.story ?? buildDefaultStoryForGame(activeCampaign.title, activeCampaign.heroStyle);

  const campaignProgress: CupheadCampaignProgress = progressMap[activeCampaign.id] ?? {
    coins: 0,
    levels: {},
  };

  const filteredLevels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCampaign.levels.filter((lv) => {
      if (actFilter !== 'all' && lv.actNumber !== actFilter) return false;
      if (!q) return true;
      return (
        lv.bossName.toLowerCase().includes(q) ||
        lv.bossNameAr.includes(search) ||
        lv.stageTitle.toLowerCase().includes(q) ||
        lv.stageTitleAr.includes(search) ||
        lv.country.toLowerCase().includes(q) ||
        lv.countryAr.includes(search) ||
        lv.city.toLowerCase().includes(q) ||
        lv.cityAr.includes(search) ||
        lv.titleCard.toLowerCase().includes(q)
      );
    });
  }, [activeCampaign, actFilter, search]);

  const selectedLevel =
    activeCampaign.levels.find((l) => l.levelNumber === selectedLevelNum) ??
    activeCampaign.levels[0];

  const clearedCount = Object.values(campaignProgress.levels).filter((e) => e.cleared).length;
  const nextUnclearedStage =
    activeCampaign.levels.find((lv) => !campaignProgress.levels[lv.levelNumber]?.cleared)?.levelNumber ??
    1;

  // Story CRUD operations
  const updateStory = (updater: (prev: CupheadStoryScenario) => CupheadStoryScenario) => {
    setStoryOverrides((prev) => {
      const base = prev[activeCampaign.id] ?? activeStory;
      return { ...prev, [activeCampaign.id]: updater(base) };
    });
  };

  const handleUpdateBeat = (beatId: string, patch: Partial<CupheadStoryBeat>) => {
    updateStory((s) => ({
      ...s,
      beats: s.beats.map((b) => (b.id === beatId ? { ...b, ...patch } : b)),
    }));
  };

  const handleAddStoryBeat = () => {
    const idx = activeStory.beats.length + 1;
    const lvNum = Math.min(activeCampaign.levels.length || 40, idx);
    const act = (Math.min(8, Math.max(1, Math.ceil(lvNum / 5))) as 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8);
    const matchedLevel = activeCampaign.levels[lvNum - 1];
    const newBeat: CupheadStoryBeat = {
      id: `beat-custom-${Date.now().toString(36)}`,
      actNumber: act,
      levelNumber: lvNum,
      country: matchedLevel ? `${matchedLevel.city}, ${matchedLevel.country}` : 'World Stage',
      countryAr: matchedLevel ? `${matchedLevel.cityAr}، ${matchedLevel.countryAr}` : 'مرحلة عالمية',
      title: `Stage ${lvNum}: New Inkwell Twist`,
      titleAr: `المستوى ${lvNum}: منعطف جديد في القصة`,
      speaker: 'Hero',
      speakerAr: 'البطل',
      dialogue: 'Another villain stands in our way — keep firing and parry every pink spark!',
      dialogueAr: 'زعيم جديد يعترض طريقنا — واصل إطلاق النار وصد الشرارات الوردية!',
      objective: `Defeat Stage ${lvNum} guardian without losing your last heart.`,
      objectiveAr: `اهزم حارس المستوى ${lvNum} مع الحفاظ على قلوبك.`,
    };
    updateStory((s) => ({ ...s, beats: [...s.beats, newBeat] }));
    setStudioNotice(isAr ? 'تمت إضافة فصل جديد إلى سيناريو القصة.' : 'Added new chapter to the story.');
  };

  const handleDeleteBeat = (beatId: string) => {
    updateStory((s) => ({
      ...s,
      beats: s.beats.filter((b) => b.id !== beatId),
    }));
    setStudioNotice(isAr ? 'تم حذف المشهد من القصة.' : 'Deleted story chapter.');
  };

  const handleResetStory = () => {
    setStoryOverrides((prev) => {
      const next = { ...prev };
      delete next[activeCampaign.id];
      return next;
    });
    setStudioNotice(isAr ? 'تمت استعادة القصة الافتراضية.' : 'Reset story to default script.');
  };

  // Custom & Re-produce generators
  const handleGenerateCustom = (random = false) => {
    const pickedHero = random
      ? CUPHEAD_HERO_ROSTER[Math.floor(Math.random() * CUPHEAD_HERO_ROSTER.length)].id
      : heroStyle;
    const pickedDiff = random ? [0.9, 1.0, 1.15, 1.3][Math.floor(Math.random() * 4)] : difficultyMult;
    const nextGame = synthesizeCustomCupheadGame({
      prompt: random ? undefined : prompt,
      heroStyle: pickedHero,
      difficultyMult: pickedDiff,
    });
    setCustomGames((prev) => [nextGame, ...prev].slice(0, 12));
    setSelectedCampaignId(nextGame.id);
    setHeroStyle(pickedHero);
    setSelectedLevelNum(1);
    if (!random) setPrompt('');
    setStudioNotice(
      isAr
        ? `تم توليد نسخة جديدة "${nextGame.titleAr}" مكونة من 40 مستوى مع القصة.`
        : `Generated new 40-level game "${nextGame.title}".`
    );
  };

  const handleReproduceIteration = () => {
    const nextVersion = (activeCampaign.version ?? 1) + 1;
    const clonedStory: CupheadStoryScenario = JSON.parse(JSON.stringify(activeStory));
    const nextEdition = generateFullCupheadEdition({
      title: `${activeCampaign.title.replace(/\s+v\d+$/i, '')} v${nextVersion}`,
      heroStyle,
      difficultyMult: activeCampaign.difficultyMult,
      customStory: clonedStory,
      version: nextVersion,
    });
    saveGeneratedCupheadGame(nextEdition, { autoPlay: false });
    setCustomGames((prev) => [nextEdition, ...prev].slice(0, 12));
    setSelectedCampaignId(nextEdition.id);
    setSelectedLevelNum(1);
    setStudioNotice(
      isAr
        ? `تمت إعادة إنتاج اللعبة بنسخة جديدة v${nextVersion} مع الحفاظ على تعديلات القصة!`
        : `Re-produced new build v${nextVersion} preserving your custom story!`
    );
  };

  const handleLevelCleared = (
    campaignId: string,
    levelNumber: number,
    rank: 'A+' | 'A' | 'B' | 'C',
    timeSec: number,
    parries: number,
    coins: number
  ) => {
    const rankScore = (r: string) => (r === 'A+' ? 4 : r === 'A' ? 3 : r === 'B' ? 2 : r === 'C' ? 1 : 0);
    setProgressMap((prev) => {
      const cur = prev[campaignId] ?? { coins: 0, levels: {} };
      const existing = cur.levels[levelNumber];
      const nextRank =
        existing && rankScore(existing.bestRank) > rankScore(rank)
          ? existing.bestRank
          : rank;
      return {
        ...prev,
        [campaignId]: {
          coins: cur.coins + (existing?.cleared ? 1 : coins),
          levels: {
            ...cur.levels,
            [levelNumber]: {
              cleared: true,
              bestRank: nextRank,
              bestTimeSec: existing ? Math.min(existing.bestTimeSec, timeSec) : timeSec,
              bestParries: existing ? Math.max(existing.bestParries, parries) : parries,
            },
          },
        },
      };
    });
    setSelectedLevelNum((prevNum) => {
      const targetMax = activeCampaign.levels.length;
      return levelNumber >= prevNum && levelNumber < targetMax ? levelNumber + 1 : prevNum;
    });
  };

  const handleExportCampaign = () => {
    const blob = new Blob([JSON.stringify(activeCampaign, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCampaign.id}-v${activeCampaign.version ?? 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportPublishableHtml = () => {
    const html = buildPublishableCupheadHtml(activeCampaign);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeCampaign.id}-playable-v${activeCampaign.version ?? 1}.html`;
    a.click();
    URL.revokeObjectURL(url);
    setStudioNotice(
      isAr
        ? 'تم تصدير نسخة HTML5 كاملة قابلة للنشر والتشغيل مباشرة في أي متصفح.'
        : 'Downloaded standalone publishable HTML5 build!'
    );
  };

  const sendLevelTo2DStudio = (levelNumber: number) => {
    const hero2D =
      heroStyle === 'mug_blue'
        ? 'mug_blue'
        : heroStyle === 'chalice_gold'
          ? 'chalice_gold'
          : 'cup_red';
    const diff2D =
      difficultyTier === 'simple'
        ? 'easy'
        : difficultyTier === 'expert'
          ? 'hard'
          : difficultyTier === 'nightmare'
            ? 'nightmare'
            : 'normal';
    const enemy2D =
      monsterPack === 'dragon_swarm'
        ? 'inferno_wyrm'
        : monsterPack === 'iron_juggernauts' || monsterPack === 'arcane_cult'
          ? 'void_titan'
          : 'obsidian_knight';
    const lvMatch = activeCampaign.levels.find((l) => l.levelNumber === levelNumber);
    const lvProfile = getWorldBiomeProfile(lvMatch?.landmark);
    const sigShot = lvMatch?.signatureShot ?? lvProfile.signatureShot;
    const countryTool2D =
      sigShot === 'spread'
        ? 'triple_spread'
        : sigShot === 'peashooter' || sigShot === 'chaser'
          ? 'rapid_blaster'
          : sigShot === 'lobber' || sigShot === 'roundabout'
            ? 'plasma_hammer'
            : 'bazooka';
    const state2D = buildPlatformer2DFromCupheadLevel(levelNumber, hero2D, diff2D, enemy2D, countryTool2D);
    save2DState(state2D);
    if (onEditIn2DStudio) {
      onEditIn2DStudio();
    } else {
      setStudioNotice(
        isAr
          ? `تم حفظ المرحلة ${levelNumber} في ستوديو 2D جاهزة للتعديل.`
          : `Saved Stage ${levelNumber} to 2D Studio.`
      );
    }
  };

  if (playing) {
    const runCampaign =
      allCampaigns.find((c) => c.id === playing.campaignId) ?? activeCampaign;
    return (
      <CupheadCanvasEngine
        game={runCampaign}
        levelIndex={playing.levelIndex}
        language={language}
        shotA={shotA}
        shotB={shotB}
        charm={charm}
        heroStyle={heroStyle}
        monsterPack={monsterPack}
        difficultyTier={difficultyTier}
        upgradeMode={upgradeMode}
        customDrops={customDropsMap[runCampaign.levels[playing.levelIndex]?.levelNumber ?? 1] ?? []}
        startAtBoss={Boolean(playing.startAtBoss)}
        activeEvent={activeEvent}
        onClearEvent={handleClearEvent}
        onChangeHero={(nextHero) => {
          setHeroStyle(nextHero);
          if (heroAutoAdapt) {
            if (!CLASSIC_CUP_HEROES.has(nextHero)) {
              setActiveEventId(`char_auto_${nextHero}`);
            } else if (activeEventId?.startsWith('char_auto_')) {
              setActiveEventId(null);
            }
          }
        }}
        onChangeShotA={setShotA}
        onChangeShotB={setShotB}
        onChangeCharm={setCharm}
        onChangeMonsterPack={setMonsterPack}
        onChangeDifficultyTier={setDifficultyTier}
        onChangeUpgradeMode={setUpgradeMode}
        onAddCustomDrop={(kind) => {
          const lvNum = runCampaign.levels[playing.levelIndex]?.levelNumber ?? 1;
          addCustomDropToLevel(lvNum, kind);
        }}
        onEditIn2DStudio={sendLevelTo2DStudio}
        onSelectLevel={(idx, evalBoss) =>
          setPlaying({ campaignId: runCampaign.id, levelIndex: idx, startAtBoss: Boolean(evalBoss) })
        }
        onLevelCleared={(lv, rank, timeSec, parries, coins) =>
          handleLevelCleared(runCampaign.id, lv, rank, timeSec, parries, coins)
        }
        onExit={() => setPlaying(null)}
      />
    );
  }

  return (
    <section className="space-y-4">
      {/* Studio Header & Studio Mode Switcher */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-lg sm:text-xl font-semibold text-[#111827]">
                {isAr ? 'ستوديو ألعاب كاب هيد (40 مستوى + قصة وإنتاج)' : 'Inkwell Studio (40 Bosses · Story · Publish)'}
              </h1>
              <span className="font-code text-[11px] font-semibold text-[#DC2626]">
                v{activeCampaign.version ?? 1}
              </span>
            </div>
            <p className="text-xs text-[#5B6472] tabular-nums">
              {isAr
                ? `${activeCampaign.levels.length} زعيماً عبر 8 فصول · ${clearedCount}/${activeCampaign.levels.length} مكتمل · عملات: ${campaignProgress.coins} · فصول القصة: ${activeStory.beats.length}`
                : `${activeCampaign.levels.length} distinct 1930s & classic boss stages across 8 acts · ${clearedCount}/${activeCampaign.levels.length} cleared · Coins: ${campaignProgress.coins} · Story beats: ${activeStory.beats.length}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Primary Studio Mode Tabs */}
            <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
              {([
                ['stages', isAr ? `المراحل (${activeCampaign.levels.length})` : `${activeCampaign.levels.length} Stages`, Layers],
                ['events', isAr ? 'شخصية الحدث' : 'Event Spotlight', Calendar],
                ['story', isAr ? 'محرر القصة والسيناريو' : 'Story Editor', BookOpen],
                ['publish', isAr ? 'النشر والإنتاج' : 'Publish & Re-produce', Rocket],
              ] as const).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStudioTab(id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    studioTab === id
                      ? 'bg-white text-[#111827] shadow-sm font-semibold'
                      : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                setPlaying({
                  campaignId: activeCampaign.id,
                  levelIndex: nextUnclearedStage - 1,
                })
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {isAr ? `العب المرحلة ${nextUnclearedStage}` : `Continue Stage ${nextUnclearedStage}`}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setPlaying({
                  campaignId: activeCampaign.id,
                  levelIndex: selectedLevel.levelNumber - 1,
                  startAtBoss: true,
                })
              }
              title={
                isAr
                  ? 'زر خاص بالمالك للتقييم فقط — لا يدخل في ملف اللعبة المصدّر'
                  : 'Private owner evaluation button — not included in exported game'
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#FEFCE8] hover:bg-[#FEF9C3] border border-dashed border-[#CA8A04] text-[#854D0E] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {isAr ? 'تقييم: الوحش النهائي مباشرة' : 'Eval: Jump to Boss'}
              </span>
            </button>
          </div>
        </div>

        {activeEvent && (
          <div className="rounded-lg bg-[#FEFCE8] border border-[#FACC15] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <CupheadHeroAvatar heroStyle={activeEvent.heroStyle} size={36} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-[#713F12]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#CA8A04]" />
                  <span className="truncate">
                    {isAr ? activeEvent.headlineAr : activeEvent.headline}
                  </span>
                </div>
                <div className="text-[11px] text-[#854D0E] truncate">
                  {isAr
                    ? `العالم: ${activeEvent.worldLabelAr || getWorldThemeMeta(resolveEventWorldTheme(activeEvent)).labelAr} · الوحش: ${activeEvent.bossNameAr || getBossThemeMeta(resolveEventBossTheme(activeEvent)).labelAr} · السلاح: ${activeEvent.weaponLabelAr} · الصوت: ${activeEvent.soundLabelAr || getSoundThemeMeta(resolveEventSoundTheme(activeEvent)).labelAr}`
                    : `World: ${activeEvent.worldLabel || getWorldThemeMeta(resolveEventWorldTheme(activeEvent)).label} · Boss: ${activeEvent.bossName || getBossThemeMeta(resolveEventBossTheme(activeEvent)).label} · Weapon: ${activeEvent.weaponLabel} · Audio: ${activeEvent.soundLabel || getSoundThemeMeta(resolveEventSoundTheme(activeEvent)).label}`}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleActivateEvent(activeEvent, true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#CA8A04] hover:bg-[#A16207] text-white text-[11px] font-semibold cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{isAr ? 'العب الحدث الآن' : 'Play Event'}</span>
              </button>
              <button
                type="button"
                onClick={handleClearEvent}
                className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-white border border-[#EAB308] text-[#854D0E] text-[11px] font-medium hover:bg-[#FEF9C3] cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>{isAr ? 'إلغاء' : 'Clear'}</span>
              </button>
            </div>
          </div>
        )}

        {studioNotice && (
          <div className="rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] px-3.5 py-2 text-xs text-[#065F46] flex items-center justify-between gap-2">
            <span>{studioNotice}</span>
            <button
              type="button"
              onClick={() => setStudioNotice('')}
              className="text-[11px] font-semibold hover:underline cursor-pointer"
            >
              {isAr ? 'إغلاق' : 'Dismiss'}
            </button>
          </div>
        )}

        {/* Equip Loadout: Hero + Shot A + Shot B + Charm + Monsters + Difficulty */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3 pt-3 border-t border-[#ECEEF2]">
          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">
              {isAr ? 'الشخصية الرئيسية (24 بطلاً)' : 'Main Character (24 Heroes)'}
            </span>
            <select
              value={heroStyle}
              onChange={(e) => setHeroStyle(e.target.value as CupheadHeroStyle)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
            >
              {CUPHEAD_HERO_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                <optgroup key={cat.id} label={isAr ? cat.labelAr : cat.label}>
                  {CUPHEAD_HERO_ROSTER.filter((h) => h.category === cat.id).map((h) => (
                    <option key={h.id} value={h.id}>
                      {isAr ? h.nameAr : h.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">
              {isAr ? 'السلاح الأساسي (Shot A)' : 'Primary Shot A'}
            </span>
            <select
              value={shotA}
              onChange={(e) => setShotA(e.target.value as CupheadShotType)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
            >
              {CUPHEAD_WEAPONS.map((w) => (
                <option key={w.id} value={w.id}>
                  {isAr ? `${w.nameAr} (${w.name})` : w.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">
              {isAr ? 'السلاح الثانوي (Shot B)' : 'Secondary Shot B'}
            </span>
            <select
              value={shotB}
              onChange={(e) => setShotB(e.target.value as CupheadShotType)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
            >
              {CUPHEAD_WEAPONS.map((w) => (
                <option key={w.id} value={w.id}>
                  {isAr ? `${w.nameAr} (${w.name})` : w.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">
              {isAr ? 'الأداة / التعويذة' : 'Tool / Charm'}
            </span>
            <select
              value={charm}
              onChange={(e) => setCharm(e.target.value as CupheadCharmType)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
            >
              {CUPHEAD_CHARMS.map((c) => (
                <option key={c.id} value={c.id}>
                  {isAr ? `${c.nameAr} (${c.name})` : c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">
              {isAr ? 'نوع الوحوش الصعبة' : 'Monster Legion'}
            </span>
            <select
              value={monsterPack}
              onChange={(e) => setMonsterPack(e.target.value as CupheadMonsterPack)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
            >
              {CUPHEAD_MONSTER_PACKS.map((pk) => (
                <option key={pk.id} value={pk.id}>
                  {isAr ? pk.nameAr : pk.name}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1">
            <span className="text-[11px] font-medium text-[#5B6472]">
              {isAr ? 'مستوى الصعوبة' : 'Difficulty Tier'}
            </span>
            <select
              value={difficultyTier}
              onChange={(e) => setDifficultyTier(e.target.value as CupheadDifficultyTier)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs font-semibold text-[#B91C1C]"
            >
              {CUPHEAD_DIFFICULTY_TIERS.map((d) => (
                <option key={d.id} value={d.id}>
                  {isAr ? d.nameAr : d.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Visual Categorized Hero Selector (Politicians, Music/Raï, Sports, Science, Cartoon & Classic) */}
        {(() => {
          const activeHero = getCupheadHeroMeta(heroStyle);
          const visibleHeroes =
            heroCategoryFilter === 'all'
              ? CUPHEAD_HERO_ROSTER
              : CUPHEAD_HERO_ROSTER.filter((h) => h.category === heroCategoryFilter);
          return (
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E5EA] p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CupheadHeroAvatar heroStyle={heroStyle} size={46} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#111827] truncate">
                        {isAr ? activeHero.nameAr : activeHero.name}
                      </span>
                      <span className="text-[11px] font-medium text-[#DC2626]">
                        {isAr ? activeHero.categoryAr : activeHero.category} · {isAr ? activeHero.tagAr : activeHero.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#5B6472]">
                      {isAr
                        ? 'اختر بطلك من السياسيين، نجوم الغناء والراي، الرياضيين، العلماء، وأبطال الكارتون.'
                        : 'Pick from Politicians, Music & Raï icons, Sports legends, Scientists, and Cartoon heroes.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setHeroAutoAdapt((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                      heroAutoAdapt
                        ? 'bg-[#EFF6FF] border-[#3B82F6] text-[#1D4ED8]'
                        : 'bg-white border-[#D8DCE3] text-[#5B6472]'
                    }`}
                  >
                    {heroAutoAdapt
                      ? isAr
                        ? 'تكييف العناصر للشخصية: مفعّل'
                        : 'Adapt Elements to Hero: ON'
                      : isAr
                        ? 'تكييف العناصر: يدوي'
                        : 'Adapt Elements: OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroPickerOpen((o) => !o)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F3F4F6] border border-[#D8DCE3] text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {heroPickerOpen
                      ? isAr
                        ? 'إخفاء القائمة'
                        : 'Hide Roster'
                      : isAr
                        ? 'استعراض 24 شخصية'
                        : 'Browse 24 Heroes'}
                  </button>
                </div>
              </div>

              {heroPickerOpen && (
                <div className="space-y-3 pt-2 border-t border-[#E2E5EA]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {CUPHEAD_HERO_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setHeroCategoryFilter(cat.id)}
                        className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          heroCategoryFilter === cat.id
                            ? 'bg-[#DC2626] text-white font-semibold'
                            : 'bg-white border border-[#D8DCE3] text-[#374151] hover:bg-[#F3F4F6]'
                        }`}
                      >
                        {isAr ? cat.labelAr : cat.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                    {visibleHeroes.map((h) => {
                      const isSelected = h.id === heroStyle;
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => {
                            setHeroStyle(h.id);
                            const starterGear = getLevelArsenal(selectedLevelNum, selectedLevel.landmark, h.id);
                            setShotA(starterGear.shotA);
                            setShotB(starterGear.shotB);
                            setCharm(starterGear.charm);
                            if (heroAutoAdapt) {
                              if (!CLASSIC_CUP_HEROES.has(h.id)) {
                                setActiveEventId(`char_auto_${h.id}`);
                              } else if (activeEventId?.startsWith('char_auto_')) {
                                setActiveEventId(null);
                              }
                            }
                            setStudioNotice(
                              isAr
                                ? heroAutoAdapt && !CLASSIC_CUP_HEROES.has(h.id)
                                  ? `تم اختيار ${h.nameAr} وتغيير العالم والسلاح والأعداء والفخاخ والوحش النهائي تلقائياً`
                                  : `تم اختيار الشخصية الرئيسية: ${h.nameAr} وترسانة المستوى ${selectedLevelNum}`
                                : heroAutoAdapt && !CLASSIC_CUP_HEROES.has(h.id)
                                  ? `Selected ${h.name} — world, weapon, enemies, traps, and final boss adapted automatically`
                                  : `Selected main character: ${h.name} & Stage ${selectedLevelNum} arsenal`
                            );
                          }}
                          className={`rounded-xl p-2 border text-center flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-white border-[#DC2626] ring-2 ring-[#DC2626]/20 shadow-sm'
                              : 'bg-white border-[#E2E5EA] hover:border-[#9CA3AF]'
                          }`}
                        >
                          <CupheadHeroAvatar heroStyle={h.id} size={48} />
                          <div className="w-full min-w-0">
                            <div className="text-[11px] font-semibold text-[#111827] truncate">
                              {isAr ? h.nameAr : h.name}
                            </div>
                            <div className="text-[10px] text-[#6B7280] truncate">
                              {isAr ? h.tagAr : h.tag}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })()}

        {/* Custom 40-Level Campaign Synthesizer */}
        <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-[#ECEEF2]">
          <select
            value={activeCampaign.id}
            onChange={(e) => {
              setSelectedCampaignId(e.target.value);
              setSelectedLevelNum(1);
            }}
            className="px-3 py-2 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs font-medium text-[#111827]"
          >
            {allCampaigns.map((c) => (
              <option key={c.id} value={c.id}>
                {isAr ? c.titleAr : c.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleGenerateCustom(false);
            }}
            placeholder={
              isAr
                ? 'أنشئ نسخة كاب هيد جديدة من 40 مستوى (مثال: كرنفال الجاز 40 زعيم)...'
                : 'Name a new 40-level Cuphead-style boss rush edition...'
            }
            className="flex-1 px-3.5 py-2 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#DC2626]"
          />

          <select
            value={difficultyTier}
            onChange={(e) => setDifficultyTier(e.target.value as CupheadDifficultyTier)}
            className="px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
          >
            {CUPHEAD_DIFFICULTY_TIERS.map((d) => (
              <option key={d.id} value={d.id}>
                {isAr ? d.nameAr : d.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => handleGenerateCustom(false)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'توليد 40 مستوى' : 'Generate 40 Levels'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleGenerateCustom(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#E2E5EA] text-[#111827] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Dice5 className="w-3.5 h-3.5 text-[#D97706]" />
            <span>{isAr ? 'عشوائي' : 'Random Mix'}</span>
          </button>
        </div>
      </div>

      {/* TAB 1: STORY & SCENARIO CRUD EDITOR */}
      {studioTab === 'story' && (
        <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#ECEEF2]">
            <div>
              <h2 className="font-display text-base font-semibold text-[#111827]">
                {isAr ? 'استوديو سيناريو القصة التفاعلي (تعديل · تغيير · إضافة · حذف)' : 'Interactive Story & Scenario Director'}
              </h2>
              <p className="text-xs text-[#5B6472] mt-0.5">
                {isAr
                  ? 'كل تعديل يظهر فوراً في المشاهد الافتتاحية قبل قتال الزعماء ويُحفظ داخل النسخة القابلة للنشر.'
                  : 'All edits appear live in pre-battle boss cutscenes and embed automatically into your publishable game build.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAddStoryBeat}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isAr ? 'إضافة فصل جديد' : 'Add Chapter Beat'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetStory}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isAr ? 'استعادة الافتراضي' : 'Reset Default'}</span>
              </button>
            </div>
          </div>

          {/* Core Story Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5B6472]">
                {isAr ? 'عنوان القصة (عربي / English)' : 'Story Title'}
              </span>
              <input
                type="text"
                value={isAr ? activeStory.storyTitleAr : activeStory.storyTitle}
                onChange={(e) => {
                  const val = e.target.value;
                  updateStory((s) => (isAr ? { ...s, storyTitleAr: val } : { ...s, storyTitle: val }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs text-[#111827]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5B6472]">
                {isAr ? 'عقد الشر وميثاق الشيطان' : 'Villain Pact / Contract Hook'}
              </span>
              <input
                type="text"
                value={isAr ? activeStory.villainPactAr : activeStory.villainPact}
                onChange={(e) => {
                  const val = e.target.value;
                  updateStory((s) => (isAr ? { ...s, villainPactAr: val } : { ...s, villainPact: val }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs text-[#111827]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5B6472]">
                {isAr ? 'المقدمة الدرامية للقصة' : 'Opening Premise'}
              </span>
              <textarea
                rows={2}
                value={isAr ? activeStory.premiseAr : activeStory.premise}
                onChange={(e) => {
                  const val = e.target.value;
                  updateStory((s) => (isAr ? { ...s, premiseAr: val } : { ...s, premise: val }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs text-[#111827]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5B6472]">
                {isAr ? 'خاتمة الانتصار (بعد المستوى 40)' : 'Finale Epilogue (After Stage 40)'}
              </span>
              <textarea
                rows={2}
                value={isAr ? activeStory.epilogueAr : activeStory.epilogue}
                onChange={(e) => {
                  const val = e.target.value;
                  updateStory((s) => (isAr ? { ...s, epilogueAr: val } : { ...s, epilogue: val }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs text-[#111827]"
              />
            </label>
          </div>

          {/* Story Chapter Beats List */}
          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#111827]">
              {isAr ? `فصول ومشاهد القصة (${activeStory.beats.length})` : `Story Chapters & Cutscenes (${activeStory.beats.length})`}
            </div>
            {activeStory.beats.map((beat, idx) => (
              <div
                key={beat.id}
                className="rounded-xl bg-[#F8FAFC] border border-[#E2E5EA] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-code text-xs font-semibold text-[#DC2626]">
                      #{idx + 1}
                    </span>
                    <select
                      value={beat.levelNumber ?? (beat.actNumber - 1) * 5 + 1}
                      onChange={(e) => {
                        const lvNum = Number(e.target.value);
                        const match = activeCampaign.levels.find((l) => l.levelNumber === lvNum);
                        handleUpdateBeat(beat.id, {
                          levelNumber: lvNum,
                          actNumber: match?.actNumber ?? beat.actNumber,
                          country: match ? `${match.city}, ${match.country}` : beat.country,
                          countryAr: match ? `${match.cityAr}، ${match.countryAr}` : beat.countryAr,
                        });
                      }}
                      className="px-2.5 py-1 rounded-md border border-[#D8DCE3] bg-white text-xs font-semibold text-[#111827]"
                    >
                      {activeCampaign.levels.map((l) => (
                        <option key={l.levelNumber} value={l.levelNumber}>
                          {isAr ? `المستوى ${l.levelNumber} · ${l.countryAr}` : `Stage ${l.levelNumber} · ${l.country}`}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={isAr ? (beat.countryAr ?? '') : (beat.country ?? '')}
                      onChange={(e) =>
                        handleUpdateBeat(
                          beat.id,
                          isAr ? { countryAr: e.target.value } : { country: e.target.value }
                        )
                      }
                      placeholder={isAr ? 'الدولة / المدينة' : 'City, Country'}
                      className="px-2.5 py-1 rounded-md border border-[#D8DCE3] bg-white text-xs text-[#374151] w-40"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeleteBeat(beat.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-red-50 border border-[#E2E5EA] text-xs font-medium text-[#B91C1C] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حذف' : 'Delete'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#5B6472]">{isAr ? 'عنوان المشهد' : 'Scene Title'}</span>
                    <input
                      type="text"
                      value={isAr ? beat.titleAr : beat.title}
                      onChange={(e) =>
                        handleUpdateBeat(beat.id, isAr ? { titleAr: e.target.value } : { title: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-[#D8DCE3] bg-white text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[11px] text-[#5B6472]">{isAr ? 'المتحدث' : 'Speaker'}</span>
                    <input
                      type="text"
                      value={isAr ? beat.speakerAr : beat.speaker}
                      onChange={(e) =>
                        handleUpdateBeat(beat.id, isAr ? { speakerAr: e.target.value } : { speaker: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-[#D8DCE3] bg-white text-xs"
                    />
                  </label>
                  <label className="space-y-1 md:col-span-2">
                    <span className="text-[11px] text-[#5B6472]">{isAr ? 'حوار السيناريو' : 'Dialogue Script'}</span>
                    <textarea
                      rows={2}
                      value={isAr ? beat.dialogueAr : beat.dialogue}
                      onChange={(e) =>
                        handleUpdateBeat(beat.id, isAr ? { dialogueAr: e.target.value } : { dialogue: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-[#D8DCE3] bg-white text-xs"
                    />
                  </label>
                  <label className="space-y-1 md:col-span-2">
                    <span className="text-[11px] text-[#5B6472]">{isAr ? 'هدف المهمة' : 'Mission Objective'}</span>
                    <input
                      type="text"
                      value={isAr ? beat.objectiveAr : beat.objective}
                      onChange={(e) =>
                        handleUpdateBeat(beat.id, isAr ? { objectiveAr: e.target.value } : { objective: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-lg border border-[#D8DCE3] bg-white text-xs"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: PUBLISH, PRODUCE & RE-PRODUCE RESULT VIEW */}
      {studioTab === 'publish' && (
        <div className="rounded-xl bg-white border border-[#E2E5EA] p-5 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#ECEEF2]">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#111827]">
                {isAr ? 'نتيجة خط الإنتاج: لعبة قابلة للنشر والإنتاج وإعادة الإنتاج' : 'Production Output: Publishable & Re-Producible Game'}
              </h2>
              <p className="text-xs text-[#5B6472] mt-0.5">
                {isAr ? activeCampaign.titleAr : activeCampaign.title} ·{' '}
                {isAr ? `الإصدار v${activeCampaign.version ?? 1}` : `Release v${activeCampaign.version ?? 1}`}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPlaying({ campaignId: activeCampaign.id, levelIndex: 0 })}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? 'تجربة اللعبة الكاملة مباشرة' : 'Play Live Game'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportPublishableHtml}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'تصدير لعبة HTML5 قابلة للنشر' : 'Download Publishable HTML5'}</span>
              </button>
              <button
                type="button"
                onClick={handleReproduceIteration}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{isAr ? 'إعادة الإنتاج (نسخة جديدة)' : 'Re-produce New Build'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportCampaign}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#E2E5EA] text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              {
                title: isAr ? '40 مستوى وزعيم مكتمل' : '40 Distinct Boss Stages',
                detail: isAr ? '8 فصول بأساليب وهجمات 3 أطوار' : '8 Acts with 3-phase boss AI',
              },
              {
                title: isAr ? 'سيناريو قصة مدمج ومحرّر' : 'Editable Story Cutscenes',
                detail: isAr ? `${activeStory.beats.length} مشاهد حوارية + خاتمة` : `${activeStory.beats.length} dialogue chapters + epilogue`,
              },
              {
                title: isAr ? 'جرافيك الثلاثينيات والصوتيات' : '1930s Inkwell VFX & Audio',
                detail: isAr ? 'ستائر مسرح · إضاءة · اهتزاز · جاز' : 'Curtains · spotlights · shake · jazz',
              },
              {
                title: isAr ? 'جاهز للنشر وإعادة الإنتاج' : 'Standalone Web & JSON Package',
                detail: isAr ? `إصدار v${activeCampaign.version ?? 1} قابل لإعادة البناء` : `Build v${activeCampaign.version ?? 1} ready to ship`,
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl bg-[#F8FAFC] border border-[#E2E5EA] p-4 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{item.title}</span>
                </div>
                <p className="text-xs text-[#5B6472]">{item.detail}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl bg-[#1C1917] text-[#FFFDF5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#FACC15]">
                {isAr ? activeStory.storyTitleAr : activeStory.storyTitle}
              </div>
              <div className="text-xs text-[#E7E5E4]">
                {isAr ? activeStory.premiseAr : activeStory.premise}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStudioTab('story')}
              className="px-3.5 py-2 rounded-lg bg-[#292524] hover:bg-[#44403C] border border-[#57534E] text-xs font-semibold text-[#FEF08A] cursor-pointer whitespace-nowrap shrink-0"
            >
              {isAr ? 'تعديل القصة قبل النشر' : 'Edit Story Before Publish'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 0: 40 BOSS STAGES GRID & INSPECTOR */}
      {studioTab === 'stages' && (
        <div className="space-y-4">
          {/* Act Filter Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 bg-white border border-[#E2E5EA] p-1 rounded-lg">
              {([
                ['all', isAr ? 'الكل (40)' : 'All (40)'],
                [1, isAr ? 'الفصل 1 (1–5)' : 'Act I (1–5)'],
                [2, isAr ? 'الفصل 2 (6–10)' : 'Act II (6–10)'],
                [3, isAr ? 'الفصل 3 (11–15)' : 'Act III (11–15)'],
                [4, isAr ? 'الفصل 4 (16–20)' : 'Act IV (16–20)'],
                [5, isAr ? 'الفصل 5 (21–25)' : 'Act V (21–25)'],
                [6, isAr ? 'الفصل 6 (26–30)' : 'Act VI (26–30)'],
                [7, isAr ? 'الفصل 7 (31–35)' : 'Act VII (31–35)'],
                [8, isAr ? 'الفصل 8 (36–40)' : 'Act VIII (36–40)'],
              ] as const).map(([id, label]) => (
                <button
                  key={String(id)}
                  type="button"
                  onClick={() => setActFilter(id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    actFilter === id
                      ? 'bg-[#111827] text-white font-semibold'
                      : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative w-56">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث في 40 زعيماً...' : 'Search 40 bosses...'}
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827] outline-none focus:border-[#DC2626]"
                />
              </div>
              <span className="text-xs text-[#5B6472] tabular-nums">
                {filteredLevels.length} / {activeCampaign.levels.length}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div className="xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredLevels.map((lv) => {
                const isSelected = lv.levelNumber === selectedLevel.levelNumber;
                const lp = campaignProgress.levels[lv.levelNumber];
                return (
                  <article
                    key={lv.bossId}
                    onClick={() => setSelectedLevelNum(lv.levelNumber)}
                    className={`rounded-xl bg-white border p-3 space-y-2.5 cursor-pointer transition-colors ${
                      isSelected ? 'border-[#DC2626] bg-[#FEF2F2]/40' : 'border-[#E2E5EA] hover:border-[#CBD5E1]'
                    }`}
                  >
                    <CupheadBossThumb level={lv} />
                    <div className="space-y-1">
                      <div className="text-[11px] text-[#5B6472] tabular-nums truncate">
                        <span>{isAr ? `${lv.countryAr} · ${lv.cityAr}` : `${lv.country} · ${lv.city}`}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{isAr ? lv.difficultyLabelAr : lv.difficultyLabel}</span>
                        {lp?.cleared && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span className="text-[#059669] font-semibold">
                              {lp.bestRank}
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-[#111827] truncate">
                        {isAr ? lv.stageTitleAr : lv.stageTitle}
                      </h3>
                      <p className="text-xs text-[#5B6472] truncate">
                        {isAr ? lv.bossNameAr : lv.bossName}
                      </p>
                      <p className="text-[11px] text-[#78716C] line-clamp-2 leading-snug">
                        {isAr ? lv.scenarioSummaryAr : lv.scenarioSummary}
                      </p>
                      <div className="text-[10.5px] text-[#4B5563] leading-snug truncate">
                        <span>{isAr ? lv.worldMonsterThemeAr : lv.worldMonsterTheme}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{isAr ? lv.worldPuzzleTitleAr : lv.worldPuzzleTitle}</span>
                      </div>
                    </div>
                    <div className="pt-1 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#78716C] tabular-nums truncate">
                        HP {lv.maxHp} · {isAr ? lv.worldToolNameAr : lv.worldToolName}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlaying({
                              campaignId: activeCampaign.id,
                              levelIndex: lv.levelNumber - 1,
                              startAtBoss: true,
                            });
                          }}
                          title={isAr ? 'تقييم الوحش مباشرة (خارج اللعبة)' : 'Eval boss directly (outside game)'}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#FEFCE8] hover:bg-[#FEF9C3] border border-dashed border-[#CA8A04] text-[#854D0E] text-[10.5px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3 h-3" />
                          <span>{isAr ? 'تقييم' : 'Eval'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPlaying({
                              campaignId: activeCampaign.id,
                              levelIndex: lv.levelNumber - 1,
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#111827] hover:bg-[#DC2626] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isAr ? 'العب' : 'Play'}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Right: Active Boss Dossier */}
            <aside className="xl:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4 xl:sticky xl:top-20">
              <div className="space-y-2 pb-3 border-b border-[#ECEEF2]">
                <CupheadBossThumb level={selectedLevel} />
                <div className="text-xs text-[#5B6472]">
                  {isAr ? `${selectedLevel.countryAr} · ${selectedLevel.cityAr}` : `${selectedLevel.country} · ${selectedLevel.city}`} ·{' '}
                  {isAr ? `مستوى ${selectedLevel.levelNumber} من ${activeCampaign.levels.length}` : `Stage ${selectedLevel.levelNumber} of ${activeCampaign.levels.length}`}
                </div>
                <h2 className="font-display text-base font-semibold text-[#111827]">
                  {isAr ? selectedLevel.bossNameAr : selectedLevel.bossName}
                </h2>
                <p className="text-xs text-[#5B6472]">
                  {isAr ? selectedLevel.scenarioSummaryAr : selectedLevel.scenarioSummary}
                </p>

                {(() => {
                  const wp = getWorldBiomeProfile(selectedLevel.landmark);
                  const wDef = CUPHEAD_WEAPONS.find((w) => w.id === (selectedLevel.signatureShot ?? wp.signatureShot));
                  const cDef = CUPHEAD_CHARMS.find((ch) => ch.id === (selectedLevel.signatureCharm ?? wp.signatureCharm));
                  return (
                    <div className="rounded-lg bg-[#1C1917] text-[#FFFDF5] p-3 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[#FACC15] font-semibold tabular-nums">
                        <span>HP: {selectedLevel.maxHp}</span>
                        <span>{isAr ? `سرعة: ${selectedLevel.speed}x` : `Speed: ${selectedLevel.speed}x`}</span>
                      </div>
                      <p className="text-[#E7E5E4]">
                        {isAr
                          ? `الوحوش: ${selectedLevel.worldMonsterThemeAr ?? wp.worldMonsterThemeAr} · الفخاخ: ${selectedLevel.worldTrapThemeAr ?? wp.worldTrapThemeAr}`
                          : `Monsters: ${selectedLevel.worldMonsterTheme ?? wp.worldMonsterTheme} · Traps: ${selectedLevel.worldTrapTheme ?? wp.worldTrapTheme}`}
                      </p>
                      <p className="text-[#93C5FD]">
                        {isAr
                          ? `السلاح: ${wDef?.nameAr ?? wp.signatureShot} · الأداة: ${selectedLevel.worldToolNameAr ?? cDef?.nameAr ?? wp.worldToolNameAr}`
                          : `Weapon: ${wDef?.name ?? wp.signatureShot} · Relic Tool: ${selectedLevel.worldToolName ?? cDef?.name ?? wp.worldToolName}`}
                      </p>
                      <p className="text-[#C4B5FD]">
                        {isAr
                          ? `الألغاز: ${selectedLevel.worldPuzzleTitleAr ?? wp.worldPuzzleTitleAr} · المؤثرات: ${selectedLevel.worldVfxLabelAr ?? wp.worldVfxLabelAr}`
                          : `Puzzle: ${selectedLevel.worldPuzzleTitle ?? wp.worldPuzzleTitle} · VFX: ${selectedLevel.worldVfxLabel ?? wp.worldVfxLabel}`}
                      </p>
                      <p className="text-[#E7E5E4]">
                        {isAr
                          ? `الطور 1: ${selectedLevel.attacksPhase1.join('، ')} · الطور 3: ${selectedLevel.attacksPhase3.join('، ')}`
                          : `Phase 1: ${selectedLevel.attacksPhase1.join(', ')} · Phase 3: ${selectedLevel.attacksPhase3.join(', ')}`}
                      </p>
                      <p className="text-[#F472B6] text-[11px]">
                        {isAr
                          ? 'أصب العُقد المرقمة 1→2→3 لفك أقفال الدولة وتعطيل الفخاخ، أو اضغط Space لصد الضربات الوردية!'
                          : 'Hit numbered puzzle nodes 1→2→3 to unlock world seals & disarm traps, or Space to Parry pink shots!'}
                      </p>
                    </div>
                  );
                })()}

                {/* Stage Potions, Energy Drinks & Auto/Optional Upgrade Config */}
                {(() => {
                  const stageDrops = customDropsMap[selectedLevel.levelNumber] ?? [];
                  const lifeCnt = stageDrops.filter((d) => d.kind === 'life_potion').length;
                  const energyCnt = stageDrops.filter((d) => d.kind === 'energy_potion').length;
                  const shrineCnt = stageDrops.filter((d) => d.kind === 'upgrade_shrine').length;
                  return (
                    <div className="rounded-lg border border-[#E2E5EA] bg-[#F8FAFC] p-2.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#111827]">
                          {isAr ? 'مشروبات المرحلة والترقيات' : 'Potions & Upgrades'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setUpgradeMode((m) => (m === 'auto' ? 'optional' : 'auto'))
                          }
                          className={`text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                            upgradeMode === 'auto' ? 'text-[#047857]' : 'text-[#6D28D9]'
                          }`}
                        >
                          {upgradeMode === 'auto'
                            ? isAr
                              ? 'ترقية: آلية'
                              : 'Mode: Auto'
                            : isAr
                              ? 'ترقية: اختيارية'
                              : 'Mode: Optional'}
                        </button>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => addCustomDropToLevel(selectedLevel.levelNumber, 'life_potion')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[10.5px] font-semibold text-[#B91C1C] cursor-pointer whitespace-nowrap"
                        >
                          <Droplet className="w-3 h-3" />
                          <span>{isAr ? `+ عمر (${lifeCnt})` : `+ Life (${lifeCnt})`}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => addCustomDropToLevel(selectedLevel.levelNumber, 'energy_potion')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#A5F3FC] bg-[#ECFEFF] hover:bg-[#CFFAFE] text-[10.5px] font-semibold text-[#0E7490] cursor-pointer whitespace-nowrap"
                        >
                          <Zap className="w-3 h-3" />
                          <span>{isAr ? `+ طاقة (${energyCnt})` : `+ Energy (${energyCnt})`}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => addCustomDropToLevel(selectedLevel.levelNumber, 'upgrade_shrine')}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[10.5px] font-semibold text-[#92400E] cursor-pointer whitespace-nowrap"
                        >
                          <ArrowUpCircle className="w-3 h-3" />
                          <span>{isAr ? `+ ترقية (${shrineCnt})` : `+ Shrine (${shrineCnt})`}</span>
                        </button>
                        {stageDrops.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setCustomDropsMap((prev) => {
                                const next = { ...prev };
                                delete next[selectedLevel.levelNumber];
                                return next;
                              })
                            }
                            className="text-[10.5px] text-[#6B7280] hover:text-[#DC2626] px-1.5 cursor-pointer whitespace-nowrap"
                          >
                            {isAr ? 'مسح' : 'Clear'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setPlaying({
                        campaignId: activeCampaign.id,
                        levelIndex: selectedLevel.levelNumber - 1,
                      })
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>
                      {isAr
                        ? `ابدأ المستوى ${selectedLevel.levelNumber}`
                        : `Play Stage ${selectedLevel.levelNumber}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPlaying({
                        campaignId: activeCampaign.id,
                        levelIndex: selectedLevel.levelNumber - 1,
                        startAtBoss: true,
                      })
                    }
                    title={isAr ? 'زر مالك خاص للتقييم فقط (لا يُصدّر مع اللعبة)' : 'Owner-only evaluation jump (not exported)'}
                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#FEFCE8] hover:bg-[#FEF9C3] border border-dashed border-[#CA8A04] text-[#854D0E] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isAr ? 'تقييم الوحش' : 'Eval Boss'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sendLevelTo2DStudio(selectedLevel.levelNumber)}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    title={isAr ? 'تعديل هذه المرحلة في ستوديو 2D' : 'Edit this stage in 2D Studio'}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>{isAr ? 'ستوديو 2D' : '2D Studio'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPublishableHtml}
                    className="p-2 rounded-lg bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] cursor-pointer"
                    title={isAr ? 'تصدير HTML5 قابل للنشر' : 'Download Publishable HTML5'}
                  >
                    <FileCode2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleExportCampaign}
                    className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer"
                    title={isAr ? 'تصدير JSON' : 'Export 40-Level JSON'}
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 max-h-[420px] overflow-y-auto pr-1">
                <div className="text-xs font-semibold text-[#111827] mb-2">
                  {isAr ? `المستويات الأربعون (1 → ${activeCampaign.levels.length})` : `All ${activeCampaign.levels.length} Boss Stages (1 → ${activeCampaign.levels.length})`}
                </div>
                {activeCampaign.levels.map((lv) => {
                  const lp = campaignProgress.levels[lv.levelNumber];
                  return (
                    <button
                      key={lv.levelNumber}
                      type="button"
                      onClick={() =>
                        setPlaying({
                          campaignId: activeCampaign.id,
                          levelIndex: lv.levelNumber - 1,
                        })
                      }
                      className="w-full text-start rounded-lg border border-[#E2E5EA] hover:border-[#DC2626] hover:bg-[#FEF2F2]/40 px-3 py-2 transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <span className="text-xs font-semibold text-[#111827] truncate">
                        {isAr ? lv.stageTitleAr : lv.stageTitle}
                      </span>
                      <span className="text-[11px] font-code tabular-nums text-[#5B6472] shrink-0">
                        {lp?.cleared ? lp.bestRank || 'Done' : `${lv.maxHp} HP`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* EVENT SPOTLIGHT TAB (Day / Week / Month / Quarter / Half-Year / Year) */}
      {studioTab === 'events' && (
        <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#111827] flex items-center gap-2">
                <Calendar className="w-4.5 h-4.5 text-[#DC2626]" />
                <span>
                  {isAr
                    ? 'شخصية الحدث (اليوم · الأسبوع · الشهر · الثلاثي · السداسي · السنة)'
                    : 'Event Character Spotlight (Day · Week · Month · Quarter · 6 Mo · Year)'}
                </span>
              </h2>
              <p className="text-xs text-[#5B6472]">
                {isAr
                  ? 'ابحث مباشرة في الإنترنت عن أبرز أحداث اليوم أو الأسبوع أو أي موضوع لتتحول فوراً إلى شخصية حدث، أو اختر من الأحداث الجاهزة وأضف حدثك المخصص.'
                  : 'Search the live web for real events to turn them into playable event characters, pick from curated parody highlights, or build your own.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEventCreator((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isAr ? 'أضف حدثاً مخصصاً' : 'Create Custom Event'}</span>
            </button>
          </div>

          {/* 6 Timeframe Selector Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#F0F2F5] p-1 rounded-lg">
            {CUPHEAD_EVENT_TIMEFRAMES.map((tf) => {
              const count = allEvents.filter((e) => e.timeframe === tf.id).length;
              return (
                <button
                  key={tf.id}
                  type="button"
                  onClick={() => {
                    setEventTimeframe(tf.id);
                    if (webSearchResults.length > 0 || webSearchWindowInfo !== null) {
                      void handleWebSearchEvents(undefined, tf.id);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    eventTimeframe === tf.id
                      ? 'bg-white text-[#111827] shadow-sm font-semibold'
                      : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <span>{isAr ? tf.shortLabelAr : tf.shortLabel}</span>
                  <span className="font-code text-[10px] text-[#DC2626] tabular-nums">({count})</span>
                </button>
              );
            })}
          </div>

          {/* Live Web Search Panel for Event Characters */}
          <div className="rounded-xl bg-[#F0F9FF] border border-[#BAE6FD] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-[#0C4A6E]">
                <Globe className="w-4 h-4 text-[#0284C7]" />
                <span>
                  {isAr
                    ? 'البحث الحي في الإنترنت لإضافة شخصية الحدث (أخبار الويب المباشرة)'
                    : 'Search Live Web News to Add Event Characters'}
                </span>
              </div>
              {webSearchResults.length > 0 && (
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={webSearchLoading}
                    onClick={() => void handleWebSearchEvents()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0284C7] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${webSearchLoading ? 'animate-spin' : ''}`} />
                    <span>{isAr ? 'نتائج أخرى جديدة' : 'More Fresh Events'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWebSearchResults([]);
                      setWebSearchSources([]);
                      setWebSearchCategoryFilter('all');
                      setWebSearchWindowInfo(null);
                    }}
                    className="text-[11px] font-medium text-[#0369A1] hover:underline cursor-pointer"
                  >
                    {isAr ? 'مسح النتائج' : 'Clear results'}
                  </button>
                </div>
              )}
            </div>

            {/* Country / Region Filter Bar (All World Countries + Regions + Auto-Detect Player Location) */}
            <div className="flex flex-col md:flex-row md:items-center gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <select
                  aria-label={isAr ? 'اختر المنطقة' : 'Select region'}
                  value={selectedRegionId}
                  onChange={(e) => {
                    const nextRegion = e.target.value as WorldRegionId;
                    setSelectedRegionId(nextRegion);
                    const currentCountry = getCountryByCode(selectedCountryCode);
                    const nextCountry =
                      nextRegion === 'all' || (currentCountry && currentCountry.region === nextRegion)
                        ? selectedCountryCode
                        : 'GLOBAL';
                    setSelectedCountryCode(nextCountry);
                    if (webSearchResults.length > 0 || webSearchWindowInfo !== null) {
                      void handleWebSearchEvents(undefined, undefined, nextRegion, nextCountry);
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#7DD3FC] bg-white text-xs text-[#0C4A6E] font-medium max-w-[200px] cursor-pointer"
                >
                  {WORLD_REGIONS.map((reg) => (
                    <option key={reg.id} value={reg.id}>
                      {isAr ? reg.labelAr : reg.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label={isAr ? 'اختر الدولة' : 'Select country'}
                  value={selectedCountryCode}
                  onChange={(e) => {
                    const nextCode = e.target.value;
                    setSelectedCountryCode(nextCode);
                    const meta = getCountryByCode(nextCode);
                    const nextRegion = meta ? meta.region : selectedRegionId;
                    if (meta) setSelectedRegionId(meta.region);
                    if (webSearchResults.length > 0 || webSearchWindowInfo !== null) {
                      void handleWebSearchEvents(undefined, undefined, nextRegion, nextCode);
                    }
                  }}
                  className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-[#7DD3FC] bg-white text-xs text-[#111827] cursor-pointer"
                >
                  <option value="GLOBAL">
                    {selectedRegionId === 'all'
                      ? isAr
                        ? '🌍 كل دول العالم'
                        : '🌍 All Countries (Worldwide)'
                      : isAr
                        ? `🌍 كل دول ${getRegionMeta(selectedRegionId).labelAr}`
                        : `🌍 All of ${getRegionMeta(selectedRegionId).label}`}
                  </option>
                  {filteredCountries.map((c) => (
                    <option key={c.code} value={c.code}>
                      {getCountryFlag(c.code)} {isAr ? c.nameAr : c.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={detectingLocation}
                onClick={() => void handleDetectMyLocation()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#E0F2FE] border border-[#0284C7] text-[#0284C7] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {detectingLocation ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <MapPin className="w-3.5 h-3.5" />
                )}
                <span>{isAr ? 'تحديد موقعي' : 'Detect My Location'}</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleWebSearchEvents();
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                <input
                  type="text"
                  value={webSearchQuery}
                  onChange={(e) => setWebSearchQuery(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ابحث عن حدث أو شخصية (مثلاً: رونالدو، ميسي، حفل، علم، أو اتركه فارغاً لأبرز أحداث الفترة)...'
                      : 'Search a person or event (e.g., Ronaldo, Messi, science, concert, or leave blank for top highlights)...'
                  }
                  className="w-full ps-8 pe-3 py-2 rounded-lg border border-[#7DD3FC] bg-white text-xs text-[#111827] placeholder:text-[#64748B]"
                />
              </div>
              <button
                type="submit"
                disabled={webSearchLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                {webSearchLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Globe className="w-3.5 h-3.5" />
                )}
                <span>
                  {webSearchLoading
                    ? isAr
                      ? 'جاري البحث...'
                      : 'Searching...'
                    : isAr
                      ? 'بحث في النت'
                      : 'Search Web'}
                </span>
              </button>
            </form>

            {webSearchError && (
              <div className="rounded-lg bg-[#FEF2F2] border border-[#FECACA] px-3 py-2 text-xs text-[#991B1B]">
                {webSearchError}
              </div>
            )}

            {webSearchResults.length > 0 && (() => {
              const catOrder: Array<{
                id: string;
                label: string;
                labelAr: string;
                accent: string;
              }> = [
                { id: 'politicians', label: 'Politicians', labelAr: 'السياسيون', accent: '#1E3A8A' },
                { id: 'sports', label: 'Athletes', labelAr: 'الرياضيون', accent: '#DC2626' },
                { id: 'music', label: 'Artists & Music', labelAr: 'الفنانون والموسيقى', accent: '#9333EA' },
                { id: 'science', label: 'Science & Tech', labelAr: 'العلماء والتقنية', accent: '#0284C7' },
                { id: 'cartoon', label: 'Entertainment & Culture', labelAr: 'الترفيه والثقافة', accent: '#D97706' },
                { id: 'world', label: 'World & Highlights', labelAr: 'أحداث عامة', accent: '#334155' },
              ];
              const resolveCat = (ev: CupheadEventSpec) =>
                ev.eventCategory || getCupheadHeroMeta(ev.heroStyle).category || 'world';
              const grouped = catOrder
                .map((cat) => ({
                  ...cat,
                  items: webSearchResults.filter((ev) => resolveCat(ev) === cat.id),
                }))
                .filter((g) => g.items.length > 0);
              const visibleGroups =
                webSearchCategoryFilter === 'all'
                  ? grouped
                  : grouped.filter((g) => g.id === webSearchCategoryFilter);

              return (
                <div className="space-y-3 pt-1">
                  {webSearchWindowInfo && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#0369A1] bg-[#E0F2FE]/70 rounded-md px-3 py-1.5">
                      <span>
                        {isAr
                          ? `${webSearchWindowInfo.locationLabelAr ? `${webSearchWindowInfo.locationLabelAr} · ` : ''}الفترة: ${webSearchWindowInfo.labelAr} · معروض ${webSearchResults.length} من أصل ${webSearchWindowInfo.total} حدث`
                          : `${webSearchWindowInfo.locationLabel ? `${webSearchWindowInfo.locationLabel} · ` : ''}Window: ${webSearchWindowInfo.label} · Showing ${webSearchResults.length} of ${webSearchWindowInfo.total} stories`}
                      </span>
                      <span className="font-code font-semibold tabular-nums">
                        {isAr ? `دفعة #${webSearchWindowInfo.batch}` : `Batch #${webSearchWindowInfo.batch}`}
                      </span>
                    </div>
                  )}

                  {/* Category Filter Tabs (Politicians, Athletes, Artists, Science, etc.) */}
                  {grouped.length > 1 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setWebSearchCategoryFilter('all')}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                          webSearchCategoryFilter === 'all'
                            ? 'bg-[#0284C7] text-white'
                            : 'bg-white border border-[#BAE6FD] text-[#0C4A6E] hover:bg-[#E0F2FE]'
                        }`}
                      >
                        {isAr ? `الكل (${webSearchResults.length})` : `All (${webSearchResults.length})`}
                      </button>
                      {grouped.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setWebSearchCategoryFilter(g.id)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition-colors ${
                            webSearchCategoryFilter === g.id
                              ? 'text-white'
                              : 'bg-white border border-[#BAE6FD] text-[#0C4A6E] hover:bg-[#E0F2FE]'
                          }`}
                          style={
                            webSearchCategoryFilter === g.id
                              ? { backgroundColor: g.accent }
                              : undefined
                          }
                        >
                          {isAr ? `${g.labelAr} (${g.items.length})` : `${g.label} (${g.items.length})`}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Grouped Sections */}
                  <div className="space-y-4">
                    {visibleGroups.map((group) => (
                      <div key={group.id} className="space-y-2">
                        <div className="flex items-center gap-2 border-b border-[#BAE6FD] pb-1">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: group.accent }}
                          />
                          <h5 className="text-xs font-bold text-[#0F172A]">
                            {isAr ? group.labelAr : group.label}
                          </h5>
                          <span className="text-[10px] font-code font-semibold text-[#475569] tabular-nums">
                            ({group.items.length})
                          </span>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                          {group.items.map((ev) => {
                            const heroMeta = getCupheadHeroMeta(ev.heroStyle);
                            const alreadySaved = customEvents.some((c) => c.id === ev.id);
                            return (
                              <div
                                key={ev.id}
                                className="rounded-lg bg-white border border-[#7DD3FC] p-3.5 flex flex-col justify-between gap-2.5"
                              >
                                <div className="space-y-2">
                                  <div className="flex items-start gap-2.5">
                                    <CupheadHeroAvatar heroStyle={ev.heroStyle} size={42} />
                                    <div className="min-w-0">
                                      <div className="text-[10px] font-semibold truncate" style={{ color: group.accent }}>
                                        {isAr ? heroMeta.nameAr : heroMeta.name}
                                      </div>
                                      <h4 className="text-xs font-bold text-[#111827] leading-snug">
                                        {isAr ? ev.headlineAr : ev.headline}
                                      </h4>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-[#475569] leading-relaxed">
                                    {isAr ? ev.summaryAr : ev.summary}
                                  </p>
                                  <div className="text-[10px] text-[#334155] border-t border-[#E2E8F0] pt-1.5 space-y-0.5">
                                    <div className="truncate">
                                      {isAr
                                        ? `العالم: ${ev.worldLabelAr || getWorldThemeMeta(resolveEventWorldTheme(ev)).labelAr} · الوحش: ${ev.bossNameAr || getBossThemeMeta(resolveEventBossTheme(ev)).labelAr}`
                                        : `World: ${ev.worldLabel || getWorldThemeMeta(resolveEventWorldTheme(ev)).label} · Boss: ${ev.bossName || getBossThemeMeta(resolveEventBossTheme(ev)).label}`}
                                    </div>
                                    <div className="truncate text-[#475569]">
                                      {isAr
                                        ? `${ev.weaponLabelAr} · ضد ${ev.villainLabelAr} · ${ev.obstacleLabelAr} · ${ev.soundLabelAr || getSoundThemeMeta(resolveEventSoundTheme(ev)).labelAr}`
                                        : `${ev.weaponLabel} · vs ${ev.villainLabel} · ${ev.obstacleLabel} · ${ev.soundLabel || getSoundThemeMeta(resolveEventSoundTheme(ev)).label}`}
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => handleSaveWebEvent(ev, true)}
                                    className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[11px] font-semibold cursor-pointer"
                                  >
                                    <Play className="w-3 h-3 fill-current" />
                                    <span>{isAr ? 'أضف والعب' : 'Add & Play'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleSaveWebEvent(ev, false)}
                                    className="px-2.5 py-1.5 rounded-md bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0C4A6E] text-[11px] font-semibold cursor-pointer"
                                  >
                                    {alreadySaved
                                      ? isAr
                                        ? 'مضاف'
                                        : 'Added'
                                      : isAr
                                        ? 'إضافة'
                                        : 'Add'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                {webSearchSources.length > 0 && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#0C4A6E] pt-1">
                    <span className="font-semibold">
                      {isAr ? 'المصادر:' : 'Sources:'}
                    </span>
                    {webSearchSources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#0369A1] hover:underline max-w-[220px] truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{src.title || src.url}</span>
                      </a>
                    ))}
                  </div>
                )}
              </div>
              );
            })()}
          </div>

          {/* Custom Event Creator Panel */}
          {showEventCreator && (
            <div className="rounded-xl bg-[#F8FAFC] border border-[#D8DCE3] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <CupheadHeroAvatar heroStyle={newEventHero} size={42} />
                  <h3 className="text-xs font-bold text-[#111827]">
                    {isAr ? 'إنشاء حدث جديد مخصص (يُحفظ محلياً)' : 'New Custom Event (Saved Locally)'}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const matched = suggestThemeFromTopicText(newEventTitle.trim() || 'world event');
                      setNewEventHero(matched.heroStyle);
                      setNewEventWeapon(matched.weaponSkin);
                      setNewEventVillain(matched.villainSkin);
                      setNewEventObstacle(matched.obstacleSkin);
                      setNewEventWorld(matched.worldTheme);
                      setNewEventBoss(matched.bossTheme);
                      setNewEventSound(matched.soundTheme);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#93C5FD] text-[#1D4ED8] text-[11px] font-semibold cursor-pointer"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>{isAr ? 'تخصيص تلقائي حسب الموضوع' : 'Auto-Match All 7 From Topic'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEventCreator(false)}
                    className="text-xs text-[#5B6472] hover:text-[#111827] cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'عنوان الحدث' : 'Event Headline'}
                  </span>
                  <input
                    type="text"
                    value={newEventTitle}
                    onChange={(e) => setNewEventTitle(e.target.value)}
                    placeholder={isAr ? 'مثال: هدف عالمي في الدقيقة 90 أو دونالد ترامب' : 'e.g., 90th-Minute Goal or Donald Trump'}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'الفترة الزمنية' : 'Timeframe'}
                  </span>
                  <select
                    value={newEventTimeframe}
                    onChange={(e) => setNewEventTimeframe(e.target.value as CupheadEventTimeframe)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_EVENT_TIMEFRAMES.map((tf) => (
                      <option key={tf.id} value={tf.id}>
                        {isAr ? tf.labelAr : tf.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'البطل الرئيسي (يتكيّف الباقي تلقائياً)' : 'Main Hero (Auto-Adapts Rest)'}
                  </span>
                  <select
                    value={newEventHero}
                    onChange={(e) => {
                      const nextHero = e.target.value as CupheadHeroStyle;
                      setNewEventHero(nextHero);
                      const matched = suggestThemeForCharacterAndTopic(nextHero, newEventTitle.trim());
                      setNewEventWeapon(matched.weaponSkin);
                      setNewEventVillain(matched.villainSkin);
                      setNewEventObstacle(matched.obstacleSkin);
                      setNewEventWorld(matched.worldTheme);
                      setNewEventBoss(matched.bossTheme);
                      setNewEventSound(matched.soundTheme);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_HERO_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                      <optgroup key={cat.id} label={isAr ? cat.labelAr : cat.label}>
                        {CUPHEAD_HERO_ROSTER.filter((h) => h.category === cat.id).map((h) => (
                          <option key={h.id} value={h.id}>
                            {isAr ? h.nameAr : h.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'شكل السلاح / القذيفة' : 'Weapon Skin'}
                  </span>
                  <select
                    value={newEventWeapon}
                    onChange={(e) => setNewEventWeapon(e.target.value as CupheadEventWeaponSkin)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_WEAPON_SKINS.map((w) => (
                      <option key={w.id} value={w.id}>
                        {isAr ? w.labelAr : w.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'شكل الأشرار على المسار' : 'Villain Skin'}
                  </span>
                  <select
                    value={newEventVillain}
                    onChange={(e) => setNewEventVillain(e.target.value as CupheadEventVillainSkin)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_VILLAIN_SKINS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {isAr ? v.labelAr : v.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'شكل العقبات والفخاخ' : 'Obstacle Skin'}
                  </span>
                  <select
                    value={newEventObstacle}
                    onChange={(e) => setNewEventObstacle(e.target.value as CupheadEventObstacleSkin)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_OBSTACLE_SKINS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {isAr ? o.labelAr : o.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'العالم والخلفية' : 'World & Backdrop'}
                  </span>
                  <select
                    value={newEventWorld}
                    onChange={(e) => setNewEventWorld(e.target.value as CupheadEventWorldTheme)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_WORLD_THEMES.map((w) => (
                      <option key={w.id} value={w.id}>
                        {isAr ? w.labelAr : w.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'الوحش النهائي العملاق' : 'Giant Final Boss'}
                  </span>
                  <select
                    value={newEventBoss}
                    onChange={(e) => setNewEventBoss(e.target.value as CupheadEventBossTheme)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_BOSS_THEMES.map((b) => (
                      <option key={b.id} value={b.id}>
                        {isAr ? b.labelAr : b.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">
                    {isAr ? 'طابع الأصوات والموسيقى' : 'Audio & SFX Theme'}
                  </span>
                  <select
                    value={newEventSound}
                    onChange={(e) => setNewEventSound(e.target.value as CupheadEventSoundTheme)}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                  >
                    {CUPHEAD_SOUND_THEMES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {isAr ? s.labelAr : s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-[11px] font-medium text-[#5B6472]">
                  {isAr ? 'وصف قصير (اختياري)' : 'Short Description (optional)'}
                </span>
                <input
                  type="text"
                  value={newEventSummary}
                  onChange={(e) => setNewEventSummary(e.target.value)}
                  placeholder={isAr ? 'صف المواجهة الطريفة باختصار...' : 'Briefly describe this fun matchup...'}
                  className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
                />
              </label>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleCreateCustomEvent}
                  disabled={!newEventTitle.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{isAr ? 'حفظ وتفعيل الحدث' : 'Save & Activate Event'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Event Cards Grid for Active Timeframe */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {allEvents
              .filter((ev) => ev.timeframe === eventTimeframe)
              .map((ev) => {
                const heroMeta = getCupheadHeroMeta(ev.heroStyle);
                const isSelected = activeEventId === ev.id;
                return (
                  <article
                    key={ev.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isSelected
                        ? 'bg-[#FEFCE8] border-[#CA8A04] shadow-sm'
                        : 'bg-[#F8FAFC] border-[#E2E5EA] hover:border-[#94A3B8]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CupheadHeroAvatar heroStyle={ev.heroStyle} size={50} />
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-[#DC2626] truncate">
                              {isAr ? heroMeta.nameAr : heroMeta.name}
                              {ev.custom && (isAr ? ' · مخصص' : ' · Custom')}
                            </div>
                            <h3 className="text-sm font-bold text-[#111827] leading-snug">
                              {isAr ? ev.headlineAr : ev.headline}
                            </h3>
                          </div>
                        </div>
                        {ev.custom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomEvent(ev.id)}
                            className="p-1.5 rounded-md text-[#B91C1C] hover:bg-[#FEE2E2] cursor-pointer shrink-0"
                            title={isAr ? 'حذف الحدث' : 'Delete custom event'}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-[#4B5563] leading-relaxed">
                        {isAr ? ev.summaryAr : ev.summary}
                      </p>

                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-[#E2E5EA] text-[11px]">
                        <div className="min-w-0">
                          <div className="text-[#6B7280]">{isAr ? 'العالم' : 'World'}</div>
                          <div className="font-semibold text-[#0F766E] truncate">
                            {isAr
                              ? ev.worldLabelAr || getWorldThemeMeta(resolveEventWorldTheme(ev)).labelAr
                              : ev.worldLabel || getWorldThemeMeta(resolveEventWorldTheme(ev)).label}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[#6B7280]">{isAr ? 'الوحش' : 'Boss'}</div>
                          <div className="font-semibold text-[#B91C1C] truncate">
                            {isAr
                              ? ev.bossNameAr || getBossThemeMeta(resolveEventBossTheme(ev)).labelAr
                              : ev.bossName || getBossThemeMeta(resolveEventBossTheme(ev)).label}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[#6B7280]">{isAr ? 'الصوت' : 'Audio'}</div>
                          <div className="font-semibold text-[#4338CA] truncate">
                            {isAr
                              ? ev.soundLabelAr || getSoundThemeMeta(resolveEventSoundTheme(ev)).labelAr
                              : ev.soundLabel || getSoundThemeMeta(resolveEventSoundTheme(ev)).label}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[#6B7280]">{isAr ? 'السلاح' : 'Weapon'}</div>
                          <div className="font-semibold text-[#111827] truncate">
                            {isAr ? ev.weaponLabelAr : ev.weaponLabel}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[#6B7280]">{isAr ? 'الأشرار' : 'Villains'}</div>
                          <div className="font-semibold text-[#111827] truncate">
                            {isAr ? ev.villainLabelAr : ev.villainLabel}
                          </div>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[#6B7280]">{isAr ? 'العقبات' : 'Obstacles'}</div>
                          <div className="font-semibold text-[#111827] truncate">
                            {isAr ? ev.obstacleLabelAr : ev.obstacleLabel}
                          </div>
                        </div>
                      </div>
                      {ev.sources && ev.sources.length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-[#0369A1]">
                          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          {ev.sources.slice(0, 2).map((src) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:underline truncate max-w-[140px]"
                            >
                              {src.title || src.url}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleActivateEvent(ev, true)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>{isAr ? 'العب الحدث' : 'Play Event'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleActivateEvent(ev, false)}
                        className={`px-3 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${
                          isSelected
                            ? 'bg-[#CA8A04] border-[#A16207] text-white'
                            : 'bg-white border-[#D8DCE3] text-[#111827] hover:bg-[#F3F4F6]'
                        }`}
                      >
                        {isSelected ? (isAr ? 'مفعّل' : 'Active') : (isAr ? 'تفعيل' : 'Activate')}
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        </div>
      )}
    </section>
  );
}
