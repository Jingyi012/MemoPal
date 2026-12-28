import { useActiveDraft } from '../hooks/useActiveDraft';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { MemoButton } from '@/components/ui/MemoPage';
import { CommonHeader } from '@/components/CommonHeader';
import { LearningThemeContext, learningThemeFor } from '../components/LearningUi';
import { EducationGuidedLearningPlayer } from '@/features/education/components/EducationGuidedLearningPlayer';
import { EDUCATION_PRACTICE_KEYS, useEducationGuidedSession } from '@/features/education/hooks/useEducationPracticeItems';
import { useEducationCopy } from '@/features/education/i18n';
import { useAuth } from '@/contexts/AuthProvider';
import { useQueryClient } from '@tanstack/react-query';
import { Stack, Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';

export default function EducationGuidedLearningSessionScreen() {
  const { sessionId = '', classroomId, source, replay } = useLocalSearchParams<{ sessionId: string; classroomId?: string; source?: string; replay?: string }>();
  const copy = useEducationCopy();
  const reduceMotion = useMemoReducedMotion();
  const { styles, theme } = useStyles();
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const identity = `${user?.id ?? 'anonymous'}:${classroomId ?? 'public'}:${sessionId}`;
  const [unavailableFor, setUnavailableFor] = useState('');
  const unavailable = unavailableFor === identity;
  const session = useEducationGuidedSession(sessionId, !unavailable, classroomId);

  const keepPlayer = useActiveDraft(identity, session.isSuccess && session.isFetchedAfterMount, session.error);
  const blocked = session.isError && !keepPlayer;

  useEffect(() => {
    const status = (session.error as { response?: { status?: number } } | null)?.response?.status;
    if (status === 403 || status === 404) {
      setUnavailableFor(identity);
      queryClient.removeQueries({ queryKey: EDUCATION_PRACTICE_KEYS.guidedSession(user?.id ?? 'anonymous', sessionId, classroomId), exact: true });
    }
  }, [classroomId, identity, queryClient, session.error, sessionId, user?.id]);

  if (user?.accountMode === 'RestrictedLearner' && !classroomId) return <Redirect href="/education/assignments" />;

  const awaitingAccess = !!classroomId && !session.isFetchedAfterMount;
  const showSessionPlayer = !awaitingAccess && !!session.data && !session.isLoading && !blocked && !unavailable && !!user?.id;
  return <LearningThemeContext.Provider value={learningThemeFor(session.data?.courseTitle ?? '', theme)}><KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <Stack.Screen options={{ animation: reduceMotion ? 'none' : 'fade_from_bottom' }} />
    {!showSessionPlayer ? <CommonHeader variant="hero" showAiCredits={false} title={classroomId ? copy.classroomLearning : session.data?.assessmentTitle ?? copy.publicPracticeTitle} backAccessibilityLabel={copy.publicPracticeReturn} /> : null}
    <View style={{ flex: 1 }}>
      {unavailable || !user?.id ? <View style={styles.errorState}>
          <Text accessibilityRole="alert" style={styles.body}>{copy.guidedLessonUnavailable}</Text>
          <MemoButton onPress={() => router.back()} label={copy.publicPracticeReturn} />
        </View>
          : awaitingAccess || blocked || !session.data ? <View style={styles.content}>
            <QueryNotice requireFresh={!!classroomId} sources={[session]} error={copy.guidedLessonSessionError} />
          </View>
            : <>
              <QueryNotice sources={[session]} />
              <EducationGuidedLearningPlayer key={`${user.id}:${classroomId ?? 'public'}:${session.data.sessionId}:${replay === '1' ? 'replay' : 'resume'}`} session={session.data} userId={user.id} classroomId={classroomId}
              personalCourse={source === 'personal'} replay={replay === '1'}
              onExit={() => router.back()} onUnavailable={() => setUnavailableFor(identity)} />
            </>}
    </View>
  </KeyboardAvoidingView></LearningThemeContext.Provider>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { backgroundColor: theme.canvas, flex: 1 },
  content: { gap: appSpacing.md, padding: appSpacing.lgPlus, paddingBottom: appSpacing.pageBottom },
  errorState: { backgroundColor: theme.peachTint, borderColor: theme.peachLine, borderRadius: appRadii.control, borderWidth: 1.5, gap: appSpacing.compact, padding: appSpacing.lgTight },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
}));
