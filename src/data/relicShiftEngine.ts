import {
  CardinalDir,
  ChannelId,
  MirrorSlash,
  RealmPresence,
  RelicMovableEntity,
  RelicRealm,
  RelicTileSpec,
  RelicWorldLevel,
} from '../types/relicShift';

export interface BeamSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface BeamBouncePoint {
  x: number;
  y: number;
}

export interface RelicChamberState {
  world: RelicWorldLevel;
  realm: RelicRealm;
  player: { x: number; y: number; facing: CardinalDir };
  movables: (RelicMovableEntity & { consumed?: boolean })[];
  fixedMirrors: Record<string, MirrorSlash>;
  leverStates: Record<string, boolean>;
  filledPits: string[];
  relicCollected: boolean;
  scarabCollected: boolean;
  moves: number;
  activeChannels: ChannelId[];
  beams: BeamSegment[][];
  bouncePoints: BeamBouncePoint[];
  won: boolean;
}

export interface RelicSnapshot {
  realm: RelicRealm;
  player: { x: number; y: number; facing: CardinalDir };
  movables: (RelicMovableEntity & { consumed?: boolean })[];
  fixedMirrors: Record<string, MirrorSlash>;
  leverStates: Record<string, boolean>;
  filledPits: string[];
  relicCollected: boolean;
  scarabCollected: boolean;
  moves: number;
}

export function tileKey(x: number, y: number): string {
  return `${x},${y}`;
}

export function isPresentInRealm(presence: RealmPresence, realm: RelicRealm): boolean {
  if (presence === 'both') return true;
  return realm === 'A' ? presence === 'realmA' : presence === 'realmB';
}

export function dirDelta(dir: CardinalDir): [number, number] {
  if (dir === 'N') return [0, -1];
  if (dir === 'E') return [1, 0];
  if (dir === 'S') return [0, 1];
  return [-1, 0];
}

export function deltaToDir(dx: number, dy: number): CardinalDir {
  if (dx > 0) return 'E';
  if (dx < 0) return 'W';
  if (dy > 0) return 'S';
  return 'N';
}

function getTileMap(world: RelicWorldLevel): Map<string, RelicTileSpec> {
  const m = new Map<string, RelicTileSpec>();
  for (const t of world.tiles) m.set(tileKey(t.x, t.y), t);
  return m;
}

function reflectDir(dx: number, dy: number, slash: MirrorSlash): [number, number] {
  // '/' reflects E->N, W->S, S->W, N->E
  if (slash === 'slash') return [-dy, -dx];
  // '\' reflects E->S, W->N, S->E, N->W
  return [dy, dx];
}

function traceAllBeams(
  world: RelicWorldLevel,
  tileMap: Map<string, RelicTileSpec>,
  realm: RelicRealm,
  movables: (RelicMovableEntity & { consumed?: boolean })[],
  fixedMirrors: Record<string, MirrorSlash>,
  channels: Set<ChannelId>
): {
  beams: BeamSegment[][];
  bouncePoints: BeamBouncePoint[];
  hitChannels: ChannelId[];
} {
  const beams: BeamSegment[][] = [];
  const bouncePoints: BeamBouncePoint[] = [];
  const hitChannels: ChannelId[] = [];

  for (const t of world.tiles) {
    if (t.kind !== 'emitter' || !t.dir || !isPresentInRealm(t.presence, realm)) continue;
    const segments: BeamSegment[] = [];
    let cx = t.x;
    let cy = t.y;
    let [dx, dy] = dirDelta(t.dir);
    let lastVx = cx;
    let lastVy = cy;

    for (let step = 0; step < 36; step++) {
      cx += dx;
      cy += dy;
      const nt = tileMap.get(tileKey(cx, cy));
      if (!nt) {
        segments.push({ x1: lastVx, y1: lastVy, x2: cx - dx * 0.45, y2: cy - dy * 0.45 });
        break;
      }

      // Check movable entity on this tile first
      const mov = movables.find(
        (m) => !m.consumed && m.x === cx && m.y === cy && isPresentInRealm(m.presence, realm)
      );
      if (mov) {
        segments.push({ x1: lastVx, y1: lastVy, x2: cx, y2: cy });
        if (mov.kind === 'push_mirror' && mov.mirrorDir) {
          bouncePoints.push({ x: cx, y: cy });
          [dx, dy] = reflectDir(dx, dy, mov.mirrorDir);
          lastVx = cx;
          lastVy = cy;
          continue;
        }
        break;
      }

      const present = isPresentInRealm(nt.presence, realm);

      if (nt.kind === 'mirror' && present) {
        const mDir = fixedMirrors[tileKey(cx, cy)] ?? nt.mirrorDir ?? 'slash';
        segments.push({ x1: lastVx, y1: lastVy, x2: cx, y2: cy });
        bouncePoints.push({ x: cx, y: cy });
        [dx, dy] = reflectDir(dx, dy, mDir);
        lastVx = cx;
        lastVy = cy;
        continue;
      }

      if (nt.kind === 'receptor' && present) {
        segments.push({ x1: lastVx, y1: lastVy, x2: cx, y2: cy });
        bouncePoints.push({ x: cx, y: cy });
        if (nt.channel && !hitChannels.includes(nt.channel)) {
          hitChannels.push(nt.channel);
        }
        break;
      }

      if (nt.kind === 'wall' && present) {
        segments.push({ x1: lastVx, y1: lastVy, x2: cx - dx * 0.42, y2: cy - dy * 0.42 });
        break;
      }

      if (nt.kind === 'emitter' && present) {
        segments.push({ x1: lastVx, y1: lastVy, x2: cx - dx * 0.42, y2: cy - dy * 0.42 });
        break;
      }

      if (nt.kind === 'gate' && present && !(nt.channel && channels.has(nt.channel))) {
        segments.push({ x1: lastVx, y1: lastVy, x2: cx - dx * 0.35, y2: cy - dy * 0.35 });
        break;
      }
    }

    if (segments.length > 0) beams.push(segments);
  }

  return { beams, bouncePoints, hitChannels };
}

