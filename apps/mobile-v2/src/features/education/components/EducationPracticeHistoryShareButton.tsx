import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useEducationCopy } from '@/features/education/i18n';
import { buildEducationPracticeHistoryShareSummary } from '@/features/education/utils/educationShareSummary';
import { Share2 } from '@/core/icons/lucide';
import { Share, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';

type EducationPracticeHistoryShareButtonProps = Readonly<{ recentQuestionCount: number }>;

export function EducationPracticeHistoryShareButton({ recentQuestionCount }: EducationPracticeHistoryShareButtonProps) {
  const copy = useEducationCopy();
  const { styles, theme } = useStyles();
  const share = async () => {
    const message = buildEducationPracticeHistoryShareSummary(recentQuestionCount, {
      summary: copy.sharePracticeHistorySummary,
      privacyNote: copy.sharePracticeHistoryPrivacy,
    });
    try {
      await Share.share({ message, title: copy.shareProgressTitle });
    } catch {
      Toast.show({ type: 'error', text1: copy.shareProgressError });
    }
  };

  return <AnimatedPressable accessibilityRole="button" onPress={() => void share()} style={styles.button}>
    <View style={styles.content}>
      <Share2 size={appIconSizes.mediumPlus} color={theme.violetDeep} />
      <Text style={styles.label}>{copy.shareProgress}</Text>
    </View>
  </AnimatedPressable>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  button: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: theme.violetTint, borderColor: theme.violetLine, borderRadius: appRadii.control, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: appSpacing.lgTight },
  content: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.sm },
  label: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
}));
