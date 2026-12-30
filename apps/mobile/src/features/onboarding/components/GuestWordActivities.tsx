import { useWordPictures } from '@/features/education/components/WordPicture';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import { spokenPrompt, promptLocale, speakingExample } from '../utils/spokenWord';
import { AnswerChoice } from './AnswerChoice';
import { dropTile, type TileRect, clearSlot, placeTile, shuffledChoices, spellingRetrySlots } from '../utils/wordGameBoard';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoWordAnswerInput } from '@/components/ui/MemoWordAnswerInput';
import { MemoButton } from '@/components/ui/MemoPage';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Momo } from '@/components/ui/Momo';
import { LearningReadAloud } from '@/features/education/components/LearningReadAloud';
import { vocabularyArtwork } from '@/features/education/components/MemoVocabularyArt';
import { useLearningVoice } from '@/features/education/hooks/useLearningVoice';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { ArrowLeft, Volume2 } from '@/core/icons/lucide';
import { AppButton } from '@/components/ui/AppButton';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import type { Activity, Word } from '../types/guestStarter.types';
import { guestActivityOptions } from '../utils/guestStarter';
import type { AppTextInputRef } from '@/components/ui/AppTextInput';
import { normalizeWrittenWord, writingClue } from '../utils/writtenWord';
import { shuffleLetterTiles } from '../utils/shuffleLetterTiles';
import { GuestWordArt } from './GuestStarterArt';
import { GuestActivityHeading, GuestAnswerFeedback, GuestStarterFrame } from './GuestStarterFrame';
import { GuestSpeakingPractice } from './GuestSpeakingPractice';
import { guestStarterWordImages } from '../assets/starterImages';

type ActivityProps = {
  word: Word;
  language: string;
  trial?: boolean;
  index: number;
  total: number;
  onBack: () => void;
  onNext: () => void;
};

export function StarterPracticeGame({ trial, words, activities, language, step, onBack, onNext, finishLabel, checkAnswer, canCheckAnswer, onProgress, onSkipWriting, onContentChanged, onDiscardPending, onRestart }: {
  trial?: boolean; words: Word[]; activities: Activity[]; language: string; step: number;
  onBack: () => void; onNext: () => void; finishLabel: string;
  checkAnswer?: (step: number, response: string) => Promise<boolean>;
  canCheckAnswer?: (step: number) => boolean;
  onRestart?: () => void;
  onProgress?: () => void;
  onSkipWriting?: () => void;
  onContentChanged?: () => void;
  onDiscardPending?: () => Promise<void>;
}) {
  const activity = activities[step];
  const { t } = useTranslation('onboarding');
  const word = words.find(item => item.id === activity.wordId)!;
  return <GuestWordGame trial={trial} key={step} activity={activity} word={word} words={words} language={promptLocale(word.name, word.languageCode ?? language)} index={step} total={activities.length}
    nextLabel={step === activities.length - 1 ? finishLabel : activity.kind === 'listen' && activities[step + 1]?.kind === 'speak'
      ? t('guestSpeakingGame') : t('guestNext')} onBack={onBack} onNext={onNext}
    onProgress={onProgress} onRestart={onRestart} onSkipWriting={onSkipWriting} onContentChanged={onContentChanged} onDiscardPending={onDiscardPending} checkAnswer={checkAnswer && (canCheckAnswer ? canCheckAnswer(step) : activity.kind === 'spell' || activity.kind === 'meaning')
      ? response => checkAnswer(step, response) : undefined} />;
}

