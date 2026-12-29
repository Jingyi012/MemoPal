import { useRefreshCourseCredits } from '../hooks/useRefreshCourseCredits';
import { CourseCreditOptions } from '../components/CourseCreditOptions';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LoadingView from '@/components/LoadingView';
import { useOnline } from '@/components/ui/QueryNotice';
import { useAiCredits } from '@/features/ai-credits/hooks/useAiCredits';
import { useFeatureLimits } from '@/features/subscription/hooks/useFeatureLimits';
import { CourseLanguagePicker, courseLanguages as languages } from '../components/CourseLanguagePicker';
import { MemoVocabularyArt, vocabularyArtwork } from '../components/MemoVocabularyArt';
import { DraftSkills } from '../components/LessonSkills';
import { CourseCoverPicker } from '../components/CourseCoverPicker';
import { CourseCover } from '../components/CourseCover';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as Input } from '@/components/ui/AppTextInput';
import { MemoButton, MemoMenuRow, MemoPage, MemoStat, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { consumeOcrDraft, saveOcrDraft } from '@/features/memory-composer/utils/ocrDraftStore';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { usePreventRemove } from '@react-navigation/native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { BookOpen, Camera, Check, FileUp, Pencil, X } from '@/core/icons/lucide';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Keyboard, Platform, Pressable, StyleSheet, Switch, View } from 'react-native';
import { createStudyCourseDraft, type EducationCourseAiInput, type StudyCourseDraftInput } from '../api/educationCourseDraft.api';
import { personalStudyKeys } from '../api/personalStudy.api';
import { useLearningActivity } from '../hooks/useLearningActivity';
import { educationDraftSaveError } from '../utils/educationDraftSaveError';
import { isValidEducationStudyList } from '../utils/educationStudyList';
import { appendScannedWords, parseMemoWordImport, scannedListPreparationDecision, serializeMemoWordEntries } from '../utils/memoWordImport';
import { useWordListGeneration } from '../hooks/useWordListGeneration';
import { isRepeatedCourseMeaning, wordListGenerationPayload } from '../utils/wordListGeneration';

const maxImportBytes = 256 * 1024;
const miniLessonSize = 10;

type ImportDefaults = { initialWords?: string; initialTitle?: string; initialRoom?: string };

export default function MemoWordImportScreen(defaults: ImportDefaults = {}) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  return user.accountMode === 'RestrictedLearner' ? <Redirect href="/education/assignments" /> : <ImportList {...defaults} key={user.id} userId={user.id} />;
}

