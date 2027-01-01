import 'dotenv/config';
import http from 'http';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { attachBattleRoyaleServer } from './server/battleRoyaleServer';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-helium';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getErrorStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const anyErr = err as { status?: number; code?: number };
    if (typeof anyErr.status === 'number' && anyErr.status >= 400 && anyErr.status < 600) {
      return anyErr.status;
    }
    if (typeof anyErr.code === 'number' && anyErr.code >= 400 && anyErr.code < 600) {
      return anyErr.code;
    }
  }
  return 500;
}

function formatErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return 'Please check your GEMINI_API_KEY in Settings > Secrets.';
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return 'Gemini API quota reached. Check Settings > Secrets for billing or try again shortly.';
  }
  return msg || 'AI request failed.';
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // 1) Scene-aware AI Assistant (Ask / Plan / Agent modes)
  app.post('/api/ai/assistant', async (req: Request, res: Response) => {
    try {
      const { prompt, mode, sceneContext, language } = req.body as {
        prompt?: string;
        mode?: 'ask' | 'plan' | 'agent';
        sceneContext?: unknown;
        language?: 'en' | 'ar';
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const ai = getAiClient();
      const langHint = language === 'ar' ? 'Reply clearly in Arabic.' : 'Reply clearly in English.';
      const contextStr = JSON.stringify(sceneContext ?? {}).slice(0, 6000);

      if (mode === 'agent') {
        const interaction = await ai.interactions.create({
          model: MODEL,
          system_instruction: `You are ForgeView's scene-aware 3D game development Agent (inspired by Unity AI Open Beta Agent mode).
Inspect the active scene JSON carefully and propose concrete, minimal scene actions that fulfill the user's request.
Valid action types:
- "add_character": params { name, archetype ("explorer"|"knight"|"robot"), role ("player"|"npc"|"enemy"), x, y, z, color }
- "add_prop": params { name, propKind ("crate"|"platform"|"wall"|"pillar"|"arch"|"tree"|"rock"|"coin"|"pavilion"|"vehicle"), x, y, z, collectible }
- "add_light": params { name, lightKind ("directional"|"point"|"spot"), color, intensity, x, y, z }
- "add_camera": params { name, cameraMode ("perspective"|"follow"|"overview"), fov, x, y, z }
- "add_material": params { name, baseColor, roughness, metalness, clearcoat, emissive, emissiveIntensity }
- "delete_entity": params { targetId }
Always keep coordinates grounded near the arena (-6 to +6 on X/Z, y=0 for grounded characters/props, y=3..6 for lights/cameras). ${langHint}`,
          input: `Active Scene Context:\n${contextStr}\n\nUser Request:\n${prompt.trim()}`,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                reply: { type: 'string', description: 'Concise summary of the proposed edits.' },
                actions: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      type: { type: 'string' },
                      summary: { type: 'string' },
                      name: { type: 'string' },
                      archetype: { type: 'string' },
                      role: { type: 'string' },
                      propKind: { type: 'string' },
                      lightKind: { type: 'string' },
                      cameraMode: { type: 'string' },
                      targetId: { type: 'string' },
                      color: { type: 'string' },
                      baseColor: { type: 'string' },
                      emissive: { type: 'string' },
                      emissiveIntensity: { type: 'number' },
                      roughness: { type: 'number' },
                      metalness: { type: 'number' },
                      clearcoat: { type: 'number' },
                      intensity: { type: 'number' },
                      fov: { type: 'number' },
                      collectible: { type: 'boolean' },
                      x: { type: 'number' },
                      y: { type: 'number' },
                      z: { type: 'number' },
                    },
                    required: ['type', 'summary'],
                  },
                },
              },
              required: ['reply', 'actions'],
            },
          },
        });

        const raw = interaction.output_text?.trim() || '{"reply":"No actions generated.","actions":[]}';
        const parsed = JSON.parse(raw) as { reply?: string; actions?: unknown[] };
        res.json({
          mode: 'agent',
          reply: parsed.reply ?? '',
          actions: Array.isArray(parsed.actions) ? parsed.actions : [],
        });
        return;
      }

      const modeInstr =
        mode === 'plan'
          ? 'Produce a concise numbered step-by-step implementation plan covering scene setup, lighting/materials, gameplay logic, and performance/export checks.'
          : 'Answer concisely and practically, referencing exact entity names, materials, and logic rules from the active scene when relevant.';

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `You are ForgeView's scene-aware 3D game development Assistant. It supports exporting to Rust/Bevy 0.14, Unity 6 (C#), and Unreal Engine 5.4 (C++). ${modeInstr} ${langHint}`,
        input: `Active Scene Context:\n${contextStr}\n\nUser Question:\n${prompt.trim()}`,
        store: false,
      });

      res.json({
        mode: mode ?? 'ask',
        reply: interaction.output_text?.trim() ?? '',
        actions: [],
      });
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: formatErrorMessage(err) });
    }
  });

  // 2) AI PBR Material Generator
  app.post('/api/ai/generate-material', async (req: Request, res: Response) => {
    try {
      const { prompt } = req.body as { prompt?: string };
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Describe the material you want to generate.' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction:
          'Generate physically based rendering (PBR) material parameters matching the user description. Use valid 6-digit hex colors (#RRGGBB). Roughness, metalness, clearcoat, and opacity must be between 0 and 1. Emissive intensity between 0 and 2.',
        input: prompt.trim(),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              baseColor: { type: 'string' },
              emissive: { type: 'string' },
              emissiveIntensity: { type: 'number' },
              roughness: { type: 'number' },
              metalness: { type: 'number' },
              clearcoat: { type: 'number' },
              opacity: { type: 'number' },
            },
            required: [
              'name',
              'baseColor',
              'emissive',
              'emissiveIntensity',
              'roughness',
              'metalness',
              'clearcoat',
              'opacity',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      res.json({ material: JSON.parse(raw) });
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: formatErrorMessage(err) });
    }
  });

  // 3) AI Visual Logic Rule Generator
  app.post('/api/ai/generate-logic', async (req: Request, res: Response) => {
    try {
      const { prompt, entities, materials } = req.body as {
        prompt?: string;
        entities?: { id: string; name: string; kind: string }[];
        materials?: { id: string; name: string }[];
      };
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Describe the gameplay logic rule.' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `Convert the user's gameplay request into a ForgeView visual logic rule JSON object.
Valid trigger values: "on_play_start", "on_key_press", "on_entity_click", "on_collect".
For triggerParam on "on_key_press", pick one of "KeyL", "KeyE", "KeyF", "Space".
Valid action values: "toggle_light", "set_material", "switch_camera", "destroy_entity", "toggle_visibility", "move_entity_up", "add_score", "show_message".
Prefer matching real IDs from the provided entities and materials.`,
        input: `Entities: ${JSON.stringify(entities ?? [])}\nMaterials: ${JSON.stringify(materials ?? [])}\n\nRequest: ${prompt.trim()}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              trigger: { type: 'string' },
              triggerParam: { type: 'string' },
              action: { type: 'string' },
              targetEntityId: { type: 'string' },
              actionValue: { type: 'string' },
            },
            required: ['name', 'trigger', 'triggerParam', 'action', 'targetEntityId', 'actionValue'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      res.json({ rule: JSON.parse(raw) });
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: formatErrorMessage(err) });
    }
  });

  // 4) Unity Spark: Prompt-to-Game & Spatial Point-and-Prompt generator
  app.post('/api/spark/prompt-game', async (req: Request, res: Response) => {
    try {
      const { prompt, targetEntityId, genre, activeScene, language } = req.body as {
        prompt?: string;
        targetEntityId?: string | null;
        genre?: string;
        activeScene?: unknown;
        language?: 'en' | 'ar';
      };

      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Prompt is required.' });
        return;
      }

      const ai = getAiClient();
      const langHint = language === 'ar' ? 'Write title and summary clearly in Arabic.' : 'Write title and summary clearly in English.';
      const targetHint = targetEntityId
        ? `The user explicitly highlighted/pinned entity ID "${targetEntityId}" for spatial point-and-prompt editing. Focus changes around or directly modifying "${targetEntityId}" whenever appropriate.`
        : 'Build or expand the full 3D playable scene based on the user prompt.';
      const sceneSnippet = JSON.stringify(activeScene ?? {}).slice(0, 6000);

      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `You are Unity Spark, an AI-native browser 3D game creation engine running on WebGPU.
Generate structured, immediately playable 3D scene deltas from natural language prompts.
Rules:
- Keep grounded entities within X/Z in [-8, 8] and Y=0 (or Y=1..3 for floating collectibles, Y=4..8 for lights/cameras).
- Valid character archetypes: "explorer" | "knight" | "robot". Valid roles: "player" | "npc" | "enemy".
- Valid propKind: "crate" | "platform" | "wall" | "pillar" | "arch" | "tree" | "rock" | "coin" | "pavilion" | "vehicle".
- Valid lightKind: "directional" | "point" | "spot". Valid cameraMode: "perspective" | "follow" | "overview".
- Valid wgslPreset: "hologram" | "toon" | "plasma" | "cyber_grid" | "fresnel".
- Valid logic triggers: "on_play_start" | "on_key_press" | "on_entity_click" | "on_collect".
- Valid logic actions: "toggle_light" | "set_material" | "switch_camera" | "destroy_entity" | "toggle_visibility" | "move_entity_up" | "add_score" | "show_message".
- Suggest 1-3 matching sound effects (category: "weapon"|"pickup"|"impact"|"jump"|"ui"|"ambient", binding: "on_play_start"|"on_collect"|"on_key_press"|"on_entity_click").
- Use valid 6-digit hex colors (#RRGGBB). ${targetHint} ${langHint}`,
        input: `Genre Focus: ${genre || '3D Action/Adventure'}\nActive Scene:\n${sceneSnippet}\n\nSpark Prompt:\n${prompt.trim()}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              summary: { type: 'string' },
              skyColor: { type: 'string' },
              groundColor: { type: 'string' },
              fogDensity: { type: 'number' },
              ambientIntensity: { type: 'number' },
              wgslPreset: { type: 'string' },
              materialsToAdd: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    baseColor: { type: 'string' },
                    emissive: { type: 'string' },
                    emissiveIntensity: { type: 'number' },
                    roughness: { type: 'number' },
                    metalness: { type: 'number' },
                  },
                  required: ['name', 'baseColor'],
                },
              },
              entitiesToAdd: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    kind: { type: 'string' },
                    name: { type: 'string' },
                    archetype: { type: 'string' },
                    role: { type: 'string' },
                    propKind: { type: 'string' },
                    lightKind: { type: 'string' },
                    cameraMode: { type: 'string' },
                    color: { type: 'string' },
                    intensity: { type: 'number' },
                    fov: { type: 'number' },
                    collectible: { type: 'boolean' },
                    scoreValue: { type: 'number' },
                    patrol: { type: 'boolean' },
                    position: { type: 'array', items: { type: 'number' } },
                    scale: { type: 'array', items: { type: 'number' } },
                  },
                  required: ['kind', 'name'],
                },
              },
              entitiesToModify: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    targetId: { type: 'string' },
                    name: { type: 'string' },
                    position: { type: 'array', items: { type: 'number' } },
                    scale: { type: 'array', items: { type: 'number' } },
                    color: { type: 'string' },
                    patrol: { type: 'boolean' },
                    moveSpeed: { type: 'number' },
                    collectible: { type: 'boolean' },
                    scoreValue: { type: 'number' },
                    intensity: { type: 'number' },
                  },
                  required: ['targetId'],
                },
              },
              logicRulesToAdd: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    trigger: { type: 'string' },
                    triggerParam: { type: 'string' },
                    action: { type: 'string' },
                    targetEntityId: { type: 'string' },
                    actionValue: { type: 'string' },
                  },
                  required: ['name', 'trigger', 'action'],
                },
              },
              suggestedSfx: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    category: { type: 'string' },
                    prompt: { type: 'string' },
                    binding: { type: 'string' },
                  },
                  required: ['name', 'category', 'prompt', 'binding'],
                },
              },
            },
            required: ['title', 'summary'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{"title":"Spark Update","summary":"Scene updated."}';
      res.json({ patch: JSON.parse(raw) });
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: formatErrorMessage(err) });
    }
  });

  // 5) Unity Spark: Prompt-to-SFX Acoustic Synthesizer Generator
  app.post('/api/spark/generate-sfx', async (req: Request, res: Response) => {
    try {
      const { prompt, category } = req.body as { prompt?: string; category?: string };
      if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        res.status(400).json({ error: 'Describe the sound effect to synthesize.' });
        return;
      }

      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: MODEL,
        system_instruction: `Design procedural Web Audio API synthesizer parameters for a game sound effect matching the prompt.
Ranges:
- waveform: "sine" | "square" | "sawtooth" | "triangle"
- category: "weapon" | "pickup" | "impact" | "jump" | "ui" | "ambient"
- filterType: "lowpass" | "highpass" | "bandpass"
- freqStart: 40..2400 Hz
- freqEnd: 30..2800 Hz
- durationSec: 0.08..2.5
- attackSec: 0.005..0.4
- decaySec: 0.05..2.0
- noiseMix: 0..1
- filterFreq: 120..8000 Hz
- delayMix: 0..0.6
- gain: 0.15..0.9`,
        input: `Category hint: ${category || 'auto'}\nSound description: ${prompt.trim()}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              category: { type: 'string' },
              waveform: { type: 'string' },
              freqStart: { type: 'number' },
              freqEnd: { type: 'number' },
              durationSec: { type: 'number' },
              attackSec: { type: 'number' },
              decaySec: { type: 'number' },
              noiseMix: { type: 'number' },
              filterType: { type: 'string' },
              filterFreq: { type: 'number' },
              delayMix: { type: 'number' },
              gain: { type: 'number' },
            },
            required: [
              'name',
              'category',
              'waveform',
              'freqStart',
              'freqEnd',
              'durationSec',
              'attackSec',
              'decaySec',
              'noiseMix',
              'filterType',
              'filterFreq',
              'delayMix',
              'gain',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      res.json({ sfx: JSON.parse(raw) });
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: formatErrorMessage(err) });
    }
  });

  // 6) MCP Server Schema endpoint
  app.get('/api/mcp/schema', (_req: Request, res: Response) => {
    res.json({
      server: 'forgeview-spark-mcp',
      version: '1.1.0',
      transport: 'stdio / http',
      tools: [
        { name: 'scene_inspect', description: 'Return active 3D scene graph entities, materials, and rules.' },
        { name: 'spark_prompt_game', description: 'Generate or spatially edit playable 3D scenes via Unity Spark AI.' },
        { name: 'spark_generate_sfx', description: 'Synthesize procedural Web Audio SFX and export WAV assets.' },
        { name: 'entity_spawn', description: 'Spawn character, prop, light, or camera inside the 3D scene.' },
        { name: 'material_generate', description: 'Synthesize a PBR material asset via Gemini.' },
        { name: 'logic_add_rule', description: 'Attach a visual logic trigger-action rule to the project.' },
        { name: 'project_export', description: 'Generate Rust/Bevy 0.14, Unity 6 (C#), or Unreal 5.4 (C++) project.' },
      ],
    });
  });

  // 7) Live Web Search -> Event Character Spotlight generator (Google Search grounding)
  const ALLOWED_TIMEFRAMES = new Set(['day', 'week', 'month', 'quarter', 'half_year', 'year']);
  const ALLOWED_HEROES = new Set([
    'cup_red', 'mug_blue', 'chalice_gold', 'ink_knight', 'cyber_cup', 'shadow_cup',
    'donald_trump', 'barack_obama', 'emmanuel_macron',
    'michael_jackson', 'elvis_presley', 'madonna', 'cheb_khaled', 'cheb_mami', 'cheb_hasni',
    'cristiano_ronaldo', 'lionel_messi', 'michael_jordan',
    'albert_einstein', 'nikola_tesla', 'marie_curie',
    'batman', 'superman', 'mr_bean',
  ]);
  const ALLOWED_WEAPONS: Record<string, { label: string; labelAr: string; accent: string }> = {
    ai_chip: { label: 'AI Microchip', labelAr: 'رقاقات AI', accent: '#06B6D4' },
    precision_beacon: { label: 'Precision Beacon', labelAr: 'شعاع الإشارة الدقيقة', accent: '#F59E0B' },
    law_scroll: { label: 'Law Bill Scroll', labelAr: 'قانون / قرار رسمي', accent: '#B45309' },
    tariff_stamp: { label: 'Sanction Stamp', labelAr: 'ختم العقوبات', accent: '#DC2626' },
    soccer_ball: { label: 'Soccer Ball', labelAr: 'كرة القدم', accent: '#111827' },
    basketball: { label: 'Basketball', labelAr: 'كرة السلة', accent: '#EA580C' },
    banana_zap: { label: 'Banana Star', labelAr: 'نجمة الموز', accent: '#EAB308' },
    music_note: { label: 'Music Note', labelAr: 'نوتة موسيقية', accent: '#7C3AED' },
    golden_star: { label: 'Golden Star', labelAr: 'نجمة ذهبية', accent: '#D97706' },
    lightning_bolt: { label: 'Lightning Bolt', labelAr: 'صاعقة برق', accent: '#0284C7' },
    batarang: { label: 'Batarang', labelAr: 'خفاش دوّار', accent: '#1E293B' },
    heat_vision: { label: 'Heat Vision', labelAr: 'شعاع حراري', accent: '#DC2626' },
    teddy_toss: { label: 'Teddy Toss', labelAr: 'دبدوب طائر', accent: '#92400E' },
    formula_e: { label: 'Chalk Formula', labelAr: 'معادلة طباشير', accent: '#15803D' },
    radium_orb: { label: 'Radium Orb', labelAr: 'كرة راديوم مشعة', accent: '#10B981' },
  };
  const ALLOWED_VILLAINS: Record<string, { label: string; labelAr: string }> = {
    ai_chip_bots: { label: 'AI Chip Bots', labelAr: 'روبوتات الرقاقات الصينية' },
    radar_drones: { label: 'Coastal Radar Drones', labelAr: 'طائرات الرادار الساحلية' },
    dragon_envoys: { label: 'Cyber Lantern Dragons', labelAr: 'تنانين التقنية الصينية' },
    tariff_stamps: { label: 'Law & Sanction Stamps', labelAr: 'ملفات العقوبات والقوانين' },
    banana_army: { label: 'Banana Army', labelAr: 'جيش الموز' },
    rival_players: { label: 'Rival Team Players', labelAr: 'لاعبو الفرق الخصمة' },
    paparazzi_drones: { label: 'Paparazzi Drones', labelAr: 'كاميرات الباباراتزي' },
    vinyl_critics: { label: 'Vinyl Critics', labelAr: 'أسطوانات الفينيل' },
    meteor_rocks: { label: 'Flaming Meteors', labelAr: 'نيازك مشتعلة' },
    traffic_cones: { label: 'Traffic Cones', labelAr: 'أقماع المرور' },
    equation_gremlins: { label: 'Equation Gremlins', labelAr: 'عفاريت المعادلات' },
    debate_mics: { label: 'Bouncing Mics', labelAr: 'ميكروفونات قافزة' },
    hurdle_bots: { label: 'Hurdle Bots', labelAr: 'روبوتات الحواجز' },
  };
  const ALLOWED_OBSTACLES: Record<string, { label: string; labelAr: string }> = {
    sanction_walls: { label: 'Sanction & Law Walls', labelAr: 'جدران العقوبات والقوانين' },
    radar_barriers: { label: 'Harbor Signal Barriers', labelAr: 'حواجز الرادار الساحلية' },
    chip_wafers: { label: 'Silicon Chip Wafers', labelAr: 'شفرات الرقاقات الإلكترونية' },
    banana_peels: { label: 'Banana Peels', labelAr: 'قشور الموز' },
    goal_nets: { label: 'Goal Nets', labelAr: 'شباك المرمى' },
    basketball_hoops: { label: 'Basketball Hoops', labelAr: 'حلقات السلة' },
    stage_monitors: { label: 'Stage Speakers', labelAr: 'سماعات المسرح' },
    lab_coils: { label: 'Tesla Coils', labelAr: 'ملفات تيسلا' },
    comic_barriers: { label: 'Street Barriers', labelAr: 'حواجز الطريق' },
    meteor_spikes: { label: 'Meteor Crystals', labelAr: 'شظايا النيازك' },
    olympic_hurdles: { label: 'Track Hurdles', labelAr: 'حواجز المضمار' },
  };
  const ALLOWED_WORLDS: Record<string, { label: string; labelAr: string }> = {
    usa_china_split: { label: 'USA ↔ China Split World', labelAr: 'عالم أمريكا والصين' },
    island_harbor_clash: { label: 'Coastal Harbor Showdown', labelAr: 'عالم الميناء والجزيرة الساحلي' },
    banana_boulevard: { label: 'Banana Boulevard', labelAr: 'شارع الموز الكرتوني' },
    stadium_arena: { label: 'Grand Football Stadium', labelAr: 'ملعب كرة القدم العملاق' },
    basketball_court: { label: 'Pro Basketball Arena', labelAr: 'صالة كرة السلة' },
    concert_stage: { label: 'World Concert Stage', labelAr: 'مسرح الحفلات العالمي' },
    science_lab: { label: 'Electric Science Lab', labelAr: 'مختبر العلوم والكهرباء' },
    space_cosmos: { label: 'Deep Space Cosmos', labelAr: 'الفضاء الخارجي والنيازك' },
    gotham_night: { label: 'Midnight City Rooftops', labelAr: 'أسطح المدينة الليلية' },
    comedy_street: { label: 'Cartoon Street Chaos', labelAr: 'الشارع الكرتوني الطريف' },
    olympic_track: { label: 'Paris Track Stadium', labelAr: 'مضمار السباق الأولمبي' },
  };
  const ALLOWED_BOSSES: Record<string, { label: string; labelAr: string }> = {
    china_chip_titan: { label: 'Dragon Dynasty Chip Titan', labelAr: 'تنين الرقاقات الإمبراطوري' },
    iron_fortress_boss: { label: 'Iron Harbor Citadel Mech', labelAr: 'عملاق الحصن الساحلي' },
    banana_king_boss: { label: 'Giant Banana King', labelAr: 'ملك الموز العملاق' },
    goalkeeper_titan: { label: 'Steel Goalkeeper Colossus', labelAr: 'حارس المرمى الفولاذي' },
    hoop_titan_boss: { label: 'Dunk Arena Mech', labelAr: 'عملاق صالة السلة' },
    concert_amp_boss: { label: 'Golden Vinyl Maestro', labelAr: 'مايسترو الأسطوانة الذهبية' },
    asteroid_overlord: { label: 'Meteor Overlord', labelAr: 'سيد النيازك المشتعل' },
    quantum_sphinx_boss: { label: 'Quantum Coil Automaton', labelAr: 'عملاق المعادلات والكهرباء' },
    gotham_drone_boss: { label: 'Spotlight Sentinel', labelAr: 'حارس الأضواء الآلي' },
    traffic_cone_king: { label: 'Traffic Cone Juggernaut', labelAr: 'عملاق أقماع المرور' },
  };
  const ALLOWED_SOUNDS: Record<string, { label: string; labelAr: string }> = {
    tech_chip: { label: 'Cyber Microchip SFX', labelAr: 'أصوات الرقاقات الإلكترونية' },
    action_radar: { label: 'Radar & Sonar Action SFX', labelAr: 'أصوات الرادار والسونار' },
    law_gavel: { label: 'Gavel & Stamp SFX', labelAr: 'أصوات المطرقة والختم القانوني' },
    stadium_crowd: { label: 'Stadium & Whistle SFX', labelAr: 'أصوات الملعب والصافرة' },
    music_concert: { label: 'Concert Chime SFX', labelAr: 'أصوات النوتات والحفل' },
    comedy_slapstick: { label: 'Slapstick Cartoon SFX', labelAr: 'أصوات كرتونية طريفة' },
    space_epic: { label: 'Space Laser SFX', labelAr: 'أصوات الليزر والفضاء' },
    science_lab: { label: 'Tesla Lab SFX', labelAr: 'أصوات المختبر والكهرباء' },
  };
  const ALLOWED_SHOTS = new Set([
    'peashooter', 'spread', 'chaser', 'lobber', 'roundabout', 'laser_rail', 'plasma_mortar',
  ]);

  function decodeXmlEntities(text: string): string {
    return text
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;|&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, code) => {
        const num = Number(code);
        return Number.isFinite(num) ? String.fromCharCode(num) : '';
      })
      .trim();
  }

  function parseRssItems(xml: string, limit = 6): Array<{
    title: string;
    url: string;
    source: string;
    pubDate: string;
  }> {
    const items: Array<{ title: string; url: string; source: string; pubDate: string }> = [];
    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    let match: RegExpExecArray | null;
    while ((match = itemRegex.exec(xml)) !== null && items.length < limit) {
      const block = match[1];
      const titleRaw = block.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '';
      const linkRaw = block.match(/<link>([\s\S]*?)<\/link>/i)?.[1] ?? '';
      const sourceRaw = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i)?.[1] ?? '';
      const pubDateRaw = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i)?.[1] ?? '';

      const fullTitle = decodeXmlEntities(titleRaw);
      const url = decodeXmlEntities(linkRaw);
      const source = decodeXmlEntities(sourceRaw);
      const pubDate = decodeXmlEntities(pubDateRaw);

      if (!fullTitle || !/^https?:\/\//i.test(url)) continue;

      let cleanTitle = fullTitle;
      if (source && fullTitle.endsWith(` - ${source}`)) {
        cleanTitle = fullTitle.slice(0, fullTitle.length - source.length - 3).trim();
      } else {
        const dashIdx = fullTitle.lastIndexOf(' - ');
        if (dashIdx > 18) cleanTitle = fullTitle.slice(0, dashIdx).trim();
      }

      items.push({
        title: cleanTitle,
        url,
        source: source || 'News',
        pubDate,
      });
    }
    return items;
  }

  function mapHeadlineToEventTheme(headline: string, query: string): {
    heroStyle: string;
    weaponSkin: string;
    villainSkin: string;
    obstacleSkin: string;
    worldTheme: string;
    bossTheme: string;
    soundTheme: string;
    recommendedShot: string;
    customWorldLabel?: string;
    customWorldLabelAr?: string;
    customBossName?: string;
    customBossNameAr?: string;
    customWeaponLabel?: string;
    customWeaponLabelAr?: string;
    customVillainLabel?: string;
    customVillainLabelAr?: string;
    customObstacleLabel?: string;
    customObstacleLabelAr?: string;
  } {
    const t = `${headline} ${query}`.toLowerCase();
    const hasBanana = /banana|peel|موز|قشرة/.test(t);
    const hasChina = /china|chinese|beijing|taiwan|xi jinping|huawei|deepseek|الصين|صيني|بكين/.test(t);
    const hasCuba = /cuba|cuban|havana|كوبا|هافانا/.test(t);
    const hasMilitaryOrStrike = /strike|precision|military|missile|airspace|naval|fleet|carrier|radar|defense|pentagon|raid|forces|troops|attack|drone|bomb|ضرب|عسكري|صاروخ|رادار|بحري|دفاع|هجوم|جيش|أسطول|طائرة|غارة/.test(t);
    const hasChipOrLaw = /chip|semiconductor|microchip|nvidia|tsmc|ai |bill|law|act |sign |tariff|sanction|ban |export|رقاق|شريح|قانون|قرار|عقوب|تعريف|حظر/.test(t);
    const hasChip = /chip|semiconductor|microchip|nvidia|tsmc|ai |رقاق|شريح/.test(t);
    const hasLawOnly = /bill|law|act |sign |veto|congress|senate|tariff|sanction|قانون|قرار|عقوب|تعريف/.test(t);
    const hasUsaOrTrump = /trump|usa|u\.s\.|united states|america|washington|biden|obama|ترامب|أمريكا|امريكا|أوباما|اوباما|واشنطن/.test(t);

    const placePatterns: Array<{ re: RegExp; en: string; ar: string }> = [
      { re: /cuba|cuban|havana|كوبا|هافانا/, en: 'Cuba', ar: 'كوبا' },
      { re: /iran|tehran|إيران|ايران|طهران/, en: 'Iran', ar: 'إيران' },
      { re: /russia|moscow|kremlin|روسيا|موسكو/, en: 'Russia', ar: 'روسيا' },
      { re: /ukraine|kyiv|أوكرانيا|اوكرانيا|كييف/, en: 'Ukraine', ar: 'أوكرانيا' },
      { re: /venezuela|caracas|فنزويلا/, en: 'Venezuela', ar: 'فنزويلا' },
      { re: /korea|seoul|pyongyang|كوريا/, en: 'Korea', ar: 'كوريا' },
      { re: /japan|tokyo|اليابان|طوكيو/, en: 'Japan', ar: 'اليابان' },
      { re: /mexico|المكسيك/, en: 'Mexico', ar: 'المكسيك' },
      { re: /canada|كندا/, en: 'Canada', ar: 'كندا' },
      { re: /europe|eu |brussels|أوروبا|اوروبا/, en: 'Europe', ar: 'أوروبا' },
      { re: /france|paris|فرنسا|باريس/, en: 'France', ar: 'فرنسا' },
      { re: /uk |britain|london|بريطانيا|لندن/, en: 'Britain', ar: 'بريطانيا' },
      { re: /germany|berlin|ألمانيا|المانيا/, en: 'Germany', ar: 'ألمانيا' },
      { re: /india|delhi|الهند/, en: 'India', ar: 'الهند' },
      { re: /brazil|البرازيل/, en: 'Brazil', ar: 'البرازيل' },
      { re: /taiwan|تايوان/, en: 'Taiwan', ar: 'تايوان' },
      { re: /gaza|palestine|غزة|فلسطين/, en: 'Gaza', ar: 'غزة' },
      { re: /israel|إسرائيل|اسرائيل/, en: 'Israel', ar: 'إسرائيل' },
      { re: /saudi|riyadh|السعودية|الرياض/, en: 'Saudi Arabia', ar: 'السعودية' },
      { re: /egypt|cairo|مصر|القاهرة/, en: 'Egypt', ar: 'مصر' },
      { re: /morocco|المغرب/, en: 'Morocco', ar: 'المغرب' },
      { re: /algeria|الجزائر/, en: 'Algeria', ar: 'الجزائر' },
      { re: /greenland|جرينلاند/, en: 'Greenland', ar: 'جرينلاند' },
      { re: /panama|بنما/, en: 'Panama', ar: 'بنما' },
    ];
    const detectedPlace = placePatterns.find((p) => p.re.test(t));

    // 1. Coastal / Island / Military / Precision Strike / Radar showdowns (e.g. USA & Cuba)
    if (hasCuba || (hasMilitaryOrStrike && !hasChina)) {
      const targetEn = detectedPlace ? detectedPlace.en : 'Coastal Island';
      const targetAr = detectedPlace ? detectedPlace.ar : 'الجزيرة الساحلية';
      const heroStyle = /obama|أوباما|اوباما/.test(t)
        ? 'barack_obama'
        : /macron|ماكرون/.test(t)
          ? 'emmanuel_macron'
          : /trump|ترامب|u\.s\.|usa|america|أمريكا|امريكا/.test(t)
            ? 'donald_trump'
            : 'superman';
      return {
        heroStyle,
        weaponSkin: 'precision_beacon',
        villainSkin: 'radar_drones',
        obstacleSkin: 'radar_barriers',
        worldTheme: 'island_harbor_clash',
        bossTheme: 'iron_fortress_boss',
        soundTheme: 'action_radar',
        recommendedShot: 'laser_rail',
        customWorldLabel: hasUsaOrTrump ? `USA ↔ ${targetEn} Coastal Horizon` : `${targetEn} Coastal Horizon`,
        customWorldLabelAr: hasUsaOrTrump ? `أفق أمريكا و${targetAr} الساحلي` : `أفق ${targetAr} الساحلي`,
        customBossName: `${targetEn} Iron Harbor Citadel`,
        customBossNameAr: `عملاق حصن ${targetAr} الساحلي`,
        customWeaponLabel: /strike|precision|ضرب/.test(t) ? 'Precision Strike Beacon' : 'Signal Pulse Beacon',
        customWeaponLabelAr: /strike|precision|ضرب/.test(t) ? 'شعاع الضربة الدقيقة' : 'شعاع الإشارة الدقيقة',
        customVillainLabel: `${targetEn} Radar Drones`,
        customVillainLabelAr: `طائرات رادار ${targetAr}`,
        customObstacleLabel: 'Harbor Signal Barriers',
        customObstacleLabelAr: 'حواجز الرادار الساحلية',
      };
    }

    // 2. Geopolitics / USA-China AI chip / law / sanction showdowns
    if ((hasChina && (hasUsaOrTrump || hasChipOrLaw)) || (hasUsaOrTrump && hasChip)) {
      return {
        heroStyle: /obama|أوباما|اوباما/.test(t)
          ? 'barack_obama'
          : /macron|ماكرون/.test(t)
            ? 'emmanuel_macron'
            : 'donald_trump',
        weaponSkin: hasChip ? 'ai_chip' : 'law_scroll',
        villainSkin: hasChip ? 'ai_chip_bots' : 'tariff_stamps',
        obstacleSkin: 'sanction_walls',
        worldTheme: 'usa_china_split',
        bossTheme: 'china_chip_titan',
        soundTheme: hasChip ? 'tech_chip' : 'law_gavel',
        recommendedShot: 'laser_rail',
      };
    }
    if (hasLawOnly && hasUsaOrTrump) {
      const targetEn = detectedPlace ? detectedPlace.en : 'Capitol';
      const targetAr = detectedPlace ? detectedPlace.ar : 'الكابيتول';
      return {
        heroStyle: /obama|أوباما|اوباما/.test(t) ? 'barack_obama' : 'donald_trump',
        weaponSkin: /tariff|sanction|عقوب|تعريف/.test(t) ? 'tariff_stamp' : 'law_scroll',
        villainSkin: 'tariff_stamps',
        obstacleSkin: 'sanction_walls',
        worldTheme: hasChina ? 'usa_china_split' : detectedPlace ? 'island_harbor_clash' : 'gotham_night',
        bossTheme: hasChina ? 'china_chip_titan' : detectedPlace ? 'iron_fortress_boss' : 'gotham_drone_boss',
        soundTheme: 'law_gavel',
        recommendedShot: 'peashooter',
        customWorldLabel: hasChina ? undefined : `USA ↔ ${targetEn} Decree Arena`,
        customWorldLabelAr: hasChina ? undefined : `ساحة قرارات أمريكا و${targetAr}`,
        customBossName: hasChina ? undefined : `${targetEn} Policy Sentinel`,
        customBossNameAr: hasChina ? undefined : `حارس قرارات ${targetAr}`,
      };
    }
    if (hasChina && hasChip) {
      return {
        heroStyle: 'nikola_tesla',
        weaponSkin: 'ai_chip',
        villainSkin: 'dragon_envoys',
        obstacleSkin: 'chip_wafers',
        worldTheme: 'usa_china_split',
        bossTheme: 'china_chip_titan',
        soundTheme: 'tech_chip',
        recommendedShot: 'laser_rail',
      };
    }
    if (/trump|ترامب/.test(t)) {
      if (hasBanana) {
        return {
          heroStyle: 'donald_trump',
          weaponSkin: 'banana_zap',
          villainSkin: 'banana_army',
          obstacleSkin: 'banana_peels',
          worldTheme: 'banana_boulevard',
          bossTheme: 'banana_king_boss',
          soundTheme: 'comedy_slapstick',
          recommendedShot: 'spread',
        };
      }
      const targetEn = detectedPlace ? detectedPlace.en : 'Washington';
      const targetAr = detectedPlace ? detectedPlace.ar : 'واشنطن';
      return {
        heroStyle: 'donald_trump',
        weaponSkin: 'law_scroll',
        villainSkin: 'debate_mics',
        obstacleSkin: 'sanction_walls',
        worldTheme: detectedPlace ? 'island_harbor_clash' : 'gotham_night',
        bossTheme: detectedPlace ? 'iron_fortress_boss' : 'gotham_drone_boss',
        soundTheme: 'law_gavel',
        recommendedShot: 'peashooter',
        customWorldLabel: detectedPlace ? `USA ↔ ${targetEn} Showdown` : 'White House Spotlight Arena',
        customWorldLabelAr: detectedPlace ? `مواجهة أمريكا و${targetAr}` : 'ساحة الأضواء والقرارات',
        customBossName: detectedPlace ? `${targetEn} Horizon Sentinel` : 'Press Spotlight Sentinel',
        customBossNameAr: detectedPlace ? `حارس أفق ${targetAr}` : 'حارس الأضواء الصحفية',
      };
    }
    if (/obama|أوباما|اوباما/.test(t)) {
      return {
        heroStyle: 'barack_obama',
        weaponSkin: 'golden_star',
        villainSkin: 'debate_mics',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'gotham_drone_boss',
        soundTheme: 'law_gavel',
        recommendedShot: 'peashooter',
      };
    }
    if (/macron|ماكرون|olymp|أولمبياد|اولمبياد|hurdle/.test(t)) {
      return {
        heroStyle: 'emmanuel_macron',
        weaponSkin: 'golden_star',
        villainSkin: 'hurdle_bots',
        obstacleSkin: 'olympic_hurdles',
        worldTheme: 'olympic_track',
        bossTheme: 'traffic_cone_king',
        soundTheme: 'stadium_crowd',
        recommendedShot: 'roundabout',
      };
    }
    if (/ronaldo|كريستيانو|رونالدو|cr7|al-nassr|النصر/.test(t)) {
      return {
        heroStyle: 'cristiano_ronaldo',
        weaponSkin: 'soccer_ball',
        villainSkin: 'rival_players',
        obstacleSkin: 'goal_nets',
        worldTheme: 'stadium_arena',
        bossTheme: 'goalkeeper_titan',
        soundTheme: 'stadium_crowd',
        recommendedShot: 'peashooter',
      };
    }
    if (/messi|ميسي|inter miami|إنتر ميامي|ارجنتين|أرجنتين/.test(t)) {
      return {
        heroStyle: 'lionel_messi',
        weaponSkin: 'soccer_ball',
        villainSkin: 'rival_players',
        obstacleSkin: 'goal_nets',
        worldTheme: 'stadium_arena',
        bossTheme: 'goalkeeper_titan',
        soundTheme: 'stadium_crowd',
        recommendedShot: 'chaser',
      };
    }
    if (/football|soccer|goal|fifa|uefa|premier league|la liga|champions league|match|كرة القدم|كرة|مباراة|هدف|دوري|منتخب|كأس/.test(t)) {
      return {
        heroStyle: 'cristiano_ronaldo',
        weaponSkin: 'soccer_ball',
        villainSkin: 'rival_players',
        obstacleSkin: 'goal_nets',
        worldTheme: 'stadium_arena',
        bossTheme: 'goalkeeper_titan',
        soundTheme: 'stadium_crowd',
        recommendedShot: 'peashooter',
      };
    }
    if (/jordan|nba|basketball|dunk|lakers|bulls|سلة|جوردان/.test(t)) {
      return {
        heroStyle: 'michael_jordan',
        weaponSkin: 'basketball',
        villainSkin: 'rival_players',
        obstacleSkin: 'basketball_hoops',
        worldTheme: 'basketball_court',
        bossTheme: 'hoop_titan_boss',
        soundTheme: 'stadium_crowd',
        recommendedShot: 'lobber',
      };
    }
    if (/khaled|الشاب خالد|شاب خالد/.test(t)) {
      return {
        heroStyle: 'cheb_khaled',
        weaponSkin: 'music_note',
        villainSkin: 'vinyl_critics',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'concert_amp_boss',
        soundTheme: 'music_concert',
        recommendedShot: 'roundabout',
      };
    }
    if (/mami|مامي/.test(t)) {
      return {
        heroStyle: 'cheb_mami',
        weaponSkin: 'music_note',
        villainSkin: 'vinyl_critics',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'concert_amp_boss',
        soundTheme: 'music_concert',
        recommendedShot: 'chaser',
      };
    }
    if (/hasni|حسني/.test(t)) {
      return {
        heroStyle: 'cheb_hasni',
        weaponSkin: 'music_note',
        villainSkin: 'vinyl_critics',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'concert_amp_boss',
        soundTheme: 'music_concert',
        recommendedShot: 'spread',
      };
    }
    if (/michael jackson|مايكل جاكسون|moonwalk/.test(t)) {
      return {
        heroStyle: 'michael_jackson',
        weaponSkin: 'music_note',
        villainSkin: 'paparazzi_drones',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'concert_amp_boss',
        soundTheme: 'music_concert',
        recommendedShot: 'spread',
      };
    }
    if (/elvis|إلفيس|الفيس/.test(t)) {
      return {
        heroStyle: 'elvis_presley',
        weaponSkin: 'music_note',
        villainSkin: 'paparazzi_drones',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'concert_amp_boss',
        soundTheme: 'music_concert',
        recommendedShot: 'peashooter',
      };
    }
    if (/madonna|مادونا|concert|music|song|album|singer|grammy|festival|موسيقى|أغنية|اغنية|حفل|غناء|فنان|مهرجان/.test(t)) {
      return {
        heroStyle: 'madonna',
        weaponSkin: 'music_note',
        villainSkin: 'vinyl_critics',
        obstacleSkin: 'stage_monitors',
        worldTheme: 'concert_stage',
        bossTheme: 'concert_amp_boss',
        soundTheme: 'music_concert',
        recommendedShot: 'spread',
      };
    }
    if (/space|nasa|mars|moon|meteor|asteroid|rocket|satellite|فضاء|ناسا|مريخ|قمر|نيزك|صاروخ|قمر صناعي/.test(t)) {
      return {
        heroStyle: 'superman',
        weaponSkin: 'heat_vision',
        villainSkin: 'meteor_rocks',
        obstacleSkin: 'meteor_spikes',
        worldTheme: 'space_cosmos',
        bossTheme: 'asteroid_overlord',
        soundTheme: 'space_epic',
        recommendedShot: 'laser_rail',
      };
    }
    if (/tesla|electric|battery|chip|robot|tech|ai |software|cyber|تيسلا|كهرباء|ذكاء|تقنية|تكنولوجيا|شريحة|روبوت/.test(t)) {
      return {
        heroStyle: 'nikola_tesla',
        weaponSkin: hasChip ? 'ai_chip' : 'lightning_bolt',
        villainSkin: hasChip ? 'ai_chip_bots' : 'equation_gremlins',
        obstacleSkin: hasChip ? 'chip_wafers' : 'lab_coils',
        worldTheme: hasChip ? 'usa_china_split' : 'science_lab',
        bossTheme: hasChip ? 'china_chip_titan' : 'quantum_sphinx_boss',
        soundTheme: hasChip ? 'tech_chip' : 'science_lab',
        recommendedShot: 'laser_rail',
      };
    }
    if (/curie|nobel|medical|health|cancer|vaccine|chemistry|biology|نوبل|طب|صحة|علاج|لقاح|كيمياء|بيولوجيا|كوري/.test(t)) {
      return {
        heroStyle: 'marie_curie',
        weaponSkin: 'radium_orb',
        villainSkin: 'equation_gremlins',
        obstacleSkin: 'lab_coils',
        worldTheme: 'science_lab',
        bossTheme: 'quantum_sphinx_boss',
        soundTheme: 'science_lab',
        recommendedShot: 'plasma_mortar',
      };
    }
    if (/einstein|physics|math|science|quantum|research|study|أينشتاين|اينشتاين|فيزياء|علم|دراسة|بحث علمي|رياضيات/.test(t)) {
      return {
        heroStyle: 'albert_einstein',
        weaponSkin: 'formula_e',
        villainSkin: 'equation_gremlins',
        obstacleSkin: 'lab_coils',
        worldTheme: 'science_lab',
        bossTheme: 'quantum_sphinx_boss',
        soundTheme: 'science_lab',
        recommendedShot: 'laser_rail',
      };
    }
    if (/batman|gotham|comic|cinema|movie|film|box office|oscar|باتمان|فيلم|سينما|أوسكار|اوسكار/.test(t)) {
      return {
        heroStyle: 'batman',
        weaponSkin: 'batarang',
        villainSkin: 'paparazzi_drones',
        obstacleSkin: 'comic_barriers',
        worldTheme: 'gotham_night',
        bossTheme: 'gotham_drone_boss',
        soundTheme: 'space_epic',
        recommendedShot: 'roundabout',
      };
    }
    if (hasBanana) {
      return {
        heroStyle: 'mr_bean',
        weaponSkin: 'banana_zap',
        villainSkin: 'banana_army',
        obstacleSkin: 'banana_peels',
        worldTheme: 'banana_boulevard',
        bossTheme: 'banana_king_boss',
        soundTheme: 'comedy_slapstick',
        recommendedShot: 'spread',
      };
    }
    if (/bean|comedy|funny|meme|viral|parking|traffic|كوميديا|طريف|مضحك|مستر بين|مرور/.test(t)) {
      return {
        heroStyle: 'mr_bean',
        weaponSkin: 'teddy_toss',
        villainSkin: 'traffic_cones',
        obstacleSkin: 'comic_barriers',
        worldTheme: 'comedy_street',
        bossTheme: 'traffic_cone_king',
        soundTheme: 'comedy_slapstick',
        recommendedShot: 'lobber',
      };
    }
    if (/run|sprint|marathon|track|race|athlete|عدو|سباق|ماراثون|مضمار|ألعاب القوى/.test(t)) {
      return {
        heroStyle: 'emmanuel_macron',
        weaponSkin: 'golden_star',
        villainSkin: 'hurdle_bots',
        obstacleSkin: 'olympic_hurdles',
        worldTheme: 'olympic_track',
        bossTheme: 'traffic_cone_king',
        soundTheme: 'stadium_crowd',
        recommendedShot: 'roundabout',
      };
    }
    return {
      heroStyle: 'cup_red',
      weaponSkin: 'golden_star',
      villainSkin: 'paparazzi_drones',
      obstacleSkin: 'comic_barriers',
      worldTheme: 'gotham_night',
      bossTheme: 'gotham_drone_boss',
      soundTheme: 'comedy_slapstick',
      recommendedShot: 'peashooter',
    };
  }

  function formatDateYmd(date: Date): string {
    return date.toISOString().slice(0, 10);
  }

  function shiftDays(base: Date, deltaDays: number): Date {
    const d = new Date(base.getTime());
    d.setUTCDate(d.getUTCDate() + deltaDays);
    return d;
  }

  function buildTimeframeWindow(tf: string): {
    strictFilter: string;
    broadFilter: string;
    label: string;
    labelAr: string;
  } {
    const now = new Date();
    switch (tf) {
      case 'day':
        return {
          strictFilter: 'when:1d',
          broadFilter: 'when:2d',
          label: 'Past 24 Hours',
          labelAr: 'آخر 24 ساعة',
        };
      case 'week':
        return {
          strictFilter: `after:${formatDateYmd(shiftDays(now, -7))} before:${formatDateYmd(shiftDays(now, -1))}`,
          broadFilter: 'when:7d',
          label: 'Past Week (2–7 days ago)',
          labelAr: 'الأسبوع الماضي (قبل 2 إلى 7 أيام)',
        };
      case 'month':
        return {
          strictFilter: `after:${formatDateYmd(shiftDays(now, -30))} before:${formatDateYmd(shiftDays(now, -7))}`,
          broadFilter: 'when:30d',
          label: 'Past Month (8–30 days ago)',
          labelAr: 'الشهر الماضي (قبل 8 إلى 30 يوماً)',
        };
      case 'quarter':
        return {
          strictFilter: `after:${formatDateYmd(shiftDays(now, -90))} before:${formatDateYmd(shiftDays(now, -30))}`,
          broadFilter: 'when:90d',
          label: 'Past Quarter (1–3 months ago)',
          labelAr: 'الربع الماضي (قبل 1 إلى 3 أشهر)',
        };
      case 'half_year':
        return {
          strictFilter: `after:${formatDateYmd(shiftDays(now, -180))} before:${formatDateYmd(shiftDays(now, -90))}`,
          broadFilter: 'when:180d',
          label: 'Past 6 Months (3–6 months ago)',
          labelAr: 'النصف الماضي (قبل 3 إلى 6 أشهر)',
        };
      case 'year':
      default:
        return {
          strictFilter: `after:${formatDateYmd(shiftDays(now, -365))} before:${formatDateYmd(shiftDays(now, -180))}`,
          broadFilter: 'when:365d',
          label: 'Past Year (6–12 months ago)',
          labelAr: 'السنة الماضية (قبل 6 إلى 12 شهراً)',
        };
    }
  }

  const BLANK_TOPIC_POOLS_EN: Record<string, string[]> = {
    day: [
      '(Trump OR China OR "AI chip" OR Ronaldo OR Messi OR NASA)',
      '(technology OR football OR cinema OR science OR Obama OR Macron)',
      '(basketball OR concert OR Tesla OR rocket OR Oscar OR marathon)',
    ],
    week: [
      '(football OR "Champions League" OR NBA OR "AI chip" OR space OR music)',
      '(Trump OR Macron OR Obama OR Tesla OR Nobel OR Batman OR festival)',
      '(Ronaldo OR Messi OR Jordan OR Mars OR quantum OR Grammy OR race)',
    ],
    month: [
      '(world OR technology OR football OR science OR concert OR movie)',
      '(China OR USA OR tariff OR semiconductor OR rocket OR championship)',
      '(AI OR physics OR album OR comedy OR olympics OR discovery)',
    ],
    quarter: [
      '(science OR technology OR sports OR music OR politics OR space)',
      '(semiconductor OR football OR basketball OR Nobel OR Mars OR cinema)',
      '(electric OR marathon OR festival OR research OR summit OR treaty)',
    ],
    half_year: [
      '(world OR athletics OR technology OR medicine OR concert OR astronomy)',
      '(championship OR AI OR vaccine OR film OR climate OR satellite)',
      '(FIFA OR NBA OR physics OR music OR invention OR election)',
    ],
    year: [
      '(major OR breakthrough OR championship OR Nobel OR mission OR summit)',
      '(world OR science OR technology OR football OR Oscar OR olympics)',
      '(discovery OR historic OR record OR concert OR treaty OR rocket)',
    ],
  };

  const BLANK_TOPIC_POOLS_AR: Record<string, string[]> = {
    day: [
      '(ترامب OR الصين OR رقاقات OR رونالدو OR ميسي OR ناسا)',
      '(تكنولوجيا OR كرة القدم OR سينما OR علم OR أوباما OR ماكرون)',
      '(سلة OR حفل OR ذكاء اصطناعي OR فضاء OR أوسكار OR سباق)',
    ],
    week: [
      '(كرة القدم OR دوري OR ذكاء اصطناعي OR فضاء OR موسيقى OR الصين)',
      '(ترامب OR ماكرون OR رونالدو OR ميسي OR نوبل OR تكنولوجيا)',
      '(مباراة OR قمر صناعي OR مهرجان OR فيزياء OR جوردان OR أغنية)',
    ],
    month: [
      '(العالم OR تقنية OR كرة القدم OR علوم OR حفل OR فيلم)',
      '(الصين OR أمريكا OR عقوبات OR شرائح OR صاروخ OR بطولة)',
      '(ذكاء اصطناعي OR طب OR موسيقى OR كوميديا OR ماراثون OR اكتشاف)',
    ],
    quarter: [
      '(علوم OR تكنولوجيا OR رياضة OR موسيقى OR سياسة OR فضاء)',
      '(رقاقات OR كرة القدم OR سلة OR نوبل OR المريخ OR سينما)',
      '(كهرباء OR سباق OR مهرجان OR بحث علمي OR قمة OR اتفاق)',
    ],
    half_year: [
      '(العالم OR رياضة OR تكنولوجيا OR طب OR حفل OR فلك)',
      '(بطولة OR ذكاء اصطناعي OR لقاح OR فيلم OR مناخ OR قمر صناعي)',
      '(فيفا OR فيزياء OR موسيقى OR اختراع OR انتخابات OR نهائي)',
    ],
    year: [
      '(أبرز OR إنجاز OR بطولة OR نوبل OR مهمة فضائية OR قمة)',
      '(العالم OR علوم OR تكنولوجيا OR كرة القدم OR أوسكار OR أولمبياد)',
      '(اكتشاف OR تاريخي OR رقم قياسي OR حفل OR اتفاق OR صاروخ)',
    ],
  };

  function normalizeHeadlineKey(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 72);
  }

  function dedupeNewsItems(
    items: Array<{ title: string; url: string; source: string; pubDate: string }>
  ): Array<{ title: string; url: string; source: string; pubDate: string }> {
    const seenKeys = new Set<string>();
    const out: Array<{ title: string; url: string; source: string; pubDate: string }> = [];
    for (const item of items) {
      const urlKey = item.url.trim().toLowerCase();
      const titleKey = normalizeHeadlineKey(item.title);
      if (!titleKey || seenKeys.has(urlKey) || seenKeys.has(titleKey)) continue;
      seenKeys.add(urlKey);
      seenKeys.add(titleKey);
      out.push(item);
    }
    return out;
  }

  let gnewsBlockedUntil = 0;

  async function fetchRssFromUrl(url: string, limit = 40) {
    if (Date.now() < gnewsBlockedUntil) return [];
    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ForgeViewEventBot/1.0)' },
        signal: AbortSignal.timeout(2500),
      });
      if (!resp.ok) return [];
      return parseRssItems(await resp.text(), limit);
    } catch {
      // Avoid hanging 30s+ on sequential retries when Google News RSS is unreachable
      gnewsBlockedUntil = Date.now() + 5 * 60 * 1000;
      return [];
    }
  }

  const TIMEFRAME_TARGET_COUNTS: Record<string, number> = {
    day: 28,
    week: 42,
    month: 56,
    quarter: 70,
    half_year: 84,
    year: 100, // At least 100 unique events/personalities for the year
  };

  const EVENT_CATEGORY_ORDER = [
    'politicians',
    'sports',
    'music',
    'science',
    'cartoon',
    'world',
  ] as const;

  const EVENT_CATEGORY_META: Record<
    (typeof EVENT_CATEGORY_ORDER)[number],
    { label: string; labelAr: string }
  > = {
    politicians: { label: 'Politicians', labelAr: 'السياسيون' },
    sports: { label: 'Athletes', labelAr: 'الرياضيون' },
    music: { label: 'Artists & Music', labelAr: 'الفنانون والموسيقى' },
    science: { label: 'Science & Tech', labelAr: 'العلماء والتقنية' },
    cartoon: { label: 'Entertainment & Culture', labelAr: 'الترفيه والثقافة' },
    world: { label: 'World & Highlights', labelAr: 'أحداث عامة' },
  };

  const HERO_CATEGORY_MAP: Record<string, (typeof EVENT_CATEGORY_ORDER)[number]> = {
    donald_trump: 'politicians',
    barack_obama: 'politicians',
    emmanuel_macron: 'politicians',
    cristiano_ronaldo: 'sports',
    lionel_messi: 'sports',
    michael_jordan: 'sports',
    michael_jackson: 'music',
    elvis_presley: 'music',
    madonna: 'music',
    cheb_khaled: 'music',
    cheb_mami: 'music',
    cheb_hasni: 'music',
    albert_einstein: 'science',
    nikola_tesla: 'science',
    marie_curie: 'science',
    batman: 'cartoon',
    superman: 'cartoon',
    mr_bean: 'cartoon',
  };

  function classifyEventCategory(
    title: string,
    heroStyle: string,
    worldTheme: string
  ): (typeof EVENT_CATEGORY_ORDER)[number] {
    const t = title.toLowerCase();
    if (
      /\b(trump|biden|obama|macron|putin|xi|president|prime minister|minister|senate|congress|parliament|election|vote|campaign|tariff|sanction|treaty|summit|bill|law|policy|diplomat|strike|military|war|army|goverment|government|white house|eu|un|nato|pentagon)\b/i.test(t) ||
      /(ترامب|بايدن|أوباما|ماكرون|بوتين|رئيس|وزير|برلمان|انتخاب|حكومة|عقوبات|تعريف|قانون|معاهدة|قمة|حرب|عسكري|ضربة|البيت الأبيض|سياس)/.test(t)
    ) {
      return 'politicians';
    }
    if (
      /\b(ronaldo|messi|mbappe|haaland|jordan|lebron|football|soccer|nba|fifa|uefa|champions league|goal|goals|match|cup|world cup|olympic|olympics|marathon|athlete|coach|team|stadium|tennis|boxing|f1|formula 1|golf|championship|tournament|score|scores|hat-trick)\b/i.test(t) ||
      /(رونالدو|ميسي|مبابي|هالاند|جوردان|كرة|هدف|أهداف|مباراة|دوري|كأس|فيفا|أولمبياد|ماراثون|رياض|ملعب|منتخب|بطولة|تنس|ملاكمة|فورمولا)/.test(t)
    ) {
      return 'sports';
    }
    if (
      /\b(singer|artist|musician|music|concert|tour|album|song|band|rapper|pop|rock|grammy|billboard|festival|actor|actress|movie|film|cinema|oscar|hollywood|star|celebrity|show|theatre|jackson|elvis|madonna|khaled|mami|hasni|taylor swift|beyonce|drake)\b/i.test(t) ||
      /(فنان|مغني|مطرب|موسيقى|حفل|جولة|ألبوم|أغنية|مهرجان|راي|بوب|روك|جرامي|غناء|ممثل|فيلم|سينما|أوسكار|مسلسل|هوليوود|نجم|مشهور|مسرح|خالد|مامي|حسني)/.test(t)
    ) {
      return 'music';
    }
    if (
      /\b(nasa|space|rocket|mars|moon|satellite|telescope|science|scientist|physics|quantum|chemistry|biology|medicine|vaccine|research|discovery|study|nobel|ai|artificial intelligence|chip|chips|semiconductor|nvidia|openai|google|apple|tesla|robot|quantum|tech|technology|software|cyber)\b/i.test(t) ||
      /(ناسا|فضاء|صاروخ|المريخ|القمر|قمر صناعي|تلسكوب|علم|عالم|فيزياء|كم|كيمياء|طب|لقاح|بحث|اكتشاف|دراسة|نوبل|ذكاء اصطناعي|رقاقات|شرائح|روبوت|تكنولوجيا|تقنية|تيسلا|جوجل|آبل)/.test(t)
    ) {
      return 'science';
    }
    if (
      /\b(comedy|funny|meme|viral|cartoon|anime|batman|superman|marvel|dc|disney|pixar|gaming|video game|comic|prank|mr\.?\s*bean)\b/i.test(t) ||
      /(كوميد|مضحك|كارتون|أنمي|باتمان|سوبرمان|ديزني|ألعاب|ميمز|طريف|سخرية|مستر بين)/.test(t)
    ) {
      return 'cartoon';
    }
    const heroCat = HERO_CATEGORY_MAP[heroStyle];
    if (heroCat) return heroCat;
    if (worldTheme === 'stadium_arena' || worldTheme === 'olympic_track') return 'sports';
    if (worldTheme === 'concert_stage') return 'music';
    if (worldTheme === 'science_lab' || worldTheme === 'space_cosmos') return 'science';
    if (worldTheme === 'comedy_street' || worldTheme === 'gotham_night') return 'cartoon';
    return 'world';
  }

  interface LocationNewsScope {
    countryCode: string; // 'GLOBAL' or ISO-2
    countryName: string;
    countryNameAr: string;
    regionId: string;
    regionQueryEn: string;
    regionQueryAr: string;
  }

  const SUPPORTED_GNEWS_AR_GL = new Set(['EG', 'SA', 'AE', 'LB', 'MA', 'DZ', 'TN', 'IQ', 'JO', 'KW', 'QA', 'OM', 'BH', 'PS', 'SY', 'SD', 'LY', 'YE']);
  const SUPPORTED_GNEWS_EN_GL = new Set(['US', 'GB', 'CA', 'AU', 'NZ', 'IN', 'IE', 'SG', 'ZA', 'PH', 'MY', 'NG', 'KE', 'GH', 'PK', 'ZW', 'BW', 'NA', 'TZ', 'UG', 'ET', 'IL']);

  function buildNewsLocale(lang: 'en' | 'ar', countryCode: string): { hl: string; gl: string; ceid: string } {
    const cc = (countryCode || '').toUpperCase();
    if (lang === 'ar') {
      if (SUPPORTED_GNEWS_AR_GL.has(cc)) {
        return { hl: 'ar', gl: cc, ceid: `${cc}:ar` };
      }
      return { hl: 'ar', gl: 'EG', ceid: 'EG:ar' };
    }
    if (SUPPORTED_GNEWS_EN_GL.has(cc)) {
      return { hl: `en-${cc === 'GB' ? 'GB' : cc === 'IN' ? 'IN' : cc === 'AU' ? 'AU' : cc === 'CA' ? 'CA' : 'US'}`, gl: cc, ceid: `${cc}:en` };
    }
    return { hl: 'en-US', gl: 'US', ceid: 'US:en' };
  }

  async function fetchGoogleNewsItems(
    query: string,
    tf: string,
    lang: 'en' | 'ar',
    rotation: number,
    minDesired = 28,
    locationScope?: LocationNewsScope
  ): Promise<{
    items: Array<{ title: string; url: string; source: string; pubDate: string }>;
    windowLabel: string;
    windowLabelAr: string;
  }> {
    const win = buildTimeframeWindow(tf);
    const countryCode = locationScope?.countryCode || 'GLOBAL';
    const locale = buildNewsLocale(lang, countryCode);

    const pools = lang === 'ar' ? BLANK_TOPIC_POOLS_AR : BLANK_TOPIC_POOLS_EN;
    const poolList = pools[tf] ?? pools.day;
    const selectedPoolQuery = poolList[Math.abs(rotation) % poolList.length];
    const effectiveQuery = query || selectedPoolQuery;

    // Optional country/region qualifier so news reflects the player's selected country or world region first
    const hasCountry = countryCode !== 'GLOBAL' && Boolean(locationScope?.countryName || locationScope?.countryNameAr);
    const locTerm = hasCountry
      ? lang === 'ar'
        ? locationScope?.countryNameAr || locationScope?.countryName || ''
        : locationScope?.countryName || locationScope?.countryNameAr || ''
      : locationScope?.regionId && locationScope.regionId !== 'all'
        ? lang === 'ar'
          ? locationScope.regionQueryAr
          : locationScope.regionQueryEn
        : '';

    const categoryBoostsAr = [
      '(ترامب OR ماكرون OR رئيس OR وزير OR انتخابات OR قانون OR قمة)',
      '(رونالدو OR ميسي OR كرة القدم OR دوري OR كأس OR أولمبياد OR بطولة)',
      '(فنان OR مغني OR حفل OR ألبوم OR أغنية OR فيلم OR سينما OR أوسكار)',
      '(ذكاء اصطناعي OR ناسا OR فضاء OR علوم OR طب OR تكنولوجيا OR رقاقات)',
      '(كوميديا OR أنمي OR كارتون OR ألعاب OR مهرجان OR مسرح OR ثقافة)',
      '(العالم OR اقتصاد OR مناخ OR طاقة OR اختراع OR رقم قياسي)',
    ];
    const categoryBoostsEn = [
      '(Trump OR Macron OR Obama OR president OR election OR tariff OR summit)',
      '(Ronaldo OR Messi OR football OR soccer OR NBA OR FIFA OR olympics)',
      '(singer OR artist OR concert OR Grammy OR album OR movie OR Oscar)',
      '(NASA OR space OR AI OR chip OR science OR Nobel OR quantum OR tech)',
      '(comedy OR cartoon OR anime OR gaming OR festival OR culture OR show)',
      '(world OR economy OR climate OR energy OR breakthrough OR record)',
    ];
    const catBoosts = lang === 'ar' ? categoryBoostsAr : categoryBoostsEn;

    const fetchBatch = async (
      queries: string[],
      filterStr: string,
      useLocale: { hl: string; gl: string; ceid: string },
      limit = 80
    ) => {
      const results = await Promise.all(
        queries.map((qText) => {
          const fullQ = filterStr ? `${qText} ${filterStr}` : qText;
          return fetchRssFromUrl(
            `https://news.google.com/rss/search?q=${encodeURIComponent(fullQ)}&hl=${useLocale.hl}&gl=${useLocale.gl}&ceid=${useLocale.ceid}`,
            limit
          );
        })
      );
      return results.flat();
    };

    // 0. If a specific country or region is selected, fetch country/region-scoped news FIRST so local stories lead the results!
    let combined: Array<{ title: string; url: string; source: string; pubDate: string }> = [];
    if (locTerm) {
      const scopedQueries = query
        ? [`"${query}" ${locTerm}`]
        : [
            locTerm,
            ...catBoosts.slice(0, 4).map((cb) => `${locTerm} ${cb}`),
          ];
      const scopedStrict = await fetchBatch(scopedQueries, win.strictFilter, locale, 80);
      combined = [...combined, ...scopedStrict];
      if (dedupeNewsItems(combined).length < Math.min(minDesired, 24)) {
        const scopedBroad = await fetchBatch(scopedQueries.slice(0, 3), win.broadFilter, locale, 80);
        combined = [...combined, ...scopedBroad];
      }
      // If Arabic locale returned sparse country-specific results, also try English country-name edition
      if (lang === 'ar' && hasCountry && locationScope?.countryName && dedupeNewsItems(combined).length < Math.min(minDesired, 16)) {
        const enLocQueries = [
          locationScope.countryName,
          ...(query ? [`"${query}" ${locationScope.countryName}`] : []),
        ];
        const enLocBatch = await fetchBatch(enLocQueries, win.broadFilter, buildNewsLocale('en', countryCode), 70);
        combined = [...combined, ...enLocBatch];
      }
    }

    // 1. Strict non-overlapping date window so Day / Week / Month / Quarter / 6 Mo / Year stay DISTINCT
    const initialQueries = query
      ? [query]
      : [selectedPoolQuery, ...poolList.filter((p) => p !== selectedPoolQuery)];
    if (dedupeNewsItems(combined).length < minDesired) {
      const globalStrict = await fetchBatch(initialQueries, win.strictFilter, locale, 80);
      combined = [...combined, ...globalStrict];
    }

    // 2. Fetch parallel category-balanced queries when blank query needs more unique stories (especially up to 100+ for year!)
    if (!query && dedupeNewsItems(combined).length < minDesired * 1.15) {
      const rotatedBoosts = [
        ...catBoosts.slice(Math.abs(rotation) % catBoosts.length),
        ...catBoosts.slice(0, Math.abs(rotation) % catBoosts.length),
      ];
      const boostBatch = await fetchBatch(rotatedBoosts, win.strictFilter, locale, 80);
      combined = [...combined, ...boostBatch];
    }

    // 3. Broaden to standard when:Nd window if still below desired count
    if (dedupeNewsItems(combined).length < minDesired) {
      const broadQueries = query ? [query] : [effectiveQuery, ...catBoosts];
      const broadBatch = await fetchBatch(broadQueries, win.broadFilter, locale, 90);
      combined = [...combined, ...broadBatch];
    }

    // 4. Fallback to English feeds if Arabic returned fewer than desired (so year always hits 100+ real stories!)
    if (dedupeNewsItems(combined).length < minDesired && lang === 'ar') {
      const enPool = BLANK_TOPIC_POOLS_EN[tf] ?? BLANK_TOPIC_POOLS_EN.day;
      const enQueries = query ? [query] : [enPool[Math.abs(rotation) % enPool.length], ...categoryBoostsEn];
      const enStrict = await fetchBatch(
        enQueries,
        win.strictFilter,
        { hl: 'en-US', gl: 'US', ceid: 'US:en' },
        90
      );
      combined = [...combined, ...enStrict];
      if (dedupeNewsItems(combined).length < minDesired) {
        const enBroad = await fetchBatch(
          enQueries,
          win.broadFilter,
          { hl: 'en-US', gl: 'US', ceid: 'US:en' },
          90
        );
        combined = [...combined, ...enBroad];
      }
    }

    // 5. Remove date filter completely only if STILL below desired count
    if (dedupeNewsItems(combined).length < minDesired) {
      const undatedQueries = query ? [query] : [effectiveQuery, ...catBoosts.slice(0, 4)];
      const undated = await fetchBatch(undatedQueries, '', locale, 90);
      combined = [...combined, ...undated];
    }

    return {
      items: dedupeNewsItems(combined),
      windowLabel: win.label,
      windowLabelAr: win.labelAr,
    };
  }

  async function searchSingleWikipediaHost(
    host: string,
    searchText: string,
    limit: number
  ): Promise<Array<{ title: string; url: string; source: string; pubDate: string }>> {
    if (!searchText.trim()) return [];
    const url = `https://${host}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(searchText)}&srlimit=${limit}&format=json`;
    try {
      const resp = await fetch(url, {
        headers: { 'User-Agent': 'ForgeViewEventBot/1.0' },
        signal: AbortSignal.timeout(4500),
      });
      if (!resp.ok) return [];
      const json = (await resp.json()) as {
        query?: { search?: Array<{ title?: string; timestamp?: string }> };
      };
      const items = json.query?.search ?? [];
      return items
        .map((it) => {
          const title = (it.title || '').trim();
          if (!title) return null;
          return {
            title,
            url: `https://${host}/wiki/${encodeURIComponent(title.replace(/\s+/g, '_'))}`,
            source: host.startsWith('ar.') ? 'Wikipedia AR' : 'Wikipedia',
            pubDate: it.timestamp || '',
          };
        })
        .filter((x): x is { title: string; url: string; source: string; pubDate: string } => Boolean(x));
    } catch {
      return [];
    }
  }

  async function fetchWikipediaItems(
    query: string,
    lang: 'en' | 'ar',
    tf = 'week',
    rotation = 0,
    locationScope?: LocationNewsScope
  ): Promise<Array<{ title: string; url: string; source: string; pubDate: string }>> {
    const primaryHost = lang === 'ar' ? 'ar.wikipedia.org' : 'en.wikipedia.org';
    const secondaryHost = lang === 'ar' ? 'en.wikipedia.org' : 'ar.wikipedia.org';
    const countryTerm =
      locationScope && locationScope.countryCode !== 'GLOBAL'
        ? lang === 'ar'
          ? locationScope.countryNameAr || locationScope.countryName
          : locationScope.countryName || locationScope.countryNameAr
        : '';

    if (query.trim()) {
      const primaryQuery = countryTerm ? `${query.trim()} ${countryTerm}` : query.trim();
      let items = await searchSingleWikipediaHost(primaryHost, primaryQuery, 12);
      if (items.length < 4 && countryTerm) {
        const broad = await searchSingleWikipediaHost(primaryHost, query.trim(), 12);
        items = dedupeNewsItems([...items, ...broad]);
      }
      if (items.length < 6) {
        const alt = await searchSingleWikipediaHost(secondaryHost, query.trim(), 10);
        items = dedupeNewsItems([...items, ...alt]);
      }
      return items;
    }

    // Blank query: fetch diverse real Wikipedia topics across sports, music, tech, leaders, and heroes
    const topicPoolsEn: Record<string, string[]> = {
      day: ['Cristiano Ronaldo football', 'Artificial intelligence chip', 'Cheb Khaled music', 'Batman Gotham'],
      week: ['Lionel Messi World Cup', 'Michael Jordan basketball', 'Nikola Tesla electricity', 'Superman comic'],
      month: ['Space exploration Mars', 'Michael Jackson pop music', 'Albert Einstein physics', 'Donald Trump'],
      quarter: ['Marie Curie science', 'Elvis Presley rock', 'Emmanuel Macron', 'Madonna singer'],
      half_year: ['FIFA World Cup', 'Barack Obama', 'Mr. Bean comedy', 'Quantum computing'],
      year: ['Olympic Games champions', 'Music festival concert', 'NASA Mars mission', 'Robotics AI'],
    };
    const topicPoolsAr: Record<string, string[]> = {
      day: ['كريستيانو رونالدو', 'الذكاء الاصطناعي', 'الشاب خالد', 'باتمان'],
      week: ['ليونيل ميسي', 'مايكل جوردان', 'نيكولا تيسلا', 'سوبرمان'],
      month: ['استكشاف المريخ', 'مايكل جاكسون', 'ألبرت أينشتاين', 'دونالد ترامب'],
      quarter: ['ماري كوري', 'الشاب حسني', 'إيمانويل ماكرون', 'مستر بين'],
      half_year: ['كأس العالم لكرة القدم', 'الشاب مامي', 'باراك أوباما', 'حوسبة كمومية'],
      year: ['الألعاب الأولمبية', 'ناسا الفضاء', 'تكنولوجيا المستقبل', 'كرة السلة'],
    };
    const poolMap = lang === 'ar' ? topicPoolsAr : topicPoolsEn;
    const baseTopics = poolMap[tf] ?? poolMap.week;
    const rotated = [
      ...baseTopics.slice(Math.abs(rotation) % baseTopics.length),
      ...baseTopics.slice(0, Math.abs(rotation) % baseTopics.length),
    ];
    const searchBatch = rotated.map((t) => (countryTerm ? `${t} ${countryTerm}` : t));
    const batches = await Promise.all(
      searchBatch.map((term) => searchSingleWikipediaHost(primaryHost, term, 4))
    );
    let combined = dedupeNewsItems(batches.flat());
    if (combined.length < 6 && countryTerm) {
      const fallbackBatches = await Promise.all(
        rotated.map((term) => searchSingleWikipediaHost(primaryHost, term, 4))
      );
      combined = dedupeNewsItems([...combined, ...fallbackBatches.flat()]);
    }
    return combined;
  }

  // Lightweight zero-key country detection from standard proxy headers / Accept-Language
  app.get('/api/events/detect-region', (req: Request, res: Response) => {
    const headerCandidates: Array<[string, string | undefined]> = [
      ['cf-ipcountry', req.headers['cf-ipcountry'] as string | undefined],
      ['x-appengine-country', req.headers['x-appengine-country'] as string | undefined],
      ['x-vercel-ip-country', req.headers['x-vercel-ip-country'] as string | undefined],
      ['x-country-code', req.headers['x-country-code'] as string | undefined],
      ['cloudfront-viewer-country', req.headers['cloudfront-viewer-country'] as string | undefined],
    ];
    for (const [source, rawVal] of headerCandidates) {
      const val = (rawVal || '').trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(val) && val !== 'XX' && val !== 'T1' && val !== 'ZZ') {
        res.json({ countryCode: val, source });
        return;
      }
    }
    const acceptLang = String(req.headers['accept-language'] || '');
    const m = acceptLang.match(/[a-z]{2,3}[-_]([A-Z]{2})/i);
    if (m) {
      res.json({ countryCode: m[1].toUpperCase(), source: 'accept-language' });
      return;
    }
    res.json({ countryCode: null, source: 'none' });
  });

  app.post('/api/events/search', async (req: Request, res: Response) => {
    try {
      const {
        query,
        timeframe,
        language,
        rotation,
        excludeUrls,
        countryCode,
        countryName,
        countryNameAr,
        regionId,
        regionQueryEn,
        regionQueryAr,
      } = req.body as {
        query?: string;
        timeframe?: string;
        language?: 'en' | 'ar';
        rotation?: number;
        excludeUrls?: string[];
        countryCode?: string;
        countryName?: string;
        countryNameAr?: string;
        regionId?: string;
        regionQueryEn?: string;
        regionQueryAr?: string;
      };

      const tf = ALLOWED_TIMEFRAMES.has(String(timeframe)) ? String(timeframe) : 'day';
      const lang: 'en' | 'ar' = language === 'ar' ? 'ar' : 'en';
      const cleanedQuery = typeof query === 'string' ? query.trim().slice(0, 180) : '';
      const safeRotation = Number.isFinite(Number(rotation)) ? Math.max(0, Math.floor(Number(rotation))) : 0;
      const excludedSet = new Set(
        Array.isArray(excludeUrls)
          ? excludeUrls.filter((u): u is string => typeof u === 'string').slice(0, 300).map((u) => u.trim().toLowerCase())
          : []
      );
      const safeCountryCode =
        typeof countryCode === 'string' && /^[A-Z]{2}$/i.test(countryCode.trim())
          ? countryCode.trim().toUpperCase()
          : 'GLOBAL';
      const safeRegionId = typeof regionId === 'string' ? regionId.trim() : 'all';
      const locationScope: LocationNewsScope = {
        countryCode: safeCountryCode,
        countryName: typeof countryName === 'string' ? countryName.trim().slice(0, 64) : '',
        countryNameAr: typeof countryNameAr === 'string' ? countryNameAr.trim().slice(0, 64) : '',
        regionId: safeRegionId,
        regionQueryEn: typeof regionQueryEn === 'string' ? regionQueryEn.trim().slice(0, 160) : '',
        regionQueryAr: typeof regionQueryAr === 'string' ? regionQueryAr.trim().slice(0, 160) : '',
      };

      // Strictly increasing result counts by timeframe (proportional 28:42:56:70:84:100, year >= 100)
      const targetCount = TIMEFRAME_TARGET_COUNTS[tf] ?? 28;

      // Primary: real-time Google News RSS with distinct non-overlapping timeframe windows, topic rotation & country/region scope
      const newsResult = await fetchGoogleNewsItems(
        cleanedQuery,
        tf,
        lang,
        safeRotation,
        targetCount,
        locationScope
      );
      let allItems = newsResult.items;
      let provider: 'live_news_rss' | 'wikipedia' = 'live_news_rss';

      if (allItems.length === 0) {
        allItems = await fetchWikipediaItems(cleanedQuery, lang, tf, safeRotation, locationScope);
        provider = 'wikipedia';
      }

      // Filter out already-seen URLs when possible so every click / refresh brings fresh stories
      const unseenItems = allItems.filter((it) => !excludedSet.has(it.url.trim().toLowerCase()));
      const workingPool = unseenItems.length >= Math.min(targetCount, 3) ? unseenItems : allItems;

      // Apply deterministic rotation offset when cycling without new URL exclusions
      const startOffset =
        unseenItems.length >= Math.min(targetCount, 3)
          ? 0
          : workingPool.length > 0
            ? (safeRotation * targetCount) % workingPool.length
            : 0;
      const rotatedPool = [
        ...workingPool.slice(startOffset),
        ...workingPool.slice(0, startOffset),
      ];

      // Annotate items with theme + category, then pick in round-robin across categories so artists, politicians, athletes, science, etc. are nicely separated & balanced!
      type AnnotatedEntry = {
        item: { title: string; url: string; source: string; pubDate: string };
        theme: ReturnType<typeof mapHeadlineToEventTheme>;
        eventCategory: (typeof EVENT_CATEGORY_ORDER)[number];
      };
      const buckets: Record<string, AnnotatedEntry[]> = {};
      for (const cat of EVENT_CATEGORY_ORDER) buckets[cat] = [];
      for (const item of rotatedPool) {
        const theme = mapHeadlineToEventTheme(item.title, cleanedQuery);
        const eventCategory = classifyEventCategory(item.title, theme.heroStyle, theme.worldTheme);
        buckets[eventCategory].push({ item, theme, eventCategory });
      }

      const picked: AnnotatedEntry[] = [];
      const usedUrls = new Set<string>();
      const usedHeroes = new Set<string>();

      // Pass 1: round-robin picking diverse heroes across categories
      let addedInRound = true;
      let cursor = 0;
      while (picked.length < targetCount && addedInRound) {
        addedInRound = false;
        for (const cat of EVENT_CATEGORY_ORDER) {
          if (picked.length >= targetCount) break;
          const bucket = buckets[cat];
          while (bucket.length > 0) {
            const candidate = bucket[cursor % bucket.length];
            const urlKey = candidate.item.url.trim().toLowerCase();
            if (usedUrls.has(urlKey)) {
              bucket.splice(cursor % bucket.length, 1);
              continue;
            }
            if (!cleanedQuery && usedHeroes.has(candidate.theme.heroStyle) && bucket.length > 1) {
              const altIdx = bucket.findIndex(
                (x) => !usedUrls.has(x.item.url.trim().toLowerCase()) && !usedHeroes.has(x.theme.heroStyle)
              );
              if (altIdx !== -1) {
                const [chosen] = bucket.splice(altIdx, 1);
                usedUrls.add(chosen.item.url.trim().toLowerCase());
                usedHeroes.add(chosen.theme.heroStyle);
                picked.push(chosen);
                addedInRound = true;
                break;
              }
            }
            const [chosen] = bucket.splice(0, 1);
            usedUrls.add(chosen.item.url.trim().toLowerCase());
            usedHeroes.add(chosen.theme.heroStyle);
            picked.push(chosen);
            addedInRound = true;
            break;
          }
        }
        cursor += 1;
      }

      // Guarantee Day always has at least 3 if enough items exist anywhere in allItems
      if (picked.length < Math.min(3, targetCount) && allItems.length > picked.length) {
        for (const item of allItems) {
          if (picked.length >= Math.min(targetCount, allItems.length)) break;
          const urlKey = item.url.trim().toLowerCase();
          if (usedUrls.has(urlKey)) continue;
          const theme = mapHeadlineToEventTheme(item.title, cleanedQuery);
          const eventCategory = classifyEventCategory(item.title, theme.heroStyle, theme.worldTheme);
          usedUrls.add(urlKey);
          picked.push({ item, theme, eventCategory });
        }
      }

      // Sort cleanly by category order so Politicians / Athletes / Artists / Science / Entertainment / World stay grouped together!
      picked.sort(
        (a, b) =>
          EVENT_CATEGORY_ORDER.indexOf(a.eventCategory) -
          EVENT_CATEGORY_ORDER.indexOf(b.eventCategory)
      );

      const sources = picked
        .map(({ item }) => ({ url: item.url, title: `${item.source}: ${item.title.slice(0, 56)}` }))
        .slice(0, 12);

      const safeEvents = picked.map(({ item, theme, eventCategory }, idx) => {
        const heroStyle = ALLOWED_HEROES.has(theme.heroStyle) ? theme.heroStyle : 'cup_red';
        const weaponSkin = Object.prototype.hasOwnProperty.call(ALLOWED_WEAPONS, theme.weaponSkin)
          ? theme.weaponSkin
          : 'golden_star';
        const villainSkin = Object.prototype.hasOwnProperty.call(ALLOWED_VILLAINS, theme.villainSkin)
          ? theme.villainSkin
          : 'paparazzi_drones';
        const obstacleSkin = Object.prototype.hasOwnProperty.call(ALLOWED_OBSTACLES, theme.obstacleSkin)
          ? theme.obstacleSkin
          : 'comic_barriers';
        const worldTheme = Object.prototype.hasOwnProperty.call(ALLOWED_WORLDS, theme.worldTheme)
          ? theme.worldTheme
          : 'gotham_night';
        const bossTheme = Object.prototype.hasOwnProperty.call(ALLOWED_BOSSES, theme.bossTheme)
          ? theme.bossTheme
          : 'gotham_drone_boss';
        const soundTheme = Object.prototype.hasOwnProperty.call(ALLOWED_SOUNDS, theme.soundTheme)
          ? theme.soundTheme
          : 'comedy_slapstick';
        const recommendedShot = ALLOWED_SHOTS.has(theme.recommendedShot)
          ? theme.recommendedShot
          : 'peashooter';
        const wMeta = ALLOWED_WEAPONS[weaponSkin];
        const vMeta = ALLOWED_VILLAINS[villainSkin];
        const oMeta = ALLOWED_OBSTACLES[obstacleSkin];
        const worldMeta = ALLOWED_WORLDS[worldTheme];
        const bossMeta = ALLOWED_BOSSES[bossTheme];
        const soundMeta = ALLOWED_SOUNDS[soundTheme];
        const catMeta = EVENT_CATEGORY_META[eventCategory];

        const weaponLabel = theme.customWeaponLabel || wMeta.label;
        const weaponLabelAr = theme.customWeaponLabelAr || wMeta.labelAr;
        const villainLabel = theme.customVillainLabel || vMeta.label;
        const villainLabelAr = theme.customVillainLabelAr || vMeta.labelAr;
        const obstacleLabel = theme.customObstacleLabel || oMeta.label;
        const obstacleLabelAr = theme.customObstacleLabelAr || oMeta.labelAr;
        const worldLabel = theme.customWorldLabel || worldMeta.label;
        const worldLabelAr = theme.customWorldLabelAr || worldMeta.labelAr;
        const bossName = theme.customBossName || bossMeta.label;
        const bossNameAr = theme.customBossNameAr || bossMeta.labelAr;

        const shortHeadline = item.title.slice(0, 96);
        const dateStr = item.pubDate
          ? ` (${new Date(item.pubDate).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-US')})`
          : '';

        return {
          id: `web_ev_${tf}_${Date.now()}_${idx}`,
          timeframe: tf,
          heroStyle,
          eventCategory,
          eventCategoryLabel: catMeta.label,
          eventCategoryLabelAr: catMeta.labelAr,
          headline: shortHeadline,
          headlineAr: shortHeadline,
          summary: `From ${item.source}${dateStr}: ${worldLabel} · ${weaponLabel} vs ${villainLabel} & ${bossName}.`,
          summaryAr: `المصدر: ${item.source}${dateStr} — عالم ${worldLabelAr} بسلاح ${weaponLabelAr} ضد ${villainLabelAr} والوحش ${bossNameAr}.`,
          weaponSkin,
          weaponLabel,
          weaponLabelAr,
          villainSkin,
          villainLabel,
          villainLabelAr,
          obstacleSkin,
          obstacleLabel,
          obstacleLabelAr,
          worldTheme,
          worldLabel,
          worldLabelAr,
          bossTheme,
          bossName,
          bossNameAr,
          soundTheme,
          soundLabel: soundMeta.label,
          soundLabelAr: soundMeta.labelAr,
          recommendedShot,
          accentColor: wMeta.accent,
          custom: true,
          fromWebSearch: true,
          sources: [{ url: item.url, title: item.source }],
        };
      });

      const categories = EVENT_CATEGORY_ORDER.map((id) => ({
        id,
        label: EVENT_CATEGORY_META[id].label,
        labelAr: EVENT_CATEGORY_META[id].labelAr,
        count: safeEvents.filter((e) => e.eventCategory === id).length,
      })).filter((c) => c.count > 0);

      res.json({
        events: safeEvents,
        categories,
        sources,
        provider,
        timeframe: tf,
        targetCount,
        countryCode: safeCountryCode,
        regionId: safeRegionId,
        windowLabel: newsResult.windowLabel,
        windowLabelAr: newsResult.windowLabelAr,
        rotation: safeRotation,
        totalAvailable: allItems.length,
        query: cleanedQuery,
      });
    } catch (err) {
      res.status(getErrorStatus(err)).json({ error: formatErrorMessage(err) });
    }
  });

  const server = http.createServer(app);
  attachBattleRoyaleServer(app, server);

  const isProd = process.env.NODE_ENV === 'production';
  const useBundledDist = isProd || process.env.DISABLE_HMR === 'true';
  const distDir = path.resolve(__dirname, 'dist');
  const distIndexPath = path.join(distDir, 'index.html');

  const getLatestMtime = (targetPath: string): number => {
    if (!fs.existsSync(targetPath)) return 0;
    const stat = fs.statSync(targetPath);
    if (!stat.isDirectory()) return stat.mtimeMs;
    let maxMtime = stat.mtimeMs;
    for (const entry of fs.readdirSync(targetPath, { withFileTypes: true })) {
      const full = path.join(targetPath, entry.name);
      const childMtime = entry.isDirectory() ? getLatestMtime(full) : fs.statSync(full).mtimeMs;
      if (childMtime > maxMtime) maxMtime = childMtime;
    }
    return maxMtime;
  };

  if (useBundledDist && !isProd) {
    const distMtime = fs.existsSync(distIndexPath) ? fs.statSync(distIndexPath).mtimeMs : 0;
    const srcMtime = Math.max(
      getLatestMtime(path.resolve(__dirname, 'src')),
      getLatestMtime(path.resolve(__dirname, 'index.html')),
      getLatestMtime(path.resolve(__dirname, 'vite.config.ts')),
      getLatestMtime(path.resolve(__dirname, 'package.json'))
    );
    if (distMtime === 0 || srcMtime > distMtime) {
      const { build } = await import('vite');
      await build();
    }
  }

  if (!useBundledDist) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '1y',
        immutable: true,
        fallthrough: false,
      })
    );
    app.use(
      express.static(distDir, {
        index: false,
        maxAge: '1h',
      })
    );
    app.get('*', (req, res, next) => {
      if (path.extname(req.path)) {
        next();
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(distIndexPath);
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ForgeView server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
