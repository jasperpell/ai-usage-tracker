import { ToolUsageData } from '../types/usage';

export const INITIAL_TOOLS: ToolUsageData[] = [
  { // Claude Code stats: updated on 08-06-2026
    id: 'claude-code',
    name: 'Claude Code',
    tagline: 'Anthropic Agentic CLI & Coding Assistant',
    brandColor: '#CC785C',
    brandColorSecondary: '#E5987D',
    accentGlow: 'rgba(204, 120, 92, 0.35)',
    logoType: 'claude',
    currentTierId: 'none',
    currentUsage: 0,
    isPaidTier: true,
    isHidden: false,
    tiers: [
      {
        id: 'pro',
        name: 'Pro',
        threshold: 100,
        isPaid: true
      },
      {
        id: 'max-5x',
        name: 'Max 5x',
        threshold: 500,
        isPaid: true
      },
      {
        id: 'max-20x',
        name: 'Max 20x',
        threshold: 2000,
        isPaid: true
      }
    ]
  },
  { // GitHub Copilot stats: updated on 08-06-2026
    id: 'github-copilot',
    name: 'GitHub Copilot',
    tagline: 'AI Pair Programmer & Code Completion',
    brandColor: '#8534F3',
    brandColorSecondary: '#238636',
    accentGlow: 'rgba(133, 52, 243, 0.35)',
    logoType: 'copilot',
    currentTierId: 'free',
    currentUsage: 0,
    isPaidTier: false,
    isHidden: false,
    tiers: [
      {
        id: 'free',
        name: 'Free',
        threshold: 100,
        isPaid: false
      },
      {
        id: 'pro',
        name: 'Pro',
        threshold: 750,
        isPaid: true
      },
      {
        id: 'pro+',
        name: 'Pro+',
        threshold: 3500,
        isPaid: true
      },
      {
        id: 'max',
        name: 'Max',
        threshold: 10000,
        isPaid: true
      }
    ]
  }
];
