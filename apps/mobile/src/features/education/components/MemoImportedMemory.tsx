import type { MemoryItemReviewProgress } from '@/features/practice-attempts/types/practiceAttempt.types';
import { formatReviewTime } from '@/features/practice-attempts/utils/reviewDate';
import { courseRoomGroups } from '../utils/publicRoomSave';
import { useRouter } from 'expo-router';
import { getPalaceSceneName } from '@/features/palace-scenes/utils/palaceLocalization';
import { AppText as Text } from '@/components/ui/AppText';
import { PreviewImage } from '@/components/ui/PreviewImage';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { MemoMenuRow } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useMemorySet } from '@/features/memory-sets/hooks/useMemorySets';
import { MemoRoomBoard } from '@/features/palace-scenes/components/MemoRoomBoard';
import { usePalaceScene } from '@/features/palace-scenes/hooks/usePalaceScenes';
import { getPalaceLoci } from '@/features/palace-scenes/utils/palaceCapacity';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { RoomLocationRepair } from './RoomLocationRepair';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { MemoryCourseSource } from '../types/memoryCourseSource.types';
import { useVocabularyAudio } from '@/features/practice-attempts/hooks/useVocabularyAudio';
import { BookOpen, DoorOpen, Square, Volume2 } from '@/core/icons/lucide';

export function CourseMemories({ sources = [], embedded }: { embedded?: boolean; sources?: readonly MemoryCourseSource[] }) {
  return <>{courseRoomGroups(sources).map(([source, ...others]) =>
    <CourseMemoryRow key={source.memorySetId} source={source} embedded={embedded} alternatives={others} />)}</>;
}

function CourseMemoryRow({ source, embedded, alternatives = [] }: {
  source: MemoryCourseSource;
  embedded?: boolean;
  alternatives?: MemoryCourseSource[];
}) {
  const { language } = useTranslation('wordLists');
  const router = useRouter();
  const zh = language === 'zh';
  const { styles } = useStyles();
  const memory = useMemorySet(source.memorySetId);
  const sceneId = memory.data ? memory.data.techniquePlan?.palaceSceneId : source.palaceSceneId;
  const scene = usePalaceScene(sceneId ?? '');
  const due = [source, ...alternatives].flatMap(item => item.reviews).filter(review => Date.parse(review.dueAt) <= Date.now()).length;
  const bindings = memory.data?.techniquePlan?.palaceBindings ?? [];
  if (!memory.data && (memory.isError || memory.isPaused)) return <QueryNotice sources={[memory]} />;
  // Keep the room action stable while its name and artwork load.
  const roomPending = !memory.data || (!scene.data && !scene.isError);
  const validRoom = scene.data && bindings.length &&
    bindings.every(binding => scene.data.loci.some(locus => locus.id === binding.locusId));
  if (sceneId && (roomPending || validRoom)) {
    return <MemoMenuRow embedded={embedded} icon={DoorOpen} title={zh ? '查看记忆房间' : 'View memory room'}
      leading={scene.data?.imageSource || scene.data?.imageUrl ? <View style={styles.roomThumbnail}><PreviewImage key={sceneId} imageUrl={scene.data.imageUrl} imageSource={scene.data.imageSource}
        style={styles.roomThumbnail} contentFit="cover" accessible={false} /></View> : undefined}
      subtitle={[scene.data && getPalaceSceneName(scene.data, language),
        alternatives.length ? (alternatives.length + 1) + (zh ? ' 套摆法' : ' layouts') : '',
        due ? (zh ? '待复习 ' : 'Due ') + due : ''].filter(Boolean).join(' · ')}
      onPress={() => router.push({ pathname: '/palaces/rooms/[sceneId]', params: { fromCourse: '1', sceneId, memorySetId: source.memorySetId, variants: alternatives.map(item => item.memorySetId).join(',') } })} />;
  }
  if (alternatives.length) return <>
    {[source, ...alternatives].map(item => <CourseMemoryRow key={item.memorySetId} source={item} embedded={embedded} />)}
  </>;
  const count = memory.data?.items.length ?? source.reviews.length;
  const title = memory.data?.title ?? '';
  const words = zh ? `${count} 个词` : `${count} ${count === 1 ? 'word' : 'words'}`;
  const timing = due ? (zh ? ` · ${due} 个待复习` : ` · ${due} due`) : '';
  return <MemoMenuRow embedded={embedded} icon={BookOpen}
    title={zh ? '查看已存词汇' : 'View saved words'}
    subtitle={[/^(unit|单元)\s*\d+$/i.test(title) ? '' : title, words + timing].filter(Boolean).join(' · ')}
    onPress={() => router.push({ pathname: '/education/memory/[memorySetId]',
      params: { memorySetId: source.memorySetId, fromCourse: '1' } })} />;
}

