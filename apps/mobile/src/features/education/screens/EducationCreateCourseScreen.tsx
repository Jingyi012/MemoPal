import { useAiCredits } from '@/features/ai-credits/hooks/useAiCredits';
import { useRefreshCourseCredits } from '../hooks/useRefreshCourseCredits';
import { CourseCreditOptions } from '../components/CourseCreditOptions';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { useFeatureLimits } from '@/features/subscription/hooks/useFeatureLimits';
import { DraftSkills } from '../components/LessonSkills';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing } from '@/theme/designSystem';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, Switch, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigation, usePreventRemove, type NavigationAction } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthProvider';
import AnimatedPressable from '@/components/AnimatedPressable';
import { ConfirmModal } from '@/components/ConfirmModal';
import { consumeOcrDraft, saveOcrDraft } from '@/features/memory-composer/utils/ocrDraftStore';
import { firstParam } from '@/features/memory-composer/utils/composerParams';
import { CourseWordStrip } from '../components/CourseWordStrip';
import { CommonHeader } from '@/components/CommonHeader';
import { LearningIconButton } from '../components/LearningIconButton';
import { LearningContentHelpSheet } from '../components/LearningContentHelpSheet';
import { LearningDraftBasics } from '../components/LearningDraftBasics';
import { LearningDraftUnits } from '../components/LearningDraftUnits';
import { LearningDraftPreviewUnit } from '../components/LearningDraftPreviewUnit';
import { LearningDraftWordSheet, type EditingDraftWord } from '../components/LearningDraftWordSheet';
import { useDraftStyles } from '../components/learningDraftStyles';
import { LearningButton, useLearningStyles } from '../components/LearningUi';
import { createStudyCourseDraft, estimateStudyCourseGeneration, generateStudyCourseDraft, recoverStudyCourseGeneration, type EducationCourseAiInput, type EducationCourseContentType, type StudyCourseAiOutput, type StudyCourseGenerationResult } from '../api/educationCourseDraft.api';
import { clearEducationCourseGenerationRecovery, getEducationCourseGenerationRecovery, saveEducationCourseGenerationRecovery } from '../services/educationCourseGenerationRecovery.service';
import { usePersonalStudyCourse } from '../hooks/usePersonalStudy';
import { personalStudyKeys } from '../api/personalStudy.api';
import { educationDraftSaveError } from '../utils/educationDraftSaveError';
import { isRepeatedCourseMeaning } from '../utils/wordListGeneration';
import { draftId, addDraftWords, changeDraftWord, draftUnitsPayload, draftUnitsReady, draftPositions, insertDraftLesson, moveDraftLesson, newDraftUnit, type DraftImportMode, type DraftUnit, type DraftWord } from '../utils/educationDraftEditor';
import { useEducationCopy } from '../i18n';

export default function EducationCreateCourseScreen() {
  const { user } = useAuth();
  return user?.accountMode === 'RestrictedLearner' ? <Redirect href="/education/assignments" /> : <CourseDraftEditor key={user?.id ?? 'anonymous'} />;
}

