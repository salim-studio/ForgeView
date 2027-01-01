import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Gauge,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  ArenaStageSpec,
  FightMode,
  FighterDefinition,
  PlayerRankProfile,
} from '../types/streetFighter';
import { Language } from '../types/forge';
import { getRankForLevel } from '../data/streetFighterRoster';
import { FighterAvatar } from './FighterAvatar';
import {
  drawDustPuff,
  drawFighterProjectile,
  drawFighterSprite,
  drawFightingStage,
  drawHitSpark,
  drawSuperCutInOnCanvas,
  DustPuffObj,
  FighterPose,
  HitSparkObj,
  ProjectileRenderObj,
} from './StreetFighterArtwork';
import {
  playBossRageRoarSfx,
  playExplosionSfx,
  playLevelSfx,
  playWeaponSfx,
  startLevelMusic,
  stopLevelMusic,
} from '../utils/gameAudioEngine';
import {
  applyArtStylePostFX,
  getArtStyleSpec,
  SF_ART_STYLES,
  SfArtStyleId,
} from '../data/sfArtStyles';
import {
  getDifficultySpec,
  SF_DIFFICULTY_OPTIONS,
  SF_SPEED_OPTIONS,
  SfDifficultyId,
} from '../data/sfMatchSettings';
import {
  CombatCalloutObj,
  drawCombatCallout,
  drawKamehamehaBeam,
  drawKiOrb,
  drawShockwaveRing,
  drawSpiritBomb,
  drawSuperSaiyanAura,
  drawTeleportAfterimage,
  KamehamehaBeamObj,
  KiOrbObj,
  ShockwaveRingObj,
  SpiritBombObj,
  TeleportAfterimageObj,
} from '../data/dragonBallVfx';
import {
  drawAmbientForegroundFX,
  drawAnimeSpeedLines,
  drawAttackSlashArc,
  drawImpactFlash,
  drawStageGroundShadowAndGlow,
  drawSuperReadySparks,
} from '../data/sfVisualPolish';

const ARENA_W = 960;
const ARENA_H = 540;
const FLOOR_Y = 446;

interface FighterRuntime {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  meter: number; // 0..100
  pose: FighterPose;
  poseTimer: number;
  poseDuration: number;
  attackCooldown: number;
  hitApplied: boolean;
  flashHitTimer: number;
  frozenTimer: number;
  burnTimer: number;
  landTimer: number;
  wasAirborne: boolean;
  knockdownBounceCount: number;
  stepDustTick: number;
  comboCount: number;
  comboResetTimer: number;
  maxComboMatch: number;
  superBannerTimer: number;
  aiThinkTimer: number;
  kiCharging: boolean;
  saiyanTimer: number;
  justBlockTimer: number;
  armorTimer: number;
  wasBlocking: boolean;
}

type AttackKind =
  | 'punch'
  | 'kick'
  | 'proj'
  | 'rush'
  | 'super'
  | 'kamehameha'
  | 'spirit_bomb'
  | 'instant_tx'
  | 'ki_volley'
  | 'drive_impact';

interface HudSnapshot {
  p1Hp: number;
  p1MaxHp: number;
  p1Meter: number;
  p2Hp: number;
  p2MaxHp: number;
  p2Meter: number;
  p1Combo: number;
  p2Combo: number;
  roundsP1: number;
  roundsP2: number;
  roundNum: number;
  timerSec: number;
  bannerText: string;
  matchWinner: 1 | 2 | null;
  superAnnouncement: { name: string; fighter: FighterDefinition } | null;
}

interface StreetFighterCanvasEngineProps {
  language: Language;
  mode: FightMode;
  stage: ArenaStageSpec;
  p1Fighter: FighterDefinition;
  p2Fighter: FighterDefinition;
  p1Rank: PlayerRankProfile;
  p2Rank: PlayerRankProfile;
  hasNextStage: boolean;
  onNextStage: () => void;
  onMatchFinished: (result: {
    winner: 1 | 2;
    roundsP1: number;
    roundsP2: number;
    p1MaxCombo: number;
    p2MaxCombo: number;
    stageLevel: number;
    score: number;
    timeSec: number;
  }) => void;
  onExit: () => void;
  artStyle?: SfArtStyleId;
  onArtStyleChange?: (style: SfArtStyleId) => void;
  gameSpeed?: number;
  onGameSpeedChange?: (speed: number) => void;
  difficulty?: SfDifficultyId;
  onDifficultyChange?: (diff: SfDifficultyId) => void;
}

