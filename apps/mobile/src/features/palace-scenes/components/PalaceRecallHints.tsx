import { AppText as Text } from '@/components/ui/AppText';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { MemoryItem, PalaceBinding } from '@/features/memory-sets';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { StyleSheet, View } from 'react-native';

export const PALACE_MAX_HINTS = 2;

type Props = {
  item: MemoryItem;
  binding: PalaceBinding | null;
  hintCount: number;
  feedback: 'correct' | 'wrong' | null;
  disabled: boolean;
  onHint: () => void;
};

export function PalaceRecallHints({ item, binding, hintCount, feedback, disabled, onHint }: Props) {
  const { t } = useTranslation('palace');
  const { styles } = useStyles();
  const revealed = hintCount >= PALACE_MAX_HINTS;

  // Answer feedback already includes the answer; avoid repeating it here.
  if (feedback) return null;

  return (
    <View style={styles.content} accessibilityLiveRegion="polite">
          <View style={styles.contentHeader}>
            <Text style={styles.label}>{t('associationHint')}</Text>
          </View>
          <Text style={styles.body}>{binding?.associationText || t('associationHintMissing')}</Text>
          {revealed ? (
            <View style={styles.answerRow}>
              <Text style={styles.label}>{t('recallAnswerLabel')}</Text>
              <Text selectable style={styles.answer}>
                {item.answer}
              </Text>
            </View>
          ) : (
            <AnimatedPressable
              accessibilityRole="button"
              accessibilityState={{ disabled }}
              disabled={disabled}
              onPress={onHint}
              style={[styles.revealButton, disabled && styles.disabled]}>
              <Text style={styles.revealText}>{t('showAnswerAndAssociation')}</Text>
            </AnimatedPressable>
          )}
    </View>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    disabled: { opacity: 0.5 },
    content: {
      borderRadius: appRadii.control,
      borderWidth: 1,
      borderLeftWidth: 3,
      borderColor: theme.line,
      borderLeftColor: theme.sunDeep,
      backgroundColor: theme.paper,
      paddingHorizontal: appSpacing.comfortable,
      paddingTop: appSpacing.md,
      paddingBottom: appSpacing.compact,
      gap: appSpacing.sm,
    },
    contentHeader: {
      minHeight: 20,
      flexDirection: 'row',
      alignItems: 'center',
      gap: appSpacing.sm,
    },
    label: {
      flex: 1,
      color: theme.inkSoft,
      fontFamily: typography.bodyExtraBold,
      fontSize: appTextStyles.figmaCaption.fontSize,
      letterSpacing: 0.15,
    },
    body: {
      color: theme.ink,
      fontFamily: typography.bodySemibold,
      fontSize: appTextStyles.figmaLabel.fontSize,
      lineHeight: appTextStyles.figmaLabel.lineHeight,
    },
    answerRow: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.line,
      marginTop: appSpacing.tight,
      paddingTop: appSpacing.md,
      gap: appSpacing.xs,
    },
    answer: {
      color: theme.ink,
      fontFamily: typography.bodyExtraBold,
      fontSize: appTextStyles.sectionTitle.fontSize,
      lineHeight: appTextStyles.sectionTitle.lineHeight,
    },
    revealButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
    revealText: {
      color: theme.violetDeep,
      fontFamily: typography.bodyExtraBold,
      fontSize: appTextStyles.figmaCaption.fontSize,
    },
  })
);
