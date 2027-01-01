import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Crosshair,
  Globe,
  Play,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react';
import bannerImg from '../assets/images/apex_drop_banner_1798668835012.jpg';
import type { Language } from '../types/forge';
import type { GameProductionConfig } from '../types/productionStudio';
import type {
  BrGameMode,
  BrRoomSummary,
  BrSkinId,
} from '../types/battleRoyale';
import {
  BR_MODE_CONFIG,
  BR_SKINS,
  BR_SQUAD_NAMES,
  BR_STARTER_ARSENAL,
  BR_TEAM_COLORS,
  BR_WEAPONS,
} from '../data/battleRoyaleShared';
import { BattleRoyale3dViewport } from './BattleRoyale3dViewport';
import { BrWeaponIcon, getBrWeaponTypeLabel } from './BrWeaponIcon';
import type { BrWeaponSpec } from '../types/battleRoyale';

interface BattleRoyaleViewProps {
  language: Language;
  studioConfig?: GameProductionConfig;
}

const PREFS_KEY = 'apex-drop-br-prefs-v1';

function loadPrefs(): { callsign: string; mode: BrGameMode; skin: BrSkinId } {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<{ callsign: string; mode: BrGameMode; skin: BrSkinId }>;
      return {
        callsign: p.callsign?.slice(0, 18) || `Ranger${Math.floor(100 + Math.random() * 899)}`,
        mode: p.mode === 'duo' || p.mode === 'solo' ? p.mode : 'squad',
        skin: BR_SKINS.some((s) => s.id === p.skin) ? (p.skin as BrSkinId) : 'crimson_striker',
      };
    }
  } catch {
    // Ignore storage issues
  }
  return {
    callsign: `Ranger${Math.floor(100 + Math.random() * 899)}`,
    mode: 'squad',
    skin: 'crimson_striker',
  };
}

