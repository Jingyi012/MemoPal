import { MemoSectionHeading } from '@/components/ui/MemoSectionHeading';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { AppText as Text } from '@/components/ui/AppText';
import { useTranslation } from '@/core/i18n/useTranslation';
import { usePalaceRoomSummaries } from '@/features/memory-sets/hooks/useMemorySets';
import { useDueMemoryReviews } from '@/features/practice-attempts';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { MemoPalaceAccess } from '../components/MemoPalaceAccess';
import { MemoRoomCard, memoRoomGrid, type MemoRoomGalleryTone } from '../components/MemoRoomCard';
import { usePalaceScenes } from '../hooks/usePalaceScenes';
import { isPalaceSceneUnlocked } from '../utils/palaceCapacity';
import { getPalaceSceneName } from '../utils/palaceLocalization';
import { roomQualifier } from '../utils/roomQualifier';
import { roomGalleryGroups, suggestedRooms } from '../utils/roomGalleryGroups';

const galleryTones: MemoRoomGalleryTone[] = ['warm', 'sky', 'peach', 'green', 'gold'];

export default function MemoRoomsScreen() {
  return <MemoPalaceAccess><Rooms /></MemoPalaceAccess>;
}

function Rooms() {
  const router = useRouter();
  const { language, t } = useTranslation('palace');
  const { styles } = useStyles();
  const { user } = useCurrentUser();
  const rooms = usePalaceScenes();
  const memories = usePalaceRoomSummaries();
  const reviews = useDueMemoryReviews();
  const [expanded, setExpanded] = useState(false);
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
  const suggestions = suggestedRooms(grouped, ({ scene }) => getPalaceSceneName(scene, language));
  const sections = memories.data ? [
    { key: 'yours', title: t('roomsYourPlaces'), cards: grouped.yours },
    { key: 'templates', title: t('roomsExploreTemplates'), cards: expanded || !suggestions.length ? grouped.templates : suggestions },
  ] : [];

  return (
    <MemoPage
      title={t('roomsTitle')}
      eyebrow={t('roomsEyebrow')}
      onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/memory')}>
      <Text style={styles.intro}>{t('roomsExplanation')}</Text>
      {rooms.isLoading || memories.isLoading ? <MemoStatus loading message={t('roomsLoading')} /> : null}
      {rooms.isError || memories.isError || reviews.isError ? <MemoStatus
        message={rooms.isError ? t('roomsLoadError') : memories.isError ? t('roomDetailMemoriesError') : t('roomsReviewsError')}
        retry={() => {
          if (rooms.isError) void rooms.refetch();
          if (memories.isError) void memories.refetch();
          if (reviews.isError) void reviews.refetch();
        }} /> : null}
      {rooms.isSuccess && !openRooms.length ? <MemoStatus message={t('roomsEmpty')} /> : null}
      {sections.filter(section => section.cards.length).map(section => (
        <View key={section.key} style={styles.section}>
          {section.title ? <MemoSectionHeading title={section.title} /> : null}
          <View style={memoRoomGrid.grid}>
          {section.cards.map(({ scene, summary, due }, index) => {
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
          {section.key === 'templates' && suggestions.length > 0 && grouped.templates.length > suggestions.length ? (
            <MemoButton secondary label={expanded ? t('collapseRooms') : t('showRooms', { count: grouped.templates.length })}
              onPress={() => setExpanded(value => !value)} />
          ) : null}
        </View>
      ))}
      {roomCards.some(({ scene }) => failedImages.has(scene.id) && (scene.imageSource != null || !!scene.imageUrl?.trim())) ? <MemoStatus
        message={t('roomImageUnavailable')} retry={() => { imageAttemptRef.current++; setFailedImages(new Set()); setImageAttempt(imageAttemptRef.current); }} /> : null}
      <MemoButton label={t('roomCreatorTitle')} onPress={() => router.push('/palaces/create-room')} />
    </MemoPage>
  );
}

const useStyles = createThemedStyles(theme => ({
  intro: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  section: { gap: appSpacing.md },
}));
