import { useMemo, useState } from 'react';
import { Check, Crosshair, MapPin, Play, Search, Trophy, Wrench } from 'lucide-react';
import franceImg from '../assets/images/warfront_france_ww2_1798704491686.jpg';
import vietnamImg from '../assets/images/warfront_vietnam_1968_1798704492314.jpg';
import russiaImg from '../assets/images/warfront_russia_1942_1798704493133.jpg';
import iraqImg from '../assets/images/warfront_iraq_2004_1798704492868.jpg';
import ukraineImg from '../assets/images/warfront_ukraine_2023_1798704493889.jpg';
import type { Language } from '../types/forge';
import type { GameProductionConfig } from '../types/productionStudio';
import type {
  WarEraGroup,
  WarTheaterSpec,
  WarfrontSavedProgress,
} from '../types/warfront';
import { applyStudioOverrideToWarfrontTheater } from '../data/productionStudioCatalog';
import {
  WARFRONT_CATEGORY_META,
  WARFRONT_ERA_META,
  WARFRONT_THEATERS,
  WARFRONT_WORLD_SCALE_LABEL,
  formatWarYear,
} from '../data/warfrontData';
import { WarfrontWeaponIcon } from './WarfrontWeaponIcon';
import { Warfront3dViewport } from './Warfront3dViewport';

interface WarfrontViewProps {
  language: Language;
  studioConfig?: GameProductionConfig;
  onOpenStudio?: () => void;
}

const STORAGE_KEY = 'frontline-chronicles-progress-v1';

const BANNER_MAP: Record<NonNullable<WarTheaterSpec['bannerKey']>, string> = {
  france_ww2: franceImg,
  vietnam_1968: vietnamImg,
  russia_1942: russiaImg,
  iraq_2004: iraqImg,
  ukraine_2023: ukraineImg,
};

function loadProgress(): WarfrontSavedProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<WarfrontSavedProgress>;
      return {
        liberatedIds: Array.isArray(p.liberatedIds) ? p.liberatedIds : [],
        bestTimeByTheater: p.bestTimeByTheater ?? {},
        totalKills: typeof p.totalKills === 'number' ? p.totalKills : 0,
        killsByTheater: p.killsByTheater ?? {},
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    liberatedIds: [],
    bestTimeByTheater: {},
    totalKills: 0,
    killsByTheater: {},
  };
}

function saveProgress(next: WarfrontSavedProgress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota
  }
}

