import type { Server as HttpServer } from 'http';
import type { Express, Request, Response } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  BrAirdrop,
  BrBuildingCollider,
  BrChatMessage,
  BrClientMsg,
  BrExplosionEvent,
  BrGameMode,
  BrGlooWall,
  BrGrenade,
  BrKillFeedItem,
  BrLootItem,
  BrMatchSnapshot,
  BrPlayerSnapshot,
  BrRoomSummary,
  BrServerMsg,
  BrShotEvent,
  BrSkinId,
  BrWeaponId,
  BrZoneState,
} from '../src/types/battleRoyale';
import {
  BR_ISLAND_RADIUS,
  BR_MODE_CONFIG,
  BR_SQUAD_NAMES,
  BR_STARTER_ARSENAL,
  BR_TEAM_COLORS,
  BR_WEAPONS,
  brTerrainHeight,
  generateBrBuildings,
  mulberry32,
  pushOutOfBuilding,
  rayHitBuilding,
  rayHitGlooWall,
} from '../src/data/battleRoyaleShared';

const BOT_CALLSIGNS = [
  'ViperX', 'Nova', 'Kairo', 'Blaze', 'Raptor', 'Shadow', 'Pulse', 'Echo9',
  'Titan', 'Frost', 'Jinx', 'Sable', 'Wraith', 'Valkyr', 'Atlas', 'Orion',
  'Drift', 'Apex7', 'Maverick', 'Storm', 'Zed', 'Spectre', 'Reaper', 'Lynx',
  'Falcon', 'Ghost', 'Cobra', 'Striker', 'Nomad', 'Cipher', 'Helix', 'Rogue',
  'Aegis', 'Kestrel', 'Dagger', 'Quake', 'Tango', 'Sierra', 'Omega', 'Vector',
];

const SKINS: BrSkinId[] = ['crimson_striker', 'azure_ghost', 'solar_viper', 'emerald_warden'];
const LOOT_WEAPONS: BrWeaponId[] = ['ak47', 'scar', 'mp40', 'm1887', 'm1014', 'awm', 'groza', 'deagle', 'p90'];

const ZONE_PHASES = [
  { waitSec: 18, shrinkSec: 22, targetRadius: 102, dmg: 2 },
  { waitSec: 14, shrinkSec: 20, targetRadius: 68, dmg: 4 },
  { waitSec: 12, shrinkSec: 18, targetRadius: 40, dmg: 7 },
  { waitSec: 10, shrinkSec: 16, targetRadius: 20, dmg: 12 },
  { waitSec: 8, shrinkSec: 16, targetRadius: 5, dmg: 18 },
];

interface ServerPlayer {
  id: string;
  ws: WebSocket | null;
  name: string;
  isBot: boolean;
  teamId: number;
  teamColor: string;
  skin: BrSkinId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  alive: boolean;
  parachuting: boolean;
  crouching: boolean;
  sprinting: boolean;
  weapon: BrWeaponId;
  secondaryWeapon: BrWeaponId;
  magAmmo: Record<BrWeaponId, number>;
  reloadUntil: number;
  nextFireAt: number;
  medkits: number;
  glooWalls: number;
  grenades: number;
  kills: number;
  damage: number;
  lastShotAt: number;
  hitFlashAt: number;
  // Bot AI internals
  botGoalX: number;
  botGoalZ: number;
  botDecisionAt: number;
  botStrafeDir: number;
  botSkill: number;
}

interface ServerRoom {
  roomCode: string;
  mode: BrGameMode;
  status: 'lobby' | 'dropping' | 'active' | 'ended';
  mapSeed: number;
  buildings: BrBuildingCollider[];
  tick: number;
  createdAt: number;
  endedAt: number | null;
  lastActivityAt: number;
  countdownSec: number;
  dropPhaseEndsAt: number;
  nextAirdropAt: number;
  zone: BrZoneState;
  zoneStartX: number;
  zoneStartZ: number;
  zoneStartRadius: number;
  zonePhaseEndsAt: number;
  players: Map<string, ServerPlayer>;
  glooWalls: BrGlooWall[];
  loot: BrLootItem[];
  airdrops: BrAirdrop[];
  grenades: BrGrenade[];
  killFeed: BrKillFeedItem[];
  chat: BrChatMessage[];
  winnerTeamId: number | null;
  winnerNames: string[];
  idSeq: number;
}

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function sanitizeName(raw: string): string {
  const cleaned = raw.replace(/[^\w\s-]/g, '').trim().slice(0, 18);
  return cleaned || 'Operator';
}

function sanitizeChat(raw: string): string {
  return raw.replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
}

function clamp(v: number, mn: number, mx: number): number {
  return Math.max(mn, Math.min(mx, v));
}

function spawnLootForRoom(room: ServerRoom): BrLootItem[] {
  const rng = mulberry32(room.mapSeed + 901);
  const items: BrLootItem[] = [];
  for (let i = 0; i < 95; i++) {
    let x = 0;
    let z = 0;
    let tries = 0;
    while (tries < 8) {
      const ang = rng() * Math.PI * 2;
      const rad = 10 + Math.sqrt(rng()) * (BR_ISLAND_RADIUS - 28);
      x = Math.cos(ang) * rad;
      z = Math.sin(ang) * rad;
      const inside = room.buildings.some((b) => pushOutOfBuilding(x, z, 1.4, b).hit);
      if (!inside) break;
      tries++;
    }
    const y = brTerrainHeight(x, z);
    const roll = rng();
    if (roll < 0.44) {
      const weaponId: BrWeaponId = LOOT_WEAPONS[Math.floor(rng() * LOOT_WEAPONS.length)];
      items.push({
        id: `lt_${i}`,
        kind: 'weapon',
        weaponId,
        x,
        y,
        z,
        amount: 1,
      });
    } else if (roll < 0.62) {
      items.push({ id: `lt_${i}`, kind: 'medkit', x, y, z, amount: 1 });
    } else if (roll < 0.78) {
      items.push({ id: `lt_${i}`, kind: 'armor', x, y, z, amount: 40 });
    } else if (roll < 0.91) {
      items.push({ id: `lt_${i}`, kind: 'gloo', x, y, z, amount: 2 });
    } else {
      items.push({ id: `lt_${i}`, kind: 'grenade', x, y, z, amount: 1 });
    }
  }
  return items;
}

