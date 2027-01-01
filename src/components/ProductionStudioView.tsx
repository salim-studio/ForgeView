import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Crosshair,
  Download,
  Gamepad2,
  Globe,
  Layers,
  Package,
  Play,
  Plus,
  Rocket,
  RotateCcw,
  Search,
  Settings,
  Shield,
  Sliders,
  Sun,
  Trash2,
  Volume2,
  Wrench,
} from 'lucide-react';
import franceImg from '../assets/images/warfront_france_ww2_1798704491686.jpg';
import vietnamImg from '../assets/images/warfront_vietnam_1968_1798704492314.jpg';
import russiaImg from '../assets/images/warfront_russia_1942_1798704493133.jpg';
import iraqImg from '../assets/images/warfront_iraq_2004_1798704492868.jpg';
import ukraineImg from '../assets/images/warfront_ukraine_2023_1798704493889.jpg';
import type { ForgeProject, GameEngine, Language, WorkspaceTab } from '../types/forge';
import type {
  GameProductionConfig,
  ProductionGameId,
  StudioBuildRecord,
  StudioCategory,
  StudioConfigMap,
  StudioDifficulty,
  StudioEngineChoice,
  StudioTargetPlatform,
  StudioWeatherKind,
} from '../types/productionStudio';
import {
  PRODUCTION_GAME_IDS,
  computeReadinessPct,
  downloadAllGamesSuiteBundle,
  downloadSingleProductionBundle,
  resetStudioConfig,
} from '../data/productionStudioCatalog';

interface ProductionStudioViewProps {
  language: Language;
  configs: StudioConfigMap;
  onUpdateConfig: (id: ProductionGameId, updater: (prev: GameProductionConfig) => GameProductionConfig) => void;
  onReplaceAllConfigs: (next: StudioConfigMap) => void;
  initialGameId?: ProductionGameId;
  forgeProject: ForgeProject;
  onLaunchGame: (tab: WorkspaceTab) => void;
  onExportEngine: (engine: GameEngine) => void;
  onOpenExportTab: () => void;
  onNotify?: (message: string) => void;
}

type EditorTab =
  | 'overview'
  | 'gameplay'
  | 'graphics'
  | 'weapons'
  | 'characters'
  | 'audio'
  | 'produce';

const BANNER_MAP: Record<NonNullable<GameProductionConfig['bannerKey']>, string> = {
  france_ww2: franceImg,
  vietnam_1968: vietnamImg,
  russia_1942: russiaImg,
  iraq_2004: iraqImg,
  ukraine_2023: ukraineImg,
};

const BUILD_STEPS_EN = [
  'Validating game configuration & world schema',
  'Packing weapons, traps & entity overrides',
  'Baking lighting, fog & weather profile',
  'Linking audio, HUD & control bindings',
  'Signing production release bundle',
];

