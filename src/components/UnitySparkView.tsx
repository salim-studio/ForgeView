import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Crosshair,
  Download,
  Globe,
  Layers,
  Loader2,
  MapPin,
  Package,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Terminal,
  Users,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  createCameraEntity,
  createCharacterEntity,
  createLightEntity,
  createPropEntity,
  makeUid,
} from '../data/forgePresets';
import {
  buildSparkPlayableHtml,
  buildWgslShaderSource,
  DEFAULT_SPARK_CREDITS,
  SPARK_ASSET_PACKS,
  SPARK_STARTER_PROMPTS,
} from '../data/sparkCatalog';
import { ForgeProject, Language, MaterialAsset, SceneEntity } from '../types/forge';
import {
  SparkAssetCredit,
  SparkCollabPin,
  SparkFilterType,
  SparkGeneratedGamePatch,
  SparkPromptIteration,
  SparkSfxAsset,
  SparkSfxBinding,
  SparkSfxCategory,
  SparkStorePack,
  SparkSubTab,
  SparkWaveform,
  SparkWgslConfig,
  SparkWgslPresetId,
} from '../types/spark';
import { downloadTextFile } from '../utils/roboticsFormats';
import {
  exportSparkSfxWav,
  loadStoredSparkSfx,
  playSparkSfx,
  saveStoredSparkSfx,
} from '../utils/sparkAudio';
import { SparkLiveSceneCanvas, SparkWgslShaderCanvas } from './SparkCanvases';

interface UnitySparkViewProps {
  project: ForgeProject;
  language: Language;
  onUpdateProject: (patch: Partial<ForgeProject>) => void;
  onCommitProject: (updater: (prev: ForgeProject) => ForgeProject) => void;
  onOpenEditor: () => void;
}

const CREDITS_KEY = 'forgeview-spark-credits-v1';
const PINS_KEY = 'forgeview-spark-pins-v1';
const COLLAB_CHANNEL = 'forgeview-spark-coop-v1';

