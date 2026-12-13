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
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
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
  return <MemoPage title={scene ? getPalaceSceneName(scene, language) : t('roomDetailFallbackTitle')}
    actions={canCreateWordList && !emptyRoom ? <HeaderIconButton accessibilityLabel={t('roomDetailAddMemory')} onPress={createWordList}>
      <Plus size={appIconSizes.display} color={theme.violetDeep} />
    </HeaderIconButton> : undefined}
    footer={emptyRoom ? <MemoButton label={t('roomDetailAddMemory')} onPress={createWordList} /> : memory && unlocked && !editingAssociation ? <RoomCourseAction memory={memory} courseView={courseView} /> : undefined}
    eyebrow={scene ? t(memory?.items.length === 1 ? 'roomDetailEyebrowOne' : 'roomDetailEyebrow', { memories: memory?.items.length ?? 0, landmarks: scene.loci.length }) : t('roomDetailPlacesEyebrow')}
    onBack={() => { if (editingAssociation) return; if (router.canGoBack()) router.back(); else router.replace('/palaces'); }}>
    {room.isLoading && !editingSnapshot ? <MemoStatus loading message={t('roomDetailLoading')} /> : !scene || !sceneId ? <MemoStatus message={t('roomDetailLoadError')} retry={sceneId ? () => void room.refetch() : undefined} /> : <>
      {courseView && sets.length < 2 && memory ? <Text accessibilityRole="header" style={[appTextStyles.figmaHeading, styles.headingText]}>{memory.title}</Text> : null}
      {(!courseView || sets.length > 1) && <RoomWordSwitcher placeNames={new Map(getPalaceLoci(scene).map(locus => [locus.id, getPalaceLocusName(locus, language)]))} sets={sets} current={memory} onSelect={setChosenMemoryId}
        more={memories.hasNextPage} loading={memories.isFetchingNextPage} onMore={() => void memories.fetchNextPage()} />}
      {otherMemories.some(item => item.isError) ? <MemoStatus message={t('roomDetailMemoriesError')}
        retry={() => otherMemories.forEach(item => { if (item.isError) void item.refetch(); })} /> : null}
      {selection.state === 'loading' ? <MemoStatus loading message={t('roomDetailSelectedLoading')} /> : selection.state === 'unavailable' ? <>
        <MemoStatus message={t('roomDetailSelectedUnavailable')} retry={chosen.isError ? () => void chosen.refetch() : undefined} />
        <MemoButton secondary label={t(courseView ? 'roomDetailBack' : 'roomDetailShowRoom')} onPress={() => courseView ? router.back() : setChosenMemoryId('')} />
      </> : <RoomContents courseView={courseView} key={memory?.id ?? sceneId} scene={scene} memory={memory} initialLocus={memory?.id === initialMemoryId ? initialLocus : undefined} unlocked={unlocked}
        onEditingChange={editing => setEditingSnapshot(editing && memory ? { memory, scene } : undefined)} />}
      {memories.isLoading ? <MemoStatus loading message={t('roomDetailMemoriesLoading')} /> : null}
      {memories.isError ? <MemoStatus message={t('roomDetailMemoriesError')} retry={() => void memories.refetch()} /> : null}
      {!courseView && !editingAssociation && !scene.isTemplate ? <MemoMenuRow icon={Pencil} title={t('roomDetailEditRoom')} onPress={() => router.push({ pathname: '/palaces/create-custom', params: { sceneId } })} /> : null}
    </>}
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

const wordCardWidth = 94;

