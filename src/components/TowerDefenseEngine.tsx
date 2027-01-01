import { useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import {
  playExplosionSfx,
  playLevelSfx,
  playMonsterRoarSfx,
  playWarHornSfx,
  playWeaponSfx,
} from '../utils/gameAudioEngine';
import { ArmyDefinition, ArmyUpgrades, ScenarioBuffEvent, StrategyLevelSpec, StrategyScenario } from '../types/strategy';
import { getArmyById } from '../data/armiesCatalog';
import { FactionCastle, FactionMonsterSprite, FactionUnitHelmet } from './factionSprites';
import {
  AmbientAtmosphere,
  AncientRuinPillar,
  ArcProjectile,
  ArcProjectileLayer,
  ArcaneCrystalCluster,
  FantasyOakTree,
  FantasyPineTree,
  FloatingText,
  FloatingTextLayer,
  GodRaysOverlay,
  MedievalLanternPost,
  StrategySvgDefs,
  hashRand,
} from './strategyVfx';

const TD_PATH: [number, number][] = [
  [24, 118],
  [212, 118],
  [212, 266],
  [468, 266],
  [468, 108],
  [688, 108],
];

const TD_PADS: [number, number][] = [
  [120, 62],
  [120, 178],
  [152, 266],
  [272, 160],
  [308, 208],
  [308, 322],
  [378, 208],
  [412, 324],
  [526, 224],
  [558, 170],
  [566, 54],
  [630, 170],
];

const TD_TREES: [number, number, number][] = [
  [44, 48, 1.0],
  [280, 50, 0.95],
  [355, 58, 1.1],
  [42, 232, 1.05],
  [78, 314, 1.15],
  [162, 326, 0.9],
  [430, 342, 0.95],
  [575, 294, 1.1],
  [666, 286, 1.0],
  [712, 240, 0.9],
  [650, 42, 0.85],
];

const TD_ROCKS: [number, number, number][] = [
  [190, 44, 0.85],
  [260, 148, 0.8],
  [380, 134, 0.9],
  [515, 298, 0.95],
  [16, 292, 0.8],
  [688, 336, 0.85],
];

type TowerKind = 'bolt' | 'splash' | 'frost' | 'fortress' | 'castle';
type TdPlaceTool = TowerKind | 'soldier' | 'trap' | 'monster';
type TargetPriority = 'first' | 'strongest' | 'nearest';
type EnemyArchetype = 'raider' | 'armored' | 'healer' | 'boss' | 'colossus';

const getTdPadLock = (
  idx: number,
  kills: number,
  bigKills: number,
  colossusLockActive: boolean
): { locked: boolean; shortAr: string; shortEn: string; fullAr: string; fullEn: string } => {
  if (colossusLockActive && idx === 7) {
    return {
      locked: true,
      shortAr: 'إغلاق!',
      shortEn: 'SEAL!',
      fullAr: 'مغلقة مؤقتاً! اهزم عملاق الحصار لفتحها',
      fullEn: 'Temporarily sealed! Defeat the Colossus',
    };
  }
  if (idx === 8 || idx === 9) {
    const ok = kills >= 5 || bigKills >= 1;
    return ok
      ? { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' }
      : {
          locked: true,
          shortAr: `${kills}/5`,
          shortEn: `${kills}/5`,
          fullAr: 'منطقة محظورة! اقتل 5 أعداء أو عملاقاً واحداً',
          fullEn: 'Locked pad! Slay 5 enemies or 1 Colossus',
        };
  }
  if (idx === 10 || idx === 11) {
    const ok = kills >= 11 || bigKills >= 2;
    return ok
      ? { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' }
      : {
          locked: true,
          shortAr: `${kills}/11`,
          shortEn: `${kills}/11`,
          fullAr: 'منطقة محظورة! اقتل 11 عدواً أو عملاقين',
          fullEn: 'Locked pad! Slay 11 enemies or 2 Colossi',
        };
  }
  return { locked: false, shortAr: '', shortEn: '', fullAr: '', fullEn: '' };
};

interface TdTower {
  padIdx: number;
  kind: TowerKind;
  level: number;
  cooldown: number;
  spawnCd?: number;
  angle: number;
  recoil: number;
}

interface TdGuard {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  cooldown: number;
  monsterIdx?: 0 | 1 | 2;
}

interface TdTrap {
  id: number;
  x: number;
  y: number;
  kind: 'spike' | 'fire' | 'frost';
  charges: number;
  cd: number;
}

const TD_HILLS: [number, number, number, number][] = [
  [54, 168, 48, 28],
  [860, 148, 56, 30],
  [48, 386, 54, 28],
  [868, 368, 52, 26],
  [462, 24, 92, 22],
];

const TD_PITS: [number, number, number, number][] = [
  [124, 118, 16, 8],
  [334, 266, 18, 8],
  [544, 108, 16, 8],
  [44, 274, 20, 10],
  [870, 264, 18, 9],
];

const TD_DEFAULT_UPGRADES: ArmyUpgrades = { weapons: 1, army: 1, monsters: 1, traps: 1 };

interface TdEnemy {
  id: number;
  kind: EnemyArchetype;
  seg: number;
  t: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  slowTimer: number;
  healTimer: number;
  armor: number; // 0..0.45 damage reduction vs bolts
  reward: number;
  bob: number;
}

interface TdShot {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
  life: number;
  maxLife: number;
}

interface TdBurst {
  id: number;
  x: number;
  y: number;
  color: string;
  radius: number;
  life: number;
  maxLife: number;
}

function SceneryTree({ x, y, scale = 1, tint = '#15803D' }: { x: number; y: number; scale?: number; tint?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="10" rx="14" ry="5.5" fill="rgba(2,6,23,0.34)" />
      <rect x="-2.5" y="1" width="5" height="9" rx="1" fill="#78350F" />
      <circle cx="-6" cy="-1" r="9" fill="#14532D" />
      <circle cx="6" cy="-1" r="9" fill={tint} />
      <circle cx="0" cy="-7" r="10" fill="#22C55E" opacity="0.92" />
      <circle cx="-3" cy="-10" r="3.2" fill="#86EFAC" opacity="0.45" />
    </g>
  );
}

function SceneryRock({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="0" cy="5" rx="11" ry="4" fill="rgba(2,6,23,0.3)" />
      <polygon points="-10,4 -6,-5 3,-7 10,2 5,6" fill="#64748B" stroke="#1E293B" strokeWidth="1.2" />
      <polygon points="-6,-5 3,-7 1,1 -5,2" fill="#94A3B8" opacity="0.85" />
    </g>
  );
}

export function TowerDefenseEngine({
  level,
  isAr,
  muted,
  scenario,
  scenarioBuff,
  playerArmy,
  enemyArmy,
  upgrades = TD_DEFAULT_UPGRADES,
  onWin,
  onLose,
  paused,
  simSpeed = 0.1,
}: {
  level: StrategyLevelSpec;
  isAr: boolean;
  muted: boolean;
  scenario?: StrategyScenario;
  scenarioBuff?: ScenarioBuffEvent | null;
  playerArmy?: ArmyDefinition;
  enemyArmy?: ArmyDefinition;
  upgrades?: ArmyUpgrades;
  onWin: (score: number) => void;
  onLose: (score: number) => void;
  paused: boolean;
  simSpeed?: number;
}) {
  const pArmy = playerArmy ?? getArmyById('star-wars');
  const eArmy = enemyArmy ?? getArmyById('marvel-heroes');

  const weaponMult = 1 + (upgrades.weapons - 1) * 0.16;
  const armyMult = 1 + (upgrades.army - 1) * 0.15;
  const monsterMult = 1 + (upgrades.monsters - 1) * 0.2;
  const trapMult = 1 + (upgrades.traps - 1) * 0.22;

  const [gold, setGold] = useState(Math.max(260, level.startingGold));
  const [lives, setLives] = useState(12);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [selectedKind, setSelectedKind] = useState<TdPlaceTool>('castle');
  const [priority, setPriority] = useState<TargetPriority>('first');
  const [hoveredPad, setHoveredPad] = useState<number | null>(null);
  const [time, setTime] = useState(0);
  const [shake, setShake] = useState({ x: 0, y: 0 });
  const [towers, setTowers] = useState<TdTower[]>([
    { padIdx: 0, kind: 'bolt', level: 1, cooldown: 0, angle: 12, recoil: 0 },
  ]);
  const [guards, setGuards] = useState<TdGuard[]>([]);
  const [traps, setTraps] = useState<TdTrap[]>([
    { id: 901, x: 212, y: 190, kind: 'spike', charges: 5, cd: 0 },
    { id: 902, x: 468, y: 188, kind: 'frost', charges: 4, cd: 0 },
  ]);
  const [enemies, setEnemies] = useState<TdEnemy[]>([]);
  const [shots, setShots] = useState<TdShot[]>([]);
  const [arcs, setArcs] = useState<ArcProjectile[]>([]);
  const [bursts, setBursts] = useState<TdBurst[]>([]);
  const [floaters, setFloaters] = useState<FloatingText[]>([]);
  const [kills, setKills] = useState(0);
  const [bigKills, setBigKills] = useState(0);
  const [colossusLockActive, setColossusLockActive] = useState(false);

  const stateRef = useRef({
    gold: Math.max(260, level.startingGold),
    lives: 12,
    score: 0,
    kills: 0,
    bigKills: 0,
    unlockedMask: 0,
    colossusLockActive: false,
    colossusWaves: {} as Record<number, boolean>,
    wave: 1,
    spawnedInWave: 0,
    spawnTimer: 0.35,
    nextId: 10,
    ended: false,
    shakeMag: 0,
    lastShotSfx: 0,
    priority: 'first' as TargetPriority,
    towers: [{ padIdx: 0, kind: 'bolt', level: 1, cooldown: 0, angle: 12, recoil: 0 }] as TdTower[],
    guards: [] as TdGuard[],
    traps: [
      { id: 901, x: 212, y: 190, kind: 'spike', charges: 5, cd: 0 },
      { id: 902, x: 468, y: 188, kind: 'frost', charges: 4, cd: 0 },
    ] as TdTrap[],
    enemies: [] as TdEnemy[],
    shots: [] as TdShot[],
    arcs: [] as ArcProjectile[],
    bursts: [] as TdBurst[],
    floaters: [] as FloatingText[],
  });

  useEffect(() => {
    stateRef.current.priority = priority;
  }, [priority]);

  // Apply live mid-battle scenario dilemma buffs
  const lastBuffSeqRef = useRef(0);
  useEffect(() => {
    if (!scenarioBuff || scenarioBuff.seq === lastBuffSeqRef.current) return;
    lastBuffSeqRef.current = scenarioBuff.seq;
    const s = stateRef.current;
    if (s.ended) return;
    if (scenarioBuff.choice === 'a') {
      s.gold += 90;
      setGold(s.gold);
      const dmg = Math.round(level.weaponTier.damage * 2.8);
      for (const e of s.enemies) {
        e.hp -= dmg;
        s.bursts.push({ id: s.nextId++, x: e.x, y: e.y, color: '#F97316', radius: 42, life: 0.42, maxLife: 0.42 });
      }
      s.shakeMag = Math.max(s.shakeMag, 10);
      s.floaters.push({ id: s.nextId++, x: 370, y: 78, text: isAr ? '+90 ذهب + قصف شامل!' : '+90G + ARTILLERY!', color: '#FACC15', life: 1.4, maxLife: 1.4, scale: 1.25 });
      playExplosionSfx(!muted, 'mega');
    } else {
      s.lives += 4;
      setLives(s.lives);
      for (const e of s.enemies) {
        e.slowTimer = Math.max(e.slowTimer, 5.2);
        s.bursts.push({ id: s.nextId++, x: e.x, y: e.y, color: '#38BDF8', radius: 36, life: 0.45, maxLife: 0.45 });
      }
      s.floaters.push({ id: s.nextId++, x: 370, y: 78, text: isAr ? '+4 أرواح + تجميد شامل!' : '+4 LIVES + FROST SEAL!', color: '#7DD3FC', life: 1.4, maxLife: 1.4, scale: 1.25 });
      playLevelSfx('levelup', !muted);
    }
  }, [scenarioBuff, level.weaponTier.damage, isAr, muted]);

  const towerCost = (kind: TowerKind) =>
    kind === 'castle' ? 110 : kind === 'fortress' ? 85 : kind === 'splash' ? 75 : kind === 'frost' ? 65 : 50;
  const towerRange = (kind: TowerKind) =>
    kind === 'castle' ? 210 : kind === 'fortress' ? 195 : kind === 'frost' ? 152 : kind === 'splash' ? 136 : 172;

  const callNextWaveEarly = () => {
    const s = stateRef.current;
    if (paused || s.ended || s.wave >= level.waves) return;
    s.wave += 1;
    s.spawnedInWave = 0;
    s.spawnTimer = 0.25;
    s.gold += 25;
    s.floaters.push({
      id: s.nextId++,
      x: 110,
      y: 92,
      text: isAr ? '+25 ذهب مبكر!' : '+25 EARLY BONUS!',
      color: '#FACC15',
      life: 1.0,
      maxLife: 1.0,
      scale: 1.05,
    });
    setWave(s.wave);
    setGold(s.gold);
    playLevelSfx('levelup', !muted);
  };

  const handlePadClick = (padIdx: number) => {
    if (paused || stateRef.current.ended) return;
    const s = stateRef.current;
    const [px, py] = TD_PADS[padIdx];
    const lockInfo = getTdPadLock(padIdx, s.kills, s.bigKills, s.colossusLockActive);
    const existing = s.towers.find((tw) => tw.padIdx === padIdx);
    if (lockInfo.locked && !existing) {
      s.shakeMag = Math.max(s.shakeMag, 4);
      s.floaters.push({
        id: s.nextId++,
        x: px,
        y: py - 24,
        text: isAr ? lockInfo.fullAr : lockInfo.fullEn,
        color: '#F87171',
        life: 1.25,
        maxLife: 1.25,
        scale: 0.9,
      });
      setFloaters([...s.floaters]);
      playLevelSfx('hurt', !muted);
      return;
    }
    if (existing) {
      const upCost = 45 + existing.level * 25;
      if (s.gold >= upCost && existing.level < 4) {
        s.gold -= upCost;
        existing.level += 1;
        s.bursts.push({ id: s.nextId++, x: px, y: py, color: '#FACC15', radius: 34, life: 0.36, maxLife: 0.36 });
        s.floaters.push({ id: s.nextId++, x: px, y: py - 24, text: `LV.${existing.level}!`, color: '#FACC15', life: 0.85, maxLife: 0.85 });
        setGold(s.gold);
        setTowers([...s.towers]);
        playLevelSfx('collect', !muted);
      }
      return;
    }
    if (selectedKind === 'soldier' || selectedKind === 'trap' || selectedKind === 'monster') return;
    const cost = towerCost(selectedKind);
    if (s.gold < cost) return;
    s.gold -= cost;
    s.towers.push({ padIdx, kind: selectedKind, level: 1, cooldown: 0, spawnCd: 5.5, angle: 0, recoil: 0 });
    s.bursts.push({
      id: s.nextId++,
      x: px,
      y: py,
      color: selectedKind === 'castle' ? '#FACC15' : selectedKind === 'fortress' ? '#4ADE80' : selectedKind === 'frost' ? '#38BDF8' : selectedKind === 'splash' ? '#F59E0B' : '#FFFFFF',
      radius: 34,
      life: 0.36,
      maxLife: 0.36,
    });
    setGold(s.gold);
    setTowers([...s.towers]);
    playLevelSfx('jump', !muted);
  };

  // Station Guard Soldier, Faction Monster, or Road Trap on any road spot!
  const handleRoadClick = (gx: number, gy: number) => {
    const s = stateRef.current;
    if (paused || s.ended) return;
    if (selectedKind === 'trap') {
      if (s.gold < 30) return;
      s.gold -= 30;
      const kinds: ('spike' | 'fire' | 'frost')[] = ['spike', 'fire', 'frost'];
      const kind = kinds[s.traps.length % 3];
      s.traps.push({ id: s.nextId++, x: gx, y: gy, kind, charges: 4 + Math.floor(upgrades.traps / 2), cd: 0 });
      s.bursts.push({ id: s.nextId++, x: gx, y: gy, color: '#F97316', radius: 24, life: 0.32, maxLife: 0.32 });
      s.floaters.push({ id: s.nextId++, x: gx, y: gy - 18, text: isAr ? 'فخ طريق!' : 'TRAP SET!', color: '#FACC15', life: 0.85, maxLife: 0.85 });
      setGold(s.gold);
      setTraps([...s.traps]);
      playWeaponSfx('trap', !muted);
      return;
    }
    if (selectedKind === 'monster') {
      if (s.gold < 75) return;
      s.gold -= 75;
      const mIdx = (s.guards.length % 3) as 0 | 1 | 2;
      const m = pArmy.monsters[mIdx];
      const hp = Math.round(240 * m.hpMult * monsterMult);
      s.guards.push({
        id: s.nextId++,
        x: gx,
        y: gy,
        hp,
        maxHp: hp,
        atk: Math.round(level.weaponTier.damage * 1.35 * m.atkMult * monsterMult),
        cooldown: 0.3,
        monsterIdx: mIdx,
      });
      s.bursts.push({ id: s.nextId++, x: gx, y: gy, color: m.color, radius: 34, life: 0.4, maxLife: 0.4 });
      s.floaters.push({ id: s.nextId++, x: gx, y: gy - 22, text: isAr ? m.nameAr : m.name, color: '#FACC15', life: 0.95, maxLife: 0.95 });
      setGold(s.gold);
      setGuards([...s.guards]);
      playMonsterRoarSfx(m.archetype, !muted);
      return;
    }
    if (selectedKind !== 'soldier' || s.gold < 40) return;
    s.gold -= 40;
    const hp = Math.round((150 + level.levelNumber * 20) * armyMult);
    s.guards.push({
      id: s.nextId++,
      x: gx,
      y: gy,
      hp,
      maxHp: hp,
      atk: Math.round(level.weaponTier.damage * 0.9 * weaponMult),
      cooldown: 0.3,
    });
    s.bursts.push({ id: s.nextId++, x: gx, y: gy, color: pArmy.accentColor, radius: 24, life: 0.32, maxLife: 0.32 });
    s.floaters.push({ id: s.nextId++, x: gx, y: gy - 20, text: isAr ? pArmy.unitNames.lightAr : pArmy.unitNames.light, color: '#7DD3FC', life: 0.85, maxLife: 0.85 });
    setGold(s.gold);
    setGuards([...s.guards]);
    playWeaponSfx('blade', !muted);
  };

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    const enemiesPerWave = 4 + Math.ceil(level.enemyCount / Math.max(1, level.waves));

    const tick = (now: number) => {
      const rawDt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => t + rawDt);
      const dt = rawDt * simSpeed; // 10× slower default epic battle pace

      const s = stateRef.current;
      if (s.ended) return;

      // Decay screen shake & tower recoil
      s.shakeMag = Math.max(0, s.shakeMag - rawDt * 16);
      if (s.shakeMag > 0.2) {
        setShake({ x: (Math.random() - 0.5) * s.shakeMag, y: (Math.random() - 0.5) * s.shakeMag });
      } else {
        setShake({ x: 0, y: 0 });
      }
      for (const tw of s.towers) {
        if (tw.recoil > 0) tw.recoil = Math.max(0, tw.recoil - rawDt * 6);
      }

      // Smart Wave Spawner with 5 Enemy Archetypes (including Giant Siege Colossus!)
      if (s.wave <= level.waves) {
        s.spawnTimer -= dt;
        const bossPending = level.hasBoss && s.wave === level.waves && s.spawnedInWave === enemiesPerWave - 1;
        const colossusPending =
          !s.colossusWaves[s.wave] && s.spawnedInWave === Math.max(1, Math.floor(enemiesPerWave / 2));
        if (s.spawnTimer <= 0 && s.spawnedInWave < enemiesPerWave) {
          let kind: EnemyArchetype = 'raider';
          if (bossPending) {
            kind = 'boss';
          } else if (colossusPending) {
            kind = 'colossus';
            s.colossusWaves[s.wave] = true;
          } else if (s.spawnedInWave > 0 && s.spawnedInWave % 4 === 2) {
            kind = 'healer';
          } else if (s.spawnedInWave > 0 && s.spawnedInWave % 3 === 1) {
            kind = 'armored';
          }

          const hpMult =
            kind === 'colossus' ? 320 : kind === 'boss' ? 235 : kind === 'armored' ? 88 : kind === 'healer' ? 56 : 48;
          const baseHp = Math.round(hpMult * level.difficultyMult * (1 + (s.wave - 1) * 0.2));
          s.enemies.push({
            id: s.nextId++,
            kind,
            seg: 0,
            t: 0,
            x: TD_PATH[0][0],
            y: TD_PATH[0][1],
            hp: baseHp,
            maxHp: baseHp,
            speed:
              kind === 'colossus'
                ? 32
                : kind === 'boss'
                  ? 37
                  : kind === 'armored'
                    ? 44
                    : kind === 'healer'
                      ? 54
                      : 64 + level.levelNumber * 2.5,
            slowTimer: 0,
            healTimer: 2.2,
            armor: kind === 'armored' ? 0.38 : kind === 'colossus' ? 0.28 : kind === 'boss' ? 0.25 : 0,
            reward: kind === 'colossus' ? 135 : kind === 'boss' ? 110 : kind === 'armored' ? 26 : kind === 'healer' ? 24 : 18,
            bob: Math.random() * 6,
          });
          s.spawnedInWave += 1;
          if (kind === 'colossus') {
            s.colossusLockActive = true;
            setColossusLockActive(true);
            s.shakeMag = Math.max(s.shakeMag, 9);
            s.floaters.push({
              id: s.nextId++,
              x: 240,
              y: 66,
              text: isAr ? 'عملاق حصار يهاجم القلعة! (قُفل الموقع 8 مؤقتاً)' : 'SIEGE COLOSSUS INCOMING! (Pad sealed!)',
              color: '#EF4444',
              life: 2.0,
              maxLife: 2.0,
              scale: 1.18,
            });
            playWarHornSfx(!muted);
            playMonsterRoarSfx(eArmy.monsters[1].archetype, !muted);
          } else if (kind === 'boss') {
            playWarHornSfx(!muted);
            playMonsterRoarSfx(eArmy.monsters[2].archetype, !muted);
          }
          s.spawnTimer = kind === 'boss' || kind === 'colossus' ? 2.2 : Math.max(0.52, 1.2 - level.levelNumber * 0.05);
        } else if (s.spawnedInWave >= enemiesPerWave && s.enemies.length === 0) {
          if (s.wave < level.waves) {
            s.wave += 1;
            s.spawnedInWave = 0;
            s.spawnTimer = 0.85;
            s.gold += 35;
            setWave(s.wave);
            setGold(s.gold);
            // Mid-campaign ambush horn: spawn surprise fast raiders on the lane!
            if (s.wave === 2 && scenario) {
              for (let k = 0; k < 2; k++) {
                const ambHp = Math.round(52 * level.difficultyMult);
                s.enemies.push({
                  id: s.nextId++,
                  kind: k === 1 ? 'healer' : 'raider',
                  seg: 0,
                  t: k * 0.25,
                  x: TD_PATH[0][0] + k * 28,
                  y: TD_PATH[0][1],
                  hp: ambHp,
                  maxHp: ambHp,
                  speed: 78 + level.levelNumber * 2.5,
                  slowTimer: 0,
                  healTimer: 1.8,
                  armor: 0,
                  reward: 24,
                  bob: Math.random() * 6,
                });
              }
              s.shakeMag = Math.max(s.shakeMag, 6);
              s.floaters.push({
                id: s.nextId++,
                x: 200,
                y: 80,
                text: isAr ? `كمين ${scenario.rivalNameAr}!` : `${scenario.rivalName} AMBUSH!`,
                color: '#F87171',
                life: 1.5,
                maxLife: 1.5,
                scale: 1.2,
              });
              playWarHornSfx(!muted);
            }
            playLevelSfx('levelup', !muted);
          } else {
            s.ended = true;
            onWin(s.score + s.lives * 55);
            return;
          }
        }
      }

      // Update placed Road Traps (damage + slow enemies stepping over them!)
      for (const tr of s.traps) {
        if (tr.cd > 0) tr.cd -= dt;
        if (tr.cd > 0 || tr.charges <= 0) continue;
        const foe = s.enemies.find((e) => Math.hypot(e.x - tr.x, e.y - tr.y) <= 28);
        if (foe) {
          tr.cd = 1.5;
          tr.charges -= 1;
          const tDmg = Math.round((tr.kind === 'fire' ? 48 : tr.kind === 'spike' ? 38 : 26) * trapMult);
          foe.hp -= tDmg;
          if (tr.kind === 'frost') foe.slowTimer = Math.max(foe.slowTimer, 3.6);
          s.bursts.push({ id: s.nextId++, x: tr.x, y: tr.y, color: tr.kind === 'fire' ? '#F97316' : tr.kind === 'frost' ? '#38BDF8' : '#E2E8F0', radius: 30, life: 0.35, maxLife: 0.35 });
          s.floaters.push({ id: s.nextId++, x: tr.x, y: tr.y - 18, text: `TRAP -${tDmg}`, color: '#FACC15', life: 0.85, maxLife: 0.85 });
          playWeaponSfx('trap', !muted);
          playExplosionSfx(!muted, 'small');
        }
      }
      s.traps = s.traps.filter((tr) => tr.charges > 0);

      // Guard Soldiers & Faction Monsters block and duel nearby marching enemies!
      for (const g of s.guards) {
        if (g.hp <= 0) continue;
        g.cooldown -= dt;
        const foe = s.enemies.find((e) => Math.hypot(e.x - g.x, e.y - g.y) <= (g.monsterIdx !== undefined ? 42 : 34));
        if (foe && g.cooldown <= 0) {
          g.cooldown = 0.65;
          foe.hp -= g.atk;
          g.hp -= foe.kind === 'boss' ? 18 : 9;
          s.bursts.push({ id: s.nextId++, x: foe.x, y: foe.y, color: '#FEF08A', radius: 18, life: 0.24, maxLife: 0.24 });
        }
      }
      s.guards = s.guards.filter((g) => g.hp > 0);

      // Move enemies (slowed inside craters/pits!) + Healer Shaman AI aura pulse
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        e.bob += rawDt * 8;
        if (e.slowTimer > 0) e.slowTimer -= dt;
        const blockedByGuard = s.guards.some((g) => Math.hypot(g.x - e.x, g.y - e.y) <= 28);
        const inPit = TD_PITS.some(([px, py, rx]) => Math.hypot(e.x - px, e.y - py) <= rx + 6);
        const spd = blockedByGuard ? 0 : e.speed * (e.slowTimer > 0 ? 0.52 : 1) * (inPit ? 0.62 : 1);
        const [x0, y0] = TD_PATH[e.seg];
        const [x1, y1] = TD_PATH[e.seg + 1] ?? TD_PATH[TD_PATH.length - 1];
        const segLen = Math.max(1, Math.hypot(x1 - x0, y1 - y0));
        e.t += (spd * dt) / segLen;

        // Healer AI periodically restores nearby injured allies!
        if (e.kind === 'healer') {
          e.healTimer -= dt;
          if (e.healTimer <= 0) {
            e.healTimer = 2.6;
            let healedAny = false;
            for (const ally of s.enemies) {
              if (ally.hp < ally.maxHp && Math.hypot(ally.x - e.x, ally.y - e.y) <= 78) {
                ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.22));
                healedAny = true;
              }
            }
            if (healedAny) {
              s.bursts.push({ id: s.nextId++, x: e.x, y: e.y, color: '#4ADE80', radius: 52, life: 0.42, maxLife: 0.42 });
              s.floaters.push({ id: s.nextId++, x: e.x, y: e.y - 24, text: '+HEAL', color: '#4ADE80', life: 0.75, maxLife: 0.75, scale: 0.85 });
            }
          }
        }

        if (e.t >= 1) {
          e.seg += 1;
          e.t = 0;
          if (e.seg >= TD_PATH.length - 1) {
            s.enemies.splice(i, 1);
            const isHuge = e.kind === 'boss' || e.kind === 'colossus';
            s.lives = Math.max(0, s.lives - (isHuge ? 3 : 1));
            s.shakeMag = Math.max(s.shakeMag, isHuge ? 10 : 4);
            s.bursts.push({ id: s.nextId++, x: 688, y: 108, color: '#EF4444', radius: isHuge ? 48 : 36, life: 0.38, maxLife: 0.38 });
            if (e.kind === 'colossus' && !s.enemies.some((oe) => oe.kind === 'colossus')) {
              s.colossusLockActive = false;
              setColossusLockActive(false);
            }
            setLives(s.lives);
            playLevelSfx('hurt', !muted);
            if (s.lives <= 0) {
              s.ended = true;
              onLose(s.score);
              return;
            }
            continue;
          }
        }
        const [ax, ay] = TD_PATH[e.seg];
        const [bx, by] = TD_PATH[e.seg + 1];
        e.x = ax + (bx - ax) * e.t;
        e.y = ay + (by - ay) * e.t;
      }

      // Smart Tower Targeting AI (First / Strongest / Nearest) + Frost+Mortar SHATTER Combo
      for (const tw of s.towers) {
        tw.cooldown -= dt;
        const [tx, ty] = TD_PADS[tw.padIdx];
        const range = towerRange(tw.kind);
        const candidates = s.enemies.filter((e) => Math.hypot(e.x - tx, e.y - ty) <= range);
        if (candidates.length === 0) continue;

        if (s.priority === 'strongest') {
          candidates.sort((a, b) => b.hp - a.hp);
        } else if (s.priority === 'nearest') {
          candidates.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
        } else {
          // Furthest progress along road
          candidates.sort((a, b) => b.seg + b.t - (a.seg + a.t));
        }

        const target = candidates[0];
        tw.angle = (Math.atan2(target.y - ty, target.x - tx) * 180) / Math.PI;
        if (tw.cooldown > 0) continue;

        tw.recoil = 1;
        const baseDmg = level.weaponTier.damage * (0.8 + tw.level * 0.38) * weaponMult;

        // Castle Mini-Keep periodically spawns a patrolling Guard Soldier nearby!
        if (tw.kind === 'castle') {
          tw.spawnCd = (tw.spawnCd ?? 6) - dt;
          if (tw.spawnCd <= 0 && s.guards.length < 14) {
            tw.spawnCd = Math.max(4.5, 8.5 - tw.level);
            // Snap guard near closest road vertex
            const nearPt = [...TD_PATH].sort((a, b) => Math.hypot(a[0] - tx, a[1] - ty) - Math.hypot(b[0] - tx, b[1] - ty))[0];
            s.guards.push({
              id: s.nextId++,
              x: (tx + nearPt[0]) / 2 + (Math.random() - 0.5) * 18,
              y: nearPt[1] + (Math.random() - 0.5) * 10,
              hp: 130 + tw.level * 25,
              maxHp: 130 + tw.level * 25,
              atk: Math.round(level.weaponTier.damage * 0.8),
              cooldown: 0.4,
            });
          }
        }

        if (tw.kind === 'castle' || tw.kind === 'fortress') {
          const pierce = tw.kind === 'fortress' ? 1.35 : 1.15;
          const dmg = Math.max(10, Math.round(baseDmg * pierce * (tw.kind === 'fortress' ? 1 : 1 - target.armor * 0.5)));
          target.hp -= dmg;
          s.shots.push({
            id: s.nextId++,
            x1: tx,
            y1: ty - 16,
            x2: target.x,
            y2: target.y - 4,
            color: tw.kind === 'castle' ? '#FACC15' : '#4ADE80',
            width: tw.kind === 'castle' ? 3.8 : 3.0,
            life: 0.2,
            maxLife: 0.2,
          });
          s.floaters.push({ id: s.nextId++, x: target.x, y: target.y - 20, text: `-${dmg}`, color: tw.kind === 'castle' ? '#FACC15' : '#86EFAC', life: 0.65, maxLife: 0.65, scale: 0.85 });
          tw.cooldown = tw.kind === 'castle' ? Math.max(0.45, 0.82 - tw.level * 0.08) : Math.max(0.32, 0.6 - tw.level * 0.06);
        } else if (tw.kind === 'splash') {
          let shattered = false;
          for (const e of s.enemies) {
            if (Math.hypot(e.x - target.x, e.y - target.y) <= 60) {
              // SHATTER COMBO: +35% bonus damage on Frost-slowed foes!
              const isShatter = e.slowTimer > 0;
              const dmg = Math.round(baseDmg * 0.9 * (isShatter ? 1.35 : 1));
              e.hp -= dmg;
              if (isShatter) shattered = true;
            }
          }
          s.arcs.push({
            id: s.nextId++,
            x1: tx,
            y1: ty - 14,
            x2: target.x,
            y2: target.y,
            progress: 0,
            speed: 3.1,
            arcHeight: 38,
            color: '#F59E0B',
            kind: 'mortar',
          });
          s.bursts.push({
            id: s.nextId++,
            x: target.x,
            y: target.y,
            color: shattered ? '#7DD3FC' : '#F59E0B',
            radius: shattered ? 56 : 44,
            life: 0.36,
            maxLife: 0.36,
          });
          s.shakeMag = Math.max(s.shakeMag, shattered ? 5.5 : 3);
          if (shattered) {
            s.floaters.push({ id: s.nextId++, x: target.x, y: target.y - 26, text: 'SHATTER!', color: '#7DD3FC', life: 0.85, maxLife: 0.85, scale: 1.05 });
          }
          tw.cooldown = 0.9;
        } else if (tw.kind === 'frost') {
          const dmg = Math.round(baseDmg * 0.65);
          target.hp -= dmg;
          target.slowTimer = 2.4;
          s.arcs.push({
            id: s.nextId++,
            x1: tx,
            y1: ty - 18,
            x2: target.x,
            y2: target.y - 4,
            progress: 0,
            speed: 4.5,
            arcHeight: 16,
            color: '#38BDF8',
            kind: 'frost',
          });
          s.bursts.push({ id: s.nextId++, x: target.x, y: target.y, color: '#38BDF8', radius: 28, life: 0.28, maxLife: 0.28 });
          tw.cooldown = 0.7;
        } else {
          // Bolt damage reduced by armor on Shieldbearers (encourages Mortar Splash!)
          const dmg = Math.max(6, Math.round(baseDmg * (1 - target.armor)));
          target.hp -= dmg;
          s.shots.push({
            id: s.nextId++,
            x1: tx,
            y1: ty - 10,
            x2: target.x,
            y2: target.y - 4,
            color: level.weaponColor,
            width: 2.8,
            life: 0.16,
            maxLife: 0.16,
          });
          s.floaters.push({ id: s.nextId++, x: target.x + (Math.random() - 0.5) * 10, y: target.y - 18, text: `-${dmg}`, color: target.armor > 0 ? '#CBD5E1' : '#FFFFFF', life: 0.55, maxLife: 0.55, scale: 0.78 });
          tw.cooldown = Math.max(0.26, 0.54 - tw.level * 0.05);
        }

        if (now / 1000 - s.lastShotSfx > 0.18) {
          s.lastShotSfx = now / 1000;
          playWeaponSfx(tw.kind === 'splash' ? 'mortar' : tw.kind === 'frost' ? 'beam' : 'arrow', !muted);
        }
      }

      // Clear defeated enemies & dynamically unlock restricted tower pads
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        if (s.enemies[i].hp <= 0) {
          const dead = s.enemies[i];
          const isHuge = dead.kind === 'boss' || dead.kind === 'colossus';
          s.kills += 1;
          if (isHuge) s.bigKills += 1;
          s.gold += dead.reward;
          s.score += dead.kind === 'colossus' ? 340 : dead.kind === 'boss' ? 280 : dead.kind === 'armored' ? 65 : 42;
          s.bursts.push({
            id: s.nextId++,
            x: dead.x,
            y: dead.y,
            color: isHuge ? '#FACC15' : '#F97316',
            radius: dead.kind === 'colossus' ? 62 : dead.kind === 'boss' ? 52 : 28,
            life: 0.44,
            maxLife: 0.44,
          });
          s.floaters.push({ id: s.nextId++, x: dead.x, y: dead.y - 20, text: `+${dead.reward}G`, color: '#FACC15', life: 0.78, maxLife: 0.78, scale: isHuge ? 1.15 : 0.9 });
          if (isHuge) s.shakeMag = Math.max(s.shakeMag, 10);
          s.enemies.splice(i, 1);
          if (dead.kind === 'colossus' && !s.enemies.some((oe) => oe.kind === 'colossus')) {
            s.colossusLockActive = false;
            setColossusLockActive(false);
            s.floaters.push({ id: s.nextId++, x: 412, y: 300, text: isAr ? 'سقط العملاق — انفتح الموقع!' : 'COLOSSUS SLAIN — PAD OPEN!', color: '#4ADE80', life: 1.5, maxLife: 1.5, scale: 1.1 });
          }
          [8, 9, 10, 11].forEach((pid, bIdx) => {
            const bit = 1 << bIdx;
            if ((s.unlockedMask & bit) === 0 && !getTdPadLock(pid, s.kills, s.bigKills, false).locked) {
              s.unlockedMask |= bit;
              const [ux, uy] = TD_PADS[pid];
              s.bursts.push({ id: s.nextId++, x: ux, y: uy, color: '#4ADE80', radius: 40, life: 0.5, maxLife: 0.5 });
              s.floaters.push({ id: s.nextId++, x: ux, y: uy - 24, text: isAr ? 'تم فتح موقع محظور!' : 'PAD UNLOCKED!', color: '#4ADE80', life: 1.4, maxLife: 1.4, scale: 1.05 });
              playWarHornSfx(!muted);
            }
          });
          setGold(s.gold);
          setScore(s.score);
          setKills(s.kills);
          setBigKills(s.bigKills);
          playExplosionSfx(!muted, isHuge ? 'mega' : dead.kind === 'armored' ? 'big' : 'small');
        }
      }

      s.shots = s.shots.map((sh) => ({ ...sh, life: sh.life - rawDt })).filter((sh) => sh.life > 0);
      s.arcs = s.arcs.map((a) => ({ ...a, progress: a.progress + a.speed * rawDt })).filter((a) => a.progress < 1);
      s.bursts = s.bursts.map((bu) => ({ ...bu, life: bu.life - rawDt })).filter((bu) => bu.life > 0);
      s.floaters = s.floaters.map((f) => ({ ...f, life: f.life - rawDt })).filter((f) => f.life > 0);

      setTowers([...s.towers]);
      setGuards([...s.guards]);
      setTraps([...s.traps]);
      setEnemies([...s.enemies]);
      setShots([...s.shots]);
      setArcs([...s.arcs]);
      setBursts([...s.bursts]);
      setFloaters([...s.floaters]);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, simSpeed, level, muted, weaponMult, trapMult, onWin, onLose]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 font-code tabular-nums text-[#111827]">
          <span className="font-semibold text-[#B45309]">{isAr ? 'الذهب:' : 'Gold:'} {gold}</span>
          <span>·</span>
          <span className="font-semibold text-[#DC2626]">{isAr ? 'الأرواح:' : 'Lives:'} {lives}</span>
          <span>·</span>
          <span>{isAr ? 'الموجة:' : 'Wave:'} <strong>{wave}/{level.waves}</strong></span>
          <span>·</span>
          <span>{isAr ? 'النقاط:' : 'Score:'} <strong>{score}</strong></span>
          <span>·</span>
          <span className="font-semibold text-[#7C3AED]">
            {isAr ? `قتلى: ${kills} · عمالقة: ${bigKills}` : `Kills: ${kills} · Colossi: ${bigKills}`}
          </span>
          {wave < level.waves && (
            <button
              type="button"
              onClick={callNextWaveEarly}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FEF3C7] text-[#92400E] border border-[#FCD34D] font-sans font-semibold cursor-pointer hover:bg-[#FDE68A]"
            >
              <FastForward className="w-3 h-3" />
              <span>{isAr ? 'موجة مبكرة (+25G)' : 'Early Wave (+25G)'}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Smart Targeting AI Selector */}
          <div className="flex items-center gap-0.5 bg-[#F0F2F5] p-0.5 rounded-lg text-[11px]">
            {([
              ['first', isAr ? 'الأول' : 'First'],
              ['strongest', isAr ? 'الأقوى' : 'Strong'],
              ['nearest', isAr ? 'الأقرب' : 'Near'],
            ] as [TargetPriority, string][]).map(([id, lbl]) => (
              <button
                key={id}
                type="button"
                onClick={() => setPriority(id)}
                className={`px-2 py-1 rounded font-medium cursor-pointer ${
                  priority === id ? 'bg-[#111827] text-white' : 'text-[#5B6472]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {/* Structure, Traps, Soldiers & Monsters Selector */}
          <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
            {([
              ['castle', isAr ? 'قلعة (110)' : 'Castle (110)'],
              ['fortress', isAr ? 'حصن (85)' : 'Fortress (85)'],
              ['bolt', isAr ? 'قناص (50)' : 'Bolt (50)'],
              ['splash', isAr ? 'مدفع (75)' : 'Mortar (75)'],
              ['frost', isAr ? 'جليد (65)' : 'Frost (65)'],
              ['trap', isAr ? `فخ (30)` : `Trap (30)`],
              ['soldier', isAr ? `${pArmy.unitNames.lightAr} (40)` : `${pArmy.unitNames.light} (40)`],
              ['monster', isAr ? 'وحش (75)' : 'Monster (75)'],
            ] as [TdPlaceTool, string][]).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setSelectedKind(k)}
                className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                  selectedKind === k ? 'bg-[#0F172A] text-[#FACC15] font-semibold' : 'text-[#5B6472] hover:text-[#111827]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Larger Zoomed-Out 920x470 Arena with Hills, Pits, Obstacles, Traps & Twin Faction Castles */}
      <div className="rounded-xl overflow-hidden border-2 border-[#1E293B] shadow-xl ring-1 ring-[#FACC15]/20" style={{ backgroundColor: pArmy.skyTop }}>
        <svg viewBox="0 0 920 470" className="w-full h-auto block select-none">
          <StrategySvgDefs prefix="td" />
          <rect x="0" y="0" width="920" height="470" fill={pArmy.groundB} />
          <rect x="0" y="0" width="920" height="470" fill="url(#td-masonry)" opacity="0.22" />
          {/* Surrounding Expanded Hills */}
          {TD_HILLS.map(([hx, hy, rx, ry], hi) => (
            <g key={`tdh-${hi}`}>
              <ellipse cx={hx} cy={hy + 3} rx={rx + 4} ry={ry + 3} fill="rgba(2,6,23,0.34)" />
              <ellipse cx={hx} cy={hy} rx={rx} ry={ry} fill={hi % 2 === 0 ? eArmy.groundB : pArmy.groundA} stroke="rgba(15,23,42,0.48)" strokeWidth="1.5" />
              <ellipse cx={hx - 6} cy={hy - 4} rx={rx * 0.65} ry={ry * 0.45} fill="rgba(255,247,214,0.1)" />
            </g>
          ))}
          <FantasyPineTree x={36} y={76} scale={0.72} />
          <FantasyOakTree x={882} y={78} scale={0.72} />
          <FantasyPineTree x={872} y={420} scale={0.68} />
          <FantasyOakTree x={42} y={426} scale={0.68} />
          <ArcaneCrystalCluster x={46} y={248} scale={0.62} color={eArmy.accentColor} glow="url(#td-glow)" />
          <ArcaneCrystalCluster x={874} y={252} scale={0.62} color={pArmy.accentColor} glow="url(#td-glow)" />

          <g transform={`translate(${90 + shake.x} ${45 + shake.y})`}>
            {Array.from({ length: 13 }).map((_, c) =>
              Array.from({ length: 7 }).map((__, r) => (
                <rect
                  key={`${c}-${r}`}
                  x={c * 60}
                  y={r * 60}
                  width={60}
                  height={60}
                  fill={(c + r) % 2 === 0 ? level.palette.tileA : level.palette.tileB}
                  opacity={0.88}
                />
              ))
            )}

            {Array.from({ length: 28 }).map((_, i) => (
              <circle
                key={`tuft-${i}`}
                cx={24 + hashRand(i, 1) * 690}
                cy={20 + hashRand(i, 2) * 340}
                r={1.4 + hashRand(i, 3) * 1.5}
                fill="rgba(255,255,255,0.09)"
              />
            ))}

            {/* Raised Cobblestone Road */}
            <polyline points={TD_PATH.map(([x, y]) => `${x},${y + 5}`).join(' ')} fill="none" stroke="rgba(2,6,23,0.42)" strokeWidth={48} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={TD_PATH.map((p) => p.join(',')).join(' ')} fill="none" stroke="#1E293B" strokeWidth={44} strokeLinecap="round" strokeLinejoin="round" />
            <polyline points={TD_PATH.map((p) => p.join(',')).join(' ')} fill="none" stroke={level.palette.pathColor} strokeWidth={38} strokeLinecap="round" strokeLinejoin="round" />
            <polyline
              points={TD_PATH.map((p) => p.join(',')).join(' ')}
              fill="none"
              stroke={level.palette.hudAccent}
              strokeWidth={2}
              strokeDasharray="10 12"
              strokeDashoffset={-time * 28}
              opacity={0.62}
            />

            {TD_ROCKS.map(([rx, ry, sc], i) => (
              <SceneryRock key={`rk-${i}`} x={rx} y={ry} scale={sc} />
            ))}
            {TD_TREES.map(([tx, ty, sc], i) =>
              i % 2 === 0 ? (
                <FantasyPineTree key={`tr-${i}`} x={tx} y={ty} scale={sc} />
              ) : (
                <FantasyOakTree key={`tr-${i}`} x={tx} y={ty} scale={sc * 0.92} />
              )
            )}
            <AncientRuinPillar x={274} y={294} scale={0.9} glow="url(#td-glow)" />
            <ArcaneCrystalCluster x={508} y={62} scale={0.95} color="#38BDF8" glow="url(#td-glow)" />
            <ArcaneCrystalCluster x={156} y={290} scale={0.85} color="#A855F7" glow="url(#td-glow)" />
            <MedievalLanternPost x={175} y={144} time={time} glow="url(#td-glow)" />
            <MedievalLanternPost x={422} y={232} time={time} glow="url(#td-glow)" />

            {/* Road Craters / Pits (slow enemies!) */}
            {TD_PITS.map(([px, py, rx, ry], pi) => (
              <g key={`tdp-${pi}`} transform={`translate(${px} ${py})`}>
                <ellipse rx={rx} ry={ry} fill="rgba(15,23,42,0.68)" stroke="#334155" strokeWidth="1.2" />
                <ellipse rx={rx * 0.6} ry={ry * 0.52} fill="#090D16" />
              </g>
            ))}

            {/* Placed Road Traps */}
            {traps.map((tr) => (
              <g key={`tdtr-${tr.id}`} transform={`translate(${tr.x} ${tr.y})`}>
                <ellipse rx="14" ry="7" fill={tr.kind === 'fire' ? 'rgba(249,115,22,0.5)' : tr.kind === 'frost' ? 'rgba(56,189,248,0.45)' : 'rgba(226,232,240,0.4)'} stroke="#0F172A" strokeWidth="1.2" />
                {tr.kind === 'spike' && <polygon points="-6,2 0,-7 6,2" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.9" />}
                {tr.kind === 'fire' && <circle r="4.5" fill="#F97316" />}
                {tr.kind === 'frost' && <polygon points="0,-6 5,0 0,6 -5,0" fill="#7DD3FC" />}
              </g>
            ))}

            {/* Directional march arrows showing enemies travel left → right */}
            {[
              [120, 118, 0],
              [212, 192, 90],
              [340, 266, 0],
              [468, 188, -90],
              [575, 108, 0],
            ].map(([ax, ay, rot], ai) => (
              <g key={`dir-${ai}`} transform={`translate(${ax} ${ay}) rotate(${rot})`} opacity="0.62" pointerEvents="none">
                <path d="M -8 -6 L 2 0 L -8 6" fill="none" stroke="#FEF08A" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            ))}

            {/* Left Enemy Faction Mini-Citadel (Isolated Red Zone) */}
            <circle cx="22" cy="112" r="46" fill="rgba(248,113,113,0.12)" stroke="#F87171" strokeWidth="2" strokeDasharray="6 4" pointerEvents="none" />
            <FactionCastle army={eArmy} x={22} y={102} scale={0.44} hpPct={1} time={time} hpColor="#EF4444" />
            <g transform="translate(46 40)" pointerEvents="none">
              <rect x="-74" y="-12" width="148" height="22" rx="11" fill="rgba(127,29,29,0.92)" stroke="#F87171" strokeWidth="1.5" />
              <text x="0" y="3" textAnchor="middle" fill="#FEE2E2" fontSize="10" fontWeight="800">
                {isAr ? 'بوابة الأعداء →' : 'ENEMY GATE →'}
              </text>
            </g>

            {/* Right Player Faction Keep (Isolated Blue/Green Zone) */}
            <circle cx="694" cy="108" r="54" fill="rgba(56,189,248,0.12)" stroke="#38BDF8" strokeWidth="2" strokeDasharray="6 4" pointerEvents="none" />
            <FactionCastle army={pArmy} x={694} y={92} scale={0.56} hpPct={lives / 12} time={time} flip hpColor="#22C55E" />
            <g transform="translate(652 24)" pointerEvents="none">
              <rect x="-78" y="-12" width="156" height="22" rx="11" fill="rgba(12,74,110,0.92)" stroke="#38BDF8" strokeWidth="1.5" />
              <text x="0" y="3" textAnchor="middle" fill="#E0F2FE" fontSize="10" fontWeight="800">
                {isAr ? 'قلعتك — دافع عنها' : 'YOUR CASTLE — DEFEND'}
              </text>
            </g>

            {/* Clickable Guard / Monster / Trap Placement Markers along the Road */}
            {(selectedKind === 'soldier' || selectedKind === 'trap' || selectedKind === 'monster') &&
              [
                [120, 118],
                [212, 192],
                [296, 266],
                [388, 266],
                [468, 190],
                [564, 108],
                [628, 108],
              ].map(([gx, gy], gi) => (
                <g
                  key={`gd-spot-${gi}`}
                  transform={`translate(${gx} ${gy})`}
                  onClick={() => handleRoadClick(gx, gy)}
                  className="cursor-pointer"
                >
                  <circle
                    r="13"
                    fill={selectedKind === 'trap' ? 'rgba(249,115,22,0.28)' : selectedKind === 'monster' ? 'rgba(168,85,247,0.3)' : 'rgba(56,189,248,0.26)'}
                    stroke={selectedKind === 'trap' ? '#F97316' : selectedKind === 'monster' ? '#C084FC' : '#38BDF8'}
                    strokeWidth="1.8"
                    strokeDasharray="4 2"
                  />
                  <text y="4" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="800">+</text>
                </g>
              ))}

            {/* Stationed Player Guard Soldiers & Faction Monsters */}
            {guards.map((g) => (
              <g key={`grd-${g.id}`} transform={`translate(${g.x} ${g.y})`} filter="url(#td-shadow)">
                <ellipse cx="0" cy="8" rx="12" ry="5" fill="rgba(56,189,248,0.28)" stroke="#38BDF8" strokeWidth="1.4" />
                {g.monsterIdx !== undefined ? (
                  <FactionMonsterSprite monster={pArmy.monsters[g.monsterIdx]} scale={0.68} dir={-1} time={time} />
                ) : (
                  <g transform="scale(0.76)">
                    <rect x="-7" y="-8" width="14" height="16" rx="4" fill={pArmy.primaryColor} stroke="#FACC15" strokeWidth="1.4" />
                    <circle cx="0" cy="-12" r="5" fill={pArmy.armorColor} stroke="#0F172A" strokeWidth="1.3" />
                    <FactionUnitHelmet army={pArmy} size={0.88} />
                    <line x1="7" y1="2" x2="12" y2="-13" stroke={pArmy.accentColor} strokeWidth="2.4" strokeLinecap="round" />
                  </g>
                )}
                <rect x="-12" y="-26" width="24" height="3.5" rx="1.5" fill="#0F172A" />
                <rect x="-11" y="-25" width={Math.max(2, (g.hp / g.maxHp) * 22)} height="1.8" rx="1" fill="#38BDF8" />
              </g>
            ))}

            {hoveredPad !== null && selectedKind !== 'soldier' && selectedKind !== 'trap' && selectedKind !== 'monster' && (() => {
              const [hx, hy] = TD_PADS[hoveredPad];
              const tw = towers.find((t) => t.padIdx === hoveredPad);
              const r = towerRange(tw ? tw.kind : selectedKind);
              return (
                <circle
                  cx={hx}
                  cy={hy}
                  r={r}
                  fill="rgba(255,255,255,0.06)"
                  stroke="rgba(255,255,255,0.48)"
                  strokeWidth={1.6}
                  strokeDasharray="6 6"
                  pointerEvents="none"
                />
              );
            })()}

            {TD_PADS.map(([px, py], idx) => {
              const tw = towers.find((t) => t.padIdx === idx);
              const lockInfo = getTdPadLock(idx, kills, bigKills, colossusLockActive);
              return (
                <g
                  key={idx}
                  className="cursor-pointer"
                  onClick={() => handlePadClick(idx)}
                  onMouseEnter={() => setHoveredPad(idx)}
                  onMouseLeave={() => setHoveredPad(null)}
                  filter={tw ? 'url(#td-shadow)' : undefined}
                >
                  <ellipse cx={px} cy={py + 9} rx={24} ry={12} fill="rgba(2,6,23,0.34)" />
                  <ellipse
                    cx={px}
                    cy={py + 2}
                    rx={22}
                    ry={12}
                    fill={
                      tw
                        ? '#475569'
                        : lockInfo.locked
                          ? 'rgba(127,29,29,0.52)'
                          : 'rgba(255,255,255,0.14)'
                    }
                    stroke={tw ? '#0F172A' : lockInfo.locked ? '#F87171' : 'rgba(255,255,255,0.52)'}
                    strokeWidth={tw ? 2 : 1.6}
                    strokeDasharray={tw ? undefined : '4 3'}
                  />
                  {!tw && lockInfo.locked ? (
                    <g transform={`translate(${px} ${py})`}>
                      <rect x="-5.5" y="-5" width="11" height="9" rx="2" fill="#FACC15" stroke="#0F172A" strokeWidth="1.1" />
                      <path d="M -3.5 -5 V -8 A 3.5 3.5 0 0 1 3.5 -8 V -5" fill="none" stroke="#FEF08A" strokeWidth="1.6" />
                      <rect x="-20" y="9" width="40" height="12" rx="6" fill="rgba(15,23,42,0.9)" stroke="#F87171" strokeWidth="0.9" />
                      <text y="18" textAnchor="middle" fill="#FEE2E2" fontSize="7.2" fontWeight="800">
                        {isAr ? lockInfo.shortAr : lockInfo.shortEn}
                      </text>
                    </g>
                  ) : (
                    !tw && <text x={px} y={py + 7} textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="700" opacity={0.82}>+</text>
                  )}

                  {tw && tw.kind === 'bolt' && (
                    <g transform={`translate(${px} ${py - 4})`}>
                      {/* Medieval Arcane Ballista / Crossbow Turret */}
                      <rect x="-14" y="-3" width="28" height="13" rx="3" fill="url(#td-stone)" stroke="#0F172A" strokeWidth="1.6" />
                      <g transform={`rotate(${tw.angle})`}>
                        <path d="M 4 -12 Q 15 0 4 12" fill="none" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
                        <line x1={-8 - tw.recoil * 3} y1="0" x2={20 - tw.recoil * 3} y2="0" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" />
                        <circle cx={20 - tw.recoil * 3} cy="0" r="2.8" fill={level.weaponColor} filter="url(#td-glow)" />
                      </g>
                      <circle cx="0" cy="0" r="4" fill="#FACC15" stroke="#0F172A" strokeWidth="1.1" />
                    </g>
                  )}

                  {tw && tw.kind === 'splash' && (
                    <g transform={`translate(${px} ${py - 4})`}>
                      {/* Heavy Iron-Bound Siege Mortar / Flame Catapult */}
                      <rect x="-15" y="-2" width="30" height="12" rx="4" fill="url(#td-wood)" stroke="#0F172A" strokeWidth="1.6" />
                      <circle cx="-11" cy="5" r="5" fill="#78350F" stroke="#FACC15" strokeWidth="1.1" />
                      <circle cx="11" cy="5" r="5" fill="#78350F" stroke="#FACC15" strokeWidth="1.1" />
                      <g transform={`rotate(${tw.angle * 0.35 - 24})`}>
                        <rect x="-9" y={-15 + tw.recoil * 3} width="18" height="20" rx="5" fill="url(#td-darkstone)" stroke="#FACC15" strokeWidth="1.2" />
                        <ellipse cx="0" cy={-14 + tw.recoil * 3} rx="9" ry="4" fill="#EA580C" stroke="#FEF08A" strokeWidth="1.2" filter="url(#td-glow)" />
                      </g>
                    </g>
                  )}

                  {tw && tw.kind === 'frost' && (
                    <g transform={`translate(${px} ${py - 6})`}>
                      {/* Wizard's Runic Frost Spire */}
                      <rect x="-10" y="2" width="20" height="10" rx="2" fill="url(#td-stone)" stroke="#0F172A" strokeWidth="1.4" />
                      <polygon points="-9,4 -5,-12 0,-27 5,-12 9,4" fill="url(#td-arcane)" stroke="#0F172A" strokeWidth="1.5" filter="url(#td-glow)" />
                      <polygon points="-4,2 0,-22 4,2" fill="#E0F2FE" opacity="0.82" />
                      <circle cx={Math.cos(time * 4 + idx) * 13} cy={-10 + Math.sin(time * 4 + idx) * 4} r="2.8" fill="#E0F2FE" filter="url(#td-glow)" />
                      <circle cx={Math.cos(time * 4 + idx + Math.PI) * 13} cy={-10 + Math.sin(time * 4 + idx + Math.PI) * 4} r="2.4" fill="#7DD3FC" />
                    </g>
                  )}

                  {tw && tw.kind === 'fortress' && (
                    <g transform={`translate(${px} ${py - 6})`}>
                      {/* Stone Twin-Turret Fortress */}
                      <rect x="-16" y="-12" width="32" height="24" rx="2" fill="url(#td-stone)" stroke="#0F172A" strokeWidth="1.6" />
                      <rect x="-20" y="-17" width="40" height="8" fill="#475569" stroke="#0F172A" strokeWidth="1.4" />
                      <polygon points="-14,-17 0,-32 14,-17" fill="#0F766E" stroke="#0F172A" strokeWidth="1.3" />
                      <circle cx="0" cy="-3" r="3.4" fill="#4ADE80" filter="url(#td-glow)" />
                    </g>
                  )}

                  {tw && tw.kind === 'castle' && (
                    <g transform={`translate(${px} ${py - 8})`}>
                      {/* Mini Royal Castle Keep (fires bolts + deploys knights!) */}
                      <rect x="-20" y="-10" width="40" height="24" rx="2" fill="url(#td-stone)" stroke="#0F172A" strokeWidth="1.6" />
                      <rect x="-26" y="-18" width="10" height="32" fill="url(#td-stone)" stroke="#0F172A" strokeWidth="1.3" />
                      <polygon points="-28,-18 -21,-30 -14,-18" fill="url(#td-roof-royal)" stroke="#0F172A" strokeWidth="1.1" />
                      <rect x="16" y="-18" width="10" height="32" fill="url(#td-stone)" stroke="#0F172A" strokeWidth="1.3" />
                      <polygon points="14,-18 21,-30 28,-18" fill="url(#td-roof-royal)" stroke="#0F172A" strokeWidth="1.1" />
                      <polygon points="-18,-10 0,-34 18,-10" fill="url(#td-roof-royal)" stroke="#0F172A" strokeWidth="1.5" />
                      <circle cx="0" cy="0" r="4" fill="#FACC15" filter="url(#td-glow)" />
                    </g>
                  )}

                  {tw && (
                    <g transform={`translate(${px + 16} ${py - 16})`}>
                      <circle r="7.5" fill="#0F172A" stroke="#FACC15" strokeWidth="1.3" />
                      <text x="0" y="3" textAnchor="middle" fill="#FACC15" fontSize="8.5" fontWeight="800">{tw.level}</text>
                    </g>
                  )}
                </g>
              );
            })}

            {shots.map((sh) => (
              <g key={sh.id} opacity={Math.max(0.15, sh.life / sh.maxLife)} filter="url(#td-glow)">
                <line x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} stroke={sh.color} strokeWidth={sh.width + 3} strokeLinecap="round" opacity={0.4} />
                <line x1={sh.x1} y1={sh.y1} x2={sh.x2} y2={sh.y2} stroke="#FFFFFF" strokeWidth={Math.max(1.2, sh.width - 1)} strokeLinecap="round" />
              </g>
            ))}

            {/* 5 Distinct Enemy Archetype Sprites (incl. Giant Siege Colossus) */}
            {enemies.map((e) => {
              const bobY = Math.sin(e.bob) * 2;
              const isColossus = e.kind === 'colossus';
              const isBoss = e.kind === 'boss' || isColossus;
              return (
                <g key={e.id} transform={`translate(${e.x} ${e.y + bobY})`}>
                  {isColossus && (
                    <ellipse
                      cx="0"
                      cy="12"
                      rx={26 + Math.sin(time * 6 + e.id) * 3}
                      ry={9}
                      fill="rgba(239,68,68,0.24)"
                      stroke="#EF4444"
                      strokeWidth="2"
                      strokeDasharray="5 3"
                    />
                  )}
                  <ellipse cx="0" cy={isBoss ? 12 : 8} rx={isColossus ? 21 : isBoss ? 18 : 12} ry={isBoss ? 6.5 : 4.8} fill="rgba(248,113,113,0.28)" stroke="#F87171" strokeWidth="1.4" />
                  {e.slowTimer > 0 && (
                    <circle r={isColossus ? 28 : isBoss ? 21 : 15} fill="rgba(56,189,248,0.16)" stroke="#BAE6FD" strokeWidth="1.6" strokeDasharray="3 3" />
                  )}

                  {e.kind === 'colossus' && (
                    <FactionMonsterSprite monster={eArmy.monsters[1]} scale={1.08} dir={1} time={time} />
                  )}

                  {e.kind === 'boss' && (
                    <FactionMonsterSprite monster={eArmy.monsters[2]} scale={0.78} dir={1} time={time} />
                  )}

                  {e.kind === 'armored' && (
                    <g transform="scale(0.76)">
                      <rect x="-11" y="-10" width="22" height="20" rx="4" fill={eArmy.armorColor} stroke="#0F172A" strokeWidth="1.8" />
                      <rect x="-14" y="-6" width="8" height="14" rx="2" fill={eArmy.primaryColor} stroke="#0F172A" strokeWidth="1.4" />
                      <circle cx="0" cy="-12" r="5.5" fill="#CBD5E1" stroke="#0F172A" strokeWidth="1.4" />
                      <FactionUnitHelmet army={eArmy} size={0.85} />
                    </g>
                  )}

                  {e.kind === 'healer' && (
                    <g transform="scale(0.76)">
                      <polygon points="-9,9 0,-11 9,9" fill="#059669" stroke="#0F172A" strokeWidth="1.5" />
                      <circle cx="0" cy="-11" r="5" fill="#D1FAE5" stroke="#0F172A" strokeWidth="1.3" />
                      <rect x="-1.5" y="-5" width="3" height="8" fill="#FFFFFF" />
                      <rect x="-4" y="-2.5" width="8" height="3" fill="#FFFFFF" />
                    </g>
                  )}

                  {e.kind === 'raider' && (
                    <g transform="scale(0.76)">
                      <circle cx="0" cy="-1" r="9.5" fill={e.slowTimer > 0 ? '#38BDF8' : eArmy.primaryColor} stroke="#0F172A" strokeWidth="1.6" />
                      <circle cx="0" cy="-9" r="5" fill={eArmy.armorColor} stroke="#FFFFFF" strokeWidth="1.1" />
                      <FactionUnitHelmet army={eArmy} size={0.85} />
                      <line x1="8" y1="-2" x2="12" y2="-11" stroke={eArmy.accentColor} strokeWidth="2" strokeLinecap="round" />
                    </g>
                  )}

                  <rect x={isColossus ? -20 : -13} y={isColossus ? -48 : isBoss ? -36 : -22} width={isColossus ? 40 : 26} height={isColossus ? 4.8 : 4} rx={2} fill="#0F172A" />
                  <rect
                    x={isColossus ? -19 : -12}
                    y={isColossus ? -47 : isBoss ? -35 : -21}
                    width={Math.max(2, (e.hp / e.maxHp) * (isColossus ? 38 : 24))}
                    height={isColossus ? 2.8 : 2}
                    rx={1.5}
                    fill={isColossus ? '#EF4444' : isBoss ? '#FACC15' : e.kind === 'healer' ? '#4ADE80' : '#22C55E'}
                  />
                  {isColossus && (
                    <text x="0" y="-53" textAnchor="middle" fill="#FEF08A" fontSize="8.5" fontWeight="900" stroke="#7F1D1D" strokeWidth="2" paintOrder="stroke">
                      {isAr ? 'عملاق حصار' : 'COLOSSUS'}
                    </text>
                  )}
                </g>
              );
            })}

            <ArcProjectileLayer items={arcs} glowFilter="url(#td-glow)" />

            {bursts.map((bu) => {
              const p = 1 - bu.life / bu.maxLife;
              return (
                <g key={bu.id} opacity={Math.max(0, 1 - p)}>
                  <circle cx={bu.x} cy={bu.y} r={bu.radius * (0.25 + p * 0.85)} fill="none" stroke={bu.color} strokeWidth={3.5 * (1 - p) + 1} />
                  <circle cx={bu.x} cy={bu.y} r={bu.radius * (0.15 + p * 0.45)} fill={bu.color} opacity={0.45} />
                </g>
              );
            })}

            <AmbientAtmosphere width={740} height={380} level={level} time={time} count={14} />
            <FloatingTextLayer items={floaters} />
          </g>

          <GodRaysOverlay width={920} height={470} prefix="td" />
          <rect x="0" y="0" width="920" height="470" fill="url(#td-sun)" pointerEvents="none" />
          <rect x="0" y="0" width="920" height="470" fill="url(#td-vignette)" pointerEvents="none" />
        </svg>
      </div>
      <p className="text-[11px] text-[#475569] flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 font-semibold text-[#B91C1C]">● {isAr ? 'أحمر = عدو (يمشي نحو اليمين)' : 'Red = Enemy (marches right)'}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-[#0369A1]">● {isAr ? 'أزرق = قلعتك وحراسك' : 'Blue = Your Castle & Guards'}</span>
        <span className="inline-flex items-center gap-1 font-semibold text-[#B45309]">● {isAr ? 'برتقالي = فخ طريق' : 'Orange = Road Trap'}</span>
        <span>·</span>
        <span>
          {isAr
            ? 'كومبو ذكي: اضرب الأعداء المجمّدين بالمدفع الانفجاري لضرر SHATTER (+35%).'
            : 'Combo: Hit Frost-slowed enemies with a Mortar for +35% SHATTER damage.'}
        </span>
      </p>
    </div>
  );
}
