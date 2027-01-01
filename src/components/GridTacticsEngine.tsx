import { useCallback, useEffect, useMemo, useState } from 'react';
import { playLevelSfx } from '../utils/gameAudioEngine';
import { ScenarioBuffEvent, StrategyLevelSpec, StrategyScenario } from '../types/strategy';
import {
  AmbientAtmosphere,
  AncientRuinPillar,
  ArcaneCrystalCluster,
  FantasyOakTree,
  FantasyPineTree,
  FloatingText,
  FloatingTextLayer,
  GodRaysOverlay,
  MedievalLanternPost,
  StrategySvgDefs,
} from './strategyVfx';

type TerrainKind = 'plain' | 'cover' | 'shrine' | 'vantage';

interface GridUnit {
  id: string;
  team: 'player' | 'enemy';
  role: 'knight' | 'archer' | 'scout' | 'foe' | 'sniper' | 'boss';
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  atk: number;
  range: number;
  acted: boolean;
}

interface TacticsFx {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
}

function terrainAt(x: number, y: number): TerrainKind {
  if ((x === 2 && y === 1) || (x === 3 && y === 3)) return 'cover';
  if ((x === 2 && y === 4) || (x === 3 && y === 0)) return 'shrine';
  if ((x === 1 && y === 2) || (x === 4 && y === 2)) return 'vantage';
  return 'plain';
}