function RoomContents({ scene, memory, initialLocus, unlocked, onEditingChange, courseView }: { courseView: boolean; initialLocus?: string; scene: PalaceScene; memory?: MemorySet; unlocked: boolean; onEditingChange: (editing: boolean) => void }) {
  const { styles, theme } = useStyles();
  const { language, t } = useTranslation('palace');
  const { updateMemorySet } = useMemorySetMutations();
  const [chosenLocus, setChosenLocus] = useState(initialLocus ?? '');
  const [showLandmarks, setShowLandmarks] = useState(false);
  const [draft, setDraft] = useState<{ text: string; memory: MemorySet; bindingId: string }>();
  const [failure, setFailure] = useState('');
  const [saved, setSaved] = useState(false);
  const inFlight = useRef(false);
  const loci = getPalaceLoci(scene);
  const occupied = roomWordPlacements(loci, memory);
  const route = occupied.length ? occupied.map(entry => entry.locus) : loci;
  const active = loci.find(locus => locus.id === chosenLocus) ?? route[0];
  const association = occupied.find(entry => entry.locus.id === active?.id);
  const associationLabel = association && active ? displayAssociation(association.binding.associationText,
    association.item.answer, getPalaceLocusName(active, language), language, [active.name, active.nameZh, active.nameEn]) : '';
  const visibleLoci = !occupied.length
    ? loci
    : active && !association ? [...route, active] : route;
  const strip = useRef<ScrollView>(null);
  const [stripWidth, setStripWidth] = useState(0);
  const activeIndex = occupied.findIndex(entry => entry.locus.id === active?.id);
  useEffect(() => {
    if (!stripWidth || activeIndex < 0) return;
    const center = activeIndex * (wordCardWidth + appSpacing.smTight) + wordCardWidth / 2;
    strip.current?.scrollTo({ x: Math.max(0, center - stripWidth / 2), animated: true });
  }, [activeIndex, stripWidth]);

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
    <MemoRoomBoard scene={scene} active={active?.id} onSelect={choose} disabled={!!draft} markers={visibleLoci.map(locus => ({
      ...locus, name: getPalaceLocusName(locus, language),
      wordNumber: occupied.findIndex(entry => entry.locus.id === locus.id) + 1 || undefined,
      filled: occupied.some(entry => entry.locus.id === locus.id),
    }))} />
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
      <RoomLandmarks loci={loci} occupied={occupied} activeId={active?.id} onChoose={choose} />
    </MemoActionSheet> : null}
    {occupied.length ? <ScrollView ref={strip} onLayout={event => setStripWidth(event.nativeEvent.layout.width)} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
      {occupied.map(({ locus, item }, index) => <Pressable key={item.id} accessibilityRole="button" disabled={!!draft} accessibilityState={{ selected: active?.id === locus.id, disabled: !!draft }} aria-pressed={active?.id === locus.id}
        style={[styles.word, active?.id === locus.id && styles.selected]} onPress={() => choose(locus.id)}>
        {vocabularyArtwork(item.answer) ? <MemoVocabularyArt word={item.answer} size={48} /> :
          <View style={[styles.initial, { backgroundColor: [theme.sunTint, theme.skyTint, theme.mintTint][index % 3] }]}>
            <Text style={[appTextStyles.figmaHeading, styles.label]}>{Array.from(item.answer.trim())[0]?.toUpperCase()}</Text>
          </View>}
        <Text style={[appTextStyles.figmaLabel, styles.label]}>{index + 1}. {item.answer}</Text>
        <Text style={[appTextStyles.figmaCaption, styles.caption]}>{getPalaceLocusName(locus, language)}</Text>
      </Pressable>)}
    </ScrollView> : null}
    {!memory && unlocked ? <Text style={[appTextStyles.figmaBody, styles.body]}>{t('roomDetailEmptyRoom')}</Text> : null}
    {active && memory ? <View style={styles.place}>
      <View style={styles.tools}>
        <Text accessibilityRole="header" style={[appTextStyles.figmaLabel, styles.headingText, { flex: 1 }]}>
          {association ? association.item.answer + ' · ' : ''}{getPalaceLocusName(active, language)}
        </Text>
        {!courseView && unlocked && association && memory ? <Pressable accessibilityRole="button" style={styles.edit}
          onPress={() => { setSaved(false); setDraft({ memory, bindingId: association.binding.id, text: associationLabel }); onEditingChange(true); }}>
          <Pencil size={appIconSizes.medium} color={theme.violetDeep} />
          <Text style={[appTextStyles.figmaCaption, styles.landmarkToggleText]}>{t('roomDetailEditAssociations')}</Text>
        </Pressable> : null}
      </View>
      {association || memory ? <Text style={[appTextStyles.figmaBody, styles.body]}>{associationLabel || t('roomDetailNoAssociation')}</Text> : null}
      {saved ? <Text accessibilityLiveRegion="polite" style={[appTextStyles.figmaLabel, { color: theme.successText }]}>{t('roomDetailAssociationSaved')}</Text> : null}
    </View> : null}
    {!unlocked && scene.isTemplate ? <MemoStatus message={scene.isPremium ? t('roomDetailPremiumRequired') : t('roomDetailUnlockLevel', { level: scene.unlockLevel })} /> : null}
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
  edit: { flexDirection: 'row', gap: appSpacing.xs, alignItems: 'center', minHeight: 44 },
  landmarkToggle: { flexDirection: 'row', gap: appSpacing.md, flex: 1, minHeight: 72, alignItems: 'center', justifyContent: 'center' },
  landmarkToggleText: { flexShrink: 1, color: theme.violetDeep },
  word: { flexGrow: 1, width: wordCardWidth, minHeight: 62, padding: appSpacing.sm, gap: appSpacing.micro, borderRadius: appRadii.r15, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line },
  selected: { borderColor: theme.violetDeep, backgroundColor: theme.violetTint },
  place: { ...appShadows.menu, padding: appSpacing.md, backgroundColor: theme.paper, borderRadius: appRadii.card, gap: appSpacing.xs },
  marker: { width: 36, height: 36, borderRadius: appRadii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.violetDeep },
  field: { minHeight: 90, borderWidth: 1, borderColor: theme.line, borderRadius: appRadii.largeControl, backgroundColor: theme.paper, padding: appSpacing.mdPlus, color: theme.ink },
}));
