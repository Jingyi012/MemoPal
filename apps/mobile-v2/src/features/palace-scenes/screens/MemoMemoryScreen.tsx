import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { AppButton } from '@/components/ui/AppButton';
import { ChevronRight } from '@/core/icons/lucide';
import { MemoHero } from '@/components/ui/MemoHero';
import { roomWordPlacements } from '../utils/roomWordPlacements';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { SceneChoice } from '@/features/education/components/SceneChoice';
import { useMemorySet, usePalaceRoomSummaries } from '@/features/memory-sets/hooks/useMemorySets';
import { latestPalaceRoomSummary } from '@/features/memory-sets/utils/palaceRoomSummary';
import { useDueMemoryReviews } from '@/features/practice-attempts';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { Redirect, useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { MemoRoomBoard } from '../components/MemoRoomBoard';
import { usePalaceScenes } from '../hooks/usePalaceScenes';
import { getPalaceLoci } from '../utils/palaceCapacity';
import { getPalaceLocusName, getPalaceSceneName } from '../utils/palaceLocalization';

export default function MemoMemoryScreen() {
  const { user } = useAuth();
  return user?.accountMode === 'RestrictedLearner' ? <Redirect href="/education/assignments" /> : <MemoryAcademy />;
}

function MemoryAcademy() {
  const { styles, theme } = useStyles();
  const { t, language } = useTranslation('memoryAcademy');
  const router = useRouter();
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 340;
  const rooms = usePalaceScenes();
  const summaries = usePalaceRoomSummaries();
  const due = useDueMemoryReviews();
  const refreshRooms = rooms.refetch; const refreshSummaries = summaries.refetch; const refreshDue = due.refetch;
  useFocusEffect(useCallback(() => { void refreshRooms(); void refreshSummaries(); void refreshDue(); }, [refreshRooms, refreshSummaries, refreshDue]));
  const recentSummary = latestPalaceRoomSummary(summaries.data);
  const recent = useMemorySet(recentSummary?.latestMemoryId ?? '');
  const scene = rooms.data?.find(item => item.id === recent.data?.techniquePlan?.palaceSceneId);
  const placements = roomWordPlacements(getPalaceLoci(scene), recent.data);
  const openRecent = (locusId?: string) => { if (!recent.data) return;
    if (scene) return router.push({ pathname: '/palaces/rooms/[sceneId]', params: { sceneId: scene.id, memorySetId: recent.data.id, locusId } });
    router.push({ pathname: '/education/memory/[memorySetId]', params: { memorySetId: recent.data.id } }); };
  const savedRooms = rooms.data?.filter(item => !item.isTemplate && item.status !== 'archived') ?? [];
  const roomIds = new Set([...savedRooms.map(item => item.id), ...(summaries.data ?? []).map(item => item.sceneId)]);
  const wordCount = (summaries.data ?? []).reduce((sum, item) => sum + item.wordCount, 0);
  const roomDetail = rooms.data && summaries.data ? t(roomIds.size === 1 ? 'roomSummaryOne' : 'roomSummaryMany', {
    rooms: roomIds.size, words: wordCount, wordLabel: t(wordCount === 1 ? 'singularWord' : 'pluralWords'),
  }) : undefined;
  const isDue = due.data?.some(item => item.memorySetId === recent.data?.id);
  const status = due.isError ? t('reviewStatusUnavailable') : !due.data ? t('reviewStatusLoading') : isDue ? t('reviewDue') : t('recallReady');
  return <MemoPage title={t('title')} eyebrow={t('eyebrow')}>
    <MemoHero colors={[theme.mintTint, theme.skyTint]} style={[styles.hero, stacked && styles.stacked]}><View style={styles.copy}>
      <Text style={styles.heroEyebrow}>{t('world')}</Text><Text style={styles.heroHeading}>{t('heroTitle')}</Text><Text style={styles.body}>{t('heroBody')}</Text>
    </View><Momo mood="curious" size={90} /></MemoHero>
    <View style={[styles.row, stacked && styles.stacked]}>
      <SceneChoice scene="bedroom" stacked={stacked} title={t('myRooms')} detail={roomDetail} onPress={() => router.push('/education/memory-collection')} />
      <SceneChoice scene="castle" gold stacked={stacked} title={t('createRoom')} detail={t('createRoomDetail')} onPress={() => router.push('/palaces/create-room')} />
    </View>
    {rooms.isError || summaries.isError ? <MemoStatus message={t('roomsError')} retry={() => { void rooms.refetch(); void summaries.refetch(); }} /> : null}
    {due.isError ? <MemoStatus message={t('reviewStatusError')} retry={() => void due.refetch()} /> : null}
    {recent.data ? <View style={styles.recent}>
      <MemoSectionHeading eyebrow={t('recent')} title={scene ? getPalaceSceneName(scene, language) : recent.data.title}
        subtitle={scene ? recent.data.title : undefined}
        action={<AppButton variant="secondary" size="compact" label={t('openRecent')} trailingIcon={ChevronRight}
          accessibilityLabel={t('openMemory', { name: recent.data.title })} onPress={() => openRecent()} />} />
      {scene ? <View style={styles.showcase}><MemoRoomBoard scene={scene} compact onSelect={openRecent} markers={placements.map(({ locus }, index) => ({
        ...locus, name: getPalaceLocusName(locus, language), filled: true, wordNumber: index + 1,
      }))} /><View pointerEvents="none" style={styles.caption}><Text style={styles.captionText}>{status}</Text></View></View>
        : <Pressable accessibilityRole="button" onPress={() => openRecent()} style={styles.fallback}><Text style={styles.body}>{t(recent.data.items.length === 1 ? 'recentCountOne' : 'recentCountMany', { count: recent.data.items.length, title: recent.data.title })}</Text></Pressable>}
    </View> : summaries.isLoading || recent.isLoading && !!recentSummary ? <MemoStatus loading message={t('loadingRooms')} /> : recent.isError ?
      <MemoStatus message={t('roomsError')} retry={() => void recent.refetch()} /> : summaries.isSuccess ? <SceneChoice scene="classroom" gold stacked title={language === 'zh' ? '开始第一课' : 'Start a lesson'} detail={t('recentEmpty')} onPress={() => router.push('/discover')} /> : null}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  hero: { minHeight: 171, padding: appSpacing.lgMedium, flexDirection: 'row', alignItems: 'center', gap: appSpacing.tight, backgroundColor: theme.mintTint },
  stacked: { flexDirection: 'column', alignItems: 'flex-start' },
  copy: { flex: 1, gap: appSpacing.xs },
  heroEyebrow: { ...appTextStyles.eyebrow, color: theme.violetDeep }, heroHeading: { ...appTextStyles.pageTitle, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  row: { flexDirection: 'row', gap: appSpacing.compact },
  recent: { gap: appSpacing.comfortable },
  showcase: { position: 'relative', borderRadius: appRadii.r22, overflow: 'hidden', backgroundColor: theme.paper },
  caption: { position: 'absolute', left: 10, bottom: 8, maxWidth: '92%', paddingHorizontal: appSpacing.smPlus, paddingVertical: appSpacing.tight, borderRadius: appRadii.r9, backgroundColor: theme.ink },
  captionText: { ...appTextStyles.figmaCaption, color: theme.paper }, fallback: { minHeight: 60, justifyContent: 'center', borderRadius: appRadii.button, padding: appSpacing.md, backgroundColor: theme.paper },
}));