function pickNextZoneCenter(
  cx: number,
  cz: number,
  curR: number,
  targetR: number
): { x: number; z: number } {
  const maxShift = Math.max(0, (curR - targetR) * 0.68);
  const ang = Math.random() * Math.PI * 2;
  const dist = Math.random() * maxShift;
  return {
    x: clamp(cx + Math.cos(ang) * dist, -65, 65),
    z: clamp(cz + Math.sin(ang) * dist, -65, 65),
  };
}

function createRoom(roomCode: string, mode: BrGameMode): ServerRoom {
  const mapSeed = 2026 + Math.floor(Math.random() * 5000);
  const buildings = generateBrBuildings(mapSeed);
  const p0 = ZONE_PHASES[0];
  const nextCenter = pickNextZoneCenter(0, 0, BR_ISLAND_RADIUS + 4, p0.targetRadius);
  const now = Date.now();
  const room: ServerRoom = {
    roomCode,
    mode,
    status: 'lobby',
    mapSeed,
    buildings,
    tick: 0,
    createdAt: now,
    endedAt: null,
    lastActivityAt: now,
    countdownSec: 12,
    dropPhaseEndsAt: 0,
    nextAirdropAt: 0,
    zone: {
      phase: 0,
      currentX: 0,
      currentZ: 0,
      currentRadius: BR_ISLAND_RADIUS + 6,
      targetX: nextCenter.x,
      targetZ: nextCenter.z,
      targetRadius: p0.targetRadius,
      shrinking: false,
      timeRemainingSec: p0.waitSec,
      damagePerSec: p0.dmg,
    },
    zoneStartX: 0,
    zoneStartZ: 0,
    zoneStartRadius: BR_ISLAND_RADIUS + 6,
    zonePhaseEndsAt: now + p0.waitSec * 1000,
    players: new Map(),
    glooWalls: [],
    loot: [],
    airdrops: [],
    grenades: [],
    killFeed: [],
    chat: [],
    winnerTeamId: null,
    winnerNames: [],
    idSeq: 1,
  };
  room.loot = spawnLootForRoom(room);
  return room;
}

function makeFreshMagMap(): Record<BrWeaponId, number> {
  return {
    ak47: BR_WEAPONS.ak47.magSize,
    scar: BR_WEAPONS.scar.magSize,
    mp40: BR_WEAPONS.mp40.magSize,
    m1887: BR_WEAPONS.m1887.magSize,
    m1014: BR_WEAPONS.m1014.magSize,
    awm: BR_WEAPONS.awm.magSize,
    groza: BR_WEAPONS.groza.magSize,
    deagle: BR_WEAPONS.deagle.magSize,
    p90: BR_WEAPONS.p90.magSize,
    pistol: BR_WEAPONS.pistol.magSize,
  };
}

function createSpawnPoint(room: ServerRoom, teamId: number, memberIdx: number): { x: number; z: number } {
  const cfg = BR_MODE_CONFIG[room.mode];
  const baseAng = (teamId / cfg.teamCount) * Math.PI * 2 + (room.mapSeed % 7) * 0.2;
  const ringR = 54 + (teamId % 3) * 20;
  const offsetAng = memberIdx * 0.85;
  const offsetDist = memberIdx === 0 ? 0 : 4.8 + memberIdx * 1.1;
  let x = Math.cos(baseAng) * ringR + Math.cos(offsetAng) * offsetDist;
  let z = Math.sin(baseAng) * ringR + Math.sin(offsetAng) * offsetDist;
  for (const b of room.buildings) {
    const res = pushOutOfBuilding(x, z, 2.0, b);
    x = res.x;
    z = res.z;
  }
  const dist = Math.hypot(x, z);
  if (dist > BR_ISLAND_RADIUS - 22) {
    const s = (BR_ISLAND_RADIUS - 22) / dist;
    x *= s;
    z *= s;
  }
  return { x, z };
}

function sendJson(ws: WebSocket | null, msg: BrServerMsg): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(msg));
  } catch {
    // Ignore transient closed socket writes
  }
}

function broadcast(room: ServerRoom, msg: BrServerMsg): void {
  const encoded = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      try {
        p.ws.send(encoded);
      } catch {
        // Ignore broken sockets
      }
    }
  }
}

function buildSnapshot(room: ServerRoom): BrMatchSnapshot {
  const now = Date.now();
  const players: BrPlayerSnapshot[] = [];
  let aliveCount = 0;
  let onlineHumans = 0;
  const aliveTeamSet = new Set<number>();

  for (const p of room.players.values()) {
    if (!p.isBot && p.ws && p.ws.readyState === WebSocket.OPEN) onlineHumans++;
    if (p.alive) {
      aliveCount++;
      aliveTeamSet.add(p.teamId);
    }
    const spec = BR_WEAPONS[p.weapon];
    players.push({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      teamId: p.teamId,
      teamColor: p.teamColor,
      skin: p.skin,
      x: Number(p.x.toFixed(2)),
      y: Number(p.y.toFixed(2)),
      z: Number(p.z.toFixed(2)),
      yaw: Number(p.yaw.toFixed(3)),
      pitch: Number(p.pitch.toFixed(3)),
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: p.maxHp,
      armor: Math.max(0, Math.round(p.armor)),
      maxArmor: p.maxArmor,
      alive: p.alive,
      parachuting: p.parachuting,
      crouching: p.crouching,
      sprinting: p.sprinting,
      weapon: p.weapon,
      secondaryWeapon: p.secondaryWeapon,
      arsenal: [...BR_STARTER_ARSENAL],
      ammoByWeapon: { ...p.magAmmo },
      ammo: p.magAmmo[p.weapon] ?? 0,
      magSize: spec.magSize,
      reloading: now < p.reloadUntil,
      medkits: p.medkits,
      glooWalls: p.glooWalls,
      grenades: p.grenades,
      kills: p.kills,
      damage: Math.round(p.damage),
      lastShotAt: p.lastShotAt,
      hitFlashAt: p.hitFlashAt,
    });
  }

  return {
    roomCode: room.roomCode,
    mode: room.mode,
    status: room.status,
    mapSeed: room.mapSeed,
    tick: room.tick,
    countdownSec: Math.max(0, Math.ceil(room.countdownSec)),
    aliveCount,
    totalFighters: room.players.size,
    aliveTeams: aliveTeamSet.size,
    onlineHumans,
    winnerTeamId: room.winnerTeamId,
    winnerNames: room.winnerNames,
    zone: {
      ...room.zone,
      timeRemainingSec: Math.max(0, Math.ceil((room.zonePhaseEndsAt - now) / 1000)),
    },
    players,
    glooWalls: room.glooWalls,
    loot: room.loot,
    airdrops: room.airdrops,
    grenades: room.grenades,
    killFeed: room.killFeed.slice(-6),
    chat: room.chat.slice(-14),
  };
}

