export type FactoryDirection = 'N' | 'E' | 'S' | 'W';

export type FactoryMachineType =
  | 'source'
  | 'belt'
  | 'combiner'
  | 'splitter'
  | 'pusher'
  | 'gravity_pad'
  | 'collector'
  | 'waka_station';

export interface FactoryElement {
  id: string;
  name: string;
  nameAr: string;
  tier: 0 | 1 | 2 | 3 | 4;
  color: string;
  emissive: string;
  legendary?: boolean;
  description: string;
}

export interface FactoryRecipe {
  id: string;
  inputA: string;
  inputB: string;
  output: string;
}

export interface FactoryTile {
  id: string;
  x: number;
  z: number;
  type: FactoryMachineType;
  dir: FactoryDirection;
  sourceElementId?: string;
  filterElementId?: string;
}

export interface FactoryBlockItem {
  id: string;
  elementId: string;
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  progress: number;
  ageTicks: number;
}

export interface FactoryCombinerBuffer {
  tileKey: string;
  heldElementId: string | null;
}

export interface FactoryMachineTuning {
  tickIntervalMs: number;
  beltSpeed: number;
  combinerCraftBonus: number;
  gravityJumpTiles: number;
  wakaBoostRadius: number;
  wakaSpeedMultiplier: number;
}

export interface FactoryBlueprint {
  id: string;
  name: string;
  subtitle: string;
  gridSize: number;
  tiles: FactoryTile[];
}

export type FactoryStudioSubTab =
  | 'sandbox'
  | 'recipes'
  | 'machines'
  | 'unity'
  | 'export';
