import { AgentUsageData } from '../types/usage';

export const DEFAULT_AGENTS: AgentUsageData[] = [
  { // OpenAI plan information checked 2026-11-21: https://learn.chatgpt.com/docs/pricing
    id: 'codex',
    name: 'Codex',
    tagline: 'OpenAI coding agent',
    brandColor: '#FFFFFF',
    brandColorSecondary: '#E0E0E0',
    accentGlow: 'rgba(255, 255, 255, 0.35)',
    logoType: 'codex',
    currentTierId: 'free',
    currentUsage: 0,
    isPaidTier: false,
    isHidden: false,
    trackingMode: 'percentage',
    planNote: 'Proportional widths use monthly plan prices as a proxy, not usage limits; Free and Enterprise/Edu use placeholder widths. Business uses the monthly per-seat price. Codex limits depend on your plan and work; API billing is separate.',
    sourceUrl: 'https://learn.chatgpt.com/docs/pricing',
    usageUrl: 'https://chatgpt.com/codex/settings/usage',
    tiers: [
      { id: 'free', name: 'Free', threshold: 100, isPaid: false, proportionalWeight: 8 },
      { id: 'go', name: 'Go', threshold: 100, isPaid: true, proportionalWeight: 8 },
      { id: 'plus', name: 'Plus', threshold: 100, isPaid: true, proportionalWeight: 20 },
      { id: 'pro-100', name: 'Pro $100', threshold: 100, isPaid: true, proportionalWeight: 100 },
      { id: 'pro-200', name: 'Pro $200', threshold: 100, isPaid: true, proportionalWeight: 200 },
      { id: 'pro-500', name: 'Pro $500', threshold: 100, isPaid: true, proportionalWeight: 500 },
      { id: 'business', name: 'Business', threshold: 100, isPaid: true, proportionalWeight: 25 },
      { id: 'enterprise-edu', name: 'Enterprise / Edu', threshold: 100, isPaid: true, proportionalWeight: 8 },
    ],
  },
  { // Replit plan information checked 2026-11-21: https://docs.replit.com/chat/free-mode
    id: 'replit',
    name: 'Replit',
    tagline: 'AI app builder and development platform',
    brandColor: '#F26207',
    brandColorSecondary: '#FF9A56',
    accentGlow: 'rgba(242, 98, 7, 0.35)',
    logoType: 'replit',
    currentTierId: 'starter',
    currentUsage: 0,
    isPaidTier: false,
    isHidden: false,
    trackingMode: 'percentage',
    planNote: 'Track your Free Mode allowance. Proportional widths use Core and base Pro monthly credits ($20 and $100); Starter and Enterprise use placeholder widths. Power and Max use credits shared with other services.',
    sourceUrl: 'https://docs.replit.com/chat/free-mode',
    usageUrl: 'https://replit.com/settings/usage',
    tiers: [
      { id: 'starter', name: 'Starter', threshold: 100, isPaid: false, proportionalWeight: 20 },
      { id: 'core', name: 'Core', threshold: 100, isPaid: true, proportionalWeight: 20 },
      { id: 'pro', name: 'Pro', threshold: 100, isPaid: true, proportionalWeight: 100 },
      { id: 'enterprise', name: 'Enterprise', threshold: 100, isPaid: true, proportionalWeight: 20 },
    ],
  },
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
    unit: 'credits',
    tiers: [
      {
        id: 'free',
        name: 'Free',
        threshold: 50,
        isPaid: false
      },
      {
        id: 'pro',
        name: 'Pro',
        threshold: 300,
        isPaid: true
      },
      {
        id: 'pro+',
        name: 'Pro+',
        threshold: 1500,
        isPaid: true
      },
      {
        id: 'max',
        name: 'Max',
        threshold: 5000,
        isPaid: true
      }
    ]
  },
  {
    id: 'google-antigravity',
    name: 'Google Antigravity',
    tagline: 'Advanced Agentic Coding',
    brandColor: '#4285F4',
    brandColorSecondary: '#EA4335',
    accentGlow: 'rgba(66, 133, 244, 0.35)',
    logoType: 'google',
    currentTierId: 'individual',
    currentUsage: 0,
    isPaidTier: false,
    isHidden: false,
    tiers: [
      {
        id: 'individual',
        name: 'Individual',
        threshold: 100,
        isPaid: false
      },
      {
        id: 'plus',
        name: 'Google AI Plus',
        threshold: 200,
        isPaid: true
      },
      {
        id: 'pro',
        name: 'Google AI Pro',
        threshold: 500,
        isPaid: true
      },
      {
        id: 'ultra-5x',
        name: 'Google AI Ultra (5x)',
        threshold: 2500,
        isPaid: true
      },
      {
        id: 'ultra-20x',
        name: 'Google AI Ultra (20x)',
        threshold: 10000,
        isPaid: true
      }
    ]
  },
  {
    id: 'cursor',
    name: 'Cursor',
    tagline: 'The AI-first Code Editor',
    brandColor: '#F7F7F4',
    brandColorSecondary: '#44433C',
    accentGlow: 'rgba(38, 37, 30, 0.35)',
    logoType: 'cursor',
    currentTierId: 'free',
    currentUsage: 0,
    isPaidTier: false,
    isHidden: false,
    tiers: [
      {
        id: 'free',
        name: 'Hobby',
        threshold: 100,
        isPaid: false
      },
      {
        id: 'pro',
        name: 'Pro',
        threshold: 1000,
        isPaid: true
      },
      {
        id: 'pro+',
        name: 'Pro+',
        threshold: 3000,
        isPaid: true
      },
      {
        id: 'ultra',
        name: 'Ultra',
        threshold: 20000,
        isPaid: true
      }
    ]
  },
  {
    id: 'devin',
    name: 'Devin',
    tagline: 'The First AI Software Engineer',
    brandColor: '#FFFFFF',
    brandColorSecondary: '#E0E0E0',
    accentGlow: 'rgba(255, 255, 255, 0.35)',
    logoType: 'devin',
    currentTierId: 'free',
    currentUsage: 0,
    isPaidTier: false,
    isHidden: false,
    tiers: [
      {
        id: 'free',
        name: 'Free',
        threshold: 50,
        isPaid: false
      },
      {
        id: 'pro',
        name: 'Pro',
        threshold: 300,
        isPaid: true
      },
      {
        id: 'max',
        name: 'Max',
        threshold: 3000,
        isPaid: true
      }
    ]
  }
];
