import { AppText as Text } from '@/components/ui/AppText';
import type { AppTextInputRef } from '@/components/ui/AppTextInput';
import { MemoWordAnswerInput } from '@/components/ui/MemoWordAnswerInput';
import { MemoButton } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { MemoRecallHintPanel } from './MemoRecallHintPanel';
import { GuestActivityHeading, GuestAnswerFeedback } from '@/features/onboarding/components/GuestStarterFrame';
import type { ReactNode, RefObject } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

/** Shared recall interaction; each technique supplies its own memory cue and hints. */
export function MemoRecallQuestion({ daily, cue, prompt, answer, feedback, feedbackText, feedbackDetail, busy, hints,
  actionLabel, inputLabel, inputPlaceholder, inputRef, inputAreaRef, onFocus, onChange, onSubmit, onSkip,
  hintKey, onHintOpen, showHintsOnWrong }: {
  daily: boolean; cue: ReactNode; prompt: string; answer: string; feedback: 'correct' | 'wrong' | null;
  feedbackText: string; feedbackDetail?: string | null; busy: boolean; hints: ReactNode; actionLabel: string;
  inputLabel: string; inputPlaceholder: string; inputRef?: RefObject<AppTextInputRef | null>;
  inputAreaRef?: (view: View | null) => void; onFocus: () => void; onChange: (value: string) => void;
  onSubmit: () => void; onSkip: () => void;
  hintKey: string; onHintOpen?: () => void; showHintsOnWrong?: boolean;
}) {
  const { styles } = useStyles();
  const { t } = useTranslation('review');
  return <View style={styles.content}>
    <GuestActivityHeading label={t(daily ? 'recallDailyTag' : 'recallTag')} title={t('recallTitle')} />
    {cue}
    <Text style={styles.prompt}>{prompt}</Text>
    <View ref={inputAreaRef} collapsable={false}>
      <MemoWordAnswerInput inputRef={inputRef} label={inputLabel} placeholder={inputPlaceholder} value={answer} onChange={onChange}
        onFocus={onFocus} returnKeyType={feedback ? 'next' : 'done'} disabled={!!feedback || busy} onSubmit={onSubmit} />
    </View>
    {!feedback || (feedback === 'wrong' && showHintsOnWrong) ? <MemoRecallHintPanel disabled={busy} resetKey={hintKey}
      revealOnOpen={onHintOpen} showAfterAnswer={feedback === 'wrong'}>{hints}</MemoRecallHintPanel> : null}
    {!feedback ? <Pressable accessibilityRole="button" disabled={busy} style={styles.skip} onPress={onSkip}>
      <Text style={styles.link}>{t('forgot')}</Text>
    </Pressable> : null}
    {feedback ? <GuestAnswerFeedback correct={feedback === 'correct'} hint={[feedbackText, feedbackDetail].filter(Boolean).join('\n')}
      label={actionLabel} disabled={busy} playFeedback={false} onPress={onSubmit} />
      : <MemoButton label={actionLabel} disabled={busy || !answer.trim()} onPress={onSubmit} />}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  content: { gap: appSpacing.md },
  prompt: { ...appTextStyles.figmaLabel, color: theme.ink, textAlign: 'center' },
  skip: { minHeight: 44, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', paddingHorizontal: appSpacing.md },
  link: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
}));