export function recomputeChamber(state: RelicChamberState): RelicChamberState {
  const tileMap = getTileMap(state.world);
  const channels = new Set<ChannelId>();

  // 1. Plates & Levers
  for (const t of state.world.tiles) {
    if (!t.channel || !isPresentInRealm(t.presence, state.realm)) continue;
    if (t.kind === 'lever' && state.leverStates[tileKey(t.x, t.y)]) {
      channels.add(t.channel);
    }
    if (t.kind === 'plate') {
      const playerOn = state.player.x === t.x && state.player.y === t.y;
      const boxOn = state.movables.some(
        (m) => !m.consumed && m.x === t.x && m.y === t.y && isPresentInRealm(m.presence, state.realm)
      );
      if (playerOn || boxOn) channels.add(t.channel);
    }
  }

  // 2. Two-pass beam resolution so receptor-opened gates propagate beams cleanly
  let trace = traceAllBeams(state.world, tileMap, state.realm, state.movables, state.fixedMirrors, channels);
  for (const ch of trace.hitChannels) channels.add(ch);
  trace = traceAllBeams(state.world, tileMap, state.realm, state.movables, state.fixedMirrors, channels);
  for (const ch of trace.hitChannels) channels.add(ch);

  const relicCollected =
    state.relicCollected ||
    (state.player.x === state.world.relic.x && state.player.y === state.world.relic.y);
  const scarabCollected =
    state.scarabCollected ||
    (state.player.x === state.world.scarab.x && state.player.y === state.world.scarab.y);
  const won =
    relicCollected &&
    state.player.x === state.world.portal.x &&
    state.player.y === state.world.portal.y;

  return {
    ...state,
    relicCollected,
    scarabCollected,
    won,
    activeChannels: Array.from(channels),
    beams: trace.beams,
    bouncePoints: trace.bouncePoints,
  };
}

export function createInitialChamberState(world: RelicWorldLevel): RelicChamberState {
  const fixedMirrors: Record<string, MirrorSlash> = {};
  const leverStates: Record<string, boolean> = {};
  for (const t of world.tiles) {
    if (t.kind === 'mirror') fixedMirrors[tileKey(t.x, t.y)] = t.mirrorDir ?? 'slash';
    if (t.kind === 'lever') leverStates[tileKey(t.x, t.y)] = false;
  }

  const base: RelicChamberState = {
    world,
    realm: world.spawn.realm,
    player: { x: world.spawn.x, y: world.spawn.y, facing: 'E' },
    movables: world.movables.map((m) => ({ ...m, consumed: false })),
    fixedMirrors,
    leverStates,
    filledPits: [],
    relicCollected: false,
    scarabCollected: false,
    moves: 0,
    activeChannels: [],
    beams: [],
    bouncePoints: [],
    won: false,
  };
  return recomputeChamber(base);
}

