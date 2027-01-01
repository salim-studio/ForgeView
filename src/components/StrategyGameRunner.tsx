import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Film,
  Flame,
  HelpCircle,
  Megaphone,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  playBattleCheerSfx,
  playLevelSfx,
  playWarHornSfx,
  startLevelMusic,
  stopLevelMusic,
} from '../utils/gameAudioEngine';
import {
  applyDifficultyToLevel,
  DIFFICULTY_CONFIGS,
  getScenarioForGame,
} from '../data/strategyScenarios';
import { Language } from '../types/forge';
import {
  DifficultyTier,
  ScenarioBuffEvent,
  StrategyGameTemplate,
} from '../types/strategy';
import { ClanRaidEngine } from './ClanRaidEngine';
import { TowerDefenseEngine } from './TowerDefenseEngine';
import { GridTacticsEngine } from './GridTacticsEngine';
import { EmpireBuilderEngine, SiegeCommandEngine } from './EmpireSiegeEngines';
import { CinematicStoryModal } from './CinematicStoryModal';
import { ArmyMatchupPanel, upgradeCost } from './ArmyMatchupPanel';
import { getArmyById } from '../data/armiesCatalog';
import { ArmyUpgrades } from '../types/strategy';

interface StrategyGameRunnerProps {
  game: StrategyGameTemplate;
  levelIndex: number; // 0..9
  language: Language;
  onSelectLevel: (idx: number) => void;
  onLevelCleared: (levelNumber: number, score: number) => void;
  onExit: () => void;
}

type RunStatus = 'PLAYING' | 'PAUSED' | 'LEVEL_CLEAR' | 'GAME_OVER';

function baseTimeForGenre(genre: StrategyGameTemplate['genre'], levelNumber: number): number | null {
  if (genre === 'clan_raid') return Math.max(1850, 2400 - levelNumber * 40);
  if (genre === 'siege_command') return Math.max(2100, 2700 - levelNumber * 40);
  return null; // wave/turn genres have extended multi-wave/turn endurance stakes
}