function addKillFeed(
  room: ServerRoom,
  killer: ServerPlayer | null,
  victim: ServerPlayer,
  weapon: string,
  headshot: boolean,
  byZone = false
) {
  room.killFeed.push({
    id: `kf_${room.idSeq++}`,
    killerName: byZone ? 'Safe Zone' : killer?.name ?? 'Explosion',
    killerTeamColor: byZone ? '#06B6D4' : killer?.teamColor ?? '#F97316',
    victimName: victim.name,
    victimTeamColor: victim.teamColor,
    weapon,
    headshot,
    byZone,
    at: Date.now(),
  });
  if (room.killFeed.length > 20) room.killFeed.splice(0, room.killFeed.length - 20);
}

function applyDamage(
  room: ServerRoom,
  victim: ServerPlayer,
  rawDamage: number,
  attacker: ServerPlayer | null,
  weaponName: string,
  headshot: boolean,
  byZone = false
): boolean {
  if (!victim.alive || room.status === 'ended') return false;
  let remaining = rawDamage;
  if (!byZone && victim.armor > 0) {
    const absorbed = Math.min(victim.armor, remaining * 0.55);
    victim.armor -= absorbed;
    remaining -= absorbed * 0.65;
  }
  victim.hp -= remaining;
  victim.hitFlashAt = Date.now();
  if (attacker && attacker.id !== victim.id) {
    attacker.damage += Math.round(rawDamage);
  }
  if (victim.hp <= 0) {
    victim.hp = 0;
    victim.alive = false;
    victim.parachuting = false;
    if (attacker && attacker.id !== victim.id) {
      attacker.kills += 1;
    }
    addKillFeed(room, attacker, victim, weaponName, headshot, byZone);

    // Drop a loot box on death
    const dropY = brTerrainHeight(victim.x, victim.z);
    room.loot.push({
      id: `dl_${room.idSeq++}`,
      kind: 'medkit',
      x: victim.x + 0.8,
      y: dropY,
      z: victim.z,
      amount: 1,
    });
    room.loot.push({
      id: `dl_${room.idSeq++}`,
      kind: 'gloo',
      x: victim.x - 0.8,
      y: dropY,
      z: victim.z,
      amount: 2,
    });
    if (victim.weapon !== 'pistol') {
      room.loot.push({
        id: `dl_${room.idSeq++}`,
        kind: 'weapon',
        weaponId: victim.weapon,
        x: victim.x,
        y: dropY,
        z: victim.z + 0.8,
        amount: 1,
      });
    }
    return true;
  }
  return false;
}

function populateBotsForMatch(room: ServerRoom): void {
  const cfg = BR_MODE_CONFIG[room.mode];
  const teamMemberCount = new Map<number, number>();
  for (const p of room.players.values()) {
    teamMemberCount.set(p.teamId, (teamMemberCount.get(p.teamId) ?? 0) + 1);
  }

  let botCounter = 0;
  for (let teamId = 0; teamId < cfg.teamCount; teamId++) {
    const existing = teamMemberCount.get(teamId) ?? 0;
    for (let m = existing; m < cfg.squadSize; m++) {
      const id = `bot_${room.roomCode}_${botCounter}`;
      const baseName = BOT_CALLSIGNS[botCounter % BOT_CALLSIGNS.length];
      const name = botCounter >= BOT_CALLSIGNS.length ? `${baseName}${Math.floor(botCounter / BOT_CALLSIGNS.length)}` : baseName;
      const sp = createSpawnPoint(room, teamId, m);
      const startW: BrWeaponId = LOOT_WEAPONS[botCounter % 3];
      const groundY = brTerrainHeight(sp.x, sp.z);
      const bot: ServerPlayer = {
        id,
        ws: null,
        name,
        isBot: true,
        teamId,
        teamColor: BR_TEAM_COLORS[teamId % BR_TEAM_COLORS.length],
        skin: SKINS[(teamId + m) % SKINS.length],
        x: sp.x,
        y: groundY + 34 + Math.random() * 14,
        z: sp.z,
        yaw: Math.random() * Math.PI * 2,
        pitch: 0,
        hp: 100,
        maxHp: 100,
        armor: 35,
        maxArmor: 100,
        alive: true,
        parachuting: true,
        crouching: false,
        sprinting: false,
        weapon: startW,
        secondaryWeapon: 'pistol',
        magAmmo: makeFreshMagMap(),
        reloadUntil: 0,
        nextFireAt: 0,
        medkits: 1,
        glooWalls: 2,
        grenades: 1,
        kills: 0,
        damage: 0,
        lastShotAt: 0,
        hitFlashAt: 0,
        botGoalX: sp.x,
        botGoalZ: sp.z,
        botDecisionAt: 0,
        botStrafeDir: Math.random() > 0.5 ? 1 : -1,
        botSkill: 0.42 + Math.random() * 0.36,
      };
      room.players.set(id, bot);
      botCounter++;
    }
  }
}

function startMatch(room: ServerRoom): void {
  if (room.status !== 'lobby') return;
  const now = Date.now();
  populateBotsForMatch(room);

  // Place all humans high up for the thrilling parachute drop!
  let hIdx = 0;
  for (const p of room.players.values()) {
    if (!p.isBot) {
      const sp = createSpawnPoint(room, p.teamId, hIdx++);
      p.x = sp.x;
      p.z = sp.z;
      p.y = brTerrainHeight(sp.x, sp.z) + 46;
      p.parachuting = true;
      p.hp = p.maxHp;
      p.armor = 75;
      p.weapon = 'ak47';
      p.secondaryWeapon = 'mp40';
      p.magAmmo = makeFreshMagMap();
      p.medkits = 4;
      p.glooWalls = 8;
      p.grenades = 4;
      p.alive = true;
    }
  }

  room.status = 'dropping';
  room.dropPhaseEndsAt = now + 9000;
  room.nextAirdropAt = now + 26000;
  const p0 = ZONE_PHASES[0];
  room.zone.phase = 0;
  room.zone.shrinking = false;
  room.zoneStartX = room.zone.currentX;
  room.zoneStartZ = room.zone.currentZ;
  room.zoneStartRadius = room.zone.currentRadius;
  room.zonePhaseEndsAt = now + (9 + p0.waitSec) * 1000;

  room.chat.push({
    id: `ch_${room.idSeq++}`,
    senderId: 'system',
    senderName: 'Command',
    teamId: -1,
    teamColor: '#FACC15',
    text: `Match live! ${room.players.size} fighters dropping onto the island.`,
    at: now,
  });
}

