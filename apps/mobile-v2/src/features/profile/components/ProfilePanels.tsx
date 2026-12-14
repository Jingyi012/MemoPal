import { AppText as Text } from '@/components/ui/AppText';
import { MemoHero } from '@/components/ui/MemoHero';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appTextStyles, appSpacing } from '@/theme/designSystem';
import { StyleSheet, View } from 'react-native';

export function ProfileHeading({ en, zh }: { en: string; zh: string }) {
  const { styles } = useStyles();
  const { language } = useTranslation('profile');
  return <Text accessibilityRole="header" style={styles.heading}>{language === 'zh' ? zh : en}</Text>;
}

export function ReminderPreview({ title, detail, level }: { title: string; detail: string; level: number }) {
  const { styles, theme } = useStyles();
  return <MemoHero colors={[theme.skyTint, theme.mintTint]} style={styles.hero}>
    <View style={styles.copy}><Text style={styles.title}>{title}</Text><Text style={styles.detail}>{detail}</Text></View>
    <Momo level={level} size={85} mood="curious" />
  </MemoHero>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  heading: { ...appTextStyles.figmaLabel, marginTop: appSpacing.sm, color: theme.ink },
  title: { ...appTextStyles.sectionTitle, color: theme.ink },
  hero: { paddingHorizontal: appSpacing.lg, paddingVertical: appSpacing.md, flexDirection: 'row', alignItems: 'center' },
  copy: { flexGrow: 1, flexShrink: 1, gap: appSpacing.sm },
  detail: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
}));
