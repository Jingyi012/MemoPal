import { QueryNotice } from '@/components/ui/QueryNotice';
import { MemoTabs } from '@/components/ui/MemoTabs';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { usePalaceRoomSummaries } from '@/features/memory-sets/hooks/useMemorySets';
import { useDueMemoryReviews } from '@/features/practice-attempts';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { MemoPalaceAccess } from '../components/MemoPalaceAccess';
import { MemoRoomCard, memoRoomGrid, type MemoRoomGalleryTone } from '../components/MemoRoomCard';
import { usePalaceScenes } from '../hooks/usePalaceScenes';
import { isPalaceSceneUnlocked } from '../utils/palaceCapacity';
import { getPalaceSceneName } from '../utils/palaceLocalization';
import { roomQualifier } from '../utils/roomQualifier';
import { roomGalleryGroups } from '../utils/roomGalleryGroups';

const galleryTones: MemoRoomGalleryTone[] = ['warm', 'sky', 'peach', 'green', 'gold'];

export default function MemoRoomsScreen() {
  return <MemoPalaceAccess><Rooms /></MemoPalaceAccess>;
}

function Rooms() {
  const router = useRouter();
  const { language, t } = useTranslation('palace');
  const { user, query: account } = useCurrentUser();
  const rooms = usePalaceScenes();
  const memories = usePalaceRoomSummaries();
  const reviews = useDueMemoryReviews();
  const [tab, setTab] = useState<'yours' | 'templates'>();
  const refreshRooms = rooms.refetch;
  const refreshWords = memories.refetch;
  const refreshReviews = reviews.refetch;
  useFocusEffect(useCallback(() => {
    void Promise.allSettled([refreshRooms(), refreshWords(), refreshReviews()]);
  }, [refreshRooms, refreshWords, refreshReviews]));
  const [imageAttempt, setImageAttempt] = useState(0);
  const imageAttemptRef = useRef(0);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const openRooms = (rooms.data ?? []).filter((room) =>
    room.isTemplate ? room.status === 'published' : room.status !== 'archived',
  );
  const roomNameCounts = new Map<string, number>();
  for (const room of openRooms) {
    const name = getPalaceSceneName(room, language).trim().toLocaleLowerCase();
    roomNameCounts.set(name, (roomNameCounts.get(name) ?? 0) + 1);
  }
  const roomCards = openRooms.map((scene) => {
    const summary = memories.data?.find((item) => item.sceneId === scene.id);
    const due = reviews.data?.some((review) => review.palaceSceneId === scene.id && review.memorySetStatus !== 'archived') ?? false;
    return { scene, summary, due };
  }).sort((left, right) => Number(right.due) - Number(left.due));
  const grouped = roomGalleryGroups(roomCards);
  const active = tab ?? (grouped.yours.length ? 'yours' : 'templates');
  const cards = grouped[active];
  const ready = !!rooms.data && !!memories.data && !!user;
  const zh = language === 'zh';

  return (
    <MemoPage
      title={t('roomsTitle')}
      footer={<MemoButton label={t('roomCreatorTitle')} onPress={() => router.push('/palaces/create-room')} />}
      eyebrow={t('roomsEyebrow')}
      onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/memory')}>
      <QueryNotice sources={[account, rooms, memories, reviews]} loading={t('roomsLoading')} />
      {ready && <>
        <MemoTabs selected={active} onChange={setTab} labels={{
          yours: (zh ? '我的房间' : 'In use') + ' · ' + grouped.yours.length,
          templates: (zh ? '可探索' : 'Explore') + ' · ' + grouped.templates.length,
        }} />
        {!cards.length ? <MemoStatus message={!openRooms.length ? t('roomsEmpty') : active === 'yours'
          ? (zh ? '创建房间或在学习时放入词语，就会出现在这里。' : 'Create a room or place words during a lesson to see it here.')
          : (zh ? '你已经用过所有模板了。' : 'All templates are already in use.')} /> : null}
        <View style={memoRoomGrid.grid}>
          {cards.map(({ scene, summary, due }, index) => {
            const name = getPalaceSceneName(scene, language);
            const locked = !!user && !isPalaceSceneUnlocked(scene, user.level ?? 1, !!user.isPremium);
            const places = t('roomCreatorLandmarks', { count: scene.loci.length });
            const qualifier = roomQualifier(scene, openRooms, language);
            let detail = places;
            if (locked) {
              detail = scene.isPremium && !user?.isPremium
                ? t('roomCreatorPremiumRoom')
                : t('roomCreatorUnlockLevel', { level: scene.unlockLevel ?? 1 });
            } else if (summary?.memoryCount) {
              const memoryCount = t(summary.memoryCount === 1 ? 'roomsMemoryCountOne' : 'roomsMemoryCountMany', { count: summary.memoryCount });
              detail = `${memoryCount} · ${due ? t('roomsReviewDue') : places}`;
            }
            if ((roomNameCounts.get(name.trim().toLocaleLowerCase()) ?? 0) > 1) {
              detail = `${t(qualifier.key, { number: qualifier.number ?? 0 })} · ${detail}`;
            }
            return (
              <MemoRoomCard
                key={scene.id}
                scene={scene}
                name={name}
                detail={detail}
                locked={locked}
                gallery
                galleryTone={galleryTones[index % galleryTones.length]}
                imageAttempt={imageAttempt}
                onImageFailure={attempt => { if (attempt === imageAttemptRef.current) setFailedImages(current => new Set(current).add(scene.id)); }}
                onImageLoad={attempt => { if (attempt === imageAttemptRef.current) setFailedImages(current => {
                  if (!current.has(scene.id)) return current;
                  const next = new Set(current); next.delete(scene.id); return next;
                }); }}
                onPress={() => router.push({ pathname: '/palaces/rooms/[sceneId]', params: { sceneId: scene.id, ...(summary?.latestMemoryId ? { memorySetId: summary.latestMemoryId } : {}) } })}
              />
            );
          })}
          </View>
      </>}
      {cards.some(({ scene }) => failedImages.has(scene.id) && (scene.imageSource != null || !!scene.imageUrl?.trim())) ? <MemoStatus
        message={t('roomImageUnavailable')} retry={() => { imageAttemptRef.current++; setFailedImages(new Set()); setImageAttempt(imageAttemptRef.current); }} /> : null}
    </MemoPage>
  );
}
