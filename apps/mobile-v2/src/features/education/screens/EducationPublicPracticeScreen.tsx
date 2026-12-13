import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import AnimatedPressable from '@/components/AnimatedPressable';
import { CommonHeader } from '@/components/CommonHeader';
import { LearningLoadingView as LoadingView } from '@/features/education/components/LearningUi';
import { educationPracticeApi } from '@/features/education/api/educationPractice.api';
import { EducationPracticeReview, isPracticeQuestion } from '@/features/education/components/EducationPracticeReview';
import { EDUCATION_PRACTICE_KEYS, useEducationPublicPracticeAssessment } from '@/features/education/hooks/useEducationPracticeItems';
import { useEducationCopy } from '@/features/education/i18n';
import { useAuth } from '@/contexts/AuthProvider';
import { createEducationQuestionInputLabels } from '@/features/education/utils/createEducationQuestionInputLabels';
import { toAttemptAnswerDto } from '@/features/education/utils/educationAttemptAnswers';
import { Stack, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

export default function EducationPublicPracticeScreen() {
  const { courseId = '', assessmentId = '' } = useLocalSearchParams<{ courseId: string; assessmentId: string }>();
  const copy = useEducationCopy();
  const reduceMotion = useMemoReducedMotion();
  const { styles } = useStyles();
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const assessment = useEducationPublicPracticeAssessment(courseId, assessmentId);
  const questions = useMemo(() => (assessment.data?.questions ?? [])
    .map(item => item.question)
    .filter(isPracticeQuestion), [assessment.data?.questions]);
  const showPracticePlayer = !!assessment.data && !assessment.isLoading && !assessment.isError && questions.length > 0;
  if (user?.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;

  const checkAnswer = async (question: (typeof questions)[number], answer: Parameters<typeof toAttemptAnswerDto>[1]) => {
    const result = await educationPracticeApi.checkPublicPracticeAnswer(
      courseId, assessmentId, question.id, toAttemptAnswerDto(question, answer),
    );
    await queryClient.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.publicHistory(user?.id ?? 'anonymous') });
    void queryClient.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.publicVocabulary(user?.id ?? 'anonymous') });
    return { isCorrect: result.isCorrect, explanation: result.explanation, correctAnswer: result.correctAnswer };
  };

  return <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <Stack.Screen options={{ animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
    {!showPracticePlayer ? <CommonHeader compact showAiCredits={false} title={assessment.data?.title ?? copy.publicPracticeTitle} backAction={() => router.back()} /> : null}
    <View style={{ flex: 1 }}>
      {assessment.isLoading ? <View style={styles.state}><LoadingView description={copy.loading} /></View>
        : assessment.isError || !assessment.data ? <View style={styles.errorState}>
          <Text accessibilityRole="alert" style={styles.body}>{copy.publicPracticeUnavailable}</Text>
          <View style={styles.actions}>
            <AnimatedPressable accessibilityRole="button" onPress={() => void assessment.refetch()} style={styles.action}>
              <Text style={styles.actionText}>{copy.retry}</Text>
            </AnimatedPressable>
            <AnimatedPressable accessibilityRole="button" onPress={() => router.back()} style={styles.secondaryAction}>
              <Text style={styles.secondaryActionText}>{copy.publicPracticeReturn}</Text>
            </AnimatedPressable>
          </View>
        </View>
          : <EducationPracticeReview embedded={false}
            attemptId={`public:${courseId}:${assessmentId}`}
            sessionIdentity={user?.id ?? 'anonymous'}
            questions={questions}
            labels={createEducationQuestionInputLabels(copy)}
            onCheckAnswer={checkAnswer}
            onExit={() => router.back()}
            exitLabel={copy.publicPracticeReturn}
          />}
    </View>
  </KeyboardAvoidingView>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { backgroundColor: theme.canvas, flex: 1 },
  content: { gap: appSpacing.md, padding: appSpacing.lgPlus, paddingBottom: appSpacing.pageBottom },
  state: { minHeight: 140, justifyContent: 'center', overflow: 'hidden' },
  errorState: { backgroundColor: theme.paper, borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1.5, gap: appSpacing.md, padding: appSpacing.lgTight },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
  action: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: theme.violetDeep, borderRadius: appRadii.control, justifyContent: 'center', minHeight: 46, paddingHorizontal: appSpacing.lg },
  actionText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  actions: { alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm },
  secondaryAction: { alignItems: 'center', backgroundColor: theme.paper, borderColor: theme.violetDeep, borderRadius: appRadii.control, borderWidth: 1, justifyContent: 'center', minHeight: 46, paddingHorizontal: appSpacing.lg },
  secondaryActionText: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
}));