export function StrategyGameRunner({
  game,
  levelIndex,
  language,
  onSelectLevel,
  onLevelCleared,
  onExit,
}: StrategyGameRunnerProps) {
  const isAr = language === 'ar';
  const baseLevel = game.levels[levelIndex] ?? game.levels[0];
  const scenario = useMemo(() => getScenarioForGame(game), [game]);

  const [difficulty, setDifficulty] = useState<DifficultyTier>('hard');
  const diffCfg = DIFFICULTY_CONFIGS[difficulty];
  const effectiveLevel = useMemo(
    () => applyDifficultyToLevel(baseLevel, difficulty),
    [baseLevel, difficulty]
  );

  const activeAct = useMemo(() => {
    if (baseLevel.levelNumber <= 3) return scenario.acts[0];
    if (baseLevel.levelNumber <= 7) return scenario.acts[1];
    return scenario.acts[2];
  }, [baseLevel.levelNumber, scenario.acts]);

  const [status, setStatus] = useState<RunStatus>('PLAYING');
  const [muted, setMuted] = useState(false);
  const [resultScore, setResultScore] = useState(0);
  const [failReason, setFailReason] = useState<string | null>(null);
  const [restartKey, setRestartKey] = useState(0);
  const [briefingOpen, setBriefingOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(true);
  const [showOpeningCinema, setShowOpeningCinema] = useState(true);
  const [showEpilogueCinema, setShowEpilogueCinema] = useState(false);
  const [simSpeed, setSimSpeed] = useState<0.1 | 0.3 | 1>(0.1); // Default: 10× slower epic pace

  // 50-Army Matchup & Persistent Armory Upgrades
  const [playerArmyId, setPlayerArmyId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('forgeview-player-army') || 'star-wars';
    } catch {
      return 'star-wars';
    }
  });
  const [enemyArmyId, setEnemyArmyId] = useState<string>(() => {
    try {
      return window.localStorage.getItem('forgeview-enemy-army') || 'marvel-heroes';
    } catch {
      return 'marvel-heroes';
    }
  });
  const [warCoins, setWarCoins] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('forgeview-war-coins'));
      return Number.isFinite(saved) && saved >= 0 ? saved : 420;
    } catch {
      return 420;
    }
  });
  const [upgrades, setUpgrades] = useState<ArmyUpgrades>(() => {
    try {
      const raw = window.localStorage.getItem('forgeview-army-upgrades');
      if (raw) return JSON.parse(raw) as ArmyUpgrades;
    } catch {
      // ignore
    }
    return { weapons: 1, army: 1, monsters: 1, traps: 1 };
  });

  const playerArmy = useMemo(() => getArmyById(playerArmyId), [playerArmyId]);
  const enemyArmy = useMemo(() => getArmyById(enemyArmyId), [enemyArmyId]);

  useEffect(() => {
    try {
      window.localStorage.setItem('forgeview-player-army', playerArmyId);
      window.localStorage.setItem('forgeview-enemy-army', enemyArmyId);
      window.localStorage.setItem('forgeview-war-coins', String(warCoins));
      window.localStorage.setItem('forgeview-army-upgrades', JSON.stringify(upgrades));
    } catch {
      // ignore
    }
  }, [playerArmyId, enemyArmyId, warCoins, upgrades]);

  const handleUpgradeTrack = (track: keyof ArmyUpgrades) => {
    const cur = upgrades[track];
    const cost = upgradeCost(cur);
    if (cur >= 10 || warCoins < cost) return;
    setWarCoins((c) => c - cost);
    setUpgrades((u) => ({ ...u, [track]: u[track] + 1 }));
    playLevelSfx('levelup', !muted);
  };

  // Suspense & Scenario State
  const [tension, setTension] = useState(14);
  const [dilemmaOpen, setDilemmaOpen] = useState(false);
  const [dilemmaResolved, setDilemmaResolved] = useState(false);
  const [activeTwistBanner, setActiveTwistBanner] = useState<string | null>(null);
  const [scenarioBuff, setScenarioBuff] = useState<ScenarioBuffEvent | null>(null);
  const buffSeqRef = useRef(0);

  const initialClock = useMemo(() => {
    const base = baseTimeForGenre(game.genre, baseLevel.levelNumber);
    return base === null ? null : Math.round(base * diffCfg.timerMult);
  }, [game.genre, baseLevel.levelNumber, diffCfg.timerMult]);

  const [timeLeft, setTimeLeft] = useState<number | null>(initialClock);

  useEffect(() => {
    setStatus('PLAYING');
    setResultScore(0);
    setFailReason(null);
    setShowOpeningCinema(true);
    setShowEpilogueCinema(false);
    setTension(difficulty === 'nightmare' ? 22 : difficulty === 'hard' ? 14 : 8);
    setDilemmaOpen(false);
    setDilemmaResolved(false);
    setActiveTwistBanner(null);
    setScenarioBuff(null);
    setTimeLeft(initialClock);
  }, [game.id, levelIndex, difficulty, restartKey, initialClock]);

  useEffect(() => {
    if (status === 'PLAYING' && !dilemmaOpen && !muted) {
      startLevelMusic(effectiveLevel.music, true);
    } else {
      stopLevelMusic();
    }
    return () => stopLevelMusic();
  }, [status, dilemmaOpen, muted, effectiveLevel]);

  // Live Tension Escalation + Extended 10× Countdown Pressure Clock
  useEffect(() => {
    if (status !== 'PLAYING' || dilemmaOpen || showOpeningCinema) return;
    const id = window.setInterval(() => {
      setTension((prev) => {
        const baseGain = difficulty === 'nightmare' ? 1.85 : difficulty === 'hard' ? 1.35 : 0.95;
        const next = Math.min(100, prev + baseGain * simSpeed);
        return next;
      });
      setTimeLeft((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          setFailReason(
            isAr
              ? `نفد الوقت! وصلت تعزيزات ${scenario.rivalNameAr} وسقطت حملتك.`
              : `Time expired! ${scenario.rivalName}'s reinforcements overwhelmed your assault.`
          );
          setStatus('GAME_OVER');
          playLevelSfx('hurt', !muted);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [status, dilemmaOpen, showOpeningCinema, difficulty, simSpeed, isAr, muted, scenario.rivalName, scenario.rivalNameAr]);

  // Trigger dramatic mid-battle twist + 2-option tactical dilemma at ~48% tension
  useEffect(() => {
    if (status === 'PLAYING' && !dilemmaResolved && !dilemmaOpen && tension >= 48) {
      setDilemmaOpen(true);
      setActiveTwistBanner(isAr ? scenario.midTwistAr : scenario.midTwist);
      playWarHornSfx(!muted);
    }
  }, [status, dilemmaResolved, dilemmaOpen, tension, isAr, muted, scenario.midTwist, scenario.midTwistAr]);

  // Trigger climax callout at >= 82% tension
  useEffect(() => {
    if (status === 'PLAYING' && dilemmaResolved && tension >= 82) {
      setActiveTwistBanner(isAr ? scenario.climaxPromptAr : scenario.climaxPrompt);
    }
  }, [status, dilemmaResolved, tension, isAr, scenario.climaxPrompt, scenario.climaxPromptAr]);

  const handleChooseDilemma = (choice: 'a' | 'b') => {
    const picked = choice === 'a' ? scenario.dilemma.choiceA : scenario.dilemma.choiceB;
    setDilemmaOpen(false);
    setDilemmaResolved(true);
    buffSeqRef.current += 1;
    setScenarioBuff({
      seq: buffSeqRef.current,
      choice,
      riskTag: picked.riskTag,
      label: picked.label,
      labelAr: picked.labelAr,
    });
    if (choice === 'b' && timeLeft !== null) {
      setTimeLeft((t) => (t === null ? null : t + 200));
    }
    setActiveTwistBanner(
      isAr
        ? `تم تنفيذ القرار: ${picked.labelAr} (${picked.effectLabelAr})`
        : `Order Issued: ${picked.label} (${picked.effectLabel})`
    );
    playLevelSfx(choice === 'a' ? 'levelup' : 'collect', !muted);
  };

  const handleWin = useCallback(
    (rawScore: number) => {
      const bonus = Math.round(rawScore * diffCfg.scoreMult);
      setResultScore(bonus);
      setStatus('LEVEL_CLEAR');
      setDilemmaOpen(false);
      setShowEpilogueCinema(true);
      setWarCoins((c) => c + Math.max(90, Math.round(bonus * 0.25)));
      onLevelCleared(baseLevel.levelNumber, bonus);
      playBattleCheerSfx(!muted);
    },
    [baseLevel.levelNumber, diffCfg.scoreMult, muted, onLevelCleared]
  );

  const handleLose = useCallback(
    (rawScore: number) => {
      setResultScore(Math.round(rawScore * diffCfg.scoreMult));
      setStatus('GAME_OVER');
      setDilemmaOpen(false);
      playLevelSfx('hurt', !muted);
    },
    [diffCfg.scoreMult, muted]
  );

  const handleRestart = () => {
    setStatus('PLAYING');
    setResultScore(0);
    setFailReason(null);
    setRestartKey((k) => k + 1);
  };

  const enginePaused = status !== 'PLAYING' || dilemmaOpen || showOpeningCinema;
  const tensionLabel =
    tension >= 80
      ? isAr
        ? 'ذروة الصراع'
        : 'Climax'
      : tension >= 48
        ? isAr
          ? 'تصاعد خطر'
          : 'Ambush Phase'
        : isAr
          ? 'بداية الاشتباك'
          : 'Skirmish';
  const tensionColor = tension >= 80 ? '#DC2626' : tension >= 48 ? '#D97706' : '#2563EB';

  const clockUrgent = timeLeft !== null && timeLeft <= 20;

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => {
              stopLevelMusic();
              onExit();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isAr ? 'العودة للاستوديو' : 'Back to Studio'}</span>
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-[#111827] truncate">
              {isAr ? game.titleAr : game.title}
            </h2>
            <p className="text-xs text-[#5B6472] truncate">
              {isAr ? effectiveLevel.nameAr : effectiveLevel.name} · {isAr ? effectiveLevel.difficultyLabelAr : effectiveLevel.difficultyLabel} · {effectiveLevel.music.bpm} BPM
            </p>
          </div>
        </div>

        {/* Real Difficulty Switcher + Audio/Pause/Restart */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-0.5 bg-[#F0F2F5] p-1 rounded-lg">
            {(['normal', 'hard', 'nightmare'] as DifficultyTier[]).map((tier) => {
              const cfg = DIFFICULTY_CONFIGS[tier];
              const active = difficulty === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDifficulty(tier)}
                  title={isAr ? cfg.descAr : cfg.desc}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? tier === 'nightmare'
                        ? 'bg-[#DC2626] text-white'
                        : tier === 'hard'
                          ? 'bg-[#D97706] text-white'
                          : 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  {isAr ? cfg.labelAr : cfg.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-0.5 bg-[#F0F2F5] p-1 rounded-lg" title={isAr ? 'سرعة زمن المعركة' : 'Battle Pace'}>
            {([
              [0.1, isAr ? '10× أبطأ' : '0.1×'],
              [0.3, isAr ? '3× أبطأ' : '0.3×'],
              [1, isAr ? 'سريع' : '1×'],
            ] as [0.1 | 0.3 | 1, string][]).map(([spd, lbl]) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSimSpeed(spd)}
                className={`px-2 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                  simSpeed === spd ? 'bg-[#0F172A] text-[#FACC15]' : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              playWarHornSfx(!muted);
              setActiveTwistBanner(
                isAr
                  ? `صرخة الحرب: ${playerArmy.battleCryAr}`
                  : `War Cry: ${playerArmy.battleCry}`
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white cursor-pointer"
            title={isAr ? 'أطلق بوق الحرب والحماس' : 'Sound the War Horn'}
          >
            <Megaphone className="w-3.5 h-3.5" />
            <span>{isAr ? 'بوق الحماس' : 'War Horn'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowOpeningCinema(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-xs font-medium text-[#FACC15] cursor-pointer"
          >
            <Film className="w-3.5 h-3.5" />
            <span>{isAr ? 'الفيلم' : 'Story'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer"
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setStatus((s) => (s === 'PLAYING' ? 'PAUSED' : 'PLAYING'))}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-xs font-medium text-[#111827] cursor-pointer"
          >
            {status === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{status === 'PAUSED' ? (isAr ? 'استمرار' : 'Resume') : (isAr ? 'إيقاف' : 'Pause')}</span>
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-xs font-medium text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة' : 'Restart'}</span>
          </button>
        </div>
      </div>

      {/* 50-Army Matchup Selector & Weapon / Army / Monster / Trap Upgrades */}
      <ArmyMatchupPanel
        playerArmy={playerArmy}
        enemyArmy={enemyArmy}
        upgrades={upgrades}
        warCoins={warCoins}
        isAr={isAr}
        onSelectPlayerArmy={setPlayerArmyId}
        onSelectEnemyArmy={setEnemyArmyId}
        onApplyMatchup={(pId, eId) => {
          setPlayerArmyId(pId);
          setEnemyArmyId(eId);
          setRestartKey((k) => k + 1);
        }}
        onUpgrade={handleUpgradeTrack}
      />

      {/* Smart Scenario Briefing Card (Collapsible) */}
      <div className="rounded-xl bg-[#0F172A] text-[#F8FAFC] border border-[#1E293B] overflow-hidden">
        <div className="px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs min-w-0">
            <span className="font-semibold text-[#FACC15] whitespace-nowrap">
              {isAr ? activeAct.titleAr : activeAct.title}
            </span>
            <span className="text-[#64748B]" aria-hidden="true">·</span>
            <span className="text-[#FCA5A5] font-medium whitespace-nowrap">
              {isAr ? `الخصم: ${scenario.rivalNameAr}` : `Rival: ${scenario.rivalName}`}
            </span>
            <span className="text-[#64748B] hidden sm:inline" aria-hidden="true">·</span>
            <span className="text-[#CBD5E1] truncate hidden sm:inline">
              {isAr ? scenario.objectiveAr : scenario.objective}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setBriefingOpen((o) => !o)}
            className="inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{briefingOpen ? (isAr ? 'إخفاء القصة' : 'Hide Brief') : (isAr ? 'عرض القصة' : 'Show Brief')}</span>
            {briefingOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {briefingOpen && (
          <div className="px-4 pb-3.5 pt-2 border-t border-[#1E293B] grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
            <div className="md:col-span-7 space-y-1">
              <p className="text-[#E2E8F0] leading-relaxed">
                {isAr ? activeAct.briefingAr : activeAct.briefing}
              </p>
              <p className="text-[#94A3B8]">
                <strong className="text-[#F8FAFC]">{isAr ? 'المهمة:' : 'Objective:'}</strong>{' '}
                {isAr ? scenario.objectiveAr : scenario.objective}
              </p>
            </div>
            <div className="md:col-span-5 rounded-lg bg-[#1E293B] px-3 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2 text-[#FCA5A5] font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Skull className="w-3.5 h-3.5" />
                  <span>{isAr ? scenario.rivalNameAr : scenario.rivalName}</span>
                </span>
                <span className="text-[11px] text-[#94A3B8] font-normal truncate">
                  {isAr ? scenario.rivalTitleAr : scenario.rivalTitle}
                </span>
              </div>
              <p className="text-[#E2E8F0] italic leading-snug">
                “{isAr ? scenario.rivalTauntAr : scenario.rivalTaunt}”
              </p>
            </div>
          </div>
        )}
      </div>

      {/* 10-Level Quick Selector */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        <span className="text-[11px] font-semibold text-[#5B6472] whitespace-nowrap shrink-0 me-1">
          {isAr ? 'المستويات (10)' : 'Levels (10)'}
        </span>
        {game.levels.map((lv, idx) => (
          <button
            key={lv.levelNumber}
            type="button"
            onClick={() => onSelectLevel(idx)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              idx === levelIndex
                ? 'bg-[#2563EB] text-white font-semibold'
                : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E5E7EB]'
            }`}
          >
            <span className="font-code tabular-nums">{String(lv.levelNumber).padStart(2, '0')}</span>
            {lv.hasBoss ? ' ★' : ''}
          </button>
        ))}
      </div>

      {/* Active Game Surface */}
      <div className="relative rounded-xl bg-white border border-[#E2E5EA] p-4 sm:p-5 space-y-4">
        {/* Live Conflict Tension Meter & Countdown Clock */}
        <div className="space-y-2 pb-3 border-b border-[#ECEEF2]">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-[#111827] font-semibold">
              <Flame className="w-3.5 h-3.5" style={{ color: tensionColor }} />
              <span>{isAr ? `مؤشر التوتر والصراع: ${tensionLabel}` : `Conflict Tension: ${tensionLabel}`}</span>
              <span className="font-code tabular-nums text-[#5B6472]">{Math.round(tension)}%</span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[#5B6472]">
              {timeLeft !== null && (
                <span
                  className={`inline-flex items-center gap-1 font-code tabular-nums font-semibold ${
                    clockUrgent ? 'text-[#DC2626]' : 'text-[#111827]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {Math.floor(timeLeft / 60)}:{String(timeLeft % 60).padStart(2, '0')}
                  </span>
                </span>
              )}
              <span>
                {isAr ? 'الصعوبة:' : 'Stakes:'}{' '}
                <strong className="text-[#111827] font-code tabular-nums">
                  {diffCfg.scoreMult.toFixed(2).replace(/\.00$/, '')}x
                </strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <Swords className="w-3.5 h-3.5" />
                <span>{isAr ? effectiveLevel.weaponNameAr : effectiveLevel.weaponName}</span>
              </span>
            </div>
          </div>
          <div className="h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${Math.min(100, tension)}%`, backgroundColor: tensionColor }}
            />
          </div>
          {activeTwistBanner && (
            <div className="flex items-center gap-2 rounded-lg bg-[#FFF7ED] border border-[#FDBA74] px-3 py-1.5 text-xs font-medium text-[#9A3412]">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{activeTwistBanner}</span>
            </div>
          )}

          {/* Clear 3-Step Beginner Guide (Always understandable at a glance!) */}
          <div className="rounded-lg bg-[#F8FAFC] border border-[#CBD5E1] px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A]">
                <HelpCircle className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>{isAr ? 'كيف تلعب بسهولة؟ (الخطوات)' : 'Quick Guide (3 Simple Steps)'}</span>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen((o) => !o)}
                className="text-[11px] font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer"
              >
                {guideOpen ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'إظهار' : 'Show')}
              </button>
            </div>
            {guideOpen && (
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-[#334155]">
                <div className="rounded-md bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1.5">
                  <strong className="text-[#1D4ED8] block">
                    {isAr ? '1. منطقتك (اليسار - أزرق)' : '1. Your Zone (Left - Blue)'}
                  </strong>
                  <span>
                    {game.genre === 'tower_defense'
                      ? isAr
                        ? 'قلعتك في اليمين — ضع الأبراج على (+) لحمايتها.'
                        : 'Your castle is on the right — build towers on (+).'
                      : isAr
                        ? 'قلعتك وجيشك في اليسار. لا تدع العدو يصل إليها.'
                        : 'Your castle & army start on the left side.'}
                  </span>
                </div>
                <div className="rounded-md bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-1.5">
                  <strong className="text-[#B45309] block">
                    {isAr ? '2. انقر للنشر والقتال' : '2. Click to Deploy'}
                  </strong>
                  <span>
                    {game.genre === 'clan_raid'
                      ? isAr
                        ? 'اختر جندياً أو وحشاً أو فخاً ثم انقر على أي مربع.'
                        : 'Pick a troop, monster, or trap then click any tile.'
                      : game.genre === 'tower_defense'
                        ? isAr
                          ? 'اختر فخاً أو جندياً أو وحشاً وضعه على الطريق.'
                          : 'Pick a trap, guard, or monster on road rings.'
                        : isAr
                          ? 'اختر قلعة/حصن لـ (+) أو جندي/وحش/فخ للمسارات.'
                          : 'Pick forts for (+) or troops/monsters/traps for lanes.'}
                  </span>
                </div>
                <div className="rounded-md bg-[#FEF2F2] border border-[#FECACA] px-2.5 py-1.5">
                  <strong className="text-[#B91C1C] block">
                    {isAr ? '3. الهدف (اليمين - أحمر)' : '3. Goal (Right - Red)'}
                  </strong>
                  <span>
                    {game.genre === 'tower_defense'
                      ? isAr
                        ? 'امنَع الأعداء القادمين من البوابة الحمراء يساراً!'
                        : 'Stop enemies marching from the red gate on the left!'
                      : isAr
                        ? 'اعبر النهر ودمّر قلعة العدو الحمراء للفوز!'
                        : 'Cross the river and destroy the red enemy castle!'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Opening Movie Cutscene Reel */}
        {showOpeningCinema && status === 'PLAYING' && (
          <CinematicStoryModal
            scenes={scenario.openingScenes}
            isAr={isAr}
            onComplete={() => {
              setShowOpeningCinema(false);
              playWarHornSfx(!muted);
            }}
            finishLabel="Enter Battle"
            finishLabelAr="ابدأ المعركة الملحمية"
          />
        )}

        {/* Victory Epilogue Cutscene Reel */}
        {showEpilogueCinema && status === 'LEVEL_CLEAR' && (
          <CinematicStoryModal
            scenes={[scenario.victoryScene]}
            isAr={isAr}
            onComplete={() => setShowEpilogueCinema(false)}
            finishLabel="Continue Campaign"
            finishLabelAr="متابعة الحملة"
          />
        )}

        {/* Mid-Battle Interactive Tactical Dilemma Overlay (Cinematic Twist Card) */}
        {dilemmaOpen && status === 'PLAYING' && !showOpeningCinema && (
          <div className="rounded-xl bg-[#0F172A] text-[#F8FAFC] border border-[#F59E0B] p-4 sm:p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-[#FACC15]">
                  {isAr ? `${scenario.twistScene.chapterLabelAr} · ${scenario.rivalNameAr}` : `${scenario.twistScene.chapterLabel} · ${scenario.rivalName}`}
                </div>
                <h3 className="text-base font-semibold text-white">
                  {isAr ? scenario.dilemma.titleAr : scenario.dilemma.title}
                </h3>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">
                  {isAr ? scenario.twistScene.lineAr : scenario.twistScene.line}
                </p>
              </div>
              <AlertTriangle className="w-6 h-6 text-[#F59E0B] shrink-0" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleChooseDilemma('a')}
                className="text-start rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] border border-[#F87171]/60 p-3.5 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Flame className="w-4 h-4 text-[#FACC15]" />
                  <span>{isAr ? scenario.dilemma.choiceA.labelAr : scenario.dilemma.choiceA.label}</span>
                </div>
                <div className="text-xs text-[#FECACA]">
                  {isAr ? scenario.dilemma.choiceA.effectLabelAr : scenario.dilemma.choiceA.effectLabel}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleChooseDilemma('b')}
                className="text-start rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] border border-[#93C5FD]/60 p-3.5 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center gap-1.5 text-sm font-semibold text-white">
                  <Shield className="w-4 h-4 text-[#7DD3FC]" />
                  <span>{isAr ? scenario.dilemma.choiceB.labelAr : scenario.dilemma.choiceB.label}</span>
                </div>
                <div className="text-xs text-[#DBEAFE]">
                  {isAr ? scenario.dilemma.choiceB.effectLabelAr : scenario.dilemma.choiceB.effectLabel}
                </div>
              </button>
            </div>
          </div>
        )}

        {status === 'LEVEL_CLEAR' && (
          <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#065F46]">
                {isAr
                  ? `انتصرت على ${scenario.rivalNameAr} في المستوى ${baseLevel.levelNumber}!`
                  : `Defeated ${scenario.rivalName} on Level ${baseLevel.levelNumber}!`}
              </div>
              <div className="text-xs text-[#047857] font-code tabular-nums">
                {isAr
                  ? `النقاط النهائية: ${resultScore} (×${diffCfg.scoreMult})`
                  : `Final Score: ${resultScore} (×${diffCfg.scoreMult})`}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#A7F3D0] text-xs font-semibold text-[#065F46] cursor-pointer"
              >
                {isAr ? 'إعادة المستوى' : 'Play Again'}
              </button>
              {levelIndex < game.levels.length - 1 && (
                <button
                  type="button"
                  onClick={() => onSelectLevel(levelIndex + 1)}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-xs font-semibold text-white cursor-pointer"
                >
                  <span>{isAr ? `المستوى ${levelIndex + 2}` : `Next: Level ${levelIndex + 2}`}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        {status === 'GAME_OVER' && (
          <div className="rounded-xl bg-[#FEF2F2] border border-[#FECACA] p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-[#991B1B]">
                {isAr
                  ? `هزيمة في المستوى ${baseLevel.levelNumber} أمام ${scenario.rivalNameAr}`
                  : `Defeated on Level ${baseLevel.levelNumber} by ${scenario.rivalName}`}
              </div>
              <div className="text-xs text-[#B91C1C] font-code tabular-nums">
                {failReason ? `${failReason} · ` : ''}
                {isAr ? `النقاط: ${resultScore}` : `Score: ${resultScore}`}
              </div>
            </div>
            <button
              type="button"
              onClick={handleRestart}
              className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white cursor-pointer"
            >
              {isAr ? 'حاول مجدداً' : 'Try Again'}
            </button>
          </div>
        )}

        {game.genre === 'clan_raid' && (
          <ClanRaidEngine
            key={`${game.id}-${levelIndex}-${difficulty}-${restartKey}-${playerArmy.id}-${enemyArmy.id}`}
            gameId={game.id}
            level={effectiveLevel}
            isAr={isAr}
            muted={muted}
            paused={enginePaused}
            simSpeed={simSpeed}
            playerArmy={playerArmy}
            enemyArmy={enemyArmy}
            upgrades={upgrades}
            scenario={scenario}
            scenarioBuff={scenarioBuff}
            onWin={handleWin}
            onLose={handleLose}
          />
        )}
        {game.genre === 'tower_defense' && (
          <TowerDefenseEngine
            key={`${game.id}-${levelIndex}-${difficulty}-${restartKey}-${playerArmy.id}-${enemyArmy.id}`}
            level={effectiveLevel}
            isAr={isAr}
            muted={muted}
            paused={enginePaused}
            simSpeed={simSpeed}
            playerArmy={playerArmy}
            enemyArmy={enemyArmy}
            upgrades={upgrades}
            scenario={scenario}
            scenarioBuff={scenarioBuff}
            onWin={handleWin}
            onLose={handleLose}
          />
        )}
        {game.genre === 'grid_tactics' && (
          <GridTacticsEngine
            key={`${game.id}-${levelIndex}-${difficulty}-${restartKey}-${playerArmy.id}-${enemyArmy.id}`}
            level={effectiveLevel}
            isAr={isAr}
            muted={muted}
            paused={enginePaused}
            scenario={scenario}
            scenarioBuff={scenarioBuff}
            onWin={handleWin}
            onLose={handleLose}
          />
        )}
        {game.genre === 'empire_builder' && (
          <EmpireBuilderEngine
            key={`${game.id}-${levelIndex}-${difficulty}-${restartKey}-${playerArmy.id}-${enemyArmy.id}`}
            level={effectiveLevel}
            isAr={isAr}
            muted={muted}
            paused={enginePaused}
            scenario={scenario}
            scenarioBuff={scenarioBuff}
            onWin={handleWin}
            onLose={handleLose}
          />
        )}
        {game.genre === 'siege_command' && (
          <SiegeCommandEngine
            key={`${game.id}-${levelIndex}-${difficulty}-${restartKey}-${playerArmy.id}-${enemyArmy.id}`}
            level={effectiveLevel}
            isAr={isAr}
            muted={muted}
            paused={enginePaused}
            simSpeed={simSpeed}
            playerArmy={playerArmy}
            enemyArmy={enemyArmy}
            upgrades={upgrades}
            scenario={scenario}
            scenarioBuff={scenarioBuff}
            onWin={handleWin}
            onLose={handleLose}
          />
        )}
      </div>
    </div>
  );
}
