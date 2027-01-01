import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpCircle,
  BookOpen,
  Crosshair,
  Droplet,
  Eye,
  Flag,
  Flame,
  Heart,
  Pause,
  Pencil,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  buildCourseForLevel,
  buildDefaultStoryForGame,
  CUPHEAD_CHARMS,
  CUPHEAD_DIFFICULTY_TIERS,
  CUPHEAD_HERO_CATEGORIES,
  CUPHEAD_HERO_ROSTER,
  CUPHEAD_MONSTER_PACKS,
  CUPHEAD_WEAPONS,
  getBossVisualScale,
  getLevelArsenal,
  getWorldBiomeProfile,
} from '../data/cupheadCatalog';
import {
  CupheadBossMood,
  CupheadCharmType,
  CupheadCourseCrate,
  CupheadCoursePickup,
  CupheadCustomDropSpec,
  CupheadDifficultyTier,
  CupheadEventSpec,
  CupheadGameTemplate,
  CupheadHeroStyle,
  CupheadLevelConfig,
  CupheadMonsterPack,
  CupheadPathMonster,
  CupheadShotType,
  CupheadStoryBeat,
  CupheadUpgradeMode,
} from '../types/cuphead';
import { Language } from '../types/forge';
import {
  playBattleCheerSfx,
  playBossRageRoarSfx,
  playBossScreamSfx,
  playEventBossSfx,
  playEventShootSfx,
  playEvilBossLaughSfx,
  playExplosionSfx,
  playLevelSfx,
  playMonsterRoarSfx,
  playWarHornSfx,
  playWeaponSfx,
  getEventMusicSpec,
  startLevelMusic,
  stopLevelMusic,
} from '../utils/gameAudioEngine';
import {
  getBossThemeMeta,
  getObstacleSkinMeta,
  getVillainSkinMeta,
  getWeaponSkinMeta,
  getWorldThemeMeta,
  resolveEventStageProgression,
} from '../data/cupheadEvents';
import {
  drawCheckpointBanner,
  drawCourseCrate,
  drawCourseHazard,
  drawCoursePickup,
  drawCoursePuzzle,
  drawPathMonster,
  drawRubberHoseBoss,
  drawRubberHoseHero,
  drawWorldLandmarkBackdrop,
} from './CupheadArtwork';
import {
  drawEventBulletSprite,
  drawEventObstacleSprite,
  drawEventVillainSprite,
} from './CupheadEventSprites';
import {
  drawEventBossSprite,
  drawEventWorldBackdrop,
  getEventWorldPalette,
} from './CupheadEventWorld';
import { CupheadHeroAvatar } from './CupheadHeroSprites';

function formatCompactHp(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 1 : 2)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(1)}K`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(2)}K`;
  return String(Math.round(n));
}

interface CupheadCanvasEngineProps {
  game: CupheadGameTemplate;
  levelIndex: number;
  language: Language;
  shotA: CupheadShotType;
  shotB: CupheadShotType;
  charm: CupheadCharmType;
  heroStyle: CupheadHeroStyle;
  monsterPack?: CupheadMonsterPack;
  difficultyTier?: CupheadDifficultyTier;
  upgradeMode?: CupheadUpgradeMode;
  customDrops?: CupheadCustomDropSpec[];
  startAtBoss?: boolean;
  activeEvent?: CupheadEventSpec | null;
  onClearEvent?: () => void;
  onChangeHero?: (h: CupheadHeroStyle) => void;
  onChangeShotA?: (s: CupheadShotType) => void;
  onChangeShotB?: (s: CupheadShotType) => void;
  onChangeCharm?: (c: CupheadCharmType) => void;
  onChangeMonsterPack?: (p: CupheadMonsterPack) => void;
  onChangeDifficultyTier?: (d: CupheadDifficultyTier) => void;
  onChangeUpgradeMode?: (m: CupheadUpgradeMode) => void;
  onAddCustomDrop?: (kind: 'life_potion' | 'energy_potion' | 'upgrade_shrine') => void;
  onEditIn2DStudio?: (levelNumber: number) => void;
  onSelectLevel: (index: number, startAtBoss?: boolean) => void;
  onLevelCleared: (
    levelNumber: number,
    rank: 'A+' | 'A' | 'B' | 'C',
    timeSec: number,
    parries: number,
    coins: number
  ) => void;
  onExit: () => void;
}

interface PlayerBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  color: string;
  radius: number;
  kind: CupheadShotType | 'ex';
  life: number;
  pierce?: number;
}

interface EnemyProjectile {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  pink: boolean;
  kind: 'orb' | 'rain' | 'boomerang' | 'wave';
  age: number;
}

