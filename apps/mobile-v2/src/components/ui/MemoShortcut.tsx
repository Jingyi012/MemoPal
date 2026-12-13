import { ChevronRight, type LucideIcon } from '@/core/icons/lucide';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appShadows, appSpacing, appTextStyles } from '@/theme/designSystem';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from './AppText';

type Props = { icon: LucideIcon; title: string; tone: string; onPress: () => void };

export function MemoShortcut({ icon: Icon, title, tone, onPress }: Props) {
  const { styles, theme } = useStyles();
  return <Pressable accessibilityRole="button" onPress={onPress} style={[styles.card, { backgroundColor: tone }]}
    android_ripple={{ color: theme.controlPressed }}>
    <View style={styles.row}>
      <View style={styles.icon}><Icon size={appIconSizes.xlarge} color={theme.violetDeep} /></View>
      <ChevronRight size={appIconSizes.large} color={theme.inkSoft} />
    </View>
    <AppText style={styles.title}>{title}</AppText>
  </Pressable>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  card: { ...appShadows.panel, flex: 1, padding: appSpacing.md, gap: appSpacing.sm, borderRadius: appRadii.r22 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  icon: { padding: appSpacing.sm, borderRadius: appRadii.control, backgroundColor: theme.paper },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
}));
