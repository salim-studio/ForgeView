import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  Gamepad2,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Wrench,
} from 'lucide-react';
import hero2dArt from '../assets/images/arcade2d_hero_showcase_1798707063475.jpg';
import policeArt from '../assets/images/story2d_police_noir_1798707063898.jpg';
import sherlockArt from '../assets/images/story2d_sherlock_london_1798707063012.jpg';
import feudalArt from '../assets/images/story2d_feudal_highland_1798707063743.jpg';
import superheroArt from '../assets/images/story2d_superhero_metro_1798707064284.jpg';
import monstersArt from '../assets/images/story2d_monsters_lantern_1798707064885.jpg';
import warArt from '../assets/images/warfront_france_ww2_1798704491686.jpg';
import strategyArt from '../assets/images/warfront_ukraine_2023_1798704493889.jpg';
import type { Language } from '../types/forge';
import type {
  Studio2dEngineKind,
  Studio2dGameSpec,
  Studio2dGroup,
  Studio2dScenarioTheme,
} from '../types/studio2d';
import {
  STUDIO2D_CATALOG,
  STUDIO2D_THEME_LABELS,
  downloadStudio2dGameBundle,
  loadStudio2dCustomGames,
  loadStudio2dOverrides,
  loadStudio2dProgress,
  saveStudio2dCustomGames,
  saveStudio2dOverrides,
  saveStudio2dProgress,
} from '../data/studio2dCatalog';
import { Studio2dCanvasRunner } from './Studio2dCanvasRunner';

interface Studio2dHubViewProps {
  language: Language;
}

const ENGINE_OPTIONS: Array<{ id: Studio2dEngineKind; label: string }> = [
  { id: 'platformer', label: 'Platformer' },
  { id: 'maze', label: 'Maze Chase' },
  { id: 'shooter2d', label: 'Run & Gun' },
  { id: 'space', label: 'Space Shooter' },
  { id: 'strategy2d', label: 'Lane Strategy' },
  { id: 'breakout', label: 'Breakout' },
  { id: 'flappy', label: 'Sky Flyer' },
  { id: 'highway', label: 'Highway Hop' },
  { id: 'serpent', label: 'Serpent' },
  { id: 'pong', label: 'Arcade Duel' },
  { id: 'tetromino', label: 'Block Cascade' },
];

const THEME_ART_MAP: Partial<Record<Studio2dScenarioTheme, string>> = {
  police: policeArt,
  sherlock: sherlockArt,
  feudal: feudalArt,
  scottish: feudalArt,
  superhero: superheroArt,
  monsters: monstersArt,
  war: warArt,
  strategy: strategyArt,
  business: superheroArt,
  trump_satire: hero2dArt,
  classic: hero2dArt,
};

