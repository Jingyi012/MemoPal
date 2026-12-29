import { RoomGarden, WordPlant } from '../components/RoomGarden';
import { roomGrowth } from '../utils/roomGrowth';
import { useMemoryReviewProgress } from '@/features/practice-attempts/hooks/usePracticeAttempts';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { displayAssociation } from '../utils/roomAssociation';
import { RoomLandmarks } from '../components/RoomLandmarks';
import { useQueries } from '@tanstack/react-query';
import { memorySetApi } from '@/features/memory-sets/api/memorySet.api';
import { MEMORY_SET_KEYS } from '@/features/memory-sets/queryKeys';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { roomWordPlacements } from '../utils/roomWordPlacements';
import { RoomWordSwitcher } from '../components/RoomWordSwitcher';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoVocabularyArt, vocabularyArtwork } from '@/features/education/components/MemoVocabularyArt';
import { firstParam } from '@/features/memory-composer/utils/composerParams';
import { useInfiniteMemorySets, useMemorySet, useMemorySetMutations } from '@/features/memory-sets/hooks/useMemorySets';
import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';
import { getNumberPegErrorMessage } from '@/features/number-peg/utils/numberPegErrors';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { usePreventRemove } from '@react-navigation/native';
import { useReviewDashboard } from '@/features/practice-attempts/hooks/useReviewDashboard';
import { reviewLearningRoute } from '@/features/practice-attempts/utils/reviewLearningRoute';
import { BookOpen, ChevronLeft, ChevronRight, MapPin, Pencil, Plus } from '@/core/icons/lucide';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { MemoPalaceAccess } from '../components/MemoPalaceAccess';
import { MemoRoomBoard } from '../components/MemoRoomBoard';
import { usePalaceScene } from '../hooks/usePalaceScenes';
import type { PalaceScene } from '../types/palaceScene.types';
import { associationRequest } from '../utils/memoRoomRequest';
import { getPalaceLoci, isPalaceSceneUnlocked } from '../utils/palaceCapacity';
import { getPalaceLocusName, getPalaceSceneName } from '../utils/palaceLocalization';
import { roomMemorySelection, roomWordSets } from '../utils/roomMemorySelection';

export default function MemoRoomDetailScreen() {
  const { sceneId, memorySetId, locusId, fromCourse, variants } = useLocalSearchParams<{ variants?: string; fromCourse?: string; sceneId: string | string[]; memorySetId?: string | string[]; locusId?: string | string[] }>();
  return <MemoPalaceAccess><RoomDetail variants={variants} courseView={fromCourse === '1' && !!firstParam(memorySetId)} key={`${firstParam(sceneId) ?? ''}:${firstParam(memorySetId) ?? ''}`} sceneId={firstParam(sceneId) ?? ''} initialMemoryId={firstParam(memorySetId)} initialLocus={firstParam(locusId)} /></MemoPalaceAccess>;
}

