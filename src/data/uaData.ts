export type UaPlatform = 'iOS' | 'Android';
export type UaGoal = 'CPI' | 'EVENT' | 'ROAS_D7' | 'ROAS_D28';
export type UaRevenueModel = 'IAP' | 'AD_REV' | 'HYBRID';
export type UaCampaignStatus = 'live' | 'learning' | 'paused';
export type CreativeModeration = 'approved' | 'in_review' | 'draft';
export type MmpProvider = 'AppsFlyer' | 'Adjust' | 'Tenjin' | 'Singular';

export interface CreativePack {
  id: string;
  name: string;
  campaignId: string;
  enabled: boolean;
  moderation: CreativeModeration;
  hasPortraitVideo: boolean;
  hasLandscapeVideo: boolean;
  hasEndCard: boolean;
  hasPlayable: boolean;
  cpiUsd: number;
  d1RetentionPct: number;
  d7RetentionPct: number;
  roasD7Pct: number;
}

export interface UaCampaign {
  id: string;
  name: string;
  platform: UaPlatform;
  geo: string;
  goal: UaGoal;
  revenueModel: UaRevenueModel;
  status: UaCampaignStatus;
  dailyBudgetUsd: number;
  targetBid: number; // CPI ($) or tROAS (%)
  previousBid: number; // Used to enforce ±15% learning-phase guardrail
  estimatedCpiUsd: number;
  payerRatePct: number;
  eventName: string;
}

export interface UaWorkspaceState {
  storeUrl: string;
  mmp: MmpProvider;
  postbacksVerified: boolean;
  warmupDaysComplete: number;
  campaigns: UaCampaign[];
  creativePacks: CreativePack[];
}

export const GEO_OPTIONS = ['US', 'GB', 'DE', 'CA', 'JP', 'KR', 'SA', 'AE', 'BR'];

export const INITIAL_UA_STATE: UaWorkspaceState = {
  storeUrl: 'https://apps.apple.com/app/forgeview-demo/id000000000',
  mmp: 'AppsFlyer',
  postbacksVerified: true,
  warmupDaysComplete: 14,
  campaigns: [
    {
      id: 'cmp-ios-us-roas',
      name: 'ForgeGame_iOS_US_ROAS_D7',
      platform: 'iOS',
      geo: 'US',
      goal: 'ROAS_D7',
      revenueModel: 'HYBRID',
      status: 'live',
      dailyBudgetUsd: 1200,
      targetBid: 42, // 42% D7 tROAS
      previousBid: 40,
      estimatedCpiUsd: 4.8,
      payerRatePct: 6.5,
      eventName: 'purchase_hybrid',
    },
    {
      id: 'cmp-and-gb-cpi',
      name: 'ForgeGame_Android_GB_CPI',
      platform: 'Android',
      geo: 'GB',
      goal: 'CPI',
      revenueModel: 'AD_REV',
      status: 'learning',
      dailyBudgetUsd: 420,
      targetBid: 1.95, // $1.95 target CPI
      previousBid: 1.85,
      estimatedCpiUsd: 1.9,
      payerRatePct: 3.2,
      eventName: 'install',
    },
    {
      id: 'cmp-ios-de-evt',
      name: 'ForgeGame_iOS_DE_EVENT',
      platform: 'iOS',
      geo: 'DE',
      goal: 'EVENT',
      revenueModel: 'IAP',
      status: 'paused',
      dailyBudgetUsd: 550,
      targetBid: 6.5,
      previousBid: 6.5,
      estimatedCpiUsd: 3.1,
      payerRatePct: 5.0,
      eventName: 'tutorial_complete',
    },
  ],
  creativePacks: [
    {
      id: 'cp-playable-core',
      name: 'CP01 · Interactive Boss Playable',
      campaignId: 'cmp-ios-us-roas',
      enabled: true,
      moderation: 'approved',
      hasPortraitVideo: true,
      hasLandscapeVideo: true,
      hasEndCard: true,
      hasPlayable: true,
      cpiUsd: 4.2,
      d1RetentionPct: 44,
      d7RetentionPct: 18,
      roasD7Pct: 48,
    },
    {
      id: 'cp-gameplay-loop',
      name: 'CP02 · 30s Fast Build Loop',
      campaignId: 'cmp-ios-us-roas',
      enabled: true,
      moderation: 'approved',
      hasPortraitVideo: true,
      hasLandscapeVideo: true,
      hasEndCard: true,
      hasPlayable: false,
      cpiUsd: 3.6,
      d1RetentionPct: 24,
      d7RetentionPct: 7,
      roasD7Pct: 22,
    },
    {
      id: 'cp-launch-teaser',
      name: 'CP03 · Soft Launch Action Cut',
      campaignId: 'cmp-and-gb-cpi',
      enabled: true,
      moderation: 'in_review',
      hasPortraitVideo: true,
      hasLandscapeVideo: false,
      hasEndCard: true,
      hasPlayable: false,
      cpiUsd: 1.85,
      d1RetentionPct: 39,
      d7RetentionPct: 14,
      roasD7Pct: 34,
    },
  ],
};

