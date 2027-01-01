import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Bot,
  Check,
  Copy,
  Cpu,
  Download,
  Loader2,
  Play,
  Send,
  Sparkles,
  Terminal,
  Upload,
} from 'lucide-react';
import { ForgeProject, Language, LogicRule, MaterialAsset } from '../types/forge';
import { downloadTextFile } from '../utils/roboticsFormats';

export interface AgentAction {
  type:
    | 'add_character'
    | 'add_prop'
    | 'add_light'
    | 'add_camera'
    | 'add_material'
    | 'delete_entity';
  summary: string;
  name?: string;
  archetype?: 'explorer' | 'knight' | 'robot';
  role?: 'player' | 'npc' | 'enemy';
  propKind?:
    | 'crate'
    | 'platform'
    | 'wall'
    | 'pillar'
    | 'arch'
    | 'tree'
    | 'rock'
    | 'coin'
    | 'pavilion'
    | 'vehicle';
  lightKind?: 'directional' | 'point' | 'spot';
  cameraMode?: 'perspective' | 'follow' | 'overview';
  targetId?: string;
  color?: string;
  baseColor?: string;
  emissive?: string;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  clearcoat?: number;
  intensity?: number;
  fov?: number;
  collectible?: boolean;
  x?: number;
  y?: number;
  z?: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  mode: 'ask' | 'plan' | 'agent';
  text: string;
  actions?: AgentAction[];
  applied?: boolean;
}

interface UnityAiViewProps {
  project: ForgeProject;
  language: Language;
  onApplyAgentActions: (actions: AgentAction[]) => void;
  onAddMaterial: (mat: MaterialAsset) => void;
  onAddLogicRule: (rule: LogicRule) => void;
}

type AiSubTab = 'assistant' | 'generators' | 'inference' | 'mcp';

type TexStyle = 'grid' | 'brushed_metal' | 'hazard' | 'concrete';

const SAMPLE_ONNX_MODELS = [
  {
    id: 'npc-perception',
    name: 'npc_perception_v2.onnx',
    sizeLabel: '4.2 MB',
    input: '[1, 6, 32] float32 (raycasts + velocity)',
    output: '[1, 4] float32 (patrol, chase, dodge, idle)',
    backend: 'CPU Burst',
  },
  {
    id: 'depth-normal',
    name: 'depth_to_normal_fp16.onnx',
    sizeLabel: '11.8 MB',
    input: '[1, 1, 512, 512] float16',
    output: '[1, 3, 512, 512] float16',
    backend: 'GPU Compute',
  },
  {
    id: 'style-transfer',
    name: 'cel_style_postfx.onnx',
    sizeLabel: '6.5 MB',
    input: '[1, 3, 720, 1280] float32',
    output: '[1, 3, 720, 1280] float32',
    backend: 'GPU Compute',
  },
];

