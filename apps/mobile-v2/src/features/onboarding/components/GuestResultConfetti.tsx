import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';

export function GuestResultConfetti() {
  const reducedMotion = useMemoReducedMotion();
  return reducedMotion ? null : <FallingConfetti />;
}

function FallingConfetti() {
  const { theme } = useStyles();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withRepeat(withTiming(1, { duration: 3000 }), -1);
    return () => cancelAnimation(progress);
  }, [progress]);
  return <Animated.View testID="guest-result-confetti" pointerEvents="none" accessibilityElementsHidden
    importantForAccessibility="no-hide-descendants" style={styles.layer}>
    {Array.from({ length: 16 }, (_, index) => <Piece key={index} index={index} progress={progress} colors={[theme.berry, theme.violet, theme.sun]} />)}
  </Animated.View>;
}

function Piece({ index, progress, colors }: { index: number; progress: SharedValue<number>; colors: readonly [string, string, string] }) {
  const order = index + 1;
  const rounded = order % 3 === 0;
  const color = order % 4 === 0 ? colors[0] : rounded ? colors[1] : colors[2];
  const motion = useAnimatedStyle(() => {
    const phase = (progress.value + index * 0.16 / 3) % 1;
    return {
      opacity: interpolate(phase, [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
      transform: [{ translateY: -50 + phase * 350 }, { rotate: `${phase * 380}deg` }],
    };
  });
  return <Animated.View style={[styles.piece, { left: `${5 + index * 6}%`, backgroundColor: color, borderRadius: rounded ? 6 : 0 }, motion]} />;
}

const styles = StyleSheet.create({
  layer: { position: 'absolute', top: 0, left: 0, right: 0, height: 340, zIndex: 1, overflow: 'hidden' },
  piece: { position: 'absolute', top: 8, width: 7, height: 12 },
});

const useStyles = createThemedStyles(theme => ({ theme }));