export function buildCampaignName(
  gameName: string,
  platform: UaPlatform,
  geo: string,
  goal: UaGoal
): string {
  const clean = gameName.replace(/[^a-zA-Z0-9]+/g, '') || 'ForgeGame';
  return `${clean}_${platform}_${geo}_${goal}`;
}

export function computeRecommendedDailyBudget(
  campaign: UaCampaign,
  activePacksCount: number
): number {
  const packsFloor = Math.max(1, activePacksCount) * 75;
  if (campaign.goal === 'ROAS_D7' || campaign.goal === 'ROAS_D28') {
    const payerFrac = Math.max(0.01, campaign.payerRatePct / 100);
    // Unity Ads rule: ~10 purchasers/day to clear ROAS learning phase
    const purchaseFloor = Math.round((10 / payerFrac) * Math.max(0.5, campaign.estimatedCpiUsd));
    return Math.max(packsFloor, purchaseFloor);
  }
  // CPI / AdRev volume rule: ~200 installs/day during learning
  const installFloor = Math.round(200 * Math.max(0.5, campaign.estimatedCpiUsd));
  return Math.max(packsFloor, installFloor);
}

export function getBidDeltaPct(campaign: UaCampaign): number {
  if (!campaign.previousBid) return 0;
  return ((campaign.targetBid - campaign.previousBid) / campaign.previousBid) * 100;
}

export function getCreativeRecommendation(pack: CreativePack, targetRoasPct: number): {
  status: 'scale' | 'watch' | 'pause';
  label: string;
} {
  if (!pack.hasPortraitVideo || !pack.hasEndCard) {
    return { status: 'watch', label: 'Missing required video/end card' };
  }
  if (pack.d1RetentionPct < 28 && pack.roasD7Pct < targetRoasPct * 0.7) {
    return { status: 'pause', label: 'Low D1 retention — pause pack' };
  }
  if (pack.roasD7Pct >= targetRoasPct && pack.d1RetentionPct >= 35) {
    return { status: 'scale', label: 'Meets tROAS — ready to scale' };
  }
  return { status: 'watch', label: 'Gathering cohort data' };
}

export function exportUaCampaignsCsv(state: UaWorkspaceState): string {
  const header = [
    'Campaign_Name',
    'Platform',
    'Geo',
    'Goal',
    'Revenue_Model',
    'Status',
    'Daily_Budget_USD',
    'Target_Bid',
    'Est_CPI_USD',
    'Payer_Rate_Pct',
  ].join(',');
  const rows = state.campaigns.map((c) =>
    [
      `"${c.name}"`,
      c.platform,
      c.geo,
      c.goal,
      c.revenueModel,
      c.status,
      c.dailyBudgetUsd,
      c.targetBid,
      c.estimatedCpiUsd,
      c.payerRatePct,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
