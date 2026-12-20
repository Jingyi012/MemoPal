import { useTranslation } from '@/core/i18n/useTranslation';
import { AppText as Text } from '@/components/ui/AppText';
import { appIconSizes, appTextStyles, fontFamilies } from '@/theme/designSystem';
import { View } from 'react-native';
import { Check, Trophy } from '@/core/icons/lucide';
import { createThemedStyles } from '@/theme/createThemedStyles';
const useStyles = createThemedStyles(() => ({}));

interface Props {
  title: string;
  refs: number;
  rewardLabel: string;
  current: number;
  isAwarded: boolean;
}

export const MilestoneRow: React.FC<Props> = ({ title, refs, rewardLabel, current, isAwarded }) => {
  const { t } = useTranslation('referral');
  const { theme } = useStyles();
  const Icon = isAwarded ? Check : Trophy;
  const isCompleted = current >= refs;
  return (
    <View
      className="flex-row items-center justify-between p-4">
      <View className="flex-1 flex-row items-center">
        <View
              className={`mr-4 h-9 w-9 items-center justify-center rounded-full ${isCompleted ? 'bg-tint-mint' : 'bg-tint-violet'}`}>
          <Icon size={appIconSizes.large} color={theme.violetDeep} />
        </View>
        <View className="flex-1">
          <Text className={`${isCompleted ? 'text-ink' : 'text-ink-soft'}`} style={[appTextStyles.body, { fontFamily: fontFamilies.bodyBold }]}>{title}</Text>
          <Text className="text-ink-soft" style={appTextStyles.figmaCaption}>{rewardLabel}</Text>
          <Text className="text-ink-soft" style={appTextStyles.figmaCaption}>{t(refs === 1 ? 'oneFriend' : 'friends', { count: refs })}</Text>
        </View>
      </View>
      <Text style={appTextStyles.figmaCaption}>{isAwarded ? t('awarded') : isCompleted ? t('reached') : current + '/' + refs}</Text>
    </View>
  );
};
