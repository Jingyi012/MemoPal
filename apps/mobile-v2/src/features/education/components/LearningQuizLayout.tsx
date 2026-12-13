import { BackButton } from '@/components/ui/HeaderIconButton';
import { AppText as Text } from '@/components/ui/AppText';
import {appSpacing, appLayout, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LearningIconButton } from './LearningIconButton';
import { LearningProgress, useLearningStyles } from './LearningUi';
import { createLearningStyles, learningLayout, learningTypography } from '../theme/learningTheme';

export function LearningQuizHeader({ position, total, onExit, exitLabel, memo = false }: { position: number; total: number; onExit: () => void; exitLabel: string; memo?: boolean }) {
  const insets = useSafeAreaInsets();
  const { styles, theme } = useStyles();
  const { styles: memoStyles, theme: memoTheme } = useMemoStyles();
  return <View style={[styles.header, memo && memoStyles.memoGutter, { paddingTop: memo ? Math.max(insets.top, 22) : insets.top + 8 }]}>
    {memo ? <BackButton accessibilityLabel={exitLabel} onPress={onExit} /> : <LearningIconButton icon="close" label={exitLabel} onPress={onExit} />}
    <View style={{ flex: 1 }}><LearningProgress value={position} total={total} color={memo ? memoTheme.violet : theme.grass} trackColor={memo ? memoTheme.line : undefined} height={10} /></View>
    <Text accessibilityLabel={`${position} / ${total}`} style={memo ? memoStyles.count : styles.count}>{position}/{total}</Text>
  </View>;
}

export function LearningFeedbackDock({ feedback, embedded = false, memo = false, children }: { feedback?: boolean | null; embedded?: boolean; memo?: boolean; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const { styles: shared, theme } = useLearningStyles();
  const { styles } = useStyles();
  const { styles: memoStyles, theme: memoTheme } = useMemoStyles();
  return <View style={[shared.dock, !embedded && styles.feedback, memo && memoStyles.memoGutter, {
    paddingBottom: embedded ? learningLayout.pagePadding : Math.max(learningLayout.pagePadding, insets.bottom),
    backgroundColor: memo ? (feedback === true ? memoTheme.mintTint : feedback === false ? memoTheme.peachTint : memoTheme.canvas)
      : feedback === true ? theme.mintTint : feedback === false ? theme.berryTint : theme.canvas,
    borderColor: memo ? feedback === true ? memoTheme.successLine : feedback === false ? memoTheme.berryLine : memoTheme.line
      : feedback === true ? theme.mintLine : feedback === false ? theme.berryLine : theme.line,
  }]}>{children}</View>;
}
const useStyles = createLearningStyles(theme => ({
  header: { alignItems: 'center' as const, flexDirection: 'row' as const, gap: learningLayout.gap, paddingHorizontal: learningLayout.pagePadding, paddingBottom: learningLayout.gap },
  count: { color: theme.violetDeep, fontFamily: learningTypography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize, flexShrink: 0, textAlign: 'right' as const },
  feedback: { maxHeight: '65%' as const, borderTopWidth: learningLayout.borderWidth, gap: appSpacing.compact, paddingTop: learningLayout.pagePadding },
}));

const useMemoStyles = createThemedStyles(theme => ({
  memoGutter: { paddingHorizontal: appLayout.pageGutter },
  count: { ...appTextStyles.figmaCaption, color: theme.inkSoft, flexShrink: 0, textAlign: 'right' as const },
}));