export function takeSnapshot(s: RelicChamberState): RelicSnapshot {
  return {
    realm: s.realm,
    player: { ...s.player },
    movables: s.movables.map((m) => ({ ...m })),
    fixedMirrors: { ...s.fixedMirrors },
    leverStates: { ...s.leverStates },
    filledPits: [...s.filledPits],
    relicCollected: s.relicCollected,
    scarabCollected: s.scarabCollected,
    moves: s.moves,
  };
}

export function restoreSnapshot(world: RelicWorldLevel, snap: RelicSnapshot): RelicChamberState {
  return recomputeChamber({
    world,
    realm: snap.realm,
    player: { ...snap.player },
    movables: snap.movables.map((m) => ({ ...m })),
    fixedMirrors: { ...snap.fixedMirrors },
    leverStates: { ...snap.leverStates },
    filledPits: [...snap.filledPits],
    relicCollected: snap.relicCollected,
    scarabCollected: snap.scarabCollected,
    moves: snap.moves,
    activeChannels: [],
    beams: [],
    bouncePoints: [],
    won: false,
  });
}

export function isTileWalkable(
  world: RelicWorldLevel,
  x: number,
  y: number,
  realm: RelicRealm,
  activeChannels: ChannelId[],
  filledPits: string[]
): boolean {
  if (x < 0 || y < 0 || x >= world.cols || y >= world.rows) return false;
  if (filledPits.includes(tileKey(x, y))) return true;
  const t = world.tiles.find((tile) => tile.x === x && tile.y === y);
  if (!t || t.kind === 'void') return false;

  const present = isPresentInRealm(t.presence, realm);
  if (!present) {
    // Non-present wall opens into walkable floor; non-present bridge/floor is abyss!
    return t.kind === 'wall';
  }

  if (t.kind === 'wall' || t.kind === 'pit' || t.kind === 'water' || t.kind === 'emitter' || t.kind === 'mirror' || t.kind === 'receptor') {
    return false;
  }
  if (t.kind === 'gate' || t.kind === 'bridge') {
    return Boolean(t.channel && activeChannels.includes(t.channel));
  }
  return true;
}

export interface StepOutcome {
  state: RelicChamberState;
  changed: boolean;
  sfx?: 'step' | 'push' | 'pit_fill' | 'shift' | 'interact' | 'grapple' | 'collect' | 'win' | 'blocked';
  feedback?: string;
  feedbackAr?: string;
  grappleLine?: { fromX: number; fromY: number; toX: number; toY: number };
  pitFillSpot?: { x: number; y: number };
}

