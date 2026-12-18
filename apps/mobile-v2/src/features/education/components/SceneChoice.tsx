import AnimatedPressable from '@/components/AnimatedPressable';
import { AppText as Text } from '@/components/ui/AppText';
import { BookOpen, Home, Pencil, Sparkles } from '@/core/icons';
import { ChevronRight } from '@/core/icons/lucide';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appShadows, appSpacing, appTextStyles } from '@/theme/designSystem';
import { StyleSheet, View } from 'react-native';
import { coverPath } from '../utils/courseCover';
import { CourseCover } from './CourseCover';

export function SceneChoice({ scene, title, detail, stacked, gold, onPress }: {
  scene: 'classroom' | 'garden' | 'bedroom' | 'castle'; title: string; detail?: string;
  stacked: boolean; gold?: boolean; onPress: () => void;
}) {
  const { styles, theme } = useStyles();
  const Icon = { classroom: BookOpen, garden: Pencil, bedroom: Home, castle: Sparkles }[scene];
  return <AnimatedPressable accessibilityRole="button" onPress={onPress} style={[styles.tile, stacked && styles.stacked, gold && styles.gold]}>
    <CourseCover title={title} path={coverPath(scene)} size={80} wide={!stacked}
      fallback={<Icon size={36} color={theme.violetDeep} />} />
    <View style={styles.copy}>
      <Text style={styles.label}>{title}</Text>
      {detail ? <View style={styles.row}>
        <Text style={styles.detail}>{detail}</Text>
        <ChevronRight size={appIconSizes.medium} color={theme.ink} />
      </View> : null}
    </View>
  </AnimatedPressable>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  tile: { ...appShadows.panel, flex: 1, minHeight: 163, borderRadius: appRadii.r23, padding: appSpacing.lgTight,
    gap: appSpacing.sm, backgroundColor: theme.mintTint },
  stacked: { flex: 0, width: '100%', minHeight: 88, flexDirection: 'row', alignItems: 'center', gap: appSpacing.md },
  gold: { backgroundColor: theme.sunTint },
  copy: { flexGrow: 1, flexShrink: 1, justifyContent: 'flex-end', gap: appSpacing.xs },
  row: { flexDirection: 'row', gap: appSpacing.xs, alignItems: 'center' },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  detail: { ...appTextStyles.figmaCaption, flex: 1, color: theme.inkSoft },
}));
