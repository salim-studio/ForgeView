import { useState } from 'react';
import { ChevronDown, ChevronUp, Coins, Dices, Shield, Sparkles, Swords, Zap } from 'lucide-react';
import { ARMIES_CATALOG, FAMOUS_MATCHUPS } from '../data/armiesCatalog';
import { ArmyDefinition, ArmyEra, ArmyUpgrades } from '../types/strategy';

interface ArmyMatchupPanelProps {
  playerArmy: ArmyDefinition;
  enemyArmy: ArmyDefinition;
  upgrades: ArmyUpgrades;
  warCoins: number;
  isAr: boolean;
  onSelectPlayerArmy: (id: string) => void;
  onSelectEnemyArmy: (id: string) => void;
  onApplyMatchup: (playerId: string, enemyId: string) => void;
  onUpgrade: (track: keyof ArmyUpgrades) => void;
}

const ERA_LABELS: Record<'all' | ArmyEra, { en: string; ar: string }> = {
  all: { en: 'All (50)', ar: 'الكل (50)' },
  scifi: { en: 'Sci-Fi', ar: 'خيال علمي' },
  hero: { en: 'Heroes', ar: 'أبطال' },
  ancient: { en: 'Ancient', ar: 'تاريخي' },
  fantasy: { en: 'Fantasy', ar: 'فانتازيا' },
};

export function upgradeCost(currentLevel: number): number {
  return 60 + (currentLevel - 1) * 55;
}

