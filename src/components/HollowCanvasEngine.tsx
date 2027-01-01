import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CupheadEventSpec, CupheadHeroStyle } from '../types/cuphead';
import { CUPHEAD_HERO_CATEGORIES, CUPHEAD_HERO_ROSTER } from '../data/cupheadCatalog';
import {
  buildHollowCourse,
  getHollowHeroRivalry,
  getHollowLevelLoadout,
  HOLLOW_CHARMS,
  HOLLOW_DIFFICULTIES,
  HOLLOW_NAILS,
  HOLLOW_SKINS,
  HOLLOW_SPELLS,
} from '../data/hollowCatalog';
import {
  HollowCharmId,
  HollowDifficulty,
  HollowGameEdition,
  HollowKnightSkin,
  HollowNailStyle,
  HollowSpellId,
  HollowStoryBeat,
} from '../types/hollow';
import { Language } from '../types/forge';
import {
  playBossRageRoarSfx,
  playBossScreamSfx,
  playEvilBossLaughSfx,
  playExplosionSfx,
  playHollowBenchSfx,
  playHollowFocusSfx,
  playHollowSlashSfx,
  playHollowSpellSfx,
  playLevelSfx,
  playWarHornSfx,
  startLevelMusic,
  stopLevelMusic,
} from '../utils/gameAudioEngine';
import {
  drawHollowBench,
  drawHollowBoss,
  drawHollowCavernBackdrop,
  drawHollowEnemy,
  drawHollowKnightHero,
  drawHollowPickup,
  drawHollowPuzzle,
  drawHollowTopicProjectile,
  drawHollowTrapPit,
  HollowCharacterIcon,
} from './HollowArtwork';
import { resolveHollowTopicTheme } from '../data/hollowTopicTheme';

const STAGE_W = 960;
const STAGE_H = 540;
const FLOOR_Y = 446;

interface Props {
  edition: HollowGameEdition;
  levelIndex: number;
  language: Language;
  skin: HollowKnightSkin;
  nail: HollowNailStyle;
  spell: HollowSpellId;
  charms: HollowCharmId[];
  difficulty: HollowDifficulty;
  storyBeat?: HollowStoryBeat;
  startAtBoss?: boolean;
  activeEvent?: CupheadEventSpec | null;
  heroStyle?: CupheadHeroStyle | null;
  onClearEvent?: () => void;
  onHeroStyleChange?: (h: CupheadHeroStyle | null) => void;
  onSkinChange: (s: HollowKnightSkin) => void;
  onNailChange: (n: HollowNailStyle) => void;
  onSpellChange: (sp: HollowSpellId) => void;
  onCharmsChange?: (c: HollowCharmId[]) => void;
  onBack: () => void;
  onSelectLevel: (idx: number, startAtBoss?: boolean) => void;
  onLevelCleared: (
    levelNumber: number,
    rank: 'S' | 'A' | 'B' | 'C',
    timeSec: number,
    geoEarned: number
  ) => void;
}

interface SpellWave {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  damage: number;
  color: string;
  life: number;
  pierce: number;
}

interface EnemyShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
  deflected?: boolean;
}