function ImportList({ userId, initialWords, initialTitle, initialRoom }: { userId: string } & ImportDefaults) {
  const { styles: appearance } = useWordImportStyles();
  const { styles, theme, text } = appearance;
  const router = useRouter();
  const { t, language: interfaceLanguage } = useTranslation('wordImport');
  const { ocrDraftId, auto, roomId = initialRoom, memoryFolderId } = useLocalSearchParams<{ auto?: string; ocrDraftId?: string; roomId?: string; memoryFolderId?: string }>();
  useRefreshCourseCredits();
  const client = useQueryClient();
  const { touchAsync, saveError: roomSaveError } = useLearningActivity();
  const [step, setStep] = useState<'input' | 'edit' | 'saved'>('input');
  // Android hardware keyboards can float a toolbar over the footer without resizing the window.
  const { top } = useSafeAreaInsets();
  const footer = useRef<View>(null);
  const [overlap, setOverlap] = useState(0);
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', ({ endCoordinates }) => {
      footer.current?.measureInWindow((_x, y, _width, height) => {
        // Window coordinates exclude the status bar, keyboard coordinates use the screen.
        const covered = top + y + height - endCoordinates.screenY;
        setOverlap(covered > 0 ? covered + appSpacing.sm : 0);
      });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setOverlap(0));
    return () => { show.remove(); hide.remove(); };
  }, [top]);
  const [editingWord, setEditingWord] = useState<number | null>(null);
  const [coverOpen, setCoverOpen] = useState(false);
  const [coverImagePath, setCoverImagePath] = useState<string>();
  const [uploadingCover, setUploadingCover] = useState(false);
  const [title, setTitle] = useState(initialTitle ?? '');
  const autoTitle = useRef('');
  const [language, setLanguage] = useState('en');
  const [source, setSource] = useState(initialWords ?? '');
  const parsed = useMemo(() => parseMemoWordImport(source), [source]);
  const sourceRef = useRef(source);
  sourceRef.current = source;
  const [entries, setEntries] = useState<(ReturnType<typeof parseMemoWordImport>[number] & { id: number; imagePath?: string })[]>([]);
  const [picking, setPicking] = useState(false);
  const [fileError, setFileError] = useState('');
  const [inputError, setInputError] = useState('');
  const [fromPredefinedLesson, setFromPredefinedLesson] = useState(false);
  const [appliedGeneration, setAppliedGeneration] = useState('');
  const [autoRequested, setAutomatic] = useState(auto !== '0');
  const connected = useOnline();
  const credits = useAiCredits();
  const aiLocked = credits.data?.courseAiLocked === true;
  const automatic = connected && autoRequested && !aiLocked;
  const cost = credits.data?.courseWordCost ?? credits.data?.textCost;
  const zh = interfaceLanguage === 'zh';
  const estimatedCost = (cost ?? 0) * parsed.filter(item => !item.meaning?.trim()).length;
  const [prepareRequested, setPrepareRequested] = useState(false);
  const savingRef = useRef(false);
  useEffect(() => {
    const draft = consumeOcrDraft(ocrDraftId);
    if (!draft || (!draft.items.length && !draft.wordEntries?.length)) return;
    const previous = sourceRef.current;
    const combined = draft.wordEntries
      ? [previous.trimEnd(), serializeMemoWordEntries(draft.wordEntries)].filter(Boolean).join('\n')
      : appendScannedWords(previous, draft.items);
    setSource(combined);
    setTitle(current => current || draft.title || parseMemoWordImport(combined).slice(0, 3).map(entry => entry.text).join(' · ').slice(0, 120));
    if (draft.languageCode && languages.some(item => item.code === draft.languageCode)) setLanguage(draft.languageCode);
    if (draft.source === 'predefined-lesson') setFromPredefinedLesson(true);
    setInputError('');
    const scanned = parseMemoWordImport(combined);
    if (scanned.length > 0 && scanned.length <= 50) {
      setEntries(scanned.map((entry, id) => ({ ...entry, id })));
      if (auto === '0') setAutomatic(false);
      setPrepareRequested(auto !== '0' && draft.source !== 'predefined-lesson');
      setStep('edit');
    } else setStep('input');
  }, [ocrDraftId, auto, interfaceLanguage]);
  const { limits } = useFeatureLimits();
  const groupCount = Math.ceil(entries.length / miniLessonSize);
  const locked = groupCount > 1 && limits.multiLessonLocked;
  const valid = !locked && Boolean(title.trim()) && isValidEducationStudyList(entries.map(({ text, meaning }) => ({ text: text.trim(), meaning: meaning?.trim() || null })));
  const aiInput = useMemo<EducationCourseAiInput | null>(() => valid ? ({ wordPracticeOnly: true, title: title.trim(), languageCode: language,
    meaningLanguageCode: interfaceLanguage === 'zh' ? 'zh-Hans' : 'en', difficulty: 'basic', contentType: 'LanguageItem',
    units: Array.from({ length: groupCount }, (_, index) => ({ id: `unit-${index + 1}`, title: interfaceLanguage === 'zh' ? `第 ${index + 1} 课` : `Lesson ${index + 1}`,
      entries: entries.slice(index * miniLessonSize, (index + 1) * miniLessonSize).map(entry => ({ id: `word-${entry.id}`, text: entry.text.trim(), meaning: entry.meaning?.trim() || null })) })) }) : null,
  [valid, title, language, interfaceLanguage, groupCount, entries]);
  const needsClues = entries.some(entry => !entry.meaning?.trim());
  const acceptedCost = useRef<number | undefined>(undefined);
  const ai = useWordListGeneration(userId, step === 'edit' && needsClues && automatic ? aiInput : null);
  useEffect(() => {
    if (!prepareRequested || step !== 'edit' || !ai.recoveryReady) return;
    if (!valid || !needsClues || !automatic) { setPrepareRequested(false); return; }
    if (ai.recovery && !ai.result && !ai.working) { ai.defer(); return; }
    const decision = scannedListPreparationDecision({ requested: prepareRequested, editing: step === 'edit', valid: !!aiInput && needsClues,
      recoveryReady: ai.recoveryReady, hasRecovery: !!ai.recovery, recoveryError: ai.recoveryError, hasResult: !!ai.result,
      estimatePending: ai.estimate.isLoading || ai.estimate.isFetching, estimate: ai.estimate.data });
    if (decision === 'wait') return;
    setPrepareRequested(false);
    if (decision === 'start') {
      if (acceptedCost.current !== undefined && (ai.estimate.data?.maxCredits ?? 0) > acceptedCost.current) {
        void credits.refetch();
        return;
      }
      void ai.begin().catch(() => undefined);
    }
  }, [prepareRequested, step, ai, aiInput, needsClues, automatic, valid, credits]);
  const freePreview = automatic && !!credits.data && estimatedCost > credits.data.available;
  const quote = ai.estimate.data;
  const shortage = quote ? Math.max(0, quote.maxCredits - quote.availableCredits) : 0;
  const generatedPayload = wordListGenerationPayload(ai.result, title, language, entries);

  const preparingCourse = prepareRequested && valid && needsClues && automatic;
  useEffect(() => {
    const generated = ai.result;
    if (!generated?.value.output || generated.value.generationId === appliedGeneration) return;
    const suggestions = new Map(generated.value.output.suggestions.filter(item => item.meaning && !isRepeatedCourseMeaning(
      generated.input.units.flatMap(unit => unit.entries).find(entry => entry.id === item.entryId)?.text ?? '', item.meaning)).map(item => [item.entryId, item.meaning]));
    setTitle(generated.input.title); setLanguage(generated.input.languageCode);
    setEntries(generated.input.units.flatMap(unit => unit.entries.map(entry => ({ id: Number(entry.id.slice(5)), text: entry.text, meaning: entry.meaning || suggestions.get(entry.id) || null }))));
    void client.invalidateQueries({ queryKey: ['ai-credits', userId] });
    setAppliedGeneration(generated.value.generationId); setStep('edit');
  }, [ai.result, appliedGeneration, client, userId]);
  const save = useMutation({
    mutationFn: ({ input }: { input: StudyCourseDraftInput; roomId: string | null }) => createStudyCourseDraft(input),
    retry: false,
    onSuccess: async (saved, { roomId }) => {
      void client.invalidateQueries({ queryKey: personalStudyKeys.list(userId) });
      try { await touchAsync({ source: 'personal', courseId: saved.courseId, ...(roomId ? { roomId } : {}) }); } catch { /* The list is saved; report local room-selection failure below. */ }
      if (ai.result) await ai.clear().catch(() => undefined);
      setStep('saved');
    },
    onSettled: () => { savingRef.current = false; },
  });

  const saveList = () => {
    if (uploadingCover || savingRef.current || save.isPending || ai.working || !valid || !aiInput) return;
    savingRef.current = true;
    const generatedFields = generatedPayload
      ? { ...generatedPayload, units: generatedPayload.units.map((unit, index) => ({ ...unit, continueUnit: index > 0 })) }
      : { ensureWordPractice: true, units: aiInput.units.map(({ title }, index) => ({
          title, continueUnit: index > 0,
          entries: entries.slice(index * miniLessonSize, (index + 1) * miniLessonSize)
            .map(({ text, meaning, imagePath }) => ({ text: text.trim(), meaning: meaning?.trim() || null, imagePath })),
        })) };
    save.mutate({ roomId: roomId ?? null, input: {
      title: title.trim(), coverImagePath, languageCode: language, memoryFolderId: memoryFolderId || undefined, memoryContentType: 'LanguageItem', startLearning: true,
      ...generatedFields,
    } });
  };

  const pick = async () => {
    if (picking) return;
    setPicking(true);
    setFileError('');
    try {
      const result = await getDocumentAsync({
        // Android's Downloads provider can report CSV as text/comma-separated-values.
        type: ['text/plain', 'text/csv', 'text/comma-separated-values', 'application/csv', 'application/vnd.ms-excel'],
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!/\.(csv|txt)$/iu.test(asset.name)) { setFileError(t('chooseCsvTxt')); return; }
      const file = Platform.OS === 'web' ? asset.file : new File(asset.uri);
      if (!file || file.size > maxImportBytes) { setFileError(t('fileTooLarge')); return; }
      const text = await file.text();
      setTitle(asset.name.replace(/\.[^.]+$/u, '').slice(0, 120));
      setSource(text);
      const parsed = parseMemoWordImport(text);
      if (parsed.length && parsed.length <= 50 && isValidEducationStudyList(parsed)) {
        if (ai.result) ai.defer();
        setEntries(parsed.map((entry, id) => ({ ...entry, id })));
        setPrepareRequested(automatic);
        setStep('edit');
      } else setStep('input');
    } catch {
      setFileError(t('fileReadError'));
    } finally {
      setPicking(false);
    }
  };
  const back = () => {
    if (preparingCourse || uploadingCover || save.isPending || ai.working) return;
    if (coverOpen) { setCoverOpen(false); return; }
    if (step === 'edit') {
      setSource(entries.map(entry => entry.meaning || /[,"\n]/u.test(entry.text) ? serializeMemoWordEntries([entry]) : entry.text).join('\n'));
      setStep('input');
    }
    else if (router.canGoBack()) router.back();
    else router.replace('/education/word-lists');
  };
  const editing = step === 'edit';
  usePreventRemove(Platform.OS !== 'web' && (save.isPending || ai.working || editing), back);
  const headings = { input: t('titleMethod'), edit: t('titleEdit'), saved: t('titleSaved') };
  const eyebrow = { input: t('eyebrowMethod'), edit: t('eyebrowMethod'), saved: t('eyebrowSaved') };

  const resumeDraft = ai.recovery && !ai.result && !ai.working && !preparingCourse && ((step === 'input' && !source) || ai.requestError) ? <View>
      <MemoMenuRow icon={Pencil} title={zh ? '继续编辑未保存的 AI 词表' : 'Resume unsaved AI word list'}
        subtitle={ai.recovery.input.title} tone={theme.mintTint} onPress={() => { void ai.recover().catch(() => undefined); }} />
      {ai.requestError && step === 'input' && !source ? <MemoButton secondary
        label={zh ? '暂时无法获取 AI 结果，使用原词表' : 'AI result unavailable · Use original words'}
        onPress={() => {
          const input = ai.recovery?.input;
          if (!input) return;
          setTitle(input.title);
          setLanguage(input.languageCode);
          setSource(serializeMemoWordEntries(input.units.flatMap(unit => unit.entries.map(entry =>
            ({ text: entry.text, meaning: entry.meaning ?? null })))));
          setAutomatic(false);
          ai.defer();
        }} /> : ai.requestError ? <MemoStatus message={zh ? '暂时无法获取 AI 结果，可继续手动制作。' : 'AI result unavailable. Continue manually.'} /> : null}
    </View> : null;

  return <MemoPage title={headings[step]} eyebrow={step === 'edit' ? entries.length === 1 ? t('eyebrowOne') : t('eyebrowOrganize', {
    words: entries.length, lessons: groupCount, lessonLabel: t(groupCount === 1 ? 'singularLesson' : 'pluralLessons'),
  }) : eyebrow[step]} onBack={back}
    footer={step !== 'saved' && <View ref={footer} collapsable={false} style={{ paddingBottom: overlap }}>
      {step === 'input' ? (
      <MemoButton label={freePreview ? (zh ? '免费预览，不使用 AI' : 'Preview free without AI') : t('previewWords')} disabled={!source.trim() || picking || ai.working} onPress={() => {
        Keyboard.dismiss();
        if (parsed.length > 50) { setInputError(t('importLimit')); return; }
        setInputError('');
        if (!title.trim() || title === autoTitle.current) {
          autoTitle.current = parsed.slice(0, 3).map(item => item.text).filter(Boolean).join(' · ').slice(0, 120);
          setTitle(autoTitle.current);
        }
        acceptedCost.current = estimatedCost;
        if (freePreview) setAutomatic(false);
        setEditingWord(null);
        setEntries(parsed.map((entry, id) => ({ ...entry, id, imagePath: entries.find(old => old.text === entry.text)?.imagePath })));
        if (ai.result && (parsed.length !== entries.length || language !== ai.result.input.languageCode || parsed.some((entry, index) => entry.text !== entries[index]?.text || entry.meaning !== entries[index]?.meaning))) {
          ai.defer();
          setPrepareRequested(automatic);
        } else setPrepareRequested(!freePreview && automatic && !ai.result);
        setStep('edit');
      }} />
    ) : <MemoButton label={!connected ? (zh ? '联网后创建课程' : 'Connect to create course') : save.isPending ? t('saving') : t('createCourse')}
        disabled={!connected || uploadingCover || !valid || save.isPending || ai.working || preparingCourse} onPress={saveList} />}
    </View>}>
    {ai.recoveryError ? <MemoStatus message={interfaceLanguage === 'zh' ? '无法读取上次的 AI 整理记录，请检查设备存储后重新打开。' : 'Could not read your previous AI request. Check device storage and reopen.'} /> : null}
    {step === 'input' ? <>
      <View style={styles.group}>
        <CourseLanguagePicker language={language} onChange={setLanguage} />
        <Field label={zh ? '输入或粘贴 · 每行一个词' : 'Type or paste one word per line'} value={source} onChange={setSource} multiline />
      </View>
      <View style={styles.summary}>
        <Pressable accessibilityRole="button" style={[styles.method, { backgroundColor: theme.sunTint }]} onPress={() => router.push({ pathname: '/scan-memory', params: { destination: 'word-list', courseLanguage: language, auto: automatic ? '1' : '0', ...(roomId ? { roomId } : {}), ...(memoryFolderId ? { memoryFolderId } : {}) } })}>
          <Camera size={appIconSizes.xlarge} color={theme.violetDeep} /><Text style={[text.label, { flexShrink: 1 }]}>{t('scanPhoto')}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={picking} style={[styles.method, { backgroundColor: theme.skyTint }]} onPress={() => void pick()}>
          <FileUp size={appIconSizes.xlarge} color={theme.violetDeep} /><Text style={[text.label, { flexShrink: 1 }]}>{picking ? t('choosingFile') : t('uploadFile')}</Text>
        </Pressable>
      </View>
      {!roomId && !memoryFolderId ? <MemoMenuRow icon={BookOpen}
        title={zh ? '手动划分单元和课节' : 'Organize into lessons'}
        subtitle={parsed.length ? (zh ? '把上面的词带入第一课' : 'Use these words in lesson one') : undefined}
        disabled={picking || ai.working} onPress={() => {
          Keyboard.dismiss();
          if (parsed.length > 50) { setInputError(t('importLimit')); return; }
          const id = saveOcrDraft([], { title, languageCode: language, wordEntries: parsed, automatic });
          router.push({ pathname: '/education/create-course', params: { ocrDraftId: id } });
        }} /> : null}
      {fileError ? <MemoStatus message={fileError} /> : null}
      {fromPredefinedLesson ? <MemoStatus message={interfaceLanguage === 'zh' ? '词条及其另一语言的对应内容已带入；你可以在保存前编辑。原课程的记忆联想不会作为词义导入。' : 'Items and their other-language equivalents are included and can be edited before saving. Original memory associations are not imported as meanings.'} /> : null}
      <View style={styles.heading}>
        <View style={styles.entry}><Text style={text.label}>{zh ? 'AI 自动补词义' : 'Add meanings with AI'}</Text>
          <Text style={text.caption}>{aiLocked
            ? (zh ? '需要高级会员，仍可手动填写词义' : 'Premium only · You can still enter meanings')
            : cost === undefined ? (zh ? '课程内容将发送给 AI，可能消耗积分' : 'Sends course content to AI. May use credits.')
            : zh ? `词表将发送给 AI · 每个生成的词义 ${cost} 积分`
            : `Sends words to AI · ${cost} credit${cost === 1 ? '' : 's'} per meaning`}</Text></View>
        <Switch disabled={aiLocked || !connected} value={automatic} onValueChange={setAutomatic} accessibilityLabel={zh ? 'AI 自动补词义' : 'Add meanings with AI'} trackColor={{ true: theme.violetDeep, false: theme.line }} />
      </View>
      {aiLocked ? <Pressable accessibilityRole="link" onPress={() => router.push('/premium')}>
        <Text style={text.label}>{zh ? '了解 Premium' : 'Explore Premium'} ›</Text>
      </Pressable> : automatic && credits.data && estimatedCost > credits.data.available ?
        <CourseCreditOptions missing={estimatedCost - credits.data.available} zh={zh} inlineFree={false} free={() => setAutomatic(false)} />
      : automatic && credits.data && estimatedCost > 0 ? <Pressable accessibilityRole="link" onPress={() => router.push('/ai-credits')}>
        <Text style={text.label}>{zh ? `预计最多 ${estimatedCost} 积分 · 可用 ${credits.data.available}` :
          `Up to ${estimatedCost} credits · ${credits.data.available} available`} ›</Text>
      </Pressable> : null}
      {inputError ? <MemoStatus message={inputError} /> : null}
      {resumeDraft}

    </> : null}
    {step === 'edit' ? <>
      {resumeDraft}
      {preparingCourse ? <MemoStatus loading message={interfaceLanguage === 'zh' ? '正在检查 AI 整理和积分…' : 'Checking AI preparation and credits…'} /> : null}
      {ai.working ? <MemoStatus loading message={ai.estimate.data ? (interfaceLanguage === 'zh' ? `AI 正在整理，最多使用 ${ai.estimate.data.maxCredits} 积分。` : `Preparing with AI, up to ${ai.estimate.data.maxCredits} credits.`) : (interfaceLanguage === 'zh' ? '正在恢复 AI 整理…' : 'Resuming AI preparation…')} /> : null}
      <View style={styles.group} pointerEvents={preparingCourse || ai.working || save.isPending ? 'none' : 'auto'}>
        <View style={styles.heading}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('changeCover')} disabled={uploadingCover} onPress={() => setCoverOpen(open => !open)}>
            <CourseCover title={title} path={coverImagePath} size={70} />
            <View style={styles.editBadge}><Pencil size={appIconSizes.smallPlus} color={theme.violetDeep} /></View>
          </Pressable>
          <View style={styles.entry}>
            <Text style={text.caption}>{t('listTitle')}</Text>
            <Input accessibilityLabel={t('listTitle')} multiline submitBehavior="blurAndSubmit" value={title} onChangeText={value => { autoTitle.current = ''; setTitle(value); }} maxLength={120} style={[appTextStyles.figmaLabel, { color: theme.ink, minHeight: 44, maxHeight: 112, paddingVertical: appSpacing.xs }]} />
          </View>
        </View>
      </View>
      {coverOpen ? <CourseCoverPicker hideHeading title={title} value={coverImagePath} onChange={setCoverImagePath}
        onBusy={setUploadingCover} disabled={save.isPending} /> : null}
      {(aiInput || ai.result) && !ai.working && !preparingCourse ? <View style={[styles.heading, { flexWrap: 'wrap' }]}>
        {aiInput ? <DraftSkills groups={aiInput.units.map(unit => unit.entries.map(item => ({ ...item, imagePath: entries.find(entry => item.id === 'word-' + entry.id)?.imagePath })))} language={language} /> : null}
        {ai.result?.value.charged ? <Text style={text.caption}>{zh ? `AI 整理 · ${ai.result.value.charged} 积分` : `AI preparation · ${ai.result.value.charged} credits`}
          {needsClues ? (zh ? ' · 部分词义待补充' : ' · Some meanings missing') : ''}</Text> : null}
      </View> : null}
      {automatic && needsClues && !ai.result && shortage > 0 && !ai.working && !preparingCourse ?
        <CourseCreditOptions missing={shortage} zh={zh} inlineFree={false} free={() => setAutomatic(false)} /> : null}
      {ai.result && !ai.result.value.charged && needsClues && automatic && !ai.working ?
        <MemoStatus message={zh ? 'AI 暂未补全词义，未扣积分。可免费创建。' : 'AI returned no meanings. No credits used. You can still create for free.'}
          retry={() => { acceptedCost.current = estimatedCost; ai.defer(); setPrepareRequested(true); }} /> : null}
      {shortage === 0 && needsClues && !preparingCourse && !ai.working && automatic && !ai.result && !ai.recovery && valid && !ai.estimate.isFetching ?
        <MemoStatus message={quote?.available && acceptedCost.current !== undefined && quote.maxCredits > acceptedCost.current
            ? (zh ? `价格已更新，重试最多使用 ${quote.maxCredits} 积分。` : `Price changed. Retry for up to ${quote.maxCredits} credits.`)
            : (zh ? '词义未补全，可手动填写或直接创建。' : 'Some meanings are missing. Edit them or create now.')}
          retry={ai.estimate.data?.available && ai.estimate.data.maxCredits <= ai.estimate.data.availableCredits ? () => void ai.begin().catch(() => undefined) : ai.estimate.isError ? () => void ai.estimate.refetch() : undefined} /> : null}
      {locked ? <><MemoStatus message={interfaceLanguage === 'zh' ? '多课节课程需要高级会员。单节最多 ' + miniLessonSize + ' 个词。' : 'Multiple lessons require Premium. Keep up to ' + miniLessonSize + ' words for one lesson.'} />
        <MemoButton secondary label={zh ? '查看会员权益' : 'Explore Premium'} onPress={() => router.push('/premium')} /></>
        : !valid ? <MemoStatus message={t('validation')} /> : null}

      {save.isError ? <MemoStatus message={educationDraftSaveError(save.error, interfaceLanguage === 'zh')} /> : null}
      {entries.map((entry, index) => <View key={entry.id} pointerEvents={preparingCourse || ai.working || save.isPending ? 'none' : 'auto'} style={styles.word}>
        <View style={styles.heading}>
          <Pressable accessibilityRole="button" accessibilityLabel={zh ? '编辑词图' : 'Edit word picture'} disabled={uploadingCover}
            onPress={() => setEditingWord(current => current === entry.id ? null : entry.id)} style={styles.picture}>
          {entry.imagePath ? <CourseCover title={entry.text} path={entry.imagePath} size={52} /> :
            vocabularyArtwork(entry.text, language) ? <MemoVocabularyArt word={entry.text} language={language} size={46} /> : <Camera color={theme.violetDeep} size={appIconSizes.display} />}
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: editingWord === entry.id }}
            disabled={uploadingCover} style={styles.entry} onPress={() => setEditingWord(current => current === entry.id ? null : entry.id)}>
            <Text style={text.label}>{entry.text || t('word')}</Text>
            <Text style={text.caption}>{entry.meaning || t('addMeaning')}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={t('removeWord', { number: index + 1 })} onPress={() => setEntries((list) => list.filter((row) => row.id !== entry.id))} disabled={uploadingCover} style={styles.remove}><X color={theme.ink} size={appIconSizes.large} /></Pressable>
        </View>
        {editingWord === entry.id ? <>
        <Field label={t('word')} value={entry.text} onChange={(text) => setEntries((list) => list.map((row) => row.id === entry.id ? { ...row, text } : row))} />
        <Field label={t('meaning')} value={entry.meaning ?? ''} onChange={(meaning) => setEntries((list) => list.map((row) => row.id === entry.id ? { ...row, meaning } : row))} />
        <CourseCoverPicker hideHeading wordImage title={entry.text} value={entry.imagePath} onBusy={setUploadingCover}
          onChange={imagePath => setEntries(list => list.map(row => row.id === entry.id ? { ...row, imagePath } : row))} />
        </> : null}
        {ai.result?.value.output?.suggestions.some(item => item.entryId === `word-${entry.id}` && item.needsReview && item.meaning === entry.meaning) ?
          <Text style={text.caption}>{zh ? '请核对释义' : 'Check this meaning'}</Text> : null}
      </View>)}
    </> : null}
    {step === 'saved' && save.data ? <>
      <View style={styles.mascot}>
        <CourseCover title={title} path={coverImagePath} size={125} />
        <View style={styles.check}><Check color={theme.violetDeep} size={appIconSizes.display} /></View>
      </View>
      <Text style={[text.heading, styles.center]}>{title.trim()}</Text>
      {roomSaveError ? <MemoStatus message={interfaceLanguage === 'zh' ? '词表已保存，但无法在此设备记住房间选择。学习时请检查并重新选择房间。' : 'Your word list is saved, but this device could not remember your room choice. Check and choose a room again while learning.'} /> : null}
      <View style={styles.summary}>
        <MemoStat value={save.data.studyItemCount} label={t(save.data.studyItemCount === 1 ? 'summaryWord' : 'summaryWords')} />
        <MemoStat value={groupCount} label={t(groupCount === 1 ? 'summaryLesson' : 'summaryLessons')} tone={theme.sunTint} />
      </View>
      <MemoButton label={t('startLearning')} onPress={() => {
        router.replace({ pathname: '/education/my-courses/[courseId]', params: { courseId: save.data.courseId, start: '1', ...(roomId ? { roomId } : {}) } });
      }} />
      <MemoButton secondary label={t('viewWordLists')} onPress={() => router.dismissTo('/education/word-lists')} />
    </> : null}
  </MemoPage>;
}

