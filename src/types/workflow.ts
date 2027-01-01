import { ForgeProject, GameLevel, WorkspaceTab } from './forge';
import { Platformer2DState } from './platformer2d';
import { StrategyGameTemplate } from './strategy';
import { CupheadGameTemplate } from './cuphead';
import { HollowGameEdition } from './hollow';

export type WorkflowCategoryId =
  | 'all'
  | 'studio3d'
  | 'studio2d'
  | 'strategy'
  | 'cuphead'
  | 'hollow'
  | 'levels'
  | 'characters'
  | 'props'
  | 'physics'
  | 'cameras'
  | 'lighting'
  | 'materials'
  | 'gameplay'
  | 'audio_vfx'
  | 'specialized';

export type WorkflowNodeKind =
  | 'input'
  | 'level'
  | 'character'
  | 'prop'
  | 'physics'
  | 'camera'
  | 'light'
  | 'material'
  | 'logic'
  | 'audio'
  | 'output';

export interface WorkflowNodeSpec {
  id: string;
  title: string;
  titleAr: string;
  kind: WorkflowNodeKind;
  subtitle: string;
  params: Record<string, string | number | boolean>;
  x: number;
  y: number;
}

export interface WorkflowEdgeSpec {
  id: string;
  from: string;
  to: string;
  label?: string;
}

export interface WorkflowExecuteResult {
  project: ForgeProject;
  summary: string;
  navigateTo?: WorkspaceTab;
  state2D?: Platformer2DState;
  strategyGame?: StrategyGameTemplate;
  cupheadGame?: CupheadGameTemplate;
  hollowGame?: HollowGameEdition;
}

export interface WorkflowTemplate {
  id: string;
  category: Exclude<WorkflowCategoryId, 'all'>;
  targetDimension?: '3d' | '2d' | 'strategy' | 'cuphead' | 'hollow';
  title: string;
  titleAr: string;
  subtitle: string;
  subtitleAr: string;
  outputsLabel: string;
  actionLabel: string;
  actionLabelAr: string;
  nodes: WorkflowNodeSpec[];
  edges: WorkflowEdgeSpec[];
  run: (
    project: ForgeProject,
    current2D?: Platformer2DState,
    paramOverrides?: Record<string, string | number | boolean>
  ) => WorkflowExecuteResult;
}

export interface LevelBlueprintPreset {
  id: string;
  name: string;
  nameAr: string;
  theme: string;
  description: string;
  build: (baseMaterials: ForgeProject['materials']) => GameLevel;
}
