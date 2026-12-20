import premiumDefaults from '../../../../../shared/monetization/premium.json';
export interface PremiumPlanConfig {
  key: string;
  name: string;
  nameZh?: string;
  price: string;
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

export const PREMIUM_SUBSCRIPTION_CONFIG_SCHEMA = {
  type: 'object',
  title: 'Premium Subscription Configuration',
  description: 'Configure premium page content, terms, and CTA behavior in mobile app',
  properties: {
    monthlyAiCredits: {
      type: 'integer',
      title: 'AI Credits Granted Each Month',
      description: 'Monthly allowance for every active Premium subscriber, including yearly plans.',
      minimum: 0,
      maximum: 1000000,
    },
    hero: {
      type: 'object',
      title: 'Hero Section',
      properties: {
        titleZh: { type: 'string' },
        title: { type: 'string', title: 'Title', minLength: 1 },
        subtitleZh: { type: 'string' },
        subtitle: { type: 'string', title: 'Subtitle', minLength: 1 },
      },
      required: ['title', 'subtitle'],
      additionalProperties: false,
    },
    sections: {
      type: 'object',
      title: 'Section Labels',
      properties: {
        includedTitleZh: { type: 'string' },
        includedTitle: { type: 'string', title: 'Included Section Title', minLength: 1 },
      },
      required: ['includedTitle'],
      additionalProperties: false,
    },
    plans: {
      type: 'array',
      title: 'Plans',
      items: {
        type: 'object',
        title: 'Plan',
        properties: {
          key: { type: 'string', title: 'Store product ID', minLength: 1 },
          nameZh: { type: 'string' },
          name: { type: 'string', title: 'Name', minLength: 1 },
          trialDays: { type: 'integer', minimum: 0, maximum: 365, default: 0 },
          androidBasePlanId: { type: 'string' },
          androidOfferId: { type: 'string' },
          price: { type: 'string', title: 'Price', minLength: 1 },
          labelZh: { type: 'string' },
          label: { type: 'string', title: 'Price Label', minLength: 1 },
          savingsZh: { type: 'string' },
          savings: { type: 'string', title: 'Savings Badge', default: '' },
          subtextZh: { type: 'string' },
          subtext: { type: 'string', title: 'Subtext', default: '' },
          isBestValue: { type: 'boolean', title: 'Is Best Value' },
          isActive: { type: 'boolean', title: 'Active' },
          sortOrder: { type: 'number', title: 'Sort Order', minimum: 1 },
        },
        required: ['key', 'name', 'price', 'label', 'isBestValue', 'isActive', 'sortOrder'],
        additionalProperties: false,
      },
      default: [],
    },
    features: {
      type: 'array',
      title: 'Features',
      items: {
        type: 'object',
        title: 'Feature',
        properties: {
          key: { type: 'string', title: 'Key', minLength: 1 },
          titleZh: { type: 'string' },
          title: { type: 'string', title: 'Title', minLength: 1 },
          descriptionZh: { type: 'string' },
          description: { type: 'string', title: 'Description', minLength: 1 },
          isActive: { type: 'boolean', title: 'Active' },
          sortOrder: { type: 'number', title: 'Sort Order', minimum: 1 },
        },
        required: ['key', 'title', 'description', 'isActive', 'sortOrder'],
        additionalProperties: false,
      },
      default: [],
    },
    subscribeButton: {
      type: 'object',
      title: 'Subscribe Button',
      properties: {
        enabled: {
          type: 'boolean',
          title: 'Enable Subscription Button',
          default: false,
        },
        labelZh: { type: 'string' },
        label: {
          type: 'string',
          title: 'Enabled Label',
          default: 'Subscribe',
        },
        disabledLabel: {
          type: 'string',
          title: 'Disabled Label',
          default: 'Coming Soon',
        },
        pendingMessage: {
          type: 'string',
          title: 'Message When Enabled But Not Integrated',
          default: 'Subscription checkout is not available yet.',
        },
      },
      required: ['enabled', 'label', 'disabledLabel', 'pendingMessage'],
      additionalProperties: false,
    },
    footer: {
      type: 'object',
      title: 'Footer',
      properties: {
        finePrintZh: { type: 'string' },
        finePrint: {
          type: 'string',
          title: 'Fine Print Text',
          default: 'Recurring billing. Cancel anytime in App Store.',
        },
      },
      required: ['finePrint'],
      additionalProperties: false,
    },
    terms: {
      type: 'object',
      title: 'Terms & Conditions',
      properties: {
        buttonLabelZh: { type: 'string' },
        buttonLabel: { type: 'string', title: 'Terms Button Label', minLength: 1 },
        titleZh: { type: 'string' },
        title: { type: 'string', title: 'Sheet Title', minLength: 1 },
        closeButtonLabel: { type: 'string', title: 'Close Button Label', minLength: 1 },
        sections: {
          type: 'array',
          title: 'Term Sections',
          items: {
            type: 'object',
            title: 'Term Section',
            properties: {
              titleZh: { type: 'string' },
              title: { type: 'string', title: 'Title', minLength: 1 },
              bodyZh: { type: 'string' },
              body: { type: 'string', title: 'Body', minLength: 1 },
            },
            required: ['title', 'body'],
            additionalProperties: false,
          },
          default: [],
        },
      },
      required: ['buttonLabel', 'title', 'closeButtonLabel', 'sections'],
      additionalProperties: false,
    },
  },
  required: ['monthlyAiCredits', 'hero', 'sections', 'plans', 'features', 'subscribeButton', 'footer', 'terms'],
  additionalProperties: false,
} as const;

export const PREMIUM_SUBSCRIPTION_CONFIG_DEFAULT: PremiumSubscriptionConfig = premiumDefaults;
