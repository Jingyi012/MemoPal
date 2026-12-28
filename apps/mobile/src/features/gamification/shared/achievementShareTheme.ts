import { appTextStyles } from '@/theme/designSystem';
import { memopalThemes } from '@/theme/memopalTheme';

const light = memopalThemes.light;

/** Fixed visual tokens for the share artifact, which is exported as a Light card. */
export const achievementShareTheme = {
  page: light.sand,
  paper: light.paper,
  ink: light.ink,
  muted: light.inkSoft,
  action: '#15998F',
  gold: light.sun,
  gradientEnd: '#EDF8F5',
  badge: '#FFF2CD',
  badgeInk: '#845D15',
  text: appTextStyles,
} as const;