export function GuestDiscovery({ word, language, index, total, onBack, onNext }: ActivityProps) {
  const { styles } = useStyles();
  const { t } = useTranslation('onboarding');
  return <GuestStarterFrame trialStage={0} onBack={onBack} progress={(index + 1) / total} stepLabel={`${index + 1}/${total}`}
    footer={<View style={styles.actions}>
      {index > 0 ? <AppButton variant="secondary" accessibilityLabel={t('guestPreviousWord')} icon={ArrowLeft} onPress={onBack} /> : null}
      <View style={styles.grow}><MemoButton label={index === total - 1 ? t('guestStartGame') : t('guestNextWord')} onPress={onNext} /></View>
    </View>}>
    <Text style={styles.kicker}>{t('guestDiscoverWord')}</Text>
    <View style={styles.card}>
      <View style={styles.art}>
        <View pointerEvents="none" style={styles.orbit} />
        <View pointerEvents="none" style={[styles.orbit, styles.innerOrbit]} />
        <GuestWordArt key={word.id} word={word} language={language} size={220} showFallback={false} />
      </View>
      <View style={styles.word}>
        <View style={styles.grow}>
          <Text accessibilityRole="header" style={styles.title}>{word.name}</Text>
          <Text style={styles.body}>{word.meaning}</Text>
        </View>
        <LearningReadAloud key={word.id} text={spokenPrompt(word.name, language)} language={language} autoPlay requiredPrompt memo />
      </View>
    </View>
    <Text style={styles.exploreHint}>
      {t('guestExploreWords')}
    </Text>
  </GuestStarterFrame>;
}

function ListenOrb({ word, language, autoPlay }: { autoPlay: boolean; word: Word; language: string }) {
  const { theme, styles } = useStyles();
  const { t } = useTranslation('onboarding');
  const { state, playing: active, play } = useLearningVoice(spokenPrompt(word.name, language), language, autoPlay, true);
  return <View style={styles.orbGroup}>
    <Pressable accessibilityRole="button" accessibilityLabel={t('guestPlayWord')} accessibilityState={{ busy: state === 'loading' }} onPress={play} style={[styles.orb, active && { backgroundColor: theme.sunTint }]}>
      {[12, 24, 36, 18].map(height => <View key={height} style={[styles.wave, { height, opacity: active ? 1 : 0.4 }]} />)}
      <Momo size={88} />
      {[18, 36, 24, 12].map(height => <View key={height} style={[styles.wave, { height, opacity: active ? 1 : 0.4 }]} />)}
      <View style={styles.volume}><Volume2 size={23} color={theme.onAccent} /></View>
    </Pressable>
    {state === 'error' ? <Text accessibilityRole="alert" style={styles.body}>{t('guestAudioUnavailable')}</Text> : null}
  </View>;
}

