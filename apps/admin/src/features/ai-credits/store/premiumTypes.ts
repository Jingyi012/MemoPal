export interface PremiumPlanConfig {
  key: string;
  name: string;
  nameZh?: string;
  price: string;
  webInterval?: 'month' | 'year';
  webCheckoutPriceMyrSen?: number | null;
  trialDays?: number;
  androidBasePlanId?: string;
  androidOfferId?: string;
  label: string;
  labelZh?: string;
  savings?: string | null;
  savingsZh?: string;
  subtext?: string;
  subtextZh?: string;
  isBestValue: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface PremiumFeatureConfig {
  key: string;
  title: string;
  titleZh?: string;
  description: string;
  descriptionZh?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface PremiumTermsSectionConfig {
  title: string;
  titleZh?: string;
  body: string;
  bodyZh?: string;
}

export interface PremiumSubscriptionConfig {
  monthlyAiCredits: number;
  hero: {
    title: string;
    titleZh?: string;
    subtitle: string;
    subtitleZh?: string;
  };
  sections: {
    includedTitle: string;
    includedTitleZh?: string;
  };
  plans: PremiumPlanConfig[];
  features: PremiumFeatureConfig[];
  subscribeButton: {
    enabled: boolean;
    label: string;
    labelZh?: string;
    disabledLabel: string;
    pendingMessage: string;
  };
  footer: {
    finePrint: string;
    finePrintZh?: string;
  };
  terms: {
    buttonLabel: string;
    buttonLabelZh?: string;
    title: string;
    titleZh?: string;
    closeButtonLabel: string;
    sections: PremiumTermsSectionConfig[];
  };
}
