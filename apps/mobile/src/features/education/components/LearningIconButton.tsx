import {appIconSizes, appRadii} from '@/theme/designSystem';
import type { ComponentProps } from 'react';
import Ionicons from '@/core/icons/ionicons';
import AnimatedPressable from '@/components/AnimatedPressable';
import { createLearningStyles, learningLayout } from '../theme/learningTheme';

export function LearningIconButton({ icon, label, onPress, disabled = false, busy = false, variant = 'plain' }: {
  icon: ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void;
  disabled?: boolean; busy?: boolean; variant?: 'plain' | 'outlined' | 'memo';
}) {
  const { styles, theme } = useStyles();
  return <AnimatedPressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, busy }} disabled={disabled} onPress={onPress} pressedStyle={{ backgroundColor: theme.controlPressed }} style={[styles.button, variant === 'outlined' && styles.outlined, variant === 'memo' && styles.memo]}>
    <Ionicons name={icon} size={appIconSizes.display} color={disabled ? theme.inkMuted : variant === 'memo' ? theme.memoAudioIcon : theme.violetDeep} />
  </AnimatedPressable>;
}
const useStyles = createLearningStyles(theme => ({
  button: { width: learningLayout.touchTarget, height: learningLayout.touchTarget, alignItems: 'center' as const, justifyContent: 'center' as const, borderRadius: learningLayout.iconRadius },
  outlined: { backgroundColor: theme.paper, borderColor: theme.line, borderWidth: learningLayout.borderWidth },
  memo: { width: 50, height: 49, borderRadius: appRadii.largeControl, backgroundColor: theme.memoAudioSurface },
}));
