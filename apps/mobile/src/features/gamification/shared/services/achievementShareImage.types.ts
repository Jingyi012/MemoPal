import type { View } from 'react-native';
import type { achievementShareCopy } from '../utils/achievementShare';

export type AchievementImageOptions = {
  view: View;
  width: number;
  height: number;
  action: 'share' | 'save';
  title: string;
  copy: ReturnType<typeof achievementShareCopy>;
};
