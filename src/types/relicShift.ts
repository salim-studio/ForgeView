export type ArtMotionStyleId =
  | 'auto'
  | 'impasto_gold'
  | 'monet_mist'
  | 'ukiyo_ink'
  | 'kurzgesagt_prism'
  | 'dunhuang_fresco';

export type ResolvedArtStyle = Exclude<ArtMotionStyleId, 'auto'>;

export type RelicRealm = 'A' | 'B';
export type RealmPresence = 'both' | 'realmA' | 'realmB';
export type ChannelId = 'gold' | 'jade' | 'ruby';
export type CardinalDir = 'N' | 'E' | 'S' | 'W';
export type MirrorSlash = 'slash' | 'backslash'; // slash = '/', backslash = '\'

export type RelicTileKind =
  | 'void'
  | 'floor'
  | 'wall'
  | 'pit'
  | 'water'
  | 'gate'
  | 'bridge'
  | 'plate'
  | 'lever'
  | 'emitter'
  | 'mirror'
  | 'receptor'
  | 'anchor';

export interface RelicTileSpec {
  x: number;
  y: number;
  kind: RelicTileKind;
  presence: RealmPresence;
  channel?: ChannelId;
  dir?: CardinalDir; // for emitter
  mirrorDir?: MirrorSlash; // for fixed mirror pedestal
}

export interface RelicMovableEntity {
  id: string;
  kind: 'box' | 'push_mirror';
  x: number;
  y: number;
  presence: RealmPresence;
  mirrorDir?: MirrorSlash;
}

export interface RelicWorldLevel {
  id: string;
  index: number;
  name: string;
  nameAr: string;
  subtitle: string;
  subtitleAr: string;
  artStyle: ResolvedArtStyle;
  hint: string;
  hintAr: string;
  cols: number;
  rows: number;
  spawn: { x: number; y: number; realm: RelicRealm };
  relic: { x: number; y: number; name: string; nameAr: string };
  scarab: { x: number; y: number };
  portal: { x: number; y: number };
  tiles: RelicTileSpec[];
  movables: RelicMovableEntity[];
  parMoves: number;
}

export interface RelicShiftProgress {
  completedWorldIds: string[];
  scarabWorldIds: string[];
  bestMovesByWorld: Record<string, number>;
  preferredArtStyle: ArtMotionStyleId;
  currentWorldId: string;
}
