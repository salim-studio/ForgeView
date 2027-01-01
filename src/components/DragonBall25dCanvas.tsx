import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Cloud,
  Crown,
  Flame,
  Gauge,
  Heart,
  HelpCircle,
  Map as MapIcon,
  MessageSquare,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { DbzWorldMapModal } from './DbzWorldMapModal';
import {
  DbzCameraMode,
  DbzEnemySpawn,
  DbzHeroSpec,
  DbzNpcSpec,
  DbzPuzzleSwitchSpec,
  DbzRpgProgress,
  DbzTrapSpec,
  DbzWeaponId,
  DbzWorldProp,
  DbzZoneId,
  DbzZoneSpec,
} from '../types/dragonBall25d';
import { Language } from '../types/forge';
import {
  getDifficultySpec,
  SF_DIFFICULTY_OPTIONS,
  SF_SPEED_OPTIONS,
  SfDifficultyId,
} from '../data/sfMatchSettings';
import {
  DBZ_SECTOR_SIZE,
  DBZ_WEAPONS,
  DbzSectorContent,
  generateSectorContent,
  getDbzWeapon,
  getRequiredBallsTotal,
} from '../data/dbzRpgWorld';
import {
  DbzActiveEnemy,
  DbzAfterimage,
  DbzBeamObj,
  DbzFloatingText,
  DbzParticle,
  DbzProjectileObj,
  DbzShockwaveObj,
  drawDbz25dTerrain,
  drawDbzAmbientMotes,
  drawDbzBeam25d,
  drawDbzBoostPad25d,
  drawDbzEnemy25d,
  drawDbzHero25d,
  drawDbzMinimap,
  drawDbzNpc25d,
  drawDbzPuzzleLayer,
  drawDbzTrap25d,
  drawDbzWorldProp,
  drawDragonBallOrb,
  drawDragonRadarPointer,
  getTrapWorldState,
} from '../data/dbz25dRenderer';
import {
  playBossRageRoarSfx,
  playExplosionSfx,
  playLevelSfx,
  startLevelMusic,
  stopLevelMusic,
} from '../utils/gameAudioEngine';

const VIEW_W = 1024;
const VIEW_H = 576;

const CAMERA_OPTIONS: { id: DbzCameraMode; label: string; labelAr: string; zoom: number }[] = [
  { id: 'zelda_wide', label: 'Zelda Wide', labelAr: 'زلدا واسعة', zoom: 0.78 },
  { id: 'close', label: 'Close', labelAr: 'قريبة', zoom: 0.98 },
  { id: 'panoramic', label: 'Panoramic', labelAr: 'بانورامية', zoom: 0.54 },
];

interface HudState {
  hp: number;
  maxHp: number;
  stamina: number;
  ki: number;
  senzu: number;
  maxSenzu: number;
  superSaiyan: boolean;
  nimbus: boolean;
  bossName: string;
  bossHp: number;
  bossMaxHp: number;
  bossEnraged: boolean;
  banner: string;
  dead: boolean;
  contextHint: string;
  puzzleDoneCount: number;
  puzzleTotalCount: number;
  npcMetCount: number;
  npcTotalCount: number;
  districtLabel: string;
  ballsRemainingInZone: number;
}

interface SectorCacheEntry {
  content: DbzSectorContent;
  enemies: DbzActiveEnemy[];
  lastUsed: number;
}

function isBallCollected(key: string, stars: number, p: DbzRpgProgress): boolean {
  return (
    p.collectedBallKeys.includes(key) ||
    (p.targetWorlds === 4 && p.collectedBallKeys.length === 0 && p.collectedBalls.includes(stars))
  );
}

function countCollectedBalls(p: DbzRpgProgress): number {
  if (p.collectedBallKeys.length > 0) return p.collectedBallKeys.length;
  return p.targetWorlds === 4 ? p.collectedBalls.length : 0;
}

interface DragonBall25dCanvasProps {
  language: Language;
  hero: DbzHeroSpec;
  zone: DbzZoneSpec;
  progress: DbzRpgProgress;
  gameSpeed: number;
  onGameSpeedChange: (s: number) => void;
  difficulty: SfDifficultyId;
  onDifficultyChange: (d: SfDifficultyId) => void;
  onProgressPatch: (patch: (prev: DbzRpgProgress) => DbzRpgProgress) => void;
  onEnterZone: (zoneId: DbzZoneId) => void;
  onExit: () => void;
}

