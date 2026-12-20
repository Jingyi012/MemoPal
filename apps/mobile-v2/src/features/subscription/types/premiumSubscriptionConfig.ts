export interface PremiumSubscriptionPlanConfig {
  key: string;
  name: string;
  nameZh?: string | null;
  price: string;
  trialDays?: number;
  androidBasePlanId?: string;
  androidOfferId?: string;
  label: string;
  labelZh?: string | null;
  savings?: string | null;
  savingsZh?: string | null;
  subtext?: string;
  subtextZh?: string | null;
  isBestValue?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

export interface PremiumSubscriptionFeatureConfig {
  key: string;
  title: string;
  titleZh?: string | null;
  description: string;
  descriptionZh?: string | null;
  isActive?: boolean;
  sortOrder?: number;
}

export interface PremiumSubscriptionTermsSectionConfig {
  title: string;
  titleZh?: string | null;
  body: string;
  bodyZh?: string | null;
}

export interface PremiumSubscriptionConfig {
  monthlyAiCredits: number;
  hero: {
    title: string;
    titleZh?: string | null;
    subtitle: string;
    subtitleZh?: string | null;
  };
  sections: {
    includedTitle: string;
    includedTitleZh?: string | null;
  };
  plans: PremiumSubscriptionPlanConfig[];
  features: PremiumSubscriptionFeatureConfig[];
  subscribeButton: {
    enabled: boolean;
    label: string;
    labelZh?: string | null;
    disabledLabel: string;
    pendingMessage: string;
  };
  footer: {
    finePrint: string;
    finePrintZh?: string | null;
  };
  terms: {
    buttonLabel: string;
    buttonLabelZh?: string | null;
    title: string;
    titleZh?: string | null;
    closeButtonLabel: string;
    sections: PremiumSubscriptionTermsSectionConfig[];
  };
}
