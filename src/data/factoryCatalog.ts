import {
  FactoryBlueprint,
  FactoryElement,
  FactoryMachineTuning,
  FactoryRecipe,
} from '../types/factory';

export const FACTORY_GRID_SIZE = 10;

export const DEFAULT_FACTORY_ELEMENTS: FactoryElement[] = [
  // Tier 0: Base Elements
  { id: 'fire', name: 'Fire', nameAr: 'نار', tier: 0, color: '#EF4444', emissive: '#DC2626', description: 'Primal thermal spark block' },
  { id: 'water', name: 'Water', nameAr: 'ماء', tier: 0, color: '#3B82F6', emissive: '#2563EB', description: 'Pure fluid essence block' },
  { id: 'earth', name: 'Earth', nameAr: 'أرض', tier: 0, color: '#A16207', emissive: '#78350F', description: 'Dense mineral soil block' },
  { id: 'air', name: 'Air', nameAr: 'هواء', tier: 0, color: '#38BDF8', emissive: '#0284C7', description: 'Light atmospheric current block' },

  // Tier 1: First Combinations
  { id: 'steam', name: 'Steam', nameAr: 'بخار', tier: 1, color: '#E2E8F0', emissive: '#94A3B8', description: 'Pressurized vapor from Fire + Water' },
  { id: 'lava', name: 'Lava', nameAr: 'حمم', tier: 1, color: '#F97316', emissive: '#EA580C', description: 'Molten magma from Fire + Earth' },
  { id: 'mud', name: 'Mud', nameAr: 'طين', tier: 1, color: '#78350F', emissive: '#451A03', description: 'Wet clay from Water + Earth' },
  { id: 'cloud', name: 'Cloud', nameAr: 'سحاب', tier: 1, color: '#F8FAFC', emissive: '#BAE6FD', description: 'Condensation from Water + Air' },
  { id: 'energy', name: 'Energy', nameAr: 'طاقة', tier: 1, color: '#FACC15', emissive: '#EAB308', description: 'Pure kinetic charge from Fire + Air' },
  { id: 'dust', name: 'Sand', nameAr: 'رمل', tier: 1, color: '#FDE68A', emissive: '#D97706', description: 'Fine grains from Earth + Air' },

  // Tier 2: Industrial & Organic
  { id: 'obsidian', name: 'Obsidian', nameAr: 'أوبسيديان', tier: 2, color: '#312E81', emissive: '#4F46E5', description: 'Volcanic glass from Lava + Water' },
  { id: 'brick', name: 'Brick', nameAr: 'طوب', tier: 2, color: '#B91C1C', emissive: '#7F1D1D', description: 'Kiln-fired masonry from Mud + Fire' },
  { id: 'plant', name: 'Sprout', nameAr: 'نبتة', tier: 2, color: '#22C55E', emissive: '#16A34A', description: 'Living flora from Mud + Water' },
  { id: 'stone', name: 'Stone', nameAr: 'حجر', tier: 2, color: '#64748B', emissive: '#334155', description: 'Cooled basalt from Lava + Air' },
  { id: 'lightning', name: 'Lightning', nameAr: 'برق', tier: 2, color: '#FEF08A', emissive: '#FACC15', description: 'Storm discharge from Cloud + Energy' },
  { id: 'glass', name: 'Glass', nameAr: 'زجاج', tier: 2, color: '#BAE6FD', emissive: '#38BDF8', description: 'Fused silica from Sand + Fire' },

  // Tier 3: Automation & Arcane Core
  { id: 'wood', name: 'Wood', nameAr: 'خشب', tier: 3, color: '#92400E', emissive: '#78350F', description: 'Timber harvested from Sprout + Earth' },
  { id: 'metal', name: 'Metal', nameAr: 'معدن', tier: 3, color: '#94A3B8', emissive: '#475569', description: 'Refined ingot from Stone + Fire' },
  { id: 'circuit', name: 'Circuit', nameAr: 'دارة إلكترونية', tier: 3, color: '#10B981', emissive: '#059669', description: 'Logic wafer from Metal + Energy' },
  { id: 'gear', name: 'Gear', nameAr: 'ترس', tier: 3, color: '#CBD5E1', emissive: '#64748B', description: 'Precision cog from Wood + Metal' },
  { id: 'soul_core', name: 'Soul Core', nameAr: 'نواة الروح', tier: 3, color: '#A855F7', emissive: '#9333EA', description: 'Arcane spark from Obsidian + Energy' },
  { id: 'time_crystal', name: 'Time Crystal', nameAr: 'بلورة الزمن', tier: 3, color: '#2DD4BF', emissive: '#0D9488', description: 'Temporal prism from Glass + Lightning' },
  { id: 'antimatter', name: 'Antimatter', nameAr: 'مادة مضادة', tier: 3, color: '#EC4899', emissive: '#DB2777', description: 'Unstable matter from Soul Core + Obsidian' },
  { id: 'waka', name: 'Waka Worker', nameAr: 'عامل واكا', tier: 3, color: '#FB923C', emissive: '#EA580C', description: 'Loyal helper created from Circuit + Soul Core' },

  // Tier 4: Legendary Blocks
  { id: 'chrono_block', name: 'Chrono Block', nameAr: 'كتلة الزمن الأسطورية', tier: 4, color: '#06B6D4', emissive: '#22D3EE', legendary: true, description: 'Legendary relic bending factory tick speed' },
  { id: 'black_hole', name: 'Black Hole Block', nameAr: 'الثقب الأسود الأسطوري', tier: 4, color: '#111827', emissive: '#7C3AED', legendary: true, description: 'Legendary singularity forged from Antimatter + Soul Core' },
  { id: 'sunstone', name: 'Sunstone Monolith', nameAr: 'مسلة الشمس الأسطورية', tier: 4, color: '#F59E0B', emissive: '#FBBF24', legendary: true, description: 'Legendary beacon forged from Lava + Lightning' },
  { id: 'world_seed', name: 'World Seed', nameAr: 'بذرة العالم الأسطورية', tier: 4, color: '#4ADE80', emissive: '#22C55E', legendary: true, description: 'Legendary life engine from Wood + Soul Core' },
];

