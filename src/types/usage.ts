export interface TierDefinition {
  id: string;
  name: string;
  threshold: number; // Percentage capacity for this tier (e.g. 100 = 100%, 200 = 200%)
  isPaid: boolean;
  proportionalWeight?: number; // Visual weight for independent plans, not a usage quota.
}

export interface Subscription {
  serviceId: string;
  tierId: string;
  // Keep malformed stored dates until the user replaces or removes them.
  endDate?: unknown;
}

export interface AgentUsageData {
  id: string;
  name: string;
  tagline: string;
  brandColor: string; // e.g. #D97757
  brandColorSecondary: string;
  accentGlow: string;
  logoType: 'claude' | 'copilot' | 'google' | 'cursor' | 'devin' | 'codex' | 'replit';
  tiers: TierDefinition[];
  currentTierId: string;
  currentUsage: number;
  isPaidTier: boolean;
  isHidden?: boolean;
  unit?: string;
  trackingMode?: 'percentage';
  planNote?: string;
  sourceUrl?: string;
  usageUrl?: string;
  updatedAt?: number;
}

export type ToolUsageData = AgentUsageData;

