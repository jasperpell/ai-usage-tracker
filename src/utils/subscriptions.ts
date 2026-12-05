import { Subscription, ToolUsageData } from '../types/usage';

export const getBaselineTierId = (tool: ToolUsageData): string =>
  tool.tiers.find((tier) => !tier.isPaid || tier.id === 'free')?.id ?? 'none';

export const getLocalDateString = (date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isValidEndDate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && getLocalDateString(date) === value;
};

export const isSubscriptionActive = (subscription: Subscription, today: string): boolean =>
  !subscription.endDate || subscription.endDate >= today;

export const getDaysRemaining = (endDate: string, today: string): number => {
  const toUtcDay = (value: string) => {
    const [year, month, day] = value.split('-').map(Number);
    return Date.UTC(year, month - 1, day) / 86_400_000;
  };
  return toUtcDay(endDate) - toUtcDay(today);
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