export function attemptMoveOrPush(
  cur: RelicChamberState,
  dx: number,
  dy: number,
  pullMode = false
): StepOutcome {
  if (cur.won) return { state: cur, changed: false };
  const facing = deltaToDir(dx, dy);
  const nx = cur.player.x + dx;
  const ny = cur.player.y + dy;

  // Check movable at target tile (push!)
  const movIdx = cur.movables.findIndex(
    (m) => !m.consumed && m.x === nx && m.y === ny && isPresentInRealm(m.presence, cur.realm)
  );

  if (movIdx >= 0) {
    const mov = cur.movables[movIdx];
    const bx = nx + dx;
    const by = ny + dy;
    const occupied = cur.movables.some(
      (m, i) => i !== movIdx && !m.consumed && m.x === bx && m.y === by && isPresentInRealm(m.presence, cur.realm)
    );
    if (occupied) {
      return { state: { ...cur, player: { ...cur.player, facing } }, changed: false, sfx: 'blocked' };
    }

    const destTile = cur.world.tiles.find((t) => t.x === bx && t.y === by);
    const isDestPit =
      destTile?.kind === 'pit' &&
      !cur.filledPits.includes(tileKey(bx, by)) &&
      isPresentInRealm(destTile.presence, cur.realm);

    if (mov.kind === 'box' && isDestPit) {
      const nextMovs = cur.movables.map((m, i) => (i === movIdx ? { ...m, x: bx, y: by, consumed: true } : m));
      const nextFilled = [...cur.filledPits, tileKey(bx, by)];
      const nextState = recomputeChamber({
        ...cur,
        player: { x: nx, y: ny, facing },
        movables: nextMovs,
        filledPits: nextFilled,
        moves: cur.moves + 1,
      });
      return {
        state: nextState,
        changed: true,
        sfx: nextState.won ? 'win' : 'pit_fill',
        pitFillSpot: { x: bx, y: by },
      };
    }

    const destWalkable = isTileWalkable(cur.world, bx, by, cur.realm, cur.activeChannels, cur.filledPits);
    if (!destWalkable) {
      return { state: { ...cur, player: { ...cur.player, facing } }, changed: false, sfx: 'blocked' };
    }

    const nextMovs = cur.movables.map((m, i) => (i === movIdx ? { ...m, x: bx, y: by } : m));
    const nextState = recomputeChamber({
      ...cur,
      player: { x: nx, y: ny, facing },
      movables: nextMovs,
      moves: cur.moves + 1,
    });
    return { state: nextState, changed: true, sfx: nextState.won ? 'win' : 'push' };
  }

  // Normal walk check (plus optional pull if Shift held)
  const targetMovBlocked = cur.movables.some(
    (m) => !m.consumed && m.x === nx && m.y === ny && isPresentInRealm(m.presence, cur.realm)
  );
  if (
    targetMovBlocked ||
    !isTileWalkable(cur.world, nx, ny, cur.realm, cur.activeChannels, cur.filledPits)
  ) {
    return { state: { ...cur, player: { ...cur.player, facing } }, changed: false, sfx: 'blocked' };
  }

  let nextMovs = cur.movables;
  let pulled = false;
  if (pullMode) {
    const behindX = cur.player.x - dx;
    const behindY = cur.player.y - dy;
    const pullIdx = cur.movables.findIndex(
      (m) => !m.consumed && m.x === behindX && m.y === behindY && isPresentInRealm(m.presence, cur.realm)
    );
    if (pullIdx >= 0) {
      nextMovs = cur.movables.map((m, i) =>
        i === pullIdx ? { ...m, x: cur.player.x, y: cur.player.y } : m
      );
      pulled = true;
    }
  }

  const prevRelic = cur.relicCollected;
  const prevScarab = cur.scarabCollected;
  const nextState = recomputeChamber({
    ...cur,
    player: { x: nx, y: ny, facing },
    movables: nextMovs,
    moves: cur.moves + 1,
  });

  const gotItem =
    (!prevRelic && nextState.relicCollected) || (!prevScarab && nextState.scarabCollected);

  return {
    state: nextState,
    changed: true,
    sfx: nextState.won ? 'win' : gotItem ? 'collect' : pulled ? 'push' : 'step',
  };
}

export function attemptPhaseShift(cur: RelicChamberState): StepOutcome {
  if (cur.won) return { state: cur, changed: false };
  const targetRealm: RelicRealm = cur.realm === 'A' ? 'B' : 'A';
  const occupiedByMov = cur.movables.some(
    (m) => !m.consumed && m.x === cur.player.x && m.y === cur.player.y && isPresentInRealm(m.presence, targetRealm)
  );
  // Check with temporary channels of target realm
  const probe = recomputeChamber({ ...cur, realm: targetRealm });
  const safeFloor = isTileWalkable(
    cur.world,
    cur.player.x,
    cur.player.y,
    targetRealm,
    probe.activeChannels,
    cur.filledPits
  );
  if (!safeFloor || occupiedByMov) {
    return {
      state: cur,
      changed: false,
      sfx: 'blocked',
      feedback: 'Stand on permanent stone before shifting dimensions!',
      feedbackAr: 'قف على أرضية دائمة لتتمكن من تبديل البُعد!',
    };
  }
  return {
    state: { ...probe, moves: cur.moves + 1 },
    changed: true,
    sfx: 'shift',
  };
}

