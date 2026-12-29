import { QueryNotice } from '@/components/ui/QueryNotice';
import { recallPlaces } from '../utils/recallPlaces';
import { RoomRecallComplete, type RecallSummary } from '../components/RoomRecallComplete';
import { useRoomCue } from '@/features/palace-scenes/hooks/useRoomCue';
import { displayAssociation, placementCue } from '@/features/palace-scenes/utils/roomAssociation';
import { useLessonExit } from '../hooks/useLessonExit';
import { useMemorySet } from '@/features/memory-sets/hooks/useMemorySets';
import { StarterRoomPractice } from '@/features/onboarding/components/StarterRoomPractice';
import type { GuestRecallResult } from '@/features/onboarding/utils/guestStarterSave';
import type { RoomPractice } from '@/features/onboarding/utils/guestStarter';
import { useMilestones } from '@/features/gamification/shared/hooks/useMilestones';
import { lockedMilestoneIds } from '@/features/gamification/shared/utils/milestoneDisplay';
import { refreshRoomRecall, submitRoomRecall } from '../services/submitRoomRecall';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { GuestMemoryRoom, GuestPlacementToken } from '@/features/onboarding/components/GuestMemoryRoom';
import { PlacementHeading, GuestActivityHeading, GuestStarterFrame } from '@/features/onboarding/components/GuestStarterFrame';
import type { Word } from '@/features/onboarding/types/guestStarter.types';
import { MemoPalaceAccess } from '@/features/palace-scenes/components/MemoPalaceAccess';
import { usePalaceMemoryComposerSave } from '@/features/palace-scenes/hooks/usePalaceMemoryComposerSave';
import { usePalaceScene } from '@/features/palace-scenes/hooks/usePalaceScenes';
import { getPalaceLoci } from '@/features/palace-scenes/utils/palaceCapacity';
import { wordRoomView } from '../utils/wordRoomView';
import { buildPalaceMemorySetRequest } from '@/features/palace-scenes/utils/palaceMemorySetRequest';
import { resolveClientCreateIdentity, type ClientCreateIdentity } from '@/features/memory-sets/utils/clientCreateIdentity';
import { usePreventRemove } from '@react-navigation/native';
import * as Crypto from 'expo-crypto';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PracticeRulesBoundary } from '../components/PracticeRulesBoundary';
import { usePersonalStudyCourse } from '../hooks/usePersonalStudy';
import { restoreCourseRoom, hasValidWordRoomPrefix, resolveWordRoomLoci, wordRoomRevision } from '../utils/wordRoomPlacement';
import { wordRoomSaveError } from '../utils/wordRoomSaveError';
import { wordRoomDraftStore } from '../services/wordRoomDraft';
import { saveWithRecoverableWordRoomIdentity } from '../utils/wordRoomDraft';
import { linkCourseMemory, personalStudyKeys } from '../api/personalStudy.api';
import { useQueryClient } from '@tanstack/react-query';

export default function MemoWordListPalaceScreen() {
  const { courseId, unitId, sceneId } = useLocalSearchParams<{ courseId?: string; unitId?: string; sceneId?: string }>();
  const { user } = useAuth();
  return <MemoPalaceAccess>
    <PracticeRulesBoundary>{rules =>
      <WordListPalace key={`${user?.id}:${courseId}:${unitId}:${sceneId}`} choiceCount={rules.matchingChoices} />
    }</PracticeRulesBoundary>
  </MemoPalaceAccess>;
}