function drawProceduralTexture(canvas: HTMLCanvasElement, style: TexStyle, tint: string) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, W, H);

  if (style === 'grid') {
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.16)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) {
      const p = (i * W) / 8;
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, H);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(W, p);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(17, 24, 39, 0.32)';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);
  } else if (style === 'brushed_metal') {
    for (let y = 0; y < H; y += 2) {
      const alpha = Math.random() * 0.14;
      ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(15,23,42,${alpha})`;
      ctx.fillRect(0, y, W, 1);
    }
  } else if (style === 'hazard') {
    ctx.fillStyle = '#111827';
    for (let x = -H; x < W + H; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 0);
      ctx.lineTo(x + 32 - H, H);
      ctx.lineTo(x - H, H);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * W;
      const y = Math.random() * H;
      const a = Math.random() * 0.08;
      ctx.fillStyle = i % 2 === 0 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
}

export function UnityAiView({
  project,
  language,
  onApplyAgentActions,
  onAddMaterial,
  onAddLogicRule,
}: UnityAiViewProps) {
  const isAr = language === 'ar';
  const [subTab, setSubTab] = useState<AiSubTab>('assistant');

  // 1) AI Assistant state
  const [assistantMode, setAssistantMode] = useState<'ask' | 'plan' | 'agent'>('agent');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      mode: 'ask',
      text: isAr
        ? 'أنا مساعد ForgeView المرتبط بالمشهد الحالي. جرّب وضع Agent لإضافة شخصيات أو عناصر أو أضواء مباشرة إلى عالمك ثلاثي الأبعاد.'
        : 'I am connected to your live 3D scene graph. Switch to Agent mode to propose and apply characters, props, lights, cameras, or materials directly inside ForgeView.',
    },
  ]);

  // 2) Generators state
  const [matPrompt, setMatPrompt] = useState('Anodized brushed titanium with subtle cobalt tint');
  const [matBusy, setMatBusy] = useState(false);
  const [genMaterial, setGenMaterial] = useState<MaterialAsset | null>(null);
  const [logicPrompt, setLogicPrompt] = useState('When player presses E, toggle the main accent light');
  const [logicBusy, setLogicBusy] = useState(false);
  const [genRule, setGenRule] = useState<LogicRule | null>(null);
  const [genError, setGenError] = useState('');
  const [genNotice, setGenNotice] = useState('');

  // Tileable Canvas Texture Generator
  const texCanvasRef = useRef<HTMLCanvasElement>(null);
  const [texStyle, setTexStyle] = useState<TexStyle>('hazard');
  const [texTint, setTexTint] = useState('#F59E0B');

  useEffect(() => {
    if (subTab === 'generators' && texCanvasRef.current) {
      drawProceduralTexture(texCanvasRef.current, texStyle, texTint);
    }
  }, [subTab, texStyle, texTint]);

  // 3) Inference Engine (Sentis) state
  const [selectedModel, setSelectedModel] = useState(SAMPLE_ONNX_MODELS[0]);
  const [backend, setBackend] = useState<'GPU Compute' | 'CPU Burst' | 'WebGPU'>('GPU Compute');
  const [onnxNotice, setOnnxNotice] = useState('');

  // 4) MCP Schema state
  const [mcpSchema, setMcpSchema] = useState<string>('');
  const [mcpCopied, setMcpCopied] = useState(false);

  useEffect(() => {
    if (subTab === 'mcp' && !mcpSchema) {
      fetch('/api/mcp/schema')
        .then((r) => r.json())
        .then((d) => setMcpSchema(JSON.stringify(d, null, 2)))
        .catch(() =>
          setMcpSchema(
            JSON.stringify(
              { server: 'forgeview-mcp', version: '1.0.0', transport: 'stdio / http' },
              null,
              2
            )
          )
        );
    }
  }, [subTab, mcpSchema]);

  const sendAssistant = async (overridePrompt?: string) => {
    const q = (overridePrompt ?? prompt).trim();
    if (!q || loading) return;
    setErrorMsg('');
    setPrompt('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      mode: assistantMode,
      text: q,
    };
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const sceneContext = {
        projectName: project.name,
        entities: project.entities.map((e) => ({
          id: e.id,
          name: e.name,
          kind: e.kind,
          position: e.transform.position,
        })),
        materials: project.materials.map((m) => ({ id: m.id, name: m.name, baseColor: m.baseColor })),
        logicRules: project.logicRules.map((r) => ({ id: r.id, name: r.name, trigger: r.trigger, action: r.action })),
      };

      const resp = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: q, mode: assistantMode, sceneContext, language }),
      });
      const data = (await resp.json()) as {
        reply?: string;
        actions?: AgentAction[];
        error?: string;
      };
      if (!resp.ok) {
        throw new Error(data.error || `Server error (${resp.status})`);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          mode: assistantMode,
          text: data.reply || 'Done.',
          actions: Array.isArray(data.actions) ? data.actions : [],
        },
      ]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMaterial = async () => {
    setGenError('');
    setGenNotice('');
    setMatBusy(true);
    try {
      const resp = await fetch('/api/ai/generate-material', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: matPrompt }),
      });
      const data = (await resp.json()) as { material?: Partial<MaterialAsset>; error?: string };
      if (!resp.ok || !data.material) throw new Error(data.error || 'Material generation failed.');
      const m = data.material;
      setGenMaterial({
        id: `mat-ai-${Date.now().toString(36)}`,
        name: String(m.name || 'AI Material'),
        baseColor: /^#[0-9a-f]{6}$/i.test(String(m.baseColor)) ? String(m.baseColor) : '#2563EB',
        emissive: /^#[0-9a-f]{6}$/i.test(String(m.emissive)) ? String(m.emissive) : '#000000',
        emissiveIntensity: Math.min(2, Math.max(0, Number(m.emissiveIntensity) || 0)),
        roughness: Math.min(1, Math.max(0, Number(m.roughness) || 0.45)),
        metalness: Math.min(1, Math.max(0, Number(m.metalness) || 0.2)),
        clearcoat: Math.min(1, Math.max(0, Number(m.clearcoat) || 0)),
        opacity: Math.min(1, Math.max(0.15, Number(m.opacity) || 1)),
        wireframe: false,
      });
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Generation error.');
    } finally {
      setMatBusy(false);
    }
  };

  const handleGenerateLogic = async () => {
    setGenError('');
    setGenNotice('');
    setLogicBusy(true);
    try {
      const resp = await fetch('/api/ai/generate-logic', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: logicPrompt,
          entities: project.entities.map((e) => ({ id: e.id, name: e.name, kind: e.kind })),
          materials: project.materials.map((m) => ({ id: m.id, name: m.name })),
        }),
      });
      const data = (await resp.json()) as { rule?: Partial<LogicRule>; error?: string };
      if (!resp.ok || !data.rule) throw new Error(data.error || 'Logic generation failed.');
      const r = data.rule;
      setGenRule({
        id: `rule-ai-${Date.now().toString(36)}`,
        name: String(r.name || 'AI Rule'),
        enabled: true,
        trigger: (r.trigger as LogicRule['trigger']) || 'on_key_press',
        triggerParam: String(r.triggerParam || 'KeyE'),
        action: (r.action as LogicRule['action']) || 'toggle_light',
        targetEntityId: String(r.targetEntityId || project.entities[0]?.id || ''),
        actionValue: String(r.actionValue || 'toggle'),
      });
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Generation error.');
    } finally {
      setLogicBusy(false);
    }
  };

  const handleOnnxUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedModel({
      id: `local-${Date.now()}`,
      name: file.name,
      sizeLabel: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
      input: 'Loaded from local ONNX archive',
      output: 'Inspect in Unity Inference Engine',
      backend,
    });
    setOnnxNotice(`Loaded ${file.name} metadata`);
  };

  const sentisCsScript = `using Unity.InferenceEngine;
using UnityEngine;

public class ForgeModelRunner : MonoBehaviour
{
    public ModelAsset modelAsset; // Assign ${selectedModel.name}
    private Worker _worker;

    private void Start()
    {
        var model = ModelLoader.Load(modelAsset);
        var backendType = ${backend === 'CPU Burst' ? 'BackendType.CPU' : 'BackendType.GPUCompute'};
        _worker = new Worker(model, backendType);
    }

    private void Update()
    {
        using var input = new Tensor<float>(new TensorShape(1, 6, 32));
        _worker.Schedule(input);
        var output = _worker.PeekOutput() as Tensor<float>;
        // Consume inference output for NPC / shader / VFX control
    }

    private void OnDestroy()
    {
        _worker?.Dispose();
    }
}`;

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        'forgeview-editor': {
          command: 'npx',
          args: ['tsx', 'server.ts', '--mcp'],
          env: {
            FORGE_PROJECT_ID: project.id,
            TARGET_ENGINE: 'unity-6 / unreal-5.4 / bevy-0.14',
          },
        },
      },
    },
    null,
    2
  );

  return (
    <section className="space-y-4">
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827]">
            {isAr ? 'استوديو الذكاء الاصطناعي للمحرك (Unity AI)' : 'AI Game Studio Suite'}
          </h1>
          <p className="text-[11px] text-[#5B6472]">
            {isAr
              ? 'مساعد ذكي متصل بالمشهد (Ask / Plan / Agent) · مولدات PBR والمنطق · محرك الاستدلال ONNX · خادم MCP'
              : 'Scene-aware AI Assistant (Ask / Plan / Agent) · PBR & Logic Generators · Inference Engine (ONNX) · MCP'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
          {(
            [
              ['assistant', 'AI Assistant', Bot],
              ['generators', 'Generators', Sparkles],
              ['inference', 'Inference Engine', Cpu],
              ['mcp', 'MCP Server', Terminal],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors ${
                subTab === id
                  ? 'bg-white text-[#111827] shadow-sm font-semibold'
                  : 'text-[#5B6472] hover:text-[#111827]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 1) AI ASSISTANT (Ask / Plan / Agent) */}
      {subTab === 'assistant' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4 items-stretch">
          <div className="rounded-xl bg-white border border-[#E2E5EA] flex flex-col h-[540px] overflow-hidden">
            <div className="px-4 py-2.5 bg-[#F8F9FB] border-b border-[#E2E5EA] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 bg-[#EEF0F4] p-0.5 rounded-md">
                {(['ask', 'plan', 'agent'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAssistantMode(m)}
                    className={`px-3 py-1 rounded text-xs font-semibold capitalize cursor-pointer ${
                      assistantMode === m
                        ? 'bg-white text-[#2563EB] shadow-sm'
                        : 'text-[#5B6472] hover:text-[#111827]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <span className="text-[11px] font-code text-[#5B6472]">
                Context: {project.entities.length} entities · {project.materials.length} mats
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`max-w-[88%] rounded-xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'ml-auto bg-[#2563EB] text-white'
                      : 'mr-auto bg-[#F4F5F7] border border-[#E2E5EA] text-[#111827]'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#DCE1E8] space-y-2">
                      <div className="text-[11px] font-semibold text-[#374151]">
                        Proposed Scene Actions ({msg.actions.length})
                      </div>
                      <ul className="space-y-1 text-xs">
                        {msg.actions.map((act, idx) => (
                          <li key={idx} className="font-code text-[11px] text-[#1F2937]">
                            • [{act.type}] {act.summary}
                          </li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        disabled={msg.applied}
                        onClick={() => {
                          onApplyAgentActions(msg.actions!);
                          setMessages((prev) =>
                            prev.map((x) => (x.id === msg.id ? { ...x, applied: true } : x))
                          );
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] disabled:bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                      >
                        {msg.applied ? <Check className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{msg.applied ? 'Applied to 3D Scene' : 'Apply Actions to 3D Scene'}</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#5B6472]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#2563EB]" />
                  <span>Thinking with live scene context...</span>
                </div>
              )}
              {errorMsg && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {errorMsg}
                </div>
              )}
            </div>

            <div className="p-3 border-t border-[#E2E5EA] flex gap-2">
              <input
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendAssistant()}
                placeholder={
                  assistantMode === 'agent'
                    ? 'e.g. Add 2 patrolling robot guards and a warm point light'
                    : assistantMode === 'plan'
                      ? 'e.g. Plan a boss arena upgrade with collectibles and camera rig'
                      : 'Ask anything about your scene, shaders, or Rust/Unity/Unreal export...'
                }
                className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs sm:text-sm outline-none focus:border-[#2563EB]"
              />
              <button
                type="button"
                disabled={loading}
                onClick={() => sendAssistant()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            </div>
          </div>

          <aside className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="text-xs font-semibold text-[#111827]">Quick Agent Prompts</div>
            {[
              'Add a knight guard near the archway and two gold coins',
              'Add a warm amber spotlight overlooking the player',
              'Create a dark metallic carbon material and a robot unit',
              'Plan how to optimize this scene for mobile 60fps',
            ].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setAssistantMode(p.startsWith('Plan') ? 'plan' : 'agent');
                  void sendAssistant(p);
                }}
                className="w-full text-left px-3 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#EFF6FF] hover:text-[#1D4ED8] border border-[#E2E5EA] text-xs text-[#374151] cursor-pointer transition-colors"
              >
                {p}
              </button>
            ))}
          </aside>
        </div>
      )}

      {/* 2) GENERATORS */}
      {subTab === 'generators' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* AI PBR Material Generator */}
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="text-sm font-semibold text-[#111827]">PBR Material Generator</div>
            <textarea
              rows={3}
              value={matPrompt}
              onChange={(e) => setMatPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs outline-none focus:border-[#2563EB]"
            />
            <button
              type="button"
              disabled={matBusy}
              onClick={handleGenerateMaterial}
              className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {matBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Generate Material</span>
            </button>
            {genMaterial && (
              <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-3 space-y-2.5">
                <div className="flex items-center gap-3">
                  <div
                    className="w-12 h-12 rounded-full shrink-0 border border-black/10"
                    style={{
                      background: `radial-gradient(circle at 32% 30%, #FFFFFF, ${genMaterial.baseColor} 45%, #111827 100%)`,
                    }}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#111827] truncate">{genMaterial.name}</div>
                    <div className="font-code text-[10px] text-[#5B6472]">
                      {genMaterial.baseColor} · R:{genMaterial.roughness.toFixed(2)} · M:{genMaterial.metalness.toFixed(2)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onAddMaterial(genMaterial);
                    setGenNotice(`Added "${genMaterial.name}" to Materials Library`);
                    setGenMaterial(null);
                  }}
                  className="w-full py-1.5 rounded-md bg-[#111827] text-white text-xs font-medium cursor-pointer"
                >
                  Add to Materials Library
                </button>
              </div>
            )}
          </div>

          {/* AI Visual Logic Generator */}
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="text-sm font-semibold text-[#111827]">Visual Logic Generator</div>
            <textarea
              rows={3}
              value={logicPrompt}
              onChange={(e) => setLogicPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs outline-none focus:border-[#2563EB]"
            />
            <button
              type="button"
              disabled={logicBusy}
              onClick={handleGenerateLogic}
              className="w-full inline-flex items-center justify-center gap-2 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {logicBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Generate Rule</span>
            </button>
            {genRule && (
              <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-3 space-y-2">
                <div className="text-xs font-semibold text-[#111827]">{genRule.name}</div>
                <div className="font-code text-[11px] text-[#374151]">
                  {genRule.trigger} ({genRule.triggerParam}) → {genRule.action}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onAddLogicRule(genRule);
                    setGenNotice(`Added "${genRule.name}" to Visual Logic`);
                    setGenRule(null);
                  }}
                  className="w-full py-1.5 rounded-md bg-[#111827] text-white text-xs font-medium cursor-pointer"
                >
                  Add to Visual Logic
                </button>
              </div>
            )}
          </div>

          {/* Procedural Tileable Texture Synthesizer */}
          <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="text-sm font-semibold text-[#111827]">Tileable Texture Generator</div>
            <div className="flex justify-center">
              <canvas
                ref={texCanvasRef}
                width={256}
                height={256}
                className="w-40 h-40 rounded-lg border border-[#D8DCE3]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={texStyle}
                onChange={(e) => setTexStyle(e.target.value as TexStyle)}
                className="px-2 py-1.5 rounded-md border border-[#D8DCE3] bg-white text-xs"
              >
                <option value="hazard">Hazard Stripes</option>
                <option value="grid">Architectural Grid</option>
                <option value="brushed_metal">Brushed Metal</option>
                <option value="concrete">Concrete Noise</option>
              </select>
              <input
                type="color"
                value={texTint}
                onChange={(e) => setTexTint(e.target.value)}
                className="w-full h-8 rounded border border-[#D8DCE3] cursor-pointer"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!texCanvasRef.current) return;
                const a = document.createElement('a');
                a.href = texCanvasRef.current.toDataURL('image/png');
                a.download = `forge_${texStyle}.png`;
                a.click();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Tileable PNG</span>
            </button>
          </div>

          {genError && (
            <div className="lg:col-span-3 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
              {genError}
            </div>
          )}
          {genNotice && (
            <div className="lg:col-span-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800 font-medium">
              {genNotice}
            </div>
          )}
        </div>
      )}

      {/* 3) INFERENCE ENGINE (SENTIS) */}
      {subTab === 'inference' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <aside className="lg:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="text-xs font-semibold text-[#111827]">ONNX Runtime Models</div>
            <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#9CA3AF] hover:border-[#2563EB] bg-[#F8F9FB] text-xs font-medium text-[#374151] cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Inspect local .onnx file</span>
              <input type="file" accept=".onnx" onChange={handleOnnxUpload} className="hidden" />
            </label>
            <div className="space-y-1.5">
              {SAMPLE_ONNX_MODELS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedModel(m)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border cursor-pointer ${
                    selectedModel.id === m.id
                      ? 'bg-[#EFF6FF] border-[#2563EB]'
                      : 'bg-[#F8F9FB] border-[#E2E5EA]'
                  }`}
                >
                  <div className="font-code text-xs font-semibold text-[#111827]">{m.name}</div>
                  <div className="text-[11px] text-[#5B6472] mt-0.5">{m.sizeLabel} · {m.backend}</div>
                </button>
              ))}
            </div>
            <div className="space-y-1.5 pt-2">
              <div className="text-xs font-medium text-[#374151]">Target Execution Backend</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(['GPU Compute', 'CPU Burst', 'WebGPU'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBackend(b)}
                    className={`py-1.5 rounded text-[10px] font-semibold border cursor-pointer ${
                      backend === b
                        ? 'bg-[#2563EB] border-[#2563EB] text-white'
                        : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
                    }`}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
            {onnxNotice && <div className="text-xs text-emerald-700">{onnxNotice}</div>}
          </aside>

          <div className="lg:col-span-8 rounded-xl bg-white border border-[#E2E5EA] overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-[#F8F9FB] border-b border-[#E2E5EA] flex items-center justify-between gap-2">
              <div>
                <div className="font-code text-xs font-bold text-[#111827]">
                  ForgeModelRunner.cs · {selectedModel.name}
                </div>
                <div className="text-[11px] text-[#5B6472]">
                  In: {selectedModel.input} → Out: {selectedModel.output}
                </div>
              </div>
              <button
                type="button"
                onClick={() => downloadTextFile('ForgeModelRunner.cs', sentisCsScript, 'text/plain')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] text-white text-xs font-semibold cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download .cs</span>
              </button>
            </div>
            <pre
              dir="ltr"
              className="flex-1 p-4 font-code text-xs leading-6 text-[#1F2937] bg-[#FCFDFF] overflow-auto"
            >
              {sentisCsScript}
            </pre>
          </div>
        </div>
      )}

      {/* 4) MCP SERVER */}
      {subTab === 'mcp' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white border border-[#E2E5EA] overflow-hidden">
            <div className="px-4 py-3 bg-[#F8F9FB] border-b border-[#E2E5EA] flex items-center justify-between">
              <span className="font-code text-xs font-semibold text-[#111827]">mcp.json</span>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(mcpConfigJson).catch(() => undefined);
                  setMcpCopied(true);
                  window.setTimeout(() => setMcpCopied(false), 1800);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D8DCE3] bg-white text-xs cursor-pointer"
              >
                {mcpCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{mcpCopied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <pre dir="ltr" className="p-4 font-code text-xs leading-6 text-[#1F2937] overflow-auto">
              {mcpConfigJson}
            </pre>
          </div>

          <div className="rounded-xl bg-white border border-[#E2E5EA] overflow-hidden">
            <div className="px-4 py-3 bg-[#F8F9FB] border-b border-[#E2E5EA] text-xs font-semibold text-[#111827]">
              Exposed Tool Schema (/api/mcp/schema)
            </div>
            <pre dir="ltr" className="p-4 font-code text-xs leading-6 text-[#1F2937] overflow-auto max-h-[340px]">
              {mcpSchema || 'Loading schema...'}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