const BUILD_STEPS_AR = [
  'التحقق من إعدادات اللعبة ومخطط العوالم',
  'حزم الأسلحة والفخاخ وتعديلات الكائنات',
  'تجهيز الإضاءة والضباب وملف الطقس',
  'ربط الصوت والواجهة وعناصر التحكم',
  'توقيع حزمة الإنتاج النهائية',
];

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  suffix = '',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  suffix?: string;
  onChange: (next: number) => void;
}) {
  const formatted = step < 0.01 ? value.toFixed(4) : step < 1 ? value.toFixed(2) : Math.round(value).toString();
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-[#374151]">{label}</span>
        <span className="font-code tabular-nums text-[#111827] font-semibold">
          {formatted}
          {suffix}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full accent-[#2563EB] cursor-pointer"
      />
    </label>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 border-b border-[#F1F3F6] last:border-b-0">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-[#111827]">{label}</div>
        {hint && <div className="text-[11px] text-[#6B7280] mt-0.5">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-[#2563EB]' : 'bg-[#D1D5DB]'
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </div>
  );
}

export function ProductionStudioView({
  language,
  configs,
  onUpdateConfig,
  onReplaceAllConfigs,
  initialGameId,
  forgeProject,
  onLaunchGame,
  onExportEngine,
  onOpenExportTab,
  onNotify,
}: ProductionStudioViewProps) {
  const isAr = language === 'ar';
  const [selectedId, setSelectedId] = useState<ProductionGameId>(
    initialGameId && configs[initialGameId] ? initialGameId : 'warfront3d'
  );
  const [categoryFilter, setCategoryFilter] = useState<StudioCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editorTab, setEditorTab] = useState<EditorTab>('overview');
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [producing, setProducing] = useState(false);
  const [produceStep, setProduceStep] = useState(-1);
  const [packagingSuite, setPackagingSuite] = useState(false);
  const [newWeaponName, setNewWeaponName] = useState('');
  const [newWorldName, setNewWorldName] = useState('');

  const allList = useMemo(() => PRODUCTION_GAME_IDS.map((id) => configs[id]), [configs]);
  const selected = configs[selectedId] ?? configs.warfront3d;
  const readinessPct = computeReadinessPct(selected);
  const producedCount = allList.filter((c) => c.buildStatus === 'produced').length;

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allList.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.titleAr.toLowerCase().includes(q) ||
        item.genre.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
      );
    });
  }, [allList, categoryFilter, searchQuery]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    onNotify?.(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? null : prev));
    }, 4000);
  };

  const patch = (partial: Partial<GameProductionConfig>) => {
    onUpdateConfig(selected.id, (prev) => ({ ...prev, ...partial }));
  };

  const applyDifficultyPreset = (diff: StudioDifficulty) => {
    const preset: Partial<GameProductionConfig> =
      diff === 'easy'
        ? {
            difficulty: 'easy',
            enemyHealthMult: 0.72,
            enemyDamageMult: 0.65,
            playerSpeedMult: 1.1,
            aiAggression: 0.75,
          }
        : diff === 'hard'
          ? {
              difficulty: 'hard',
              enemyHealthMult: 1.32,
              enemyDamageMult: 1.28,
              playerSpeedMult: 1,
              aiAggression: 1.35,
            }
          : diff === 'brutal'
            ? {
                difficulty: 'brutal',
                enemyHealthMult: 1.65,
                enemyDamageMult: 1.6,
                playerSpeedMult: 1,
                aiAggression: 1.75,
              }
            : {
                difficulty: 'normal',
                enemyHealthMult: 1,
                enemyDamageMult: 1,
                playerSpeedMult: 1,
                aiAggression: 1,
              };
    patch(preset);
    showToast(
      isAr
        ? `تم تطبيق مستوى الصعوبة: ${diff}`
        : `Applied ${diff} difficulty preset`
    );
  };

  const handleProduceGame = () => {
    if (producing) return;
    setEditorTab('produce');
    setProducing(true);
    setProduceStep(0);

    const steps = isAr ? BUILD_STEPS_AR : BUILD_STEPS_EN;
    let current = 0;
    const tick = () => {
      current += 1;
      if (current < steps.length) {
        setProduceStep(current);
        window.setTimeout(tick, 280);
      } else {
        const nextBuildNum = selected.buildNumber + 1;
        const stamp = new Date().toISOString();
        const record: StudioBuildRecord = {
          id: `build-${Date.now()}`,
          version: selected.version,
          buildNumber: nextBuildNum,
          platform: selected.targetPlatform,
          engine: selected.engine,
          builtAt: stamp,
          readinessPct: computeReadinessPct(selected),
          notes: selected.releaseNotes,
        };
        onUpdateConfig(selected.id, (prev) => ({
          ...prev,
          buildStatus: 'produced',
          buildNumber: nextBuildNum,
          lastBuiltAt: stamp,
          buildHistory: [record, ...prev.buildHistory].slice(0, 10),
        }));
        setProducing(false);
        setProduceStep(steps.length);
        showToast(
          isAr
            ? `تم إنتاج ${selected.titleAr} بنجاح (Build #${nextBuildNum})`
            : `Produced ${selected.title} v${selected.version} (Build #${nextBuildNum})`
        );
      }
    };
    window.setTimeout(tick, 280);
  };

  const handleDownloadSingle = async () => {
    const filename = await downloadSingleProductionBundle(selected, forgeProject);
    showToast(isAr ? `تم تنزيل الحزمة: ${filename}` : `Downloaded ${filename}`);
  };

  const handleProduceAndDownloadAll = async () => {
    if (packagingSuite) return;
    setPackagingSuite(true);
    try {
      const stamp = new Date().toISOString();
      const nextMap = { ...configs };
      for (const id of PRODUCTION_GAME_IDS) {
        const cfg = configs[id];
        const nextBuild = cfg.buildNumber + 1;
        nextMap[id] = {
          ...cfg,
          buildStatus: 'produced',
          buildNumber: nextBuild,
          lastBuiltAt: stamp,
          buildHistory: [
            {
              id: `suite-${id}-${Date.now()}`,
              version: cfg.version,
              buildNumber: nextBuild,
              platform: cfg.targetPlatform,
              engine: cfg.engine,
              builtAt: stamp,
              readinessPct: computeReadinessPct(cfg),
              notes: 'Packaged in Complete 13-Game Production Suite',
            },
            ...cfg.buildHistory,
          ].slice(0, 10),
        };
      }
      onReplaceAllConfigs(nextMap);
      const filename = await downloadAllGamesSuiteBundle(nextMap, forgeProject);
      showToast(
        isAr
          ? `تم إنتاج وتنزيل حزمة جميع الألعاب (13): ${filename}`
          : `Produced & downloaded all 13 games: ${filename}`
      );
    } finally {
      setPackagingSuite(false);
    }
  };

  const handleResetGame = () => {
    const reset = resetStudioConfig(selected.id);
    onUpdateConfig(selected.id, () => reset);
    showToast(
      isAr
        ? `تمت استعادة الإعدادات الأصلية لـ ${selected.titleAr}`
        : `Reset ${selected.title} to factory defaults`
    );
  };

  const handleDuplicatePreset = () => {
    const nextVersion = `${selected.version}-custom`;
    patch({ version: nextVersion, buildStatus: 'staging' });
    showToast(
      isAr
        ? `تم تجهيز نسخة مخصصة: ${nextVersion}`
        : `Created staging copy ${nextVersion}`
    );
  };

  const addCustomWeapon = () => {
    const trimmed = newWeaponName.trim();
    if (!trimmed) return;
    onUpdateConfig(selected.id, (prev) => ({
      ...prev,
      weapons: [
        ...prev.weapons,
        {
          id: `custom_wpn_${Date.now()}`,
          name: trimmed,
          category: 'ar',
          damage: 45,
          magSize: 30,
          fireRateMult: 1,
          range: 100,
          color: prev.accentColor,
          enabled: true,
        },
      ],
    }));
    setNewWeaponName('');
  };

  const addCustomWorld = () => {
    const trimmed = newWorldName.trim();
    if (!trimmed) return;
    onUpdateConfig(selected.id, (prev) => ({
      ...prev,
      worlds: [
        ...prev.worlds,
        {
          id: `custom_world_${Date.now()}`,
          name: trimmed,
          enabled: true,
          enemyCount: prev.enemyCountBase,
          timeLabel: 'Custom',
        },
      ],
    }));
    setNewWorldName('');
  };

  const bannerSrc = selected.bannerKey ? BANNER_MAP[selected.bannerKey] : undefined;
  const showBannerImg = Boolean(bannerSrc && !brokenImages[selected.id]);

  const editorTabs: Array<{ id: EditorTab; label: string; icon: typeof Layers }> = [
    { id: 'overview', label: isAr ? 'نظرة عامة والعوالم' : 'Overview & Worlds', icon: Globe },
    { id: 'gameplay', label: isAr ? 'اللعب والفخاخ' : 'Gameplay & Traps', icon: Sliders },
    { id: 'graphics', label: isAr ? 'الجرافيك والطقس' : 'Graphics & Weather', icon: Sun },
    { id: 'weapons', label: isAr ? 'الأسلحة' : 'Weapons', icon: Crosshair },
    { id: 'characters', label: isAr ? 'الشخصيات والأعداء' : 'Characters & AI', icon: Shield },
    { id: 'audio', label: isAr ? 'الصوت والواجهة' : 'Audio & HUD', icon: Volume2 },
    { id: 'produce', label: isAr ? 'الإنتاج والتصدير' : 'Build & Produce', icon: Rocket },
  ];

  const categories: Array<{ id: StudioCategory; label: string }> = [
    { id: 'all', label: isAr ? `الكل (${allList.length})` : `All (${allList.length})` },
    { id: '3d_action', label: isAr ? 'أكشن 3D' : '3D Action' },
    { id: 'fighting_25d', label: isAr ? 'قتال 2.5D' : '2.5D Fighter' },
    { id: '2d_strategy', label: isAr ? '2D واستراتيجية' : '2D & Strategy' },
    { id: 'editor', label: isAr ? 'المحرر' : 'Editor' },
  ];

  const buildSteps = isAr ? BUILD_STEPS_AR : BUILD_STEPS_EN;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="flex flex-col gap-4 text-[#111827]"
    >
      {/* Top Studio Action Bar */}
      <div className="bg-white border border-[#E2E5EA] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] tabular-nums">
            <span>{isAr ? 'ستوديو التعديل والإنتاج الموحد' : 'Unified Edit & Production Studio'}</span>
            <span aria-hidden="true">·</span>
            <span>{allList.length} {isAr ? 'ألعاب مسجّلة' : 'registered games'}</span>
            <span aria-hidden="true">·</span>
            <span>{producedCount}/{allList.length} {isAr ? 'جاهزة ومنتجة' : 'produced'}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-[#111827] mt-0.5">
            {isAr ? 'عدّل كل لعبة وأنتج نسختك النهائية' : 'Edit Every Game & Produce Your Release'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleProduceAndDownloadAll}
            disabled={packagingSuite}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Package className="w-4 h-4 shrink-0" />
            <span>
              {packagingSuite
                ? isAr
                  ? 'جاري حزم الكل...'
                  : 'Packaging All...'
                : isAr
                  ? 'إنتاج وتنزيل جميع الألعاب (13)'
                  : 'Produce All 13 Games (.zip)'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onLaunchGame(selected.workspaceTab)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-[#F9FAFB] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 shrink-0" />
            <span>{isAr ? 'تشغيل اللعبة الآن' : 'Launch Game'}</span>
          </button>

          <button
            type="button"
            onClick={handleProduceGame}
            disabled={producing}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
          >
            <Rocket className="w-4 h-4 shrink-0" />
            <span>
              {producing
                ? isAr
                  ? 'جاري الإنتاج...'
                  : 'Producing...'
                : isAr
                  ? 'إنتاج اللعبة'
                  : 'Produce Game'}
            </span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-lg px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            {statusMessage}
          </span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-[#047857] hover:underline cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'إغلاق' : 'Dismiss'}
          </button>
        </div>
      )}

      {/* 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[290px_minmax(0,1fr)_280px] gap-4 items-start">
        {/* Left Rail: All 13 Games Catalog */}
        <aside className="bg-white border border-[#E2E5EA] rounded-xl p-4 space-y-3 xl:sticky xl:top-20">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#111827]">
              {isAr ? 'كل الألعاب (13)' : 'All Games (13)'}
            </h2>
            <span className="text-xs font-code tabular-nums text-[#6B7280]">
              {filteredList.length}
            </span>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#6B7280] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? 'ابحث عن لعبة...' : 'Search games...'}
              className="w-full ps-8 pe-3 py-1.5 rounded-lg border border-[#E2E5EA] bg-[#F9FAFB] text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#2563EB]"
            />
          </div>

          <div className="flex flex-wrap gap-1">
            {categories.map((cat) => {
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#111827] text-white'
                      : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-[#F1F3F6] max-h-[640px] overflow-y-auto -mx-2 px-2">
            {filteredList.map((game) => {
              const active = game.id === selected.id;
              return (
                <button
                  key={game.id}
                  type="button"
                  onClick={() => setSelectedId(game.id)}
                  className={`w-full text-start py-2.5 px-2.5 rounded-lg my-0.5 transition-colors cursor-pointer flex items-start gap-2.5 ${
                    active
                      ? 'bg-[#EFF6FF] text-[#111827]'
                      : 'hover:bg-[#F9FAFB] text-[#374151]'
                  }`}
                >
                  <span
                    className="w-2.5 h-8 rounded-sm shrink-0 mt-0.5"
                    style={{ backgroundColor: game.coverAccent }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#111827] truncate">
                      {isAr ? game.titleAr : game.title}
                    </div>
                    <div className="text-[11px] text-[#6B7280] truncate mt-0.5 tabular-nums">
                      {game.worldCountLabel} · v{game.version}
                    </div>
                    <div
                      className={`text-[10px] font-medium mt-0.5 ${
                        game.buildStatus === 'produced'
                          ? 'text-[#059669]'
                          : game.buildStatus === 'staging'
                            ? 'text-[#D97706]'
                            : 'text-[#6B7280]'
                      }`}
                    >
                      {game.buildStatus === 'produced'
                        ? isAr
                          ? `منتجة · بناء #${game.buildNumber}`
                          : `Produced · Build #${game.buildNumber}`
                        : game.buildStatus === 'staging'
                          ? isAr
                            ? 'قيد التجهيز'
                            : 'Staging'
                          : isAr
                            ? 'مسودة قابلة للتعديل'
                            : 'Draft'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center Stage: Live Game Header + 7 Deep Edit Tabs */}
        <section className="bg-white border border-[#E2E5EA] rounded-xl overflow-hidden min-w-0">
          {/* Selected Game Preview Banner */}
          <div
            className="relative h-44 sm:h-48 flex items-end p-5 overflow-hidden"
            style={{
              background: `linear-gradient(135deg, ${selected.coverSecondary} 0%, ${selected.coverAccent} 100%)`,
            }}
          >
            {showBannerImg && (
              <img
                src={bannerSrc}
                alt={selected.title}
                referrerPolicy="no-referrer"
                onError={() =>
                  setBrokenImages((prev) => ({ ...prev, [selected.id]: true }))
                }
                className="absolute inset-0 w-full h-full object-cover opacity-75"
              />
            )}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.88) 100%)',
              }}
            />
            <div className="relative z-10 w-full flex flex-wrap items-end justify-between gap-4 text-white">
              <div className="min-w-0 max-w-xl">
                <div className="text-xs text-slate-200 tabular-nums">
                  {isAr ? selected.genreAr : selected.genre} · {selected.worldCountLabel} · {selected.worldScaleLabel}
                </div>
                <h2 className="text-2xl font-bold tracking-tight truncate mt-0.5">
                  {isAr ? selected.titleAr : selected.title}
                </h2>
                <p className="text-xs text-slate-200 mt-1 line-clamp-2">
                  {isAr ? selected.descriptionAr : selected.description}
                </p>
              </div>
              <div className="text-end font-code text-xs text-slate-200 tabular-nums shrink-0">
                <div>v{selected.version}</div>
                <div className="text-amber-300 font-semibold">
                  {selected.targetPlatform.toUpperCase()} · {selected.engine.toUpperCase()}
                </div>
              </div>
            </div>
          </div>

          {/* Editor Section Tabs */}
          <div className="border-b border-[#E2E5EA] px-4 py-2 flex items-center gap-1 overflow-x-auto bg-[#F9FAFB]">
            {editorTabs.map((t) => {
              const Icon = t.icon;
              const active = editorTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setEditorTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white border border-[#D1D5DB] text-[#111827] font-semibold'
                      : 'border border-transparent text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Editor Body */}
          <div className="p-5 sm:p-6 space-y-6">
            {editorTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'اسم اللعبة (إنجليزي)' : 'Game Title (English)'}
                    </span>
                    <input
                      type="text"
                      value={selected.title}
                      onChange={(e) => patch({ title: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'اسم اللعبة (عربي)' : 'Game Title (Arabic)'}
                    </span>
                    <input
                      type="text"
                      value={selected.titleAr}
                      onChange={(e) => patch({ titleAr: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'الإصدار' : 'Version'}
                    </span>
                    <input
                      type="text"
                      value={selected.version}
                      onChange={(e) => patch({ version: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs font-code focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'الاستوديو / المؤلف' : 'Studio / Author'}
                    </span>
                    <input
                      type="text"
                      value={selected.author}
                      onChange={(e) => patch({ author: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs focus:outline-none focus:border-[#2563EB]"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#374151]">
                    {isAr ? 'وصف اللعبة' : 'Game Description'}
                  </span>
                  <textarea
                    rows={3}
                    value={isAr ? selected.descriptionAr : selected.description}
                    onChange={(e) =>
                      patch(isAr ? { descriptionAr: e.target.value } : { description: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs focus:outline-none focus:border-[#2563EB]"
                  />
                </label>

                <div className="space-y-3 pt-2 border-t border-[#E5E7EB]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#111827]">
                        {isAr ? 'العوالم والمراحل القابلة للتعديل' : 'Editable Worlds & Stages'}
                      </h3>
                      <p className="text-xs text-[#6B7280]">
                        {selected.worlds.filter((w) => w.enabled).length}/{selected.worlds.length}{' '}
                        {isAr ? 'مفعّلة' : 'enabled'} · {selected.worldScaleLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={newWorldName}
                        onChange={(e) => setNewWorldName(e.target.value)}
                        placeholder={isAr ? 'اسم عالم جديد...' : 'New world name...'}
                        className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] text-xs focus:outline-none focus:border-[#2563EB]"
                      />
                      <button
                        type="button"
                        onClick={addCustomWorld}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>{isAr ? 'إضافة عالم' : 'Add World'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="divide-y divide-[#F1F3F6] border border-[#E5E7EB] rounded-lg overflow-hidden">
                    {selected.worlds.map((world, idx) => (
                      <div
                        key={world.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-white"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={world.enabled}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                worlds: prev.worlds.map((w, i) =>
                                  i === idx ? { ...w, enabled: e.target.checked } : w
                                ),
                              }))
                            }
                            className="accent-[#2563EB] cursor-pointer"
                          />
                          <input
                            type="text"
                            value={world.name}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                worlds: prev.worlds.map((w, i) =>
                                  i === idx ? { ...w, name: e.target.value } : w
                                ),
                              }))
                            }
                            className="min-w-[160px] flex-1 px-2 py-1 rounded border border-transparent hover:border-[#E5E7EB] focus:border-[#2563EB] text-xs font-medium text-[#111827] focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center gap-3 text-xs text-[#6B7280] tabular-nums">
                          <span>{world.timeLabel}</span>
                          <label className="flex items-center gap-1.5">
                            <span>{isAr ? 'أعداء' : 'Enemies'}</span>
                            <input
                              type="number"
                              min={1}
                              max={60}
                              value={world.enemyCount}
                              onChange={(e) =>
                                onUpdateConfig(selected.id, (prev) => ({
                                  ...prev,
                                  worlds: prev.worlds.map((w, i) =>
                                    i === idx
                                      ? { ...w, enemyCount: Math.max(1, Math.min(60, Number(e.target.value) || 1)) }
                                      : w
                                  ),
                                }))
                              }
                              className="w-14 px-2 py-1 rounded border border-[#D1D5DB] text-xs font-code text-[#111827]"
                            />
                          </label>
                          {selected.worlds.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateConfig(selected.id, (prev) => ({
                                  ...prev,
                                  worlds: prev.worlds.filter((_, i) => i !== idx),
                                }))
                              }
                              aria-label="Remove world"
                              className="text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {editorTab === 'gameplay' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-[#111827] mb-2">
                    {isAr ? 'مستوى الصعوبة' : 'Difficulty Preset'}
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['easy', 'normal', 'hard', 'brutal'] as StudioDifficulty[]).map((d) => {
                      const active = selected.difficulty === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => applyDifficultyPreset(d)}
                          className={`py-2 px-3 rounded-lg border text-xs font-semibold capitalize transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#111827] border-[#111827] text-white'
                              : 'bg-white border-[#D1D5DB] text-[#374151] hover:bg-[#F9FAFB]'
                          }`}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#E5E7EB]">
                  <SliderRow
                    label={isAr ? 'صحة اللاعب القصوى' : 'Player Max HP'}
                    value={selected.playerMaxHp}
                    min={40}
                    max={400}
                    step={5}
                    onChange={(v) => patch({ playerMaxHp: v })}
                  />
                  <SliderRow
                    label={isAr ? 'سرعة حركة اللاعب' : 'Player Speed Multiplier'}
                    value={selected.playerSpeedMult}
                    min={0.6}
                    max={2}
                    step={0.05}
                    suffix="×"
                    onChange={(v) => patch({ playerSpeedMult: v })}
                  />
                  <SliderRow
                    label={isAr ? 'مضاعف ضرر اللاعب' : 'Player Damage Multiplier'}
                    value={selected.damageMult}
                    min={0.5}
                    max={3}
                    step={0.05}
                    suffix="×"
                    onChange={(v) => patch({ damageMult: v })}
                  />
                  <SliderRow
                    label={isAr ? 'عدد الأعداء الأساسي' : 'Base Enemy Count'}
                    value={selected.enemyCountBase}
                    min={1}
                    max={40}
                    step={1}
                    onChange={(v) => patch({ enemyCountBase: v })}
                  />
                  <SliderRow
                    label={isAr ? 'صحة الأعداء' : 'Enemy Health Multiplier'}
                    value={selected.enemyHealthMult}
                    min={0.4}
                    max={2.5}
                    step={0.05}
                    suffix="×"
                    onChange={(v) => patch({ enemyHealthMult: v })}
                  />
                  <SliderRow
                    label={isAr ? 'ضرر الأعداء' : 'Enemy Damage Multiplier'}
                    value={selected.enemyDamageMult}
                    min={0.4}
                    max={2.5}
                    step={0.05}
                    suffix="×"
                    onChange={(v) => patch({ enemyDamageMult: v })}
                  />
                  <SliderRow
                    label={isAr ? 'الجاذبية' : 'Gravity'}
                    value={selected.gravity}
                    min={8}
                    max={36}
                    step={1}
                    suffix=" m/s²"
                    onChange={(v) => patch({ gravity: v })}
                  />
                  <SliderRow
                    label={isAr ? 'قوة القفز' : 'Jump Force Multiplier'}
                    value={selected.jumpForceMult}
                    min={0.6}
                    max={1.8}
                    step={0.05}
                    suffix="×"
                    onChange={(v) => patch({ jumpForceMult: v })}
                  />
                  <SliderRow
                    label={isAr ? 'الإسعافات الأولية' : 'Starting Medkits'}
                    value={selected.startingMedkits}
                    min={0}
                    max={10}
                    step={1}
                    onChange={(v) => patch({ startingMedkits: v })}
                  />
                  <SliderRow
                    label={isAr ? 'القنابل اليدوية' : 'Starting Grenades'}
                    value={selected.startingGrenades}
                    min={0}
                    max={10}
                    step={1}
                    onChange={(v) => patch({ startingGrenades: v })}
                  />
                </div>

                <div className="pt-2 border-t border-[#E5E7EB] space-y-3">
                  <ToggleRow
                    label={isAr ? 'تفعيل الفخاخ التكتيكية' : 'Enable Tactical Traps'}
                    hint={
                      isAr
                        ? 'ألغام، أسلاك شائكة، فخاخ دببة، براميل متفجرة'
                        : 'Landmines, tripwires, bear traps, barbed wire, explosive barrels'
                    }
                    checked={selected.trapsEnabled}
                    onChange={(v) => patch({ trapsEnabled: v })}
                  />
                  {selected.trapsEnabled && (
                    <SliderRow
                      label={isAr ? 'كثافة الفخاخ' : 'Trap Density'}
                      value={selected.trapDensity}
                      min={0.2}
                      max={2}
                      step={0.1}
                      suffix="×"
                      onChange={(v) => patch({ trapDensity: v })}
                    />
                  )}
                </div>
              </div>
            )}

            {editorTab === 'graphics' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'لون السماء' : 'Sky Color'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selected.skyColor}
                        onChange={(e) => patch({ skyColor: e.target.value })}
                        className="w-10 h-9 rounded border border-[#D1D5DB] cursor-pointer"
                      />
                      <span className="text-xs font-code text-[#4B5563]">{selected.skyColor}</span>
                    </div>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'لون الضباب' : 'Fog Color'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selected.fogColor}
                        onChange={(e) => patch({ fogColor: e.target.value })}
                        className="w-10 h-9 rounded border border-[#D1D5DB] cursor-pointer"
                      />
                      <span className="text-xs font-code text-[#4B5563]">{selected.fogColor}</span>
                    </div>
                  </label>
                  <label className="space-y-1.5">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'لون التمييز' : 'Accent Color'}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selected.accentColor}
                        onChange={(e) => patch({ accentColor: e.target.value, coverAccent: e.target.value })}
                        className="w-10 h-9 rounded border border-[#D1D5DB] cursor-pointer"
                      />
                      <span className="text-xs font-code text-[#4B5563]">{selected.accentColor}</span>
                    </div>
                  </label>
                </div>

                <div>
                  <span className="text-xs font-medium text-[#374151] block mb-2">
                    {isAr ? 'الطقس والبيئة الجوية' : 'Weather & Atmosphere'}
                  </span>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {(['clear', 'ash', 'rain', 'snow', 'dust', 'mist'] as StudioWeatherKind[]).map((w) => {
                      const active = selected.weather === w;
                      return (
                        <button
                          key={w}
                          type="button"
                          onClick={() => patch({ weather: w })}
                          className={`py-2 rounded-lg border text-xs font-medium capitalize transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2563EB] border-[#2563EB] text-white'
                              : 'bg-white border-[#D1D5DB] text-[#374151] hover:bg-[#F9FAFB]'
                          }`}
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#E5E7EB]">
                  <SliderRow
                    label={isAr ? 'كثافة الضباب' : 'Fog Density'}
                    value={selected.fogDensity}
                    min={0.0005}
                    max={0.015}
                    step={0.0005}
                    onChange={(v) => patch({ fogDensity: v })}
                  />
                  <SliderRow
                    label={isAr ? 'شدة الشمس والإضاءة' : 'Sun Intensity'}
                    value={selected.sunIntensity}
                    min={0.5}
                    max={2.6}
                    step={0.05}
                    onChange={(v) => patch({ sunIntensity: v })}
                  />
                  <SliderRow
                    label={isAr ? 'مجال رؤية الكاميرا (FOV)' : 'Camera FOV'}
                    value={selected.cameraFov}
                    min={45}
                    max={95}
                    step={1}
                    suffix="°"
                    onChange={(v) => patch({ cameraFov: v })}
                  />
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#374151] block">
                      {isAr ? 'جودة الظلال' : 'Shadow Quality'}
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['low', 'medium', 'high'] as const).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => patch({ shadowQuality: q })}
                          className={`py-1.5 rounded-lg border text-xs font-medium capitalize cursor-pointer ${
                            selected.shadowQuality === q
                              ? 'bg-[#111827] border-[#111827] text-white'
                              : 'bg-white border-[#D1D5DB] text-[#374151]'
                          }`}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {editorTab === 'weapons' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#111827]">
                      {isAr ? 'ترسانة الأسلحة القابلة للتخصيص' : 'Editable Weapon Arsenal'}
                    </h3>
                    <p className="text-xs text-[#6B7280]">
                      {isAr
                        ? 'عدّل الضرر وحجم المخزن وسرعة الإطلاق والمدى أو أضف سلاحاً جديداً.'
                        : 'Tune damage, magazine size, fire rate, range, and accent color or add a custom weapon.'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newWeaponName}
                      onChange={(e) => setNewWeaponName(e.target.value)}
                      placeholder={isAr ? 'اسم سلاح جديد...' : 'New weapon name...'}
                      className="px-3 py-1.5 rounded-lg border border-[#D1D5DB] text-xs focus:outline-none focus:border-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={addCustomWeapon}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isAr ? 'إضافة سلاح' : 'Add Weapon'}</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {selected.weapons.map((wpn, idx) => (
                    <div
                      key={wpn.id}
                      className="p-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 flex-1 min-w-[180px]">
                          <input
                            type="checkbox"
                            checked={wpn.enabled}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                weapons: prev.weapons.map((w, i) =>
                                  i === idx ? { ...w, enabled: e.target.checked } : w
                                ),
                              }))
                            }
                            className="accent-[#2563EB] cursor-pointer"
                          />
                          <input
                            type="color"
                            value={wpn.color}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                weapons: prev.weapons.map((w, i) =>
                                  i === idx ? { ...w, color: e.target.value } : w
                                ),
                              }))
                            }
                            className="w-6 h-6 rounded border border-[#D1D5DB] cursor-pointer shrink-0"
                          />
                          <input
                            type="text"
                            value={wpn.name}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                weapons: prev.weapons.map((w, i) =>
                                  i === idx ? { ...w, name: e.target.value } : w
                                ),
                              }))
                            }
                            className="flex-1 px-2 py-1 rounded border border-[#E5E7EB] bg-white text-xs font-semibold text-[#111827]"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-code text-[#6B7280] uppercase">
                            {wpn.category}
                          </span>
                          {selected.weapons.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateConfig(selected.id, (prev) => ({
                                  ...prev,
                                  weapons: prev.weapons.filter((_, i) => i !== idx),
                                }))
                              }
                              aria-label="Remove weapon"
                              className="text-[#9CA3AF] hover:text-[#DC2626] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#6B7280]">{isAr ? 'الضرر' : 'Damage'}</span>
                          <input
                            type="number"
                            min={1}
                            max={400}
                            value={wpn.damage}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                weapons: prev.weapons.map((w, i) =>
                                  i === idx ? { ...w, damage: Math.max(1, Number(e.target.value) || 1) } : w
                                ),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-[#D1D5DB] bg-white font-code tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#6B7280]">{isAr ? 'المخزن' : 'Mag Size'}</span>
                          <input
                            type="number"
                            min={1}
                            max={200}
                            value={wpn.magSize}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                weapons: prev.weapons.map((w, i) =>
                                  i === idx ? { ...w, magSize: Math.max(1, Number(e.target.value) || 1) } : w
                                ),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-[#D1D5DB] bg-white font-code tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#6B7280]">{isAr ? 'سرعة الإطلاق' : 'Fire Rate ×'}</span>
                          <input
                            type="number"
                            min={0.5}
                            max={2.5}
                            step={0.1}
                            value={wpn.fireRateMult}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                weapons: prev.weapons.map((w, i) =>
                                  i === idx
                                    ? { ...w, fireRateMult: Math.max(0.5, Math.min(2.5, Number(e.target.value) || 1)) }
                                    : w
                                ),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-[#D1D5DB] bg-white font-code tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] text-[#6B7280]">{isAr ? 'المدى (م)' : 'Range (m)'}</span>
                          <input
                            type="number"
                            min={4}
                            max={350}
                            value={wpn.range}
                            onChange={(e) =>
                              onUpdateConfig(selected.id, (prev) => ({
                                ...prev,
                                weapons: prev.weapons.map((w, i) =>
                                  i === idx ? { ...w, range: Math.max(4, Number(e.target.value) || 10) } : w
                                ),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded border border-[#D1D5DB] bg-white font-code tabular-nums"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {editorTab === 'characters' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'طراز الخوذة' : 'Helmet Style Profile'}
                    </span>
                    <input
                      type="text"
                      value={selected.customHelmetStyle}
                      onChange={(e) => patch({ customHelmetStyle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-medium text-[#374151]">
                      {isAr ? 'طراز الزي العسكري' : 'Uniform Style Profile'}
                    </span>
                    <input
                      type="text"
                      value={selected.customUniformStyle}
                      onChange={(e) => patch({ customUniformStyle: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs"
                    />
                  </label>
                </div>

                <SliderRow
                  label={isAr ? 'شراسة الذكاء الاصطناعي للأعداء' : 'Enemy AI Aggression'}
                  value={selected.aiAggression}
                  min={0.5}
                  max={2}
                  step={0.05}
                  suffix="×"
                  onChange={(v) => patch({ aiAggression: v })}
                />

                <div className="border-t border-[#E5E7EB] pt-2">
                  <ToggleRow
                    label={isAr ? 'مقاتلون مدرّعون (Heavy)' : 'Heavy Armored Enemies'}
                    hint={isAr ? 'صحة أعلى وسلاح دعم ثقيل' : 'Higher HP with heavy support weapons'}
                    checked={selected.enableHeavyEnemies}
                    onChange={(v) => patch({ enableHeavyEnemies: v })}
                  />
                  <ToggleRow
                    label={isAr ? 'قناصة (Snipers)' : 'Sniper Enemies'}
                    hint={isAr ? 'مدى بعيد وبريق منظار تحذيري' : 'Long range with warning scope glint'}
                    checked={selected.enableSniperEnemies}
                    onChange={(v) => patch({ enableSniperEnemies: v })}
                  />
                  <ToggleRow
                    label={isAr ? 'مقاتلو الالتفاف (Flankers)' : 'Flanker Enemies'}
                    hint={isAr ? 'حركة سريعة ومناورة جانبية' : 'Fast movement and side flanking routes'}
                    checked={selected.enableFlankerEnemies}
                    onChange={(v) => patch({ enableFlankerEnemies: v })}
                  />
                  <ToggleRow
                    label={isAr ? 'تفعيل الزعماء (Bosses)' : 'Enable Boss Encounters'}
                    hint={isAr ? 'زعماء المراحل والمعارك الخاصة' : 'Multi-phase boss fights where applicable'}
                    checked={selected.bossesEnabled}
                    onChange={(v) => patch({ bossesEnabled: v })}
                  />
                </div>
              </div>
            )}

            {editorTab === 'audio' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <SliderRow
                    label={isAr ? 'صوت الموسيقى' : 'Music Volume'}
                    value={Math.round(selected.musicVolume * 100)}
                    min={0}
                    max={100}
                    step={5}
                    suffix="%"
                    onChange={(v) => patch({ musicVolume: v / 100 })}
                  />
                  <SliderRow
                    label={isAr ? 'المؤثرات الصوتية' : 'SFX Volume'}
                    value={Math.round(selected.sfxVolume * 100)}
                    min={0}
                    max={100}
                    step={5}
                    suffix="%"
                    onChange={(v) => patch({ sfxVolume: v / 100 })}
                  />
                  <SliderRow
                    label={isAr ? 'إيقاع الموسيقى (BPM)' : 'Music Tempo (BPM)'}
                    value={selected.musicBpm}
                    min={70}
                    max={165}
                    step={2}
                    onChange={(v) => patch({ musicBpm: v })}
                  />
                </div>

                <div className="border-t border-[#E5E7EB] pt-2">
                  <h3 className="text-sm font-bold text-[#111827] mb-1">
                    {isAr ? 'عناصر واجهة اللعب (HUD)' : 'HUD Elements'}
                  </h3>
                  <ToggleRow
                    label={isAr ? 'إظهار الخريطة المصغّرة / الرادار' : 'Show Minimap / Radar'}
                    checked={selected.showMinimap}
                    onChange={(v) => patch({ showMinimap: v })}
                  />
                  <ToggleRow
                    label={isAr ? 'إظهار سجل الإصابات والقتل' : 'Show Kill Feed'}
                    checked={selected.showKillFeed}
                    onChange={(v) => patch({ showKillFeed: v })}
                  />
                  <ToggleRow
                    label={isAr ? 'إظهار مؤشر التصويب' : 'Show Crosshair'}
                    checked={selected.showCrosshair}
                    onChange={(v) => patch({ showCrosshair: v })}
                  />
                  <ToggleRow
                    label={isAr ? 'إظهار البوصلة واتجاه الهدف' : 'Show Objective Compass'}
                    checked={selected.showCompass}
                    onChange={(v) => patch({ showCompass: v })}
                  />
                  <ToggleRow
                    label={isAr ? 'إظهار أزرار اللمس' : 'Show Touch Controls Overlay'}
                    checked={selected.showTouchControls}
                    onChange={(v) => patch({ showTouchControls: v })}
                  />
                </div>
              </div>
            )}

            {editorTab === 'produce' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#374151] block">
                      {isAr ? 'المنصة المستهدفة' : 'Target Platform'}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['web', 'desktop', 'mobile', 'console'] as StudioTargetPlatform[]).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => patch({ targetPlatform: p })}
                          className={`py-2 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                            selected.targetPlatform === p
                              ? 'bg-[#111827] border-[#111827] text-white'
                              : 'bg-white border-[#D1D5DB] text-[#374151]'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <span className="text-xs font-medium text-[#374151] block">
                      {isAr ? 'محرك الإنتاج والتصدير' : 'Output Engine'}
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['threejs', 'Web / Three.js'],
                          ['rust', 'Rust / Bevy'],
                          ['unity', 'Unity 6'],
                          ['unreal', 'Unreal 5.4'],
                        ] as Array<[StudioEngineChoice, string]>
                      ).map(([eng, label]) => (
                        <button
                          key={eng}
                          type="button"
                          onClick={() => patch({ engine: eng })}
                          className={`py-2 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            selected.engine === eng
                              ? 'bg-[#2563EB] border-[#2563EB] text-white'
                              : 'bg-white border-[#D1D5DB] text-[#374151]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <label className="block space-y-1">
                  <span className="text-xs font-medium text-[#374151]">
                    {isAr ? 'ملاحظات الإصدار' : 'Release Notes'}
                  </span>
                  <textarea
                    rows={2}
                    value={selected.releaseNotes}
                    onChange={(e) => patch({ releaseNotes: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs"
                  />
                </label>

                {/* Production Build Pipeline */}
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[#111827]">
                      {isAr ? 'خط إنتاج وبناء اللعبة' : 'Production Build Pipeline'}
                    </h3>
                    <span className="text-xs font-code tabular-nums text-[#6B7280]">
                      Build #{selected.buildNumber}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {buildSteps.map((stepText, idx) => {
                      const done = produceStep > idx || (!producing && selected.buildStatus === 'produced' && produceStep === -1);
                      const active = producing && produceStep === idx;
                      return (
                        <div
                          key={stepText}
                          className={`flex items-center gap-2.5 text-xs py-1 ${
                            done ? 'text-[#059669] font-medium' : active ? 'text-[#2563EB] font-semibold' : 'text-[#6B7280]'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center border text-[10px] font-code shrink-0 ${
                              done
                                ? 'bg-[#059669] border-[#059669] text-white'
                                : active
                                  ? 'border-[#2563EB] text-[#2563EB]'
                                  : 'border-[#D1D5DB] text-[#6B7280]'
                            }`}
                          >
                            {done ? <Check className="w-3 h-3" /> : idx + 1}
                          </span>
                          <span>{stepText}</span>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleProduceGame}
                      disabled={producing}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      <Rocket className="w-4 h-4" />
                      <span>{producing ? (isAr ? 'جاري الإنتاج...' : 'Building...') : isAr ? 'إنتاج الآن' : 'Run Production Build'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSingle}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isAr ? 'تنزيل حزمة الإنتاج (.zip)' : 'Download Build (.zip)'}</span>
                    </button>
                    {selected.engine !== 'threejs' && (
                      <button
                        type="button"
                        onClick={() => onExportEngine(selected.engine as GameEngine)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#111827] text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        <Wrench className="w-4 h-4" />
                        <span>
                          {isAr
                            ? `تصدير مشروع ${selected.engine}`
                            : `Export ${selected.engine.toUpperCase()} Project`}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onOpenExportTab}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#374151] text-xs font-medium cursor-pointer whitespace-nowrap"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>{isAr ? 'خيارات المحركات' : 'Engine Exporter'}</span>
                    </button>
                  </div>
                </div>

                {/* Build History */}
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-[#111827]">
                    {isAr ? 'سجل الإصدارات المنتجة' : 'Build History'}
                  </h3>
                  {selected.buildHistory.length === 0 ? (
                    <p className="text-xs text-[#6B7280] border border-dashed border-[#D1D5DB] rounded-lg p-4">
                      {isAr
                        ? 'لم يتم إنتاج نسخة لهذه اللعبة بعد. اضغط "إنتاج الآن" لتسجيل أول بناء.'
                        : 'No builds recorded yet. Run a production build to create your first versioned release.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#F1F3F6] border border-[#E5E7EB] rounded-lg overflow-hidden">
                      {selected.buildHistory.map((b) => (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-white text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-[#111827] font-code tabular-nums">
                              v{b.version} · Build #{b.buildNumber}
                            </div>
                            <div className="text-[11px] text-[#6B7280] truncate">{b.notes}</div>
                          </div>
                          <div className="text-end text-[11px] text-[#6B7280] tabular-nums shrink-0">
                            <div>
                              {b.platform.toUpperCase()} · {b.engine.toUpperCase()}
                            </div>
                            <div>{new Date(b.builtAt).toLocaleString()}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right Rail: Live Summary & Quick Actions */}
        <aside className="bg-white border border-[#E2E5EA] rounded-xl p-4 space-y-4 xl:sticky xl:top-20">
          <div>
            <h2 className="text-sm font-bold text-[#111827]">
              {isAr ? 'ملخص الإنتاج' : 'Production Summary'}
            </h2>
            <p className="text-[11px] text-[#6B7280] mt-0.5">
              {isAr ? 'تُحفظ كل التعديلات تلقائياً في المتصفح.' : 'All edits auto-save locally in your browser.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs tabular-nums">
              <span className="text-[#4B5563]">{isAr ? 'جاهزية الإصدار' : 'Release Readiness'}</span>
              <span className="font-code font-bold text-[#111827]">{readinessPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#E5E7EB] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all"
                style={{ width: `${readinessPct}%` }}
              />
            </div>
          </div>

          <dl className="divide-y divide-[#F1F3F6] text-xs tabular-nums">
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-[#6B7280]">{isAr ? 'الحالة' : 'Status'}</dt>
              <dd className="font-semibold text-[#111827] capitalize">{selected.buildStatus}</dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-[#6B7280]">{isAr ? 'الأسلحة المفعّلة' : 'Active Weapons'}</dt>
              <dd className="font-code font-semibold text-[#111827]">
                {selected.weapons.filter((w) => w.enabled).length}/{selected.weapons.length}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-[#6B7280]">{isAr ? 'العوالم المفعّلة' : 'Active Worlds'}</dt>
              <dd className="font-code font-semibold text-[#111827]">
                {selected.worlds.filter((w) => w.enabled).length}/{selected.worlds.length}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-[#6B7280]">{isAr ? 'صحة اللاعب' : 'Player HP'}</dt>
              <dd className="font-code font-semibold text-[#111827]">{selected.playerMaxHp}</dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-[#6B7280]">{isAr ? 'الفخاخ' : 'Traps'}</dt>
              <dd className="font-semibold text-[#111827]">
                {selected.trapsEnabled ? `${selected.trapDensity.toFixed(1)}×` : isAr ? 'معطلة' : 'Off'}
              </dd>
            </div>
            <div className="py-2 flex justify-between gap-2">
              <dt className="text-[#6B7280]">{isAr ? 'الطقس / FOV' : 'Weather / FOV'}</dt>
              <dd className="font-code font-semibold text-[#111827] capitalize">
                {selected.weather} · {selected.cameraFov}°
              </dd>
            </div>
          </dl>

          {selected.id === 'warfront3d' && (
            <div className="rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] px-3 py-2.5 text-[11px] text-[#1E3A8A] leading-relaxed">
              {isAr
                ? 'تعديلات Warfront 3D تُطبّق مباشرةً داخل اللعب (الأسلحة، الصحة، السرعة، الضباب، الإضاءة، الفخاخ، HUD).'
                : 'Live sync active: edits to Warfront 3D apply directly inside the playable 3D battlefields.'}
            </div>
          )}

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={() => onLaunchGame(selected.workspaceTab)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>{isAr ? 'اختبار وتشغيل اللعبة' : 'Play & Test Live'}</span>
            </button>

            <button
              type="button"
              onClick={handleProduceGame}
              disabled={producing}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Rocket className="w-4 h-4" />
              <span>{producing ? (isAr ? 'جاري الإنتاج...' : 'Building...') : isAr ? 'إنتاج اللعبة' : 'Produce Build'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadSingle}
              className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white hover:bg-[#F3F4F6] text-[#111827] text-xs font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تنزيل الحزمة (.zip)' : 'Download Bundle (.zip)'}</span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDuplicatePreset}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] hover:bg-[#F3F4F6] text-[11px] font-medium text-[#374151] cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                <span>{isAr ? 'نسخ' : 'Stage Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleResetGame}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] hover:bg-[#FEF2F2] text-[11px] font-medium text-[#DC2626] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isAr ? 'استعادة' : 'Reset'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-[#F1F3F6] text-[11px] text-[#6B7280] flex items-center gap-1.5">
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>
              {isAr
                ? `${producedCount} من ${allList.length} ألعاب تم إنتاجها`
                : `${producedCount} of ${allList.length} games produced`}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