function RoomDetail({ sceneId, initialMemoryId, initialLocus, courseView, variants }: { variants?: string; courseView: boolean; sceneId: string; initialMemoryId?: string; initialLocus?: string }) {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const { language, t } = useTranslation('palace');
  const { user } = useCurrentUser();
  const room = usePalaceScene(sceneId);
  const memories = useInfiniteMemorySets({ sceneId: courseView ? '' : sceneId, excludeArchived: true });
  const refreshMemories = memories.refetch;
  useFocusEffect(useCallback(() => { if (!courseView) void refreshMemories(); }, [courseView, refreshMemories]));
  const [chosenMemoryId, setChosenMemoryId] = useState(initialMemoryId ?? '');
  const [editingSnapshot, setEditingSnapshot] = useState<{ memory: MemorySet; scene: PalaceScene }>();
  const editingAssociation = !!editingSnapshot;
  usePreventRemove(editingAssociation, () => {});
  useEffect(() => { setChosenMemoryId(initialMemoryId ?? ''); }, [initialMemoryId, sceneId]);
  const chosen = useMemorySet(chosenMemoryId);
  const scene = editingSnapshot?.scene ?? room.data;
  const linked = (memories.data?.pages ?? []).flatMap(page => page.items)
    .filter(memory => memory.status !== 'archived' && memory.techniqueKey === 'palace' && memory.techniquePlan?.palaceSceneId === sceneId);
  const selection = roomMemorySelection(sceneId, chosenMemoryId, linked, chosen.data, chosen.isPending, editingSnapshot?.memory);
  const { memory } = selection;
  const initial = useMemorySet(initialMemoryId ?? '');
  const initialSet = roomMemorySelection(sceneId, initialMemoryId ?? '', [], initial.data, initial.isPending).memory;
  const ids = courseView && typeof variants === 'string' ? [...new Set(variants.split(',').filter(id => id && id !== initialMemoryId))] : [];
  const otherMemories = useQueries({ queries: ids.map(id => ({
    queryKey: MEMORY_SET_KEYS.detail(id), queryFn: () => memorySetApi.getById(id),
  })) });
  const alternatives = otherMemories.flatMap(({ data }) => data && data.status !== 'archived' &&
    data.techniquePlan?.palaceSceneId === sceneId ? [data] : []);
  const sets = courseView ? [...(initialSet ? [initialSet] : []), ...alternatives] : roomWordSets(linked, initialSet);
  const unlocked = !!user && !!scene && isPalaceSceneUnlocked(scene, user.level ?? 1, !!user.isPremium);
  const canCreateWordList = !courseView && !editingAssociation && unlocked && scene?.status === 'published';
  const emptyRoom = canCreateWordList && memories.isSuccess && !memories.isFetching && !memories.hasNextPage && !memory && !chosenMemoryId && !linked.length;
  const createWordList = () => router.push({ pathname: '/education/word-list-import', params: { roomId: sceneId } });
  const picker = <>
      {courseView && sets.length < 2 && memory ? <Text accessibilityRole="header" style={[appTextStyles.figmaHeading, styles.headingText]}>{memory.title}</Text> : null}
      {(!courseView || sets.length > 1) && <RoomWordSwitcher placeNames={new Map(getPalaceLoci(scene).map(locus => [locus.id, getPalaceLocusName(locus, language)]))} sets={sets} current={memory} onSelect={setChosenMemoryId}
        pages={courseView ? undefined : memories} />}
  </>;
  return <MemoPage title={scene ? getPalaceSceneName(scene, language) : t('roomDetailFallbackTitle')}
    actions={canCreateWordList && !emptyRoom ? <HeaderIconButton accessibilityLabel={t('roomDetailAddMemory')} onPress={createWordList}>
      <Plus size={appIconSizes.display} color={theme.violetDeep} />
    </HeaderIconButton> : undefined}
    footer={emptyRoom ? <MemoButton label={t('roomDetailAddMemory')} onPress={createWordList} /> : memory && unlocked && !editingAssociation ? <RoomCourseAction memory={memory} courseView={courseView} /> : undefined}
    eyebrow={scene ? t(memory?.items.length === 1 ? 'roomDetailEyebrowOne' : 'roomDetailEyebrow', { memories: memory?.items.length ?? 0, landmarks: scene.loci.length }) : t('roomDetailPlacesEyebrow')}
    onBack={() => { if (editingAssociation) return; if (router.canGoBack()) router.back(); else router.replace('/palaces'); }}>
    {!sceneId ? <MemoStatus message={t('roomDetailLoadError')} /> : !editingSnapshot ?
      <QueryNotice sources={[room, ...(!courseView ? [memories] : []), ...otherMemories]} loading={t('roomDetailLoading')} /> : null}
    {scene && sceneId ? <>

      {selection.state !== 'loading' && selection.state !== 'unavailable' ? null : picker}
      {selection.state === 'loading' ? <QueryNotice sources={[chosen]} loading={t('roomDetailSelectedLoading')} /> : selection.state === 'unavailable' ? <>
        <MemoStatus message={t('roomDetailSelectedUnavailable')} retry={chosen.isError ? () => void chosen.refetch() : undefined} />
        <MemoButton secondary label={t(courseView ? 'roomDetailBack' : 'roomDetailShowRoom')} onPress={() => courseView ? router.back() : setChosenMemoryId('')} />
      </> : <RoomContents picker={picker} courseView={courseView} key={memory?.id ?? sceneId} scene={scene} memory={memory} initialLocus={memory?.id === initialMemoryId ? initialLocus : undefined} unlocked={unlocked}
        onEditingChange={editing => setEditingSnapshot(editing && memory ? { memory, scene } : undefined)} />}
      {user && !unlocked && scene.isTemplate && (
        isPalaceSceneUnlocked(scene, user.level ?? 1, true) ? <>
          <MemoStatus message={t('roomDetailPremiumRequired')} />
          <MemoButton secondary label={language === 'zh' ? '查看 Premium 权益' : 'Explore Premium'} onPress={() => router.push('/premium')} />
        </> : <MemoStatus message={t('roomDetailUnlockLevel', { level: scene.unlockLevel })} />
      )}
      {!courseView && !editingAssociation && !scene.isTemplate ? <MemoMenuRow icon={Pencil} title={t('roomDetailEditRoom')} onPress={() => router.push({ pathname: '/palaces/create-custom', params: { sceneId } })} /> : null}
    </> : null}
  </MemoPage>;
}