function fireWeapon(
  room: ServerRoom,
  shooter: ServerPlayer,
  originX: number,
  originY: number,
  originZ: number,
  dirX: number,
  dirY: number,
  dirZ: number,
  weaponId: BrWeaponId
): void {
  const now = Date.now();
  if (!shooter.alive || shooter.parachuting || room.status === 'lobby' || room.status === 'ended') return;
  if (now < shooter.reloadUntil || now < shooter.nextFireAt) return;

  const spec = BR_WEAPONS[weaponId] ?? BR_WEAPONS[shooter.weapon];
  const curAmmo = shooter.magAmmo[spec.id] ?? 0;
  if (curAmmo <= 0) {
    shooter.reloadUntil = now + spec.reloadSec * 1000;
    return;
  }

  shooter.magAmmo[spec.id] = curAmmo - 1;
  shooter.nextFireAt = now + spec.fireDelay * 1000;
  shooter.lastShotAt = now;
  if (shooter.magAmmo[spec.id] <= 0) {
    shooter.reloadUntil = now + spec.reloadSec * 1000;
  }

  // Normalize incoming direction
  const dLen = Math.hypot(dirX, dirY, dirZ) || 1;
  const ndx = dirX / dLen;
  const ndy = dirY / dLen;
  const ndz = dirZ / dLen;

  for (let pellet = 0; pellet < spec.pellets; pellet++) {
    const spread = shooter.crouching ? spec.spread * 0.65 : spec.spread;
    const rx = (Math.random() - 0.5) * spread * 2;
    const ry = (Math.random() - 0.5) * spread * 1.6;
    const rz = (Math.random() - 0.5) * spread * 2;
    const fx = ndx + rx;
    const fy = ndy + ry;
    const fz = ndz + rz;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    const dx = fx / fLen;
    const dy = fy / fLen;
    const dz = fz / fLen;

    let closestDist = spec.range;
    let hitBuilding = false;
    let hitGlooWall: BrGlooWall | null = null;
    let hitPlayer: ServerPlayer | null = null;
    let hitHead = false;

    for (const b of room.buildings) {
      const t = rayHitBuilding(originX, originY, originZ, dx, dy, dz, closestDist, b);
      if (t !== null && t < closestDist) {
        closestDist = t;
        hitBuilding = true;
        hitGlooWall = null;
        hitPlayer = null;
      }
    }

    for (const g of room.glooWalls) {
      const t = rayHitGlooWall(originX, originY, originZ, dx, dy, dz, closestDist, g);
      if (t !== null && t < closestDist) {
        closestDist = t;
        hitGlooWall = g;
        hitBuilding = false;
        hitPlayer = null;
      }
    }

    for (const target of room.players.values()) {
      if (!target.alive || target.id === shooter.id || target.teamId === shooter.teamId) continue;
      const bodyHeight = target.crouching ? 1.35 : 1.85;
      const tx = target.x - originX;
      const tz = target.z - originZ;
      const ty = target.y + bodyHeight * 0.5 - originY;
      const proj = tx * dx + ty * dy + tz * dz;
      if (proj < 0.2 || proj > closestDist) continue;

      const px = originX + dx * proj;
      const py = originY + dy * proj;
      const pz = originZ + dz * proj;
      const horizDist = Math.hypot(px - target.x, pz - target.z);
      if (horizDist <= 0.62 && py >= target.y - 0.1 && py <= target.y + bodyHeight + 0.35) {
        closestDist = proj;
        hitPlayer = target;
        hitBuilding = false;
        hitGlooWall = null;
        hitHead = py >= target.y + bodyHeight - 0.48;
      }
    }

    const endX = originX + dx * closestDist;
    const endY = originY + dy * closestDist;
    const endZ = originZ + dz * closestDist;

    let inflicted = 0;
    if (hitGlooWall) {
      hitGlooWall.hp -= spec.damage;
      if (hitGlooWall.hp <= 0) {
        room.glooWalls = room.glooWalls.filter((w) => w.id !== hitGlooWall!.id);
      }
    } else if (hitPlayer) {
      inflicted = Math.round(spec.damage * (hitHead ? spec.headshotMult : 1));
      const killed = applyDamage(room, hitPlayer, inflicted, shooter, spec.name, hitHead);
      if (!shooter.isBot) {
        sendJson(shooter.ws, {
          type: 'hit_confirm',
          victimId: hitPlayer.id,
          damage: inflicted,
          headshot: hitHead,
          eliminated: killed,
        });
      }
    }

    // Broadcast shot tracer (only first pellet + every other for shotgun clarity)
    if (pellet === 0 || (spec.pellets > 1 && pellet % 2 === 0)) {
      const shotEv: BrShotEvent = {
        shooterId: shooter.id,
        x1: Number(originX.toFixed(2)),
        y1: Number(originY.toFixed(2)),
        z1: Number(originZ.toFixed(2)),
        x2: Number(endX.toFixed(2)),
        y2: Number(endY.toFixed(2)),
        z2: Number(endZ.toFixed(2)),
        weapon: spec.id,
        hitPlayerId: hitPlayer?.id,
        hitHead,
        hitGloo: Boolean(hitGlooWall),
        damage: inflicted || undefined,
      };
      void hitBuilding;
      broadcast(room, { type: 'shot', event: shotEv });
    }
  }
}

