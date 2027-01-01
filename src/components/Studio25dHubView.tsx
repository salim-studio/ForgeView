import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Layers,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import hero25dArt from '../assets/images/studio25d_hero_iso_1798707485911.jpg';
import raycastWarArt from '../assets/images/story25d_raycast_war_1798707486536.jpg';
import isoDungeonArt from '../assets/images/story25d_iso_dungeon_1798707487165.jpg';
import horizonRaceArt from '../assets/images/story25d_horizon_race_1798707486787.jpg';
import businessTowerArt from '../assets/images/story25d_business_tower_1798707486550.jpg';
import familyParkArt from '../assets/images/story25d_family_park_1798707488175.jpg';
import policeArt from '../assets/images/story2d_police_noir_1798707063898.jpg';
import sherlockArt from '../assets/images/story2d_sherlock_london_1798707063012.jpg';
import feudalArt from '../assets/images/story2d_feudal_highland_1798707063743.jpg';
import superheroArt from '../assets/images/story2d_superhero_metro_1798707064284.jpg';
import strategyArt from '../assets/images/warfront_ukraine_2023_1798704493889.jpg';
import type { Language } from '../types/forge';
import type {
  Studio25dEngineKind,
  Studio25dGameSpec,
  Studio25dGroup,
  Studio25dScenarioTheme,
} from '../types/studio25d';
import {
  STUDIO25D_CATALOG,
  STUDIO25D_ENGINE_LABELS,
  STUDIO25D_THEME_LABELS,
  downloadStudio25dGameBundle,
  loadStudio25dCustomGames,
  loadStudio25dOverrides,
  loadStudio25dProgress,
  saveStudio25dCustomGames,
  saveStudio25dOverrides,
  saveStudio25dProgress,
} from '../data/studio25dCatalog';
import { Studio25dCanvasRunner } from './Studio25dCanvasRunner';
import { LegendsArcadePanel } from './legends/LegendsArcadePanel';

interface Studio25dHubViewProps {
  language: Language;
}

const ENGINE_OPTIONS: Studio25dEngineKind[] = [
  'raycast_fps',
  'iso_dungeon',
  'iso_strategy',
  'brawler_25d',
  'horizon_race',
  'tunnel_runner',
  'platform_25d',
];

const WEATHER_OPTIONS: Array<Studio25dGameSpec['tuning']['weather']> = [
  'clear',
  'rain',
  'snow',
  'embers',
  'golddust',
];

function getCardArt(game: Studio25dGameSpec): string {
  if (game.theme === 'police') return policeArt;
  if (game.theme === 'sherlock') return sherlockArt;
  if (game.theme === 'feudal' || game.theme === 'scottish') return feudalArt;
  if (game.theme === 'war') return raycastWarArt;
  if (game.theme === 'monsters') return isoDungeonArt;
  if (game.theme === 'superhero') return superheroArt;
  if (game.theme === 'strategy') return strategyArt;
  if (game.theme === 'family') return familyParkArt;
  if (game.theme === 'business') return businessTowerArt;
  if (game.theme === 'funny' || game.engine === 'horizon_race') return horizonRaceArt;
  if (game.theme === 'trump_satire') return hero25dArt;
  if (game.engine === 'raycast_fps') return raycastWarArt;
  if (game.engine === 'iso_dungeon') return isoDungeonArt;
  if (game.engine === 'iso_strategy') return strategyArt;
  return hero25dArt;
}

