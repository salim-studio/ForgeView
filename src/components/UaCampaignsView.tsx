import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  buildCampaignName,
  computeRecommendedDailyBudget,
  exportUaCampaignsCsv,
  GEO_OPTIONS,
  getBidDeltaPct,
  getCreativeRecommendation,
  INITIAL_UA_STATE,
  type CreativeModeration,
  type CreativePack,
  type MmpProvider,
  type UaCampaign,
  type UaGoal,
  type UaPlatform,
  type UaRevenueModel,
  type UaWorkspaceState,
} from '../data/uaData';
import { ForgeProject, Language } from '../types/forge';
import { downloadTextFile } from '../utils/roboticsFormats';

const UA_STORAGE_KEY = 'forgeview-ua-campaigns-v1';

function loadUaState(): UaWorkspaceState {
  if (typeof window === 'undefined') return INITIAL_UA_STATE;
  try {
    const raw = window.localStorage.getItem(UA_STORAGE_KEY);
    if (!raw) return INITIAL_UA_STATE;
    const parsed = JSON.parse(raw) as UaWorkspaceState;
    if (parsed && Array.isArray(parsed.campaigns) && parsed.campaigns.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore malformed saved state.
  }
  return INITIAL_UA_STATE;
}

interface UaCampaignsViewProps {
  project: ForgeProject;
  language: Language;
}

export function UaCampaignsView({ project, language }: UaCampaignsViewProps) {
  const isAr = language === 'ar';
  const [state, setState] = useState<UaWorkspaceState>(loadUaState);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    () => loadUaState().campaigns[0]?.id ?? ''
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(UA_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors.
    }
  }, [state]);

  const selectedCampaign = useMemo(
    () => state.campaigns.find((c) => c.id === selectedCampaignId) ?? state.campaigns[0],
    [state.campaigns, selectedCampaignId]
  );

  const campaignPacks = useMemo(
    () => state.creativePacks.filter((p) => p.campaignId === selectedCampaign?.id),
    [state.creativePacks, selectedCampaign]
  );

  const activePackCount = campaignPacks.filter((p) => p.enabled).length;

  const recommendedBudget = selectedCampaign
    ? computeRecommendedDailyBudget(selectedCampaign, activePackCount)
    : 0;

  const bidDelta = selectedCampaign ? getBidDeltaPct(selectedCampaign) : 0;
  const bidGuardrailWarn =
    selectedCampaign?.status === 'learning' && Math.abs(bidDelta) > 15;

  const totalDailyBudget = state.campaigns
    .filter((c) => c.status !== 'paused')
    .reduce((sum, c) => sum + c.dailyBudgetUsd, 0);

  const avgD1 = useMemo(() => {
    const enabled = campaignPacks.filter((p) => p.enabled);
    if (enabled.length === 0) return 0;
    return Math.round(enabled.reduce((s, p) => s + p.d1RetentionPct, 0) / enabled.length);
  }, [campaignPacks]);

  const avgRoasD7 = useMemo(() => {
    const enabled = campaignPacks.filter((p) => p.enabled);
    if (enabled.length === 0) return 0;
    return Math.round(enabled.reduce((s, p) => s + p.roasD7Pct, 0) / enabled.length);
  }, [campaignPacks]);

  const updateCampaign = (id: string, patch: Partial<UaCampaign>) => {
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.map((c) => {
        if (c.id !== id) return c;
        const next = { ...c, ...patch };
        if (patch.platform || patch.geo || patch.goal) {
          next.name = buildCampaignName(project.name, next.platform, next.geo, next.goal);
        }
        return next;
      }),
    }));
  };

  const addCampaign = () => {
    const id = `cmp-${Date.now()}`;
    const next: UaCampaign = {
      id,
      name: buildCampaignName(project.name, 'Android', 'US', 'ROAS_D7'),
      platform: 'Android',
      geo: 'US',
      goal: 'ROAS_D7',
      revenueModel: 'HYBRID',
      status: 'learning',
      dailyBudgetUsd: 600,
      targetBid: 38,
      previousBid: 38,
      estimatedCpiUsd: 2.8,
      payerRatePct: 5.0,
      eventName: 'purchase_hybrid',
    };
    setState((prev) => ({ ...prev, campaigns: [...prev.campaigns, next] }));
    setSelectedCampaignId(id);
  };

  const deleteCampaign = (id: string) => {
    if (state.campaigns.length <= 1) return;
    setState((prev) => ({
      ...prev,
      campaigns: prev.campaigns.filter((c) => c.id !== id),
      creativePacks: prev.creativePacks.filter((p) => p.campaignId !== id),
    }));
    const fallback = state.campaigns.find((c) => c.id !== id);
    if (fallback && selectedCampaignId === id) setSelectedCampaignId(fallback.id);
  };

  const addCreativePack = () => {
    if (!selectedCampaign) return;
    const num = campaignPacks.length + 1;
    const next: CreativePack = {
      id: `cp-${Date.now()}`,
      name: `CP0${num} · New Creative Variation`,
      campaignId: selectedCampaign.id,
      enabled: true,
      moderation: 'draft',
      hasPortraitVideo: true,
      hasLandscapeVideo: false,
      hasEndCard: true,
      hasPlayable: false,
      cpiUsd: selectedCampaign.estimatedCpiUsd,
      d1RetentionPct: 36,
      d7RetentionPct: 12,
      roasD7Pct: 35,
    };
    setState((prev) => ({ ...prev, creativePacks: [...prev.creativePacks, next] }));
  };

  const updatePack = (id: string, patch: Partial<CreativePack>) => {
    setState((prev) => ({
      ...prev,
      creativePacks: prev.creativePacks.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const deletePack = (id: string) => {
    setState((prev) => ({
      ...prev,
      creativePacks: prev.creativePacks.filter((p) => p.id !== id),
    }));
  };

  // Cohort ROAS curve projected cleanly from entered D7 ROAS average
  const cohortPoints = useMemo(() => {
    const baseD7 = avgRoasD7 || 35;
    return [
      { day: 'D1', val: Math.round(baseD7 * 0.42) },
      { day: 'D3', val: Math.round(baseD7 * 0.68) },
      { day: 'D7', val: baseD7 },
      { day: 'D14', val: Math.round(baseD7 * 1.28) },
      { day: 'D28', val: Math.round(baseD7 * 1.62) },
    ];
  }, [avgRoasD7]);

  const targetRoasLine =
    selectedCampaign && (selectedCampaign.goal === 'ROAS_D7' || selectedCampaign.goal === 'ROAS_D28')
      ? selectedCampaign.targetBid
      : 40;

  const maxChartY = Math.max(80, targetRoasLine + 20, ...cohortPoints.map((p) => p.val + 12));

  return (
    <section className="space-y-4">
      {/* Header & App / MMP Setup Bar */}
      <div className="rounded-xl bg-white border border-[#E2E5EA] px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-base sm:text-lg font-semibold text-[#111827] leading-tight">
            {isAr ? 'مخطط حملات Unity Ads لجذب اللاعبين (UA)' : 'Unity Ads User Acquisition Studio'}
          </h1>
          <p className="text-[11px] text-[#5B6472]">
            {isAr
              ? 'إعداد MMP وربط المتجر، إدارة المزايدات والميزانية، وحزم الإعلانات (Creative Packs) وقياس ROAS'
              : 'Planning calculator for MMP attribution, ROAS/CPI bidding, learning-phase budgets & Creative Packs'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadTextFile('unity_ads_ua_plan.csv', exportUaCampaignsCsv(state), 'text/csv')
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F4F5F7] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV Plan</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                'unity_ads_ua_workspace.json',
                JSON.stringify(state, null, 2),
                'application/json'
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-[#F4F5F7] border border-[#D8DCE3] text-xs font-medium text-[#111827] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
          <button
            type="button"
            onClick={addCampaign}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isAr ? 'حملة جديدة' : 'New Campaign'}</span>
          </button>
        </div>
      </div>

      {/* Phase 1: Store & MMP Readiness Strip */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 rounded-xl bg-white border border-[#E2E5EA] p-3.5 space-y-2">
          <div className="text-[11px] font-semibold text-[#5B6472]">App Store Link</div>
          <input
            dir="ltr"
            value={state.storeUrl}
            onChange={(e) => setState((prev) => ({ ...prev, storeUrl: e.target.value }))}
            className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] text-xs font-code text-[#111827]"
          />
        </div>

        <div className="md:col-span-3 rounded-xl bg-white border border-[#E2E5EA] p-3.5 space-y-2">
          <div className="text-[11px] font-semibold text-[#5B6472]">MMP Attribution Partner</div>
          <div className="flex items-center gap-2">
            <select
              value={state.mmp}
              onChange={(e) => setState((prev) => ({ ...prev, mmp: e.target.value as MmpProvider }))}
              className="flex-1 px-2.5 py-1.5 rounded-md border border-[#D8DCE3] bg-white text-xs font-medium text-[#111827]"
            >
              {(['AppsFlyer', 'Adjust', 'Tenjin', 'Singular'] as const).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-[11px] text-[#374151] cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={state.postbacksVerified}
                onChange={(e) =>
                  setState((prev) => ({ ...prev, postbacksVerified: e.target.checked }))
                }
                className="accent-[#2563EB]"
              />
              <span>Postbacks</span>
            </label>
          </div>
        </div>

        <div className="md:col-span-4 rounded-xl bg-white border border-[#E2E5EA] p-3.5 flex items-center justify-between gap-4">
          <div className="flex-1">
            <div className="flex justify-between text-[11px] mb-1">
              <span className="font-semibold text-[#5B6472]">Vector Data Warm-Up</span>
              <span className="font-code font-semibold text-[#111827] tabular-nums">
                {state.warmupDaysComplete}/14d
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={14}
              value={state.warmupDaysComplete}
              onChange={(e) =>
                setState((prev) => ({ ...prev, warmupDaysComplete: Number(e.target.value) }))
              }
              className="w-full studio-slider"
            />
          </div>
          <div className="text-right shrink-0">
            <div className="text-[10px] text-[#5B6472]">Active Daily</div>
            <div className="font-code font-semibold text-sm text-[#2563EB] tabular-nums">
              ${totalDailyBudget.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Campaign List + Config / Creative Packs / Cohort Curve */}
      <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] gap-4 items-start">
        {/* Left: Campaigns List */}
        <aside className="rounded-xl bg-white border border-[#E2E5EA] p-3 space-y-2">
          <div className="px-1 flex items-center justify-between text-xs font-semibold text-[#5B6472]">
            <span>{isAr ? 'الحملات' : 'Campaigns'} ({state.campaigns.length})</span>
            <span>Goal · Cap</span>
          </div>
          {state.campaigns.map((cmp) => {
            const active = cmp.id === selectedCampaign?.id;
            return (
              <div
                key={cmp.id}
                onClick={() => setSelectedCampaignId(cmp.id)}
                className={`rounded-lg border p-3 transition-colors cursor-pointer space-y-1.5 ${
                  active
                    ? 'bg-[#EFF6FF] border-[#2563EB]'
                    : 'bg-[#F8F9FB] border-[#E2E5EA] hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span dir="ltr" className="font-code text-xs font-semibold text-[#111827] break-all">
                    {cmp.name}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      updateCampaign(cmp.id, {
                        status: cmp.status === 'paused' ? 'live' : 'paused',
                      });
                    }}
                    className="p-1 rounded hover:bg-white text-[#374151] cursor-pointer shrink-0"
                    title={cmp.status === 'paused' ? 'Resume' : 'Pause'}
                  >
                    {cmp.status === 'paused' ? (
                      <Play className="w-3.5 h-3.5 text-[#2563EB]" />
                    ) : (
                      <Pause className="w-3.5 h-3.5 text-[#5B6472]" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px] font-code">
                  <span
                    className={`font-medium ${
                      cmp.status === 'live'
                        ? 'text-emerald-700'
                        : cmp.status === 'learning'
                          ? 'text-amber-600'
                          : 'text-[#6B7280]'
                    }`}
                  >
                    {cmp.status.toUpperCase()} · {cmp.goal}
                  </span>
                  <span className="text-[#111827] font-semibold tabular-nums">
                    ${cmp.dailyBudgetUsd}/d
                  </span>
                </div>
              </div>
            );
          })}
        </aside>

        {/* Right: Active Campaign Configuration + Cohort Chart + Creative Packs */}
        {selectedCampaign && (
          <div className="space-y-4">
            {/* Campaign Config & Learning Phase Budget Calculator */}
            <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div dir="ltr" className="font-code text-sm font-bold text-[#111827]">
                    {selectedCampaign.name}
                  </div>
                  <div className="text-[11px] text-[#5B6472]">
                    Auto-generated Unity naming convention · Adjust goal, geo, budget, and target bid
                  </div>
                </div>
                {state.campaigns.length > 1 && (
                  <button
                    type="button"
                    onClick={() => deleteCampaign(selectedCampaign.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#E2E5EA] hover:bg-red-50 hover:text-red-700 text-xs text-[#5B6472] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">Platform</span>
                  <select
                    value={selectedCampaign.platform}
                    onChange={(e) =>
                      updateCampaign(selectedCampaign.id, {
                        platform: e.target.value as UaPlatform,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] bg-white"
                  >
                    <option value="iOS">iOS</option>
                    <option value="Android">Android</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">Geo Tier</span>
                  <select
                    value={selectedCampaign.geo}
                    onChange={(e) => updateCampaign(selectedCampaign.id, { geo: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] bg-white"
                  >
                    {GEO_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">Optimization Goal</span>
                  <select
                    value={selectedCampaign.goal}
                    onChange={(e) =>
                      updateCampaign(selectedCampaign.id, { goal: e.target.value as UaGoal })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] bg-white"
                  >
                    <option value="CPI">CPI (Installs)</option>
                    <option value="EVENT">Event Opt.</option>
                    <option value="ROAS_D7">ROAS D7</option>
                    <option value="ROAS_D28">ROAS D28</option>
                  </select>
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">Revenue Model</span>
                  <select
                    value={selectedCampaign.revenueModel}
                    onChange={(e) =>
                      updateCampaign(selectedCampaign.id, {
                        revenueModel: e.target.value as UaRevenueModel,
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] bg-white"
                  >
                    <option value="HYBRID">Hybrid</option>
                    <option value="IAP">IAP</option>
                    <option value="AD_REV">Ad Revenue</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">Daily Budget ($)</span>
                  <input
                    type="number"
                    min={50}
                    step={50}
                    value={selectedCampaign.dailyBudgetUsd}
                    onChange={(e) =>
                      updateCampaign(selectedCampaign.id, {
                        dailyBudgetUsd: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] font-code"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">
                    {selectedCampaign.goal.startsWith('ROAS') ? 'Target ROAS (%)' : 'Target Bid ($)'}
                  </span>
                  <input
                    type="number"
                    step={selectedCampaign.goal.startsWith('ROAS') ? 1 : 0.05}
                    value={selectedCampaign.targetBid}
                    onChange={(e) =>
                      updateCampaign(selectedCampaign.id, {
                        targetBid: Math.max(0.1, Number(e.target.value)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] font-code"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">Est. CPI ($)</span>
                  <input
                    type="number"
                    step={0.1}
                    value={selectedCampaign.estimatedCpiUsd}
                    onChange={(e) =>
                      updateCampaign(selectedCampaign.id, {
                        estimatedCpiUsd: Math.max(0.2, Number(e.target.value)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] font-code"
                  />
                </label>

                <label className="space-y-1 text-xs">
                  <span className="text-[#5B6472] font-medium">Payer Rate (%)</span>
                  <input
                    type="number"
                    step={0.5}
                    value={selectedCampaign.payerRatePct}
                    onChange={(e) =>
                      updateCampaign(selectedCampaign.id, {
                        payerRatePct: Math.max(0.5, Number(e.target.value)),
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#D8DCE3] font-code"
                  />
                </label>
              </div>

              {/* Guardrail Feedback Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg bg-[#F4F5F7] border border-[#E2E5EA] p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#111827]">Learning-Phase Budget Check</span>
                    <span className="font-code font-semibold tabular-nums text-[#2563EB]">
                      Rec: ${recommendedBudget.toLocaleString()}/d
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#DCE1E8] overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        selectedCampaign.dailyBudgetUsd >= recommendedBudget
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                      style={{
                        width: `${Math.min(
                          100,
                          Math.round((selectedCampaign.dailyBudgetUsd / Math.max(1, recommendedBudget)) * 100)
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-[#5B6472]">
                    {selectedCampaign.dailyBudgetUsd >= recommendedBudget
                      ? 'Sufficient headroom for active creative packs and algorithm learning.'
                      : 'Increase daily cap to avoid starving learning (aim for ≥10 purchasers or 200 installs/day).'}
                  </div>
                </div>

                <div
                  className={`rounded-lg border p-3 text-xs flex items-start gap-2.5 ${
                    bidGuardrailWarn
                      ? 'bg-[#FEF3C7] border-[#FCD34D] text-[#92400E]'
                      : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#374151]'
                  }`}
                >
                  {bidGuardrailWarn ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold">
                      {bidGuardrailWarn
                        ? `Bid changed ${bidDelta.toFixed(1)}% (> ±15% guardrail)`
                        : 'Bid Stability Guardrail OK'}
                    </div>
                    <div className="text-[11px] opacity-85 mt-0.5">
                      During learning, keep bid adjustments within ±15% of previous value ({selectedCampaign.previousBid}).
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Cohort ROAS Curve + KPI Snapshot */}
            <div className="grid grid-cols-1 xl:grid-cols-[1fr_240px] gap-4">
              <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827]">
                    Projected ROAS Cohort Curve (D1 → D28) vs Target ({targetRoasLine}%)
                  </span>
                  <span className="text-[11px] text-[#5B6472]">Editable input estimate</span>
                </div>
                <svg viewBox="0 0 460 155" className="w-full h-auto">
                  {/* Horizontal gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const y = 130 - f * 108;
                    return (
                      <line key={f} x1="36" y1={y} x2="440" y2={y} stroke="#E5E7EB" strokeWidth="1" />
                    );
                  })}
                  {/* Target ROAS dashed line */}
                  {(() => {
                    const ty = 130 - (targetRoasLine / maxChartY) * 108;
                    return (
                      <>
                        <line
                          x1="36"
                          y1={ty}
                          x2="440"
                          y2={ty}
                          stroke="#D97706"
                          strokeWidth="1.5"
                          strokeDasharray="5 4"
                        />
                        <text x="438" y={ty - 4} textAnchor="end" fontSize="9" fill="#B45309" fontWeight="600">
                          tROAS {targetRoasLine}%
                        </text>
                      </>
                    );
                  })()}
                  {/* Curve path */}
                  {(() => {
                    const pts = cohortPoints.map((p, i) => ({
                      x: 64 + i * 86,
                      y: 130 - (p.val / maxChartY) * 108,
                      ...p,
                    }));
                    const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');
                    return (
                      <>
                        <path d={d} fill="none" stroke="#2563EB" strokeWidth="2.5" strokeLinejoin="round" />
                        {pts.map((p) => (
                          <g key={p.day}>
                            <circle cx={p.x} cy={p.y} r="4.5" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.5" />
                            <text x={p.x} y={p.y - 10} textAnchor="middle" fontSize="10" fill="#111827" fontWeight="600">
                              {p.val}%
                            </text>
                            <text x={p.x} y="148" textAnchor="middle" fontSize="10" fill="#5B6472">
                              {p.day}
                            </text>
                          </g>
                        ))}
                      </>
                    );
                  })()}
                </svg>
              </div>

              <div className="rounded-xl bg-white border border-[#E2E5EA] p-4 grid grid-cols-2 xl:grid-cols-1 gap-3">
                <div className="rounded-lg bg-[#F4F5F7] p-3">
                  <div className="text-[11px] text-[#5B6472]">Avg D1 Retention</div>
                  <div className="font-code text-xl font-bold text-[#111827] tabular-nums">{avgD1}%</div>
                </div>
                <div className="rounded-lg bg-[#F4F5F7] p-3">
                  <div className="text-[11px] text-[#5B6472]">Avg D7 ROAS</div>
                  <div className="font-code text-xl font-bold text-[#2563EB] tabular-nums">{avgRoasD7}%</div>
                </div>
                <div className="rounded-lg bg-[#F4F5F7] p-3 col-span-2 xl:col-span-1">
                  <div className="text-[11px] text-[#5B6472]">Active Creative Packs</div>
                  <div className="font-code text-xl font-bold text-[#111827] tabular-nums">
                    {activePackCount} / {campaignPacks.length}
                  </div>
                </div>
              </div>
            </div>

            {/* Creative Packs Table */}
            <div className="rounded-xl bg-white border border-[#E2E5EA] overflow-hidden">
              <div className="px-4 py-3 bg-[#F8F9FB] border-b border-[#E2E5EA] flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-xs sm:text-sm font-semibold text-[#111827]">
                    Creative Packs ({campaignPacks.length})
                  </h2>
                  <p className="text-[11px] text-[#5B6472]">
                    Group portrait/landscape video, end card & playable ads per campaign
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addCreativePack}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Pack</span>
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-[#FCFDFF] border-b border-[#E2E5EA] text-[#5B6472] text-[11px]">
                    <tr>
                      <th className="text-left px-3 py-2 font-semibold">Creative Pack</th>
                      <th className="text-left px-2 py-2 font-semibold">Assets</th>
                      <th className="text-left px-2 py-2 font-semibold">Moderation</th>
                      <th className="text-right px-2 py-2 font-semibold">CPI $</th>
                      <th className="text-right px-2 py-2 font-semibold">D1 %</th>
                      <th className="text-right px-2 py-2 font-semibold">ROAS D7 %</th>
                      <th className="text-left px-3 py-2 font-semibold">Action Signal</th>
                      <th className="px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF0F4]">
                    {campaignPacks.map((pack) => {
                      const rec = getCreativeRecommendation(pack, targetRoasLine);
                      return (
                        <tr key={pack.id} className={!pack.enabled ? 'opacity-55' : ''}>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={pack.enabled}
                                onChange={(e) => updatePack(pack.id, { enabled: e.target.checked })}
                                className="accent-[#2563EB]"
                              />
                              <input
                                value={pack.name}
                                onChange={(e) => updatePack(pack.id, { name: e.target.value })}
                                className="font-medium text-[#111827] bg-transparent border-b border-transparent focus:border-[#2563EB] outline-none min-w-[160px]"
                              />
                            </div>
                          </td>
                          <td className="px-2 py-2.5">
                            <div className="flex items-center gap-1.5 text-[10px] font-code">
                              {(
                                [
                                  ['hasPortraitVideo', '9:16'],
                                  ['hasLandscapeVideo', '16:9'],
                                  ['hasEndCard', 'EC'],
                                  ['hasPlayable', 'PLY'],
                                ] as const
                              ).map(([field, lbl]) => (
                                <button
                                  key={field}
                                  type="button"
                                  onClick={() => updatePack(pack.id, { [field]: !pack[field] })}
                                  className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                                    pack[field]
                                      ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8] font-semibold'
                                      : 'bg-[#F4F5F7] border-[#E2E5EA] text-[#9CA3AF]'
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          </td>
                          <td className="px-2 py-2.5">
                            <select
                              value={pack.moderation}
                              onChange={(e) =>
                                updatePack(pack.id, {
                                  moderation: e.target.value as CreativeModeration,
                                })
                              }
                              className="px-1.5 py-1 rounded border border-[#D8DCE3] bg-white text-[11px]"
                            >
                              <option value="approved">Approved</option>
                              <option value="in_review">In Review</option>
                              <option value="draft">Draft</option>
                            </select>
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            <input
                              type="number"
                              step={0.1}
                              value={pack.cpiUsd}
                              onChange={(e) =>
                                updatePack(pack.id, { cpiUsd: Math.max(0.1, Number(e.target.value)) })
                              }
                              className="w-14 text-right font-code px-1 py-0.5 border border-[#E2E5EA] rounded tabular-nums"
                            />
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={pack.d1RetentionPct}
                              onChange={(e) =>
                                updatePack(pack.id, {
                                  d1RetentionPct: Math.min(100, Math.max(0, Number(e.target.value))),
                                })
                              }
                              className="w-14 text-right font-code px-1 py-0.5 border border-[#E2E5EA] rounded tabular-nums"
                            />
                          </td>
                          <td className="px-2 py-2.5 text-right">
                            <input
                              type="number"
                              min={0}
                              value={pack.roasD7Pct}
                              onChange={(e) =>
                                updatePack(pack.id, { roasD7Pct: Math.max(0, Number(e.target.value)) })
                              }
                              className="w-14 text-right font-code px-1 py-0.5 border border-[#E2E5EA] rounded tabular-nums"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-[11px] font-medium whitespace-nowrap">
                            <span
                              className={
                                rec.status === 'scale'
                                  ? 'text-emerald-700'
                                  : rec.status === 'pause'
                                    ? 'text-red-600'
                                    : 'text-[#5B6472]'
                              }
                            >
                              {rec.label}
                            </span>
                          </td>
                          <td className="px-2 py-2.5">
                            <button
                              type="button"
                              onClick={() => deletePack(pack.id)}
                              className="p-1 text-[#9CA3AF] hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                    {campaignPacks.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-6 text-center text-xs text-[#6B7280]">
                          No creative packs linked yet — click <strong>Add Pack</strong> to attach video, end card & playable ads.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
