import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Crosshair,
  Download,
  ExternalLink,
  Plus,
  Rocket,
  RotateCcw,
  Sliders,
  Sun,
  Trash2,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import type { ForgeProject, GameEngine, Language } from '../types/forge';
import type {
  GameProductionConfig,
  StudioBuildRecord,
  StudioDifficulty,
  StudioEngineChoice,
  StudioTargetPlatform,
  StudioWeatherKind,
} from '../types/productionStudio';
import {
  computeReadinessPct,
  downloadSingleProductionBundle,
  resetStudioConfig,
} from '../data/productionStudioCatalog';

type DrawerTab = 'live' | 'visuals' | 'weapons' | 'hud' | 'produce';

interface LiveGameStudioDrawerProps {
  language: Language;
  config: GameProductionConfig;
  defaultConfig: GameProductionConfig;
  forgeProject: ForgeProject;
  onUpdate: (updater: (prev: GameProductionConfig) => GameProductionConfig) => void;
  onOpenFullStudio: () => void;
  onExportEngine: (engine: GameEngine) => void;
  onNotify?: (msg: string) => void;
}

function LiveSlider({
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
  onChange: (v: number) => void;
}) {
  const display =
    step < 0.01 ? value.toFixed(4) : step < 1 ? value.toFixed(2) : Math.round(value).toString();
  return (
    <label className="block space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-slate-300 font-medium">{label}</span>
        <span className="font-code tabular-nums text-white font-semibold">
          {display}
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
        className="w-full accent-amber-400 cursor-pointer h-1.5"
      />
    </label>
  );
}

function LiveToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-white/10 last:border-b-0">
      <span className="text-[11px] font-medium text-slate-200">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-4.5 w-8 items-center rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-amber-400' : 'bg-slate-600'
        }`}
      >
        <span
          className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
            checked ? 'translate-x-[16px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </div>
  );
}

export function LiveGameStudioDrawer({
  language,
  config,
  defaultConfig,
  forgeProject,
  onUpdate,
  onOpenFullStudio,
  onExportEngine,
  onNotify,
}: LiveGameStudioDrawerProps) {
  const isAr = language === 'ar';
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<DrawerTab>('live');
  const [newWeaponName, setNewWeaponName] = useState('');
  const [producing, setProducing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const patch = (partial: Partial<GameProductionConfig>) => {
    onUpdate((prev) => ({ ...prev, ...partial }));
  };

  const notify = (msg: string) => {
    setToast(msg);
    onNotify?.(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const applyDifficulty = (diff: StudioDifficulty) => {
    const preset: Partial<GameProductionConfig> =
      diff === 'easy'
        ? { difficulty: 'easy', enemyHealthMult: 0.72, enemyDamageMult: 0.65, playerSpeedMult: 1.12, aiAggression: 0.75 }
        : diff === 'hard'
          ? { difficulty: 'hard', enemyHealthMult: 1.32, enemyDamageMult: 1.28, playerSpeedMult: 1, aiAggression: 1.35 }
          : diff === 'brutal'
            ? { difficulty: 'brutal', enemyHealthMult: 1.65, enemyDamageMult: 1.6, playerSpeedMult: 1, aiAggression: 1.75 }
            : { difficulty: 'normal', enemyHealthMult: 1, enemyDamageMult: 1, playerSpeedMult: 1, aiAggression: 1 };
    patch(preset);
    notify(isAr ? `صعوبة: ${diff}` : `Difficulty: ${diff}`);
  };

  const handleProduce = async () => {
    if (producing) return;
    setProducing(true);
    try {
      const nextBuild = config.buildNumber + 1;
      const stamp = new Date().toISOString();
      const record: StudioBuildRecord = {
        id: `live-${Date.now()}`,
        version: config.version,
        buildNumber: nextBuild,
        platform: config.targetPlatform,
        engine: config.engine,
        builtAt: stamp,
        readinessPct: computeReadinessPct(config),
        notes: config.releaseNotes,
      };
      const updated: GameProductionConfig = {
        ...config,
        buildStatus: 'produced',
        buildNumber: nextBuild,
        lastBuiltAt: stamp,
        buildHistory: [record, ...config.buildHistory].slice(0, 10),
      };
      onUpdate(() => updated);
      const filename = await downloadSingleProductionBundle(updated, forgeProject);
      notify(isAr ? `تم الإنتاج والتنزيل: ${filename}` : `Produced & downloaded ${filename}`);
    } finally {
      setProducing(false);
    }
  };

  const handleReset = () => {
    onUpdate(() => resetStudioConfig(config.id));
    notify(isAr ? 'تمت استعادة الإعدادات الأصلية' : 'Restored game defaults');
  };

  const addWeapon = () => {
    const trimmed = newWeaponName.trim();
    if (!trimmed) return;
    onUpdate((prev) => ({
      ...prev,
      weapons: [
        ...prev.weapons,
        {
          id: `live_wpn_${Date.now()}`,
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

  const isCustomizedVisual =
    config.sunIntensity !== defaultConfig.sunIntensity ||
    config.weather !== defaultConfig.weather ||
    config.fogDensity !== defaultConfig.fogDensity ||
    config.skyColor !== defaultConfig.skyColor;

  const tabs: Array<{ id: DrawerTab; label: string; icon: typeof Sliders }> = [
    { id: 'live', label: isAr ? 'مباشر' : 'Live', icon: Sliders },
    { id: 'visuals', label: isAr ? 'جرافيك' : 'Visuals', icon: Sun },
    { id: 'weapons', label: isAr ? 'أسلحة' : 'Weapons', icon: Crosshair },
    { id: 'hud', label: isAr ? 'صوت/HUD' : 'HUD', icon: Volume2 },
    { id: 'produce', label: isAr ? 'إنتاج' : 'Produce', icon: Rocket },
  ];

  return (
    <>
      {/* Subtle Live Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`fixed bottom-5 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-bold shadow-xl transition-colors cursor-pointer whitespace-nowrap ${
          isAr ? 'left-5' : 'right-5'
        } ${
          open
            ? 'bg-amber-400 border-amber-300 text-black'
            : 'bg-[#0F172A] border-white/25 text-white hover:border-amber-400'
        }`}
        title={isAr ? 'فتح ستوديو التعديل المباشر لهذه اللعبة' : 'Open Live Edit Studio for this game'}
      >
        <Wrench className="w-3.5 h-3.5 shrink-0" />
        <span>
          {isAr
            ? `تعديل مباشر · ${config.titleAr}`
            : `Edit Live · ${config.title}`}
        </span>
      </button>

      {/* Non-blocking Slide-Over Live Studio Panel (zero backdrop-blur so WebGL stays crisp!) */}
      {open && (
        <aside
          dir={isAr ? 'rtl' : 'ltr'}
          className={`fixed top-14 bottom-0 z-50 w-[340px] max-w-[92vw] bg-[#0B111A] text-slate-100 border-[#263242] shadow-2xl flex flex-col ${
            isAr ? 'left-0 border-r' : 'right-0 border-l'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] text-amber-300 font-semibold">
                {isAr ? 'ستوديو التعديل المباشر' : 'Live Game Edit Studio'}
                {isCustomizedVisual ? (isAr ? ' · معدّل' : ' · Live Edits') : ''}
              </div>
              <h2 className="text-sm font-bold text-white truncate">
                {isAr ? config.titleAr : config.title}
              </h2>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title={isAr ? 'استعادة الإعدادات الأصلية' : 'Reset defaults'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title={isAr ? 'إغلاق' : 'Close'}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="px-2 py-1.5 border-b border-white/10 grid grid-cols-5 gap-1 bg-[#080D14]">
            {tabs.map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 text-black'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {toast && (
            <div className="mx-3 mt-2.5 px-3 py-1.5 rounded-lg bg-emerald-950 border border-emerald-500/40 text-emerald-200 text-[11px] flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{toast}</span>
            </div>
          )}

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
            {tab === 'live' && (
              <div className="space-y-4">
                <div>
                  <span className="text-[11px] font-medium text-slate-300 block mb-1.5">
                    {isAr ? 'الصعوبة' : 'Difficulty'}
                  </span>
                  <div className="grid grid-cols-4 gap-1">
                    {(['easy', 'normal', 'hard', 'brutal'] as StudioDifficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => applyDifficulty(d)}
                        className={`py-1.5 rounded-md border text-[10px] font-semibold capitalize cursor-pointer ${
                          config.difficulty === d
                            ? 'bg-amber-400 border-amber-300 text-black'
                            : 'bg-white/5 border-white/10 text-slate-300 hover:text-white'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <LiveSlider
                  label={isAr ? 'صحة اللاعب' : 'Player Max HP'}
                  value={config.playerMaxHp}
                  min={40}
                  max={400}
                  step={5}
                  onChange={(v) => patch({ playerMaxHp: v })}
                />
                <LiveSlider
                  label={isAr ? 'سرعة اللاعب' : 'Player Speed'}
                  value={config.playerSpeedMult}
                  min={0.6}
                  max={2}
                  step={0.05}
                  suffix="×"
                  onChange={(v) => patch({ playerSpeedMult: v })}
                />
                <LiveSlider
                  label={isAr ? 'مضاعف الضرر' : 'Damage Multiplier'}
                  value={config.damageMult}
                  min={0.5}
                  max={3}
                  step={0.05}
                  suffix="×"
                  onChange={(v) => patch({ damageMult: v })}
                />
                <LiveSlider
                  label={isAr ? 'عدد الأعداء' : 'Enemy Count'}
                  value={config.enemyCountBase}
                  min={1}
                  max={40}
                  step={1}
                  onChange={(v) => patch({ enemyCountBase: v })}
                />
                <LiveSlider
                  label={isAr ? 'صحة الأعداء' : 'Enemy HP'}
                  value={config.enemyHealthMult}
                  min={0.4}
                  max={2.5}
                  step={0.05}
                  suffix="×"
                  onChange={(v) => patch({ enemyHealthMult: v })}
                />
                <LiveSlider
                  label={isAr ? 'ضرر الأعداء' : 'Enemy Damage'}
                  value={config.enemyDamageMult}
                  min={0.4}
                  max={2.5}
                  step={0.05}
                  suffix="×"
                  onChange={(v) => patch({ enemyDamageMult: v })}
                />
                <LiveSlider
                  label={isAr ? 'الإسعافات' : 'Medkits'}
                  value={config.startingMedkits}
                  min={0}
                  max={10}
                  step={1}
                  onChange={(v) => patch({ startingMedkits: v })}
                />
                <LiveSlider
                  label={isAr ? 'القنابل' : 'Grenades'}
                  value={config.startingGrenades}
                  min={0}
                  max={10}
                  step={1}
                  onChange={(v) => patch({ startingGrenades: v })}
                />
                <div className="pt-1 border-t border-white/10 space-y-2">
                  <LiveToggle
                    label={isAr ? 'الفخاخ التكتيكية' : 'Tactical Traps'}
                    checked={config.trapsEnabled}
                    onChange={(v) => patch({ trapsEnabled: v })}
                  />
                  {config.trapsEnabled && (
                    <LiveSlider
                      label={isAr ? 'كثافة الفخاخ' : 'Trap Density'}
                      value={config.trapDensity}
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

            {tab === 'visuals' && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">{isAr ? 'السماء' : 'Sky'}</span>
                    <input
                      type="color"
                      value={config.skyColor}
                      onChange={(e) => patch({ skyColor: e.target.value })}
                      className="w-full h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">{isAr ? 'الضباب' : 'Fog'}</span>
                    <input
                      type="color"
                      value={config.fogColor}
                      onChange={(e) => patch({ fogColor: e.target.value })}
                      className="w-full h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-[10px] text-slate-400">{isAr ? 'التمييز' : 'Accent'}</span>
                    <input
                      type="color"
                      value={config.accentColor}
                      onChange={(e) => patch({ accentColor: e.target.value, coverAccent: e.target.value })}
                      className="w-full h-8 rounded border border-white/15 cursor-pointer bg-transparent"
                    />
                  </label>
                </div>

                <div>
                  <span className="text-[11px] font-medium text-slate-300 block mb-1.5">
                    {isAr ? 'الطقس المباشر' : 'Live Weather'}
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(['clear', 'ash', 'rain', 'snow', 'dust', 'mist'] as StudioWeatherKind[]).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => patch({ weather: w })}
                        className={`py-1.5 rounded-md border text-[10px] font-semibold capitalize cursor-pointer ${
                          config.weather === w
                            ? 'bg-amber-400 border-amber-300 text-black'
                            : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                </div>

                <LiveSlider
                  label={isAr ? 'شدة الشمس والإضاءة' : 'Sun / Brightness'}
                  value={config.sunIntensity}
                  min={0.5}
                  max={2.6}
                  step={0.05}
                  onChange={(v) => patch({ sunIntensity: v })}
                />
                <LiveSlider
                  label={isAr ? 'كثافة الضباب' : 'Fog Density'}
                  value={config.fogDensity}
                  min={0.0005}
                  max={0.015}
                  step={0.0005}
                  onChange={(v) => patch({ fogDensity: v })}
                />
                <LiveSlider
                  label={isAr ? 'مجال الرؤية (FOV)' : 'Camera FOV'}
                  value={config.cameraFov}
                  min={45}
                  max={95}
                  step={1}
                  suffix="°"
                  onChange={(v) => patch({ cameraFov: v })}
                />
              </div>
            )}

            {tab === 'weapons' && (
              <div className="space-y-3">
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={newWeaponName}
                    onChange={(e) => setNewWeaponName(e.target.value)}
                    placeholder={isAr ? 'سلاح جديد...' : 'New weapon...'}
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-md bg-white/5 border border-white/15 text-[11px] text-white placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={addWeapon}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-amber-400 text-black text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isAr ? 'أضف' : 'Add'}</span>
                  </button>
                </div>

                {config.weapons.map((wpn, idx) => (
                  <div
                    key={wpn.id}
                    className="p-2.5 rounded-lg bg-white/5 border border-white/10 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={wpn.enabled}
                        onChange={(e) =>
                          onUpdate((prev) => ({
                            ...prev,
                            weapons: prev.weapons.map((w, i) =>
                              i === idx ? { ...w, enabled: e.target.checked } : w
                            ),
                          }))
                        }
                        className="accent-amber-400 cursor-pointer"
                      />
                      <input
                        type="color"
                        value={wpn.color}
                        onChange={(e) =>
                          onUpdate((prev) => ({
                            ...prev,
                            weapons: prev.weapons.map((w, i) =>
                              i === idx ? { ...w, color: e.target.value } : w
                            ),
                          }))
                        }
                        className="w-5 h-5 rounded border border-white/20 cursor-pointer shrink-0 bg-transparent"
                      />
                      <input
                        type="text"
                        value={wpn.name}
                        onChange={(e) =>
                          onUpdate((prev) => ({
                            ...prev,
                            weapons: prev.weapons.map((w, i) =>
                              i === idx ? { ...w, name: e.target.value } : w
                            ),
                          }))
                        }
                        className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-black/30 border border-white/10 text-[11px] font-semibold text-white"
                      />
                      {config.weapons.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdate((prev) => ({
                              ...prev,
                              weapons: prev.weapons.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-slate-400 hover:text-red-400 cursor-pointer"
                          aria-label="Remove weapon"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      <label className="space-y-0.5">
                        <span className="text-slate-400">DMG</span>
                        <input
                          type="number"
                          min={1}
                          max={400}
                          value={wpn.damage}
                          onChange={(e) =>
                            onUpdate((prev) => ({
                              ...prev,
                              weapons: prev.weapons.map((w, i) =>
                                i === idx ? { ...w, damage: Math.max(1, Number(e.target.value) || 1) } : w
                              ),
                            }))
                          }
                          className="w-full px-1.5 py-1 rounded bg-black/40 border border-white/10 text-white font-code tabular-nums"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-slate-400">MAG</span>
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={wpn.magSize}
                          onChange={(e) =>
                            onUpdate((prev) => ({
                              ...prev,
                              weapons: prev.weapons.map((w, i) =>
                                i === idx ? { ...w, magSize: Math.max(1, Number(e.target.value) || 1) } : w
                              ),
                            }))
                          }
                          className="w-full px-1.5 py-1 rounded bg-black/40 border border-white/10 text-white font-code tabular-nums"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-slate-400">RNG</span>
                        <input
                          type="number"
                          min={4}
                          max={350}
                          value={wpn.range}
                          onChange={(e) =>
                            onUpdate((prev) => ({
                              ...prev,
                              weapons: prev.weapons.map((w, i) =>
                                i === idx ? { ...w, range: Math.max(4, Number(e.target.value) || 10) } : w
                              ),
                            }))
                          }
                          className="w-full px-1.5 py-1 rounded bg-black/40 border border-white/10 text-white font-code tabular-nums"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'hud' && (
              <div className="space-y-4">
                <LiveSlider
                  label={isAr ? 'الموسيقى' : 'Music Volume'}
                  value={Math.round(config.musicVolume * 100)}
                  min={0}
                  max={100}
                  step={5}
                  suffix="%"
                  onChange={(v) => patch({ musicVolume: v / 100 })}
                />
                <LiveSlider
                  label={isAr ? 'المؤثرات' : 'SFX Volume'}
                  value={Math.round(config.sfxVolume * 100)}
                  min={0}
                  max={100}
                  step={5}
                  suffix="%"
                  onChange={(v) => patch({ sfxVolume: v / 100 })}
                />
                <LiveSlider
                  label={isAr ? 'سرعة الإيقاع (BPM)' : 'Tempo (BPM)'}
                  value={config.musicBpm}
                  min={70}
                  max={165}
                  step={2}
                  onChange={(v) => patch({ musicBpm: v })}
                />
                <div className="pt-1 border-t border-white/10">
                  <LiveToggle
                    label={isAr ? 'الخريطة المصغّرة' : 'Show Minimap'}
                    checked={config.showMinimap}
                    onChange={(v) => patch({ showMinimap: v })}
                  />
                  <LiveToggle
                    label={isAr ? 'سجل القتل' : 'Show Kill Feed'}
                    checked={config.showKillFeed}
                    onChange={(v) => patch({ showKillFeed: v })}
                  />
                  <LiveToggle
                    label={isAr ? 'مؤشر التصويب' : 'Show Crosshair'}
                    checked={config.showCrosshair}
                    onChange={(v) => patch({ showCrosshair: v })}
                  />
                  <LiveToggle
                    label={isAr ? 'البوصلة' : 'Show Compass'}
                    checked={config.showCompass}
                    onChange={(v) => patch({ showCompass: v })}
                  />
                </div>
              </div>
            )}

            {tab === 'produce' && (
              <div className="space-y-3.5">
                <label className="block space-y-1">
                  <span className="text-[11px] text-slate-300">{isAr ? 'الإصدار' : 'Version'}</span>
                  <input
                    type="text"
                    value={config.version}
                    onChange={(e) => patch({ version: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md bg-white/5 border border-white/15 text-xs font-code text-white"
                  />
                </label>

                <div className="space-y-1">
                  <span className="text-[11px] text-slate-300">{isAr ? 'المنصة' : 'Platform'}</span>
                  <div className="grid grid-cols-2 gap-1">
                    {(['web', 'desktop', 'mobile', 'console'] as StudioTargetPlatform[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => patch({ targetPlatform: p })}
                        className={`py-1.5 rounded-md border text-[10px] font-semibold capitalize cursor-pointer ${
                          config.targetPlatform === p
                            ? 'bg-amber-400 border-amber-300 text-black'
                            : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] text-slate-300">{isAr ? 'المحرك' : 'Engine'}</span>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['threejs', 'Web / 3D'],
                        ['rust', 'Rust / Bevy'],
                        ['unity', 'Unity 6'],
                        ['unreal', 'Unreal 5.4'],
                      ] as Array<[StudioEngineChoice, string]>
                    ).map(([eng, label]) => (
                      <button
                        key={eng}
                        type="button"
                        onClick={() => patch({ engine: eng })}
                        className={`py-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
                          config.engine === eng
                            ? 'bg-sky-500 border-sky-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleProduce}
                  disabled={producing}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-black text-xs font-extrabold cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {producing
                      ? isAr
                        ? 'جاري الإنتاج...'
                        : 'Producing...'
                      : isAr
                        ? 'إنتاج وتنزيل (.zip)'
                        : 'Produce & Download (.zip)'}
                  </span>
                </button>

                {config.engine !== 'threejs' && (
                  <button
                    type="button"
                    onClick={() => onExportEngine(config.engine as GameEngine)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg border border-white/20 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    <span>
                      {isAr
                        ? `تصدير مشروع ${config.engine}`
                        : `Export ${config.engine.toUpperCase()} Project`}
                    </span>
                  </button>
                )}

                <div className="text-[11px] text-slate-400 font-code tabular-nums pt-1 border-t border-white/10">
                  {config.buildStatus === 'produced'
                    ? `Build #${config.buildNumber} · Produced`
                    : 'Status: Draft'}
                  {' · '}
                  Readiness {computeReadinessPct(config)}%
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2.5 border-t border-white/10 bg-[#080D14] flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-400">
              {isAr ? 'حفظ وتطبيق مباشر' : 'Auto-saved & live'}
            </span>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenFullStudio();
              }}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 cursor-pointer whitespace-nowrap"
            >
              <span>{isAr ? 'الاستوديو الكامل' : 'Full Studio'}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        </aside>
      )}
    </>
  );
}

/**
 * Lightweight live atmospheric canvas overlay (rain/snow/ash/dust/mist)
 * rendered only when the user selects a live weather override in Edit Studio.
 */
export function LiveStudioWeatherOverlay({
  weather,
  active,
}: {
  weather: StudioWeatherKind;
  active: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || weather === 'clear') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const count = weather === 'rain' ? 110 : weather === 'snow' ? 85 : weather === 'mist' ? 28 : 65;
    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      s: weather === 'mist' ? 90 + Math.random() * 140 : 1.5 + Math.random() * (weather === 'snow' ? 3 : 2),
      vx: weather === 'rain' ? -2.2 : weather === 'dust' || weather === 'ash' ? 1.4 : (Math.random() - 0.5) * 0.8,
      vy:
        weather === 'rain'
          ? 14 + Math.random() * 8
          : weather === 'snow'
            ? 1.5 + Math.random() * 1.8
            : weather === 'mist'
              ? 0.15
              : 1.2 + Math.random() * 1.6,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y > canvas.height + 20) {
          p.y = -15;
          p.x = Math.random() * canvas.width;
        }
        if (p.x > canvas.width + 40) p.x = -30;
        if (p.x < -40) p.x = canvas.width + 30;

        if (weather === 'rain') {
          ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + 16);
          ctx.stroke();
        } else if (weather === 'snow') {
          ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
          ctx.fill();
        } else if (weather === 'mist') {
          const g = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.s);
          g.addColorStop(0, 'rgba(226, 232, 240, 0.08)');
          g.addColorStop(1, 'rgba(226, 232, 240, 0)');
          ctx.fillStyle = g;
          ctx.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2);
        } else if (weather === 'ash') {
          ctx.fillStyle = 'rgba(251, 146, 60, 0.45)';
          ctx.fillRect(p.x, p.y, p.s, p.s);
        } else {
          ctx.fillStyle = 'rgba(217, 179, 122, 0.32)';
          ctx.fillRect(p.x, p.y, p.s * 1.4, p.s * 0.9);
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active, weather]);

  if (!active || weather === 'clear') return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-30 pointer-events-none"
      aria-hidden="true"
    />
  );
}
