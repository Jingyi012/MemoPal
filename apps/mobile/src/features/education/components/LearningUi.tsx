import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { AppButton } from '@/components/ui/AppButton';
import { createLearningStyles as createThemedStyles, learningPalettes, type LearningPalette, learningTypography as typography, learningLayout } from '@/features/education/theme/learningTheme';
import { useEducationCopy } from '@/features/education/i18n';
import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp, interpolate, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import Svg, { Circle } from 'react-native-svg';
import Ionicons from '@/core/icons/ionicons';

import { learningSubjectFor, type LearningSubject } from '../utils/educationCourseAudience';
export type { LearningSubject } from '../utils/educationCourseAudience';
export type LearningTheme = { key: LearningSubject; color: string; dark: string; tint: string; line: string; gradient: readonly [string, string]; icon: 'flask' | 'calculator' | 'chatbubbles' | 'book' };
export function learningThemeFor(title: string, palette: LearningPalette = learningPalettes.light, subjectCode?: string | null): LearningTheme {
  const key = learningSubjectFor(title, subjectCode);
  const icons = { chinese: 'book', science: 'flask', math: 'calculator', english: 'chatbubbles', other: 'book' } as const;
  return { key, icon: icons[key], color: palette.violetDeep, dark: palette.ink,
    tint: palette.violetTint, line: palette.violetLine,
    gradient: [palette.violetTint, palette.violetTint] as [string, string] };
}
export const LearningThemeContext = createContext<LearningTheme>(learningThemeFor(''));
export function useLearningTheme() {
  const inherited = useContext(LearningThemeContext);
  const { theme } = useLearningStyles();
  const titles = { chinese: 'chinese', science: 'science', math: 'math', english: 'english', other: '' };
  return learningThemeFor(titles[inherited.key], theme);
}
export function useLearningCopy() {
  const copy = useEducationCopy();
  return {
    zh: copy.locale === 'zh-CN',
    chinese: copy.learningUiChinese,
    all: copy.learningUiAll,
    science: copy.learningUiScience,
    math: copy.learningUiMath,
    english: copy.learningUiEnglish,
    hello: copy.learningUiHello,
    ready: copy.learningUiReady,
    continue: copy.learningUiContinue,
    path: copy.learningUiPath,
    content: copy.learningUiContent,
    practice: copy.learningUiPractice,
    memory: copy.learningUiMemory,
    recommended: copy.learningUiRecommended,
    current: copy.learningUiCurrent,
    done: copy.learningUiDone,
    notStarted: copy.learningUiNotStarted,
    underway: copy.learningUiUnderway,
    correct: copy.learningUiCorrect,
    time: copy.learningUiTime,
    tools: copy.learningUiTools,
    toolsBody: copy.learningUiToolsBody,
    challenge: copy.learningUiChallenge,
    challengeBody: copy.learningUiChallengeBody,
    filter: copy.learningUiFilter,
    filterSubject: copy.learningUiFilterSubject,
    filterStatus: copy.learningUiFilterStatus,
    inProgress: copy.learningUiInProgress,
    new: copy.learningUiNew,
    completed: copy.learningUiCompleted,
    clearFilters: copy.learningUiClearFilters,
    reset: copy.learningUiReset,
    showCourses: copy.learningUiShowCourses,
    removeFilter: copy.learningUiRemoveFilter,
    lessons: copy.learningUiLessons,
    reinforce: copy.learningUiReinforce,
    more: copy.learningUiMore,
    close: copy.learningUiClose,
    next: copy.learningUiNext,
    celebrate: copy.learningUiCelebrate,
    reviewMemory: copy.learningUiReviewMemory,
    memoryTitle: copy.learningUiMemoryTitle,
    memoryBody: copy.learningUiMemoryBody,
    palace: copy.learningUiPalace,
    numberPeg: copy.learningUiNumberPeg,
    startMemory: copy.learningUiStartMemory,
    memoryItems: copy.learningUiMemoryItems,
    memoryNotReady: copy.learningUiMemoryNotReady,
    stars: copy.learningUiStars,
    firstTry: copy.learningUiFirstTry,
    feedbackCorrect: copy.learningUiFeedbackCorrect,
    feedbackWrong: copy.learningUiFeedbackWrong,
    correctAnswer: copy.learningUiCorrectAnswer,
    gotIt: copy.learningUiGotIt,
    noMemory: copy.learningUiNoMemory,
    empty: copy.learningUiEmpty,
    studyComplete: copy.learningStudyComplete,
    studyPracticeAhead: copy.learningStudyPracticeAhead,
    studyReviewAnytime: copy.learningStudyReviewAnytime,
    studyPracticeCount: copy.learningStudyPracticeCount,
    studyNextPractice: copy.learningStudyNextPractice,
    studyTakeYourTime: copy.learningStudyTakeYourTime,
    studySetComplete: copy.learningStudySetComplete,
    studyYourTurn: copy.learningStudyYourTurn,
    studyContentPreparing: copy.learningStudyContentPreparing,
    studyComeBackAnytime: copy.learningStudyComeBackAnytime,
    studyRecallPrompt: copy.learningStudyRecallPrompt,
    studyReturnPath: copy.learningStudyReturnPath,
    studyQuestionChip: copy.learningStudyQuestionChip,
    studyDurationChip: copy.learningStudyDurationChip,
    studySelfPractice: copy.learningStudySelfPractice,
    studyMomoTip: copy.learningStudyMomoTip,
    studyReadAloudHint: copy.learningStudyReadAloudHint,
    studyMemoryOptional: copy.learningStudyMemoryOptional,
    studyTryLater: copy.learningStudyTryLater,
    studyReviewCards: copy.learningStudyReviewCards,
    studyPreviousIdea: copy.learningStudyPreviousIdea,
    studyStartPractice: copy.learningStudyStartPractice,
    studyBackToPath: copy.learningStudyBackToPath,
    studyFinishReading: copy.learningStudyFinishReading,
    studyReadyToTry: copy.learningStudyReadyToTry,
    studyNextIdea: copy.learningStudyNextIdea,
  };
}