export const DEFAULT_FACTORY_RECIPES: FactoryRecipe[] = [
  { id: 'r1', inputA: 'fire', inputB: 'water', output: 'steam' },
  { id: 'r2', inputA: 'fire', inputB: 'earth', output: 'lava' },
  { id: 'r3', inputA: 'water', inputB: 'earth', output: 'mud' },
  { id: 'r4', inputA: 'water', inputB: 'air', output: 'cloud' },
  { id: 'r5', inputA: 'fire', inputB: 'air', output: 'energy' },
  { id: 'r6', inputA: 'earth', inputB: 'air', output: 'dust' },
  { id: 'r7', inputA: 'lava', inputB: 'water', output: 'obsidian' },
  { id: 'r8', inputA: 'mud', inputB: 'fire', output: 'brick' },
  { id: 'r9', inputA: 'mud', inputB: 'water', output: 'plant' },
  { id: 'r10', inputA: 'lava', inputB: 'air', output: 'stone' },
  { id: 'r11', inputA: 'cloud', inputB: 'energy', output: 'lightning' },
  { id: 'r12', inputA: 'dust', inputB: 'fire', output: 'glass' },
  { id: 'r13', inputA: 'plant', inputB: 'earth', output: 'wood' },
  { id: 'r14', inputA: 'stone', inputB: 'fire', output: 'metal' },
  { id: 'r15', inputA: 'metal', inputB: 'energy', output: 'circuit' },
  { id: 'r16', inputA: 'wood', inputB: 'metal', output: 'gear' },
  { id: 'r17', inputA: 'obsidian', inputB: 'energy', output: 'soul_core' },
  { id: 'r18', inputA: 'glass', inputB: 'lightning', output: 'time_crystal' },
  { id: 'r19', inputA: 'soul_core', inputB: 'obsidian', output: 'antimatter' },
  { id: 'r20', inputA: 'circuit', inputB: 'soul_core', output: 'waka' },
  { id: 'r21', inputA: 'time_crystal', inputB: 'gear', output: 'chrono_block' },
  { id: 'r22', inputA: 'antimatter', inputB: 'soul_core', output: 'black_hole' },
  { id: 'r23', inputA: 'lava', inputB: 'lightning', output: 'sunstone' },
  { id: 'r24', inputA: 'wood', inputB: 'soul_core', output: 'world_seed' },
];

export function findRecipeOutput(
  recipes: FactoryRecipe[],
  a: string,
  b: string
): string | null {
  const found = recipes.find(
    (r) =>
      (r.inputA === a && r.inputB === b) ||
      (r.inputA === b && r.inputB === a)
  );
  return found ? found.output : null;
}

export const DEFAULT_MACHINE_TUNING: FactoryMachineTuning = {
  tickIntervalMs: 520,
  beltSpeed: 1.0,
  combinerCraftBonus: 1,
  gravityJumpTiles: 2,
  wakaBoostRadius: 2,
  wakaSpeedMultiplier: 1.5,
};