interface ParticleFx {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ShockwaveRingFx {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingTextFx {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const STAGE_W = 960;
const STAGE_H = 520;
const FLOOR_Y = 448;
const BOSS_HP_SCALE = 4.2; // +200% monster/boss escalation while keeping multi-phase fights crisp and beatable
const BOSS_THREAT_SCALE = 0.84; // +200% stronger boss aggression (3.0x of 0.28)
const BOSS_PROJ_SPEED_SCALE = 0.78; // +116% faster boss projectiles requiring active dodge & parry skill
const MONSTER_DIFFICULTY_SCALE = 1.5; // +200% path monster strength & firing rate (3.0x of 0.5)
const HERO_PROJECTILE_DMG_MULT = 1.15;
const HERO_PROJECTILE_SPEED_MULT = 1.1;
const HERO_FIRE_RATE_MULT = 0.92;

export function CupheadCanvasEngine({
  game,
  levelIndex,
  language,
  shotA,
  shotB,
  charm,
  heroStyle,
  monsterPack = 'mixed_legion',
  difficultyTier = 'regular',
  upgradeMode = 'auto',
  customDrops = [],
  startAtBoss = false,
  activeEvent = null,
  onClearEvent,
  onChangeHero,
  onChangeShotA,
  onChangeShotB,
  onChangeCharm,
  onChangeMonsterPack,
  onChangeDifficultyTier,
  onChangeUpgradeMode,
  onAddCustomDrop,
  onEditIn2DStudio,
  onSelectLevel,
  onLevelCleared,
  onExit,
}: CupheadCanvasEngineProps) {
  const isAr = language === 'ar';
  const level: CupheadLevelConfig = game.levels[levelIndex] ?? game.levels[0];
  const storyScenario = game.story ?? buildDefaultStoryForGame(game.title, heroStyle);
  const activeStoryBeat: CupheadStoryBeat | undefined =
    storyScenario.beats.find((b) => b.levelNumber === level.levelNumber) ??
    storyScenario.beats.find((b) => b.actNumber === level.actNumber) ??
    storyScenario.beats[0];

  const worldProfile = getWorldBiomeProfile(level.landmark);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeEventRef = useRef<CupheadEventSpec | null>(activeEvent);
  activeEventRef.current = activeEvent;
  const [countryArsenalAuto, setCountryArsenalAuto] = useState<boolean>(true);
  const [liveHero, setLiveHero] = useState<CupheadHeroStyle>(heroStyle);
  const resolvedEvent = activeEvent
    ? resolveEventStageProgression(activeEvent, level.levelNumber, liveHero)
    : null;
  const resolvedEventRef = useRef(resolvedEvent);
  resolvedEventRef.current = resolvedEvent;

  const initialArsenal = getLevelArsenal(level.levelNumber, level.landmark, heroStyle);
  const [liveShotA, setLiveShotA] = useState<CupheadShotType>(() => initialArsenal.shotA);
  const [liveShotB, setLiveShotB] = useState<CupheadShotType>(() => initialArsenal.shotB);
  const [liveCharm, setLiveCharm] = useState<CupheadCharmType>(() => initialArsenal.charm);
  const [livePack, setLivePack] = useState<CupheadMonsterPack>(monsterPack);
  const [liveDiff, setLiveDiff] = useState<CupheadDifficultyTier>(difficultyTier);
  const [liveUpgradeMode, setLiveUpgradeMode] = useState<CupheadUpgradeMode>(upgradeMode);
  const [pendingUpgrade, setPendingUpgrade] = useState<{
    source: 'coins' | 'shrine';
    weaponLevel: number;
    coins: number;
  } | null>(null);
  const upgradeModeRef = useRef<CupheadUpgradeMode>(liveUpgradeMode);
  upgradeModeRef.current = liveUpgradeMode;
  const pendingUpgradeRef = useRef<typeof pendingUpgrade>(pendingUpgrade);
  pendingUpgradeRef.current = pendingUpgrade;
  const customDropsRef = useRef<CupheadCustomDropSpec[]>(customDrops);
  customDropsRef.current = customDrops;
  const spawnDropQueueRef = useRef<('life_potion' | 'energy_potion' | 'upgrade_shrine')[]>([]);
  const upgradeActionRef = useRef<((choice: 'weapon' | 'life' | 'energy' | 'skip') => void) | null>(
    null
  );

  useEffect(() => setLiveHero(heroStyle), [heroStyle]);
  useEffect(() => {
    if (countryArsenalAuto) {
      const nextGear = getLevelArsenal(level.levelNumber, level.landmark, liveHero);
      setLiveShotA(nextGear.shotA);
      setLiveShotB(nextGear.shotB);
      setLiveCharm(nextGear.charm);
      setActiveSlot('A');
      onChangeShotA?.(nextGear.shotA);
      onChangeShotB?.(nextGear.shotB);
      onChangeCharm?.(nextGear.charm);
    } else {
      setLiveShotA(shotA);
      setLiveShotB(shotB);
      setLiveCharm(charm);
    }
  }, [level.levelNumber, level.landmark, liveHero, countryArsenalAuto]);
  useEffect(() => {
    if (!countryArsenalAuto) setLiveShotB(shotB);
  }, [shotB, countryArsenalAuto]);
  useEffect(() => setLivePack(monsterPack), [monsterPack]);
  useEffect(() => setLiveDiff(difficultyTier), [difficultyTier]);
  useEffect(() => setLiveUpgradeMode(upgradeMode), [upgradeMode]);

  const [activeSlot, setActiveSlot] = useState<'A' | 'B'>('A');
  const activeShot: CupheadShotType = activeSlot === 'A' ? liveShotA : liveShotB;
  const diffMult = CUPHEAD_DIFFICULTY_TIERS.find((d) => d.id === liveDiff)?.mult ?? 1.0;

  const [autoFire, setAutoFire] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [showCutscene, setShowCutscene] = useState(!startAtBoss);
  const [runNonce, setRunNonce] = useState(0);
  const checkpointResumeRef = useRef(false);
  const startAtBossRef = useRef(startAtBoss);
  startAtBossRef.current = startAtBoss;
  const warpToBossNowRef = useRef(false);
  const triggerBossWarpRef = useRef<(() => void) | null>(null);
  const triggerBossMoodRef = useRef<((mood: CupheadBossMood) => void) | null>(null);
  const grantShieldRef = useRef<(() => void) | null>(null);
  const jumpToShieldRef = useRef<(() => void) | null>(null);

  const maxHp = liveCharm === 'extra_heart' ? 4 : 3;
  const initialBossHp = Math.max(900, Math.round(level.maxHp * Math.min(1.25, diffMult) * BOSS_HP_SCALE));
  const [hud, setHud] = useState<{
    hp: number;
    maxHp: number;
    cards: number;
    bossHp: number;
    bossMaxHp: number;
    phase: 1 | 2 | 3;
    elapsedSec: number;
    parries: number;
    zone: 'course' | 'boss';
    progressPct: number;
    distanceM: number;
    totalDistanceM: number;
    checkpointReached: boolean;
    monstersLeft: number;
    monstersTotal: number;
    puzzlesSolved: number;
    puzzlesTotal: number;
    relicBoostSec: number;
    energyBoostSec: number;
    weaponLevel: number;
    nextCoinTarget: number;
    coinsPicked: number;
    shieldReady: boolean;
    bonusShields: number;
    status: 'playing' | 'won' | 'lost';
    rank: 'A+' | 'A' | 'B' | 'C';
  }>({
    hp: maxHp,
    maxHp,
    cards: 1,
    bossHp: initialBossHp,
    bossMaxHp: initialBossHp,
    phase: 1,
    elapsedSec: 0,
    parries: 0,
    zone: 'course',
    progressPct: 0,
    distanceM: 0,
    totalDistanceM: 4300,
    checkpointReached: false,
    monstersLeft: 0,
    monstersTotal: 0,
    puzzlesSolved: 0,
    puzzlesTotal: 2,
    relicBoostSec: 0,
    energyBoostSec: 0,
    weaponLevel: 1,
    nextCoinTarget: 5,
    coinsPicked: 0,
    shieldReady: liveCharm === 'twin_shield',
    bonusShields: 0,
    status: 'playing',
    rank: 'A',
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const virtualInputRef = useRef({
    left: false,
    right: false,
    jump: false,
    dash: false,
    ex: false,
    duck: false,
  });
  const shotRef = useRef<CupheadShotType>(activeShot);
  shotRef.current = activeShot;
  const heroRef = useRef<CupheadHeroStyle>(liveHero);
  heroRef.current = liveHero;
  const charmRef = useRef<CupheadCharmType>(liveCharm);
  charmRef.current = liveCharm;
  const autoFireRef = useRef(autoFire);
  autoFireRef.current = autoFire;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const cutsceneRef = useRef(showCutscene);
  cutsceneRef.current = showCutscene;

  const onLevelClearedRef = useRef(onLevelCleared);
  onLevelClearedRef.current = onLevelCleared;

  useEffect(() => {
    checkpointResumeRef.current = false;
    setShowCutscene(!startAtBossRef.current);
    setPaused(false);
    setPendingUpgrade(null);
    setHud((prev) => ({ ...prev, status: 'playing' }));
  }, [levelIndex, game.id]);

  const triggerRestart = useCallback((fromCheckpoint = false) => {
    checkpointResumeRef.current = fromCheckpoint;
    warpToBossNowRef.current = false;
    setPaused(false);
    setShowCutscene(false);
    setRunNonce((n) => n + 1);
  }, []);

  const triggerEvalJumpToBoss = useCallback(() => {
    setPaused(false);
    setShowCutscene(false);
    setPendingUpgrade(null);
    if (triggerBossWarpRef.current) {
      triggerBossWarpRef.current();
    } else {
      warpToBossNowRef.current = true;
      setRunNonce((n) => n + 1);
    }
  }, []);

  const triggerEvalMood = useCallback(
    (mood: CupheadBossMood) => {
      if (triggerBossMoodRef.current) {
        triggerBossMoodRef.current(mood);
      } else {
        triggerEvalJumpToBoss();
      }
    },
    [triggerEvalJumpToBoss]
  );

  const triggerEvalGrantShield = useCallback(() => {
    setPaused(false);
    setShowCutscene(false);
    if (grantShieldRef.current) {
      grantShieldRef.current();
    }
  }, []);

  const triggerEvalJumpToShield = useCallback(() => {
    setPaused(false);
    setShowCutscene(false);
    if (jumpToShieldRef.current) {
      jumpToShieldRef.current();
    }
  }, []);

  // Audio Music Lifecycle
  useEffect(() => {
    const musicSpec = resolvedEvent
      ? getEventMusicSpec(resolvedEvent.soundTheme)
      : level.music;
    startLevelMusic(musicSpec, soundOn && !paused && !showCutscene);
    return () => stopLevelMusic();
  }, [level, resolvedEvent, soundOn, paused, showCutscene, runNonce]);

  // Keyboard Listeners
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) ||
        e.key === ' '
      ) {
        e.preventDefault();
      }
      keysRef.current[e.code] = true;
      keysRef.current[e.key.toLowerCase()] = true;
      if (e.code === 'Tab' || e.code === 'KeyQ' || e.key.toLowerCase() === 'q') {
        e.preventDefault();
        setActiveSlot((s) => (s === 'A' ? 'B' : 'A'));
      }
      if (e.code === 'Escape') {
        if (cutsceneRef.current) {
          setShowCutscene(false);
        } else {
          setPaused((p) => !p);
        }
      }
      if (e.code === 'Enter' && cutsceneRef.current) {
        setShowCutscene(false);
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      keysRef.current[e.key.toLowerCase()] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  // Main 60fps Full-Course + Boss Engine Loop
  useEffect(() => {
    const course = buildCourseForLevel(level, {
      monsterPack: livePack,
      difficultyMult: diffMult,
    });
    const resumeAtCheckpoint = checkpointResumeRef.current;
    checkpointResumeRef.current = false;
    const enterBossDirectly = startAtBossRef.current || warpToBossNowRef.current;
    warpToBossNowRef.current = false;

    const startHp = charmRef.current === 'extra_heart' ? 4 : 3;
    const startX = enterBossDirectly
      ? course.arenaLeftX + 120
      : resumeAtCheckpoint
        ? course.checkpointX
        : 120;

    const player = {
      x: startX,
      y: FLOOR_Y,
      lastSafeX: startX,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      onGround: true,
      hp: startHp,
      maxHp: startHp,
      bonusMaxHp: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      jumpPressedPrev: false,
      exPressedPrev: false,
      cards: resumeAtCheckpoint ? 2.0 : 1.0,
      parries: 0,
      coinsPicked: 0,
      killCount: 0,
      shieldReady: charmRef.current === 'twin_shield',
      bonusShields: 0,
      shieldCooldown: 0,
      relicBoostTimer: 0,
      energyBoostTimer: 0,
      weaponLevel: 1,
      nextCoinThresholdIdx: 0,
      fireTimer: 0,
      dustTimer: 0,
      sugarParryReady: charmRef.current === 'parry_sugar',
    };
    const COIN_MILESTONES = [5, 12, 20];

    const bossVisualScale = Math.max(level.bossScale ?? 0, getBossVisualScale(level.levelNumber));
    const bossHitRadius = Math.round(48 * bossVisualScale);
    // Ground colossal 1.85x–3.15x bosses cleanly above FLOOR_Y while keeping hats/crowns visible in-frame
    const bossBaseY = Math.max(198, Math.min(FLOOR_Y - 122, FLOOR_Y - Math.round(52 * bossVisualScale + 14)));
    // Match hero stage power curve to boss HP scaling (2.0x Lv 1-20, 1.18x Lv 21-40) so every single stage is fairly beatable
    const stageIdx = Math.max(0, level.levelNumber - 1);
    const stagePowerMult =
      stageIdx <= 19
        ? Math.pow(2.0, stageIdx)
        : Math.pow(2.0, 19) * Math.pow(1.18, stageIdx - 19);

    const bossMaxHp = Math.max(900, Math.round(level.maxHp * Math.min(1.25, diffMult) * BOSS_HP_SCALE));
    const bossXAnchor = course.worldLength - Math.max(210, Math.round(68 * bossVisualScale + 52));
    const boss = {
      x: bossXAnchor,
      y: bossBaseY,
      baseY: bossBaseY,
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      phase: 1 as 1 | 2 | 3,
      hitFlash: 0,
      attackTimer: 2400, // 2.4s grace window before first boss attack (units: ms!)
      chargeVx: 0,
      chargeTimer: 0,
      laserTimer: 0,
      laserY: FLOOR_Y - 95,
      laughTimer: 0,
      nextLaughIn: 5.5,
      mood: 'evil' as CupheadBossMood,
      moodTimer: 0,
      nextMoodIn: 4.5,
      moodCursor: 0,
      lastScreamHpPct: 1.0,
    };

    // Clone mutable course runtime entities
    const platforms = course.platforms.map((pl) => ({
      ...pl,
      baseX: pl.x,
      baseY: pl.y,
      curX: pl.x,
      curY: pl.y,
      prevX: pl.x,
    }));

    const hazards = course.hazards.map((hz) => ({ ...hz }));
    const disabledHazards = new Set<string>();
    const puzzles = (course.puzzles ?? []).map((pz) => ({
      ...pz,
      solved: resumeAtCheckpoint && pz.gateX < course.checkpointX,
      nodes: pz.nodes.map((n) => ({
        ...n,
        activated: resumeAtCheckpoint && pz.gateX < course.checkpointX,
      })),
    }));
    const puzzlesTotal = puzzles.length;

    let crates: CupheadCourseCrate[] = course.crates.map((c) => ({ ...c }));
    let monsters: (CupheadPathMonster & {
      dir: 1 | -1;
      hitFlash: number;
      roared: boolean;
      timer: number;
      deathTimer: number;
    })[] = course.monsters
      .filter((m) => !resumeAtCheckpoint || m.x > course.checkpointX - 60)
      .map((m, idx) => {
        const scaledHp = Math.max(10, Math.round(m.hp * MONSTER_DIFFICULTY_SCALE));
        const scaledMaxHp = Math.max(scaledHp, Math.round((m.maxHp ?? m.hp) * MONSTER_DIFFICULTY_SCALE));
        return {
          ...m,
          hp: scaledHp,
          maxHp: scaledMaxHp,
          shootCooldown: (m.shootCooldown ?? 1.8) / MONSTER_DIFFICULTY_SCALE,
          dir: (idx % 2 === 0 ? -1 : 1) as 1 | -1,
          hitFlash: 0,
          roared: false,
          timer: 0.9 + (idx % 3) * 0.65,
          deathTimer: 0,
        };
      });
    const monstersTotal = course.monsters.length;

    const pickups: (CupheadCoursePickup & { collected: boolean; respawnTimer: number })[] = [
      ...course.pickups.map((pk) => ({
        ...pk,
        collected: resumeAtCheckpoint && pk.x < course.checkpointX,
        respawnTimer: 0,
      })),
      ...customDropsRef.current.map((cd) => ({
        id: cd.id,
        kind: cd.kind,
        x: Math.round(
          Math.max(180, Math.min(course.arenaLeftX - 80, course.worldLength * cd.xOffsetPct))
        ),
        y: FLOOR_Y - (cd.kind === 'upgrade_shrine' ? 46 : 42),
        collected: false,
        respawnTimer: 0,
      })),
      {
        id: 'course_shield_early',
        kind: 'shield_orb',
        x: Math.round(course.bossGateX * 0.28),
        y: FLOOR_Y - 56,
        collected: resumeAtCheckpoint && course.bossGateX * 0.28 < course.checkpointX,
        respawnTimer: 0,
      },
      {
        id: 'course_shield_late',
        kind: 'shield_orb',
        x: Math.round(course.bossGateX * 0.68),
        y: FLOOR_Y - 56,
        collected: resumeAtCheckpoint && course.bossGateX * 0.68 < course.checkpointX,
        respawnTimer: 0,
      },
      {
        id: 'boss_arena_shield',
        kind: 'shield_orb',
        x: course.arenaLeftX + 195,
        y: FLOOR_Y - 56,
        collected: false,
        respawnTimer: 0,
      },
      {
        id: 'boss_arena_heart',
        kind: 'heart',
        x: course.arenaLeftX + 115,
        y: FLOOR_Y - 56,
        collected: false,
        respawnTimer: 0,
      },
    ];

    // Precompute solid ground spans ONCE for 60 FPS performance across 10x marathon worlds
    const sortedPitsOnce = [...course.pits].sort((a, b) => a.x - b.x);
    const groundSpansOnce: { start: number; end: number }[] = [];
    {
      let cursor = 0;
      for (const pit of sortedPitsOnce) {
        if (pit.x > cursor) groundSpansOnce.push({ start: cursor, end: pit.x });
        cursor = Math.max(cursor, pit.x + pit.w);
      }
      if (cursor < course.worldLength) groundSpansOnce.push({ start: cursor, end: course.worldLength });
    }

    let bullets: PlayerBullet[] = [];
    let enemyProj: EnemyProjectile[] = [];
    let particles: ParticleFx[] = [];
    let rings: ShockwaveRingFx[] = [];
    let popups: FloatingTextFx[] = [];

    let camX = enterBossDirectly
      ? course.arenaLeftX
      : Math.max(0, Math.min(course.arenaLeftX, startX - STAGE_W * 0.34));
    let zone: 'course' | 'boss' = enterBossDirectly ? 'boss' : 'course';
    let checkpointReached = resumeAtCheckpoint || enterBossDirectly;
    let bossBannerTimer = enterBossDirectly ? 2.4 : 0;
    let nextProjId = 1;
    let elapsed = 0;
    let shakeTimer = 0;
    let status: 'playing' | 'won' | 'lost' = 'playing';
    let victoryTriggered = false;
    let hudSyncTimer = 0;
    let lastTime = performance.now();
    let rafId = 0;

    if (enterBossDirectly) {
      boss.laughTimer = 2.6;
      boss.nextLaughIn = 6.0;
      boss.mood = 'laugh';
      boss.moodTimer = 2.6;
      boss.nextMoodIn = 4.2;
    }

    setHud({
      hp: startHp,
      maxHp: startHp,
      cards: Math.floor(player.cards),
      bossHp: bossMaxHp,
      bossMaxHp,
      phase: 1,
      elapsedSec: 0,
      parries: 0,
      zone,
      progressPct: enterBossDirectly ? 100 : Math.round((startX / course.bossGateX) * 100),
      distanceM: enterBossDirectly ? Math.round(course.bossGateX / 10) : Math.round(startX / 10),
      totalDistanceM: Math.round(course.bossGateX / 10),
      checkpointReached,
      monstersLeft: monsters.length,
      monstersTotal,
      puzzlesSolved: puzzles.filter((pz) => pz.solved).length,
      puzzlesTotal,
      relicBoostSec: 0,
      energyBoostSec: 0,
      weaponLevel: 1,
      nextCoinTarget: COIN_MILESTONES[0],
      coinsPicked: 0,
      shieldReady: player.shieldReady,
      bonusShields: player.bonusShields,
      status: 'playing',
      rank: 'A',
    });

    const spawnBurst = (cx: number, cy: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 60 + Math.random() * 220;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          radius: 3 + Math.random() * 4.5,
          color,
          life: 0.45,
          maxLife: 0.45,
        });
      }
    };

    const spawnRing = (cx: number, cy: number, color: string, maxRadius = 68) => {
      rings.push({
        x: cx,
        y: cy,
        radius: 8,
        maxRadius,
        color,
        life: 0.35,
        maxLife: 0.35,
      });
    };

    const spawnPopup = (x: number, y: number, text: string, color: string) => {
      popups.push({ x, y, vy: -50, text, color, life: 0.9, maxLife: 0.9 });
    };

    // Owner-only evaluation warp handler (lives outside the game canvas & never exported)
    triggerBossWarpRef.current = () => {
      if (status !== 'playing') {
        warpToBossNowRef.current = true;
        setRunNonce((n) => n + 1);
        return;
      }
      zone = 'boss';
      checkpointReached = true;
      player.x = course.arenaLeftX + 120;
      player.y = FLOOR_Y;
      player.lastSafeX = player.x;
      player.vx = 0;
      player.vy = 0;
      player.onGround = true;
      player.hp = player.maxHp;
      player.invulnTimer = 1.2;
      camX = course.arenaLeftX;
      bossBannerTimer = 2.4;
      boss.laughTimer = 2.6;
      boss.nextLaughIn = 6.0;
      boss.mood = 'laugh';
      boss.moodTimer = 2.6;
      boss.nextMoodIn = 4.2;
      boss.attackTimer = 2400; // 2.4s grace period after warping directly to boss
      enemyProj = [];
      spawnRing(boss.x, boss.y, '#EF4444', 145);
      const activeBossTitle = activeEventRef.current
        ? isAr
          ? activeEventRef.current.bossNameAr || level.bossNameAr
          : activeEventRef.current.bossName || level.bossName
        : isAr
          ? level.bossNameAr
          : level.bossName;
      spawnPopup(
        course.arenaLeftX + STAGE_W * 0.5,
        164,
        isAr ? `معاينة التقييم: ${activeBossTitle}!` : `EVAL WARP: ${activeBossTitle.toUpperCase()}!`,
        '#FDE047'
      );
      if (soundRef.current) {
        playWarHornSfx(soundRef.current);
        if (resolvedEventRef.current) {
          playEventBossSfx(resolvedEventRef.current.soundTheme, 'laugh', soundRef.current);
        } else {
          playEvilBossLaughSfx(soundRef.current);
        }
      }
    };

    const setBossMood = (newMood: CupheadBossMood, duration: number, playAudio = true) => {
      boss.mood = newMood;
      boss.moodTimer = duration;
      if (newMood === 'laugh') boss.laughTimer = Math.max(boss.laughTimer, duration);
      if (newMood === 'scream') {
        shakeTimer = Math.max(shakeTimer, 0.28);
        spawnRing(boss.x, boss.y - 12, '#FB7185', 140);
        spawnPopup(
          boss.x - 42,
          Math.max(82, boss.y - 54 * bossVisualScale * 0.55),
          isAr ? 'آآآآآه! صرخة!' : 'AAARGH! SCREAM!',
          '#FB7185'
        );
        if (playAudio && soundRef.current) {
          if (resolvedEventRef.current) {
            playEventBossSfx(resolvedEventRef.current.soundTheme, 'scream', soundRef.current);
          } else {
            playBossScreamSfx(soundRef.current);
          }
        }
      } else if (newMood === 'rage') {
        shakeTimer = Math.max(shakeTimer, 0.34);
        spawnBurst(boss.x, boss.y - 16, '#FF4500', 22);
        spawnRing(boss.x, boss.y, '#FF4500', 155);
        spawnPopup(
          boss.x - 42,
          Math.max(82, boss.y - 54 * bossVisualScale * 0.55),
          isAr ? 'غرررر! غضب!' : 'GRRRR! RAGE!',
          '#FF4500'
        );
        if (playAudio && soundRef.current) {
          if (resolvedEventRef.current) {
            playEventBossSfx(resolvedEventRef.current.soundTheme, 'rage', soundRef.current);
          } else {
            playBossRageRoarSfx(soundRef.current);
          }
        }
      } else if (newMood === 'laugh') {
        spawnPopup(
          boss.x - 42,
          Math.max(82, boss.y - 54 * bossVisualScale * 0.55),
          isAr ? 'ها! ها! ها!' : 'HA! HA! HA!',
          '#FEF08A'
        );
        if (playAudio && soundRef.current) {
          if (resolvedEventRef.current) {
            playEventBossSfx(resolvedEventRef.current.soundTheme, 'laugh', soundRef.current);
          } else {
            playEvilBossLaughSfx(soundRef.current);
          }
        }
      }
    };

    triggerBossMoodRef.current = (mood: CupheadBossMood) => {
      if (zone !== 'boss' && triggerBossWarpRef.current) {
        triggerBossWarpRef.current();
      }
      setBossMood(mood, mood === 'evil' ? 0.5 : 2.6, true);
      boss.nextMoodIn = 5.0;
    };

    grantShieldRef.current = () => {
      player.bonusShields = Math.min(3, player.bonusShields + 1);
      spawnBurst(player.x, player.y - 30, '#38BDF8', 22);
      spawnRing(player.x, player.y - 30, '#67E8F9', 74);
      spawnPopup(
        player.x,
        player.y - 58,
        isAr ? `درع اختبار! (+1) ×${player.bonusShields}` : `TEST SHIELD! (+1) ×${player.bonusShields}`,
        '#38BDF8'
      );
      if (soundRef.current) playLevelSfx('collect', soundRef.current);
      setHud((prev) => ({
        ...prev,
        bonusShields: player.bonusShields,
      }));
    };

    jumpToShieldRef.current = () => {
      const targetShield =
        pickups.find((p) => p.kind === 'shield_orb' && !p.collected) ??
        pickups.find((p) => p.kind === 'shield_orb');
      if (targetShield) {
        targetShield.collected = false;
        targetShield.respawnTimer = 0;
        player.x = Math.max(80, targetShield.x - 56);
        player.y = FLOOR_Y;
        player.vx = 0;
        player.vy = 0;
        player.onGround = true;
        player.invulnTimer = 1.1;
        camX = Math.max(0, Math.min(course.arenaLeftX, player.x - STAGE_W * 0.35));
        spawnRing(targetShield.x, targetShield.y, '#38BDF8', 70);
        spawnPopup(
          targetShield.x,
          targetShield.y - 42,
          isAr ? 'الدرع أمامك للتجربة!' : 'SHIELD AHEAD!',
          '#38BDF8'
        );
      }
    };

    const computeRank = (hpLeft: number, timeSec: number, parryCount: number): 'A+' | 'A' | 'B' | 'C' => {
      if (hpLeft >= startHp && parryCount >= 3 && timeSec < 115) return 'A+';
      if (hpLeft >= 2 && parryCount >= 1 && timeSec < 155) return 'A';
      if (hpLeft >= 1) return 'B';
      return 'C';
    };

    const isOverPit = (px: number) =>
      course.pits.find((pit) => px > pit.x + 12 && px < pit.x + pit.w - 12);

    const applyUpgradeChoice = (choice: 'weapon' | 'life' | 'energy' | 'skip') => {
      if (choice === 'weapon') {
        if (player.weaponLevel < 4) {
          player.weaponLevel += 1;
          spawnBurst(player.x, player.y - 38, '#FACC15', 22);
          spawnRing(player.x, player.y - 38, '#FEF08A', 84);
          spawnPopup(
            player.x,
            player.y - 68,
            isAr ? `ترقية السلاح إلى Lv.${player.weaponLevel}! ▲` : `WEAPON UPGRADED Lv.${player.weaponLevel}! ▲`,
            '#FACC15'
          );
        } else {
          player.cards = Math.min(5, player.cards + 2.0);
          spawnPopup(
            player.x,
            player.y - 68,
            isAr ? 'أقصى مستوى! +2 EX ★' : 'MAX LEVEL! +2 EX ★',
            '#FACC15'
          );
        }
        if (soundRef.current) playBattleCheerSfx(soundRef.current);
      } else if (choice === 'life') {
        player.bonusMaxHp = Math.min(3, player.bonusMaxHp + 1);
        const baseCap = charmRef.current === 'extra_heart' ? 4 : 3;
        player.maxHp = baseCap + player.bonusMaxHp;
        player.hp = Math.min(player.maxHp, player.hp + 2);
        spawnBurst(player.x, player.y - 36, '#EF4444', 20);
        spawnRing(player.x, player.y - 36, '#FCA5A5', 74);
        spawnPopup(
          player.x,
          player.y - 66,
          isAr ? '+1 أقصى عمر + شفاء ♥' : '+1 MAX LIFE & HEAL ♥',
          '#F87171'
        );
        if (soundRef.current) playBattleCheerSfx(soundRef.current);
      } else if (choice === 'energy') {
        player.energyBoostTimer = 12;
        player.cards = Math.min(5, player.cards + 2.0);
        spawnBurst(player.x, player.y - 36, '#06B6D4', 20);
        spawnRing(player.x, player.y - 36, '#67E8F9', 76);
        spawnPopup(
          player.x,
          player.y - 66,
          isAr ? 'طاقة قصوى +2 EX ⚡' : 'ENERGY SURGE +2 EX ⚡',
          '#22D3EE'
        );
        if (soundRef.current) playBattleCheerSfx(soundRef.current);
      }
      setPendingUpgrade(null);
      pendingUpgradeRef.current = null;
    };
    upgradeActionRef.current = applyUpgradeChoice;

    const triggerUpgradeEvent = (source: 'coins' | 'shrine') => {
      if (upgradeModeRef.current === 'auto') {
        applyUpgradeChoice('weapon');
      } else {
        const nextPending = {
          source,
          weaponLevel: player.weaponLevel,
          coins: player.coinsPicked,
        };
        pendingUpgradeRef.current = nextPending;
        setPendingUpgrade(nextPending);
        if (soundRef.current) playLevelSfx('collect', soundRef.current);
      }
    };

    const stepSimulation = (dt: number) => {
      if (pausedRef.current || cutsceneRef.current || pendingUpgradeRef.current || status !== 'playing') return;
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (bossBannerTimer > 0) bossBannerTimer = Math.max(0, bossBannerTimer - dt);

      // Process any live-added potions or upgrade shrines spawned from the toolbar
      while (spawnDropQueueRef.current.length > 0) {
        const kind = spawnDropQueueRef.current.shift()!;
        const dropX = Math.min(course.worldLength - 260, player.x + player.facing * 92);
        const dropY = FLOOR_Y - (kind === 'upgrade_shrine' ? 46 : 42);
        pickups.push({
          id: `live-drop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind,
          x: dropX,
          y: dropY,
          collected: false,
          respawnTimer: 0,
        });
        spawnRing(dropX, dropY, kind === 'life_potion' ? '#EF4444' : kind === 'energy_potion' ? '#06B6D4' : '#FACC15', 56);
        spawnPopup(
          dropX,
          dropY - 26,
          kind === 'life_potion'
            ? isAr
              ? 'مشروب العمر!'
              : 'LIFE ELIXIR!'
            : kind === 'energy_potion'
              ? isAr
                ? 'مشروب الطاقة!'
                : 'ENERGY DRINK!'
              : isAr
                ? 'محطة ترقية!'
                : 'UPGRADE SHRINE!',
          kind === 'life_potion' ? '#FCA5A5' : kind === 'energy_potion' ? '#67E8F9' : '#FDE047'
        );
      }

      elapsed += dt;
      const keys = keysRef.current;
      const vInput = virtualInputRef.current;

      const moveLeft = keys['ArrowLeft'] || keys['KeyA'] || keys['a'] || vInput.left;
      const moveRight = keys['ArrowRight'] || keys['KeyD'] || keys['d'] || vInput.right;
      const aimUp = Boolean(keys['ArrowUp'] || keys['KeyW'] || keys['w']);
      const ducking = Boolean(
        (keys['ArrowDown'] || keys['KeyS'] || keys['s'] || vInput.duck) && player.onGround
      );
      const jumpDown = Boolean(
        keys['Space'] || keys['ArrowUp'] || keys['KeyW'] || keys['w'] || vInput.jump
      );
      const dashDown = Boolean(
        keys['ShiftLeft'] || keys['KeyK'] || keys['KeyX'] || keys['k'] || keys['x'] || vInput.dash
      );
      const shootDown = Boolean(
        autoFireRef.current || keys['KeyJ'] || keys['KeyZ'] || keys['j'] || keys['z']
      );
      const exDown = Boolean(keys['KeyL'] || keys['KeyV'] || keys['l'] || keys['v'] || vInput.ex);

      const activeCharm = charmRef.current;
      const desiredMaxHp = (activeCharm === 'extra_heart' ? 4 : 3) + player.bonusMaxHp;
      if (player.maxHp !== desiredMaxHp) {
        const diff = desiredMaxHp - player.maxHp;
        player.maxHp = desiredMaxHp;
        if (diff > 0) player.hp = Math.min(desiredMaxHp, player.hp + diff);
        else player.hp = Math.min(desiredMaxHp, player.hp);
      }

      if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
      if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);

      if (activeCharm === 'twin_shield') {
        if (!player.shieldReady) {
          if (player.shieldCooldown <= 0) {
            player.shieldReady = true;
          } else {
            player.shieldCooldown = Math.max(0, player.shieldCooldown - dt);
            if (player.shieldCooldown <= 0) {
              player.shieldReady = true;
              spawnRing(player.x, player.y - 30, '#38BDF8', 48);
              spawnPopup(player.x, player.y - 54, isAr ? 'الدرع جاهز!' : 'SHIELD READY!', '#38BDF8');
            }
          }
        }
      } else {
        player.shieldReady = false;
      }

      // Update moving platforms
      for (const pl of platforms) {
        pl.prevX = pl.curX;
        if (pl.kind === 'moving') {
          const spd = pl.moveSpeed ?? 1.5;
          if (pl.moveRangeX) pl.curX = pl.baseX + Math.sin(elapsed * spd) * pl.moveRangeX;
          if (pl.moveRangeY) pl.curY = pl.baseY + Math.sin(elapsed * spd) * pl.moveRangeY;
        }
      }

      const damagePlayer = (label = 'OUCH! -1 ♥') => {
        if (player.invulnTimer > 0 || status !== 'playing') return;
        const pyHit = ducking ? player.y - 16 : player.y - 32;
        if (player.bonusShields > 0) {
          player.bonusShields = Math.max(0, player.bonusShields - 1);
          player.invulnTimer = 0.9;
          shakeTimer = Math.max(shakeTimer, 0.16);
          spawnBurst(player.x, pyHit, '#38BDF8', 18);
          spawnRing(player.x, pyHit, '#67E8F9', 64);
          spawnPopup(
            player.x,
            pyHit - 24,
            isAr ? 'صد الدرع!' : 'SHIELD BLOCKED!',
            '#38BDF8'
          );
          if (soundRef.current) playLevelSfx('collect', soundRef.current);
          return;
        }
        if (charmRef.current === 'twin_shield' && player.shieldReady) {
          player.shieldReady = false;
          player.shieldCooldown = 18;
          player.invulnTimer = 0.85;
          shakeTimer = Math.max(shakeTimer, 0.16);
          spawnBurst(player.x, pyHit, '#38BDF8', 16);
          spawnRing(player.x, pyHit, '#67E8F9', 62);
          spawnPopup(player.x, pyHit - 24, isAr ? 'صد الدرع!' : 'SHIELD SAVED!', '#38BDF8');
          if (soundRef.current) playLevelSfx('collect', soundRef.current);
          return;
        }
        player.hp = Math.max(0, player.hp - 1);
        player.invulnTimer = 1.45;
        shakeTimer = Math.max(shakeTimer, 0.28);
        spawnBurst(player.x, pyHit, '#EF4444', 18);
        spawnRing(player.x, pyHit, '#EF4444', 52);
        spawnPopup(player.x, pyHit - 24, label, '#EF4444');
        if (soundRef.current) playLevelSfx('hurt', soundRef.current);
        if (player.hp <= 0) {
          status = 'lost';
          if (soundRef.current) playExplosionSfx(soundRef.current, 'big');
        }
      };

      // Dash initiation
      if (dashDown && player.dashCooldown <= 0 && player.dashTimer <= 0) {
        player.dashTimer = 0.19;
        player.dashCooldown = 0.52;
        if (activeCharm === 'smoke_dash') {
          player.invulnTimer = Math.max(player.invulnTimer, 0.25);
        }
        spawnBurst(player.x, player.y - 24, '#E2E8F0', 10);
        spawnRing(player.x, player.y - 24, '#BAE6FD', 42);
        if (soundRef.current) playLevelSfx('jump', soundRef.current);
      }

      if (player.dashTimer > 0) {
        player.dashTimer -= dt;
        player.vx = player.facing * 650;
        player.vy = 0;
        player.x += player.vx * dt;
      } else {
        const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        if (moveDir !== 0) player.facing = moveDir > 0 ? 1 : -1;
        const aimLock = Boolean(keys['KeyC'] || keys['c']);
        const baseRunSpeed = activeCharm === 'turbo_boots' ? 390 : 320;
        const runSpeed = player.energyBoostTimer > 0 ? Math.round(baseRunSpeed * 1.24) : baseRunSpeed;
        player.vx = aimLock ? 0 : ducking ? moveDir * 100 : moveDir * runSpeed;

        // Footstep dust particles while running on ground
        if (player.onGround && Math.abs(player.vx) > 80) {
          player.dustTimer -= dt;
          if (player.dustTimer <= 0) {
            player.dustTimer = 0.14;
            particles.push({
              x: player.x - player.facing * 8,
              y: player.y - 2,
              vx: -player.facing * 38,
              vy: -18 - Math.random() * 20,
              radius: 3 + Math.random() * 2.5,
              color: 'rgba(255,253,245,0.65)',
              life: 0.28,
              maxLife: 0.28,
            });
          }
        }

        const justPressedJump = jumpDown && !player.jumpPressedPrev;
        if (player.onGround && jumpDown) {
          player.vy = activeCharm === 'turbo_boots' ? -685 : -610;
          player.onGround = false;
          player.sugarParryReady = activeCharm === 'parry_sugar';
          spawnBurst(player.x, player.y - 2, '#FFFBEB', 6);
          if (soundRef.current) playLevelSfx('jump', soundRef.current);
        } else if (!player.onGround && (justPressedJump || player.sugarParryReady)) {
          // 1) Check pink projectile parry
          const parryIdx = enemyProj.findIndex(
            (pr) => pr.pink && Math.hypot(pr.x - player.x, pr.y - (player.y - 24)) < 56
          );
          if (parryIdx >= 0) {
            const parried = enemyProj[parryIdx];
            enemyProj.splice(parryIdx, 1);
            player.vy = -520;
            player.cards = Math.min(5, player.cards + 1.0);
            player.parries += 1;
            player.sugarParryReady = false;
            spawnBurst(parried.x, parried.y, '#EC4899', 16);
            spawnRing(parried.x, parried.y, '#F472B6', 58);
            spawnPopup(parried.x, parried.y - 16, 'PARRY! +1 ★', '#F472B6');
            if (soundRef.current) playLevelSfx('collect', soundRef.current);
          } else {
            // 2) Check Pink Parry Bell pickup in midair
            const bell = pickups.find(
              (pk) =>
                !pk.collected &&
                pk.kind === 'parry_bell' &&
                Math.hypot(pk.x - player.x, pk.y - (player.y - 24)) < 52
            );
            if (bell) {
              bell.collected = true;
              bell.respawnTimer = 2.4;
              player.vy = -560;
              player.cards = Math.min(5, player.cards + 1.0);
              player.parries += 1;
              player.sugarParryReady = false;
              spawnBurst(bell.x, bell.y, '#EC4899', 16);
              spawnRing(bell.x, bell.y, '#F472B6', 60);
              spawnPopup(bell.x, bell.y - 18, 'BELL PARRY! +1 ★', '#F472B6');
              if (soundRef.current) playLevelSfx('collect', soundRef.current);
            }
          }
        }

        const prevY = player.y;
        player.vy += 1480 * dt;
        player.x += player.vx * dt;
        player.y += player.vy * dt;

        let landed = false;
        if (player.vy >= 0 && !ducking) {
          for (const plat of platforms) {
            if (
              player.x >= plat.curX - 10 &&
              player.x <= plat.curX + plat.w + 10 &&
              prevY <= plat.curY + 8 &&
              player.y >= plat.curY
            ) {
              if (plat.kind === 'bouncy') {
                player.y = plat.curY;
                player.vy = -810;
                player.onGround = false;
                spawnBurst(player.x, plat.curY, '#38BDF8', 12);
                spawnRing(player.x, plat.curY, '#FACC15', 56);
                spawnPopup(player.x, plat.curY - 22, 'BOING!', '#38BDF8');
                if (soundRef.current) playLevelSfx('jump', soundRef.current);
              } else {
                player.y = plat.curY;
                player.vy = 0;
                player.onGround = true;
                player.x += plat.curX - plat.prevX;
              }
              landed = true;
              break;
            }
          }
        }

        const overPit = isOverPit(player.x);
        if (!landed && !overPit && player.y >= FLOOR_Y) {
          if (!player.onGround && prevY < FLOOR_Y - 12) {
            spawnBurst(player.x, FLOOR_Y, 'rgba(255,253,245,0.6)', 5);
          }
          player.y = FLOOR_Y;
          player.vy = 0;
          player.onGround = true;
          player.lastSafeX = Math.max(80, player.x);
        } else if (!landed && overPit && player.y > FLOOR_Y + 46) {
          // Fell into chasm / lava / water pit -> recover safely to ledge!
          spawnBurst(player.x, FLOOR_Y + 12, '#38BDF8', 18);
          if (soundRef.current) playExplosionSfx(soundRef.current, 'small');
          damagePlayer(isAr ? 'سقوط في الهاوية! -1 ♥' : 'PIT FALL! -1 ♥');
          player.x = Math.max(80, overPit.x - 42);
          player.y = FLOOR_Y - 20;
          player.vy = -220;
          player.onGround = false;
        }
      }

      player.jumpPressedPrev = jumpDown;

      // Clamp player X within current zone bounds and unsolved Puzzle Gates
      const minBound = zone === 'boss' ? course.arenaLeftX + 34 : 36;
      const maxBound = zone === 'boss' ? course.worldLength - 220 : course.worldLength - 220;
      player.x = Math.max(minBound, Math.min(maxBound, player.x));

      for (const pz of puzzles) {
        if (!pz.solved && Math.abs(pz.gateX - player.x) < 120 && player.x > pz.gateX - 18 && player.x < pz.gateX + 26) {
          player.x = pz.gateX - 18;
          if (Math.floor(elapsed * 2) % 2 === 0 && popups.length < 6) {
            spawnPopup(pz.gateX, FLOOR_Y - 225, isAr ? 'حل اللغز ١←٢←٣!' : 'HIT 1→2→3 TO UNLOCK!', '#FACC15');
          }
        }
      }

      // Checkpoint trigger
      if (!checkpointReached && player.x >= course.checkpointX) {
        checkpointReached = true;
        if (player.hp < player.maxHp) player.hp += 1;
        player.cards = Math.min(5, player.cards + 0.6);
        spawnBurst(course.checkpointX, FLOOR_Y - 70, '#22C55E', 24);
        spawnRing(course.checkpointX, FLOOR_Y - 60, '#86EFAC', 86);
        spawnPopup(
          course.checkpointX,
          FLOOR_Y - 112,
          isAr ? 'نقطة حفظ! +1 ♥' : 'CHECKPOINT! +1 ♥',
          '#4ADE80'
        );
        if (soundRef.current) playBattleCheerSfx(soundRef.current);
      }

      // Boss Arena Lock transition
      if (zone === 'course' && player.x >= course.bossGateX) {
        zone = 'boss';
        enemyProj = [];
        boss.attackTimer = Math.max(boss.attackTimer, 2400);
        bossBannerTimer = 2.4;
        boss.laughTimer = 2.6;
        boss.nextLaughIn = 6.0;
        boss.mood = 'laugh';
        boss.moodTimer = 2.6;
        boss.nextMoodIn = 4.2;
        shakeTimer = Math.max(shakeTimer, 0.32);
        spawnRing(boss.x, boss.y, '#EF4444', 145);
        const arenaBossTitle = activeEventRef.current
          ? isAr
            ? activeEventRef.current.bossNameAr || level.bossNameAr
            : activeEventRef.current.bossName || level.bossName
          : isAr
            ? level.bossNameAr
            : level.bossName;
        spawnPopup(
          course.arenaLeftX + STAGE_W * 0.5,
          172,
          isAr
            ? `ها! ها! ها! مواجهة ${arenaBossTitle}!`
            : `HA! HA! HA! ${arenaBossTitle.toUpperCase()}!`,
          '#FACC15'
        );
        if (soundRef.current) {
          playWarHornSfx(soundRef.current);
          if (resolvedEventRef.current) {
            playEventBossSfx(resolvedEventRef.current.soundTheme, 'laugh', soundRef.current);
          } else {
            playEvilBossLaughSfx(soundRef.current);
          }
        }
      }

      // Smooth Camera Follow or Arena Lock
      const targetCamX =
        zone === 'boss'
          ? course.arenaLeftX
          : Math.max(0, Math.min(course.arenaLeftX, player.x - STAGE_W * 0.34));
      camX += (targetCamX - camX) * Math.min(1, dt * 8.5);

      // Super EX Card Blast
      if (exDown && !player.exPressedPrev && player.cards >= 1) {
        const useSuperArt = player.cards >= 5;
        player.cards = useSuperArt ? 0 : player.cards - 1;
        bullets.push({
          x: player.x + player.facing * 24,
          y: player.y - 32,
          vx: player.facing * Math.round(780 * HERO_PROJECTILE_SPEED_MULT),
          vy: 0,
          damage: Math.round((useSuperArt ? 240 : 72) * stagePowerMult * HERO_PROJECTILE_DMG_MULT),
          color: useSuperArt ? '#FACC15' : '#38BDF8',
          radius: (useSuperArt ? 28 : 14) + 0.9,
          kind: 'ex',
          life: 1.5,
          pierce: useSuperArt ? 14 : 4,
        });
        shakeTimer = Math.max(shakeTimer, useSuperArt ? 0.32 : 0.16);
        spawnBurst(player.x + player.facing * 20, player.y - 32, '#FACC15', 16);
        spawnRing(player.x + player.facing * 20, player.y - 32, '#FEF08A', 64);
        spawnPopup(player.x + 24, player.y - 54, useSuperArt ? 'SUPER ART!' : 'EX BLAST!', '#FDE047');
        if (soundRef.current) playExplosionSfx(soundRef.current, useSuperArt ? 'mega' : 'big');
      }
      player.exPressedPrev = exDown;

      if (player.relicBoostTimer > 0) {
        player.relicBoostTimer = Math.max(0, player.relicBoostTimer - dt);
      }
      if (player.energyBoostTimer > 0) {
        player.energyBoostTimer = Math.max(0, player.energyBoostTimer - dt);
      }

      // Primary Weapon Fire (scaled by Weapon Upgrade Level Lv.1→4, Relic, Energy Drink & Hero Effectiveness Boost!)
      const weapon = CUPHEAD_WEAPONS.find((w) => w.id === shotRef.current) ?? CUPHEAD_WEAPONS[0];
      const wLv = player.weaponLevel;
      const dmgMult = wLv === 4 ? 2.0 : wLv === 3 ? 1.6 : wLv === 2 ? 1.28 : 1.0;
      const rateMult =
        (wLv === 4 ? 0.72 : wLv === 3 ? 0.8 : wLv === 2 ? 0.9 : 1.0) *
        (player.relicBoostTimer > 0 ? 0.68 : 1) *
        (player.energyBoostTimer > 0 ? 0.72 : 1) *
        HERO_FIRE_RATE_MULT;
      const upDmg = Math.round(weapon.damage * dmgMult * stagePowerMult * HERO_PROJECTILE_DMG_MULT);
      const upColor = wLv >= 4 ? '#FACC15' : weapon.color;
      const upRadBonus = (wLv - 1) * 1.2 + 0.9;

      player.fireTimer -= dt * 1000;
      if (shootDown && player.fireTimer <= 0 && elapsed > 0.5) {
        player.fireTimer = Math.max(50, Math.round(weapon.fireRateMs * rateMult));
        const muzzleX = player.x + player.facing * 20;
        const muzzleY = ducking ? player.y - 20 : aimUp ? player.y - 62 : player.y - 32;
        const baseVx = aimUp ? 0 : player.facing * Math.round(690 * HERO_PROJECTILE_SPEED_MULT);
        const baseVy = aimUp ? -Math.round(690 * HERO_PROJECTILE_SPEED_MULT) : 0;

        if (weapon.id === 'spread') {
          const angles =
            wLv >= 4
              ? [-0.52, -0.34, -0.17, 0, 0.17, 0.34, 0.52]
              : wLv >= 3
                ? [-0.42, -0.22, -0.08, 0.08, 0.22, 0.42]
                : [-0.36, -0.18, 0, 0.18, 0.36];
          angles.forEach((ang) => {
            const dir = aimUp ? -Math.PI / 2 + ang : player.facing === 1 ? ang : Math.PI + ang;
            bullets.push({
              x: muzzleX,
              y: muzzleY,
              vx: Math.cos(dir) * Math.round(620 * HERO_PROJECTILE_SPEED_MULT),
              vy: Math.sin(dir) * Math.round(620 * HERO_PROJECTILE_SPEED_MULT),
              damage: upDmg,
              color: upColor,
              radius: 5.5 + upRadBonus * 0.7,
              kind: 'spread',
              life: 0.52,
            });
          });
        } else if (weapon.id === 'lobber') {
          bullets.push({
            x: muzzleX,
            y: muzzleY,
            vx: player.facing * Math.round(390 * HERO_PROJECTILE_SPEED_MULT),
            vy: -Math.round(360 * HERO_PROJECTILE_SPEED_MULT),
            damage: upDmg,
            color: upColor,
            radius: 9 + upRadBonus,
            kind: 'lobber',
            life: 1.6,
          });
          if (wLv >= 3) {
            bullets.push({
              x: muzzleX,
              y: muzzleY - 8,
              vx: player.facing * Math.round(455 * HERO_PROJECTILE_SPEED_MULT),
              vy: -Math.round(430 * HERO_PROJECTILE_SPEED_MULT),
              damage: Math.round(upDmg * 0.75),
              color: '#FEF08A',
              radius: 7.5 + 0.6,
              kind: 'lobber',
              life: 1.5,
            });
          }
        } else if (weapon.id === 'laser_rail') {
          bullets.push({
            x: muzzleX,
            y: muzzleY,
            vx: aimUp ? 0 : player.facing * Math.round(980 * HERO_PROJECTILE_SPEED_MULT),
            vy: aimUp ? -Math.round(980 * HERO_PROJECTILE_SPEED_MULT) : 0,
            damage: upDmg,
            color: upColor,
            radius: 7 + upRadBonus,
            kind: 'laser_rail',
            life: 1.0,
            pierce: 4 + wLv,
          });
        } else if (weapon.id === 'plasma_mortar') {
          bullets.push({
            x: muzzleX,
            y: muzzleY,
            vx: aimUp ? 0 : player.facing * Math.round(430 * HERO_PROJECTILE_SPEED_MULT),
            vy: aimUp ? -Math.round(620 * HERO_PROJECTILE_SPEED_MULT) : -Math.round(240 * HERO_PROJECTILE_SPEED_MULT),
            damage: upDmg,
            color: upColor,
            radius: 11 + upRadBonus,
            kind: 'plasma_mortar',
            life: 1.5,
          });
          if (wLv >= 4) {
            bullets.push({
              x: muzzleX,
              y: muzzleY - 6,
              vx: aimUp ? 80 : player.facing * Math.round(500 * HERO_PROJECTILE_SPEED_MULT),
              vy: aimUp ? -Math.round(620 * HERO_PROJECTILE_SPEED_MULT) : -Math.round(320 * HERO_PROJECTILE_SPEED_MULT),
              damage: Math.round(upDmg * 0.7),
              color: '#FACC15',
              radius: 9 + 0.6,
              kind: 'plasma_mortar',
              life: 1.5,
            });
          }
        } else {
          bullets.push({
            x: muzzleX,
            y: muzzleY,
            vx: baseVx,
            vy: baseVy,
            damage: upDmg,
            color: upColor,
            radius: 6 + upRadBonus,
            kind: weapon.id,
            life: 1.4,
          });
          if (wLv >= 3) {
            bullets.push({
              x: muzzleX,
              y: muzzleY,
              vx: aimUp ? -115 : player.facing * Math.round(670 * HERO_PROJECTILE_SPEED_MULT),
              vy: aimUp ? -Math.round(660 * HERO_PROJECTILE_SPEED_MULT) : -115,
              damage: Math.round(upDmg * 0.65),
              color: upColor,
              radius: 5 + upRadBonus * 0.5,
              kind: weapon.id,
              life: 1.3,
            });
          }
          if (wLv >= 4) {
            bullets.push({
              x: muzzleX,
              y: muzzleY,
              vx: aimUp ? 115 : player.facing * Math.round(670 * HERO_PROJECTILE_SPEED_MULT),
              vy: aimUp ? -Math.round(660 * HERO_PROJECTILE_SPEED_MULT) : 115,
              damage: Math.round(upDmg * 0.65),
              color: '#FEF08A',
              radius: 5 + upRadBonus * 0.5,
              kind: weapon.id,
              life: 1.3,
            });
          }
        }
        if (soundRef.current) {
          if (resolvedEventRef.current) {
            playEventShootSfx(resolvedEventRef.current.soundTheme, soundRef.current);
          } else {
            playLevelSfx('shoot', soundRef.current);
          }
        }
      }

      // Pickups update & collection
      const playerHitY = ducking ? player.y - 16 : player.y - 32;
      for (const pk of pickups) {
        const isArenaRespawner = pk.id === 'boss_arena_shield' || pk.id === 'boss_arena_heart';
        if (pk.collected) {
          if (pk.kind === 'parry_bell' || (isArenaRespawner && zone === 'boss')) {
            if (pk.respawnTimer > 0) {
              pk.respawnTimer -= dt;
              if (pk.respawnTimer <= 0) pk.collected = false;
            }
          }
          continue;
        }
        if (Math.abs(pk.x - player.x) > 220) continue;
        const grabDist = pk.kind === 'upgrade_shrine' ? 42 : 36;
        if (pk.kind !== 'parry_bell' && Math.hypot(pk.x - player.x, pk.y - playerHitY) < grabDist) {
          pk.collected = true;
          if (pk.kind === 'coin') {
            player.coinsPicked += 1;
            player.cards = Math.min(5, player.cards + 0.25);
            spawnBurst(pk.x, pk.y, '#FACC15', 10);
            spawnPopup(pk.x, pk.y - 16, '+1 COIN', '#FDE047');
            if (soundRef.current) playLevelSfx('collect', soundRef.current);
            // Coin milestone weapon upgrades (5, 12, 20 coins)
            const target = COIN_MILESTONES[player.nextCoinThresholdIdx];
            if (target !== undefined && player.coinsPicked >= target) {
              player.nextCoinThresholdIdx += 1;
              triggerUpgradeEvent('coins');
            }
          } else if (pk.kind === 'heart') {
            player.hp = Math.min(player.maxHp, player.hp + 1);
            if (pk.id === 'boss_arena_heart') pk.respawnTimer = 16;
            spawnBurst(pk.x, pk.y, '#EF4444', 14);
            spawnRing(pk.x, pk.y, '#FCA5A5', 48);
            spawnPopup(pk.x, pk.y - 16, '+1 ♥ HEAL', '#F87171');
            if (soundRef.current) playBattleCheerSfx(soundRef.current);
          } else if (pk.kind === 'shield_orb') {
            player.bonusShields = Math.min(3, player.bonusShields + 1);
            if (pk.id === 'boss_arena_shield') pk.respawnTimer = 12;
            spawnBurst(pk.x, pk.y, '#38BDF8', 20);
            spawnRing(pk.x, pk.y, '#67E8F9', 72);
            spawnPopup(
              pk.x,
              pk.y - 22,
              isAr ? `درع واقي! +1 (×${player.bonusShields})` : `SHIELD +1 (×${player.bonusShields})`,
              '#38BDF8'
            );
            if (soundRef.current) playBattleCheerSfx(soundRef.current);
          } else if (pk.kind === 'life_potion') {
            player.bonusMaxHp = Math.min(3, player.bonusMaxHp + 1);
            const baseCap = charmRef.current === 'extra_heart' ? 4 : 3;
            player.maxHp = baseCap + player.bonusMaxHp;
            player.hp = Math.min(player.maxHp, player.hp + 2);
            spawnBurst(pk.x, pk.y, '#EF4444', 20);
            spawnRing(pk.x, pk.y, '#FCA5A5', 74);
            spawnPopup(
              pk.x,
              pk.y - 22,
              isAr ? 'مشروب العمر! +1 أقصى حياة ♥' : 'LIFE ELIXIR! +1 MAX HP ♥',
              '#FCA5A5'
            );
            if (soundRef.current) playBattleCheerSfx(soundRef.current);
          } else if (pk.kind === 'energy_potion') {
            player.energyBoostTimer = 12;
            player.cards = Math.min(5, player.cards + 2.0);
            spawnBurst(pk.x, pk.y, '#06B6D4', 22);
            spawnRing(pk.x, pk.y, '#67E8F9', 76);
            spawnPopup(
              pk.x,
              pk.y - 22,
              isAr ? 'مشروب الطاقة! +2 EX ⚡' : 'ENERGY DRINK! +2 EX ⚡',
              '#67E8F9'
            );
            if (soundRef.current) playBattleCheerSfx(soundRef.current);
          } else if (pk.kind === 'upgrade_shrine') {
            spawnBurst(pk.x, pk.y, '#FACC15', 24);
            spawnRing(pk.x, pk.y, '#FEF08A', 84);
            triggerUpgradeEvent('shrine');
          } else if (pk.kind === 'tool_relic') {
            player.relicBoostTimer = 10;
            player.cards = Math.min(5, player.cards + 1.0);
            player.coinsPicked += 2;
            spawnBurst(pk.x, pk.y, '#A855F7', 18);
            spawnRing(pk.x, pk.y, '#FACC15', 70);
            spawnPopup(
              pk.x,
              pk.y - 20,
              isAr ? `${level.worldToolNameAr ?? worldProfile.worldToolNameAr}! ⚡` : `${level.worldToolName ?? worldProfile.worldToolName}! ⚡`,
              '#FDE047'
            );
            if (soundRef.current) playBattleCheerSfx(soundRef.current);
            const target = COIN_MILESTONES[player.nextCoinThresholdIdx];
            if (target !== undefined && player.coinsPicked >= target) {
              player.nextCoinThresholdIdx += 1;
              triggerUpgradeEvent('coins');
            }
          }
        }
      }

      // World Puzzle Node Helper (activated by shooting OR touching/jump-parrying!)
      const triggerPuzzleNode = (pz: (typeof puzzles)[number], node: (typeof puzzles)[number]['nodes'][number]) => {
        if (pz.solved || node.activated) return;
        if (node.orderIndex === pz.nextExpected) {
          node.activated = true;
          pz.nextExpected += 1;
          spawnBurst(node.x, node.y, '#FACC15', 14);
          spawnRing(node.x, node.y, '#22C55E', 54);
          if (soundRef.current) playLevelSfx('collect', soundRef.current);
          if (pz.nextExpected >= pz.nodes.length) {
            pz.solved = true;
            pz.linkedHazardIds.forEach((hid) => disabledHazards.add(hid));
            player.cards = Math.min(5, player.cards + 1.5);
            player.coinsPicked += 3;
            player.hp = Math.min(player.maxHp, player.hp + 1);
            shakeTimer = Math.max(shakeTimer, 0.22);
            spawnBurst(pz.gateX, FLOOR_Y - 100, '#22C55E', 32);
            spawnRing(pz.gateX, FLOOR_Y - 100, '#4ADE80', 110);
            spawnPopup(pz.gateX, FLOOR_Y - 150, isAr ? 'انفتح اللغز! +1 ♥' : 'PUZZLE SOLVED! +1 ♥', '#4ADE80');
            if (soundRef.current) playBattleCheerSfx(soundRef.current);
          } else {
            spawnPopup(node.x, node.y - 22, `✓ ${node.label}`, '#86EFAC');
          }
        } else {
          // Gentle reset if struck out of order
          pz.nextExpected = 0;
          pz.nodes.forEach((n) => {
            n.activated = false;
          });
          spawnPopup(node.x, node.y - 20, isAr ? 'الترتيب ١←٢←٣ ↺' : 'ORDER 1→2→3 ↺', '#FBBF24');
        }
      };

      // Player Touch / Jump-Parry Activation for Puzzle Nodes
      for (const pz of puzzles) {
        if (pz.solved || Math.abs(pz.gateX - player.x) > 520) continue;
        for (const node of pz.nodes) {
          if (!node.activated && Math.hypot(player.x - node.x, playerHitY - node.y) < 38) {
            triggerPuzzleNode(pz, node);
            if (pz.kind === 'bell_chime' && !player.onGround) {
              player.vy = -500;
            }
          }
        }
      }

      // Hazards collision check (skip hazards disarmed by solving a World Puzzle)
      for (const hz of hazards) {
        if (disabledHazards.has(hz.id) || Math.abs(hz.x - player.x) > 280) continue;
        if (hz.kind === 'spikes') {
          const w = hz.w ?? 76;
          if (player.x > hz.x + 6 && player.x < hz.x + w - 6 && player.y > hz.y - 23) {
            damagePlayer();
          }
        } else if (hz.kind === 'sawblade') {
          const r = hz.radius ?? 22;
          if (Math.hypot(player.x - hz.x, playerHitY - hz.y) < r + 11) {
            damagePlayer();
          }
        } else if (hz.kind === 'pendulum') {
          const len = hz.swingLen ?? 235;
          const r = hz.radius ?? 21;
          const angle = Math.sin(elapsed * hz.speed + hz.phaseOffset) * 0.62;
          const bx = hz.x + Math.sin(angle) * len;
          const by = hz.y + Math.cos(angle) * len;
          if (Math.hypot(player.x - bx, playerHitY - by) < r + 12) {
            damagePlayer();
          }
        } else if (hz.kind === 'flame_jet') {
          const cycle = (elapsed * hz.speed + hz.phaseOffset) % 3.2;
          if (cycle > 1.75 && cycle < 2.9 && Math.abs(player.x - hz.x) < 18 && player.y > hz.y - 118) {
            damagePlayer();
          }
        } else if (hz.kind === 'laser_gate') {
          const cycle = (elapsed * hz.speed + hz.phaseOffset) % 3.0;
          if (cycle > 1.65 && cycle < 2.75 && Math.abs(player.x - hz.x) < 12 && player.y > hz.y - 178) {
            damagePlayer();
          }
        }
      }

      // Path Monsters AI (completely stopped once player reaches the Boss Arena!)
      if (zone !== 'boss') {
      for (const m of monsters) {
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
        if (m.hp <= 0) {
          if (m.deathTimer > 0) m.deathTimer = Math.max(0, m.deathTimer - dt);
          continue;
        }
        const onScreen = m.x >= camX + 20 && m.x <= camX + STAGE_W - 20;
        if (!onScreen) continue;

        if (!m.roared) {
          m.roared = true;
          if (soundRef.current) {
            const arch =
              m.kind === 'shield_brute' || m.kind === 'iron_juggernaut'
                ? 'behemoth'
                : m.kind === 'flyer_bat' || m.kind === 'ember_wyrm'
                  ? 'dragon'
                  : m.kind === 'cannon_turret' || m.kind === 'arcane_wizard'
                    ? 'golem'
                    : 'walker';
            playMonsterRoarSfx(arch, soundRef.current);
          }
        }

        if (
          m.kind === 'patrol_imp' ||
          m.kind === 'shield_brute' ||
          m.kind === 'shadow_stalker' ||
          m.kind === 'iron_juggernaut'
        ) {
          m.x += m.dir * m.speed * dt;
          if (m.x <= m.patrolMinX) {
            m.x = m.patrolMinX;
            m.dir = 1;
          } else if (m.x >= m.patrolMaxX) {
            m.x = m.patrolMaxX;
            m.dir = -1;
          }
        } else if (m.kind === 'flyer_bat' || m.kind === 'ember_wyrm') {
          m.x += m.dir * m.speed * dt;
          if (m.x <= m.patrolMinX) m.dir = 1;
          if (m.x >= m.patrolMaxX) m.dir = -1;
          m.y = m.baseY + Math.sin(elapsed * (m.kind === 'ember_wyrm' ? 4.4 : 3.8) + m.x * 0.02) * 32;
        } else if (m.kind === 'arcane_wizard') {
          m.x += m.dir * m.speed * dt;
          if (m.x <= m.patrolMinX) m.dir = 1;
          if (m.x >= m.patrolMaxX) m.dir = -1;
          m.y = m.baseY + Math.sin(elapsed * 2.5 + m.x * 0.03) * 14;
        }

        // Monster ranged shots (all except basic patrol_imp)
        if (m.kind !== 'patrol_imp') {
          m.timer -= dt;
          if (m.timer <= 0) {
            m.timer = m.shootCooldown;
            const dx = player.x - m.x;
            const dy = playerHitY - (m.y - 22);
            const d = Math.max(1, Math.hypot(dx, dy));
            const baseAng = Math.atan2(dy, dx);
            const spd =
              (m.kind === 'iron_juggernaut' || m.kind === 'shield_brute'
                ? 255
                : m.kind === 'ember_wyrm'
                  ? 245
                  : 220) * 1.05;
            const burstOffsets = m.elite
              ? [-0.24, 0, 0.24]
              : m.kind === 'arcane_wizard' || m.kind === 'ember_wyrm'
                ? [-0.15, 0.15]
                : [0];
            for (const off of burstOffsets) {
              const ang = baseAng + off;
              enemyProj.push({
                id: nextProjId++,
                x: m.x + (dx < 0 ? -18 : 18),
                y: m.y - 24,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: m.elite ? 10.5 : 9.5,
                pink: Math.random() < level.parryRatio,
                kind: 'orb',
                age: 0,
              });
            }
            if (soundRef.current) {
              playWeaponSfx(
                m.kind === 'cannon_turret' || m.kind === 'iron_juggernaut' ? 'mortar' : 'blade',
                soundRef.current
              );
            }
          }
        }

        // Contact damage with monster
        const hitDist = m.kind === 'shield_brute' || m.kind === 'iron_juggernaut' ? 34 : 25;
        if (Math.hypot(player.x - m.x, playerHitY - (m.y - 22)) < hitDist) {
          damagePlayer();
        }
      }
      }

      // Boss AI (only activates once player enters Boss Zone!)
      if (zone === 'boss') {
        if (boss.laughTimer > 0) boss.laughTimer = Math.max(0, boss.laughTimer - dt);
        if (boss.moodTimer > 0) {
          boss.moodTimer = Math.max(0, boss.moodTimer - dt);
          if (boss.moodTimer === 0) boss.mood = 'evil';
        }
        boss.nextMoodIn -= dt;
        if (boss.nextMoodIn <= 0 && boss.hp > 0) {
          const cycle: CupheadBossMood[] = ['laugh', 'scream', 'rage'];
          const nextMood = cycle[boss.moodCursor % cycle.length];
          boss.moodCursor += 1;
          boss.nextMoodIn = 4.2 + Math.random() * 1.8;
          setBossMood(nextMood, nextMood === 'scream' ? 1.8 : 2.3, true);
        }

        const hpPct = boss.hp / boss.maxHp;
        // Reactive boss SCREAM whenever taking a significant chunk (~14%) of HP damage!
        if (boss.hp > 0 && boss.lastScreamHpPct - hpPct >= 0.14) {
          boss.lastScreamHpPct = hpPct;
          setBossMood('scream', 1.55, true);
          boss.nextMoodIn = Math.max(boss.nextMoodIn, 3.5);
        }

        const nextPhase: 1 | 2 | 3 = hpPct <= 0.34 ? 3 : hpPct <= 0.68 ? 2 : 1;
        if (nextPhase !== boss.phase) {
          boss.phase = nextPhase;
          boss.lastScreamHpPct = hpPct;
          boss.nextMoodIn = 4.5;
          // Give the player a clean breather by clearing nearby enemy projectiles on phase transition
          enemyProj = enemyProj.filter((pr) => Math.hypot(pr.x - player.x, pr.y - playerHitY) > 220);
          boss.attackTimer = Math.max(boss.attackTimer, 1100);
          setBossMood('rage', 2.7, true);
          spawnBurst(boss.x, boss.y, '#EF4444', 32);
          spawnRing(boss.x, boss.y, '#FACC15', 145);
          spawnPopup(
            boss.x - 40,
            Math.max(72, boss.y - (nextPhase === 2 ? 72 : 106)),
            nextPhase === 2
              ? isAr
                ? 'الطور الثاني! غضب جنوني!'
                : 'PHASE II! PURE RAGE!'
              : isAr
                ? 'الطور الأخير! غرررر!'
                : 'FINAL PHASE! FURY!',
            '#FACC15'
          );
          if (soundRef.current) {
            playExplosionSfx(soundRef.current, 'big');
          }
        }

        if (boss.chargeTimer > 0) {
          boss.chargeTimer -= dt;
          boss.x += boss.chargeVx * dt;
          // Never corner-trap the player on the left side of the Boss Arena
          if (boss.x < course.arenaLeftX + 340 || boss.x > course.worldLength - 135) {
            boss.chargeVx *= -1;
          }
        } else {
          const bobAmp = Math.max(6, Math.min(18, 24 - bossVisualScale * 4.5));
          const bossMoveSpeed = Math.min(1.45, level.speed) * (0.45 + 0.45 * BOSS_THREAT_SCALE);
          boss.x = bossXAnchor + Math.sin(elapsed * 1.15 * bossMoveSpeed) * 28;
          boss.y = Math.max(182, Math.min(FLOOR_Y - 118, boss.baseY + Math.sin(elapsed * 1.75 * bossMoveSpeed) * bobAmp));
        }
        if (boss.laserTimer > 0) boss.laserTimer -= dt;

        boss.attackTimer -= dt * 1000;
        if (boss.attackTimer <= 0) {
          const rateScale = boss.phase === 3 ? 0.78 : boss.phase === 2 ? 0.88 : 1;
          const baseAttackMs = Math.max(950, level.attackRateMs / Math.sqrt(Math.min(1.35, diffMult)));
          boss.attackTimer = Math.max(1150, (baseAttackMs * rateScale) / Math.max(0.55, BOSS_THREAT_SCALE + 0.15));
          const pool =
            boss.phase === 3
              ? level.attacksPhase3
              : boss.phase === 2
                ? level.attacksPhase2
                : level.attacksPhase1;
          const pat = pool[Math.floor(Math.random() * pool.length)];
          const isPink = Math.random() < Math.max(0.45, level.parryRatio);

          if (pat === 'aimed_orb') {
            const dx = player.x - boss.x;
            const dy = player.y - 28 - boss.y;
            const dist = Math.max(1, Math.hypot(dx, dy));
            const spd = 250 * Math.min(1.25, level.speed * Math.sqrt(Math.min(1.35, diffMult))) * BOSS_PROJ_SPEED_SCALE;
            enemyProj.push({
              id: nextProjId++,
              x: boss.x - 45,
              y: boss.y,
              vx: (dx / dist) * spd,
              vy: (dy / dist) * spd,
              radius: 10.5,
              pink: isPink,
              kind: 'orb',
              age: 0,
            });
          } else if (pat === 'spread_fan') {
            const count = boss.phase === 3 ? 5 : 3;
            const spd = 250 * BOSS_PROJ_SPEED_SCALE;
            for (let i = 0; i < count; i++) {
              const ang = Math.PI + (i - (count - 1) / 2) * 0.22;
              const pink = i === Math.floor(count / 2) && Math.random() < 0.7;
              enemyProj.push({
                id: nextProjId++,
                x: boss.x - 45,
                y: boss.y - 10,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                radius: 9.5,
                pink,
                kind: 'orb',
                age: 0,
              });
            }
          } else if (pat === 'sky_rain') {
            const count = boss.phase === 3 ? 4 : 3;
            for (let i = 0; i < count; i++) {
              enemyProj.push({
                id: nextProjId++,
                x: course.arenaLeftX + 90 + Math.random() * 580,
                y: 25 - i * 36,
                vx: -18 + Math.random() * 36,
                vy: (195 + Math.random() * 50) * BOSS_PROJ_SPEED_SCALE,
                radius: 10.5,
                pink: i === 0 && Math.random() < 0.7,
                kind: 'rain',
                age: 0,
              });
            }
          } else if (pat === 'boomerang') {
            enemyProj.push({
              id: nextProjId++,
              x: boss.x - 50,
              y: FLOOR_Y - (Math.random() > 0.5 ? 42 : 120),
              vx: -295 * BOSS_PROJ_SPEED_SCALE,
              vy: 0,
              radius: 12,
              pink: isPink,
              kind: 'boomerang',
              age: 0,
            });
          } else if (pat === 'ground_wave') {
            enemyProj.push({
              id: nextProjId++,
              x: boss.x - 55,
              y: FLOOR_Y - 16,
              vx: -275 * BOSS_PROJ_SPEED_SCALE,
              vy: 0,
              radius: 13.5,
              pink: Math.random() < 0.55,
              kind: 'wave',
              age: 0,
            });
          } else if (pat === 'dash_charge') {
            boss.chargeTimer = 0.75;
            boss.chargeVx = -135;
            setBossMood('rage', 1.3, true);
          } else if (pat === 'laser_sweep') {
            boss.laserTimer = 1.25;
            boss.laserY = Math.random() > 0.45 ? FLOOR_Y - 34 : FLOOR_Y - 115;
            setBossMood('scream', 1.25, true);
          } else if (pat === 'summon_minion') {
            enemyProj.push({
              id: nextProjId++,
              x: boss.x - 45,
              y: FLOOR_Y - 75,
              vx: -185 * BOSS_PROJ_SPEED_SCALE,
              vy: -120 * BOSS_PROJ_SPEED_SCALE,
              radius: 13,
              pink: true,
              kind: 'orb',
              age: 0,
            });
          }

          // Extra counter-shot active when BOSS_THREAT_SCALE is scaled up (+200%)
          if (BOSS_THREAT_SCALE > 0.5 && (boss.phase >= 2 || liveDiff === 'expert' || liveDiff === 'nightmare')) {
            const dx2 = player.x - boss.x;
            const dy2 = player.y - 28 - boss.y;
            const dist2 = Math.max(1, Math.hypot(dx2, dy2));
            enemyProj.push({
              id: nextProjId++,
              x: boss.x - 42,
              y: boss.y - 18,
              vx: (dx2 / dist2) * 285,
              vy: (dy2 / dist2) * 285,
              radius: 9.5,
              pink: false,
              kind: 'orb',
              age: 0,
            });
          }
        }
      }

      const triggerMonsterDeath = (m: (typeof monsters)[number], myCenter: number) => {
        if (m.deathTimer > 0) return;
        m.deathTimer = 0.55;
        m.hitFlash = 0.25;
        player.killCount += 1;
        if (charmRef.current === 'vampiric_orb' && player.killCount % 5 === 0) {
          player.hp = Math.min(player.maxHp, player.hp + 1);
          spawnRing(player.x, player.y - 30, '#A855F7', 54);
          spawnPopup(player.x, player.y - 54, isAr ? 'روح +1 ♥' : 'SOUL +1 ♥', '#C084FC');
          if (soundRef.current) playBattleCheerSfx(soundRef.current);
        }
        const nearbyShields = pickups.filter(
          (pk) => pk.kind === 'shield_orb' && !pk.collected && Math.abs(pk.x - m.x) < 260
        ).length;
        if (nearbyShields < 2 && (m.elite || m.kind === 'shield_brute' || player.killCount % 3 === 0)) {
          pickups.push({
            id: `drop_shield_m_${Math.round(m.x)}_${player.killCount}`,
            kind: 'shield_orb',
            x: m.x,
            y: Math.min(FLOOR_Y - 40, myCenter),
            collected: false,
            respawnTimer: 0,
          });
        }
        spawnBurst(m.x, myCenter, '#FACC15', 16);
        spawnRing(m.x, myCenter, '#F97316', 58);
        spawnPopup(m.x, myCenter - 20, m.elite ? 'ELITE +★' : '+★ EX', '#FDE047');
        player.cards = Math.min(5, player.cards + (m.elite ? 0.55 : 0.3));
        if (soundRef.current) {
          playExplosionSfx(
            soundRef.current,
            m.elite || m.kind === 'shield_brute' || m.kind === 'iron_juggernaut' ? 'big' : 'small'
          );
        }
      };

      // TNT detonation helper
      const detonateTnt = (cx: number, cy: number) => {
        shakeTimer = Math.max(shakeTimer, 0.3);
        spawnBurst(cx, cy - 18, '#F97316', 26);
        spawnRing(cx, cy - 18, '#FACC15', 145);
        spawnPopup(cx, cy - 52, 'KABOOM!', '#F97316');
        if (soundRef.current) playExplosionSfx(soundRef.current, 'big');

        for (const m of monsters) {
          if (m.hp <= 0 || m.deathTimer > 0) continue;
          if (m.x < camX + 16 || m.x > camX + STAGE_W - 16) continue;
          if (Math.hypot(m.x - cx, m.y - cy) < 175) {
            m.hp -= 115;
            m.hitFlash = 0.14;
            const myCenter = m.kind === 'flyer_bat' || m.kind === 'ember_wyrm' ? m.y : m.y - 24;
            spawnBurst(m.x, myCenter, '#FACC15', 10);
            if (m.hp <= 0) triggerMonsterDeath(m, myCenter);
          }
        }
      };

      // Player Bullets vs Crates, Path Monsters, and Boss
      bullets = bullets.filter((b) => {
        b.life -= dt;
        if (b.kind === 'chaser') {
          // Home onto closest visible monster or boss
          let targetX = boss.x;
          let targetY = boss.y;
          let bestDist = zone === 'boss' ? Math.hypot(boss.x - b.x, boss.y - b.y) : 9999;
          if (zone !== 'boss') {
            for (const m of monsters) {
              if (m.hp <= 0 || m.deathTimer > 0) continue;
              if (m.x >= camX + 20 && m.x <= camX + STAGE_W - 20) {
                const md = Math.hypot(m.x - b.x, m.y - 20 - b.y);
                if (md < bestDist) {
                  bestDist = md;
                  targetX = m.x;
                  targetY = m.y - 20;
                }
              }
            }
          }
          const dx = targetX - b.x;
          const dy = targetY - b.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          b.vx += ((dx / d) * 1400 - b.vx) * dt * 4.5;
          b.vy += ((dy / d) * 1400 - b.vy) * dt * 4.5;
        } else if (b.kind === 'lobber') {
          b.vy += 980 * dt;
          if (b.y >= FLOOR_Y - 6) {
            b.y = FLOOR_Y - 6;
            b.vy = -340;
          }
        } else if (b.kind === 'plasma_mortar') {
          b.vy += 720 * dt;
        } else if (b.kind === 'roundabout') {
          b.vx -= 950 * player.facing * dt;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        const detonatePlasma = (px: number, py: number) => {
          spawnBurst(px, py, '#F97316', 18);
          spawnRing(px, py, '#FDBA74', 85);
          if (soundRef.current) playExplosionSfx(soundRef.current, 'small');
          for (const mo of monsters) {
            if (mo.hp <= 0 || mo.deathTimer > 0) continue;
            if (mo.x < camX + 16 || mo.x > camX + STAGE_W - 16) continue;
            const moY = mo.kind === 'flyer_bat' || mo.kind === 'ember_wyrm' ? mo.y : mo.y - 24;
            if (Math.hypot(mo.x - px, moY - py) <= 85) {
              mo.hp -= Math.round(b.damage * 0.65);
              mo.hitFlash = 0.08;
              if (mo.hp <= 0) triggerMonsterDeath(mo, moY);
            }
          }
        };

        // 0) Check Interactive World Puzzle Nodes
        for (const pz of puzzles) {
          if (pz.solved || Math.abs(pz.gateX - b.x) > 520) continue;
          for (const node of pz.nodes) {
            if (!node.activated && Math.hypot(b.x - node.x, b.y - node.y) < 28 + b.radius) {
              triggerPuzzleNode(pz, node);
              if (!b.pierce || b.pierce <= 1) return false;
              b.pierce -= 1;
            }
          }
        }

        // 1) Check Crates & TNT Barrels
        for (const cr of crates) {
          if (cr.hp <= 0 || Math.abs(cr.x - b.x) > 90) continue;
          if (Math.abs(b.x - cr.x) < 22 + b.radius && b.y > cr.y - 44 - b.radius && b.y < cr.y + 4) {
            cr.hp -= b.damage;
            spawnBurst(b.x, b.y, cr.kind === 'tnt_barrel' ? '#F97316' : '#F59E0B', 5);
            if (cr.hp <= 0) {
              if (cr.kind === 'tnt_barrel') {
                detonateTnt(cr.x, cr.y);
              } else {
                player.cards = Math.min(5, player.cards + 0.25);
                spawnBurst(cr.x, cr.y - 18, '#D97706', 12);
                spawnRing(cr.x, cr.y - 18, '#FDE68A', 46);
                if (soundRef.current) playExplosionSfx(soundRef.current, 'small');
                const nearbyShields = pickups.filter(
                  (pk) => pk.kind === 'shield_orb' && !pk.collected && Math.abs(pk.x - cr.x) < 260
                ).length;
                if (nearbyShields < 2 && Math.random() < 0.35) {
                  pickups.push({
                    id: `drop_shield_cr_${cr.x}_${Math.round(elapsed * 100)}`,
                    kind: 'shield_orb',
                    x: cr.x,
                    y: cr.y - 26,
                    collected: false,
                    respawnTimer: 0,
                  });
                }
              }
            }
            if (b.kind === 'plasma_mortar') detonatePlasma(b.x, b.y);
            if (b.pierce && b.pierce > 1) {
              b.pierce -= 1;
            } else {
              return false;
            }
          }
        }

        // 2) Check Path Monsters (must be clearly visible on screen before taking damage!)
        for (const m of monsters) {
          if (m.hp <= 0 || m.deathTimer > 0 || Math.abs(m.x - b.x) > 100) continue;
          if (m.x < camX + 16 || m.x > camX + STAGE_W - 16) continue;
          const myCenter = m.kind === 'flyer_bat' || m.kind === 'ember_wyrm' ? m.y : m.y - 24;
          const hr = m.kind === 'shield_brute' || m.kind === 'iron_juggernaut' ? 34 : 25;
          if (Math.hypot(b.x - m.x, b.y - myCenter) < hr + b.radius) {
            m.hp -= b.damage;
            m.hitFlash = 0.08;
            player.cards = Math.min(5, player.cards + 0.08);
            spawnBurst(b.x, b.y, b.color, 5);
            if (b.kind === 'plasma_mortar') detonatePlasma(b.x, b.y);
            if (m.hp <= 0) {
              triggerMonsterDeath(m, myCenter);
            }
            if (b.pierce && b.pierce > 1) {
              b.pierce -= 1;
            } else {
              return false;
            }
          }
        }

        // 3) Check Boss Hitbox (full vertical body box down to FLOOR_Y so standing/ducking shots hit giant bosses reliably!)
        if (zone === 'boss' || b.x > course.arenaLeftX + 180) {
          const hitBossX = Math.abs(b.x - boss.x) <= bossHitRadius * 0.92 + b.radius;
          const hitBossY =
            b.y >= boss.y - bossHitRadius * 1.05 - b.radius && b.y <= FLOOR_Y + 8 + b.radius;
          if (hitBossX && hitBossY) {
            boss.hp = Math.max(0, boss.hp - b.damage);
            boss.hitFlash = 0.08;
            player.cards = Math.min(5, player.cards + 0.055);
            spawnBurst(b.x, b.y, b.color, 4);
            if (b.kind === 'plasma_mortar') detonatePlasma(b.x, b.y);
            if (b.pierce && b.pierce > 1) {
              b.pierce -= 1;
              return b.life > 0;
            }
            return false;
          }
        }
        return (
          b.life > 0 &&
          b.x > camX - 24 &&
          b.x < camX + STAGE_W - 4 &&
          b.y > -60 &&
          b.y < STAGE_H + 40
        );
      });

      // Prune destroyed crates & defeated monsters (keep dying monsters visible until fade-out finishes!)
      crates = crates.filter((c) => c.hp > 0);
      monsters = monsters.filter((m) => m.hp > 0 || m.deathTimer > 0);

      // Update Enemy Projectiles
      enemyProj = enemyProj.filter((pr) => {
        pr.age += dt;
        if (pr.kind === 'boomerang' && pr.age > 1.1) {
          pr.vx += 420 * dt;
        }
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        if (Math.hypot(pr.x - player.x, pr.y - playerHitY) < pr.radius + 9) {
          damagePlayer();
          return false;
        }
        return (
          pr.x > camX - 60 &&
          pr.x < camX + STAGE_W + 80 &&
          pr.y > -80 &&
          pr.y < FLOOR_Y + 30
        );
      });

      // Boss Laser & Body Contact (fair capped hitbox even for colossal Lv 20–40 bosses!)
      if (zone === 'boss') {
        if (boss.laserTimer > 0 && boss.laserTimer < 0.26) {
          if (Math.abs(playerHitY - boss.laserY) < 14 && player.x < boss.x) {
            damagePlayer();
          }
        }
        const bossContactRadius = Math.min(58, Math.round(bossHitRadius * 0.45));
        if (Math.hypot(player.x - boss.x, playerHitY - boss.y) < bossContactRadius) {
          damagePlayer();
        }
      }

      // Particles, Shockwave Rings & Popups
      particles = particles.filter((pt) => {
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        return pt.life > 0;
      });
      rings = rings.filter((rg) => {
        rg.life -= dt;
        const t = 1 - rg.life / rg.maxLife;
        rg.radius = 8 + t * (rg.maxRadius - 8);
        return rg.life > 0;
      });
      popups = popups.filter((fp) => {
        fp.life -= dt;
        fp.y += fp.vy * dt;
        return fp.life > 0;
      });

      // Victory Check
      if (boss.hp <= 0 && !victoryTriggered) {
        victoryTriggered = true;
        status = 'won';
        const rank = computeRank(player.hp, elapsed, player.parries);
        spawnBurst(boss.x, boss.y, '#FACC15', 42);
        spawnRing(boss.x, boss.y, '#FEF08A', 150);
        if (soundRef.current) {
          playExplosionSfx(soundRef.current, 'mega');
          playBattleCheerSfx(soundRef.current);
          playLevelSfx('levelup', soundRef.current);
        }
        onLevelClearedRef.current(
          level.levelNumber,
          rank,
          Math.round(elapsed),
          player.parries,
          level.rewardCoins + player.coinsPicked
        );
      }

      hudSyncTimer += dt;
      if (hudSyncTimer >= 0.08 || status !== 'playing') {
        hudSyncTimer = 0;
        const prog = Math.max(
          0,
          Math.min(100, Math.round((player.x / Math.max(1, course.bossGateX)) * 100))
        );
        setHud({
          hp: player.hp,
          maxHp: player.maxHp,
          cards: Math.floor(player.cards),
          bossHp: Math.ceil(boss.hp),
          bossMaxHp: boss.maxHp,
          phase: boss.phase,
          elapsedSec: Math.round(elapsed),
          parries: player.parries,
          zone,
          progressPct: zone === 'boss' ? 100 : prog,
          distanceM: zone === 'boss' ? Math.round(course.bossGateX / 10) : Math.round(player.x / 10),
          totalDistanceM: Math.round(course.bossGateX / 10),
          checkpointReached,
          monstersLeft: monsters.filter((m) => m.hp > 0).length,
          monstersTotal,
          puzzlesSolved: puzzles.filter((pz) => pz.solved).length,
          puzzlesTotal,
          relicBoostSec: Math.ceil(player.relicBoostTimer),
          energyBoostSec: Math.ceil(player.energyBoostTimer),
          weaponLevel: player.weaponLevel,
          nextCoinTarget: COIN_MILESTONES[player.nextCoinThresholdIdx] ?? 0,
          coinsPicked: player.coinsPicked,
          shieldReady: player.shieldReady,
          bonusShields: player.bonusShields,
          status,
          rank: computeRank(player.hp, elapsed, player.parries),
        });
      }
    };

    const renderScene = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const p = resolvedEventRef.current
        ? getEventWorldPalette(resolvedEventRef.current.worldTheme)
        : level.palette;
      ctx.save();
      if (shakeTimer > 0) {
        const mag = shakeTimer * 18;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Multi-stop 1930s Sky Gradient + Sun Halo
      const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
      sky.addColorStop(0, p.skyTop);
      sky.addColorStop(0.68, p.skyBottom);
      sky.addColorStop(1, '#FFFBEB');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      const sunGlow = ctx.createRadialGradient(STAGE_W * 0.34, 62, 12, STAGE_W * 0.34, 62, 260);
      sunGlow.addColorStop(0, 'rgba(255, 251, 235, 0.42)');
      sunGlow.addColorStop(0.45, 'rgba(254, 240, 138, 0.14)');
      sunGlow.addColorStop(1, 'rgba(255, 251, 235, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, STAGE_W, FLOOR_Y);

      // 2. Volumetric Sunlight Shafts + Astra 6.3 Weather & Biome Particles
      ctx.save();
      const beamSweep = Math.sin(elapsed * 0.7) * 45;
      const beamGrad = ctx.createLinearGradient(STAGE_W * 0.35, 0, STAGE_W * 0.7 + beamSweep, FLOOR_Y);
      beamGrad.addColorStop(0, 'rgba(255, 250, 220, 0.24)');
      beamGrad.addColorStop(0.55, 'rgba(255, 248, 210, 0.09)');
      beamGrad.addColorStop(1, 'rgba(255, 248, 210, 0.01)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(STAGE_W * 0.27, 0);
      ctx.lineTo(STAGE_W * 0.43, 0);
      ctx.lineTo(STAGE_W * 0.76 + beamSweep, FLOOR_Y);
      ctx.lineTo(STAGE_W * 0.54 + beamSweep, FLOOR_Y);
      ctx.closePath();
      ctx.fill();

      const wx = level.weatherFx;
      for (let m = 0; m < 26; m++) {
        if (wx === 'lanterns') {
          const lx = ((m * 117 - camX * 0.22 + elapsed * (8 + (m % 3) * 4)) % STAGE_W + STAGE_W) % STAGE_W;
          const ly = FLOOR_Y - (((m * 59 + elapsed * (18 + (m % 4) * 5)) % (FLOOR_Y - 24)));
          ctx.fillStyle = m % 2 === 0 ? 'rgba(239, 68, 68, 0.85)' : 'rgba(249, 115, 22, 0.85)';
          ctx.beginPath();
          ctx.ellipse(lx, ly, 4.5, 6.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(lx, ly, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (wx === 'sakura') {
          const px = ((m * 93 - camX * 0.26 - elapsed * (22 + (m % 3) * 8)) % STAGE_W + STAGE_W) % STAGE_W;
          const py = ((m * 71 + elapsed * (24 + (m % 4) * 6)) % FLOOR_Y);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(elapsed * 2 + m);
          ctx.fillStyle = 'rgba(251, 207, 232, 0.85)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.5, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (wx === 'snow') {
          const sx = ((m * 89 - camX * 0.2 + Math.sin(elapsed * 2 + m) * 18) % STAGE_W + STAGE_W) % STAGE_W;
          const sy = ((m * 63 + elapsed * (32 + (m % 3) * 10)) % FLOOR_Y);
          ctx.fillStyle = 'rgba(248, 250, 252, 0.82)';
          ctx.beginPath();
          ctx.arc(sx, sy, 2 + (m % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        } else if (wx === 'rain_mist' || wx === 'neon_rain') {
          const rx = ((m * 79 - camX * 0.24 - elapsed * 95) % STAGE_W + STAGE_W) % STAGE_W;
          const ry = ((m * 53 + elapsed * 260) % FLOOR_Y);
          ctx.strokeStyle =
            wx === 'neon_rain'
              ? m % 2 === 0
                ? 'rgba(34, 211, 238, 0.55)'
                : 'rgba(244, 114, 182, 0.5)'
              : 'rgba(226, 232, 240, 0.36)';
          ctx.lineWidth = wx === 'neon_rain' ? 1.8 : 1.2;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 7, ry + 16);
          ctx.stroke();
        } else if (wx === 'sandstorm') {
          const dx = ((m * 103 - camX * 0.3 - elapsed * 130) % STAGE_W + STAGE_W) % STAGE_W;
          const dy = 110 + ((m * 47 + Math.sin(elapsed * 3 + m) * 20) % (FLOOR_Y - 125));
          ctx.fillStyle = 'rgba(253, 224, 71, 0.26)';
          ctx.beginPath();
          ctx.ellipse(dx, dy, 12 + (m % 4) * 5, 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (wx === 'embers') {
          const ex = ((m * 97 - camX * 0.18 + Math.sin(elapsed * 3 + m) * 14) % STAGE_W + STAGE_W) % STAGE_W;
          const ey = FLOOR_Y - (((m * 61 + elapsed * (38 + (m % 4) * 10)) % (FLOOR_Y - 30)));
          ctx.fillStyle = m % 2 === 0 ? 'rgba(249, 115, 22, 0.82)' : 'rgba(250, 204, 21, 0.85)';
          ctx.beginPath();
          ctx.arc(ex, ey, 1.8 + (m % 3) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const mx = ((m * 97 - camX * 0.15 + elapsed * (12 + (m % 4) * 4)) % STAGE_W + STAGE_W) % STAGE_W;
          const my = 40 + ((m * 61 + Math.sin(elapsed * 1.4 + m) * 28 + FLOOR_Y) % (FLOOR_Y - 60));
          const ma = 0.22 + 0.38 * Math.abs(Math.sin(elapsed * 2.1 + m * 1.3));
          ctx.fillStyle = `rgba(254, 240, 138, ${ma})`;
          ctx.beginPath();
          ctx.arc(mx, my, 1.6 + (m % 3) * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 3. Parallax Puffy Clouds (scrolls smoothly with camX * 0.12)
      for (let i = 0; i < 6; i++) {
        const rawCx = i * 260 - camX * 0.12 - elapsed * 12;
        const cx = (((rawCx % (STAGE_W + 260)) + (STAGE_W + 260)) % (STAGE_W + 260)) - 110;
        const cy = 66 + (i % 2) * 46;
        ctx.fillStyle = 'rgba(255, 253, 245, 0.32)';
        ctx.beginPath();
        ctx.arc(cx, cy, 34, 0, Math.PI * 2);
        ctx.arc(cx + 28, cy + 6, 26, 0, Math.PI * 2);
        ctx.arc(cx - 26, cy + 8, 24, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. World Backdrop (Event Full-Conversion Split/Themed World OR Country Landmark)
      if (resolvedEventRef.current) {
        drawEventWorldBackdrop(
          ctx,
          resolvedEventRef.current.worldTheme,
          camX,
          elapsed,
          FLOOR_Y
        );
      } else {
        drawWorldLandmarkBackdrop(ctx, level.landmark, camX, elapsed, FLOOR_Y, p);
      }

      // 4b. Bespoke Country Biome Atmospheric Visual Effects
      const biomeTheme = worldProfile.biomeTheme;
      if (biomeTheme === 'americas_metro' || biomeTheme === 'tropical_carnival') {
        // Sweeping searchlight beams in NYC & Rio skies
        ctx.save();
        for (let b = 0; b < 2; b++) {
          const sx = 220 + b * 480 + Math.sin(elapsed * 0.9 + b) * 90;
          const beam = ctx.createLinearGradient(sx, FLOOR_Y, sx + (b === 0 ? 110 : -110), 0);
          beam.addColorStop(0, 'rgba(253, 224, 71, 0.22)');
          beam.addColorStop(1, 'rgba(253, 224, 71, 0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(sx - 24, FLOOR_Y);
          ctx.lineTo(sx + 24, FLOOR_Y);
          ctx.lineTo(sx + (b === 0 ? 160 : -160), 0);
          ctx.lineTo(sx + (b === 0 ? 60 : -60), 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      } else if (level.landmark === 'korea_seoul') {
        // Electric cyber neon horizon pulse
        const ng = ctx.createLinearGradient(0, FLOOR_Y - 110, 0, FLOOR_Y);
        ng.addColorStop(0, 'rgba(34, 211, 238, 0)');
        ng.addColorStop(1, `rgba(34, 211, 238, ${0.14 + Math.sin(elapsed * 4) * 0.06})`);
        ctx.fillStyle = ng;
        ctx.fillRect(0, FLOOR_Y - 110, STAGE_W, 110);
      } else if (biomeTheme === 'desert_pharaoh') {
        // Warm Sahara heat haze shimmer band
        const hg = ctx.createLinearGradient(0, FLOOR_Y - 75, 0, FLOOR_Y);
        hg.addColorStop(0, 'rgba(251, 191, 36, 0)');
        hg.addColorStop(1, 'rgba(245, 158, 11, 0.22)');
        ctx.fillStyle = hg;
        ctx.fillRect(0, FLOOR_Y - 75, STAGE_W, 75);
      }

      // 5. Parallax Rolling Cartoon Hills (camX * 0.56) + Astra 6.3 Horizon Specular Glow
      ctx.save();
      const hillTileW = 480;
      const hillOff = -((camX * 0.56) % hillTileW);
      ctx.fillStyle = p.hillColor;
      ctx.strokeStyle = p.inkColor;
      ctx.lineWidth = 2.6;
      for (let tIdx = 0; tIdx < 4; tIdx++) {
        const hx = hillOff + tIdx * hillTileW;
        ctx.beginPath();
        ctx.moveTo(hx, FLOOR_Y);
        ctx.quadraticCurveTo(hx + 240, 326, hx + hillTileW, FLOOR_Y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();

      const mistBand = ctx.createLinearGradient(0, FLOOR_Y - 68, 0, FLOOR_Y);
      mistBand.addColorStop(0, 'rgba(255, 251, 235, 0)');
      mistBand.addColorStop(1, 'rgba(255, 251, 235, 0.28)');
      ctx.fillStyle = mistBand;
      ctx.fillRect(0, FLOOR_Y - 68, STAGE_W, 68);

      // ================================================================
      // WORLD-SPACE CAMERA TRANSFORM
      // ================================================================
      ctx.save();
      ctx.translate(-camX, 0);

      // 6. Stage Floor Segments & Bubbling Pits
      const visibleLeft = camX - 40;
      const visibleRight = camX + STAGE_W + 40;

      // Render base pit liquid bed across visible region, then solid ground slabs between pits
      const pitsInView = course.pits.filter((pt) => pt.x + pt.w > visibleLeft && pt.x < visibleRight);
      for (const pit of pitsInView) {
        const liqGrad = ctx.createLinearGradient(0, FLOOR_Y + 6, 0, STAGE_H);
        if (pit.liquid === 'lava') {
          liqGrad.addColorStop(0, '#F97316');
          liqGrad.addColorStop(0.5, '#DC2626');
          liqGrad.addColorStop(1, '#450A0A');
        } else if (pit.liquid === 'ink') {
          liqGrad.addColorStop(0, '#4C1D95');
          liqGrad.addColorStop(1, '#090D16');
        } else {
          liqGrad.addColorStop(0, '#0EA5E9');
          liqGrad.addColorStop(1, '#0C4A6E');
        }
        ctx.fillStyle = '#14110F';
        ctx.fillRect(pit.x, FLOOR_Y, pit.w, STAGE_H - FLOOR_Y);
        ctx.fillStyle = liqGrad;
        ctx.fillRect(pit.x + 4, FLOOR_Y + 14, pit.w - 8, STAGE_H - FLOOR_Y - 14);
        // Animated surface ripples / bubbles
        ctx.fillStyle = pit.liquid === 'lava' ? '#FEF08A' : '#E0F2FE';
        for (let b = 0; b < 4; b++) {
          const bx = pit.x + 18 + ((b * 33 + elapsed * 18) % Math.max(16, pit.w - 36));
          const by = FLOOR_Y + 20 + Math.abs(Math.sin(elapsed * 4 + b)) * 12;
          ctx.beginPath();
          ctx.arc(bx, by, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const groundSpans = groundSpansOnce;

      const fl = ctx.createLinearGradient(0, FLOOR_Y, 0, STAGE_H);
      fl.addColorStop(0, p.floorTop);
      fl.addColorStop(1, p.floorBottom);

      for (const span of groundSpans) {
        if (span.end < visibleLeft || span.start > visibleRight) continue;
        const sx = Math.max(span.start, visibleLeft - 24);
        const ex = Math.min(span.end, visibleRight + 24);
        const sw = ex - sx;
        ctx.fillStyle = fl;
        ctx.fillRect(sx, FLOOR_Y, sw, STAGE_H - FLOOR_Y);

        // Checkered 1930s trim aligned to world coordinates
        const startCheck = Math.floor(sx / 24) * 24;
        for (let cx = startCheck; cx < ex; cx += 24) {
          const drawX = Math.max(span.start, cx);
          const drawW = Math.min(span.end, cx + 24) - drawX;
          if (drawW > 0) {
            ctx.fillStyle =
              Math.floor(cx / 24) % 2 === 0 ? 'rgba(20,17,15,0.28)' : 'rgba(255,253,245,0.22)';
            ctx.fillRect(drawX, FLOOR_Y, drawW, 9);
          }
        }
        ctx.strokeStyle = p.inkColor;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(span.start, FLOOR_Y);
        ctx.lineTo(span.end, FLOOR_Y);
        ctx.stroke();
      }

      // 7. Platforms (Static, Moving Bridges & Bouncy Spring Pads)
      for (const plat of platforms) {
        if (plat.curX + plat.w < visibleLeft || plat.curX > visibleRight) continue;
        ctx.save();
        if (plat.kind === 'bouncy') {
          // Cyan & gold cartoon spring pad
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(plat.curX + 6, plat.curY + 8, plat.w - 12, 8);
          const bg = ctx.createLinearGradient(0, plat.curY, 0, plat.curY + 14);
          bg.addColorStop(0, '#67E8F9');
          bg.addColorStop(1, '#0284C7');
          ctx.fillStyle = bg;
          ctx.strokeStyle = p.inkColor;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(plat.curX, plat.curY, plat.w, 13, 6);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 10px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('▲', plat.curX + plat.w / 2, plat.curY + 10);
        } else {
          ctx.fillStyle = 'rgba(20, 17, 15, 0.24)';
          ctx.beginPath();
          ctx.roundRect(plat.curX + 2, plat.curY + 5, plat.w, 16, 8);
          ctx.fill();
          const platGrad = ctx.createLinearGradient(0, plat.curY, 0, plat.curY + 16);
          platGrad.addColorStop(0, plat.kind === 'moving' ? '#93C5FD' : '#FEF08A');
          platGrad.addColorStop(0.5, plat.kind === 'moving' ? '#3B82F6' : '#EAB308');
          platGrad.addColorStop(1, plat.kind === 'moving' ? '#1D4ED8' : '#A16207');
          ctx.fillStyle = platGrad;
          ctx.strokeStyle = p.inkColor;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(plat.curX, plat.curY, plat.w, 16, 8);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,0.55)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(plat.curX + 8, plat.curY + 3);
          ctx.lineTo(plat.curX + plat.w - 8, plat.curY + 3);
          ctx.stroke();
        }
        ctx.restore();
      }

      // 8. Checkpoint Shrine & Boss Arena Gate Pillars
      if (course.checkpointX > visibleLeft - 80 && course.checkpointX < visibleRight + 80) {
        drawCheckpointBanner(ctx, course.checkpointX, FLOOR_Y, checkpointReached, elapsed);
      }

      // Boss Gate Archway (left boundary of Boss Arena)
      if (course.bossGateX > visibleLeft - 120 && course.bossGateX < visibleRight + 120) {
        ctx.save();
        ctx.fillStyle = zone === 'boss' ? '#DC2626' : '#FACC15';
        ctx.strokeStyle = '#14110F';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(course.arenaLeftX + 10, FLOOR_Y - 110, 18, 110, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#14110F';
        ctx.fillRect(course.arenaLeftX + 4, FLOOR_Y - 134, 62, 24);
        ctx.strokeStyle = '#FACC15';
        ctx.strokeRect(course.arenaLeftX + 4, FLOOR_Y - 134, 62, 24);
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('BOSS →', course.arenaLeftX + 35, FLOOR_Y - 118);
        ctx.restore();
      }

      // 9. Country-Themed Hazards, World Puzzles, Crates, Pickups & Path Monsters
      for (const pz of puzzles) {
        if (pz.gateX > visibleLeft - 380 && pz.gateX < visibleRight + 380) {
          drawCoursePuzzle(ctx, pz, elapsed, FLOOR_Y, p.inkColor);
        }
      }
      for (const hz of hazards) {
        if (!disabledHazards.has(hz.id) && hz.x > visibleLeft - 120 && hz.x < visibleRight + 120) {
          if (resolvedEventRef.current) {
            drawEventObstacleSprite(ctx, hz, elapsed, resolvedEventRef.current.obstacleSkin);
          } else {
            drawCourseHazard(ctx, hz, elapsed, p.inkColor, level.landmark);
          }
        }
      }
      for (const cr of crates) {
        if (cr.x > visibleLeft - 60 && cr.x < visibleRight + 60) {
          drawCourseCrate(ctx, cr, elapsed, p.inkColor, level.landmark);
        }
      }
      for (const pk of pickups) {
        if (!pk.collected && pk.x > visibleLeft - 50 && pk.x < visibleRight + 50) {
          drawCoursePickup(ctx, pk, elapsed, p.inkColor, level.landmark);
        }
      }
      if (zone !== 'boss') {
        for (const m of monsters) {
          if (m.x > visibleLeft - 80 && m.x < visibleRight + 80) {
            const isDying = m.hp <= 0 && m.deathTimer > 0;
            ctx.save();
            if (isDying) {
              const fade = Math.max(0, Math.min(1, m.deathTimer / 0.55));
              const lift = (1 - fade) * 26;
              const shakeX = Math.sin(elapsed * 65) * 4 * fade;
              ctx.globalAlpha = fade;
              ctx.translate(shakeX, -lift);
            }
            if (resolvedEventRef.current) {
              drawEventVillainSprite(
                ctx,
                m,
                elapsed,
                resolvedEventRef.current.villainSkin,
                isDying ? 0.2 : m.hitFlash
              );
            } else {
              drawPathMonster(ctx, m, elapsed, p, isDying ? 0.2 : m.hitFlash, level.landmark);
            }
            ctx.restore();
          }
        }
      }

      // 10. Boss & Boss Laser (visible when approaching or inside Boss Arena)
      if (boss.x < visibleRight + 140) {
        if (zone === 'boss' && boss.laserTimer > 0) {
          if (boss.laserTimer >= 0.26) {
            ctx.save();
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.78)';
            ctx.shadowColor = '#EF4444';
            ctx.shadowBlur = 10;
            ctx.setLineDash([12, 8]);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(course.arenaLeftX, boss.laserY);
            ctx.lineTo(boss.x, boss.laserY);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          } else {
            ctx.save();
            ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
            ctx.fillRect(course.arenaLeftX, boss.laserY - 24, boss.x - course.arenaLeftX, 48);
            ctx.fillStyle = '#EF4444';
            ctx.fillRect(course.arenaLeftX, boss.laserY - 14, boss.x - course.arenaLeftX, 28);
            ctx.fillStyle = '#FEF08A';
            ctx.fillRect(course.arenaLeftX, boss.laserY - 7, boss.x - course.arenaLeftX, 14);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(course.arenaLeftX, boss.laserY - 2.5, boss.x - course.arenaLeftX, 5);
            ctx.restore();
          }
        }

        ctx.fillStyle = 'rgba(20, 17, 15, 0.14)';
        ctx.beginPath();
        ctx.ellipse(boss.x, FLOOR_Y + 5, 58 * bossVisualScale, 12 * Math.min(1.8, bossVisualScale), 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(20, 17, 15, 0.34)';
        ctx.beginPath();
        ctx.ellipse(boss.x, FLOOR_Y + 4, 42 * bossVisualScale, 8 * Math.min(1.8, bossVisualScale), 0, 0, Math.PI * 2);
        ctx.fill();

        if (resolvedEventRef.current) {
          drawEventBossSprite(
            ctx,
            resolvedEventRef.current.bossTheme,
            boss.x,
            boss.y,
            bossVisualScale,
            boss.phase,
            elapsed,
            boss.hitFlash,
            boss.mood,
            isAr ? 'ar' : 'en',
            heroRef.current,
            activeEventRef.current
              ? isAr
                ? activeEventRef.current.headlineAr
                : activeEventRef.current.headline
              : level.stageTitle
          );
        } else {
          drawRubberHoseBoss(
            ctx,
            level.shape,
            boss.x,
            boss.y,
            bossVisualScale,
            boss.phase,
            elapsed,
            level.palette,
            boss.hitFlash,
            boss.mood === 'laugh' || boss.laughTimer > 0,
            isAr ? 'ar' : 'en',
            level.landmark,
            boss.mood,
            heroRef.current,
            isAr ? level.countryAr : level.country
          );
        }
      }

      // 11. Hero & Aegis Shield Aura
      const keys = keysRef.current;
      const aimUp = Boolean(keys['ArrowUp'] || keys['KeyW'] || keys['w']);
      const ducking = Boolean((keys['ArrowDown'] || keys['KeyS'] || keys['s']) && player.onGround);
      drawRubberHoseHero(
        ctx,
        player.x,
        player.y,
        player.facing,
        heroRef.current,
        elapsed,
        Math.abs(player.vx) > 5,
        ducking,
        player.dashTimer > 0,
        player.invulnTimer > 0,
        aimUp
      );

      const hasCharmShield = charmRef.current === 'twin_shield' && player.shieldReady;
      const totalShieldCharges = player.bonusShields + (hasCharmShield ? 1 : 0);
      if (totalShieldCharges > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = totalShieldCharges > 1 ? 3.2 : 2.4;
        ctx.beginPath();
        ctx.arc(player.x, player.y - 30, 35 + Math.sin(elapsed * 6) * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (totalShieldCharges > 1) {
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([7, 6]);
          ctx.beginPath();
          ctx.arc(player.x, player.y - 30, 41 + Math.sin(elapsed * 8) * 1.5, elapsed * 2, elapsed * 2 + Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#0284C7';
          ctx.strokeStyle = '#FACC15';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(player.x + 26, player.y - 54, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`×${totalShieldCharges}`, player.x + 26, player.y - 53.5);
        }
        ctx.restore();
      }

      if (player.energyBoostTimer > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.9)';
        ctx.lineWidth = 2.8;
        ctx.setLineDash([8, 5]);
        ctx.beginPath();
        ctx.arc(player.x, player.y - 30, 39 + Math.sin(elapsed * 12) * 3, elapsed * 5, elapsed * 5 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // 12. Player Bullets with Event Spotlight Skins or Motion Ribbon Trails
      for (const b of bullets) {
        if (resolvedEventRef.current) {
          drawEventBulletSprite(ctx, b, resolvedEventRef.current.weaponSkin, elapsed);
          continue;
        }
        ctx.save();
        const isEx = b.kind === 'ex';
        const isBeam = b.kind === 'laser_rail';
        const spd = Math.hypot(b.vx, b.vy) || 1;
        const trailLen = isBeam ? 58 : isEx ? 44 : 18;
        const tx = b.x - (b.vx / spd) * trailLen;
        const ty = b.y - (b.vy / spd) * trailLen;

        ctx.strokeStyle = b.color;
        ctx.globalAlpha = isBeam ? 0.85 : isEx ? 0.45 : 0.35;
        ctx.lineWidth = b.radius * (isBeam ? 1.7 : isEx ? 1.5 : 1.15);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = isBeam || isEx ? 18 : 8;
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#14110F';
        ctx.lineWidth = isEx ? 2.6 : 1.8;
        if (isBeam) {
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(tx + (b.vx / spd) * 10, ty + (b.vy / spd) * 10);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 13. Enemy Projectiles with Pink Parry Star Halos
      for (const pr of enemyProj) {
        ctx.save();
        if (pr.pink) {
          const glowR = pr.radius + 9 + Math.sin(elapsed * 12 + pr.id) * 2.5;
          const pg = ctx.createRadialGradient(pr.x, pr.y, pr.radius * 0.4, pr.x, pr.y, glowR);
          pg.addColorStop(0, 'rgba(244, 114, 182, 0.55)');
          pg.addColorStop(1, 'rgba(244, 114, 182, 0)');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, glowR, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(253, 242, 248, 0.85)';
          ctx.lineWidth = 1.6;
          for (let s = 0; s < 4; s++) {
            const ang = elapsed * 5 + (s * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(pr.x + Math.cos(ang) * (pr.radius + 2), pr.y + Math.sin(ang) * (pr.radius + 2));
            ctx.lineTo(pr.x + Math.cos(ang) * (pr.radius + 7), pr.y + Math.sin(ang) * (pr.radius + 7));
            ctx.stroke();
          }
        } else {
          ctx.shadowColor = '#F97316';
          ctx.shadowBlur = 9;
        }

        ctx.fillStyle = pr.pink ? '#EC4899' : '#F97316';
        ctx.strokeStyle = pr.pink ? '#FDF2F8' : '#14110F';
        ctx.lineWidth = pr.pink ? 3 : 2.2;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(pr.x - pr.radius * 0.28, pr.y - pr.radius * 0.28, pr.pink ? 3.6 : 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 14. Expanding Shockwave Rings + Particles + Popups
      for (const rg of rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rg.life / rg.maxLife);
        ctx.strokeStyle = rg.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(rg.x, rg.y, rg.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of particles) {
        ctx.save();
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 6;
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#14110F';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      for (const fp of popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, fp.life / fp.maxLife);
        ctx.font = 'bold 16px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#14110F';
        ctx.strokeText(fp.text, fp.x, fp.y);
        ctx.fillStyle = fp.color;
        ctx.fillText(fp.text, fp.x, fp.y);
        ctx.restore();
      }

      ctx.restore(); // END WORLD-SPACE CAMERA TRANSFORM

      // 14b. Astra 6.3 Foreground Parallax Framing Silhouettes (camX * 1.18)
      ctx.save();
      const fgTileW = 540;
      const fgOff = -(((camX * 1.18) % fgTileW + fgTileW) % fgTileW);
      ctx.fillStyle = 'rgba(15, 13, 12, 0.45)';
      for (let f = 0; f < 3; f++) {
        const fx = fgOff + f * fgTileW;
        ctx.beginPath();
        ctx.moveTo(fx + 60, STAGE_H);
        ctx.quadraticCurveTo(fx + 74, STAGE_H - 36, fx + 92, STAGE_H);
        ctx.moveTo(fx + 290, STAGE_H);
        ctx.quadraticCurveTo(fx + 312, STAGE_H - 42, fx + 334, STAGE_H);
        ctx.fill();
      }
      ctx.restore();

      // 15. Crimson Theater Curtain Edge Drapes
      const drawCurtain = (left: boolean) => {
        ctx.save();
        const grad = ctx.createLinearGradient(left ? 0 : STAGE_W, 0, left ? 66 : STAGE_W - 66, 0);
        grad.addColorStop(0, '#450A0A');
        grad.addColorStop(0.55, '#991B1B');
        grad.addColorStop(1, '#7F1D1D');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#14110F';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (left) {
          ctx.moveTo(0, 0);
          ctx.lineTo(64, 0);
          ctx.quadraticCurveTo(32, 128, 0, 218);
        } else {
          ctx.moveTo(STAGE_W, 0);
          ctx.lineTo(STAGE_W - 64, 0);
          ctx.quadraticCurveTo(STAGE_W - 32, 128, STAGE_W, 218);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      };
      drawCurtain(true);
      drawCurtain(false);

      // 16. Vintage Film Scratch, Vignette & Double-Line Cinema Bezel
      ctx.save();
      ctx.strokeStyle = 'rgba(255,248,220,0.09)';
      ctx.lineWidth = 1;
      for (let s = 0; s < 3; s++) {
        const sx = (elapsed * 190 + s * 310) % STAGE_W;
        ctx.beginPath();
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx + 2, STAGE_H);
        ctx.stroke();
      }
      const vig = ctx.createRadialGradient(
        STAGE_W / 2,
        STAGE_H / 2,
        STAGE_W * 0.34,
        STAGE_W / 2,
        STAGE_H / 2,
        STAGE_W * 0.65
      );
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(20, 14, 10, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(8, 8, STAGE_W - 16, STAGE_H - 16);
      ctx.restore();

      // Opening Course & Boss Banner
      if (elapsed < 1.7 && status === 'playing' && !cutsceneRef.current) {
        ctx.save();
        ctx.fillStyle = 'rgba(20, 14, 10, 0.84)';
        ctx.fillRect(STAGE_W / 2 - 290, STAGE_H / 2 - 42, 580, 84);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.strokeRect(STAGE_W / 2 - 290, STAGE_H / 2 - 42, 580, 84);
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 24px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          isAr
            ? activeEventRef.current?.headlineAr || level.titleCardAr
            : (activeEventRef.current?.headline || level.titleCard).toUpperCase(),
          STAGE_W / 2,
          STAGE_H / 2 - 4
        );
        ctx.fillStyle = '#FFFDF5';
        ctx.font = 'bold 13px sans-serif';
        ctx.fillText(
          isAr
            ? `تجاوز الفخاخ والوحوش للوصول إلى ${activeEventRef.current?.bossNameAr || level.bossNameAr}!`
            : `RUN THE GAUNTLET TO FACE ${(activeEventRef.current?.bossName || level.bossName).toUpperCase()}!`,
          STAGE_W / 2,
          STAGE_H / 2 + 24
        );
        ctx.restore();
      } else if (bossBannerTimer > 0 && status === 'playing') {
        ctx.save();
        ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
        ctx.fillRect(STAGE_W / 2 - 260, 76, 520, 62);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.strokeRect(STAGE_W / 2 - 260, 76, 520, 62);
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 20px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          isAr
            ? `مواجهة الزعيم: ${activeEventRef.current?.bossNameAr || level.bossNameAr}`
            : `SHOWDOWN: ${(activeEventRef.current?.bossName || level.bossName).toUpperCase()}`,
          STAGE_W / 2,
          114
        );
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.035, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      stepSimulation(dt);
      renderScene();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      triggerBossWarpRef.current = null;
      triggerBossMoodRef.current = null;
      grantShieldRef.current = null;
      jumpToShieldRef.current = null;
      window.cancelAnimationFrame(rafId);
    };
  }, [level, livePack, diffMult, liveDiff, runNonce, isAr]);

  const bossHpPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const charmMeta = CUPHEAD_CHARMS.find((c) => c.id === liveCharm) ?? CUPHEAD_CHARMS[0];

  return (
    <section className="space-y-3">
      {/* Private Owner Evaluation Bar — Strictly outside the game canvas & NEVER exported into published builds */}
      <div className="rounded-xl bg-[#FEFCE8] border border-dashed border-[#CA8A04] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#854D0E]">
          <Eye className="w-4 h-4 text-[#A16207] shrink-0" />
          <span className="font-semibold">
            {isAr ? 'لوحة التقييم الخاصة بالمالك (خارج اللعبة — لا تُصدّر):' : 'Private Owner Evaluation (Outside Game — Not Exported):'}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {levelIndex > 0 && (
            <button
              type="button"
              onClick={() => {
                startAtBossRef.current = true;
                onSelectLevel(levelIndex - 1, true);
              }}
              className="px-2.5 py-1 rounded-md bg-white hover:bg-[#FEF9C3] border border-[#EAB308] text-[11px] font-semibold text-[#854D0E] cursor-pointer whitespace-nowrap"
            >
              {isAr ? `الوحش السابق (${levelIndex})` : `← Boss ${levelIndex}`}
            </button>
          )}
          <button
            type="button"
            onClick={triggerEvalJumpToBoss}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#A16207] hover:bg-[#854D0E] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {isAr ? `انتقال مباشر إلى الوحش النهائي (${level.bossNameAr})` : `Jump Directly to Final Boss (${level.bossName})`}
            </span>
          </button>
          <button
            type="button"
            onClick={triggerEvalJumpToShield}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            title={isAr ? 'الانتقال مباشرة أمام الدرع لالتقاطه وتجربته' : 'Warp directly in front of the Shield pickup for testing'}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{isAr ? 'الوصول للدرع' : 'Jump to Shield'}</span>
          </button>
          <button
            type="button"
            onClick={triggerEvalGrantShield}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            title={isAr ? 'إضافة درع واقٍ للبطل أثناء مواجهة الوحش للتجربة' : 'Grant a protective shield to the hero for testing'}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>
              {isAr ? `إضافة درع (${hud.bonusShields}/3)` : `Add Shield (${hud.bonusShields}/3)`}
            </span>
          </button>
          {levelIndex < game.levels.length - 1 && (
            <button
              type="button"
              onClick={() => {
                startAtBossRef.current = true;
                onSelectLevel(levelIndex + 1, true);
              }}
              className="px-2.5 py-1 rounded-md bg-white hover:bg-[#FEF9C3] border border-[#EAB308] text-[11px] font-semibold text-[#854D0E] cursor-pointer whitespace-nowrap"
            >
              {isAr ? `الوحش التالي (${levelIndex + 2})` : `Boss ${levelIndex + 2} →`}
            </button>
          )}
          <span className="hidden sm:inline-block w-px h-4 bg-[#EAB308]/50 mx-0.5" />
          <button
            type="button"
            onClick={() => triggerEvalMood('laugh')}
            className="px-2 py-1 rounded-md bg-amber-100 hover:bg-amber-200 border border-amber-400 text-[11px] font-semibold text-amber-900 cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'ضحكة' : 'Laugh'}
          </button>
          <button
            type="button"
            onClick={() => triggerEvalMood('scream')}
            className="px-2 py-1 rounded-md bg-rose-100 hover:bg-rose-200 border border-rose-400 text-[11px] font-semibold text-rose-900 cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'صرخة' : 'Scream'}
          </button>
          <button
            type="button"
            onClick={() => triggerEvalMood('rage')}
            className="px-2 py-1 rounded-md bg-red-100 hover:bg-red-200 border border-red-400 text-[11px] font-semibold text-red-900 cursor-pointer whitespace-nowrap"
          >
            {isAr ? 'غضب' : 'Rage'}
          </button>
        </div>
      </div>

      {/* Top Runner Bar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isAr ? `المراحل (${game.levels.length})` : `All ${game.levels.length} Levels`}</span>
            </button>
            <CupheadHeroAvatar heroStyle={liveHero} size={40} />
            <div className="min-w-0">
              <div className="text-[11px] text-[#5B6472] truncate">
                {isAr
                  ? `${level.countryAr} · ${level.cityAr} · ${level.actNameAr}`
                  : `${level.country} · ${level.city} · ${level.actName}`}{' '}
                · {isAr ? charmMeta.nameAr : charmMeta.name}
              </div>
              <h2 className="font-display text-sm sm:text-base font-semibold text-[#111827] truncate">
                {isAr
                  ? `${resolvedEvent ? getWorldThemeMeta(resolvedEvent.worldTheme).labelAr : level.stageTitleAr} — ${resolvedEvent ? getBossThemeMeta(resolvedEvent.bossTheme).labelAr : level.bossNameAr}`
                  : `${resolvedEvent ? getWorldThemeMeta(resolvedEvent.worldTheme).label : level.stageTitle} — ${resolvedEvent ? getBossThemeMeta(resolvedEvent.bossTheme).label : level.bossName}`}
              </h2>
              {activeEvent && resolvedEvent && (
                <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[11px] text-[#92400E] bg-[#FEFCE8] border border-[#FDE047] rounded-md px-2 py-0.5 w-fit max-w-full">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span className="font-semibold truncate">
                    {isAr ? activeEvent.headlineAr : activeEvent.headline}
                  </span>
                  <span className="text-[#78350F] hidden sm:inline">
                    ({isAr ? getWeaponSkinMeta(resolvedEvent.weaponSkin).labelAr : getWeaponSkinMeta(resolvedEvent.weaponSkin).label} ·{' '}
                    {isAr ? getVillainSkinMeta(resolvedEvent.villainSkin).labelAr : getVillainSkinMeta(resolvedEvent.villainSkin).label} ·{' '}
                    {isAr ? getObstacleSkinMeta(resolvedEvent.obstacleSkin).labelAr : getObstacleSkinMeta(resolvedEvent.obstacleSkin).label})
                  </span>
                  {onClearEvent && (
                    <button
                      type="button"
                      onClick={onClearEvent}
                      className="p-0.5 rounded hover:bg-[#FEF08A] cursor-pointer"
                      title={isAr ? 'إلغاء ثيم الحدث' : 'Clear Event Theme'}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Weapon Toggle A/B */}
            <div className="flex items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
              {(['A', 'B'] as const).map((slot) => {
                const sId = slot === 'A' ? liveShotA : liveShotB;
                const w = CUPHEAD_WEAPONS.find((x) => x.id === sId) ?? CUPHEAD_WEAPONS[0];
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setActiveSlot(slot)}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                      activeSlot === slot ? 'bg-[#111827] text-white' : 'text-[#5B6472] hover:text-[#111827]'
                    }`}
                  >
                    {isAr ? w.nameAr : w.name}
                  </button>
                );
              })}
            </div>