export function LearningArrival({ children, style }: { children: ReactNode; style?: import('react-native').StyleProp<import('react-native').ViewStyle> }) {
  const reduce = useMemoReducedMotion();
  return <Animated.View entering={reduce ? undefined : FadeInUp.duration(260)} style={style}>{children}</Animated.View>;
}
export function LearningButton({ label, onPress, disabled, secondary = false, loading = false, tone = 'primary', compact = false }: {
  label: string; disabled?: boolean; secondary?: boolean; loading?: boolean; tone?: 'primary' | 'success' | 'danger' | 'white'; compact?: boolean;
} & (
  | { disabled: true; onPress?: never }
  | { disabled?: boolean; onPress: () => void }
)) {
  const { theme: palette } = useLearningStyles();
  const solidColor = tone === 'success' ? palette.successText : tone === 'danger' ? palette.berryDeep : undefined;
  const actionProps = disabled && !onPress
    ? { disabled: true as const }
    : { disabled, onPress: onPress! };
  return <AppButton label={label} {...actionProps} loading={loading}
    size={compact ? 'compact' : 'large'} variant={secondary ? 'secondary' : 'primary'} fullWidth
    style={tone === 'white' ? { backgroundColor: palette.heroSurface, borderColor: palette.heroSurfaceBorder }
      : secondary || !solidColor ? undefined : { backgroundColor: solidColor, borderColor: solidColor }}
    labelStyle={tone === 'white' ? { color: palette.heroSurfaceInk } : secondary || !solidColor ? undefined : { color: palette.onAccent }} />;
}
export function SubjectArtwork({ theme, size = 72 }: { theme: LearningTheme; size?: number }) {
  return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: size * .3, backgroundColor: theme.tint, borderWidth: 2, borderColor: theme.line, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={theme.icon} size={size * .55} color={theme.color} /></View>;
}
export function LearningTextAction({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  const { theme, styles } = useLearningStyles();
  return (
    <AppButton
      label={label}
      onPress={onPress}
      disabled={disabled}
      variant="tertiary"
      size="regular"
      style={{ minHeight: 44, paddingVertical: appSpacing.compact, paddingHorizontal: appSpacing.md }}
      labelStyle={[styles.small, { textAlign: 'center', color: disabled ? theme.inkSoft : theme.violetDeep }]}
    />
  );
}
export function LearningProgress({ value, total, color, trackColor, height = 10 }: { value: number; total: number; color?: string; trackColor?: string; height?: number }) {
  const theme = useLearningTheme();
  const { styles } = useLearningStyles();
  const reduced = useMemoReducedMotion();
  const progress = useSharedValue(0);
  useEffect(() => { const ratio = total ? Math.min(1, value / total) : 0; progress.value = reduced ? ratio : withTiming(ratio, { duration: 400 }); }, [progress, reduced, total, value]);
  const animatedStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` as `${number}%` }));
  return <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total || 1, now: value }} style={[styles.track, { height }, trackColor ? { backgroundColor: trackColor } : null]}>
    <Animated.View style={[styles.fill, { backgroundColor: color ?? theme.color }, animatedStyle]} />
  </View>;
}
export function LearningRing({ value, total, theme }: { value: number; total: number; theme: LearningTheme }) {
  const ratio = total ? Math.min(1, value / total) : 0;
  return <View accessibilityLabel={`${value}/${total}`} style={{ height: 84, width: 84, justifyContent: 'center', alignItems: 'center' }}>
    <Svg width={84} height={84} style={StyleSheet.absoluteFill}><Circle cx={42} cy={42} r={34} stroke={theme.line} strokeWidth={10} fill="none" /><Circle cx={42} cy={42} r={34} stroke={theme.color} strokeWidth={10} fill="none" strokeDasharray={`${ratio * 213.6} 213.6`} strokeLinecap="round" rotation={-90} origin="42,42" /></Svg>
    <Text style={{ color: theme.dark, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.sectionTitle.fontSize }}>{Math.round(ratio * 100)}%</Text>
  </View>;
}
export function LearningConfetti({ visible, sequence }: { visible: boolean; sequence: number }) {
  const { theme } = useLearningStyles();
  const reduceMotion = useMemoReducedMotion();
  if (!visible || reduceMotion) return null;
  const colors = [theme.sun, theme.grass, theme.violetDeep, theme.sky, theme.berry, theme.pairOrange];
  return <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, zIndex: 5, overflow: 'hidden' }}>
    {Array.from({ length: 36 }, (_, index) => <ConfettiParticle key={`${sequence}-${index}`} index={index} sequence={sequence} color={colors[index % colors.length]!} />)}
  </Animated.View>;
}
function ConfettiParticle({ index, sequence, color }: { index: number; sequence: number; color: string }) {
  const progress = useSharedValue(0);
  useEffect(() => { progress.value = withDelay(index * 9, withTiming(1, { duration: 1300 })); }, [index, progress, sequence]);
  const angle = Math.PI * (1.06 + (index / 35) * .88);
  const distance = 125 + (index % 6) * 25;
  const translateX = Math.cos(angle) * distance;
  const translateY = Math.sin(angle) * distance;
  const style = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, .08, .72, 1], [0, 1, 1, 0]),
    transform: [
      { translateX: translateX * progress.value },
      { translateY: translateY * progress.value + 135 * progress.value * progress.value },
      { rotate: `${progress.value * (index % 2 ? 540 : -540)}deg` },
      { scale: 1 - progress.value * .35 },
    ],
  }), [index, translateX, translateY]);
  return <Animated.View style={[{ position: 'absolute', top: '48%', left: '50%', width: index % 4 === 0 ? 9 : 11, height: index % 3 === 0 ? 17 : 12, borderRadius: appRadii.r2, backgroundColor: color }, style]} />;
}
export function LearningSkeleton() {
  const { theme } = useLearningStyles();
  return <View accessibilityLabel="Loading" accessibilityState={{ busy: true }} style={{ gap: appSpacing.lg }}>
    {[150, 110, 110].map((height, index) => <View key={index} style={{ height, borderRadius: appRadii.hero, backgroundColor: theme.violetTint, padding: appSpacing.xl, gap: appSpacing.comfortable }}><View style={{ width: '65%', height: 18, backgroundColor: theme.line, borderRadius: appRadii.r9 }} /><View style={{ width: '90%', height: 12, backgroundColor: theme.line, borderRadius: appRadii.r6 }} /></View>)}
  </View>;
}
export function LearningLoadingView({ description }: { description?: string }) {
  const { styles } = useLearningStyles();
  return <View style={[styles.content, { flex: 1 }]}><LearningSkeleton />{description ? <Text style={styles.body}>{description}</Text> : null}</View>;
}
export const useLearningStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.canvas }, content: { padding: learningLayout.pagePadding, gap: appSpacing.md, paddingBottom: appSpacing.xxl },
  card: { backgroundColor: theme.paper, borderRadius: learningLayout.cardRadius, borderWidth: 1, borderColor: theme.line, padding: appSpacing.lg, gap: appSpacing.md },
  courseHero: { borderRadius: appRadii.hero, padding: appSpacing.lg, gap: appSpacing.comfortable, overflow: 'hidden' },
  memoryCard: { borderRadius: appRadii.hero, padding: appSpacing.lg, gap: appSpacing.md, overflow: 'hidden' },
  resultHero: { alignItems: 'center', borderRadius: appRadii.r30, gap: appSpacing.sm, minHeight: 245, justifyContent: 'center', overflow: 'hidden', padding: appSpacing.xlPlus },
  resultTitle: { color: theme.heroInk, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.pageTitle.fontSize, lineHeight: appTextStyles.pageTitle.lineHeight, textAlign: 'center' },
  resultSubtitle: { color: theme.heroInk, maxWidth: 260, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight, textAlign: 'center' },
  resultStats: { flexDirection: 'row', gap: appSpacing.sm },
  resultStat: { alignItems: 'center', backgroundColor: theme.paper, borderColor: theme.line, borderRadius: appRadii.card, borderWidth: 2, flex: 1, justifyContent: 'center', minHeight: 78, paddingHorizontal: appSpacing.xs, paddingVertical: appSpacing.sm },
  resultNumber: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize },
  resultLabel: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight, textAlign: 'center' },
  title: { color: theme.ink, ...appTextStyles.screenTitle },
  heading: { color: theme.ink, ...appTextStyles.sectionTitle },
  body: { color: theme.inkSoft, ...appTextStyles.bodyStrong },
  small: { color: theme.inkSoft, ...appTextStyles.small },
  row: { flexDirection: 'row', alignItems: 'center', gap: learningLayout.gap },
  track: { height: 10, borderRadius: appRadii.compact, backgroundColor: theme.violetTint, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: appRadii.compact },
  badge: { alignSelf: 'flex-start', borderRadius: learningLayout.pillRadius, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.fine, backgroundColor: theme.violetTint },
  dock: { backgroundColor: theme.canvas, padding: learningLayout.pagePadding, gap: appSpacing.compact, flexShrink: 0 },
}));
