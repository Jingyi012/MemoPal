import { AppText } from '@/components/ui/AppText';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { Pressable, StyleSheet, View } from 'react-native';

type Props<T extends string> = { labels: Record<T, string>; subtitles?: Partial<Record<T, string>>; selected: T; onChange: (value: T) => void };

export function MemoTabs<T extends string>({ labels, subtitles, selected, onChange }: Props<T>) {
  const { styles } = useStyles();
  return <View style={styles.row} accessibilityRole="tablist">
    {(Object.keys(labels) as T[]).map(key => <Pressable key={key} accessibilityRole="tab"
      accessibilityState={{ selected: key === selected }} onPress={() => onChange(key)}
      style={[styles.tab, subtitles && styles.withSubtitle, key === selected && styles.active]}>
      <AppText style={[styles.text, key === selected && styles.activeText]}>{labels[key]}</AppText>
      {!!subtitles?.[key] && <AppText style={[styles.subtitle, key === selected && styles.activeText]}>{subtitles[key]}</AppText>}
    </Pressable>)}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  row: { flexDirection: 'row', backgroundColor: theme.mintTint, padding: appSpacing.xs, borderRadius: appRadii.button },
  tab: { flex: 1, minHeight: 44, justifyContent: 'center', borderRadius: appRadii.control },
  withSubtitle: { paddingVertical: appSpacing.sm },
  subtitle: { ...appTextStyles.figmaCaption, textAlign: 'center', color: theme.inkSoft },
  active: { backgroundColor: theme.violetDeep },
  text: { ...appTextStyles.figmaLabel, textAlign: 'center', color: theme.ink },
  activeText: { color: theme.onAccent },
}));
