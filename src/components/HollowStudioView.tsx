import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileCode2,
  Globe,
  Layers,
  Loader2,
  MapPin,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  Workflow,
  X,
} from 'lucide-react';
import {
  CUPHEAD_HERO_CATEGORIES,
  CUPHEAD_HERO_ROSTER,
  getCupheadHeroMeta,
} from '../data/cupheadCatalog';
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
} from '../data/cupheadEvents';
import {
  resolveHollowTopicTheme,
  suggestThemeForCharacterAndTopic,
  suggestThemeFromTopicText,
} from '../data/hollowTopicTheme';
import {
  CupheadEventBossTheme,
  CupheadEventObstacleSkin,
  CupheadEventSoundTheme,
  CupheadEventSource,
  CupheadEventSpec,
  CupheadEventTimeframe,
  CupheadEventVillainSkin,
  CupheadEventWeaponSkin,
  CupheadEventWorldTheme,
  CupheadHeroStyle,
  CupheadShotType,
} from '../types/cuphead';
import {
  detectCountryCodeFromBrowser,
  getCountryByCode,
  getCountryFlag,
  getRegionMeta,
  WORLD_COUNTRIES,
  WORLD_REGIONS,
  WorldRegionId,
} from '../data/worldRegions';
import {
  buildDefaultHollowStory,
  getHollowLevelLoadout,
  HOLLOW_CHARMS,
  HOLLOW_DIFFICULTIES,
  HOLLOW_EDITIONS_CATALOG,
  HOLLOW_NAILS,
  HOLLOW_SKINS,
  HOLLOW_SPELLS,
  HOLLOW_STORY_PRESETS,
  HollowStoryPreset,
  synthesizeCustomHollowEdition,
} from '../data/hollowCatalog';
import {
  buildPublishableHollowHtml,
  consumePendingHollowLaunch,
  CUSTOM_HOLLOW_EDITIONS_KEY,
  HOLLOW_PROGRESS_KEY,
  HOLLOW_STORIES_KEY,
  saveGeneratedHollowGame,
} from '../data/hollowWorkflows';
import {
  HollowCharmId,
  HollowDifficulty,
  HollowGameEdition,
  HollowKnightSkin,
  HollowNailStyle,
  HollowProgress,
  HollowSpellId,
  HollowStoryBeat,
  HollowStoryScenario,
} from '../types/hollow';
import { Language, WorkspaceTab } from '../types/forge';
import { HollowBossThumb, HollowCharacterIcon } from './HollowArtwork';
import { CupheadHeroAvatar } from './CupheadHeroSprites';
import { HollowCanvasEngine } from './HollowCanvasEngine';

type StudioTab = 'stages' | 'events' | 'story' | 'publish';

const HOLLOW_CUSTOM_EVENTS_KEY = 'hollow-custom-events-v1';
const HOLLOW_ACTIVE_EVENT_KEY = 'hollow-active-event-id-v1';
const HOLLOW_EVENT_LOC_KEY = 'hollow-event-loc-v1';

function mapEventToHollowSkin(ev: CupheadEventSpec): HollowKnightSkin {
  const cat = ev.eventCategory || getCupheadHeroMeta(ev.heroStyle).category;
  if (cat === 'sports') return 'hornet_crimson';
  if (cat === 'politicians') return 'pure_vessel';
  if (cat === 'music' || cat === 'cartoon') return 'crystal_knight';
  if (cat === 'science') return 'shadow_lord';
  return 'vessel_pale';
}

function loadHollowCustomEvents(): CupheadEventSpec[] {
  try {
    const raw = window.localStorage.getItem(HOLLOW_CUSTOM_EVENTS_KEY);
    return raw ? (JSON.parse(raw) as CupheadEventSpec[]) : [];
  } catch {
    return [];
  }
}

function loadHollowActiveEventId(): string | null {
  try {
    return window.localStorage.getItem(HOLLOW_ACTIVE_EVENT_KEY) || null;
  } catch {
    return null;
  }
}

function loadHollowLocationPref(): { regionId: WorldRegionId; countryCode: string } {
  try {
    const raw = window.localStorage.getItem(HOLLOW_EVENT_LOC_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { regionId?: WorldRegionId; countryCode?: string };
      if (parsed.regionId && parsed.countryCode) {
        return { regionId: parsed.regionId, countryCode: parsed.countryCode };
      }
    }
  } catch {
    // ignore
  }
  const detected = detectCountryCodeFromBrowser();
  const meta = detected ? getCountryByCode(detected) : undefined;
  return meta ? { regionId: meta.region, countryCode: meta.code } : { regionId: 'all', countryCode: 'GLOBAL' };
}

function loadProgress(): Record<string, HollowProgress> {
  try {
    const raw = window.localStorage.getItem(HOLLOW_PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, HollowProgress>) : {};
  } catch {
    return {};
  }
}

function loadCustomEditions(): HollowGameEdition[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_HOLLOW_EDITIONS_KEY);
    return raw ? (JSON.parse(raw) as HollowGameEdition[]) : [];
  } catch {
    return [];
  }
}

function loadStoryOverrides(): Record<string, HollowStoryScenario> {
  try {
    const raw = window.localStorage.getItem(HOLLOW_STORIES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, HollowStoryScenario>) : {};
  } catch {
    return {};
  }
}

