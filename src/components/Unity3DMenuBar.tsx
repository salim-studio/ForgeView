import { useState } from 'react';
import {
  Activity,
  Box,
  Camera,
  ChevronRight,
  Eye,
  FolderOpen,
  GitBranch,
  Grid3x3,
  Hand,
  Layers,
  Maximize2,
  Move,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCw,
  SkipForward,
  Sparkles,
  Square,
  Sun,
  Terminal,
  Trash2,
  Undo2,
  UserPlus,
} from 'lucide-react';
import { FORGE_PRESETS } from '../data/forgePresets';
import {
  GameEngine,
  GizmoMode,
  MaterialAsset,
  PropKind,
  SceneEntity,
  WorkspaceTab,
} from '../types/forge';

export interface UnityConsoleEntry {
  id: string;
  level: 'info' | 'warn' | 'error';
  message: string;
  time: string;
  count: number;
}

type Unity3DMenuKey =
  | 'File'
  | 'Edit'
  | 'Assets'
  | 'GameObject'
  | 'Component'
  | 'Terrain'
  | 'Services'
  | 'Window'
  | 'Help';

const MENUS: Unity3DMenuKey[] = [
  'File',
  'Edit',
  'Assets',
  'GameObject',
  'Component',
  'Terrain',
  'Services',
  'Window',
  'Help',
];

const PROP_ITEMS: [PropKind, string][] = [
  ['crate', 'Cube / Crate'],
  ['platform', 'Plane / Platform'],
  ['wall', 'Wall'],
  ['pillar', 'Cylinder / Pillar'],
  ['arch', 'Archway'],
  ['tree', 'Tree'],
  ['rock', 'Sphere / Boulder'],
  ['coin', 'Coin Pickup'],
  ['pavilion', 'Glass Pavilion'],
  ['vehicle', 'GT Vehicle'],
];

export type Unity3DLayout = 'default' | 'wide' | 'tall';

interface Unity3DMenuBarProps {
  isAr: boolean;
  gizmoMode: GizmoMode;
  handMode: boolean;
  gizmoSpace: 'world' | 'local';
  snapEnabled: boolean;
  showGrid: boolean;
  wireframe: boolean;
  showGizmos: boolean;
  showStats: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  canUndo: boolean;
  canRedo: boolean;
  selectedEntity: SceneEntity | null;
  hiddenCategories: string[];
  layout: Unity3DLayout;
  consoleOpen: boolean;
  projectOpen: boolean;
  mecanimOpen: boolean;
  logsCount: number;
  onSetHandMode: (v: boolean) => void;
  onSetGizmoMode: (m: GizmoMode) => void;
  onToggleSpace: () => void;
  onToggleSnap: () => void;
  onToggleGrid: () => void;
  onToggleWireframe: () => void;
  onToggleGizmos: () => void;
  onToggleStats: () => void;
  onTogglePlay: () => void;
  onTogglePause: () => void;
  onStepFrame: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onNewEmptyScene: () => void;
  onLoadPreset: (key: keyof typeof FORGE_PRESETS) => void;
  onSaveScene: () => void;
  onExportJson: () => void;
  onExportEngine: (eng: GameEngine) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onFocusSelected: () => void;
  onResetCamera: () => void;
  onResetSelectedTransform: () => void;
  onAddCharacter: (archetype: 'robot' | 'knight') => void;
  onAddProp: (kind: PropKind) => void;
  onAddLight: (kind: 'point' | 'spot' | 'directional') => void;
  onAddCamera: (mode: 'perspective' | 'follow' | 'overview') => void;
  onCreateMaterial: () => void;
  onToggleCategory: (cat: string) => void;
  onSetLayout: (l: Unity3DLayout) => void;
  onToggleConsole: () => void;
  onToggleProject: () => void;
  onToggleMecanim: () => void;
  onClearConsole: () => void;
  onCycleSky: () => void;
  onToggleFog: () => void;
  onNavigateTab: (t: WorkspaceTab) => void;
  onUpdateSelected: (patch: Partial<SceneEntity>) => void;
  onShowShortcuts: () => void;
}