export function DragonBall25dCanvas({
  language,
  hero,
  zone,
  progress,
  gameSpeed,
  onGameSpeedChange,
  difficulty,
  onDifficultyChange,
  onProgressPatch,
  onEnterZone,
  onExit,
}: DragonBall25dCanvasProps) {
  const isAr = language === 'ar';
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [runNonce, setRunNonce] = useState(0);
  const [showGuide, setShowGuide] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [activeNpc, setActiveNpc] = useState<DbzNpcSpec | null>(null);
  const [waypoint, setWaypoint] = useState<{ x: number; y: number } | null>(null);
  const [nimbusUi, setNimbusUi] = useState(false);
  const [mapSnap, setMapSnap] = useState({
    x: zone.spawnX,
    y: zone.spawnY,
    facing: 0,
    activatedSwitches: [] as string[],
    bossAlive: true,
  });

  const waypointRef = useRef<{ x: number; y: number } | null>(null);
  waypointRef.current = waypoint;
  const teleportRef = useRef<{ x: number; y: number; label: string } | null>(null);
  const nimbusRef = useRef(false);
  const activeNpcRef = useRef<DbzNpcSpec | null>(null);
  activeNpcRef.current = activeNpc;
  const victoryTriggeredRef = useRef(false);

  const speedRef = useRef(gameSpeed);
  speedRef.current = gameSpeed;
  const diffRef = useRef(difficulty);
  diffRef.current = difficulty;
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const onProgressRef = useRef(onProgressPatch);
  onProgressRef.current = onProgressPatch;
  const onEnterZoneRef = useRef(onEnterZone);
  onEnterZoneRef.current = onEnterZone;

  const keysRef = useRef<Record<string, boolean>>({});
  const virtualActionRef = useRef<
    null | 'attack' | 'roll' | 'beam' | 'ult' | 'ssj' | 'heal' | 'interact'
  >(null);

  const activeWeapon = getDbzWeapon(progress.equippedWeapon);
  const requiredBallsTotal = getRequiredBallsTotal(progress.targetWorlds);
  const collectedBallsTotal = countCollectedBalls(progress);

  const [hud, setHud] = useState<HudState>({
    hp: hero.baseHp + progress.hpBonus,
    maxHp: hero.baseHp + progress.hpBonus,
    stamina: 100,
    ki: 55,
    senzu: progress.maxSenzu,
    maxSenzu: progress.maxSenzu,
    superSaiyan: false,
    nimbus: false,
    bossName: '',
    bossHp: 0,
    bossMaxHp: 0,
    bossEnraged: false,
    banner: '',
    dead: false,
    contextHint: '',
    puzzleDoneCount: 0,
    puzzleTotalCount: zone.puzzleSwitches.length,
    npcMetCount: zone.npcs.filter((n) => progress.metNpcs.includes(n.id)).length,
    npcTotalCount: zone.npcs.length,
    districtLabel: '',
    ballsRemainingInZone: zone.dragonBalls.filter((b) => !isBallCollected(b.key, b.stars, progress)).length,
  });

  useEffect(() => {
    const biomeSlot = (zone.worldIndex - 1) % 8;
    startLevelMusic(
      {
        title: zone.name,
        bpm: biomeSlot === 3 || biomeSlot === 7 ? 142 : biomeSlot === 4 ? 132 : 124,
        scale: biomeSlot === 2 || biomeSlot === 4 || biomeSlot === 7 ? 'dungeon' : 'heroic',
        wave: biomeSlot === 3 || biomeSlot === 4 ? 'sawtooth' : 'triangle',
        baseHz: biomeSlot === 1 || biomeSlot === 5 ? 246 : 220,
      },
      soundOn
    );
    return () => stopLevelMusic();
  }, [zone, soundOn]);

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
      if (e.code === 'Digit1') onProgressRef.current((p) => ({ ...p, equippedWeapon: 'power_pole' }));
      if (e.code === 'Digit2') onProgressRef.current((p) => ({ ...p, equippedWeapon: 'z_sword' }));
      if (e.code === 'Digit3') onProgressRef.current((p) => ({ ...p, equippedWeapon: 'ki_gauntlets' }));
      if (e.code === 'Digit4') onProgressRef.current((p) => ({ ...p, equippedWeapon: 'destructo_disc' }));
      if (e.code === 'KeyM') {
        e.preventDefault();
        setShowMap((v) => !v);
        return;
      }
      if (e.code === 'KeyV') {
        e.preventDefault();
        nimbusRef.current = !nimbusRef.current;
        setNimbusUi(nimbusRef.current);
        return;
      }
      if (e.code === 'Escape') {
        setShowMap(false);
        setShowGuide(false);
        setActiveNpc(null);
        return;
      }
      if (e.code === 'Space' && activeNpcRef.current) {
        setActiveNpc(null);
        return;
      }
      keysRef.current[e.code] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const blur = () => {
      keysRef.current = {};
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const diffSpec = getDifficultySpec(diffRef.current);
    const maxHp = hero.baseHp + progressRef.current.hpBonus + (progressRef.current.level - 1) * 20;

    const player = {
      x: zone.spawnX,
      y: zone.spawnY,
      facingAngle: 0,
      hp: maxHp,
      maxHp,
      stamina: 100,
      ki: 60,
      senzu: progressRef.current.maxSenzu,
      maxSenzu: progressRef.current.maxSenzu,
      rollTimer: 0,
      rollDx: 1,
      rollDy: 0,
      boostTimer: 0,
      boostAngle: 0,
      attackTimer: 0,
      attackCd: 0,
      comboStep: 0,
      comboReset: 0,
      superSaiyan: false,
      ssjTimer: 0,
      flashTimer: 0,
      trapHitCd: 0,
      frostChillTimer: 0,
      dead: false,
      kiPose: 'none' as 'none' | 'one_hand' | 'two_hand' | 'dash',
      kiPoseTimer: 0,
      kiHandSide: 0 as 0 | 1,
      energyCd: 0,
      energyStep: 0,
      energyReset: 0,
      afterimageTick: 0,
    };

    let afterimages: DbzAfterimage[] = [];
    const activatedSwitchIds: string[] = [];
    const unlockedVaultIds: string[] = [];
    if (progressRef.current.solvedPuzzles.includes(zone.id)) {
      for (const sw of zone.puzzleSwitches) {
        if (!activatedSwitchIds.includes(sw.id)) activatedSwitchIds.push(sw.id);
        if (sw.vaultId && !unlockedVaultIds.includes(sw.vaultId)) unlockedVaultIds.push(sw.vaultId);
      }
    }

    const makeActiveEnemy = (e: DbzEnemySpawn): DbzActiveEnemy => {
      const hpScaled = Math.round(e.hp * diffSpec.cpuHpMult);
      return {
        ...e,
        curHp: hpScaled,
        maxHp: hpScaled,
        vx: 0,
        vy: 0,
        facing: Math.PI,
        flashTimer: 0,
        attackCd: 0.8 + Math.random() * 0.9,
        telegraphTimer: 0,
        telegraphX: e.x,
        telegraphY: e.y,
        telegraphR: e.isBoss
          ? 122
          : e.isTitan
            ? 98
            : e.kind === 'namek_golem' || e.kind === 'dino_beast'
              ? 76
              : 62,
        enraged: false,
        hitCooldown: 0,
      };
    };

    const macroEnemies: DbzActiveEnemy[] = zone.enemies
      .filter((e) => !(e.isBoss && progressRef.current.defeatedBosses.includes(zone.id)))
      .map(makeActiveEnemy);

    // LRU on-demand streaming cache for 2400x2400 sectors across the 84000x60000 world!
    const sectorCache = new Map<string, SectorCacheEntry>();
    const defeatedSectorEnemyIds = new Set<string>();
    const maxSectorX = Math.max(0, Math.floor((zone.width - 1) / DBZ_SECTOR_SIZE));
    const maxSectorY = Math.max(0, Math.floor((zone.height - 1) / DBZ_SECTOR_SIZE));
    let sectorFrameCounter = 0;

    const getSectorEntry = (sx: number, sy: number): SectorCacheEntry => {
      const key = `${zone.id}_${sx}_${sy}`;
      const existing = sectorCache.get(key);
      if (existing) {
        existing.lastUsed = sectorFrameCounter;
        return existing;
      }
      const content = generateSectorContent(zone, sx, sy);
      const enemies = content.enemies
        .filter((e) => !defeatedSectorEnemyIds.has(e.id))
        .map(makeActiveEnemy);
      const entry: SectorCacheEntry = { content, enemies, lastUsed: sectorFrameCounter };
      sectorCache.set(key, entry);
      if (sectorCache.size > 36) {
        let oldestKey = '';
        let oldestTick = Infinity;
        for (const [k, v] of sectorCache.entries()) {
          if (v.lastUsed < oldestTick) {
            oldestTick = v.lastUsed;
            oldestKey = k;
          }
        }
        if (oldestKey) sectorCache.delete(oldestKey);
      }
      return entry;
    };

    const collectWindowSectors = (cx0: number, cy0: number, cw: number, ch: number) => {
      const minSx = Math.max(0, Math.floor((cx0 - 450) / DBZ_SECTOR_SIZE));
      const maxSx = Math.min(maxSectorX, Math.floor((cx0 + cw + 450) / DBZ_SECTOR_SIZE));
      const minSy = Math.max(0, Math.floor((cy0 - 450) / DBZ_SECTOR_SIZE));
      const maxSy = Math.min(maxSectorY, Math.floor((cy0 + ch + 450) / DBZ_SECTOR_SIZE));
      const sProps: DbzWorldProp[] = [];
      const sTraps: DbzTrapSpec[] = [];
      const sSwitches: DbzPuzzleSwitchSpec[] = [];
      const sEnemies: DbzActiveEnemy[] = [];
      for (let sy = minSy; sy <= maxSy; sy++) {
        for (let sx = minSx; sx <= maxSx; sx++) {
          const entry = getSectorEntry(sx, sy);
          for (const p of entry.content.props) sProps.push(p);
          for (const tr of entry.content.traps) sTraps.push(tr);
          for (const sw of entry.content.switches) sSwitches.push(sw);
          for (const en of entry.enemies) {
            if (en.curHp > 0) sEnemies.push(en);
          }
        }
      }
      return { sProps, sTraps, sSwitches, sEnemies };
    };

    let beams: DbzBeamObj[] = [];
    let projectiles: DbzProjectileObj[] = [];
    let shockwaves: DbzShockwaveObj[] = [];
    let texts: DbzFloatingText[] = [];
    let particles: DbzParticle[] = [];

    let camZoom = CAMERA_OPTIONS.find((c) => c.id === progressRef.current.cameraMode)?.zoom ?? 0.78;
    let camX = Math.max(0, player.x - VIEW_W / (2 * camZoom));
    let camY = Math.max(0, player.y - VIEW_H / (2 * camZoom));

    let animTime = 0;
    let shakeTimer = 0;
    let hitStop = 0;
    let interactCd = 0;
    let currentDistrict = '';
    let banner = isAr
      ? `العالم ${zone.worldIndex}/${progressRef.current.targetWorlds}: قابل الشخصيات الـ ${zone.npcs.length} لفتح البوابة · [V] للغيمة الطائرة`
      : `Realm ${zone.worldIndex}/${progressRef.current.targetWorlds}: Meet all ${zone.npcs.length} NPCs to unseal portal · [V] Nimbus`;
    let bannerTimer = 4.4;
    let lastTs: number | null = null;
    let rafId = 0;
    let hudTick = 0;

    // Live frame collections shared between logic & render in the current frame
    let activeWindow = collectWindowSectors(camX, camY, VIEW_W / camZoom, VIEW_H / camZoom);
    let allSwitches: DbzPuzzleSwitchSpec[] = [...zone.puzzleSwitches, ...activeWindow.sSwitches];
    let allProps: DbzWorldProp[] = [...zone.props, ...activeWindow.sProps];
    let allTraps: DbzTrapSpec[] = [...zone.traps, ...activeWindow.sTraps];
    let allEnemies: DbzActiveEnemy[] = [...macroEnemies, ...activeWindow.sEnemies];

    const getAtkPower = () => {
      const w = getDbzWeapon(progressRef.current.equippedWeapon);
      return (hero.baseAtk + progressRef.current.atkBonus + (progressRef.current.level - 1) * 4) * w.atkMult;
    };

    const spawnBurst = (x: number, y: number, color: string, count: number) => {
      if (particles.length > 260) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 55 + Math.random() * 195;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          r: 3 + Math.random() * 4,
          color,
          age: 0,
          maxAge: 0.3 + Math.random() * 0.3,
        });
      }
    };

    const spawnShockwave = (x: number, y: number, color: string, maxRadius: number) => {
      shockwaves.push({ x, y, color, age: 0, maxAge: 0.44, maxRadius });
    };

    const activateSwitch = (swId: string, sx: number, sy: number, vaultId?: string) => {
      if (activatedSwitchIds.includes(swId)) return;
      activatedSwitchIds.push(swId);
      spawnBurst(sx, sy - 14, '#4ADE80', 14);
      spawnShockwave(sx, sy, '#4ADE80', 80);
      if (soundRef.current) playLevelSfx('collect', true);

      if (vaultId) {
        const group = allSwitches.filter((s) => s.vaultId === vaultId);
        const allGroupDone = group.length > 0 && group.every((s) => activatedSwitchIds.includes(s.id));
        if (allGroupDone && !unlockedVaultIds.includes(vaultId)) {
          unlockedVaultIds.push(vaultId);
          const vault = allProps.find((p) => p.sealedByPuzzle && p.label === vaultId);
          if (vault) {
            spawnBurst(vault.x, vault.y - 20, '#FACC15', 28);
            spawnShockwave(vault.x, vault.y, '#FACC15', 160);
          }
          banner = isAr ? 'تم حل لغز الخزنة السرية وفتحها!' : 'VAULT PUZZLE SOLVED!';
          bannerTimer = 2.8;
          shakeTimer = Math.max(shakeTimer, 0.25);
          if (soundRef.current) playBossRageRoarSfx(true);
        } else {
          const done = group.filter((s) => activatedSwitchIds.includes(s.id)).length;
          banner = isAr ? `تم تفعيل مفتاح الخزنة (${done}/${group.length})` : `Vault Switch (${done}/${group.length})`;
          bannerTimer = 1.6;
        }
      }

      if (zone.puzzleSwitches.length > 0 && zone.puzzleSwitches.every((s) => activatedSwitchIds.includes(s.id))) {
        onProgressRef.current((prev) => ({
          ...prev,
          solvedPuzzles: prev.solvedPuzzles.includes(zone.id)
            ? prev.solvedPuzzles
            : [...prev.solvedPuzzles, zone.id],
        }));
      }
    };

    const meetNpc = (npc: DbzNpcSpec) => {
      const already = progressRef.current.metNpcs.includes(npc.id);
      setActiveNpc(npc);
      if (soundRef.current) playLevelSfx('collect', true);
      if (!already) {
        spawnShockwave(npc.x, npc.y, '#FACC15', 150);
        spawnBurst(npc.x, npc.y - 30, '#FEF08A', 22);
        player.hp = player.maxHp;
        player.ki = 100;
        player.stamina = 100;
        const nextMetIds = [...progressRef.current.metNpcs, npc.id];
        const zoneMetCount = zone.npcs.filter((n) => nextMetIds.includes(n.id)).length;
        onProgressRef.current((prev) => {
          const metNpcs = prev.metNpcs.includes(npc.id) ? prev.metNpcs : [...prev.metNpcs, npc.id];
          let nextXp = prev.xp + npc.rewardXp;
          let nextLv = prev.level;
          let need = 100 + (nextLv - 1) * 85;
          while (nextXp >= need) {
            nextXp -= need;
            nextLv += 1;
            need = 100 + (nextLv - 1) * 85;
          }
          return {
            ...prev,
            metNpcs,
            xp: nextXp,
            level: nextLv,
            zeni: prev.zeni + npc.rewardZeni,
            atkBonus: prev.atkBonus + (npc.rewardAtk ?? 0),
            hpBonus: prev.hpBonus + (npc.rewardHp ?? 0),
          };
        });
        if (zoneMetCount >= zone.npcs.length) {
          banner = isAr
            ? 'اكتمل لقاء جميع الشخصيات! بوابة العالم التالي مفتوحة الآن!'
            : 'ALL ALLIES MET — EAST PORTAL UNSEALED!';
          bannerTimer = 4.2;
          shakeTimer = 0.35;
          if (soundRef.current) playBossRageRoarSfx(true);
        } else {
          banner = isAr
            ? `التقيت بـ ${npc.nameAr} (${zoneMetCount}/${zone.npcs.length})!`
            : `Met ${npc.name} (${zoneMetCount}/${zone.npcs.length})!`;
          bannerTimer = 2.6;
        }
      }
    };

    const dealEnemyDamage = (e: DbzActiveEnemy, rawDmg: number, knockX: number, knockY: number) => {
      const w = getDbzWeapon(progressRef.current.equippedWeapon);
      const dmg = Math.max(4, Math.round(rawDmg * (player.superSaiyan ? 1.45 : 1)));
      e.curHp -= dmg;
      e.flashTimer = 0.14;
      const knockScale = e.isTitan ? 0.35 : 1;
      e.x = Math.max(40, Math.min(zone.width - 40, e.x + knockX * knockScale));
      e.y = Math.max(40, Math.min(zone.height - 40, e.y + knockY * knockScale));
      texts.push({
        x: e.x + (Math.random() - 0.5) * 22,
        y: e.y - (e.isTitan ? 96 : 54),
        text: `${dmg}`,
        color: player.superSaiyan ? '#FEF08A' : '#FFFFFF',
        age: 0,
        maxAge: 0.65,
        big: dmg >= 45,
      });
      spawnBurst(e.x, e.y - 26, player.superSaiyan ? '#FACC15' : w.glowColor, 7);
      player.ki = Math.min(100, player.ki + 6 + w.kiGainBonus);
      if (soundRef.current) playLevelSfx('hurt', true);

      if ((e.isBoss || e.isTitan) && !e.enraged && e.curHp > 0 && e.curHp <= e.maxHp * 0.5) {
        e.enraged = true;
        spawnShockwave(e.x, e.y, '#EF4444', e.isBoss ? 210 : 160);
        if (e.isBoss) {
          banner = isAr ? `${e.nameAr} — المرحلة الثانية الغاضبة!` : `${e.name} — PHASE 2 ENRAGED!`;
          bannerTimer = 2.2;
        }
        shakeTimer = 0.42;
        if (soundRef.current) playBossRageRoarSfx(true);
      }

      if (e.curHp <= 0) {
        defeatedSectorEnemyIds.add(e.id);
        spawnBurst(e.x, e.y - 26, '#FACC15', e.isTitan ? 28 : 22);
        spawnShockwave(e.x, e.y, '#FACC15', e.isBoss ? 240 : e.isTitan ? 185 : 90);
        shakeTimer = Math.max(shakeTimer, e.isBoss ? 0.5 : e.isTitan ? 0.34 : 0.18);
        if (soundRef.current) playExplosionSfx(true);
        onProgressRef.current((prev) => {
          let nextXp = prev.xp + e.xpReward;
          let nextLv = prev.level;
          let need = 100 + (nextLv - 1) * 85;
          while (nextXp >= need) {
            nextXp -= need;
            nextLv += 1;
            need = 100 + (nextLv - 1) * 85;
          }
          const bosses = e.isBoss && !prev.defeatedBosses.includes(zone.id)
            ? [...prev.defeatedBosses, zone.id]
            : prev.defeatedBosses;
          return {
            ...prev,
            xp: nextXp,
            level: nextLv,
            zeni: prev.zeni + e.zeniReward,
            atkBonus: prev.atkBonus + (e.isTitan ? 3 : 0),
            defeatedBosses: bosses,
          };
        });
        if (e.isBoss) {
          banner = isAr ? 'تمت هزيمة الزعيم الأسطوري!' : 'GREAT ENEMY FELLED';
          bannerTimer = 3.2;
        } else if (e.isTitan) {
          banner = isAr
            ? `سقط العملاق ${e.nameAr}! (+3 هجوم دائم!)`
            : `COLOSSUS FELLED: ${e.name}! (+3 ATK)`;
          bannerTimer = 2.6;
        }
      }
    };

    const damagePlayer = (rawDmg: number, ignoreRoll = false) => {
      if (player.dead || (!ignoreRoll && player.rollTimer > 0)) return;
      const dMult = getDifficultySpec(diffRef.current).cpuDmgMult;
      const dmg = Math.max(4, Math.round(rawDmg * dMult));
      player.hp = Math.max(0, player.hp - dmg);
      player.flashTimer = 0.2;
      shakeTimer = Math.max(shakeTimer, 0.22);
      texts.push({
        x: player.x,
        y: player.y - 68,
        text: `-${dmg}`,
        color: '#FB7185',
        age: 0,
        maxAge: 0.72,
      });
      spawnBurst(player.x, player.y - 26, '#EF4444', 9);
      if (soundRef.current) playLevelSfx('hurt', true);
      if (player.hp <= 0) {
        player.dead = true;
        banner = isAr ? 'سقطت في المعركة' : 'YOU DIED';
        bannerTimer = 999;
      }
    };

    const performAction = (act: string) => {
      if (player.dead) return;
      const w = getDbzWeapon(progressRef.current.equippedWeapon);
      const atkPower = getAtkPower();

      if (act === 'attack' && player.attackCd <= 0 && player.rollTimer <= 0) {
        player.attackTimer = 0.24;
        player.attackCd = 0.24;
        player.comboStep = (player.comboStep + 1) % 3;
        player.comboReset = 0.9;
        const reach = 78 + w.rangeBonus + player.comboStep * 12;
        let hitAny = false;

        if (w.id === 'destructo_disc') {
          projectiles.push({
            x: player.x + Math.cos(player.facingAngle) * 28,
            y: player.y - 26,
            vx: Math.cos(player.facingAngle) * 560,
            vy: Math.sin(player.facingAngle) * 560,
            radius: 15,
            color: '#FACC15',
            fromPlayer: true,
            dmg: atkPower * 0.94,
            age: 0,
            maxAge: 0.95,
            isDisc: true,
          });
        }

        // Melee hits activate crystals, torches & rune dials!
        for (const sw of allSwitches) {
          if (sw.kind !== 'crystal' && sw.kind !== 'torch' && sw.kind !== 'rune_dial') continue;
          if (Math.hypot(sw.x - player.x, sw.y - player.y) < reach + 30) {
            activateSwitch(sw.id, sw.x, sw.y, sw.vaultId);
          }
        }

        for (const e of allEnemies) {
          if (e.curHp <= 0) continue;
          const dx = e.x - player.x;
          const dy = e.y - player.y;
          const dist = Math.hypot(dx, dy);
          if (dist < reach + e.radius) {
            const ang = Math.atan2(dy, dx);
            let diff = Math.abs(ang - player.facingAngle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < 1.45 || dist < 54 + e.radius * 0.4) {
              dealEnemyDamage(
                e,
                atkPower * (1 + player.comboStep * 0.22),
                Math.cos(ang) * 18,
                Math.sin(ang) * 14
              );
              hitAny = true;
            }
          }
        }
        if (hitAny) {
          hitStop = 0.035;
          shakeTimer = 0.1;
        }
      } else if (act === 'roll' && player.energyCd <= 0 && player.stamina >= 12) {
        const keys = keysRef.current;
        const movingInput = Boolean(
          keys['KeyD'] || keys['ArrowRight'] || keys['KeyA'] || keys['ArrowLeft'] ||
          keys['KeyS'] || keys['ArrowDown'] || keys['KeyW'] || keys['ArrowUp']
        );
        let targetAngle = player.facingAngle;
        let nearestDist = Infinity;
        for (const e of allEnemies) {
          if (e.curHp <= 0) continue;
          const d = Math.hypot(e.x - player.x, e.y - player.y);
          if (d < 480 && d < nearestDist) {
            nearestDist = d;
            targetAngle = Math.atan2(e.y - player.y, e.x - player.x);
          }
        }
        for (const sw of allSwitches) {
          if (
            (sw.kind !== 'crystal' && sw.kind !== 'totem' && sw.kind !== 'obelisk') ||
            activatedSwitchIds.includes(sw.id)
          ) {
            continue;
          }
          const d = Math.hypot(sw.x - player.x, sw.y - player.y);
          if (d < 380 && d < nearestDist) {
            nearestDist = d;
            targetAngle = Math.atan2(sw.y - player.y, sw.x - player.x);
          }
        }

        const cosA = Math.cos(targetAngle);
        const sinA = Math.sin(targetAngle);

        if (movingInput && nearestDist > 260) {
          player.stamina -= 14;
          player.rollTimer = 0.24;
          player.energyCd = 0.24;
          player.rollDx = Math.cos(player.facingAngle);
          player.rollDy = Math.sin(player.facingAngle);
          player.kiPose = 'dash';
          player.kiPoseTimer = 0.26;
          spawnBurst(player.x, player.y - 24, player.superSaiyan ? '#FACC15' : hero.beamColor, 8);
          if (soundRef.current) playLevelSfx('jump', true);
        } else {
          player.facingAngle = targetAngle;
          const twoHands = player.superSaiyan || player.energyStep >= 2 || (nearestDist < 190 && player.ki >= 45);
          player.energyStep = (player.energyStep + 1) % 3;
          player.energyReset = 1.1;
          player.kiHandSide = player.kiHandSide === 0 ? 1 : 0;
          player.stamina = Math.max(0, player.stamina - (twoHands ? 18 : 12));
          player.energyCd = twoHands ? 0.3 : 0.2;
          player.kiPose = twoHands ? 'two_hand' : 'one_hand';
          player.kiPoseTimer = twoHands ? 0.34 : 0.24;
          player.rollTimer = movingInput ? 0.16 : 0;
          if (movingInput) {
            player.rollDx = cosA * 0.45;
            player.rollDy = sinA * 0.45;
          }
          const handDist = twoHands ? 36 : 30;
          const spawnX = player.x + cosA * handDist;
          const spawnY = player.y - 30 + sinA * 10;
          const blastColor = player.superSaiyan ? '#FEF08A' : hero.beamColor;
          projectiles.push({
            x: spawnX,
            y: spawnY,
            vx: cosA * (twoHands ? 640 : 560),
            vy: sinA * (twoHands ? 640 : 560),
            radius: twoHands ? 22 : 12,
            color: blastColor,
            fromPlayer: true,
            dmg: atkPower * (twoHands ? 1.95 : 1.15),
            age: 0,
            maxAge: twoHands ? 1.15 : 1.0,
            isUlt: twoHands,
          });
          shakeTimer = Math.max(shakeTimer, twoHands ? 0.14 : 0.06);
          spawnBurst(spawnX, spawnY, blastColor, twoHands ? 12 : 6);
          if (soundRef.current) {
            if (twoHands) playBossRageRoarSfx(true);
            else playLevelSfx('hurt', true);
          }
        }
      } else if (act === 'beam' && player.ki >= 24) {
        player.ki -= 24;
        player.kiPose = 'two_hand';
        player.kiPoseTimer = 0.45;
        const len = 540;
        beams.push({
          x: player.x + Math.cos(player.facingAngle) * 28,
          y: player.y - 26,
          angle: player.facingAngle,
          length: len,
          color: hero.beamColor,
          age: 0,
          maxAge: 0.48,
        });
        shakeTimer = 0.24;
        if (soundRef.current) playBossRageRoarSfx(true);
        const bx = Math.cos(player.facingAngle);
        const by = Math.sin(player.facingAngle);
        for (const sw of allSwitches) {
          if (sw.kind !== 'crystal' && sw.kind !== 'totem' && sw.kind !== 'obelisk') continue;
          const dx = sw.x - player.x;
          const dy = sw.y - player.y;
          const proj = dx * bx + dy * by;
          if (proj > 0 && proj < len && Math.abs(dx * -by + dy * bx) < 62) {
            activateSwitch(sw.id, sw.x, sw.y, sw.vaultId);
          }
        }
        for (const e of allEnemies) {
          if (e.curHp <= 0) continue;
          const dx = e.x - player.x;
          const dy = e.y - player.y;
          const proj = dx * bx + dy * by;
          if (proj > 0 && proj < len + 30 && Math.abs(dx * -by + dy * bx) < 52 + e.radius) {
            dealEnemyDamage(e, atkPower * 2.15, bx * 34, by * 28);
          }
        }
      } else if (act === 'ult' && player.ki >= 60) {
        player.ki -= 60;
        player.kiPose = 'two_hand';
        player.kiPoseTimer = 0.55;
        shakeTimer = 0.45;
        spawnShockwave(player.x, player.y, hero.auraColor, 340);
        if (soundRef.current) playExplosionSfx(true);
        texts.push({
          x: player.x,
          y: player.y - 98,
          text: isAr ? hero.ultNameAr : hero.ultName,
          color: '#FEF08A',
          age: 0,
          maxAge: 1.0,
          big: true,
        });
        spawnBurst(player.x, player.y - 26, hero.auraColor, 28);
        for (const e of allEnemies) {
          if (e.curHp <= 0) continue;
          const d = Math.hypot(e.x - player.x, e.y - player.y);
          if (d < 360) {
            const ang = Math.atan2(e.y - player.y, e.x - player.x);
            dealEnemyDamage(e, atkPower * 3.9, Math.cos(ang) * 50, Math.sin(ang) * 40);
          }
        }
      } else if (act === 'ssj' && player.ki >= 40 && !player.superSaiyan) {
        player.ki -= 40;
        player.superSaiyan = true;
        player.ssjTimer = 15;
        shakeTimer = 0.36;
        spawnShockwave(player.x, player.y, '#FACC15', 180);
        spawnBurst(player.x, player.y - 30, '#FACC15', 24);
        banner = isAr ? 'تحوّل سوبر سايان! (+45% قوة وبرق!)' : 'SUPER SAIYAN AWAKENED!';
        bannerTimer = 1.8;
        if (soundRef.current) playBossRageRoarSfx(true);
      } else if (act === 'heal' && player.senzu > 0 && player.hp < player.maxHp) {
        player.senzu -= 1;
        const healAmt = Math.round(player.maxHp * 0.55);
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        spawnShockwave(player.x, player.y, '#4ADE80', 120);
        texts.push({
          x: player.x,
          y: player.y - 72,
          text: `+${healAmt} SENZU`,
          color: '#4ADE80',
          age: 0,
          maxAge: 0.9,
        });
        spawnBurst(player.x, player.y - 22, '#4ADE80', 14);
        if (soundRef.current) playLevelSfx('collect', true);
      }
    };

    const distToSegment = (px: number, py: number, x1: number, y1: number, x2: number, y2: number) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1) return Math.hypot(px - x1, py - y1);
      const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
      return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
    };

    const loop = (ts: number) => {
      if (lastTs === null) lastTs = ts;
      const baseDt = Math.max(0, Math.min(0.04, (ts - lastTs) / 1000));
      const dt = baseDt * Math.max(0.25, Math.min(2, speedRef.current || 1));
      lastTs = ts;
      animTime += dt;
      sectorFrameCounter += 1;

      const curVisW = VIEW_W / camZoom;
      const curVisH = VIEW_H / camZoom;
      activeWindow = collectWindowSectors(camX, camY, curVisW, curVisH);
      allSwitches = [...zone.puzzleSwitches, ...activeWindow.sSwitches];
      allProps = [...zone.props, ...activeWindow.sProps];
      allTraps = [...zone.traps, ...activeWindow.sTraps];
      allEnemies = [...macroEnemies, ...activeWindow.sEnemies];

      if (interactCd > 0) interactCd = Math.max(0, interactCd - baseDt);
      if (player.trapHitCd > 0) player.trapHitCd = Math.max(0, player.trapHitCd - baseDt);
      if (player.frostChillTimer > 0) player.frostChillTimer = Math.max(0, player.frostChillTimer - dt);
      if (player.boostTimer > 0) player.boostTimer = Math.max(0, player.boostTimer - dt);
      if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - baseDt);
      if (bannerTimer > 0) {
        bannerTimer -= baseDt;
        if (bannerTimer <= 0 && !player.dead) banner = '';
      }

      if (hitStop > 0) {
        hitStop -= dt;
      } else if (!player.dead) {
        if (teleportRef.current) {
          const tp = teleportRef.current;
          teleportRef.current = null;
          player.x = tp.x;
          player.y = tp.y;
          player.hp = player.maxHp;
          player.stamina = 100;
          player.ki = 100;
          player.senzu = player.maxSenzu;
          spawnShockwave(player.x, player.y, '#FACC15', 160);
          spawnBurst(player.x, player.y - 24, '#FEF08A', 22);
          banner = isAr ? `تم الانتقال إلى ${tp.label}` : `Teleported to ${tp.label}`;
          bannerTimer = 1.9;
          if (soundRef.current) playLevelSfx('collect', true);
        }

        const w = getDbzWeapon(progressRef.current.equippedWeapon);
        const keys = keysRef.current;
        const mx = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
        const my = (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0);
        const moving = mx !== 0 || my !== 0;

        let inPoison = false;
        if (!nimbusRef.current) {
          for (const tr of allTraps) {
            if (tr.kind === 'poison_pool' && Math.hypot(player.x - tr.x, player.y - tr.y) < tr.radius) {
              inPoison = true;
              break;
            }
          }
        }

        if (player.boostTimer > 0) {
          player.x += Math.cos(player.boostAngle) * 1850 * dt;
          player.y += Math.sin(player.boostAngle) * 1850 * dt;
          if (Math.random() < 0.55) spawnBurst(player.x, player.y, '#38BDF8', 1);
        } else if (player.rollTimer > 0) {
          player.rollTimer = Math.max(0, player.rollTimer - dt);
          player.x += player.rollDx * 580 * dt;
          player.y += player.rollDy * 510 * dt;
        } else if (moving) {
          const len = Math.hypot(mx, my);
          // Flying Nimbus flies fast across the 84000x60000 world!
          const nimbusMult = nimbusRef.current ? 3.65 : 1;
          const slowMult = inPoison ? 0.62 : player.frostChillTimer > 0 ? 0.72 : 1;
          const sp = (hero.baseSpeed + w.speedBonus) * (player.superSaiyan ? 1.25 : 1) * nimbusMult * slowMult;
          const nx = mx / len;
          const ny = my / len;
          player.x += nx * sp * dt;
          player.y += ny * sp * dt;
          player.facingAngle = Math.atan2(ny, nx);
          if (nimbusRef.current && Math.random() < 0.5) {
            particles.push({
              x: player.x - nx * 24 + (Math.random() - 0.5) * 18,
              y: player.y + 4 + (Math.random() - 0.5) * 10,
              vx: -nx * 40,
              vy: -ny * 20,
              r: 3 + Math.random() * 4,
              color: '#FEF08A',
              age: 0,
              maxAge: 0.4,
            });
          }
        }

        player.x = Math.max(48, Math.min(zone.width - 48, player.x));
        player.y = Math.max(54, Math.min(zone.height - 42, player.y));

        if (zone.districts) {
          let bestD = Infinity;
          let label = '';
          for (const d of zone.districts) {
            const dist = Math.hypot(d.x - player.x, d.y - player.y);
            if (dist < bestD) {
              bestD = dist;
              label = isAr ? d.nameAr : d.name;
            }
          }
          if (label && label !== currentDistrict) {
            currentDistrict = label;
          }
        }

        // Highway Ki Boost Pads
        for (const bp of zone.boostPads) {
          if (player.boostTimer <= 0 && Math.hypot(player.x - bp.x, player.y - bp.y) < bp.radius + 20) {
            player.boostTimer = 0.65;
            player.boostAngle = bp.angle;
            player.facingAngle = bp.angle;
            spawnShockwave(bp.x, bp.y, '#38BDF8', 130);
            if (soundRef.current) playLevelSfx('jump', true);
          }
        }

        // Puzzles: Pressure plates, Torches & Rune Dials [E] prompts
        let contextHint = '';
        for (const sw of allSwitches) {
          const d = Math.hypot(player.x - sw.x, player.y - sw.y);
          if (sw.kind === 'plate' && d < sw.radius + 22) {
            activateSwitch(sw.id, sw.x, sw.y, sw.vaultId);
          } else if (sw.kind === 'torch' && !activatedSwitchIds.includes(sw.id) && d < 90) {
            contextHint = isAr ? '[E] أشعل الشعلة لإلغاء القفل' : '[E] Light Dragon Torch';
            if ((keys['KeyE'] || virtualActionRef.current === 'interact') && interactCd <= 0) {
              interactCd = 0.4;
              activateSwitch(sw.id, sw.x, sw.y, sw.vaultId);
            }
          } else if (sw.kind === 'rune_dial' && !activatedSwitchIds.includes(sw.id) && d < 90) {
            contextHint = isAr ? '[E] أو [J] تدوير القرص السحري' : '[E] or [J] Align Rune Dial';
            if ((keys['KeyE'] || virtualActionRef.current === 'interact') && interactCd <= 0) {
              interactCd = 0.4;
              activateSwitch(sw.id, sw.x, sw.y, sw.vaultId);
            }
          }
        }

        // Traps (9 types: spikes, fire_jet, saw, laser, poison_pool, boulder, frost_rune, lightning_pylon, pendulum_axe)
        for (const tr of allTraps) {
          const dOrigin = Math.hypot(player.x - tr.x, player.y - tr.y);
          if (dOrigin > 520) continue;
          const st = getTrapWorldState(tr, animTime);
          if (player.trapHitCd <= 0 && st.active) {
            let hit = false;
            if (tr.kind === 'laser') {
              const len = tr.length ?? 180;
              const x1 = tr.x - Math.cos(st.angle) * len;
              const y1 = tr.y - Math.sin(st.angle) * len;
              const x2 = tr.x + Math.cos(st.angle) * len;
              const y2 = tr.y + Math.sin(st.angle) * len;
              hit = distToSegment(player.x, player.y, x1, y1, x2, y2) < 22;
            } else if (tr.kind === 'poison_pool') {
              hit = !nimbusRef.current && Math.hypot(player.x - tr.x, player.y - tr.y) < tr.radius;
            } else {
              hit = Math.hypot(player.x - st.x, player.y - st.y) < tr.radius + 14;
            }
            if (hit) {
              player.trapHitCd = tr.kind === 'poison_pool' ? 0.85 : 0.7;
              if (tr.kind === 'frost_rune') player.frostChillTimer = 2.4;
              damagePlayer(tr.damage);
            }
          }
        }

        // Story NPCs interaction!
        const zoneMetCount = zone.npcs.filter((n) => progressRef.current.metNpcs.includes(n.id)).length;
        const eastPortalUnlocked = zoneMetCount >= zone.npcs.length;
        for (const npc of zone.npcs) {
          const d = Math.hypot(player.x - npc.x, player.y - npc.y);
          if (d < 98) {
            const met = progressRef.current.metNpcs.includes(npc.id);
            contextHint = met
              ? (isAr ? `[E] تحدث مع ${npc.nameAr}` : `[E] Talk to ${npc.name}`)
              : (isAr ? `[E] قابل ${npc.nameAr} (مطلوب لفتح البوابة!)` : `[E] Meet ${npc.name} (Required for Portal!)`);
            if ((keys['KeyE'] || virtualActionRef.current === 'interact') && interactCd <= 0) {
              interactCd = 0.65;
              meetNpc(npc);
            }
          }
        }

        // Solid props, chests, vaults, shrines, portals (distance-culled)
        for (const prop of allProps) {
          const dx = player.x - prop.x;
          const dy = player.y - prop.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 340) continue;

          if (prop.solid && dist < prop.radius + 18 && dist > 0.01) {
            const push = prop.radius + 18 - dist;
            player.x += (dx / dist) * push;
            player.y += (dy / dist) * push;
          }
          if (prop.kind === 'chest' && dist < prop.radius + 48) {
            const locked = Boolean(prop.sealedByPuzzle && (!prop.label || !unlockedVaultIds.includes(prop.label)));
            if (!locked && !progressRef.current.openedChests.includes(prop.id)) {
              const isVault = Boolean(prop.sealedByPuzzle);
              onProgressRef.current((prev) => ({
                ...prev,
                zeni: prev.zeni + (isVault ? 420 : 160),
                atkBonus: prev.atkBonus + (isVault ? 12 : 4),
                hpBonus: prev.hpBonus + (isVault ? 45 : 20),
                maxSenzu: isVault ? Math.min(6, prev.maxSenzu + 1) : prev.maxSenzu,
                openedChests: [...prev.openedChests, prop.id],
              }));
              if (isVault) player.maxSenzu = Math.min(6, player.maxSenzu + 1);
              spawnShockwave(prop.x, prop.y, '#FACC15', isVault ? 140 : 80);
              texts.push({
                x: prop.x,
                y: prop.y - 46,
                text: isVault
                  ? (isAr ? 'خزنة أسطورية! +420 زيني · +12 هجوم!' : 'VAULT! +420 Zeni · +12 ATK!')
                  : (isAr ? '+160 زيني · +4 هجوم!' : '+160 Zeni · +4 ATK!'),
                color: '#FDE047',
                age: 0,
                maxAge: 1.6,
                big: true,
              });
              spawnBurst(prop.x, prop.y - 16, '#FACC15', isVault ? 24 : 16);
              if (soundRef.current) playLevelSfx('collect', true);
            }
          }
          if (prop.kind === 'shrine' && dist < 90) {
            contextHint = isAr ? '[E] استعادة الصحة والكي والسينزو' : '[E] Rest at Site of Grace';
            if ((keys['KeyE'] || virtualActionRef.current === 'interact') && interactCd <= 0) {
              interactCd = 0.8;
              player.hp = player.maxHp;
              player.stamina = 100;
              player.ki = 100;
              player.senzu = player.maxSenzu;
              spawnShockwave(prop.x, prop.y, '#FEF08A', 130);
              banner = isAr ? 'تم استعادة الصحة والكي والسينزو!' : 'GRACE RESTORED';
              bannerTimer = 1.6;
              spawnBurst(prop.x, prop.y - 30, '#FDE047', 18);
              if (soundRef.current) playLevelSfx('collect', true);
            }
          }
          if (prop.kind === 'portal' && prop.targetZone && dist < 100) {
            const isEast = prop.x > zone.width * 0.5;
            if (isEast && !eastPortalUnlocked) {
              contextHint = isAr
                ? `البوابة مقفلة! قابل جميع الشخصيات أولاً (${zoneMetCount}/${zone.npcs.length})`
                : `Portal sealed! Meet all NPCs first (${zoneMetCount}/${zone.npcs.length})`;
              if ((keys['KeyE'] || virtualActionRef.current === 'interact') && interactCd <= 0) {
                interactCd = 0.8;
                const missing = zone.npcs.find((n) => !progressRef.current.metNpcs.includes(n.id));
                if (missing) {
                  setWaypoint({ x: missing.x, y: missing.y });
                  banner = isAr
                    ? `تم وضع علامة توجيه نحو ${missing.nameAr}!`
                    : `Waypoint set to ${missing.name}!`;
                  bannerTimer = 2.6;
                }
              }
            } else {
              contextHint = isAr
                ? `[E] عبور بوابة ${prop.label || prop.targetZone}`
                : `[E] Enter Portal to ${prop.label || prop.targetZone}`;
              if (keys['KeyE'] || keys['Enter'] || virtualActionRef.current === 'interact') {
                onEnterZoneRef.current(prop.targetZone);
                return;
              }
            }
          }
        }

        // Collectible Dragon Balls
        for (const ball of zone.dragonBalls) {
          if (isBallCollected(ball.key, ball.stars, progressRef.current)) continue;
          if (Math.hypot(player.x - ball.x, player.y - ball.y) < 62) {
            const reqTotal = getRequiredBallsTotal(progressRef.current.targetWorlds);
            let willWin = false;
            onProgressRef.current((prev) => {
              const nextKeys = prev.collectedBallKeys.includes(ball.key)
                ? prev.collectedBallKeys
                : [...prev.collectedBallKeys, ball.key];
              const nextStars = prev.collectedBalls.includes(ball.stars)
                ? prev.collectedBalls
                : [...prev.collectedBalls, ball.stars];
              const totalCount =
                nextKeys.length > 0 ? nextKeys.length : prev.targetWorlds === 4 ? nextStars.length : 0;
              if (totalCount >= reqTotal) willWin = true;
              return {
                ...prev,
                collectedBallKeys: nextKeys,
                collectedBalls: nextStars,
                zeni: prev.zeni + 220,
                atkBonus: prev.atkBonus + 6,
              };
            });
            spawnShockwave(ball.x, ball.y, '#FACC15', 140);
            banner = isAr
              ? `أحسنت! حصلت على كرة التنين ★${ball.stars}! (+6 هجوم)`
              : `DRAGON BALL ★${ball.stars} COLLECTED! (+6 ATK)`;
            bannerTimer = 2.8;
            spawnBurst(ball.x, ball.y - 16, '#FACC15', 24);
            if (soundRef.current) playLevelSfx('collect', true);

            const anticipatedTotal = countCollectedBalls(progressRef.current) + 1;
            if ((willWin || anticipatedTotal >= reqTotal) && !victoryTriggeredRef.current) {
              victoryTriggeredRef.current = true;
              if (soundRef.current) playBossRageRoarSfx(true);
              setShowVictory(true);
            }
          }
        }

        player.stamina = Math.min(100, player.stamina + 30 * dt);
        player.ki = Math.min(100, player.ki + 7 * dt);
        if (player.attackTimer > 0) player.attackTimer = Math.max(0, player.attackTimer - dt);
        if (player.attackCd > 0) player.attackCd = Math.max(0, player.attackCd - dt);
        if (player.energyCd > 0) player.energyCd = Math.max(0, player.energyCd - dt);
        if (player.kiPoseTimer > 0) {
          player.kiPoseTimer = Math.max(0, player.kiPoseTimer - dt);
          if (player.kiPoseTimer <= 0) player.kiPose = 'none';
        }
        if (player.energyReset > 0) {
          player.energyReset -= dt;
          if (player.energyReset <= 0) player.energyStep = 0;
        }
        if (player.flashTimer > 0) player.flashTimer = Math.max(0, player.flashTimer - dt);
        if (player.comboReset > 0) {
          player.comboReset -= dt;
          if (player.comboReset <= 0) player.comboStep = 0;
        }
        if (player.superSaiyan) {
          player.ssjTimer -= dt;
          if (player.ssjTimer <= 0) player.superSaiyan = false;
        }
        if (player.kiPose === 'dash') {
          player.afterimageTick += dt;
          if (player.afterimageTick >= 0.035) {
            player.afterimageTick = 0;
            afterimages.push({ x: player.x, y: player.y, facingAngle: player.facingAngle, alpha: 0.9 });
          }
        }
        afterimages = afterimages
          .map((img) => ({ ...img, alpha: img.alpha - dt * 3.8 }))
          .filter((img) => img.alpha > 0.04);

        const va = virtualActionRef.current;
        if (va && va !== 'interact') {
          performAction(va);
          virtualActionRef.current = null;
        } else if (keys['KeyJ'] || keys['KeyF']) performAction('attack');
        else if (keys['Space'] || keys['ShiftLeft']) performAction('roll');
        else if (keys['KeyK']) performAction('beam');
        else if (keys['KeyL'] || keys['KeyT']) performAction('ult');
        else if (keys['KeyQ'] || keys['KeyU']) performAction('ssj');
        else if (keys['KeyH'] || keys['KeyR']) performAction('heal');
        if (va === 'interact') virtualActionRef.current = null;

        // Clean dead macro enemies
        for (let i = macroEnemies.length - 1; i >= 0; i--) {
          if (macroEnemies[i].curHp <= 0) macroEnemies.splice(i, 1);
        }

        // Enemy, LOTR Titan & Boss AI
        for (const e of allEnemies) {
          if (e.curHp <= 0) continue;
          const dx = player.x - e.x;
          const dy = player.y - e.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 1050 && !e.isBoss) continue;

          if (e.flashTimer > 0) e.flashTimer = Math.max(0, e.flashTimer - dt);
          if (e.telegraphTimer > 0) {
            e.telegraphTimer -= dt;
            if (e.telegraphTimer <= 0) {
              spawnBurst(e.telegraphX, e.telegraphY, '#EF4444', e.isTitan ? 18 : 14);
              spawnShockwave(e.telegraphX, e.telegraphY, '#EF4444', e.telegraphR);
              shakeTimer = Math.max(shakeTimer, e.isTitan ? 0.28 : 0.2);
              if (Math.hypot(player.x - e.telegraphX, player.y - e.telegraphY) < e.telegraphR + 14) {
                damagePlayer(e.atk * (e.enraged ? 1.35 : 1));
              }
            }
            continue;
          }

          const aggroRange = e.isBoss ? 720 : e.isTitan ? 560 : 440;
          if (dist < aggroRange) {
            e.attackCd -= dt;
            const speedMult = e.enraged ? 1.35 : 1;
            const desiredDist = e.kind === 'mecha_sniper' ? 230 : e.radius + 36;
            if (dist > desiredDist) {
              e.x += (dx / dist) * e.speed * speedMult * dt;
              e.y += (dy / dist) * e.speed * speedMult * dt;
            }
            const strikeRange = e.kind === 'mecha_sniper' ? 400 : e.isBoss ? 270 : e.isTitan ? 225 : 165;
            if (e.attackCd <= 0 && dist < strikeRange) {
              e.attackCd = e.isBoss
                ? (e.enraged ? 1.25 : 1.85)
                : e.isTitan
                  ? (e.enraged ? 1.45 : 1.95)
                  : e.kind === 'mecha_sniper'
                    ? 1.65
                    : 2.1;
              if (
                e.isBoss ||
                e.isTitan ||
                e.kind === 'namek_golem' ||
                e.kind === 'dino_beast' ||
                (e.kind !== 'mecha_sniper' && Math.random() < 0.42)
              ) {
                e.telegraphTimer = e.enraged ? 0.55 : 0.78;
                e.telegraphX = player.x;
                e.telegraphY = player.y;
              } else {
                const a = Math.atan2(dy, dx);
                const ps = e.kind === 'mecha_sniper' ? 420 : 320;
                projectiles.push({
                  x: e.x,
                  y: e.y - 22,
                  vx: Math.cos(a) * ps,
                  vy: Math.sin(a) * ps,
                  radius: 10,
                  color: e.accentColor,
                  fromPlayer: false,
                  dmg: e.atk,
                  age: 0,
                  maxAge: 2.2,
                });
              }
            }
          }
        }

        // Projectile collisions (enemies + crystal, totem & obelisk puzzle switches!)
        projectiles = projectiles
          .map((pr) => ({
            ...pr,
            x: pr.x + pr.vx * dt,
            y: pr.y + pr.vy * dt,
            age: pr.age + dt,
          }))
          .filter((pr) => {
            if (pr.age >= pr.maxAge) return false;
            if (pr.fromPlayer) {
              for (const sw of allSwitches) {
                if (sw.kind !== 'crystal' && sw.kind !== 'totem' && sw.kind !== 'obelisk') continue;
                if (Math.hypot(sw.x - pr.x, sw.y - 22 - pr.y) < pr.radius + sw.radius + 16) {
                  activateSwitch(sw.id, sw.x, sw.y, sw.vaultId);
                  return false;
                }
              }
              for (const e of allEnemies) {
                if (e.curHp <= 0) continue;
                if (Math.hypot(e.x - pr.x, e.y - 26 - pr.y) < pr.radius + e.radius + 10) {
                  const ang = Math.atan2(pr.vy, pr.vx);
                  if (pr.isUlt) {
                    for (const oe of allEnemies) {
                      if (oe.curHp <= 0) continue;
                      const d = Math.hypot(oe.x - pr.x, oe.y - 26 - pr.y);
                      if (d < 104 + oe.radius) {
                        const oa = Math.atan2(oe.y - 26 - pr.y, oe.x - pr.x);
                        dealEnemyDamage(oe, pr.dmg, Math.cos(oa) * 34, Math.sin(oa) * 26);
                      }
                    }
                    spawnShockwave(pr.x, pr.y, pr.color, 118);
                    spawnBurst(pr.x, pr.y, pr.color, 20);
                    shakeTimer = Math.max(shakeTimer, 0.16);
                    if (soundRef.current) playExplosionSfx(true);
                  } else {
                    dealEnemyDamage(e, pr.dmg, Math.cos(ang) * 16, Math.sin(ang) * 12);
                    spawnBurst(pr.x, pr.y, pr.color, 9);
                  }
                  return false;
                }
              }
            } else if (Math.hypot(player.x - pr.x, player.y - 22 - pr.y) < pr.radius + 20) {
              damagePlayer(pr.dmg);
              return false;
            }
            return true;
          });

        beams = beams.map((b) => ({ ...b, age: b.age + dt })).filter((b) => b.age < b.maxAge);
        shockwaves = shockwaves.map((sw) => ({ ...sw, age: sw.age + dt })).filter((sw) => sw.age < sw.maxAge);
        texts = texts.map((tx) => ({ ...tx, y: tx.y - 26 * dt, age: tx.age + dt })).filter((tx) => tx.age < tx.maxAge);
        particles = particles.map((pt) => ({ ...pt, x: pt.x + pt.vx * dt, y: pt.y + pt.vy * dt, age: pt.age + dt })).filter((pt) => pt.age < pt.maxAge);

        hudTick += 1;
        if (hudTick === 1 || hudTick % 4 === 0) {
          const boss = allEnemies.find((e) => e.isBoss);
          const remBalls = zone.dragonBalls.filter((b) => !isBallCollected(b.key, b.stars, progressRef.current));
          setHud({
            hp: player.hp,
            maxHp: player.maxHp,
            stamina: Math.round(player.stamina),
            ki: Math.round(player.ki),
            senzu: player.senzu,
            maxSenzu: player.maxSenzu,
            superSaiyan: player.superSaiyan,
            nimbus: nimbusRef.current,
            bossName: boss ? (isAr ? boss.nameAr : boss.name) : '',
            bossHp: boss ? Math.max(0, boss.curHp) : 0,
            bossMaxHp: boss ? boss.maxHp : 0,
            bossEnraged: Boolean(boss?.enraged),
            banner,
            dead: player.dead,
            contextHint,
            puzzleDoneCount: activatedSwitchIds.length,
            puzzleTotalCount: allSwitches.length,
            npcMetCount: zoneMetCount,
            npcTotalCount: zone.npcs.length,
            districtLabel: currentDistrict,
            ballsRemainingInZone: remBalls.length,
          });
        }
      }

      // === ZELDA SMART WIDE CAMERA ===
      const camSpec = CAMERA_OPTIONS.find((c) => c.id === progressRef.current.cameraMode) ?? CAMERA_OPTIONS[0];
      let focusX = player.x + Math.cos(player.facingAngle) * (nimbusRef.current ? 120 : 58);
      let focusY = player.y + Math.sin(player.facingAngle) * (nimbusRef.current ? 72 : 32);
      let targetZoom = nimbusRef.current ? Math.min(camSpec.zoom, 0.58) : camSpec.zoom;

      const boss = allEnemies.find((e) => e.isBoss);
      if (boss && Math.hypot(boss.x - player.x, boss.y - player.y) < 700) {
        focusX = player.x * 0.62 + boss.x * 0.38;
        focusY = player.y * 0.62 + boss.y * 0.38;
        if (camSpec.id === 'zelda_wide') targetZoom = 0.68;
      }

      camZoom += (targetZoom - camZoom) * Math.min(1, baseDt * 4.5);
      const visW = VIEW_W / camZoom;
      const visH = VIEW_H / camZoom;
      const targetCamX = Math.max(-40, Math.min(zone.width - visW + 40, focusX - visW * 0.5));
      const targetCamY = Math.max(-40, Math.min(zone.height - visH + 80, focusY - visH * 0.52));
      camX += (targetCamX - camX) * Math.min(1, baseDt * 6);
      camY += (targetCamY - camY) * Math.min(1, baseDt * 6);

      // Render
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;

      const skyGrad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      skyGrad.addColorStop(0, zone.skyTop);
      skyGrad.addColorStop(1, '#090D16');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      ctx.save();
      if (shakeTimer > 0) {
        const m = Math.min(12, shakeTimer * 36);
        ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m * 0.8);
      }

      ctx.scale(camZoom, camZoom);
      ctx.translate(-camX, -camY);

      const cullPad = 300;
      const inView = (wx: number, wy: number) =>
        wx >= camX - cullPad &&
        wx <= camX + visW + cullPad &&
        wy >= camY - cullPad &&
        wy <= camY + visH + cullPad;

      // 1. Viewport-culled 84000x60000 terrain & highways
      drawDbz25dTerrain(ctx, zone, animTime, camX, camY, visW, visH);

      // 2. Pools & Ki Boost Pads
      for (const prop of allProps) {
        if (prop.kind === 'pool' && inView(prop.x, prop.y)) {
          drawDbzWorldProp(ctx, prop, zone, animTime, false, false, isAr);
        }
      }
      for (const bp of zone.boostPads) {
        if (inView(bp.x, bp.y)) drawDbzBoostPad25d(ctx, bp, animTime);
      }

      // 3. Puzzle layer & traps (culled)
      drawDbzPuzzleLayer(ctx, allSwitches, allProps, activatedSwitchIds, unlockedVaultIds, animTime, isAr, camX, camY, visW, visH);
      for (const tr of allTraps) {
        if (inView(tr.x, tr.y)) drawDbzTrap25d(ctx, tr, animTime);
      }

      // 4. Depth-sorted visible props, NPCs, Dragon Balls, enemies & hero
      const remainingBalls = zone.dragonBalls.filter(
        (b) => !isBallCollected(b.key, b.stars, progressRef.current)
      );
      const zoneMetCount = zone.npcs.filter((n) => progressRef.current.metNpcs.includes(n.id)).length;
      const eastPortalUnlocked = zoneMetCount >= zone.npcs.length;

      const drawables: { y: number; draw: () => void }[] = [];
      for (const prop of allProps) {
        if (prop.kind === 'pool' || !inView(prop.x, prop.y)) continue;
        const opened = progressRef.current.openedChests.includes(prop.id);
        const locked =
          prop.kind === 'portal'
            ? prop.x > zone.width * 0.5 && !eastPortalUnlocked
            : Boolean(prop.sealedByPuzzle && (!prop.label || !unlockedVaultIds.includes(prop.label)));
        drawables.push({
          y: prop.y,
          draw: () =>
            drawDbzWorldProp(ctx, prop, zone, animTime, opened, locked, isAr, zoneMetCount, zone.npcs.length),
        });
      }
      for (const npc of zone.npcs) {
        if (!inView(npc.x, npc.y)) continue;
        const met = progressRef.current.metNpcs.includes(npc.id);
        drawables.push({ y: npc.y, draw: () => drawDbzNpc25d(ctx, npc, met, animTime, isAr) });
      }
      for (const ball of remainingBalls) {
        if (!inView(ball.x, ball.y)) continue;
        drawables.push({ y: ball.y, draw: () => drawDragonBallOrb(ctx, ball, animTime, isAr) });
      }
      for (const e of allEnemies) {
        if (!inView(e.x, e.y)) continue;
        drawables.push({ y: e.y, draw: () => drawDbzEnemy25d(ctx, e, animTime) });
      }
      const wObj = getDbzWeapon(progressRef.current.equippedWeapon);
      drawables.push({
        y: player.y,
        draw: () =>
          drawDbzHero25d(ctx, hero, wObj, {
            x: player.x,
            y: player.y,
            facingAngle: player.facingAngle,
            moving:
              Math.abs((keysRef.current['KeyD'] || keysRef.current['ArrowRight'] ? 1 : 0) - (keysRef.current['KeyA'] || keysRef.current['ArrowLeft'] ? 1 : 0)) > 0 ||
              Math.abs((keysRef.current['KeyS'] || keysRef.current['ArrowDown'] ? 1 : 0) - (keysRef.current['KeyW'] || keysRef.current['ArrowUp'] ? 1 : 0)) > 0,
            rolling: player.rollTimer > 0,
            rollTimer: player.rollTimer,
            attackTimer: player.attackTimer,
            comboStep: player.comboStep,
            superSaiyan: player.superSaiyan,
            nimbus: nimbusRef.current,
            flashTimer: player.flashTimer,
            animTime,
            kiPose: player.kiPose,
            kiPoseTimer: player.kiPoseTimer,
            kiHandSide: player.kiHandSide,
            afterimages,
          }),
      });
      drawables.sort((a, b) => a.y - b.y);
      for (const item of drawables) item.draw();

      // Shockwaves, beams, projectiles, particles, damage numbers
      for (const sw of shockwaves) {
        if (!inView(sw.x, sw.y)) continue;
        const p = sw.age / sw.maxAge;
        const rad = Math.max(4, sw.maxRadius * p);
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = Math.max(1.5, 10 * (1 - p));
        ctx.beginPath();
        ctx.ellipse(sw.x, sw.y, rad, rad * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const b of beams) drawDbzBeam25d(ctx, b, animTime);
      for (const pr of projectiles) {
        if (!inView(pr.x, pr.y)) continue;
        const ang = Math.atan2(pr.vy, pr.vx);
        ctx.save();
        ctx.translate(pr.x, pr.y);
        if (pr.isDisc) {
          ctx.rotate(animTime * 28);
          ctx.strokeStyle = '#FEF08A';
          ctx.fillStyle = 'rgba(245,158,11,0.78)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 0, pr.radius * 1.4, pr.radius * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.rotate(ang);
          const tailLen = pr.isUlt ? pr.radius * 3.4 : pr.radius * 2.2;
          const tg = ctx.createLinearGradient(-tailLen, 0, pr.radius, 0);
          tg.addColorStop(0, 'rgba(255,255,255,0)');
          tg.addColorStop(1, pr.color);
          ctx.fillStyle = tg;
          ctx.beginPath();
          ctx.moveTo(-tailLen, 0);
          ctx.lineTo(0, -pr.radius * 0.85);
          ctx.lineTo(0, pr.radius * 0.85);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = pr.color;
          ctx.shadowColor = pr.color;
          ctx.shadowBlur = pr.isUlt ? 24 : 14;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(pr.radius * 0.12, 0, pr.radius * 0.52, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      for (const pt of particles) {
        if (!inView(pt.x, pt.y)) continue;
        ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.maxAge);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const tx of texts) {
        if (!inView(tx.x, tx.y)) continue;
        ctx.globalAlpha = Math.max(0, 1 - tx.age / tx.maxAge);
        ctx.font = `900 ${tx.big ? 24 : 17}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#09090B';
        ctx.lineWidth = 4;
        ctx.strokeText(tx.text, tx.x, tx.y);
        ctx.fillStyle = tx.color;
        ctx.fillText(tx.text, tx.x, tx.y);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // Dynamic Weather + Light Shafts
      drawDbzAmbientMotes(ctx, VIEW_W, VIEW_H, animTime, zone.accentColor, zone.weather);

      // Edge Radar Pointers
      const wp = waypointRef.current;
      if (wp) {
        const wd = Math.hypot(wp.x - player.x, wp.y - player.y);
        if (wd < 85) {
          waypointRef.current = null;
          setWaypoint(null);
        } else {
          drawDragonRadarPointer(
            ctx,
            wp.x,
            wp.y,
            camX,
            camY,
            camZoom,
            VIEW_W,
            VIEW_H,
            isAr ? `العلامة (${Math.round(wd / 10)}م)` : `Pin (${Math.round(wd / 10)}m)`,
            '#38BDF8'
          );
        }
      } else {
        const nextNpc = zone.npcs.find((n) => !progressRef.current.metNpcs.includes(n.id));
        if (nextNpc) {
          const nd = Math.hypot(nextNpc.x - player.x, nextNpc.y - player.y);
          drawDragonRadarPointer(
            ctx,
            nextNpc.x,
            nextNpc.y,
            camX,
            camY,
            camZoom,
            VIEW_W,
            VIEW_H,
            isAr ? `قابل ${nextNpc.nameAr} (${Math.round(nd / 10)}م)` : `${nextNpc.name} (${Math.round(nd / 10)}m)`,
            '#F472B6'
          );
        }
      }
      if (remainingBalls.length > 0) {
        let nearest = remainingBalls[0];
        let bestD = Math.hypot(nearest.x - player.x, nearest.y - player.y);
        for (const b of remainingBalls) {
          const d = Math.hypot(b.x - player.x, b.y - player.y);
          if (d < bestD) {
            bestD = d;
            nearest = b;
          }
        }
        drawDragonRadarPointer(
          ctx,
          nearest.x,
          nearest.y,
          camX,
          camY,
          camZoom,
          VIEW_W,
          VIEW_H,
          isAr ? `كرة ★${nearest.stars} (${Math.round(bestD / 10)}م)` : `★${nearest.stars} (${Math.round(bestD / 10)}m)`,
          '#FACC15'
        );
      }

      if (hudTick % 6 === 0) {
        setMapSnap({
          x: player.x,
          y: player.y,
          facing: player.facingAngle,
          activatedSwitches: [...activatedSwitchIds],
          bossAlive: macroEnemies.some((e) => e.isBoss),
        });
      }

      drawDbzMinimap(
        ctx,
        zone,
        player.x,
        player.y,
        player.facingAngle,
        allEnemies,
        remainingBalls,
        allSwitches,
        activatedSwitchIds,
        progressRef.current.metNpcs,
        wp,
        VIEW_W,
        isAr
      );

      const vig = ctx.createRadialGradient(VIEW_W * 0.5, VIEW_H * 0.5, VIEW_W * 0.36, VIEW_W * 0.5, VIEW_H * 0.5, VIEW_W * 0.68);
      vig.addColorStop(0, 'rgba(0,0,0,0)');
      vig.addColorStop(1, 'rgba(4,6,14,0.32)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [hero, isAr, runNonce, zone]);

  const hpPct = Math.max(0, Math.min(100, Math.round((hud.hp / Math.max(1, hud.maxHp)) * 100)));
  const bossPct = Math.max(0, Math.min(100, Math.round((hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)));

  return (
    <div className="space-y-3">
      {/* Top Bar */}
      <div className="rounded-xl bg-[#111521] border border-[#1E2536] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1E2536] hover:bg-[#2D3750] text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isAr ? 'القائمة' : 'Menu'}</span>
          </button>
          <div>
            <div className="text-[11px] text-[#FACC15] font-semibold">
              {isAr
                ? `${hero.nameAr} · م.${progress.level} · العالم ${zone.worldIndex}/${progress.targetWorlds} · شخصيات ${hud.npcMetCount}/${hud.npcTotalCount} · كرات ${collectedBallsTotal}/${requiredBallsTotal}`
                : `${hero.name} · Lv.${progress.level} · W${zone.worldIndex}/${progress.targetWorlds} · NPCs ${hud.npcMetCount}/${hud.npcTotalCount} · Balls ${collectedBallsTotal}/${requiredBallsTotal}`}
            </div>
            <h2 className="text-sm font-bold text-white">
              {isAr ? zone.nameAr : zone.name}
              {hud.districtLabel && <span className="text-xs font-normal text-[#94A3B8]"> — {hud.districtLabel}</span>}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              nimbusRef.current = !nimbusRef.current;
              setNimbusUi(nimbusRef.current);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap ${
              nimbusUi
                ? 'bg-[#CA8A04] border-[#FEF08A] text-[#090D16]'
                : 'bg-[#090D16] border-[#FACC15]/50 text-[#FEF08A]'
            }`}
          >
            <Cloud className="w-3.5 h-3.5" />
            <span>{isAr ? 'الغيمة [V]' : 'Nimbus [V]'}</span>
          </button>
          <div className="flex items-center gap-1">
            <Camera className="w-3.5 h-3.5 text-[#FACC15]" />
            {CAMERA_OPTIONS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onProgressPatch((p) => ({ ...p, cameraMode: cam.id }))}
                className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
                  progress.cameraMode === cam.id
                    ? 'bg-[#CA8A04] border-[#FACC15] text-[#090D16]'
                    : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8]'
                }`}
              >
                {isAr ? cam.labelAr : cam.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-[#38BDF8]" />
            {SF_SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => onGameSpeedChange(opt.value)}
                className={`px-2 py-1 rounded text-[10px] font-code font-bold border cursor-pointer whitespace-nowrap ${
                  Math.abs(gameSpeed - opt.value) < 0.01
                    ? 'bg-[#0284C7] border-[#38BDF8] text-white'
                    : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            {SF_DIFFICULTY_OPTIONS.map((spec) => (
              <button
                key={spec.id}
                type="button"
                onClick={() => onDifficultyChange(spec.id)}
                style={difficulty === spec.id ? { backgroundColor: spec.accent, color: '#090D16', borderColor: spec.accent } : undefined}
                className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer whitespace-nowrap ${
                  difficulty === spec.id ? '' : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8]'
                }`}
              >
                {isAr ? spec.labelAr : spec.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowMap((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#854D0E] hover:bg-[#A16207] text-xs font-bold text-[#FEF08A] cursor-pointer whitespace-nowrap"
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>{isAr ? 'الخريطة [M]' : 'Map [M]'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E3A8A] hover:bg-[#1D4ED8] text-xs font-bold text-white cursor-pointer whitespace-nowrap"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{isAr ? 'التعليمات' : 'Guide'}</span>
          </button>
          <button
            type="button"
            onClick={() => setSoundOn((v) => !v)}
            className="p-2 rounded-lg bg-[#1E2536] text-white cursor-pointer"
          >
            {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* 2.5D Canvas Viewport */}
      <div className="relative rounded-2xl overflow-hidden border-2 border-[#334155] bg-[#090D16] shadow-2xl">
        <canvas ref={canvasRef} width={VIEW_W} height={VIEW_H} className="w-full h-auto block" />

        {/* Top-Left Bars */}
        <div className="absolute top-3 left-3 space-y-1.5 w-56 pointer-events-none">
          <div className="h-3.5 rounded bg-[#090D16]/85 border border-[#475569] overflow-hidden">
            <div className="h-full transition-all duration-150" style={{ width: `${hpPct}%`, background: 'linear-gradient(90deg, #DC2626 0%, #EF4444 100%)' }} />
          </div>
          <div className="h-2 rounded bg-[#090D16]/85 border border-[#334155] overflow-hidden w-44">
            <div className="h-full bg-[#22C55E]" style={{ width: `${hud.stamina}%` }} />
          </div>
          <div className="h-2 rounded bg-[#090D16]/85 border border-[#334155] overflow-hidden w-40">
            <div className="h-full" style={{ width: `${hud.ki}%`, background: hud.superSaiyan ? '#FACC15' : '#38BDF8' }} />
          </div>
          <div className="text-[11px] font-bold text-[#FEF08A] drop-shadow">
            {isAr ? `سينزو: ${hud.senzu}/${hud.maxSenzu} [H] · ${activeWeapon.nameAr}` : `Senzu: ${hud.senzu}/${hud.maxSenzu} [H] · ${activeWeapon.name}`}
          </div>
        </div>

        {/* Center Banner */}
        {hud.banner && !hud.dead && !activeNpc && !showVictory && (
          <div className="absolute top-4 inset-x-0 flex justify-center pointer-events-none px-4">
            <div className="px-5 py-1.5 rounded-xl bg-[#090D16]/88 border border-[#FACC15] text-sm sm:text-base font-extrabold text-[#FEF08A] text-center max-w-lg">
              {hud.banner}
            </div>
          </div>
        )}

        {/* Context Prompt */}
        {hud.contextHint && !hud.dead && !activeNpc && !showVictory && (
          <div className="absolute bottom-20 inset-x-0 flex justify-center pointer-events-none px-3">
            <div className="px-4 py-1.5 rounded-lg bg-[#090D16]/90 border border-[#38BDF8] text-xs font-bold text-white">
              {hud.contextHint}
            </div>
          </div>
        )}

        {/* Boss Bar */}
        {hud.bossMaxHp > 0 && hud.bossHp > 0 && hud.bossName && !activeNpc && !showVictory && (
          <div className="absolute bottom-4 inset-x-10 space-y-1 pointer-events-none">
            <div className="text-xs sm:text-sm font-extrabold text-[#FEF08A] drop-shadow flex items-center justify-between">
              <span>{hud.bossName}</span>
              {hud.bossEnraged && <span className="text-[#FB7185]">{isAr ? 'المرحلة 2 الغاضبة' : 'PHASE 2'}</span>}
            </div>
            <div className="h-3.5 rounded bg-[#090D16]/90 border border-[#FACC15]/70 overflow-hidden">
              <div
                className="h-full transition-all duration-150"
                style={{
                  width: `${bossPct}%`,
                  background: hud.bossEnraged ? 'linear-gradient(90deg, #991B1B 0%, #EF4444 100%)' : 'linear-gradient(90deg, #B91C1C 0%, #DC2626 100%)',
                }}
              />
            </div>
          </div>
        )}

        {/* Story NPC Dialogue Card */}
        {activeNpc && (
          <div className="absolute bottom-4 inset-x-4 sm:inset-x-12 z-20 rounded-2xl bg-[#0F172A]/95 border-2 border-[#FACC15] p-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#FACC15]" />
                  <h4 className="text-sm sm:text-base font-extrabold text-[#FEF08A]">
                    {isAr ? activeNpc.nameAr : activeNpc.name}
                  </h4>
                  <span className="text-[11px] text-[#38BDF8]">
                    {isAr ? activeNpc.titleAr : activeNpc.title}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#E2E8F0] leading-relaxed">
                  {isAr ? activeNpc.dialogueAr : activeNpc.dialogue}
                </p>
                <div className="text-[11px] font-bold text-[#4ADE80] pt-1">
                  {isAr
                    ? `المكافأة: +${activeNpc.rewardZeni} زيني · +${activeNpc.rewardXp} خبرة${activeNpc.rewardAtk ? ` · +${activeNpc.rewardAtk} هجوم` : ''}${activeNpc.rewardHp ? ` · +${activeNpc.rewardHp} صحة` : ''}`
                    : `Reward: +${activeNpc.rewardZeni} Zeni · +${activeNpc.rewardXp} XP${activeNpc.rewardAtk ? ` · +${activeNpc.rewardAtk} ATK` : ''}${activeNpc.rewardHp ? ` · +${activeNpc.rewardHp} HP` : ''}`}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveNpc(null)}
                className="px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-xs font-bold text-white shrink-0 cursor-pointer"
              >
                {isAr ? 'حسناً [Esc]' : 'OK [Esc]'}
              </button>
            </div>
          </div>
        )}

        {/* In-Game Guide Modal */}
        {showGuide && (
          <div className="absolute inset-0 bg-[#090D16]/88 flex items-center justify-center p-4 z-20">
            <div className="rounded-2xl bg-[#111521] border border-[#FACC15]/60 max-w-xl w-full p-5 space-y-4 text-start">
              <div className="flex items-center justify-between border-b border-[#1E2536] pb-3">
                <h3 className="text-base font-extrabold text-[#FEF08A]">
                  {isAr ? 'دليل القارات الفائقة (84000×60000) — دراغون بول × أساطير العمالقة' : 'Supercontinent Guide (84000×60000)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1.5 rounded-lg bg-[#1E2536] text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ul className="space-y-2 text-xs sm:text-sm text-[#E2E8F0] leading-relaxed">
                <li>
                  <strong className="text-[#F472B6]">{isAr ? '• فتح بوابة العالم التالي:' : '• Portal Seal:'}</strong>{' '}
                  {isAr ? 'قابل الشخصيات الـ 4 المعلّمة بـ (!) الوردي بالضغط على [E] لفتح البوابة الشرقية نحو العالم التالي.' : 'Meet all 4 (!) pink NPCs with [E] to unseal the East Portal to the next realm.'}
                </li>
                <li>
                  <strong className="text-[#FACC15]">{isAr ? '• الغيمة الطائرة السريعة [V]:' : '• High-Speed Nimbus [V]:'}</strong>{' '}
                  {isAr ? 'اضغط [V] للتحليق بسرعة فائقة (3.65×) عبر القارات الضخمة، واستخدم منصات التسريع على الطرق.' : 'Toggle [V] for 3.65× supersonic Nimbus flight and ride highway boost pads.'}
                </li>
                <li>
                  <strong className="text-[#FB923C]">{isAr ? '• عمالقة لورد أوف ذا رينغز الجبابرة:' : '• Colossal Titans:'}</strong>{' '}
                  {isAr ? 'احذر من عمالقة بالروغ النارية، غيلان الحرب المدرعة، تنانين الظلال، وعمالقة الأشجار الحديدية! هزيمتهم تمنحك +3 هجوم دائم!' : 'Face Shadowflame Balrogs, Armored War Trolls, Fell Wyverns & Ironwood Ents (+3 permanent ATK!).'}
                </li>
                <li>
                  <strong className="text-[#4ADE80]">{isAr ? '• 6 أنواع من الألغاز السرية:' : '• 6 Puzzle Types:'}</strong>{' '}
                  {isAr ? 'ألواح ضغط، بلورات زرقاء، طوطم كي، مشاعل نار، أقراص أحرف سحرية [E/J]، ومسلات رونية تشحن بالـ Ki [Space/K]!' : 'Plates, crystals, Ki totems, torches, Rune Dials [E/J], and Runic Obelisks [Space/K].'}
                </li>
                <li>
                  <strong className="text-[#38BDF8]">{isAr ? '• 9 أنواع فخاخ وخريطة 6× [M]:' : '• 9 Traps & 6× Zoomable Map [M]:'}</strong>{' '}
                  {isAr ? 'أشواك، لهب، مناشير، ليزر، سموم، صخور متدحرجة، تعويذات الصقيع، أبراج الصواعق، وفؤوس البندول — و24 مزاراً للانتقال السريع.' : 'Spikes, jets, saws, lasers, poison, boulders, frost runes, lightning pylons & pendulum axes — plus 24 shrines.'}
                </li>
              </ul>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-bold cursor-pointer"
              >
                {isAr ? 'فهمت — العودة للعب' : 'Got It — Back to Game'}
              </button>
            </div>
          </div>
        )}

        {/* Full Zoomable World Map [M] */}
        {showMap && (
          <DbzWorldMapModal
            language={language}
            zone={zone}
            targetWorlds={progress.targetWorlds}
            playerX={mapSnap.x}
            playerY={mapSnap.y}
            playerFacing={mapSnap.facing}
            collectedBalls={progress.collectedBalls}
            collectedBallKeys={progress.collectedBallKeys}
            openedChests={progress.openedChests}
            activatedSwitches={mapSnap.activatedSwitches}
            metNpcs={progress.metNpcs}
            bossAlive={mapSnap.bossAlive}
            waypoint={waypoint}
            onSetWaypoint={setWaypoint}
            onFastTravel={(x, y, label) => {
              teleportRef.current = { x, y, label };
              setShowMap(false);
            }}
            onClose={() => setShowMap(false)}
          />
        )}

        {/* SHENRON CAMPAIGN VICTORY OVERLAY */}
        {showVictory && (
          <div className="absolute inset-0 bg-[#090D16]/90 z-40 flex items-center justify-center p-4">
            <div className="max-w-lg w-full rounded-2xl bg-gradient-to-b from-[#1E293B] to-[#0F172A] border-2 border-[#FACC15] p-6 text-center space-y-4 shadow-2xl">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#FACC15]/20 border border-[#FACC15] flex items-center justify-center">
                <Crown className="w-8 h-8 text-[#FACC15]" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-[#FEF08A]">
                {isAr ? 'اكتملت كرات التنين! استُدعي شينرون!' : 'ALL DRAGON BALLS FOUND! SHENRON AWAKENS!'}
              </h3>
              <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                {isAr
                  ? `تهانينا أيها البطل! لقد جمعت كل كرات التنين (${requiredBallsTotal}) عبر حملة الـ ${progress.targetWorlds} عالماً وأتممت اللعبة بنجاح أسطوري!`
                  : `Victory! You collected all ${requiredBallsTotal} Dragon Balls across your ${progress.targetWorlds}-world campaign and completed the adventure!`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVictory(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {isAr ? 'مواصلة الاستكشاف والقتال' : 'Continue Exploring'}
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-4 py-2.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-sm font-bold cursor-pointer"
                >
                  {isAr ? 'العودة لاختيار عوالم جديدة' : 'Back to World Selection'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* YOU DIED Overlay */}
        {hud.dead && (
          <div className="absolute inset-0 bg-[#090D16]/82 flex items-center justify-center p-4">
            <div className="text-center space-y-4">
              <h3 className="text-4xl font-black text-[#EF4444] tracking-widest">
                {isAr ? 'سقطت في المعركة' : 'YOU DIED'}
              </h3>
              <button
                type="button"
                onClick={() => setRunNonce((n) => n + 1)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#E11D48] hover:bg-[#BE123C] text-white text-sm font-bold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isAr ? 'العودة من مزار النعمة' : 'Respawn at Grace'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Switchable Weapons Bar + Combat Actions */}
      <div className="rounded-xl bg-[#111521] border border-[#1E2536] p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-[#94A3B8]">{isAr ? 'السلاح [1-4]:' : 'Weapon [1-4]:'}</span>
          {DBZ_WEAPONS.map((w, idx) => {
            const active = progress.equippedWeapon === w.id;
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => onProgressPatch((p) => ({ ...p, equippedWeapon: w.id as DbzWeaponId }))}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1E293B] border-[#FACC15] text-[#FEF08A]'
                    : 'bg-[#090D16] border-[#1E2536] text-[#94A3B8]'
                }`}
              >
                [{idx + 1}] {isAr ? w.nameAr : w.name}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => { virtualActionRef.current = 'attack'; }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#1E293B] border border-[#38BDF8]/40 text-xs font-bold text-white cursor-pointer">
            <Swords className="w-3.5 h-3.5" />
            <span>[J] {isAr ? 'ضرب' : 'Hit'}</span>
          </button>
          <button type="button" onClick={() => { virtualActionRef.current = 'roll'; }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#14532D] text-xs font-bold text-[#BBF7D0] cursor-pointer">
            <Shield className="w-3.5 h-3.5" />
            <span>[Space] {isAr ? 'طاقة/اندفاع' : 'Ki/Dash'}</span>
          </button>
          <button type="button" onClick={() => { virtualActionRef.current = 'beam'; }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#0369A1] text-xs font-bold text-white cursor-pointer">
            <Flame className="w-3.5 h-3.5" />
            <span>[K] {isAr ? hero.beamNameAr : hero.beamName}</span>
          </button>
          <button type="button" onClick={() => { virtualActionRef.current = 'ssj'; }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#854D0E] text-xs font-bold text-[#FEF08A] cursor-pointer">
            <Zap className="w-3.5 h-3.5" />
            <span>[Q] {isAr ? 'سايان' : 'SSJ'}</span>
          </button>
          <button type="button" onClick={() => { virtualActionRef.current = 'ult'; }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#7C3AED] text-xs font-bold text-white cursor-pointer">
            <Sparkles className="w-3.5 h-3.5" />
            <span>[L] {isAr ? 'قاضية' : 'Ult'}</span>
          </button>
          <button type="button" onClick={() => { virtualActionRef.current = 'heal'; }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-[#166534] text-xs font-bold text-[#DCFCE7] cursor-pointer">
            <Heart className="w-3.5 h-3.5" />
            <span>[H] {isAr ? 'سينزو' : 'Senzu'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
