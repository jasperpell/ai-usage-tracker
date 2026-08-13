export interface TierDefinition {
  id: string;
  name: string;
  threshold: number; // Percentage capacity for this tier (e.g. 100 = 100%, 200 = 200%)
  isPaid: boolean;
}

export interface AgentUsageData {
  id: string;
  name: string;
  tagline: string;
  brandColor: string; // e.g. #D97757
  brandColorSecondary: string;
  accentGlow: string;
  logoType: 'claude' | 'copilot' | 'google' | 'cursor' | 'devin';
  tiers: TierDefinition[];
  currentTierId: string;
  currentUsage: number;
  isPaidTier: boolean;
  isHidden?: boolean;
  unit?: string;
}

export type ToolUsageData = AgentUsageData;

