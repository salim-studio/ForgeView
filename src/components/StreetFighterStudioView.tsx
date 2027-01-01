import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Gauge,
  Layers,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  Sparkles,
  Swords,
  Trash2,
  Trophy,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  awardMatchXp,
  BASE_CROSSOVER_ROSTER,
  fuseFighters,
  getRankForLevel,
  loadArcadeProgress,
  loadCustomFighters,
  loadPlayerRanks,
  PLAYER_RANK_TIERS,
  saveArcadeProgress,
  saveCustomFighters,
  savePlayerRanks,
  SF_MK_BANNER_IMAGE,
  SF_MK_STAGES,
  SF_ROSTER_BANNER_STRIPS,
  xpNeededForLevel,
} from '../data/streetFighterRoster';
import {
  adaptFighterWithTopicTheme,
  SfTopicMatchBundle,
} from '../data/sfTopicAdapter';
import {
  loadSfArtStyle,
  saveSfArtStyle,
  SF_ART_STYLES,
  SfArtStyleId,
} from '../data/sfArtStyles';
import {
  loadSfDifficulty,
  loadSfGameSpeed,
  saveSfDifficulty,
  saveSfGameSpeed,
  SF_DIFFICULTY_OPTIONS,
  SF_SPEED_OPTIONS,
  SfDifficultyId,
} from '../data/sfMatchSettings';
import {
  ArcadeProgressRecord,
  ArenaStageSpec,
  FighterBodyStyle,
  FighterDefinition,
  FighterHeadgear,
  FightMode,
  PlayerRankProfile,
  ProjectileStyle,
  SpecialRushStyle,
} from '../types/streetFighter';
import { Language } from '../types/forge';
import { CapCutCharacterStudio } from './CapCutCharacterStudio';
import { FighterAvatar } from './FighterAvatar';
import { SfTopicCharacterStudio } from './SfTopicCharacterStudio';
import { StreetFighterCanvasEngine } from './StreetFighterCanvasEngine';

type StudioTab = 'arena' | 'fusion' | 'integrate' | 'ranks';
type IntegrateSubTab = 'topic_search' | 'capcut';
type RosterFilter = 'all' | 'sf' | 'mk' | 'fusion';

const BODY_STYLES: { id: FighterBodyStyle; label: string; labelAr: string }[] = [
  { id: 'martial_gi', label: 'Martial Arts Gi', labelAr: 'بدلة كاراتيه قتالية' },
  { id: 'ninja', label: 'Ninja Armor', labelAr: 'درع نينجا' },
  { id: 'qipao', label: 'Agile Qipao', labelAr: 'زي رشيق' },
  { id: 'warlord', label: 'Armored Warlord', labelAr: 'درع قائد حربي' },
  { id: 'monk', label: 'Shaolin Monk', labelAr: 'راهب قتالي' },
  { id: 'military', label: 'Tactical Fighter', labelAr: 'مقاتل تكتيكي' },
  { id: 'cyber', label: 'Cybernetic Titan', labelAr: 'عملاق سيبراني' },
  { id: 'beast', label: 'Heavy Brawler', labelAr: 'مصارع ضخم' },
  { id: 'sorcerer', label: 'Mystic Sorcerer', labelAr: 'ساحر الظلام' },
];

const HEADGEAR_STYLES: { id: FighterHeadgear; label: string; labelAr: string }[] = [
  { id: 'headband', label: 'Warrior Headband', labelAr: 'عصابة رأس قتالية' },
  { id: 'ninja_mask', label: 'Ninja Mask & Hood', labelAr: 'قناع نينجا' },
  { id: 'conical_hat', label: 'Conical Hat', labelAr: 'قبعة مخروطية' },
  { id: 'war_helm', label: 'Horned War Helm', labelAr: 'خوذة الإمبراطور' },
  { id: 'ox_buns', label: 'Twin Hair Buns', labelAr: 'تسريحة مزدوجة' },
  { id: 'flattop', label: 'Soldier Flattop', labelAr: 'قصة عسكرية' },
  { id: 'shades', label: 'Action Sunglasses', labelAr: 'نظارات شمسية' },
  { id: 'shadaloo_cap', label: 'Commander Cap', labelAr: 'قبعة القائد' },
  { id: 'demon_mane', label: 'Spiky Demon Mane', labelAr: 'شعر شائك' },
  { id: 'beret', label: 'Tactical Beret', labelAr: 'قبعة عسكرية' },
  { id: 'veil', label: 'Assassin Veil', labelAr: 'وشاح قاتل' },
  { id: 'eyepatch', label: 'Battle Eyepatch', labelAr: 'عصابة عين' },
  { id: 'cyber_eye', label: 'Cybernetic Laser Eye', labelAr: 'عين سيبرانية حمراء' },
  { id: 'visor', label: 'Tactical Visor', labelAr: 'منظار قتالي' },
  { id: 'blindfold', label: 'Warrior Blindfold', labelAr: 'عصابة السياف' },
  { id: 'none', label: 'No Headgear', labelAr: 'بدون غطاء رأس' },
];

const PROJECTILES: { id: ProjectileStyle; label: string; labelAr: string }[] = [
  { id: 'hadouken', label: 'Hadouken Energy Wave', labelAr: 'موجة هادوكين' },
  { id: 'flame_hadouken', label: 'Flame Dragon Fireball', labelAr: 'كرة نار التنين' },
  { id: 'kunai_spear', label: 'Kunai Spear (Pull)', labelAr: 'رمح الكوناي (سحب)' },
  { id: 'ice_ball', label: 'Cryo Ice Ball (Freeze)', labelAr: 'كرة الجليد (تجميد)' },
  { id: 'lightning_bolt', label: 'Thunder Lightning Bolt', labelAr: 'صاعقة البرق' },
  { id: 'sonic_boom', label: 'Sonic Boom Crescent', labelAr: 'هلال سونيك بوم' },
  { id: 'steel_fan', label: 'Steel Razor Fan', labelAr: 'مروحة فولاذية' },
  { id: 'psycho_orb', label: 'Psycho Dark Orb', labelAr: 'كرة السايكو المظلمة' },
  { id: 'skull_fire', label: 'Flaming Soul Skull', labelAr: 'جمجمة الأرواح المشتعلة' },
  { id: 'green_orb', label: 'Outworld Green Spear', labelAr: 'رمح أوتوورلد الأخضر' },
];