function WordListPalace({ choiceCount }: { choiceCount: number }) {
  const { courseId = '', unitId = '', sceneId = '', fromReview, reviewMemoryId, skippedWriting } = useLocalSearchParams<{ skippedWriting?: string; reviewMemoryId?: string; fromReview?: string; courseId?: string; unitId?: string; sceneId?: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const client = useQueryClient();
  const { milestones } = useMilestones();
  const accountId = useRef(user?.id);
  accountId.current = user?.id;
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const { language, t } = useTranslation('onboarding');
  const zh = language === 'zh';
  const course = usePersonalStudyCourse(courseId, !!unitId && !!sceneId);
  const scene = usePalaceScene(sceneId);
  const save = usePalaceMemoryComposerSave();
  const [checking, setChecking] = useState(false);
  const [recallError, setRecallError] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const preparingRef = useRef(false);
  const busy = preparing || save.isSaving;
  const [summary, setSummary] = useState<RecallSummary>();
  usePreventRemove(busy, () => {});
  const [draftPlacements, setPlacements] = useState<Record<string, string>>({});
  const [draftAssociations, setAssociations] = useState<Record<string, string>>({});
  const cue = useRoomCue();
  const placementRevision = useRef<string | undefined>(undefined);
  const createIdentity = useRef<ClientCreateIdentity | null>(null);
  const store = useMemo(() => user?.id && courseId && unitId && sceneId ? wordRoomDraftStore(user.id, courseId, unitId, sceneId) : undefined, [user?.id, courseId, unitId, sceneId]);
  const [draftReady, setDraftReady] = useState(false);
  const [draftWarning, setDraftWarning] = useState(false);
  const [preparationError, setPreparationError] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const unit = course.data?.readyToLearn ? course.data.units.find(item => item.id === unitId) : undefined;
  const items = unit?.studyItems.slice().sort((a, b) => a.position - b.position) ?? [];
  const loci = getPalaceLoci(scene.data);
  const roomSources = course.data?.memorySources?.filter(row => row.objectiveId === unit?.objectiveId && row.palaceSceneId === sceneId);
  const source = roomSources?.find(row => row.memorySetId === reviewMemoryId) ?? roomSources?.[0];
  const memory = useMemorySet(source?.memorySetId ?? '');
  const existing = memory.data && scene.data && source && memory.data.id === source.memorySetId
    ? restoreCourseRoom(items, wordRoomView(scene.data, language), memory.data) : undefined;
  const placements = existing?.placements ?? draftPlacements;
  const associations = existing?.associations ?? draftAssociations;
  const canLoadDraft = !!unit && !!scene.data && !!store;
  useEffect(() => {
    if (!canLoadDraft || !store) return;
    let active = true;
    void store.read().then(draft => {
      if (!active || !draft) return;
      placementRevision.current = draft.revision;
      createIdentity.current = draft.clientCreateId && draft.requestFingerprint ? { clientCreateId: draft.clientCreateId, requestFingerprint: draft.requestFingerprint } : null;
      setPlacements(draft.placements);
      setAssociations(draft.associations);
    }).catch(() => { if (active) setDraftWarning(true); }).finally(() => { if (active) setDraftReady(true); });
    return () => { active = false; };
  }, [canLoadDraft, store]);
  useEffect(() => {
    if (existing || !draftReady || !store || !placementRevision.current) return;
    if (!Object.keys(placements).length) { void store.clear().catch(() => setDraftWarning(true)); return; }
    void store.write({ revision: placementRevision.current, placements, associations, ...createIdentity.current ?? {} }).catch(() => setDraftWarning(true));
  }, [draftReady, store, placements, associations, existing]);
  const back = () => { if (!busy) { if (router.canGoBack()) router.back(); else router.replace('/education/word-lists'); } };
  const leave = useLessonExit(back, busy, !summary && !!unit && !!scene.data && !!items.length);
  if (summary) return <RoomRecallComplete result={summary} onDone={back} fromReview={fromReview === '1'} />;
  if (!unit || !scene.data || !items.length || loci.length < items.length) return <MemoPage title={zh ? '放置你的词语' : 'Place Your Words'} eyebrow={zh ? '记忆房间' : 'MEMORY ROOM'} onBack={back}>
    <QueryNotice sources={[course, scene]} loading={zh ? '正在加载房间…' : 'Loading your room…'} />
    {!course.data || !scene.data ? null :
      <MemoStatus message={zh ? '无法加载房间或词表，或者房间的地标不足。' : 'This room or word list could not be loaded, or the room has too few landmarks.'} retry={() => { void course.refetch(); void scene.refetch(); }} />}
    {unit && items.length && !course.isLoading && !scene.isLoading ? <MemoButton secondary label={zh ? '选择其他房间' : 'Choose another room'}
      onPress={() => router.replace({ pathname: '/education/word-list-room', params: { courseId, unitId } })} /> : null}
  </MemoPage>;
  if (source && !memory.data) return <MemoPage title={unit.title} onBack={back}>
    <QueryNotice sources={[memory]} error={zh ? '无法加载房间。' : 'Could not load your room.'} />
  </MemoPage>;
  if (!draftReady) return <MemoPage title={zh ? '放置你的词语' : 'Place Your Words'} eyebrow={zh ? '记忆房间' : 'MEMORY ROOM'} onBack={back}>
    <MemoStatus loading message={zh ? '正在恢复放置进度…' : 'Restoring your placements…'} />
  </MemoPage>;

  const room = wordRoomView(scene.data, language);
  const placed = Object.keys(placements).length;
  const previousItem = items[placed - 1];
  const feedback = cue.story && previousItem ? { story: cue.story, word: {
    id: previousItem.id, name: previousItem.primary, meaning: previousItem.secondary ?? '',
  } } : undefined;
  const revision = wordRoomRevision(scene.data, items);
  const stale = !existing && placed > 0 && (placementRevision.current !== revision || !hasValidWordRoomPrefix(items, placements, loci));
  const item = items[placed];
  const word: Word | undefined = item ? { id: item.id, name: item.primary, meaning: item.secondary ?? '' } : undefined;
  const undo = () => {
    const previous = items[placed - 1];
    if (!previous || busy || cue.active()) return;
    createIdentity.current = null;
    leave.markProgress();
    setPlacements(current => { const next = { ...current }; delete next[previous.id]; return next; });
    setAssociations(current => { const next = { ...current }; delete next[previous.id]; return next; });
  };
  const practice: RoomPractice = {
    course: { language: course.data?.languageCode ?? language },
    lesson: { title: unit.title, words: items.map(entry => ({
      id: entry.id, name: entry.primary, meaning: entry.secondary ?? '', languageCode: entry.languageCode,
    })) },
    room: { ...room, spots: room.spots.map(spot => {
      const entry = items.find(candidate => placements[candidate.id] === spot.id);
      const locus = loci.find(candidate => candidate.id === spot.id);
      return entry ? { ...spot, story: displayAssociation(associations[entry.id] ?? '', entry.primary,
        spot.name, language, [locus?.name, locus?.nameEn, locus?.nameZh]) } : spot;
    }) },
    recallCount: items.length,
  };
  const submit = async (recall: GuestRecallResult, feedbackDone?: Promise<void>) => {
    if (busy || preparingRef.current || stale || !user || placed !== items.length) return;
    preparingRef.current = true;
    setPreparing(true);
    setRecallError(false);
    setPreparationError(false);
    setLinkError(false);
    let attemptedNetwork = false;
    const savingAccount = user.id;
    const finishRecall = async (target: NonNullable<typeof memory.data>) => {
      let receipt;
      try {
        receipt = await submitRoomRecall(practice, recall, target, lockedMilestoneIds(milestones));
      } catch {
        if (mounted.current && accountId.current === savingAccount) setRecallError(true);
        return;
      }
      if (!mounted.current || accountId.current !== savingAccount) return;
      refreshRoomRecall(client, target.id);
      void client.invalidateQueries({ queryKey: personalStudyKeys.course(savingAccount, courseId) });
      await feedbackDone;
      if (!existing) await store?.clear().catch(() => setDraftWarning(true));
      if (mounted.current && accountId.current === savingAccount) {
        setSummary({ skippedWriting: skippedWriting === '1', places: recallPlaces(practice, placements, recall, language), title: unit.title, memorySetId: target.id, sceneId, ...receipt,
          correct: recall.responses.filter(answer => answer.isCorrect).length, total: recall.responses.length });
      }
    };
    if (existing && memory.data) {
      try { await finishRecall(memory.data); }
      finally { preparingRef.current = false; setPreparing(false); }
      return;
    }
    const ordered = resolveWordRoomLoci(items.map(entry => entry.id), placements, loci);
    if (!ordered) { setPreparationError(true); preparingRef.current = false; setPreparing(false); return; }
    const request = buildPalaceMemorySetRequest({ title: unit.title, goalType: 'custom', sceneId, memoryFolderId: course.data?.memoryFolderId ?? undefined,
      items: items.map(entry => ({ answer: entry.primary, hint: entry.secondary })),
      loci: ordered, associations: items.map(entry => associations[entry.id] ?? '') });
    try {
      const fingerprint = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, JSON.stringify(request));
      const identity = resolveClientCreateIdentity(createIdentity.current, fingerprint, () => Crypto.randomUUID());
      createIdentity.current = identity;
      if (!store || !placementRevision.current) throw new Error('Placement draft unavailable');
      const created = await saveWithRecoverableWordRoomIdentity(
        { revision: placementRevision.current, placements, associations, ...identity },
        { write: async draft => {
          try { await store.write(draft); if (mounted.current && accountId.current === savingAccount) setDraftWarning(false); }
          catch (error) { if (mounted.current && accountId.current === savingAccount) setDraftWarning(true); throw error; }
        } },
        () => mounted.current && accountId.current === savingAccount,
        () => { attemptedNetwork = true; return save.save({ ...request, clientCreateId: identity.clientCreateId }); },
      );
      if (created) {
        if (!mounted.current || accountId.current !== savingAccount) return;
        try {
          const mapped = items.map((entry, index) => {
            const memoryItem = created.items.find(item => item.position === index + 1);
            if (!memoryItem) throw new Error('Saved room items do not match the course.');
            return { studyItemId: entry.id, memoryItemId: memoryItem.id, contentVersion: entry.contentVersion };
          });
          await linkCourseMemory(courseId, { memorySetId: created.id, objectiveId: unit.objectiveId, assessmentId: unit.assessmentId, items: mapped });
        }
        catch (error) { if (mounted.current && accountId.current === savingAccount) setLinkError(true); throw error; }
        if (!mounted.current || accountId.current !== savingAccount) return;
        await finishRecall(created);
      }
    } catch { if (!attemptedNetwork && mounted.current) setPreparationError(true); }
    finally { preparingRef.current = false; setPreparing(false); }
  };
  if ((existing || checking) && !stale && placed === items.length) {
    const returnToPlacement = existing ? leave.request : () => setChecking(false);
    return <>{leave.dialog}<StarterRoomPractice recallOnly onProgress={leave.markProgress} onAutoSave={(recall, _score, feedbackDone) => submit(recall, feedbackDone)} starter={practice} placements={placements} choiceCount={choiceCount}
      courseWords={course.data?.units.flatMap(lesson => lesson.studyItems.map(item => item.primary))}
      onPlacementsChange={setPlacements} onBackToGames={returnToPlacement} onExit={returnToPlacement}
      resultPending={busy} resultActions={(_score, _total, recall) => <>
        {preparationError ? <MemoStatus message={zh ? '无法准备保存，请重试。已放置的词语仍在。' : 'Could not prepare the save. Your placements are still here; please retry.'} /> : null}
        {save.isError ? <MemoStatus message={wordRoomSaveError(save.createError ?? save.updateError, zh)} retry={() => { void course.refetch(); void scene.refetch(); }} /> : null}
        {linkError ? <MemoStatus message={zh ? '房间已保存，但尚未连接课程。请重试，已放置的词语会保留。' : 'Your room is saved but not yet linked to the course. Retry to keep your placements.'} /> : null}
        {recallError ? <MemoStatus message={zh ? '房间已保存，复习记录提交失败，请重试。' : 'Room saved. Retry to sync your review.'} /> : null}
        <MemoButton label={busy ? (zh ? '保存中…' : 'Saving…') : (zh ? '重新保存' : 'Retry save')}
          disabled={busy} onPress={() => void submit(recall)} />
      </>} /></>;
  }
  return <>{leave.dialog}<GuestStarterFrame onBack={leave.request} progress={Math.min(placed / items.length, 1)} stepLabel={t('guestPlacedCount', { count: placed, total: items.length })}
    footer={<>
      {stale ? <>
        <MemoStatus message={zh ? '词表或房间已更改。请重新放置词语，确保联想与最新内容一致。' : 'The word list or room changed. Place the words again so their associations match the latest content.'} />
        <MemoButton label={zh ? '重新放置词语' : 'Place words again'} disabled={busy} onPress={() => {
          void store?.clear().catch(() => setDraftWarning(true));
          placementRevision.current = undefined;
          createIdentity.current = null;
          setPlacements({});
          setAssociations({});
          save.reset();
        }} />
      </> : feedback || word ? null : <>
        <MemoButton label={t('guestTestMemory')} disabled={busy} onPress={() => setChecking(true)} />
      </>}
      {draftWarning ? <MemoStatus message={zh ? '无法在此设备保存放置草稿，请检查设备存储后重试。' : 'Could not save the placement draft on this device. Check device storage and retry.'} /> : null}
      {placed > 0 && !stale ? <MemoButton secondary label={zh ? '撤销上一次放置' : 'Undo last placement'} disabled={busy || !!feedback} onPress={undo} /> : null}
    </>}>
    {stale ? <GuestActivityHeading label={t('guestChoosePlace')} title={zh ? '内容已更改' : 'Content changed'} />
      : <PlacementHeading word={feedback?.word.name ?? word?.name} paused={!!feedback} />}
    <GuestMemoryRoom room={room} placements={placements} words={practice.lesson.words} language={practice.course.language} placementPaused={!!feedback || stale} onPlace={spot => {
      if (!word || stale || cue.active() || placements[word.id] || Object.values(placements).includes(spot.id)) return;
      createIdentity.current = null;
      if (!placed) placementRevision.current = revision;
      const story = placementCue(word.name, spot.name, language);
      leave.markProgress();
      setPlacements(current => ({ ...current, [word.id]: spot.id }));
      setAssociations(current => ({ ...current, [word.id]: story }));
      void cue.show({ word: word.name, place: spot.name, fallback: story, apply: text => {
        setAssociations(current => current[word.id] === story ? { ...current, [word.id]: text } : current);
      } });
    }} />
    {!stale && (feedback || word) && <GuestPlacementToken word={feedback?.word ?? word!}
      language={practice.course.language} association={feedback?.story} />}
  </GuestStarterFrame></>;
}