function stepBots(room: ServerRoom, dt: number, now: number): void {
  for (const bot of room.players.values()) {
    if (!bot.isBot || !bot.alive) continue;

    if (bot.parachuting) {
      const gy = brTerrainHeight(bot.x, bot.z);
      bot.y -= 7.2 * dt;
      if (bot.y <= gy) {
        bot.y = gy;
        bot.parachuting = false;
      }
      continue;
    }

    // Low HP? Heal or drop Gloo Wall
    if (bot.hp < 52 && bot.medkits > 0 && now > bot.botDecisionAt) {
      bot.medkits -= 1;
      bot.hp = Math.min(bot.maxHp, bot.hp + 55);
      if (bot.glooWalls > 0) {
        bot.glooWalls -= 1;
        const fx = bot.x + Math.sin(bot.yaw) * 3.0;
        const fz = bot.z + Math.cos(bot.yaw) * 3.0;
        room.glooWalls.push({
          id: `gw_${room.idSeq++}`,
          x: fx,
          y: brTerrainHeight(fx, fz),
          z: fz,
          rotY: bot.yaw,
          w: 4.8,
          h: 2.9,
          hp: 220,
          maxHp: 220,
          teamId: bot.teamId,
          ownerId: bot.id,
          createdAt: now,
        });
      }
    }

    // Find closest enemy
    let nearestEnemy: ServerPlayer | null = null;
    let nearestDist = 92;
    for (const other of room.players.values()) {
      if (!other.alive || other.teamId === bot.teamId || other.parachuting) continue;
      const d = Math.hypot(other.x - bot.x, other.z - bot.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestEnemy = other;
      }
    }

    const distFromSafe = Math.hypot(bot.x - room.zone.targetX, bot.z - room.zone.targetZ);
    const outsideSafe = distFromSafe > room.zone.targetRadius * 0.85;

    if (now >= bot.botDecisionAt) {
      bot.botDecisionAt = now + 900 + Math.random() * 1400;
      bot.botStrafeDir = Math.random() > 0.5 ? 1 : -1;
      if (outsideSafe) {
        const ang = Math.atan2(room.zone.targetZ - bot.z, room.zone.targetX - bot.x);
        bot.botGoalX = bot.x + Math.cos(ang) * 24 + (Math.random() - 0.5) * 8;
        bot.botGoalZ = bot.z + Math.sin(ang) * 24 + (Math.random() - 0.5) * 8;
      } else if (nearestEnemy && nearestDist > 22) {
        bot.botGoalX = nearestEnemy.x + (Math.random() - 0.5) * 14;
        bot.botGoalZ = nearestEnemy.z + (Math.random() - 0.5) * 14;
      } else {
        const ang = Math.random() * Math.PI * 2;
        const r = Math.random() * Math.max(12, room.zone.targetRadius * 0.7);
        bot.botGoalX = room.zone.targetX + Math.cos(ang) * r;
        bot.botGoalZ = room.zone.targetZ + Math.sin(ang) * r;
      }
    }

    // Move bot
    let moveX = bot.botGoalX - bot.x;
    let moveZ = bot.botGoalZ - bot.z;
    if (nearestEnemy && nearestDist < 34 && !outsideSafe) {
      const toEAng = Math.atan2(nearestEnemy.x - bot.x, nearestEnemy.z - bot.z);
      moveX = Math.cos(toEAng) * bot.botStrafeDir;
      moveZ = -Math.sin(toEAng) * bot.botStrafeDir;
    }
    const mLen = Math.hypot(moveX, moveZ);
    if (mLen > 1.2) {
      const speed = outsideSafe ? 7.6 : 5.4;
      bot.x += (moveX / mLen) * speed * dt;
      bot.z += (moveZ / mLen) * speed * dt;
      bot.sprinting = outsideSafe;
      if (!nearestEnemy) {
        bot.yaw = Math.atan2(moveX, moveZ);
      }
    } else {
      bot.sprinting = false;
    }

    for (const b of room.buildings) {
      const out = pushOutOfBuilding(bot.x, bot.z, 0.7, b);
      bot.x = out.x;
      bot.z = out.z;
    }
    const rDist = Math.hypot(bot.x, bot.z);
    if (rDist > BR_ISLAND_RADIUS - 6) {
      const s = (BR_ISLAND_RADIUS - 6) / rDist;
      bot.x *= s;
      bot.z *= s;
    }
    bot.y = brTerrainHeight(bot.x, bot.z);

    // Engage visible enemy
    if (nearestEnemy && nearestDist < 68 && now >= bot.nextFireAt && now >= bot.reloadUntil) {
      const ox = bot.x;
      const oy = bot.y + 1.48;
      const oz = bot.z;
      const tx = nearestEnemy.x;
      const ty = nearestEnemy.y + 1.22;
      const tz = nearestEnemy.z;
      const dx = tx - ox;
      const dy = ty - oy;
      const dz = tz - oz;
      const dist = Math.hypot(dx, dy, dz) || 1;
      bot.yaw = Math.atan2(dx, dz);

      const blocked = room.buildings.some(
        (b) => rayHitBuilding(ox, oy, oz, dx / dist, dy / dist, dz / dist, dist - 0.8, b) !== null
      );
      if (!blocked) {
        const inaccuracy = (1 - bot.botSkill) * 0.14;
        fireWeapon(
          room,
          bot,
          ox,
          oy,
          oz,
          dx / dist + (Math.random() - 0.5) * inaccuracy,
          dy / dist + (Math.random() - 0.5) * inaccuracy * 0.5,
          dz / dist + (Math.random() - 0.5) * inaccuracy,
          bot.weapon
        );
        // Pace bot shots fairly
        bot.nextFireAt = now + (360 + Math.random() * 620) * (1.2 - bot.botSkill * 0.5);
      }
    }
  }
}

