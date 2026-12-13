import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import { AppText as Text } from './AppText';

type Props = { title: string; eyebrow?: string; subtitle?: string; action?: ReactNode };

export function MemoSectionHeading({ title, eyebrow, subtitle, action }: Props) {
  const { styles } = useStyles();
  return <View style={styles.row}>
    <View style={styles.copy}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
    {action}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  row: { marginTop: appSpacing.sm, flexDirection: 'row', alignItems: 'center', gap: appSpacing.md },
  copy: { flex: 1, gap: appSpacing.xs },
  eyebrow: { ...appTextStyles.eyebrow, color: theme.violetDeep },
  title: { ...appTextStyles.sectionTitle, color: theme.ink },
  subtitle: { ...appTextStyles.figmaBody, color: theme.inkSoft },
}));
