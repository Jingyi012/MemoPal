import { authApi } from '@/features/auth/api/auth';
import LoadingView from '@/components/LoadingView';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { memorySetApi } from '@/features/memory-sets/api/memorySet.api';
import { MEMORY_SET_KEYS } from '@/features/memory-sets/queryKeys';
import { palaceSceneApi } from '@/features/palace-scenes/api/palaceScene.api';
import { useCreatePracticeAttempt } from '@/features/practice-attempts/hooks/usePracticeAttempts';
import { importMemoryCourse, personalStudyKeys } from '@/features/education/api/personalStudy.api';
import { PRACTICE_KEYS } from '@/features/practice-attempts/queryKeys';
import { getMilestones } from '@/features/gamification/shared/services/milestone.service';
import { lockedMilestoneIds } from '@/features/gamification/shared/utils/milestoneDisplay';
import { recallReward, type RecallReward } from '@/features/education/services/submitRoomRecall';
import { LearningRewards } from '@/features/education/components/LearningRewards';
import { Momo } from '@/components/ui/Momo';
import { View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { GUEST_LESSON_SAVE_KEY, GUEST_LESSON_SAVE_PATH, guestCourseLanguage, saveGuestStarterDraft, type GuestStarterSave } from '../utils/guestStarterSave';

export default function MemoGuestStarterSaveScreen() {
  const { t } = useTranslation('onboarding');
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const client = useQueryClient();
  const createPracticeAttempt = useCreatePracticeAttempt();
  const draft = client.getQueryData<GuestStarterSave>(GUEST_LESSON_SAVE_KEY);
  const inFlight = useRef(false);
  const focused = useRef(false);
  const userId = useRef(user?.id);
  userId.current = user?.id;
  useFocusEffect(useCallback(() => {
    focused.current = true;
    return () => { focused.current = false; };
  }, []));
  const { mutate, isPending, isError, data: saved } = useMutation({
    mutationFn: async ({ input, accountId }: { input: GuestStarterSave; accountId: string }) => {
      const verify = () => {
        if (!focused.current || userId.current !== accountId || client.getQueryData(GUEST_LESSON_SAVE_KEY) !== input)
          throw new Error('Trial is no longer active.');
      };
      verify();
      const language = guestCourseLanguage(input.starter.course.language);
      const [scene, before] = await Promise.all([
        palaceSceneApi.getById(input.starter.room.palaceSceneId), getMilestones().catch(() => []),
      ]);
      let reward: RecallReward | undefined;
      const memory = await saveGuestStarterDraft(input, scene,
        request => { verify(); return memorySetApi.create(request); },
        async request => {
          verify();
          const attempt = await createPracticeAttempt.mutateAsync(request);
          reward = recallReward(attempt, lockedMilestoneIds(before));
          return attempt;
        });
      verify();
      await importMemoryCourse(memory.id, language);
      if (user && user.onboardingStatus !== 'completed' && !user.onboardingCompletedAt) {
        verify();
        await authApi.linkOnboardingMemory(memory.id);
        verify();
        await authApi.completeOnboarding(memory.id);
      }
      await client.invalidateQueries({ queryKey: ['ai-credits', accountId] });
      return { accountId, reward };
    },
    retry: false,
    networkMode: 'always',
    onSuccess: (_, { accountId, input }) => {
      if (!focused.current || userId.current !== accountId || client.getQueryData(GUEST_LESSON_SAVE_KEY) !== input) return;
      client.removeQueries({ queryKey: GUEST_LESSON_SAVE_KEY, exact: true });
      void client.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() });
      void client.invalidateQueries({ queryKey: personalStudyKeys.list(accountId) });
      void client.invalidateQueries({ queryKey: PRACTICE_KEYS.all });
    },
    onSettled: () => { inFlight.current = false; },
  });
  const save = useCallback(() => {
    if (isLoading || !user || user.accountMode === 'RestrictedLearner' || !draft || inFlight.current || !focused.current) return;
    inFlight.current = true;
    mutate({ input: draft, accountId: user.id });
  }, [draft, isLoading, mutate, user]);
  const started = useRef(false);
  useFocusEffect(useCallback(() => {
    if (started.current || !draft || !user || isLoading) return;
    started.current = true;
    save();
  }, [draft, isLoading, save, user]));
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href={{ pathname: '/login', params: { returnTo: GUEST_LESSON_SAVE_PATH } }} />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;

  if (saved?.accountId === user.id) {
    const open = () => router.dismissTo('/(tabs)');
    return <MemoPage title={t('guestCourseSaved')} eyebrow={t('guestFirstMemoryEyebrow')} onBack={open}>
      <View style={{ alignItems: 'center' }}><Momo size={144} mood="excited" /></View>
      {saved.reward && <LearningRewards reward={saved.reward} />}
      <MemoStatus message={t('guestSaved')} />
      <MemoButton label={t('guestPlan')} onPress={open} />
    </MemoPage>;
  }

  const home = () => {
    if (inFlight.current) return;
    client.removeQueries({ queryKey: GUEST_LESSON_SAVE_KEY, exact: true });
    router.dismissTo('/(tabs)');
  };
  return <MemoPage title={draft?.starter.lesson.title ?? t('guestSaveTitle')} eyebrow={t('guestFirstMemoryEyebrow')} onBack={home}>
    {!draft ? <MemoStatus message={t('guestNoStarterSave')} /> : isError
      ? <MemoStatus message={t('guestSyncFailed')} retry={save} />
      : <MemoStatus loading message={t('guestSaving')} />}
    {(!draft || isError) && <MemoButton secondary disabled={isPending} label={t('guestBackHome')} onPress={home} />}
  </MemoPage>;
}
