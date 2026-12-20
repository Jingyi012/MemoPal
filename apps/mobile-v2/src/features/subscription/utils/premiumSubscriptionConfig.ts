import type {
  PremiumSubscriptionConfig,
  PremiumSubscriptionFeatureConfig,
  PremiumSubscriptionPlanConfig,
  PremiumSubscriptionTermsSectionConfig,
} from '@/features/subscription/types/premiumSubscriptionConfig';

// Ignore legacy trial ads. Verified durations are rendered by the checkout, never by CMS copy.
function copy(value: string | null | undefined, translation: string | null | undefined, zh: boolean) {
  const text = (zh && translation?.trim()) || value?.trim() || '';
  return /free[ -]?trial|trial.{0,8}days?|\d+[- ]*days?\s+free|免费试用|试用期|\d+\s*天免费/i.test(text) ? '' : text;
}

function normalizePlans(raw?: PremiumSubscriptionPlanConfig[] | null, zh = false): PremiumSubscriptionPlanConfig[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, index) => ({
      key: String(item?.key ?? '').trim(),
      name: copy(item?.name, item?.nameZh, zh),
      trialDays: Number.isInteger(item?.trialDays) && (item.trialDays ?? 0) > 0 ? item.trialDays : 0,
      androidBasePlanId: item?.androidBasePlanId?.trim(),
      androidOfferId: item?.androidOfferId?.trim(),
      price: String(item?.price ?? '').trim(),
      label: copy(item?.label, item?.labelZh, zh),
      savings: copy(item?.savings, item?.savingsZh, zh),
      subtext: copy(item?.subtext, item?.subtextZh, zh),
      isBestValue: item?.isBestValue === true,
      isActive: item?.isActive !== false,
      sortOrder: typeof item?.sortOrder === 'number' && Number.isFinite(item.sortOrder)
        ? item.sortOrder
        : index + 1,
    }))
    .filter((item) => item.key && item.name && item.price && item.label && item.isActive)
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

function normalizeFeatures(raw?: PremiumSubscriptionFeatureConfig[] | null, zh = false): PremiumSubscriptionFeatureConfig[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item, index) => ({
      key: String(item?.key ?? '').trim(),
      title: copy(item?.title, item?.titleZh, zh),
      description: copy(item?.description, item?.descriptionZh, zh),
      isActive: item?.isActive !== false,
      sortOrder: typeof item?.sortOrder === 'number' && Number.isFinite(item.sortOrder)
        ? item.sortOrder
        : index + 1,
    }))
    .filter((item) => item.key && item.title && item.description && item.isActive)
    .sort((left, right) => left.sortOrder - right.sortOrder);
}

function normalizeTerms(raw?: PremiumSubscriptionTermsSectionConfig[] | null, zh = false): PremiumSubscriptionTermsSectionConfig[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => ({ title: copy(item?.title, item?.titleZh, zh), body: copy(item?.body, item?.bodyZh, zh) }))
    .filter((item) => item.title && item.body);
}

export function normalizePremiumSubscriptionConfig(raw: Partial<PremiumSubscriptionConfig>, language = 'en'): PremiumSubscriptionConfig {
  const zh = language === 'zh';
  return {
    monthlyAiCredits: typeof raw.monthlyAiCredits === 'number' && Number.isFinite(raw.monthlyAiCredits)
      ? Math.max(0, Math.floor(raw.monthlyAiCredits))
      : 0,
    hero: {
      title: copy(raw.hero?.title, raw.hero?.titleZh, zh),
      subtitle: copy(raw.hero?.subtitle, raw.hero?.subtitleZh, zh),
    },
    sections: { includedTitle: copy(raw.sections?.includedTitle, raw.sections?.includedTitleZh, zh) },
    plans: normalizePlans(raw.plans, zh),
    features: normalizeFeatures(raw.features, zh),
    subscribeButton: {
      enabled: raw.subscribeButton?.enabled === true,
      label: copy(raw.subscribeButton?.label, raw.subscribeButton?.labelZh, zh),
      disabledLabel: raw.subscribeButton?.disabledLabel?.trim() ?? '',
      pendingMessage: raw.subscribeButton?.pendingMessage?.trim() ?? '',
    },
    footer: { finePrint: copy(raw.footer?.finePrint, raw.footer?.finePrintZh, zh) },
    terms: {
      buttonLabel: copy(raw.terms?.buttonLabel, raw.terms?.buttonLabelZh, zh),
      title: copy(raw.terms?.title, raw.terms?.titleZh, zh),
      closeButtonLabel: raw.terms?.closeButtonLabel?.trim() ?? '',
      sections: normalizeTerms(raw.terms?.sections, zh),
    },
  };
}
