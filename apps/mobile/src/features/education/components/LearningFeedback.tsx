import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { Check, X } from '@/core/icons/lucide';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useEffect } from 'react';
import { View, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { LearningArrival, useLearningCopy } from './LearningUi';

function Reaction({ correct }: { correct: boolean }) {
  const { styles, theme } = useStyles();
  const reduced = useMemoReducedMotion();
  const motion = useSharedValue(0);
  useEffect(() => {
    if (reduced) { motion.value = 0; return; }
    motion.value = withSequence(withTiming(1, { duration: 155 }), withTiming(-0.38, { duration: 155 }),
      withTiming(0.22, { duration: 115 }), withTiming(0, { duration: 120 }));
  }, [motion, correct, reduced]);
  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: correct ? -11 * motion.value : 0 },
      { rotate: `${motion.value * (correct ? -9 : 14)}deg` }, { scale: 1 + 0.09 * motion.value }],
  }));
  const Icon = correct ? Check : X;
  return <View style={styles.halo} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Animated.View style={animated}><Momo size={78} mood={correct ? 'correct' : 'encourage'} /></Animated.View>
    <View style={[styles.badge, { backgroundColor: correct ? theme.successText : theme.berryDeep }]}>
      <Icon size={appIconSizes.medium} color={theme.paper} />
    </View>
  </View>;
}

/** Long explanations stay scrollable without pushing the action off-screen. */
export function LearningFeedback({ correct, title, explanation, correctAnswerText, sequence }: {
  correct: boolean; title: string; explanation?: string | null; correctAnswerText?: string | null; sequence: number;
}) {
  const { styles, theme } = useStyles();
  const { height } = useWindowDimensions();
  const ui = useLearningCopy();
  return <LearningArrival key={sequence} style={styles.arrival}>
    <ScrollView nestedScrollEnabled style={[styles.panel, correct ? styles.success : styles.retry, { maxHeight: Math.max(98, height * .28) }]}
      contentContainerStyle={styles.content}>
      <Reaction correct={correct} />
      <View style={styles.copy} accessible accessibilityLiveRegion="polite">
        <Text style={[appTextStyles.figmaHeading, { color: correct ? theme.successText : theme.berryDeep }]}>{title}</Text>
        {correctAnswerText ? <Text style={styles.detail}>{ui.correctAnswer} · {correctAnswerText}</Text> : null}
        {explanation ? <Text style={styles.detail}>{explanation}</Text> : null}
      </View>
    </ScrollView>
  </LearningArrival>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  arrival: { flexShrink: 1, minHeight: 0 },
  panel: { flexShrink: 1, flexGrow: 0, borderRadius: appRadii.card, borderWidth: 1, borderBottomWidth: 3 },
  success: { backgroundColor: theme.successTint, borderColor: theme.successLine },
  retry: { backgroundColor: theme.berryTint, borderColor: theme.berryLine },
  content: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, padding: appSpacing.md },
  copy: { flex: 1, gap: appSpacing.xs },
  detail: { ...appTextStyles.figmaLabel, color: theme.ink },
  halo: { width: 68, height: 68, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper, borderRadius: appRadii.pill },
  badge: { position: 'absolute', bottom: 0, right: -2, width: 26, height: 26, alignItems: 'center',
    justifyContent: 'center', borderRadius: appRadii.pill, borderWidth: 2, borderColor: theme.paper },
}));