function stepRoom(room: ServerRoom, dt: number, now: number): void {
  room.tick += 1;

  if (room.status === 'lobby') {
    const humans = Array.from(room.players.values()).filter((p) => !p.isBot).length;
    if (humans > 0) {
      room.countdownSec -= dt;
      if (room.countdownSec <= 0) {
        startMatch(room);
      }
    }
    return;
  }

  if (room.status === 'dropping') {
    let stillDropping = false;
    for (const p of room.players.values()) {
      if (!p.alive) continue;
      if (p.parachuting) {
        const gy = brTerrainHeight(p.x, p.z);
        if (p.isBot) {
          p.y -= 7.4 * dt;
          if (p.y <= gy) {
            p.y = gy;
            p.parachuting = false;
          } else {
            stillDropping = true;
          }
        } else if (now >= room.dropPhaseEndsAt) {
          p.y = gy;
          p.parachuting = false;
        } else {
          stillDropping = true;
        }
      }
    }
    if (!stillDropping || now >= room.dropPhaseEndsAt) {
      room.status = 'active';
    }
  }

  if (room.status === 'ended') {
    return;
  }

  // Update Electric Safe Zone
  const phaseIdx = Math.min(room.zone.phase, ZONE_PHASES.length - 1);
  const phaseCfg = ZONE_PHASES[phaseIdx];
  if (room.zone.shrinking) {
    const totalMs = phaseCfg.shrinkSec * 1000;
    const elapsed = totalMs - Math.max(0, room.zonePhaseEndsAt - now);
    const t = clamp(elapsed / totalMs, 0, 1);
    room.zone.currentX = room.zoneStartX + (room.zone.targetX - room.zoneStartX) * t;
    room.zone.currentZ = room.zoneStartZ + (room.zone.targetZ - room.zoneStartZ) * t;
    room.zone.currentRadius =
      room.zoneStartRadius + (room.zone.targetRadius - room.zoneStartRadius) * t;
    if (now >= room.zonePhaseEndsAt) {
      const nextPhase = Math.min(room.zone.phase + 1, ZONE_PHASES.length - 1);
      const nextCfg = ZONE_PHASES[nextPhase];
      const nextCenter = pickNextZoneCenter(
        room.zone.currentX,
        room.zone.currentZ,
        room.zone.currentRadius,
        nextCfg.targetRadius
      );
      room.zone.phase = nextPhase;
      room.zone.shrinking = false;
      room.zone.targetX = nextCenter.x;
      room.zone.targetZ = nextCenter.z;
      room.zone.targetRadius = nextCfg.targetRadius;
      room.zone.damagePerSec = nextCfg.dmg;
      room.zonePhaseEndsAt = now + nextCfg.waitSec * 1000;
    }
  } else if (now >= room.zonePhaseEndsAt) {
    room.zone.shrinking = true;
    room.zoneStartX = room.zone.currentX;
    room.zoneStartZ = room.zone.currentZ;
    room.zoneStartRadius = room.zone.currentRadius;
    room.zonePhaseEndsAt = now + phaseCfg.shrinkSec * 1000;
  }

  // Apply safe-zone storm damage
  if (room.status === 'active') {
    for (const p of room.players.values()) {
      if (!p.alive || p.parachuting) continue;
      const dist = Math.hypot(p.x - room.zone.currentX, p.z - room.zone.currentZ);
      if (dist > room.zone.currentRadius) {
        applyDamage(room, p, room.zone.damagePerSec * dt, null, 'Electric Storm', false, true);
      }
    }
  }

  // Spawn supply airdrops
  if (room.status === 'active' && now >= room.nextAirdropAt && room.airdrops.length < 4) {
    room.nextAirdropAt = now + 28000;
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * Math.max(8, room.zone.targetRadius * 0.65);
    const ax = clamp(room.zone.targetX + Math.cos(ang) * rad, -70, 70);
    const az = clamp(room.zone.targetZ + Math.sin(ang) * rad, -70, 70);
    room.airdrops.push({
      id: `ad_${room.idSeq++}`,
      x: ax,
      y: brTerrainHeight(ax, az) + 52,
      z: az,
      landed: false,
      opened: false,
    });
  }

  // Update descending airdrops
  for (const ad of room.airdrops) {
    if (!ad.landed) {
      const gy = brTerrainHeight(ad.x, ad.z);
      ad.y -= 5.8 * dt;
      if (ad.y <= gy) {
        ad.y = gy;
        ad.landed = true;
        // Spawn legendary loot right around airdrop
        room.loot.push({
          id: `adl_${room.idSeq++}`,
          kind: 'weapon',
          weaponId: Math.random() > 0.45 ? 'awm' : 'scar',
          x: ad.x + 1.5,
          y: gy,
          z: ad.z,
          amount: 1,
          isAirdrop: true,
        });
        room.loot.push({
          id: `adl_${room.idSeq++}`,
          kind: 'armor',
          x: ad.x - 1.5,
          y: gy,
          z: ad.z,
          amount: 100,
          isAirdrop: true,
        });
        room.loot.push({
          id: `adl_${room.idSeq++}`,
          kind: 'medkit',
          x: ad.x,
          y: gy,
          z: ad.z + 1.6,
          amount: 2,
          isAirdrop: true,
        });
        ad.opened = true;
      }
    }
  }

  // Step grenades
  const remainingGrenades: BrGrenade[] = [];
  for (const g of room.grenades) {
    g.fuseSec -= dt;
    g.vy -= 18 * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.z += g.vz * dt;
    const gy = brTerrainHeight(g.x, g.z) + 0.2;
    if (g.y < gy) {
      g.y = gy;
      g.vy = -g.vy * 0.35;
      g.vx *= 0.65;
      g.vz *= 0.65;
    }
    if (g.fuseSec <= 0) {
      const exp: BrExplosionEvent = { x: g.x, y: g.y, z: g.z, radius: 9.5 };
      broadcast(room, { type: 'explosion', event: exp });
      const attacker = room.players.get(g.ownerId) ?? null;
      for (const p of room.players.values()) {
        if (!p.alive || (attacker && p.teamId === attacker.teamId && p.id !== attacker.id)) continue;
        const d = Math.hypot(p.x - g.x, p.y - g.y, p.z - g.z);
        if (d < exp.radius) {
          const dmg = Math.round((1 - d / exp.radius) * 115);
          applyDamage(room, p, dmg, attacker, 'Frag Grenade', false);
        }
      }
      // Damage nearby gloo walls
      room.glooWalls = room.glooWalls.filter((w) => {
        const d = Math.hypot(w.x - g.x, w.z - g.z);
        if (d < exp.radius) {
          w.hp -= 180;
        }
        return w.hp > 0;
      });
    } else {
      remainingGrenades.push(g);
    }
  }
  room.grenades = remainingGrenades;

  // Step bots
  stepBots(room, dt, now);

  // Check Victory (only 1 team left alive!)
  if (room.status === 'active') {
    const aliveTeams = new Map<number, ServerPlayer[]>();
    for (const p of room.players.values()) {
      if (!p.alive) continue;
      const arr = aliveTeams.get(p.teamId) ?? [];
      arr.push(p);
      aliveTeams.set(p.teamId, arr);
    }
    if (aliveTeams.size <= 1) {
      room.status = 'ended';
      room.endedAt = now;
      const winnerEntry = Array.from(aliveTeams.entries())[0];
      if (winnerEntry) {
        room.winnerTeamId = winnerEntry[0];
        room.winnerNames = winnerEntry[1].map((p) => p.name);
      }
    }
  }
}

