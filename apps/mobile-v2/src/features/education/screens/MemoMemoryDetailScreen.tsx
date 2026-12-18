import LoadingView from '@/components/LoadingView';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { MemoButton, MemoPage } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useMemorySet } from '@/features/memory-sets/hooks/useMemorySets';
import { useMemoryReviewProgress } from '@/features/practice-attempts';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { MemoImportedMemory } from '../components/MemoImportedMemory';

export default function MemoMemoryDetailScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  return <MemoryDetail />;
}

function MemoryDetail() {
  const { memorySetId } = useLocalSearchParams<{ memorySetId: string }>();
  const { t } = useTranslation('memoryAcademy');
  const router = useRouter();
  const memory = useMemorySet(memorySetId ?? '');
  const progress = useMemoryReviewProgress(memorySetId ?? '');
  const data = memory.data;
  const reviews = (progress.data?.items ?? []).filter(item => item.dueAt).map(item => ({ studyItemId: '', memoryItemId: item.memoryItemId, dueAt: item.dueAt!, reviewCount: item.completedStages, intervalDays: 0, lastResultCorrect: false }));
  const openCourse = () => {
    const link = data?.courseLink;
    if (!link) return;
    if (link.isPublic) router.push({ pathname: '/community/education/[courseId]', params: { courseId: link.courseId } });
    else router.push({ pathname: '/education/my-courses/[courseId]', params: { courseId: link.courseId } });
  };
  return <MemoPage title={data?.title ?? t('collectionTitle')} eyebrow={t('collectionEyebrow')} onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/memory')}>
    <QueryNotice sources={[memory, progress]} loading={t('collectionLoading')} error={t('collectionError')} />
    {data ? <>
      <MemoImportedMemory source={{ memorySetId: data.id, objectiveId: '', techniqueKey: data.techniqueKey, palaceSceneId: data.techniquePlan?.palaceSceneId ?? null, reviews }} initiallyOpen showReviewSummary={!!progress.data} />
      {!memory.isPlaceholderData && data.courseLink ? <MemoButton label={t('collectionOpenCourse')} onPress={openCourse} /> : !memory.isPlaceholderData ? <MemoButton label={t('collectionImport')} onPress={() => router.push({ pathname: '/education/import-memory', params: { memorySetId: data.id } })} /> : null}
    </> : null}
  </MemoPage>;
}