export function UnitySparkView({
  project,
  language,
  onUpdateProject,
  onCommitProject,
  onOpenEditor,
}: UnitySparkViewProps) {
  const isAr = language === 'ar';
  const [subTab, setSubTab] = useState<SparkSubTab>('studio');

  // 1) Prompt-to-Game & Spatial Point-and-Prompt state
  const [prompt, setPrompt] = useState('');
  const [genre, setGenre] = useState('3D Action Adventure');
  const [targetEntityId, setTargetEntityId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [sparkError, setSparkError] = useState('');
  const [sparkNotice, setSparkNotice] = useState('');
  const [iterations, setIterations] = useState<SparkPromptIteration[]>([]);
  const undoSnapshotsRef = useRef<ForgeProject[]>([]);
  const [playtestActive, setPlaytestActive] = useState(false);
  const [playtestScore, setPlaytestScore] = useState(0);

  // 2) Audio & SFX Synthesizer state
  const [sfxList, setSfxList] = useState<SparkSfxAsset[]>(loadStoredSparkSfx);
  const [activeSfxId, setActiveSfxId] = useState<string>(() => loadStoredSparkSfx()[0]?.id ?? 'sfx-pickup');
  const [sfxPrompt, setSfxPrompt] = useState('Futuristic plasma rifle shot with punchy sub bass');
  const [sfxCategory, setSfxCategory] = useState<SparkSfxCategory>('weapon');
  const [sfxBusy, setSfxBusy] = useState(false);
  const [playingBars, setPlayingBars] = useState(false);

  useEffect(() => {
    saveStoredSparkSfx(sfxList);
  }, [sfxList]);

  const activeSfx = sfxList.find((s) => s.id === activeSfxId) ?? sfxList[0];

  // 3) WebGPU & WGSL Shader state
  const [webgpuInfo, setWebgpuInfo] = useState<{ supported: boolean; adapterName: string }>({
    supported: false,
    adapterName: 'Checking browser GPU adapter...',
  });
  const [wgslConfig, setWgslConfig] = useState<SparkWgslConfig>({
    preset: 'hologram',
    primaryColor: '#2563EB',
    accentColor: '#38BDF8',
    pulseSpeed: 2.6,
    fresnelPower: 2.4,
    scanDensity: 6.0,
    opacity: 0.92,
  });
  const [wgslCopied, setWgslCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    const checkGpu = async () => {
      const nav = navigator as unknown as {
        gpu?: { requestAdapter: () => Promise<{ info?: { architecture?: string; vendor?: string } } | null> };
      };
      if (!nav.gpu) {
        if (alive) setWebgpuInfo({ supported: false, adapterName: 'WebGL2 Fallback Active (WebGPU API unavailable)' });
        return;
      }
      try {
        const adapter = await nav.gpu.requestAdapter();
        if (!alive) return;
        if (adapter) {
          const vendor = adapter.info?.vendor || 'Hardware GPU';
          const arch = adapter.info?.architecture || 'WebGPU';
          setWebgpuInfo({ supported: true, adapterName: `${vendor} · ${arch}` });
        } else {
          setWebgpuInfo({ supported: false, adapterName: 'WebGL2 Fallback Active' });
        }
      } catch {
        if (alive) setWebgpuInfo({ supported: false, adapterName: 'WebGL2 Fallback Active' });
      }
    };
    void checkGpu();
    return () => {
      alive = false;
    };
  }, []);

  const wgslSource = useMemo(() => buildWgslShaderSource(wgslConfig), [wgslConfig]);

  // 4) Asset Store & Attribution Credits state
  const [assetFilter, setAssetFilter] = useState<'All' | SparkStorePack['category']>('All');
  const [assetQuery, setAssetQuery] = useState('');
  const [credits, setCredits] = useState<SparkAssetCredit[]>(() => {
    try {
      const raw = window.localStorage.getItem(CREDITS_KEY);
      if (raw) return JSON.parse(raw) as SparkAssetCredit[];
    } catch {
      // Ignore.
    }
    return DEFAULT_SPARK_CREDITS;
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CREDITS_KEY, JSON.stringify(credits));
    } catch {
      // Ignore.
    }
  }, [credits]);

  // 5) Real-Time Co-Op Collaboration & Coding Agent Bridge state
  const [sessionId] = useState(() => `spark-${project.id.slice(0, 8)}`);
  const [collabName, setCollabName] = useState('Creator-1');
  const [pinNote, setPinNote] = useState('');
  const [pins, setPins] = useState<SparkCollabPin[]>(() => {
    try {
      const raw = window.localStorage.getItem(PINS_KEY);
      if (raw) return JSON.parse(raw) as SparkCollabPin[];
    } catch {
      // Ignore.
    }
    return [
      {
        id: 'pin-init',
        author: 'Co-Builder',
        targetEntityId: project.entities[0]?.id ?? null,
        targetLabel: project.entities[0]?.name ?? 'Scene Origin',
        note: 'Try boosting the collectible coin brightness and adding a patrol enemy nearby.',
        resolved: false,
        timestamp: '10:15',
      },
    ];
  });
  const [collabFeed, setCollabFeed] = useState<string[]>([
    'Session workspace ready — open a second browser tab to test live multi-tab co-op sync.',
  ]);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const [agentCopied, setAgentCopied] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(PINS_KEY, JSON.stringify(pins));
    } catch {
      // Ignore.
    }
  }, [pins]);

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(COLLAB_CHANNEL);
    channelRef.current = ch;
    ch.onmessage = (ev: MessageEvent<{ kind: string; author?: string; pin?: SparkCollabPin; project?: ForgeProject; message?: string }>) => {
      const msg = ev.data;
      if (!msg) return;
      if (msg.kind === 'pin' && msg.pin) {
        setPins((prev) => (prev.some((p) => p.id === msg.pin!.id) ? prev : [msg.pin!, ...prev]));
        setCollabFeed((f) => [`${msg.author || 'Peer'} pinned note on ${msg.pin!.targetLabel}`, ...f.slice(0, 14)]);
      } else if (msg.kind === 'project_sync' && msg.project) {
        onUpdateProject(msg.project);
        setCollabFeed((f) => [`${msg.author || 'Peer'} synced live scene changes`, ...f.slice(0, 14)]);
      } else if (msg.kind === 'ping' && msg.message) {
        setCollabFeed((f) => [msg.message!, ...f.slice(0, 14)]);
      }
    };
    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [onUpdateProject]);

  // 6) Publish state (Unity Play / Google Playground)
  const [publishTitle, setPublishTitle] = useState(project.name);
  const [publishTarget, setPublishTarget] = useState<'unity_play' | 'google_playground' | 'webgpu_bundle'>('unity_play');
  const [publishedUrl, setPublishedUrl] = useState('');

  const targetEntity = project.entities.find((e) => e.id === targetEntityId) ?? null;

  const applyGeneratedPatch = (patch: SparkGeneratedGamePatch, sourcePrompt: string) => {
    undoSnapshotsRef.current = [...undoSnapshotsRef.current.slice(-9), JSON.parse(JSON.stringify(project)) as ForgeProject];

    let addedMatCount = 0;
    let addedEntCount = 0;
    let addedRuleCount = 0;

    onCommitProject((prev) => {
      const nextMaterials = [...prev.materials];
      const nextEntities: SceneEntity[] = [...prev.entities];
      const nextRules = [...prev.logicRules];

      for (const m of patch.materialsToAdd ?? []) {
        const id = makeUid('mat-spark');
        const mat: MaterialAsset = {
          id,
          name: m.name || 'Spark Material',
          baseColor: /^#[0-9a-f]{6}$/i.test(String(m.baseColor)) ? String(m.baseColor) : '#2563EB',
          emissive: /^#[0-9a-f]{6}$/i.test(String(m.emissive)) ? String(m.emissive) : '#000000',
          emissiveIntensity: Math.min(2, Math.max(0, Number(m.emissiveIntensity) || 0)),
          roughness: Math.min(1, Math.max(0.05, Number(m.roughness) || 0.4)),
          metalness: Math.min(1, Math.max(0, Number(m.metalness) || 0.3)),
          clearcoat: 0.15,
          opacity: 1,
          wireframe: false,
          shader: 'Standard',
          renderingMode: 'Opaque',
        };
        nextMaterials.push(mat);
        addedMatCount++;
      }

      const latestMatId = nextMaterials[nextMaterials.length - 1]?.id ?? 'mat-cobalt';

      for (const mod of patch.entitiesToModify ?? []) {
        const idx = nextEntities.findIndex((e) => e.id === mod.targetId);
        if (idx < 0) continue;
        const curr = nextEntities[idx];
        const nextTransform = { ...curr.transform };
        if (Array.isArray(mod.position) && mod.position.length === 3) {
          nextTransform.position = [Number(mod.position[0]) || 0, Number(mod.position[1]) || 0, Number(mod.position[2]) || 0];
        }
        if (Array.isArray(mod.scale) && mod.scale.length === 3) {
          nextTransform.scale = [Number(mod.scale[0]) || 1, Number(mod.scale[1]) || 1, Number(mod.scale[2]) || 1];
        }
        const updated: SceneEntity = {
          ...curr,
          name: mod.name || curr.name,
          transform: nextTransform,
          ...(curr.kind === 'character'
            ? {
                patrol: typeof mod.patrol === 'boolean' ? mod.patrol : curr.patrol,
                moveSpeed: typeof mod.moveSpeed === 'number' ? mod.moveSpeed : curr.moveSpeed,
                accentColor: mod.color && /^#[0-9a-f]{6}$/i.test(mod.color) ? mod.color : curr.accentColor,
              }
            : {}),
          ...(curr.kind === 'prop'
            ? {
                collectible: typeof mod.collectible === 'boolean' ? mod.collectible : curr.collectible,
                scoreValue: typeof mod.scoreValue === 'number' ? mod.scoreValue : curr.scoreValue,
              }
            : {}),
          ...(curr.kind === 'light'
            ? {
                color: mod.color && /^#[0-9a-f]{6}$/i.test(mod.color) ? mod.color : curr.color,
                intensity: typeof mod.intensity === 'number' ? mod.intensity : curr.intensity,
              }
            : {}),
        } as SceneEntity;
        nextEntities[idx] = updated;
      }

      for (const add of patch.entitiesToAdd ?? []) {
        const pos: [number, number, number] =
          Array.isArray(add.position) && add.position.length === 3
            ? [Number(add.position[0]) || 0, Number(add.position[1]) || 0, Number(add.position[2]) || 0]
            : [((nextEntities.length % 5) - 2) * 2.2, 0, ((nextEntities.length % 3) - 1) * 2.2];

        if (add.kind === 'character') {
          const c = createCharacterEntity(add.archetype || 'robot', nextEntities.length + 1, latestMatId);
          c.name = add.name || c.name;
          c.role = add.role || 'npc';
          c.patrol = add.patrol ?? c.role !== 'player';
          c.transform.position = pos;
          if (add.color && /^#[0-9a-f]{6}$/i.test(add.color)) c.accentColor = add.color;
          nextEntities.push(c);
          addedEntCount++;
        } else if (add.kind === 'prop') {
          const p = createPropEntity(add.propKind || 'crate', nextEntities.length + 1, latestMatId);
          p.name = add.name || p.name;
          p.collectible = Boolean(add.collectible || add.propKind === 'coin');
          p.scoreValue = Number(add.scoreValue) || (p.collectible ? 50 : 0);
          p.transform.position = pos;
          if (Array.isArray(add.scale) && add.scale.length === 3) {
            p.transform.scale = [Number(add.scale[0]) || 1, Number(add.scale[1]) || 1, Number(add.scale[2]) || 1];
          }
          nextEntities.push(p);
          addedEntCount++;
        } else if (add.kind === 'light') {
          const l = createLightEntity(nextEntities.length + 1);
          l.name = add.name || l.name;
          l.lightKind = add.lightKind || 'point';
          if (add.color && /^#[0-9a-f]{6}$/i.test(add.color)) l.color = add.color;
          if (typeof add.intensity === 'number') l.intensity = Math.max(0.4, add.intensity);
          l.transform.position = [pos[0], pos[1] > 0.5 ? pos[1] : 4.5, pos[2]];
          nextEntities.push(l);
          addedEntCount++;
        } else if (add.kind === 'camera') {
          const cam = createCameraEntity(nextEntities.length + 1);
          cam.name = add.name || cam.name;
          cam.cameraMode = add.cameraMode || 'follow';
          if (typeof add.fov === 'number') cam.fov = Math.min(85, Math.max(25, add.fov));
          cam.transform.position = [pos[0], pos[1] > 0.5 ? pos[1] : 6, pos[2]];
          nextEntities.push(cam);
          addedEntCount++;
        }
      }

      for (const r of patch.logicRulesToAdd ?? []) {
        nextRules.push({
          id: makeUid('rule-spark'),
          name: r.name || 'Spark Rule',
          enabled: true,
          trigger: (r.trigger as typeof nextRules[number]['trigger']) || 'on_key_press',
          triggerParam: r.triggerParam || 'KeyE',
          action: (r.action as typeof nextRules[number]['action']) || 'show_message',
          targetEntityId: r.targetEntityId || nextEntities[0]?.id || '',
          actionValue: r.actionValue || patch.title || 'Spark Event',
        });
        addedRuleCount++;
      }

      const updatedProject: ForgeProject = {
        ...prev,
        skyColor: patch.skyColor && /^#[0-9a-f]{6}$/i.test(patch.skyColor) ? patch.skyColor : prev.skyColor,
        groundColor: patch.groundColor && /^#[0-9a-f]{6}$/i.test(patch.groundColor) ? patch.groundColor : prev.groundColor,
        fogDensity: typeof patch.fogDensity === 'number' ? Math.max(0, Math.min(0.08, patch.fogDensity)) : prev.fogDensity,
        ambientIntensity:
          typeof patch.ambientIntensity === 'number'
            ? Math.max(0.2, Math.min(2, patch.ambientIntensity))
            : prev.ambientIntensity,
        materials: nextMaterials,
        entities: nextEntities,
        logicRules: nextRules,
        updatedAt: new Date().toISOString().slice(0, 10),
      };

      channelRef.current?.postMessage({ kind: 'project_sync', author: collabName, project: updatedProject });
      return updatedProject;
    });

    if (patch.wgslPreset) {
      setWgslConfig((prev) => ({ ...prev, preset: patch.wgslPreset as SparkWgslPresetId }));
    }

    if (patch.suggestedSfx && patch.suggestedSfx.length > 0) {
      const first = patch.suggestedSfx[0];
      const newSfx: SparkSfxAsset = {
        id: makeUid('sfx'),
        name: first.name,
        category: first.category || 'pickup',
        prompt: first.prompt,
        waveform: first.category === 'weapon' ? 'sawtooth' : first.category === 'pickup' ? 'triangle' : 'sine',
        freqStart: first.category === 'pickup' ? 620 : 880,
        freqEnd: first.category === 'pickup' ? 1240 : 180,
        durationSec: 0.3,
        attackSec: 0.01,
        decaySec: 0.28,
        noiseMix: first.category === 'impact' ? 0.65 : 0.15,
        filterType: 'lowpass',
        filterFreq: 2400,
        delayMix: 0.2,
        gain: 0.45,
        binding: first.binding || 'on_collect',
      };
      setSfxList((prev) => [newSfx, ...prev]);
    }

    setIterations((prev) => [
      {
        id: makeUid('iter'),
        prompt: sourcePrompt,
        targetEntityLabel: targetEntity?.name ?? null,
        summary: patch.summary,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        addedEntities: addedEntCount,
        addedMaterials: addedMatCount,
        addedRules: addedRuleCount,
      },
      ...prev,
    ]);

    setCredits((prev) => [
      {
        id: makeUid('cred'),
        assetTitle: patch.title || 'Spark AI Scene Pack',
        creator: 'Unity Spark AI',
        source: 'Unity Spark AI',
        license: 'Spark Creative Output',
        addedAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);

    setSparkNotice(`${patch.title}: ${patch.summary}`);
  };

  const handleRunSparkPrompt = async (overridePrompt?: string) => {
    const q = (overridePrompt ?? prompt).trim();
    if (!q || generating) return;
    setSparkError('');
    setSparkNotice('');
    setGenerating(true);

    try {
      const activeScene = {
        name: project.name,
        skyColor: project.skyColor,
        groundColor: project.groundColor,
        entities: project.entities.map((e) => ({
          id: e.id,
          name: e.name,
          kind: e.kind,
          position: e.transform.position,
        })),
        materials: project.materials.map((m) => ({ id: m.id, name: m.name, baseColor: m.baseColor })),
      };

      const resp = await fetch('/api/spark/prompt-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q,
          targetEntityId,
          genre,
          activeScene,
          language,
        }),
      });
      const data = (await resp.json()) as { patch?: SparkGeneratedGamePatch; error?: string };
      if (!resp.ok || !data.patch) {
        throw new Error(data.error || `Spark request failed (${resp.status})`);
      }
      applyGeneratedPatch(data.patch, q);
      if (!overridePrompt) setPrompt('');
    } catch (err) {
      setSparkError(err instanceof Error ? err.message : 'Unable to run Unity Spark prompt.');
    } finally {
      setGenerating(false);
    }
  };

  const handleRevertIteration = () => {
    const snap = undoSnapshotsRef.current.pop();
    if (!snap) return;
    onUpdateProject(snap);
    setSparkNotice('Reverted last Unity Spark iteration.');
  };

  const handleGenerateSfx = async () => {
    if (!sfxPrompt.trim() || sfxBusy) return;
    setSfxBusy(true);
    setSparkError('');
    try {
      const resp = await fetch('/api/spark/generate-sfx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: sfxPrompt, category: sfxCategory }),
      });
      const data = (await resp.json()) as { sfx?: Partial<SparkSfxAsset>; error?: string };
      if (!resp.ok || !data.sfx) {
        throw new Error(data.error || 'SFX generation failed.');
      }
      const raw = data.sfx;
      const created: SparkSfxAsset = {
        id: makeUid('sfx'),
        name: raw.name || 'Spark SFX',
        category: (raw.category as SparkSfxCategory) || sfxCategory,
        prompt: sfxPrompt,
        waveform: (raw.waveform as SparkWaveform) || 'sawtooth',
        freqStart: Number(raw.freqStart) || 720,
        freqEnd: Number(raw.freqEnd) || 140,
        durationSec: Math.min(2.5, Math.max(0.08, Number(raw.durationSec) || 0.32)),
        attackSec: Math.min(0.4, Math.max(0.005, Number(raw.attackSec) || 0.01)),
        decaySec: Math.min(2.2, Math.max(0.05, Number(raw.decaySec) || 0.28)),
        noiseMix: Math.min(1, Math.max(0, Number(raw.noiseMix) || 0.2)),
        filterType: (raw.filterType as SparkFilterType) || 'lowpass',
        filterFreq: Math.min(8000, Math.max(120, Number(raw.filterFreq) || 2400)),
        delayMix: Math.min(0.6, Math.max(0, Number(raw.delayMix) || 0.15)),
        gain: Math.min(0.9, Math.max(0.15, Number(raw.gain) || 0.45)),
        binding: 'none',
      };
      setSfxList((prev) => [created, ...prev]);
      setActiveSfxId(created.id);
      playSparkSfx(created);
      setPlayingBars(true);
      window.setTimeout(() => setPlayingBars(false), Math.round(created.durationSec * 1000) + 120);
    } catch (err) {
      setSparkError(err instanceof Error ? err.message : 'Unable to generate SFX.');
    } finally {
      setSfxBusy(false);
    }
  };

  const handleSpawnAssetPack = (pack: SparkStorePack) => {
    onCommitProject((prev) => {
      const matId = makeUid('mat-pack');
      const mat: MaterialAsset = {
        id: matId,
        name: `${pack.title} Mat`,
        baseColor: pack.color,
        emissive: pack.emissive || '#000000',
        emissiveIntensity: pack.emissiveIntensity || 0,
        roughness: pack.roughness,
        metalness: pack.metalness,
        clearcoat: pack.category === 'FX' ? 0.65 : 0.1,
        opacity: pack.category === 'FX' ? 0.72 : 1,
        wireframe: false,
        shader: 'Standard',
        renderingMode: pack.category === 'FX' ? 'Transparent' : 'Opaque',
      };
      const prop = createPropEntity(pack.propKind, prev.entities.length + 1, matId);
      prop.name = pack.title;
      prop.collectible = Boolean(pack.collectible);
      prop.scoreValue = pack.scoreValue ?? 0;
      prop.transform.position = [((prev.entities.length % 5) - 2) * 2.1, 0, ((prev.entities.length % 4) - 1.5) * 2.1];
      return {
        ...prev,
        materials: [...prev.materials, mat],
        entities: [...prev.entities, prop],
      };
    });

    setCredits((prev) => [
      {
        id: makeUid('cred'),
        assetTitle: pack.title,
        creator: pack.creator,
        source: pack.creator.includes('Synty') ? 'Synty Studios' : 'Unity Asset Store',
        license: pack.license,
        addedAt: new Date().toISOString().slice(0, 10),
      },
      ...prev,
    ]);
    setSparkNotice(`Spawned "${pack.title}" (${pack.creator}) into your 3D scene and logged attribution.`);
    setSubTab('studio');
  };

  const filteredPacks = SPARK_ASSET_PACKS.filter((p) => {
    if (assetFilter !== 'All' && p.category !== assetFilter) return false;
    if (assetQuery.trim()) {
      const q = assetQuery.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.creator.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const addCollabPin = () => {
    if (!pinNote.trim()) return;
    const pin: SparkCollabPin = {
      id: makeUid('pin'),
      author: collabName || 'Creator',
      targetEntityId,
      targetLabel: targetEntity?.name ?? 'Scene Origin',
      note: pinNote.trim(),
      resolved: false,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setPins((prev) => [pin, ...prev]);
    setPinNote('');
    channelRef.current?.postMessage({ kind: 'pin', author: collabName, pin });
    setCollabFeed((f) => [`${collabName} pinned comment on ${pin.targetLabel}`, ...f.slice(0, 14)]);
  };

  const claudeAgentPrompt = `# Unity Spark / ForgeView Project Bridge
Project: ${project.name} (${project.entities.length} entities, ${project.materials.length} materials)
MCP Schema Endpoint: ${typeof window !== 'undefined' ? window.location.origin : ''}/api/mcp/schema

## Available Tools
- POST /api/spark/prompt-game { prompt, targetEntityId, activeScene }
- POST /api/spark/generate-sfx { prompt, category }
- POST /api/ai/generate-material { prompt }
- POST /api/ai/generate-logic { prompt, entities, materials }

## Current Scene Entities
${project.entities.map((e) => `- ${e.id}: ${e.name} (${e.kind}) @ [${e.transform.position.join(', ')}]`).join('\n')}`;

  return (
    <section className="space-y-4">
      {/* Studio Header Bar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#2563EB] shrink-0" />
            <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] truncate">
              {isAr ? 'استوديو Unity Spark السحابي' : 'Unity Spark Studio'}
            </h1>
          </div>
          <p className="text-[11px] text-[#5B6472] mt-0.5 truncate">
            {isAr
              ? 'توليد الألعاب بالأوامر · التعديل المكاني المباشر · مؤثرات SFX · WebGPU / WGSL · متجر الأصول · التعاون الفوري'
              : 'Prompt-to-Game · Point & Prompt Spatial Edits · Procedural SFX · WebGPU Shaders · Asset Credits · Co-Op & Play'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
          {(
            [
              ['studio', isAr ? 'الاستوديو الفوري' : 'Prompt & Play', Wand2],
              ['audio', isAr ? 'الصوت و SFX' : 'Audio & SFX', Volume2],
              ['webgpu', 'WebGPU / WGSL', Code2],
              ['assets', isAr ? 'الأصول والحقوق' : 'Assets & Credits', Package],
              ['collab', isAr ? 'التعاون والوكلاء' : 'Co-Op & Agents', Users],
              ['publish', isAr ? 'نشر Spark' : 'Unity Play', Globe],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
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

      {sparkError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
          {sparkError}
        </div>
      )}
      {sparkNotice && (
        <div className="rounded-lg bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs text-[#1E3A8A] flex items-center justify-between gap-2">
          <span>{sparkNotice}</span>
          <button
            type="button"
            onClick={() => setSparkNotice('')}
            className="text-[11px] font-semibold text-[#2563EB] hover:underline shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 1) PROMPT & PLAY STUDIO (Prompt-to-Game + Spatial Point & Prompt + Instant Playtest) */}
      {subTab === 'studio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Prompt Composer + Spatial Target + Iteration History */}
          <div className="lg:col-span-5 rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111827]">
                {isAr ? 'توليد وتعديل اللعبة بالأوامر' : 'Prompt-to-Game Composer'}
              </span>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="px-2 py-1 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-[11px] text-[#374151]"
              >
                <option value="3D Action Adventure">3D Action Adventure</option>
                <option value="Sci-Fi Shooter">Sci-Fi Shooter</option>
                <option value="Fantasy Dungeon">Fantasy Dungeon</option>
                <option value="Parkour Obby">Parkour Obby</option>
                <option value="Vehicle Sandbox">Vehicle Sandbox</option>
              </select>
            </div>

            {/* Spatial Target Lock Banner (Point & Prompt) */}
            <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] px-3 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Crosshair className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#111827] truncate">
                    {targetEntity
                      ? `${isAr ? 'مستهدف مكانياً:' : 'Point & Prompt Target:'} ${targetEntity.name}`
                      : isAr
                        ? 'الهدف: المشهد بالكامل (انقر على مجسم بالمعاينة لتحديده)'
                        : 'Target: Whole Scene (click any 3D object to highlight)'}
                  </div>
                </div>
              </div>
              {targetEntity && (
                <button
                  type="button"
                  onClick={() => setTargetEntityId(null)}
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline shrink-0 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>

            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                targetEntity
                  ? `Describe changes for "${targetEntity.name}" (e.g. Move it higher, speed up patrol, or surround it with collectible coins)...`
                  : 'Describe your game world, lighting, enemies, obstacles, and mechanics...'
              }
              className="w-full px-3 py-2.5 rounded-lg border border-[#D8DCE3] text-xs sm:text-sm outline-none focus:border-[#2563EB] resize-none"
            />

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={generating || !prompt.trim()}
                onClick={() => void handleRunSparkPrompt()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>
                  {generating
                    ? isAr
                      ? 'جاري البناء بالذكاء...'
                      : 'Synthesizing World...'
                    : targetEntity
                      ? isAr
                        ? 'تعديل العنصر المحدد'
                        : 'Apply Spatial Edit'
                      : isAr
                        ? 'بناء / تحديث اللعبة'
                        : 'Generate in Spark'}
                </span>
              </button>
              <button
                type="button"
                disabled={undoSnapshotsRef.current.length === 0}
                onClick={handleRevertIteration}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#374151] cursor-pointer disabled:opacity-40 whitespace-nowrap"
                title="Revert last Spark prompt"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Revert</span>
              </button>
            </div>

            {/* 1-Click Spark Starter Worlds */}
            <div className="space-y-1.5 pt-1 border-t border-[#ECEEF2]">
              <div className="text-[11px] font-semibold text-[#5B6472]">
                {isAr ? 'قوالب Unity Spark الفورية' : 'Spark Starter Worlds'}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SPARK_STARTER_PROMPTS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={generating}
                    onClick={() => {
                      setGenre(sp.genre);
                      setPrompt(sp.prompt);
                      void handleRunSparkPrompt(sp.prompt);
                    }}
                    className="text-left px-2.5 py-2 rounded-lg bg-[#F8F9FB] hover:bg-[#EFF6FF] border border-[#E2E5EA] hover:border-[#93C5FD] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <div className="text-[11px] font-semibold text-[#111827] truncate">{sp.label}</div>
                    <div className="text-[10px] text-[#5B6472] truncate">{sp.genre}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Iteration Timeline */}
            <div className="flex-1 min-h-[110px] pt-2 border-t border-[#ECEEF2] space-y-1.5 overflow-y-auto max-h-[170px]">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#5B6472]">
                <span>{isAr ? 'سجل التعديلات' : 'Spark Iteration History'}</span>
                <span className="font-code tabular-nums">{iterations.length}</span>
              </div>
              {iterations.length === 0 ? (
                <p className="text-[11px] text-[#6B7280]">
                  Prompts applied in Spark appear here with entity and logic deltas.
                </p>
              ) : (
                iterations.map((it) => (
                  <div key={it.id} className="px-2.5 py-2 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] text-[11px]">
                    <div className="flex items-center justify-between text-[#111827] font-medium gap-2">
                      <span className="truncate">{it.summary}</span>
                      <span className="font-code text-[10px] text-[#6B7280] shrink-0">{it.timestamp}</span>
                    </div>
                    <div className="text-[10px] text-[#5B6472] font-code mt-0.5 tabular-nums">
                      +{it.addedEntities} entities · +{it.addedMaterials} mats · +{it.addedRules} rules
                      {it.targetEntityLabel ? ` · Target: ${it.targetEntityLabel}` : ''}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right: Live 3D Spark Viewport + Instant Playtest Controls */}
          <div className="lg:col-span-7 rounded-xl bg-white border border-[#E2E5EA] p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[#5B6472]">
                <span className="font-semibold text-[#111827]">
                  {isAr ? 'معاينة واختبار Spark' : 'Spark Live Viewport'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-code tabular-nums">{project.entities.length} objects</span>
                <span aria-hidden="true">·</span>
                <span>{webgpuInfo.supported ? 'WebGPU Ready' : 'WebGL2 Engine'}</span>
              </div>

              <div className="flex items-center gap-2">
                {playtestActive && (
                  <span className="font-code tabular-nums text-xs font-semibold text-[#111827] px-2">
                    Score: {playtestScore}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setPlaytestActive((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    playtestActive
                      ? 'bg-[#111827] text-white'
                      : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                  }`}
                >
                  {playtestActive ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{playtestActive ? 'Stop Playtest' : 'Instant Playtest'}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenEditor}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F4F5F7] hover:bg-[#E7EAEE] border border-[#E2E5EA] text-xs font-medium text-[#111827] cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                  <span>{isAr ? 'فتح في المحرر' : 'Open 3D Editor'}</span>
                </button>
              </div>
            </div>

            <div className="relative flex-1 min-h-[420px]">
              <SparkLiveSceneCanvas
                project={project}
                selectedTargetId={targetEntityId}
                playtestActive={playtestActive}
                onSelectTarget={setTargetEntityId}
                onPlaytestScoreChange={setPlaytestScore}
              />
              <div className="pointer-events-none absolute bottom-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-[#0F172A]/75 text-white text-[11px] backdrop-blur-sm border border-white/10">
                {playtestActive
                  ? 'WASD / Arrows Move · Space Jump · E Laser SFX · Walk into Coins'
                  : 'Drag to Orbit · Scroll to Zoom · Click any 3D object to lock Point & Prompt'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2) AUDIO & SFX SYNTHESIZER */}
      {subTab === 'audio' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <aside className="lg:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="text-xs font-semibold text-[#111827]">
              {isAr ? 'توليد مؤثر صوتي بالأمر' : 'Prompt-to-SFX Generator'}
            </div>
            <textarea
              rows={2}
              value={sfxPrompt}
              onChange={(e) => setSfxPrompt(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs outline-none focus:border-[#2563EB]"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={sfxCategory}
                onChange={(e) => setSfxCategory(e.target.value as SparkSfxCategory)}
                className="px-2 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
              >
                <option value="weapon">Weapon / Laser</option>
                <option value="pickup">Coin / Pickup</option>
                <option value="impact">Impact / Boom</option>
                <option value="jump">Jump / Thruster</option>
                <option value="ui">UI Click</option>
                <option value="ambient">Ambient Hum</option>
              </select>
              <button
                type="button"
                disabled={sfxBusy}
                onClick={() => void handleGenerateSfx()}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {sfxBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Synthesize</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[#ECEEF2] space-y-1.5 max-h-[300px] overflow-y-auto">
              <div className="text-[11px] font-semibold text-[#5B6472]">Project Sound Bank ({sfxList.length})</div>
              {sfxList.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveSfxId(item.id);
                    playSparkSfx(item);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                    activeSfx.id === item.id
                      ? 'bg-[#EFF6FF] border-[#2563EB]'
                      : 'bg-[#F8F9FB] border-[#E2E5EA] hover:bg-[#F1F5F9]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111827] truncate">{item.name}</span>
                    <span className="font-code text-[10px] text-[#5B6472] shrink-0">
                      {item.durationSec.toFixed(2)}s
                    </span>
                  </div>
                  <div className="text-[10.5px] text-[#5B6472] mt-0.5">
                    {item.category} · {item.waveform} · Bind: {item.binding}
                  </div>
                </button>
              ))}
            </div>
          </aside>

          {activeSfx && (
            <div className="lg:col-span-8 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#ECEEF2]">
                <div>
                  <h2 className="text-sm font-semibold text-[#111827]">{activeSfx.name}</h2>
                  <p className="text-[11px] text-[#5B6472]">{activeSfx.prompt}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playSparkSfx(activeSfx);
                      setPlayingBars(true);
                      window.setTimeout(() => setPlayingBars(false), Math.round(activeSfx.durationSec * 1000) + 120);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Play Sound</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportSparkSfxWav(activeSfx)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download .WAV</span>
                  </button>
                </div>
              </div>

              {/* Waveform Envelope Visualizer */}
              <div className="h-24 rounded-lg bg-[#0F172A] px-4 flex items-center justify-between gap-1">
                {Array.from({ length: 32 }).map((_, i) => {
                  const t = i / 31;
                  const env =
                    t < 0.15
                      ? t / 0.15
                      : Math.max(0.08, 1 - (t - 0.15) * (0.65 + activeSfx.noiseMix * 0.35));
                  const h = Math.round(env * (playingBars ? 88 : 68));
                  return (
                    <div
                      key={i}
                      style={{ height: `${h}%` }}
                      className={`flex-1 rounded-sm transition-all duration-150 ${
                        playingBars ? 'bg-[#38BDF8]' : 'bg-[#2563EB]/75'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">Oscillator Waveform</span>
                  <select
                    value={activeSfx.waveform}
                    onChange={(e) =>
                      setSfxList((prev) =>
                        prev.map((x) => (x.id === activeSfx.id ? { ...x, waveform: e.target.value as SparkWaveform } : x))
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                  >
                    <option value="sine">Sine</option>
                    <option value="triangle">Triangle</option>
                    <option value="sawtooth">Sawtooth</option>
                    <option value="square">Square</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">Filter Mode</span>
                  <select
                    value={activeSfx.filterType}
                    onChange={(e) =>
                      setSfxList((prev) =>
                        prev.map((x) =>
                          x.id === activeSfx.id ? { ...x, filterType: e.target.value as SparkFilterType } : x
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                  >
                    <option value="lowpass">Lowpass</option>
                    <option value="bandpass">Bandpass</option>
                    <option value="highpass">Highpass</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#5B6472]">Bind to Game Trigger</span>
                  <select
                    value={activeSfx.binding}
                    onChange={(e) =>
                      setSfxList((prev) =>
                        prev.map((x) =>
                          x.id === activeSfx.id ? { ...x, binding: e.target.value as SparkSfxBinding } : x
                        )
                      )
                    }
                    className="w-full px-2.5 py-1.5 rounded-md bg-[#F4F5F7] border border-[#E2E5EA] text-xs"
                  >
                    <option value="none">Unbound (Manual)</option>
                    <option value="on_play_start">On Play Mode Start</option>
                    <option value="on_collect">On Coin Pickup</option>
                    <option value="on_key_press">On Action Key (E / F)</option>
                    <option value="on_entity_click">On Entity Click</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                {(
                  [
                    ['freqStart', 'Start Pitch (Hz)', 40, 2200, 10],
                    ['freqEnd', 'End Pitch (Hz)', 30, 2200, 10],
                    ['durationSec', 'Duration (sec)', 0.08, 2.2, 0.02],
                    ['noiseMix', 'Noise Grit', 0, 1, 0.02],
                    ['filterFreq', 'Filter Cutoff (Hz)', 120, 6000, 20],
                    ['delayMix', 'Echo / Reverb', 0, 0.6, 0.02],
                  ] as const
                ).map(([key, label, min, max, step]) => (
                  <label key={key} className="space-y-1 block">
                    <div className="flex justify-between text-[11px] text-[#5B6472]">
                      <span>{label}</span>
                      <span className="font-code tabular-nums">{Number(activeSfx[key]).toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={activeSfx[key]}
                      onChange={(e) =>
                        setSfxList((prev) =>
                          prev.map((x) => (x.id === activeSfx.id ? { ...x, [key]: Number(e.target.value) } : x))
                        )
                      }
                      className="studio-slider w-full"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3) WEBGPU & WGSL SHADERS */}
      {subTab === 'webgpu' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3.5">
            <div className="pb-2.5 border-b border-[#ECEEF2] flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111827]">WebGPU Graphics Runtime</span>
              <span className="font-code text-[11px] text-[#2563EB] truncate">{webgpuInfo.adapterName}</span>
            </div>

            <SparkWgslShaderCanvas config={wgslConfig} />

            <div className="grid grid-cols-5 gap-1">
              {(
                [
                  ['hologram', 'Holo'],
                  ['toon', 'Toon'],
                  ['plasma', 'Plasma'],
                  ['cyber_grid', 'Grid'],
                  ['fresnel', 'Rim'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setWgslConfig((p) => ({ ...p, preset: id }))}
                  className={`py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    wgslConfig.preset === id
                      ? 'bg-[#2563EB] text-white font-semibold'
                      : 'bg-[#F4F5F7] text-[#374151] hover:bg-[#E7EAEE]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Primary Color</span>
                <input
                  type="color"
                  value={wgslConfig.primaryColor}
                  onChange={(e) => setWgslConfig((p) => ({ ...p, primaryColor: e.target.value }))}
                  className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[#5B6472]">Fresnel / Accent</span>
                <input
                  type="color"
                  value={wgslConfig.accentColor}
                  onChange={(e) => setWgslConfig((p) => ({ ...p, accentColor: e.target.value }))}
                  className="w-full h-8 rounded border border-[#E2E5EA] cursor-pointer"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#5B6472]">
                  <span>Pulse Speed</span>
                  <span className="font-code tabular-nums">{wgslConfig.pulseSpeed.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={8}
                  step={0.2}
                  value={wgslConfig.pulseSpeed}
                  onChange={(e) => setWgslConfig((p) => ({ ...p, pulseSpeed: Number(e.target.value) }))}
                  className="studio-slider w-full"
                />
              </label>
              <label className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#5B6472]">
                  <span>Fresnel Rim</span>
                  <span className="font-code tabular-nums">{wgslConfig.fresnelPower.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={6}
                  step={0.1}
                  value={wgslConfig.fresnelPower}
                  onChange={(e) => setWgslConfig((p) => ({ ...p, fresnelPower: Number(e.target.value) }))}
                  className="studio-slider w-full"
                />
              </label>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-xl bg-white border border-[#E2E5EA] overflow-hidden flex flex-col">
            <div className="px-4 py-3 bg-[#F8F9FB] border-b border-[#E2E5EA] flex items-center justify-between gap-2">
              <span className="font-code text-xs font-semibold text-[#111827]">
                spark_{wgslConfig.preset}.wgsl
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(wgslSource).catch(() => undefined);
                    setWgslCopied(true);
                    window.setTimeout(() => setWgslCopied(false), 1600);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D8DCE3] bg-white text-xs cursor-pointer"
                >
                  {wgslCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{wgslCopied ? 'Copied' : 'Copy WGSL'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(`spark_${wgslConfig.preset}.wgsl`, wgslSource, 'text/plain')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded bg-[#2563EB] text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export .wgsl</span>
                </button>
              </div>
            </div>
            <pre dir="ltr" className="flex-1 p-4 font-code text-xs leading-6 text-[#1F2937] bg-[#FCFDFF] overflow-auto max-h-[460px]">
              {wgslSource}
            </pre>
          </div>
        </div>
      )}

      {/* 4) UNITY ASSET STORE & ATTRIBUTION CREDITS */}
      {subTab === 'assets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1 bg-[#F0F2F5] p-1 rounded-lg">
                {(['All', 'Sci-Fi', 'Fantasy', 'Starter', 'Environment', 'FX'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setAssetFilter(cat)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      assetFilter === cat ? 'bg-white text-[#111827] shadow-sm font-semibold' : 'text-[#5B6472]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={assetQuery}
                onChange={(e) => setAssetQuery(e.target.value)}
                placeholder="Search Synty / Unity Asset Store packs..."
                className="px-3 py-1.5 rounded-lg border border-[#D8DCE3] text-xs w-full sm:w-64 outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredPacks.map((pack) => (
                <div
                  key={pack.id}
                  className="rounded-lg border border-[#E2E5EA] bg-[#FCFDFF] p-3.5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#111827]">{pack.title}</span>
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                        style={{ backgroundColor: pack.color }}
                      />
                    </div>
                    <div className="text-[11px] text-[#5B6472]">
                      {pack.creator} · {pack.category} · {pack.license}
                    </div>
                    <p className="text-xs text-[#374151] leading-relaxed pt-1">{pack.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSpawnAssetPack(pack)}
                    className="w-full py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
                  >
                    Add to Spark Scene
                  </button>
                </div>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#111827]">Creator Attribution Ledger</span>
              <span className="font-code text-xs text-[#5B6472] tabular-nums">{credits.length}</span>
            </div>
            <p className="text-[11px] text-[#5B6472]">
              Unity Spark automatically credits Asset Store creators, Synty Studios packs, and AI modules included in your build.
            </p>
            <div className="space-y-2 max-h-[380px] overflow-y-auto divide-y divide-[#ECEEF2]">
              {credits.map((c) => (
                <div key={c.id} className="pt-2 first:pt-0">
                  <div className="text-xs font-medium text-[#111827]">{c.assetTitle}</div>
                  <div className="text-[11px] text-[#5B6472]">
                    {c.creator} · {c.source} · {c.license}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* 5) CO-OP COLLABORATION & EXTERNAL CODING AGENTS */}
      {subTab === 'collab' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ECEEF2]">
              <div>
                <h2 className="text-sm font-semibold text-[#111827]">Real-Time Co-Op Building Space</h2>
                <p className="text-[11px] text-[#5B6472] font-code">
                  Room: {sessionId} · Sync Channel: BroadcastChannel Active
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const shareUrl = `${window.location.origin}?sparkSession=${sessionId}`;
                  await navigator.clipboard.writeText(shareUrl).catch(() => undefined);
                  channelRef.current?.postMessage({
                    kind: 'ping',
                    message: `${collabName} copied invite link (${sessionId})`,
                  });
                  setSparkNotice(`Copied co-op invite link for room ${sessionId}.`);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Invite Co-Builder</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={collabName}
                onChange={(e) => setCollabName(e.target.value)}
                placeholder="Your handle"
                className="px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs"
              />
              <input
                type="text"
                value={pinNote}
                onChange={(e) => setPinNote(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCollabPin()}
                placeholder={`Spatial note for ${targetEntity?.name ?? 'Scene Origin'}...`}
                className="sm:col-span-2 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs"
              />
            </div>

            <button
              type="button"
              onClick={addCollabPin}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111827] text-white text-xs font-semibold cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Drop Spatial Pin on {targetEntity?.name ?? 'Scene'}</span>
            </button>

            <div className="space-y-2 max-h-[220px] overflow-y-auto pt-1">
              {pins.map((pin) => (
                <div
                  key={pin.id}
                  className="px-3 py-2 rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-[#111827]">
                      {pin.author} · {pin.targetLabel} · <span className="font-code font-normal text-[#5B6472]">{pin.timestamp}</span>
                    </div>
                    <div className="text-[#374151] mt-0.5">{pin.note}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPins((prev) => prev.map((x) => (x.id === pin.id ? { ...x, resolved: !x.resolved } : x)))}
                    className="text-[11px] font-semibold text-[#2563EB] shrink-0 cursor-pointer"
                  >
                    {pin.resolved ? 'Reopen' : 'Resolve'}
                  </button>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[#ECEEF2] space-y-1">
              <div className="text-[11px] font-semibold text-[#5B6472]">Live Session Activity</div>
              {collabFeed.slice(0, 4).map((line, i) => (
                <div key={i} className="text-[11px] text-[#5B6472] font-code truncate">
                  {line}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#ECEEF2]">
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-[#2563EB]" />
                <h2 className="text-sm font-semibold text-[#111827]">Claude Code / Codex / MCP Bridge</h2>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard.writeText(claudeAgentPrompt).catch(() => undefined);
                  setAgentCopied('claude');
                  window.setTimeout(() => setAgentCopied(null), 1600);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D8DCE3] bg-white text-xs cursor-pointer"
              >
                {agentCopied === 'claude' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{agentCopied === 'claude' ? 'Copied' : 'Copy CLAUDE.md'}</span>
              </button>
            </div>
            <p className="text-xs text-[#5B6472]">
              Connect external agent workflows (Claude Code, OpenAI Codex, or Cursor) directly to your browser Spark project and live API endpoints.
            </p>
            <pre dir="ltr" className="p-3.5 rounded-lg bg-[#FCFDFF] border border-[#E2E5EA] font-code text-xs leading-6 text-[#1F2937] overflow-auto max-h-[340px]">
              {claudeAgentPrompt}
            </pre>
          </div>
        </div>
      )}

      {/* 6) PUBLISH TO UNITY PLAY & GOOGLE PLAYGROUND */}
      {subTab === 'publish' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Publish Spark Build</h2>
              <p className="text-xs text-[#5B6472] mt-0.5">
                Package your playable WebGPU / Three.js scene with embedded controls and automatic creator credits for Unity Play or Google Playground.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#5B6472]">Game Title</span>
                <input
                  type="text"
                  value={publishTitle}
                  onChange={(e) => setPublishTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] text-xs outline-none focus:border-[#2563EB]"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-medium text-[#5B6472]">Distribution Target</span>
                <select
                  value={publishTarget}
                  onChange={(e) => setPublishTarget(e.target.value as typeof publishTarget)}
                  className="w-full px-3 py-2 rounded-lg border border-[#D8DCE3] bg-white text-xs"
                >
                  <option value="unity_play">Unity Play (play.unity.com)</option>
                  <option value="google_playground">Google Playground (WebGPU)</option>
                  <option value="webgpu_bundle">Standalone Playable HTML5 Bundle</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1 text-center">
              <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-3">
                <div className="font-code text-base font-bold text-[#111827] tabular-nums">{project.entities.length}</div>
                <div className="text-[11px] text-[#5B6472]">Scene Objects</div>
              </div>
              <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-3">
                <div className="font-code text-base font-bold text-[#111827] tabular-nums">{sfxList.length}</div>
                <div className="text-[11px] text-[#5B6472]">Bound SFX</div>
              </div>
              <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-3">
                <div className="font-code text-base font-bold text-[#111827] tabular-nums">{credits.length}</div>
                <div className="text-[11px] text-[#5B6472]">Credited Packs</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  const html = buildSparkPlayableHtml(project, credits, publishTitle);
                  const slug = (publishTitle || project.name).toLowerCase().replace(/[^a-z0-9]+/g, '-');
                  downloadTextFile(`${slug || 'unity-spark'}-playable.html`, html, 'text/html');
                  setPublishedUrl(
                    publishTarget === 'google_playground'
                      ? `https://playground.withgoogle.com/spark/${slug}-${project.id.slice(0, 6)}`
                      : `https://play.unity.com/spark/${slug}-${project.id.slice(0, 6)}`
                  );
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Build &amp; Export Playable Game (.html)</span>
              </button>
            </div>

            {publishedUrl && (
              <div className="rounded-lg bg-[#F8F9FB] border border-[#E2E5EA] p-3 space-y-1">
                <div className="text-[11px] font-semibold text-[#111827]">Shareable Build Slug Prepared</div>
                <div className="font-code text-xs text-[#2563EB] break-all">{publishedUrl}</div>
              </div>
            )}
          </div>

          <aside className="lg:col-span-5 rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-2.5">
            <div className="text-xs font-semibold text-[#111827]">Pre-Publish Attribution Summary</div>
            <div className="space-y-2 max-h-[300px] overflow-y-auto divide-y divide-[#ECEEF2]">
              {credits.map((c) => (
                <div key={c.id} className="pt-2 first:pt-0 text-xs">
                  <div className="font-medium text-[#111827]">{c.assetTitle}</div>
                  <div className="text-[11px] text-[#5B6472]">
                    {c.creator} · {c.license}
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
