import { QueryNotice } from '@/components/ui/QueryNotice';
import { MemoStatus } from '@/components/ui/MemoPage';
import { appSpacing } from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles } from '@/features/education/theme/learningTheme';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { CommonHeader } from '@/components/CommonHeader';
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
      {!assessment.data || assessment.isError ? <View style={styles.state}>
        <QueryNotice sources={[assessment]} error={copy.publicPracticeUnavailable} />
      </View>
          : !questions.length ? <MemoStatus message={copy.publicPracticeUnavailable} /> : <EducationPracticeReview embedded={false}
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
  state: { padding: appSpacing.lg, minHeight: 140, justifyContent: 'center', overflow: 'hidden' },
}));
