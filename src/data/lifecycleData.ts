export type LifecyclePhase = 'design' | 'construction' | 'operations' | 'turnaround';

export type DataLayerKey = 'cad' | 'reality' | 'geospatial' | 'pid';

export type AssetStatus = 'operational' | 'review' | 'turnaround_hold';

export interface InspectionLog {
  id: string;
  date: string;
  inspector: string;
  finding: string;
  passed: boolean;
}

export interface SafetyItem {
  id: string;
  assetId: string;
  title: string;
  severity: 'low' | 'medium' | 'high';
  resolved: boolean;
}

export interface TurnaroundTask {
  id: string;
  assetId: string;
  title: string;
  owner: string;
  done: boolean;
}

export interface IndustrialAsset {
  id: string;
  tag: string;
  name: string;
  category: string;
  status: AssetStatus;
  phase: LifecyclePhase;
  cadSource: string;
  openFormat: string;
  otTag: string;
  coordinates: string;
  designPressure: string;
  operatingTemp: string;
  lastInspection: string;
  hazardRadius: number;
  notes: string;
  position: [number, number, number];
}

export interface LifecycleWorkspaceState {
  activePhase: LifecyclePhase;
  assets: IndustrialAsset[];
  inspections: InspectionLog[];
  safetyItems: SafetyItem[];
  turnaroundTasks: TurnaroundTask[];
}

export const INITIAL_LIFECYCLE_STATE: LifecycleWorkspaceState = {
  activePhase: 'operations',
  assets: [
    {
      id: 'asset-t401',
      tag: 'T-401',
      name: 'Feed Storage Tank A',
      category: 'Storage Tank',
      status: 'operational',
      phase: 'operations',
      cadSource: 'STEP AP242 · Civil/Mech',
      openFormat: 'glTF 2.0 / USD',
      otTag: 'PLC.T401.LVL_PCT',
      coordinates: '29.7604° N, 95.3698° W · EL +0.0m',
      designPressure: '1.2 bar',
      operatingTemp: '34 °C',
      lastInspection: '2026-11-18',
      hazardRadius: 2.3,
      notes: 'Floating roof seal checked; rim vent clear.',
      position: [-4.4, 0, -2.1],
    },
    {
      id: 'asset-t402',
      tag: 'T-402',
      name: 'Reserve Storage Tank B',
      category: 'Storage Tank',
      status: 'operational',
      phase: 'operations',
      cadSource: 'STEP AP242 · Civil/Mech',
      openFormat: 'glTF 2.0 / USD',
      otTag: 'PLC.T402.LVL_PCT',
      coordinates: '29.7605° N, 95.3696° W · EL +0.0m',
      designPressure: '1.2 bar',
      operatingTemp: '31 °C',
      lastInspection: '2026-11-12',
      hazardRadius: 2.1,
      notes: 'Cathodic protection readings nominal.',
      position: [-4.4, 0, 2.2],
    },
    {
      id: 'asset-p301a',
      tag: 'P-301A',
      name: 'Transfer Pump Skid',
      category: 'Rotating Equipment',
      status: 'review',
      phase: 'operations',
      cadSource: 'IGES / Vendor BIM',
      openFormat: 'IFC 4.3 / USD',
      otTag: 'DCS.P301A.VIB_MM',
      coordinates: '29.7604° N, 95.3697° W · EL +0.3m',
      designPressure: '14.5 bar',
      operatingTemp: '48 °C',
      lastInspection: '2026-12-03',
      hazardRadius: 1.5,
      notes: 'Bearing housing temperature slightly elevated; scheduled for remote check.',
      position: [-1.1, 0, 0.9],
    },
    {
      id: 'asset-fv102',
      tag: 'FV-102',
      name: 'Flow Control Valve',
      category: 'Valve / Piping',
      status: 'operational',
      phase: 'operations',
      cadSource: 'P&ID + Piping Spec',
      openFormat: 'DEXPI / USD',
      otTag: 'DCS.FV102.POS_PCT',
      coordinates: '29.7604° N, 95.3697° W · EL +1.2m',
      designPressure: '16.0 bar',
      operatingTemp: '52 °C',
      lastInspection: '2026-12-09',
      hazardRadius: 1.15,
      notes: 'Actuator stroke calibration verified within 0.4%.',
      position: [0.45, 0, 0.1],
    },
    {
      id: 'asset-v101',
      tag: 'V-101',
      name: '3-Phase Separator Vessel',
      category: 'Pressure Vessel',
      status: 'turnaround_hold',
      phase: 'turnaround',
      cadSource: 'PVElite + Revit BIM',
      openFormat: 'IFC 4.3 / USD',
      otTag: 'SIS.V101.PT_BAR',
      coordinates: '29.7604° N, 95.3696° W · EL +1.4m',
      designPressure: '24.0 bar',
      operatingTemp: '76 °C',
      lastInspection: '2026-10-29',
      hazardRadius: 2.5,
      notes: 'NDT weld thickness verification required before turnaround sign-off.',
      position: [2.0, 0, 0.0],
    },
    {
      id: 'asset-c204',
      tag: 'C-204',
      name: 'Stabilizer Column',
      category: 'Process Column',
      status: 'operational',
      phase: 'operations',
      cadSource: 'CAD Plant 3D',
      openFormat: 'IFC 4.3 / USD',
      otTag: 'DCS.C204.TOP_TEMP',
      coordinates: '29.7603° N, 95.3695° W · EL +0.0m',
      designPressure: '18.5 bar',
      operatingTemp: '112 °C',
      lastInspection: '2026-11-26',
      hazardRadius: 2.4,
      notes: 'Upper platform grating and handrail guards inspected.',
      position: [4.8, 0, -0.3],
    },
  ],
  inspections: [
    {
      id: 'insp-1',
      date: '2026-12-09',
      inspector: 'R. Patel',
      finding: 'FV-102 pneumatic seal leak test passed; zero drop across 15 min hold.',
      passed: true,
    },
    {
      id: 'insp-2',
      date: '2026-12-03',
      inspector: 'M. Haddad',
      finding: 'P-301A drive-end vibration trend slightly above baseline (3.8 mm/s).',
      passed: false,
    },
    {
      id: 'insp-3',
      date: '2026-11-26',
      inspector: 'L. Gomez',
      finding: 'C-204 upper platform access ladder and anchor bolts verified secure.',
      passed: true,
    },
  ],
  safetyItems: [
    {
      id: 'saf-1',
      assetId: 'asset-v101',
      title: 'Confirm pressure isolation LOTO blind points before entry',
      severity: 'high',
      resolved: false,
    },
    {
      id: 'saf-2',
      assetId: 'asset-p301a',
      title: 'Verify coupling guard bolts after thermal alignment check',
      severity: 'medium',
      resolved: false,
    },
    {
      id: 'saf-3',
      assetId: 'asset-c204',
      title: 'Overhead dropped-object exclusion zone cleared',
      severity: 'low',
      resolved: true,
    },
  ],
  turnaroundTasks: [
    {
      id: 'ta-1',
      assetId: 'asset-v101',
      title: 'UT thickness scan on north nozzle weld seam',
      owner: 'Integrity Team',
      done: false,
    },
    {
      id: 'ta-2',
      assetId: 'asset-p301a',
      title: 'Replace mechanical seal cartridge & re-laser align',
      owner: 'Rotating Crew',
      done: false,
    },
    {
      id: 'ta-3',
      assetId: 'asset-fv102',
      title: 'Loop-check smart positioner with DCS tag',
      owner: 'I&E Ops',
      done: true,
    },
    {
      id: 'ta-4',
      assetId: 'asset-t401',
      title: 'Baseline reality-capture scan archived to USD layer',
      owner: 'Digital Twin Ops',
      done: true,
    },
  ],
};