export function attachBattleRoyaleServer(app: Express, server: HttpServer): void {
  const rooms = new Map<string, ServerRoom>();
  const socketMeta = new Map<WebSocket, { roomCode: string; playerId: string }>();

  // REST endpoint listing live online rooms
  app.get('/api/br/rooms', (_req: Request, res: Response) => {
    const list: BrRoomSummary[] = [];
    for (const room of rooms.values()) {
      let onlineHumans = 0;
      let aliveCount = 0;
      for (const p of room.players.values()) {
        if (!p.isBot && p.ws && p.ws.readyState === WebSocket.OPEN) onlineHumans++;
        if (p.alive) aliveCount++;
      }
      if (onlineHumans === 0 && room.status === 'ended') continue;
      list.push({
        roomCode: room.roomCode,
        mode: room.mode,
        status: room.status,
        onlineHumans,
        totalFighters: room.players.size,
        aliveCount,
        squadSize: BR_MODE_CONFIG[room.mode].squadSize,
      });
    }
    res.json({ rooms: list, serverTime: Date.now() });
  });

  const wss = new WebSocketServer({ server, path: '/ws/battle-royale' });

  wss.on('connection', (ws) => {
    ws.on('message', (raw) => {
      let msg: BrClientMsg;
      try {
        msg = JSON.parse(raw.toString()) as BrClientMsg;
      } catch {
        sendJson(ws, { type: 'error', message: 'Invalid JSON message.' });
        return;
      }

      if (msg.type === 'join') {
        // Leave existing room if re-joining
        const prev = socketMeta.get(ws);
        if (prev) {
          const prevRoom = rooms.get(prev.roomCode);
          if (prevRoom) {
            const p = prevRoom.players.get(prev.playerId);
            if (p) p.ws = null;
          }
          socketMeta.delete(ws);
        }

        const mode: BrGameMode =
          msg.mode === 'duo' || msg.mode === 'solo' ? msg.mode : 'squad';
        const reqCode = msg.roomCode?.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
        let room: ServerRoom | undefined;

        if (reqCode) {
          room = rooms.get(reqCode);
          if (!room) {
            room = createRoom(reqCode, mode);
            rooms.set(reqCode, room);
          }
        } else {
          // Matchmake into an open lobby with matching mode, else create fresh public room
          for (const candidate of rooms.values()) {
            if (candidate.mode === mode && candidate.status === 'lobby') {
              room = candidate;
              break;
            }
          }
          if (!room) {
            const code = makeRoomCode();
            room = createRoom(code, mode);
            rooms.set(code, room);
          }
        }

        const cfg = BR_MODE_CONFIG[room.mode];
        let teamId =
          typeof msg.preferredTeam === 'number' && msg.preferredTeam >= 0 && msg.preferredTeam < cfg.teamCount
            ? msg.preferredTeam
            : 0;
        if (typeof msg.preferredTeam !== 'number') {
          // Put human into a team that still has open human slots
          for (let t = 0; t < cfg.teamCount; t++) {
            const humanCount = Array.from(room.players.values()).filter(
              (p) => !p.isBot && p.teamId === t
            ).length;
            if (humanCount < cfg.squadSize) {
              teamId = t;
              break;
            }
          }
        }

        const teamHumans = Array.from(room.players.values()).filter(
          (p) => !p.isBot && p.teamId === teamId
        ).length;
        const playerId = `p_${room.idSeq++}_${Math.random().toString(36).slice(2, 6)}`;
        const sp = createSpawnPoint(room, teamId, teamHumans);
        const startY = brTerrainHeight(sp.x, sp.z) + (room.status === 'lobby' ? 0 : 42);
        const safeName = sanitizeName(msg.name || 'Operator');
        const safeSkin: BrSkinId = SKINS.includes(msg.skin) ? msg.skin : 'crimson_striker';

        // If joining mid-match, swap out one alive bot from the same team so fighter count stays balanced
        if (room.status !== 'lobby') {
          const replaceableBot = Array.from(room.players.values()).find(
            (p) => p.isBot && p.teamId === teamId
          );
          if (replaceableBot) room.players.delete(replaceableBot.id);
        }

        const player: ServerPlayer = {
          id: playerId,
          ws,
          name: safeName,
          isBot: false,
          teamId,
          teamColor: BR_TEAM_COLORS[teamId % BR_TEAM_COLORS.length],
          skin: safeSkin,
          x: sp.x,
          y: startY,
          z: sp.z,
          yaw: 0,
          pitch: 0,
          hp: 100,
          maxHp: 100,
          armor: 40,
          maxArmor: 100,
          alive: true,
          parachuting: room.status !== 'lobby',
          crouching: false,
          sprinting: false,
          weapon: 'ak47',
          secondaryWeapon: 'mp40',
          magAmmo: makeFreshMagMap(),
          reloadUntil: 0,
          nextFireAt: 0,
          medkits: 4,
          glooWalls: 8,
          grenades: 4,
          kills: 0,
          damage: 0,
          lastShotAt: 0,
          hitFlashAt: 0,
          botGoalX: sp.x,
          botGoalZ: sp.z,
          botDecisionAt: 0,
          botStrafeDir: 1,
          botSkill: 1,
        };
        room.players.set(playerId, player);
        room.lastActivityAt = Date.now();
        socketMeta.set(ws, { roomCode: room.roomCode, playerId });

        room.chat.push({
          id: `ch_${room.idSeq++}`,
          senderId: 'system',
          senderName: 'Lobby',
          teamId: -1,
          teamColor: '#34D399',
          text: `${safeName} joined ${BR_SQUAD_NAMES[teamId % BR_SQUAD_NAMES.length]} Squad`,
          at: Date.now(),
        });

        sendJson(ws, {
          type: 'welcome',
          playerId,
          roomCode: room.roomCode,
          mode: room.mode,
          teamId,
          teamColor: player.teamColor,
          mapSeed: room.mapSeed,
        });
        sendJson(ws, { type: 'state', snapshot: buildSnapshot(room) });
        return;
      }

      const meta = socketMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      const player = room?.players.get(meta.playerId);
      if (!room || !player) return;
      room.lastActivityAt = Date.now();

      switch (msg.type) {
        case 'start_match': {
          if (room.status === 'lobby') startMatch(room);
          break;
        }
        case 'input': {
          if (!player.alive) break;
          const x = clamp(msg.x, -(BR_ISLAND_RADIUS - 3), BR_ISLAND_RADIUS - 3);
          const z = clamp(msg.z, -(BR_ISLAND_RADIUS - 3), BR_ISLAND_RADIUS - 3);
          const gy = brTerrainHeight(x, z);
          player.x = x;
          player.z = z;
          player.y = clamp(msg.y, gy, gy + 70);
          player.yaw = msg.yaw;
          player.pitch = clamp(msg.pitch, -1.2, 1.2);
          player.crouching = Boolean(msg.crouching);
          player.sprinting = Boolean(msg.sprinting);
          if (player.parachuting && player.y <= gy + 0.6) {
            player.y = gy;
            player.parachuting = false;
          }
          if (BR_WEAPONS[msg.weapon]) {
            player.weapon = msg.weapon;
          }
          break;
        }
        case 'switch_slot': {
          if (BR_WEAPONS[msg.weapon] && player.weapon !== msg.weapon) {
            player.secondaryWeapon = player.weapon;
            player.weapon = msg.weapon;
            player.reloadUntil = 0;
          }
          break;
        }
        case 'reload': {
          const spec = BR_WEAPONS[player.weapon];
          if (player.alive && (player.magAmmo[spec.id] ?? 0) < spec.magSize) {
            player.reloadUntil = Date.now() + spec.reloadSec * 1000;
            player.magAmmo[spec.id] = spec.magSize;
          }
          break;
        }
        case 'shoot': {
          fireWeapon(
            room,
            player,
            msg.originX,
            msg.originY,
            msg.originZ,
            msg.dirX,
            msg.dirY,
            msg.dirZ,
            msg.weapon
          );
          break;
        }
        case 'place_gloo': {
          if (!player.alive || player.parachuting || player.glooWalls <= 0) break;
          player.glooWalls -= 1;
          const gx = player.x + Math.sin(player.yaw) * 3.4;
          const gz = player.z + Math.cos(player.yaw) * 3.4;
          room.glooWalls.push({
            id: `gw_${room.idSeq++}`,
            x: gx,
            y: brTerrainHeight(gx, gz),
            z: gz,
            rotY: player.yaw,
            w: 5.2,
            h: 3.1,
            hp: 260,
            maxHp: 260,
            teamId: player.teamId,
            ownerId: player.id,
            createdAt: Date.now(),
          });
          if (room.glooWalls.length > 48) room.glooWalls.shift();
          break;
        }
        case 'use_medkit': {
          if (!player.alive || player.medkits <= 0 || player.hp >= player.maxHp) break;
          player.medkits -= 1;
          player.hp = Math.min(player.maxHp, player.hp + 60);
          break;
        }
        case 'throw_grenade': {
          if (!player.alive || player.parachuting || player.grenades <= 0) break;
          player.grenades -= 1;
          const len = Math.hypot(msg.dirX, msg.dirY, msg.dirZ) || 1;
          const speed = 22;
          room.grenades.push({
            id: `gr_${room.idSeq++}`,
            ownerId: player.id,
            teamId: player.teamId,
            x: player.x,
            y: player.y + 1.5,
            z: player.z,
            vx: (msg.dirX / len) * speed,
            vy: Math.max(5.5, (msg.dirY / len) * speed + 5),
            vz: (msg.dirZ / len) * speed,
            fuseSec: 2.0,
          });
          break;
        }
        case 'pickup_loot': {
          if (!player.alive || player.parachuting) break;
          const idx = room.loot.findIndex((l) => l.id === msg.lootId);
          if (idx === -1) break;
          const item = room.loot[idx];
          if (Math.hypot(item.x - player.x, item.z - player.z) > 4.6) break;
          room.loot.splice(idx, 1);
          if (item.kind === 'weapon' && item.weaponId) {
            player.magAmmo[item.weaponId] = BR_WEAPONS[item.weaponId].magSize;
          } else if (item.kind === 'medkit') {
            player.medkits = Math.min(8, player.medkits + item.amount);
          } else if (item.kind === 'armor') {
            player.armor = Math.min(player.maxArmor, player.armor + item.amount);
          } else if (item.kind === 'gloo') {
            player.glooWalls = Math.min(12, player.glooWalls + item.amount);
          } else if (item.kind === 'grenade') {
            player.grenades = Math.min(8, player.grenades + item.amount);
          }
          break;
        }
        case 'chat': {
          const text = sanitizeChat(msg.text || '');
          if (!text) break;
          room.chat.push({
            id: `ch_${room.idSeq++}`,
            senderId: player.id,
            senderName: player.name,
            teamId: player.teamId,
            teamColor: player.teamColor,
            text,
            isPing: Boolean(msg.isPing),
            pingX: typeof msg.pingX === 'number' ? msg.pingX : undefined,
            pingZ: typeof msg.pingZ === 'number' ? msg.pingZ : undefined,
            at: Date.now(),
          });
          if (room.chat.length > 30) room.chat.shift();
          break;
        }
        case 'leave': {
          player.ws = null;
          socketMeta.delete(ws);
          break;
        }
      }
    });

    ws.on('close', () => {
      const meta = socketMeta.get(ws);
      if (!meta) return;
      const room = rooms.get(meta.roomCode);
      if (room) {
        const player = room.players.get(meta.playerId);
        if (player) {
          player.ws = null;
          if (room.status === 'lobby') {
            room.players.delete(player.id);
          } else {
            // Convert disconnected human into a live bot so their squad isn't abandoned
            player.isBot = true;
          }
        }
      }
      socketMeta.delete(ws);
    });
  });

  // Authoritative 20 Hz simulation loop
  const TICK_MS = 50;
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      stepRoom(room, TICK_MS / 1000, now);
      // Broadcast state at 20 Hz to connected clients
      const hasHumans = Array.from(room.players.values()).some(
        (p) => !p.isBot && p.ws && p.ws.readyState === WebSocket.OPEN
      );
      if (hasHumans) {
        broadcast(room, { type: 'state', snapshot: buildSnapshot(room) });
      }
      // Cleanup stale empty rooms after 3 minutes
      if (!hasHumans && now - room.lastActivityAt > 180_000) {
        rooms.delete(code);
      }
    }
  }, TICK_MS);
}