            {onEditIn2DStudio && (
              <button
                type="button"
                onClick={() => onEditIn2DStudio(level.levelNumber)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#FECACA] text-xs font-semibold text-[#B91C1C] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>{isAr ? 'تعديل في ستوديو 2D' : '2D Studio'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCountryArsenalAuto((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                countryArsenalAuto
                  ? 'bg-[#FEF3C7] border-[#F59E0B] text-[#92400E]'
                  : 'bg-white border-[#E2E5EA] text-[#5B6472]'
              }`}
              title={isAr ? 'مزامنة السلاح والأداة تلقائياً حسب البلد' : 'Auto-sync signature weapon & tool per country'}
            >
              <Shield className="w-3.5 h-3.5" />
              <span>
                {countryArsenalAuto
                  ? isAr
                    ? 'ترسانة البلد: تلقائي'
                    : 'Country Gear: Auto'
                  : isAr
                    ? 'ترسانة: مخصص'
                    : 'Gear: Custom'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAutoFire((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                autoFire
                  ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                  : 'bg-white border-[#E2E5EA] text-[#5B6472]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>{isAr ? 'إطلاق تلقائي' : 'Auto-Fire'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((v) => !v)}
              className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer shrink-0"
              title={soundOn ? 'Mute' : 'Unmute'}
            >
              {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setPaused((v) => !v)}
              className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer shrink-0"
              title={paused ? 'Resume' : 'Pause'}
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => triggerRestart(false)}
              className="p-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] cursor-pointer shrink-0"
              title={isAr ? 'إعادة المسار' : 'Restart Course'}
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Character, Weapons, Tools/Charms, Monster Pack & Difficulty Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-2 border-t border-[#ECEEF2]">
          <select
            value={liveHero}
            aria-label="Hero"
            onChange={(e) => {
              const val = e.target.value as CupheadHeroStyle;
              setLiveHero(val);
              onChangeHero?.(val);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs font-medium text-[#111827]"
          >
            {CUPHEAD_HERO_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
              <optgroup key={cat.id} label={isAr ? cat.labelAr : cat.label}>
                {CUPHEAD_HERO_ROSTER.filter((h) => h.category === cat.id).map((h) => (
                  <option key={h.id} value={h.id}>
                    {isAr ? h.nameAr : h.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <select
            value={liveShotA}
            aria-label="Weapon A"
            onChange={(e) => {
              const val = e.target.value as CupheadShotType;
              setCountryArsenalAuto(false);
              setLiveShotA(val);
              setActiveSlot('A');
              onChangeShotA?.(val);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs font-medium text-[#111827]"
          >
            {CUPHEAD_WEAPONS.map((w) => (
              <option key={w.id} value={w.id}>
                {isAr ? w.nameAr : w.name}
              </option>
            ))}
          </select>

          <select
            value={liveShotB}
            aria-label="Weapon B"
            onChange={(e) => {
              const val = e.target.value as CupheadShotType;
              setLiveShotB(val);
              setActiveSlot('B');
              onChangeShotB?.(val);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs font-medium text-[#111827]"
          >
            {CUPHEAD_WEAPONS.map((w) => (
              <option key={w.id} value={w.id}>
                {isAr ? `ثانوي: ${w.nameAr}` : `B: ${w.name}`}
              </option>
            ))}
          </select>

          <select
            value={liveCharm}
            aria-label="Tool Charm"
            onChange={(e) => {
              const val = e.target.value as CupheadCharmType;
              setCountryArsenalAuto(false);
              setLiveCharm(val);
              onChangeCharm?.(val);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs font-medium text-[#111827]"
          >
            {CUPHEAD_CHARMS.map((c) => (
              <option key={c.id} value={c.id}>
                {isAr ? c.nameAr : c.name}
              </option>
            ))}
          </select>

          <select
            value={livePack}
            aria-label="Monsters Pack"
            onChange={(e) => {
              const val = e.target.value as CupheadMonsterPack;
              setLivePack(val);
              onChangeMonsterPack?.(val);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#D8DCE3] bg-[#F8FAFC] text-xs font-medium text-[#111827]"
          >
            {CUPHEAD_MONSTER_PACKS.map((pk) => (
              <option key={pk.id} value={pk.id}>
                {isAr ? pk.nameAr : pk.name}
              </option>
            ))}
          </select>

          <select
            value={liveDiff}
            aria-label="Difficulty Tier"
            onChange={(e) => {
              const val = e.target.value as CupheadDifficultyTier;
              setLiveDiff(val);
              onChangeDifficultyTier?.(val);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[#D8DCE3] bg-[#FEF2F2] text-xs font-semibold text-[#B91C1C]"
          >
            {CUPHEAD_DIFFICULTY_TIERS.map((d) => (
              <option key={d.id} value={d.id}>
                {isAr ? d.nameAr : d.name}
              </option>
            ))}
          </select>
        </div>

        {/* Live Potions, Energy Drinks, Upgrade Shrines & Auto/Optional Upgrade Mode */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#ECEEF2]">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                spawnDropQueueRef.current.push('life_potion');
                onAddCustomDrop?.('life_potion');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[11px] font-semibold text-[#B91C1C] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Droplet className="w-3.5 h-3.5" />
              <span>{isAr ? '+ مشروب عمر' : '+ Life Drink'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                spawnDropQueueRef.current.push('energy_potion');
                onAddCustomDrop?.('energy_potion');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#A5F3FC] bg-[#ECFEFF] hover:bg-[#CFFAFE] text-[11px] font-semibold text-[#0E7490] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{isAr ? '+ مشروب طاقة' : '+ Energy Drink'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                spawnDropQueueRef.current.push('upgrade_shrine');
                onAddCustomDrop?.('upgrade_shrine');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#FDE68A] bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[11px] font-semibold text-[#92400E] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowUpCircle className="w-3.5 h-3.5" />
              <span>{isAr ? '+ محطة ترقية' : '+ Upgrade Shrine'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              const next: CupheadUpgradeMode = liveUpgradeMode === 'auto' ? 'optional' : 'auto';
              setLiveUpgradeMode(next);
              onChangeUpgradeMode?.(next);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md border text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              liveUpgradeMode === 'auto'
                ? 'bg-[#ECFDF5] border-[#6EE7B7] text-[#047857]'
                : 'bg-[#F5F3FF] border-[#C4B5FD] text-[#6D28D9]'
            }`}
          >
            <ArrowUpCircle className="w-3.5 h-3.5" />
            <span>
              {liveUpgradeMode === 'auto'
                ? isAr
                  ? 'الترقية: آلية (تلقائية)'
                  : 'Upgrades: Auto'
                : isAr
                  ? 'الترقية: اختيارية (عند الجمع أو الموقع)'
                  : 'Upgrades: Optional'}
            </span>
          </button>
        </div>
      </div>

      {/* Live Battle & Course Route HUD Bar (Above Canvas) */}
      <div className="rounded-xl bg-[#1C1917] text-[#FFFDF5] px-4 py-2.5 space-y-2 border border-[#14110F]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <CupheadHeroAvatar heroStyle={liveHero} size={28} />
            <div className="flex items-center gap-1.5">
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < hud.hp ? 'text-[#EF4444] fill-[#EF4444]' : 'text-[#57534E]'
                  }`}
                />
              ))}
              <span className="text-xs font-code tabular-nums ml-1">
                HP {hud.hp}/{hud.maxHp}
              </span>
            </div>

            {(hud.bonusShields > 0 || (liveCharm === 'twin_shield' && hud.shieldReady)) && (
              <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/50 text-sky-300 text-xs font-code tabular-nums">
                <Shield className="w-3.5 h-3.5 fill-sky-400/30" />
                <span>
                  {isAr ? 'درع' : 'SHIELD'} ×{hud.bonusShields + (liveCharm === 'twin_shield' && hud.shieldReady ? 1 : 0)}
                </span>
              </div>
            )}

            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <span
                  key={i}
                  className={`w-3.5 h-5 rounded-sm border text-[9px] font-bold flex items-center justify-center ${
                    i < hud.cards
                      ? 'bg-[#FACC15] border-[#FEF08A] text-[#14110F]'
                      : 'bg-[#292524] border-[#44403C] text-[#78716C]'
                  }`}
                >
                  ★
                </span>
              ))}
              <span className="text-[11px] text-[#FDE047] font-code ml-1 tabular-nums">
                {hud.cards >= 5 ? 'SUPER' : `EX ${hud.cards}/5`}
              </span>
            </div>

            <span className="text-xs text-[#F472B6] font-code tabular-nums">
              {isAr ? `صد: ${hud.parries}` : `Parry: ${hud.parries}`}
            </span>
            <span className="text-xs text-[#FDE047] font-code tabular-nums">
              {isAr
                ? `عملات: ${hud.coinsPicked}${hud.nextCoinTarget ? `/${hud.nextCoinTarget}` : ''}`
                : `Coins: ${hud.coinsPicked}${hud.nextCoinTarget ? `/${hud.nextCoinTarget}` : ''}`}
            </span>
            <span className="text-xs text-[#FBBF24] font-code tabular-nums font-semibold">
              {isAr ? `سلاح Lv.${hud.weaponLevel}` : `Wpn Lv.${hud.weaponLevel}`}
            </span>
            <span className="text-xs text-[#A7F3D0] font-code tabular-nums">
              {isAr
                ? `الوحوش: ${hud.monstersTotal - hud.monstersLeft}/${hud.monstersTotal}`
                : `Monsters: ${hud.monstersTotal - hud.monstersLeft}/${hud.monstersTotal}`}
            </span>
            <span className="text-xs text-[#C4B5FD] font-code tabular-nums">
              {isAr
                ? `الألغاز: ${hud.puzzlesSolved}/${hud.puzzlesTotal}`
                : `Puzzles: ${hud.puzzlesSolved}/${hud.puzzlesTotal}`}
            </span>
            {hud.energyBoostSec > 0 && (
              <span className="text-xs text-[#22D3EE] font-code tabular-nums">
                {isAr ? `طاقة: ${hud.energyBoostSec}ث` : `Energy: ${hud.energyBoostSec}s`}
              </span>
            )}
            {hud.relicBoostSec > 0 && (
              <span className="text-xs text-[#FACC15] font-code tabular-nums">
                {isAr ? `تعويذة: ${hud.relicBoostSec}ث` : `Relic: ${hud.relicBoostSec}s`}
              </span>
            )}
          </div>

          {/* Course Progress Track OR Boss HP Bar */}
          {hud.zone === 'course' ? (
            <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
              <span className="text-xs font-semibold text-[#93C5FD] whitespace-nowrap tabular-nums">
                {isAr
                  ? `المسار ${hud.progressPct}% · ${hud.distanceM}/${hud.totalDistanceM}م`
                  : `Course ${hud.progressPct}% · ${hud.distanceM}/${hud.totalDistanceM}m`}
              </span>
              <div className="relative flex-1 h-3 rounded-full bg-[#292524] border border-[#44403C] overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8] transition-all duration-100"
                  style={{ width: `${hud.progressPct}%` }}
                />
                <span
                  title="Checkpoint"
                  className={`absolute top-0 bottom-0 left-[52%] w-1 ${
                    hud.checkpointReached ? 'bg-[#22C55E]' : 'bg-[#FACC15]'
                  }`}
                />
              </div>
              <span className="text-[11px] text-[#FEF08A] font-semibold whitespace-nowrap">
                {isAr ? '← الزعيم' : '→ Boss'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
              <span className="text-xs font-semibold text-[#FEF08A] whitespace-nowrap">
                {isAr ? `الزعيم · الطور ${hud.phase}/3` : `Boss · Phase ${hud.phase}/3`}
              </span>
              <div className="relative flex-1 h-3 rounded-full bg-[#292524] border border-[#44403C] overflow-hidden">
                <div
                  className="h-full bg-[#DC2626] transition-all duration-100"
                  style={{ width: `${bossHpPct}%` }}
                />
                <span className="absolute top-0 bottom-0 left-[32%] w-0.5 bg-[#FFFDF5]/50" />
                <span className="absolute top-0 bottom-0 left-[66%] w-0.5 bg-[#FFFDF5]/50" />
              </div>
              <span className="text-xs font-code tabular-nums text-[#E7E5E4] whitespace-nowrap">
                {formatCompactHp(hud.bossHp)} / {formatCompactHp(hud.bossMaxHp)}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main 1930s Cartoon Canvas Viewport */}
      <div className="relative rounded-xl overflow-hidden border-2 border-[#14110F] bg-[#14110F] shadow-sm">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          className="w-full h-auto block select-none"
        />

        {/* Pre-Battle Story Cutscene Card */}
        {showCutscene && hud.status === 'playing' && activeStoryBeat && (
          <div className="absolute inset-0 bg-[#14110F]/85 flex items-center justify-center p-4">
            <div className="rounded-xl bg-[#FFFDF7] text-[#14110F] border-2 border-[#14110F] p-5 sm:p-6 max-w-xl w-full space-y-3 shadow-2xl">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5E7EB] pb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#B91C1C]">
                  <BookOpen className="w-4 h-4" />
                  <span>
                    {isAr ? storyScenario.storyTitleAr : storyScenario.storyTitle} ·{' '}
                    {isAr ? level.actNameAr : level.actName}
                  </span>
                </div>
                <span className="font-code text-[11px] text-[#5B6472] tabular-nums">
                  {isAr ? `مستوى ${level.levelNumber}/${game.levels.length}` : `Stage ${level.levelNumber}/${game.levels.length}`}
                </span>
              </div>

              <div className="flex items-start gap-3">
                <CupheadHeroAvatar heroStyle={liveHero} size={46} />
                <div className="space-y-1.5 flex-1 min-w-0">
                  <div className="text-xs font-semibold text-[#111827]">
                    {isAr ? activeStoryBeat.titleAr : activeStoryBeat.title} —{' '}
                    <span className="text-[#D97706]">
                      {isAr ? activeStoryBeat.speakerAr : activeStoryBeat.speaker}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#374151] leading-relaxed">
                    &ldquo;{isAr ? activeStoryBeat.dialogueAr : activeStoryBeat.dialogue}&rdquo;
                  </p>
                </div>
              </div>

              {activeEvent && resolvedEvent && (
                <div className="rounded-lg bg-[#FEFCE8] border border-[#FACC15] px-3 py-2 text-[11px] text-[#854D0E] space-y-0.5">
                  <div className="font-bold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{isAr ? `حدث مفعّل (مستوى ${level.levelNumber}): ${activeEvent.headlineAr}` : `Active Event (Stage ${level.levelNumber}): ${activeEvent.headline}`}</span>
                  </div>
                  <div>
                    {isAr ? activeEvent.summaryAr : activeEvent.summary}
                  </div>
                  <div className="text-[#713F12]">
                    {isAr
                      ? `العالم: ${getWorldThemeMeta(resolvedEvent.worldTheme).labelAr} · الزعيم: ${getBossThemeMeta(resolvedEvent.bossTheme).labelAr} · السلاح: ${getWeaponSkinMeta(resolvedEvent.weaponSkin).labelAr} · الأشرار: ${getVillainSkinMeta(resolvedEvent.villainSkin).labelAr}`
                      : `World: ${getWorldThemeMeta(resolvedEvent.worldTheme).label} · Boss: ${getBossThemeMeta(resolvedEvent.bossTheme).label} · Weapon: ${getWeaponSkinMeta(resolvedEvent.weaponSkin).label} · Villains: ${getVillainSkinMeta(resolvedEvent.villainSkin).label}`}
                  </div>
                </div>
              )}

              <div className="rounded-lg bg-[#FEF3C7] border border-[#F59E0B] px-3 py-2 text-[11px] text-[#92400E] space-y-1">
                <div>
                  <strong>{isAr ? 'الموقع العالمي: ' : 'Location: '}</strong>
                  {isAr
                    ? `${level.cityAr}، ${level.countryAr} — ${level.scenarioSummaryAr}`
                    : `${level.city}, ${level.country} — ${level.scenarioSummary}`}
                </div>
                <div>
                  <strong>{isAr ? 'الوحوش والفخاخ: ' : 'Monsters & Traps: '}</strong>
                  {isAr
                    ? `${level.worldMonsterThemeAr ?? worldProfile.worldMonsterThemeAr} · ${level.worldTrapThemeAr ?? worldProfile.worldTrapThemeAr}`
                    : `${level.worldMonsterTheme ?? worldProfile.worldMonsterTheme} · ${level.worldTrapTheme ?? worldProfile.worldTrapTheme}`}
                </div>
                <div>
                  <strong>{isAr ? 'السلاح والأداة واللغز: ' : 'Arsenal & Puzzle: '}</strong>
                  {isAr
                    ? `${level.worldToolNameAr ?? worldProfile.worldToolNameAr} · ${level.worldPuzzleTitleAr ?? worldProfile.worldPuzzleTitleAr}`
                    : `${level.worldToolName ?? worldProfile.worldToolName} · ${level.worldPuzzleTitle ?? worldProfile.worldPuzzleTitle}`}
                </div>
                <div>
                  <strong>{isAr ? 'المؤثرات: ' : 'Visual FX: '}</strong>
                  {isAr
                    ? level.worldVfxLabelAr ?? worldProfile.worldVfxLabelAr
                    : level.worldVfxLabel ?? worldProfile.worldVfxLabel}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCutscene(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? `انطلق في مسار ${level.bossNameAr}` : `Start Course → ${level.bossName}`}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Optional Upgrade Choice Overlay */}
        {pendingUpgrade && !showCutscene && hud.status === 'playing' && (
          <div className="absolute inset-0 bg-[#14110F]/80 flex items-center justify-center p-4">
            <div className="rounded-xl bg-[#FFFDF7] text-[#14110F] border-2 border-[#14110F] p-5 max-w-md w-full space-y-4 shadow-2xl">
              <div className="text-center space-y-1">
                <div className="font-display text-lg font-bold text-[#B45309]">
                  {isAr ? 'اختر ترقيتك الاختيارية!' : 'OPTIONAL UPGRADE READY!'}
                </div>
                <p className="text-xs text-[#5B6472]">
                  {pendingUpgrade.source === 'coins'
                    ? isAr
                      ? `جمعت ${pendingUpgrade.coins} عملة — اختر مكافأتك أو تخطَّها:`
                      : `Reached coin milestone (${pendingUpgrade.coins}) — pick a bonus or skip:`
                    : isAr
                      ? 'وصلت إلى محطة الترقية — اختر تعزيزك:'
                      : 'Reached Upgrade Shrine — choose your boost:'}
                </p>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => upgradeActionRef.current?.('weapon')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-[#F59E0B] text-xs font-semibold text-[#92400E] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <ArrowUpCircle className="w-4 h-4" />
                    {pendingUpgrade.weaponLevel < 4
                      ? isAr
                        ? `ترقية السلاح (Lv.${pendingUpgrade.weaponLevel} ← Lv.${pendingUpgrade.weaponLevel + 1})`
                        : `Upgrade Weapon (Lv.${pendingUpgrade.weaponLevel} → Lv.${pendingUpgrade.weaponLevel + 1})`
                      : isAr
                        ? 'أقصى مستوى (+2 كروت EX)'
                        : 'Max Weapon (+2 EX Cards)'}
                  </span>
                  <span>+DMG</span>
                </button>
                <button
                  type="button"
                  onClick={() => upgradeActionRef.current?.('life')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#EF4444] text-xs font-semibold text-[#991B1B] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Droplet className="w-4 h-4" />
                    {isAr ? 'مشروب العمر (+1 أقصى حياة + شفاء)' : 'Life Elixir (+1 Max HP & Heal)'}
                  </span>
                  <span>+HP</span>
                </button>
                <button
                  type="button"
                  onClick={() => upgradeActionRef.current?.('energy')}
                  className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-[#ECFEFF] hover:bg-[#CFFAFE] border border-[#06B6D4] text-xs font-semibold text-[#0E7490] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    {isAr ? 'مشروب الطاقة (+2 EX + تسريع 12ث)' : 'Energy Drink (+2 EX & 12s Surge)'}
                  </span>
                  <span>+EX</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => upgradeActionRef.current?.('skip')}
                className="w-full py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-xs font-semibold text-[#5B6472] cursor-pointer"
              >
                {isAr ? 'تخطي والعودة للعب' : 'Skip & Continue'}
              </button>
            </div>
          </div>
        )}

        {/* Pause Overlay */}
        {paused && !showCutscene && hud.status === 'playing' && (
          <div className="absolute inset-0 bg-[#14110F]/80 flex items-center justify-center p-4">
            <div className="rounded-xl bg-[#FFFDF7] text-[#14110F] border-2 border-[#14110F] p-6 max-w-sm w-full text-center space-y-4 shadow-xl">
              <div className="font-display text-xl font-bold">
                {isAr ? 'تم إيقاف القتال مؤقتاً' : 'BATTLE PAUSED'}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>{isAr ? 'متابعة اللعب' : 'Resume'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerRestart(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] text-[#111827] text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة' : 'Restart'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Win / Loss Overlay Card */}
        {hud.status !== 'playing' && (
          <div className="absolute inset-0 bg-[#14110F]/80 flex items-center justify-center p-4">
            <div className="rounded-xl bg-[#FFFDF7] text-[#14110F] border-2 border-[#14110F] p-6 max-w-md w-full space-y-4 text-center shadow-xl">
              <div className="font-display text-2xl font-bold tracking-wide text-[#DC2626]">
                {hud.status === 'won'
                  ? isAr
                    ? 'ضربة قاضية — انتصرت!'
                    : 'A KNOCKOUT!'
                  : isAr
                    ? 'انتهت القلوب — حاول مجدداً!'
                    : 'YOU DIED — TRY AGAIN!'}
              </div>
              <p className="text-xs text-[#44403C]">
                {isAr ? level.bossNameAr : level.bossName} · {hud.elapsedSec}s ·{' '}
                {isAr ? `صد وردي: ${hud.parries}` : `Parries: ${hud.parries}`} ·{' '}
                {isAr ? `عملات: ${hud.coinsPicked}` : `Coins: ${hud.coinsPicked}`}
              </p>
              {hud.status === 'won' && level.levelNumber === game.levels.length && (
                <div className="rounded-lg bg-[#ECFDF5] border border-[#A7F3D0] p-3 text-xs text-[#065F46]">
                  {isAr ? storyScenario.epilogueAr : storyScenario.epilogue}
                </div>
              )}
              {hud.status === 'won' && (
                <div className="rounded-lg bg-[#FEF3C7] border border-[#F59E0B] py-2 px-4 inline-block">
                  <span className="text-xs font-semibold text-[#92400E]">
                    {isAr ? 'التقييم: ' : 'Rank Grade: '}
                  </span>
                  <span className="font-display text-xl font-bold text-[#B45309]">{hud.rank}</span>
                </div>
              )}
              {hud.status === 'won' && levelIndex < game.levels.length - 1 && (() => {
                const nextLv = game.levels[levelIndex + 1];
                const nextWp = getWorldBiomeProfile(nextLv.landmark);
                const nextGear = getLevelArsenal(nextLv.levelNumber, nextLv.landmark, liveHero);
                const nextShotAObj = CUPHEAD_WEAPONS.find((w) => w.id === nextGear.shotA);
                const nextShotBObj = CUPHEAD_WEAPONS.find((w) => w.id === nextGear.shotB);
                const nextEv = activeEvent
                  ? resolveEventStageProgression(activeEvent, nextLv.levelNumber, liveHero)
                  : null;
                return (
                  <div className="rounded-lg bg-[#F0F9FF] border border-[#BAE6FD] p-3 text-left text-[11px] text-[#0C4A6E] space-y-1">
                    <div className="font-bold text-[#0369A1]">
                      {isAr
                        ? `المستوى التالي (${nextLv.levelNumber}) يفتح عالماً وترسانة جديدة بالكامل:`
                        : `Next Stage (${nextLv.levelNumber}) Unlocks Full World & Arsenal Shift:`}
                    </div>
                    <div>
                      {isAr
                        ? `العالم والزعيم: ${nextEv ? `${getWorldThemeMeta(nextEv.worldTheme).labelAr} · ${getBossThemeMeta(nextEv.bossTheme).labelAr}` : `${nextLv.cityAr}، ${nextLv.countryAr} · ${nextLv.bossNameAr}`}`
                        : `World & Boss: ${nextEv ? `${getWorldThemeMeta(nextEv.worldTheme).label} · ${getBossThemeMeta(nextEv.bossTheme).label}` : `${nextLv.city}, ${nextLv.country} · ${nextLv.bossName}`}`}
                    </div>
                    <div>
                      {isAr
                        ? `الوحوش والألغاز: ${nextEv ? getVillainSkinMeta(nextEv.villainSkin).labelAr : nextWp.worldMonsterThemeAr} · ${nextWp.worldPuzzleTitleAr}`
                        : `Monsters & Puzzles: ${nextEv ? getVillainSkinMeta(nextEv.villainSkin).label : nextWp.worldMonsterTheme} · ${nextWp.worldPuzzleTitle}`}
                    </div>
                    <div>
                      {isAr
                        ? `الأسلحة الجديدة: ${nextShotAObj?.nameAr} + ${nextShotBObj?.nameAr}`
                        : `New Weapons: ${nextShotAObj?.name} + ${nextShotBObj?.name}`}
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                {hud.status === 'lost' && hud.checkpointReached && (
                  <button
                    type="button"
                    onClick={() => triggerRestart(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إكمال من نقطة الحفظ' : 'Retry Checkpoint'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => triggerRestart(false)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E5E7EB] border border-[#D8DCE3] text-xs font-semibold text-[#111827] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة المسار' : 'Restart Course'}</span>
                </button>
                {hud.status === 'won' && levelIndex < game.levels.length - 1 && (
                  <button
                    type="button"
                    onClick={() => onSelectLevel(levelIndex + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {isAr
                        ? `المستوى التالي (${levelIndex + 2}/${game.levels.length})`
                        : `Next Stage (${levelIndex + 2}/${game.levels.length})`}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls Strip & Touch Arcade Buttons */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#5B6472]">
          {isAr
            ? 'التحكم: A/D للجري عبر المسار · Space قفز وصد الأجراس/الضربات الوردية · K اندفاع · L ضربة EX · Q تبديل السلاح'
            : 'Controls: A/D Run Course · Space Jump & Pink Parry · K Smoke Dash · L EX Super · Q Swap Weapon'}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onPointerDown={() => (virtualInputRef.current.left = true)}
            onPointerUp={() => (virtualInputRef.current.left = false)}
            onPointerLeave={() => (virtualInputRef.current.left = false)}
            className="px-3 py-1.5 rounded-lg bg-[#F4F5F7] active:bg-[#D8DCE3] border border-[#E2E5EA] text-xs font-semibold select-none cursor-pointer"
          >
            ←
          </button>
          <button
            type="button"
            onPointerDown={() => (virtualInputRef.current.right = true)}
            onPointerUp={() => (virtualInputRef.current.right = false)}
            onPointerLeave={() => (virtualInputRef.current.right = false)}
            className="px-3 py-1.5 rounded-lg bg-[#F4F5F7] active:bg-[#D8DCE3] border border-[#E2E5EA] text-xs font-semibold select-none cursor-pointer"
          >
            →
          </button>
          <button
            type="button"
            onPointerDown={() => (virtualInputRef.current.jump = true)}
            onPointerUp={() => (virtualInputRef.current.jump = false)}
            onPointerLeave={() => (virtualInputRef.current.jump = false)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EFF6FF] active:bg-[#DBEAFE] border border-[#93C5FD] text-xs font-semibold text-[#1D4ED8] select-none cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{isAr ? 'قفز / صد' : 'Jump / Parry'}</span>
          </button>
          <button
            type="button"
            onPointerDown={() => (virtualInputRef.current.dash = true)}
            onPointerUp={() => (virtualInputRef.current.dash = false)}
            onPointerLeave={() => (virtualInputRef.current.dash = false)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#F4F5F7] active:bg-[#E5E7EB] border border-[#E2E5EA] text-xs font-semibold text-[#111827] select-none cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 text-[#D97706]" />
            <span>{isAr ? 'اندفاع' : 'Dash'}</span>
          </button>
          <button
            type="button"
            onPointerDown={() => (virtualInputRef.current.ex = true)}
            onPointerUp={() => (virtualInputRef.current.ex = false)}
            onPointerLeave={() => (virtualInputRef.current.ex = false)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FEF3C7] active:bg-[#FDE68A] border border-[#F59E0B] text-xs font-semibold text-[#92400E] select-none cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-[#DC2626]" />
            <span>{isAr ? 'ضربة EX' : 'EX Blast'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