export function computeDataIntegrityScore(state: LifecycleWorkspaceState): number {
  if (state.assets.length === 0) return 0;
  let score = 0;
  let max = 0;
  for (const a of state.assets) {
    max += 4;
    if (a.cadSource.trim()) score += 1;
    if (a.openFormat.trim()) score += 1;
    if (a.otTag.trim()) score += 1;
    if (a.lastInspection.trim()) score += 1;
  }
  const resolvedSafety = state.safetyItems.filter((s) => s.resolved).length;
  const doneTa = state.turnaroundTasks.filter((t) => t.done).length;
  max += state.safetyItems.length + state.turnaroundTasks.length;
  score += resolvedSafety + doneTa;
  return max > 0 ? Math.round((score / max) * 100) : 100;
}

export function exportLifecycleCsv(state: LifecycleWorkspaceState): string {
  const header = [
    'Tag',
    'Name',
    'Category',
    'Status',
    'Phase',
    'CAD_Source',
    'Open_Format',
    'OT_Tag',
    'Coordinates',
    'Design_Pressure',
    'Operating_Temp',
    'Last_Inspection',
  ].join(',');
  const rows = state.assets.map((a) =>
    [
      a.tag,
      `"${a.name.replace(/"/g, '""')}"`,
      `"${a.category}"`,
      a.status,
      a.phase,
      `"${a.cadSource.replace(/"/g, '""')}"`,
      `"${a.openFormat.replace(/"/g, '""')}"`,
      a.otTag,
      `"${a.coordinates}"`,
      a.designPressure,
      a.operatingTemp,
      a.lastInspection,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