export function GuestWordGame({ trial, activity, words, word, language, onBack, onNext, index, total, nextLabel, checkAnswer, onProgress, onSkipWriting, onContentChanged, onDiscardPending, onRestart }: ActivityProps & {
  activity: Activity;
  words: Word[];
  nextLabel: string;
  checkAnswer?: (response: string) => Promise<boolean>;
  onRestart?: () => void;
  onProgress?: () => void;
  onSkipWriting?: () => void;
  onContentChanged?: () => void;
  onDiscardPending?: () => Promise<void>;
}) {
  const { styles } = useStyles();
  const { t, language: interfaceLanguage } = useTranslation('onboarding');
  const [listening, setListening] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const onListening = useCallback((value: boolean) => {
    setListening(value);
    if (value) setHasRecorded(true);
  }, []);
  const [missedSpeech, setMissedSpeech] = useState(false);
  const [heard, setHeard] = useState('');
  const [selected, setSelected] = useState<string>();
  const [retries, setRetries] = useState(0);
  const [feedback, setFeedback] = useState<boolean>();
  // Keep grading indices flat while wrapping the answer by authored words.
  const parts = word.name.trim().split(/\s+/u);
  const groups = parts.length > 1 && parts.join('').length === (activity.letters?.length ?? 0)
    ? parts : [word.name];
  const groupOrigins = useRef<TileRect[]>([]);
  const boxes = useRef<TileRect[]>([]);
  const bank = useRef({ x: 0, y: 0 });
  const slots = useRef({ x: 0, y: 0 });
  const [built, setBuilt] = useState(() => (activity.letters ?? []).map(() => -1));
  const [shuffledLetters] = useState(() => shuffleLetterTiles(activity.letters ?? [], word.name));
  const [typed, setTyped] = useState('');
  const writingInput = useRef<AppTextInputRef>(null);
  useEffect(() => { if (retries) writingInput.current?.focus(); }, [retries]);
  const [checking, setChecking] = useState(false);
  const [failedResponse, setFailedResponse] = useState<string | null>(null);
  const [answerRejected, setAnswerRejected] = useState(false);
  const [contentChanged, setContentChanged] = useState(false);
  const [pendingUnreadable, setPendingUnreadable] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const [discardError, setDiscardError] = useState(false);
  const hasInput = !!typed || built.some(tile => tile >= 0) || feedback !== undefined ||
    missedSpeech || failedResponse !== null || checking;
  useEffect(() => {
    if (hasInput) onProgress?.();
  }, [hasInput, onProgress]);
  const checkingRef = useRef(false);
  const { kind } = activity;
  const listen = kind === 'listen';
  const speak = kind === 'speak';
  const promptWord = spokenPrompt(word.name, language);
  const example = speak && missedSpeech ? speakingExample(promptWord, language) : undefined;
  const canMoveOn = speak && missedSpeech && feedback === undefined;
  const letters = shuffledLetters;
  const spell = kind === 'spell' && letters.length > 0;
  const write = kind === 'write';
  const findPicture = useWordPictures();
  const hasSpellingClue = !!findPicture(word.name, word.id) || (!!word.meaning.trim() && word.meaning.trim() !== word.name.trim())
    || !!vocabularyArtwork(word.id, language) || !!vocabularyArtwork(word.name, language)
    || !!(word.image && (word.image.startsWith('/content/course-cover/') || guestStarterWordImages[word.image]));
  const [choices] = useState(() => shuffledChoices(guestActivityOptions(words, activity)));
  const imageKey = (item: Word) => findPicture(item.name, item.id)?.key ?? item.image;
  const targetImage = kind === 'picture' ? imageKey(word) : undefined;
  const distinct = targetImage ? choices.filter(item => item.id === word.id || imageKey(item) !== targetImage) : choices;
  const options = distinct.length > 1 ? distinct : choices;
  const illustratedOptions = listen && new Set(options.map(imageKey).filter(Boolean)).size === options.map(imageKey).filter(Boolean).length && options.every(option => findPicture(option.name, option.id) !== null && (
    !!findPicture(option.name, option.id) ||
    !!vocabularyArtwork(option.id, option.languageCode ?? language) || !!vocabularyArtwork(option.name, option.languageCode ?? language)
    || !!(option.image && (option.image.startsWith('/content/course-cover/') || guestStarterWordImages[option.image]))));
  const title = listen ? t('guestListenFind') : speak ? t('guestSayWord', { word: promptWord }) : spell ? t('guestBuildWord') : write ? t('guestWriteWord') : kind === 'picture' ? t('guestMatchPicture') : t('guestChooseMeaning');
  const label = listen ? t('guestListen') : speak ? t('guestSpeak') : t('guestWordPlay');
  // Keep Skip away from the previous screen's Next button to prevent double-tap skips.
  const skipLabel = write ? t('guestSkipWriting') : speak ? t('guestSkipSpeaking') : t('guestSkipListening');
  const canSkip = (write || speak || listen) && !canMoveOn && feedback !== true && failedResponse === null;
  const skipAction = canSkip ? (
    <AppButton variant="tertiary" size="compact" label={t('guestSkip')} accessibilityLabel={skipLabel}
      disabled={checking} onPress={() => {
        if (checkingRef.current) return;
        onProgress?.();
        if (write) {
          Keyboard.dismiss();
          onSkipWriting?.();
        }
        onNext();
      }} />
  ) : null;
  const checkWritten = () => {
    if (!typed.trim() || checkingRef.current || feedback !== undefined || failedResponse !== null) return;
    Keyboard.dismiss();
    void submit(typed, normalizeWrittenWord(typed) === normalizeWrittenWord(word.name));
  };
  const submit = async (response: string, localCorrect: boolean) => {
    if (checkingRef.current) return;
    if (!spell && !write) setSelected(response);
    if (!checkAnswer) { setFeedback(localCorrect); return; }
    checkingRef.current = true;
    setChecking(true);
    setFailedResponse(null);
    setAnswerRejected(false);
    setContentChanged(false);
    setPendingUnreadable(false);
    try { setFeedback(await checkAnswer(response)); }
    catch (error) { setFailedResponse(response); setAnswerRejected((error as { code?: string })?.code === 'answer-rejected'); setContentChanged((error as { code?: string })?.code === 'learning-content-changed'); setPendingUnreadable((error as { code?: string })?.code === 'pending-answer-unreadable'); }
    finally { checkingRef.current = false; setChecking(false); }
  };
  const retrySlots = spell && feedback === false ? spellingRetrySlots(built, letters, word.name) : undefined;
  const successTitle = speak ? t('guestClearSpeech') : retries ? t('guestGotItNow') : t(listen ? 'guestGreatEar' : spell || write ? 'guestSpelledIt' : 'guestCorrect');
  const wordPair = [word.name, word.meaning !== word.name && word.meaning].filter(Boolean).join(' · ');
  const clue = write && feedback === false ? writingClue(typed, word.name) : undefined;
  const hint = speak ? t('guestHeardWord', { word: heard })
    : feedback ? wordPair
    : retries > 0 ? t('guestModelAnswer', { word: kind === 'meaning' ? word.meaning : word.name })
    : spell ? t('guestFixTiles') : clue ? (clue.letter
      ? t('guestWritingClue', { letter: clue.letter, position: clue.position })
      : t('guestExtraLetters', { position: clue.position }))
    : listen ? t('guestListenAgain') : kind === 'picture' ? t('guestPictureClue') : t('guestMeaningClue');
  return <GuestStarterFrame trialStage={trial ? 1 : undefined} keyboardAware={write} headerAction={onRestart && failedResponse === null ? <View style={{ flexDirection: 'row', alignItems: 'center' }}>
    <AppButton variant="tertiary" size="compact" label={interfaceLanguage === 'zh' ? '重新开始' : 'Restart'}
      disabled={checking || listening} onPress={onRestart} />
    {skipAction}
  </View> : skipAction} answerResult={feedback} onBack={() => { if (!checkingRef.current) onBack(); }} progress={(index + 1) / total} stepLabel={`${index + 1}/${total}`}
    footer={failedResponse !== null ? <>
      <Text accessibilityRole="alert" style={styles.body}>{pendingUnreadable
        ? interfaceLanguage === 'zh' ? '无法读取此设备保存的待处理答案。你可以保留它，或放弃后继续。' : 'The pending answer on this device cannot be read. You can keep it or discard it to continue.'
        : contentChanged
        ? interfaceLanguage === 'zh' ? '学习内容已更改。请返回词表并重新打开；未确认的答案仍保存在此设备。' : 'The lesson has changed. Return to the word list and reopen it; any unconfirmed answer stays on this device.'
        : answerRejected
        ? interfaceLanguage === 'zh' ? '答案无法提交，请修改后再试。' : 'This answer could not be submitted. Edit it and try again.'
        : interfaceLanguage === 'zh' ? '无法检查答案，请重试。' : 'Could not check your answer. Please try again.'}</Text>
      <MemoButton label={contentChanged || pendingUnreadable ? (interfaceLanguage === 'zh' ? '返回' : 'Back') : answerRejected ? (interfaceLanguage === 'zh' ? '修改答案' : 'Edit answer') : (interfaceLanguage === 'zh' ? '重试' : 'Retry')}
        onPress={() => { if (contentChanged || pendingUnreadable) (onContentChanged ?? onBack)(); else if (answerRejected) { setFailedResponse(null); setAnswerRejected(false); } else void submit(failedResponse, false); }} />
      {(contentChanged || pendingUnreadable) && onDiscardPending ? <>
        <MemoButton secondary label={interfaceLanguage === 'zh' ? '放弃待处理答案' : 'Discard pending answer'} onPress={() => { setDiscardError(false); setDiscardOpen(true); }} />
        {discardError ? <Text accessibilityRole="alert" style={styles.body}>{interfaceLanguage === 'zh' ? '无法移除待处理答案，请重试。' : 'Could not remove the pending answer. Try again.'}</Text> : null}
        <ConfirmModal visible={discardOpen} destructive isLoading={discarding}
          title={interfaceLanguage === 'zh' ? '放弃待处理答案？' : 'Discard pending answer?'}
          description={interfaceLanguage === 'zh' ? '服务器可能已经记录了这次作答。放弃后，这台设备不会再尝试发送它。' : 'The server may already have recorded this answer. This device will stop trying to send it.'}
          confirmText={interfaceLanguage === 'zh' ? '放弃答案' : 'Discard answer'} cancelText={interfaceLanguage === 'zh' ? '保留' : 'Keep'}
          onCancel={() => setDiscardOpen(false)} onConfirm={() => {
            if (discarding) return;
            setDiscarding(true);
            void onDiscardPending().then(() => { setDiscardOpen(false); (onContentChanged ?? onBack)(); })
              .catch(() => { setDiscardOpen(false); setDiscardError(true); }).finally(() => setDiscarding(false));
          }} />
      </> : null}
    </> : feedback !== undefined ? <><GuestAnswerFeedback correct={feedback} title={feedback ? successTitle : t('guestAlmost')} hint={hint} label={feedback ? nextLabel : t('guestTryAgain')} onPress={() => {
      if (feedback) onNext();
      else {
        if (retrySlots) setBuilt(retrySlots);
        if (write) setTyped('');
        setRetries(value => value + 1);
        setSelected(undefined);
        setFeedback(undefined);
      }
    }} /></> : canMoveOn ? <MemoButton label={nextLabel} disabled={listening} onPress={onNext} />
      : spell ? <><MemoButton label={checking ? (interfaceLanguage === 'zh' ? '正在检查…' : 'Checking…') : t('guestCheckWord')} disabled={checking || built.includes(-1)}
      onPress={() => { const answer = built.map(id => letters[id]).join(''); void submit(answer, answer.toLocaleLowerCase() === word.name.replace(/\s/g, '').toLocaleLowerCase()); }} />
      {!checkAnswer && !hasSpellingClue ? <MemoButton secondary label={t('guestSkipSpelling')} onPress={onNext} /> : null}</>
      : null}>
    <GuestActivityHeading label={label} title={title} subtitle={listen ? t('guestTapToHear') : spell ? t('guestTapLetters') : write ? t('guestWriteHint') : speak ? t(example ? 'guestSpeechPhraseHint' : 'guestRepeatAloud') : undefined} />
    {listen ? <ListenOrb autoPlay={feedback === undefined} word={word} language={language} /> : <View style={[styles.gameArt, spell && { minHeight: 0, padding: appSpacing.fine }]}>
      {!write || feedback !== undefined ? <GuestWordArt word={word} language={language} size={spell ? 60 : write ? 84 : 134} showFallback={false} /> : null}
      {speak || kind === 'meaning' ? <Text style={styles.heading}>{word.name}</Text> : null}
      {(spell || write) && word.meaning && !word.meaning.toLocaleLowerCase().includes(word.name.trim().toLocaleLowerCase()) ? <Text style={styles.body}>{word.meaning}</Text> : null}
      {example ? <Text style={styles.body}>{example}</Text> : null}
      {listening ? <View style={styles.listenSpace}><Momo size={48} mood="curious" /></View> : (speak || spell || write) ? <LearningReadAloud text={example ?? promptWord} language={language} requiredPrompt autoPlay={!hasRecorded && feedback === undefined} prominent /> : null}
    </View>}
    {speak && feedback === undefined ? <GuestSpeakingPractice word={promptWord} language={language} onListening={onListening}
      onNoMatch={() => setMissedSpeech(true)}
      onMatch={transcript => { setHeard(transcript); setFeedback(true); }} /> : null}
    {spell ? <GestureHandlerRootView style={{ flexGrow: 0, gap: appSpacing.sm }}>
      <View style={[styles.letters, { columnGap: appSpacing.xxl }]} onLayout={e => { slots.current = e.nativeEvent.layout; }}>{groups.map((part, group) => {
        const start = groups.slice(0, group).join('').length;
        return <View key={group} style={[styles.letters, { maxWidth: '100%' }]}
          onLayout={e => { groupOrigins.current[group] = e.nativeEvent.layout; }}>
          {built.slice(start, groups.length === 1 ? undefined : start + part.length).map((tile, index) => {
            const slot = start + index;
            return <Pressable key={slot} onLayout={e => { boxes.current[slot] = e.nativeEvent.layout; }} accessibilityRole="button"
        accessibilityLabel={tile < 0 ? String(slot + 1) : t('guestRemoveTile', { letter: letters[tile], slot: slot + 1 })}
        disabled={tile < 0 || checking || failedResponse !== null || feedback !== undefined}
        style={[styles.letter, tile < 0 ? styles.slot : styles.placed, retrySlots?.[slot] === -1 && styles.misplaced]}
        onPress={() => setBuilt(previous => clearSlot(previous, slot))}>
        <Text style={styles.heading}>{letters[tile] ?? ''}</Text>
            </Pressable>;
          })}
        </View>;
      })}</View>
      <View style={styles.letters} onLayout={e => { bank.current = e.nativeEvent.layout; }}>{letters.map((letter, letterId) => <DragLetter key={letterId} letter={letter}
        used={built.includes(letterId)} disabled={checking || failedResponse !== null || feedback !== undefined || built.includes(letterId)}
        onTap={() => setBuilt(previous => placeTile(previous, letterId))}
        onDrop={(x, y) => setBuilt(previous => dropTile(previous, letterId, boxes.current.map((box, index) => {
            let g = 0;
            while (g + 1 < groups.length && index >= groups[g].length) {
              index -= groups[g].length;
              g++;
            }
            const origin = groupOrigins.current[g];
            return { ...box, x: box.x + (origin?.x ?? 0), y: box.y + (origin?.y ?? 0) };
          }),
          x + bank.current.x - slots.current.x, y + bank.current.y - slots.current.y))} />)}</View>
    </GestureHandlerRootView> : write ? <>
      <MemoWordAnswerInput key={retries} inputRef={writingInput} label={t('guestWriteWord')} value={typed} onChange={setTyped} disabled={feedback !== undefined || checking || failedResponse !== null}
      maxLength={120} onSubmit={checkWritten} />
      {feedback === undefined && failedResponse === null && <MemoButton label={checking ? (interfaceLanguage === 'zh' ? '正在检查…' : 'Checking…') : t('guestCheckWord')}
        disabled={checking || !typed.trim()} onPress={checkWritten} />}
    </> : speak ? null : <View style={illustratedOptions ? styles.answerGrid : styles.answerList}>
      {options.map(option => <AnswerChoice key={option.id} word={option} language={language}
        grid={illustratedOptions} size={illustratedOptions ? 96 : undefined}
        label={kind === 'meaning' ? option.meaning : option.name}
        result={selected === option.id ? feedback : undefined}
        disabled={checking || failedResponse !== null || feedback !== undefined}
        onPress={() => void submit(option.id, option.id === word.id)} />)}
    </View>}
  </GuestStarterFrame>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  grow: { flex: 1 },
  actions: { flexDirection: 'row', gap: appSpacing.mdTight, alignItems: 'stretch' },
  exploreHint: { ...appTextStyles.figmaCaption, color: theme.inkMuted, textAlign: 'center' },
  kicker: { ...appTextStyles.eyebrow, color: theme.violetDeep, textAlign: 'center' },
  card: { backgroundColor: theme.paper, borderRadius: appRadii.r27, padding: appSpacing.lg, gap: appSpacing.lg },
  art: { minHeight: 330, borderRadius: appRadii.r21, backgroundColor: theme.mintTint, alignItems: 'center', justifyContent: 'center' },
  orbit: { width: '90%', maxWidth: 280, aspectRatio: 1, borderWidth: 1, borderRadius: appRadii.pill, borderColor: theme.mintLine, position: 'absolute' },
  innerOrbit: { width: '65%', maxWidth: 200 },
  word: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.compact },
  orbGroup: { alignItems: 'center', gap: appSpacing.smTight },
  wave: { width: 4, borderRadius: appRadii.r4, backgroundColor: theme.violetDeep },
  orb: { flexDirection: 'row', gap: appSpacing.xs, width: 224, height: 124, borderRadius: appRadii.pill, backgroundColor: theme.mintTint, alignItems: 'center', justifyContent: 'center' },
  volume: { position: 'absolute', right: 5, bottom: 0, borderRadius: appRadii.r30, width: 43, height: 43, backgroundColor: theme.violetDeep, alignItems: 'center', justifyContent: 'center' },
  listenSpace: { height: 48, alignItems: 'center' },
  gameArt: { minHeight: 140, backgroundColor: theme.peachTint, borderRadius: appRadii.r25, alignItems: 'center', justifyContent: 'center', padding: appSpacing.md, gap: appSpacing.sm },
  letters: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: appSpacing.tight },
  letter: { minWidth: 44, minHeight: 46, padding: appSpacing.fine, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper, borderRadius: appRadii.filterChip, borderWidth: 1, borderColor: theme.line },
  slot: { backgroundColor: theme.paper, borderStyle: 'dashed', borderColor: theme.inkMuted },
  placed: { borderStyle: 'solid', backgroundColor: theme.mintTint, borderColor: theme.violetDeep },
  used: { opacity: 0.35 },
  answerGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm },
  answerList: { gap: appSpacing.sm },
  misplaced: { backgroundColor: theme.berryTint, borderColor: theme.berryDeep, borderBottomWidth: 3 },
  heading: { ...appTextStyles.figmaHeading, color: theme.ink },
  title: { ...appTextStyles.title, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
}));