export function BattleRoyaleView({ language, studioConfig }: BattleRoyaleViewProps) {
  const isAr = language === 'ar';
  const [prefs, setPrefs] = useState(loadPrefs);
  const [preferredTeam, setPreferredTeam] = useState<number>(0);
  const [customCode, setCustomCode] = useState('');
  const [bannerBroken, setBannerBroken] = useState(false);
  const [rooms, setRooms] = useState<BrRoomSummary[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [weaponFilter, setWeaponFilter] = useState<'all' | BrWeaponSpec['category']>('all');
  const [activeSession, setActiveSession] = useState<{
    roomCode: string;
    mode: BrGameMode;
    preferredTeam?: number;
    nonce: number;
  } | null>(null);

  const updatePrefs = (patch: Partial<typeof prefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      try {
        window.localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota
      }
      return next;
    });
  };

  const fetchRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const res = await fetch('/api/br/rooms');
      if (res.ok) {
        const data = (await res.json()) as { rooms?: BrRoomSummary[] };
        setRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingRooms(false);
    }
  }, []);

  useEffect(() => {
    if (activeSession) return;
    void fetchRooms();
    const id = window.setInterval(() => {
      void fetchRooms();
    }, 5000);
    return () => window.clearInterval(id);
  }, [activeSession, fetchRooms]);

  const handleQuickPlay = () => {
    setActiveSession({
      roomCode: '',
      mode: prefs.mode,
      preferredTeam: prefs.mode === 'solo' ? undefined : preferredTeam,
      nonce: Date.now(),
    });
  };

  const handleJoinRoom = (code: string, targetMode: BrGameMode) => {
    const cleaned = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    if (!cleaned) return;
    setActiveSession({
      roomCode: cleaned,
      mode: targetMode,
      preferredTeam: targetMode === 'solo' ? undefined : preferredTeam,
      nonce: Date.now(),
    });
  };

  if (activeSession) {
    return (
      <BattleRoyale3dViewport
        key={activeSession.nonce}
        callsign={prefs.callsign.trim() || 'Operator'}
        mode={activeSession.mode}
        skin={prefs.skin}
        roomCode={activeSession.roomCode}
        preferredTeam={activeSession.preferredTeam}
        studioConfig={studioConfig}
        onExit={() => setActiveSession(null)}
      />
    );
  }

  const modeKeys: BrGameMode[] = ['squad', 'duo', 'solo'];
  const weapons = BR_STARTER_ARSENAL.map((id) => BR_WEAPONS[id]);

  return (
    <div className="bg-[#0E141C] text-slate-100 rounded-2xl border border-[#233041] overflow-hidden shadow-xl">
      {/* Hero Banner */}
      <section className="relative min-h-[360px] flex items-end overflow-hidden bg-gradient-to-br from-[#0F2A3A] via-[#0D1A26] to-[#0A1017]">
        {!bannerBroken && (
          <img
            src={bannerImg}
            alt="Apex Drop Battle Royale"
            referrerPolicy="no-referrer"
            onError={() => setBannerBroken(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-65"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,16,23,0.18) 0%, rgba(10,16,23,0.68) 54%, rgba(14,20,28,0.99) 100%)',
          }}
        />

        <div className="relative z-10 w-full p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-widest text-amber-400">
              {isAr
                ? 'باتل رويال أونلاين 3D · فرق ومواجهات حية حتى 40 مقاتلاً'
                : 'ONLINE MULTIPLAYER 3D BATTLE ROYALE · UP TO 40 FIGHTERS & SQUADS'}
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
              Apex Drop: Island Royale
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              {isAr
                ? 'اهبط بالمظلة على جزيرة استوائية مليئة بالمباني والصناديق، كوّن فرقتك مع أصدقائك أونلاين، استخدم جدران الغلو للحماية، وانتصر داخل الدائرة الكهربائية المتقلصة.'
                : 'Parachute onto a sunlit tropical island packed with houses, cargo docks, and golden airdrops. Squad up online with friends using live room codes, deploy crystalline Gloo Walls under fire, and outlast every team as the electric zone closes in.'}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-slate-300 font-code tabular-nums">
              <span>
                <strong className="text-emerald-400">{rooms.length}</strong>{' '}
                {isAr ? 'غرف نشطة' : 'Live Rooms'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="text-sky-400">
                  {rooms.reduce((sum, r) => sum + r.onlineHumans, 0)}
                </strong>{' '}
                {isAr ? 'لاعبون متصلون' : 'Online Players'}
              </span>
              <span aria-hidden="true">·</span>
              <span>20 Hz Server-Authoritative WebSockets</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleQuickPlay}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-sm font-extrabold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAr ? 'انطلاق سريع أونلاين' : 'Play Online Now'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Matchmaking & Operator Setup Grid */}
      <section className="p-6 sm:p-8 border-t border-[#1E2A38] grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Callsign + Room Code + Mode */}
        <div className="lg:col-span-2 space-y-6">
          {/* Operator Identity & Room Join */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {isAr ? 'اسم المقاتل' : 'Player Callsign'}
              </span>
              <input
                type="text"
                maxLength={18}
                value={prefs.callsign}
                onChange={(e) => updatePrefs({ callsign: e.target.value })}
                placeholder="Enter callsign..."
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#141C27] border border-[#2A384B] text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 block">
                {isAr ? 'دخول غرفة خاصة برمز' : 'Join / Create Squad Room Code'}
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={8}
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value.toUpperCase())}
                  placeholder="e.g. SQUAD9"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#141C27] border border-[#2A384B] text-sm text-white font-code uppercase focus:outline-none focus:border-sky-400"
                />
                <button
                  type="button"
                  onClick={() => handleJoinRoom(customCode || 'SQUAD1', prefs.mode)}
                  className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isAr ? 'دخول الغرفة' : 'Join Code'}
                </button>
              </div>
            </div>
          </div>

          {/* Mode Selector */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" />
              <span>{isAr ? 'طور اللعب والفرق' : 'Select Match Mode'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {modeKeys.map((mk) => {
                const cfg = BR_MODE_CONFIG[mk];
                const active = prefs.mode === mk;
                return (
                  <button
                    key={mk}
                    type="button"
                    onClick={() => updatePrefs({ mode: mk })}
                    className={`text-start p-4 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#192534] border-amber-400/85'
                        : 'bg-[#131A24] border-[#253244] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-white">{cfg.label}</span>
                      {active && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                    </div>
                    <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{cfg.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Preferred Squad Selector (for Squad/Duo) */}
          {prefs.mode !== 'solo' && (
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                {isAr ? 'اختر فرقتك' : 'Preferred Squad Slot'}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {BR_SQUAD_NAMES.slice(0, 6).map((sqName, idx) => {
                  const active = preferredTeam === idx;
                  return (
                    <button
                      key={sqName}
                      type="button"
                      onClick={() => setPreferredTeam(idx)}
                      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                        active
                          ? 'bg-[#1A2635] border-white text-white'
                          : 'bg-[#131A24] border-[#253244] text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: BR_TEAM_COLORS[idx] }}
                      />
                      <span>{sqName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Operator Skin Selector */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-400" />
              <span>{isAr ? 'شخصية المقاتل' : 'Operator Outfit'}</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {BR_SKINS.map((s) => {
                const active = prefs.skin === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => updatePrefs({ skin: s.id })}
                    className={`text-start p-3 rounded-xl border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#192534] border-emerald-400/80'
                        : 'bg-[#131A24] border-[#253244] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      <span
                        className="w-5 h-5 rounded-md border border-white/20"
                        style={{ backgroundColor: s.jacketColor }}
                      />
                      <span
                        className="w-5 h-5 rounded-md border border-white/20"
                        style={{ backgroundColor: s.accentColor }}
                      />
                      <span
                        className="w-5 h-5 rounded-md border border-white/20"
                        style={{ backgroundColor: s.helmetColor }}
                      />
                    </div>
                    <div className="text-xs font-bold text-white leading-tight">{s.name}</div>
                    <div className="text-[11px] text-slate-400 mt-1 line-clamp-2">{s.tagline}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Online Rooms Panel */}
        <aside className="bg-[#121923] border border-[#243244] rounded-2xl p-5 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Globe className="w-4 h-4 text-sky-400" />
              <span>{isAr ? 'الغرف الأونلاين النشطة' : 'Live Online Rooms'}</span>
            </h2>
            <button
              type="button"
              onClick={() => void fetchRooms()}
              className="p-1.5 rounded-lg border border-white/15 text-slate-300 hover:text-white cursor-pointer"
              title="Refresh rooms"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingRooms ? 'animate-spin' : ''}`} />
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-3 gap-2 text-xs text-slate-400">
              <Crosshair className="w-7 h-7 text-slate-500" />
              <p>
                {isAr
                  ? 'لا توجد غرف مفتوحة حالياً. اضغط "انطلاق سريع" لإنشاء غرفة جديدة ومشاركتها!'
                  : 'No public rooms active right now. Hit Play Online Now to host the first live island room!'}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 overflow-y-auto max-h-80">
              {rooms.map((r) => (
                <div
                  key={r.roomCode}
                  className="p-3 rounded-xl bg-[#182230] border border-white/10 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-code font-bold text-amber-300">{r.roomCode}</div>
                    <div className="text-[11px] text-slate-300 font-code tabular-nums">
                      {r.mode.toUpperCase()} · {r.onlineHumans} online · {r.aliveCount} alive
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleJoinRoom(r.roomCode, r.mode)}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                  >
                    Join
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="pt-3 border-t border-white/10 text-[11px] text-slate-400 leading-relaxed space-y-1">
            <div className="font-bold text-slate-200 uppercase tracking-wider text-[10px]">
              Quick Controls
            </div>
            <div>WASD Move · Shift Sprint · Space Jump · C Crouch</div>
            <div>LMB Fire · RMB ADS / Scope · R Reload · [1–9] / Scroll Weapons</div>
            <div className="text-sky-300">E Gloo Wall (×8) · H Medkit (×4) · G Frag (×4) · Q Ping · Enter Chat</div>
          </div>
        </aside>
      </section>

      {/* Weapon Arsenal Overview */}
      <section className="p-6 sm:p-8 border-t border-[#1E2A38] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-amber-400">
              {isAr
                ? 'ترسانة البداية الكاملة — 9 أسلحة جاهزة منذ الهبوط'
                : 'Full Starter Arsenal — All 9 Weapons Unlocked From Drop'}
            </h2>
            <p className="text-xs text-slate-400 font-code mt-1">
              {isAr
                ? 'العدة الابتدائية: 9 أسلحة · 8 جدران غلو · 4 حقائب إسعاف · 4 قنابل · 75 درع'
                : 'Starter Kit: 9 Weapons · 8 Gloo Walls · 4 Medkits · 4 Frags · 75 Armor · Switch via [1–9] or Scroll Wheel'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: isAr ? 'الكل (9)' : 'All (9)' },
                { id: 'ar', label: 'AR' },
                { id: 'smg', label: 'SMG' },
                { id: 'shotgun', label: 'Shotgun' },
                { id: 'sniper', label: 'Sniper' },
                { id: 'pistol', label: 'Pistol' },
              ] as Array<{ id: 'all' | BrWeaponSpec['category']; label: string }>
            ).map((tab) => {
              const active = weaponFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setWeaponFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg border text-xs font-code font-bold transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-500 border-amber-400 text-black'
                      : 'bg-[#131A24] border-[#243244] text-slate-300 hover:border-slate-500'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {weapons
            .map((w, idx) => ({ w, slot: idx + 1 }))
            .filter(({ w }) => weaponFilter === 'all' || w.category === weaponFilter)
            .map(({ w, slot }) => {
              const typeInfo = getBrWeaponTypeLabel(w.category);
              const totalDmg = w.damage * w.pellets;
              const dmgPct = Math.min(100, Math.round((totalDmg / 150) * 100));
              const rof = Math.round(1 / w.fireDelay);
              const rofPct = Math.min(100, Math.round((rof / 14) * 100));
              const rangePct = Math.min(100, Math.round((w.range / 180) * 100));

              return (
                <div
                  key={w.id}
                  className="p-4 rounded-xl bg-[#131A24] border border-[#243244] hover:border-white/25 transition-colors flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-code font-bold text-amber-400">
                          [{slot}]
                        </span>
                        <span className="text-sm font-extrabold text-white truncate">
                          {w.name}
                        </span>
                      </div>
                      <span
                        className="inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-code font-bold uppercase text-white"
                        style={{ backgroundColor: typeInfo.badgeColor }}
                      >
                        {typeInfo.full}
                      </span>
                    </div>
                    <div className="text-end font-code text-[11px] text-slate-300 tabular-nums shrink-0">
                      <div>MAG {w.magSize}</div>
                      <div className="text-amber-300">HS ×{w.headshotMult}</div>
                    </div>
                  </div>

                  {/* Crisp Weapon Silhouette Display */}
                  <div className="flex items-center justify-center h-14 rounded-lg bg-[#0D131C] border border-white/10 px-4">
                    <BrWeaponIcon
                      weaponId={w.id}
                      color={w.color}
                      className="w-full max-w-[160px] h-9"
                    />
                  </div>

                  {/* Compact Visual Stat Bars */}
                  <div className="space-y-1.5 text-[10px] font-code">
                    <div className="flex items-center gap-2">
                      <span className="w-16 text-slate-400 uppercase">Damage</span>
                      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${dmgPct}%`, backgroundColor: w.color }}
                        />
                      </div>
                      <span className="w-8 text-end text-slate-200 tabular-nums">
                        {w.pellets > 1 ? `${w.damage}×${w.pellets}` : w.damage}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-16 text-slate-400 uppercase">Fire Rate</span>
                      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-400"
                          style={{ width: `${rofPct}%` }}
                        />
                      </div>
                      <span className="w-8 text-end text-slate-200 tabular-nums">
                        {rof}/s
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-16 text-slate-400 uppercase">Range</span>
                      <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-sky-400"
                          style={{ width: `${rangePct}%` }}
                        />
                      </div>
                      <span className="w-8 text-end text-slate-200 tabular-nums">
                        {w.range}m
                      </span>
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