export function Unity3DMenuBar(props: Unity3DMenuBarProps) {
  const [openMenu, setOpenMenu] = useState<Unity3DMenuKey | null>(null);
  const [layersOpen, setLayersOpen] = useState(false);

  const closeAll = () => {
    setOpenMenu(null);
    setLayersOpen(false);
  };

  const itemCls =
    'w-full flex items-center justify-between gap-4 px-3 py-1.5 text-left text-xs text-[#111827] hover:bg-[#2563EB] hover:text-white rounded disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-[#111827] cursor-pointer';
  const sepCls = 'my-1 border-t border-[#E5E7EB]';
  const labelCls = 'px-3 pt-1.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]';

  const sel = props.selectedEntity;

  return (
    <div
      className="rounded-xl bg-white border border-[#E2E5EA] shadow-sm select-none"
      onMouseLeave={closeAll}
    >
      {/* Row 1: Authentic Unity 3D Top Menu Bar */}
      <div className="px-2.5 py-1 border-b border-[#EBEEF2] flex flex-wrap items-center justify-between gap-2 bg-[#F8F9FB] rounded-t-xl">
        <div className="flex items-center flex-wrap gap-0.5">
          <span className="px-2 py-0.5 text-[11px] font-bold tracking-tight text-[#111827]">
            Unity 3D
          </span>
          {MENUS.map((menu) => (
            <div key={menu} className="relative">
              <button
                type="button"
                onClick={() => {
                  setLayersOpen(false);
                  setOpenMenu((prev) => (prev === menu ? null : menu));
                }}
                onMouseEnter={() => {
                  if (openMenu) setOpenMenu(menu);
                }}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  openMenu === menu
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#374151] hover:bg-[#E7EAEE] hover:text-[#111827]'
                }`}
              >
                {menu}
              </button>

              {openMenu === menu && (
                <div className="absolute left-0 top-full mt-0.5 z-50 w-56 rounded-lg bg-white border border-[#D1D5DB] shadow-xl p-1 max-h-[75vh] overflow-y-auto">
                  {menu === 'File' && (
                    <>
                      <button type="button" className={itemCls} onClick={() => { props.onNewEmptyScene(); closeAll(); }}>
                        <span>New Empty Scene</span><span className="opacity-60 text-[10px]">Alt+N</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onSaveScene(); closeAll(); }}>
                        <span>Save Scene</span><span className="opacity-60 text-[10px]">Ctrl+S</span>
                      </button>
                      <div className={sepCls} />
                      <div className={labelCls}>Open Preset Scene</div>
                      {(
                        [
                          ['arena', 'Starter 3D Arena'],
                          ['colosseum', 'Colosseum Derby Arena'],
                          ['courtyard', 'Architectural Courtyard'],
                          ['vehicle', 'GT Vehicle Showcase'],
                          ['robotics', 'Robotics Factory Cell'],
                        ] as [keyof typeof FORGE_PRESETS, string][]
                      ).map(([k, lbl]) => (
                        <button key={k} type="button" className={itemCls} onClick={() => { props.onLoadPreset(k); closeAll(); }}>
                          <span>{lbl}</span><ChevronRight className="w-3 h-3 opacity-50" />
                        </button>
                      ))}
                      <div className={sepCls} />
                      <div className={labelCls}>Build &amp; Export</div>
                      <button type="button" className={itemCls} onClick={() => { props.onExportJson(); closeAll(); }}>
                        <span>Export Scene (.json)</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onExportEngine('unity'); closeAll(); }}>
                        <span>Build Unity 6 (C# / URP)</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onExportEngine('unreal'); closeAll(); }}>
                        <span>Build Unreal Engine 5.4</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onExportEngine('rust'); closeAll(); }}>
                        <span>Build Rust / Bevy 0.14</span>
                      </button>
                    </>
                  )}

                  {menu === 'Edit' && (
                    <>
                      <button type="button" disabled={!props.canUndo} className={itemCls} onClick={() => { props.onUndo(); closeAll(); }}>
                        <span>Undo</span><span className="opacity-60 text-[10px]">Ctrl+Z</span>
                      </button>
                      <button type="button" disabled={!props.canRedo} className={itemCls} onClick={() => { props.onRedo(); closeAll(); }}>
                        <span>Redo</span><span className="opacity-60 text-[10px]">Ctrl+Y</span>
                      </button>
                      <div className={sepCls} />
                      <button type="button" disabled={!sel} className={itemCls} onClick={() => { props.onDuplicateSelected(); closeAll(); }}>
                        <span>Duplicate</span><span className="opacity-60 text-[10px]">Ctrl+D</span>
                      </button>
                      <button type="button" disabled={!sel} className={itemCls} onClick={() => { props.onDeleteSelected(); closeAll(); }}>
                        <span>Delete</span><span className="opacity-60 text-[10px]">Del</span>
                      </button>
                      <button type="button" disabled={!sel} className={itemCls} onClick={() => { props.onFocusSelected(); closeAll(); }}>
                        <span>Frame Selected</span><span className="opacity-60 text-[10px]">F</span>
                      </button>
                      <div className={sepCls} />
                      <button type="button" className={itemCls} onClick={() => { props.onToggleSnap(); closeAll(); }}>
                        <span>Grid Snapping</span><span className="text-[10px] font-semibold">{props.snapEnabled ? 'ON' : 'OFF'}</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleSpace(); closeAll(); }}>
                        <span>Transform Space</span><span className="text-[10px] font-semibold uppercase">{props.gizmoSpace}</span>
                      </button>
                      <div className={sepCls} />
                      <button type="button" className={itemCls} onClick={() => { props.onTogglePlay(); closeAll(); }}>
                        <span>{props.isPlaying ? 'Stop Play Mode' : 'Play'}</span><span className="opacity-60 text-[10px]">Ctrl+P</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onClearConsole(); closeAll(); }}>
                        <span>Clear Console</span>
                      </button>
                    </>
                  )}

                  {menu === 'Assets' && (
                    <>
                      <button type="button" className={itemCls} onClick={() => { props.onCreateMaterial(); closeAll(); }}>
                        <span>Create → PBR Material</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('materials'); closeAll(); }}>
                        <span>Open Materials Library</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('logic'); closeAll(); }}>
                        <span>Create → Logic Rule Script</span>
                      </button>
                      <div className={sepCls} />
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('robotics'); closeAll(); }}>
                        <span>Import New Asset (URDF / 3D)...</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('lifecycle'); closeAll(); }}>
                        <span>Asset Lifecycle Manager</span>
                      </button>
                      <div className={sepCls} />
                      <button type="button" className={itemCls} onClick={() => { props.onExportJson(); closeAll(); }}>
                        <span>Export Package (.json)</span>
                      </button>
                    </>
                  )}

                  {menu === 'GameObject' && (
                    <>
                      <div className={labelCls}>3D Characters</div>
                      <button type="button" className={itemCls} onClick={() => { props.onAddCharacter('robot'); closeAll(); }}>
                        <span>Robot Character</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onAddCharacter('knight'); closeAll(); }}>
                        <span>Knight Character</span>
                      </button>
                      <div className={sepCls} />
                      <div className={labelCls}>3D Object</div>
                      {PROP_ITEMS.map(([kind, lbl]) => (
                        <button key={kind} type="button" className={itemCls} onClick={() => { props.onAddProp(kind); closeAll(); }}>
                          <span>{lbl}</span>
                        </button>
                      ))}
                      <div className={sepCls} />
                      <div className={labelCls}>Light</div>
                      <button type="button" className={itemCls} onClick={() => { props.onAddLight('directional'); closeAll(); }}>
                        <span>Directional Light</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onAddLight('point'); closeAll(); }}>
                        <span>Point Light</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onAddLight('spot'); closeAll(); }}>
                        <span>Spot Light</span>
                      </button>
                      <div className={sepCls} />
                      <div className={labelCls}>Camera</div>
                      <button type="button" className={itemCls} onClick={() => { props.onAddCamera('perspective'); closeAll(); }}>
                        <span>Perspective Camera</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onAddCamera('follow'); closeAll(); }}>
                        <span>Follow Camera</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onAddCamera('overview'); closeAll(); }}>
                        <span>Overview Camera</span>
                      </button>
                      <div className={sepCls} />
                      <button type="button" disabled={!sel} className={itemCls} onClick={() => { props.onFocusSelected(); closeAll(); }}>
                        <span>Align View to Selected</span>
                      </button>
                      <button type="button" disabled={!sel} className={itemCls} onClick={() => { props.onResetSelectedTransform(); closeAll(); }}>
                        <span>Move to Origin (0,0,0)</span>
                      </button>
                    </>
                  )}

                  {menu === 'Component' && (
                    <>
                      {!sel ? (
                        <div className="px-3 py-2 text-xs text-[#6B7280]">Select a GameObject first</div>
                      ) : (
                        <>
                          <div className={labelCls}>Selected: {sel.name}</div>
                          <button type="button" className={itemCls} onClick={() => { props.onResetSelectedTransform(); closeAll(); }}>
                            <span>Transform → Reset</span>
                          </button>
                          <button
                            type="button"
                            className={itemCls}
                            onClick={() => { props.onUpdateSelected({ visible: !sel.visible }); closeAll(); }}
                          >
                            <span>Mesh Renderer → Visible</span>
                            <span className="text-[10px] font-semibold">{sel.visible ? 'ON' : 'OFF'}</span>
                          </button>
                          {sel.kind === 'light' && (
                            <>
                              <button
                                type="button"
                                className={itemCls}
                                onClick={() => { props.onUpdateSelected({ enabled: !sel.enabled }); closeAll(); }}
                              >
                                <span>Light → Enabled</span>
                                <span className="text-[10px] font-semibold">{sel.enabled ? 'ON' : 'OFF'}</span>
                              </button>
                              <button
                                type="button"
                                className={itemCls}
                                onClick={() => { props.onUpdateSelected({ castShadow: !sel.castShadow }); closeAll(); }}
                              >
                                <span>Light → Cast Shadows</span>
                                <span className="text-[10px] font-semibold">{sel.castShadow ? 'ON' : 'OFF'}</span>
                              </button>
                            </>
                          )}
                          {sel.kind === 'character' && (
                            <>
                              <button
                                type="button"
                                className={itemCls}
                                onClick={() => {
                                  props.onUpdateSelected({ role: sel.role === 'player' ? 'npc' : 'player' });
                                  closeAll();
                                }}
                              >
                                <span>Role → {sel.role === 'player' ? 'Switch to NPC' : 'Set as Player'}</span>
                              </button>
                              <button
                                type="button"
                                className={itemCls}
                                onClick={() => { props.onUpdateSelected({ patrol: !sel.patrol }); closeAll(); }}
                              >
                                <span>AI Patrol Behavior</span>
                                <span className="text-[10px] font-semibold">{sel.patrol ? 'ON' : 'OFF'}</span>
                              </button>
                            </>
                          )}
                          {sel.kind === 'prop' && (
                            <>
                              <button
                                type="button"
                                className={itemCls}
                                onClick={() => { props.onUpdateSelected({ collectible: !sel.collectible }); closeAll(); }}
                              >
                                <span>Pickup / Collectible</span>
                                <span className="text-[10px] font-semibold">{sel.collectible ? 'ON' : 'OFF'}</span>
                              </button>
                              <button
                                type="button"
                                className={itemCls}
                                onClick={() => {
                                  props.onUpdateSelected({ scoreValue: (sel.scoreValue || 0) + 50 });
                                  closeAll();
                                }}
                              >
                                <span>Score Value (+50)</span>
                                <span className="text-[10px] font-semibold">{sel.scoreValue}</span>
                              </button>
                            </>
                          )}
                          <div className={sepCls} />
                          <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('materials'); closeAll(); }}>
                            <span>Materials / Shader Graph</span>
                          </button>
                          <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('logic'); closeAll(); }}>
                            <span>Add Script / Visual Logic</span>
                          </button>
                        </>
                      )}
                    </>
                  )}

                  {menu === 'Terrain' && (
                    <>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleGrid(); closeAll(); }}>
                        <span>Show Ground Grid</span><span className="text-[10px] font-semibold">{props.showGrid ? 'ON' : 'OFF'}</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleWireframe(); closeAll(); }}>
                        <span>Wireframe Shading</span><span className="text-[10px] font-semibold">{props.wireframe ? 'ON' : 'OFF'}</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onCycleSky(); closeAll(); }}>
                        <span>Cycle Sky &amp; Atmosphere</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleFog(); closeAll(); }}>
                        <span>Toggle Distance Fog</span>
                      </button>
                      <div className={sepCls} />
                      <button type="button" className={itemCls} onClick={() => { props.onResetCamera(); closeAll(); }}>
                        <span>Reset Scene Camera</span>
                      </button>
                    </>
                  )}

                  {menu === 'Services' && (
                    <>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('spark'); closeAll(); }}>
                        <span>Unity Spark Studio (WebGPU)</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('ai'); closeAll(); }}>
                        <span>AI Assistant &amp; Generator</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('ua'); closeAll(); }}>
                        <span>Unity Ads / UA Campaigns</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('lifecycle'); closeAll(); }}>
                        <span>Cloud Asset Lifecycle</span>
                      </button>
                    </>
                  )}

                  {menu === 'Window' && (
                    <>
                      <div className={labelCls}>General</div>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('workflows'); closeAll(); }}>
                        <span>Workflow Library &amp; Levels</span><span className="text-[10px] font-semibold">PRO</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('spark'); closeAll(); }}>
                        <span>Unity Spark Studio</span><span className="text-[10px] font-semibold">AI</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('factory'); closeAll(); }}>
                        <span>Factory Automation Studio</span><span className="text-[10px] font-semibold">3D</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleProject(); closeAll(); }}>
                        <span>Project Assets</span><span className="text-[10px] font-semibold">{props.projectOpen ? 'Open' : 'Hidden'}</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleConsole(); closeAll(); }}>
                        <span>Console</span><span className="text-[10px] font-semibold">{props.consoleOpen ? 'Open' : 'Hidden'}</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleMecanim(); closeAll(); }}>
                        <span>Mecanim Animator</span><span className="text-[10px] font-semibold">{props.mecanimOpen ? 'Open' : 'Hidden'}</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onToggleStats(); closeAll(); }}>
                        <span>Graphics Stats Overlay</span><span className="text-[10px] font-semibold">{props.showStats ? 'ON' : 'OFF'}</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('arena'); closeAll(); }}>
                        <span>Demolition Arena 3D</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('platformer2d'); closeAll(); }}>
                        <span>Unity 2D Studio &amp; Animator</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('materials'); closeAll(); }}>
                        <span>Rendering → Materials</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('logic'); closeAll(); }}>
                        <span>Sequencing → Visual Logic</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('robotics'); closeAll(); }}>
                        <span>Robotics &amp; Physics Twin</span>
                      </button>
                      <div className={sepCls} />
                      <div className={labelCls}>Layouts</div>
                      {(['default', 'wide', 'tall'] as Unity3DLayout[]).map((ly) => (
                        <button key={ly} type="button" className={itemCls} onClick={() => { props.onSetLayout(ly); closeAll(); }}>
                          <span className="capitalize">{ly} Layout</span>
                          {props.layout === ly && <span className="text-[10px] font-bold">✓</span>}
                        </button>
                      ))}
                    </>
                  )}

                  {menu === 'Help' && (
                    <>
                      <button type="button" className={itemCls} onClick={() => { props.onNavigateTab('help'); closeAll(); }}>
                        <span>Illustrated Beginner Guide &amp; Training</span><span className="text-[10px] font-semibold">NEW</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onShowShortcuts(); closeAll(); }}>
                        <span>Keyboard Shortcuts</span>
                      </button>
                      <button type="button" className={itemCls} onClick={() => { props.onLoadPreset('arena'); closeAll(); }}>
                        <span>Restore Default Starter Scene</span>
                      </button>
                      <div className={sepCls} />
                      <div className="px-3 py-1.5 text-[10px] text-[#6B7280]">
                        ForgeView 3D · Unity / Unreal / Bevy compatible editor
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right Quick Controls: Layers + Layout + Console */}
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                setLayersOpen((v) => !v);
              }}
              className="px-2 py-0.5 rounded bg-white border border-[#D8DCE3] hover:bg-[#F3F4F6] text-[11px] font-medium text-[#374151] inline-flex items-center gap-1 cursor-pointer"
            >
              <Layers className="w-3 h-3" /> Layers
            </button>
            {layersOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 w-40 rounded-lg bg-white border border-[#D1D5DB] shadow-xl p-1.5 text-xs space-y-1">
                {(
                  [
                    ['character', 'Characters'],
                    ['prop', 'Props & Terrain'],
                    ['light', 'Lights'],
                    ['camera', 'Cameras'],
                  ] as const
                ).map(([cat, lbl]) => {
                  const vis = !props.hiddenCategories.includes(cat);
                  return (
                    <label key={cat} className="flex items-center justify-between px-1.5 py-1 rounded hover:bg-[#F3F4F6] cursor-pointer">
                      <span>{lbl}</span>
                      <input
                        type="checkbox"
                        checked={vis}
                        onChange={() => props.onToggleCategory(cat)}
                        className="accent-[#2563EB]"
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              const next: Unity3DLayout =
                props.layout === 'default' ? 'wide' : props.layout === 'wide' ? 'tall' : 'default';
              props.onSetLayout(next);
            }}
            className="px-2 py-0.5 rounded bg-white border border-[#D8DCE3] hover:bg-[#F3F4F6] text-[11px] font-medium text-[#374151] capitalize cursor-pointer"
            title="Switch Unity 3D Layout"
          >
            {props.layout}
          </button>

          <button
            type="button"
            onClick={props.onToggleMecanim}
            className={`px-2 py-0.5 rounded border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
              props.mecanimOpen
                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                : 'bg-white border-[#D8DCE3] text-[#374151] hover:bg-[#F3F4F6]'
            }`}
            title="Open Mecanim Animation Studio"
          >
            <GitBranch className="w-3 h-3" />
            <span>Mecanim</span>
          </button>

          <button
            type="button"
            onClick={props.onToggleProject}
            className={`px-2 py-0.5 rounded border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
              props.projectOpen
                ? 'bg-[#2563EB] border-[#2563EB] text-white'
                : 'bg-white border-[#D8DCE3] text-[#374151] hover:bg-[#F3F4F6]'
            }`}
          >
            <FolderOpen className="w-3 h-3" />
            <span>Project</span>
          </button>

          <button
            type="button"
            onClick={props.onToggleConsole}
            className={`px-2 py-0.5 rounded border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
              props.consoleOpen
                ? 'bg-[#111827] border-[#111827] text-white'
                : 'bg-white border-[#D8DCE3] text-[#374151] hover:bg-[#F3F4F6]'
            }`}
          >
            <Terminal className="w-3 h-3" />
            <span>Console</span>
            {props.logsCount > 0 && (
              <span className="text-[9.5px] font-code px-1 rounded bg-[#2563EB] text-white">
                {props.logsCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Row 2: Unity 3D Transform, Quick Add & Playback Bar */}
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Tools + Space + Snap + Grid + Wireframe + Undo/Redo */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F0F2F5]">
            <button
              type="button"
              title="Hand / Orbit (Q)"
              onClick={() => props.onSetHandMode(true)}
              disabled={props.isPlaying}
              className={`p-1.5 rounded-md cursor-pointer disabled:opacity-40 ${
                props.handMode ? 'bg-white text-[#111827] shadow-sm' : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
            </button>
            {(
              [
                ['translate', 'Move (W/G)', Move],
                ['rotate', 'Rotate (E/R)', RotateCw],
                ['scale', 'Scale (R/S)', Maximize2],
              ] as const
            ).map(([mode, title, Icon]) => {
              const active = !props.handMode && props.gizmoMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  title={title}
                  onClick={() => {
                    props.onSetHandMode(false);
                    props.onSetGizmoMode(mode);
                  }}
                  disabled={props.isPlaying}
                  className={`p-1.5 rounded-md cursor-pointer disabled:opacity-40 ${
                    active ? 'bg-white text-[#111827] shadow-sm' : 'text-[#5B6472] hover:text-[#111827]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={props.onToggleSpace}
            disabled={props.isPlaying}
            className="px-2 py-1 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] capitalize cursor-pointer disabled:opacity-40"
            title="Toggle Global / Local Gizmo Space"
          >
            {props.gizmoSpace === 'world' ? 'Global' : 'Local'}
          </button>

          <button
            type="button"
            onClick={props.onToggleSnap}
            className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
              props.snapEnabled ? 'bg-[#2563EB] text-white' : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E7EAEE]'
            }`}
            title="Toggle Grid Snapping"
          >
            Snap
          </button>

          <button
            type="button"
            onClick={props.onToggleGrid}
            className={`p-1.5 rounded-md cursor-pointer ${
              props.showGrid ? 'bg-[#EFF6FF] text-[#2563EB]' : 'bg-[#F4F5F7] text-[#5B6472] hover:bg-[#E7EAEE]'
            }`}
            title="Toggle Ground Grid"
          >
            <Grid3x3 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={props.onToggleWireframe}
            className={`px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
              props.wireframe ? 'bg-[#2563EB] text-white' : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E7EAEE]'
            }`}
            title="Toggle Shaded / Wireframe"
          >
            {props.wireframe ? 'Wire' : 'Shaded'}
          </button>

          <button
            type="button"
            onClick={props.onToggleGizmos}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium cursor-pointer ${
              props.showGizmos ? 'bg-[#EFF6FF] text-[#2563EB]' : 'bg-[#F4F5F7] text-[#5B6472] hover:bg-[#E7EAEE]'
            }`}
            title="Toggle Scene Gizmos & Helpers"
          >
            <Eye className="w-3 h-3" />
            <span>Gizmos</span>
          </button>

          <div className="h-5 w-px bg-[#E2E5EA] mx-0.5 hidden sm:block" />

          <button
            type="button"
            disabled={!props.canUndo}
            onClick={props.onUndo}
            className="p-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[#111827] disabled:opacity-35 cursor-pointer"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={!props.canRedo}
            onClick={props.onRedo}
            className="p-1.5 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[#111827] disabled:opacity-35 cursor-pointer"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>

          <div className="h-5 w-px bg-[#E2E5EA] mx-0.5 hidden md:block" />

          {/* Quick Spawn Shortcuts */}
          <button
            type="button"
            onClick={() => props.onAddCharacter('robot')}
            disabled={props.isPlaying}
            className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{props.isAr ? '+ شخصية' : '+ Character'}</span>
          </button>
          <button
            type="button"
            onClick={() => props.onAddLight('point')}
            disabled={props.isPlaying}
            className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
          >
            <Sun className="w-3.5 h-3.5 text-[#D97706]" />
            <span>{props.isAr ? '+ إضاءة' : '+ Light'}</span>
          </button>
          <button
            type="button"
            onClick={() => props.onAddCamera('perspective')}
            disabled={props.isPlaying}
            className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#F4F5F7] hover:bg-[#E7EAEE] text-[11px] font-medium text-[#111827] cursor-pointer disabled:opacity-40"
          >
            <Camera className="w-3.5 h-3.5 text-[#0F766E]" />
            <span>{props.isAr ? '+ كاميرا' : '+ Camera'}</span>
          </button>
        </div>

        {/* Right: Play / Pause / Step / Stats */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={props.onToggleStats}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
              props.showStats ? 'bg-[#111827] text-white' : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E7EAEE]'
            }`}
            title="Toggle Graphics Statistics"
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Stats</span>
          </button>

          <button
            type="button"
            onClick={props.onTogglePause}
            disabled={!props.isPlaying}
            className={`p-1.5 rounded-md text-xs cursor-pointer disabled:opacity-40 ${
              props.isPaused ? 'bg-[#D97706] text-white' : 'bg-[#F4F5F7] text-[#111827] hover:bg-[#E7EAEE]'
            }`}
            title="Pause / Resume Play Mode"
          >
            <Pause className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={props.onStepFrame}
            disabled={!props.isPlaying}
            className="p-1.5 rounded-md bg-[#F4F5F7] text-[#111827] hover:bg-[#E7EAEE] text-xs cursor-pointer disabled:opacity-40"
            title="Step One Frame"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={props.onTogglePlay}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              props.isPlaying
                ? 'bg-[#111827] hover:bg-[#1F2937] text-white'
                : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
            }`}
          >
            {props.isPlaying ? (
              <>
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>Stop</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Unity3DConsoleDrawer({
  logs,
  onClear,
  onClose,
}: {
  logs: UnityConsoleEntry[];
  onClear: () => void;
  onClose: () => void;
}) {
  const [filter, setFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');
  const [collapse, setCollapse] = useState(false);

  const visible = logs
    .filter((l) => filter === 'all' || l.level === filter)
    .filter((l, i, arr) => !collapse || arr.findIndex((x) => x.message === l.message && x.level === l.level) === i);

  return (
    <div className="rounded-xl overflow-hidden border border-[#252A34] bg-[#1E2228] text-[#E5E7EB] shadow-sm">
      <div className="px-3 py-1.5 bg-[#262B33] border-b border-[#323843] flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-sky-400" />
          <span className="font-semibold text-white">Console</span>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#363C47] hover:bg-[#464E5C] text-[11px] cursor-pointer"
          >
            <Trash2 className="w-3 h-3" /> Clear
          </button>
          <button
            type="button"
            onClick={() => setCollapse((v) => !v)}
            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
              collapse ? 'bg-[#2563EB] text-white' : 'bg-[#363C47] hover:bg-[#464E5C]'
            }`}
          >
            Collapse
          </button>
        </div>
        <div className="flex items-center gap-1.5 text-[11px]">
          {(['all', 'info', 'warn', 'error'] as const).map((lv) => (
            <button
              key={lv}
              type="button"
              onClick={() => setFilter(lv)}
              className={`px-2 py-0.5 rounded capitalize cursor-pointer ${
                filter === lv ? 'bg-[#2563EB] text-white' : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              {lv}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="ml-2 px-2 py-0.5 rounded bg-[#363C47] hover:bg-[#464E5C] text-white cursor-pointer"
          >
            Hide
          </button>
        </div>
      </div>
      <div className="max-h-40 overflow-y-auto divide-y divide-[#2B303A] font-code text-[11px]">
        {visible.length === 0 ? (
          <div className="px-3 py-4 text-center text-[#9CA3AF]">Console is empty.</div>
        ) : (
          visible.map((l) => (
            <div
              key={l.id}
              className={`px-3 py-1.5 flex items-start justify-between gap-2 ${
                l.level === 'error'
                  ? 'text-red-300'
                  : l.level === 'warn'
                    ? 'text-amber-300'
                    : 'text-[#D1D5DB]'
              }`}
            >
              <span className="break-words min-w-0">
                <span className="opacity-50 mr-2">[{l.time}]</span>
                {l.message}
              </span>
              {l.count > 1 && (
                <span className="shrink-0 px-1.5 rounded bg-[#3B4250] text-white text-[10px]">
                  {l.count}
                </span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function Unity3DProjectDrawer({
  materials,
  selectedEntity,
  onAssignMaterial,
  onCreateMaterial,
  onSpawnProp,
  onSpawnCharacter,
  onClose,
}: {
  materials: MaterialAsset[];
  selectedEntity: SceneEntity | null;
  onAssignMaterial: (materialId: string) => void;
  onCreateMaterial: () => void;
  onSpawnProp: (kind: PropKind) => void;
  onSpawnCharacter: (archetype: 'robot' | 'knight') => void;
  onClose: () => void;
}) {
  const [folder, setFolder] = useState<'prefabs' | 'materials'>('prefabs');

  return (
    <div className="rounded-xl overflow-hidden border border-[#D8DCE3] bg-white shadow-sm">
      <div className="px-3 py-1.5 bg-[#F8F9FB] border-b border-[#E2E5EA] flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <FolderOpen className="w-3.5 h-3.5 text-[#2563EB]" />
          <span className="font-semibold text-[#111827]">Project Assets</span>
          <button
            type="button"
            onClick={() => setFolder('prefabs')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
              folder === 'prefabs' ? 'bg-[#2563EB] text-white' : 'text-[#4B5563] hover:bg-[#E5E7EB]'
            }`}
          >
            Prefabs &amp; 3D
          </button>
          <button
            type="button"
            onClick={() => setFolder('materials')}
            className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer ${
              folder === 'materials' ? 'bg-[#2563EB] text-white' : 'text-[#4B5563] hover:bg-[#E5E7EB]'
            }`}
          >
            Materials ({materials.length})
          </button>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCreateMaterial}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE] text-[11px] font-medium cursor-pointer"
          >
            <Plus className="w-3 h-3" /> New Material
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded bg-[#F3F4F6] hover:bg-[#E5E7EB] text-[#374151] text-[11px] cursor-pointer"
          >
            Hide
          </button>
        </div>
      </div>

      <div className="p-2.5 flex flex-wrap gap-2">
        {folder === 'prefabs' ? (
          <>
            <button
              type="button"
              onClick={() => onSpawnCharacter('robot')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#EFF6FF] hover:text-[#2563EB] border border-[#E2E5EA] text-xs font-medium cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Robot Prefab
            </button>
            <button
              type="button"
              onClick={() => onSpawnCharacter('knight')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#EFF6FF] hover:text-[#2563EB] border border-[#E2E5EA] text-xs font-medium cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" /> Knight Prefab
            </button>
            {PROP_ITEMS.map(([kind, label]) => (
              <button
                key={kind}
                type="button"
                onClick={() => onSpawnProp(kind)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#EFF6FF] hover:text-[#2563EB] border border-[#E2E5EA] text-xs font-medium cursor-pointer"
              >
                <Box className="w-3.5 h-3.5" /> {label}
              </button>
            ))}
          </>
        ) : (
          materials.map((m) => {
            const canApply =
              selectedEntity && (selectedEntity.kind === 'character' || selectedEntity.kind === 'prop');
            const isAssigned = canApply && selectedEntity.materialId === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => canApply && onAssignMaterial(m.id)}
                title={canApply ? `Apply "${m.name}" to ${selectedEntity.name}` : 'Select a Character or Object first'}
                className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                  isAssigned
                    ? 'bg-[#EFF6FF] border-[#2563EB] text-[#1D4ED8]'
                    : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#111827] hover:bg-[#E7EAEE]'
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                  style={{ backgroundColor: m.baseColor }}
                />
                <span>{m.name}</span>
                {isAssigned && <Sparkles className="w-3 h-3 text-[#2563EB]" />}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