const SPECIAL_RUSHES: { id: SpecialRushStyle; label: string; labelAr: string }[] = [
  { id: 'shoryuken', label: 'Rising Dragon Uppercut', labelAr: 'شوريوكين الصاعدة' },
  { id: 'hellfire_teleport', label: 'Hellfire Behind Teleport', labelAr: 'انتقال ناري خلف الخصم' },
  { id: 'ice_slide', label: 'Cryo Dash Slide', labelAr: 'انزلاق جليدي سريع' },
  { id: 'electric_fly', label: 'Electric Flying Torpedo', labelAr: 'انقضاض الرعد الطائر' },
  { id: 'bicycle_kick', label: 'Shaolin Bicycle Kick', labelAr: 'ركلة الدراجة المتتالية' },
  { id: 'lightning_legs', label: 'Lightning Rapid Kicks', labelAr: 'ركلات البرق المتتابعة' },
  { id: 'psycho_crusher', label: 'Psycho Torpedo Crush', labelAr: 'اندفاع السايكو الساحق' },
  { id: 'hammer_smash', label: 'Wrath Hammer Smash', labelAr: 'تحطيم المطرقة الحربية' },
  { id: 'raging_demon', label: 'Raging Demon Surge', labelAr: 'انقضاض شيطان الغضب' },
];