export function HollowStudioView({
  language,
  onNavigateTab,
}: {
  language: Language;
  onNavigateTab?: (tab: WorkspaceTab) => void;
}) {
  const isAr = language === 'ar';
  const [customEditions, setCustomEditions] = useState<HollowGameEdition[]>(loadCustomEditions);
  const [progressMap, setProgressMap] = useState<Record<string, HollowProgress>>(loadProgress);
  const [storyOverrides, setStoryOverrides] = useState<Record<string, HollowStoryScenario>>(loadStoryOverrides);

  const allEditions = useMemo(
    () => [...customEditions, ...HOLLOW_EDITIONS_CATALOG],
    [customEditions]
  );

  const [editionId, setEditionId] = useState<string>(HOLLOW_EDITIONS_CATALOG[0].id);
  const activeEdition = allEditions.find((e) => e.id === editionId) ?? allEditions[0];

  const [studioTab, setStudioTab] = useState<StudioTab>('stages');
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);
  const [startAtBoss, setStartAtBoss] = useState(false);
  const [regionFilter, setRegionFilter] = useState<'all' | 1 | 2 | 3 | 4 | 5>('all');
  const [search, setSearch] = useState('');

  // Loadout
  const [skin, setSkin] = useState<HollowKnightSkin>('vessel_pale');
  const [nail, setNail] = useState<HollowNailStyle>('old_nail');
  const [spell, setSpell] = useState<HollowSpellId>('vengeful_spirit');
  const [charms, setCharms] = useState<HollowCharmId[]>(['quick_slash', 'soul_catcher']);
  const [difficulty, setDifficulty] = useState<HollowDifficulty>('knight');

  // Custom edition generator & publish preview
  const [customPrompt, setCustomPrompt] = useState('');
  const [notice, setNotice] = useState('');
  const [showPublishPreview, setShowPublishPreview] = useState(false);

  // Full Web Event Search & Spotlight (shared search pipeline with Cuphead 40)
  const [customEvents, setCustomEvents] = useState<CupheadEventSpec[]>(loadHollowCustomEvents);
  const [activeEventId, setActiveEventId] = useState<string | null>(loadHollowActiveEventId);
  const [eventTimeframe, setEventTimeframe] = useState<CupheadEventTimeframe>('day');
  const [selectedRegionId, setSelectedRegionId] = useState<WorldRegionId>(() => loadHollowLocationPref().regionId);
  const [selectedCountryCode, setSelectedCountryCode] = useState<string>(() => loadHollowLocationPref().countryCode);
  const [detectingLocation, setDetectingLocation] = useState(false);
  const [webSearchQuery, setWebSearchQuery] = useState('');
  const [webSearchLoading, setWebSearchLoading] = useState(false);
  const [webSearchError, setWebSearchError] = useState('');
  const [webSearchResults, setWebSearchResults] = useState<CupheadEventSpec[]>([]);
  const [webSearchSources, setWebSearchSources] = useState<CupheadEventSource[]>([]);
  const [webSearchCategoryFilter, setWebSearchCategoryFilter] = useState<string>('all');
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

  // Custom Topic Builder (all 7 elements according to topic)
  const [showTopicCreator, setShowTopicCreator] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicSummary, setNewTopicSummary] = useState('');
  const [newTopicTimeframe, setNewTopicTimeframe] = useState<CupheadEventTimeframe>('day');
  const [newTopicHero, setNewTopicHero] = useState<CupheadHeroStyle>('cristiano_ronaldo');
  const [newTopicSound, setNewTopicSound] = useState<CupheadEventSoundTheme>('stadium_crowd');
  const [newTopicVillain, setNewTopicVillain] = useState<CupheadEventVillainSkin>('rival_players');
  const [newTopicObstacle, setNewTopicObstacle] = useState<CupheadEventObstacleSkin>('goal_nets');
  const [newTopicWeapon, setNewTopicWeapon] = useState<CupheadEventWeaponSkin>('soccer_ball');
  const [newTopicWorld, setNewTopicWorld] = useState<CupheadEventWorldTheme>('stadium_arena');
  const [newTopicBoss, setNewTopicBoss] = useState<CupheadEventBossTheme>('goalkeeper_titan');

  // Active character likeness & full 7-element theme
  const [selectedHeroStyle, setSelectedHeroStyle] = useState<CupheadHeroStyle | null>(null);
  const [heroCategoryFilter, setHeroCategoryFilter] = useState<string>('all');

  const allEvents = useMemo(
    () => [...customEvents, ...CUPHEAD_FEATURED_EVENTS],
    [customEvents]
  );
  const activeEvent = useMemo(
    () => allEvents.find((e) => e.id === activeEventId) ?? null,
    [allEvents, activeEventId]
  );
  const activeResolvedTopic = useMemo(
    () =>
      activeEvent || selectedHeroStyle
        ? resolveHollowTopicTheme(
            activeEvent,
            activeEdition.levels[playingIdx ?? 0] ?? activeEdition.levels[0],
            selectedHeroStyle
          )
        : null,
    [activeEvent, selectedHeroStyle, activeEdition.levels, playingIdx]
  );
  const filteredCountries = useMemo(() => {
    const base =
      selectedRegionId === 'all'
        ? WORLD_COUNTRIES
        : WORLD_COUNTRIES.filter((c) => c.region === selectedRegionId);
    return [...base].sort((a, b) =>
      isAr ? a.nameAr.localeCompare(b.nameAr, 'ar') : a.name.localeCompare(b.name, 'en')
    );
  }, [selectedRegionId, isAr]);

  // Add-new Story Beat state
  const [newBeatLevel, setNewBeatLevel] = useState<number>(1);
  const [newBeatTitle, setNewBeatTitle] = useState('');
  const [newBeatSpeaker, setNewBeatSpeaker] = useState('');
  const [newBeatDialogue, setNewBeatDialogue] = useState('');
  const [newBeatObjective, setNewBeatObjective] = useState('');

  // Story state
  const activeStory: HollowStoryScenario =
    storyOverrides[activeEdition.id] ?? activeEdition.story;

  // Consume launches coming from Workflow Library or End-to-End Production Line
  useEffect(() => {
    const pending = consumePendingHollowLaunch();
    if (!pending) return;
    const latest = loadCustomEditions();
    setCustomEditions(latest);
    const found = [...latest, ...HOLLOW_EDITIONS_CATALOG].find((e) => e.id === pending.editionId);
    if (found) {
      setEditionId(found.id);
      setSkin(found.defaultSkin);
      setNotice(
        isAr
          ? `تم فتح النسخة المولّدة من خط الإنتاج: ${found.titleAr}`
          : `Opened generated edition from pipeline: ${found.title}`
      );
      if (pending.autoPlayIndex !== null) setPlayingIdx(pending.autoPlayIndex);
    }
  }, [isAr]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HOLLOW_PROGRESS_KEY, JSON.stringify(progressMap));
    } catch {
      // ignore
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_HOLLOW_EDITIONS_KEY, JSON.stringify(customEditions));
    } catch {
      // ignore
    }
  }, [customEditions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HOLLOW_STORIES_KEY, JSON.stringify(storyOverrides));
    } catch {
      // ignore
    }
  }, [storyOverrides]);

  useEffect(() => {
    try {
      window.localStorage.setItem(HOLLOW_CUSTOM_EVENTS_KEY, JSON.stringify(customEvents));
    } catch {
      // ignore
    }
  }, [customEvents]);

  useEffect(() => {
    try {
      if (activeEventId) window.localStorage.setItem(HOLLOW_ACTIVE_EVENT_KEY, activeEventId);
      else window.localStorage.removeItem(HOLLOW_ACTIVE_EVENT_KEY);
    } catch {
      // ignore
    }
  }, [activeEventId]);

  useEffect(() => {
    if (activeEvent) {
      setSelectedHeroStyle(activeEvent.heroStyle);
    }
  }, [activeEvent]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        HOLLOW_EVENT_LOC_KEY,
        JSON.stringify({ regionId: selectedRegionId, countryCode: selectedCountryCode })
      );
    } catch {
      // ignore
    }
  }, [selectedRegionId, selectedCountryCode]);

  const editionProgress: HollowProgress = progressMap[activeEdition.id] ?? {
    totalGeo: 0,
    records: {},
  };
  const clearedCount = Object.values(editionProgress.records).filter((r) => r.cleared).length;

  const usedNotches = charms.reduce(
    (sum, id) => sum + (HOLLOW_CHARMS.find((c) => c.id === id)?.notches ?? 0),
    0
  );
  const MAX_NOTCHES = 6;

  const toggleCharm = (id: HollowCharmId) => {
    if (charms.includes(id)) {
      setCharms(charms.filter((c) => c !== id));
      return;
    }
    const cost = HOLLOW_CHARMS.find((c) => c.id === id)?.notches ?? 2;
    if (usedNotches + cost > MAX_NOTCHES) {
      setNotice(isAr ? 'تحتاج لتفريغ خانات تعاويذ أولاً (الحد 6).' : 'Free up Charm Notches first (max 6).');
      return;
    }
    setCharms([...charms, id]);
    setNotice('');
  };

  const selectHeroShell = (nextSkin: HollowKnightSkin, levelNum = 1) => {
    setSkin(nextSkin);
    const targetLevel = activeEdition.levels.find((l) => l.levelNumber === levelNum) ?? activeEdition.levels[0];
    if (targetLevel) {
      const loadout = getHollowLevelLoadout(targetLevel.levelNumber, targetLevel.biome, nextSkin);
      setNail(loadout.nail);
      setSpell(loadout.spell);
      setCharms(loadout.charms);
    }
  };

  const handleSelectIconicHero = (heroId: CupheadHeroStyle | null) => {
    setActiveEventId(null);
    setSelectedHeroStyle(heroId);
    if (!heroId) {
      setNotice(isAr ? 'تم اختيار الفارس الكلاسيكي الأصلي.' : 'Selected classic Hollow Knight shell.');
      return;
    }
    const meta = getCupheadHeroMeta(heroId);
    const skinForCat: HollowKnightSkin =
      meta.category === 'sports'
        ? 'hornet_crimson'
        : meta.category === 'politicians'
          ? 'pure_vessel'
          : meta.category === 'music' || meta.category === 'cartoon'
            ? 'crystal_knight'
            : meta.category === 'science'
              ? 'shadow_lord'
              : 'vessel_pale';
    selectHeroShell(skinForCat, (playingIdx ?? 0) + 1);
    setNotice(
      isAr
        ? `تم اختيار الشخصية (${meta.nameAr}) وتكييف السلاح والأعداء والعالم والوحش النهائي تلقائياً.`
        : `Selected ${meta.name} — weapon, enemies, world, traps, and final boss adapted automatically.`
    );
  };

  const handleActivateEvent = (ev: CupheadEventSpec, launchNow = false, jumpBoss = false) => {
    setActiveEventId(ev.id);
    setSelectedHeroStyle(ev.heroStyle);
    const nextSkin = mapEventToHollowSkin(ev);
    selectHeroShell(nextSkin, (playingIdx ?? 0) + 1);
    setNotice(
      isAr
        ? `تم تفعيل شخصية الحدث في هولو 20: ${ev.headlineAr}`
        : `Activated Event Spotlight in Hollow 20: ${ev.headline}`
    );
    if (launchNow) {
      setStartAtBoss(jumpBoss);
      setPlayingIdx((prev) => prev ?? 0);
    }
  };

  const handleClearEvent = () => {
    setActiveEventId(null);
    setSelectedHeroStyle(null);
    setNotice(isAr ? 'تم إلغاء ثيم الحدث والعودة للوضع الكلاسيكي.' : 'Cleared event theme and returned to classic mode.');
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
      if (!resp.ok) throw new Error(data.error || `HTTP ${resp.status}`);

      const found = Array.isArray(data.events) ? data.events : [];
      const srcs = Array.isArray(data.sources) ? data.sources : [];
      setWebSearchResults(found);
      setWebSearchSources(srcs);
      setWebSearchCategoryFilter('all');
      setWebSearchRotationMap((prev) => ({ ...prev, [key]: nextRotation }));

      const newUrls = found.map((ev) => ev.sources?.[0]?.url).filter((u): u is string => Boolean(u));
      const overlapsAll = newUrls.length > 0 && newUrls.every((u) => prevSeenUrls.includes(u));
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
            : 'No matching events found. Try another query.'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setWebSearchError(isAr ? `تعذر البحث في الإنترنت: ${msg}` : `Web search failed: ${msg}`);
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
        // fallback to browser detection
      }
      if (detectedCode) {
        const country = getCountryByCode(detectedCode);
        if (country) {
          setSelectedRegionId(country.region);
          setSelectedCountryCode(country.code);
          setNotice(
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
      setNotice(
        isAr
          ? 'تعذر تحديد الدولة تلقائياً؛ اختر دولتك أو منطقتك من القائمة.'
          : 'Could not auto-detect country; please select a country or region from the dropdown.'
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
    setCustomEvents((prev) => (prev.some((x) => x.id === uniqueEv.id) ? prev : [uniqueEv, ...prev]));
    setEventTimeframe(uniqueEv.timeframe);
    handleActivateEvent(uniqueEv, playNow);
  };

  const handleAutoMatchTopic = (titleOverride?: string, heroOverride?: CupheadHeroStyle) => {
    const text = (titleOverride ?? newTopicTitle).trim();
    const match = heroOverride
      ? suggestThemeForCharacterAndTopic(heroOverride, text)
      : suggestThemeFromTopicText(text || 'world event');
    setNewTopicHero(match.heroStyle);
    setNewTopicSound(match.soundTheme);
    setNewTopicVillain(match.villainSkin);
    setNewTopicObstacle(match.obstacleSkin);
    setNewTopicWeapon(match.weaponSkin);
    setNewTopicWorld(match.worldTheme);
    setNewTopicBoss(match.bossTheme);
  };

  const handleCreateCustomTopicEvent = (playNow = false) => {
    const trimmed = newTopicTitle.trim();
    if (!trimmed) return;
    const wMeta = getWeaponSkinMeta(newTopicWeapon);
    const vMeta = getVillainSkinMeta(newTopicVillain);
    const oMeta = getObstacleSkinMeta(newTopicObstacle);
    const worldMeta = getWorldThemeMeta(newTopicWorld);
    const bossMeta = getBossThemeMeta(newTopicBoss);
    const soundMeta = getSoundThemeMeta(newTopicSound);
    const recShot: CupheadShotType =
      newTopicWeapon === 'heat_vision' ||
      newTopicWeapon === 'lightning_bolt' ||
      newTopicWeapon === 'formula_e' ||
      newTopicWeapon === 'ai_chip' ||
      newTopicWeapon === 'precision_beacon'
        ? 'laser_rail'
        : newTopicWeapon === 'batarang' || newTopicWeapon === 'music_note'
          ? 'roundabout'
          : newTopicWeapon === 'basketball' || newTopicWeapon === 'teddy_toss'
            ? 'lobber'
            : newTopicWeapon === 'radium_orb'
              ? 'plasma_mortar'
              : newTopicWeapon === 'banana_zap' || newTopicWeapon === 'tariff_stamp'
                ? 'spread'
                : 'peashooter';
    const created: CupheadEventSpec = {
      id: `hk_topic_${Date.now()}`,
      timeframe: newTopicTimeframe,
      heroStyle: newTopicHero,
      headline: trimmed,
      headlineAr: trimmed,
      summary:
        newTopicSummary.trim() ||
        `${worldMeta.label}: ${wMeta.label} vs ${vMeta.label} & ${bossMeta.label} over ${oMeta.label}.`,
      summaryAr:
        newTopicSummary.trim() ||
        `${worldMeta.labelAr}: سلاح ${wMeta.labelAr} ضد ${vMeta.labelAr} والوحش ${bossMeta.labelAr} وسط فخاخ ${oMeta.labelAr}.`,
      weaponSkin: newTopicWeapon,
      weaponLabel: wMeta.label,
      weaponLabelAr: wMeta.labelAr,
      villainSkin: newTopicVillain,
      villainLabel: vMeta.label,
      villainLabelAr: vMeta.labelAr,
      obstacleSkin: newTopicObstacle,
      obstacleLabel: oMeta.label,
      obstacleLabelAr: oMeta.labelAr,
      worldTheme: newTopicWorld,
      worldLabel: worldMeta.label,
      worldLabelAr: worldMeta.labelAr,
      bossTheme: newTopicBoss,
      bossName: bossMeta.label,
      bossNameAr: bossMeta.labelAr,
      soundTheme: newTopicSound,
      soundLabel: soundMeta.label,
      soundLabelAr: soundMeta.labelAr,
      recommendedShot: recShot,
      accentColor: wMeta.accent,
      custom: true,
    };
    setCustomEvents((prev) => [created, ...prev]);
    setEventTimeframe(newTopicTimeframe);
    setShowTopicCreator(false);
    setNewTopicTitle('');
    setNewTopicSummary('');
    handleActivateEvent(created, playNow);
  };

  const handleLevelCleared = (
    levelNumber: number,
    rank: 'S' | 'A' | 'B' | 'C',
    timeSec: number,
    geoEarned: number
  ) => {
    setProgressMap((prev) => {
      const cur = prev[activeEdition.id] ?? { totalGeo: 0, records: {} };
      const oldRec = cur.records[levelNumber];
      const rankScore = { S: 4, A: 3, B: 2, C: 1 };
      const betterRank = !oldRec || rankScore[rank] >= rankScore[oldRec.bestRank] ? rank : oldRec.bestRank;
      return {
        ...prev,
        [activeEdition.id]: {
          totalGeo: cur.totalGeo + geoEarned,
          records: {
            ...cur.records,
            [levelNumber]: {
              cleared: true,
              bestRank: betterRank,
              bestTimeSec: oldRec ? Math.min(oldRec.bestTimeSec, timeSec) : timeSec,
              geoEarned: (oldRec?.geoEarned ?? 0) + geoEarned,
            },
          },
        },
      };
    });
  };

  const handleGenerateEdition = () => {
    const diffMult = HOLLOW_DIFFICULTIES.find((d) => d.id === difficulty)?.mult ?? 1.0;
    const created = synthesizeCustomHollowEdition({
      prompt: customPrompt,
      skin,
      difficultyMult: diffMult,
    });
    setCustomEditions((prev) => [created, ...prev]);
    setEditionId(created.id);
    setCustomPrompt('');
    setNotice(isAr ? `تم إنشاء نسخة جديدة: ${created.title}` : `Created new 20-level edition: ${created.title}`);
  };

  const updateStory = (updater: (s: HollowStoryScenario) => HollowStoryScenario) => {
    setStoryOverrides((prev) => ({
      ...prev,
      [activeEdition.id]: updater(prev[activeEdition.id] ?? activeEdition.story),
    }));
  };

  const updateBeat = (beatId: string, patch: Partial<HollowStoryBeat>) => {
    updateStory((s) => ({
      ...s,
      beats: s.beats.map((b) => (b.id === beatId ? { ...b, ...patch } : b)),
    }));
  };

  const handleAddStoryBeat = () => {
    const titleVal = newBeatTitle.trim() || (isAr ? `حدث جديد · مستوى ${newBeatLevel}` : `New Beat · Realm ${newBeatLevel}`);
    const speakerVal = newBeatSpeaker.trim() || (isAr ? 'الراوي القديم' : 'Elder Narrator');
    const dialogueVal = newBeatDialogue.trim() || (isAr ? 'همس الظلام يعلو من أعماق المملكة...' : 'Whispers echo beneath the ruined stone...');
    const objectiveVal = newBeatObjective.trim() || (isAr ? 'استكشف واهزم حارس هذا العمق.' : 'Explore and defeat the realm guardian.');
    const added: HollowStoryBeat = {
      id: `hk-beat-custom-${Date.now()}`,
      levelNumber: newBeatLevel,
      title: titleVal,
      titleAr: titleVal,
      speaker: speakerVal,
      speakerAr: speakerVal,
      dialogue: dialogueVal,
      dialogueAr: dialogueVal,
      objective: objectiveVal,
      objectiveAr: objectiveVal,
    };
    updateStory((s) => ({ ...s, beats: [added, ...s.beats] }));
    setNewBeatTitle('');
    setNewBeatSpeaker('');
    setNewBeatDialogue('');
    setNewBeatObjective('');
    setNotice(isAr ? 'تمت إضافة مشهد جديد إلى القصة.' : 'Added new story beat.');
  };

  const applyStoryPreset = (presetId: HollowStoryPreset['id']) => {
    const preset = HOLLOW_STORY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setStoryOverrides((prev) => ({
      ...prev,
      [activeEdition.id]: preset.build(activeEdition.title),
    }));
    setNotice(isAr ? `تم تبديل القصة إلى: ${preset.labelAr}` : `Switched story preset to: ${preset.label}`);
  };

  const handleReproduceEdition = () => {
    const nextVer = (activeEdition.version ?? 1) + 1;
    const baseTitle = activeEdition.title.replace(/\s+v\d+$/i, '');
    const reproduced = synthesizeCustomHollowEdition({
      title: `${baseTitle} v${nextVer}`,
      skin,
      difficultyMult: HOLLOW_DIFFICULTIES.find((d) => d.id === difficulty)?.mult ?? activeEdition.difficultyMult,
      customStory: activeStory,
      version: nextVer,
    });
    saveGeneratedHollowGame(reproduced, { autoPlay: false });
    setCustomEditions((prev) => [reproduced, ...prev]);
    setEditionId(reproduced.id);
    setNotice(
      isAr
        ? `تمت إعادة الإنتاج وحفظ النسخة القابلة للنشر: ${reproduced.title}`
        : `Re-produced publishable edition: ${reproduced.title}`
    );
  };

  const publishableHtml = useMemo(
    () => buildPublishableHollowHtml(activeEdition, activeStory),
    [activeEdition, activeStory]
  );

  const downloadHtml = () => {
    const blob = new Blob([publishableHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeEdition.id}-v${activeEdition.version ?? 1}.html`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(isAr ? 'تم تنزيل نسخة HTML5 القابلة للعب والنشر.' : 'Downloaded standalone publishable HTML5 game.');
  };

  const downloadJson = () => {
    const blob = new Blob([JSON.stringify({ edition: activeEdition, story: activeStory }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeEdition.id}-v${activeEdition.version ?? 1}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(isAr ? 'تم تصدير ملف المشروع JSON.' : 'Exported project JSON.');
  };

  const filteredLevels = activeEdition.levels.filter((lv) => {
    if (regionFilter !== 'all' && lv.regionNumber !== regionFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        lv.title.toLowerCase().includes(q) ||
        lv.titleAr.includes(search) ||
        lv.bossName.toLowerCase().includes(q) ||
        lv.bossNameAr.includes(search)
      );
    }
    return true;
  });

  if (playingIdx !== null) {
    const beat = activeStory.beats.find((b) => b.levelNumber === activeEdition.levels[playingIdx]?.levelNumber);
    return (
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-5">
        <HollowCanvasEngine
          edition={activeEdition}
          levelIndex={playingIdx}
          language={language}
          skin={skin}
          nail={nail}
          spell={spell}
          charms={charms}
          difficulty={difficulty}
          storyBeat={beat}
          startAtBoss={startAtBoss}
          activeEvent={activeEvent}
          heroStyle={selectedHeroStyle}
          onHeroStyleChange={(h) => {
            if (h) setActiveEventId(null);
            setSelectedHeroStyle(h);
          }}
          onClearEvent={handleClearEvent}
          onSkinChange={setSkin}
          onNailChange={setNail}
          onSpellChange={setSpell}
          onCharmsChange={setCharms}
          onBack={() => {
            setPlayingIdx(null);
            setStartAtBoss(false);
          }}
          onSelectLevel={(idx, jumpBoss) => {
            setStartAtBoss(Boolean(jumpBoss));
            setPlayingIdx(idx);
          }}
          onLevelCleared={handleLevelCleared}
        />
      </div>
    );
  }

  return (
    <div className="bg-[#0B0D14] text-[#E8ECF4] min-h-[calc(100vh-3.5rem)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Studio Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#1E2536]">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs tracking-wide text-[#94A3B8]">
              {isAr ? 'ستوديو مترويدفينيا القوطي' : 'Gothic Underground Metroidvania Studio'} · {clearedCount}/20 · Geo {editionProgress.totalGeo}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              {isAr ? 'ستوديو هولو نايت · 20 مستوى' : 'Hollow Knight Studio · 20 Realms'}
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              {isAr ? activeEdition.subtitleAr : activeEdition.subtitle}
            </p>
          </div>

          {/* Primary Actions & Segmented Tabs */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#131724] rounded-lg border border-[#1E2536]">
              <button
                type="button"
                onClick={() => setStudioTab('stages')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  studioTab === 'stages'
                    ? 'bg-[#F8FAFC] text-[#0B0D14]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                {isAr ? 'المراحل الـ 20' : '20 Realms'}
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('events')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  studioTab === 'events'
                    ? 'bg-[#F8FAFC] text-[#0B0D14]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Calendar className="w-3.5 h-3.5 text-[#38BDF8]" />
                {isAr ? 'الأحداث والبحث الحي' : 'Events & Web Search'}
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('story')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  studioTab === 'story'
                    ? 'bg-[#F8FAFC] text-[#0B0D14]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                {isAr ? 'القصة والحوارات' : 'Story & Lore'}
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('publish')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  studioTab === 'publish'
                    ? 'bg-[#F8FAFC] text-[#0B0D14]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                {isAr ? 'النشر والتصدير' : 'Publish'}
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setStartAtBoss(false);
                setPlayingIdx(0);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {isAr ? 'العب المستوى 1' : 'Play Stage 1'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStartAtBoss(true);
                setPlayingIdx(0);
              }}
              title={isAr ? 'انتقال مباشر للوحش النهائي للتجربة (خارج اللعبة)' : 'Jump directly to Final Boss for testing (outside exported game)'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-[#181509] hover:bg-[#2A230D] border border-dashed border-[#CA8A04] text-[#FDE047] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              {isAr ? 'تقييم: الوحش النهائي' : 'Eval: Final Boss'}
            </button>
          </div>
        </div>

        {(activeEvent || (selectedHeroStyle && activeResolvedTopic)) && (
          <div className="rounded-lg bg-[#161926] border border-[#CA8A04]/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <HollowCharacterIcon
                heroStyle={activeResolvedTopic?.heroStyle ?? selectedHeroStyle}
                skinId={skin}
                size={46}
              />
              <div className="min-w-0 space-y-0.5">
                <div className="text-xs font-bold text-[#FEF08A] truncate flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
                  <span className="truncate">
                    {activeEvent
                      ? isAr
                        ? activeEvent.headlineAr
                        : activeEvent.headline
                      : activeResolvedTopic
                        ? isAr
                          ? `الشخصية النشطة: ${activeResolvedTopic.heroLabelAr}`
                          : `Active Character: ${activeResolvedTopic.heroLabel}`
                        : ''}
                  </span>
                </div>
                <div className="text-[11px] text-[#CBD5E1] truncate">
                  {activeEvent
                    ? isAr
                      ? activeEvent.summaryAr
                      : activeEvent.summary
                    : isAr
                      ? 'تم تكييف شكل الشخصية والعالم والسلاح والأعداء والفخاخ والوحوش النهائية حسب الشخصية المختارة.'
                      : 'Hero likeness, world, weapon, enemies, traps, and final boss adapted to selected character.'}
                </div>
                {activeResolvedTopic && (
                  <div className="text-[11px] text-[#94A3B8] flex flex-wrap gap-x-2 gap-y-0.5 pt-0.5">
                    <span>{isAr ? `الشخصية: ${activeResolvedTopic.heroLabelAr}` : `Hero: ${activeResolvedTopic.heroLabel}`}</span>
                    <span>·</span>
                    <span>{isAr ? `الأجواء: ${activeResolvedTopic.atmosphereLabelAr}` : `Vibe: ${activeResolvedTopic.atmosphereLabel}`}</span>
                    <span>·</span>
                    <span>{isAr ? `العدو: ${activeResolvedTopic.villainLabelAr}` : `Enemy: ${activeResolvedTopic.villainLabel}`}</span>
                    <span>·</span>
                    <span>{isAr ? `الفخاخ: ${activeResolvedTopic.obstacleLabelAr}` : `Traps: ${activeResolvedTopic.obstacleLabel}`}</span>
                    <span>·</span>
                    <span>{isAr ? `السلاح: ${activeResolvedTopic.weaponLabelAr}` : `Weapon: ${activeResolvedTopic.weaponLabel}`}</span>
                    <span>·</span>
                    <span>{isAr ? `العالم: ${activeResolvedTopic.worldLabelAr}` : `World: ${activeResolvedTopic.worldLabel}`}</span>
                    <span>·</span>
                    <span className="text-[#FDE047]">
                      {isAr ? `الوحش: ${activeResolvedTopic.bossNameAr}` : `Boss: ${activeResolvedTopic.bossName}`}
                    </span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (activeEvent) {
                    handleActivateEvent(activeEvent, true, false);
                  } else {
                    setStartAtBoss(false);
                    setPlayingIdx((prev) => prev ?? 0);
                  }
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-white text-[11px] font-semibold cursor-pointer"
              >
                <Play className="w-3 h-3 fill-current" />
                <span>{isAr ? 'العب الآن' : 'Play Now'}</span>
              </button>
              <button
                type="button"
                onClick={handleClearEvent}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1E2536] hover:bg-[#2D3750] text-[#CBD5E1] text-[11px] cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>{isAr ? 'إلغاء' : 'Clear'}</span>
              </button>
            </div>
          </div>
        )}

        {notice && (
          <div className="text-xs text-[#FDE047] pb-2 border-b border-[#1E2536]">
            {notice}
          </div>
        )}

        {/* TAB 1: STAGES & LOADOUT */}
        {studioTab === 'stages' && (
          <div className="space-y-8">
            {/* Editions & Custom Generator */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-3">
                <div className="text-xs font-medium text-[#94A3B8]">
                  {isAr ? 'نسخ الحملة (20 مستوى لكل نسخة)' : 'Campaign Editions (20 levels each)'}
                </div>
                <div className="flex flex-wrap gap-2">
                  {allEditions.map((ed) => (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => {
                        setEditionId(ed.id);
                        selectHeroShell(ed.defaultSkin, 1);
                      }}
                      className={`px-3.5 py-2 text-xs font-medium rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        activeEdition.id === ed.id
                          ? 'bg-[#1D2438] border-[#EAB308] text-[#F8FAFC]'
                          : 'bg-[#111521] border-[#1E2536] text-[#94A3B8] hover:text-[#F8FAFC]'
                      }`}
                    >
                      {isAr ? ed.titleAr : ed.title}
                    </button>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <div className="text-xs font-medium text-[#94A3B8]">
                  {isAr ? 'إنشاء نسخة مخصصة من 20 مستوى' : 'Create custom 20-level edition'}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder={isAr ? 'اسم النسخة أو فكرتها...' : 'Edition title or theme...'}
                    className="flex-1 bg-[#111521] border border-[#252E44] rounded-md px-3 py-2 text-xs text-[#F8FAFC] placeholder-[#64748B]"
                  />
                  <button
                    type="button"
                    onClick={handleGenerateEdition}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#F8FAFC] text-[#0B0D14] text-xs font-semibold hover:bg-[#E2E8F0] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {isAr ? 'توليد' : 'Create'}
                  </button>
                </div>
              </div>
            </div>

            {/* Iconic Character Likeness Picker (Trump, Messi, Einstein, etc. + Classic Knight) */}
            <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <HollowCharacterIcon heroStyle={selectedHeroStyle} skinId={skin} size={44} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F8FAFC] truncate">
                      {selectedHeroStyle
                        ? isAr
                          ? `الشخصية المختارة: ${getCupheadHeroMeta(selectedHeroStyle).nameAr}`
                          : `Active Likeness: ${getCupheadHeroMeta(selectedHeroStyle).name}`
                        : isAr
                          ? `الشخصية الكلاسيكية: ${HOLLOW_SKINS.find((s) => s.id === skin)?.nameAr ?? 'فارس الظل'}`
                          : `Classic Shell: ${HOLLOW_SKINS.find((s) => s.id === skin)?.name ?? 'Pale Vessel'}`}
                    </div>
                    <p className="text-[11px] text-[#94A3B8]">
                      {isAr
                        ? 'اختر أي شخصية (مثل دونالد ترامب أو ميسي أو أينشتاين) لتظهر ملامحها داخل اللعبة وتتغير معها الأعداء والفخاخ والسلاح والعالم والوحوش.'
                        : 'Pick any character (e.g., Donald Trump, Messi, Einstein) to render their likeness in-game and adapt all enemies, traps, weapons, world, and bosses.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setHeroCategoryFilter('all')}
                    className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                      heroCategoryFilter === 'all'
                        ? 'bg-[#38BDF8] text-[#090B12] font-bold'
                        : 'bg-[#0B0D14] text-[#94A3B8] hover:text-white border border-[#1E2536]'
                    }`}
                  >
                    {isAr ? 'الكل' : 'All'}
                  </button>
                  {CUPHEAD_HERO_CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'classic').map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setHeroCategoryFilter(cat.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                        heroCategoryFilter === cat.id
                          ? 'bg-[#38BDF8] text-[#090B12] font-bold'
                          : 'bg-[#0B0D14] text-[#94A3B8] hover:text-white border border-[#1E2536]'
                      }`}
                    >
                      {isAr ? cat.labelAr : cat.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectIconicHero(null)}
                  className={`rounded-lg p-2 border flex flex-col items-center gap-1 text-center cursor-pointer transition-colors ${
                    !selectedHeroStyle
                      ? 'bg-[#1D2438] border-[#FDE047] text-[#F8FAFC]'
                      : 'bg-[#0B0D14] border-[#1E2536] text-[#94A3B8] hover:border-[#334155]'
                  }`}
                >
                  <HollowCharacterIcon heroStyle={null} skinId={skin} size={38} />
                  <span className="text-[10px] font-medium truncate w-full">
                    {isAr ? 'فارس كلاسيكي' : 'Classic Knight'}
                  </span>
                </button>
                {CUPHEAD_HERO_ROSTER.filter(
                  (h) =>
                    h.category !== 'classic' &&
                    (heroCategoryFilter === 'all' || h.category === heroCategoryFilter)
                ).map((h) => {
                  const active = selectedHeroStyle === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => handleSelectIconicHero(h.id)}
                      className={`rounded-lg p-2 border flex flex-col items-center gap-1 text-center cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#1D2438] border-[#FDE047] text-[#F8FAFC]'
                          : 'bg-[#0B0D14] border-[#1E2536] text-[#94A3B8] hover:border-[#334155]'
                      }`}
                    >
                      <CupheadHeroAvatar heroStyle={h.id} size={38} />
                      <span className="text-[10px] font-medium truncate w-full">
                        {isAr ? h.nameAr : h.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Loadout & Charms Bar */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 py-5 border-y border-[#1E2536]">
              <div className="space-y-2">
                <label className="text-xs text-[#94A3B8] block">{isAr ? 'شخصية الفارس' : 'Knight Shell'}</label>
                <div className="flex flex-wrap gap-1.5">
                  {HOLLOW_SKINS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setSelectedHeroStyle(null);
                        setActiveEventId(null);
                        selectHeroShell(s.id, 1);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        skin === s.id && !selectedHeroStyle
                          ? 'bg-[#1E263B] border-[#F8FAFC] text-[#F8FAFC]'
                          : 'bg-[#111521] border-[#1E2536] text-[#94A3B8]'
                      }`}
                    >
                      <HollowCharacterIcon heroStyle={null} skinId={s.id} size={18} />
                      <span>{isAr ? s.nameAr : s.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-[#94A3B8] block">{isAr ? 'المسمار (السلاح)' : 'Nail Upgrade'}</label>
                <div className="flex flex-wrap gap-1.5">
                  {HOLLOW_NAILS.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setNail(n.id)}
                      className={`px-2.5 py-1.5 text-xs rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        nail === n.id
                          ? 'bg-[#1E263B] border-[#FDE047] text-[#FDE047]'
                          : 'bg-[#111521] border-[#1E2536] text-[#94A3B8]'
                      }`}
                    >
                      {isAr ? n.nameAr : n.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-[#94A3B8] block">{isAr ? 'التعويذة النشطة' : 'Active Spell'}</label>
                <div className="flex flex-wrap gap-1.5">
                  {HOLLOW_SPELLS.map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setSpell(sp.id)}
                      className={`px-2.5 py-1.5 text-xs rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        spell === sp.id
                          ? 'bg-[#1E263B] border-[#7DD3FC] text-[#7DD3FC]'
                          : 'bg-[#111521] border-[#1E2536] text-[#94A3B8]'
                      }`}
                    >
                      {isAr ? sp.nameAr : sp.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs text-[#94A3B8] block">{isAr ? 'مستوى الصعوبة' : 'Difficulty'}</label>
                <div className="flex flex-wrap gap-1.5">
                  {HOLLOW_DIFFICULTIES.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setDifficulty(d.id)}
                      className={`px-3 py-1.5 text-xs rounded-md border whitespace-nowrap shrink-0 cursor-pointer ${
                        difficulty === d.id
                          ? 'bg-[#1E263B] border-[#E11D48] text-[#FDA4AF]'
                          : 'bg-[#111521] border-[#1E2536] text-[#94A3B8]'
                      }`}
                    >
                      {isAr ? d.nameAr : d.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Charm Notches */}
            <div className="space-y-2">
              <div className="text-xs text-[#94A3B8]">
                {isAr ? `التمائم المجهّزة (${usedNotches}/${MAX_NOTCHES} خانات)` : `Equipped Charms (${usedNotches}/${MAX_NOTCHES} Notches)`}
              </div>
              <div className="flex flex-wrap gap-2">
                {HOLLOW_CHARMS.map((ch) => {
                  const active = charms.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => toggleCharm(ch.id)}
                      className={`px-3 py-1.5 text-xs rounded-md border text-left cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#1E293B] border-[#FDE047] text-[#F8FAFC]'
                          : 'bg-[#111521] border-[#1E2536] text-[#94A3B8] hover:text-[#E8ECF4]'
                      }`}
                    >
                      {isAr ? ch.nameAr : ch.name} · {ch.notches}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Filter & Search */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#131724] rounded-lg border border-[#1E2536] overflow-x-auto">
                {(['all', 1, 2, 3, 4, 5] as const).map((r) => (
                  <button
                    key={String(r)}
                    type="button"
                    onClick={() => setRegionFilter(r)}
                    className={`px-3 py-1.5 text-xs rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                      regionFilter === r ? 'bg-[#252E46] text-[#F8FAFC]' : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {r === 'all'
                      ? isAr
                        ? 'الكل (20)'
                        : 'All (20)'
                      : isAr
                        ? `العمق ${r}`
                        : `Depth ${r}`}
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={isAr ? 'ابحث عن مستوى أو زعيم...' : 'Search realm or boss...'}
                  className="w-full bg-[#111521] border border-[#252E44] rounded-md pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] placeholder-[#64748B]"
                />
              </div>
            </div>

            {/* 20-Level Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {filteredLevels.map((lv) => {
                const idx = activeEdition.levels.findIndex((l) => l.levelNumber === lv.levelNumber);
                const rec = editionProgress.records[lv.levelNumber];
                return (
                  <article
                    key={lv.levelNumber}
                    className="bg-[#111521] border border-[#1F273B] hover:border-[#475569] rounded-lg overflow-hidden flex flex-col transition-colors"
                  >
                    <HollowBossThumb
                      palette={lv.palette}
                      shape={lv.bossShape}
                      levelNumber={lv.levelNumber}
                    />
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                          <span>
                            {lv.levelNumber}. {isAr ? lv.regionNameAr : lv.regionName}
                          </span>
                          {rec?.cleared ? (
                            <span className="inline-flex items-center gap-1 text-[#4ADE80]">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {rec.bestRank}
                            </span>
                          ) : (
                            <span>{isAr ? lv.difficultyLabelAr : lv.difficultyLabel}</span>
                          )}
                        </div>
                        <h3 className="text-base font-semibold text-[#F8FAFC]">
                          {isAr ? lv.titleAr : lv.title}
                        </h3>
                        <p className="text-xs text-[#94A3B8] line-clamp-2">
                          {isAr ? lv.subtitleAr : lv.subtitle}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-[#1E2536] flex items-center justify-between gap-2">
                        <span className="text-xs text-[#CBD5E1] truncate">
                          {isAr ? lv.bossNameAr : lv.bossName} · {Math.round(lv.bossHp * 2.55)} HP
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setStartAtBoss(true);
                              setPlayingIdx(idx);
                            }}
                            title={isAr ? 'انتقال مباشر للوحش النهائي (للتقييم)' : 'Jump directly to Final Boss (evaluation)'}
                            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md bg-[#181509] hover:bg-[#2A230D] border border-dashed border-[#CA8A04] text-[#FDE047] text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>{isAr ? 'تقييم' : 'Eval'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setStartAtBoss(false);
                              setPlayingIdx(idx);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F8FAFC] hover:bg-[#E2E8F0] text-[#0B0D14] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            {isAr ? 'العب' : 'Play'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 1.5: FULL WEB EVENT SEARCH & SPOTLIGHT */}
        {studioTab === 'events' && (
          <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#38BDF8]" />
                  <span>
                    {isAr
                      ? 'شخصية الحدث والبحث الحي (توليد كامل حسب الموضوع)'
                      : 'Event Spotlight & Live Web Search (Full 7-Element Topic Theming)'}
                  </span>
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? 'اختر أو أنشئ موضوعاً لتتغير تلقائياً الشخصية والأجواء والعدو والفخاخ والسلاح والعالم والوحوش النهائية.'
                    : 'Pick or build any topic to automatically transform the character, atmosphere, enemies, traps, weapon, world, and final bosses.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowTopicCreator((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1D2438] hover:bg-[#27314B] border border-[#38BDF8]/60 text-[#7DD3FC] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>
                  {isAr ? 'إنشاء موضوع مخصص (7 عناصر)' : 'Create Custom Topic (7 Elements)'}
                </span>
              </button>
            </div>

            {showTopicCreator && (
              <div className="rounded-xl bg-[#0D1322] border border-[#2B4368] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <CupheadHeroAvatar heroStyle={newTopicHero} size={42} />
                    <h3 className="text-xs font-bold text-[#F8FAFC]">
                      {isAr
                        ? 'تخصيص موضوع جديد: الشخصية · الأجواء · العدو · الفخاخ · السلاح · العالم · الوحش النهائي'
                        : 'New Custom Topic: Character · Atmosphere · Enemy · Traps · Weapon · World · Final Boss'}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleAutoMatchTopic()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#162542] hover:bg-[#1E345C] border border-[#38BDF8] text-[#7DD3FC] text-[11px] font-semibold cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>{isAr ? 'تخصيص تلقائي حسب الموضوع' : 'Auto-Match All 7 From Topic'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTopicCreator(false)}
                      className="text-xs text-[#94A3B8] hover:text-white cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? 'عنوان الموضوع / الحدث' : 'Topic / Event Title'}
                    </span>
                    <input
                      type="text"
                      value={newTopicTitle}
                      onChange={(e) => setNewTopicTitle(e.target.value)}
                      placeholder={isAr ? 'مثلاً: نهائي كأس العالم أو دونالد ترامب...' : 'e.g., World Cup Final or Donald Trump...'}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? 'الفترة الزمنية' : 'Timeframe'}
                    </span>
                    <select
                      value={newTopicTimeframe}
                      onChange={(e) => setNewTopicTimeframe(e.target.value as CupheadEventTimeframe)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    >
                      {CUPHEAD_EVENT_TIMEFRAMES.map((tf) => (
                        <option key={tf.id} value={tf.id}>
                          {isAr ? tf.labelAr : tf.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? '1. شكل الشخصية (يتكيّف الباقي تلقائياً)' : '1. Character Shape (Auto-Adapts Rest)'}
                    </span>
                    <select
                      value={newTopicHero}
                      onChange={(e) => handleAutoMatchTopic(undefined, e.target.value as CupheadHeroStyle)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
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
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? '2. الأجواء والموسيقى' : '2. Atmosphere & Audio'}
                    </span>
                    <select
                      value={newTopicSound}
                      onChange={(e) => setNewTopicSound(e.target.value as CupheadEventSoundTheme)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    >
                      {CUPHEAD_SOUND_THEMES.map((s) => (
                        <option key={s.id} value={s.id}>
                          {isAr ? s.labelAr : s.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? '3. شكل العدو' : '3. Enemy Skin'}
                    </span>
                    <select
                      value={newTopicVillain}
                      onChange={(e) => setNewTopicVillain(e.target.value as CupheadEventVillainSkin)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    >
                      {CUPHEAD_VILLAIN_SKINS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {isAr ? v.labelAr : v.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? '4. الفخاخ والعقبات' : '4. Traps & Hazards'}
                    </span>
                    <select
                      value={newTopicObstacle}
                      onChange={(e) => setNewTopicObstacle(e.target.value as CupheadEventObstacleSkin)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    >
                      {CUPHEAD_OBSTACLE_SKINS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {isAr ? o.labelAr : o.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? '5. السلاح والقذيفة' : '5. Weapon & Projectile'}
                    </span>
                    <select
                      value={newTopicWeapon}
                      onChange={(e) => setNewTopicWeapon(e.target.value as CupheadEventWeaponSkin)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    >
                      {CUPHEAD_WEAPON_SKINS.map((w) => (
                        <option key={w.id} value={w.id}>
                          {isAr ? w.labelAr : w.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? '6. العالم والخلفية' : '6. World & Backdrop'}
                    </span>
                    <select
                      value={newTopicWorld}
                      onChange={(e) => setNewTopicWorld(e.target.value as CupheadEventWorldTheme)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    >
                      {CUPHEAD_WORLD_THEMES.map((w) => (
                        <option key={w.id} value={w.id}>
                          {isAr ? w.labelAr : w.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-[11px] font-medium text-[#94A3B8]">
                      {isAr ? '7. الوحش النهائي' : '7. Final Boss'}
                    </span>
                    <select
                      value={newTopicBoss}
                      onChange={(e) => setNewTopicBoss(e.target.value as CupheadEventBossTheme)}
                      className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                    >
                      {CUPHEAD_BOSS_THEMES.map((b) => (
                        <option key={b.id} value={b.id}>
                          {isAr ? b.labelAr : b.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-[#94A3B8]">
                    {isAr ? 'وصف الموضوع (اختياري)' : 'Topic Summary (optional)'}
                  </span>
                  <input
                    type="text"
                    value={newTopicSummary}
                    onChange={(e) => setNewTopicSummary(e.target.value)}
                    placeholder={isAr ? 'صف أجواء المواجهة باختصار...' : 'Briefly describe this themed world...'}
                    className="w-full px-3 py-2 rounded-lg border border-[#25324D] bg-[#090D16] text-xs text-[#F8FAFC]"
                  />
                </label>

                <div className="flex flex-wrap justify-end gap-2">
                  <button
                    type="button"
                    disabled={!newTopicTitle.trim()}
                    onClick={() => handleCreateCustomTopicEvent(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] disabled:opacity-45 text-[#E2E8F0] text-xs font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAr ? 'حفظ وتفعيل' : 'Save & Activate'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!newTopicTitle.trim()}
                    onClick={() => handleCreateCustomTopicEvent(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] disabled:opacity-45 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isAr ? 'حفظ والعب فوراً' : 'Save & Play Now'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* 6 Timeframe Selector Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 bg-[#0B0D14] p-1.5 rounded-lg border border-[#1E2536]">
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
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap ${
                      eventTimeframe === tf.id
                        ? 'bg-[#F8FAFC] text-[#0B0D14] font-semibold'
                        : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    <span>{isAr ? tf.shortLabelAr : tf.shortLabel}</span>
                    <span className="font-code text-[10px] text-[#38BDF8] tabular-nums">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Live Web Search Panel */}
            <div className="rounded-xl bg-[#0D1422] border border-[#1E3A5F] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#7DD3FC]">
                  <Globe className="w-4 h-4 text-[#38BDF8]" />
                  <span>
                    {isAr
                      ? 'البحث الحي في الإنترنت المصنف (فنانون · رياضيون · سياسيون · علوم)'
                      : 'Categorized Live Web Search (Politicians · Athletes · Artists · Science)'}
                  </span>
                </div>
                {webSearchResults.length > 0 && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={webSearchLoading}
                      onClick={() => void handleWebSearchEvents()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#38BDF8] hover:underline disabled:opacity-50 cursor-pointer"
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
                      className="text-[11px] font-medium text-[#94A3B8] hover:text-white cursor-pointer"
                    >
                      {isAr ? 'مسح النتائج' : 'Clear results'}
                    </button>
                  </div>
                )}
              </div>

              {/* Region + All Countries + Auto Detect Player Location */}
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
                    className="px-2.5 py-1.5 rounded-lg border border-[#2B4368] bg-[#111827] text-xs text-[#E2E8F0] max-w-[200px] cursor-pointer"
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
                    className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-[#2B4368] bg-[#111827] text-xs text-[#F8FAFC] cursor-pointer"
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
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1E293B] border border-[#38BDF8] text-[#7DD3FC] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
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
                        : 'Search a person or event (e.g., Ronaldo, Messi, science, concert, or leave blank)...'
                    }
                    className="w-full ps-8 pe-3 py-2 rounded-lg border border-[#2B4368] bg-[#111827] text-xs text-[#F8FAFC] placeholder:text-[#64748B]"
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
                <div className="rounded-lg bg-[#2A1219] border border-[#9F1239] px-3 py-2 text-xs text-[#FDA4AF]">
                  {webSearchError}
                </div>
              )}

              {webSearchResults.length > 0 && (() => {
                const catOrder = [
                  { id: 'politicians', label: 'Politicians', labelAr: 'السياسيون', accent: '#60A5FA' },
                  { id: 'sports', label: 'Athletes', labelAr: 'الرياضيون', accent: '#F87171' },
                  { id: 'music', label: 'Artists & Music', labelAr: 'الفنانون والموسيقى', accent: '#C084FC' },
                  { id: 'science', label: 'Science & Tech', labelAr: 'العلماء والتقنية', accent: '#38BDF8' },
                  { id: 'cartoon', label: 'Entertainment & Culture', labelAr: 'الترفيه والثقافة', accent: '#FBBF24' },
                  { id: 'world', label: 'World & Highlights', labelAr: 'أحداث عامة', accent: '#94A3B8' },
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
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#BAE6FD] bg-[#162238] rounded-md px-3 py-1.5">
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

                    {grouped.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setWebSearchCategoryFilter('all')}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                            webSearchCategoryFilter === 'all'
                              ? 'bg-[#0284C7] text-white'
                              : 'bg-[#111827] border border-[#2B4368] text-[#CBD5E1] hover:text-white'
                          }`}
                        >
                          {isAr ? `الكل (${webSearchResults.length})` : `All (${webSearchResults.length})`}
                        </button>
                        {grouped.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setWebSearchCategoryFilter(g.id)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer ${
                              webSearchCategoryFilter === g.id
                                ? 'text-[#090B12]'
                                : 'bg-[#111827] border border-[#2B4368] text-[#CBD5E1] hover:text-white'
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

                    <div className="space-y-4">
                      {visibleGroups.map((group) => (
                        <div key={group.id} className="space-y-2">
                          <div className="flex items-center gap-2 border-b border-[#1E3A5F] pb-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: group.accent }}
                            />
                            <h5 className="text-xs font-bold text-[#F8FAFC]">
                              {isAr ? group.labelAr : group.label}
                            </h5>
                            <span className="text-[10px] font-code font-semibold text-[#94A3B8] tabular-nums">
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
                                  className="rounded-lg bg-[#111827] border border-[#253552] p-3.5 flex flex-col justify-between gap-2.5"
                                >
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-2.5">
                                      <CupheadHeroAvatar heroStyle={ev.heroStyle} size={36} />
                                      <div className="min-w-0 flex-1">
                                        <div className="text-[10px] font-semibold truncate" style={{ color: group.accent }}>
                                          {isAr ? heroMeta.nameAr : heroMeta.name}
                                        </div>
                                        <h4 className="text-xs font-bold text-[#F8FAFC] leading-snug line-clamp-2">
                                          {isAr ? ev.headlineAr : ev.headline}
                                        </h4>
                                      </div>
                                    </div>
                                    <p className="text-[11px] text-[#94A3B8] leading-relaxed line-clamp-3">
                                      {isAr ? ev.summaryAr : ev.summary}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-1.5 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleSaveWebEvent(ev, true)}
                                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-white text-[11px] font-semibold cursor-pointer"
                                    >
                                      <Play className="w-3 h-3 fill-current" />
                                      <span>{isAr ? 'أضف والعب' : 'Add & Play'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveWebEvent(ev, false)}
                                      className="px-2.5 py-1.5 rounded-md bg-[#1E293B] hover:bg-[#334155] text-[#BAE6FD] text-[11px] font-semibold cursor-pointer"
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
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#BAE6FD] pt-1">
                        <span className="font-semibold">{isAr ? 'المصادر:' : 'Sources:'}</span>
                        {webSearchSources.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#7DD3FC] hover:underline max-w-[220px] truncate"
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

            {/* Saved & Featured Events Grid for Active Timeframe */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {allEvents
                .filter((ev) => ev.timeframe === eventTimeframe)
                .map((ev) => {
                  const isSelected = activeEventId === ev.id;
                  const resolved = resolveHollowTopicTheme(ev, activeEdition.levels[0]);
                  return (
                    <article
                      key={ev.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        isSelected
                          ? 'bg-[#181509] border-[#CA8A04]'
                          : 'bg-[#0D111A] border-[#1E2536] hover:border-[#334155]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#38BDF8] font-semibold">
                          <span>
                            {(() => {
                              const tf = CUPHEAD_EVENT_TIMEFRAMES.find((t) => t.id === ev.timeframe);
                              return tf ? (isAr ? tf.labelAr : tf.label) : ev.timeframe;
                            })()}
                          </span>
                          {ev.custom && (
                            <button
                              type="button"
                              onClick={() => {
                                if (activeEventId === ev.id) setActiveEventId(null);
                                setCustomEvents((prev) => prev.filter((x) => x.id !== ev.id));
                              }}
                              className="text-[#94A3B8] hover:text-[#FDA4AF] cursor-pointer"
                              title={isAr ? 'حذف الحدث' : 'Delete event'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5">
                          <CupheadHeroAvatar heroStyle={ev.heroStyle} size={38} />
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold text-[#F8FAFC] leading-snug">
                              {isAr ? ev.headlineAr : ev.headline}
                            </h3>
                            <p className="text-xs text-[#94A3B8] line-clamp-2">
                              {isAr ? ev.summaryAr : ev.summary}
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#090B12] border border-[#1E2536] p-2 text-[10px] text-[#CBD5E1]">
                          <div className="truncate">
                            <span className="text-[#64748B]">{isAr ? 'الشخصية: ' : 'Hero: '}</span>
                            {isAr ? resolved.heroLabelAr : resolved.heroLabel}
                          </div>
                          <div className="truncate">
                            <span className="text-[#64748B]">{isAr ? 'الأجواء: ' : 'Vibe: '}</span>
                            {isAr ? resolved.atmosphereLabelAr : resolved.atmosphereLabel}
                          </div>
                          <div className="truncate">
                            <span className="text-[#64748B]">{isAr ? 'العدو: ' : 'Enemy: '}</span>
                            {isAr ? resolved.villainLabelAr : resolved.villainLabel}
                          </div>
                          <div className="truncate">
                            <span className="text-[#64748B]">{isAr ? 'الفخاخ: ' : 'Traps: '}</span>
                            {isAr ? resolved.obstacleLabelAr : resolved.obstacleLabel}
                          </div>
                          <div className="truncate">
                            <span className="text-[#64748B]">{isAr ? 'السلاح: ' : 'Weapon: '}</span>
                            {isAr ? resolved.weaponLabelAr : resolved.weaponLabel}
                          </div>
                          <div className="truncate">
                            <span className="text-[#64748B]">{isAr ? 'العالم: ' : 'World: '}</span>
                            {isAr ? resolved.worldLabelAr : resolved.worldLabel}
                          </div>
                          <div className="col-span-2 truncate text-[#FDE047]">
                            <span className="text-[#94A3B8]">{isAr ? 'الوحش النهائي: ' : 'Final Boss: '}</span>
                            {isAr ? resolved.bossNameAr : resolved.bossName}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-2 border-t border-[#1E2536]">
                        <button
                          type="button"
                          onClick={() => handleActivateEvent(ev, true, false)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isAr ? 'العب الآن' : 'Play Event'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleActivateEvent(ev, true, true)}
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md bg-[#181509] hover:bg-[#2A230D] border border-dashed border-[#CA8A04] text-[#FDE047] text-[11px] font-semibold cursor-pointer"
                        >
                          <Eye className="w-3 h-3" />
                          <span>{isAr ? 'الوحش' : 'Boss'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
            </div>
          </div>
        )}

        {/* TAB 2: FULL STORY & LORE CRUD EDITOR */}
        {studioTab === 'story' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-[#F8FAFC]">
                  {isAr ? 'محرر القصة والحوارات (تعديل / تبديل / إضافة / حذف)' : 'Story & Lore Editor (Edit / Switch / Add / Delete)'}
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? 'كل تعديل ينعكس فوراً داخل مقدمة كل مستوى وفي ملف اللعبة القابل للنشر.'
                    : 'All changes sync live to stage intro cutscenes and your publishable HTML5 build.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setStoryOverrides((prev) => ({
                    ...prev,
                    [activeEdition.id]: buildDefaultHollowStory(activeEdition.title),
                  }))
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md bg-[#161C2C] border border-[#2B3550] text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {isAr ? 'استعادة الافتراضي' : 'Reset Default'}
              </button>
            </div>

            {/* Story Preset Switcher */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#94A3B8]">
                {isAr ? 'قوالب قصص جاهزة للتبديل السريع' : 'Quick Story Presets'}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {HOLLOW_STORY_PRESETS.map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => applyStoryPreset(pr.id)}
                    className="text-left p-3.5 rounded-lg bg-[#111521] hover:bg-[#192033] border border-[#252E44] space-y-1 cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[#FDE047]">
                      {isAr ? pr.labelAr : pr.label}
                    </div>
                    <div className="text-[11px] text-[#94A3B8] leading-relaxed">
                      {isAr ? pr.descAr : pr.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Core Story Fields */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">{isAr ? 'عنوان القصة' : 'Story Title'}</label>
                <input
                  type="text"
                  value={isAr ? activeStory.storyTitleAr : activeStory.storyTitle}
                  onChange={(e) =>
                    updateStory((s) =>
                      isAr ? { ...s, storyTitleAr: e.target.value } : { ...s, storyTitle: e.target.value }
                    )
                  }
                  className="w-full bg-[#111521] border border-[#252E44] rounded-md px-3 py-2 text-xs text-[#F8FAFC]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">{isAr ? 'تحذير الأختام / النبوءة' : 'Seal Warning'}</label>
                <input
                  type="text"
                  value={isAr ? activeStory.sealWarningAr : activeStory.sealWarning}
                  onChange={(e) =>
                    updateStory((s) =>
                      isAr ? { ...s, sealWarningAr: e.target.value } : { ...s, sealWarning: e.target.value }
                    )
                  }
                  className="w-full bg-[#111521] border border-[#252E44] rounded-md px-3 py-2 text-xs text-[#F8FAFC]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">{isAr ? 'مقدمة القصة' : 'Premise'}</label>
                <textarea
                  rows={3}
                  value={isAr ? activeStory.premiseAr : activeStory.premise}
                  onChange={(e) =>
                    updateStory((s) =>
                      isAr ? { ...s, premiseAr: e.target.value } : { ...s, premise: e.target.value }
                    )
                  }
                  className="w-full bg-[#111521] border border-[#252E44] rounded-md p-3 text-xs text-[#F8FAFC]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[#94A3B8]">{isAr ? 'الخاتمة' : 'Epilogue'}</label>
                <textarea
                  rows={3}
                  value={isAr ? activeStory.epilogueAr : activeStory.epilogue}
                  onChange={(e) =>
                    updateStory((s) =>
                      isAr ? { ...s, epilogueAr: e.target.value } : { ...s, epilogue: e.target.value }
                    )
                  }
                  className="w-full bg-[#111521] border border-[#252E44] rounded-md p-3 text-xs text-[#F8FAFC]"
                />
              </div>
            </div>

            {/* Add New Story Beat Form */}
            <div className="p-4 bg-[#111521] border border-[#2B3550] rounded-lg space-y-3">
              <div className="text-xs font-semibold text-[#F8FAFC]">
                {isAr ? 'إضافة مشهد أو حوار جديد للقصة' : 'Add New Story Beat'}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-2">
                <select
                  value={newBeatLevel}
                  onChange={(e) => setNewBeatLevel(Number(e.target.value))}
                  className="bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-xs text-[#E8ECF4]"
                >
                  {activeEdition.levels.map((lv) => (
                    <option key={lv.levelNumber} value={lv.levelNumber}>
                      {isAr ? `مستوى ${lv.levelNumber}` : `Realm ${lv.levelNumber}`}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newBeatTitle}
                  onChange={(e) => setNewBeatTitle(e.target.value)}
                  placeholder={isAr ? 'عنوان المشهد...' : 'Beat title...'}
                  className="md:col-span-2 bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-xs text-[#E8ECF4]"
                />
                <input
                  type="text"
                  value={newBeatSpeaker}
                  onChange={(e) => setNewBeatSpeaker(e.target.value)}
                  placeholder={isAr ? 'المتحدث...' : 'Speaker...'}
                  className="md:col-span-2 bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-xs text-[#E8ECF4]"
                />
                <button
                  type="button"
                  onClick={handleAddStoryBeat}
                  className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {isAr ? 'إضافة' : 'Add'}
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newBeatDialogue}
                  onChange={(e) => setNewBeatDialogue(e.target.value)}
                  placeholder={isAr ? 'نص الحوار...' : 'Dialogue line...'}
                  className="bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-xs text-[#E8ECF4]"
                />
                <input
                  type="text"
                  value={newBeatObjective}
                  onChange={(e) => setNewBeatObjective(e.target.value)}
                  placeholder={isAr ? 'الهدف في هذا المستوى...' : 'Stage objective...'}
                  className="bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-xs text-[#E8ECF4]"
                />
              </div>
            </div>

            {/* Existing Story Beats List */}
            <div className="space-y-3">
              {activeStory.beats.map((b) => (
                <div
                  key={b.id}
                  className="p-4 bg-[#111521] border border-[#1E2536] rounded-lg space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                      <select
                        value={b.levelNumber}
                        onChange={(e) => updateBeat(b.id, { levelNumber: Number(e.target.value) })}
                        className="bg-[#0B0E17] border border-[#252E44] rounded px-2 py-1 text-[11px] text-[#94A3B8]"
                      >
                        {activeEdition.levels.map((lv) => (
                          <option key={lv.levelNumber} value={lv.levelNumber}>
                            {lv.levelNumber}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={isAr ? b.titleAr : b.title}
                        onChange={(e) =>
                          updateBeat(b.id, isAr ? { titleAr: e.target.value } : { title: e.target.value })
                        }
                        className="flex-1 bg-transparent border-b border-transparent focus:border-[#FDE047] text-xs font-semibold text-[#FDE047] outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateStory((s) => ({
                          ...s,
                          beats: s.beats.filter((x) => x.id !== b.id),
                        }))
                      }
                      className="text-[#94A3B8] hover:text-[#FB7185] p-1 cursor-pointer"
                      title={isAr ? 'حذف' : 'Delete'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                    <input
                      type="text"
                      value={isAr ? b.speakerAr : b.speaker}
                      onChange={(e) =>
                        updateBeat(b.id, isAr ? { speakerAr: e.target.value } : { speaker: e.target.value })
                      }
                      className="bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-xs text-[#E8ECF4]"
                      placeholder={isAr ? 'المتحدث' : 'Speaker'}
                    />
                    <input
                      type="text"
                      value={isAr ? b.dialogueAr : b.dialogue}
                      onChange={(e) =>
                        updateBeat(b.id, isAr ? { dialogueAr: e.target.value } : { dialogue: e.target.value })
                      }
                      className="md:col-span-3 bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-xs text-[#E8ECF4]"
                      placeholder={isAr ? 'الحوار' : 'Dialogue'}
                    />
                  </div>
                  <input
                    type="text"
                    value={isAr ? b.objectiveAr : b.objective}
                    onChange={(e) =>
                      updateBeat(b.id, isAr ? { objectiveAr: e.target.value } : { objective: e.target.value })
                    }
                    className="w-full bg-[#0B0E17] border border-[#252E44] rounded px-2.5 py-1.5 text-[11px] text-[#94A3B8]"
                    placeholder={isAr ? 'هدف المستوى' : 'Stage objective'}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PRODUCTION, LIVE PREVIEW & PUBLISH */}
        {studioTab === 'publish' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <h2 className="text-xl font-bold text-[#F8FAFC]">
                  {isAr ? 'الإنتاج، المعاينة الحية والنشر (20 مستوى)' : 'Produce, Live Preview & Publish (20 Realms)'}
                </h2>
                <p className="text-sm text-[#94A3B8]">
                  {isAr
                    ? 'شاهد النتيجة كلعبة HTML5 مستقلة قابلة للنشر مباشرة داخل الصفحة، أعد إنتاج إصدار جديد مع القصة المعدّلة، أو نزّل الملف النهائي.'
                    : 'Preview the publishable standalone HTML5 game live, re-produce versioned builds with your edited story, or download the final package.'}
                </p>
              </div>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab('workflows')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] text-xs font-semibold text-[#F8FAFC] cursor-pointer"
                >
                  <Workflow className="w-4 h-4 text-[#7DD3FC]" />
                  {isAr ? 'فتح في الوورك فلو وخط الإنتاج' : 'Open in Workflow Pipeline'}
                </button>
              )}
            </div>

            <div className="p-5 bg-[#111521] border border-[#1E2536] rounded-lg grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              <div>
                <div className="text-xs text-[#94A3B8]">{isAr ? 'النسخة' : 'Edition'}</div>
                <div className="font-semibold text-[#F8FAFC] mt-0.5 truncate">{isAr ? activeEdition.titleAr : activeEdition.title}</div>
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">{isAr ? 'الإصدار' : 'Version'}</div>
                <div className="font-semibold text-[#FDE047] mt-0.5">v{activeEdition.version ?? 1}</div>
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">{isAr ? 'المستويات / القصة' : 'Realms / Story'}</div>
                <div className="font-semibold text-[#F8FAFC] mt-0.5">{activeEdition.levels.length} / {activeStory.beats.length}</div>
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">{isAr ? 'التقدم' : 'Progress'}</div>
                <div className="font-semibold text-[#4ADE80] mt-0.5">{clearedCount}/20 · Geo {editionProgress.totalGeo}</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setShowPublishPreview((v) => !v)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                {showPublishPreview
                  ? isAr ? 'إخفاء معاينة النتيجة' : 'Hide Live Preview'
                  : isAr ? 'معاينة النتيجة كلعبة قابلة للنشر' : 'Preview Publishable Game'}
              </button>
              <button
                type="button"
                onClick={handleReproduceEdition}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#1E293B] hover:bg-[#334155] border border-[#475569] text-[#FDE047] text-sm font-semibold cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                {isAr ? `إعادة الإنتاج (v${(activeEdition.version ?? 1) + 1})` : `Re-produce (v${(activeEdition.version ?? 1) + 1})`}
              </button>
              <button
                type="button"
                onClick={downloadHtml}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#F8FAFC] hover:bg-[#E2E8F0] text-[#0B0D14] text-sm font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                {isAr ? 'تنزيل HTML5 للنشر' : 'Download HTML5 Game'}
              </button>
              <button
                type="button"
                onClick={downloadJson}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] text-[#F8FAFC] text-sm font-medium cursor-pointer"
              >
                <FileCode2 className="w-4 h-4" />
                {isAr ? 'تصدير JSON' : 'Export JSON'}
              </button>
            </div>

            {showPublishPreview && (
              <div className="space-y-2">
                <div className="text-xs text-[#94A3B8]">
                  {isAr
                    ? 'معاينة حية لملف HTML5 النهائي القابل للنشر (نفس النسخة التي يتم تنزيلها ومشاركتها).'
                    : 'Live sandbox preview of the exact standalone HTML5 build exported for publishing.'}
                </div>
                <iframe
                  title={activeEdition.title}
                  srcDoc={publishableHtml}
                  sandbox="allow-scripts"
                  className="w-full h-[640px] rounded-xl border border-[#2B3550] bg-[#07090F]"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