export const FACTORY_STARTER_BLUEPRINTS: FactoryBlueprint[] = [
  {
    id: 'bp-obsidian-line',
    name: 'Obsidian & Steam Forge',
    subtitle: 'Fire + Earth → Lava + Water → Obsidian · automated with Waka boost',
    gridSize: FACTORY_GRID_SIZE,
    tiles: [
      { id: 't1', x: 1, z: 2, type: 'source', dir: 'E', sourceElementId: 'fire' },
      { id: 't2', x: 2, z: 2, type: 'belt', dir: 'E' },
      { id: 't3', x: 1, z: 4, type: 'source', dir: 'E', sourceElementId: 'earth' },
      { id: 't4', x: 2, z: 4, type: 'belt', dir: 'E' },
      { id: 't5', x: 3, z: 4, type: 'belt', dir: 'N' },
      { id: 't6', x: 3, z: 3, type: 'belt', dir: 'N' },
      { id: 't7', x: 3, z: 2, type: 'combiner', dir: 'E' },
      { id: 't8', x: 4, z: 2, type: 'belt', dir: 'E' },
      { id: 't9', x: 5, z: 5, type: 'source', dir: 'N', sourceElementId: 'water' },
      { id: 't10', x: 5, z: 4, type: 'belt', dir: 'N' },
      { id: 't11', x: 5, z: 3, type: 'belt', dir: 'N' },
      { id: 't12', x: 5, z: 2, type: 'combiner', dir: 'E' },
      { id: 't13', x: 6, z: 2, type: 'gravity_pad', dir: 'E' },
      { id: 't14', x: 8, z: 2, type: 'collector', dir: 'E' },
      { id: 't15', x: 4, z: 1, type: 'waka_station', dir: 'S' },
      // Parallel Steam side-line
      { id: 't16', x: 1, z: 7, type: 'source', dir: 'E', sourceElementId: 'fire' },
      { id: 't17', x: 2, z: 7, type: 'belt', dir: 'E' },
      { id: 't18', x: 3, z: 8, type: 'source', dir: 'N', sourceElementId: 'water' },
      { id: 't19', x: 3, z: 7, type: 'combiner', dir: 'E' },
      { id: 't20', x: 4, z: 7, type: 'belt', dir: 'E' },
      { id: 't21', x: 5, z: 7, type: 'splitter', dir: 'E' },
      { id: 't22', x: 6, z: 7, type: 'collector', dir: 'E' },
    ],
  },
  {
    id: 'bp-lightning-sunstone',
    name: 'Sunstone Legendary Pipeline',
    subtitle: 'Produces Lava + Lightning → Sunstone Monolith (Tier 4 Legendary)',
    gridSize: FACTORY_GRID_SIZE,
    tiles: [
      { id: 's1', x: 1, z: 1, type: 'source', dir: 'E', sourceElementId: 'fire' },
      { id: 's2', x: 2, z: 1, type: 'belt', dir: 'E' },
      { id: 's3', x: 3, z: 2, type: 'source', dir: 'N', sourceElementId: 'earth' },
      { id: 's4', x: 3, z: 1, type: 'combiner', dir: 'E' },
      { id: 's5', x: 4, z: 1, type: 'belt', dir: 'E' },
      { id: 's6', x: 5, z: 1, type: 'belt', dir: 'S' },
      { id: 's7', x: 5, z: 2, type: 'belt', dir: 'S' },
      // Cloud + Energy -> Lightning
      { id: 's8', x: 1, z: 4, type: 'source', dir: 'E', sourceElementId: 'water' },
      { id: 's9', x: 2, z: 5, type: 'source', dir: 'N', sourceElementId: 'air' },
      { id: 's10', x: 2, z: 4, type: 'combiner', dir: 'E' },
      { id: 's11', x: 3, z: 4, type: 'belt', dir: 'E' },
      { id: 's12', x: 1, z: 7, type: 'source', dir: 'E', sourceElementId: 'fire' },
      { id: 's13', x: 2, z: 8, type: 'source', dir: 'N', sourceElementId: 'air' },
      { id: 's14', x: 2, z: 7, type: 'combiner', dir: 'E' },
      { id: 's15', x: 3, z: 7, type: 'belt', dir: 'E' },
      { id: 's16', x: 4, z: 7, type: 'belt', dir: 'N' },
      { id: 's17', x: 4, z: 6, type: 'belt', dir: 'N' },
      { id: 's18', x: 4, z: 5, type: 'belt', dir: 'N' },
      { id: 's19', x: 4, z: 4, type: 'combiner', dir: 'E' },
      { id: 's20', x: 5, z: 4, type: 'belt', dir: 'N' },
      // Merge Lava + Lightning -> Sunstone Monolith
      { id: 's21', x: 5, z: 3, type: 'combiner', dir: 'E' },
      { id: 's22', x: 6, z: 3, type: 'pusher', dir: 'E' },
      { id: 's23', x: 7, z: 3, type: 'belt', dir: 'E' },
      { id: 's24', x: 8, z: 3, type: 'collector', dir: 'E' },
      { id: 's25', x: 6, z: 2, type: 'waka_station', dir: 'S' },
    ],
  },
  {
    id: 'bp-minimal-sandbox',
    name: 'Clean Alchemy Sandbox',
    subtitle: 'Minimal starting belt + 2 spawners ready for custom factory design',
    gridSize: FACTORY_GRID_SIZE,
    tiles: [
      { id: 'm1', x: 2, z: 4, type: 'source', dir: 'E', sourceElementId: 'fire' },
      { id: 'm2', x: 3, z: 4, type: 'belt', dir: 'E' },
      { id: 'm3', x: 4, z: 5, type: 'source', dir: 'N', sourceElementId: 'water' },
      { id: 'm4', x: 4, z: 4, type: 'combiner', dir: 'E' },
      { id: 'm5', x: 5, z: 4, type: 'belt', dir: 'E' },
      { id: 'm6', x: 6, z: 4, type: 'collector', dir: 'E' },
    ],
  },
];