interface BossProj {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  kind: 'orb' | 'pillar' | 'wave';
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface Popup {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

export function HollowCanvasEngine({
  edition,
  levelIndex,
  language,
  skin,
  nail,
  spell,
  charms,
  difficulty,
  storyBeat,
  startAtBoss = false,
  activeEvent = null,
  heroStyle = null,
  onClearEvent,
  onHeroStyleChange,
  onSkinChange,
  onNailChange,
  onSpellChange,
  onCharmsChange,
  onBack,
  onSelectLevel,
  onLevelCleared,
}: Props) {
  const isAr = language === 'ar';
  const level = edition.levels[Math.max(0, Math.min(edition.levels.length - 1, levelIndex))];
  const nextLevel =
    levelIndex < edition.levels.length - 1 ? edition.levels[levelIndex + 1] : null;
  const previewCourse = buildHollowCourse(level, 1.0);
  const nextCoursePreview = nextLevel ? buildHollowCourse(nextLevel, 1.0) : null;
  const topicTheme = resolveHollowTopicTheme(activeEvent, level, heroStyle);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const skinRef = useRef(skin);
  const nailRef = useRef(nail);
  const spellRef = useRef(spell);
  const charmsRef = useRef(charms);
  const diffRef = useRef(difficulty);
  const soundRef = useRef(true);
  const pausedRef = useRef(false);
  const introRef = useRef(!startAtBoss);
  const startAtBossRef = useRef(startAtBoss);
  const activeEventRef = useRef<CupheadEventSpec | null>(activeEvent);
  const topicThemeRef = useRef(topicTheme);
  const triggerBossWarpRef = useRef<(() => void) | null>(null);
  const triggerBossMoodRef = useRef<((mood: 'evil' | 'laugh' | 'scream' | 'rage') => void) | null>(null);
  const grantShieldRef = useRef<(() => void) | null>(null);
  const jumpToShieldRef = useRef<(() => void) | null>(null);

  skinRef.current = skin;
  nailRef.current = nail;
  spellRef.current = spell;
  charmsRef.current = charms;
  diffRef.current = difficulty;
  activeEventRef.current = activeEvent;
  topicThemeRef.current = topicTheme;

  const [autoGear, setAutoGear] = useState(true);
  const [soundOn, setSoundOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [showIntro, setShowIntro] = useState(!startAtBoss);
  const [runNonce, setRunNonce] = useState(0);
  const [startAtBench, setStartAtBench] = useState(false);
  const [outcome, setOutcome] = useState<{
    status: 'playing' | 'won' | 'lost';
    rank: 'S' | 'A' | 'B' | 'C';
    timeSec: number;
    geo: number;
    benchReached: boolean;
  }>({ status: 'playing', rank: 'B', timeSec: 0, geo: 0, benchReached: false });

  const [hud, setHud] = useState({
    hp: 5,
    maxHp: 5,
    shields: 0,
    soul: 33,
    geo: 0,
    bossHp: Math.round(level.bossHp * 2.55),
    bossMaxHp: Math.round(level.bossHp * 2.55),
    bossPhase: 1 as 1 | 2 | 3,
    inBoss: startAtBoss,
    progressPct: startAtBoss ? 100 : 0,
    benchReached: startAtBoss,
    focusPct: 0,
    puzzlesSolved: 0,
    puzzlesTotal: previewCourse.puzzles.length,
  });

  useEffect(() => {
    soundRef.current = soundOn;
  }, [soundOn]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    introRef.current = showIntro;
  }, [showIntro]);

  useEffect(() => {
    if (!autoGear) return;
    const evolved = getHollowLevelLoadout(level.levelNumber, level.biome, skin);
    onNailChange(evolved.nail);
    onSpellChange(evolved.spell);
    onCharmsChange?.(evolved.charms);
  }, [level.levelNumber, level.biome, skin, autoGear, onNailChange, onSpellChange, onCharmsChange]);

  useEffect(() => {
    startAtBossRef.current = startAtBoss;
    const immediate = startAtBoss;
    setShowIntro(!immediate);
    introRef.current = !immediate;
    setStartAtBench(false);
    setPaused(false);
    setOutcome({ status: 'playing', rank: 'B', timeSec: 0, geo: 0, benchReached: immediate });
  }, [levelIndex, edition.id, startAtBoss]);

  const restartRun = useCallback((fromBench = false) => {
    startAtBossRef.current = false;
    setStartAtBench(fromBench);
    setPaused(false);
    setShowIntro(false);
    introRef.current = false;
    setOutcome({ status: 'playing', rank: 'B', timeSec: 0, geo: 0, benchReached: fromBench });
    setRunNonce((n) => n + 1);
  }, []);

  const triggerEvalJumpToBoss = () => {
    setPaused(false);
    setShowIntro(false);
    introRef.current = false;
    if (outcome.status !== 'playing') {
      startAtBossRef.current = true;
      setOutcome({ status: 'playing', rank: 'B', timeSec: 0, geo: 0, benchReached: true });
      setRunNonce((n) => n + 1);
      return;
    }
    triggerBossWarpRef.current?.();
  };

  const triggerEvalGrantShield = () => {
    setPaused(false);
    setShowIntro(false);
    introRef.current = false;
    grantShieldRef.current?.();
  };

  const triggerEvalJumpToShield = () => {
    setPaused(false);
    setShowIntro(false);
    introRef.current = false;
    if (outcome.status !== 'playing') {
      startAtBossRef.current = false;
      setOutcome({ status: 'playing', rank: 'B', timeSec: 0, geo: 0, benchReached: false });
      setRunNonce((n) => n + 1);
      window.setTimeout(() => jumpToShieldRef.current?.(), 90);
      return;
    }
    jumpToShieldRef.current?.();
  };

  // Keyboard listeners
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
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
      ) {
        e.preventDefault();
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        setPaused((p) => !p);
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        const idx = HOLLOW_SPELLS.findIndex((s) => s.id === spellRef.current);
        onSpellChange(HOLLOW_SPELLS[(idx + 1) % HOLLOW_SPELLS.length].id);
        return;
      }
      if (e.code === 'Enter' && introRef.current) {
        setShowIntro(false);
        return;
      }
      keysRef.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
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
  }, [onSpellChange]);

  // Ambient music (responds to active topic atmosphere!)
  useEffect(() => {
    if (soundOn && !paused && outcome.status === 'playing') {
      startLevelMusic(topicTheme.music, true);
    } else {
      stopLevelMusic();
    }
    return () => stopLevelMusic();
  }, [soundOn, paused, outcome.status, topicTheme.music, levelIndex]);

  // Main 60 FPS Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const diffSpec = HOLLOW_DIFFICULTIES.find((d) => d.id === diffRef.current) ?? HOLLOW_DIFFICULTIES[1];
    const hasCharm = (id: HollowCharmId) => charmsRef.current.includes(id);
    const maxMasksBase = diffSpec.startMasks + (hasCharm('unbreakable_heart') ? 2 : 0);

    const course = buildHollowCourse(level, diffSpec.mult * edition.difficultyMult);
    const jumpBossInit = startAtBossRef.current;
    const startX = jumpBossInit ? course.arenaLeftX + 120 : startAtBench ? course.benchX : 110;

    const player = {
      x: startX,
      y: FLOOR_Y,
      vx: 0,
      vy: 0,
      facing: 1 as 1 | -1,
      onGround: true,
      jumpsLeft: 2,
      jumpPrev: false,
      hp: maxMasksBase,
      maxHp: maxMasksBase,
      shields: 0,
      soul: jumpBossInit ? 100 : startAtBench ? 66 : 33,
      geo: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      dashPrev: false,
      slashTimer: 0,
      slashCooldown: 0,
      slashDir: 'none' as 'none' | 'front' | 'up' | 'down',
      slashHitIds: new Set<string>(),
      slashPrev: false,
      spellPrev: false,
      focusCharge: 0,
      recoilVx: 0,
    };

    // +200% Guardian toughness alongside evolved level scaling
    const bossMaxHp = Math.round(level.bossHp * diffSpec.mult * 2.55);
    const bossAnchorX = course.worldLength - 210;
    const bossBaseY = Math.max(175, FLOOR_Y - Math.round(64 * level.bossScale + 54));
    const initRiv = getHollowHeroRivalry(skinRef.current, isAr ? level.bossTitleAr : level.bossTitle);
    const boss = {
      x: bossAnchorX,
      y: bossBaseY,
      baseY: bossBaseY,
      hp: bossMaxHp,
      maxHp: bossMaxHp,
      phase: 1 as 1 | 2 | 3,
      hitFlash: 0,
      attackTimer: 0.9,
      dashVx: 0,
      dashTimer: 0,
      vy: 0,
      mood: (jumpBossInit ? 'scream' : 'evil') as 'evil' | 'laugh' | 'scream' | 'rage',
      moodTimer: jumpBossInit ? 2.6 : 0,
      taunt: jumpBossInit ? (isAr ? initRiv.tauntsAr : initRiv.tauntsEn)[0] : '',
    };

    const platforms = course.platforms.map((p) => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      curX: p.x,
      curY: p.y,
    }));

    let enemies = course.enemies
      .filter((e) => !jumpBossInit && (!startAtBench || e.x > course.benchX - 60))
      .map((e, i) => ({
        ...e,
        dir: (i % 2 === 0 ? -1 : 1) as 1 | -1,
        baseY: e.y,
        hitFlash: 0,
        shotTimer: (e.shootCooldown ?? 2.0) * (0.45 + (i % 3) * 0.25),
      }));

    let totems = course.totems.map((t) => ({ ...t }));
    const pickups = course.pickups.map((pk) => ({
      ...pk,
      collected: !jumpBossInit && startAtBench && pk.x < course.benchX,
      respawnTimer: 0,
    }));
    const puzzles = course.puzzles.map((pz) => ({
      ...pz,
      solved: jumpBossInit || (startAtBench && pz.gateX < course.benchX),
      nodes: pz.nodes.map((n) => ({
        ...n,
        activated: jumpBossInit || (startAtBench && pz.gateX < course.benchX),
      })),
    }));

    let spells: SpellWave[] = [];
    let enemyShots: EnemyShot[] = [];
    let bossProjs: BossProj[] = [];
    let particles: Particle[] = [];
    let popups: Popup[] = [];
    let gateHintCooldown = 0;

    let camX = jumpBossInit
      ? course.arenaLeftX
      : Math.max(0, Math.min(course.arenaLeftX, startX - STAGE_W * 0.36));
    let inBoss = jumpBossInit;
    let benchReached = startAtBench || jumpBossInit;
    let bannerTimer = jumpBossInit ? 2.4 : 0;
    let hitstopTimer = 0;
    let shakeTimer = jumpBossInit ? 0.24 : 0;
    let elapsed = 0;
    let status: 'playing' | 'won' | 'lost' = 'playing';
    let hudTimer = 0;
    let lastNow = performance.now();
    let rafId = 0;

    // Precompute solid ground spans for fast rendering
    const sortedPits = [...course.pits].sort((a, b) => a.x - b.x);
    const groundSpans: { s: number; e: number }[] = [];
    {
      let cur = 0;
      for (const pit of sortedPits) {
        if (pit.x > cur) groundSpans.push({ s: cur, e: pit.x });
        cur = Math.max(cur, pit.x + pit.w);
      }
      if (cur < course.worldLength) groundSpans.push({ s: cur, e: course.worldLength });
    }

    const burst = (x: number, y: number, color: string, count = 10) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 70 + Math.random() * 210;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd - 40,
          size: 2 + Math.random() * 3.5,
          color,
          life: 0.28 + Math.random() * 0.28,
          maxLife: 0.56,
        });
      }
    };

    const popup = (x: number, y: number, text: string, color: string) => {
      popups.push({ x, y, vy: -46, text, color, life: 0.95 });
    };

    const damagePlayer = () => {
      if (player.invulnTimer > 0 || player.dashTimer > 0 || status !== 'playing') return;
      if (player.shields > 0) {
        player.shields -= 1;
        player.invulnTimer = 1.05;
        shakeTimer = 0.16;
        burst(player.x, player.y - 26, '#38BDF8', 18);
        burst(player.x, player.y - 26, '#FEF08A', 10);
        popup(player.x, player.y - 68, isAr ? 'درع الحلم صدّ الضربة!' : 'DREAMSHIELD BLOCKED!', '#7DD3FC');
        if (soundRef.current) playHollowFocusSfx(soundRef.current);
        return;
      }
      player.hp -= 1;
      player.invulnTimer = 1.25;
      player.focusCharge = 0;
      shakeTimer = 0.26;
      hitstopTimer = 0.055;
      burst(player.x, player.y - 26, '#F8FAFC', 14);
      if (soundRef.current) playLevelSfx('hurt', soundRef.current);

      if (hasCharm('thorns_of_agony')) {
        // Damage nearby enemies
        enemies.forEach((en) => {
          if (en.hp > 0 && Math.hypot(en.x - player.x, en.y - player.y) < 115) {
            en.hp -= 35;
            en.hitFlash = 0.1;
          }
        });
        if (inBoss && Math.hypot(boss.x - player.x, boss.y - player.y) < 130) {
          boss.hp = Math.max(0, boss.hp - 35);
          boss.hitFlash = 0.1;
        }
        burst(player.x, player.y - 26, '#86EFAC', 16);
      }

      if (player.hp <= 0) {
        status = 'lost';
        setOutcome({
          status: 'lost',
          rank: 'C',
          timeSec: Math.round(elapsed),
          geo: player.geo,
          benchReached,
        });
      }
    };

    const update = (dt: number) => {
      if (pausedRef.current || introRef.current || status !== 'playing') return;
      if (hitstopTimer > 0) {
        hitstopTimer = Math.max(0, hitstopTimer - dt);
        return;
      }

      elapsed += dt;
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
      if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
      if (player.invulnTimer > 0) player.invulnTimer = Math.max(0, player.invulnTimer - dt);
      if (player.dashCooldown > 0) player.dashCooldown = Math.max(0, player.dashCooldown - dt);
      if (player.slashCooldown > 0) player.slashCooldown = Math.max(0, player.slashCooldown - dt);
      if (boss.hitFlash > 0) boss.hitFlash = Math.max(0, boss.hitFlash - dt);

      const keys = keysRef.current;
      const moveLeft = Boolean(keys['ArrowLeft'] || keys['KeyA']);
      const moveRight = Boolean(keys['ArrowRight'] || keys['KeyD']);
      const aimUp = Boolean(keys['ArrowUp'] || keys['KeyW']);
      const aimDown = Boolean(keys['ArrowDown'] || keys['KeyS']);
      const jumpDown = Boolean(keys['Space'] || keys['ArrowUp'] || keys['KeyW']);
      const dashDown = Boolean(keys['ShiftLeft'] || keys['ShiftRight'] || keys['KeyK'] || keys['KeyC']);
      const slashDown = Boolean(keys['KeyZ'] || keys['KeyJ'] || keys['KeyX']);
      const spellDown = Boolean(keys['KeyF'] || keys['KeyQ'] || keys['KeyL']);
      const focusDown = Boolean(keys['KeyE'] || keys['KeyH']);

      // Moving platforms
      for (const pl of platforms) {
        if (pl.kind === 'moving' && pl.moveRangeX) {
          pl.curX = pl.baseX + Math.sin(elapsed * (pl.moveSpeed ?? 1.4)) * pl.moveRangeX;
        }
      }

      // Focus Soul to Heal 1 Mask
      if (focusDown && player.onGround && player.soul >= 33 && player.hp < player.maxHp && !moveLeft && !moveRight) {
        player.focusCharge += dt;
        if (Math.random() < 0.35) {
          particles.push({
            x: player.x + (Math.random() - 0.5) * 44,
            y: player.y - 6 - Math.random() * 20,
            vx: 0,
            vy: -70,
            size: 2.5,
            color: '#F8FAFC',
            life: 0.32,
            maxLife: 0.32,
          });
        }
        if (player.focusCharge >= 0.85) {
          player.focusCharge = 0;
          player.soul -= 33;
          player.hp = Math.min(player.maxHp, player.hp + 1);
          burst(player.x, player.y - 28, '#FFFFFF', 18);
          popup(player.x, player.y - 64, isAr ? '+1 قناع!' : '+1 MASK', '#F8FAFC');
          if (soundRef.current) playHollowFocusSfx(soundRef.current);
        }
      } else {
        player.focusCharge = Math.max(0, player.focusCharge - dt * 2.2);
      }

      // Dash (Mothwing Cloak)
      if (dashDown && !player.dashPrev && player.dashCooldown <= 0) {
        player.dashTimer = 0.19;
        player.dashCooldown = hasCharm('dashmaster') ? 0.38 : 0.62;
        player.vy = 0;
        burst(player.x, player.y - 24, '#94A3B8', 8);
      }
      player.dashPrev = dashDown;

      // Movement
      const moveDir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
      if (moveDir !== 0 && player.dashTimer <= 0) player.facing = moveDir as 1 | -1;

      if (player.dashTimer > 0) {
        player.dashTimer = Math.max(0, player.dashTimer - dt);
        player.vx = player.facing * 600;
      } else {
        const targetVx = moveDir * 290;
        player.vx += (targetVx - player.vx) * Math.min(1, dt * 16);
      }

      // Apply recoil decay
      player.x += (player.vx + player.recoilVx) * dt;
      player.recoilVx *= Math.pow(0.05, dt);

      // Arena & Puzzle Barrier Gate bounds
      const minX = inBoss ? course.arenaLeftX + 26 : 28;
      const maxX = course.worldLength - 34;
      player.x = Math.max(minX, Math.min(maxX, player.x));

      if (gateHintCooldown > 0) gateHintCooldown = Math.max(0, gateHintCooldown - dt);
      for (const pz of puzzles) {
        if (!pz.solved && player.x > pz.gateX - 18 && player.x < pz.gateX + 22) {
          player.x = pz.gateX - 18;
          if (gateHintCooldown <= 0) {
            gateHintCooldown = 1.3;
            popup(
              pz.gateX - 40,
              FLOOR_Y - 125,
              isAr ? 'اضرب الأختام I ← II ← III!' : 'Slash Seals I → II → III!',
              '#FDE047'
            );
          }
        }
      }

      // Jump + Monarch Wings Double Jump
      if (jumpDown && !player.jumpPrev && player.jumpsLeft > 0) {
        player.vy = player.onGround ? -555 : -505;
        player.onGround = false;
        player.jumpsLeft -= 1;
        burst(player.x, player.y, '#CBD5E1', 6);
        if (soundRef.current) playLevelSfx('jump', soundRef.current);
      }
      player.jumpPrev = jumpDown;

      const prevY = player.y;
      if (player.dashTimer <= 0) {
        player.vy += 1380 * dt;
        player.y += player.vy * dt;
      }

      // Platform & floor collisions
      player.onGround = false;
      for (const pl of platforms) {
        if (
          player.vy >= 0 &&
          player.x > pl.curX - 10 &&
          player.x < pl.curX + pl.w + 10 &&
          prevY <= pl.curY + 8 &&
          player.y >= pl.curY
        ) {
          player.y = pl.curY;
          player.vy = 0;
          player.onGround = true;
          player.jumpsLeft = 2;
        }
      }

      const pitUnder = course.pits.find((pit) => player.x > pit.x + 12 && player.x < pit.x + pit.w - 12);
      if (!pitUnder && player.y >= FLOOR_Y) {
        player.y = FLOOR_Y;
        player.vy = 0;
        player.onGround = true;
        player.jumpsLeft = 2;
      } else if (pitUnder && player.y >= FLOOR_Y + 26) {
        // Spikes / acid / void hazard bounce back safely
        damagePlayer();
        player.y = FLOOR_Y - 22;
        player.vy = -510;
        player.jumpsLeft = 1;
      }

      // Bench checkpoint activation
      if (!benchReached && Math.abs(player.x - course.benchX) < 58 && Math.abs(player.y - FLOOR_Y) < 42) {
        benchReached = true;
        player.hp = player.maxHp;
        player.soul = 100;
        burst(course.benchX, FLOOR_Y - 40, '#FDE047', 22);
        popup(course.benchX, FLOOR_Y - 90, isAr ? 'مقعد حفظ · شفاء كامل!' : 'BENCH SAVED · RESTORED!', '#FDE047');
        if (soundRef.current) playHollowBenchSfx(soundRef.current);
      }

      // Boss Arena Lock + Rivalry intro scream
      if (!inBoss && player.x >= course.bossGateX) {
        inBoss = true;
        bannerTimer = 2.4;
        shakeTimer = 0.28;
        const riv = getHollowHeroRivalry(skinRef.current, isAr ? level.bossTitleAr : level.bossTitle);
        boss.mood = 'scream';
        boss.moodTimer = 2.8;
        boss.taunt = (isAr ? riv.tauntsAr : riv.tauntsEn)[0];
        if (soundRef.current) {
          playWarHornSfx(soundRef.current);
          playEvilBossLaughSfx(soundRef.current);
        }
      }

      const tryHitPuzzleNode = (hitX: number, hitY: number, reach: number, hitTagSet: Set<string>) => {
        for (const pz of puzzles) {
          if (pz.solved) continue;
          const nextOrder = pz.nodes.filter((n) => n.activated).length + 1;
          for (const node of pz.nodes) {
            if (node.activated || hitTagSet.has(node.id)) continue;
            if (Math.hypot(node.x - hitX, node.y - hitY) < reach) {
              hitTagSet.add(node.id);
              if (node.order === nextOrder) {
                node.activated = true;
                burst(node.x, node.y, '#4ADE80', 14);
                popup(node.x, node.y - 26, `#${node.order}`, '#86EFAC');
                if (soundRef.current) playHollowSlashSfx(soundRef.current, true);
                if (pz.nodes.every((nd) => nd.activated)) {
                  pz.solved = true;
                  player.soul = Math.min(100, player.soul + 25);
                  player.geo += 25;
                  burst(pz.gateX, FLOOR_Y - 80, '#FEF08A', 26);
                  popup(pz.gateX - 10, FLOOR_Y - 120, isAr ? 'تحطّم الختم! +25 Geo' : 'SEAL SHATTERED! +25 Geo', '#FEF08A');
                  if (soundRef.current) playHollowFocusSfx(soundRef.current);
                }
              } else {
                pz.nodes.forEach((nd) => {
                  nd.activated = false;
                });
                burst(node.x, node.y, '#FB7185', 10);
                popup(node.x, node.y - 26, isAr ? 'ابدأ من I!' : 'Start at I!', '#FB7185');
              }
            }
          }
        }
      };

      // Directional Nail Slash
      const nailSpec = HOLLOW_NAILS.find((n) => n.id === nailRef.current) ?? HOLLOW_NAILS[0];
      const nailRange = nailSpec.range * (hasCharm('longnail') ? 1.26 : 1);
      const nailDmg = nailSpec.damage * (1 + (level.levelNumber - 1) * 0.14);
      const soulPerHit = hasCharm('soul_catcher') ? 18 : 13;

      if (slashDown && !player.slashPrev && player.slashCooldown <= 0) {
        player.slashTimer = 0.17;
        player.slashCooldown = hasCharm('quick_slash') ? 0.19 : 0.29;
        player.slashDir = aimUp ? 'up' : aimDown && !player.onGround ? 'down' : 'front';
        player.slashHitIds.clear();
        if (soundRef.current) playHollowSlashSfx(soundRef.current, false);
      }
      player.slashPrev = slashDown;

      if (player.slashTimer > 0) {
        player.slashTimer = Math.max(0, player.slashTimer - dt);
        const hx =
          player.slashDir === 'front' ? player.x + player.facing * (nailRange * 0.56) : player.x;
        const hy =
          player.slashDir === 'up'
            ? player.y - 68
            : player.slashDir === 'down'
              ? player.y + 18
              : player.y - 26;

        // Pogo bounce off spikes/acid pits!
        if (player.slashDir === 'down' && !player.slashHitIds.has('pogo-pit')) {
          const hitPit = course.pits.find(
            (pit) => hx > pit.x && hx < pit.x + pit.w && Math.abs(hy - (FLOOR_Y + 8)) < 44
          );
          if (hitPit) {
            player.slashHitIds.add('pogo-pit');
            player.vy = -520;
            player.jumpsLeft = 1;
            burst(hx, FLOOR_Y + 4, '#FFFFFF', 6);
            if (soundRef.current) playHollowSlashSfx(soundRef.current, true);
          }
        }

        // Hit Puzzle Seals / Dream Bells / Void Totems
        tryHitPuzzleNode(hx, hy, nailRange * 0.8, player.slashHitIds);

        // Deflect incoming Enemy Projectiles for +8 Soul!
        for (const es of enemyShots) {
          if (es.deflected) continue;
          if (Math.hypot(es.x - hx, es.y - hy) < nailRange * 0.72 + es.r) {
            es.deflected = true;
            es.vx = -es.vx * 1.45;
            es.vy = -Math.abs(es.vy) * 0.6;
            es.color = '#BAE6FD';
            player.soul = Math.min(100, player.soul + 8);
            burst(es.x, es.y, '#BAE6FD', 8);
            if (soundRef.current) playHollowSlashSfx(soundRef.current, true);
          }
        }

        // Hit totems / geo deposits
        for (const t of totems) {
          if (t.hp <= 0 || player.slashHitIds.has(t.id)) continue;
          if (Math.hypot(t.x - hx, t.y - 24 - hy) < nailRange * 0.72) {
            player.slashHitIds.add(t.id);
            t.hp -= nailDmg;
            if (t.kind === 'soul_totem') {
              player.soul = Math.min(100, player.soul + 18);
              burst(t.x, t.y - 24, '#FFFFFF', 8);
            } else {
              player.geo += 14;
              burst(t.x, t.y - 24, '#E2E8F0', 8);
            }
            if (soundRef.current) playHollowSlashSfx(soundRef.current, true);
          }
        }

        // Hit enemies
        for (const en of enemies) {
          if (en.hp <= 0 || player.slashHitIds.has(en.id)) continue;
          const ey = en.kind === 'vengefly' || en.kind === 'crystal_hunter' ? en.y : en.y - 20;
          if (Math.hypot(en.x - hx, ey - hy) < nailRange * 0.78) {
            player.slashHitIds.add(en.id);
            en.hp -= nailDmg;
            en.hitFlash = 0.1;
            player.soul = Math.min(100, player.soul + soulPerHit);
            hitstopTimer = 0.032;
            shakeTimer = Math.max(shakeTimer, 0.08);
            if (player.slashDir === 'down') {
              player.vy = -500;
              player.jumpsLeft = 1;
            } else if (!hasCharm('steady_body')) {
              player.recoilVx = -player.facing * 120;
            }
            burst(en.x, ey, level.palette.bossEye, 10);
            if (soundRef.current) playHollowSlashSfx(soundRef.current, true);
            if (en.hp <= 0) {
              const gVal = en.elite ? 55 : 24;
              player.geo += gVal;
              popup(en.x, ey - 16, `+${gVal} Geo`, '#E2E8F0');
            }
          }
        }

        // Hit Boss
        if ((inBoss || hx > course.arenaLeftX + 180) && boss.hp > 0 && !player.slashHitIds.has('boss')) {
          const hitRad = Math.round(54 * level.bossScale);
          if (Math.hypot(boss.x - hx, boss.y - hy) < hitRad + nailRange * 0.52) {
            player.slashHitIds.add('boss');
            boss.hp = Math.max(0, boss.hp - nailDmg);
            boss.hitFlash = 0.09;
            player.soul = Math.min(100, player.soul + soulPerHit);
            hitstopTimer = 0.035;
            shakeTimer = Math.max(shakeTimer, 0.1);
            if (player.slashDir === 'down') {
              player.vy = -515;
              player.jumpsLeft = 1;
            } else if (!hasCharm('steady_body')) {
              player.recoilVx = -player.facing * 110;
            }
            burst(hx, hy, '#F8FAFC', 12);
            if (soundRef.current) playHollowSlashSfx(soundRef.current, true);
          }
        }
      }

      // Cast Soul Spell
      const spellSpec = HOLLOW_SPELLS.find((s) => s.id === spellRef.current) ?? HOLLOW_SPELLS[0];
      const spellMult = (hasCharm('shaman_stone') ? 1.42 : 1) * (1 + (level.levelNumber - 1) * 0.15);
      const tSpellTheme = topicThemeRef.current;
      const activeSpellColor = tSpellTheme.isEventActive ? tSpellTheme.weaponColor : '#F8FAFC';
      if (spellDown && !player.spellPrev && player.soul >= spellSpec.soulCost) {
        player.soul -= spellSpec.soulCost;
        const dmg = Math.round(spellSpec.damage * spellMult);
        if (spellSpec.id === 'vengeful_spirit') {
          spells.push({
            x: player.x + player.facing * 26,
            y: player.y - 30,
            vx: player.facing * 690,
            vy: 0,
            r: 22,
            damage: dmg,
            color: activeSpellColor,
            life: 1.2,
            pierce: 4,
          });
        } else if (spellSpec.id === 'desolate_dive') {
          player.vy = 620;
          spells.push({
            x: player.x,
            y: player.y - 12,
            vx: -280,
            vy: 0,
            r: 32,
            damage: dmg,
            color: tSpellTheme.isEventActive ? tSpellTheme.weaponColor : '#CBD5E1',
            life: 0.45,
            pierce: 6,
          });
          spells.push({
            x: player.x,
            y: player.y - 12,
            vx: 280,
            vy: 0,
            r: 32,
            damage: dmg,
            color: tSpellTheme.isEventActive ? tSpellTheme.weaponColor : '#CBD5E1',
            life: 0.45,
            pierce: 6,
          });
        } else {
          spells.push({
            x: player.x,
            y: player.y - 44,
            vx: 0,
            vy: -260,
            r: 68,
            damage: dmg,
            color: tSpellTheme.isEventActive ? tSpellTheme.weaponColor : '#E2E8F0',
            life: 0.42,
            pierce: 8,
          });
        }
        shakeTimer = 0.16;
        burst(player.x, player.y - 28, activeSpellColor, 16);
        if (soundRef.current) playHollowSpellSfx(soundRef.current);
      }
      player.spellPrev = spellDown;

      // Update Spells (also triggers Seal Puzzles cleanly!)
      const spellHitTags = new Set<string>();
      spells = spells.filter((sp) => {
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        tryHitPuzzleNode(sp.x, sp.y, sp.r + 22, spellHitTags);
        for (const en of enemies) {
          const ey = en.kind === 'vengefly' || en.kind === 'crystal_hunter' ? en.y : en.y - 20;
          if (en.hp > 0 && Math.hypot(en.x - sp.x, ey - sp.y) < sp.r + 24) {
            en.hp -= sp.damage;
            en.hitFlash = 0.12;
            sp.pierce -= 1;
            burst(en.x, ey, '#FFFFFF', 8);
          }
        }
        if (boss.hp > 0 && (inBoss || sp.x > course.arenaLeftX + 120)) {
          if (Math.hypot(boss.x - sp.x, boss.y - sp.y) < sp.r + 48 * level.bossScale) {
            boss.hp = Math.max(0, boss.hp - sp.damage);
            boss.hitFlash = 0.12;
            sp.pierce -= 1;
            burst(boss.x, boss.y, '#FFFFFF', 10);
          }
        }
        return sp.life > 0 && sp.pierce > 0;
      });

      // Pickups (including Dreamshield orbs with 12s arena respawn)
      for (const pk of pickups) {
        if (pk.collected) {
          if (pk.kind === 'shield_orb' && pk.id.startsWith('hk-shield-arena-')) {
            pk.respawnTimer = (pk.respawnTimer ?? 0) - dt;
            if (pk.respawnTimer <= 0) {
              pk.collected = false;
            }
          }
          continue;
        }
        if (Math.hypot(pk.x - player.x, pk.y - (player.y - 24)) < 34) {
          pk.collected = true;
          if (pk.id.startsWith('hk-shield-arena-')) {
            pk.respawnTimer = 12;
          }
          if (pk.kind === 'geo') {
            const v = pk.value ?? 15;
            player.geo += v;
            popup(pk.x, pk.y - 12, `+${v}`, '#E2E8F0');
          } else if (pk.kind === 'soul_orb') {
            player.soul = Math.min(100, player.soul + 33);
            popup(pk.x, pk.y - 12, '+SOUL', '#BAE6FD');
          } else if (pk.kind === 'mask_shard') {
            player.maxHp = Math.min(9, player.maxHp + 1);
            player.hp = player.maxHp;
            popup(pk.x, pk.y - 14, isAr ? '+1 قناع أقصى!' : '+1 MAX MASK', '#FEF08A');
          } else if (pk.kind === 'shield_orb') {
            player.shields = Math.min(3, player.shields + 1);
            burst(pk.x, pk.y, '#38BDF8', 16);
            popup(
              pk.x,
              pk.y - 16,
              isAr ? `درع الحلم (${player.shields}/3)!` : `DREAMSHIELD (${player.shields}/3)!`,
              '#7DD3FC'
            );
          } else {
            player.soul = 100;
            popup(pk.x, pk.y - 14, isAr ? 'روح كاملة!' : 'FULL SOUL', '#7DD3FC');
          }
          if (soundRef.current) playLevelSfx('collect', soundRef.current);
        }
      }

      // Enemies update + active ranged attacks
      for (const en of enemies) {
        if (en.hp <= 0) continue;
        if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);
        en.x += en.dir * en.speed * dt;
        if (en.x < en.minX) en.dir = 1;
        if (en.x > en.maxX) en.dir = -1;
        if (en.kind === 'vengefly' || en.kind === 'crystal_hunter') {
          en.y = en.baseY + Math.sin(elapsed * 3.2 + en.x * 0.02) * 24;
        }
        const ey = en.kind === 'vengefly' || en.kind === 'crystal_hunter' ? en.y : en.y - 20;

        // Ranged projectiles from aggressive biome casters/flyers/elites
        const canShoot =
          en.elite ||
          en.kind === 'crystal_hunter' ||
          en.kind === 'vengefly' ||
          en.kind === 'void_tendril' ||
          en.kind === 'stalking_devout' ||
          en.kind === 'mantis_youth';
        if (canShoot && Math.abs(player.x - en.x) < 520) {
          en.shotTimer -= dt;
          if (en.shotTimer <= 0) {
            en.shotTimer = (en.shootCooldown ?? 2.0) * (en.elite ? 0.72 : 1);
            const dx = player.x - en.x;
            const dy = player.y - 24 - ey;
            const len = Math.max(1, Math.hypot(dx, dy));
            const spd = (en.elite ? 295 : 245) + level.levelNumber * 4;
            enemyShots.push({
              x: en.x,
              y: ey,
              vx: (dx / len) * spd,
              vy: (dy / len) * spd,
              r: en.elite ? 8 : 6.5,
              color: en.kind === 'crystal_hunter' ? '#F0ABFC' : en.kind === 'void_tendril' ? '#F8FAFC' : level.palette.bossEye,
              life: 2.8,
            });
          }
        }

        if (Math.hypot(player.x - en.x, player.y - 24 - ey) < 28) {
          damagePlayer();
        }
      }
      enemies = enemies.filter((e) => e.hp > 0);
      totems = totems.filter((t) => t.hp > 0);

      // Enemy shots update (deflected shots can hurt enemies!)
      enemyShots = enemyShots.filter((es) => {
        es.life -= dt;
        es.x += es.vx * dt;
        es.y += es.vy * dt;
        if (es.deflected) {
          for (const en of enemies) {
            const ey = en.kind === 'vengefly' || en.kind === 'crystal_hunter' ? en.y : en.y - 20;
            if (en.hp > 0 && Math.hypot(en.x - es.x, ey - es.y) < 26) {
              en.hp -= 45;
              en.hitFlash = 0.1;
              burst(es.x, es.y, '#BAE6FD', 8);
              return false;
            }
          }
        } else if (Math.hypot(es.x - player.x, es.y - (player.y - 24)) < es.r + 12) {
          damagePlayer();
          return false;
        }
        return es.life > 0 && es.y < FLOOR_Y + 20 && es.y > -20;
      });

      // Boss AI (+200% attack intensity & reactive Hero-Shell Rivalry taunts + topic-specific patterns)
      if (inBoss && boss.hp > 0) {
        const tBossTheme = topicThemeRef.current;
        const bossTitleRivalry = tBossTheme.isEventActive
          ? isAr
            ? tBossTheme.bossNameAr
            : tBossTheme.bossName
          : isAr
            ? level.bossTitleAr
            : level.bossTitle;
        if (boss.moodTimer > 0) {
          boss.moodTimer = Math.max(0, boss.moodTimer - dt);
          if (boss.moodTimer <= 0) boss.mood = 'evil';
        }

        const hpRatio = boss.hp / boss.maxHp;
        const nextP: 1 | 2 | 3 = hpRatio <= 0.34 ? 3 : hpRatio <= 0.68 ? 2 : 1;
        if (nextP !== boss.phase) {
          boss.phase = nextP;
          shakeTimer = 0.32;
          burst(boss.x, boss.y, tBossTheme.palette.bossEye, 28);
          const riv = getHollowHeroRivalry(skinRef.current, bossTitleRivalry);
          boss.mood = 'rage';
          boss.moodTimer = 3.2;
          boss.taunt = (isAr ? riv.tauntsAr : riv.tauntsEn)[nextP === 3 ? 2 : 1];
          popup(
            boss.x - 20,
            boss.y - 72,
            nextP === 2 ? (isAr ? 'الطور الثاني!' : 'PHASE II') : isAr ? 'الطور الأخير!' : 'FINAL PHASE',
            tBossTheme.palette.glow
          );
          if (soundRef.current) {
            playExplosionSfx(soundRef.current, 'big');
            if (nextP === 3) playBossRageRoarSfx(soundRef.current);
            else playBossScreamSfx(soundRef.current);
          }
        }

        const spdMult = boss.phase === 3 ? 1.38 : boss.phase === 2 ? 1.18 : 1;
        if (boss.dashTimer > 0) {
          boss.dashTimer -= dt;
          boss.x += boss.dashVx * dt;
          if (boss.x < course.arenaLeftX + 120 || boss.x > course.worldLength - 110) {
            boss.dashVx *= -1;
          }
        } else {
          boss.x = bossAnchorX - 110 + Math.sin(elapsed * 1.28 * level.bossSpeed * spdMult) * 155;
          boss.y = Math.max(130, boss.baseY + Math.sin(elapsed * 2.4 * level.bossSpeed * spdMult) * 34);
        }

        boss.attackTimer -= dt * 1000;
        if (boss.attackTimer <= 0) {
          const mult = boss.phase === 3 ? 0.44 : boss.phase === 2 ? 0.54 : 0.65;
          boss.attackTimer = Math.max(410, level.bossAttackRateMs * mult);
          const atkPool = tBossTheme.bossAttacks;
          const atk = atkPool[Math.floor(Math.random() * atkPool.length)];

          // Occasional evil laugh taunt during barrage
          if (boss.moodTimer <= 0 && Math.random() < 0.28) {
            const riv = getHollowHeroRivalry(skinRef.current, bossTitleRivalry);
            boss.mood = 'laugh';
            boss.moodTimer = 2.2;
            boss.taunt = (isAr ? riv.tauntsAr : riv.tauntsEn)[Math.floor(Math.random() * riv.tauntsEn.length)];
            if (soundRef.current) playEvilBossLaughSfx(soundRef.current);
          }

          if (atk === 'orb_barrage') {
            const count = boss.phase === 3 ? 7 : boss.phase === 2 ? 5 : 4;
            for (let i = 0; i < count; i++) {
              const ang = Math.PI + (i - (count - 1) / 2) * 0.24;
              bossProjs.push({
                x: boss.x - 28,
                y: boss.y,
                vx: Math.cos(ang) * (290 * spdMult),
                vy: Math.sin(ang) * (290 * spdMult),
                r: 11,
                color: tBossTheme.palette.bossEye,
                kind: 'orb',
                life: 3.4,
              });
            }
          } else if (atk === 'slam_wave') {
            bossProjs.push(
              { x: boss.x, y: FLOOR_Y - 14, vx: -390 * spdMult, vy: 0, r: 18, color: tBossTheme.palette.glow, kind: 'wave', life: 2.8 },
              { x: boss.x, y: FLOOR_Y - 14, vx: 390 * spdMult, vy: 0, r: 18, color: tBossTheme.palette.glow, kind: 'wave', life: 2.8 }
            );
            shakeTimer = 0.22;
          } else if (atk === 'sky_pillars') {
            const count = boss.phase === 3 ? 5 : 4;
            for (let i = 0; i < count; i++) {
              bossProjs.push({
                x: course.arenaLeftX + 100 + Math.random() * 720,
                y: 22,
                vx: 0,
                vy: 365 * spdMult,
                r: 14,
                color: tBossTheme.palette.glow,
                kind: 'pillar',
                life: 2.4,
              });
            }
          } else if (atk === 'dash_spear' || atk === 'leap_crush') {
            boss.dashVx = (player.x < boss.x ? -430 : 430) * level.bossSpeed * spdMult;
            boss.dashTimer = 0.85;
          } else {
            // void_arc
            const count = boss.phase === 3 ? 6 : 5;
            for (let i = 0; i < count; i++) {
              bossProjs.push({
                x: boss.x,
                y: boss.y - 20,
                vx: (-200 - i * 44) * spdMult,
                vy: -255,
                r: 12,
                color: tBossTheme.palette.accent,
                kind: 'orb',
                life: 3.2,
              });
            }
          }
        }

        if (Math.hypot(player.x - boss.x, player.y - 24 - boss.y) < 42 * level.bossScale) {
          damagePlayer();
        }
      }

      // Boss projectiles update
      bossProjs = bossProjs.filter((bp) => {
        bp.life -= dt;
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;
        if (bp.kind === 'orb' && bp.vy < 0) bp.vy += 420 * dt;
        if (Math.hypot(bp.x - player.x, bp.y - (player.y - 24)) < bp.r + 13) {
          damagePlayer();
          return false;
        }
        return bp.life > 0 && bp.x > course.arenaLeftX - 40 && bp.x < course.worldLength + 40 && bp.y < FLOOR_Y + 28;
      });

      // Victory Check
      if (boss.hp <= 0 && status === 'playing') {
        status = 'won';
        const totalGeo = player.geo + level.geoReward;
        const rank: 'S' | 'A' | 'B' | 'C' =
          player.hp >= player.maxHp && elapsed < 120
            ? 'S'
            : player.hp >= 3 && elapsed < 165
              ? 'A'
              : player.hp >= 1
                ? 'B'
                : 'C';
        burst(boss.x, boss.y, '#FFFFFF', 42);
        if (soundRef.current) playHollowFocusSfx(soundRef.current);
        onLevelCleared(level.levelNumber, rank, Math.round(elapsed), totalGeo);
        setOutcome({
          status: 'won',
          rank,
          timeSec: Math.round(elapsed),
          geo: totalGeo,
          benchReached,
        });
      }

      // Smooth Camera
      const targetCam = inBoss
        ? course.arenaLeftX
        : Math.max(0, Math.min(course.arenaLeftX, player.x - STAGE_W * 0.36));
      camX += (targetCam - camX) * Math.min(1, dt * 7.5);

      particles = particles.filter((pt) => {
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        return pt.life > 0;
      });
      popups = popups.filter((pp) => {
        pp.life -= dt;
        pp.y += pp.vy * dt;
        return pp.life > 0;
      });

      hudTimer += dt;
      if (hudTimer >= 0.08) {
        hudTimer = 0;
        setHud({
          hp: player.hp,
          maxHp: player.maxHp,
          shields: player.shields,
          soul: Math.round(player.soul),
          geo: player.geo,
          bossHp: Math.round(boss.hp),
          bossMaxHp: boss.maxHp,
          bossPhase: boss.phase,
          inBoss,
          progressPct: inBoss ? 100 : Math.min(100, Math.round((player.x / course.bossGateX) * 100)),
          benchReached,
          focusPct: Math.min(100, Math.round((player.focusCharge / 0.85) * 100)),
          puzzlesSolved: puzzles.filter((pz) => pz.solved).length,
          puzzlesTotal: puzzles.length,
        });
      }
    };

    const render = () => {
      const tTheme = topicThemeRef.current;
      const p = tTheme.palette;
      const sx = shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;
      const sy = shakeTimer > 0 ? (Math.random() - 0.5) * 9 : 0;

      ctx.save();
      ctx.translate(sx, sy);

      drawHollowCavernBackdrop(
        ctx,
        STAGE_W,
        STAGE_H,
        camX,
        elapsed,
        tTheme.biome,
        tTheme.weather,
        p,
        tTheme.isEventActive ? tTheme.worldTheme : undefined
      );

      if (tTheme.isEventActive) {
        ctx.fillStyle = tTheme.ambientTint;
        ctx.fillRect(0, 0, STAGE_W, STAGE_H);
      }

      ctx.save();
      ctx.translate(-camX, 0);

      const visL = camX - 80;
      const visR = camX + STAGE_W + 80;

      // Ground stone spans with carved gothic masonry seams & soft glow trim
      const fl = ctx.createLinearGradient(0, FLOOR_Y, 0, STAGE_H);
      fl.addColorStop(0, p.stoneTop);
      fl.addColorStop(1, p.stoneBottom);
      for (const sp of groundSpans) {
        if (sp.e < visL || sp.s > visR) continue;
        const drawS = Math.max(sp.s, visL);
        const drawE = Math.min(sp.e, visR);
        ctx.fillStyle = fl;
        ctx.fillRect(drawS, FLOOR_Y, drawE - drawS, STAGE_H - FLOOR_Y);
        // Subtle masonry block lines
        ctx.strokeStyle = 'rgba(2, 6, 23, 0.42)';
        ctx.lineWidth = 1.6;
        const brickStart = Math.floor(drawS / 64) * 64;
        for (let bx = brickStart; bx < drawE; bx += 64) {
          ctx.beginPath();
          ctx.moveTo(bx, FLOOR_Y);
          ctx.lineTo(bx, STAGE_H);
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(drawS, FLOOR_Y + 34);
        ctx.lineTo(drawE, FLOOR_Y + 34);
        ctx.stroke();
        // Crisp mossy/luminous rim light along top ledge
        ctx.fillStyle = p.accent;
        ctx.globalAlpha = 0.28;
        ctx.fillRect(drawS, FLOOR_Y, drawE - drawS, 4);
        ctx.fillStyle = p.glow;
        ctx.globalAlpha = 0.14;
        ctx.fillRect(drawS, FLOOR_Y - 3, drawE - drawS, 4);
        ctx.globalAlpha = 1;
      }

      // Topic-themed Traps / Spikes / Acid / Void pits
      for (const pit of course.pits) {
        if (pit.x + pit.w < visL || pit.x > visR) continue;
        if (tTheme.isEventActive) {
          drawHollowTrapPit(ctx, pit.x, pit.w, FLOOR_Y, STAGE_H, elapsed, tTheme.obstacleSkin, p);
        } else if (pit.hazard === 'spikes') {
          ctx.fillStyle = '#94A3B8';
          ctx.strokeStyle = '#090A10';
          ctx.lineWidth = 1.6;
          for (let kx = pit.x; kx < pit.x + pit.w - 10; kx += 16) {
            ctx.beginPath();
            ctx.moveTo(kx, STAGE_H);
            ctx.lineTo(kx + 8, FLOOR_Y + 6);
            ctx.lineTo(kx + 16, STAGE_H);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else {
          ctx.fillStyle = p.liquid;
          ctx.fillRect(pit.x, FLOOR_Y + 14, pit.w, STAGE_H - FLOOR_Y);
          ctx.fillStyle = p.glow;
          ctx.globalAlpha = 0.45 + Math.sin(elapsed * 4 + pit.x) * 0.15;
          ctx.fillRect(pit.x, FLOOR_Y + 14, pit.w, 6);
          ctx.globalAlpha = 1;
        }
      }

      // Carved stone/moss platforms with under-shadow & glowing trim
      for (const pl of platforms) {
        if (pl.curX + pl.w < visL || pl.curX > visR) continue;
        ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
        ctx.beginPath();
        ctx.roundRect(pl.curX + 3, pl.curY + 6, pl.w, 16, 4);
        ctx.fill();
        ctx.fillStyle = pl.kind === 'moss' ? '#145341' : p.stoneTop;
        ctx.strokeStyle = '#090A10';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(pl.curX, pl.curY, pl.w, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = pl.kind === 'moss' ? '#6EE7B7' : p.glow;
        ctx.globalAlpha = 0.34;
        ctx.fillRect(pl.curX + 6, pl.curY + 2, pl.w - 12, 3);
        ctx.globalAlpha = 1;
      }

      // Checkpoint Bench
      if (course.benchX > visL && course.benchX < visR) {
        drawHollowBench(ctx, course.benchX, FLOOR_Y, benchReached, elapsed);
      }

      // Totems & Geo deposits
      for (const t of totems) {
        if (t.x < visL || t.x > visR) continue;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.fillStyle = t.kind === 'soul_totem' ? '#E2E8F0' : '#475569';
        ctx.strokeStyle = '#090A10';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(-14, -44, 28, 44, 8);
        ctx.fill();
        ctx.stroke();
        if (t.kind === 'soul_totem') {
          ctx.fillStyle = '#FFFFFF';
          ctx.shadowColor = '#BAE6FD';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(0, -26, 6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Interactive Hallownest Soul-Seal Puzzles
      for (const pz of puzzles) {
        const nextOrder = pz.nodes.filter((n) => n.activated).length + 1;
        drawHollowPuzzle(ctx, pz, elapsed, FLOOR_Y, p, nextOrder);
      }

      // Pickups
      for (const pk of pickups) {
        if (pk.collected || pk.x < visL || pk.x > visR) continue;
        drawHollowPickup(ctx, pk.kind, pk.x, pk.y, elapsed);
      }

      // Enemies + damage health bars (with topic villain overlays)
      for (const en of enemies) {
        if (en.x < visL || en.x > visR) continue;
        drawHollowEnemy(
          ctx,
          en.kind,
          en.x,
          en.y,
          en.dir,
          elapsed,
          p.bossEye,
          en.hitFlash,
          en.elite,
          tTheme.isEventActive ? tTheme.villainSkin : undefined
        );
        if (en.hp < en.maxHp) {
          const eyTop = en.kind === 'vengefly' || en.kind === 'crystal_hunter' ? en.y - 26 : en.y - 62;
          ctx.fillStyle = 'rgba(9, 11, 18, 0.82)';
          ctx.fillRect(en.x - 18, eyTop, 36, 4);
          ctx.fillStyle = en.elite ? '#FDE047' : p.bossEye;
          ctx.fillRect(en.x - 18, eyTop, Math.max(2, 36 * (en.hp / en.maxHp)), 4);
        }
      }

      // Enemy ranged shots
      for (const es of enemyShots) {
        ctx.save();
        ctx.fillStyle = es.color;
        ctx.shadowColor = es.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(es.x, es.y, es.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Boss (Topic-driven Guardian Shape, Palette & Emblem)
      if (boss.hp > 0 && boss.x < visR + 120) {
        const activeEv = activeEventRef.current;
        const bossTopic = activeEv
          ? isAr
            ? activeEv.headlineAr
            : activeEv.headline
          : isAr
            ? level.titleAr
            : level.title;
        drawHollowBoss(ctx, tTheme.bossShape, boss.x, boss.y, level.bossScale, boss.phase, elapsed, p, boss.hitFlash, {
          skin: skinRef.current,
          topicLabel: bossTopic,
          mood: boss.mood,
          tauntText: boss.moodTimer > 0 ? boss.taunt : undefined,
          topicBossTheme: tTheme.isEventActive ? tTheme.bossTheme : undefined,
        });
      }

      // Spell waves (with topic-themed weapon projectiles)
      for (const sp of spells) {
        ctx.save();
        ctx.fillStyle = sp.color;
        ctx.shadowColor = tTheme.isEventActive ? tTheme.weaponColor : '#BAE6FD';
        ctx.shadowBlur = 16;
        ctx.globalAlpha = Math.max(0.2, sp.life);
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        if (tTheme.isEventActive) {
          drawHollowTopicProjectile(ctx, sp.x, sp.y, sp.r, elapsed * 6, tTheme.weaponSkin, sp.color);
        }
      }

      // Boss projectiles
      for (const bp of bossProjs) {
        ctx.save();
        ctx.fillStyle = bp.color;
        ctx.shadowColor = bp.color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        if (bp.kind === 'pillar') {
          ctx.roundRect(bp.x - 10, bp.y - 42, 20, 84, 6);
        } else {
          ctx.arc(bp.x, bp.y, bp.r, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }

      // Hero (with topic-themed crest & weapon glow)
      const nailSpec = HOLLOW_NAILS.find((n) => n.id === nailRef.current) ?? HOLLOW_NAILS[0];
      const nailRange = nailSpec.range * (charmsRef.current.includes('longnail') ? 1.26 : 1);
      drawHollowKnightHero(
        ctx,
        player.x,
        player.y,
        player.facing,
        skinRef.current,
        elapsed,
        Math.abs(player.vx) > 8,
        !player.onGround,
        player.dashTimer > 0,
        player.focusCharge > 0.08,
        player.invulnTimer > 0,
        player.slashTimer > 0 ? player.slashDir : 'none',
        player.slashTimer > 0 ? 1 - player.slashTimer / 0.17 : 0,
        tTheme.isEventActive ? tTheme.weaponColor : nailSpec.color,
        nailRange,
        tTheme.isEventActive
          ? { heroStyle: tTheme.heroStyle, heroAccent: tTheme.heroAccent, weaponSkin: tTheme.weaponSkin }
          : undefined
      );

      // Crisp diegetic Soul Focus Heal progress ring right around the knight
      if (player.focusCharge > 0.08) {
        const pct = Math.min(1, player.focusCharge / 0.85);
        ctx.save();
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(player.x, player.y - 28, 32, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.shadowColor = '#BAE6FD';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(player.x, player.y - 28, 32, -Math.PI / 2, -Math.PI / 2 + pct * Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Orbiting Dreamshield aura & floating shield sigils when protected
      if (player.shields > 0) {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.arc(player.x, player.y - 28, 35, elapsed * 2.5, elapsed * 2.5 + Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        for (let i = 0; i < player.shields; i++) {
          const ang = elapsed * 3.1 + (i * Math.PI * 2) / player.shields;
          const sxPos = player.x + Math.cos(ang) * 35;
          const syPos = player.y - 28 + Math.sin(ang) * 24;
          ctx.fillStyle = '#38BDF8';
          ctx.strokeStyle = '#FEF08A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(sxPos, syPos - 7);
          ctx.lineTo(sxPos + 6, syPos - 2);
          ctx.lineTo(sxPos + 4, syPos + 5);
          ctx.lineTo(sxPos, syPos + 8);
          ctx.lineTo(sxPos - 4, syPos + 5);
          ctx.lineTo(sxPos - 6, syPos - 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particles & Popups
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const pp of popups) {
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.font = '700 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#090A10';
        ctx.fillText(pp.text, pp.x + 1, pp.y + 1);
        ctx.fillStyle = pp.color;
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // Atmospheric Gothic Vignette
      const vig = ctx.createRadialGradient(STAGE_W / 2, STAGE_H / 2, STAGE_H * 0.34, STAGE_W / 2, STAGE_H / 2, STAGE_W * 0.65);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(2,4,10,0.62)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, STAGE_W, STAGE_H);

      // Boss Entry Banner
      if (bannerTimer > 0) {
        const activeEv = activeEventRef.current;
        const bossTitleDisplay = isAr ? tTheme.bossNameAr : tTheme.bossName;
        const subDisplay = activeEv
          ? isAr
            ? `شخصية الحدث: ${activeEv.headlineAr}`
            : `Event Spotlight: ${activeEv.headline}`
          : isAr
            ? level.bossTitleAr
            : level.bossTitle;
        ctx.save();
        ctx.fillStyle = 'rgba(7,9,16,0.72)';
        ctx.fillRect(0, 175, STAGE_W, 92);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 30px Georgia, serif';
        ctx.fillText(bossTitleDisplay.toUpperCase(), STAGE_W / 2, 222);
        ctx.fillStyle = p.glow;
        ctx.font = '500 14px system-ui, sans-serif';
        ctx.fillText(subDisplay, STAGE_W / 2, 248);
        ctx.restore();
      }

      ctx.restore();
    };

    // Expose owner evaluation hooks (Final Boss warp, Shield warp, Grant Shield, Boss Moods)
    triggerBossWarpRef.current = () => {
      if (status !== 'playing') return;
      puzzles.forEach((pz) => {
        pz.solved = true;
        pz.nodes.forEach((n) => {
          n.activated = true;
        });
      });
      enemies = [];
      enemyShots = [];
      player.x = course.arenaLeftX + 120;
      player.y = FLOOR_Y;
      player.vx = 0;
      player.vy = 0;
      player.hp = player.maxHp;
      player.soul = 100;
      inBoss = true;
      benchReached = true;
      camX = course.arenaLeftX;
      bannerTimer = 2.4;
      shakeTimer = 0.28;
      const riv = getHollowHeroRivalry(skinRef.current, isAr ? level.bossTitleAr : level.bossTitle);
      boss.mood = 'scream';
      boss.moodTimer = 2.8;
      boss.taunt = (isAr ? riv.tauntsAr : riv.tauntsEn)[0];
      popup(player.x, player.y - 76, isAr ? 'انتقال للوحش النهائي!' : 'WARPED TO FINAL BOSS!', '#FEF08A');
      if (soundRef.current) {
        playWarHornSfx(soundRef.current);
        playEvilBossLaughSfx(soundRef.current);
      }
      setHud((prev) => ({
        ...prev,
        hp: player.hp,
        shields: player.shields,
        soul: Math.round(player.soul),
        inBoss: true,
        progressPct: 100,
        benchReached: true,
        puzzlesSolved: puzzles.length,
      }));
    };

    grantShieldRef.current = () => {
      if (status !== 'playing') return;
      player.shields = Math.min(3, player.shields + 1);
      burst(player.x, player.y - 28, '#38BDF8', 18);
      popup(
        player.x,
        player.y - 68,
        isAr ? `درع الحلم (${player.shields}/3)` : `DREAMSHIELD (${player.shields}/3)`,
        '#7DD3FC'
      );
      if (soundRef.current) playLevelSfx('collect', soundRef.current);
      setHud((prev) => ({ ...prev, shields: player.shields }));
    };

    jumpToShieldRef.current = () => {
      if (status !== 'playing') return;
      let targetShield =
        pickups.find((pk) => pk.kind === 'shield_orb' && !pk.collected) ??
        pickups.find((pk) => pk.kind === 'shield_orb');
      if (!targetShield) return;
      targetShield.collected = false;
      targetShield.respawnTimer = 0;
      const inArena = targetShield.x >= course.arenaLeftX;
      puzzles.forEach((pz) => {
        if (pz.gateX <= targetShield!.x + 40 || inArena) {
          pz.solved = true;
          pz.nodes.forEach((n) => {
            n.activated = true;
          });
        }
      });
      player.x = Math.max(40, targetShield.x - 56);
      player.y = Math.min(FLOOR_Y, targetShield.y + 8);
      player.vx = 0;
      player.vy = 0;
      player.invulnTimer = 1.6;
      inBoss = inArena;
      camX = inArena
        ? course.arenaLeftX
        : Math.max(0, Math.min(course.arenaLeftX, player.x - STAGE_W * 0.36));
      burst(targetShield.x, targetShield.y, '#38BDF8', 22);
      popup(
        player.x,
        player.y - 68,
        isAr ? 'وصلت أمام درع الحلم! تحرك لالتقاطه' : 'AT DREAMSHIELD! MOVE FORWARD TO PICK UP',
        '#7DD3FC'
      );
      if (soundRef.current) playHollowFocusSfx(soundRef.current);
      setHud((prev) => ({
        ...prev,
        inBoss,
        shields: player.shields,
        progressPct: inBoss ? 100 : Math.min(100, Math.round((player.x / course.bossGateX) * 100)),
        puzzlesSolved: puzzles.filter((pz) => pz.solved).length,
      }));
    };

    triggerBossMoodRef.current = (mood) => {
      const riv = getHollowHeroRivalry(skinRef.current, isAr ? level.bossTitleAr : level.bossTitle);
      boss.mood = mood;
      boss.moodTimer = 3.0;
      const taunts = isAr ? riv.tauntsAr : riv.tauntsEn;
      boss.taunt =
        mood === 'laugh'
          ? taunts[1] ?? taunts[0]
          : mood === 'rage'
            ? taunts[2] ?? taunts[0]
            : taunts[0];
      if (soundRef.current) {
        if (mood === 'laugh') playEvilBossLaughSfx(soundRef.current);
        else if (mood === 'scream') playBossScreamSfx(soundRef.current);
        else if (mood === 'rage') playBossRageRoarSfx(soundRef.current);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      update(dt);
      render();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      triggerBossWarpRef.current = null;
      grantShieldRef.current = null;
      jumpToShieldRef.current = null;
      triggerBossMoodRef.current = null;
      cancelAnimationFrame(rafId);
    };
  }, [level, edition.difficultyMult, runNonce, startAtBench, isAr, onLevelCleared]);

  const bossPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const setKey = (code: string, active: boolean) => {
    keysRef.current[code] = active;
  };

  return (
    <div className="space-y-3 bg-[#090B12] text-[#E8ECF4] rounded-xl p-3 sm:p-4 border border-[#1E2638]">
      {/* Private Owner Evaluation Bar — Strictly outside the game canvas & NEVER exported into published builds */}
      <div className="rounded-xl bg-[#181509] border border-dashed border-[#CA8A04] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#FDE047]">
          <Eye className="w-4 h-4 text-[#EAB308] shrink-0" />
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
              className="px-2.5 py-1 rounded-md bg-[#1E2436] hover:bg-[#2A334D] border border-[#CA8A04] text-[11px] font-semibold text-[#FEF08A] cursor-pointer whitespace-nowrap"
            >
              {isAr ? `الحارس السابق (${levelIndex})` : `← Boss ${levelIndex}`}
            </button>
          )}
          <button
            type="button"
            onClick={triggerEvalJumpToBoss}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#CA8A04] hover:bg-[#A16207] text-[#090B12] text-[11px] font-bold cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>
              {isAr
                ? `انتقال مباشر إلى الوحش النهائي (${topicTheme.bossNameAr})`
                : `Jump Directly to Final Boss (${topicTheme.bossName})`}
            </span>
          </button>
          <button
            type="button"
            onClick={triggerEvalJumpToShield}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0EA5E9] hover:bg-[#0284C7] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            title={isAr ? 'الانتقال مباشرة أمام درع الحلم لالتقاطه وتجربته' : 'Warp directly in front of a Dreamshield pickup for testing'}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{isAr ? 'الوصول للدرع' : 'Jump to Shield'}</span>
          </button>
          <button
            type="button"
            onClick={triggerEvalGrantShield}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#0284C7] hover:bg-[#0369A1] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap"
            title={isAr ? 'منح درع الحلم للبطل للتجربة' : 'Grant a Dreamshield stack to the hero for testing'}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>
              {isAr ? `إضافة درع (${hud.shields}/3)` : `Add Shield (${hud.shields}/3)`}
            </span>
          </button>
          {levelIndex < edition.levels.length - 1 && (
            <button
              type="button"
              onClick={() => {
                startAtBossRef.current = true;
                onSelectLevel(levelIndex + 1, true);
              }}
              className="px-2.5 py-1 rounded-md bg-[#1E2436] hover:bg-[#2A334D] border border-[#CA8A04] text-[11px] font-semibold text-[#FEF08A] cursor-pointer whitespace-nowrap"
            >
              {isAr ? `الحارس التالي (${levelIndex + 2}) →` : `Boss ${levelIndex + 2} →`}
            </button>
          )}
          <div className="flex items-center gap-1 border-s border-[#CA8A04]/40 ps-1.5 ms-0.5">
            {([
              ['laugh', isAr ? 'ضحكة' : 'Laugh'],
              ['scream', isAr ? 'صراخ' : 'Scream'],
              ['rage', isAr ? 'غضب' : 'Rage'],
            ] as const).map(([moodId, moodLabel]) => (
              <button
                key={moodId}
                type="button"
                onClick={() => {
                  triggerBossWarpRef.current?.();
                  triggerBossMoodRef.current?.(moodId);
                }}
                className="px-2 py-1 rounded bg-[#2A1B24] hover:bg-[#432333] border border-[#9F1239] text-[10px] font-semibold text-[#FDA4AF] cursor-pointer"
              >
                {moodLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Event / Character Spotlight Banner with Character Icon & All 7 Topic Dimensions */}
      {topicTheme.isEventActive && (
        <div className="rounded-lg bg-[#1A1D2B] border border-[#EAB308]/60 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <HollowCharacterIcon heroStyle={topicTheme.heroStyle} skinId={skin} size={34} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FDE047] shrink-0" />
                <span className="font-semibold text-[#FEF08A] truncate">
                  {isAr ? topicTheme.topicHeadlineAr : topicTheme.topicHeadline}
                </span>
              </div>
              <div className="text-[11px] text-[#CBD5E1]">
                {isAr
                  ? `الشخصية: ${topicTheme.heroLabelAr} · الأجواء: ${topicTheme.atmosphereLabelAr} · العدو: ${topicTheme.villainLabelAr} · الفخاخ: ${topicTheme.obstacleLabelAr} · السلاح: ${topicTheme.weaponLabelAr} · العالم: ${topicTheme.worldLabelAr} · الوحش: ${topicTheme.bossNameAr}`
                  : `Hero: ${topicTheme.heroLabel} · Vibe: ${topicTheme.atmosphereLabel} · Enemy: ${topicTheme.villainLabel} · Traps: ${topicTheme.obstacleLabel} · Weapon: ${topicTheme.weaponLabel} · World: ${topicTheme.worldLabel} · Boss: ${topicTheme.bossName}`}
              </div>
            </div>
          </div>
          {onClearEvent && (
            <button
              type="button"
              onClick={onClearEvent}
              className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
              <span>{isAr ? 'الوضع الكلاسيكي' : 'Classic Mode'}</span>
            </button>
          )}
        </div>
      )}

      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2638]">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isAr ? <ArrowRight className="w-3.5 h-3.5" /> : <ArrowLeft className="w-3.5 h-3.5" />}
            {isAr ? 'العودة للمراحل' : 'Stages'}
          </button>
          <span className="text-sm font-semibold text-[#F8FAFC] whitespace-nowrap">
            {level.levelNumber}/20 · {isAr ? level.titleAr : level.title}
          </span>
          <span className="text-xs text-[#94A3B8] whitespace-nowrap">
            {isAr ? topicTheme.bossNameAr : topicTheme.bossName}
          </span>
          <div className="flex items-center gap-1">
            {levelIndex > 0 && (
              <button
                type="button"
                onClick={() => onSelectLevel(levelIndex - 1)}
                className="px-2 py-1 text-[11px] rounded bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] cursor-pointer"
                title={isAr ? 'المستوى السابق' : 'Previous Realm'}
              >
                {isAr ? 'السابق' : 'Prev'}
              </button>
            )}
            {levelIndex < edition.levels.length - 1 && (
              <button
                type="button"
                onClick={() => onSelectLevel(levelIndex + 1)}
                className="px-2 py-1 text-[11px] rounded bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] cursor-pointer"
                title={isAr ? 'المستوى التالي' : 'Next Realm'}
              >
                {isAr ? 'التالي' : 'Next'}
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {onHeroStyleChange && (
            <select
              value={topicTheme.heroStyle ?? 'classic_hollow'}
              onChange={(e) => {
                const v = e.target.value;
                onHeroStyleChange(v === 'classic_hollow' ? null : (v as CupheadHeroStyle));
              }}
              className="bg-[#161C2C] border border-[#EAB308]/60 rounded-md px-2 py-1 text-xs text-[#FEF08A]"
              aria-label={isAr ? 'الشخصية' : 'Character'}
            >
              <option value="classic_hollow">{isAr ? 'الشخصية: فارس الكهف الكلاسيكي' : 'Hero: Classic Hollow Knight'}</option>
              {CUPHEAD_HERO_CATEGORIES.filter((c) => c.id !== 'all' && c.id !== 'classic').map((cat) => (
                <optgroup key={cat.id} label={isAr ? cat.labelAr : cat.label}>
                  {CUPHEAD_HERO_ROSTER.filter((h) => h.category === cat.id).map((h) => (
                    <option key={h.id} value={h.id}>
                      {isAr ? h.nameAr : h.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          )}
          <select
            value={skin}
            onChange={(e) => onSkinChange(e.target.value as HollowKnightSkin)}
            className="bg-[#161C2C] border border-[#2B3550] rounded-md px-2 py-1 text-xs text-[#E8ECF4]"
            aria-label={isAr ? 'المظهر' : 'Knight skin'}
          >
            {HOLLOW_SKINS.map((s) => (
              <option key={s.id} value={s.id}>
                {isAr ? s.nameAr : s.name}
              </option>
            ))}
          </select>
          <select
            value={nail}
            onChange={(e) => {
              setAutoGear(false);
              onNailChange(e.target.value as HollowNailStyle);
            }}
            className="bg-[#161C2C] border border-[#2B3550] rounded-md px-2 py-1 text-xs text-[#E8ECF4]"
            aria-label={isAr ? 'السلاح' : 'Nail'}
          >
            {HOLLOW_NAILS.map((n) => (
              <option key={n.id} value={n.id}>
                {isAr ? n.nameAr : n.name}
              </option>
            ))}
          </select>
          <select
            value={spell}
            onChange={(e) => {
              setAutoGear(false);
              onSpellChange(e.target.value as HollowSpellId);
            }}
            className="bg-[#161C2C] border border-[#2B3550] rounded-md px-2 py-1 text-xs text-[#E8ECF4]"
            aria-label={isAr ? 'التعويذة' : 'Spell'}
          >
            {HOLLOW_SPELLS.map((sp) => (
              <option key={sp.id} value={sp.id}>
                {isAr ? sp.nameAr : sp.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setAutoGear((v) => !v)}
            className={`px-2 py-1 rounded-md border text-[11px] font-medium cursor-pointer whitespace-nowrap ${
              autoGear
                ? 'bg-[#1D2438] border-[#FDE047] text-[#FDE047]'
                : 'bg-[#161C2C] border-[#2B3550] text-[#94A3B8]'
            }`}
            title={isAr ? 'تطوير العتاد والأسلحة تلقائياً في كل مستوى' : 'Auto-evolve Nail, Spell & Charms each realm'}
          >
            {isAr ? (autoGear ? 'عتاد تلقائي' : 'عتاد يدوي') : autoGear ? 'Auto Gear' : 'Manual Gear'}
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className="p-1.5 rounded-md bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] cursor-pointer"
            title={isAr ? 'الصوت' : 'Sound'}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#94A3B8]" />}
          </button>
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="p-1.5 rounded-md bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] cursor-pointer"
            title={isAr ? 'إيقاف مؤقت' : 'Pause'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => restartRun(false)}
            className="p-1.5 rounded-md bg-[#161C2C] hover:bg-[#232C42] border border-[#2B3550] cursor-pointer"
            title={isAr ? 'إعادة المستوى' : 'Restart'}
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas Container */}
      <div className="relative rounded-lg overflow-hidden border border-[#242E45] bg-[#06080E]">
        <canvas
          ref={canvasRef}
          width={STAGE_W}
          height={STAGE_H}
          className="w-full h-auto block max-h-[66vh] object-contain mx-auto"
          onMouseDown={() => setKey('KeyZ', true)}
          onMouseUp={() => setKey('KeyZ', false)}
        />

        {/* Minimal Gothic HUD Overlay with Character Icon */}
        <div className="pointer-events-none absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-[#090B12]/80 border border-[#334155] p-0.5 shrink-0">
              <HollowCharacterIcon heroStyle={topicTheme.heroStyle} skinId={skin} size={40} />
            </div>
            {/* Glowing Liquid Soul Vessel */}
            <div className="relative w-11 h-11 rounded-full border-2 border-[#CBD5E1] bg-[#090B12]/80 overflow-hidden shrink-0">
              <div
                className="absolute inset-x-0 bottom-0 bg-[#F8FAFC] transition-all duration-100"
                style={{ height: `${hud.soul}%` }}
              />
              <span className="relative z-10 flex items-center justify-center h-full text-[10px] font-bold text-[#0F172A] mix-blend-difference">
                {hud.soul}
              </span>
            </div>
            {/* Pale Masks (HP) + Geo */}
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                {Array.from({ length: hud.maxHp }).map((_, i) => (
                  <span
                    key={i}
                    className={`w-3.5 h-4 rounded-t-full rounded-b-lg border ${
                      i < hud.hp
                        ? 'bg-[#F8FAFC] border-[#CBD5E1]'
                        : 'bg-[#0F172A]/70 border-[#475569]'
                    }`}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                <span>Geo {hud.geo}</span>
                <span aria-hidden="true">·</span>
                <span>{hud.progressPct}%</span>
                <span aria-hidden="true">·</span>
                <span className={hud.puzzlesSolved >= hud.puzzlesTotal ? 'text-[#4ADE80]' : 'text-[#BAE6FD]'}>
                  {isAr ? 'أختام' : 'Seals'} {hud.puzzlesSolved}/{hud.puzzlesTotal}
                </span>
                {hud.shields > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#38BDF8] font-semibold">
                      {isAr ? `درع ×${hud.shields}` : `SHIELD ×${hud.shields}`}
                    </span>
                  </>
                )}
                {hud.benchReached && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#FDE047]">{isAr ? 'مقعد' : 'Bench'}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {hud.inBoss && (
            <div className="w-60 sm:w-72 text-right">
              <div className="text-xs font-semibold text-[#F8FAFC] mb-1">
                {isAr ? topicTheme.bossNameAr : topicTheme.bossName} · {hud.bossHp}/{hud.bossMaxHp}
              </div>
              <div className="h-2 bg-[#0F172A]/90 border border-[#475569] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#E11D48] via-[#F97316] to-[#FDE047] transition-all duration-100"
                  style={{ width: `${bossPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Upgraded Lore Intro Cutscene Card */}
        {showIntro && (
          <div className="absolute inset-0 bg-[#05070C]/84 backdrop-blur-[2px] flex items-center justify-center p-4">
            <div className="max-w-lg w-full bg-[#101421] border border-[#2C3752] rounded-xl p-6 text-center space-y-3 shadow-2xl">
              <div className="flex justify-center">
                <HollowCharacterIcon heroStyle={topicTheme.heroStyle} skinId={skin} size={58} />
              </div>
              <div className="text-xs tracking-widest text-[#94A3B8]">
                {isAr ? level.regionNameAr : level.regionName} · {level.levelNumber}/20
              </div>
              <h3 className="text-2xl font-bold text-[#F8FAFC] font-display">
                {topicTheme.isEventActive
                  ? isAr
                    ? topicTheme.topicHeadlineAr
                    : topicTheme.topicHeadline
                  : isAr
                    ? level.titleAr
                    : level.title}
              </h3>
              {storyBeat && (
                <div className="text-xs font-semibold text-[#7DD3FC]">
                  {isAr ? storyBeat.speakerAr : storyBeat.speaker}
                </div>
              )}
              <p className="text-sm text-[#E2E8F0] leading-relaxed">
                {activeEvent
                  ? isAr
                    ? activeEvent.summaryAr
                    : activeEvent.summary
                  : storyBeat
                    ? isAr
                      ? storyBeat.dialogueAr
                      : storyBeat.dialogue
                    : isAr
                      ? level.subtitleAr
                      : level.subtitle}
              </p>
              <div className="grid grid-cols-2 gap-2 text-left bg-[#0B0E17] border border-[#1E2536] rounded-lg p-3 text-[11px] text-[#CBD5E1]">
                {topicTheme.isEventActive ? (
                  <>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'الشخصية:' : 'Hero:'} </span>
                      {isAr ? topicTheme.heroLabelAr : topicTheme.heroLabel}
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'الأجواء:' : 'Atmosphere:'} </span>
                      {isAr ? topicTheme.atmosphereLabelAr : topicTheme.atmosphereLabel}
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'العدو:' : 'Enemy:'} </span>
                      {isAr ? topicTheme.villainLabelAr : topicTheme.villainLabel}
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'الفخاخ:' : 'Traps:'} </span>
                      {isAr ? topicTheme.obstacleLabelAr : topicTheme.obstacleLabel}
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'السلاح:' : 'Weapon:'} </span>
                      {isAr ? topicTheme.weaponLabelAr : topicTheme.weaponLabel}
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'العالم:' : 'World:'} </span>
                      {isAr ? topicTheme.worldLabelAr : topicTheme.worldLabel}
                    </div>
                    <div className="col-span-2 text-[#FDE047]">
                      <span className="text-[#94A3B8]">{isAr ? 'الوحش النهائي:' : 'Final Boss:'} </span>
                      {isAr ? topicTheme.bossNameAr : topicTheme.bossName}
                    </div>
                  </>
                ) : (
                  <>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'العتاد:' : 'Loadout:'} </span>
                      {isAr
                        ? `${HOLLOW_NAILS.find((n) => n.id === nail)?.nameAr ?? nail} + ${HOLLOW_SPELLS.find((s) => s.id === spell)?.nameAr ?? spell}`
                        : `${HOLLOW_NAILS.find((n) => n.id === nail)?.name ?? nail} + ${HOLLOW_SPELLS.find((s) => s.id === spell)?.name ?? spell}`}
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'اللغز:' : 'Puzzle:'} </span>
                      {previewCourse.puzzles[0]
                        ? isAr
                          ? previewCourse.puzzles[0].titleAr
                          : previewCourse.puzzles[0].title
                        : isAr
                          ? 'أختام الحلم'
                          : 'Dream Seals'}
                    </div>
                    <div>
                      <span className="text-[#94A3B8]">{isAr ? 'الفارس:' : 'Shell:'} </span>
                      {isAr
                        ? HOLLOW_SKINS.find((sk) => sk.id === skin)?.nameAr
                        : HOLLOW_SKINS.find((sk) => sk.id === skin)?.name}
                    </div>
                    <div className="text-[#FDE047]">
                      <span className="text-[#94A3B8]">{isAr ? 'الحارس:' : 'Guardian:'} </span>
                      {isAr ? level.bossNameAr : level.bossName}
                    </div>
                    <div className="col-span-2 text-[#E2E8F0]">
                      <span className="text-[#94A3B8]">{isAr ? 'التمائم:' : 'Charms:'} </span>
                      {charms
                        .map((cid) => {
                          const ch = HOLLOW_CHARMS.find((c) => c.id === cid);
                          return ch ? (isAr ? ch.nameAr : ch.name) : cid;
                        })
                        .join(' · ')}
                    </div>
                  </>
                )}
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowIntro(false)}
                  className="px-6 py-2.5 rounded-md bg-[#F8FAFC] text-[#090B12] text-sm font-semibold hover:bg-[#E2E8F0] cursor-pointer"
                >
                  {isAr ? 'ابدأ الرحلة' : 'Begin Descent'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Victory / Defeat Modal */}
        {outcome.status !== 'playing' && (
          <div className="absolute inset-0 bg-[#05070C]/82 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-[#101421] border border-[#2C3752] rounded-xl p-6 text-center space-y-3 shadow-2xl">
              <h3 className="text-2xl font-bold text-[#F8FAFC]">
                {outcome.status === 'won'
                  ? isAr
                    ? 'تم كسر الختم!'
                    : 'Seal Broken'
                  : isAr
                    ? 'سقطت في الهاوية'
                    : 'Faded Into Shade'}
              </h3>
              <p className="text-sm text-[#CBD5E1]">
                {outcome.status === 'won'
                  ? `${isAr ? 'التقييم' : 'Rank'} ${outcome.rank} · ${outcome.timeSec}s · +${outcome.geo} Geo`
                  : `${outcome.timeSec}s · ${outcome.geo} Geo`}
              </p>
              {outcome.status === 'won' && nextLevel && (
                <div className="text-left bg-[#0B0E17] border border-[#252E44] rounded-lg p-3 space-y-1 text-xs">
                  <div className="font-semibold text-[#FDE047]">
                    {isAr ? `المستوى ${nextLevel.levelNumber} يفتح الآن:` : `Realm ${nextLevel.levelNumber} Unlocks:`}{' '}
                    {isAr ? nextLevel.titleAr : nextLevel.title}
                  </div>
                  <div className="text-[#94A3B8]">
                    {isAr ? 'الحارس:' : 'Guardian:'} {isAr ? nextLevel.bossNameAr : nextLevel.bossName} ·{' '}
                    {isAr ? 'اللغز:' : 'Puzzle:'}{' '}
                    {nextCoursePreview?.puzzles[0]
                      ? isAr
                        ? nextCoursePreview.puzzles[0].titleAr
                        : nextCoursePreview.puzzles[0].title
                      : ''}
                  </div>
                  <div className="text-[#7DD3FC]">
                    {(() => {
                      const nextGear = getHollowLevelLoadout(nextLevel.levelNumber, nextLevel.biome, skin);
                      const nn = HOLLOW_NAILS.find((n) => n.id === nextGear.nail);
                      const ns = HOLLOW_SPELLS.find((s) => s.id === nextGear.spell);
                      return isAr
                        ? `ترقية العتاد: ${nn?.nameAr ?? nextGear.nail} + ${ns?.nameAr ?? nextGear.spell}`
                        : `Evolved Loadout: ${nn?.name ?? nextGear.nail} + ${ns?.name ?? nextGear.spell}`;
                    })()}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-2 pt-2">
                {outcome.status === 'lost' && outcome.benchReached && (
                  <button
                    type="button"
                    onClick={() => restartRun(true)}
                    className="px-4 py-2 rounded-md bg-[#EAB308] text-[#090B12] text-xs font-semibold cursor-pointer"
                  >
                    {isAr ? 'العودة للمقعد' : 'Respawn at Bench'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => restartRun(false)}
                  className="px-4 py-2 rounded-md bg-[#1E293B] hover:bg-[#334155] text-xs font-medium cursor-pointer"
                >
                  {isAr ? 'إعادة المستوى' : 'Retry Stage'}
                </button>
                {outcome.status === 'won' && levelIndex < edition.levels.length - 1 && (
                  <button
                    type="button"
                    onClick={() => onSelectLevel(levelIndex + 1)}
                    className="px-4 py-2 rounded-md bg-[#F8FAFC] text-[#090B12] text-xs font-semibold cursor-pointer"
                  >
                    {isAr ? 'المستوى التالي' : 'Next Realm'}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Key Legend + Touch Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8]">
        <div className="flex flex-wrap items-center gap-3">
          <span>{isAr ? 'حركة: A / D' : 'Move: A/D'}</span>
          <span>{isAr ? 'قفز مزدوج: Space' : 'Jump ×2: Space'}</span>
          <span>{isAr ? 'ضربة/ارتداد: Z / J' : 'Slash/Pogo: Z/J'}</span>
          <span>{isAr ? 'اندفاع: Shift' : 'Dash: Shift'}</span>
          <span>{isAr ? 'تعويذة: F' : 'Spell: F'}</span>
          <span>{isAr ? 'شفاء (امسك): E' : 'Focus Heal: Hold E'}</span>
        </div>

        {/* Touch Buttons */}
        <div className="flex items-center gap-1.5 sm:hidden">
          <button
            type="button"
            onPointerDown={() => setKey('ArrowLeft', true)}
            onPointerUp={() => setKey('ArrowLeft', false)}
            onPointerLeave={() => setKey('ArrowLeft', false)}
            className="w-10 h-10 rounded-md bg-[#1E293B] flex items-center justify-center"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => setKey('ArrowRight', true)}
            onPointerUp={() => setKey('ArrowRight', false)}
            onPointerLeave={() => setKey('ArrowRight', false)}
            className="w-10 h-10 rounded-md bg-[#1E293B] flex items-center justify-center"
          >
            ▶
          </button>
          <button
            type="button"
            onPointerDown={() => setKey('Space', true)}
            onPointerUp={() => setKey('Space', false)}
            className="w-10 h-10 rounded-md bg-[#1E293B] flex items-center justify-center"
          >
            ↑
          </button>
          <button
            type="button"
            onPointerDown={() => setKey('KeyZ', true)}
            onPointerUp={() => setKey('KeyZ', false)}
            className="w-10 h-10 rounded-md bg-[#CBD5E1] text-[#090B12] flex items-center justify-center"
          >
            <Swords className="w-4 h-4" />
          </button>
          <button
            type="button"
            onPointerDown={() => setKey('KeyF', true)}
            onPointerUp={() => setKey('KeyF', false)}
            className="w-10 h-10 rounded-md bg-[#334155] flex items-center justify-center"
          >
            <Sparkles className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