export function ArmyMatchupPanel({
  playerArmy,
  enemyArmy,
  upgrades,
  warCoins,
  isAr,
  onSelectPlayerArmy,
  onSelectEnemyArmy,
  onApplyMatchup,
  onUpgrade,
}: ArmyMatchupPanelProps) {
  const [open, setOpen] = useState(false);
  const [eraFilter, setEraFilter] = useState<'all' | ArmyEra>('all');
  const [editingSide, setEditingSide] = useState<'player' | 'enemy'>('player');

  const filteredArmies =
    eraFilter === 'all' ? ARMIES_CATALOG : ARMIES_CATALOG.filter((a) => a.era === eraFilter);

  const handleRandomClash = () => {
    const p = ARMIES_CATALOG[Math.floor(Math.random() * ARMIES_CATALOG.length)];
    let e = ARMIES_CATALOG[Math.floor(Math.random() * ARMIES_CATALOG.length)];
    if (e.id === p.id) e = ARMIES_CATALOG[(ARMIES_CATALOG.indexOf(p) + 7) % ARMIES_CATALOG.length];
    onApplyMatchup(p.id, e.id);
  };

  const tracks: { key: keyof ArmyUpgrades; en: string; ar: string; color: string; Icon: typeof Swords }[] = [
    { key: 'weapons', en: 'Weapons', ar: 'الأسلحة', color: '#F59E0B', Icon: Swords },
    { key: 'army', en: 'Armies', ar: 'الجيوش', color: '#3B82F6', Icon: Shield },
    { key: 'monsters', en: 'Monsters', ar: 'الوحوش', color: '#DC2626', Icon: Zap },
    { key: 'traps', en: 'Traps & Forts', ar: 'الفخاخ والحصون', color: '#10B981', Icon: Sparkles },
  ];

  return (
    <div className="rounded-xl bg-[#0F172A] text-[#F8FAFC] border border-[#1E293B] overflow-hidden">
      {/* Compact Always-Visible Matchup & Coins Header */}
      <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
          <span
            className="inline-flex items-center gap-1.5 font-semibold"
            style={{ color: playerArmy.primaryColor }}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: playerArmy.primaryColor }} />
            <span>{isAr ? playerArmy.nameAr : playerArmy.name}</span>
          </span>
          <span className="text-[#94A3B8] font-bold">VS</span>
          <span
            className="inline-flex items-center gap-1.5 font-semibold"
            style={{ color: enemyArmy.primaryColor }}
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: enemyArmy.primaryColor }} />
            <span>{isAr ? enemyArmy.nameAr : enemyArmy.name}</span>
          </span>
          <span className="text-[#475569] hidden sm:inline">·</span>
          <span className="inline-flex items-center gap-1 font-code tabular-nums text-[#FACC15]">
            <Coins className="w-3.5 h-3.5" />
            <span>{warCoins}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleRandomClash}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#1E293B] hover:bg-[#334155] text-xs font-medium text-[#E2E8F0] cursor-pointer"
          >
            <Dices className="w-3.5 h-3.5" />
            <span>{isAr ? 'مواجهة عشوائية' : 'Random'}</span>
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-[#FACC15] hover:bg-[#EAB308] text-xs font-semibold text-[#0F172A] cursor-pointer"
          >
            <span>{open ? (isAr ? 'إخفاء الجيوش والترقيات' : 'Close Armory') : (isAr ? 'اختيار الجيوش (50) والترقيات' : '50 Armies & Upgrades')}</span>
            {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Expandable 50-Army Matchup Picker + Weapon / Army / Monster / Trap Upgrades */}
      {open && (
        <div className="border-t border-[#1E293B] p-4 space-y-4">
          {/* Iconic Quick Presets */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold text-[#94A3B8]">
              {isAr ? 'مواجهات أسطورية سريعة' : 'Iconic Matchup Presets'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {FAMOUS_MATCHUPS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onApplyMatchup(m.playerId, m.enemyId)}
                  className="px-2.5 py-1 rounded-md bg-[#1E293B] hover:bg-[#334155] border border-[#334155] text-xs font-medium text-[#F8FAFC] cursor-pointer"
                >
                  {isAr ? m.labelAr : m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Upgrade Tracks */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {tracks.map(({ key, en, ar, color, Icon }) => {
              const lv = upgrades[key];
              const cost = upgradeCost(lv);
              const maxed = lv >= 10;
              return (
                <div key={key} className="rounded-lg bg-[#1E293B] border border-[#334155] p-2.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                      <Icon className="w-3.5 h-3.5" style={{ color }} />
                      <span>{isAr ? ar : en}</span>
                    </span>
                    <span className="font-code tabular-nums text-[#FACC15]">Lv.{lv}/10</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#0F172A] overflow-hidden">
                    <div className="h-full" style={{ width: `${lv * 10}%`, backgroundColor: color }} />
                  </div>
                  <button
                    type="button"
                    disabled={maxed || warCoins < cost}
                    onClick={() => onUpgrade(key)}
                    className="w-full py-1 rounded-md bg-[#0F172A] hover:bg-[#334155] disabled:opacity-45 text-[11px] font-semibold text-[#FACC15] cursor-pointer"
                  >
                    {maxed ? (isAr ? 'الحد الأقصى' : 'MAXED') : isAr ? `ترقية (${cost})` : `Upgrade (${cost})`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Side Toggle + Era Filters */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-[#1E293B] p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setEditingSide('player')}
                className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                  editingSide === 'player' ? 'bg-[#2563EB] text-white' : 'text-[#94A3B8]'
                }`}
              >
                {isAr ? `جيشك: ${playerArmy.nameAr}` : `You: ${playerArmy.name}`}
              </button>
              <button
                type="button"
                onClick={() => setEditingSide('enemy')}
                className={`px-3 py-1 rounded text-xs font-semibold cursor-pointer ${
                  editingSide === 'enemy' ? 'bg-[#DC2626] text-white' : 'text-[#94A3B8]'
                }`}
              >
                {isAr ? `الخصم: ${enemyArmy.nameAr}` : `Rival: ${enemyArmy.name}`}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {(['all', 'scifi', 'hero', 'ancient', 'fantasy'] as const).map((era) => (
                <button
                  key={era}
                  type="button"
                  onClick={() => setEraFilter(era)}
                  className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer ${
                    eraFilter === era ? 'bg-[#FACC15] text-[#0F172A] font-semibold' : 'bg-[#1E293B] text-[#CBD5E1] hover:bg-[#334155]'
                  }`}
                >
                  {isAr ? ERA_LABELS[era].ar : ERA_LABELS[era].en}
                </button>
              ))}
            </div>
          </div>

          {/* 50-Army Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-1.5 max-h-56 overflow-y-auto pe-1">
            {filteredArmies.map((army) => {
              const selected = editingSide === 'player' ? playerArmy.id === army.id : enemyArmy.id === army.id;
              return (
                <button
                  key={army.id}
                  type="button"
                  onClick={() =>
                    editingSide === 'player' ? onSelectPlayerArmy(army.id) : onSelectEnemyArmy(army.id)
                  }
                  className={`text-start rounded-lg px-2.5 py-2 border transition-colors cursor-pointer ${
                    selected
                      ? editingSide === 'player'
                        ? 'bg-[#1E3A8A] border-[#60A5FA] text-white'
                        : 'bg-[#7F1D1D] border-[#F87171] text-white'
                      : 'bg-[#1E293B]/70 border-[#334155] text-[#E2E8F0] hover:bg-[#334155]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                      style={{ backgroundColor: army.primaryColor }}
                    />
                    <span className="text-[11px] font-semibold truncate">
                      {isAr ? army.nameAr : army.name}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#94A3B8] truncate mt-0.5">
                    {isAr ? army.monsters[0].nameAr : army.monsters[0].name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