export function generateUnityFactoryCSharp(
  recipes: FactoryRecipe[],
  elements: FactoryElement[],
  tuning: FactoryMachineTuning
): string {
  const recipeLines = recipes
    .slice(0, 12)
    .map((r) => `        new("${r.inputA}", "${r.inputB}", "${r.output}"),`)
    .join('\n');

  const elemCount = elements.length;
  return `// Unity Automation Factory Core — Generated by ForgeView Factory Studio
// Supports: Conveyor Belts, Dual-Input Combiners, Splitters, Gravity Pads & Waka Workers
using System;
using System.Collections.Generic;
using UnityEngine;

namespace ForgeView.FactoryAutomation
{
    public enum GridDir { North, East, South, West }
    public enum MachineType { Source, Belt, Combiner, Splitter, Pusher, GravityPad, Collector, WakaStation }

    [Serializable]
    public struct ElementRecipe
    {
        public string InputA;
        public string InputB;
        public string OutputId;
        public ElementRecipe(string a, string b, string output) { InputA = a; InputB = b; OutputId = output; }
    }

    [CreateAssetMenu(menuName = "FactoryStudio/RecipeBook")]
    public class ElementRecipeBookSO : ScriptableObject
    {
        public List<ElementRecipe> Recipes = new()
        {
${recipeLines}
        };

        public bool TryCombine(string a, string b, out string resultId)
        {
            foreach (var r in Recipes)
            {
                if ((r.InputA == a && r.InputB == b) || (r.InputA == b && r.InputB == a))
                {
                    resultId = r.OutputId;
                    return true;
                }
            }
            resultId = null;
            return false;
        }
    }

    public class FactoryGridSimulation : MonoBehaviour
    {
        [Header("Simulation Tuning (${elemCount} Elements)")]
        public float TickIntervalSeconds = ${(tuning.tickIntervalMs / 1000).toFixed(2)}f;
        public float BeltMoveSpeed = ${tuning.beltSpeed.toFixed(2)}f;
        public int GravityJumpDistance = ${tuning.gravityJumpTiles};
        public float WakaSpeedMultiplier = ${tuning.wakaSpeedMultiplier.toFixed(2)}f;

        public ElementRecipeBookSO RecipeBook;
        private float _tickTimer;

        private void Update()
        {
            _tickTimer += Time.deltaTime * BeltMoveSpeed;
            if (_tickTimer >= TickIntervalSeconds)
            {
                _tickTimer -= TickIntervalSeconds;
                StepFactoryTick();
            }
        }

        private void StepFactoryTick()
        {
            // 1. Advance items on Conveyor Belts, Pushers, and Gravity Pads (+${tuning.gravityJumpTiles} tiles)
            // 2. Feed Combiner input buffers and evaluate RecipeBook.TryCombine(a, b, out output)
            // 3. Apply WakaStation proximity boost (radius ${tuning.wakaBoostRadius} tiles -> ${tuning.wakaSpeedMultiplier.toFixed(2)}x)
            // 4. Tally Collector Vault discoveries & Legendary Block unlocks
        }

        public static Vector2Int DirOffset(GridDir dir) => dir switch
        {
            GridDir.North => new Vector2Int(0, -1),
            GridDir.East  => new Vector2Int(1, 0),
            GridDir.South => new Vector2Int(0, 1),
            _             => new Vector2Int(-1, 0)
        };
    }
}
`;
}