function RoomCourseAction({ memory, courseView }: { memory: MemorySet; courseView: boolean }) {
  const router = useRouter();
  const { t } = useTranslation('palace');
  const { due, upcoming } = useReviewDashboard();
  const link = memory.courseLink;
  const review = [...due.data ?? [], ...upcoming.data ?? []].find(item =>
    item.memorySetId === memory.id && item.courseId && (!link || link.courseId === item.courseId));
  if (courseView && (!review || !(review.courseIsPublic ? review.assessmentId : review.objectiveId))) return null;
  if (review) return <MemoButton label={t('practiceLesson')} onPress={() => router.push(reviewLearningRoute(review))} />;
  if (link) return <MemoButton label={t('openCourse')} onPress={() => router.push({
    pathname: link.isPublic ? '/community/education/[courseId]' : '/education/my-courses/[courseId]',
    params: { courseId: link.courseId },
  })} />;
  return <MemoMenuRow title={memory.title} icon={BookOpen}
    onPress={() => router.push({ pathname: '/education/memory/[memorySetId]', params: { memorySetId: memory.id } })} />;
}


function RoomContents({ picker, scene, memory, initialLocus, unlocked, onEditingChange, courseView }: { picker: React.ReactNode; courseView: boolean; initialLocus?: string; scene: PalaceScene; memory?: MemorySet; unlocked: boolean; onEditingChange: (editing: boolean) => void }) {
  const { styles, theme } = useStyles();
  const { language, t } = useTranslation('palace');
  const { updateMemorySet } = useMemorySetMutations();
  const [chosenLocus, setChosenLocus] = useState(initialLocus ?? '');
  const [hidden, setHidden] = useState(false);
  const [showLandmarks, setShowLandmarks] = useState(false);
  const [draft, setDraft] = useState<{ text: string; memory: MemorySet; bindingId: string }>();
  const [failure, setFailure] = useState('');
  const [saved, setSaved] = useState(false);
  const inFlight = useRef(false);
  const loci = getPalaceLoci(scene);
  const occupied = roomWordPlacements(loci, memory);
  const progress = useMemoryReviewProgress(unlocked && occupied.length && memory ? memory.id : '');
  const growth = roomGrowth(progress.data?.items ?? [], occupied.map(entry => entry.item.id));
  const route = occupied.length ? occupied.map(entry => entry.locus) : loci;
  const active = loci.find(locus => locus.id === chosenLocus) ??
    occupied.find(entry => entry.item.id === growth.focus)?.locus ?? route[0];
  const association = occupied.find(entry => entry.locus.id === active?.id);
  const concealing = hidden && !!association && growth.byId.has(association.item.id);
  const associationLabel = association && active ? displayAssociation(association.binding.associationText,
    association.item.answer, getPalaceLocusName(active, language), language, [active.name, active.nameZh, active.nameEn]) : '';
  const visibleLoci = !occupied.length
    ? loci
    : active && !association ? [...route, active] : route;
  const strip = useRef<ScrollView>(null);
  const [stripWidth, setStripWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const columns = Math.min(3, Math.max(1, Math.floor((stripWidth + appSpacing.smTight) / (110 * fontScale + appSpacing.smTight))));
  const wordCardWidth = stripWidth ? (stripWidth + appSpacing.smTight) / columns - appSpacing.smTight : 124;
  const activeIndex = occupied.findIndex(entry => entry.locus.id === active?.id);
  useEffect(() => {
    if (!stripWidth || activeIndex < 0) return;
    const first = Math.max(0, activeIndex - Math.floor((columns - 1) / 2));
    strip.current?.scrollTo({ x: first * (wordCardWidth + appSpacing.smTight), animated: true });
  }, [activeIndex, stripWidth, concealing, wordCardWidth, columns]);

  const choose = (id: string) => {
    if (inFlight.current || draft) return;
    setShowLandmarks(false);
    setChosenLocus(id);
    setDraft(undefined);
    setSaved(false);
    setFailure('');
  };
  const move = (direction: number) => {
    const index = route.findIndex(locus => locus.id === active?.id);
    const next = route[(index + direction + route.length) % route.length];
    if (next) choose(next.id);
  };
  return <View style={{ gap: appSpacing.md }}>
    {concealing ? <Text style={[appTextStyles.figmaLabel, styles.headingText]}>
      {language === 'zh' ? '点地标，和 Momo 一起回想' : 'Tap a landmark to recall its word'}
    </Text> : picker}
    <MemoRoomBoard scene={scene} active={active?.id} onSelect={choose} disabled={!!draft} markers={visibleLoci.map(locus => {
      const index = occupied.findIndex(entry => entry.locus.id === locus.id);
      const word = occupied[index]?.item;
      const stage = word && growth.byId.get(word.id);
      const name = getPalaceLocusName(locus, language);
      return { ...locus, name: word && !concealing ? word.answer + ' · ' + name : name,
        wordNumber: index + 1 || undefined, filled: !!word,
        artwork: !concealing && word && vocabularyArtwork(word.answer) ? <MemoVocabularyArt word={word.answer} size={30} /> : null,
        plant: !concealing && active?.id === locus.id && stage?.recallSessionsCompleted ? <WordPlant item={stage} size={appIconSizes.xlargePlus} /> : null,
      };
    })} />
    {loci.length ? <View style={[styles.tools, styles.navigation]}>
      {route.length > 1 ? <HeaderIconButton accessibilityLabel={t('roomDetailPrevious')} onPress={() => move(-1)}>
        <ChevronLeft size={appIconSizes.xlarge} color={theme.ink} />
      </HeaderIconButton> : null}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showLandmarks }} style={styles.landmarkToggle} onPress={() => setShowLandmarks(true)}>
        <View style={styles.marker}><Text style={[appTextStyles.figmaLabel, { color: theme.onAccent }]}>
          {activeIndex >= 0 ? activeIndex + 1 : loci.findIndex(locus => locus.id === active?.id) + 1}
        </Text></View>
        <View style={{ flexShrink: 1 }}>
          <Text style={[appTextStyles.figmaLabel, styles.headingText]}>{active && getPalaceLocusName(active, language)}</Text>
          <Text style={[appTextStyles.figmaCaption, styles.landmarkToggleText]}>{t('roomDetailChooseLandmark')} · {loci.length}</Text>
        </View>
        <MapPin size={appIconSizes.large} color={theme.violetDeep} />
      </Pressable>
      {route.length > 1 ? <HeaderIconButton accessibilityLabel={t('roomDetailNextLandmark')} onPress={() => move(1)}>
        <ChevronRight size={appIconSizes.xlarge} color={theme.ink} />
      </HeaderIconButton> : null}
    </View> : null}
    {showLandmarks ? <MemoActionSheet title={t('roomDetailChooseLandmark')} onClose={() => setShowLandmarks(false)}>
      <RoomLandmarks loci={loci} occupied={concealing ? [] : occupied} activeId={active?.id} onChoose={choose} />
    </MemoActionSheet> : null}
    {!concealing && occupied.length ? <ScrollView ref={strip} onLayout={event => setStripWidth(event.nativeEvent.layout.width)} horizontal snapToInterval={wordCardWidth + appSpacing.smTight} decelerationRate="fast" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {occupied.map(({ locus, item }, index) => <Pressable key={item.id} accessibilityRole="button" disabled={!!draft} accessibilityState={{ selected: active?.id === locus.id, disabled: !!draft }} aria-pressed={active?.id === locus.id}
        accessibilityLabel={[index + 1, item.answer, getPalaceLocusName(locus, language)].join(', ')}
        style={[styles.word, { width: wordCardWidth }, active?.id === locus.id && styles.selected]} onPress={() => choose(locus.id)}>
        <View style={styles.wordArt}>
          <Text style={[appTextStyles.figmaCaption, styles.index]}>{index + 1}</Text>
          {vocabularyArtwork(item.answer) ? <MemoVocabularyArt word={item.answer} size={48} /> :
          <View style={[styles.initial, { backgroundColor: [theme.sunTint, theme.skyTint, theme.mintTint][index % 3] }]}>
            <Text style={[appTextStyles.figmaHeading, styles.label]}>{Array.from(item.answer.trim())[0]?.toUpperCase()}</Text>
          </View>}
        </View>
        <Text numberOfLines={1} style={[appTextStyles.figmaLabel, styles.wordLine, styles.label]}>{item.answer}</Text>
        <Text numberOfLines={1} style={[appTextStyles.figmaCaption, styles.wordLine, styles.caption]}>{getPalaceLocusName(locus, language)}</Text>
      </Pressable>)}
    </ScrollView> : null}
    {!memory && unlocked ? <Text style={[appTextStyles.figmaBody, styles.body]}>{t('roomDetailEmptyRoom')}</Text> : null}
    {active && memory ? <View style={styles.place}>
      {!concealing && <View style={styles.association}>
        <View style={styles.story}>
          <Text accessibilityRole="header" style={[appTextStyles.figmaLabel, styles.headingText]}>
            {association ? association.item.answer + ' · ' : ''}{getPalaceLocusName(active, language)}
          </Text>
          <Text style={[appTextStyles.figmaBody, styles.body]}>{associationLabel || t('roomDetailNoAssociation')}</Text>
          {saved ? <Text accessibilityLiveRegion="polite" style={[appTextStyles.figmaCaption, { color: theme.successText }]}>{t('roomDetailAssociationSaved')}</Text> : null}
        </View>
        {!courseView && unlocked && association ? <HeaderIconButton icon={Pencil} iconSize={appIconSizes.large}
          accessibilityLabel={t('roomDetailEditAssociations')}
          onPress={() => {
            setSaved(false);
            setDraft({ memory, bindingId: association.binding.id, text: associationLabel });
            onEditingChange(true);
          }} /> : null}
      </View>}
      {association && unlocked && !draft && <>
        <QueryNotice sources={[progress]} />
        <RoomGarden key={association.item.id + String(concealing)} answer={association.item.answer}
          growth={growth} selected={association.item.id} hidden={concealing} onToggle={() => setHidden(!concealing)} />
      </>}
    </View> : null}
    {draft && association && active ? <MemoActionSheet title={t('roomDetailEditAssociations')} busy={updateMemorySet.isPending}
      onClose={() => { setDraft(undefined); setFailure(''); onEditingChange(false); }}>
      <View style={styles.tools}>
        <MemoVocabularyArt word={association.item.answer} size={48} />
        <Text style={[appTextStyles.figmaLabel, styles.headingText, { flex: 1 }]}>{association.item.answer} · {getPalaceLocusName(active, language)}</Text>
      </View>
      <AppTextInput textAlignVertical="top" accessibilityLabel={t('roomDetailAssociation')} editable={!updateMemorySet.isPending} multiline value={draft.text} maxLength={1000}
        onChangeText={text => setDraft({ ...draft, text })} style={styles.field} />
      {failure ? <MemoStatus message={failure} /> : null}
      <MemoButton label={updateMemorySet.isPending ? t('roomDetailSaving') : t('roomDetailSaveAssociation')} disabled={!draft.text.trim() || updateMemorySet.isPending} onPress={() => {
        if (inFlight.current) return;
        inFlight.current = true;
        setFailure('');
        void (async () => {
          try {
            await updateMemorySet.mutateAsync({ memorySetId: draft.memory.id, request: associationRequest(draft.memory, draft.bindingId, draft.text) });
            setDraft(undefined);
            onEditingChange(false);
            setSaved(true);
          } catch (error) {
            setFailure(getNumberPegErrorMessage(error, t('roomDetailSaveError')));
          } finally {
            inFlight.current = false;
          }
        })();
      }} />
    </MemoActionSheet> : null}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  headingText: { color: theme.ink },
  label: { color: theme.ink },
  caption: { color: theme.inkSoft },
  body: { color: theme.inkSoft },
  initial: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control },
  navigation: { backgroundColor: theme.paper, borderRadius: appRadii.button, paddingHorizontal: appSpacing.xs, ...appShadows.menu },
  strip: { flexGrow: 1, gap: appSpacing.smTight },
  tools: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
  association: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, padding: appSpacing.sm },
  story: { flex: 1, gap: appSpacing.fine },
  landmarkToggle: { flexDirection: 'row', gap: appSpacing.md, flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center' },
  landmarkToggleText: { flexShrink: 1, color: theme.violetDeep },
  wordArt: { width: '100%', minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  index: { position: 'absolute', left: 0, top: 0, color: theme.violetDeep },
  wordLine: { width: '100%', textAlign: 'center' },
  word: { flexGrow: 1, minHeight: 62, padding: appSpacing.sm, gap: appSpacing.micro, borderRadius: appRadii.r15, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line },
  selected: { borderColor: theme.violetDeep, backgroundColor: theme.violetTint },
  place: { ...appShadows.menu, padding: appSpacing.fine, backgroundColor: theme.paper, borderRadius: appRadii.card, gap: appSpacing.xs },
  marker: { width: 36, height: 36, borderRadius: appRadii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.violetDeep },
  field: { minHeight: 90, borderWidth: 1, borderColor: theme.line, borderRadius: appRadii.largeControl, backgroundColor: theme.paper, padding: appSpacing.mdPlus, color: theme.ink },
}));