export function Studio25dHubView({ language }: Studio25dHubViewProps) {
  const isAr = language === 'ar';
  const [brokenArt, setBrokenArt] = useState<Record<string, boolean>>({});
  const [customGames, setCustomGames] = useState<Studio25dGameSpec[]>(loadStudio25dCustomGames);
  const [overrides, setOverrides] = useState<Record<string, Partial<Studio25dGameSpec>>>(
    loadStudio25dOverrides
  );
  const [progress, setProgress] = useState(loadStudio25dProgress);
  const [groupFilter, setGroupFilter] = useState<'all' | Studio25dGroup>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | Studio25dScenarioTheme>('all');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<'tuning' | 'story' | 'export'>('tuning');
  const [showCreator, setShowCreator] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Custom creator form
  const [newTitle, setNewTitle] = useState('');
  const [newTheme, setNewTheme] = useState<Studio25dScenarioTheme>('police');
  const [newEngine, setNewEngine] = useState<Studio25dEngineKind>('raycast_fps');
  const [newTwist, setNewTwist] = useState('');

  const allGames = useMemo<Studio25dGameSpec[]>(() => {
    const merged = [...STUDIO25D_CATALOG, ...customGames];
    return merged.map((g) => {
      const ov = overrides[g.id];
      if (!ov) return g;
      return {
        ...g,
        ...ov,
        tuning: ov.tuning ? { ...g.tuning, ...ov.tuning } : g.tuning,
      };
    });
  }, [customGames, overrides]);

  const activeGame = activeId ? allGames.find((g) => g.id === activeId) ?? null : null;

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allGames.filter((g) => {
      if (groupFilter !== 'all' && g.group !== groupFilter) return false;
      if (themeFilter !== 'all' && g.theme !== themeFilter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.titleAr.toLowerCase().includes(q) ||
        g.inspiredBy.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q)
      );
    });
  }, [allGames, groupFilter, themeFilter, search]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const patchGame = (id: string, patch: Partial<Studio25dGameSpec>) => {
    setOverrides((prev) => {
      const cur = prev[id] ?? {};
      const next = {
        ...prev,
        [id]: {
          ...cur,
          ...patch,
          tuning: patch.tuning ? { ...(cur.tuning ?? {}), ...patch.tuning } : cur.tuning,
        },
      };
      saveStudio25dOverrides(next);
      return next;
    });
  };

  const resetGame = (id: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[id];
      saveStudio25dOverrides(next);
      return next;
    });
    notify(isAr ? 'تمت استعادة الإعدادات الأصلية للعبة 2.5D' : 'Restored 2.5D game defaults');
  };

  const handleFinish = (gameId: string, score: number, won: boolean) => {
    setProgress((prev) => {
      const prevBest = prev.bestScores[gameId] ?? 0;
      const completed = new Set(prev.completedIds);
      if (won) completed.add(gameId);
      const next = {
        bestScores: { ...prev.bestScores, [gameId]: Math.max(prevBest, score) },
        completedIds: Array.from(completed),
        totalPlays: prev.totalPlays + 1,
      };
      saveStudio25dProgress(next);
      return next;
    });
  };

  const handleCreateCustom = () => {
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;
    const tMeta = STUDIO25D_THEME_LABELS[newTheme];
    const id = `custom_25d_${Date.now()}`;
    const created: Studio25dGameSpec = {
      id,
      group: 'custom',
      theme: newTheme,
      engine: newEngine,
      title: cleanTitle,
      titleAr: cleanTitle,
      inspiredBy: tMeta.en,
      inspiredByAr: tMeta.ar,
      tagline: newTwist.trim() || `Custom ${tMeta.en} 2.5D game built in the studio.`,
      taglineAr: newTwist.trim() || `لعبة 2.5D مخصصة بسيناريو ${tMeta.ar}.`,
      controls: 'WASD / Arrows Move · Space Action',
      controlsAr: 'WASD / الأسهم للحركة · Space للفعل',
      heroIcon: newTheme,
      collectibleLabel: 'Relic',
      enemyLabel: 'Rival',
      storyIntro: [
        {
          speaker: 'Director',
          speakerAr: 'المخرج',
          line: newTwist.trim() || `Your custom ${tMeta.en} 2.5D scenario begins!`,
          lineAr: newTwist.trim() || `يبدأ سيناريو ${tMeta.ar} المخصص الآن!`,
        },
      ],
      plotTwistTitle: 'Major Turning Point!',
      plotTwistTitleAr: 'تحول درامي كبير!',
      plotTwistText: newTwist.trim() || 'Depth lights surge and every bonus doubles!',
      plotTwistTextAr: newTwist.trim() || 'تتوهج إضاءة العمق وتضاعف كل المكافآت!',
      choices: [
        {
          label: 'Take the Bold Path',
          labelAr: 'خوض المسار الجريء',
          effectText: '+160 score & speed boost',
          effectTextAr: '+160 نقطة وسرعة أكبر',
          bonusScore: 160,
          speedBoost: 0.14,
        },
        {
          label: 'Play Safe',
          labelAr: 'تأمين الموقف',
          effectText: '+2 lives & +60 score',
          effectTextAr: '+2 أرواح و+60 نقطة',
          bonusScore: 60,
          extraLives: 2,
        },
      ],
      victoryEnding: 'Custom 2.5D scenario cleared!',
      victoryEndingAr: 'تم إنهاء سيناريو 2.5D المخصص بنجاح!',
      tuning: {
        speedMult: 1.0,
        enemySpeedMult: 1.0,
        depthTilt: 1.0,
        fogStrength: 0.35,
        startingLives: 4,
        targetScore: 460,
        bgTop: '#0F172A',
        bgBottom: '#1E293B',
        accent: tMeta.color,
        floorColor: '#1E293B',
        wallColor: '#334155',
        weather: 'golddust',
        soundEnabled: true,
      },
    };
    const next = [created, ...customGames];
    setCustomGames(next);
    saveStudio25dCustomGames(next);
    setNewTitle('');
    setNewTwist('');
    setShowCreator(false);
    setActiveId(id);
    notify(isAr ? `تم إنشاء لعبة 2.5D: ${cleanTitle}` : `Created 2.5D game: ${cleanTitle}`);
  };

  // ===================== ACTIVE PLAY & LIVE 2.5D EDIT STUDIO =====================
  if (activeGame) {
    const tMeta = STUDIO25D_THEME_LABELS[activeGame.theme];
    const eMeta = STUDIO25D_ENGINE_LABELS[activeGame.engine];
    return (
      <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-4">
        <div className="bg-white border border-[#E2E5EA] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D1D5DB] hover:bg-[#F3F4F6] text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isAr ? 'العودة لمكتبة 2.5D' : 'All 2.5D Games'}</span>
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-[#6B7280] flex items-center gap-1.5">
                <span style={{ color: tMeta.color }} className="font-semibold">
                  {isAr ? tMeta.ar : tMeta.en}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-code">{isAr ? eMeta.ar : eMeta.en}</span>
              </div>
              <h1 className="text-base font-bold text-[#111827] truncate">
                {isAr ? activeGame.titleAr : activeGame.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => resetGame(activeGame.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E5EA] hover:bg-[#F3F4F6] text-xs font-semibold text-[#374151] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                const fname = await downloadStudio25dGameBundle(activeGame);
                notify(isAr ? `تم تحميل الحزمة: ${fname}` : `Exported bundle: ${fname}`);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isAr ? 'تصدير الحزمة .zip' : 'Export .zip'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
          {/* Playable 2.5D Canvas Viewport */}
          <Studio25dCanvasRunner
            game={activeGame}
            language={language}
            onFinish={(s, w) => handleFinish(activeGame.id, s, w)}
          />

          {/* Live 2.5D Real-Time Studio Inspector */}
          <aside className="bg-white border border-[#E2E5EA] rounded-2xl overflow-hidden">
            <div className="flex border-b border-[#E2E5EA] bg-[#F8FAFC]">
              {(
                [
                  { id: 'tuning', label: isAr ? 'المحرك والعمق' : 'Engine & Depth', icon: Wrench },
                  { id: 'story', label: isAr ? 'القصة والحبكة' : 'Story & Twist', icon: Sparkles },
                  { id: 'export', label: isAr ? 'الألوان والتصدير' : 'Palette & Export', icon: Palette },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                const active = editorTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setEditorTab(t.id)}
                    className={`flex-1 py-2.5 text-xs font-semibold flex items-center justify-center gap-1 border-b-2 cursor-pointer transition-colors ${
                      active
                        ? 'border-[#2563EB] text-[#111827] bg-white'
                        : 'border-transparent text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="p-4 space-y-4 text-xs">
              {editorTab === 'tuning' && (
                <>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#374151]">
                      {isAr ? 'محرك 2.5D' : '2.5D Rendering Engine'}
                    </span>
                    <select
                      value={activeGame.engine}
                      onChange={(e) =>
                        patchGame(activeGame.id, { engine: e.target.value as Studio25dEngineKind })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] bg-white text-[#111827]"
                    >
                      {ENGINE_OPTIONS.map((ek) => (
                        <option key={ek} value={ek}>
                          {isAr ? STUDIO25D_ENGINE_LABELS[ek].ar : STUDIO25D_ENGINE_LABELS[ek].en}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between font-semibold text-[#374151]">
                      <span>{isAr ? 'ميلان الكاميرا والعمق (2.5D Tilt)' : '2.5D Depth Tilt'}</span>
                      <span className="font-code text-[#2563EB]">
                        {activeGame.tuning.depthTilt.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.7}
                      max={1.35}
                      step={0.05}
                      value={activeGame.tuning.depthTilt}
                      onChange={(e) =>
                        patchGame(activeGame.id, {
                          tuning: { ...activeGame.tuning, depthTilt: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#2563EB]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between font-semibold text-[#374151]">
                      <span>{isAr ? 'ضباب العمق الجوي' : 'Depth Fog Strength'}</span>
                      <span className="font-code text-[#2563EB]">
                        {Math.round(activeGame.tuning.fogStrength * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.9}
                      step={0.05}
                      value={activeGame.tuning.fogStrength}
                      onChange={(e) =>
                        patchGame(activeGame.id, {
                          tuning: { ...activeGame.tuning, fogStrength: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#2563EB]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between font-semibold text-[#374151]">
                      <span>{isAr ? 'سرعة اللاعب' : 'Player Speed'}</span>
                      <span className="font-code text-[#2563EB]">
                        {activeGame.tuning.speedMult.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.6}
                      max={1.8}
                      step={0.05}
                      value={activeGame.tuning.speedMult}
                      onChange={(e) =>
                        patchGame(activeGame.id, {
                          tuning: { ...activeGame.tuning, speedMult: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#2563EB]"
                    />
                  </label>

                  <label className="block space-y-1">
                    <div className="flex justify-between font-semibold text-[#374151]">
                      <span>{isAr ? 'سرعة الأعداء' : 'Enemy Speed'}</span>
                      <span className="font-code text-[#2563EB]">
                        {activeGame.tuning.enemySpeedMult.toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={2.0}
                      step={0.05}
                      value={activeGame.tuning.enemySpeedMult}
                      onChange={(e) =>
                        patchGame(activeGame.id, {
                          tuning: { ...activeGame.tuning, enemySpeedMult: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[#2563EB]"
                    />
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="font-semibold text-[#374151]">
                        {isAr ? 'الهدف المطلوب' : 'Target Score'}
                      </span>
                      <input
                        type="number"
                        min={150}
                        max={3000}
                        step={20}
                        value={activeGame.tuning.targetScore}
                        onChange={(e) =>
                          patchGame(activeGame.id, {
                            tuning: { ...activeGame.tuning, targetScore: Number(e.target.value) || 400 },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1D5DB]"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="font-semibold text-[#374151]">
                        {isAr ? 'الأرواح' : 'Lives'}
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={9}
                        value={activeGame.tuning.startingLives}
                        onChange={(e) =>
                          patchGame(activeGame.id, {
                            tuning: { ...activeGame.tuning, startingLives: Number(e.target.value) || 3 },
                          })
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1D5DB]"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="font-semibold text-[#374151]">
                      {isAr ? 'الطقس الجوي المباشر' : 'Live Atmosphere Weather'}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {WEATHER_OPTIONS.map((w) => (
                        <button
                          key={w}
                          type="button"
                          onClick={() =>
                            patchGame(activeGame.id, {
                              tuning: { ...activeGame.tuning, weather: w },
                            })
                          }
                          className={`px-2.5 py-1 rounded-md border font-medium capitalize cursor-pointer ${
                            activeGame.tuning.weather === w
                              ? 'bg-[#111827] border-[#111827] text-white'
                              : 'bg-white border-[#D1D5DB] text-[#374151] hover:bg-[#F3F4F6]'
                          }`}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                  </label>
                </>
              )}

              {editorTab === 'story' && (
                <>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#374151]">
                      {isAr ? 'عنوان اللعبة' : 'Game Title'}
                    </span>
                    <input
                      type="text"
                      value={isAr ? activeGame.titleAr : activeGame.title}
                      onChange={(e) =>
                        patchGame(
                          activeGame.id,
                          isAr ? { titleAr: e.target.value } : { title: e.target.value }
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#374151]">
                      {isAr ? 'عنوان المفاجأة' : 'Plot Twist Title'}
                    </span>
                    <input
                      type="text"
                      value={isAr ? activeGame.plotTwistTitleAr : activeGame.plotTwistTitle}
                      onChange={(e) =>
                        patchGame(
                          activeGame.id,
                          isAr
                            ? { plotTwistTitleAr: e.target.value }
                            : { plotTwistTitle: e.target.value }
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#374151]">
                      {isAr ? 'نص الحبكة المفاجئة' : 'Plot Twist Narrative'}
                    </span>
                    <textarea
                      rows={3}
                      value={isAr ? activeGame.plotTwistTextAr : activeGame.plotTwistText}
                      onChange={(e) =>
                        patchGame(
                          activeGame.id,
                          isAr
                            ? { plotTwistTextAr: e.target.value }
                            : { plotTwistText: e.target.value }
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-semibold text-[#374151]">
                      {isAr ? 'نهاية الانتصار' : 'Victory Ending'}
                    </span>
                    <textarea
                      rows={2}
                      value={isAr ? activeGame.victoryEndingAr : activeGame.victoryEnding}
                      onChange={(e) =>
                        patchGame(
                          activeGame.id,
                          isAr
                            ? { victoryEndingAr: e.target.value }
                            : { victoryEnding: e.target.value }
                        )
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB]"
                    />
                  </label>
                </>
              )}

              {editorTab === 'export' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        ['accent', isAr ? 'لون التوهج' : 'Accent Glow'],
                        ['bgTop', isAr ? 'أعلى السماء' : 'Sky Top'],
                        ['bgBottom', isAr ? 'أسفل السماء' : 'Sky Horizon'],
                        ['floorColor', isAr ? 'لون الأرضية' : 'Floor Color'],
                        ['wallColor', isAr ? 'لون الجدران' : 'Wall Color'],
                      ] as const
                    ).map(([field, label]) => (
                      <label key={field} className="block space-y-1">
                        <span className="font-semibold text-[#374151]">{label}</span>
                        <input
                          type="color"
                          value={activeGame.tuning[field]}
                          onChange={(e) =>
                            patchGame(activeGame.id, {
                              tuning: { ...activeGame.tuning, [field]: e.target.value },
                            })
                          }
                          className="w-full h-9 rounded-lg border border-[#D1D5DB] cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-[#E2E5EA] space-y-2">
                    <p className="text-[#4B5563]">
                      {isAr
                        ? 'صدّر هذه اللعبة 2.5D كحزمة ZIP جاهزة تتضمن المواصفات والسيناريو وواجهة التشغيل.'
                        : 'Export this 2.5D game as a ready ZIP bundle with its spec, story script, and launcher HTML.'}
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        const fname = await downloadStudio25dGameBundle(activeGame);
                        notify(isAr ? `تم تحميل ${fname}` : `Downloaded ${fname}`);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#111827] hover:bg-[#1F2937] text-white font-semibold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>{isAr ? 'تحميل حزمة الإنتاج .zip' : 'Download Production .zip'}</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    );
  }

  // ===================== MAIN 2.5D STUDIO GALLERY HUB =====================
  const themeKeys = Object.keys(STUDIO25D_THEME_LABELS) as Studio25dScenarioTheme[];

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-5">
      {/* Dramatic 2027 Isometric Hero Showcase */}
      <section className="relative rounded-2xl overflow-hidden border border-[#1E293B] min-h-[290px] flex items-end bg-[#0F172A]">
        {!brokenArt.hero && (
          <img
            src={hero25dArt}
            alt="2.5D Games Studio isometric worlds"
            onError={() => setBrokenArt((b) => ({ ...b, hero: true }))}
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/95 via-[#020617]/55 to-[#020617]/20" />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2 text-white">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
              <Layers className="w-4 h-4" />
              <span>
                {isAr
                  ? 'ستوديو ألعاب 2.5D المتكامل · 7 محركات عمق حقيقية'
                  : 'ForgeView 2.5D Games Studio · 7 Real Depth Engines'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight">
              {isAr
                ? 'أشهر ألعاب 2.5D + 12 سيناريو درامي وكوميدي'
                : 'Famous 2.5D Classics & 12 Story Worlds'}
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              {isAr
                ? 'محركات Raycast FPS، أيزومتريك RPG، استراتيجية، قتال شوارع بعمق Z، سباق Mode-7 ومنصات 2.5D مع تحرير مباشر للقصة والكاميرا والطقس.'
                : 'Play and live-edit Raycast 2.5D FPS, Isometric RPG, Isometric Tactics, Z-depth Brawlers, Mode-7 Horizon Racers, Perspective Rail Runners, and Depth Platformers.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-center">
              <div className="font-code text-xl font-bold text-sky-300">{allGames.length}</div>
              <div className="text-[11px] text-slate-300">{isAr ? 'لعبة 2.5D' : '2.5D Games'}</div>
            </div>
            <div className="px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 text-white text-center">
              <div className="font-code text-xl font-bold text-amber-300">
                {progress.completedIds.length}
              </div>
              <div className="text-[11px] text-slate-300">{isAr ? 'مكتملة' : 'Cleared'}</div>
            </div>
            <button
              type="button"
              onClick={() => setShowCreator(true)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold cursor-pointer shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>{isAr ? 'ابتكر لعبة 2.5D' : 'New 2.5D Game'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Flagship Hand-Crafted 2.5D Legends (Mario, SF x MK, Witcher, Zelda, Castlevania) */}
      <LegendsArcadePanel language={language} />

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#E2E5EA] rounded-xl p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                ['all', isAr ? 'الكل' : 'All'],
                ['classic', isAr ? 'كلاسيكيات 2.5D (10)' : '2.5D Classics (10)'],
                ['story', isAr ? 'السيناريوهات المبتكرة (12)' : 'Story Scenarios (12)'],
                ['custom', isAr ? `مخصصة (${customGames.length})` : `Custom (${customGames.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setGroupFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  groupFilter === k
                    ? 'bg-[#111827] text-white'
                    : 'bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute start-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث في ألعاب 2.5D...' : 'Search 2.5D games...'}
              className="w-full ps-9 pe-3 py-1.5 rounded-lg border border-[#D1D5DB] text-xs text-[#111827]"
            />
          </div>
        </div>

        {/* All 12 Scenario Theme Filters */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setThemeFilter('all')}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer border ${
              themeFilter === 'all'
                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                : 'bg-white border-[#E2E5EA] text-[#4B5563] hover:bg-[#F9FAFB]'
            }`}
          >
            {isAr ? 'كل السيناريوهات' : 'All Themes'}
          </button>
          {themeKeys.map((tk) => {
            const meta = STUDIO25D_THEME_LABELS[tk];
            const active = themeFilter === tk;
            return (
              <button
                key={tk}
                type="button"
                onClick={() => setThemeFilter(tk)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer border transition-colors ${
                  active ? 'text-white border-transparent' : 'bg-white border-[#E2E5EA] text-[#374151] hover:bg-[#F9FAFB]'
                }`}
                style={active ? { backgroundColor: meta.color } : undefined}
              >
                {isAr ? meta.ar : meta.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredGames.map((game) => {
          const tMeta = STUDIO25D_THEME_LABELS[game.theme];
          const eMeta = STUDIO25D_ENGINE_LABELS[game.engine];
          const best = progress.bestScores[game.id] ?? 0;
          const cleared = progress.completedIds.includes(game.id);
          const artSrc = getCardArt(game);

          return (
            <article
              key={game.id}
              className="group bg-white border border-[#E2E5EA] hover:border-[#2563EB] rounded-2xl overflow-hidden flex flex-col transition-all shadow-sm hover:shadow-md"
            >
              <div
                className="relative h-36 overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${game.tuning.bgTop}, ${game.tuning.bgBottom})`,
                }}
              >
                {!brokenArt[game.id] && (
                  <img
                    src={artSrc}
                    alt={game.title}
                    onError={() => setBrokenArt((b) => ({ ...b, [game.id]: true }))}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/85 via-[#020617]/25 to-transparent" />
                <div className="absolute bottom-2.5 inset-x-3 flex items-end justify-between gap-2 text-white">
                  <span
                    className="text-[11px] font-bold px-2 py-0.5 rounded bg-black/55 border border-white/15"
                    style={{ color: '#F8FAFC' }}
                  >
                    {isAr ? tMeta.ar : tMeta.en}
                  </span>
                  {cleared && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                      <Check className="w-3.5 h-3.5" />
                      {isAr ? 'مكتملة' : 'Cleared'}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col gap-2">
                <div className="text-[11px] font-code text-[#6B7280] flex items-center justify-between gap-2">
                  <span>{isAr ? eMeta.ar : eMeta.en}</span>
                  {best > 0 && (
                    <span className="inline-flex items-center gap-1 text-amber-600 font-semibold">
                      <Trophy className="w-3 h-3" />
                      {best}
                    </span>
                  )}
                </div>
                <h2 className="text-sm font-bold text-[#111827] leading-snug">
                  {isAr ? game.titleAr : game.title}
                </h2>
                <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed flex-1">
                  {isAr ? game.taglineAr : game.tagline}
                </p>
                <div className="pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveId(game.id)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#111827] hover:bg-[#2563EB] text-white text-xs font-semibold cursor-pointer transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isAr ? 'العب وعدّل' : 'Play & Edit'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const fname = await downloadStudio25dGameBundle(game);
                      notify(isAr ? `تم تحميل ${fname}` : `Exported ${fname}`);
                    }}
                    title={isAr ? 'تصدير الحزمة' : 'Export .zip bundle'}
                    className="p-2 rounded-lg border border-[#E2E5EA] hover:bg-[#F3F4F6] text-[#374151] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Create Custom 2.5D Game Modal */}
      {showCreator && (
        <div className="fixed inset-0 z-50 bg-[#020617]/65 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E5EA] max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-[#111827]">
              {isAr ? 'إنشاء لعبة 2.5D جديدة' : 'Create Custom 2.5D Game'}
            </h3>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[#374151]">
                {isAr ? 'اسم اللعبة' : 'Game Title'}
              </span>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={isAr ? 'مثال: مطاردة القصر الضبابي' : 'e.g. Foggy Manor Chase'}
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB]"
              />
            </label>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">
                  {isAr ? 'السيناريو' : 'Scenario Theme'}
                </span>
                <select
                  value={newTheme}
                  onChange={(e) => setNewTheme(e.target.value as Studio25dScenarioTheme)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white"
                >
                  {themeKeys.map((tk) => (
                    <option key={tk} value={tk}>
                      {isAr ? STUDIO25D_THEME_LABELS[tk].ar : STUDIO25D_THEME_LABELS[tk].en}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1">
                <span className="font-semibold text-[#374151]">
                  {isAr ? 'المحرك 2.5D' : '2.5D Engine'}
                </span>
                <select
                  value={newEngine}
                  onChange={(e) => setNewEngine(e.target.value as Studio25dEngineKind)}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#D1D5DB] bg-white"
                >
                  {ENGINE_OPTIONS.map((ek) => (
                    <option key={ek} value={ek}>
                      {isAr ? STUDIO25D_ENGINE_LABELS[ek].ar : STUDIO25D_ENGINE_LABELS[ek].en}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[#374151]">
                {isAr ? 'فكرة الحبكة والمفاجأة' : 'Story & Plot Twist'}
              </span>
              <textarea
                rows={3}
                value={newTwist}
                onChange={(e) => setNewTwist(e.target.value)}
                placeholder={
                  isAr ? 'اكتب القصة أو التحول المفاجئ...' : 'Describe the storyline or sudden twist...'
                }
                className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB]"
              />
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreator(false)}
                className="px-4 py-2 rounded-lg border border-[#D1D5DB] text-xs font-semibold text-[#374151] cursor-pointer"
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleCreateCustom}
                className="px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-xs font-semibold text-white cursor-pointer"
              >
                {isAr ? 'إنشاء وتشغيل' : 'Create & Play'}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 start-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}