function DragLetter({ letter, disabled, used, onTap, onDrop }: {
  letter: string; disabled: boolean; used: boolean;
  onTap: () => void; onDrop: (x: number, y: number) => void;
}) {
  const { styles } = useStyles();
  const offset = useRef(new Animated.ValueXY()).current;
  const origin = useRef({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  // A native pan owns the touch before the vertical ScrollView can take it.
  // Keep the detector stationary. Only the inner tile follows the finger.
  const tap = Gesture.Tap().enabled(!disabled).runOnJS(true).onEnd((_, ok) => { if (ok) onTap(); });
  const pan = Gesture.Pan().enabled(!disabled).minDistance(3).maxPointers(1).runOnJS(true)
    .onStart(() => setActive(true))
    .onUpdate(e => offset.setValue({ x: e.translationX, y: e.translationY }))
    .onEnd((e, success) => {
      if (!success || disabled) return;
      if (Math.hypot(e.translationX, e.translationY) < 8) onTap();
      else onDrop(origin.current.x + e.x, origin.current.y + e.y);
    })
    .onFinalize(() => {
      offset.setValue({ x: 0, y: 0 });
      setActive(false);
    });
  return <GestureDetector gesture={Gesture.Race(pan, tap)}>
    <View collapsable={false} onLayout={e => { origin.current = e.nativeEvent.layout; }}
      style={{ zIndex: active ? 10 : 0 }}
      accessible accessibilityRole="button" accessibilityLabel={letter}
      accessibilityState={{ disabled }} onAccessibilityTap={() => { if (!disabled) onTap(); }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={event => { if (!disabled && event.nativeEvent.actionName === 'activate') onTap(); }}>
      <Animated.View pointerEvents="none" style={[styles.letter, used && styles.used, active && styles.placed,
        { transform: offset.getTranslateTransform(), elevation: active ? 6 : 0 }]}>
        <Text style={styles.heading}>{letter}</Text>
      </Animated.View>
    </View>
  </GestureDetector>;
}
