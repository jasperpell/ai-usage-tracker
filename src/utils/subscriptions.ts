import { Subscription, ToolUsageData } from '../types/usage';

export const getBaselineTierId = (tool: ToolUsageData): string =>
  tool.tiers.find((tier) => !tier.isPaid || tier.id === 'free')?.id ?? 'none';

export const getLocalDateString = (date = new Date()): string => {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isValidEndDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000-')) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export const isSubscriptionActive = ({ endDate }: Subscription, today: string): boolean =>
  endDate === undefined || (isValidEndDate(endDate) && endDate >= today);

export const getDaysRemaining = (endDate: string, today: string): number => {
  const toUtcMidnight = (value: string) => Date.parse(`${value}T00:00:00Z`);
  return (toUtcMidnight(endDate) - toUtcMidnight(today)) / 86_400_000;
};

export const getEffectiveTierId = (
  tool: ToolUsageData,
  subscriptions: Subscription[],
  today: string,
): string => {
  const subscription = subscriptions.find(
    (item) => item.serviceId === tool.id && isSubscriptionActive(item, today),
  );
  const subscriptionTier = subscription && tool.tiers.find((tier) => tier.id === subscription.tierId);
  if (!subscription || !subscriptionTier?.isPaid) return getBaselineTierId(tool);
  return subscription.tierId;
};

export const migrateLegacyTierSelections = (
  legacyTools: unknown,
  availableTools: ToolUsageData[],
): Subscription[] => {
  if (!Array.isArray(legacyTools)) return [];
  return legacyTools.flatMap((entry): Subscription[] => {
    if (
      typeof entry !== 'object'
      || entry === null
      || !('id' in entry)
      || typeof entry.id !== 'string'
      || !('currentTierId' in entry)
      || typeof entry.currentTierId !== 'string'
    ) return [];
    const tool = availableTools.find((item) => item.id === entry.id);
    if (!tool) return [];
    const tier = tool.tiers.find((item) => item.id === entry.currentTierId);
    return tier?.isPaid ? [{ serviceId: tool.id, tierId: tier.id }] : [];
  });
};