export function SavedWordList({ memory, reviews }: {
  memory: ReturnType<typeof useMemorySet>;
  reviews: MemoryItemReviewProgress[];
}) {
  const { language } = useTranslation('wordLists');
  const zh = language === 'zh';
  const { styles, theme } = useStyles();
  const sceneId = memory.data?.techniquePlan?.palaceSceneId;
  const scene = usePalaceScene(sceneId ?? '');
  const [active, setActive] = useState<string>();
  const audio = useVocabularyAudio();
  const bindings = memory.data?.techniquePlan?.palaceBindings ?? [];
  const pegs = memory.data?.techniquePlan?.pegBindings ?? [];
  return <View style={styles.card}>
      {sceneId ? <QueryNotice sources={[scene]} /> : null}
      {memory.data?.techniqueKey === 'palace' && bindings.length > 0 && (!sceneId ||
        (scene.error as { response?: { status?: number } } | null)?.response?.status === 404 ||
        (scene.data && bindings.some(binding => !scene.data.loci.some(locus => locus.id === binding.locusId)))) ?
        <RoomLocationRepair key={memory.data.version} memory={memory.data} language={language} reload={() => void memory.refetch()} /> : null}
      {scene.data ? <MemoRoomBoard scene={scene.data} compact active={active} onSelect={id => setActive(current => current === id ? undefined : id)} markers={getPalaceLoci(scene.data).map(locus => ({
        ...locus, filled: bindings.some(binding => binding.locusId === locus.id),
      }))} /> : null}
      {memory.data?.items.filter(item => !active || bindings.some(binding => binding.memoryItemId === item.id && binding.locusId === active)).map(item => {
        const binding = bindings.find(entry => entry.memoryItemId === item.id);
        const peg = pegs.find(entry => entry.memoryItemId === item.id);
        const review = reviews.find(entry => entry.memoryItemId === item.id);
        const audioState = audio.playback?.id === item.id ? audio.playback.state : undefined;
        const playing = audioState === 'loading' || audioState === 'speaking';
        const imageUrl = binding?.sceneAssetUrl ?? peg?.sceneAssetUrl;
        return <View key={item.id} style={styles.item}>
          <View style={styles.trigger}><Text style={[styles.title, styles.copy]}>{item.answer}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={zh ? (playing ? '停止播放' : '播放发音') : (playing ? 'Stop audio' : 'Play pronunciation')}
              accessibilityState={{ busy: audioState === 'loading' }} style={styles.audio}
              onPress={() => audio.toggle({ id: item.id, word: item.answer, audioUrl: item.pronunciationAudioUrl })}>
              {playing ? <Square size={appIconSizes.large} color={theme.violetDeep} /> : <Volume2 size={appIconSizes.xlarge} color={theme.violetDeep} />}
            </Pressable></View>
          {peg ? <Text style={styles.caption}>{zh ? `位置 ${peg.pegNumber}` : `Position ${peg.pegNumber}`}</Text> : null}
          {item.prompt && item.prompt !== item.answer && !/^Recall locus \d+$/u.test(item.prompt) ? <Text style={styles.body}>{item.prompt}</Text> : null}
          {item.hint && item.hint !== item.prompt && item.hint !== item.answer ? <Text style={styles.body}>{item.hint}</Text> : null}
          {binding?.associationText || peg?.sceneText ? <Text style={styles.body}>{binding?.associationText ?? peg?.sceneText}</Text> : null}
          {imageUrl ? <View style={styles.image}><PreviewImage key={imageUrl} imageUrl={imageUrl} style={styles.image} /></View> : null}
          {audioState === 'error' ? <Text style={styles.caption}>{zh ? '无法播放发音。' : 'Could not play pronunciation.'}</Text> : null}
          {review?.dueAt ? <Text style={styles.caption}>
            {review.isDue ? (zh ? '待复习' : 'Due now') : (zh ? '下次复习 · ' : 'Next review · ') + formatReviewTime(review.dueAt, zh)}
          </Text> : null}
        </View>;
      })}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  roomThumbnail: { overflow: 'hidden', width: 74, height: 54, borderRadius: appRadii.control, backgroundColor: theme.sunTint },
  card: { borderRadius: appRadii.card, backgroundColor: theme.paper, padding: appSpacing.md, gap: appSpacing.compact },
  trigger: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  copy: { flex: 1, gap: appSpacing.micro },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  item: { paddingBottom: appSpacing.sm, gap: appSpacing.fine, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: theme.line },
  audio: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  image: { overflow: 'hidden', width: '100%', height: 160, borderRadius: appRadii.control },
}));
