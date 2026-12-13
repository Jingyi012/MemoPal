import { LearningFeedback } from '@/features/education/components/LearningFeedback';
import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder } from 'expo-audio';
import { File } from 'expo-file-system';
import { Mic, Pause, Play, Square } from '@/core/icons/lucide';
import { useEffect, useRef, useState } from 'react';
import { AppState, Platform, Pressable, StyleSheet, View } from 'react-native';
import { matchesSpokenWord } from '../utils/spokenWord';

function discardRecording(uri: string | null) {
  if (!uri) return;
  try {
    if (Platform.OS === 'web') URL.revokeObjectURL(uri);
    else new File(uri).delete();
  } catch {
    // The temporary file may have already expired.
  }
}

const restorePlayback = () => setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => undefined);

function speechLanguage(language: string): string {
  const value = language.toLocaleLowerCase();
  if (value.startsWith('zh') || value.includes('chinese')) return 'zh-CN';
  if (value.startsWith('ms') || value.includes('malay')) return 'ms-MY';
  return 'en-US';
}

export function GuestSpeakingPractice({ word, language }: { word: string; language: string }) {
  const { theme, styles } = useStyles();
  const { t } = useTranslation('onboarding');
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const player = useAudioPlayer();
  const playback = useAudioPlayerStatus(player);
  const currentClip = useRef<string | null>(null);
  const speechRecognitionActive = useRef(false);
  const pending = useRef(false);
  const active = useRef(false);
  const recording = useRef(false);
  const [isRecording, setIsRecording] = useState(false);
  const [hasClip, setHasClip] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [recognition, setRecognition] = useState<boolean>();

  useSpeechRecognitionEvent('start', () => {
    if (!active.current) return;
    speechRecognitionActive.current = true;
    setIsRecording(true);
    setNotice(t('guestListening'));
  });
  useSpeechRecognitionEvent('result', event => {
    if (!active.current) return;
    const heard = event.results[0]?.transcript.trim() ?? '';
    if (!heard) {
      setNotice(t('guestCouldNotHear'));
      return;
    }
    const matches = matchesSpokenWord(heard, word);
    setRecognition(matches);
    setNotice(matches ? t('guestHeardWord', { word }) : t('guestHeardTryAgain', { heard }));
  });
  useSpeechRecognitionEvent('error', event => {
    if (!active.current) return;
    setRecognition(undefined);
    setNotice(event.error === 'not-allowed'
      ? t('guestMicrophoneOff')
      : t('guestCouldNotHear'));
  });
  useSpeechRecognitionEvent('end', () => {
    speechRecognitionActive.current = false;
    void restorePlayback();
    if (active.current) setIsRecording(false);
  });
  useSpeechRecognitionEvent('nomatch', () => {
    if (active.current) setNotice(t('guestCouldNotHear'));
  });

  useEffect(() => {
    active.current = true;
    const stopAndDiscard = () => {
      if (!recording.current) return;
      recording.current = false;
      void recorder.stop().then(() => discardRecording(recorder.uri)).catch(() => undefined).finally(restorePlayback);
    };
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') return;
      if (speechRecognitionActive.current) {
        ExpoSpeechRecognitionModule.abort();
        speechRecognitionActive.current = false;
      }
      stopAndDiscard();
      setIsRecording(false);
    });
    return () => {
      active.current = false;
      subscription.remove();
      if (speechRecognitionActive.current) ExpoSpeechRecognitionModule.abort();
      speechRecognitionActive.current = false;
      stopAndDiscard();
      discardRecording(currentClip.current);
      currentClip.current = null;
    };
  }, [recorder]);

  async function toggleRecording() {
    if (pending.current) return;
    if (speechRecognitionActive.current) {
      ExpoSpeechRecognitionModule.stop();
      return;
    }
    pending.current = true;
    setBusy(true);
    setRecognition(undefined);
    setNotice('');
    try {
      if (recording.current) {
        recording.current = false;
        setIsRecording(false);
        await recorder.stop();
        await restorePlayback();
        const uri = recorder.uri;
        if (!active.current || AppState.currentState !== 'active') { discardRecording(uri); return; }
        if (!uri) throw new Error('The recording was empty.');
        player.replace(uri);
        discardRecording(currentClip.current);
        currentClip.current = uri;
        setHasClip(true);
      } else {
        if (ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
          const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
          if (!active.current) return;
          if (!permission.granted) {
        setNotice(t('guestMicrophoneOff'));
            return;
          }
          speechRecognitionActive.current = true;
          ExpoSpeechRecognitionModule.start({
            lang: speechLanguage(language),
            interimResults: false,
            continuous: false,
            contextualStrings: [word],
            iosTaskHint: 'confirmation',
          });
          return;
        }
        const permission = await requestRecordingPermissionsAsync();
        if (!active.current) return;
        if (!permission.granted) {
          setNotice(t('guestMicrophoneOff'));
          return;
        }
        player.pause();
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (!active.current || AppState.currentState !== 'active') {
          await recorder.stop().catch(() => undefined);
          discardRecording(recorder.uri);
          await restorePlayback();
          return;
        }
        recorder.record();
        recording.current = true;
        setIsRecording(true);
      }
    } catch {
      if (speechRecognitionActive.current) ExpoSpeechRecognitionModule.abort();
      speechRecognitionActive.current = false;
      recording.current = false;
      if (active.current) {
        setIsRecording(false);
        setNotice(t('guestRecordingUnavailable'));
      }
      await restorePlayback();
    } finally {
      pending.current = false;
      if (active.current) setBusy(false);
    }
  }
  return <View style={styles.group}>
    <Pressable accessibilityRole="button" accessibilityLabel={isRecording ? t('guestStopRecording') : t('guestStartSpeaking')}
      accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={() => void toggleRecording()}
      style={[styles.mic, isRecording && styles.recording]}>
      {isRecording ? <Square color={theme.onAccent} size={appIconSizes.display} /> : <Mic color={theme.onAccent} size={29} />}
    </Pressable>
    {hasClip && !isRecording ? <Pressable accessibilityRole="button" accessibilityLabel={playback.playing ? t('guestPauseRecording') : t('guestPlayRecording')}
      style={styles.replay} onPress={() => {
        if (playback.playing) player.pause();
        else void player.seekTo(0).then(() => player.play()).catch(() => setNotice(t('guestRecordingUnavailable')));
      }}>
      {playback.playing ? <Pause color={theme.violetDeep} size={appIconSizes.largePlus} /> : <Play color={theme.violetDeep} size={appIconSizes.largePlus} />}
      <Text style={[appTextStyles.figmaLabel, { color: theme.ink }]}>{playback.playing ? t('guestPauseRecording') : t('guestPlayRecording')}</Text>
    </Pressable> : null}
    {recognition !== undefined && !isRecording ? <View style={styles.recognition}>
      <LearningFeedback sequence={0} correct={recognition} title={t(recognition ? 'guestClearSpeech' : 'guestAlmost')}
        explanation={recognition ? word : notice} />
    </View> : notice ? <Text accessibilityRole="alert" style={styles.note}>{notice}</Text> : <Text style={styles.note}>
      {isRecording ? t('guestListeningHint') : t('guestSpeakHint')}
    </Text>}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  recognition: { alignSelf: 'stretch' },
  group: { gap: appSpacing.sm, alignItems: 'center' },
  mic: { width: 70, height: 70, borderRadius: appRadii.pill, backgroundColor: theme.violetDeep, alignItems: 'center', justifyContent: 'center' },
  recording: { backgroundColor: theme.berryDeep },
  replay: { minHeight: 44, borderRadius: appRadii.largeControl, backgroundColor: theme.mintTint, flexDirection: 'row', gap: appSpacing.smTight, alignItems: 'center', paddingHorizontal: appSpacing.comfortable },
  note: { ...appTextStyles.figmaBody, color: theme.inkSoft, textAlign: 'center' },
}));
