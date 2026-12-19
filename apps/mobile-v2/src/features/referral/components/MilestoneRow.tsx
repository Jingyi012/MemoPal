import { useTranslation } from '@/core/i18n/useTranslation';
import { AppText as Text } from '@/components/ui/AppText';
import { appTextStyles, fontFamilies } from '@/theme/designSystem';
import { View } from 'react-native';

interface Props {
  title: string;
  refs: number;
  rewardLabel: string;
  current: number;
  isAwarded: boolean;
  isLast?: boolean;
}

export const MilestoneRow: React.FC<Props> = ({ title, refs, rewardLabel, current, isAwarded, isLast }) => {
  const { t } = useTranslation('referral');
  const isCompleted = current >= refs;
  return (
    <View
      className={`flex-row items-center justify-between p-4 ${!isLast ? 'border-b border-line' : ''}`}>
      <View className="flex-1 flex-row items-center">
        <View
              className={`mr-4 h-9 w-9 items-center justify-center rounded-full ${isCompleted ? 'bg-tint-mint' : 'bg-tint-violet'}`}>
          <Text style={appTextStyles.figmaBody}>{isAwarded ? '✓' : '🔒'}</Text>
        </View>
        <View className="flex-1">
          <Text className={`${isCompleted ? 'text-ink' : 'text-ink-soft'}`} style={[appTextStyles.body, { fontFamily: fontFamilies.bodyBold }]}>{title}</Text>
          <Text className="text-ink-soft" style={appTextStyles.figmaCaption}>{rewardLabel}</Text>
          <Text className="text-ink-soft" style={appTextStyles.figmaCaption}>{t(refs === 1 ? 'oneFriend' : 'friends', { count: refs })}</Text>
        </View>
      </View>
      {isAwarded && <Text style={appTextStyles.sectionTitle}>👑</Text>}
    </View>
  );
};