function Field({ label, value, onChange, multiline, maxLength = 500 }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; maxLength?: number }) {
  const { styles: appearance } = useWordImportStyles();
  const { styles, text } = appearance;
  return <View style={styles.field}><Text style={text.label}>{label}</Text><Input accessibilityLabel={label} value={value} onChangeText={onChange} multiline={multiline} placeholder={multiline ? 'banana\nfox\nrocket' : undefined} maxLength={multiline ? maxImportBytes : maxLength} style={[styles.input, multiline && styles.multiline]} /></View>;
}

const useWordImportStyles = createThemedStyles((theme) => ({
  theme,
  text: {
    body: [{ ...appTextStyles.figmaBody, color: theme.inkSoft }],
    label: [{ ...appTextStyles.figmaLabel, color: theme.ink }],
    caption: [{ ...appTextStyles.figmaCaption, color: theme.inkSoft }],
    heading: [{ ...appTextStyles.figmaHeading, color: theme.ink }],
  },
  styles: StyleSheet.create({
    field: { gap: appSpacing.xs },
    input: { minHeight: 46, borderRadius: appRadii.r13, padding: appSpacing.compact, backgroundColor: theme.paper, borderColor: theme.line, borderWidth: 1, color: theme.ink },
    multiline: { minHeight: 118, textAlignVertical: 'top' },
    method: { flex: 1, minHeight: 50, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', padding: appSpacing.md, gap: appSpacing.sm, borderRadius: appRadii.button },
    picture: { width: 54, height: 54, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.mintTint, borderRadius: appRadii.largeControl },
    editBadge: { position: 'absolute', right: 0, bottom: 0, backgroundColor: theme.mintTint, borderRadius: appRadii.control, padding: appSpacing.fine },
    word: { padding: appSpacing.md, backgroundColor: theme.paper, borderWidth: 1, borderColor: theme.line, borderRadius: appRadii.button, gap: appSpacing.tight },
    group: { padding: appSpacing.lgTight, backgroundColor: theme.paper, borderRadius: appRadii.button, gap: appSpacing.smTight, borderWidth: 1, borderColor: theme.line },
    mascot: { alignItems: 'center', minHeight: 145 },
    check: { position: 'absolute', bottom: 4, alignSelf: 'center', marginLeft: 106, borderRadius: appRadii.r19, padding: appSpacing.smTight, backgroundColor: theme.mintTint },
    center: { textAlign: 'center' },
    summary: { gap: appSpacing.sm, flexDirection: 'row' },
    entry: { flex: 1, gap: appSpacing.xs, minHeight: 44, justifyContent: 'center' },
    heading: { gap: appSpacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    remove: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  }),
}));
