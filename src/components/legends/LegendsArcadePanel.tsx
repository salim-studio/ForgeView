import { Suspense, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Flame,
  KeyRound,
  Lightbulb,
  Map,
  Play,
  Shield,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import marioArt from '../../assets/images/thumbs/legend_kingdom_hop_1798708016040.webp';
import fighterArt from '../../assets/images/thumbs/legend_fighter_arena_1798707951223.webp';
import witcherArt from '../../assets/images/thumbs/legend_witcher_hunt_1798707950527.webp';
import zeldaArt from '../../assets/images/thumbs/legend_zelda_world_1798707965973.webp';
import keepArt from '../../assets/images/thumbs/story25d_iso_dungeon_1798707487165.webp';
import animeStyleArt from '../../assets/images/thumbs/style_anime_shonen_1798708753207.webp';
import mangaStyleArt from '../../assets/images/thumbs/style_manga_ink_1798708762258.webp';
import type { Language } from '../../types/forge';
import {
  BIOME_PALETTES,
  LEGEND_LEVELS_BY_GAME,
  type LegendGameId,
} from '../../data/legendLevels';
import { LEGEND_ART_STYLES, type LegendArtStyle } from './legendStylePipeline';
import { LegendLevelModal } from './LegendLevelModal';
import { preventButtonFocus } from './legendInput';
import { AppErrorBoundary } from '../AppErrorBoundary';
import { lazyWithRetry } from '../../utils/lazyWithRetry';

const MarioLegendGame = lazyWithRetry(() => import('./MarioLegendGame').then((m) => ({ default: m.MarioLegendGame })));
const FighterLegendGame = lazyWithRetry(() => import('./FighterLegendGame').then((m) => ({ default: m.FighterLegendGame })));
const WitcherLegendGame = lazyWithRetry(() => import('./WitcherLegendGame').then((m) => ({ default: m.WitcherLegendGame })));
const ZeldaLegendGame = lazyWithRetry(() => import('./ZeldaLegendGame').then((m) => ({ default: m.ZeldaLegendGame })));
const CastlevaniaLegendGame = lazyWithRetry(() => import('./CastlevaniaLegendGame').then((m) => ({ default: m.CastlevaniaLegendGame })));
const Legend3dGameViewport = lazyWithRetry(() => import('./Legend3dGameViewport').then((m) => ({ default: m.Legend3dGameViewport })));
const ZeldaWorld3dEngine = lazyWithRetry(() => import('./ZeldaWorld3dEngine').then((m) => ({ default: m.ZeldaWorld3dEngine })));

interface LegendsArcadePanelProps {
  language: Language;
}

const STORAGE_KEY = 'forge_legend_progress_v1';

const LEGENDS: Array<{
  id: LegendGameId;
  title: string;
  titleAr: string;
  inspired: string;
  inspiredAr: string;
  accent: string;
  art: string;
}> = [
  {
    id: 'mario',
    title: 'Super Kingdom 3D',
    titleAr: 'سوبر كينغدوم 3D',
    inspired: '50 Levels · 100× Realm',
    inspiredAr: '50 مستوى · عالم ×100',
    accent: '#FACC15',
    art: marioArt,
  },
  {
    id: 'fighter',
    title: 'Street × Mortal 3D',
    titleAr: 'ستريت × مورتال 3D',
    inspired: '50 Levels · 100× Gauntlet',
    inspiredAr: '50 مستوى · ممر قتالي ×100',
    accent: '#F43F5E',
    art: fighterArt,
  },
  {
    id: 'witcher',
    title: 'White Wolf 3D',
    titleAr: 'ذا ويتشر 3D',
    inspired: '50 Levels · Open World ×100',
    inspiredAr: '50 مستوى · عالم مفتوح ×100',
    accent: '#F59E0B',
    art: witcherArt,
  },
  {
    id: 'zelda',
    title: 'Echoes of Hyrule 50×',
    titleAr: 'عالم زيلدا ×50',
    inspired: '100 Global Stories · 1,150–2,200m',
    inspiredAr: '100 قصة وسيناريو عالمي · هايرول ×50',
    accent: '#34D399',
    art: zeldaArt,
  },
  {
    id: 'keep',
    title: 'Crimson Keep 3D',
    titleAr: 'القلعة القرمزية 3D',
    inspired: '50 Levels · 100× Fortress',
    inspiredAr: '50 مستوى · قلعة ×100',
    accent: '#38BDF8',
    art: keepArt,
  },
];

export function LegendsArcadePanel({ language }: LegendsArcadePanelProps) {
  const isAr = language === 'ar';
  const [selected, setSelected] = useState<LegendGameId>('zelda');
  const [renderMode, setRenderMode] = useState<'3d' | '2d'>('3d');
  const [artStyle, setArtStyle] = useState<LegendArtStyle>('anime');
  const [levelModalOpen, setLevelModalOpen] = useState(false);

  const [selectedLevels, setSelectedLevels] = useState<Record<LegendGameId, number>>({
    mario: 1,
    fighter: 1,
    witcher: 1,
    zelda: 1,
    keep: 1,
  });

  const [progress, setProgress] = useState<Record<LegendGameId, Record<number, number>>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return { mario: {}, fighter: {}, witcher: {}, zelda: {}, keep: {} };
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore
    }
  }, [progress]);

  const activeLegend = LEGENDS.find((l) => l.id === selected) ?? LEGENDS[0];
  const gameLevels = LEGEND_LEVELS_BY_GAME[selected];
  const totalLevels = gameLevels.length;
  const activeLvlNum = selectedLevels[selected] ?? 1;
  const activeLevelSpec = gameLevels[Math.max(0, Math.min(totalLevels - 1, activeLvlNum - 1))];
  const activePal = BIOME_PALETTES[activeLevelSpec.biome];
  const clearedForGame = progress[selected] ?? {};
  const clearedCount = Object.keys(clearedForGame).length;

  const setLevelForCurrent = (num: number) => {
    const clamped = Math.max(1, Math.min(totalLevels, num));
    setSelectedLevels((prev) => ({ ...prev, [selected]: clamped }));
  };

  const handleLevelComplete = (score: number) => {
    setProgress((prev) => {
      const cur = prev[selected] ?? {};
      const best = cur[activeLvlNum] ?? 0;
      return {
        ...prev,
        [selected]: { ...cur, [activeLvlNum]: Math.max(best, score) },
      };
    });
  };

  const styleThumbs: Partial<Record<LegendArtStyle, string>> = {
    anime: animeStyleArt,
    manga: mangaStyleArt,
    ue5: witcherArt,
    cyber: fighterArt,
    watercolor: zeldaArt,
    retro: marioArt,
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#2563EB]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {isAr
                ? 'قصص متصلة حتى النهاية السعيدة · جرافيك Astra 7 سينمائي · ألغاز وتشويق'
                : 'CONTINUOUS SAGA TO HAPPY ENDING · ASTRA 7 3D VISUALS · RIDDLES & SUSPENSE'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#111827]">
            {isAr
              ? 'ماريو · ستريت فايتر × مورتال · ذا ويتشر · زيلدا · كاسلفينيا'
              : 'Mario · Street × Mortal · Witcher · Zelda · Crimson Keep'}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-[#E2E5EA] bg-white p-0.5 text-xs font-bold">
            <button
              type="button"
              onMouseDown={preventButtonFocus}
              onClick={() => setRenderMode('3d')}
              className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                renderMode === '3d' ? 'bg-[#111827] text-white' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              3D ×100
            </button>
            <button
              type="button"
              onMouseDown={preventButtonFocus}
              onClick={() => setRenderMode('2d')}
              className={`px-3 py-1 rounded-md cursor-pointer transition-colors ${
                renderMode === '2d' ? 'bg-[#111827] text-white' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              Classic 2D
            </button>
          </div>
          <div className="hidden md:inline-flex items-center gap-3 text-xs font-semibold text-[#4B5563] ms-2">
            <span className="inline-flex items-center gap-1">
              <Swords className="w-3.5 h-3.5 text-rose-500" /> {isAr ? 'وحوش وزعماء' : 'Monsters'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-500" /> {isAr ? 'أفخاخ' : 'Traps'}
            </span>
            <span className="inline-flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-emerald-500" /> {isAr ? 'ألغاز' : 'Puzzles'}
            </span>
          </div>
        </div>
      </div>

      {/* 5 Flagship Selector Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {LEGENDS.map((item) => {
          const active = selected === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onMouseDown={preventButtonFocus}
              onClick={() => setSelected(item.id)}
              className={`group relative rounded-2xl overflow-hidden text-start border-2 transition-all cursor-pointer h-32 ${
                active
                  ? 'border-[#2563EB] shadow-lg scale-[1.01]'
                  : 'border-[#E2E5EA] hover:border-[#94A3B8]'
              }`}
            >
              <img
                src={item.art}
                alt={item.title}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#020617]/95 via-[#020617]/40 to-transparent" />
              <div className="absolute bottom-2.5 inset-x-3 text-white">
                <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: item.accent }}>
                  {isAr ? item.inspiredAr : item.inspired}
                </div>
                <div className="text-xs sm:text-sm font-black leading-tight flex items-center justify-between gap-1">
                  <span className="truncate">{isAr ? item.titleAr : item.title}</span>
                  {active && <Play className="w-3 h-3 shrink-0 fill-current" style={{ color: item.accent }} />}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* 50-Level Scenario Control Bar + 6-Style Switcher */}
      {renderMode === '3d' && (
        <div className="space-y-3">
          {/* Active Level Scenario Strip */}
          <div className="bg-[#0f172a] border border-slate-700 rounded-2xl p-3.5 text-white flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <div
                className="shrink-0 w-12 h-12 rounded-xl font-black text-lg flex flex-col items-center justify-center text-slate-950 shadow-md"
                style={{ backgroundColor: activePal.accentHex }}
              >
                <span className="leading-none">{activeLevelSpec.level}</span>
                <span className="text-[9px] font-extrabold leading-none opacity-80">/{totalLevels}</span>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {(activeLevelSpec.sagaActAr || activeLevelSpec.sagaActEn) && (
                    <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-amber-400 text-slate-950">
                      {activeLevelSpec.isGrandFinale && <Crown className="w-3 h-3" />}
                      {isAr
                        ? activeLevelSpec.isGrandFinale
                          ? 'النهاية السعيدة الكبرى'
                          : activeLevelSpec.sagaActAr
                        : activeLevelSpec.isGrandFinale
                          ? 'Grand Happy Ending'
                          : activeLevelSpec.sagaActEn}
                    </span>
                  )}
                  <span className="text-sm sm:text-base font-black truncate">
                    {isAr ? activeLevelSpec.titleAr : activeLevelSpec.titleEn}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-amber-300">
                    {isAr ? (activeLevelSpec.storyOriginAr ?? activePal.nameAr) : (activeLevelSpec.storyOriginEn ?? activePal.nameEn)}
                  </span>
                  <span className="text-[10px] font-bold text-slate-400">
                    {activeLevelSpec.isOpenWorld
                      ? `${activeLevelSpec.worldLength}×${activeLevelSpec.worldLength}m`
                      : `${activeLevelSpec.worldLength}m`}
                  </span>
                </div>
                {(activeLevelSpec.prevBridgeAr || activeLevelSpec.prevBridgeEn) && (
                  <p className="text-[11px] font-semibold text-sky-300 mt-0.5 line-clamp-1">
                    ↳ {isAr ? activeLevelSpec.prevBridgeAr : activeLevelSpec.prevBridgeEn}
                  </p>
                )}
                <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                  {isAr ? activeLevelSpec.scenarioAr : activeLevelSpec.scenarioEn}
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 mt-0.5">
                  {(activeLevelSpec.riddleHintAr || activeLevelSpec.riddleHintEn) && (
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 line-clamp-1">
                      <Lightbulb className="w-3 h-3 shrink-0" />
                      {isAr ? `اللغز: ${activeLevelSpec.riddleHintAr}` : `Riddle: ${activeLevelSpec.riddleHintEn}`}
                    </p>
                  )}
                  {(activeLevelSpec.storyMoralAr || activeLevelSpec.storyMoralEn) && (
                    <p className="text-[11px] font-semibold text-emerald-300 line-clamp-1">
                      ✦ {isAr ? `المغزى: ${activeLevelSpec.storyMoralAr}` : `Moral: ${activeLevelSpec.storyMoralEn}`}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 mt-1 text-[10px] font-bold">
                  <span className="inline-flex items-center gap-1 text-rose-300">
                    <Skull className="w-3 h-3" /> {activeLevelSpec.monsterCount} {isAr ? 'وحش' : 'monsters'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-orange-300">
                    <Flame className="w-3 h-3" /> {activeLevelSpec.trapCount} {isAr ? 'فخ' : 'traps'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sky-300">
                    <KeyRound className="w-3 h-3" /> {isAr ? activeLevelSpec.puzzleGoal.labelAr : activeLevelSpec.puzzleGoal.labelEn}
                  </span>
                  <span className="text-emerald-300">
                    {isAr ? `منجز: ${clearedCount}/${totalLevels}` : `Cleared: ${clearedCount}/${totalLevels}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={activeLvlNum <= 1}
                onMouseDown={preventButtonFocus}
                onClick={() => setLevelForCurrent(activeLvlNum - 1)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                aria-label="Previous level"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onMouseDown={preventButtonFocus}
                onClick={() => setLevelModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer"
              >
                <Map className="w-3.5 h-3.5" />
                <span>{isAr ? `استعراض ${totalLevels} سيناريو` : `All ${totalLevels} Scenarios`}</span>
              </button>
              <button
                type="button"
                disabled={activeLvlNum >= totalLevels}
                onMouseDown={preventButtonFocus}
                onClick={() => setLevelForCurrent(activeLvlNum + 1)}
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 cursor-pointer"
                aria-label="Next level"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live 6-Style Art Switcher Strip */}
          <div className="bg-white border border-[#E2E5EA] rounded-2xl p-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <span className="text-xs font-extrabold text-[#111827]">
                {isAr ? 'اختر ستايل الرسم مباشرة أثناء اللعب:' : 'Switch Art Style Live During Gameplay:'}
              </span>
              <span className="text-[11px] font-semibold text-[#64748B]">
                {isAr ? 'التغيير فوري بدون إعادة تحميل العالم' : 'Instant shader swap — zero reload'}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {LEGEND_ART_STYLES.map((st) => {
                const active = artStyle === st.id;
                const isPaper = st.id === 'manga' || st.id === 'watercolor';
                return (
                  <button
                    key={st.id}
                    type="button"
                    onMouseDown={preventButtonFocus}
                    onClick={() => setArtStyle(st.id)}
                    className={`group relative h-20 rounded-xl overflow-hidden text-start border-2 transition-all cursor-pointer ${
                      active
                        ? 'shadow-md scale-[1.02]'
                        : 'border-[#E2E5EA] opacity-85 hover:opacity-100 hover:border-[#94A3B8]'
                    }`}
                    style={{
                      borderColor: active ? st.accent : undefined,
                      backgroundColor: st.bgTint,
                    }}
                  >
                    {styleThumbs[st.id] && (
                      <img
                        src={styleThumbs[st.id]}
                        alt={st.label}
                        className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-105 ${
                          st.id === 'manga' ? 'contrast-110' : ''
                        }`}
                      />
                    )}
                    <div
                      className="absolute inset-0"
                      style={{
                        background: isPaper
                          ? 'linear-gradient(to top, rgba(10,10,12,0.88) 0%, rgba(10,10,12,0.28) 60%, transparent 100%)'
                          : 'linear-gradient(to top, rgba(2,6,23,0.92) 0%, rgba(2,6,23,0.35) 60%, transparent 100%)',
                      }}
                    />
                    <div
                      className="absolute top-1.5 end-2 text-[9px] font-black tracking-widest px-1.5 py-0.5 rounded bg-black/70"
                      style={{ color: st.accent }}
                    >
                      {st.tag}
                    </div>
                    <div className="absolute bottom-1.5 inset-x-2.5 text-white">
                      <div className="text-xs font-black leading-tight truncate">
                        {isAr ? st.labelAr : st.label}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Active Flagship Playable Engine */}
      <div>
        <AppErrorBoundary
          resetKey={`${selected}-${renderMode}-${activeLvlNum}`}
          fallbackTitle={isAr ? 'تعذر تحميل محرك اللعبة' : 'Failed to load game engine'}
        >
        <Suspense
          fallback={
            <div className="min-h-[420px] flex items-center justify-center rounded-2xl border border-[#E2E5EA] bg-[#0B1220] text-slate-300 text-sm font-bold">
              {isAr ? 'جاري تحميل العالم…' : 'Loading world…'}
            </div>
          }
        >
        {renderMode === '3d' ? (
          selected === 'zelda' ? (
            <ZeldaWorld3dEngine
              language={language}
              artStyle={artStyle}
              levelSpec={activeLevelSpec}
              totalLevels={totalLevels}
              onLevelComplete={handleLevelComplete}
              onNextLevel={() => setLevelForCurrent(activeLvlNum + 1)}
              onOpenLevelSelect={() => setLevelModalOpen(true)}
            />
          ) : (
            <Legend3dGameViewport
              gameId={selected}
              language={language}
              artStyle={artStyle}
              levelSpec={activeLevelSpec}
              onLevelComplete={handleLevelComplete}
              onNextLevel={() => setLevelForCurrent(activeLvlNum + 1)}
              onOpenLevelSelect={() => setLevelModalOpen(true)}
            />
          )
        ) : (
          <>
            {selected === 'mario' && <MarioLegendGame language={language} />}
            {selected === 'fighter' && <FighterLegendGame language={language} />}
            {selected === 'witcher' && <WitcherLegendGame language={language} />}
            {selected === 'zelda' && <ZeldaLegendGame language={language} />}
            {selected === 'keep' && <CastlevaniaLegendGame language={language} />}
          </>
        )}
        </Suspense>
        </AppErrorBoundary>
      </div>

      {/* 50-Level Campaign Selector Modal */}
      <LegendLevelModal
        open={levelModalOpen}
        language={language}
        gameTitle={isAr ? activeLegend.titleAr : activeLegend.title}
        levels={gameLevels}
        selectedLevel={activeLvlNum}
        clearedLevels={clearedForGame}
        onSelect={setLevelForCurrent}
        onClose={() => setLevelModalOpen(false)}
      />
    </section>
  );
}
