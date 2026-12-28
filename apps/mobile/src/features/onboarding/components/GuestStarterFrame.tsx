import { BackButton, HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton } from '@/components/ui/MemoPage';
import {appIconSizes, appRadii, appSpacing, appLayout, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { LinearGradient } from 'expo-linear-gradient';
import { CircleHelp } from '@/core/icons/lucide';
import { useSoundEffects } from '@/core/audio/useSoundEffects';
import { LearningFeedback } from '@/features/education/components/LearningFeedback';
import { LearningConfetti } from '@/features/education/components/LearningUi';
import { useEffect } from 'react';
import type { ReactNode, RefObject } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function GuestStarterFrame({ children, headerAction, footer, footerStyle, onBack, progress, stepLabel, trialStage, onboardingStep, celebration, keyboardAware = false, answerResult, scrollRef, contentStyle, help }: {
  children: ReactNode;
  headerAction?: ReactNode;
  footer?: ReactNode;
  footerStyle?: StyleProp<ViewStyle>;
  onBack: () => void;
  progress?: number;
  stepLabel?: string;
  onboardingStep?: number;
  trialStage?: 0 | 1 | 2 | 3;
  celebration?: boolean;
  keyboardAware?: boolean;
  answerResult?: boolean;
  scrollRef?: RefObject<ScrollView | null>;
  contentStyle?: StyleProp<ViewStyle>;
  help?: { label: string; onPress: () => void };
}) {
  const { theme, styles } = useStyles();
  const { t } = useTranslation('onboarding');
  const { top, bottom } = useSafeAreaInsets();
  return <KeyboardAvoidingView behavior={keyboardAware && Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.page, { paddingTop: Math.max(top, 22) }]}>
    {celebration ? <LinearGradient colors={[theme.heroHalo, theme.welcomeGradientEnd]} locations={[0, 0.46]} style={StyleSheet.absoluteFill} /> : null}
    <View style={styles.top}>
      <BackButton accessibilityLabel={t('guestBack')} onPress={onBack} />
      {onboardingStep ? <View style={styles.onboarding} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 2, now: onboardingStep }}>
        <Text style={styles.onboardingLabel}>{t('guestOnboardingStep', { step: onboardingStep })}</Text>
        {[1, 2].map(step => <View key={step} style={[styles.segment, step <= onboardingStep && styles.activeSegment]} />)}
      </View> : null}
      {trialStage !== undefined ? <View style={styles.trail} accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 100, now: Math.round((trialStage + (progress ?? 0)) * 25) }}>
        {(['guestTrailWords', 'guestTrailGame', 'guestTrailPlace', 'guestTrailRecall'] as const).map((key, i) =>
          <View key={key} style={styles.stage}>
            <Text style={[styles.stageText, i === trialStage && styles.eyebrow]}>{t(key)}</Text>
            <View style={styles.stageTrack}><View style={[styles.fill, { width: `${i < trialStage ? 100 : i === trialStage ? 100 * (progress ?? 0) : 0}%` }]} /></View>
          </View>)}
      </View> : progress === undefined ? null : <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}>
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>}
      {stepLabel ? <Text style={styles.stepLabel}>{stepLabel}</Text> : null}
      {headerAction ? <View style={styles.headerAction}>{headerAction}</View> : null}
      {help ? <HeaderIconButton appearance="hero" accessibilityLabel={help.label} onPress={help.onPress}>
        <CircleHelp size={appIconSizes.xxlarge} color={theme.ink} />
      </HeaderIconButton> : null}
    </View>
    <ScrollView ref={scrollRef} key={onboardingStep ? `onboarding-${onboardingStep}` : undefined} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, contentStyle]}>
      {children}
    </ScrollView>
    {footer ? <View style={[styles.footer, { paddingBottom: Math.max(bottom, appSpacing.lg) }, footerStyle]}>{footer}</View> : null}
    <LearningConfetti visible={answerResult === true} sequence={1} />
  </KeyboardAvoidingView>;
}

