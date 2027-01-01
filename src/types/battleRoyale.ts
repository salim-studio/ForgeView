export type BrGameMode = 'squad' | 'duo' | 'solo';

export type BrWeaponId =
  | 'ak47'
  | 'scar'
  | 'mp40'
  | 'm1887'
  | 'm1014'
  | 'awm'
  | 'groza'
  | 'deagle'
  | 'p90'
  | 'pistol';

export type BrSkinId = 'crimson_striker' | 'azure_ghost' | 'solar_viper' | 'emerald_warden';

export type BrLootKind =
  | 'weapon'
  | 'medkit'
  | 'armor'
  | 'gloo'
  | 'grenade'
  | 'ammo';

export interface BrWeaponSpec {
  id: BrWeaponId;
  name: string;
  category: 'smg' | 'ar' | 'shotgun' | 'sniper' | 'pistol';
  damage: number;
  headshotMult: number;
  fireDelay: number; // seconds
  magSize: number;
  reloadSec: number;
  range: number;
  spread: number;
  pellets: number;
  color: string;
  zoomFov?: number;
}

export interface BrSkinSpec {
  id: BrSkinId;
  name: string;
  jacketColor: string;
  vestColor: string;
  accentColor: string;
  helmetColor: string;
  pantsColor: string;
  tagline: string;
}

export interface BrBuildingCollider {
  id: string;
  kind: 'house' | 'warehouse' | 'container' | 'tower' | 'bunker' | 'clocktower' | 'rock';
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rotY: number;
  color: string;
  roofColor: string;
}

export interface BrGlooWall {
  id: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  teamId: number;
  ownerId: string;
  createdAt: number;
}

export interface BrLootItem {
  id: string;
  kind: BrLootKind;
  x: number;
  y: number;
  z: number;
  weaponId?: BrWeaponId;
  amount: number;
  isAirdrop?: boolean;
}

export interface BrAirdrop {
  id: string;
  x: number;
  y: number;
  z: number;
  landed: boolean;
  opened: boolean;
}

export interface BrGrenade {
  id: string;
  ownerId: string;
  teamId: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  fuseSec: number;
}

export interface BrPlayerSnapshot {
  id: string;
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
  arsenal: BrWeaponId[];
  ammoByWeapon: Record<BrWeaponId, number>;
  ammo: number;
  magSize: number;
  reloading: boolean;
  medkits: number;
  glooWalls: number;
  grenades: number;
  kills: number;
  damage: number;
  lastShotAt: number;
  hitFlashAt: number;
}

export interface BrKillFeedItem {
  id: string;
  killerName: string;
  killerTeamColor: string;
  victimName: string;
  victimTeamColor: string;
  weapon: string;
  headshot: boolean;
  byZone?: boolean;
  at: number;
}

export interface BrChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  teamId: number;
  teamColor: string;
  text: string;
  isPing?: boolean;
  pingX?: number;
  pingZ?: number;
  at: number;
}

export interface BrZoneState {
  phase: number;
  currentX: number;
  currentZ: number;
  currentRadius: number;
  targetX: number;
  targetZ: number;
  targetRadius: number;
  shrinking: boolean;
  timeRemainingSec: number;
  damagePerSec: number;
}

export interface BrMatchSnapshot {
  roomCode: string;
  mode: BrGameMode;
  status: 'lobby' | 'dropping' | 'active' | 'ended';
  mapSeed: number;
  tick: number;
  countdownSec: number;
  aliveCount: number;
  totalFighters: number;
  aliveTeams: number;
  onlineHumans: number;
  winnerTeamId: number | null;
  winnerNames: string[];
  zone: BrZoneState;
  players: BrPlayerSnapshot[];
  glooWalls: BrGlooWall[];
  loot: BrLootItem[];
  airdrops: BrAirdrop[];
  grenades: BrGrenade[];
  killFeed: BrKillFeedItem[];
  chat: BrChatMessage[];
}

export interface BrRoomSummary {
  roomCode: string;
  mode: BrGameMode;
  status: 'lobby' | 'dropping' | 'active' | 'ended';
  onlineHumans: number;
  totalFighters: number;
  aliveCount: number;
  squadSize: number;
}

export interface BrShotEvent {
  shooterId: string;
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  weapon: BrWeaponId;
  hitPlayerId?: string;
  hitHead?: boolean;
  hitGloo?: boolean;
  damage?: number;
}

export interface BrExplosionEvent {
  x: number;
  y: number;
  z: number;
  radius: number;
}

// Client -> Server WebSocket messages
export type BrClientMsg =
  | {
      type: 'join';
      roomCode?: string;
      mode: BrGameMode;
      name: string;
      skin: BrSkinId;
      preferredTeam?: number;
    }
  | {
      type: 'start_match';
    }
  | {
      type: 'input';
      x: number;
      y: number;
      z: number;
      yaw: number;
      pitch: number;
      crouching: boolean;
      sprinting: boolean;
      weapon: BrWeaponId;
    }
  | {
      type: 'shoot';
      originX: number;
      originY: number;
      originZ: number;
      dirX: number;
      dirY: number;
      dirZ: number;
      weapon: BrWeaponId;
    }
  | {
      type: 'reload';
    }
  | {
      type: 'place_gloo';
    }
  | {
      type: 'use_medkit';
    }
  | {
      type: 'throw_grenade';
      dirX: number;
      dirY: number;
      dirZ: number;
    }
  | {
      type: 'pickup_loot';
      lootId: string;
    }
  | {
      type: 'switch_slot';
      weapon: BrWeaponId;
    }
  | {
      type: 'chat';
      text: string;
      isPing?: boolean;
      pingX?: number;
      pingZ?: number;
    }
  | {
      type: 'leave';
    };

// Server -> Client WebSocket messages
export type BrServerMsg =
  | {
      type: 'welcome';
      playerId: string;
      roomCode: string;
      mode: BrGameMode;
      teamId: number;
      teamColor: string;
      mapSeed: number;
    }
  | {
      type: 'state';
      snapshot: BrMatchSnapshot;
    }
  | {
      type: 'shot';
      event: BrShotEvent;
    }
  | {
      type: 'explosion';
      event: BrExplosionEvent;
    }
  | {
      type: 'hit_confirm';
      victimId: string;
      damage: number;
      headshot: boolean;
      eliminated: boolean;
    }
  | {
      type: 'error';
      message: string;
    };