export function attemptInteract(cur: RelicChamberState, targetCoord?: { x: number; y: number }): StepOutcome {
  if (cur.won) return { state: cur, changed: false };
  const [fdx, fdy] = dirDelta(cur.player.facing);
  const candidates: { x: number; y: number }[] = targetCoord
    ? [targetCoord]
    : [
        { x: cur.player.x + fdx, y: cur.player.y + fdy },
        { x: cur.player.x, y: cur.player.y },
        { x: cur.player.x + 1, y: cur.player.y },
        { x: cur.player.x - 1, y: cur.player.y },
        { x: cur.player.x, y: cur.player.y + 1 },
        { x: cur.player.x, y: cur.player.y - 1 },
      ];

  for (const c of candidates) {
    if (Math.abs(c.x - cur.player.x) + Math.abs(c.y - cur.player.y) > 1) continue;

    // 1. Movable push_mirror
    const pmIdx = cur.movables.findIndex(
      (m) =>
        !m.consumed &&
        m.kind === 'push_mirror' &&
        m.x === c.x &&
        m.y === c.y &&
        isPresentInRealm(m.presence, cur.realm)
    );
    if (pmIdx >= 0) {
      const nextMovs = cur.movables.map((m, i) =>
        i === pmIdx ? { ...m, mirrorDir: (m.mirrorDir === 'slash' ? 'backslash' : 'slash') as MirrorSlash } : m
      );
      const nextState = recomputeChamber({ ...cur, movables: nextMovs, moves: cur.moves + 1 });
      return { state: nextState, changed: true, sfx: 'interact' };
    }

    // 2. Fixed mirror pedestal
    const k = tileKey(c.x, c.y);
    const tile = cur.world.tiles.find((t) => t.x === c.x && t.y === c.y);
    if (tile?.kind === 'mirror' && isPresentInRealm(tile.presence, cur.realm)) {
      const curDir = cur.fixedMirrors[k] ?? tile.mirrorDir ?? 'slash';
      const nextMirrors = { ...cur.fixedMirrors, [k]: (curDir === 'slash' ? 'backslash' : 'slash') as MirrorSlash };
      const nextState = recomputeChamber({ ...cur, fixedMirrors: nextMirrors, moves: cur.moves + 1 });
      return { state: nextState, changed: true, sfx: 'interact' };
    }

    // 3. Lever toggle
    if (tile?.kind === 'lever' && isPresentInRealm(tile.presence, cur.realm)) {
      const nextLevers = { ...cur.leverStates, [k]: !cur.leverStates[k] };
      const nextState = recomputeChamber({ ...cur, leverStates: nextLevers, moves: cur.moves + 1 });
      return { state: nextState, changed: true, sfx: 'interact' };
    }
  }

  return { state: cur, changed: false };
}

export function findGrappleTarget(cur: RelicChamberState, dir?: CardinalDir): { x: number; y: number } | null {
  const dirs: CardinalDir[] = dir ? [dir] : [cur.player.facing, 'N', 'E', 'S', 'W'];
  for (const d of dirs) {
    const [dx, dy] = dirDelta(d);
    for (let step = 1; step <= 6; step++) {
      const tx = cur.player.x + dx * step;
      const ty = cur.player.y + dy * step;
      if (tx < 0 || ty < 0 || tx >= cur.world.cols || ty >= cur.world.rows) break;
      const tile = cur.world.tiles.find((t) => t.x === tx && t.y === ty);
      if (!tile) break;
      const mov = cur.movables.some(
        (m) => !m.consumed && m.x === tx && m.y === ty && isPresentInRealm(m.presence, cur.realm)
      );
      if (mov) break;
      const present = isPresentInRealm(tile.presence, cur.realm);
      if (tile.kind === 'anchor' && present && step >= 2) {
        return { x: tx, y: ty };
      }
      if (
        (tile.kind === 'wall' || tile.kind === 'emitter' || tile.kind === 'mirror' || tile.kind === 'receptor') &&
        present
      ) {
        break;
      }
      if (tile.kind === 'gate' && present && !(tile.channel && cur.activeChannels.includes(tile.channel))) {
        break;
      }
    }
  }
  return null;
}

export function attemptGrapple(cur: RelicChamberState, preferDir?: CardinalDir): StepOutcome {
  if (cur.won) return { state: cur, changed: false };
  const target = findGrappleTarget(cur, preferDir);
  if (!target) {
    return {
      state: cur,
      changed: false,
      sfx: 'blocked',
      feedback: 'Face a golden Grapple Anchor across a chasm to swing [Space]!',
      feedbackAr: 'وجّه وجهك نحو عمود الخطاف الذهبي عبر الهوة للتأرجح [Space]!',
    };
  }
  const facing = deltaToDir(target.x - cur.player.x, target.y - cur.player.y);
  const nextState = recomputeChamber({
    ...cur,
    player: { x: target.x, y: target.y, facing },
    moves: cur.moves + 1,
  });
  return {
    state: nextState,
    changed: true,
    sfx: nextState.won ? 'win' : 'grapple',
    grappleLine: { fromX: cur.player.x, fromY: cur.player.y, toX: target.x, toY: target.y },
  };
}