export function Studio2dHubView({ language }: Studio2dHubViewProps) {
  const isAr = language === 'ar';
  const [brokenArt, setBrokenArt] = useState<Record<string, boolean>>({});
  const [customGames, setCustomGames] = useState<Studio2dGameSpec[]>(loadStudio2dCustomGames);
  const [overrides, setOverrides] = useState<Record<string, Partial<Studio2dGameSpec>>>(
    loadStudio2dOverrides
  );
  const [progress, setProgress] = useState(loadStudio2dProgress);
  const [groupFilter, setGroupFilter] = useState<'all' | Studio2dGroup>('all');
  const [themeFilter, setThemeFilter] = useState<'all' | Studio2dScenarioTheme>('all');
  const [search, setSearch] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [editorTab, setEditorTab] = useState<'story' | 'tuning' | 'export'>('tuning');
  const [showCreator, setShowCreator] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // New custom game form
  const [newTitle, setNewTitle] = useState('');
  const [newTheme, setNewTheme] = useState<Studio2dScenarioTheme>('police');
  const [newEngine, setNewEngine] = useState<Studio2dEngineKind>('platformer');
  const [newTwist, setNewTwist] = useState('');

  const allGames = useMemo<Studio2dGameSpec[]>(() => {
    const merged = [...STUDIO2D_CATALOG, ...customGames];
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

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const patchGame = (id: string, patch: Partial<Studio2dGameSpec>) => {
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
      saveStudio2dOverrides(next);
      return next;
    });
  };

  const resetGame = (id: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[id];
      saveStudio2dOverrides(next);
      return next;
    });
    notify(isAr ? 'تمت استعادة الإعدادات الأصلية للعبة' : 'Restored game defaults');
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
      saveStudio2dProgress(next);
      return next;
    });
  };

  const handleCreateCustom = () => {
    const cleanTitle = newTitle.trim();
    if (!cleanTitle) return;
    const tMeta = STUDIO2D_THEME_LABELS[newTheme];
    const id = `custom_2d_${Date.now()}`;
    const created: Studio2dGameSpec = {
      id,
      group: 'custom',
      theme: newTheme,
      engine: newEngine,
      title: cleanTitle,
      titleAr: cleanTitle,
      inspiredBy: tMeta.en,
      inspiredByAr: tMeta.ar,
      tagline: newTwist.trim() || `Custom ${tMeta.en} 2D game created in the studio.`,
      taglineAr: newTwist.trim() || `لعبة 2D مخصصة بسيناريو ${tMeta.ar}.`,
      controls: 'WASD / Arrows Move · Space Action',
      controlsAr: 'WASD / الأسهم للحركة · Space للفعل',
      heroIcon: 'custom',
      collectibleLabel: 'Point',
      enemyLabel: 'Rival',
      storyIntro: [
        {
          speaker: 'Narrator',
          speakerAr: 'الراوي',
          line: newTwist.trim() || `Your ${tMeta.en} adventure begins now!`,
          lineAr: newTwist.trim() || `مغامرة ${tMeta.ar} تبدأ الآن!`,
        },
      ],
      plotTwistTitle: 'Unexpected Twist!',
      plotTwistTitleAr: 'مفاجأة الحبكة!',
      plotTwistText: newTwist.trim() || 'The tables just turned—reach the target score!',
      plotTwistTextAr: newTwist.trim() || 'انقلبت الموازين الآن—حقق الهدف!',
      choices: [],
      victoryEnding: 'Custom story cleared!',
      victoryEndingAr: 'تم إنهاء قصتك المخصصة بنجاح!',
      tuning: {
        speedMult: 1,
        enemySpeedMult: 1,
        gravityMult: 1,
        startingLives: 3,
        targetScore: 400,
        bgTop: '#0F172A',
        bgBottom: '#1E293B',
        accent: tMeta.color,
        groundColor: '#334155',
        soundEnabled: true,
      },
    };
    const nextCustom = [created, ...customGames];
    setCustomGames(nextCustom);
    saveStudio2dCustomGames(nextCustom);
    setNewTitle('');
    setNewTwist('');
    setShowCreator(false);
    setActiveId(id);
    notify(isAr ? `تم إنشاء لعبة: ${cleanTitle}` : `Created ${cleanTitle}`);
  };

  // ================= ACTIVE PLAY & LIVE EDIT STUDIO =================
  if (activeGame) {
    const tMeta = STUDIO2D_THEME_LABELS[activeGame.theme];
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
              <span>{isAr ? 'العودة للمكتبة' : 'All 2D Games'}</span>
            </button>
            <div className="min-w-0">
              <div className="text-[11px] text-[#6B7280] flex items-center gap-1.5">
                <span style={{ color: tMeta.color }} className="font-semibold">
                  {isAr ? tMeta.ar : tMeta.en}
                </span>
                <span aria-hidden="true">·</span>
                <span className="uppercase font-code">{activeGame.engine}</span>
              </div>
              <h1 className="text-base font-bold text-[#111827] truncate">
                {isAr ? activeGame.titleAr : activeGame.title}
              </h1>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              const fname = await downloadStudio2dGameBundle(activeGame);
              notify(isAr ? `تم تنزيل: ${fname}` : `Downloaded ${fname}`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isAr ? 'تصدير اللعبة (.zip)' : 'Export (.zip)'}</span>
          </button>
        </div>

        {toast && (
          <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-lg px-4 py-2 text-xs font-medium flex items-center gap-2">
            <Check className="w-4 h-4" />
            <span>{toast}</span>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-4 items-start">
          {/* Playable Canvas */}
          <Studio2dCanvasRunner
            game={activeGame}
            language={language}
            onFinish={(score, won) => handleFinish(activeGame.id, score, won)}
          />

          {/* Live 2D Scenario & Physics Editor */}
          <aside className="bg-white border border-[#E2E5EA] rounded-xl p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111827] flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-[#2563EB]" />
                <span>{isAr ? 'ستوديو التعديل المباشر' : 'Live 2D Studio'}</span>
              </h2>
              <button
                type="button"
                onClick={() => resetGame(activeGame.id)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#DC2626] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isAr ? 'استعادة' : 'Reset'}</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1 p-1 bg-[#F3F4F6] rounded-lg">
              {(
                [
                  ['tuning', isAr ? 'مباشر' : 'Tuning'],
                  ['story', isAr ? 'القصة' : 'Story'],
                  ['export', isAr ? 'المحرك' : 'Engine'],
                ] as const
              ).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setEditorTab(k)}
                  className={`py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    editorTab === k
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>

            {editorTab === 'tuning' && (
              <div className="space-y-3 text-xs">
                {(
                  [
                    [isAr ? 'سرعة اللاعب' : 'Player Speed', 'speedMult', 0.6, 1.8, 0.05, '×'],
                    [isAr ? 'سرعة الأعداء' : 'Enemy Speed', 'enemySpeedMult', 0.5, 2, 0.05, '×'],
                    [isAr ? 'الجاذبية' : 'Gravity', 'gravityMult', 0.6, 1.6, 0.05, '×'],
                    [isAr ? 'المحاولات' : 'Lives', 'startingLives', 1, 9, 1, ''],
                    [isAr ? 'النقاط المطلوبة للفوز' : 'Target Score', 'targetScore', 100, 2000, 50, ''],
                  ] as const
                ).map(([label, key, min, max, step, suf]) => (
                  <label key={key} className="block space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#374151] font-medium">{label}</span>
                      <span className="font-code font-bold text-[#111827] tabular-nums">
                        {step < 1 ? activeGame.tuning[key].toFixed(2) : activeGame.tuning[key]}
                        {suf}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={activeGame.tuning[key]}
                      onChange={(e) =>
                        patchGame(activeGame.id, {
                          tuning: { ...activeGame.tuning, [key]: parseFloat(e.target.value) },
                        })
                      }
                      className="w-full accent-[#2563EB] cursor-pointer"
                    />
                  </label>
                ))}

                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E5E7EB]">
                  {(
                    [
                      ['bgTop', isAr ? 'أعلى السماء' : 'Sky Top'],
                      ['bgBottom', isAr ? 'أسفل السماء' : 'Sky Bottom'],
                      ['accent', isAr ? 'لون التمييز' : 'Accent'],
                      ['groundColor', isAr ? 'لون الأرض' : 'Ground'],
                    ] as const
                  ).map(([k, lbl]) => (
                    <label key={k} className="flex items-center gap-2 text-[11px] text-[#374151]">
                      <input
                        type="color"
                        value={activeGame.tuning[k]}
                        onChange={(e) =>
                          patchGame(activeGame.id, {
                            tuning: { ...activeGame.tuning, [k]: e.target.value },
                          })
                        }
                        className="w-7 h-7 rounded border border-[#D1D5DB] cursor-pointer"
                      />
                      <span>{lbl}</span>
                    </label>
                  ))}
                </div>

                <label className="flex items-center justify-between pt-2 border-t border-[#E5E7EB] cursor-pointer">
                  <span className="font-medium text-[#111827]">
                    {isAr ? 'تفعيل المؤثرات الصوتية' : 'Sound Effects'}
                  </span>
                  <input
                    type="checkbox"
                    checked={activeGame.tuning.soundEnabled}
                    onChange={(e) =>
                      patchGame(activeGame.id, {
                        tuning: { ...activeGame.tuning, soundEnabled: e.target.checked },
                      })
                    }
                    className="accent-[#2563EB] cursor-pointer"
                  />
                </label>
              </div>
            )}

            {editorTab === 'story' && (
              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <span className="font-medium text-[#374151]">{isAr ? 'اسم اللعبة' : 'Title'}</span>
                  <input
                    type="text"
                    value={isAr ? activeGame.titleAr : activeGame.title}
                    onChange={(e) =>
                      patchGame(
                        activeGame.id,
                        isAr ? { titleAr: e.target.value } : { title: e.target.value }
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1D5DB]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[#374151]">
                    {isAr ? 'عنوان مفاجأة الحبكة' : 'Plot Twist Title'}
                  </span>
                  <input
                    type="text"
                    value={isAr ? activeGame.plotTwistTitleAr : activeGame.plotTwistTitle}
                    onChange={(e) =>
                      patchGame(
                        activeGame.id,
                        isAr ? { plotTwistTitleAr: e.target.value } : { plotTwistTitle: e.target.value }
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1D5DB]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[#374151]">
                    {isAr ? 'نص مفاجأة الحبكة' : 'Plot Twist Text'}
                  </span>
                  <textarea
                    rows={3}
                    value={isAr ? activeGame.plotTwistTextAr : activeGame.plotTwistText}
                    onChange={(e) =>
                      patchGame(
                        activeGame.id,
                        isAr ? { plotTwistTextAr: e.target.value } : { plotTwistText: e.target.value }
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1D5DB]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-[#374151]">
                    {isAr ? 'نهاية الانتصار' : 'Victory Ending'}
                  </span>
                  <textarea
                    rows={3}
                    value={isAr ? activeGame.victoryEndingAr : activeGame.victoryEnding}
                    onChange={(e) =>
                      patchGame(
                        activeGame.id,
                        isAr ? { victoryEndingAr: e.target.value } : { victoryEnding: e.target.value }
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#D1D5DB]"
                  />
                </label>
              </div>
            )}

            {editorTab === 'export' && (
              <div className="space-y-3 text-xs">
                <div>
                  <span className="font-medium text-[#374151] block mb-1.5">
                    {isAr ? 'بدّل محرك اللعب فوراً' : 'Switch Gameplay Engine Live'}
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ENGINE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => patchGame(activeGame.id, { engine: opt.id })}
                        className={`py-1.5 px-2 rounded-md border text-[11px] font-medium cursor-pointer ${
                          activeGame.engine === opt.id
                            ? 'bg-[#111827] border-[#111827] text-white'
                            : 'bg-white border-[#D1D5DB] text-[#374151]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E5E7EB] space-y-2">
                  <div className="text-[11px] text-[#6B7280] tabular-nums">
                    {isAr ? 'أفضل نتيجة:' : 'Best Score:'}{' '}
                    <span className="font-code font-bold text-[#111827]">
                      {progress.bestScores[activeGame.id] ?? 0}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const fname = await downloadStudio2dGameBundle(activeGame);
                      notify(isAr ? `تم تنزيل: ${fname}` : `Downloaded ${fname}`);
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>{isAr ? 'تنزيل حزمة 2D (.zip)' : 'Download 2D Package (.zip)'}</span>
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  // ================= 2D GAMES & STORY STUDIO CATALOG =================
  const q = search.trim().toLowerCase();
  const filtered = allGames.filter((g) => {
    if (groupFilter !== 'all' && g.group !== groupFilter) return false;
    if (themeFilter !== 'all' && g.theme !== themeFilter) return false;
    if (!q) return true;
    return (
      g.title.toLowerCase().includes(q) ||
      g.titleAr.toLowerCase().includes(q) ||
      g.tagline.toLowerCase().includes(q) ||
      g.inspiredBy.toLowerCase().includes(q)
    );
  });

  const themeKeys = Object.keys(STUDIO2D_THEME_LABELS) as Studio2dScenarioTheme[];

  return (
    <div dir={isAr ? 'rtl' : 'ltr'} className="space-y-5">
      {/* Studio Hero Showcase Banner (2027 Key Art) */}
      <section className="relative min-h-[300px] bg-[#0B111A] text-white rounded-2xl border border-[#24303F] overflow-hidden flex items-end shadow-2xl">
        {!brokenArt['__hero'] && (
          <img
            src={hero2dArt}
            alt="2D Arcade & Story Studio Showcase"
            referrerPolicy="no-referrer"
            onError={() => setBrokenArt((prev) => ({ ...prev, __hero: true }))}
            className="absolute inset-0 w-full h-full object-cover opacity-85"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(11,17,26,0.18) 0%, rgba(11,17,26,0.68) 56%, rgba(11,17,26,0.98) 100%)',
          }}
        />
        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-400 font-semibold tabular-nums">
              <span>{isAr ? 'ستوديو ألعاب 2D والسيناريوهات' : '2D Arcade & Story Studio'}</span>
              <span aria-hidden="true">·</span>
              <span>{allGames.length} {isAr ? 'لعبة قابلة للعب والتعديل' : 'playable games'}</span>
              <span aria-hidden="true">·</span>
              <span>12 {isAr ? 'سيناريو بقصص مبتكرة' : 'original story scenarios'}</span>
              <span aria-hidden="true">·</span>
              <span>
                {progress.completedIds.length}/{allGames.length} {isAr ? 'مكتملة' : 'cleared'}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight" style={{ textWrap: 'balance' }}>
              {isAr
                ? 'كل ألعاب 2D المشهورة + 12 قصة مبتكرة قابلة للتعديل'
                : 'Classic 2D Arcade & 12 Plot-Driven Story Worlds'}
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed max-w-[64ch]">
              {isAr
                ? 'جرافيزم عالي الدقة مع إضاءة ديناميكية وتأثيرات جسيمات، وسيناريوهات بوليسية وتشارلوكية وإقطاعية وسكوتلانيارية ومضحكة وترامبية وحربية ووحوش وأبطال خارقين واستراتيجية وعائلية وبزنس!'
                : 'High-DPI beveled visuals, volumetric lighting, parallax skylines, and particle FX across 10 arcade classics and 12 original stories.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowCreator((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-black text-sm font-extrabold cursor-pointer whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>{isAr ? 'إنشاء قصة 2D جديدة' : 'New Custom 2D Game'}</span>
          </button>
        </div>
      </section>

      {toast && (
        <div className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-lg px-4 py-2 text-xs font-medium flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>{toast}</span>
        </div>
      )}

      {/* Custom Game Creator Drawer */}
      {showCreator && (
        <section className="bg-white border border-[#D1D5DB] rounded-xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[#374151]">
              {isAr ? 'عنوان اللعبة الجديدة' : 'Game Title'}
            </span>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={isAr ? 'مثال: محقق القطار الليلي' : 'e.g. Midnight Train Clue'}
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[#374151]">
              {isAr ? 'نوع السيناريو' : 'Scenario Theme'}
            </span>
            <select
              value={newTheme}
              onChange={(e) => setNewTheme(e.target.value as Studio2dScenarioTheme)}
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs bg-white"
            >
              {themeKeys.map((tk) => (
                <option key={tk} value={tk}>
                  {isAr ? STUDIO2D_THEME_LABELS[tk].ar : STUDIO2D_THEME_LABELS[tk].en}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs font-semibold text-[#374151]">
              {isAr ? 'أسلوب اللعب' : '2D Engine'}
            </span>
            <select
              value={newEngine}
              onChange={(e) => setNewEngine(e.target.value as Studio2dEngineKind)}
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs bg-white"
            >
              {ENGINE_OPTIONS.map((eo) => (
                <option key={eo.id} value={eo.id}>
                  {eo.label}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={handleCreateCustom}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-bold cursor-pointer h-[34px]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isAr ? 'إنشاء وتشغيل' : 'Create & Launch'}</span>
          </button>
          <label className="md:col-span-4 space-y-1">
            <span className="text-xs font-semibold text-[#374151]">
              {isAr ? 'فكرة القصة والمفاجأة' : 'Story Synopsis / Twist'}
            </span>
            <input
              type="text"
              value={newTwist}
              onChange={(e) => setNewTwist(e.target.value)}
              placeholder={isAr ? 'اكتب فكرة الحبكة أو المفاجأة...' : 'Describe your plot hook or surprise twist...'}
              className="w-full px-3 py-2 rounded-lg border border-[#D1D5DB] text-xs"
            />
          </label>
        </section>
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-[#E2E5EA] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#F3F4F6]">
            {(
              [
                ['all', isAr ? `الكل (${allGames.length})` : `All (${allGames.length})`],
                ['classic', isAr ? 'كلاسيكية 2D (10)' : 'Classic 2D (10)'],
                ['story', isAr ? 'سيناريوهات مبتكرة (12)' : 'Story Scenarios (12)'],
                ['custom', isAr ? `مخصصة (${customGames.length})` : `Custom (${customGames.length})`],
              ] as const
            ).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setGroupFilter(id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  groupFilter === id
                    ? 'bg-white text-[#111827] shadow-sm'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#6B7280] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? 'ابحث عن لعبة أو سيناريو...' : 'Search games or scenarios...'}
              className="w-full ps-8 pe-3 py-1.5 rounded-lg border border-[#D1D5DB] text-xs focus:outline-none focus:border-[#2563EB]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setThemeFilter('all')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap ${
              themeFilter === 'all'
                ? 'bg-[#111827] text-white'
                : 'bg-[#F3F4F6] text-[#4B5563] hover:text-[#111827]'
            }`}
          >
            {isAr ? 'كل الأنواع' : 'All Themes'}
          </button>
          {themeKeys.map((tk) => {
            const meta = STUDIO2D_THEME_LABELS[tk];
            const active = themeFilter === tk;
            return (
              <button
                key={tk}
                type="button"
                onClick={() => setThemeFilter(tk)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-white'
                    : 'bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]'
                }`}
                style={active ? { backgroundColor: meta.color } : undefined}
              >
                {isAr ? meta.ar : meta.en}
              </button>
            );
          })}
        </div>
      </div>

      {/* Games Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((game) => {
          const meta = STUDIO2D_THEME_LABELS[game.theme];
          const best = progress.bestScores[game.id] ?? 0;
          const cleared = progress.completedIds.includes(game.id);
          return (
            <article
              key={game.id}
              className="bg-white border border-[#E2E5EA] hover:border-[#9CA3AF] rounded-xl overflow-hidden flex flex-col transition-colors"
            >
              <div
                className="relative h-32 p-3.5 flex flex-col justify-between text-white overflow-hidden"
                style={{
                  background: `linear-gradient(135deg, ${game.tuning.bgTop} 0%, ${game.tuning.bgBottom} 65%, ${game.tuning.accent} 100%)`,
                }}
              >
                {THEME_ART_MAP[game.theme] && !brokenArt[game.id] && (
                  <img
                    src={THEME_ART_MAP[game.theme]}
                    alt={game.title}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenArt((prev) => ({ ...prev, [game.id]: true }))}
                    className="absolute inset-0 w-full h-full object-cover opacity-80 transition-transform duration-300 hover:scale-105"
                  />
                )}
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(8,12,20,0.28) 0%, rgba(8,12,20,0.82) 100%)',
                  }}
                />
                <div className="relative z-10 flex items-center justify-between text-[11px] font-code">
                  <span className="font-semibold text-white">
                    {isAr ? meta.ar : meta.en}
                  </span>
                  <span className="uppercase text-amber-300 font-semibold">{game.engine}</span>
                </div>
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <Gamepad2 className="w-5 h-5 text-white/85 shrink-0" />
                  {cleared && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300">
                      <Check className="w-3.5 h-3.5" />
                      <span>{isAr ? 'مكتملة' : 'Cleared'}</span>
                    </span>
                  )}
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#111827] leading-snug">
                    {isAr ? game.titleAr : game.title}
                  </h3>
                  <p className="text-xs text-[#4B5563] line-clamp-2 leading-relaxed">
                    {isAr ? game.taglineAr : game.tagline}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between text-[11px] text-[#6B7280] font-code tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Trophy className="w-3 h-3 text-amber-500" />
                      {best}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Palette className="w-3 h-3" />
                      {isAr ? game.inspiredByAr : game.inspiredBy}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveId(game.id)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{isAr ? 'لعب وتعديل مباشر' : 'Play & Edit Live'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