export function GuestActivityHeading({ label, title, subtitle, compact = false, hero = false }: { label: string; title: string; subtitle?: string; compact?: boolean; hero?: boolean }) {
  const { styles } = useStyles();
  return <View style={[styles.heading, compact && styles.compactActivityHeading, hero && styles.heroActivityHeading]}>
    <Text style={[appTextStyles.eyebrow, styles.eyebrow, hero && styles.heroEyebrow]}>{label}</Text>
    <Text accessibilityRole="header" style={[styles.title, hero && styles.heroTitle]}>{title}</Text>
    {subtitle ? <Text style={[styles.subtitle, hero && styles.heroSubtitle]}>{subtitle}</Text> : null}
  </View>;
}

export function GuestAnswerFeedback({ correct, saving, title, hint, label, onPress, disabled = false, playFeedback = true }: {
  correct: boolean; saving?: boolean; title?: string; hint?: string; label: string; onPress: () => void; disabled?: boolean; playFeedback?: boolean;
}) {
  const { t } = useTranslation('onboarding');
  const { styles } = useStyles();
  const { playSound } = useSoundEffects();
  useEffect(() => { if (playFeedback) playSound(correct ? 'correct' : 'wrong'); }, [correct, playFeedback, playSound]);
  return <>
    <LearningFeedback correct={correct} sequence={0} title={title ?? t(correct ? 'guestCorrect' : 'guestIncorrect')} explanation={hint} />
    {saving ? <Text style={styles.status}>{t('guestSavingReview')}</Text>
      : <MemoButton label={label} disabled={disabled} onPress={onPress} />}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  status: { ...appTextStyles.figmaCaption, color: theme.inkSoft, textAlign: 'center', paddingVertical: appSpacing.sm },
  headerAction: { marginStart: 'auto' },
  page: { flex: 1, backgroundColor: theme.canvas },
  top: { flexDirection: 'row', alignItems: 'center', marginHorizontal: appLayout.pageGutter, gap: appSpacing.md },
  trail: { flex: 1, flexDirection: 'row', gap: appSpacing.xs },
  stage: { flex: 1, alignItems: 'center', gap: appSpacing.xs },
  stageText: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  stageTrack: { width: '100%', height: 6, borderRadius: appRadii.small, overflow: 'hidden', backgroundColor: theme.line },
  track: { flex: 1, height: 10, borderRadius: appRadii.small, backgroundColor: theme.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.violet },
  stepLabel: { ...appTextStyles.figmaCaption, color: theme.inkSoft, flexShrink: 1 },
  onboarding: { flex: 1, flexDirection: 'row', gap: appSpacing.tight, alignItems: 'center', paddingStart: 8 },
  onboardingLabel: { ...appTextStyles.eyebrow, color: theme.inkSoft, marginEnd: 9 },
  segment: { flex: 1, height: 6, borderRadius: appRadii.small, backgroundColor: theme.line },
  activeSegment: { backgroundColor: theme.violet },
  content: { padding: appLayout.pageGutter, gap: appSpacing.comfortable, flexGrow: 1 },
  footer: { paddingHorizontal: appLayout.pageGutter, paddingBottom: appSpacing.lg, paddingTop: appSpacing.fine, gap: appSpacing.smTight },
  heading: { alignItems: 'center', gap: appSpacing.sm, paddingVertical: appSpacing.smPlus },
  compactActivityHeading: { marginTop: -6, gap: appSpacing.xs, paddingVertical: 0 },
  heroActivityHeading: { gap: appSpacing.sm },
  eyebrow: { color: theme.violetDeep },
  heroEyebrow: appTextStyles.welcomeEyebrow,
  title: { ...appTextStyles.title, color: theme.ink, textAlign: 'center' },
  heroTitle: { ...appTextStyles.welcomeTitle },
  subtitle: { ...appTextStyles.figmaBody, color: theme.inkSoft, textAlign: 'center' },
  heroSubtitle: { ...appTextStyles.guestHeroSubtitle },
}));




export function PlacementHeading({ word, paused }: { word?: string; paused: boolean }) {
  const { t } = useTranslation('onboarding');
  return <GuestActivityHeading label={t(paused || !word ? 'guestMeetRoom' : 'guestChoosePlace')}
    title={paused && word ? word : word ? t('guestChooseMemorablePlace', { word }) : t('guestRoomReady')}
    subtitle={word ? t(paused ? 'guestPictureScene' : 'guestTapGlowingSpot') : t('guestEveryWordHome')} />;
}