export function StreetFighterCanvasEngine({
  language,
  mode,
  stage,
  p1Fighter,
  p2Fighter,
  p1Rank,
  p2Rank,
  hasNextStage,
  onNextStage,
  onMatchFinished,
  onExit,
  artStyle = 'street_fighter',
  onArtStyleChange,
  gameSpeed = 1,
  onGameSpeedChange,
  difficulty = 'normal',
  onDifficultyChange,
}: StreetFighterCanvasEngineProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const artStyleRef = useRef<SfArtStyleId>(artStyle);
  useEffect(() => {
    artStyleRef.current = artStyle;
  }, [artStyle]);
  const gameSpeedRef = useRef<number>(gameSpeed);
  useEffect(() => {
    gameSpeedRef.current = gameSpeed;
  }, [gameSpeed]);
  const difficultyRef = useRef<SfDifficultyId>(difficulty);
  useEffect(() => {
    difficultyRef.current = difficulty;
  }, [difficulty]);
  const [soundOn, setSoundOn] = useState(true);
  const [paused, setPaused] = useState(false);
  const [runNonce, setRunNonce] = useState(0);

  const p1MaxHp = Math.round(180 + p1Fighter.stats.defense * 12);
  const p2BaseMaxHp = Math.round(
    (180 + p2Fighter.stats.defense * 12) * (mode === 'pvp' ? 1 : stage.difficultyMult)
  );
  const initialCpuHpMult = mode === 'pvp' ? 1 : getDifficultySpec(difficulty).cpuHpMult;
  const p2MaxHp = Math.round(p2BaseMaxHp * initialCpuHpMult);

  const [hud, setHud] = useState<HudSnapshot>({
    p1Hp: p1MaxHp,
    p1MaxHp,
    p1Meter: 0,
    p2Hp: p2MaxHp,
    p2MaxHp,
    p2Meter: 0,
    p1Combo: 0,
    p2Combo: 0,
    roundsP1: 0,
    roundsP2: 0,
    roundNum: 1,
    timerSec: 60,
    bannerText: isAr ? 'الجولة 1 — قاتل!' : 'ROUND 1 — FIGHT!',
    matchWinner: null,
    superAnnouncement: null,
  });

  const keysRef = useRef<Record<string, boolean>>({});
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const virtualInputRef = useRef<{
    p1Action: AttackKind | null;
    p2Action: AttackKind | null;
    p1Block: boolean;
    p2Block: boolean;
    p1Charge: boolean;
  }>({ p1Action: null, p2Action: null, p1Block: false, p2Block: false, p1Charge: false });

  const matchReportedRef = useRef(false);

  const createRoundFighter = useCallback(
    (slot: 1 | 2, prevMeter = 0): FighterRuntime => {
      const diffMult = mode === 'pvp' ? 1 : getDifficultySpec(difficultyRef.current).cpuHpMult;
      const computedMaxHp = slot === 1 ? p1MaxHp : Math.round(p2BaseMaxHp * diffMult);
      return {
        x: slot === 1 ? 240 : ARENA_W - 240,
        y: FLOOR_Y,
        vx: 0,
        vy: 0,
        facing: slot === 1 ? 1 : -1,
        hp: computedMaxHp,
        maxHp: computedMaxHp,
        meter: prevMeter,
        pose: 'idle',
        poseTimer: 0,
        poseDuration: 0.3,
        attackCooldown: 0,
        hitApplied: false,
        flashHitTimer: 0,
        frozenTimer: 0,
        burnTimer: 0,
        landTimer: 0,
        wasAirborne: false,
        knockdownBounceCount: 0,
        stepDustTick: 0,
        comboCount: 0,
        comboResetTimer: 0,
        maxComboMatch: 0,
        superBannerTimer: 0,
        aiThinkTimer: 0.25,
        kiCharging: false,
        saiyanTimer: 0,
        justBlockTimer: 0,
        armorTimer: 0,
        wasBlocking: false,
      };
    },
    [mode, p1MaxHp, p2BaseMaxHp]
  );

  // Music lifecycle
  useEffect(() => {
    startLevelMusic(
      {
        title: stage.name,
        bpm: stage.musicBpm,
        scale: stage.musicScale,
        wave: stage.franchise === 'mk' ? 'sawtooth' : 'square',
        baseHz: stage.baseHz,
      },
      soundOn
    );
    return () => stopLevelMusic();
  }, [stage, soundOn]);

  // Keyboard listener for 1P and 2P
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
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
  }, []);

  // Main 60fps Fighting Game Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    matchReportedRef.current = false;
    let p1 = createRoundFighter(1, 0);
    let p2 = createRoundFighter(2, 0);
    let projectiles: ProjectileRenderObj[] = [];
    let sparks: HitSparkObj[] = [];
    let dustPuffs: DustPuffObj[] = [];
    let kamehamehaBeams: KamehamehaBeamObj[] = [];
    let spiritBombs: SpiritBombObj[] = [];
    let shockwaves: ShockwaveRingObj[] = [];
    let afterimages: TeleportAfterimageObj[] = [];
    let callouts: CombatCalloutObj[] = [];
    let kiOrbs: KiOrbObj[] = [];
    let roundsP1 = 0;
    let roundsP2 = 0;
    let roundNum = 1;
    let roundTimer = 60;
    let introLock = 1.3;
    let roundEndDelay = 0;
    let matchWinner: 1 | 2 | null = null;
    let bannerText = isAr ? 'الجولة 1 — قاتل!' : 'ROUND 1 — FIGHT!';
    let superBanner: { name: string; fighter: FighterDefinition; timer: number } | null = null;
    let hitStop = 0;
    let shakeTimer = 0;
    let impactFlash = 0;
    let flashColor = '#FFFFFF';
    let speedLineTimer = 0;
    let cameraZoom = 1;
    let animClock = 0;
    let matchElapsedSec = 0;
    let p1BestCombo = 0;
    let p2BestCombo = 0;
    let lastTs = performance.now();
    let rafId = 0;
    let hudSyncTick = 0;

    if (soundRef.current) {
      playLevelSfx('levelup', true);
    }

    const spawnDustBurst = (bx: number, by: number, count: number, color = '#CBD5E1') => {
      for (let i = 0; i < count; i++) {
        const spread = (i / Math.max(1, count - 1) - 0.5) * 2;
        dustPuffs.push({
          x: bx + spread * 14,
          y: by,
          vx: spread * (65 + Math.random() * 55),
          vy: -(20 + Math.random() * 45),
          radius: 7 + Math.random() * 6,
          age: 0,
          maxAge: 0.34 + Math.random() * 0.14,
          color,
        });
      }
    };

    const triggerAttack = (
      slot: 1 | 2,
      kind: AttackKind
    ) => {
      const f = slot === 1 ? p1 : p2;
      const opp = slot === 1 ? p2 : p1;
      const fMeta = slot === 1 ? p1Fighter : p2Fighter;
      if (f.attackCooldown > 0 || f.pose === 'hit' || f.pose === 'knockdown' || f.pose === 'ko') return;
      if (kind === 'super' && f.meter < 100) return;
      if (kind === 'kamehameha' && f.meter < 40) return;
      if (kind === 'spirit_bomb' && f.meter < 60) return;

      f.hitApplied = false;
      f.kiCharging = false;
      if (kind === 'punch') {
        f.pose = 'punch';
        f.poseTimer = 0.26;
        f.poseDuration = 0.26;
        f.attackCooldown = 0.28;
        if (soundRef.current) playWeaponSfx('blade', true);
      } else if (kind === 'kick') {
        f.pose = 'kick';
        f.poseTimer = 0.36;
        f.poseDuration = 0.36;
        f.attackCooldown = 0.4;
        if (soundRef.current) playWeaponSfx('mortar', true);
      } else if (kind === 'proj') {
        f.pose = 'projectile';
        f.poseTimer = 0.36;
        f.poseDuration = 0.36;
        f.attackCooldown = 0.62;
        f.meter = Math.min(100, f.meter + 8);
        const speed = 520 + fMeta.stats.special * 18;
        projectiles.push({
          x: f.x + f.facing * 42,
          y: f.y - 72,
          vx: f.facing * speed,
          vy: 0,
          style: fMeta.projectile,
          weaponSkin: fMeta.topicWeaponSkin,
          color: fMeta.glowColor,
          secondaryColor: fMeta.secondaryColor,
          owner: slot,
          age: 0,
          originX: f.x,
        });
        if (soundRef.current) playWeaponSfx('beam', true);
      } else if (kind === 'ki_volley') {
        // Rapid Dragon Ball Z 3-orb golden Ki Barrage!
        f.pose = 'projectile';
        f.poseTimer = 0.42;
        f.poseDuration = 0.42;
        f.attackCooldown = 0.72;
        f.meter = Math.min(100, f.meter + 10);
        for (const vy of [-55, 0, 55]) {
          kiOrbs.push({
            owner: slot,
            x: f.x + f.facing * 42,
            y: f.y - 74 + vy * 0.2,
            vx: f.facing * 640,
            vy,
            color: f.saiyanTimer > 0 ? '#FDE047' : '#FACC15',
            age: 0,
            originX: f.x,
          });
        }
        callouts.push({ text: 'KI BLAST!', x: f.x, y: f.y - 165, color: '#FDE047', age: 0, maxAge: 0.75, size: 19 });
        if (soundRef.current) playWeaponSfx('beam', true);
      } else if (kind === 'kamehameha') {
        // Giant full-arena Dragon Ball KAMEHAMEHA energy wave!
        f.meter = Math.max(0, f.meter - 40);
        f.pose = 'super';
        f.poseTimer = 0.92;
        f.poseDuration = 0.92;
        f.attackCooldown = 1.0;
        hitStop = 0.1;
        shakeTimer = 0.45;
        kamehamehaBeams.push({
          owner: slot,
          x: f.x + f.facing * 48,
          y: f.y - 78,
          dir: f.facing,
          color: '#0284C7',
          coreColor: '#FFFFFF',
          age: 0,
          maxAge: 0.88,
          hitTicks: 0,
          maxLength: ARENA_W,
        });
        shockwaves.push({ x: f.x, y: FLOOR_Y, color: '#38BDF8', age: 0, maxAge: 0.52, maxRadius: 150, flatY: true });
        callouts.push({ text: 'KAMEHAMEHA!', x: f.x + f.facing * 60, y: f.y - 178, color: '#38BDF8', age: 0, maxAge: 1.05, size: 28 });
        if (soundRef.current) playBossRageRoarSfx(true);
      } else if (kind === 'spirit_bomb') {
        // Colossal Spirit Bomb (Genki Dama) sphere descending toward opponent!
        f.meter = Math.max(0, f.meter - 60);
        f.pose = 'super';
        f.poseTimer = 0.75;
        f.poseDuration = 0.75;
        f.attackCooldown = 1.05;
        hitStop = 0.11;
        shakeTimer = 0.4;
        const dx = opp.x - f.x;
        const dist = Math.max(120, Math.hypot(dx, 180));
        spiritBombs.push({
          owner: slot,
          x: f.x,
          y: Math.max(78, f.y - 210),
          vx: (dx / dist) * 380,
          vy: 155,
          radius: 56,
          targetRadius: 68,
          age: 0,
          maxAge: 2.2,
          exploded: false,
        });
        callouts.push({ text: 'GENKI DAMA!', x: f.x, y: Math.max(46, f.y - 255), color: '#BAE6FD', age: 0, maxAge: 1.15, size: 26 });
        if (soundRef.current) playBossRageRoarSfx(true);
      } else if (kind === 'instant_tx') {
        // Dragon Ball Z Instant Transmission teleport behind opponent + ambush kick!
        afterimages.push({ x: f.x, y: f.y, color: '#38BDF8', age: 0, maxAge: 0.42 });
        const destX = Math.max(70, Math.min(ARENA_W - 70, opp.x - opp.facing * 82));
        f.x = destX;
        f.facing = opp.x >= f.x ? 1 : -1;
        f.vy = -210;
        f.pose = 'kick';
        f.poseTimer = 0.36;
        f.poseDuration = 0.36;
        f.attackCooldown = 0.68;
        afterimages.push({ x: f.x, y: f.y, color: '#FDE047', age: 0, maxAge: 0.42 });
        shockwaves.push({ x: f.x, y: f.y - 76, color: '#7DD3FC', age: 0, maxAge: 0.36, maxRadius: 90 });
        callouts.push({ text: 'TELEPORT!', x: f.x, y: f.y - 165, color: '#7DD3FC', age: 0, maxAge: 0.72, size: 20 });
        if (soundRef.current) playWeaponSfx('arrow', true);
      } else if (kind === 'drive_impact') {
        // Street Fighter 6 Armored Guard-Breaking Drive Impact!
        f.pose = 'special';
        f.poseTimer = 0.52;
        f.poseDuration = 0.52;
        f.attackCooldown = 0.85;
        f.armorTimer = 0.48;
        f.vx = f.facing * 540;
        shockwaves.push({ x: f.x, y: f.y - 72, color: '#E11D48', age: 0, maxAge: 0.42, maxRadius: 120 });
        callouts.push({ text: 'DRIVE IMPACT!', x: f.x, y: f.y - 170, color: '#FB7185', age: 0, maxAge: 0.82, size: 24 });
        if (soundRef.current) playExplosionSfx(true);
      } else if (kind === 'rush') {
        f.pose = 'special';
        f.poseTimer = 0.48;
        f.poseDuration = 0.48;
        f.attackCooldown = 0.62;
        f.meter = Math.min(100, f.meter + 10);
        spawnDustBurst(f.x, FLOOR_Y + 2, 4, '#CBD5E1');
        if (fMeta.specialRush === 'hellfire_teleport') {
          afterimages.push({ x: f.x, y: f.y, color: fMeta.glowColor, age: 0, maxAge: 0.38 });
          f.x = Math.max(70, Math.min(ARENA_W - 70, opp.x - opp.facing * 88));
          f.vy = -240;
        } else {
          f.vx = f.facing * 470;
          if (
            fMeta.specialRush === 'shoryuken' ||
            fMeta.specialRush === 'flash_kick' ||
            fMeta.specialRush === 'electric_fly' ||
            fMeta.specialRush === 'bicycle_kick'
          ) {
            f.vy = fMeta.specialRush === 'bicycle_kick' ? -260 : -460;
          }
        }
        if (soundRef.current) playWeaponSfx('arrow', true);
      } else if (kind === 'super') {
        f.meter = 0;
        f.pose = 'super';
        f.poseTimer = 0.68;
        f.poseDuration = 0.68;
        f.attackCooldown = 0.8;
        f.saiyanTimer = Math.max(f.saiyanTimer, 6.0);
        hitStop = 0.14;
        shakeTimer = 0.4;
        spawnDustBurst(f.x, FLOOR_Y + 2, 8, fMeta.glowColor);
        shockwaves.push({ x: f.x, y: FLOOR_Y, color: '#FDE047', age: 0, maxAge: 0.55, maxRadius: 185, flatY: true });
        superBanner = {
          name: isAr ? fMeta.superNameAr : fMeta.superName,
          fighter: fMeta,
          timer: 1.25,
        };
        f.vx = f.facing * 420;
        for (const dy of [-86, -54]) {
          projectiles.push({
            x: f.x + f.facing * 46,
            y: f.y + dy,
            vx: f.facing * 680,
            vy: 0,
            style: fMeta.projectile,
            weaponSkin: fMeta.topicWeaponSkin,
            color: fMeta.glowColor,
            secondaryColor: fMeta.accentColor,
            owner: slot,
            age: 0,
            isSuper: true,
            originX: f.x,
          });
        }
        if (soundRef.current) playBossRageRoarSfx(true);
      }
    };

    const applyDamage = (
      attackerSlot: 1 | 2,
      rawDmg: number,
      knockbackX: number,
      heavy: boolean,
      effect?: 'freeze' | 'burn' | 'pull',
      guardBreak = false
    ) => {
      const att = attackerSlot === 1 ? p1 : p2;
      const def = attackerSlot === 1 ? p2 : p1;
      const attMeta = attackerSlot === 1 ? p1Fighter : p2Fighter;
      const defMeta = attackerSlot === 1 ? p2Fighter : p1Fighter;
      if (def.pose === 'ko') return;

      const isBlocking = def.pose === 'block' || def.pose === 'crouch';
      // Street Fighter Just Parry! (block right as attack connects → 0 dmg + +18 Ki!)
      if (isBlocking && def.justBlockTimer > 0 && !guardBreak) {
        def.meter = Math.min(100, def.meter + 18);
        def.vx = att.facing * 80;
        att.attackCooldown = Math.max(att.attackCooldown, 0.35);
        shockwaves.push({ x: def.x, y: def.y - 74, color: '#38BDF8', age: 0, maxAge: 0.35, maxRadius: 96 });
        callouts.push({ text: 'PARRY!', x: def.x, y: def.y - 165, color: '#7DD3FC', age: 0, maxAge: 0.72, size: 24 });
        if (soundRef.current) playLevelSfx('collect', true);
        return;
      }

      const blocked = isBlocking && !guardBreak;
      const isCounter =
        !blocked &&
        (def.pose === 'punch' || def.pose === 'kick' || def.pose === 'projectile' || def.kiCharging);
      const diffSpec = getDifficultySpec(difficultyRef.current);
      const cpuDmgMult = attackerSlot === 2 && mode !== 'pvp' ? diffSpec.cpuDmgMult : 1;
      const saiyanMult = att.saiyanTimer > 0 ? 1.25 : 1;
      const counterMult = isCounter ? 1.35 : 1;
      const defenseFactor = 1 - defMeta.stats.defense * 0.025;
      const attackFactor = 0.82 + attMeta.stats.power * 0.036;
      const finalDmg = Math.max(
        2,
        Math.round(
          rawDmg *
            attackFactor *
            defenseFactor *
            cpuDmgMult *
            saiyanMult *
            counterMult *
            (blocked ? 0.25 : 1)
        )
      );

      // Drive Impact Armor absorbs stun while still taking chip damage
      const armored = def.armorTimer > 0 && !guardBreak && def.hp - finalDmg > 0;

      def.hp = Math.max(0, def.hp - finalDmg);
      def.flashHitTimer = 0.14;
      def.kiCharging = false;
      def.meter = Math.min(100, def.meter + (blocked ? 10 : 12));
      att.meter = Math.min(100, att.meter + (blocked ? 6 : 14));

      if (!blocked && !armored) {
        const isHeavyKnockdown =
          def.hp > 0 &&
          heavy &&
          (guardBreak || att.pose === 'special' || att.pose === 'super' || knockbackX >= 270);

        if (guardBreak) {
          callouts.push({ text: 'GUARD BREAK!', x: def.x, y: def.y - 175, color: '#FB7185', age: 0, maxAge: 0.9, size: 24 });
          shockwaves.push({ x: def.x, y: def.y - 72, color: '#E11D48', age: 0, maxAge: 0.45, maxRadius: 140 });
        } else if (isCounter) {
          callouts.push({ text: 'COUNTER!', x: def.x, y: def.y - 165, color: '#FACC15', age: 0, maxAge: 0.75, size: 23 });
        }

        if (def.hp <= 0) {
          def.pose = 'ko';
          def.poseTimer = 2.0;
          def.poseDuration = 2.0;
          def.vy = -420;
          def.vx = att.facing * Math.max(260, knockbackX);
          def.knockdownBounceCount = 0;
          shockwaves.push({ x: def.x, y: def.y - 72, color: '#FEF08A', age: 0, maxAge: 0.65, maxRadius: 240 });
          callouts.push({ text: 'K.O.!', x: ARENA_W * 0.5, y: ARENA_H * 0.42, color: '#FDE047', age: 0, maxAge: 1.4, size: 54 });
        } else if (isHeavyKnockdown) {
          def.pose = 'knockdown';
          def.poseTimer = 0.86;
          def.poseDuration = 0.86;
          def.vy = -330;
          def.vx = att.facing * knockbackX;
          def.knockdownBounceCount = 0;
        } else {
          def.pose = 'hit';
          def.poseTimer = 0.24;
          def.poseDuration = 0.24;
          def.vx = att.facing * knockbackX;
        }
        att.comboCount += 1;
        att.comboResetTimer = 1.5;
        if (attackerSlot === 1) p1BestCombo = Math.max(p1BestCombo, att.comboCount);
        else p2BestCombo = Math.max(p2BestCombo, att.comboCount);

        if (effect === 'freeze') def.frozenTimer = 1.3;
        if (effect === 'burn') def.burnTimer = 1.2;
        if (effect === 'pull') {
          def.x = Math.max(70, Math.min(ARENA_W - 70, att.x + att.facing * 84));
        }
      } else {
        def.vx = att.facing * (knockbackX * 0.42);
      }

      if ((heavy || isCounter || guardBreak) && !blocked) {
        hitStop = guardBreak ? 0.11 : isCounter ? 0.085 : 0.065;
        shakeTimer = guardBreak ? 0.28 : 0.18;
        impactFlash = guardBreak ? 0.38 : isCounter ? 0.28 : 0.16;
        flashColor = guardBreak ? '#FB7185' : isCounter ? '#FEF08A' : attMeta.glowColor;
        speedLineTimer = Math.max(speedLineTimer, guardBreak ? 0.55 : isCounter ? 0.42 : 0.22);
        cameraZoom = Math.max(cameraZoom, def.hp <= 0 ? 1.12 : guardBreak ? 1.07 : 1.045);
      }

      sparks.push({
        x: def.x - def.facing * 8,
        y: def.y - 72,
        color: blocked ? '#38BDF8' : isCounter ? '#FDE047' : attMeta.glowColor,
        age: 0,
        maxAge: heavy ? 0.34 : 0.22,
        heavy: heavy && !blocked,
      });

      if (soundRef.current) {
        if (def.hp <= 0) playExplosionSfx(true);
        else playLevelSfx(blocked ? 'collect' : 'hurt', true);
      }
    };

    const stepLoop = (ts: number) => {
      const baseDt = Math.min(0.04, (ts - lastTs) / 1000);
      const speedMult = Math.max(0.25, Math.min(2, gameSpeedRef.current || 1));
      const rawDt = baseDt * speedMult;
      lastTs = ts;

      if (!pausedRef.current) {
        animClock += rawDt;

        if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - rawDt);
        if (superBanner) {
          superBanner.timer -= rawDt;
          if (superBanner.timer <= 0) superBanner = null;
        }

        if (hitStop > 0) {
          hitStop -= rawDt;
        } else {
          const dt = rawDt;

          if (introLock > 0) {
            introLock -= dt;
            if (introLock <= 0) bannerText = '';
          } else if (roundEndDelay > 0) {
            roundEndDelay -= dt;
            if (roundEndDelay <= 0 && !matchWinner) {
              if (roundsP1 >= 2 || roundsP2 >= 2) {
                matchWinner = roundsP1 >= 2 ? 1 : 2;
                bannerText =
                  matchWinner === 1
                    ? isAr
                      ? `الفائز: ${p1Fighter.nameAr}!`
                      : `${p1Fighter.name} WINS!`
                    : isAr
                      ? `الفائز: ${p2Fighter.nameAr}!`
                      : `${p2Fighter.name} WINS!`;
                if (!matchReportedRef.current) {
                  matchReportedRef.current = true;
                  onMatchFinished({
                    winner: matchWinner,
                    roundsP1,
                    roundsP2,
                    p1MaxCombo: p1BestCombo,
                    p2MaxCombo: p2BestCombo,
                    stageLevel: stage.levelNumber,
                    score: roundsP1 * 500 + p1BestCombo * 60 + Math.round(p1.hp * 2),
                    timeSec: Math.round(matchElapsedSec),
                  });
                }
              } else {
                roundNum += 1;
                p1 = createRoundFighter(1, p1.meter);
                p2 = createRoundFighter(2, p2.meter);
                projectiles = [];
                roundTimer = 60;
                introLock = 1.25;
                bannerText = isAr ? `الجولة ${roundNum} — قاتل!` : `ROUND ${roundNum} — FIGHT!`;
              }
            }
          } else if (!matchWinner) {
            matchElapsedSec += dt;
            roundTimer = Math.max(0, roundTimer - dt);

            const keys = keysRef.current;

            // Player 1 Input
            const p1FrozenMult = p1.frozenTimer > 0 ? 0.52 : 1;
            const p1MoveSpeed = (220 + p1Fighter.stats.speed * 18) * p1FrozenMult;
            const allowArrowsForP1 = mode !== 'pvp';
            const p1Left = keys['KeyA'] || (allowArrowsForP1 && keys['ArrowLeft']);
            const p1Right = keys['KeyD'] || (allowArrowsForP1 && keys['ArrowRight']);
            const p1Jump = keys['KeyW'] || (allowArrowsForP1 && (keys['ArrowUp'] || keys['Space']));
            const p1Crouch =
              keys['KeyS'] ||
              (allowArrowsForP1 && keys['ArrowDown']) ||
              virtualInputRef.current.p1Block;

            const p1Charge = keys['KeyQ'] || virtualInputRef.current.p1Charge;

            // Update fighter combat timers
            for (const ff of [p1, p2]) {
              if (ff.saiyanTimer > 0) ff.saiyanTimer = Math.max(0, ff.saiyanTimer - dt);
              if (ff.justBlockTimer > 0) ff.justBlockTimer = Math.max(0, ff.justBlockTimer - dt);
              if (ff.armorTimer > 0) ff.armorTimer = Math.max(0, ff.armorTimer - dt);
            }

            if (p1.pose !== 'hit' && p1.pose !== 'knockdown' && p1.pose !== 'ko') {
              if (p1Crouch && !p1.wasBlocking) {
                p1.justBlockTimer = 0.22; // Crisp Street Fighter Just Parry window!
              }
              p1.wasBlocking = Boolean(p1Crouch);

              if (virtualInputRef.current.p1Action) {
                triggerAttack(1, virtualInputRef.current.p1Action);
                virtualInputRef.current.p1Action = null;
              } else if (keys['KeyT']) triggerAttack(1, 'super');
              else if (keys['KeyE']) triggerAttack(1, 'kamehameha');
              else if (keys['KeyZ']) triggerAttack(1, 'spirit_bomb');
              else if (keys['KeyC']) triggerAttack(1, 'instant_tx');
              else if (keys['KeyX']) triggerAttack(1, 'ki_volley');
              else if (keys['KeyV']) triggerAttack(1, 'drive_impact');
              else if (keys['KeyR']) triggerAttack(1, 'rush');
              else if (keys['KeyH']) triggerAttack(1, 'proj');
              else if (keys['KeyG']) triggerAttack(1, 'kick');
              else if (keys['KeyF']) triggerAttack(1, 'punch');

              if (p1.poseTimer <= 0) {
                if (p1Charge && p1.y >= FLOOR_Y) {
                  // Hold Q → Super Saiyan Ki Charge!
                  p1.kiCharging = true;
                  p1.vx = 0;
                  p1.pose = 'idle';
                  p1.meter = Math.min(100, p1.meter + 36 * dt);
                  p1.saiyanTimer = 3.5;
                } else {
                  p1.kiCharging = false;
                  if (p1Crouch && p1.y >= FLOOR_Y) {
                    p1.pose = 'block';
                    p1.vx = 0;
                  } else {
                    const dir = (p1Right ? 1 : 0) - (p1Left ? 1 : 0);
                    p1.vx = dir * p1MoveSpeed;
                    if (p1Jump && p1.y >= FLOOR_Y) {
                      p1.vy = -660;
                      p1.pose = 'jump';
                      spawnDustBurst(p1.x, FLOOR_Y + 2, 4, '#CBD5E1');
                    } else if (p1.y < FLOOR_Y) {
                      p1.pose = 'jump';
                    } else {
                      p1.pose = dir !== 0 ? 'walk' : 'idle';
                    }
                  }
                }
              }
            }

            // Player 2 Input (2P Local Keyboard OR Smart CPU AI)
            const p2FrozenMult = p2.frozenTimer > 0 ? 0.52 : 1;
            const p2MoveSpeed = (210 + p2Fighter.stats.speed * 17) * p2FrozenMult;

            if (mode === 'pvp') {
              const p2Left = keys['ArrowLeft'];
              const p2Right = keys['ArrowRight'];
              const p2Jump = keys['ArrowUp'];
              const p2Crouch = keys['ArrowDown'] || virtualInputRef.current.p2Block;

              if (p2.pose !== 'hit' && p2.pose !== 'knockdown' && p2.pose !== 'ko') {
                if (virtualInputRef.current.p2Action) {
                  triggerAttack(2, virtualInputRef.current.p2Action);
                  virtualInputRef.current.p2Action = null;
                } else if (keys['KeyU']) triggerAttack(2, 'super');
                else if (keys['KeyO']) triggerAttack(2, 'rush');
                else if (keys['KeyL']) triggerAttack(2, 'proj');
                else if (keys['KeyK']) triggerAttack(2, 'kick');
                else if (keys['KeyJ']) triggerAttack(2, 'punch');

                if (p2.poseTimer <= 0) {
                  if (p2Crouch && p2.y >= FLOOR_Y) {
                    p2.pose = 'block';
                    p2.vx = 0;
                  } else {
                    const dir = (p2Right ? 1 : 0) - (p2Left ? 1 : 0);
                    p2.vx = dir * p2MoveSpeed;
                    if (p2Jump && p2.y >= FLOOR_Y) {
                      p2.vy = -660;
                      p2.pose = 'jump';
                      spawnDustBurst(p2.x, FLOOR_Y + 2, 4, '#CBD5E1');
                    } else if (p2.y < FLOOR_Y) {
                      p2.pose = 'jump';
                    } else {
                      p2.pose = dir !== 0 ? 'walk' : 'idle';
                    }
                  }
                }
              }
            } else {
              // Adaptive CPU AI scaled by selected difficulty + stage level
              const diffSpec = getDifficultySpec(difficultyRef.current);
              p2.aiThinkTimer -= dt;
              const dist = Math.abs(p1.x - p2.x);
              const dirToP1 = p1.x < p2.x ? -1 : 1;
              if (p2.pose !== 'hit' && p2.pose !== 'knockdown' && p2.pose !== 'ko') {
                if (p2.aiThinkTimer <= 0) {
                  const stageOffset = Math.min(0.14, stage.levelNumber * 0.012);
                  const minT = Math.max(0.07, diffSpec.thinkMin - stageOffset * 0.6);
                  const maxT = Math.max(minT + 0.05, diffSpec.thinkMax - stageOffset);
                  p2.aiThinkTimer = minT + Math.random() * (maxT - minT);
                  p2.kiCharging = false;
                  const r = Math.random();

                  if (p2.meter >= 100 && r < Math.min(0.85, diffSpec.specialChance + 0.18)) {
                    triggerAttack(2, 'super');
                  } else if (
                    p2.meter >= 60 &&
                    difficultyRef.current === 'extreme' &&
                    dist > 220 &&
                    r < 0.24
                  ) {
                    triggerAttack(2, 'spirit_bomb');
                  } else if (
                    p2.meter >= 40 &&
                    dist > 150 &&
                    r < diffSpec.specialChance * 0.72
                  ) {
                    triggerAttack(2, 'kamehameha');
                  } else if (dist > 240 && p2.meter < 65 && r < diffSpec.chargeChance) {
                    p2.kiCharging = true;
                    p2.vx = 0;
                    p2.meter = Math.min(100, p2.meter + 16);
                    p2.saiyanTimer = Math.max(p2.saiyanTimer, 2.5);
                  } else if (dist < 118) {
                    if (p1.attackCooldown > 0 && r < diffSpec.blockChance) {
                      p2.pose = 'block';
                      p2.poseTimer = 0.3;
                      p2.poseDuration = 0.3;
                      p2.justBlockTimer = difficultyRef.current === 'extreme' ? 0.18 : 0.1;
                    } else if (r < diffSpec.attackChance * 0.48) {
                      triggerAttack(2, 'punch');
                    } else if (r < diffSpec.attackChance * 0.84) {
                      triggerAttack(2, 'kick');
                    } else if (r < diffSpec.attackChance && p1.pose === 'block') {
                      triggerAttack(2, 'drive_impact');
                    } else if (r < diffSpec.attackChance) {
                      triggerAttack(2, 'rush');
                    }
                  } else if (dist < 320) {
                    if (r < diffSpec.teleportChance * 0.75) {
                      triggerAttack(2, 'instant_tx');
                    } else if (r < diffSpec.specialChance + 0.22) {
                      triggerAttack(2, Math.random() < 0.5 ? 'ki_volley' : 'proj');
                    } else if (r < diffSpec.attackChance) {
                      triggerAttack(2, 'rush');
                    } else {
                      p2.vx = dirToP1 * p2MoveSpeed;
                    }
                  } else {
                    if (r < diffSpec.teleportChance * 0.5) {
                      triggerAttack(2, 'instant_tx');
                    } else if (r < diffSpec.specialChance + 0.24) {
                      triggerAttack(2, 'proj');
                    } else {
                      p2.vx = dirToP1 * p2MoveSpeed;
                    }
                  }
                }
                if (p2.poseTimer <= 0 && !p2.kiCharging) {
                  if (dist > 105) {
                    const pace =
                      difficultyRef.current === 'easy'
                        ? 0.68
                        : difficultyRef.current === 'normal'
                          ? 0.85
                          : difficultyRef.current === 'hard'
                            ? 0.96
                            : 1.06;
                    p2.vx = dirToP1 * p2MoveSpeed * pace;
                    p2.pose = p2.y < FLOOR_Y ? 'jump' : 'walk';
                  } else {
                    p2.vx *= 0.82;
                    if (p2.y >= FLOOR_Y) p2.pose = 'idle';
                  }
                }
              }
            }

            // Update Physics, Ground Bounce & Timers for both fighters
            for (const slot of [1, 2] as const) {
              const f = slot === 1 ? p1 : p2;
              const opp = slot === 1 ? p2 : p1;
              if (f.poseTimer > 0) {
                f.poseTimer -= dt;
                if (f.poseTimer <= 0 && f.pose !== 'ko') f.pose = 'idle';
              }
              if (f.attackCooldown > 0) f.attackCooldown = Math.max(0, f.attackCooldown - dt);
              if (f.flashHitTimer > 0) f.flashHitTimer = Math.max(0, f.flashHitTimer - dt);
              if (f.frozenTimer > 0) f.frozenTimer = Math.max(0, f.frozenTimer - dt);
              if (f.burnTimer > 0) f.burnTimer = Math.max(0, f.burnTimer - dt);
              if (f.landTimer > 0) f.landTimer = Math.max(0, f.landTimer - dt);
              if (f.comboResetTimer > 0) {
                f.comboResetTimer -= dt;
                if (f.comboResetTimer <= 0) f.comboCount = 0;
              }

              const prevVy = f.vy;
              f.x += f.vx * dt;
              f.vy += 1720 * dt;
              f.y += f.vy * dt;

              if (f.y >= FLOOR_Y) {
                f.y = FLOOR_Y;
                if ((f.pose === 'knockdown' || f.pose === 'ko') && prevVy > 150 && f.knockdownBounceCount < 1) {
                  f.vy = -195;
                  f.knockdownBounceCount += 1;
                  shakeTimer = Math.max(shakeTimer, 0.12);
                  spawnDustBurst(f.x, FLOOR_Y + 4, 6, stage.floorTop);
                } else {
                  if (f.wasAirborne && prevVy > 180) {
                    f.landTimer = 0.18;
                    spawnDustBurst(f.x, FLOOR_Y + 4, 4, '#CBD5E1');
                  }
                  f.vy = 0;
                }
              }
              f.wasAirborne = f.y < FLOOR_Y - 2;

              if (f.pose === 'walk' && f.y >= FLOOR_Y) {
                f.stepDustTick += dt;
                if (f.stepDustTick >= 0.18) {
                  f.stepDustTick = 0;
                  spawnDustBurst(f.x - f.facing * 8, FLOOR_Y + 4, 2, '#94A3B8');
                }
              }

              if (f.pose === 'hit' || f.pose === 'knockdown' || f.pose === 'ko' || f.pose === 'special' || f.pose === 'super') {
                f.vx *= 0.91;
              }
              f.x = Math.max(54, Math.min(ARENA_W - 54, f.x));

              // Face opponent when idle/walking
              if (f.pose === 'idle' || f.pose === 'walk' || f.pose === 'block') {
                f.facing = opp.x >= f.x ? 1 : -1;
              }
            }

            // Push apart overlapping fighters
            const sep = Math.abs(p1.x - p2.x);
            if (sep < 52 && Math.abs(p1.y - p2.y) < 90) {
              const push = (52 - sep) * 0.5;
              if (p1.x <= p2.x) {
                p1.x = Math.max(54, p1.x - push);
                p2.x = Math.min(ARENA_W - 54, p2.x + push);
              } else {
                p1.x = Math.min(ARENA_W - 54, p1.x + push);
                p2.x = Math.max(54, p2.x - push);
              }
            }

            // Melee Hit Detection
            for (const slot of [1, 2] as const) {
              const att = slot === 1 ? p1 : p2;
              const def = slot === 1 ? p2 : p1;
              if (
                !att.hitApplied &&
                (att.pose === 'punch' || att.pose === 'kick' || att.pose === 'special' || att.pose === 'super')
              ) {
                const reach = att.pose === 'kick' ? 102 : att.pose === 'special' ? 108 : 88;
                const dx = (def.x - att.x) * att.facing;
                const dy = Math.abs(def.y - att.y);
                if (dx > -12 && dx <= reach && dy < 88) {
                  att.hitApplied = true;
                  const baseDmg =
                    att.pose === 'super'
                      ? 28
                      : att.pose === 'special'
                        ? 22
                        : att.pose === 'kick'
                          ? 16
                          : 11;
                  applyDamage(
                    slot,
                    baseDmg,
                    att.pose === 'kick' || att.pose === 'special' ? 280 : 170,
                    att.pose !== 'punch',
                    undefined,
                    att.armorTimer > 0 // Drive Impact breaks opponent's guard!
                  );
                }
              }
            }

            // Kamehameha Beam Multi-Hit Update
            kamehamehaBeams = kamehamehaBeams
              .map((b) => ({ ...b, age: b.age + dt }))
              .filter((b) => {
                const target = b.owner === 1 ? p2 : p1;
                const inSpan =
                  b.dir === 1
                    ? target.x >= b.x - 10 && target.x <= b.x + b.maxLength * Math.min(1, (b.age / b.maxAge) * 7)
                    : target.x <= b.x + 10 && target.x >= b.x - b.maxLength * Math.min(1, (b.age / b.maxAge) * 7);
                if (inSpan && Math.abs(target.y - 78 - b.y) < 88 && b.hitTicks < Math.floor(b.age * 7)) {
                  b.hitTicks += 1;
                  applyDamage(b.owner, 9, 140, b.hitTicks >= 3, 'burn');
                  shakeTimer = Math.max(shakeTimer, 0.16);
                }
                return b.age < b.maxAge;
              });

            // Spirit Bomb (Genki Dama) Flight & Explosion
            spiritBombs = spiritBombs
              .map((sb) => ({
                ...sb,
                x: sb.x + sb.vx * dt,
                y: sb.y + sb.vy * dt,
                radius: Math.min(sb.targetRadius, sb.radius + 18 * dt),
                age: sb.age + dt,
              }))
              .filter((sb) => {
                if (sb.exploded) return false;
                const target = sb.owner === 1 ? p2 : p1;
                const hit =
                  Math.hypot(target.x - sb.x, target.y - 70 - sb.y) < sb.radius + 34 ||
                  sb.y + sb.radius >= FLOOR_Y + 6;
                if (hit) {
                  sb.exploded = true;
                  applyDamage(sb.owner, 38, 390, true, 'burn', true);
                  shockwaves.push({ x: sb.x, y: Math.min(FLOOR_Y, sb.y), color: '#38BDF8', age: 0, maxAge: 0.65, maxRadius: 230 });
                  shakeTimer = 0.45;
                  if (soundRef.current) playExplosionSfx(true);
                  return false;
                }
                return sb.age < sb.maxAge;
              });

            // Dragon Ball Ki Blast Volley Update
            kiOrbs = kiOrbs
              .map((orb) => ({
                ...orb,
                x: orb.x + orb.vx * dt,
                y: orb.y + orb.vy * dt,
                age: orb.age + dt,
              }))
              .filter((orb) => {
                if (orb.x < -40 || orb.x > ARENA_W + 40) return false;
                const target = orb.owner === 1 ? p2 : p1;
                if (Math.abs(orb.x - target.x) < 34 && orb.y > target.y - 126 && orb.y < target.y - 4) {
                  applyDamage(orb.owner, 8, 120, false);
                  return false;
                }
                return true;
              });

            // Projectile Update & Collision
            const nextProj: ProjectileRenderObj[] = [];
            for (const pr of projectiles) {
              pr.x += pr.vx * dt;
              pr.y += pr.vy * dt;
              pr.age += dt;
              if (pr.x < -60 || pr.x > ARENA_W + 60) continue;

              // Projectile clash with opposing projectile
              const clashIdx = nextProj.findIndex(
                (other) => other.owner !== pr.owner && Math.abs(other.x - pr.x) < 28 && Math.abs(other.y - pr.y) < 28
              );
              if (clashIdx >= 0 && !pr.isSuper) {
                sparks.push({ x: pr.x, y: pr.y, color: '#FEF08A', age: 0, maxAge: 0.25, heavy: true });
                nextProj.splice(clashIdx, 1);
                continue;
              }

              const target = pr.owner === 1 ? p2 : p1;
              if (Math.abs(pr.x - target.x) < 34 && pr.y > target.y - 122 && pr.y < target.y - 10) {
                const eff =
                  pr.style === 'ice_ball'
                    ? 'freeze'
                    : pr.style === 'kunai_spear'
                      ? 'pull'
                      : pr.style === 'flame_hadouken' || pr.style === 'yoga_fire'
                        ? 'burn'
                        : undefined;
                applyDamage(pr.owner, pr.isSuper ? 22 : 17, pr.isSuper ? 320 : 210, true, eff);
                continue;
              }
              nextProj.push(pr);
            }
            projectiles = nextProj;

            // Check Round End (KO or Time Over)
            if (p1.hp <= 0 || p2.hp <= 0 || roundTimer <= 0) {
              if (p1.hp <= 0) {
                roundsP2 += 1;
                p1.pose = 'ko';
                p2.pose = 'victory';
                bannerText = isAr ? 'ضربة قاضية! K.O.' : 'K.O.!';
              } else if (p2.hp <= 0) {
                roundsP1 += 1;
                p2.pose = 'ko';
                p1.pose = 'victory';
                bannerText = isAr ? 'ضربة قاضية! K.O.' : 'K.O.!';
              } else {
                // Time over
                if (p1.hp / p1.maxHp >= p2.hp / p2.maxHp) {
                  roundsP1 += 1;
                  p1.pose = 'victory';
                } else {
                  roundsP2 += 1;
                  p2.pose = 'victory';
                }
                bannerText = isAr ? 'انتهى الوقت!' : 'TIME OVER!';
              }
              roundEndDelay = 1.9;
            }
          }
        }

        sparks = sparks
          .map((s) => ({ ...s, age: s.age + rawDt }))
          .filter((s) => s.age < s.maxAge);

        shockwaves = shockwaves
          .map((sw) => ({ ...sw, age: sw.age + rawDt }))
          .filter((sw) => sw.age < sw.maxAge);

        afterimages = afterimages
          .map((ai) => ({ ...ai, age: ai.age + rawDt }))
          .filter((ai) => ai.age < ai.maxAge);

        callouts = callouts
          .map((c) => ({ ...c, age: c.age + rawDt }))
          .filter((c) => c.age < c.maxAge);

        dustPuffs = dustPuffs
          .map((d) => ({
            ...d,
            x: d.x + d.vx * rawDt,
            y: d.y + d.vy * rawDt,
            age: d.age + rawDt,
          }))
          .filter((d) => d.age < d.maxAge);

        hudSyncTick += 1;
        if (hudSyncTick % 3 === 0 || matchWinner || bannerText) {
          setHud({
            p1Hp: p1.hp,
            p1MaxHp: p1.maxHp,
            p1Meter: Math.round(p1.meter),
            p2Hp: p2.hp,
            p2MaxHp: p2.maxHp,
            p2Meter: Math.round(p2.meter),
            p1Combo: p1.comboCount,
            p2Combo: p2.comboCount,
            roundsP1,
            roundsP2,
            roundNum,
            timerSec: Math.ceil(roundTimer),
            bannerText,
            matchWinner,
            superAnnouncement: superBanner
              ? { name: superBanner.name, fighter: superBanner.fighter }
              : null,
          });
        }
      }

      // Decay cinematic FX timers smoothly
      if (impactFlash > 0) impactFlash = Math.max(0, impactFlash - rawDt * 1.45);
      if (speedLineTimer > 0) speedLineTimer = Math.max(0, speedLineTimer - rawDt);
      const beamActive = kamehamehaBeams.length > 0 || spiritBombs.length > 0;
      const targetZoom = superBanner ? 1.065 : beamActive ? 1.032 : 1;
      cameraZoom += (targetZoom - cameraZoom) * Math.min(1, rawDt * 10);

      // Render Arena Frame with Dynamic Camera Zoom Punch & Screen Shake
      ctx.save();
      if (cameraZoom > 1.001) {
        ctx.translate(ARENA_W * 0.5, ARENA_H * 0.56);
        ctx.scale(cameraZoom, cameraZoom);
        ctx.translate(-ARENA_W * 0.5, -ARENA_H * 0.56);
      }
      if (shakeTimer > 0) {
        const mag = Math.min(14, shakeTimer * 44);
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag * 0.8);
      }

      const styleSpec = getArtStyleSpec(artStyleRef.current);

      ctx.save();
      ctx.filter = styleSpec.stageFilter;
      drawFightingStage(ctx, stage, ARENA_W, ARENA_H, animClock);
      ctx.restore();

      // Dynamic grounded contact shadows & colored aura bounce light on stone floor
      drawStageGroundShadowAndGlow(
        ctx,
        p1.x,
        p1.y,
        FLOOR_Y,
        p1.saiyanTimer > 0 ? '#FACC15' : p1Fighter.glowColor,
        p1.kiCharging ? 1.1 : p1.saiyanTimer > 0 ? 0.72 : p1.meter >= 100 ? 0.45 : 0.15,
        p1.y < FLOOR_Y - 4
      );
      drawStageGroundShadowAndGlow(
        ctx,
        p2.x,
        p2.y,
        FLOOR_Y,
        p2.saiyanTimer > 0 ? '#FACC15' : p2Fighter.glowColor,
        p2.kiCharging ? 1.1 : p2.saiyanTimer > 0 ? 0.72 : p2.meter >= 100 ? 0.45 : 0.15,
        p2.y < FLOOR_Y - 4
      );
      for (const b of kamehamehaBeams) {
        drawStageGroundShadowAndGlow(ctx, b.x + b.dir * b.maxLength * 0.35, FLOOR_Y, FLOOR_Y, '#38BDF8', 1.25, false);
      }
      for (const sb of spiritBombs) {
        drawStageGroundShadowAndGlow(ctx, sb.x, sb.y, FLOOR_Y, '#38BDF8', 1.3, true);
      }

      // Draw Super Combo Dramatic Dark Backdrop
      if (superBanner) {
        ctx.fillStyle = 'rgba(9, 13, 22, 0.54)';
        ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      }

      for (const d of dustPuffs) {
        drawDustPuff(ctx, d);
      }

      ctx.save();
      if (styleSpec.id === 'street_fighter') {
        ctx.filter = styleSpec.fighterFilter;
      }

      for (const ai of afterimages) {
        drawTeleportAfterimage(ctx, ai);
      }

      // Draw Super Saiyan golden/blue Ki charging aura BEHIND fighters!
      if (p1.kiCharging || p1.saiyanTimer > 0) {
        drawSuperSaiyanAura(
          ctx,
          p1.x,
          p1.y,
          FLOOR_Y,
          animClock,
          p1.kiCharging ? 1.0 : 0.55,
          p1.meter >= 100 ? 'blue' : 'gold'
        );
      }
      if (p2.kiCharging || p2.saiyanTimer > 0) {
        drawSuperSaiyanAura(
          ctx,
          p2.x,
          p2.y,
          FLOOR_Y,
          animClock,
          p2.kiCharging ? 1.0 : 0.55,
          p2.meter >= 100 ? 'blue' : 'gold'
        );
      }

      // Rising Super-ready energy sparks when Super meter hits 100%
      if (p1.meter >= 100 && p1.pose !== 'ko') {
        drawSuperReadySparks(ctx, p1.x, p1.y, animClock, p1Fighter.glowColor);
      }
      if (p2.meter >= 100 && p2.pose !== 'ko') {
        drawSuperReadySparks(ctx, p2.x, p2.y, animClock, p2Fighter.glowColor);
      }

      drawFighterSprite(ctx, p1Fighter, {
        x: p1.x,
        y: p1.y,
        facing: p1.facing,
        vx: p1.vx,
        vy: p1.vy,
        pose: p1.pose,
        poseTimer: p1.poseTimer,
        poseDuration: p1.poseDuration,
        animTime: animClock,
        flashHit: p1.flashHitTimer > 0,
        frozenTimer: p1.frozenTimer,
        burnTimer: p1.burnTimer,
        superActive: p1.pose === 'super' || p1.saiyanTimer > 0,
        landTimer: p1.landTimer,
        floorY: FLOOR_Y,
        stage,
        artStyle: styleSpec.id,
      });

      drawFighterSprite(ctx, p2Fighter, {
        x: p2.x,
        y: p2.y,
        facing: p2.facing,
        vx: p2.vx,
        vy: p2.vy,
        pose: p2.pose,
        poseTimer: p2.poseTimer,
        poseDuration: p2.poseDuration,
        animTime: animClock,
        flashHit: p2.flashHitTimer > 0,
        frozenTimer: p2.frozenTimer,
        burnTimer: p2.burnTimer,
        superActive: p2.pose === 'super' || p2.saiyanTimer > 0,
        landTimer: p2.landTimer,
        floorY: FLOOR_Y,
        stage,
        artStyle: styleSpec.id,
      });

      // Sweeping luminous weapon/limb motion arcs during attacks
      const p1AttackProg =
        p1.poseDuration > 0 ? Math.max(0, Math.min(1, 1 - p1.poseTimer / p1.poseDuration)) : 0;
      const p2AttackProg =
        p2.poseDuration > 0 ? Math.max(0, Math.min(1, 1 - p2.poseTimer / p2.poseDuration)) : 0;
      drawAttackSlashArc(ctx, p1.x, p1.y, p1.facing, p1.pose, p1AttackProg, p1Fighter.glowColor);
      drawAttackSlashArc(ctx, p2.x, p2.y, p2.facing, p2.pose, p2AttackProg, p2Fighter.glowColor);

      for (const pr of projectiles) {
        drawFighterProjectile(ctx, pr);
      }
      for (const orb of kiOrbs) {
        drawKiOrb(ctx, orb);
      }
      ctx.restore();

      for (const b of kamehamehaBeams) {
        drawKamehamehaBeam(ctx, b, animClock);
      }
      for (const sb of spiritBombs) {
        drawSpiritBomb(ctx, sb, animClock);
      }
      for (const sw of shockwaves) {
        drawShockwaveRing(ctx, sw);
      }
      for (const sp of sparks) {
        drawHitSpark(ctx, sp);
      }

      // Cinematic anime radial speedlines during Supers, beams, counters, and KO
      if (superBanner || beamActive || speedLineTimer > 0) {
        drawAnimeSpeedLines(
          ctx,
          ARENA_W,
          ARENA_H,
          animClock,
          superBanner ? 1 : beamActive ? 0.78 : Math.min(0.85, speedLineTimer * 1.8),
          beamActive ? '#BAE6FD' : superBanner ? '#FEF08A' : '#FFFFFF'
        );
      }

      // Ambient floor sheen, foreground bokeh particles & cinematic edge vignette
      drawAmbientForegroundFX(ctx, stage, ARENA_W, ARENA_H, FLOOR_Y, animClock);

      // Brief impact screen flash on heavy hits / guard breaks / counters
      if (impactFlash > 0) {
        drawImpactFlash(ctx, ARENA_W, ARENA_H, impactFlash, flashColor);
      }

      for (const c of callouts) {
        drawCombatCallout(ctx, c);
      }
      if (superBanner) {
        drawSuperCutInOnCanvas(ctx, superBanner.fighter, superBanner.name, ARENA_W, ARENA_H, animClock);
      }

      // Per-style screen-space post-processing overlay
      applyArtStylePostFX(ctx, styleSpec.id, ARENA_W, ARENA_H, animClock, FLOOR_Y);

      ctx.restore();

      rafId = requestAnimationFrame(stepLoop);
    };

    rafId = requestAnimationFrame(stepLoop);
    return () => cancelAnimationFrame(rafId);
  }, [
    createRoundFighter,
    isAr,
    mode,
    onMatchFinished,
    p1Fighter,
    p2Fighter,
    runNonce,
    stage,
  ]);

  const p1Tier = getRankForLevel(p1Rank.level);
  const p2Tier = getRankForLevel(p2Rank.level);
  const p1Pct = Math.max(0, Math.min(100, Math.round((hud.p1Hp / hud.p1MaxHp) * 100)));
  const p2Pct = Math.max(0, Math.min(100, Math.round((hud.p2Hp / hud.p2MaxHp) * 100)));

  return (
    <div className="space-y-4">
      {/* Top Arena Header Bar */}
      <div className="rounded-xl bg-[#111521] border border-[#1E2536] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E2536] hover:bg-[#2D3750] text-xs font-semibold text-[#F8FAFC] cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isAr ? 'العودة للمقاتلين' : 'Back to Roster'}</span>
          </button>
          <div className="min-w-0">
            <div className="text-[11px] text-[#94A3B8] truncate">
              {isAr
                ? `المستوى ${stage.levelNumber}/12 · ${stage.locationAr} · ${mode === 'pvp' ? 'لاعب ضد لاعب (2P)' : 'الطور الفردي (Arcade)'}`
                : `Stage ${stage.levelNumber}/12 · ${stage.location} · ${mode === 'pvp' ? '2P Local Versus' : '1P Arcade Ladder'}`}
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#F8FAFC] truncate">
              {isAr ? stage.nameAr : stage.name}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className="p-2 rounded-lg bg-[#1E2536] hover:bg-[#2D3750] text-[#F8FAFC] cursor-pointer"
            title={soundOn ? 'Mute' : 'Unmute'}
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setPaused((v) => !v)}
            className="p-2 rounded-lg bg-[#1E2536] hover:bg-[#2D3750] text-[#F8FAFC] cursor-pointer"
            title={paused ? 'Resume' : 'Pause'}
          >
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setPaused(false);
              setRunNonce((n) => n + 1);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{isAr ? 'إعادة الجولة' : 'Rematch'}</span>
          </button>
        </div>
      </div>

      {/* Live Mid-Fight Speed & Difficulty Bar (Zero Reset) */}
      {(onGameSpeedChange || onDifficultyChange) && (
        <div className="rounded-xl bg-[#111521] border border-[#1E2536] px-3.5 py-2 flex flex-wrap items-center justify-between gap-3">
          {onGameSpeedChange && (
            <div className="flex items-center gap-2 overflow-x-auto">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#94A3B8] shrink-0 whitespace-nowrap">
                <Gauge className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>{isAr ? 'السرعة:' : 'Speed:'}</span>
              </div>
              <div className="flex items-center gap-1 min-w-max">
                {SF_SPEED_OPTIONS.map((opt) => {
                  const active = Math.abs(gameSpeed - opt.value) < 0.01;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onGameSpeedChange(opt.value)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-code font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#0284C7] border-[#38BDF8] text-white'
                          : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8] hover:text-white hover:border-[#334155]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {onDifficultyChange && (
            <div className="flex items-center gap-2 overflow-x-auto">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#94A3B8] shrink-0 whitespace-nowrap">
                <Swords className="w-3.5 h-3.5 text-[#FACC15]" />
                <span>{isAr ? 'الصعوبة:' : 'Difficulty:'}</span>
              </div>
              <div className="flex items-center gap-1 min-w-max">
                {SF_DIFFICULTY_OPTIONS.map((spec) => {
                  const active = difficulty === spec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => onDifficultyChange(spec.id)}
                      style={
                        active
                          ? { backgroundColor: spec.accent, borderColor: spec.accent, color: '#090D16' }
                          : undefined
                      }
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                        active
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
          )}
        </div>
      )}

      {/* Fighting HUD Health & Super Meter Bar */}
      <div className="rounded-xl bg-[#090D16] border border-[#1E2536] p-3.5 space-y-2.5">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-5">
          {/* P1 Side */}
          <div className="flex items-center gap-3 min-w-0">
            <FighterAvatar fighter={p1Fighter} size={50} facing="right" artStyle={artStyle} />
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-bold text-[#F8FAFC] truncate">
                    {isAr ? p1Fighter.nameAr : p1Fighter.name}
                  </span>
                  <span className="text-[10px] font-code tabular-nums text-[#38BDF8]">
                    P1 Lv.{p1Rank.level} ({isAr ? p1Tier.titleAr : p1Tier.title})
                  </span>
                </div>
                <span className="font-code text-[11px] text-[#E2E8F0] tabular-nums">
                  {hud.p1Hp}/{hud.p1MaxHp}
                </span>
              </div>
              <div className="relative h-4 rounded-md bg-[#0F172A] border border-[#475569] overflow-hidden shadow-inner">
                {/* Delayed trailing chip-damage ghost bar */}
                <div
                  className="absolute inset-y-0 left-0 bg-[#FCA5A5] transition-all duration-700 ease-out"
                  style={{ width: `${p1Pct}%` }}
                />
                <div
                  className="relative h-full transition-all duration-100"
                  style={{
                    width: `${p1Pct}%`,
                    background:
                      p1Pct > 35
                        ? 'linear-gradient(180deg, #FEF08A 0%, #FACC15 55%, #CA8A04 100%)'
                        : 'linear-gradient(180deg, #FCA5A5 0%, #EF4444 55%, #991B1B 100%)',
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px]">
                <div className="flex items-center gap-1.5 flex-1">
                  <div className="flex-1 h-2 rounded-full bg-[#1E293B] overflow-hidden border border-[#334155]">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${hud.p1Meter}%`,
                        background:
                          hud.p1Meter >= 100
                            ? 'linear-gradient(90deg, #38BDF8 0%, #FEF08A 100%)'
                            : 'linear-gradient(90deg, #0284C7 0%, #38BDF8 100%)',
                      }}
                    />
                  </div>
                  <span className="font-code tabular-nums text-[#7DD3FC]">
                    {hud.p1Meter >= 100 ? 'SUPER READY (T)' : `${hud.p1Meter}%`}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {[0, 1].map((r) => (
                    <span
                      key={r}
                      className={`w-2.5 h-2.5 rounded-full border ${
                        r < hud.roundsP1
                          ? 'bg-[#FACC15] border-[#FEF08A]'
                          : 'bg-[#1E293B] border-[#475569]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Center Round Timer */}
          <div className="flex flex-col items-center justify-center px-3 py-1.5 rounded-lg bg-[#111521] border border-[#334155]">
            <span className="text-[10px] font-semibold text-[#94A3B8]">
              {isAr ? `جولة ${hud.roundNum}` : `RND ${hud.roundNum}`}
            </span>
            <span className="font-code text-xl sm:text-2xl font-bold text-[#FDE047] tabular-nums leading-none">
              {String(hud.timerSec).padStart(2, '0')}
            </span>
          </div>

          {/* P2 Side */}
          <div className="flex items-center gap-3 min-w-0 flex-row-reverse">
            <FighterAvatar fighter={p2Fighter} size={50} facing="left" artStyle={artStyle} />
            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs flex-row-reverse">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="font-bold text-[#F8FAFC] truncate">
                    {isAr ? p2Fighter.nameAr : p2Fighter.name}
                  </span>
                  <span className="text-[10px] font-code tabular-nums text-[#FB923C]">
                    {mode === 'pvp'
                      ? `P2 Lv.${p2Rank.level} (${isAr ? p2Tier.titleAr : p2Tier.title})`
                      : `CPU Lv.${stage.levelNumber}`}
                  </span>
                </div>
                <span className="font-code text-[11px] text-[#E2E8F0] tabular-nums">
                  {hud.p2Hp}/{hud.p2MaxHp}
                </span>
              </div>
              <div className="relative h-4 rounded-md bg-[#0F172A] border border-[#475569] overflow-hidden shadow-inner flex justify-end">
                {/* Delayed trailing chip-damage ghost bar */}
                <div
                  className="absolute inset-y-0 right-0 bg-[#FED7AA] transition-all duration-700 ease-out"
                  style={{ width: `${p2Pct}%` }}
                />
                <div
                  className="relative h-full transition-all duration-100"
                  style={{
                    width: `${p2Pct}%`,
                    background:
                      p2Pct > 35
                        ? 'linear-gradient(180deg, #FDBA74 0%, #F97316 55%, #C2410C 100%)'
                        : 'linear-gradient(180deg, #FCA5A5 0%, #DC2626 55%, #7F1D1D 100%)',
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] flex-row-reverse">
                <div className="flex items-center gap-1.5 flex-1 flex-row-reverse">
                  <div className="flex-1 h-2 rounded-full bg-[#1E293B] overflow-hidden flex justify-end border border-[#334155]">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${hud.p2Meter}%`,
                        background:
                          hud.p2Meter >= 100
                            ? 'linear-gradient(90deg, #FEF08A 0%, #C084FC 100%)'
                            : 'linear-gradient(90deg, #9333EA 0%, #C084FC 100%)',
                      }}
                    />
                  </div>
                  <span className="font-code tabular-nums text-[#E9D5FF]">
                    {hud.p2Meter >= 100
                      ? mode === 'pvp'
                        ? 'SUPER READY (U)'
                        : 'SUPER MAX'
                      : `${hud.p2Meter}%`}
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  {[0, 1].map((r) => (
                    <span
                      key={r}
                      className={`w-2.5 h-2.5 rounded-full border ${
                        r < hud.roundsP2
                          ? 'bg-[#F97316] border-[#FDBA74]'
                          : 'bg-[#1E293B] border-[#475569]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Arena Canvas Viewport */}
      <div className="relative rounded-xl overflow-hidden border-2 border-[#1E2536] bg-[#090D16] shadow-lg">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          className="w-full h-auto block select-none"
        />

        {/* Live Combo Badges */}
        {hud.p1Combo >= 2 && (
          <div className="absolute top-6 start-6 px-3 py-1.5 rounded-lg bg-[#090D16]/85 border border-[#38BDF8] text-[#38BDF8] font-display text-lg font-extrabold tracking-tight pointer-events-none">
            {hud.p1Combo} {isAr ? 'ضربات متتالية!' : 'HIT COMBO!'}
          </div>
        )}
        {hud.p2Combo >= 2 && (
          <div className="absolute top-6 end-6 px-3 py-1.5 rounded-lg bg-[#090D16]/85 border border-[#F97316] text-[#F97316] font-display text-lg font-extrabold tracking-tight pointer-events-none">
            {hud.p2Combo} {isAr ? 'ضربات متتالية!' : 'HIT COMBO!'}
          </div>
        )}

        {/* Super Combo Dramatic Portrait Flash */}
        {hud.superAnnouncement && (
          <div className="absolute top-12 inset-x-0 flex justify-center pointer-events-none">
            <div className="flex items-center gap-3 px-5 py-2.5 rounded-xl bg-[#090D16]/90 border-2 border-[#FDE047] shadow-2xl">
              <FighterAvatar fighter={hud.superAnnouncement.fighter} size={54} variant="fullbody" artStyle={artStyle} />
              <div>
                <div className="text-[10px] font-bold text-[#FDE047] uppercase tracking-wider">
                  {isAr ? 'الضربة القاضية الخارقة!' : 'SUPER COMBO FINISH!'}
                </div>
                <div className="text-base sm:text-xl font-extrabold text-white">
                  {hud.superAnnouncement.name}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Center Round / KO Banner */}
        {hud.bannerText && !hud.matchWinner && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="px-7 py-3 rounded-xl bg-[#090D16]/90 border-2 border-[#FACC15] text-2xl sm:text-4xl font-extrabold text-[#FEF08A] tracking-tight shadow-2xl">
              {hud.bannerText}
            </div>
          </div>
        )}

        {/* Match Result & Level Up Modal */}
        {hud.matchWinner && (
          <div className="absolute inset-0 bg-[#090D16]/82 flex items-center justify-center p-4">
            <div className="rounded-xl bg-[#111521] border-2 border-[#FACC15] p-6 max-w-md w-full text-center space-y-4 shadow-2xl">
              <div className="flex justify-center">
                <FighterAvatar
                  fighter={hud.matchWinner === 1 ? p1Fighter : p2Fighter}
                  size={96}
                  variant="fullbody"
                  artStyle={artStyle}
                />
              </div>
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FDE047]">
                  <Trophy className="w-4 h-4" />
                  <span>
                    {hud.matchWinner === 1
                      ? isAr
                        ? 'فوز اللاعب 1!'
                        : 'PLAYER 1 VICTORY!'
                      : mode === 'pvp'
                        ? isAr
                          ? 'فوز اللاعب 2!'
                          : 'PLAYER 2 VICTORY!'
                        : isAr
                          ? 'هزيمة — حاول مجدداً'
                          : 'DEFEATED — TRY AGAIN'}
                  </span>
                </div>
                <h3 className="text-2xl font-extrabold text-white">
                  {isAr
                    ? `${(hud.matchWinner === 1 ? p1Fighter : p2Fighter).nameAr} ينتصر!`
                    : `${(hud.matchWinner === 1 ? p1Fighter : p2Fighter).name} WINS!`}
                </h3>
                <p className="text-xs text-[#94A3B8]">
                  {isAr
                    ? `الجولات: ${hud.roundsP1} - ${hud.roundsP2} · تمت إضافة نقاط الخبرة (XP) للمستوى!`
                    : `Rounds: ${hud.roundsP1} - ${hud.roundsP2} · Match XP awarded to player rank!`}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                {hud.matchWinner === 1 && mode !== 'pvp' && hasNextStage && (
                  <button
                    type="button"
                    onClick={onNextStage}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold cursor-pointer"
                  >
                    <Swords className="w-4 h-4" />
                    <span>{isAr ? `المستوى التالي (${stage.levelNumber + 1})` : `Next Stage (${stage.levelNumber + 1})`}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRunNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مباراة جديدة' : 'Fight Again'}</span>
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-4 py-2 rounded-lg bg-[#1E2536] hover:bg-[#2D3750] text-[#E2E8F0] text-xs font-semibold cursor-pointer"
                >
                  {isAr ? 'اختيار مقاتلين' : 'Change Fighters'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Live Mid-Fight Graphic Art Style Switcher (Zero Reset) */}
      {onArtStyleChange && (
        <div className="rounded-xl bg-[#111521] border border-[#1E2536] px-3.5 py-2.5 flex items-center gap-3 overflow-x-auto">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#94A3B8] shrink-0 whitespace-nowrap">
            <Palette className="w-3.5 h-3.5 text-[#FACC15]" />
            <span>{isAr ? 'الستايل:' : 'Style:'}</span>
          </div>
          <div className="flex items-center gap-1.5 min-w-max">
            {SF_ART_STYLES.map((s) => {
              const active = artStyle === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onArtStyleChange(s.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#1E293B] border-[#FACC15] text-white'
                      : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8] hover:text-white hover:border-[#334155]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-sm shrink-0 border border-white/25"
                    style={{ background: s.previewBg }}
                  />
                  <span>{isAr ? s.nameAr : s.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Controls Strip & Clickable Combat Pad */}
      <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-3.5 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#38BDF8]">
              {isAr ? `تحكم اللاعب 1 (${p1Fighter.nameAr})` : `Player 1 Controls (${p1Fighter.name})`}
            </span>
            <span className="text-[11px] font-code text-[#94A3B8]">
              A/D Move · W Jump · S Block
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'punch';
              }}
              className="px-3 py-1.5 rounded-md bg-[#1E293B] hover:bg-[#334155] border border-[#38BDF8]/40 text-xs font-semibold text-white cursor-pointer"
            >
              [F] {isAr ? 'لكمة' : 'Punch'}
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'kick';
              }}
              className="px-3 py-1.5 rounded-md bg-[#1E293B] hover:bg-[#334155] border border-[#38BDF8]/40 text-xs font-semibold text-white cursor-pointer"
            >
              [G] {isAr ? 'ركلة' : 'Kick'}
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'proj';
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#0C4A6E] hover:bg-[#075985] text-xs font-semibold text-[#BAE6FD] cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>[H] {isAr ? p1Fighter.projectileNameAr : p1Fighter.projectileName}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'rush';
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#1E1B4B] hover:bg-[#312E81] text-xs font-semibold text-[#C4B5FD] cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>[R] {isAr ? p1Fighter.specialRushNameAr : p1Fighter.specialRushName}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'super';
              }}
              disabled={hud.p1Meter < 100}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#CA8A04] hover:bg-[#A16207] disabled:opacity-40 text-xs font-bold text-black cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>[T] SUPER</span>
            </button>
            <button
              type="button"
              onMouseDown={() => {
                virtualInputRef.current.p1Block = true;
              }}
              onMouseUp={() => {
                virtualInputRef.current.p1Block = false;
              }}
              onMouseLeave={() => {
                virtualInputRef.current.p1Block = false;
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0F172A] border border-[#334155] text-xs text-[#CBD5E1] cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>[S] {isAr ? 'صد / Parry' : 'Block / Parry'}</span>
            </button>
          </div>

          {/* Dragon Ball Z & Street Fighter Special Tricks Bar */}
          <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#1E2536]">
            <button
              type="button"
              onMouseDown={() => {
                virtualInputRef.current.p1Charge = true;
              }}
              onMouseUp={() => {
                virtualInputRef.current.p1Charge = false;
              }}
              onMouseLeave={() => {
                virtualInputRef.current.p1Charge = false;
              }}
              className="px-2.5 py-1 rounded-md bg-[#713F12] hover:bg-[#854D0E] border border-[#FACC15]/60 text-[11px] font-bold text-[#FEF08A] cursor-pointer"
            >
              [Q] {isAr ? 'شحن سوبر سايان' : 'Ki Charge (SSJ)'}
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'kamehameha';
              }}
              disabled={hud.p1Meter < 40}
              className="px-2.5 py-1 rounded-md bg-[#0369A1] hover:bg-[#0284C7] disabled:opacity-40 text-[11px] font-bold text-white cursor-pointer"
            >
              [E] {isAr ? 'كامي هامي ها! (40%)' : 'Kamehameha! (40%)'}
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'spirit_bomb';
              }}
              disabled={hud.p1Meter < 60}
              className="px-2.5 py-1 rounded-md bg-[#1D4ED8] hover:bg-[#2563EB] disabled:opacity-40 text-[11px] font-bold text-[#E0F2FE] cursor-pointer"
            >
              [Z] {isAr ? 'قنبلة الروح (60%)' : 'Spirit Bomb (60%)'}
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'ki_volley';
              }}
              className="px-2.5 py-1 rounded-md bg-[#854D0E] hover:bg-[#A16207] text-[11px] font-bold text-[#FEF08A] cursor-pointer"
            >
              [X] {isAr ? 'وابل كرات كي' : 'Ki Volley'}
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'instant_tx';
              }}
              className="px-2.5 py-1 rounded-md bg-[#0F766E] hover:bg-[#0D9488] text-[11px] font-bold text-white cursor-pointer"
            >
              [C] {isAr ? 'انتقال فوري' : 'Instant TP'}
            </button>
            <button
              type="button"
              onClick={() => {
                virtualInputRef.current.p1Action = 'drive_impact';
              }}
              className="px-2.5 py-1 rounded-md bg-[#9F1239] hover:bg-[#BE123C] text-[11px] font-bold text-white cursor-pointer"
            >
              [V] {isAr ? 'Drive Impact (كسر الصد)' : 'Drive Impact'}
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#FB923C]">
              {mode === 'pvp'
                ? isAr
                  ? `تحكم اللاعب 2 (${p2Fighter.nameAr})`
                  : `Player 2 Controls (${p2Fighter.name})`
                : isAr
                  ? `الخصم (${p2Fighter.nameAr} · المستوى ${stage.levelNumber})`
                  : `Opponent (${p2Fighter.name} · Stage ${stage.levelNumber})`}
            </span>
            <span className="text-[11px] font-code text-[#94A3B8]">
              {mode === 'pvp' ? '←/→ Move · ↑ Jump · ↓ Block' : 'CPU Auto-AI'}
            </span>
          </div>
          {mode === 'pvp' ? (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  virtualInputRef.current.p2Action = 'punch';
                }}
                className="px-3 py-1.5 rounded-md bg-[#1E293B] hover:bg-[#334155] border border-[#FB923C]/40 text-xs font-semibold text-white cursor-pointer"
              >
                [J] {isAr ? 'لكمة' : 'Punch'}
              </button>
              <button
                type="button"
                onClick={() => {
                  virtualInputRef.current.p2Action = 'kick';
                }}
                className="px-3 py-1.5 rounded-md bg-[#1E293B] hover:bg-[#334155] border border-[#FB923C]/40 text-xs font-semibold text-white cursor-pointer"
              >
                [K] {isAr ? 'ركلة' : 'Kick'}
              </button>
              <button
                type="button"
                onClick={() => {
                  virtualInputRef.current.p2Action = 'proj';
                }}
                className="px-3 py-1.5 rounded-md bg-[#7C2D12] hover:bg-[#9A3412] text-xs font-semibold text-[#FED7AA] cursor-pointer"
              >
                [L] {isAr ? p2Fighter.projectileNameAr : p2Fighter.projectileName}
              </button>
              <button
                type="button"
                onClick={() => {
                  virtualInputRef.current.p2Action = 'rush';
                }}
                className="px-3 py-1.5 rounded-md bg-[#4C1D95] hover:bg-[#5B21B6] text-xs font-semibold text-[#DDD6FE] cursor-pointer"
              >
                [O] {isAr ? p2Fighter.specialRushNameAr : p2Fighter.specialRushName}
              </button>
              <button
                type="button"
                onClick={() => {
                  virtualInputRef.current.p2Action = 'super';
                }}
                disabled={hud.p2Meter < 100}
                className="px-3 py-1.5 rounded-md bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 text-xs font-bold text-black cursor-pointer"
              >
                [U] SUPER
              </button>
            </div>
          ) : (
            <div className="text-xs text-[#94A3B8] leading-relaxed">
              {isAr
                ? `الخصم يستخدم ${p2Fighter.projectileNameAr} و${p2Fighter.specialRushNameAr}. اجمع 100% من شريط الطاقة واضغط [T] لإطلاق الضربة القاضية!`
                : `Opponent uses ${p2Fighter.projectileName} & ${p2Fighter.specialRushName}. Fill your Super meter to 100% and press [T] for ${p1Fighter.superName}!`}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