export function WarfrontView({ language, studioConfig, onOpenStudio }: WarfrontViewProps) {
  const isAr = language === 'ar';
  const [selectedId, setSelectedId] = useState<string>(WARFRONT_THEATERS[0].id);
  const [eraFilter, setEraFilter] = useState<'all' | WarEraGroup>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [progress, setProgress] = useState<WarfrontSavedProgress>(loadProgress);

  const selectedTheater =
    WARFRONT_THEATERS.find((t) => t.id === selectedId) ?? WARFRONT_THEATERS[0];
  const playingTheater = playingId
    ? WARFRONT_THEATERS.find((t) => t.id === playingId) ?? null
    : null;

  const handleVictory = (theaterId: string, timeSec: number, kills: number) => {
    setProgress((prev) => {
      const liberatedSet = new Set(prev.liberatedIds);
      liberatedSet.add(theaterId);
      const prevBest = prev.bestTimeByTheater[theaterId];
      const nextBest =
        typeof prevBest === 'number' ? Math.min(prevBest, timeSec) : timeSec;
      const next: WarfrontSavedProgress = {
        liberatedIds: Array.from(liberatedSet),
        bestTimeByTheater: { ...prev.bestTimeByTheater, [theaterId]: nextBest },
        totalKills: prev.totalKills + kills,
        killsByTheater: {
          ...prev.killsByTheater,
          [theaterId]: (prev.killsByTheater[theaterId] ?? 0) + kills,
        },
      };
      saveProgress(next);
      return next;
    });
  };

  const tunedPlayingTheater = useMemo(
    () => (playingTheater ? applyStudioOverrideToWarfrontTheater(playingTheater, studioConfig) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [playingTheater?.id]
  );

  if (playingTheater && tunedPlayingTheater) {
    const idx = WARFRONT_THEATERS.findIndex((t) => t.id === playingTheater.id);
    const nextTheater = WARFRONT_THEATERS[(idx + 1) % WARFRONT_THEATERS.length];
    return (
      <Warfront3dViewport
        key={playingTheater.id}
        theater={tunedPlayingTheater}
        studioConfig={studioConfig}
        onExit={() => setPlayingId(null)}
        onVictory={handleVictory}
        onNextTheater={() => {
          setSelectedId(nextTheater.id);
          setPlayingId(nextTheater.id);
        }}
      />
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const filteredTheaters = WARFRONT_THEATERS.filter((t) => {
    if (eraFilter !== 'all' && t.eraGroup !== eraFilter) return false;
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.titleAr.toLowerCase().includes(q) ||
      t.country.toLowerCase().includes(q) ||
      t.countryAr.toLowerCase().includes(q) ||
      t.warName.toLowerCase().includes(q) ||
      t.warNameAr.toLowerCase().includes(q) ||
      formatWarYear(t.year).toLowerCase().includes(q)
    );
  });

  const heroSrc = selectedTheater.bannerKey
    ? BANNER_MAP[selectedTheater.bannerKey]
    : undefined;
  const showHeroImg = heroSrc && !brokenImages[selectedTheater.id];

  return (
    <div className="bg-[#0E1319] text-slate-100 rounded-2xl border border-[#24303F] overflow-hidden shadow-xl">
      {/* Hero Theater Spotlight */}
      <section
        className="relative min-h-[380px] flex items-end overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${selectedTheater.palette.skyTop} 0%, ${selectedTheater.palette.skyMid} 45%, #0E1319 100%)`,
        }}
      >
        {showHeroImg && (
          <img
            src={heroSrc}
            alt={selectedTheater.title}
            referrerPolicy="no-referrer"
            onError={() =>
              setBrokenImages((prev) => ({ ...prev, [selectedTheater.id]: true }))
            }
            className="absolute inset-0 w-full h-full object-cover opacity-78"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,14,20,0.12) 0%, rgba(10,14,20,0.62) 56%, rgba(14,19,25,0.99) 100%)',
          }}
        />

        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-amber-400 font-semibold">
              <span>{isAr ? selectedTheater.warNameAr : selectedTheater.warName}</span>
              <span aria-hidden="true">·</span>
              <span>{isAr ? selectedTheater.countryAr : selectedTheater.country}</span>
              <span aria-hidden="true">·</span>
              <span className="font-code tabular-nums">{formatWarYear(selectedTheater.year)}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedTheater.city}</span>
            </div>

            <h1
              className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white"
              style={{ textWrap: 'balance' }}
            >
              {isAr ? selectedTheater.titleAr : selectedTheater.title}
            </h1>

            <p className="text-sm text-slate-200 leading-relaxed max-w-[64ch]">
              {isAr ? selectedTheater.briefingAr : selectedTheater.briefing}
            </p>

            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-slate-300 font-code tabular-nums">
              <span>{WARFRONT_WORLD_SCALE_LABEL}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedTheater.weapons.length} Era Weapons</span>
              <span aria-hidden="true">·</span>
              <span>5 Trap Types</span>
              <span aria-hidden="true">·</span>
              <span>
                Liberated {progress.liberatedIds.length}/{WARFRONT_THEATERS.length}
              </span>
              <span aria-hidden="true">·</span>
              <span>Career Kills {progress.totalKills}</span>
            </div>
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-2.5">
            {onOpenStudio && (
              <button
                type="button"
                onClick={onOpenStudio}
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-[#141B24]/90 hover:bg-[#1E293B] border border-white/20 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                <Wrench className="w-4 h-4" />
                <span>{isAr ? 'تعديل وإنتاج' : 'Edit & Produce'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setPlayingId(selectedTheater.id)}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-extrabold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAr ? 'دخول المعركة' : 'Deploy Now'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Era Filter + Search + 50 War Theaters Grid */}
      <section className="p-6 sm:p-8 border-t border-[#1D2835] space-y-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                {isAr ? 'اختر من بين 50 ساحة حرب عبر كل عصور التاريخ' : '50 Historical War Theaters (480 BCE – 2024)'}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {isAr
                  ? 'خريطة موسّعة 40 مرة (1.04 كم²) مع فخاخ تكتيكية وخوذات وأزياء تاريخية ومقاتلين متنوعين.'
                  : '40× expanded 1.04 km² battlefields with era helmets, uniforms, tactical traps, and enemy archetypes.'}
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isAr ? 'ابحث عن معركة أو دولة أو سنة...' : 'Search battle, country, year...'}
                className="w-full ps-8 pe-3 py-1.5 rounded-lg bg-[#141B24] border border-[#24303F] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#141B24] border border-[#24303F]">
            <button
              type="button"
              onClick={() => setEraFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                eraFilter === 'all' ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white'
              }`}
            >
              {isAr ? `الكل (${WARFRONT_THEATERS.length})` : `All (${WARFRONT_THEATERS.length})`}
            </button>
            {(Object.keys(WARFRONT_ERA_META) as WarEraGroup[]).map((eraId) => {
              const meta = WARFRONT_ERA_META[eraId];
              const count = WARFRONT_THEATERS.filter((t) => t.eraGroup === eraId).length;
              const active = eraFilter === eraId;
              return (
                <button
                  key={eraId}
                  type="button"
                  onClick={() => setEraFilter(eraId)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active ? 'bg-amber-500 text-black' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isAr ? meta.labelAr : meta.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 max-h-[560px] overflow-y-auto pe-1">
          {filteredTheaters.map((t) => {
            const active = t.id === selectedTheater.id;
            const liberated = progress.liberatedIds.includes(t.id);
            const thumb = t.bannerKey ? BANNER_MAP[t.bannerKey] : undefined;
            const showThumb = thumb && !brokenImages[t.id];

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`group text-start rounded-xl overflow-hidden border transition-colors cursor-pointer flex flex-col ${
                  active
                    ? 'bg-[#17212E] border-amber-400'
                    : 'bg-[#131A23] border-[#24303F] hover:border-slate-500'
                }`}
              >
                <div
                  className="relative h-28 w-full overflow-hidden flex items-end p-2.5"
                  style={{
                    background: `linear-gradient(135deg, ${t.palette.skyTop} 0%, ${t.palette.skyMid} 55%, ${t.palette.wallColors[0]} 100%)`,
                  }}
                >
                  {showThumb ? (
                    <img
                      src={thumb}
                      alt={t.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [t.id]: true }))
                      }
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <Crosshair className="absolute right-3 top-3 w-8 h-8 text-white/25" />
                  )}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(10,14,20,0.08) 0%, rgba(10,14,20,0.82) 100%)',
                    }}
                  />
                  <div className="relative z-10 flex items-center justify-between w-full text-[11px] font-code text-white tabular-nums">
                    <span className="font-bold">{formatWarYear(t.year)}</span>
                    {liberated && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                        <Check className="w-3 h-3" />
                        <span>Cleared</span>
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-bold text-white leading-snug line-clamp-1">
                      {isAr ? t.titleAr : t.title}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">
                        {isAr ? t.countryAr : t.country} · {isAr ? t.warNameAr : t.warName}
                      </span>
                    </div>
                  </div>
                  <div className="pt-1.5 text-[10px] font-code text-slate-400 tabular-nums">
                    {t.weapons[0].name} + {t.weapons.length - 1} more
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Era Weapon Arsenal Inspector */}
      <section className="p-6 sm:p-8 border-t border-[#1D2835] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>
                {isAr
                  ? `أسلحة ${selectedTheater.titleAr} (${formatWarYear(selectedTheater.year)})`
                  : `${selectedTheater.title} Arsenal (${formatWarYear(selectedTheater.year)})`}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Switch weapons freely with [1–6] or Scroll. Press [V] for 3rd/1st Person, [F] to disarm traps, [M] to toggle full 1 km² radar.
            </p>
          </div>
          <span className="text-xs font-code text-slate-400">
            WASD Move · Shift Sprint · E Dash · F Disarm · G Frag · H Medkit
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {selectedTheater.weapons.map((w, idx) => {
            const meta = WARFRONT_CATEGORY_META[w.category];
            const totalDmg = w.damage * w.pellets;
            const dmgPct = Math.min(100, Math.round((totalDmg / 130) * 100));
            const rof = Math.round(1 / w.fireDelay);
            const rofPct = Math.min(100, Math.round((rof / 14) * 100));
            const rangePct = Math.min(100, Math.round((w.range / 160) * 100));

            return (
              <div
                key={w.id}
                className="p-4 rounded-xl bg-[#131A23] border border-[#24303F] flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-code font-bold text-amber-400">
                        [{idx + 1}]
                      </span>
                      <span className="text-sm font-bold text-white truncate">
                        {w.name}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {meta.full} · {w.eraNote}
                    </div>
                  </div>
                  <div className="text-end font-code text-[11px] text-slate-300 tabular-nums shrink-0">
                    <div>MAG {w.magSize}</div>
                    <div className="text-amber-300">HS ×{w.headshotMult}</div>
                  </div>
                </div>

                <div className="flex items-center justify-center h-14 rounded-lg bg-[#0C1219] border border-white/10 px-4">
                  <WarfrontWeaponIcon
                    category={w.category}
                    color={w.color}
                    className="w-full max-w-[160px] h-9"
                  />
                </div>

                <div className="space-y-1.5 text-[10px] font-code">
                  <div className="flex items-center gap-2">
                    <span className="w-16 text-slate-400">Damage</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${dmgPct}%`, backgroundColor: w.color }}
                      />
                    </div>
                    <span className="w-9 text-end text-slate-200 tabular-nums">
                      {w.pellets > 1 ? `${w.damage}×${w.pellets}` : w.damage}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-16 text-slate-400">Fire Rate</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${rofPct}%` }}
                      />
                    </div>
                    <span className="w-9 text-end text-slate-200 tabular-nums">{rof}/s</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-16 text-slate-400">Range</span>
                    <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-400"
                        style={{ width: `${rangePct}%` }}
                      />
                    </div>
                    <span className="w-9 text-end text-slate-200 tabular-nums">{w.range}m</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
