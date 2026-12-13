import type {
  PremiumSubscriptionConfig,
  PremiumSubscriptionFeatureConfig,
  PremiumSubscriptionPlanConfig,
  PremiumSubscriptionTermsSectionConfig,
} from '@/features/subscription/types/premiumSubscriptionConfig';

function normalizePlans(raw?: PremiumSubscriptionPlanConfig[] | null): PremiumSubscriptionPlanConfig[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, index) => ({
      key: String(item?.key ?? '').trim(),
      name: String(item?.name ?? '').trim(),
      price: String(item?.price ?? '').trim(),
      label: String(item?.label ?? '').trim(),
      savings: typeof item?.savings === 'string' ? item.savings.trim() : null,
      subtext: typeof item?.subtext === 'string' ? item.subtext.trim() : undefined,
      isBestValue: item?.isBestValue === true,
      isActive: item?.isActive !== false,
      sortOrder: typeof item?.sortOrder === 'number' && Number.isFinite(item.sortOrder)
        ? item.sortOrder
        : index + 1,
    }))
    .filter((item) => item.key && item.name && item.price && item.label && item.isActive)
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

function normalizeFeatures(raw?: PremiumSubscriptionFeatureConfig[] | null): PremiumSubscriptionFeatureConfig[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, index) => ({
      key: String(item?.key ?? '').trim(),
      title: String(item?.title ?? '').trim(),
      description: String(item?.description ?? '').trim(),
      isActive: item?.isActive !== false,
      sortOrder: typeof item?.sortOrder === 'number' && Number.isFinite(item.sortOrder)
        ? item.sortOrder
        : index + 1,
    }))
    .filter((item) => item.key && item.title && item.description && item.isActive)
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

function normalizeTerms(raw?: PremiumSubscriptionTermsSectionConfig[] | null): PremiumSubscriptionTermsSectionConfig[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => ({ title: String(item?.title ?? '').trim(), body: String(item?.body ?? '').trim() }))
    .filter((item) => item.title && item.body);
}

export function normalizePremiumSubscriptionConfig(raw: Partial<PremiumSubscriptionConfig>): PremiumSubscriptionConfig {
  return {
    monthlyAiCredits: typeof raw.monthlyAiCredits === 'number' && Number.isFinite(raw.monthlyAiCredits)
      ? Math.max(0, Math.floor(raw.monthlyAiCredits))
      : 0,
    hero: {
      title: raw.hero?.title?.trim() ?? '',
      subtitle: raw.hero?.subtitle?.trim() ?? '',
    },
    sections: { includedTitle: raw.sections?.includedTitle?.trim() ?? '' },
    plans: normalizePlans(raw.plans),
    features: normalizeFeatures(raw.features),
    subscribeButton: {
      enabled: raw.subscribeButton?.enabled === true,
      label: raw.subscribeButton?.label?.trim() ?? '',
      disabledLabel: raw.subscribeButton?.disabledLabel?.trim() ?? '',
      pendingMessage: raw.subscribeButton?.pendingMessage?.trim() ?? '',
    },
    footer: { finePrint: raw.footer?.finePrint?.trim() ?? '' },
    terms: {
      buttonLabel: raw.terms?.buttonLabel?.trim() ?? '',
      title: raw.terms?.title?.trim() ?? '',
      closeButtonLabel: raw.terms?.closeButtonLabel?.trim() ?? '',
      sections: normalizeTerms(raw.terms?.sections),
    },
  };
}