export function GridTacticsEngine({
  level,
  isAr,
  muted,
  scenario,
  scenarioBuff,
  onWin,
  onLose,
  paused,
}: {
  level: StrategyLevelSpec;
  isAr: boolean;
  muted: boolean;
  scenario?: StrategyScenario;
  scenarioBuff?: ScenarioBuffEvent | null;
  onWin: (score: number) => void;
  onLose: (score: number) => void;
  paused: boolean;
}) {
  const cols = 6;
  const rows = 5;
  const tileW = 92;
  const tileH = 68;
  const originX = 84;
  const originY = 38;

  const initialUnits = useMemo<GridUnit[]>(() => {
    const pHp = level.weaponTier.hp;
    const pAtk = level.weaponTier.damage;
    const eHp = Math.round(62 * level.difficultyMult);
    const eAtk = Math.round(15 * level.difficultyMult);
    return [
      { id: 'p1', team: 'player', role: 'knight', name: level.heroRank, x: 0, y: 1, hp: pHp + 24, maxHp: pHp + 24, atk: pAtk + 6, range: 1, acted: false },
      { id: 'p2', team: 'player', role: 'archer', name: isAr ? 'رامي' : 'Archer', x: 0, y: 3, hp: pHp - 8, maxHp: pHp - 8, atk: pAtk + 2, range: 3, acted: false },
      { id: 'p3', team: 'player', role: 'scout', name: isAr ? 'طليعة' : 'Scout', x: 1, y: 2, hp: pHp + 4, maxHp: pHp + 4, atk: pAtk + 3, range: 2, acted: false },
      { id: 'e1', team: 'enemy', role: 'foe', name: level.enemyName, x: 4, y: 1, hp: eHp, maxHp: eHp, atk: eAtk, range: 1, acted: false },
      {
        id: 'e2',
        team: 'enemy',
        role: level.hasBoss ? 'boss' : 'foe',
        name: level.hasBoss && level.bossName ? level.bossName : level.enemyName,
        x: 5,
        y: 2,
        hp: eHp + (level.hasBoss ? 60 : 0),
        maxHp: eHp + (level.hasBoss ? 60 : 0),
        atk: eAtk + (level.hasBoss ? 7 : 0),
        range: level.hasBoss ? 2 : 1,
        acted: false,
      },
      { id: 'e3', team: 'enemy', role: 'sniper', name: isAr ? 'قناص الظل' : 'Shadow Sniper', x: 5, y: 3, hp: Math.round(eHp * 0.85), maxHp: Math.round(eHp * 0.85), atk: eAtk + 2, range: 3, acted: false },
    ];
  }, [level, isAr]);

  const [units, setUnits] = useState<GridUnit[]>(initialUnits);
  const [selectedId, setSelectedId] = useState<string | null>('p1');
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [turn, setTurn] = useState<'player' | 'enemy'>('player');
  const [turnNum, setTurnNum] = useState(1);
  const [maxTurns, setMaxTurns] = useState(level.targetTurns + 4);
  const [ambushSpawned, setAmbushSpawned] = useState(false);
  const [ambush2Spawned, setAmbush2Spawned] = useState(false);
  const [score, setScore] = useState(0);
  const [fx, setFx] = useState<TacticsFx | null>(null);
  const [floaters, setFloaters] = useState<FloatingText[]>([]);
  const [time, setTime] = useState(0);
  const [lastLog, setLastLog] = useState(
    isAr
      ? `الهدف: اهزم ${scenario?.rivalNameAr ?? 'فرقة العدو'} خلال ${level.targetTurns + 4} أدوار!`
      : `Objective: Defeat ${scenario?.rivalName ?? 'enemy squad'} within ${level.targetTurns + 4} turns!`
  );

  // Apply live mid-battle scenario dilemma buffs
  const [lastBuffSeq, setLastBuffSeq] = useState(0);
  useEffect(() => {
    if (!scenarioBuff || scenarioBuff.seq === lastBuffSeq) return;
    setLastBuffSeq(scenarioBuff.seq);
    if (scenarioBuff.choice === 'a') {
      setUnits((prev) => {
        const next = prev.map((u) => (u.team === 'player' ? { ...u, atk: u.atk + 14 } : { ...u }));
        const foe = next.find((u) => u.team === 'enemy' && u.hp > 0);
        if (foe) foe.hp = Math.max(1, foe.hp - 22);
        return next;
      });
      setLastLog(isAr ? 'أمر الهجوم الخاطف: +14 هجوم لجميع الحلفاء وضربة خاطفة!' : 'Fury Charge: +14 ATK to all allies & strike!');
      playLevelSfx('boom', !muted);
    } else {
      setUnits((prev) => prev.map((u) => (u.team === 'player' ? { ...u, hp: Math.min(u.maxHp, u.hp + 38) } : u)));
      setMaxTurns((m) => m + 2);
      setLastLog(isAr ? 'ترميم الملاذ: +38 صحة لكل الحلفاء و+2 أدوار إضافية!' : 'Sanctuary: +38 HP to all allies & +2 turns!');
      playLevelSfx('levelup', !muted);
    }
  }, [scenarioBuff, lastBuffSeq, isAr, muted]);

  useEffect(() => {
    if (paused) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setTime((t) => t + dt);
      setFloaters((prev) => prev.map((f) => ({ ...f, life: f.life - dt })).filter((f) => f.life > 0));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused]);

  const centerOf = (gx: number, gy: number) => ({
    cx: originX + gx * tileW + tileW / 2,
    cy: originY + gy * tileH + tileH / 2,
  });

  const pushFloater = useCallback((gx: number, gy: number, text: string, color: string, scale = 1) => {
    const { cx, cy } = centerOf(gx, gy);
    setFloaters((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), x: cx, y: cy - 26, text, color, life: 0.95, maxLife: 0.95, scale },
    ]);
  }, []);

  const flashFx = useCallback((ax: number, ay: number, bx: number, by: number, color: string) => {
    const a = centerOf(ax, ay);
    const b = centerOf(bx, by);
    setFx({ x1: a.cx, y1: a.cy - 8, x2: b.cx, y2: b.cy - 8, color });
    window.setTimeout(() => setFx(null), 260);
  }, []);

  // Compute combat damage including Terrain Cover, Vantage, and Flanking bonuses!
  const computeDamage = useCallback((attacker: GridUnit, defender: GridUnit, all: GridUnit[]) => {
    const atkTerrain = terrainAt(attacker.x, attacker.y);
    const defTerrain = terrainAt(defender.x, defender.y);
    let dmg = attacker.atk;
    if (atkTerrain === 'vantage') dmg *= 1.2;
    if (defTerrain === 'cover') dmg *= 0.75;
    // Flanking bonus: +20% if another ally is adjacent to the defender
    const flanked = all.some(
      (u) =>
        u.hp > 0 &&
        u.team === attacker.team &&
        u.id !== attacker.id &&
        Math.abs(u.x - defender.x) + Math.abs(u.y - defender.y) <= 1
    );
    if (flanked) dmg *= 1.2;
    return { dmg: Math.max(6, Math.round(dmg)), flanked, onCover: defTerrain === 'cover' };
  }, []);

  // Utility-Scoring Tactical Enemy AI (evaluates kills, cover, shrines, flanking & kiting!)
  const runEnemyTurn = useCallback(
    (currentUnits: GridUnit[]) => {
      if (paused) return;
      window.setTimeout(() => {
        const next = currentUnits.map((u) => ({ ...u }));
        const enemies = next.filter((u) => u.team === 'enemy' && u.hp > 0);
        let logMsg = isAr ? 'نفذ الذكاء التكتيكي للعدو مناورة محسوبة.' : 'Enemy tactical AI executed maneuvers.';

        for (const en of enemies) {
          const players = next.filter((u) => u.team === 'player' && u.hp > 0);
          if (players.length === 0) break;

          // Build candidate move tiles: stay OR step 1 tile orthogonally
          const moves = [{ x: en.x, y: en.y }];
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = en.x + dx;
            const ny = en.y + dy;
            if (nx < 0 || nx >= cols || ny < 0 || ny >= rows) continue;
            if (!next.some((u) => u.hp > 0 && u.x === nx && u.y === ny)) {
              moves.push({ x: nx, y: ny });
            }
          }

          let bestScore = -9999;
          let bestMove = moves[0];
          let bestTarget: GridUnit | null = null;

          for (const mv of moves) {
            const terr = terrainAt(mv.x, mv.y);
            let tileBonus = 0;
            if (terr === 'cover') tileBonus += 14;
            if (terr === 'vantage') tileBonus += 16;
            if (terr === 'shrine' && en.hp < en.maxHp * 0.65) tileBonus += 28;

            // Evaluate attacking every player in range from mv
            const ghost: GridUnit = { ...en, x: mv.x, y: mv.y };
            let canHitAny = false;
            for (const pl of players) {
              const dist = Math.abs(pl.x - mv.x) + Math.abs(pl.y - mv.y);
              if (dist <= en.range) {
                canHitAny = true;
                const { dmg, flanked } = computeDamage(ghost, pl, next);
                const killBonus = dmg >= pl.hp ? 90 : 0;
                const rangeSafety = en.range >= 3 && dist >= 2 ? 22 : en.range >= 3 && dist === 1 ? -18 : 0;
                const val = tileBonus + dmg * 2.1 + killBonus + (flanked ? 18 : 0) + rangeSafety;
                if (val > bestScore) {
                  bestScore = val;
                  bestMove = mv;
                  bestTarget = pl;
                }
              }
            }

            if (!canHitAny) {
              // Advance toward nearest player (or keep range if sniper)
              const nearest = [...players].sort(
                (a, b) => Math.abs(a.x - mv.x) + Math.abs(a.y - mv.y) - (Math.abs(b.x - mv.x) + Math.abs(b.y - mv.y))
              )[0];
              const d = Math.abs(nearest.x - mv.x) + Math.abs(nearest.y - mv.y);
              const val = tileBonus - d * 9 + (en.range >= 3 && d === 3 ? 16 : 0);
              if (val > bestScore) {
                bestScore = val;
                bestMove = mv;
                bestTarget = null;
              }
            }
          }

          en.x = bestMove.x;
          en.y = bestMove.y;
          if (bestTarget) {
            const { dmg, flanked } = computeDamage(en, bestTarget, next);
            bestTarget.hp -= dmg;
            flashFx(en.x, en.y, bestTarget.x, bestTarget.y, flanked ? '#F59E0B' : '#EF4444');
            pushFloater(bestTarget.x, bestTarget.y, flanked ? `FLANK -${dmg}` : `-${dmg}`, flanked ? '#FACC15' : '#F87171', flanked ? 1.1 : 1);
            playLevelSfx('hurt', !muted);
            logMsg = `${en.name} → ${bestTarget.name} (-${dmg}${flanked ? ' FLANK' : ''})`;
          }
        }

        // Shrine healing tick at start of new turn for units standing on shrines!
        for (const u of next) {
          if (u.hp > 0 && terrainAt(u.x, u.y) === 'shrine' && u.hp < u.maxHp) {
            u.hp = Math.min(u.maxHp, u.hp + 12);
            pushFloater(u.x, u.y, '+12 HP', '#4ADE80', 0.9);
          }
        }

        // Dramatic Turn 3 Flanking Ambush!
        const nextTurn = turnNum + 1;
        if (nextTurn === 3 && !ambushSpawned && scenario) {
          const empty = [
            { x: 5, y: 0 },
            { x: 5, y: 4 },
            { x: 4, y: 4 },
          ].find((pos) => !next.some((u) => u.hp > 0 && u.x === pos.x && u.y === pos.y));
          if (empty) {
            const ambHp = Math.round(48 * level.difficultyMult);
            next.push({
              id: `amb-${Date.now()}`,
              team: 'enemy',
              role: 'foe',
              name: isAr ? 'تعزيزات الكمين' : 'Ambush Raider',
              x: empty.x,
              y: empty.y,
              hp: ambHp,
              maxHp: ambHp,
              atk: Math.round(14 * level.difficultyMult),
              range: 1,
              acted: false,
            });
            setAmbushSpawned(true);
            pushFloater(empty.x, empty.y, isAr ? 'كمين!' : 'AMBUSH!', '#F87171', 1.25);
            logMsg = isAr
              ? `كمين ${scenario.rivalNameAr}! وصلت تعزيزات مفاجئة!`
              : `${scenario.rivalName} Ambush! Reinforcements entered the courtyard!`;
          }
        }

        // Second Elite Turn 5 Flanking Ambush!
        if (nextTurn === 5 && !ambush2Spawned && scenario) {
          const empty = [
            { x: 5, y: 2 },
            { x: 5, y: 1 },
            { x: 4, y: 0 },
            { x: 5, y: 4 },
          ].find((pos) => !next.some((u) => u.hp > 0 && u.x === pos.x && u.y === pos.y));
          if (empty) {
            const eliteHp = Math.round(62 * level.difficultyMult);
            next.push({
              id: `amb2-${Date.now()}`,
              team: 'enemy',
              role: 'sniper',
              name: isAr ? 'قناص الحرس الملكي' : 'Elite Flank Sniper',
              x: empty.x,
              y: empty.y,
              hp: eliteHp,
              maxHp: eliteHp,
              atk: Math.round(17 * level.difficultyMult),
              range: 3,
              acted: false,
            });
            setAmbush2Spawned(true);
            pushFloater(empty.x, empty.y, isAr ? 'كمين ثانٍ!' : 'FLANK AMBUSH!', '#FACC15', 1.3);
            logMsg = isAr
              ? `الكمين الثاني لـ ${scenario.rivalNameAr}! قناص نخبة يطوّق الساحة!`
              : `${scenario.rivalName}'s 2nd ambush! An elite sniper flanks the field!`;
          }
        }

        const alivePlayers = next.filter((u) => u.team === 'player' && u.hp > 0);
        const aliveEnemies = next.filter((u) => u.team === 'enemy' && u.hp > 0);
        setUnits(next.filter((u) => u.hp > 0).map((u) => ({ ...u, acted: false })));
        setTurn('player');
        setTurnNum(nextTurn);
        setLastLog(logMsg);

        if (alivePlayers.length === 0 || nextTurn > maxTurns) onLose(score);
        else if (aliveEnemies.length === 0) onWin(score + 320);
      }, 420);
    },
    [ambush2Spawned, ambushSpawned, computeDamage, flashFx, isAr, level.difficultyMult, maxTurns, muted, onLose, onWin, paused, pushFloater, scenario, score, turnNum]
  );

  const selectedUnit = units.find((u) => u.id === selectedId && u.hp > 0 && u.team === 'player') ?? null;

  const handleTileClick = (tx: number, ty: number) => {
    if (paused || turn !== 'player') return;
    const occ = units.find((u) => u.x === tx && u.y === ty && u.hp > 0);

    if (occ && occ.team === 'player') {
      setSelectedId(occ.id);
      return;
    }
    if (!selectedUnit || selectedUnit.acted) return;

    const dist = Math.abs(tx - selectedUnit.x) + Math.abs(ty - selectedUnit.y);
    let nextUnits = units.map((u) => ({ ...u }));
    let didAct = false;

    if (occ && occ.team === 'enemy' && dist <= selectedUnit.range) {
      const target = nextUnits.find((u) => u.id === occ.id)!;
      const actor = nextUnits.find((u) => u.id === selectedUnit.id)!;
      const { dmg, flanked, onCover } = computeDamage(actor, target, nextUnits);
      target.hp -= dmg;
      actor.acted = true;
      didAct = true;
      flashFx(actor.x, actor.y, target.x, target.y, flanked ? '#FACC15' : level.weaponColor);
      pushFloater(
        target.x,
        target.y,
        target.hp <= 0 ? 'KO!' : flanked ? `FLANK -${dmg}` : onCover ? `COVER -${dmg}` : `-${dmg}`,
        target.hp <= 0 ? '#FACC15' : flanked ? '#38BDF8' : '#FFFFFF',
        target.hp <= 0 ? 1.25 : 1
      );
      const pts = target.hp <= 0 ? (target.role === 'boss' ? 280 : 130) : 40;
      setScore((s) => s + pts);
      playLevelSfx(target.hp <= 0 ? 'boom' : 'shoot', !muted, 420);
      setLastLog(`${actor.name} → ${target.name} (-${dmg}${flanked ? ' · FLANK +20%' : ''})`);
    } else if (!occ && dist === 1) {
      const actor = nextUnits.find((u) => u.id === selectedUnit.id)!;
      actor.x = tx;
      actor.y = ty;
      actor.acted = true;
      didAct = true;
      playLevelSfx('jump', !muted);
      const tKind = terrainAt(tx, ty);
      if (tKind !== 'plain') {
        pushFloater(tx, ty, tKind === 'cover' ? '+DEF' : tKind === 'vantage' ? '+ATK' : '+HEAL', '#38BDF8', 0.85);
      }
      setLastLog(`${actor.name} → (${tx + 1}, ${ty + 1})`);
    }

    if (!didAct) return;
    nextUnits = nextUnits.filter((u) => u.hp > 0);
    setUnits(nextUnits);

    if (nextUnits.filter((u) => u.team === 'enemy').length === 0) {
      onWin(score + 380);
      return;
    }
    if (nextUnits.filter((u) => u.team === 'player').every((u) => u.acted)) {
      setTurn('enemy');
      runEnemyTurn(nextUnits);
    }
  };

  // Predictive attack preview when hovering an enemy in range
  const preview = useMemo(() => {
    if (!selectedUnit || selectedUnit.acted || !hoverTile) return null;
    const foe = units.find((u) => u.team === 'enemy' && u.x === hoverTile.x && u.y === hoverTile.y && u.hp > 0);
    if (!foe) return null;
    const dist = Math.abs(foe.x - selectedUnit.x) + Math.abs(foe.y - selectedUnit.y);
    if (dist > selectedUnit.range) return null;
    const res = computeDamage(selectedUnit, foe, units);
    return { foe, a: centerOf(selectedUnit.x, selectedUnit.y), b: centerOf(foe.x, foe.y), ...res };
  }, [selectedUnit, hoverTile, units, computeDamage]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-3 font-code tabular-nums text-[#111827]">
          <span className={turnNum >= maxTurns - 1 ? 'text-[#DC2626] font-semibold' : ''}>
            {isAr ? 'الدور:' : 'Turn:'} <strong>{turnNum}/{maxTurns}</strong>
          </span>
          <span>·</span>
          <span>{turn === 'player' ? (isAr ? 'دورك' : 'Your Turn') : (isAr ? 'ذكاء العدو يفكر...' : 'AI Thinking...')}</span>
          <span>·</span>
          <span>{isAr ? 'النقاط:' : 'Score:'} <strong>{score}</strong></span>
        </div>
        <button
          type="button"
          onClick={() => {
            if (turn === 'player') {
              setTurn('enemy');
              runEnemyTurn(units);
            }
          }}
          disabled={turn !== 'player'}
          className="px-3 py-1 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white font-semibold cursor-pointer disabled:opacity-50"
        >
          {isAr ? 'إنهاء الدور' : 'End Turn'}
        </button>
      </div>

      <div className="rounded-xl overflow-hidden border-2 border-[#0F172A] shadow-sm" style={{ backgroundColor: level.palette.boardBg }}>
        <svg viewBox="0 0 720 416" className="w-full h-auto block select-none">
          <StrategySvgDefs prefix="gt" />

          {/* Enchanted Medieval Courtyard Rim: Forest, Ruins, Crystals & Corner Braziers */}
          <FantasyPineTree x={36} y={70} scale={1.05} />
          <FantasyOakTree x={36} y={196} scale={0.98} />
          <AncientRuinPillar x={40} y={292} scale={0.92} glow="url(#gt-glow)" />
          <MedievalLanternPost x={56} y={356} time={time} glow="url(#gt-glow)" />

          <FantasyOakTree x={684} y={74} scale={1.02} />
          <ArcaneCrystalCluster x={684} y={180} scale={1.0} color="#A855F7" glow="url(#gt-glow)" />
          <FantasyPineTree x={684} y={288} scale={1.1} />
          <MedievalLanternPost x={662} y={356} time={time} glow="url(#gt-glow)" />

          {/* Arena Bevel Stone Courtyard */}
          <rect x={originX - 10} y={originY - 8} width={cols * tileW + 20} height={rows * tileH + 26} rx="14" fill="rgba(2,6,23,0.48)" stroke="#475569" strokeWidth="2.4" />

          {/* 6x5 Tactical Tiles with Interactive Terrain Bonuses */}
          {Array.from({ length: rows }).map((_, gy) =>
            Array.from({ length: cols }).map((__, gx) => {
              const unit = units.find((u) => u.x === gx && u.y === gy && u.hp > 0);
              const terr = terrainAt(gx, gy);
              const dist = selectedUnit ? Math.abs(gx - selectedUnit.x) + Math.abs(gy - selectedUnit.y) : 99;
              const canMove = Boolean(selectedUnit && !selectedUnit.acted && !unit && dist === 1);
              const canAtk = Boolean(selectedUnit && !selectedUnit.acted && unit?.team === 'enemy' && dist <= selectedUnit.range);
              const isSelected = unit?.id === selectedId;
              const tx = originX + gx * tileW;
              const ty = originY + gy * tileH;
              return (
                <g
                  key={`${gx}-${gy}`}
                  className="cursor-pointer"
                  onClick={() => handleTileClick(gx, gy)}
                  onMouseEnter={() => setHoverTile({ x: gx, y: gy })}
                  onMouseLeave={() => setHoverTile(null)}
                >
                  <rect
                    x={tx + 2}
                    y={ty + 2}
                    width={tileW - 4}
                    height={tileH - 4}
                    rx="7"
                    fill={(gx + gy) % 2 === 0 ? level.palette.tileA : level.palette.tileB}
                    stroke={canAtk ? '#EF4444' : canMove ? '#38BDF8' : isSelected ? '#FACC15' : 'rgba(255,255,255,0.12)'}
                    strokeWidth={canAtk || canMove || isSelected ? 2.8 : 1.1}
                  />

                  {/* Medieval-Fantasy Landmark Props */}
                  {terr === 'cover' && (
                    <g transform={`translate(${tx + 10} ${ty + 10})`} opacity="0.95">
                      <rect x="0" y="2" width="22" height="10" rx="2" fill="url(#gt-stone)" stroke="#0F172A" strokeWidth="1.2" />
                      <rect x="2" y="-2" width="5" height="5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.9" />
                      <rect x="14" y="-2" width="5" height="5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="0.9" />
                      <text x="68" y="9" textAnchor="end" fill="#E2E8F0" fontSize="8" fontWeight="700">DEF</text>
                    </g>
                  )}
                  {terr === 'shrine' && (
                    <g opacity="0.95">
                      <ellipse cx={tx + tileW / 2} cy={ty + tileH / 2 + 2} rx={20} ry={13} fill="rgba(56,189,248,0.22)" stroke="#7DD3FC" strokeWidth="1.5" />
                      <ellipse cx={tx + tileW / 2} cy={ty + tileH / 2 + 2} rx={10 + Math.sin(time * 4) * 2} ry={6.5} fill="rgba(74,222,128,0.34)" stroke="#86EFAC" strokeWidth="1" />
                      <text x={tx + tileW - 10} y={ty + 16} textAnchor="end" fill="#86EFAC" fontSize="8" fontWeight="700">+HP</text>
                    </g>
                  )}
                  {terr === 'vantage' && (
                    <g opacity="0.95">
                      <rect x={tx + 6} y={ty + 6} width={tileW - 12} height={tileH - 12} rx="6" fill="rgba(250,204,21,0.08)" stroke="#FACC15" strokeWidth="1.5" strokeDasharray="5 3" />
                      <text x={tx + tileW - 10} y={ty + 16} textAnchor="end" fill="#FDE047" fontSize="8" fontWeight="700">ATK</text>
                    </g>
                  )}

                  {canMove && <circle cx={tx + tileW / 2} cy={ty + tileH / 2} r={8} fill="#38BDF8" opacity={0.45} />}
                  {canAtk && (
                    <circle cx={tx + tileW / 2} cy={ty + tileH / 2} r={22} fill="rgba(239,68,68,0.2)" stroke="#EF4444" strokeWidth={1.6} strokeDasharray="5 3" />
                  )}
                </g>
              );
            })
          )}

          {/* Detailed 2.5D Unit Tokens */}
          {units.map((u) => {
            const { cx, cy } = centerOf(u.x, u.y);
            const mainCol = u.team === 'player' ? level.palette.friendlyColor : u.role === 'boss' ? '#991B1B' : u.role === 'sniper' ? '#7E22CE' : level.palette.enemyColor;
            return (
              <g
                key={u.id}
                transform={`translate(${cx} ${cy + 2})`}
                opacity={u.acted ? 0.56 : 1}
                className="cursor-pointer"
                onClick={() => handleTileClick(u.x, u.y)}
                filter="url(#gt-shadow)"
              >
                <ellipse cx="0" cy="18" rx={u.role === 'boss' ? 22 : 17} ry="7.5" fill="rgba(2,6,23,0.4)" />
                <ellipse cx="0" cy="12" rx={u.role === 'boss' ? 20 : 15} ry="6.5" fill={mainCol} stroke="#0F172A" strokeWidth="1.6" />

                {u.role === 'knight' && (
                  <g>
                    {/* Royal Knight: Kite Shield, Plumed Helm & Shining Rune Broadsword */}
                    <path d="M -11 10 L -14 -8 L 14 -8 L 11 10 Z" fill="url(#gt-roof-royal)" stroke="#0F172A" strokeWidth="1.6" />
                    <circle cx="0" cy="-14" r="8" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.6" />
                    <polygon points="0,-27 -5,-20 5,-20" fill="#FACC15" stroke="#78350F" strokeWidth="0.8" />
                    <path d="M -19 -5 L -6 -5 L -6 6 L -12.5 11 L -19 6 Z" fill="#1E3A8A" stroke="#FACC15" strokeWidth="1.6" />
                    <line x1="13" y1="7" x2="18" y2="-19" stroke="#E0F2FE" strokeWidth="3.4" strokeLinecap="round" filter="url(#gt-glow)" />
                    <line x1="10" y1="1" x2="18" y2="1" stroke="#FACC15" strokeWidth="2.4" />
                  </g>
                )}

                {(u.role === 'archer' || u.role === 'sniper') && (
                  <g>
                    <polygon points="-10,12 0,-12 10,12" fill={u.role === 'sniper' ? '#6B21A8' : '#047857'} stroke="#0F172A" strokeWidth="1.6" />
                    <circle cx="0" cy="-14" r="6.5" fill={u.role === 'sniper' ? '#E9D5FF' : '#FDE68A'} stroke="#0F172A" strokeWidth="1.4" />
                    <path d={`M ${u.team === 'player' ? 9 : -9} -17 Q ${u.team === 'player' ? 20 : -20} -4 ${u.team === 'player' ? 9 : -9} 9`} fill="none" stroke={u.role === 'sniper' ? '#E879F9' : '#86EFAC'} strokeWidth="2.6" filter="url(#gt-glow)" />
                  </g>
                )}

                {u.role === 'scout' && (
                  <g>
                    <rect x="-9" y="-8" width="18" height="20" rx="5" fill={mainCol} stroke="#0F172A" strokeWidth="1.6" />
                    <circle cx="0" cy="-13" r="6.5" fill="#E2E8F0" stroke="#0F172A" strokeWidth="1.4" />
                    <line x1="-12" y1="-2" x2="17" y2="-17" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" filter="url(#gt-glow)" />
                  </g>
                )}

                {u.role === 'foe' && (
                  <g>
                    <rect x="-11" y="-8" width="22" height="20" rx="6" fill={mainCol} stroke="#0F172A" strokeWidth="1.6" />
                    <circle cx="0" cy="-14" r="7" fill="#1F2937" stroke="#0F172A" strokeWidth="1.5" />
                    <circle cx="-2.5" cy="-14" r="1.4" fill="#FEF08A" />
                    <circle cx="2.5" cy="-14" r="1.4" fill="#FEF08A" />
                    <line x1="-13" y1="7" x2="-18" y2="-14" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
                  </g>
                )}

                {u.role === 'boss' && (
                  <g>
                    {/* Dark Fantasy Overlord with Flaming Greatsword & Obsidian Crown */}
                    <rect x="-15" y="-12" width="30" height="25" rx="8" fill="#450A0A" stroke="#0F172A" strokeWidth="2" />
                    <circle cx="0" cy="-18" r="9.5" fill="#991B1B" stroke="#0F172A" strokeWidth="1.8" />
                    <polygon points="-10,-25 -4,-36 0,-26 4,-36 10,-25" fill="url(#gt-gold)" stroke="#78350F" strokeWidth="1" />
                    <circle cx="-3" cy="-18" r="2" fill="#FEF08A" filter="url(#gt-glow)" />
                    <circle cx="3" cy="-18" r="2" fill="#FEF08A" filter="url(#gt-glow)" />
                    <line x1="-16" y1="8" x2="-22" y2="-22" stroke="#FB923C" strokeWidth="4" strokeLinecap="round" filter="url(#gt-glow)" />
                  </g>
                )}

                <rect x="-20" y="-31" width="40" height="6" rx="2.5" fill="#0F172A" />
                <rect x="-19" y="-30" width={Math.max(3, (u.hp / u.maxHp) * 38)} height="4" rx="2" fill={u.team === 'player' ? '#22C55E' : '#F59E0B'} />
                <text x="0" y="29" textAnchor="middle" fill="#FFFFFF" fontSize="9.5" fontWeight="800" className="font-code">{u.hp}</text>
              </g>
            );
          })}

          {/* Predictive Attack Arc Preview */}
          {preview && (
            <g pointerEvents="none">
              <path
                d={`M ${preview.a.cx} ${preview.a.cy - 10} Q ${(preview.a.cx + preview.b.cx) / 2} ${Math.min(preview.a.cy, preview.b.cy) - 52} ${preview.b.cx} ${preview.b.cy - 12}`}
                fill="none"
                stroke="#FACC15"
                strokeWidth="2.4"
                strokeDasharray="6 4"
                filter="url(#gt-glow)"
              />
              <rect x={preview.b.cx - 32} y={preview.b.cy - 54} width="64" height="19" rx="5" fill="#0F172A" stroke="#FACC15" strokeWidth="1.2" />
              <text x={preview.b.cx} y={preview.b.cy - 41} textAnchor="middle" fill="#FACC15" fontSize="10" fontWeight="800" className="font-code">
                {preview.dmg >= preview.foe.hp ? 'KO!' : `-${preview.dmg}${preview.flanked ? '!' : ''}`}
              </text>
            </g>
          )}

          {fx && (
            <g filter="url(#gt-glow)">
              <line x1={fx.x1} y1={fx.y1} x2={fx.x2} y2={fx.y2} stroke={fx.color} strokeWidth="6" strokeLinecap="round" opacity="0.55" />
              <line x1={fx.x1} y1={fx.y1} x2={fx.x2} y2={fx.y2} stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          )}

          <AmbientAtmosphere width={720} height={416} level={level} time={time} count={12} />
          <FloatingTextLayer items={floaters} />

          <GodRaysOverlay width={720} height={416} prefix="gt" />
          <rect x="0" y="0" width="720" height="416" fill="url(#gt-sun)" pointerEvents="none" />
          <rect x="0" y="0" width="720" height="416" fill="url(#gt-vignette)" pointerEvents="none" />
        </svg>
      </div>
      <p className="text-xs text-[#5B6472]">{lastLog}</p>
    </div>
  );
}
