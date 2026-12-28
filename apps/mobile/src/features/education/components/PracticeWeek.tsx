import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Check, ChevronRight } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { AppText } from '@/components/ui/AppText';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import type { PracticeActivityDay } from '@/features/practice-attempts/types/practiceAttempt.types';

export function PracticeWeek({ days }: { days: readonly PracticeActivityDay[] }) {
  const router = useRouter();
  const { t, language } = useTranslation('home');
  const { theme, styles } = useStyles();
  if (days.length !== 7) return null;
  const count = days.filter((day) => day.sessions > 0).length;
  const label = t('homeActiveWeek', { count });
  const weekdays = language === 'zh' ? '日一二三四五六' : 'SMTWTFS';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={t('homeOpenCalendar')}
      style={styles.row}
      onPress={() => router.push('/learning-calendar')}>
      <View style={styles.days}>
        {days.map((day) => (
          <View key={day.date} style={[styles.dot, day.sessions > 0 && styles.active]}>
            {day.sessions > 0 ? (
              <Check size={appIconSizes.tinyPlus} strokeWidth={3} color={theme.onAccent} />
            ) : (
              <AppText style={styles.day} maxFontSizeMultiplier={1.1}>
                {weekdays[new Date(day.date).getUTCDay()]}
              </AppText>
            )}
          </View>
        ))}
      </View>
      <AppText style={styles.label}>{label}</AppText>
      <ChevronRight size={appIconSizes.medium} color={theme.violetDeep} />
    </Pressable>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', minHeight: 44, gap: appSpacing.xs },
    days: { flexDirection: 'row', gap: appSpacing.micro, marginRight: appSpacing.xs },
    day: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
    dot: {
      width: 22,
      height: 22,
      borderRadius: appRadii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: theme.paper,
      borderWidth: 1,
      borderColor: theme.line,
    },
    active: { backgroundColor: theme.violetDeep, borderColor: theme.violetDeep },
    label: { ...appTextStyles.figmaLabel, flexShrink: 1, color: theme.violetDeep },
  })
);
