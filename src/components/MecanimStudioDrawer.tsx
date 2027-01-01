import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  GitBranch,
  Layers,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Square,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  cloneMecanimConfig,
  computeBlendWeights,
  DEFAULT_MECANIM_CONFIG,
  generateBotControlScript,
  sampleCurve,
} from '../data/mecanimDefaults';
import {
  AvatarMaskParts,
  BlendTreeType,
  InterruptionSource,
  LayerBlendMode,
  MecanimConfig,
  MecanimParamKind,
  MecanimStateNode,
  MecanimTransitionDef,
  RigAnimationType,
  TransitionCondOp,
} from '../types/mecanim';
import { CharacterArchetype } from '../types/forge';

type MecanimSubTab = 'animator' | 'avatar' | 'mask_ik' | 'clips' | 'script';

interface MecanimStudioDrawerProps {
  config: MecanimConfig;
  characterName: string;
  archetype: CharacterArchetype;
  isPlaying: boolean;
  onChange: (next: MecanimConfig) => void;
  onChangeArchetype: (arch: CharacterArchetype) => void;
  onClose: () => void;
}

export function MecanimStudioDrawer({
  config,
  characterName,
  archetype,
  isPlaying,
  onChange,
  onChangeArchetype,
  onClose,
}: MecanimStudioDrawerProps) {
  const [subTab, setSubTab] = useState<MecanimSubTab>('animator');
  const [inBlendTree, setInBlendTree] = useState(false);
  const [activeSubStateId, setActiveSubStateId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('Locomotion');
  const [selectedTransitionId, setSelectedTransitionId] = useState<string | null>(null);
  const [makeTransitionFrom, setMakeTransitionFrom] = useState<string | null>(null);
  const [showAddParam, setShowAddParam] = useState(false);
  const [newParamName, setNewParamName] = useState('');
  const [newParamKind, setNewParamKind] = useState<MecanimParamKind>('float');
  const [newBehaviourName, setNewBehaviourName] = useState('');
  const [clipPreviewTime, setClipPreviewTime] = useState(0.35);
  const [copiedScript, setCopiedScript] = useState(false);

  const graphSvgRef = useRef<SVGSVGElement>(null);
  const blendPadRef = useRef<SVGSVGElement>(null);
  const dragNodeRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    w: number;
    h: number;
  } | null>(null);
  const draggingBlendDotRef = useRef(false);

  const activeLayer =
    config.layers.find((l) => l.id === config.activeLayerId) ?? config.layers[0];
  const activeSubStateNode =
    activeSubStateId
      ? activeLayer.nodes.find(
          (n) => n.id === activeSubStateId && n.kind === 'substatemachine'
        ) ?? null
      : null;

  const currentNodes: MecanimStateNode[] = activeSubStateNode
    ? activeSubStateNode.subNodes ?? []
    : activeLayer.nodes;
  const currentTransitions: MecanimTransitionDef[] = activeSubStateNode
    ? activeSubStateNode.subTransitions ?? []
    : activeLayer.transitions;

  const speedParam = config.params.find((p) => p.name === 'Speed')?.floatVal ?? 0;
  const dirParam = config.params.find((p) => p.name === 'Direction')?.floatVal ?? 0;
  const jumpActive = Boolean(config.params.find((p) => p.name === 'Jump')?.boolVal);
  const waveActive = Boolean(config.params.find((p) => p.name === 'Wave')?.boolVal);
  const activeClip =
    config.clips.find((c) => c.id === config.activeClipId) ?? config.clips[0];

  const activeBaseStateId = jumpActive
    ? 'Jump'
    : Math.abs(speedParam) > 0.1 || Math.abs(dirParam) > 0.1
      ? 'Locomotion'
      : 'Idle';

  const blendWeights = useMemo(
    () =>
      computeBlendWeights(
        config.blendTree.motions,
        dirParam,
        speedParam,
        config.blendTree.blendType
      ),
    [config.blendTree.motions, dirParam, speedParam, config.blendTree.blendType]
  );

  const patchConfig = (updater: (prev: MecanimConfig) => MecanimConfig) => {
    onChange(updater(config));
  };

  const setParamValue = (name: string, patch: { floatVal?: number; intVal?: number; boolVal?: boolean }) => {
    patchConfig((prev) => ({
      ...prev,
      params: prev.params.map((p) => (p.name === name ? { ...p, ...patch } : p)),
    }));
  };

  const updateActiveLayer = (
    updater: (layer: MecanimConfig['layers'][number]) => MecanimConfig['layers'][number]
  ) => {
    patchConfig((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => (l.id === activeLayer.id ? updater(l) : l)),
    }));
  };

  const updateCurrentGraph = (
    updater: (
      nodes: MecanimStateNode[],
      transitions: MecanimTransitionDef[]
    ) => { nodes: MecanimStateNode[]; transitions: MecanimTransitionDef[] }
  ) => {
    updateActiveLayer((l) => {
      if (activeSubStateNode) {
        return {
          ...l,
          nodes: l.nodes.map((n) => {
            if (n.id !== activeSubStateNode.id) return n;
            const res = updater(n.subNodes ?? [], n.subTransitions ?? []);
            return { ...n, subNodes: res.nodes, subTransitions: res.transitions };
          }),
        };
      }
      const res = updater(l.nodes, l.transitions);
      return { ...l, nodes: res.nodes, transitions: res.transitions };
    });
  };

  const updateClip = (
    clipId: string,
    patch: Partial<MecanimConfig['clips'][number]>
  ) => {
    patchConfig((prev) => ({
      ...prev,
      clips: prev.clips.map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
    }));
  };

  const handleGraphNodePointerDown = (node: MecanimStateNode, e: React.PointerEvent) => {
    e.stopPropagation();
    if (makeTransitionFrom) {
      if (makeTransitionFrom !== node.id) {
        const newTr: MecanimTransitionDef = {
          id: `tr-${Date.now()}`,
          from: makeTransitionFrom,
          to: node.id,
          hasExitTime: makeTransitionFrom !== 'Entry',
          exitTime: makeTransitionFrom === 'Entry' ? 0 : 0.9,
          fixedDuration: true,
          duration: 0.15,
          offset: 0,
          interruptionSource: 'None',
          orderedInterruption: true,
          conditions: [],
        };
        updateCurrentGraph((nodes, transitions) => ({
          nodes,
          transitions: [...transitions, newTr],
        }));
        setSelectedTransitionId(newTr.id);
      }
      setMakeTransitionFrom(null);
      return;
    }

    setSelectedNodeId(node.id);
    setSelectedTransitionId(null);

    if (graphSvgRef.current) {
      const box = graphSvgRef.current.getBoundingClientRect();
      dragNodeRef.current = {
        id: node.id,
        startX: e.clientX,
        startY: e.clientY,
        origX: node.x,
        origY: node.y,
        w: Math.max(1, box.width),
        h: Math.max(1, box.height),
      };
    }
  };

  const handleBlendPadPointer = (e: React.PointerEvent) => {
    const svg = blendPadRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    // Map X [0..1] -> Direction [-1.2..1.2], Y [0..1] -> Speed [1.2..-0.4]
    const nextDir = Number(((nx - 0.5) * 2.4).toFixed(2));
    const nextSpeed = Number((1.2 - ny * 1.6).toFixed(2));
    patchConfig((prev) => ({
      ...prev,
      params: prev.params.map((p) =>
        p.name === 'Direction'
          ? { ...p, floatVal: Math.max(-1, Math.min(1, nextDir)) }
          : p.name === 'Speed'
            ? { ...p, floatVal: Math.max(-0.2, Math.min(1.2, nextSpeed)) }
            : p
      ),
    }));
  };

  const selectedTransition =
    currentTransitions.find((t) => t.id === selectedTransitionId) ?? null;
  const selectedNode =
    currentNodes.find((n) => n.id === selectedNodeId) ?? null;

  const curveSample = sampleCurve(activeClip.curveKeys, clipPreviewTime);

  const toggleMaskPart = (key: keyof AvatarMaskParts) => {
    updateActiveLayer((l) => ({
      ...l,
      useMask: true,
      mask: { ...l.mask, [key]: !l.mask[key] },
    }));
  };

  return (
    <section className="rounded-xl bg-[#2B2B2B] border border-[#1E1E1E] text-[#E5E7EB] shadow-lg overflow-hidden select-none">
      {/* Top Mecanim Studio Header */}
      <div className="px-3 py-2 bg-[#363636] border-b border-[#202020] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <GitBranch className="w-4 h-4 text-[#38BDF8] shrink-0" />
          <span className="text-xs font-semibold text-white truncate">
            Mecanim Animation Studio · {characterName} ({config.controllerName})
          </span>
          <span className="text-[10px] text-[#9CA3AF] hidden md:inline">
            State: {activeBaseStateId}
            {waveActive && config.layers[1]?.weight > 0.1 ? ' + Wave (Layer2)' : ''}
          </span>
        </div>

        {/* Sub-Tabs */}
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              ['animator', 'Animator'],
              ['avatar', 'Avatar & Rig'],
              ['mask_ik', 'Avatar Mask & IK'],
              ['clips', 'Clips & Curves'],
              ['script', 'C# Script'],
            ] as [MecanimSubTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                subTab === id
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[#424242] text-[#D1D5DB] hover:bg-[#525252]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Live Viewport Preview Toggle + Reset + Close */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => patchConfig((p) => ({ ...p, previewActive: !p.previewActive }))}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer ${
              config.previewActive || isPlaying
                ? 'bg-emerald-600 text-white'
                : 'bg-[#464646] text-[#D1D5DB] hover:bg-[#555555]'
            }`}
            title="Live 3D Viewport Mecanim Preview"
          >
            {config.previewActive ? <Play className="w-3 h-3" /> : <Square className="w-3 h-3" />}
            <span>{config.previewActive ? 'Live 3D Preview' : 'Preview Off'}</span>
          </button>
          <button
            type="button"
            onClick={() => onChange(cloneMecanimConfig(DEFAULT_MECANIM_CONFIG))}
            className="p-1.5 rounded bg-[#464646] hover:bg-[#5A5A5A] text-[#D1D5DB] cursor-pointer"
            title="Reset Mecanim Tutorial Defaults"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded bg-[#464646] hover:bg-[#7F1D1D] text-white cursor-pointer"
            title="Close Mecanim Panel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Live Test Strip (Simulate Video Demo Inputs) */}
      <div className="px-3 py-1.5 bg-[#242424] border-b border-[#1A1A1A] flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[#9CA3AF] font-medium">Quick Test:</span>
          {[
            { label: 'Idle', speed: 0, dir: 0, jump: false, wave: false },
            { label: 'Walk', speed: 0.5, dir: 0, jump: false, wave: false },
            { label: 'Run', speed: 1.0, dir: 0, jump: false, wave: false },
            { label: 'Turn Left', speed: 0.85, dir: -0.9, jump: false, wave: false },
            { label: 'Turn Right', speed: 0.85, dir: 0.9, jump: false, wave: false },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                patchConfig((prev) => ({
                  ...prev,
                  previewActive: true,
                  params: prev.params.map((p) => {
                    if (p.name === 'Speed') return { ...p, floatVal: preset.speed };
                    if (p.name === 'Direction') return { ...p, floatVal: preset.dir };
                    if (p.name === 'Jump') return { ...p, boolVal: preset.jump };
                    return p;
                  }),
                }));
              }}
              className="px-2 py-0.5 rounded bg-[#3A3A3A] hover:bg-[#4B5563] text-[#F3F4F6] cursor-pointer"
            >
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setParamValue('Jump', { boolVal: !jumpActive })}
            className={`px-2 py-0.5 rounded cursor-pointer ${
              jumpActive ? 'bg-amber-600 text-white' : 'bg-[#3A3A3A] hover:bg-[#4B5563] text-[#F3F4F6]'
            }`}
          >
            Jump ({jumpActive ? 'ON' : 'OFF'})
          </button>
          <button
            type="button"
            onClick={() => setParamValue('Wave', { boolVal: !waveActive })}
            className={`px-2 py-0.5 rounded cursor-pointer ${
              waveActive ? 'bg-sky-600 text-white' : 'bg-[#3A3A3A] hover:bg-[#4B5563] text-[#F3F4F6]'
            }`}
          >
            Wave Layer2 ({waveActive ? 'ON' : 'OFF'})
          </button>
        </div>

        <div className="flex items-center gap-3 text-[10.5px] font-code text-[#9CA3AF]">
          <span>Speed: <strong className="text-white">{speedParam.toFixed(2)}</strong></span>
          <span>Dir: <strong className="text-white">{dirParam.toFixed(2)}</strong></span>
          <span>ColliderH: <strong className="text-emerald-400">{(jumpActive ? 1.12 : 1.8).toFixed(2)}m</strong></span>
        </div>
      </div>

      {/* TAB 1: ANIMATOR (STATE MACHINE + BLEND TREE + LAYERS + PARAMETERS) */}
      {subTab === 'animator' && (
        <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] min-h-[380px]">
          {/* Left Column: Layers + Parameters */}
          <div className="bg-[#303030] border-r border-[#1F1F1F] flex flex-col divide-y divide-[#222222]">
            {/* Layers Section */}
            <div className="p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-[#38BDF8]" /> Layers
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const id = `layer-${Date.now()}`;
                    const name = `Layer ${config.layers.length + 1}`;
                    patchConfig((prev) => ({
                      ...prev,
                      activeLayerId: id,
                      layers: [
                        ...prev.layers,
                        {
                          id,
                          name,
                          weight: 0.8,
                          blendingMode: 'Override',
                          ikPass: false,
                          useMask: true,
                          mask: { ...prev.layers[1]?.mask ?? prev.layers[0].mask },
                          nodes: [
                            { id: 'Any State', label: 'Any State', x: 110, y: 55, kind: 'any', speed: 1 },
                            { id: 'Empty', label: 'Empty', x: 310, y: 150, kind: 'state', isDefault: true, speed: 1 },
                          ],
                          transitions: [],
                        },
                      ],
                    }));
                  }}
                  className="p-0.5 rounded bg-[#464646] hover:bg-[#5A5A5A] text-white cursor-pointer"
                  title="Create Layer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="space-y-1.5 max-h-[155px] overflow-y-auto">
                {config.layers.map((ly) => {
                  const isSel = ly.id === activeLayer.id;
                  return (
                    <div
                      key={ly.id}
                      onClick={() => {
                        patchConfig((prev) => ({ ...prev, activeLayerId: ly.id }));
                        setInBlendTree(false);
                        setActiveSubStateId(null);
                        setSelectedTransitionId(null);
                      }}
                      className={`p-1.5 rounded border text-[10.5px] cursor-pointer space-y-1 ${
                        isSel
                          ? 'bg-[#3D3D3D] border-[#2563EB] text-white'
                          : 'bg-[#282828] border-[#202020] text-[#CCCCCC] hover:bg-[#353535]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold truncate">{ly.name}</span>
                        <span className="font-code text-[10px] text-[#38BDF8]">
                          w:{ly.weight.toFixed(2)}
                        </span>
                      </div>
                      {isSel && (
                        <div className="space-y-1 pt-0.5" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="range"
                            min={0}
                            max={1}
                            step={0.05}
                            value={ly.weight}
                            onChange={(e) =>
                              updateActiveLayer((cur) => ({ ...cur, weight: Number(e.target.value) }))
                            }
                            className="w-full h-1 accent-[#38BDF8] cursor-pointer"
                          />
                          <div className="flex items-center justify-between gap-1 text-[9.5px]">
                            <select
                              value={ly.blendingMode}
                              onChange={(e) =>
                                updateActiveLayer((cur) => ({
                                  ...cur,
                                  blendingMode: e.target.value as LayerBlendMode,
                                }))
                              }
                              className="bg-[#1F1F1F] border border-[#444] rounded px-1 py-0.5 text-white"
                            >
                              <option value="Override">Override</option>
                              <option value="Additive">Additive</option>
                            </select>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={ly.ikPass}
                                onChange={(e) =>
                                  updateActiveLayer((cur) => ({ ...cur, ikPass: e.target.checked }))
                                }
                                className="accent-[#38BDF8]"
                              />
                              IK Pass
                            </label>
                            <button
                              type="button"
                              onClick={() => setSubTab('mask_ik')}
                              className={`px-1.5 py-0.5 rounded cursor-pointer ${
                                ly.useMask ? 'bg-emerald-700 text-white' : 'bg-[#464646] text-[#D1D5DB]'
                              }`}
                            >
                              Mask
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Parameters Section */}
            <div className="p-2.5 flex-1 flex flex-col min-h-0 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white">Parameters</span>
                <button
                  type="button"
                  onClick={() => setShowAddParam((v) => !v)}
                  className="p-0.5 rounded bg-[#464646] hover:bg-[#5A5A5A] text-white cursor-pointer"
                  title="Add Parameter"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {showAddParam && (
                <div className="p-1.5 rounded bg-[#232323] border border-[#3E3E3E] space-y-1 text-[10px]">
                  <input
                    value={newParamName}
                    onChange={(e) => setNewParamName(e.target.value)}
                    placeholder="Parameter name"
                    className="w-full bg-[#191919] border border-[#444] rounded px-1.5 py-0.5 text-white outline-none"
                  />
                  <div className="flex gap-1">
                    <select
                      value={newParamKind}
                      onChange={(e) => setNewParamKind(e.target.value as MecanimParamKind)}
                      className="flex-1 bg-[#191919] border border-[#444] rounded px-1 py-0.5 text-white"
                    >
                      <option value="float">Float</option>
                      <option value="int">Int</option>
                      <option value="bool">Bool</option>
                      <option value="trigger">Trigger</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const clean = newParamName.trim() || `${newParamKind}_${config.params.length + 1}`;
                        if (config.params.some((p) => p.name === clean)) return;
                        patchConfig((prev) => ({
                          ...prev,
                          params: [
                            ...prev.params,
                            {
                              name: clean,
                              kind: newParamKind,
                              floatVal: newParamKind === 'float' ? 0 : undefined,
                              intVal: newParamKind === 'int' ? 0 : undefined,
                              boolVal: newParamKind === 'bool' ? false : undefined,
                            },
                          ],
                        }));
                        setNewParamName('');
                        setShowAddParam(false);
                      }}
                      className="px-2 py-0.5 rounded bg-[#2563EB] text-white cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-1.5 overflow-y-auto flex-1 pr-0.5">
                {config.params.map((pm) => (
                  <div key={pm.name} className="space-y-0.5 text-[10.5px]">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[#D4D4D4] truncate" title={pm.kind}>
                        {pm.name}
                      </span>
                      {pm.kind === 'float' ? (
                        <input
                          type="number"
                          step={0.1}
                          min={pm.name === 'Direction' ? -1 : -0.5}
                          max={pm.name === 'ColliderHeight' ? 2.5 : 1.5}
                          value={pm.floatVal ?? 0}
                          onChange={(e) =>
                            setParamValue(pm.name, { floatVal: Number(e.target.value) || 0 })
                          }
                          className="w-14 bg-[#1D1D1D] border border-[#454545] rounded px-1 py-0.5 text-right font-code text-white"
                        />
                      ) : pm.kind === 'int' ? (
                        <input
                          type="number"
                          step={1}
                          value={pm.intVal ?? 0}
                          onChange={(e) =>
                            setParamValue(pm.name, { intVal: Math.round(Number(e.target.value) || 0) })
                          }
                          className="w-14 bg-[#1D1D1D] border border-[#454545] rounded px-1 py-0.5 text-right font-code text-white"
                        />
                      ) : pm.kind === 'bool' ? (
                        <input
                          type="checkbox"
                          checked={Boolean(pm.boolVal)}
                          onChange={(e) => setParamValue(pm.name, { boolVal: e.target.checked })}
                          className="accent-[#38BDF8] cursor-pointer"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setParamValue(pm.name, { boolVal: true })}
                          className="w-3.5 h-3.5 rounded-full border border-[#9CA3AF] hover:bg-[#38BDF8] cursor-pointer"
                          title={`Fire ${pm.name}`}
                        />
                      )}
                    </div>
                    {(pm.name === 'Speed' || pm.name === 'Direction') && (
                      <input
                        type="range"
                        min={pm.name === 'Direction' ? -1 : -0.2}
                        max={pm.name === 'Direction' ? 1 : 1.2}
                        step={0.05}
                        value={pm.floatVal ?? 0}
                        onChange={(e) => setParamValue(pm.name, { floatVal: Number(e.target.value) })}
                        className="w-full h-1 accent-[#38BDF8] cursor-pointer"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Animator State Machine OR Blend Tree View */}
          <div className="flex flex-col bg-[#252525] overflow-hidden">
            {/* Breadcrumb & Graph Controls */}
            <div className="px-3 py-1.5 bg-[#2F2F2F] border-b border-[#1D1D1D] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1 flex-wrap">
                <button
                  type="button"
                  onClick={() => {
                    setInBlendTree(false);
                    setActiveSubStateId(null);
                    setSelectedTransitionId(null);
                  }}
                  className={`hover:text-white cursor-pointer ${
                    !inBlendTree && !activeSubStateNode ? 'text-white font-semibold' : 'text-[#9CA3AF]'
                  }`}
                >
                  {activeLayer.name}
                </button>
                {activeSubStateNode && !inBlendTree && (
                  <>
                    <ChevronRight className="w-3 h-3 text-[#6B7280]" />
                    <span className="text-sky-300 font-semibold">{activeSubStateNode.label}</span>
                  </>
                )}
                {inBlendTree && (
                  <>
                    <ChevronRight className="w-3 h-3 text-[#6B7280]" />
                    <span className="text-amber-300 font-semibold">
                      {config.blendTree.name} (Blend Tree)
                    </span>
                  </>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {!inBlendTree ? (
                  <>
                    {activeSubStateNode && (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveSubStateId(null);
                          setSelectedTransitionId(null);
                        }}
                        className="px-2 py-0.5 rounded bg-[#424242] hover:bg-[#525252] text-white cursor-pointer"
                      >
                        (Up) {activeLayer.name}
                      </button>
                    )}
                    {!activeSubStateNode && (
                      <button
                        type="button"
                        onClick={() => setInBlendTree(true)}
                        className="px-2 py-0.5 rounded bg-[#424242] hover:bg-[#2563EB] text-white cursor-pointer"
                      >
                        Blend Tree
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const idx = currentNodes.length + 1;
                        const id = `State_${idx}`;
                        updateCurrentGraph((nodes, transitions) => ({
                          nodes: [
                            ...nodes,
                            {
                              id,
                              label: id,
                              x: 160 + (idx * 38) % 360,
                              y: 90 + (idx * 34) % 190,
                              kind: 'state',
                              clipName: 'Idle_Neutral',
                              speed: 1,
                              writeDefaults: true,
                            },
                          ],
                          transitions,
                        }));
                        setSelectedNodeId(id);
                      }}
                      className="px-2 py-0.5 rounded bg-[#424242] hover:bg-[#525252] text-white inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> State
                    </button>
                    {!activeSubStateNode && (
                      <button
                        type="button"
                        onClick={() => {
                          const idx = currentNodes.length + 1;
                          const id = `SubState_${idx}`;
                          updateCurrentGraph((nodes, transitions) => ({
                            nodes: [
                              ...nodes,
                              {
                                id,
                                label: id,
                                x: 180 + (idx * 35) % 320,
                                y: 245,
                                kind: 'substatemachine',
                                speed: 1,
                                subNodes: [
                                  { id: 'Entry', label: 'Entry', x: 100, y: 140, kind: 'entry', speed: 1 },
                                  { id: 'SubAction', label: 'SubAction', x: 290, y: 140, kind: 'state', isDefault: true, clipName: 'Wave', speed: 1 },
                                  { id: 'Exit', label: 'Exit', x: 480, y: 140, kind: 'exit', speed: 1 },
                                ],
                                subTransitions: [
                                  { id: `sub-tr-${Date.now()}`, from: 'Entry', to: 'SubAction', hasExitTime: false, exitTime: 0, duration: 0.05, offset: 0, conditions: [] },
                                  { id: `sub-tr-exit-${Date.now() + 1}`, from: 'SubAction', to: 'Exit', hasExitTime: true, exitTime: 0.9, duration: 0.15, offset: 0, conditions: [] },
                                ],
                              },
                            ],
                            transitions,
                          }));
                          setSelectedNodeId(id);
                        }}
                        className="px-2 py-0.5 rounded bg-[#424242] hover:bg-[#525252] text-white inline-flex items-center gap-1 cursor-pointer"
                        title="Create Sub-State Machine"
                      >
                        <Plus className="w-3 h-3" /> Sub-State
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setMakeTransitionFrom((cur) => (cur ? null : selectedNodeId))
                      }
                      className={`px-2 py-0.5 rounded inline-flex items-center gap-1 cursor-pointer ${
                        makeTransitionFrom
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[#424242] hover:bg-[#525252] text-white'
                      }`}
                    >
                      <ArrowRight className="w-3 h-3" />
                      {makeTransitionFrom ? `From ${makeTransitionFrom}...` : 'Make Transition'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setInBlendTree(false)}
                    className="px-2 py-0.5 rounded bg-[#424242] hover:bg-[#525252] text-white cursor-pointer"
                  >
                    ← Back to State Machine
                  </button>
                )}
              </div>
            </div>

            {!inBlendTree ? (
              <>
                <svg
                  ref={graphSvgRef}
                  viewBox="0 0 640 330"
                  className={`w-full h-[270px] block ${makeTransitionFrom ? 'cursor-crosshair' : ''}`}
                  onPointerDown={() => setSelectedTransitionId(null)}
                  onPointerMove={(e) => {
                    if (!dragNodeRef.current) return;
                    const d = dragNodeRef.current;
                    const dx = ((e.clientX - d.startX) * 640) / d.w;
                    const dy = ((e.clientY - d.startY) * 330) / d.h;
                    updateCurrentGraph((nodes, transitions) => ({
                      nodes: nodes.map((n) =>
                        n.id === d.id
                          ? {
                              ...n,
                              x: Math.max(75, Math.min(565, d.origX + dx)),
                              y: Math.max(26, Math.min(300, d.origY + dy)),
                            }
                          : n
                      ),
                      transitions,
                    }));
                  }}
                  onPointerUp={() => {
                    dragNodeRef.current = null;
                  }}
                  onPointerLeave={() => {
                    dragNodeRef.current = null;
                  }}
                >
                  <defs>
                    <pattern id="mec-sm" width="16" height="16" patternUnits="userSpaceOnUse">
                      <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#2D2D2D" strokeWidth="1" />
                    </pattern>
                    <pattern id="mec-lg" width="80" height="80" patternUnits="userSpaceOnUse">
                      <rect width="80" height="80" fill="url(#mec-sm)" />
                      <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#1E1E1E" strokeWidth="1.2" />
                    </pattern>
                  </defs>
                  <rect width="640" height="330" fill="url(#mec-lg)" />

                  {/* Transition Arrows (supports Solo green / Mute red) */}
                  {currentTransitions.map((tr) => {
                    const a = currentNodes.find((n) => n.id === tr.from);
                    const b = currentNodes.find((n) => n.id === tr.to);
                    if (!a || !b) return null;
                    const dx = b.x - a.x;
                    const dy = b.y - a.y;
                    const len = Math.max(1, Math.hypot(dx, dy));
                    const ux = dx / len;
                    const uy = dy / len;
                    const px = -uy;
                    const py = ux;
                    const off = tr.from < tr.to ? 5 : -5;
                    const x1 = a.x + px * off;
                    const y1 = a.y + py * off;
                    const x2 = b.x + px * off;
                    const y2 = b.y + py * off;
                    const mx = (x1 + x2) / 2;
                    const my = (y1 + y2) / 2;
                    const head = `${mx + ux * 6},${my + uy * 6} ${mx - ux * 5 + px * 4.5},${my - uy * 5 + py * 4.5} ${mx - ux * 5 - px * 4.5},${my - uy * 5 - py * 4.5}`;
                    const isSel = selectedTransitionId === tr.id;
                    // Mute overrides Solo in Unity
                    const strokeColor = tr.mute
                      ? '#EF4444'
                      : tr.solo
                        ? '#22C55E'
                        : isSel
                          ? '#FACC15'
                          : '#D1D5DB';
                    return (
                      <g
                        key={tr.id}
                        className="cursor-pointer"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedTransitionId(tr.id);
                        }}
                      >
                        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="transparent" strokeWidth="10" />
                        <line
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke={strokeColor}
                          strokeWidth={isSel ? 2.8 : tr.solo || tr.mute ? 2.1 : 1.5}
                          strokeDasharray={tr.mute ? '4 3' : undefined}
                        />
                        <polygon points={head} fill={strokeColor} />
                      </g>
                    );
                  })}

                  {/* Nodes (Entry green, Exit red, Any State teal, Default orange, Sub-State hexagon) */}
                  {currentNodes.map((node) => {
                    const w = node.kind === 'entry' || node.kind === 'exit' ? 104 : 136;
                    const h = 32;
                    const fill =
                      node.kind === 'entry'
                        ? '#15803D'
                        : node.kind === 'exit'
                          ? '#991B1B'
                          : node.kind === 'any'
                            ? '#4D8E8C'
                            : node.isDefault
                              ? '#B96B22'
                              : '#3C3E42';
                    const isActive =
                      !activeSubStateNode &&
                      ((activeLayer.id === 'layer-base' && node.id === activeBaseStateId) ||
                        (activeLayer.id === 'layer-wave' &&
                          ((waveActive && node.id === 'Wave') || (!waveActive && node.id === 'Null'))));
                    const isSel = selectedNodeId === node.id;
                    const stroke = isActive ? '#38BDF8' : isSel ? '#FACC15' : '#181818';
                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x} ${node.y})`}
                        className="cursor-pointer"
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (node.kind === 'blendtree') setInBlendTree(true);
                          else if (node.kind === 'substatemachine') {
                            setActiveSubStateId(node.id);
                            setSelectedTransitionId(null);
                            setSelectedNodeId(node.subNodes?.[1]?.id ?? 'Entry');
                          }
                        }}
                        onPointerDown={(e) => handleGraphNodePointerDown(node, e)}
                      >
                        {node.kind === 'substatemachine' ? (
                          <polygon
                            points={`${-w / 2 + 12},${-h / 2} ${w / 2 - 12},${-h / 2} ${w / 2},0 ${w / 2 - 12},${h / 2} ${-w / 2 + 12},${h / 2} ${-w / 2},0`}
                            fill={fill}
                            stroke={stroke}
                            strokeWidth={isActive || isSel ? 2 : 1.3}
                          />
                        ) : (
                          <rect
                            x={-w / 2}
                            y={-h / 2}
                            width={w}
                            height={h}
                            rx={node.kind === 'entry' || node.kind === 'exit' ? 14 : 3}
                            fill={fill}
                            stroke={stroke}
                            strokeWidth={isActive || isSel ? 2 : 1.2}
                          />
                        )}
                        {node.kind === 'blendtree' && (
                          <g transform={`translate(${-w / 2 + 8} -5)`}>
                            <rect x="0" y="0" width="9" height="2.2" fill="#E5E7EB" />
                            <rect x="0" y="4" width="6" height="2.2" fill="#E5E7EB" />
                            <rect x="0" y="8" width="11" height="2.2" fill="#E5E7EB" />
                          </g>
                        )}
                        <text
                          textAnchor="middle"
                          y="4"
                          fontSize="11"
                          fontWeight="600"
                          fill="#F9FAFB"
                        >
                          {node.label}
                        </text>
                        {isActive && (
                          <rect
                            x={-w / 2 + 4}
                            y={h / 2 - 5}
                            width={w - 8}
                            height="3"
                            rx="1"
                            fill="#38BDF8"
                          />
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* Transition Inspector OR State Inspector */}
                {selectedTransition ? (
                  <div className="px-3 py-2 bg-[#2F2F2F] border-t border-[#1D1D1D] space-y-2 text-[10.5px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-amber-300">
                          {selectedTransition.from} → {selectedTransition.to}
                        </span>
                        <label className="flex items-center gap-1 cursor-pointer text-emerald-300">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedTransition.solo)}
                            onChange={(e) => {
                              const v = e.target.checked;
                              updateCurrentGraph((nodes, transitions) => ({
                                nodes,
                                transitions: transitions.map((t) =>
                                  t.id === selectedTransition.id ? { ...t, solo: v } : t
                                ),
                              }));
                            }}
                            className="accent-emerald-500"
                          />
                          Solo
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer text-rose-300">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedTransition.mute)}
                            onChange={(e) => {
                              const v = e.target.checked;
                              updateCurrentGraph((nodes, transitions) => ({
                                nodes,
                                transitions: transitions.map((t) =>
                                  t.id === selectedTransition.id ? { ...t, mute: v } : t
                                ),
                              }));
                            }}
                            className="accent-rose-500"
                          />
                          Mute
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedTransition.hasExitTime}
                            onChange={(e) => {
                              const v = e.target.checked;
                              updateCurrentGraph((nodes, transitions) => ({
                                nodes,
                                transitions: transitions.map((t) =>
                                  t.id === selectedTransition.id ? { ...t, hasExitTime: v } : t
                                ),
                              }));
                            }}
                            className="accent-[#38BDF8]"
                          />
                          Has Exit Time
                        </label>
                        {selectedTransition.hasExitTime && (
                          <label className="flex items-center gap-1">
                            Exit Time
                            <input
                              type="number"
                              step={0.05}
                              min={0}
                              max={1}
                              value={selectedTransition.exitTime}
                              onChange={(e) => {
                                const v = Math.max(0, Math.min(1, Number(e.target.value) || 0));
                                updateCurrentGraph((nodes, transitions) => ({
                                  nodes,
                                  transitions: transitions.map((t) =>
                                    t.id === selectedTransition.id ? { ...t, exitTime: v } : t
                                  ),
                                }));
                              }}
                              className="w-11 bg-[#1D1D1D] border border-[#444] rounded px-1 py-0.5 font-code text-white text-right"
                            />
                          </label>
                        )}
                        <label className="flex items-center gap-1">
                          Dur{selectedTransition.fixedDuration !== false ? '(s)' : '(%)'}
                          <input
                            type="number"
                            step={0.05}
                            min={0}
                            max={2}
                            value={selectedTransition.duration}
                            onChange={(e) => {
                              const v = Math.max(0, Number(e.target.value) || 0);
                              updateCurrentGraph((nodes, transitions) => ({
                                nodes,
                                transitions: transitions.map((t) =>
                                  t.id === selectedTransition.id ? { ...t, duration: v } : t
                                ),
                              }));
                            }}
                            className="w-11 bg-[#1D1D1D] border border-[#444] rounded px-1 py-0.5 font-code text-white text-right"
                          />
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={selectedTransition.fixedDuration !== false}
                            onChange={(e) => {
                              const v = e.target.checked;
                              updateCurrentGraph((nodes, transitions) => ({
                                nodes,
                                transitions: transitions.map((t) =>
                                  t.id === selectedTransition.id ? { ...t, fixedDuration: v } : t
                                ),
                              }));
                            }}
                            className="accent-[#38BDF8]"
                          />
                          Fixed Dur
                        </label>
                        <select
                          value={selectedTransition.interruptionSource ?? 'None'}
                          onChange={(e) => {
                            const src = e.target.value as InterruptionSource;
                            updateCurrentGraph((nodes, transitions) => ({
                              nodes,
                              transitions: transitions.map((t) =>
                                t.id === selectedTransition.id ? { ...t, interruptionSource: src } : t
                              ),
                            }));
                          }}
                          className="bg-[#1D1D1D] border border-[#444] rounded px-1 py-0.5 text-[10px] text-white"
                          title="Interruption Source"
                        >
                          <option value="None">Interrupt: None</option>
                          <option value="CurrentState">Interrupt: Current State</option>
                          <option value="NextState">Interrupt: Next State</option>
                          <option value="CurrentStateThenNextState">Current → Next</option>
                          <option value="NextStateThenCurrentState">Next → Current</option>
                        </select>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          updateCurrentGraph((nodes, transitions) => ({
                            nodes,
                            transitions: transitions.filter((t) => t.id !== selectedTransition.id),
                          }));
                          setSelectedTransitionId(null);
                        }}
                        className="p-1 rounded hover:bg-[#7F1D1D] text-red-300 cursor-pointer"
                        title="Delete Transition"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Visual Unity Transition Blend Preview Timeline */}
                    <div className="relative h-5 rounded bg-[#1A1A1A] border border-[#3E3E3E] overflow-hidden flex items-center px-2 text-[9px] text-[#9CA3AF]">
                      <div
                        className="h-full bg-[#3B82F6]/30 border-x border-[#60A5FA] flex items-center justify-center text-sky-200 font-code"
                        style={{
                          marginLeft: `${Math.min(72, (selectedTransition.hasExitTime ? selectedTransition.exitTime : 0.35) * 68)}%`,
                          width: `${Math.max(10, Math.min(35, selectedTransition.duration * 30))}%`,
                        }}
                      >
                        Blend {(selectedTransition.duration * 100).toFixed(0)}%
                      </div>
                      <span className="ml-auto text-[9px] text-[#9CA3AF]">
                        Offset: {selectedTransition.offset.toFixed(2)}
                      </span>
                    </div>

                    {/* Conditions Row */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[#9CA3AF]">Conditions:</span>
                      {selectedTransition.conditions.map((cond, idx) => (
                        <span key={idx} className="inline-flex items-center gap-1 bg-[#1F1F1F] border border-[#444] rounded px-1.5 py-0.5">
                          <select
                            value={cond.param}
                            onChange={(e) => {
                              const p = e.target.value;
                              updateCurrentGraph((nodes, transitions) => ({
                                nodes,
                                transitions: transitions.map((t) =>
                                  t.id === selectedTransition.id
                                    ? {
                                        ...t,
                                        conditions: t.conditions.map((c, i) =>
                                          i === idx ? { ...c, param: p } : c
                                        ),
                                      }
                                    : t
                                ),
                              }));
                            }}
                            className="bg-transparent text-white outline-none"
                          >
                            {config.params.map((p) => (
                              <option key={p.name} value={p.name} className="bg-[#222]">
                                {p.name}
                              </option>
                            ))}
                          </select>
                          <select
                            value={cond.op}
                            onChange={(e) => {
                              const op = e.target.value as TransitionCondOp;
                              updateCurrentGraph((nodes, transitions) => ({
                                nodes,
                                transitions: transitions.map((t) =>
                                  t.id === selectedTransition.id
                                    ? {
                                        ...t,
                                        conditions: t.conditions.map((c, i) =>
                                          i === idx ? { ...c, op } : c
                                        ),
                                      }
                                    : t
                                ),
                              }));
                            }}
                            className="bg-transparent text-sky-300 outline-none"
                          >
                            <option value="Greater" className="bg-[#222]">Greater</option>
                            <option value="Less" className="bg-[#222]">Less</option>
                            <option value="Equals" className="bg-[#222]">Equals</option>
                            <option value="NotEqual" className="bg-[#222]">NotEqual</option>
                            <option value="If" className="bg-[#222]">true</option>
                            <option value="IfNot" className="bg-[#222]">false</option>
                          </select>
                          {(cond.op === 'Greater' || cond.op === 'Less' || cond.op === 'Equals' || cond.op === 'NotEqual') && (
                            <input
                              type="number"
                              step={0.1}
                              value={cond.threshold ?? 0.1}
                              onChange={(e) => {
                                const th = Number(e.target.value) || 0;
                                updateCurrentGraph((nodes, transitions) => ({
                                  nodes,
                                  transitions: transitions.map((t) =>
                                    t.id === selectedTransition.id
                                      ? {
                                          ...t,
                                          conditions: t.conditions.map((c, i) =>
                                            i === idx ? { ...c, threshold: th } : c
                                          ),
                                        }
                                      : t
                                  ),
                                }));
                              }}
                              className="w-10 bg-[#111] px-1 rounded text-white font-code"
                            />
                          )}
                        </span>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          updateCurrentGraph((nodes, transitions) => ({
                            nodes,
                            transitions: transitions.map((t) =>
                              t.id === selectedTransition.id
                                ? {
                                    ...t,
                                    conditions: [
                                      ...t.conditions,
                                      { param: 'Speed', op: 'Greater', threshold: 0.1 },
                                    ],
                                  }
                                : t
                            ),
                          }))
                        }
                        className="px-1.5 py-0.5 rounded bg-[#424242] hover:bg-[#525252] text-white cursor-pointer"
                      >
                        + Condition
                      </button>
                    </div>
                  </div>
                ) : selectedNode && selectedNode.kind !== 'any' && selectedNode.kind !== 'entry' && selectedNode.kind !== 'exit' ? (
                  /* SELECTED STATE INSPECTOR: Motion, Speed, Default State, Solo/Mute Transitions, StateMachineBehaviours */
                  <div className="px-3 py-2 bg-[#2F2F2F] border-t border-[#1D1D1D] space-y-2 text-[10.5px]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white">State: {selectedNode.label}</span>
                        {selectedNode.kind === 'substatemachine' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setActiveSubStateId(selectedNode.id);
                              setSelectedNodeId(selectedNode.subNodes?.[1]?.id ?? 'Entry');
                            }}
                            className="px-2 py-0.5 rounded bg-[#2563EB] text-white cursor-pointer"
                          >
                            Enter Sub-State Machine
                          </button>
                        ) : (
                          <>
                            <select
                              value={selectedNode.clipName ?? 'Idle_Neutral'}
                              onChange={(e) => {
                                const clipName = e.target.value;
                                updateCurrentGraph((nodes, transitions) => ({
                                  nodes: nodes.map((n) =>
                                    n.id === selectedNode.id ? { ...n, clipName } : n
                                  ),
                                  transitions,
                                }));
                              }}
                              className="bg-[#1D1D1D] border border-[#444] rounded px-1.5 py-0.5 text-white"
                              title="Motion Clip"
                            >
                              <option value="Locomotion Blend Tree">Locomotion Blend Tree</option>
                              {config.clips.map((c) => (
                                <option key={c.id} value={c.name}>{c.name}</option>
                              ))}
                              <option value="None">None</option>
                            </select>
                            <label className="flex items-center gap-1">
                              Speed
                              <input
                                type="number"
                                step={0.1}
                                value={selectedNode.speed}
                                onChange={(e) => {
                                  const spd = Number(e.target.value) || 1;
                                  updateCurrentGraph((nodes, transitions) => ({
                                    nodes: nodes.map((n) =>
                                      n.id === selectedNode.id ? { ...n, speed: spd } : n
                                    ),
                                    transitions,
                                  }));
                                }}
                                className="w-11 bg-[#1D1D1D] border border-[#444] rounded px-1 py-0.5 font-code text-white text-right"
                              />
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={Boolean(selectedNode.ikOnFeet)}
                                onChange={(e) => {
                                  const v = e.target.checked;
                                  updateCurrentGraph((nodes, transitions) => ({
                                    nodes: nodes.map((n) =>
                                      n.id === selectedNode.id ? { ...n, ikOnFeet: v } : n
                                    ),
                                    transitions,
                                  }));
                                }}
                                className="accent-[#38BDF8]"
                              />
                              Foot IK
                            </label>
                            <label className="flex items-center gap-1 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={selectedNode.writeDefaults !== false}
                                onChange={(e) => {
                                  const v = e.target.checked;
                                  updateCurrentGraph((nodes, transitions) => ({
                                    nodes: nodes.map((n) =>
                                      n.id === selectedNode.id ? { ...n, writeDefaults: v } : n
                                    ),
                                    transitions,
                                  }));
                                }}
                                className="accent-[#38BDF8]"
                              />
                              Write Defaults
                            </label>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          updateCurrentGraph((nodes, transitions) => ({
                            nodes: nodes.map((n) => ({
                              ...n,
                              isDefault: n.id === selectedNode.id,
                            })),
                            transitions: transitions.map((t) =>
                              t.from === 'Entry' ? { ...t, to: selectedNode.id } : t
                            ),
                          }));
                        }}
                        className="px-2 py-0.5 rounded bg-[#B96B22] hover:bg-[#D97706] text-white text-[10px] cursor-pointer"
                      >
                        Set Default State
                      </button>
                    </div>

                    {/* Outgoing Transitions with Quick Solo / Mute + StateMachineBehaviours */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1 border-t border-[#222]">
                      <div className="space-y-1">
                        <span className="text-[10px] text-[#9CA3AF] font-semibold">
                          Transitions (Solo / Mute)
                        </span>
                        <div className="space-y-0.5 max-h-[46px] overflow-y-auto">
                          {currentTransitions
                            .filter((t) => t.from === selectedNode.id)
                            .map((t) => (
                              <div key={t.id} className="flex items-center justify-between gap-1 bg-[#222] px-1.5 py-0.5 rounded">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTransitionId(t.id)}
                                  className="text-left text-[#E5E7EB] hover:text-amber-300 truncate cursor-pointer"
                                >
                                  {t.from} → {t.to}
                                </button>
                                <div className="flex items-center gap-2 shrink-0">
                                  <label className="flex items-center gap-0.5 text-emerald-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(t.solo)}
                                      onChange={(e) => {
                                        const v = e.target.checked;
                                        updateCurrentGraph((nodes, transitions) => ({
                                          nodes,
                                          transitions: transitions.map((tr) =>
                                            tr.id === t.id ? { ...tr, solo: v } : tr
                                          ),
                                        }));
                                      }}
                                      className="accent-emerald-500"
                                    />
                                    Solo
                                  </label>
                                  <label className="flex items-center gap-0.5 text-rose-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={Boolean(t.mute)}
                                      onChange={(e) => {
                                        const v = e.target.checked;
                                        updateCurrentGraph((nodes, transitions) => ({
                                          nodes,
                                          transitions: transitions.map((tr) =>
                                            tr.id === t.id ? { ...tr, mute: v } : tr
                                          ),
                                        }));
                                      }}
                                      className="accent-rose-500"
                                    />
                                    Mute
                                  </label>
                                </div>
                              </div>
                            ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] text-[#9CA3AF] font-semibold">
                            StateMachineBehaviour Scripts
                          </span>
                          <div className="flex items-center gap-1">
                            <input
                              value={newBehaviourName}
                              onChange={(e) => setNewBehaviourName(e.target.value)}
                              placeholder="BehaviourSMB"
                              className="w-24 bg-[#1B1B1B] border border-[#444] rounded px-1 py-0.5 text-[9.5px] text-white outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const name = newBehaviourName.trim() || `CustomStateSMB_${(selectedNode.behaviours?.length ?? 0) + 1}`;
                                updateCurrentGraph((nodes, transitions) => ({
                                  nodes: nodes.map((n) =>
                                    n.id === selectedNode.id
                                      ? {
                                          ...n,
                                          behaviours: [
                                            ...(n.behaviours ?? []),
                                            {
                                              id: `smb-${Date.now()}`,
                                              scriptName: name,
                                              enabled: true,
                                              onEnterAction: 'OnStateEnter()',
                                              onExitAction: 'OnStateExit()',
                                            },
                                          ],
                                        }
                                      : n
                                  ),
                                  transitions,
                                }));
                                setNewBehaviourName('');
                              }}
                              className="px-1.5 py-0.5 rounded bg-[#424242] hover:bg-[#2563EB] text-white text-[9.5px] cursor-pointer"
                            >
                              + Add Behaviour
                            </button>
                          </div>
                        </div>
                        <div className="space-y-0.5 max-h-[46px] overflow-y-auto">
                          {(selectedNode.behaviours ?? []).length === 0 ? (
                            <span className="text-[9.5px] text-[#6B7280]">No StateMachineBehaviours attached</span>
                          ) : (
                            selectedNode.behaviours?.map((b) => (
                              <div key={b.id} className="flex items-center justify-between bg-[#222] px-1.5 py-0.5 rounded text-[9.5px]">
                                <span className="text-sky-300 font-code truncate">{b.scriptName}.cs</span>
                                <span className="text-[#9CA3AF] truncate">{b.onEnterAction}</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="px-3 py-1.5 bg-[#2A2A2A] border-t border-[#1D1D1D] text-[10px] text-[#9CA3AF]">
                    Tip: Double-click <strong className="text-white">Locomotion</strong> for Blend Tree or <strong className="text-sky-300">CombatActions</strong> for Sub-State Machine. Click any transition arrow for Solo/Mute, Exit Time &amp; Blend Preview.
                  </div>
                )}
              </>
            ) : (
              /* BLEND TREE INSPECTOR & 2D DIAMOND PAD */
              <div className="p-3 grid grid-cols-1 md:grid-cols-[240px_1fr] gap-3">
                {/* Interactive 2D Blend Diagram */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-white">Blend Field</span>
                    <select
                      value={config.blendTree.blendType}
                      onChange={(e) =>
                        patchConfig((prev) => ({
                          ...prev,
                          blendTree: { ...prev.blendTree, blendType: e.target.value as BlendTreeType },
                        }))
                      }
                      className="bg-[#1D1D1D] border border-[#454545] rounded px-1.5 py-0.5 text-[10px] text-white"
                    >
                      <option value="1D">1D</option>
                      <option value="2DSimpleDirectional">2D Simple Directional</option>
                      <option value="2DFreeformDirectional">2D Freeform Directional</option>
                      <option value="2DFreeformCartesian">2D Freeform Cartesian</option>
                    </select>
                  </div>

                  <svg
                    ref={blendPadRef}
                    viewBox="0 0 220 220"
                    className="w-full h-[220px] rounded border border-[#191919] bg-[#1E1E1E] cursor-crosshair"
                    onPointerDown={(e) => {
                      draggingBlendDotRef.current = true;
                      handleBlendPadPointer(e);
                    }}
                    onPointerMove={(e) => {
                      if (draggingBlendDotRef.current) handleBlendPadPointer(e);
                    }}
                    onPointerUp={() => {
                      draggingBlendDotRef.current = false;
                    }}
                    onPointerLeave={() => {
                      draggingBlendDotRef.current = false;
                    }}
                  >
                    {/* Axis Grid */}
                    <line x1="110" y1="0" x2="110" y2="220" stroke="#333" strokeWidth="1" />
                    <line x1="0" y1="165" x2="220" y2="165" stroke="#333" strokeWidth="1" />
                    <circle cx="110" cy="165" r="45" fill="none" stroke="#2D3748" strokeDasharray="3 3" />
                    <circle cx="110" cy="165" r="90" fill="none" stroke="#2D3748" strokeDasharray="3 3" />

                    {/* Motion Diamonds + Influence Glow */}
                    {config.blendTree.motions.map((m) => {
                      const cx = 110 + (m.posX / 1.2) * 110;
                      const cy = ((1.2 - m.posY) / 1.6) * 220;
                      const w = blendWeights.find((bw) => bw.id === m.id)?.weight ?? 0;
                      return (
                        <g key={m.id}>
                          <circle cx={cx} cy={cy} r={10 + w * 28} fill="#38BDF8" opacity={w * 0.35} />
                          <polygon
                            points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
                            fill={w > 0.25 ? '#60A5FA' : '#9CA3AF'}
                            stroke="#111"
                            strokeWidth="1"
                          />
                          <text x={cx} y={cy - 8} textAnchor="middle" fontSize="8" fill="#D1D5DB">
                            {m.clipName}
                          </text>
                        </g>
                      );
                    })}

                    {/* Current (Direction, Speed) Red Handle */}
                    <circle
                      cx={110 + (dirParam / 1.2) * 110}
                      cy={((1.2 - speedParam) / 1.6) * 220}
                      r="6"
                      fill="#EF4444"
                      stroke="#FFF"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <p className="text-[10px] text-[#9CA3AF]">
                    Drag the red handle on the 2D pad to blend Direction &amp; Speed live.
                  </p>
                </div>

                {/* Motion List + Live Weight Bars */}
                <div className="space-y-2 overflow-x-auto">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-white">Motions ({config.blendTree.motions.length})</span>
                    <button
                      type="button"
                      onClick={() =>
                        patchConfig((prev) => ({
                          ...prev,
                          blendTree: {
                            ...prev.blendTree,
                            motions: [
                              ...prev.blendTree.motions,
                              {
                                id: `m-${Date.now()}`,
                                clipName: 'CustomClip',
                                threshold: 0.75,
                                posX: 0,
                                posY: 0.75,
                                timeScale: 1,
                                mirror: false,
                              },
                            ],
                          },
                        }))
                      }
                      className="px-2 py-0.5 rounded bg-[#424242] hover:bg-[#525252] text-white text-[10px] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" /> Add Motion
                    </button>
                  </div>

                  <div className="space-y-1 max-h-[245px] overflow-y-auto">
                    {config.blendTree.motions.map((m) => {
                      const weight = blendWeights.find((bw) => bw.id === m.id)?.weight ?? 0;
                      return (
                        <div
                          key={m.id}
                          className="grid grid-cols-[1fr_54px_54px_48px_52px] items-center gap-1.5 px-2 py-1 rounded bg-[#2D2D2D] border border-[#202020] text-[10px]"
                        >
                          <div className="min-w-0">
                            <div className="truncate font-medium text-white">{m.clipName}</div>
                            <div className="h-1 bg-[#1A1A1A] rounded overflow-hidden mt-0.5">
                              <div
                                className="h-full bg-[#38BDF8]"
                                style={{ width: `${Math.round(weight * 100)}%` }}
                              />
                            </div>
                          </div>
                          <input
                            type="number"
                            step={0.1}
                            value={m.posX}
                            onChange={(e) => {
                              const v = Number(e.target.value) || 0;
                              patchConfig((prev) => ({
                                ...prev,
                                blendTree: {
                                  ...prev.blendTree,
                                  motions: prev.blendTree.motions.map((x) =>
                                    x.id === m.id ? { ...x, posX: v } : x
                                  ),
                                },
                              }));
                            }}
                            className="bg-[#1C1C1C] border border-[#444] rounded px-1 py-0.5 font-code text-right text-white"
                            title="Pos X (Direction)"
                          />
                          <input
                            type="number"
                            step={0.1}
                            value={m.posY}
                            onChange={(e) => {
                              const v = Number(e.target.value) || 0;
                              patchConfig((prev) => ({
                                ...prev,
                                blendTree: {
                                  ...prev.blendTree,
                                  motions: prev.blendTree.motions.map((x) =>
                                    x.id === m.id ? { ...x, posY: v } : x
                                  ),
                                },
                              }));
                            }}
                            className="bg-[#1C1C1C] border border-[#444] rounded px-1 py-0.5 font-code text-right text-white"
                            title="Pos Y (Speed)"
                          />
                          <input
                            type="number"
                            step={0.1}
                            value={m.timeScale}
                            onChange={(e) => {
                              const v = Number(e.target.value) || 1;
                              patchConfig((prev) => ({
                                ...prev,
                                blendTree: {
                                  ...prev.blendTree,
                                  motions: prev.blendTree.motions.map((x) =>
                                    x.id === m.id ? { ...x, timeScale: v } : x
                                  ),
                                },
                              }));
                            }}
                            className="bg-[#1C1C1C] border border-[#444] rounded px-1 py-0.5 font-code text-right text-white"
                            title="Animation Speed"
                          />
                          <span className="font-code text-right text-sky-300">
                            {Math.round(weight * 100)}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: AVATAR & RIG (HUMANOID MAPPING + MUSCLES + RETARGETING) */}
      {subTab === 'avatar' && (
        <div className="p-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {/* Rig Import & Retargeting */}
          <div className="p-3 rounded-lg bg-[#232323] border border-[#383838] space-y-3">
            <div className="font-semibold text-white flex items-center gap-1.5">
              <UserCheck className="w-4 h-4 text-emerald-400" />
              Rig &amp; Retargeting Settings
            </div>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#9CA3AF]">Animation Type</span>
              <select
                value={config.rigType}
                onChange={(e) =>
                  patchConfig((p) => ({ ...p, rigType: e.target.value as RigAnimationType }))
                }
                className="w-full bg-[#181818] border border-[#444] rounded px-2 py-1.5 text-white"
              >
                <option value="None">None</option>
                <option value="Legacy">Legacy</option>
                <option value="Generic">Generic</option>
                <option value="Humanoid">Humanoid (Mecanim)</option>
              </select>
            </label>

            <label className="space-y-1 block">
              <span className="text-[11px] text-[#9CA3AF]">Avatar Definition</span>
              <select
                value={config.avatarDefinition}
                onChange={(e) =>
                  patchConfig((p) => ({
                    ...p,
                    avatarDefinition: e.target.value as MecanimConfig['avatarDefinition'],
                  }))
                }
                className="w-full bg-[#181818] border border-[#444] rounded px-2 py-1.5 text-white"
              >
                <option value="CreateFromModel">Create From This Model</option>
                <option value="CopyFromOther">Copy From Other Avatar (Retarget)</option>
              </select>
            </label>

            <div className="space-y-1">
              <span className="text-[11px] text-[#9CA3AF]">Retarget Animation to Character Model</span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['robot', 'Robot'],
                    ['knight', 'Knight'],
                    ['explorer', 'Explorer'],
                  ] as [CharacterArchetype, string][]
                ).map(([arch, label]) => (
                  <button
                    key={arch}
                    type="button"
                    onClick={() => {
                      onChangeArchetype(arch);
                      patchConfig((p) => ({
                        ...p,
                        avatarName: `${label}Avatar`,
                      }));
                    }}
                    className={`py-1.5 rounded text-[11px] font-medium cursor-pointer ${
                      archetype === arch
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[#363636] text-[#D1D5DB] hover:bg-[#464646]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-[#9CA3AF]">
                Mecanim automatically retargets all clips across any Humanoid Avatar skeleton.
              </p>
            </div>
          </div>

          {/* Humanoid Bone Mapping */}
          <div className="p-3 rounded-lg bg-[#232323] border border-[#383838] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Humanoid Bone Mapping</span>
              <span className="text-[10px] text-emerald-400">
                {config.bones.filter((b) => b.valid).length}/{config.bones.length} Mapped
              </span>
            </div>
            <div className="grid grid-cols-[100px_1fr] gap-2 items-center">
              {/* Silhouette Bone Dots */}
              <svg viewBox="0 0 100 180" className="w-full h-[170px] bg-[#191919] rounded border border-[#333]">
                <line x1="50" y1="30" x2="50" y2="95" stroke="#4B5563" strokeWidth="4" />
                <line x1="20" y1="52" x2="80" y2="52" stroke="#4B5563" strokeWidth="3.5" />
                <line x1="20" y1="52" x2="14" y2="95" stroke="#4B5563" strokeWidth="3" />
                <line x1="80" y1="52" x2="86" y2="95" stroke="#4B5563" strokeWidth="3" />
                <line x1="38" y1="95" x2="35" y2="162" stroke="#4B5563" strokeWidth="3.5" />
                <line x1="62" y1="95" x2="65" y2="162" stroke="#4B5563" strokeWidth="3.5" />
                <circle cx="50" cy="20" r="11" fill="#374151" stroke="#22C55E" strokeWidth="1.5" />
                {[
                  [50, 20],
                  [50, 40],
                  [50, 62],
                  [50, 92],
                  [28, 52],
                  [17, 74],
                  [14, 95],
                  [72, 52],
                  [83, 74],
                  [86, 95],
                  [38, 96],
                  [36, 130],
                  [35, 162],
                  [62, 96],
                  [64, 130],
                  [65, 162],
                ].map(([cx, cy], idx) => (
                  <circle key={idx} cx={cx} cy={cy} r="3.4" fill="#22C55E" />
                ))}
              </svg>

              <div className="max-h-[170px] overflow-y-auto space-y-1 text-[10px] pr-1">
                {config.bones.map((b) => (
                  <div key={b.slot} className="flex items-center justify-between gap-1 bg-[#1B1B1B] px-1.5 py-0.5 rounded">
                    <span className="text-[#D1D5DB] truncate">{b.slot}</span>
                    <span className="text-emerald-400 font-code truncate">{b.mappedBone.replace('mixamorig:', '')}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Muscles & Settings */}
          <div className="p-3 rounded-lg bg-[#232323] border border-[#383838] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-[#38BDF8]" /> Muscles &amp; Pose Test
              </span>
              <button
                type="button"
                onClick={() =>
                  patchConfig((p) => ({
                    ...p,
                    muscles: {
                      spineFrontBack: 0,
                      headNod: 0,
                      leftArmRaise: 0,
                      rightArmRaise: 0,
                      legSpread: 0,
                      fistCurl: 0.25,
                    },
                  }))
                }
                className="text-[10px] text-[#38BDF8] hover:underline cursor-pointer"
              >
                Reset Pose
              </button>
            </div>
            {(
              [
                ['spineFrontBack', 'Spine Front-Back'],
                ['headNod', 'Head Nod Down-Up'],
                ['leftArmRaise', 'Left Arm Down-Up'],
                ['rightArmRaise', 'Right Arm Down-Up'],
                ['legSpread', 'Leg Spread Close-Open'],
              ] as [keyof MecanimConfig['muscles'], string][]
            ).map(([k, lbl]) => (
              <label key={k} className="block space-y-0.5 text-[10.5px]">
                <div className="flex justify-between text-[#D1D5DB]">
                  <span>{lbl}</span>
                  <span className="font-code text-white">{config.muscles[k].toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={-1}
                  max={1}
                  step={0.05}
                  value={config.muscles[k]}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    patchConfig((p) => ({
                      ...p,
                      previewActive: true,
                      muscles: { ...p.muscles, [k]: v },
                    }));
                  }}
                  className="w-full h-1 accent-[#38BDF8] cursor-pointer"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: AVATAR MASK & INVERSE KINEMATICS (OnAnimatorIK) */}
      {subTab === 'mask_ik' && (
        <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {/* Interactive Avatar Mask */}
          <div className="p-3 rounded-lg bg-[#232323] border border-[#383838] space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">
                Avatar Mask ({activeLayer.name})
              </span>
              <div className="flex items-center gap-1.5 text-[10px]">
                <button
                  type="button"
                  onClick={() =>
                    updateActiveLayer((l) => ({
                      ...l,
                      useMask: true,
                      mask: {
                        root: false,
                        body: false,
                        head: true,
                        leftArm: false,
                        rightArm: true,
                        leftLeg: false,
                        rightLeg: false,
                        leftHandIK: false,
                        rightHandIK: true,
                        leftFootIK: false,
                        rightFootIK: false,
                      },
                    }))
                  }
                  className="px-2 py-0.5 rounded bg-[#3A3A3A] hover:bg-[#4B5563] text-white cursor-pointer"
                >
                  Upper Right (Wave)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateActiveLayer((l) => ({
                      ...l,
                      useMask: false,
                      mask: {
                        root: true,
                        body: true,
                        head: true,
                        leftArm: true,
                        rightArm: true,
                        leftLeg: true,
                        rightLeg: true,
                        leftHandIK: true,
                        rightHandIK: true,
                        leftFootIK: true,
                        rightFootIK: true,
                      },
                    }))
                  }
                  className="px-2 py-0.5 rounded bg-[#3A3A3A] hover:bg-[#4B5563] text-white cursor-pointer"
                >
                  Enable All
                </button>
              </div>
            </div>

            <div className="grid grid-cols-[140px_1fr] gap-3 items-center">
              <svg viewBox="0 0 120 180" className="w-full h-[185px] bg-[#191919] rounded border border-[#333]">
                {/* Head */}
                <circle
                  cx="60"
                  cy="24"
                  r="13"
                  fill={activeLayer.mask.head ? '#22C55E' : '#EF4444'}
                  className="cursor-pointer"
                  onClick={() => toggleMaskPart('head')}
                />
                {/* Body / Torso */}
                <rect
                  x="44"
                  y="42"
                  width="32"
                  height="48"
                  rx="5"
                  fill={activeLayer.mask.body ? '#22C55E' : '#EF4444'}
                  className="cursor-pointer"
                  onClick={() => toggleMaskPart('body')}
                />
                {/* Left Arm */}
                <rect
                  x="22"
                  y="44"
                  width="16"
                  height="50"
                  rx="4"
                  fill={activeLayer.mask.leftArm ? '#22C55E' : '#EF4444'}
                  className="cursor-pointer"
                  onClick={() => toggleMaskPart('leftArm')}
                />
                {/* Right Arm */}
                <rect
                  x="82"
                  y="44"
                  width="16"
                  height="50"
                  rx="4"
                  fill={activeLayer.mask.rightArm ? '#22C55E' : '#EF4444'}
                  className="cursor-pointer"
                  onClick={() => toggleMaskPart('rightArm')}
                />
                {/* Left Leg */}
                <rect
                  x="42"
                  y="96"
                  width="15"
                  height="64"
                  rx="4"
                  fill={activeLayer.mask.leftLeg ? '#22C55E' : '#EF4444'}
                  className="cursor-pointer"
                  onClick={() => toggleMaskPart('leftLeg')}
                />
                {/* Right Leg */}
                <rect
                  x="63"
                  y="96"
                  width="15"
                  height="64"
                  rx="4"
                  fill={activeLayer.mask.rightLeg ? '#22C55E' : '#EF4444'}
                  className="cursor-pointer"
                  onClick={() => toggleMaskPart('rightLeg')}
                />
              </svg>

              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                {(
                  [
                    ['head', 'Head'],
                    ['body', 'Body'],
                    ['leftArm', 'Left Arm'],
                    ['rightArm', 'Right Arm'],
                    ['leftLeg', 'Left Leg'],
                    ['rightLeg', 'Right Leg'],
                    ['rightHandIK', 'Right Hand IK'],
                    ['footIK', 'Foot IK'],
                  ] as const
                ).map(([k, lbl]) => {
                  if (k === 'footIK') {
                    return (
                      <button
                        key={k}
                        type="button"
                        onClick={() =>
                          updateActiveLayer((l) => ({
                            ...l,
                            mask: {
                              ...l.mask,
                              leftFootIK: !l.mask.leftFootIK,
                              rightFootIK: !l.mask.rightFootIK,
                            },
                          }))
                        }
                        className={`px-2 py-1 rounded text-left cursor-pointer ${
                          activeLayer.mask.leftFootIK ? 'bg-emerald-700/60 text-emerald-200' : 'bg-rose-900/50 text-rose-200'
                        }`}
                      >
                        {lbl}: {activeLayer.mask.leftFootIK ? 'ON' : 'OFF'}
                      </button>
                    );
                  }
                  const active = activeLayer.mask[k];
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => toggleMaskPart(k)}
                      className={`px-2 py-1 rounded text-left cursor-pointer ${
                        active ? 'bg-emerald-700/60 text-emerald-200' : 'bg-rose-900/50 text-rose-200'
                      }`}
                    >
                      {lbl}: {active ? 'ON' : 'OFF'}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Inverse Kinematics (OnAnimatorIK) */}
          <div className="p-3 rounded-lg bg-[#232323] border border-[#383838] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white">Inverse Kinematics (OnAnimatorIK)</span>
              <label className="flex items-center gap-1.5 text-[11px] cursor-pointer text-white">
                <input
                  type="checkbox"
                  checked={config.ik.enabled}
                  onChange={(e) =>
                    patchConfig((p) => ({
                      ...p,
                      previewActive: true,
                      ik: { ...p.ik, enabled: e.target.checked },
                    }))
                  }
                  className="accent-[#38BDF8]"
                />
                Enable IK
              </label>
            </div>

            <div className="space-y-2 text-[11px]">
              <label className="block space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-[#D1D5DB]">LookAt Head Weight</span>
                  <span className="font-code text-white">{config.ik.lookAtHeadWeight.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={config.ik.lookAtHeadWeight}
                  onChange={(e) =>
                    patchConfig((p) => ({
                      ...p,
                      ik: { ...p.ik, enabled: true, lookAtHeadWeight: Number(e.target.value) },
                    }))
                  }
                  className="w-full h-1 accent-[#38BDF8] cursor-pointer"
                />
              </label>

              <div className="grid grid-cols-3 gap-2">
                {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                  <label key={axis} className="space-y-0.5">
                    <span className="text-[10px] text-[#9CA3AF]">LookAt {axis}</span>
                    <input
                      type="number"
                      step={0.25}
                      value={config.ik.lookAtTarget[idx]}
                      onChange={(e) => {
                        const next: [number, number, number] = [...config.ik.lookAtTarget] as [number, number, number];
                        next[idx] = Number(e.target.value) || 0;
                        patchConfig((p) => ({
                          ...p,
                          ik: { ...p.ik, enabled: true, lookAtTarget: next },
                        }));
                      }}
                      className="w-full bg-[#181818] border border-[#444] rounded px-1.5 py-1 font-code text-white"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-0.5 pt-1">
                <div className="flex justify-between">
                  <span className="text-[#D1D5DB]">Right Hand IK Goal Weight</span>
                  <span className="font-code text-white">{config.ik.rightHandWeight.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={config.ik.rightHandWeight}
                  onChange={(e) =>
                    patchConfig((p) => ({
                      ...p,
                      ik: { ...p.ik, enabled: true, rightHandWeight: Number(e.target.value) },
                    }))
                  }
                  className="w-full h-1 accent-[#38BDF8] cursor-pointer"
                />
              </label>

              <label className="flex items-center gap-2 text-[11px] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={config.ik.footIK}
                  onChange={(e) =>
                    patchConfig((p) => ({
                      ...p,
                      ik: { ...p.ik, footIK: e.target.checked },
                    }))
                  }
                  className="accent-[#38BDF8]"
                />
                Foot IK Grounding
              </label>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CLIPS, ROOT MOTION, LOOP POSE & ANIMATION CURVES */}
      {subTab === 'clips' && (
        <div className="p-3 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-3 text-xs">
          {/* Clip List & Root Motion Import Settings */}
          <div className="p-3 rounded-lg bg-[#232323] border border-[#383838] space-y-2.5">
            <span className="font-semibold text-white block">Animation Clips</span>
            <div className="flex flex-wrap gap-1">
              {config.clips.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => patchConfig((p) => ({ ...p, activeClipId: c.id }))}
                  className={`px-2 py-1 rounded text-[10.5px] cursor-pointer ${
                    c.id === activeClip.id
                      ? 'bg-[#2563EB] text-white'
                      : 'bg-[#353535] text-[#D1D5DB] hover:bg-[#444]'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            <div className="space-y-1.5 pt-1 border-t border-[#333] text-[11px]">
              <label className="flex items-center justify-between cursor-pointer">
                <span>Loop Time</span>
                <input
                  type="checkbox"
                  checked={activeClip.loopTime}
                  onChange={(e) => updateClip(activeClip.id, { loopTime: e.target.checked })}
                  className="accent-[#38BDF8]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>Loop Pose</span>
                <input
                  type="checkbox"
                  checked={activeClip.loopPose}
                  onChange={(e) => updateClip(activeClip.id, { loopPose: e.target.checked })}
                  className="accent-[#38BDF8]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>Bake Root Rotation</span>
                <input
                  type="checkbox"
                  checked={activeClip.bakeRootRotation}
                  onChange={(e) => updateClip(activeClip.id, { bakeRootRotation: e.target.checked })}
                  className="accent-[#38BDF8]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>Bake Root Position (Y)</span>
                <input
                  type="checkbox"
                  checked={activeClip.bakeRootY}
                  onChange={(e) => updateClip(activeClip.id, { bakeRootY: e.target.checked })}
                  className="accent-[#38BDF8]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span>Bake Root Position (XZ)</span>
                <input
                  type="checkbox"
                  checked={activeClip.bakeRootXZ}
                  onChange={(e) => updateClip(activeClip.id, { bakeRootXZ: e.target.checked })}
                  className="accent-[#38BDF8]"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer pt-1 border-t border-[#333] text-emerald-300">
                <span>Animator.ApplyRootMotion</span>
                <input
                  type="checkbox"
                  checked={config.applyRootMotion}
                  onChange={(e) =>
                    patchConfig((p) => ({ ...p, applyRootMotion: e.target.checked }))
                  }
                  className="accent-emerald-500"
                />
              </label>
            </div>
          </div>

          {/* Animation Curves & Events */}
          <div className="p-3 rounded-lg bg-[#232323] border border-[#383838] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-emerald-400" />
                Curve: {activeClip.curveName} ({curveSample.toFixed(2)})
              </span>
              <span className="text-[10.5px] font-code text-[#9CA3AF]">
                Clip Length: {activeClip.lengthSec.toFixed(2)}s
              </span>
            </div>

            {/* SVG Curve Visualizer */}
            <svg viewBox="0 0 420 120" className="w-full h-[120px] bg-[#181818] rounded border border-[#333]">
              <line x1="0" y1="60" x2="420" y2="60" stroke="#2D2D2D" strokeDasharray="3 3" />
              <polyline
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.2"
                points={activeClip.curveKeys
                  .map((k) => {
                    const x = k.t * 400 + 10;
                    const y = 110 - Math.min(1, Math.max(0, k.v / 2)) * 95;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {activeClip.curveKeys.map((k, idx) => (
                <circle
                  key={idx}
                  cx={k.t * 400 + 10}
                  cy={110 - Math.min(1, Math.max(0, k.v / 2)) * 95}
                  r="4"
                  fill="#FACC15"
                />
              ))}
              {/* Scrubber Line */}
              <line
                x1={clipPreviewTime * 400 + 10}
                y1="0"
                x2={clipPreviewTime * 400 + 10}
                y2="120"
                stroke="#EF4444"
                strokeWidth="1.5"
              />
            </svg>

            <label className="block space-y-1">
              <div className="flex justify-between text-[10.5px] text-[#9CA3AF]">
                <span>Scrub Normalized Time</span>
                <span className="font-code text-white">{(clipPreviewTime * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={clipPreviewTime}
                onChange={(e) => setClipPreviewTime(Number(e.target.value))}
                className="w-full h-1 accent-rose-500 cursor-pointer"
              />
            </label>

            {/* Keyframes quick editor + Animation Events */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              <div className="space-y-1">
                <span className="text-[10.5px] font-semibold text-[#D1D5DB]">Curve Key Values</span>
                <div className="flex flex-wrap gap-1">
                  {activeClip.curveKeys.map((k, idx) => (
                    <input
                      key={idx}
                      type="number"
                      step={0.1}
                      value={k.v}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 0;
                        updateClip(activeClip.id, {
                          curveKeys: activeClip.curveKeys.map((ck, i) =>
                            i === idx ? { ...ck, v: val } : ck
                          ),
                        });
                      }}
                      className="w-12 bg-[#181818] border border-[#444] rounded px-1 py-0.5 font-code text-[10px] text-white text-right"
                      title={`t=${k.t}`}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10.5px] font-semibold text-[#D1D5DB]">Events</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateClip(activeClip.id, {
                        events: [
                          ...activeClip.events,
                          {
                            id: `ev-${Date.now()}`,
                            time: Number(clipPreviewTime.toFixed(2)),
                            fnName: 'OnAnimEvent',
                            param: 'Trigger',
                          },
                        ],
                      })
                    }
                    className="text-[10px] text-[#38BDF8] hover:underline cursor-pointer"
                  >
                    + Add Event
                  </button>
                </div>
                <div className="space-y-0.5 max-h-[48px] overflow-y-auto text-[10px]">
                  {activeClip.events.length === 0 ? (
                    <span className="text-[#6B7280]">No events on this clip</span>
                  ) : (
                    activeClip.events.map((ev) => (
                      <div key={ev.id} className="flex justify-between text-[#D1D5DB]">
                        <span>{ev.fnName}({ev.param})</span>
                        <span className="font-code text-amber-300">@{(ev.time * 100).toFixed(0)}%</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: C# BOT CONTROL SCRIPT */}
      {subTab === 'script' && (
        <div className="p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-white">
              BotControlScript.cs (Synced with Mecanim Controller)
            </span>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(generateBotControlScript(config));
                setCopiedScript(true);
                window.setTimeout(() => setCopiedScript(false), 1800);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-medium cursor-pointer"
            >
              {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedScript ? 'Copied' : 'Copy C# Script'}</span>
            </button>
          </div>
          <pre className="p-3 rounded-lg bg-[#1A1A1A] border border-[#333] text-[11px] font-code text-[#D1D5DB] overflow-x-auto max-h-[320px]">
            {generateBotControlScript(config)}
          </pre>
        </div>
      )}
    </section>
  );
}
