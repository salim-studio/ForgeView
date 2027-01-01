import { useEffect, useMemo, useState } from 'react';
import {
  Dice5,
  Download,
  Play,
  Search,
  Wand2,
} from 'lucide-react';
import {
  STRATEGY_GAMES_CATALOG,
  synthesizeCustomStrategyGame,
} from '../data/strategyCatalog';
import { getScenarioForGame } from '../data/strategyScenarios';
import { Language } from '../types/forge';
import {
  StrategyGameTemplate,
  StrategyGenre,
  StrategyProgressMap,
} from '../types/strategy';
import { consumePendingStrategyLaunch } from '../data/strategyWorkflows';
import { StrategyGameRunner } from './StrategyGameRunner';

const PROGRESS_KEY = 'forgeview-strategy-progress-v1';
const CUSTOM_KEY = 'forgeview-strategy-custom-v1';

function loadProgress(): StrategyProgressMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    return raw ? (JSON.parse(raw) as StrategyProgressMap) : {};
  } catch {
    return {};
  }
}

function loadCustomGames(): StrategyGameTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_KEY);
    return raw ? (JSON.parse(raw) as StrategyGameTemplate[]) : [];
  } catch {
    return [];
  }
}

function TacticalThumb({ game }: { game: StrategyGameTemplate }) {
  const p = game.basePalette;
  const gradId = `th-${game.id.replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <svg viewBox="0 0 240 104" className="w-full h-24 rounded-lg block border border-black/10" style={{ backgroundColor: p.boardBg }}>
      <defs>
        <radialGradient id={gradId} cx="20%" cy="15%" r="85%">
          <stop offset="0%" stopColor="rgba(254,240,138,0.22)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.28)" />
        </radialGradient>
      </defs>

      {/* Subtle 2.5D checkerboard turf */}
      {Array.from({ length: 8 }).map((_, c) =>
        Array.from({ length: 3 }).map((__, r) => (
          <rect
            key={`${c}-${r}`}
            x={c * 30}
            y={r * 35}
            width={30}
            height={35}
            fill={(c + r) % 2 === 0 ? p.tileA : p.tileB}
            opacity={0.86}
          />
        ))
      )}

      {game.genre === 'clan_raid' && (
        <g>
          {/* Corner trees */}
          {[[16, 22], [224, 24], [18, 84], [222, 82]].map(([tx, ty], i) => (
            <g key={i} transform={`translate(${tx} ${ty})`}>
              <ellipse cx="0" cy="6" rx="10" ry="4" fill="rgba(0,0,0,0.3)" />
              <circle cx="-4" cy="0" r="7" fill="#14532D" />
              <circle cx="4" cy="0" r="7" fill="#15803D" />
              <circle cx="0" cy="-4" r="7" fill="#22C55E" />
            </g>
          ))}
          {/* Stone village walls */}
          <rect x="64" y="28" width="112" height="50" rx="4" fill="none" stroke="#CBD5E1" strokeWidth="4.5" strokeDasharray="10 4" />
          {/* Central 2.5D Town Hall */}
          <g transform="translate(120 54)">
            <ellipse cx="0" cy="14" rx="22" ry="8" fill="rgba(0,0,0,0.32)" />
            <rect x="-18" y="-8" width="36" height="22" rx="2" fill="#E5E7EB" stroke="#1F2937" strokeWidth="1.4" />
            <path d="M -5 14 L -5 4 A 5 5 0 0 1 5 4 L 5 14 Z" fill="#78350F" />
            <polygon points="-21,-7 0,-26 21,-7" fill={p.enemyColor} stroke="#1F2937" strokeWidth="1.4" />
            <rect x="-1" y="-33" width="1.8" height="8" fill="#1F2937" />
            <polygon points="0.8,-33 11,-29 0.8,-25" fill="#FACC15" />
          </g>
          {/* Left Cannon & Right Archer Tower */}
          <g transform="translate(76 58)">
            <ellipse cx="0" cy="8" rx="11" ry="4.5" fill="rgba(0,0,0,0.3)" />
            <rect x="-8" y="-2" width="16" height="9" rx="2" fill="#475569" stroke="#1F2937" strokeWidth="1.2" />
            <rect x="-4" y="-8" width="12" height="6" rx="2" fill="#111827" transform="rotate(-18)" />
          </g>
          <g transform="translate(166 54)">
            <ellipse cx="0" cy="11" rx="10" ry="4" fill="rgba(0,0,0,0.3)" />
            <polygon points="-8,10 -6,-8 6,-8 8,10" fill="#92400E" stroke="#1F2937" strokeWidth="1.2" />
            <polygon points="-9,-8 0,-18 9,-8" fill={p.friendlyColor} stroke="#1F2937" strokeWidth="1.2" />
          </g>
          {/* Incoming raiding troops */}
          <circle cx="44" cy="40" r="5" fill="#F59E0B" stroke="#1F2937" strokeWidth="1.2" />
          <circle cx="42" cy="64" r="5" fill="#EC4899" stroke="#1F2937" strokeWidth="1.2" />
          <circle cx="196" cy="44" r="6" fill="#DC2626" stroke="#1F2937" strokeWidth="1.2" />
        </g>
      )}

      {game.genre === 'tower_defense' && (
        <g>
          <polyline
            points="8,30 82,30 82,74 162,74 162,32 232,32"
            fill="none"
            stroke="rgba(0,0,0,0.32)"
            strokeWidth={20}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="8,30 82,30 82,74 162,74 162,32 232,32"
            fill="none"
            stroke={p.pathColor}
            strokeWidth={15}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="8,30 82,30 82,74 162,74 162,32 232,32"
            fill="none"
            stroke={p.accent}
            strokeWidth={1.4}
            strokeDasharray="4 5"
            opacity={0.6}
          />
          {/* Perimeter trees */}
          <circle cx="24" cy="78" r="9" fill="#14532D" />
          <circle cx="28" cy="74" r="7" fill="#22C55E" />
          <circle cx="212" cy="78" r="9" fill="#14532D" />
          <circle cx="208" cy="74" r="7" fill="#22C55E" />
          {/* 3 Illustrated 2.5D Towers */}
          {[[50, 56, p.accent], [122, 46, p.friendlyColor], [194, 58, '#38BDF8']].map(([x, y, col], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              <ellipse cx="0" cy="8" rx="11" ry="4.5" fill="rgba(0,0,0,0.32)" />
              <rect x="-8" y="-2" width="16" height="9" rx="2" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.2" />
              <circle cx="0" cy="-4" r="6" fill={String(col)} stroke="#0F172A" strokeWidth="1.2" />
            </g>
          ))}
          <circle cx="82" cy="30" r="5" fill={p.enemyColor} stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="162" cy="74" r="6" fill={p.enemyColor} stroke="#FFFFFF" strokeWidth="1" />
          <line x1="122" y1="42" x2="162" y2="74" stroke={p.accent} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {game.genre === 'grid_tactics' && (
        <g>
          {/* Friendly & Enemy 2.5D Token Silhouettes */}
          {[[38, 30], [38, 72], [78, 52]].map(([x, y], i) => (
            <g key={`p-${i}`} transform={`translate(${x} ${y})`}>
              <ellipse cx="0" cy="10" rx="10" ry="4" fill="rgba(0,0,0,0.32)" />
              <rect x="-8" y="-6" width="16" height="16" rx="4" fill={p.friendlyColor} stroke="#0F172A" strokeWidth="1.3" />
              <circle cx="0" cy="-10" r="5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.2" />
            </g>
          ))}
          {[[162, 30], [200, 52], [162, 72]].map(([x, y], i) => (
            <g key={`e-${i}`} transform={`translate(${x} ${y})`}>
              <ellipse cx="0" cy="10" rx="10" ry="4" fill="rgba(0,0,0,0.32)" />
              <rect x="-8" y="-6" width="16" height="16" rx="4" fill={i === 1 ? '#991B1B' : p.enemyColor} stroke="#0F172A" strokeWidth="1.3" />
              <circle cx="0" cy="-10" r="5" fill={i === 1 ? '#DC2626' : '#1F2937'} stroke="#0F172A" strokeWidth="1.2" />
              {i === 1 && <polygon points="-4,-15 0,-21 4,-15" fill="#FACC15" />}
            </g>
          ))}
          <line x1="90" y1="52" x2="150" y2="52" stroke={p.accent} strokeWidth="2.2" strokeDasharray="5 4" />
        </g>
      )}

      {game.genre === 'empire_builder' && (
        <g>
          {/* Mini Kingdom Panorama */}
          <rect x="0" y="0" width="240" height="68" fill="#0EA5E9" opacity="0.55" />
          <circle cx="204" cy="22" r="11" fill="#FEF08A" opacity="0.85" />
          <polygon points="0,72 58,28 118,72" fill="#334155" opacity="0.7" />
          <polygon points="108,72 172,22 240,72" fill="#475569" opacity="0.7" />
          <rect x="0" y="68" width="240" height="36" fill="#15803D" />
          {/* Castle Keep */}
          <g transform="translate(120 46)">
            <rect x="-24" y="0" width="48" height="30" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.3" />
            <polygon points="-28,0 0,-20 28,0" fill={p.friendlyColor} stroke="#0F172A" strokeWidth="1.3" />
            <path d="M -6 30 L -6 16 A 6 6 0 0 1 6 16 L 6 30 Z" fill="#451A03" />
          </g>
          {/* Wheat field & Market stall */}
          <rect x="16" y="76" width="54" height="16" rx="3" fill="#EAB308" opacity="0.9" />
          <polygon points="170,84 186,68 202,84" fill="#DC2626" stroke="#0F172A" strokeWidth="1.1" />
          <rect x="173" y="84" width="26" height="10" fill="#FDE68A" stroke="#0F172A" strokeWidth="1" />
        </g>
      )}

      {game.genre === 'siege_command' && (
        <g>
          <polygon points="0,74 58,28 120,74" fill="rgba(15,23,42,0.4)" />
          <polygon points="120,74 182,30 240,74" fill="rgba(15,23,42,0.4)" />
          <rect x="0" y="74" width="240" height="30" fill={p.pathColor} />
          {/* Left Citadel */}
          <g transform="translate(26 42)">
            <rect x="-14" y="0" width="28" height="36" rx="2" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.3" />
            <polygon points="-16,0 0,-16 16,0" fill={p.friendlyColor} stroke="#0F172A" strokeWidth="1.3" />
          </g>
          {/* Right Fortress */}
          <g transform="translate(214 42)">
            <rect x="-14" y="0" width="28" height="36" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="1.3" />
            <polygon points="-16,0 0,-16 16,0" fill={p.enemyColor} stroke="#0F172A" strokeWidth="1.3" />
          </g>
          {/* Clashing Troops */}
          <rect x="66" y="58" width="12" height="18" rx="3" fill={p.accent} stroke="#0F172A" strokeWidth="1.1" />
          <rect x="92" y="50" width="18" height="26" rx="4" fill={p.friendlyColor} stroke="#0F172A" strokeWidth="1.2" />
          <rect x="148" y="54" width="16" height="22" rx="4" fill={p.enemyColor} stroke="#0F172A" strokeWidth="1.2" />
          <line x1="112" y1="62" x2="146" y2="62" stroke={p.accent} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      <rect x="0" y="0" width="240" height="104" fill={`url(#${gradId})`} pointerEvents="none" />
    </svg>
  );
}