function CourseDraftEditor() {
  const router = useRouter();
  const educationCopy = useEducationCopy();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ ocrDraftId?: string | string[]; draftId?: string }>();
  const { styles: common } = useLearningStyles();
  const { styles: s, theme } = useDraftStyles();
  const { limits } = useFeatureLimits();
  const connected = useOnline();
  const zh = educationCopy.locale === 'zh-CN';
  const { draftEditorDefaultUnit, draftEditorRecoveryReadError, draftEditorGenerationNoCharge, draftEditorRecoveryWaiting } = educationCopy;
  const insets = useSafeAreaInsets();
  const help = useRef<BottomSheetModal>(null);
  const previewOrigin = useRef(1);
  const wordSheet = useRef<BottomSheetModal>(null);
  const scroll = useRef<ScrollView>(null);
  const { user } = useAuth();
  useRefreshCourseCredits();
  const client = useQueryClient();
  const hydrated = useRef('');
  const editorContentRef = useRef(false);
  // Once loaded, the local form owns edits. A superseded draft may be archived
  // after saving; refocusing must not reload that old ID over the editor.
  const draft = usePersonalStudyCourse(params.draftId ?? '', hydrated.current !== params.draftId);
  const [sourceDraftId, setSourceDraftId] = useState<string>();
  const [startAfterSave, setStartAfterSave] = useState(false);
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState(zh ? 'zh-Hans' : 'en');
  const [meaningLanguage, setMeaningLanguage] = useState(zh ? 'zh-Hans' : 'en');
  const [difficulty, setDifficulty] = useState<'basic' | 'advanced'>('basic');
  const [contentType, setContentType] = useState<EducationCourseContentType>('LanguageItem');
  const [mode, setMode] = useState<DraftImportMode>('manual');
  const [step, setStep] = useState(0);
  const [units, setUnits] = useState<DraftUnit[]>(() => [newDraftUnit()]);
  const [activeId, setActiveId] = useState('');
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const editorSnapshot = JSON.stringify({ title, language, units, inputs, contentType });
  editorContentRef.current = !!(title.trim() || units.some(unit => unit.title.trim() || unit.words.length) || Object.values(inputs).some(value => value.trim()));
  const [notice, setNotice] = useState('');
  const [dragging, setDragging] = useState(false);
  const [editing, setEditing] = useState<EditingDraftWord | null>(null);
  const [wordError, setWordError] = useState('');
  const { data: wallet } = useAiCredits();
  const [useAI, setAiEnabled] = useState(true);
  const aiEnabled = useAI && !wallet?.courseAiLocked;
  const [generatedOutput, setGeneratedOutput] = useState<StudyCourseAiOutput | null>(null);
  const [generationId, setGenerationId] = useState<string | undefined>();
  const [generationStatus, setGenerationStatus] = useState('');
  const [chargedCredits, setChargedCredits] = useState(0);
  const [recoveryPending, setRecoveryPending] = useState(false);
  const [generationRunning, setGenerationRunning] = useState(false);
  const [confirmedSuggestionIds, setConfirmedSuggestionIds] = useState<string[]>([]);
  const generationRequest = useRef<{ snapshot: string; id: string; maxCredits: number } | null>(null);
  const recoveryStarted = useRef(false);
  const [removeUnit, setRemoveUnit] = useState<string | null>(null);
  const mutation = useMutation({ mutationFn: createStudyCourseDraft, retry: false,
    onSuccess: async data => {
      await Promise.all([
        client.invalidateQueries({ queryKey: personalStudyKeys.list(user?.id ?? '') }),
        client.invalidateQueries({ queryKey: personalStudyKeys.course(user?.id ?? '', data.courseId) }),
      ]);
    },
  });
  useEffect(() => {
    if (!draft.data || hydrated.current === draft.data.id) return;
    hydrated.current = draft.data.id;
    const value = draft.data;
    const languageCode = value.languageCode ?? (zh ? 'zh-Hans' : 'en');
    const loadedUnits = value.units.map(unit => ({ id: unit.id, groupId: unit.parentUnitId, title: unit.title, words: unit.studyItems.map(item => ({ id: item.id, text: item.primary, meaning: item.secondary, imagePath: item.imagePath ?? undefined })) }));
    const savedContentType = value.units[0]?.studyItems[0]?.kind;
    if (savedContentType && ['LanguageItem', 'VocabularyPair', 'ConceptUnderstanding', 'VerbatimText'].includes(savedContentType)) setContentType(savedContentType as EducationCourseContentType);
    const initialTitle = value.readyToLearn ? (zh ? `改编 · ${value.title}` : `Adapted · ${value.title}`).slice(0, 200) : value.title;
    setTitle(initialTitle); setLanguage(languageCode); setUnits(loadedUnits);
    setSavedSnapshot(JSON.stringify({ title: initialTitle, language: languageCode, units: loadedUnits, inputs: {}, contentType: savedContentType ?? 'LanguageItem' }));
    setSourceDraftId(value.readyToLearn ? undefined : value.id); setInputs({}); setStep(1);
  }, [draft.data, zh]);
  useEffect(() => {
    if (!mutation.data) return;
    if (user?.id) void clearEducationCourseGenerationRecovery(user.id);
    setSavedSnapshot(editorSnapshot);
    if (mutation.data.readyToLearn && startAfterSave) router.replace(`/education/my-courses/${mutation.data.courseId}?start=1` as Href);
    else setSourceDraftId(mutation.data.courseId);
  }, [mutation.data, router, startAfterSave, editorSnapshot, user?.id]);
  const [pendingExit, setPendingExit] = useState<NavigationAction | null>(null);
  const [discardConfirmed, setDiscardConfirmed] = useState(false);
  const [scanRoute, setScanRoute] = useState<`/scan-memory?destination=study&sourceDraftId=${string}` | null>(null);
  const hasUnsavedContent = !mutation.data && editorSnapshot !== savedSnapshot && !!(title.trim() || units.some(unit => unit.title.trim() || unit.words.length) || Object.values(inputs).some(value => value.trim()));
  usePreventRemove((hasUnsavedContent || mutation.isPending || generationRunning) && !discardConfirmed && !scanRoute,
    ({ data }) => { if (!mutation.isPending && !generationRunning) setPendingExit(data.action); });
  useEffect(() => { if (discardConfirmed && pendingExit) navigation.dispatch(pendingExit); }, [discardConfirmed, pendingExit, navigation]);
  useEffect(() => { if (scanRoute) router.replace(scanRoute); }, [scanRoute, router]);
  useEffect(() => {
    const draft = consumeOcrDraft(firstParam(params.ocrDraftId));
    if (!draft) return;
    if (draft.title) setTitle(draft.title);
    if (draft.languageCode) setLanguage(draft.languageCode);
    if (draft.wordEntries && !draft.studyEditor) {
      const first = newDraftUnit();
      first.words = draft.wordEntries.map(entry => ({ ...entry, id: draftId() }));
      setUnits([first]);
      setActiveId(first.id);
      setAiEnabled(draft.automatic ?? true);
      setStep(0);
      return;
    }
    const snapshot = draft.studyEditor;
    const restored = snapshot?.units ?? [newDraftUnit()];
    const target = snapshot?.targetUnitId ?? restored[0].id;
    const pending = snapshot?.inputs ?? {};
    const scanned = draft.items.join('\n');
    setUnits(restored);
    if (snapshot?.contentType) setContentType(snapshot.contentType);
    setInputs({ ...pending, [target]: [pending[target], scanned].filter(Boolean).join('\n') });
    setActiveId(target);
    setMode(scanned ? 'scan' : snapshot?.mode ?? 'manual');
    setStep(1);
  }, [params.ocrDraftId, zh]);
  const unresolvedMeaningCount = generatedOutput ? units.flatMap(unit => unit.words).filter(word =>
    !word.meaning?.trim() || generatedOutput.suggestions.some(item => item.entryId === word.id && item.needsReview
      && word.meaning === item.meaning && !confirmedSuggestionIds.includes(item.entryId))).length : 0;
  const needsClues = units.some(unit => unit.words.some(word => !word.meaning?.trim()));
  const positions = useMemo(() => draftPositions(units), [units]);
  const aiInput = useMemo(() => ({ wordPracticeOnly: true, title: title.trim(), languageCode: language,
    meaningLanguageCode: meaningLanguage, difficulty, contentType,
    units: units.map((unit, index) => ({ id: unit.id, title: unit.title.trim() || draftEditorDefaultUnit(positions[index].group),
      entries: unit.words.map(word => ({ id: word.id, text: word.text, meaning: word.meaning })) })) }), [contentType, difficulty, draftEditorDefaultUnit, language, meaningLanguage, positions, title, units]);
  const estimate = useQuery({ queryKey: ['education-course-ai-estimate', aiInput], queryFn: () => estimateStudyCourseGeneration(aiInput), enabled: step === 1 && aiEnabled && needsClues && draftUnitsReady(units) && !Object.values(inputs).some(value => value.trim()) });
  const applyGenerationResult = (result: StudyCourseGenerationResult, input: EducationCourseAiInput) => {
    if (!result.output) { setRecoveryPending(true); return; }
    const meanings = new Map(result.output.suggestions.filter(item => !item.needsReview).map(item => [item.entryId, item.meaning]));
    const approved = result.output.suggestions.filter(item => !item.needsReview).map(item => item.entryId);
    setUnits(current => {
      const pictures = new Map(current.flatMap(unit => unit.words.map(word => [word.id, word.imagePath] as const)));
      return input.units.map(unit => ({
        id: unit.id, groupId: current.find(item => item.id === unit.id)?.groupId, title: unit.title,
        words: unit.entries.map(entry => ({
          id: entry.id, text: entry.text, imagePath: pictures.get(entry.id),
          meaning: entry.meaning?.trim() ? entry.meaning : meanings.get(entry.id) ?? entry.meaning,
        })),
      }));
    });
    setTitle(input.title); setLanguage(input.languageCode); setMeaningLanguage(input.meaningLanguageCode); setDifficulty(input.difficulty); setContentType(input.contentType ?? 'LanguageItem');
    setInputs({}); setGeneratedOutput(result.output); setGenerationId(result.generationId);
    setGenerationStatus(result.status); setChargedCredits(result.charged);
    setConfirmedSuggestionIds(approved);
    previewOrigin.current = 1; setRecoveryPending(false); setStep(2); setNotice('');
  };
  const generateMutation = useMutation({ mutationFn: async () => {
    const snapshot = JSON.stringify(aiInput);
    if (!generationRequest.current || generationRequest.current.snapshot !== snapshot)
      generationRequest.current = { snapshot, id: `course-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`, maxCredits: estimate.data?.maxCredits ?? 0 };
    if (!user?.id) throw new Error('Sign in before preparing study content.');
    await saveEducationCourseGenerationRecovery(user.id, { requestId: generationRequest.current.id, input: aiInput, groups: units.map(item => item.groupId ?? item.id), createdAt: Date.now(), maxCredits: generationRequest.current.maxCredits });
    return { result: await generateStudyCourseDraft(generationRequest.current.id, generationRequest.current.maxCredits, aiInput), input: aiInput };
  }, retry: false, onMutate: () => setGenerationRunning(true), onSettled: () => setGenerationRunning(false),
  onSuccess: ({ result, input }) => applyGenerationResult(result, input) });
  useEffect(() => {
    if (!user?.id || recoveryStarted.current || params.draftId || params.ocrDraftId || editorContentRef.current) return;
    recoveryStarted.current = true;
    let active = true;
    void (async () => {
      let recovery;
      try { recovery = await getEducationCourseGenerationRecovery(user.id); }
      catch { if (active) setNotice(draftEditorRecoveryReadError); return; }
      if (!active || !recovery) return;
      if (editorContentRef.current) return;
      generationRequest.current = { id: recovery.requestId, snapshot: JSON.stringify(recovery.input), maxCredits: recovery.maxCredits };
      setTitle(recovery.input.title); setLanguage(recovery.input.languageCode); setMeaningLanguage(recovery.input.meaningLanguageCode);
      setDifficulty(recovery.input.difficulty); setContentType(recovery.input.contentType ?? 'LanguageItem'); setUnits(recovery.input.units.map((unit, index) => ({ id: unit.id, groupId: recovery.groups?.[index], title: unit.title,
        words: unit.entries.map(entry => ({ id: entry.id, text: entry.text, meaning: entry.meaning })) })));
      setInputs({}); setRecoveryPending(true); setAiEnabled(true); setStep(1);
      for (let attempt = 0; active && attempt < 30; attempt++) {
        try {
          const result = await recoverStudyCourseGeneration(recovery.requestId);
          if (!active) return;
          if ((result.status.toLowerCase() === 'completed' || result.status.toLowerCase() === 'partial') && result.output) { applyGenerationResult(result, recovery.input); return; }
          if (result.status.toLowerCase() === 'failed') {
            await clearEducationCourseGenerationRecovery(user.id); generationRequest.current = null;
            setRecoveryPending(false); setNotice(draftEditorGenerationNoCharge); return;
          }
        } catch { /* Keep the request ID for a later recovery attempt. */ }
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      if (active) setNotice(draftEditorRecoveryWaiting);
    })();
    return () => { active = false; };
  }, [user?.id, zh, params.draftId, params.ocrDraftId, draftEditorRecoveryReadError, draftEditorGenerationNoCharge, draftEditorRecoveryWaiting]);
  const errorText = educationCopy.draftEditorValidationError;
  const scan = (targetId: string) => {
    Keyboard.dismiss();
    const id = saveOcrDraft([], { title, languageCode: language, studyEditor: { units, targetUnitId: targetId, inputs, mode, contentType } });
    setScanRoute(`/scan-memory?destination=study&sourceDraftId=${encodeURIComponent(id)}`);
  };
  const detachGeneration = () => {
    setGeneratedOutput(null);
    setGenerationId(undefined);
    setConfirmedSuggestionIds([]);
    setGenerationStatus('');
  };
  const add = (id: string) => {
    const next = addDraftWords(units, id, inputs[id] ?? '');
    if (!next) { setNotice(errorText); return; }
    setUnits(next); setInputs(previous => ({ ...previous, [id]: '' })); setNotice('');
  };
  const addUnit = () => {
    if (limits.multiLessonLocked) { router.push('/premium'); return null; }
    if (units.length >= 50) { setNotice(educationCopy.draftEditorMaxUnits); return null; }
    Keyboard.dismiss(); scroll.current?.scrollTo({ y: 0, animated: false });
    const unit = newDraftUnit(); setUnits(previous => [...previous, unit]); setActiveId(unit.id); setNotice('');
    return unit.id;
  };
  const addLesson = () => {
    if (limits.multiLessonLocked) { router.push('/premium'); return; }
    if (units.length >= 50) { setNotice(educationCopy.draftEditorMaxUnits); return; }
    const result = insertDraftLesson(units, activeId, zh);
    Keyboard.dismiss();
    scroll.current?.scrollTo({ y: 0, animated: false });
    setUnits(result.units);
    setActiveId(result.lesson.id);
    setNotice('');
  };
  const openWord = (word: DraftWord, unitId: string) => {
    Keyboard.dismiss(); setWordError(''); setEditing({ ...word, meaning: word.meaning ?? '', unitId }); wordSheet.current?.present();
  };
  const adapting = !!params.draftId && draft.data?.readyToLearn;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const steps = [educationCopy.draftEditorStepBasics, educationCopy.draftEditorStepCheck, educationCopy.draftEditorStepPreview];
  const back = () => { if (adapting && settingsOpen) { setSettingsOpen(false); return; } if (step > (adapting ? 1 : 0) && !mutation.data) { setStep(step === 2 ? previewOrigin.current : 0); setNotice(''); } else if (router.canGoBack()) router.back(); else router.replace('/(tabs)/learn' as Href); };
  const save = (startLearning: boolean) => {
    if (!connected) return;
    setStartAfterSave(startLearning);
    mutation.mutate({ title: title.trim(), languageCode: language, meaningLanguageCode: meaningLanguage, difficulty,
      units: draftUnitsPayload(units, zh).map((unit, unitIndex) => ({ ...unit, stableId: units[unitIndex].id,
        entries: unit.entries.map((entry, entryIndex) => ({
        ...entry, imagePath: units[unitIndex].words[entryIndex]?.imagePath, stableId: units[unitIndex].words[entryIndex]?.id })) })), startLearning, sourceDraftId, generationId,
      confirmedSuggestionIds, includedQuestionIndexes: [], ensureWordPractice: true, memoryContentType: contentType });
  };
  const next = () => {
    if (!title.trim()) { setSettingsOpen(true); setNotice(educationCopy.draftBasicsName); setStep(adapting ? 1 : 0); return; }
    Keyboard.dismiss(); setNotice('');
    if (step === 0) { setStep(1); if (!adapting && mode === 'scan') scan(units[0].id); return; }
    if (step === 1) {
      let nextUnits = units;
      let confirmedPending = false;
      for (const unit of units) {
        if (!inputs[unit.id]?.trim()) continue;
        const added = addDraftWords(nextUnits, unit.id, inputs[unit.id]);
        if (!added) { setNotice(errorText); return; }
        nextUnits = added; confirmedPending = true;
      }
      if (!draftUnitsReady(nextUnits)) { setNotice(educationCopy.draftEditorUnitNeedsWord); return; }
      setUnits(nextUnits); setInputs({});
      if (confirmedPending && aiEnabled && nextUnits.some(unit => unit.words.some(word => !word.meaning?.trim()))) { setNotice(educationCopy.draftEditorWordsAdded); return; }
      previewOrigin.current = 1; setStep(2); return;
    }
    save(true);
  };
  if (params.draftId && !draft.data && hydrated.current !== params.draftId) return <View style={common.page}>
    <CommonHeader title={educationCopy.draftEditorContinueEditingTitle} showAiCredits={false} />
    <QueryNotice sources={[draft]} error={educationCopy.draftEditorLoadError} />
  </View>;
  return <KeyboardAvoidingView style={common.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <CommonHeader title={step === 2 ? educationCopy.draftEditorReviewTitle : adapting ? educationCopy.draftEditorAdaptTitle : educationCopy.draftEditorCreateTitle} showAiCredits={false}
      actions={step === 2 && !mutation.data ? [{ component: <LearningIconButton icon="save-outline" label={educationCopy.draftEditorSaveDraft} disabled={!connected || mutation.isPending || !draftUnitsReady(units)} onPress={() => save(false)} /> }] : []}
      titleAccessory={<LearningIconButton icon="help-circle-outline" variant="plain" label={educationCopy.draftEditorHelp} onPress={() => { Keyboard.dismiss(); help.current?.present(); }} />}
      backDisabled={mutation.isPending || generateMutation.isPending}
      backAction={back} />
    <ScrollView ref={scroll} key={`${step}-${mutation.isSuccess}`} scrollEnabled={!dragging && !mutation.isPending && !generationRunning && !recoveryPending}
      pointerEvents={mutation.isPending || generationRunning || recoveryPending ? 'none' : 'auto'} importantForAccessibility={mutation.isPending || generationRunning || recoveryPending ? 'no-hide-descendants' : 'auto'}
      keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
      {mutation.data ? <View style={s.card}>
        <Text style={s.title}>{mutation.data.readyToLearn ? educationCopy.draftEditorSavedTitle : educationCopy.draftEditorDraftSavedTitle}</Text>
        <Text style={s.small}>{educationCopy.draftEditorSavedSummary(positions.at(-1)?.group ?? 0, mutation.data.studyItemCount)}</Text>
        {mutation.data.readyToLearn ? <LearningButton label={educationCopy.draftEditorStartLearning} onPress={() => router.replace(`/education/my-courses/${mutation.data.courseId}?start=1` as Href)} /> : <LearningButton label={educationCopy.draftEditorKeepEditing} onPress={() => { mutation.reset(); setStep(1); }} />}
        <LearningButton secondary label={educationCopy.draftEditorLibrary} onPress={() => router.replace('/(tabs)/learn' as Href)} />
      </View> : <>
        {adapting && step === 1 ? <>
          <AnimatedPressable accessibilityRole="button" accessibilityState={{ expanded: settingsOpen }}
            onPress={() => setSettingsOpen(open => !open)} style={s.card}>
            <View style={s.row}>
              <Text style={[s.heading, { flex: 1 }]} numberOfLines={2}>{title || educationCopy.draftBasicsName}</Text>
              <Text style={s.chipText}>{settingsOpen ? (zh ? '收起' : 'Close') : (zh ? '课程设置' : 'Settings')}</Text>
            </View>
            <Text style={s.small}>{educationCopy.draftEditorPrivateCopy}</Text>
          </AnimatedPressable>
        </> : !adapting ? <View style={s.row}>
          <Text style={s.chipText}>{step + 1} / {steps.length} · {steps[step]}</Text>
          {steps.map((label, index) => <View key={label} style={{ flex: 1, height: 5, borderRadius: appRadii.pill, backgroundColor: index <= step ? theme.violetDeep : theme.line }} />)}
        </View> : null}
        {step === 0 && !adapting ? <CourseWordStrip words={units.flatMap(unit => unit.words)} language={language} title={educationCopy.draftBasicsTitle} /> : null}
        {(!adapting && step === 0) || (adapting && step === 1 && settingsOpen) ? <LearningDraftBasics adapting={adapting} title={title} language={language} mode={mode} meaningLanguage={meaningLanguage} difficulty={difficulty} contentType={contentType}
          onTitle={value => { detachGeneration(); setTitle(value); }} onLanguage={value => { detachGeneration(); setLanguage(value); }} onMode={setMode} onMeaningLanguage={value => { detachGeneration(); setMeaningLanguage(value); }} onDifficulty={value => { detachGeneration(); setDifficulty(value); }}
          onContentType={value => { if (value !== contentType) { setContentType(value); detachGeneration(); } }} />
 : null}
        {step !== 0 && !(adapting && step === 1 && settingsOpen) ? <>
          {step === 2 ? <>
            <CourseWordStrip words={units.flatMap(unit => unit.words)} language={language} title={title} />
            {generatedOutput ? <Text style={s.small}>
              {zh ? `AI 整理 · ${chargedCredits} 积分` : `AI preparation · ${chargedCredits} credits`}
              {unresolvedMeaningCount ? (zh ? ` · ${unresolvedMeaningCount} 条待确认` : ` · ${unresolvedMeaningCount} to review`) : ''}
            </Text> : null}
          </> : null}
          {step === 1 ? <><LearningDraftUnits language={language} units={units} inputs={inputs} mode={mode} contentType={contentType} activeId={units.find(unit => unit.id === activeId)?.id ?? units[0].id}
            onSelect={setActiveId}
            onInput={(id, value) => { setInputs(previous => ({ ...previous, [id]: value })); setNotice(''); }} onAdd={add} onScan={scan}
            onRename={(id, value) => setUnits(previous => previous.map(unit => unit.id === id ? { ...unit, title: value } : unit))}
            onWord={openWord} onNew={addUnit} onNewLesson={addLesson} onRemove={setRemoveUnit} />
            {draftUnitsReady(units) && needsClues ? <View style={s.card}>
               <View style={s.row}>
                <Text style={[s.heading, { flex: 1 }]}>{educationCopy.draftEditorUseAI}</Text>
                <Switch disabled={wallet?.courseAiLocked} accessibilityLabel={educationCopy.draftEditorUseAI} value={aiEnabled} onValueChange={setAiEnabled}
                  trackColor={{ true: theme.violetDeep, false: theme.line }} />
              </View>
              {wallet?.courseAiLocked && <LearningButton secondary label={zh ? 'AI 补词义 · Premium' : 'AI meanings · Premium'} onPress={() => router.push('/premium')} />}
              {aiEnabled ? <>
              <Text style={s.small}>{educationCopy.draftEditorAIInfo(units.flatMap(unit => unit.words).filter(word => !word.meaning?.trim()).length)}</Text>
              {Object.values(inputs).some(value => value.trim()) ? <Text style={s.small}>{educationCopy.draftEditorPendingInput}</Text> : estimate.isLoading ? <Text style={s.small}>{educationCopy.draftEditorCheckingPrice}</Text> : estimate.isError ? <Text accessibilityRole="alert" style={s.error}>{educationCopy.draftEditorPriceError}</Text> : estimate.data?.available ? <Text style={s.small}>{educationCopy.draftEditorPriceCredits(estimate.data.maxCredits, estimate.data.availableCredits)}</Text> : <Text style={s.small}>{estimate.data?.reason}</Text>}
              <Text style={s.small}>{educationCopy.draftEditorAIPrivacy}</Text>
              </> : null}
            </View> : null}</> : <>
            {generationStatus.toLowerCase() === 'partial' || unresolvedMeaningCount > 0 ? <View style={s.note}><Text style={s.small}>{educationCopy.draftEditorPartialReview}</Text></View> : null}
            {generatedOutput?.suggestions.length ? <View style={s.card}><Text style={s.heading}>{educationCopy.draftEditorSuggestions}</Text>{generatedOutput.suggestions.map(item => {
              const word = units.flatMap(value => value.words).find(value => value.id === item.entryId);
              if (!word) return null;
              const confirmed = confirmedSuggestionIds.includes(item.entryId);
              const repeated = isRepeatedCourseMeaning(word.text, item.meaning);
              if (!item.needsReview && !repeated) return <View key={item.entryId} style={[s.row, { minHeight: 44 }]}><Text style={[s.body, { flex: 1 }]}>{word.text}</Text><Text style={[s.small, { flex: 1 }]}>{item.meaning}</Text><Text style={s.small}>{word.meaning === item.meaning ? educationCopy.draftEditorApplied : educationCopy.draftEditorEdited}</Text></View>;
              return <View key={item.entryId} style={s.note}><Text style={s.chipText}>{word.text}</Text><Text style={s.small}>{item.meaning}</Text>
                <Text style={s.small}>{repeated ? educationCopy.draftEditorRepeatedMeaning : educationCopy.draftEditorNeedsReview}</Text>
                {!repeated ? <AnimatedPressable accessibilityRole="button" accessibilityState={{ checked: confirmed }} onPress={() => {
                  setUnits(previous => previous.map(unit => ({ ...unit, words: unit.words.map(value => value.id === word.id ? { ...value, meaning: confirmed ? null : item.meaning } : value) })));
                  setConfirmedSuggestionIds(previous => confirmed ? previous.filter(id => id !== item.entryId) : [...previous, item.entryId]);
                }} style={[s.chip, confirmed && s.selectedChip]}><Text style={[s.chipText, confirmed && s.selectedText]}>{confirmed ? educationCopy.draftEditorAppliedUndo : educationCopy.draftEditorUseMeaning}</Text></AnimatedPressable> : null}
              </View>;
            })}</View> : null}
            {units.map((unit, index) => <View key={unit.id} style={{ gap: appSpacing.sm }}>
              <LearningDraftPreviewUnit position={positions[index]} language={language} unit={unit} index={index} count={units.length} onDrag={setDragging}
                onEdit={() => { setActiveId(unit.id); setStep(1); }} onMove={(from, to) => setUnits(previous => moveDraftLesson(previous, from, to))} />
              <DraftSkills groups={[unit.words]} language={language} contentType={contentType} />
            </View>)}
            <AnimatedPressable accessibilityRole="button" style={s.dashed} onPress={() => { addUnit(); setStep(1); }}><Text style={s.chipText}>＋ {educationCopy.draftEditorAddUnit}</Text></AnimatedPressable>
            <Text style={s.small}>{adapting ? educationCopy.draftEditorPrivateCopy : educationCopy.draftEditorPrivateReady}</Text>
          </>}
        </> : null}
      </>}
      {draft.isError ? <Text accessibilityRole="alert" style={s.error}>{educationCopy.draftEditorLoadRetry}</Text> : null}
      {notice === educationCopy.draftEditorWordsAdded ? <Text accessibilityLiveRegion="polite" style={s.small}>{notice}</Text>
        : notice ? <Text accessibilityRole="alert" style={s.error}>{notice}</Text> : null}
      {mutation.isError ? <Text accessibilityRole="alert" style={s.error}>{educationDraftSaveError(mutation.error, zh)}</Text> : null}
      {generateMutation.isError ? <Text accessibilityRole="alert" style={s.error}>{educationCopy.draftEditorPrepareError}</Text> : null}
    </ScrollView>
    {!mutation.data ? <View style={[common.dock, { paddingBottom: Math.max(12, insets.bottom), gap: appSpacing.sm }]}>
      {step === 1 && adapting && settingsOpen ? <LearningButton disabled={!title.trim()} label={zh ? '返回编辑词语' : 'Back to words'} onPress={() => setSettingsOpen(false)} />
        : step === 1 && Object.values(inputs).some(value => value.trim()) ? <LearningButton label={aiEnabled ? educationCopy.draftEditorConfirmEntries : educationCopy.draftEditorPreviewSave} onPress={next} />
        : step === 1 && recoveryPending ? <LearningButton loading={generationRunning} label={educationCopy.draftEditorResume} onPress={() => generateMutation.mutate()} />
        : step === 1 && aiEnabled && needsClues && estimate.isLoading ? <LearningButton loading disabled label={educationCopy.draftEditorCheckingPriceButton} />
        : step === 1 && aiEnabled && needsClues && estimate.isError ? <LearningButton secondary label={educationCopy.draftEditorRetryPrice} onPress={() => void estimate.refetch()} />
        : step === 1 && aiEnabled && needsClues && estimate.data?.available && estimate.data.maxCredits > estimate.data.availableCredits ? <CourseCreditOptions missing={estimate.data.maxCredits - estimate.data.availableCredits} zh={zh} free={() => { setAiEnabled(false); next(); }} />
        : step === 1 && aiEnabled && needsClues && estimate.data?.available ? <LearningButton loading={generateMutation.isPending} disabled={!draftUnitsReady(units)}
        label={generateMutation.isPending ? educationCopy.draftEditorGenerating : recoveryPending ? educationCopy.draftEditorResume : educationCopy.draftEditorPreparePreview(estimate.data.maxCredits)} onPress={() => generateMutation.mutate()} />
        : step === 1 && aiEnabled && needsClues && estimate.data && !estimate.data.available ? <LearningButton label={educationCopy.draftEditorContinueNoAI} onPress={next} />
        : step === 1 ? <LearningButton disabled={!draftUnitsReady(units)} label={educationCopy.draftEditorPreviewSave} onPress={next} /> : <LearningButton loading={mutation.isPending} disabled={!connected || draft.isLoading || !title.trim() || (step === 2 && !draftUnitsReady(units))}
        label={step === 0 ? educationCopy.draftEditorContinue : adapting ? educationCopy.draftEditorSaveCopy : educationCopy.draftEditorSaveStartLearning} onPress={next} />}
    </View> : null}
    <LearningContentHelpSheet ref={help} onClose={() => help.current?.dismiss()} />
    <LearningDraftWordSheet ref={wordSheet} language={language}
      onPicture={(id, imagePath) => setEditing(current => current?.id === id ? { ...current, imagePath } : current)} word={editing} units={units} error={wordError} contentType={contentType} onChange={word => { setEditing(word); setWordError(''); }}
      onNewUnit={() => { const id = addUnit(); if (id && editing) setEditing({ ...editing, unitId: id }); }}
      onSave={() => { if (!editing) return; const changed = changeDraftWord(units, editing.id, editing.unitId, editing.text, editing.meaning, editing.imagePath ?? null); if (!changed) { setWordError(errorText); return; } setUnits(changed); wordSheet.current?.dismiss(); }}
      onDelete={() => { if (!editing) return; setUnits(previous => previous.map(unit => ({ ...unit, words: unit.words.filter(word => word.id !== editing.id) }))); wordSheet.current?.dismiss(); }} />
    <ConfirmModal visible={!!removeUnit} title={educationCopy.draftRemoveUnitTitle} description={educationCopy.draftRemoveUnitDescription}
      destructive confirmText={educationCopy.draftRemoveUnitConfirm} cancelText={educationCopy.draftRemoveUnitCancel} onCancel={() => setRemoveUnit(null)} onConfirm={() => { setUnits(previous => previous.filter(unit => unit.id !== removeUnit)); setInputs(previous => { const next = { ...previous }; delete next[removeUnit!]; return next; }); setRemoveUnit(null); }} />
    <ConfirmModal visible={!!pendingExit && !discardConfirmed} title={educationCopy.draftDiscardExitTitle}
      description={educationCopy.draftDiscardExitDescription} confirmText={educationCopy.draftDiscardExitConfirm} cancelText={educationCopy.draftDiscardExitCancel}
      destructive onCancel={() => setPendingExit(null)} onConfirm={() => setDiscardConfirmed(true)} />
  </KeyboardAvoidingView>;
}