export function StreetFighterStudioView({ language }: { language: Language }) {
  const isAr = language === 'ar';
  const [studioTab, setStudioTab] = useState<StudioTab>('arena');
  const [fightMode, setFightMode] = useState<FightMode>('arcade');
  const [rosterFilter, setRosterFilter] = useState<RosterFilter>('all');
  const [rosterSearch, setRosterSearch] = useState<string>('');
  const [assignSlot, setAssignSlot] = useState<1 | 2>(1);

  const [customFighters, setCustomFighters] = useState<FighterDefinition[]>(loadCustomFighters);
  const [playerRanks, setPlayerRanks] = useState<[PlayerRankProfile, PlayerRankProfile]>(loadPlayerRanks);
  const [arcadeProgress, setArcadeProgress] = useState<ArcadeProgressRecord>(loadArcadeProgress);

  const allFighters = useMemo(
    () => [...customFighters, ...BASE_CROSSOVER_ROSTER],
    [customFighters]
  );

  const [p1Id, setP1Id] = useState<string>('ryu');
  const [p2Id, setP2Id] = useState<string>('scorpion');
  const [selectedStageIdx, setSelectedStageIdx] = useState<number>(0);
  const [playingStageIdx, setPlayingStageIdx] = useState<number | null>(null);
  const [integrateSubTab, setIntegrateSubTab] = useState<IntegrateSubTab>('topic_search');
  const [activeTopicStage, setActiveTopicStage] = useState<ArenaStageSpec | null>(null);
  const [activeTopicBundle, setActiveTopicBundle] = useState<SfTopicMatchBundle | null>(null);
  const [artStyle, setArtStyle] = useState<SfArtStyleId>(loadSfArtStyle);
  const [gameSpeed, setGameSpeed] = useState<number>(loadSfGameSpeed);
  const [difficulty, setDifficulty] = useState<SfDifficultyId>(loadSfDifficulty);
  const [notice, setNotice] = useState<string>('');
  const [bannerImgOk, setBannerImgOk] = useState<boolean>(true);

  // Fusion Lab state
  const [fuseAId, setFuseAId] = useState<string>('ryu');
  const [fuseBId, setFuseBId] = useState<string>('scorpion');
  const [fuseHeadPref, setFuseHeadPref] = useState<'a' | 'b'>('b');
  const [fuseBodyPref, setFuseBodyPref] = useState<'a' | 'b'>('a');
  const [fuseName, setFuseName] = useState<string>('');
  const [fuseSearch, setFuseSearch] = useState<string>('');

  useEffect(() => saveCustomFighters(customFighters), [customFighters]);
  useEffect(() => savePlayerRanks(playerRanks), [playerRanks]);
  useEffect(() => saveArcadeProgress(arcadeProgress), [arcadeProgress]);
  useEffect(() => saveSfArtStyle(artStyle), [artStyle]);
  useEffect(() => saveSfGameSpeed(gameSpeed), [gameSpeed]);
  useEffect(() => saveSfDifficulty(difficulty), [difficulty]);

  const p1Fighter = allFighters.find((f) => f.id === p1Id) ?? allFighters[0];
  const p2Fighter = allFighters.find((f) => f.id === p2Id) ?? allFighters[16] ?? allFighters[1];
  const activeStage = activeTopicStage ?? SF_MK_STAGES[selectedStageIdx] ?? SF_MK_STAGES[0];

  const sfCount = useMemo(() => allFighters.filter((f) => f.franchise === 'sf').length, [allFighters]);
  const mkCount = useMemo(() => allFighters.filter((f) => f.franchise === 'mk').length, [allFighters]);

  const matchesSearchQuery = (fighter: FighterDefinition, query: string) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const franchiseKeyword =
      fighter.franchise === 'sf'
        ? 'sf street fighter ستريت فايتر'
        : fighter.franchise === 'mk'
          ? 'mk mortal kombat مورتال كومبات'
          : fighter.franchise === 'fusion'
            ? 'fusion sf mk دمج مدمج'
            : 'custom capcut مخصص كاب كات';
    const haystack = [
      fighter.name,
      fighter.nameAr,
      fighter.title,
      fighter.titleAr,
      fighter.origin,
      fighter.originAr,
      fighter.projectileName,
      fighter.projectileNameAr,
      fighter.specialRushName,
      fighter.specialRushNameAr,
      franchiseKeyword,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  };

  const filteredRoster = useMemo(() => {
    return allFighters.filter((f) => {
      const passesCategory =
        rosterFilter === 'all'
          ? true
          : rosterFilter === 'fusion'
            ? f.franchise === 'fusion' || f.franchise === 'custom'
            : f.franchise === rosterFilter;
      if (!passesCategory) return false;
      return matchesSearchQuery(f, rosterSearch);
    });
  }, [allFighters, rosterFilter, rosterSearch]);

  const fusionCandidates = useMemo(() => {
    if (!fuseSearch.trim()) return allFighters;
    return allFighters.filter((f) => matchesSearchQuery(f, fuseSearch));
  }, [allFighters, fuseSearch]);

  const fuseA = allFighters.find((f) => f.id === fuseAId) ?? allFighters[0];
  const fuseB = allFighters.find((f) => f.id === fuseBId) ?? allFighters[16] ?? allFighters[1];
  const fusionPreview = useMemo(
    () =>
      fuseFighters(fuseA, fuseB, {
        customName: fuseName.trim() || undefined,
        headPreference: fuseHeadPref,
        bodyPreference: fuseBodyPref,
      }),
    [fuseA, fuseB, fuseName, fuseHeadPref, fuseBodyPref]
  );

  const handleCreateFusion = (fightNow: boolean) => {
    const created = fuseFighters(fuseA, fuseB, {
      customName: fuseName.trim() || undefined,
      headPreference: fuseHeadPref,
      bodyPreference: fuseBodyPref,
    });
    setCustomFighters((prev) => [created, ...prev]);
    setP1Id(created.id);
    setFuseName('');
    setNotice(
      isAr
        ? `تم دمج ${fuseA.nameAr} + ${fuseB.nameAr} في مقاتل جديد: ${created.nameAr}!`
        : `Fused ${fuseA.name} + ${fuseB.name} into ${created.name}!`
    );
    if (fightNow) {
      setStudioTab('arena');
      setPlayingStageIdx(selectedStageIdx);
    }
  };

  const handleActivateTopicBundle = (bundle: SfTopicMatchBundle, fightNow: boolean) => {
    setCustomFighters((prev) => {
      const filtered = prev.filter(
        (f) => f.id !== bundle.playerFighter.id && f.id !== bundle.enemyFighter.id
      );
      return [bundle.playerFighter, bundle.enemyFighter, ...filtered];
    });
    setP1Id(bundle.playerFighter.id);
    setP2Id(bundle.enemyFighter.id);
    setActiveTopicStage(bundle.stage);
    setActiveTopicBundle(bundle);
    setFightMode('fusion_clash');
    setNotice(
      isAr
        ? `تمت إضافة "${bundle.playerFighter.nameAr}" وتحديث المشهد إلى (${bundle.worldLabelAr}) · السلاح: (${bundle.weaponLabelAr}) · العدو: (${bundle.enemyLabelAr})`
        : `Added "${bundle.playerFighter.name}" · Scene: ${bundle.worldLabel} · Weapon: ${bundle.weaponLabel} · Enemy: ${bundle.enemyLabel}`
    );
    if (fightNow) {
      setStudioTab('arena');
      setPlayingStageIdx(selectedStageIdx);
    }
  };

  const handleSaveCapCutFighter = (
    created: FighterDefinition,
    fightNow: boolean,
    topicText?: string
  ) => {
    const cleanTopic = (topicText || '').trim();
    if (cleanTopic) {
      const adapted = adaptFighterWithTopicTheme(created, cleanTopic);
      handleActivateTopicBundle(adapted, fightNow);
      return;
    }
    setCustomFighters((prev) => [created, ...prev]);
    setP1Id(created.id);
    setNotice(
      isAr
        ? `تمت إضافة الشخصية "${created.nameAr}" بحركة الجسم الكاملة إلى الحلبة!`
        : `Added "${created.name}" with live body articulation to the playable roster!`
    );
    if (fightNow) {
      setStudioTab('arena');
      setPlayingStageIdx(selectedStageIdx);
    }
  };

  const handleMatchFinished = (res: {
    winner: 1 | 2;
    roundsP1: number;
    roundsP2: number;
    p1MaxCombo: number;
    p2MaxCombo: number;
    stageLevel: number;
    score: number;
    timeSec: number;
  }) => {
    setPlayerRanks(([r1, r2]) => {
      const next1 = awardMatchXp(
        { ...r1, favoriteFighterId: p1Id },
        {
          won: res.winner === 1,
          roundsWon: res.roundsP1,
          maxCombo: res.p1MaxCombo,
          koFinish: true,
        }
      );
      const next2 =
        fightMode === 'pvp'
          ? awardMatchXp(
              { ...r2, favoriteFighterId: p2Id },
              {
                won: res.winner === 2,
                roundsWon: res.roundsP2,
                maxCombo: res.p2MaxCombo,
                koFinish: true,
              }
            )
          : r2;
      return [next1, next2];
    });

    if (res.winner === 1 && fightMode !== 'pvp') {
      setArcadeProgress((prev) => {
        const old = prev.clearedStages[res.stageLevel];
        return {
          highestLevelCleared: Math.max(prev.highestLevelCleared, res.stageLevel),
          totalWins: prev.totalWins + 1,
          clearedStages: {
            ...prev.clearedStages,
            [res.stageLevel]: {
              bestScore: old ? Math.max(old.bestScore, res.score) : res.score,
              bestTimeSec: old ? Math.min(old.bestTimeSec, res.timeSec) : res.timeSec,
              fighterId: p1Id,
            },
          },
        };
      });
    }
  };

  const resolveDistinctOpponent = (player1Id: string, candidateId: string): FighterDefinition => {
    const candidate = allFighters.find((f) => f.id === candidateId);
    if (candidate && candidate.id !== player1Id) return candidate;
    return (
      allFighters.find((f) => f.id === 'scorpion' && f.id !== player1Id) ??
      allFighters.find((f) => f.id === 'sub_zero' && f.id !== player1Id) ??
      allFighters.find((f) => f.id !== player1Id) ??
      allFighters[0]
    );
  };

  const startStageFight = (stageIdx: number, modeOverride?: FightMode) => {
    const targetMode = modeOverride ?? fightMode;
    const st = SF_MK_STAGES[stageIdx] ?? SF_MK_STAGES[0];
    setSelectedStageIdx(stageIdx);
    if (targetMode === 'arcade') {
      setActiveTopicStage(null);
      setActiveTopicBundle(null);
      setP2Id(resolveDistinctOpponent(p1Id, st.recommendedOpponentId).id);
    } else if (p2Id === p1Id) {
      setP2Id(resolveDistinctOpponent(p1Id, p2Id).id);
    }
    setPlayingStageIdx(stageIdx);
  };

  if (playingStageIdx !== null) {
    const runningStage = activeTopicStage ?? SF_MK_STAGES[playingStageIdx] ?? SF_MK_STAGES[0];
    const runningP2 = activeTopicStage
      ? resolveDistinctOpponent(p1Id, activeTopicStage.recommendedOpponentId)
      : fightMode === 'arcade'
        ? resolveDistinctOpponent(p1Id, runningStage.recommendedOpponentId)
        : p2Fighter;

    return (
      <div className="bg-[#0B0D14] text-[#E8ECF4] min-h-[calc(100vh-3.5rem)] py-5">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <StreetFighterCanvasEngine
            language={language}
            mode={fightMode}
            stage={runningStage}
            p1Fighter={p1Fighter}
            p2Fighter={runningP2}
            p1Rank={playerRanks[0]}
            p2Rank={playerRanks[1]}
            hasNextStage={!activeTopicStage && playingStageIdx + 1 < SF_MK_STAGES.length}
            onNextStage={() => startStageFight(playingStageIdx + 1, fightMode)}
            onMatchFinished={handleMatchFinished}
            onExit={() => setPlayingStageIdx(null)}
            artStyle={artStyle}
            onArtStyleChange={setArtStyle}
            gameSpeed={gameSpeed}
            onGameSpeedChange={setGameSpeed}
            difficulty={difficulty}
            onDifficultyChange={setDifficulty}
          />
        </div>
      </div>
    );
  }

  const p1Tier = getRankForLevel(playerRanks[0].level);
  const p2Tier = getRankForLevel(playerRanks[1].level);

  return (
    <div className="bg-[#0B0D14] text-[#E8ECF4] min-h-[calc(100vh-3.5rem)]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        {/* Studio Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#1E2536]">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs tracking-wide text-[#94A3B8]">
              {isAr
                ? `بطولة الدمج القتالي · ${allFighters.length} مقاتلاً (ستريت فايتر × مورتال كومبات) · 12 ساحة قتال`
                : `Crossover Fighting Championship · ${allFighters.length} Fighters (Street Fighter × Mortal Kombat) · 12 Arenas`}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              {isAr ? 'ستريت فايتر × مورتال كومبات' : 'Street Fighter × Mortal Kombat'}
            </h1>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              {isAr
                ? 'قاتل بجميع شخصيات ستريت فايتر ومورتال كومبات، ارفع مستواك في مواجهات اللاعبين (1P و 2P)، وادمج أي شخصيتين أو أضف مقاتلين جدد.'
                : 'Battle with the complete Street Fighter & Mortal Kombat rosters, level up player ranks in 1P Ladder & 2P PvP, and fuse or integrate new fighters.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#131724] rounded-lg border border-[#1E2536]">
              <button
                type="button"
                onClick={() => setStudioTab('arena')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  studioTab === 'arena' ? 'bg-[#F8FAFC] text-[#0B0D14]' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Swords className="w-3.5 h-3.5" />
                <span>{isAr ? 'الحلبة والمستويات' : 'Arena & Stages'}</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('fusion')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  studioTab === 'fusion' ? 'bg-[#F8FAFC] text-[#0B0D14]' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5 text-[#C084FC]" />
                <span>{isAr ? 'دمج الشخصيات' : 'Fusion Lab'}</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('integrate')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  studioTab === 'integrate' ? 'bg-[#F8FAFC] text-[#0B0D14]' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Plus className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{isAr ? 'بحث وإضافة شخصية' : 'Search & Add Fighter'}</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioTab('ranks')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
                  studioTab === 'ranks' ? 'bg-[#F8FAFC] text-[#0B0D14]' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Trophy className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>{isAr ? 'مستويات اللاعبين' : 'Player Levels'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => startStageFight(selectedStageIdx)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isAr ? 'ابدأ القتال' : 'Fight Now'}</span>
            </button>
          </div>
        </div>

        {notice && (
          <div className="text-xs text-[#FDE047] pb-2 border-b border-[#1E2536]">{notice}</div>
        )}

        {activeTopicBundle && studioTab === 'arena' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#131724] border border-[#38BDF8]/40 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#E2E8F0]">
              <span className="font-bold text-[#38BDF8]">
                {isAr ? 'المشهد التفاعلي النشط:' : 'Active Topic Arena:'}
              </span>
              <span>{isAr ? activeTopicBundle.worldLabelAr : activeTopicBundle.worldLabel}</span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="text-[#FACC15]">
                {isAr ? `السلاح: ${activeTopicBundle.weaponLabelAr}` : `Weapon: ${activeTopicBundle.weaponLabel}`}
              </span>
              <span aria-hidden="true" className="text-[#475569]">·</span>
              <span className="text-[#FB923C]">
                {isAr ? `العدو: ${activeTopicBundle.enemyLabelAr}` : `Enemy: ${activeTopicBundle.enemyLabel}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveTopicStage(null);
                setActiveTopicBundle(null);
              }}
              className="inline-flex items-center gap-1 text-[#94A3B8] hover:text-white cursor-pointer whitespace-nowrap"
            >
              <X className="w-3.5 h-3.5" />
              <span>{isAr ? 'العودة للحلبات العادية' : 'Reset Stage'}</span>
            </button>
          </div>
        )}

        {/* TAB 1: ARENA, VS MATCHUP, FULL ROSTER & 12 STAGE LEVELS */}
        {studioTab === 'arena' && (
          <div className="space-y-8">
            {/* Flagship High-Res Crossover Arena Banner */}
            {bannerImgOk && (
              <div className="relative rounded-2xl overflow-hidden border border-[#1E2536] h-40 sm:h-48">
                <img
                  src={SF_MK_BANNER_IMAGE}
                  alt={isAr ? 'ساحة قتال ستريت فايتر ضد مورتال كومبات' : 'Street Fighter vs Mortal Kombat Crossover Arena'}
                  referrerPolicy="no-referrer"
                  onError={() => setBannerImgOk(false)}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B0D14]/90 via-[#0B0D14]/55 to-transparent flex items-center justify-between px-6">
                  <div className="max-w-lg space-y-1.5">
                    <div className="text-xs font-bold text-[#FACC15]">
                      {isAr
                        ? `${sfCount} من أبطال ستريت فايتر × ${mkCount} من أساطير مورتال كومبات`
                        : `${sfCount} Street Fighter Legends × ${mkCount} Mortal Kombat Icons`}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                      {isAr ? 'اشتباك العوالم القتالية' : 'Ultimate Crossover Showdown'}
                    </h2>
                    <p className="text-xs text-[#CBD5E1] hidden sm:block">
                      {isAr
                        ? 'رسوميات حلبات محسّنة، قوى خاصة حقيقية لكل شخصية، وسلم بطولات من 12 مرحلة.'
                        : 'Upgraded 2D cel-shaded sprites, authentic character move sets, and a 12-stage arcade ladder.'}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Mode Switch & VS Card */}
            <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 p-1 bg-[#090D16] rounded-lg border border-[#1E2536]">
                  <button
                    type="button"
                    onClick={() => setFightMode('arcade')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      fightMode === 'arcade' ? 'bg-[#E11D48] text-white' : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{isAr ? '1P سلم المستويات (12 مستوى)' : '1P Arcade Ladder (12 Stages)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFightMode('pvp')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      fightMode === 'pvp' ? 'bg-[#0284C7] text-white' : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{isAr ? '2P لاعب ضد لاعب (مستويات PvP)' : '2P Player vs Player (Local PvP)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFightMode('fusion_clash')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      fightMode === 'fusion_clash' ? 'bg-[#7C3AED] text-white' : 'text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAr ? 'مواجهة حرة (اختر الخصم)' : 'Free Matchup (Pick Both)'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                  <span>{isAr ? 'تعيين المقاتل المختار إلى:' : 'Assign roster click to:'}</span>
                  <button
                    type="button"
                    onClick={() => setAssignSlot(1)}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      assignSlot === 1 ? 'bg-[#38BDF8] text-[#090D16]' : 'bg-[#090D16] border border-[#252E44] text-[#94A3B8]'
                    }`}
                  >
                    {isAr ? 'اللاعب 1 (P1)' : 'Player 1 (P1)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAssignSlot(2)}
                    className={`px-3 py-1 rounded-md font-semibold cursor-pointer ${
                      assignSlot === 2 ? 'bg-[#FB923C] text-[#090D16]' : 'bg-[#090D16] border border-[#252E44] text-[#94A3B8]'
                    }`}
                  >
                    {isAr ? 'اللاعب 2 / الخصم (P2)' : 'Player 2 / CPU (P2)'}
                  </button>
                </div>
              </div>

              {/* Matchup VS Split */}
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] items-center gap-4 pt-2 border-t border-[#1E2536]">
                {/* P1 Fighter Preview */}
                <div className="flex items-center gap-4 bg-[#090D16] border border-[#1E2536] rounded-xl p-4">
                  <FighterAvatar fighter={p1Fighter} size={88} facing="right" variant="fullbody" artStyle={artStyle} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-[11px] font-semibold text-[#38BDF8]">
                      P1 · Lv.{playerRanks[0].level} {isAr ? p1Tier.titleAr : p1Tier.title} · {playerRanks[0].xp}/{xpNeededForLevel(playerRanks[0].level)} XP
                    </div>
                    <h2 className="text-lg font-bold text-white truncate">
                      {isAr ? p1Fighter.nameAr : p1Fighter.name}
                    </h2>
                    <div className="text-xs text-[#94A3B8] truncate">
                      {isAr ? p1Fighter.projectileNameAr : p1Fighter.projectileName} ·{' '}
                      {isAr ? p1Fighter.specialRushNameAr : p1Fighter.specialRushName}
                    </div>
                    <div className="text-[11px] font-code text-[#CBD5E1] tabular-nums">
                      PWR {p1Fighter.stats.power} · SPD {p1Fighter.stats.speed} · DEF {p1Fighter.stats.defense}
                    </div>
                  </div>
                </div>

                {/* Center VS & Stage Launch */}
                <div className="flex flex-col items-center gap-2 px-3">
                  <div className="text-2xl font-extrabold text-[#FACC15] tracking-wider">VS</div>
                  <div className="text-[11px] text-[#94A3B8] text-center">
                    {isAr ? activeStage.nameAr : activeStage.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => startStageFight(selectedStageIdx)}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Flame className="w-4 h-4" />
                    <span>{isAr ? 'دخول الحلبة!' : 'START FIGHT!'}</span>
                  </button>
                </div>

                {/* P2 Fighter Preview */}
                {(() => {
                  const shownP2 =
                    fightMode === 'arcade'
                      ? resolveDistinctOpponent(p1Id, activeStage.recommendedOpponentId)
                      : p2Fighter;
                  return (
                    <div className="flex items-center gap-4 bg-[#090D16] border border-[#1E2536] rounded-xl p-4 flex-row-reverse text-end">
                      <FighterAvatar fighter={shownP2} size={88} facing="left" variant="fullbody" artStyle={artStyle} />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[11px] font-semibold text-[#FB923C]">
                          {fightMode === 'pvp'
                            ? `P2 · Lv.${playerRanks[1].level} ${isAr ? p2Tier.titleAr : p2Tier.title}`
                            : isAr
                              ? `خصم المستوى ${activeStage.levelNumber} (CPU)`
                              : `Stage ${activeStage.levelNumber} Challenger (CPU)`}
                        </div>
                        <h2 className="text-lg font-bold text-white truncate">
                          {isAr ? shownP2.nameAr : shownP2.name}
                        </h2>
                        <div className="text-xs text-[#94A3B8] truncate">
                          {isAr ? shownP2.projectileNameAr : shownP2.projectileName} ·{' '}
                          {isAr ? shownP2.specialRushNameAr : shownP2.specialRushName}
                        </div>
                        <div className="text-[11px] font-code text-[#CBD5E1] tabular-nums">
                          PWR {shownP2.stats.power} · SPD {shownP2.stats.speed} · DEF {shownP2.stats.defense}
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Game Speed & Difficulty Controls */}
              <div className="pt-4 border-t border-[#1E2536] grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                    <Gauge className="w-4 h-4 text-[#38BDF8]" />
                    <span>{isAr ? 'سرعة حركة اللعب' : 'Gameplay Speed'}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SF_SPEED_OPTIONS.map((opt) => {
                      const selected = Math.abs(gameSpeed - opt.value) < 0.01;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setGameSpeed(opt.value)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                            selected
                              ? 'bg-[#0284C7] border-[#38BDF8] text-white'
                              : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8] hover:text-white hover:border-[#334155]'
                          }`}
                        >
                          {isAr ? opt.labelAr : opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#F8FAFC]">
                    <Swords className="w-4 h-4 text-[#FACC15]" />
                    <span>{isAr ? 'مستوى الصعوبة (الذكاء الاصطناعي)' : 'AI Difficulty Level'}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {SF_DIFFICULTY_OPTIONS.map((spec) => {
                      const selected = difficulty === spec.id;
                      return (
                        <button
                          key={spec.id}
                          type="button"
                          onClick={() => setDifficulty(spec.id)}
                          style={
                            selected
                              ? { backgroundColor: spec.accent, borderColor: spec.accent, color: '#090D16' }
                              : undefined
                          }
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                            selected
                              ? ''
                              : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8] hover:text-white hover:border-[#334155]'
                          }`}
                        >
                          {isAr ? spec.labelAr : spec.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Graphic Art Style Selector */}
            <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-[#FACC15]" />
                  <div>
                    <h3 className="text-sm font-bold text-[#F8FAFC]">
                      {isAr ? 'ستايل الرسومات (11 ستايل مختلف)' : 'Graphic Art Style (11 Styles)'}
                    </h3>
                    <p className="text-[11px] text-[#94A3B8]">
                      {isAr
                        ? 'اختر مظهر اللعبة الآن أو بدّل بينه مباشرة أثناء القتال دون إعادة الجولة.'
                        : 'Pick a visual style here or switch it live mid-fight without resetting the round.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                {SF_ART_STYLES.map((style) => {
                  const selected = artStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setArtStyle(style.id)}
                      className={`group rounded-lg overflow-hidden border text-start transition-colors cursor-pointer ${
                        selected
                          ? 'border-[#FACC15] bg-[#182033] ring-1 ring-[#FACC15]/50'
                          : 'border-[#1E2536] bg-[#090D16] hover:border-[#334155]'
                      }`}
                    >
                      <div
                        className="h-9 w-full relative flex items-end justify-end p-1.5"
                        style={{ background: style.previewBg }}
                      >
                        {selected && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-white drop-shadow" />
                        )}
                      </div>
                      <div className="p-2.5 space-y-0.5">
                        <div className="text-xs font-bold text-[#F8FAFC] truncate">
                          {isAr ? style.nameAr : style.name}
                        </div>
                        <div className="text-[10px] text-[#94A3B8] line-clamp-2 leading-snug">
                          {isAr ? style.shortDescAr : style.shortDesc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Complete Fighter Select Roster */}
            <div className="space-y-4">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="text-lg font-bold text-white">
                    {isAr
                      ? `جميع شخصيات ستريت فايتر × مورتال كومبات (${filteredRoster.length})`
                      : `Full Street Fighter × Mortal Kombat Roster (${filteredRoster.length})`}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setIntegrateSubTab('topic_search');
                      setStudioTab('integrate');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E11D48]/20 hover:bg-[#E11D48]/35 border border-[#E11D48]/40 text-xs font-semibold text-[#FDA4AF] whitespace-nowrap cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>{isAr ? 'بحث وإضافة مثل كاب هيد' : 'Cuphead-Style Topic Search'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIntegrateSubTab('capcut');
                      setStudioTab('integrate');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0284C7]/20 hover:bg-[#0284C7]/35 border border-[#38BDF8]/40 text-xs font-semibold text-[#7DD3FC] whitespace-nowrap cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{isAr ? '+ قص صورة (CapCut)' : '+ Cutout (CapCut)'}</span>
                  </button>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative min-w-[230px] sm:w-64">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                    <input
                      type="text"
                      value={rosterSearch}
                      onChange={(e) => setRosterSearch(e.target.value)}
                      placeholder={
                        isAr ? 'ابحث باسم المقاتل، القوة، أو السلسلة...' : 'Search fighter, move, or origin...'
                      }
                      className="w-full ps-8 pe-8 py-1.5 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#38BDF8]"
                    />
                    {rosterSearch && (
                      <button
                        type="button"
                        onClick={() => setRosterSearch('')}
                        aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                        className="absolute top-1/2 -translate-y-1/2 end-2.5 text-[#94A3B8] hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1 p-1 bg-[#131724] rounded-lg border border-[#1E2536]">
                    {(
                      [
                        { id: 'all', en: `All (${allFighters.length})`, ar: `الكل (${allFighters.length})` },
                        { id: 'sf', en: `SF (${sfCount})`, ar: `ستريت (${sfCount})` },
                        { id: 'mk', en: `MK (${mkCount})`, ar: `مورتال (${mkCount})` },
                        { id: 'fusion', en: 'Custom', ar: 'مخصصة' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setRosterFilter(f.id)}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                          rosterFilter === f.id ? 'bg-[#F8FAFC] text-[#0B0D14]' : 'text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {isAr ? f.ar : f.en}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredRoster.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#252E44] bg-[#111521]/70 p-8 text-center space-y-3">
                  <div className="text-sm font-bold text-white">
                    {isAr
                      ? `لا توجد شخصيات مطابقة لـ "${rosterSearch}"`
                      : `No fighters matched "${rosterSearch}"`}
                  </div>
                  <div className="text-xs text-[#94A3B8]">
                    {isAr
                      ? 'يمكنك مسح البحث أو استيراد شخصية جديدة بصورتها في استوديو CapCut.'
                      : 'Clear your search filter or import any custom character image inside the CapCut studio.'}
                  </div>
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRosterSearch('');
                        setRosterFilter('all');
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-semibold text-white cursor-pointer"
                    >
                      {isAr ? 'إظهار جميع الشخصيات' : 'Show All Fighters'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudioTab('integrate')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white cursor-pointer"
                    >
                      <Scissors className="w-3.5 h-3.5" />
                      <span>{isAr ? 'أضف هذه الشخصية الآن' : 'Add New Character'}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-3">
                  {filteredRoster.map((fighter) => {
                    const isP1 = p1Id === fighter.id;
                    const isP2 = p2Id === fighter.id;
                    const franchiseLabel =
                      fighter.franchise === 'sf'
                        ? 'SF'
                        : fighter.franchise === 'mk'
                          ? 'MK'
                          : fighter.franchise === 'fusion'
                            ? 'SF×MK'
                            : isAr
                              ? 'مخصص'
                              : 'CUSTOM';

                    return (
                      <div
                        key={fighter.id}
                        onClick={() => {
                          if (assignSlot === 1) setP1Id(fighter.id);
                          else {
                            setP2Id(fighter.id);
                            if (fightMode === 'arcade') setFightMode('fusion_clash');
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            if (assignSlot === 1) setP1Id(fighter.id);
                            else setP2Id(fighter.id);
                          }
                        }}
                        className={`rounded-xl p-3 border flex flex-col justify-between gap-2 cursor-pointer transition-colors ${
                          isP1
                            ? 'bg-[#122036] border-[#38BDF8]'
                            : isP2
                              ? 'bg-[#2A1612] border-[#FB923C]'
                              : 'bg-[#111521] border-[#1E2536] hover:border-[#475569]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <FighterAvatar fighter={fighter} size={48} artStyle={artStyle} />
                          <div className="flex flex-col items-end gap-1">
                            <span className="text-[10px] font-bold text-[#94A3B8]">
                              {franchiseLabel}
                            </span>
                            {isP1 && <span className="text-[10px] font-bold text-[#38BDF8]">P1</span>}
                            {isP2 && <span className="text-[10px] font-bold text-[#FB923C]">P2</span>}
                            {fighter.custom && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCustomFighters((prev) => prev.filter((x) => x.id !== fighter.id));
                                  if (p1Id === fighter.id) setP1Id('ryu');
                                  if (p2Id === fighter.id) setP2Id('scorpion');
                                }}
                                className="text-[#94A3B8] hover:text-[#FDA4AF] cursor-pointer"
                                title={isAr ? 'حذف' : 'Delete'}
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs font-bold text-[#F8FAFC] truncate">
                            {isAr ? fighter.nameAr : fighter.name}
                          </div>
                          <div className="text-[10px] text-[#94A3B8] truncate">
                            {isAr ? fighter.projectileNameAr : fighter.projectileName}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Official Street Fighter Season Roster Strips Showcase */}
              <div className="pt-2 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#CBD5E1]">
                    {isAr ? 'لوحات أبطال ستريت فايتر الرسميين' : 'Street Fighter Official Roster Lineup'}
                  </h3>
                  <span className="text-[11px] text-[#94A3B8]">
                    {isAr ? `${sfCount} مقاتلاً متاحاً للعب` : `${sfCount} Playable Legends`}
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {SF_ROSTER_BANNER_STRIPS.map((strip) => (
                    <div
                      key={strip.src}
                      className="rounded-xl overflow-hidden border border-[#1E2536] bg-[#090D16]"
                    >
                      <img
                        src={strip.src}
                        alt={isAr ? strip.titleAr : strip.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-24 sm:h-28 object-cover"
                      />
                      <div className="px-3 py-1.5 text-[11px] font-medium text-[#CBD5E1] truncate">
                        {isAr ? strip.titleAr : strip.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 12 Progressive Stages / Levels */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white">
                  {isAr
                    ? `ساحات القتال ومستويات البطولة (${arcadeProgress.highestLevelCleared}/12 مكتمل)`
                    : `Tournament Stages & Player Levels (${arcadeProgress.highestLevelCleared}/12 Cleared)`}
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {SF_MK_STAGES.map((st, idx) => {
                  const opp = allFighters.find((f) => f.id === st.recommendedOpponentId) ?? allFighters[0];
                  const cleared = arcadeProgress.clearedStages[st.levelNumber];
                  const selected = selectedStageIdx === idx;
                  return (
                    <article
                      key={st.id}
                      onClick={() => setSelectedStageIdx(idx)}
                      className={`rounded-xl border overflow-hidden flex flex-col justify-between cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[#171C2E] border-[#FACC15]'
                          : 'bg-[#111521] border-[#1E2536] hover:border-[#475569]'
                      }`}
                    >
                      <div
                        className="h-20 px-4 py-3 flex items-center justify-between"
                        style={{
                          background: `linear-gradient(135deg, ${st.skyTop}, ${st.skyBottom})`,
                        }}
                      >
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-[#FEF08A]">
                            {isAr ? `المستوى ${st.levelNumber}` : `STAGE ${st.levelNumber}`} ·{' '}
                            {st.franchise === 'sf' ? 'Street Fighter' : st.franchise === 'mk' ? 'Mortal Kombat' : 'SF × MK'}
                          </div>
                          <h3 className="text-sm font-bold text-white truncate">
                            {isAr ? st.nameAr : st.name}
                          </h3>
                        </div>
                        <FighterAvatar fighter={opp} size={46} facing="left" artStyle={artStyle} />
                      </div>
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#E2E8F0] truncate">
                            {isAr ? `الخصم: ${opp.nameAr}` : `Boss: ${opp.name}`}
                          </div>
                          <div className="text-[11px] text-[#94A3B8] flex items-center gap-1.5">
                            {cleared ? (
                              <span className="inline-flex items-center gap-1 text-[#4ADE80]">
                                <CheckCircle2 className="w-3 h-3" />
                                {cleared.bestScore} PTS
                              </span>
                            ) : (
                              <span>{isAr ? st.locationAr : st.location}</span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            startStageFight(idx);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#F8FAFC] hover:bg-[#E2E8F0] text-[#0B0D14] text-xs font-bold cursor-pointer shrink-0"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>{isAr ? 'قاتل' : 'Fight'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: CHARACTER FUSION LAB (SF × MK FUSION) */}
        {studioTab === 'fusion' && (
          <div className="space-y-6">
            <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-6 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-white">
                    {isAr
                      ? 'مختبر دمج الشخصيات (ستريت فايتر × مورتال كومبات)'
                      : 'Character Fusion Lab (Merge Street Fighter × Mortal Kombat)'}
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    {isAr
                      ? 'اختر أي مقاتلين لدمج مظهرهما وقواهما الخاصة في مقاتل خارق جديد واللعب به فوراً.'
                      : 'Select any two fighters to merge their appearance, projectile, rush special, and Super Combo into a playable fused champion.'}
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                  <input
                    type="text"
                    value={fuseSearch}
                    onChange={(e) => setFuseSearch(e.target.value)}
                    placeholder={isAr ? 'بحث سريع في قائمة الدمج...' : 'Quick filter fusion fighters...'}
                    className="w-full ps-8 pe-8 py-1.5 rounded-lg border border-[#252E44] bg-[#090D16] text-xs text-white placeholder:text-[#64748B] focus:outline-none focus:border-[#C084FC]"
                  />
                  {fuseSearch && (
                    <button
                      type="button"
                      onClick={() => setFuseSearch('')}
                      aria-label={isAr ? 'مسح البحث' : 'Clear search'}
                      className="absolute top-1/2 -translate-y-1/2 end-2.5 text-[#94A3B8] hover:text-white cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                {/* Fighter A Picker */}
                <div className="rounded-xl bg-[#090D16] border border-[#1E2536] p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <FighterAvatar fighter={fuseA} size={56} artStyle={artStyle} />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#38BDF8]">
                        {isAr ? 'المقاتل الأول (القذيفة واللون الأساسي)' : 'Fighter A (Projectile & Primary)'}
                      </div>
                      <div className="text-sm font-bold text-white truncate">
                        {isAr ? fuseA.nameAr : fuseA.name}
                      </div>
                    </div>
                  </div>
                  <select
                    value={fuseAId}
                    onChange={(e) => setFuseAId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#111521] text-xs text-white"
                  >
                    {fusionCandidates.map((f) => (
                      <option key={f.id} value={f.id}>
                        [{f.franchise.toUpperCase()}] {isAr ? f.nameAr : f.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Live Fusion Preview */}
                <div className="rounded-xl bg-[#19122B] border-2 border-[#C084FC] p-5 text-center space-y-3">
                  <div className="flex justify-center">
                    <FighterAvatar fighter={fusionPreview} size={84} artStyle={artStyle} />
                  </div>
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-[#E9D5FF]">
                      {isAr ? 'نتيجة الدمج المباشرة' : 'LIVE FUSION RESULT'}
                    </div>
                    <h3 className="text-lg font-extrabold text-white">
                      {isAr ? fusionPreview.nameAr : fusionPreview.name}
                    </h3>
                    <p className="text-[11px] text-[#CBD5E1]">
                      {isAr ? fusionPreview.projectileNameAr : fusionPreview.projectileName} +{' '}
                      {isAr ? fusionPreview.specialRushNameAr : fusionPreview.specialRushName}
                    </p>
                    <div className="text-[11px] font-code text-[#FDE047] tabular-nums">
                      PWR {fusionPreview.stats.power} · SPD {fusionPreview.stats.speed} · DEF{' '}
                      {fusionPreview.stats.defense}
                    </div>
                  </div>
                  <input
                    type="text"
                    value={fuseName}
                    onChange={(e) => setFuseName(e.target.value)}
                    placeholder={isAr ? 'اسم مخصص للمقاتل المدمج...' : 'Custom fused name (optional)...'}
                    className="w-full px-3 py-2 rounded-lg border border-[#4C1D95] bg-[#090D16] text-xs text-white text-center"
                  />
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setFuseHeadPref((v) => (v === 'a' ? 'b' : 'a'))}
                      className="px-2.5 py-1.5 rounded-md bg-[#090D16] border border-[#334155] text-[#CBD5E1] cursor-pointer"
                    >
                      {isAr
                        ? `الرأس: ${fuseHeadPref === 'a' ? fuseA.nameAr : fuseB.nameAr}`
                        : `Head: ${fuseHeadPref === 'a' ? fuseA.name : fuseB.name}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFuseBodyPref((v) => (v === 'a' ? 'b' : 'a'))}
                      className="px-2.5 py-1.5 rounded-md bg-[#090D16] border border-[#334155] text-[#CBD5E1] cursor-pointer"
                    >
                      {isAr
                        ? `الزي: ${fuseBodyPref === 'a' ? fuseA.nameAr : fuseB.nameAr}`
                        : `Armor: ${fuseBodyPref === 'a' ? fuseA.name : fuseB.name}`}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleCreateFusion(false)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#1E293B] hover:bg-[#334155] text-xs font-semibold text-white cursor-pointer"
                    >
                      {isAr ? 'حفظ في القائمة' : 'Save Fusion'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreateFusion(true)}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white cursor-pointer"
                    >
                      {isAr ? 'ادمج وقاتل فوراً' : 'Fuse & Fight!'}
                    </button>
                  </div>
                </div>

                {/* Fighter B Picker */}
                <div className="rounded-xl bg-[#090D16] border border-[#1E2536] p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <FighterAvatar fighter={fuseB} size={56} facing="left" artStyle={artStyle} />
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-[#FB923C]">
                        {isAr ? 'المقاتل الثاني (الاندفاع والهالة)' : 'Fighter B (Rush & Aura)'}
                      </div>
                      <div className="text-sm font-bold text-white truncate">
                        {isAr ? fuseB.nameAr : fuseB.name}
                      </div>
                    </div>
                  </div>
                  <select
                    value={fuseBId}
                    onChange={(e) => setFuseBId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#252E44] bg-[#111521] text-xs text-white"
                  >
                    {fusionCandidates.map((f) => (
                      <option key={f.id} value={f.id}>
                        [{f.franchise.toUpperCase()}] {isAr ? f.nameAr : f.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: CUPHEAD-STYLE TOPIC SEARCH + CAPCUT CUTOUT STUDIO */}
        {studioTab === 'integrate' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#111521] border border-[#1E2536] rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setIntegrateSubTab('topic_search')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  integrateSubTab === 'topic_search'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
                <span>
                  {isAr ? 'بحث وإضافة مثل كاب هيد (حسب الموضوع)' : 'Cuphead-Style Topic Search'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setIntegrateSubTab('capcut')}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  integrateSubTab === 'capcut'
                    ? 'bg-[#0284C7] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>{isAr ? 'استوديو قص الصور (CapCut)' : 'Photo Cutout (CapCut)'}</span>
              </button>
            </div>

            {integrateSubTab === 'topic_search' ? (
              <SfTopicCharacterStudio
                language={language}
                onActivateBundle={handleActivateTopicBundle}
              />
            ) : (
              <CapCutCharacterStudio
                language={language}
                bodyStyles={BODY_STYLES}
                headgearStyles={HEADGEAR_STYLES}
                projectiles={PROJECTILES}
                specialRushes={SPECIAL_RUSHES}
                onSaveFighter={handleSaveCapCutFighter}
              />
            )}
          </div>
        )}

        {/* TAB 4: PLAYER VS PLAYER RANKS & PROGRESSION LEVELS */}
        {studioTab === 'ranks' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {playerRanks.map((prof, idx) => {
                const tier = getRankForLevel(prof.level);
                const needed = xpNeededForLevel(prof.level);
                const pct = Math.min(100, Math.round((prof.xp / needed) * 100));
                const fav = allFighters.find((f) => f.id === prof.favoriteFighterId) ?? allFighters[0];
                return (
                  <div
                    key={prof.playerSlot}
                    className="rounded-xl bg-[#111521] border border-[#1E2536] p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <FighterAvatar fighter={fav} size={56} artStyle={artStyle} />
                        <div className="min-w-0">
                          <div className="text-xs font-bold" style={{ color: tier.color }}>
                            {isAr ? `الرتبة: ${tier.titleAr}` : `Rank: ${tier.title}`}
                          </div>
                          <input
                            type="text"
                            value={isAr ? prof.nicknameAr : prof.nickname}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPlayerRanks((prev) => {
                                const copy: [PlayerRankProfile, PlayerRankProfile] = [{ ...prev[0] }, { ...prev[1] }];
                                if (isAr) copy[idx].nicknameAr = val;
                                else copy[idx].nickname = val;
                                return copy;
                              });
                            }}
                            className="bg-transparent border-b border-[#252E44] text-lg font-bold text-white focus:outline-none w-full"
                          />
                        </div>
                      </div>
                      <div className="text-end shrink-0">
                        <div className="text-[11px] text-[#94A3B8]">{isAr ? 'المستوى' : 'LEVEL'}</div>
                        <div className="font-code text-2xl font-extrabold text-[#FACC15] tabular-nums">
                          {prof.level}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-[#94A3B8] font-code tabular-nums">
                        <span>XP</span>
                        <span>
                          {prof.xp} / {needed}
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#090D16] border border-[#1E2536] overflow-hidden">
                        <div
                          className="h-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: tier.color }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#1E2536] text-center">
                      <div>
                        <div className="text-[10px] text-[#94A3B8]">{isAr ? 'انتصارات' : 'Wins'}</div>
                        <div className="font-code text-sm font-bold text-[#4ADE80] tabular-nums">
                          {prof.wins}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#94A3B8]">{isAr ? 'خسائر' : 'Losses'}</div>
                        <div className="font-code text-sm font-bold text-[#FDA4AF] tabular-nums">
                          {prof.losses}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#94A3B8]">{isAr ? 'قاضية' : 'K.O.s'}</div>
                        <div className="font-code text-sm font-bold text-[#FACC15] tabular-nums">
                          {prof.kos}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[#94A3B8]">{isAr ? 'أعلى كومبو' : 'Max Combo'}</div>
                        <div className="font-code text-sm font-bold text-[#38BDF8] tabular-nums">
                          {prof.bestCombo}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  {isAr ? 'سلم الرتب والمستويات بين اللاعبين' : 'Player Progression Rank Ladder'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    window.localStorage.removeItem('sf-mk-player-ranks-v1');
                    setPlayerRanks(loadPlayerRanks());
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'تصفير الرتب' : 'Reset Ranks'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {PLAYER_RANK_TIERS.map((t) => (
                  <div
                    key={t.minLevel}
                    className="rounded-lg bg-[#090D16] border border-[#1E2536] p-3 space-y-1"
                  >
                    <div className="font-code text-xs font-bold tabular-nums" style={{ color: t.color }}>
                      Lv.{t.minLevel}+
                    </div>
                    <div className="text-xs font-semibold text-[#F8FAFC]">
                      {isAr ? t.titleAr : t.title}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
