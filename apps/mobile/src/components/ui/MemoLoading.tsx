import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming,
} from 'react-native-reanimated';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { AppText } from './AppText';
import { Momo } from './Momo';

function Dot({ delay, reduced }: { delay: number; reduced: boolean }) {
  const { styles } = useStyles();
  const lift = useSharedValue(0);
  useEffect(() => {
    lift.value = reduced ? 0 : withDelay(delay, withRepeat(withTiming(1, { duration: 450 }), -1, true));
    return () => cancelAnimation(lift);
  }, [delay, lift, reduced]);
  const motion = useAnimatedStyle(() => ({
    opacity: 0.55 + 0.45 * lift.value,
    transform: [{ translateY: -4 * lift.value }],
  }));
  return <Animated.View style={[styles.dot, motion]} />;
}

export function MemoLoading({ message, fullscreen, compact }: {
  message?: string;
  fullscreen?: boolean;
  compact?: boolean;
}) {
  const { styles } = useStyles();
  const reduced = useMemoReducedMotion();
  return <View accessible accessibilityRole="progressbar" accessibilityState={{ busy: true }}
    accessibilityLabel={message} style={[styles.loading, fullscreen && styles.screen, compact && styles.compact]}>
    {!compact && <View style={styles.halo}><Momo mood="curious" size={fullscreen ? 94 : 58} /></View>}
    <View style={styles.dots}>
      {[0, 150, 300].map(delay => <Dot key={delay} delay={delay} reduced={reduced} />)}
    </View>
    {!!message && <AppText style={styles.label}>{message}</AppText>}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  loading: { alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: appSpacing.sm, paddingVertical: appSpacing.lg },
  screen: { flex: 1, backgroundColor: theme.canvas },
  compact: { paddingVertical: appSpacing.xs },
  halo: { borderRadius: appRadii.pill, backgroundColor: theme.mintTint, padding: appSpacing.fine },
  dots: { flexDirection: 'row', gap: appSpacing.fine, paddingTop: appSpacing.fine },
  dot: { width: 7, height: 7, borderRadius: appRadii.pill, backgroundColor: theme.violetDeep },
  label: { ...appTextStyles.figmaBody, color: theme.inkSoft, textAlign: 'center' },
}));