export function StrategyStudioView({ language }: { language: Language }) {
  const isAr = language === 'ar';
  const [customGames, setCustomGames] = useState<StrategyGameTemplate[]>(loadCustomGames);
  const [progress, setProgress] = useState<StrategyProgressMap>(loadProgress);
  const [genreFilter, setGenreFilter] = useState<'all' | StrategyGenre>('all');
  const [search, setSearch] = useState('');
  const [prompt, setPrompt] = useState('');
  const [selectedGenreGen, setSelectedGenreGen] = useState<StrategyGenre>('tower_defense');

  const allGames = useMemo(() => [...customGames, ...STRATEGY_GAMES_CATALOG], [customGames]);
  const [selectedGameId, setSelectedGameId] = useState<string>(STRATEGY_GAMES_CATALOG[0].id);
  const [playing, setPlaying] = useState<{ gameId: string; levelIndex: number } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage failure
    }
  }, [progress]);

  useEffect(() => {
    try {
      window.localStorage.setItem(CUSTOM_KEY, JSON.stringify(customGames.slice(0, 14)));
    } catch {
      // ignore storage failure
    }
  }, [customGames]);

  useEffect(() => {
    const pending = consumePendingStrategyLaunch();
    if (!pending) return;
    const latest = loadCustomGames();
    setCustomGames(latest);
    setGenreFilter('all');
    setSearch('');
    setSelectedGameId(pending.gameId);
    if (pending.autoPlay) {
      setPlaying({ gameId: pending.gameId, levelIndex: 0 });
    }
  }, []);

  const filteredGames = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allGames.filter((g) => {
      if (genreFilter !== 'all' && g.genre !== genreFilter) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.titleAr.includes(search) ||
        g.genreLabel.toLowerCase().includes(q) ||
        g.genreLabelAr.includes(search) ||
        g.tagline.toLowerCase().includes(q)
      );
    });
  }, [allGames, genreFilter, search]);

  const selectedGame =
    allGames.find((g) => g.id === selectedGameId) ?? allGames[0];
  const selectedScenario = useMemo(
    () => getScenarioForGame(selectedGame),
    [selectedGame]
  );

  const handleGenerateCustom = (random = false) => {
    const genres: StrategyGenre[] = ['clan_raid', 'tower_defense', 'grid_tactics', 'empire_builder', 'siege_command'];
    const g = synthesizeCustomStrategyGame({
      prompt: random ? undefined : prompt,
      genre: random ? genres[Math.floor(Math.random() * genres.length)] : selectedGenreGen,
    });
    setCustomGames((prev) => [g, ...prev].slice(0, 12));
    setSelectedGameId(g.id);
    setGenreFilter('all');
    if (!random) setPrompt('');
  };

  const handleLevelCleared = (gameId: string, levelNumber: number, score: number) => {
    setProgress((prev) => {
      const cur = prev[gameId] ?? { clearedLevels: [], bestScore: 0, lastLevel: 1 };
      const cleared = cur.clearedLevels.includes(levelNumber)
        ? cur.clearedLevels
        : [...cur.clearedLevels, levelNumber].sort((a, b) => a - b);
      return {
        ...prev,
        [gameId]: {
          clearedLevels: cleared,
          bestScore: Math.max(cur.bestScore, score),
          lastLevel: Math.min(10, levelNumber + 1),
        },
      };
    });
  };

  const handleExportJson = (game: StrategyGameTemplate) => {
    const blob = new Blob([JSON.stringify(game, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${game.id}-10-levels.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (playing) {
    const activeGame = allGames.find((g) => g.id === playing.gameId) ?? selectedGame;
    return (
      <StrategyGameRunner
        game={activeGame}
        levelIndex={playing.levelIndex}
        language={language}
        onSelectLevel={(idx) => setPlaying({ gameId: activeGame.id, levelIndex: idx })}
        onLevelCleared={(lv, score) => handleLevelCleared(activeGame.id, lv, score)}
        onExit={() => setPlaying(null)}
      />
    );
  }

  const totalCleared = Object.values(progress).reduce((acc, e) => acc + e.clearedLevels.length, 0);

  return (
    <section className="space-y-4">
      {/* Studio Header & Custom Strategy Generator */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="font-display text-lg sm:text-xl font-semibold text-[#111827]">
              {isAr ? 'استوديو توليد ألعاب الاستراتيجيات' : 'Strategy Games Generator Studio'}
            </h1>
            <p className="text-xs text-[#5B6472]">
              {isAr
                ? `${allGames.length} لعبة استراتيجية قابلة للعب · 10 مستويات متدرجة لكل لعبة (${allGames.length * 10} مرحلة) · ${totalCleared} مكتملة`
                : `${allGames.length} playable strategy games · 10 distinct levels per game (${allGames.length * 10} total stages) · ${totalCleared} cleared`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
            {([
              ['all', isAr ? `الكل (${allGames.length})` : `All (${allGames.length})`],
              ['clan_raid', isAr ? 'صراع العشائر' : 'Clan Raid'],
              ['tower_defense', isAr ? 'أبراج الدفاع' : 'Tower Defense'],
              ['grid_tactics', isAr ? 'تكتيك الشبكة' : 'Grid Tactics'],
              ['empire_builder', isAr ? 'إدارة الممالك' : 'Empire Builder'],
              ['siege_command', isAr ? 'حصار الموارد' : 'Siege Command'],
            ] as ['all' | StrategyGenre, string][]).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setGenreFilter(id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  genreFilter === id
                    ? 'bg-white text-[#111827] shadow-sm font-semibold'
                    : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Prompt / Surprise Mix Strategy Generator */}
        <div className="flex flex-col sm:flex-row gap-2 pt-3 border-t border-[#ECEEF2]">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleGenerateCustom(false);
            }}
            placeholder={
              isAr
                ? 'صف لعبة استراتيجية جديدة (مثال: حصار قلاع الفايكنج 10 مستويات)...'
                : 'Describe a custom 10-level strategy game...'
            }
            className="flex-1 px-3.5 py-2 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs text-[#111827] outline-none focus:border-[#2563EB]"
          />
          <select
            value={selectedGenreGen}
            onChange={(e) => setSelectedGenreGen(e.target.value as StrategyGenre)}
            className="px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827]"
          >
            <option value="clan_raid">{isAr ? 'بناء القرى والغارات (كلاش)' : 'Clan Village Raid (Clash)'}</option>
            <option value="tower_defense">{isAr ? 'دفاع عن الأبراج' : 'Tower Defense'}</option>
            <option value="grid_tactics">{isAr ? 'تكتيك الشبكة' : 'Grid Tactics'}</option>
            <option value="empire_builder">{isAr ? 'إدارة الممالك' : 'Empire Builder'}</option>
            <option value="siege_command">{isAr ? 'حصار الموارد' : 'Siege Command'}</option>
          </select>
          <button
            type="button"
            onClick={() => handleGenerateCustom(false)}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>{isAr ? 'توليد لعبة 10 مستويات' : 'Generate Game'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleGenerateCustom(true)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#E2E5EA] text-[#111827] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Dice5 className="w-3.5 h-3.5 text-[#7C3AED]" />
            <span>{isAr ? 'خلطة عشوائية' : 'Surprise Mix'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: 20 Games Catalog + 10-Level Campaign Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: 20 Games Grid */}
        <div className="xl:col-span-8 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={isAr ? `ابحث في الألعاب الـ ${allGames.length}...` : `Search ${allGames.length} strategy games...`}
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-[#D8DCE3] bg-white text-xs text-[#111827] outline-none focus:border-[#2563EB]"
              />
            </div>
            <span className="text-xs text-[#5B6472] tabular-nums">
              {filteredGames.length} / {allGames.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredGames.map((game) => {
              const isSelected = game.id === selectedGame.id;
              const entry = progress[game.id];
              const clearedCount = entry?.clearedLevels.length ?? 0;
              return (
                <article
                  key={game.id}
                  onClick={() => setSelectedGameId(game.id)}
                  className={`rounded-xl bg-white border p-3 space-y-2.5 cursor-pointer transition-colors ${
                    isSelected ? 'border-[#2563EB] bg-[#F8FAFF]' : 'border-[#E2E5EA] hover:border-[#CBD5E1]'
                  }`}
                >
                  <TacticalThumb game={game} />
                  <div className="space-y-1">
                    <div className="text-[11px] text-[#5B6472]">
                      <span>{isAr ? game.genreLabelAr : game.genreLabel}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">
                        {isAr ? '10 مستويات' : '10 Levels'}
                      </span>
                      {clearedCount > 0 && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span className="text-[#059669] tabular-nums">
                            {clearedCount}/10
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-[#111827] truncate">
                      {isAr ? game.titleAr : game.title}
                    </h3>
                    <p className="text-xs text-[#5B6472] line-clamp-2">
                      {isAr ? game.taglineAr : game.tagline}
                    </p>
                  </div>
                  <div className="pt-1 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#991B1B] truncate">
                      {isAr
                        ? `ضد: ${getScenarioForGame(game).rivalNameAr}`
                        : `vs. ${getScenarioForGame(game).rivalName}`}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPlaying({
                          gameId: game.id,
                          levelIndex: Math.max(0, Math.min(9, (entry?.lastLevel ?? 1) - 1)),
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#111827] hover:bg-[#2563EB] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>{isAr ? 'العب' : 'Play'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Right: 10-Level Campaign Inspector */}
        <aside className="xl:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4 xl:sticky xl:top-20">
          <div className="space-y-2 pb-3 border-b border-[#ECEEF2]">
            <TacticalThumb game={selectedGame} />
            <div className="text-xs text-[#5B6472]">
              {isAr ? selectedGame.genreLabelAr : selectedGame.genreLabel} · {isAr ? selectedGame.factionNameAr : selectedGame.factionName}
            </div>
            <h2 className="font-display text-base font-semibold text-[#111827]">
              {isAr ? selectedGame.titleAr : selectedGame.title}
            </h2>
            <p className="text-xs text-[#5B6472]">
              {isAr ? selectedGame.mechanicSummaryAr : selectedGame.mechanicSummary}
            </p>
            <div className="rounded-lg bg-[#0F172A] text-[#F8FAFC] p-3 space-y-1.5 text-xs">
              <div className="flex items-center justify-between gap-2 text-[#FCA5A5] font-semibold">
                <span>
                  {isAr ? `الخصم: ${selectedScenario.rivalNameAr}` : `Rival: ${selectedScenario.rivalName}`}
                </span>
                <span className="text-[11px] text-[#94A3B8] font-normal truncate">
                  {isAr ? selectedScenario.rivalTitleAr : selectedScenario.rivalTitle}
                </span>
              </div>
              <p className="text-[#E2E8F0] leading-relaxed">
                {isAr ? selectedScenario.hookAr : selectedScenario.hook}
              </p>
              <p className="text-[#FACC15] text-[11px]">
                {isAr ? `المهمة: ${selectedScenario.objectiveAr}` : `Goal: ${selectedScenario.objective}`}
              </p>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPlaying({ gameId: selectedGame.id, levelIndex: 0 })}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? 'ابدأ الحملة (م1 → م10)' : 'Start Campaign (1 → 10)'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportJson(selectedGame)}
                className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer"
                title={isAr ? 'تصدير بيانات الـ 10 مستويات JSON' : 'Export 10-Level Blueprint JSON'}
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
            <div className="text-xs font-semibold text-[#111827] mb-2">
              {isAr ? 'المستويات العشرة (انقر للتشغيل)' : '10 Distinct Levels (Click to Play)'}
            </div>
            {selectedGame.levels.map((lv, idx) => {
              const cleared = progress[selectedGame.id]?.clearedLevels.includes(lv.levelNumber);
              return (
                <button
                  key={lv.levelNumber}
                  type="button"
                  onClick={() => setPlaying({ gameId: selectedGame.id, levelIndex: idx })}
                  className="w-full text-start rounded-lg border border-[#E2E5EA] hover:border-[#2563EB] hover:bg-[#F8FAFF] px-3 py-2 transition-colors cursor-pointer space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111827] truncate">
                      {isAr ? lv.nameAr : lv.name}
                    </span>
                    <span className="text-[11px] font-code tabular-nums text-[#5B6472] shrink-0">
                      {cleared ? (isAr ? 'مكتمل' : 'Done') : lv.hasBoss ? (isAr ? 'زعيم' : 'Boss') : `${lv.difficultyMult.toFixed(1)}x`}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#5B6472] truncate">
                    {isAr ? lv.weaponNameAr : lv.weaponName} · {isAr ? lv.heroRankAr : lv.heroRank} · {lv.music.bpm} BPM · {lv.vfx.style}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
