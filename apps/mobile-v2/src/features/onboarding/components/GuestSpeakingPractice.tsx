import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, useAudioRecorder } from 'expo-audio';
import { File } from 'expo-file-system';
import { Mic, Pause, Play, Square } from '@/core/icons/lucide';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, PermissionsAndroid, Platform, Pressable, StyleSheet, View } from 'react-native';
import { educationReadAloud } from '@/features/education/services/educationReadAloud.service';
import { speechLanguage, speechErrorKey, spokenVerdict } from '../utils/spokenWord';

async function requestMicrophone() {
  if (Platform.OS !== 'android') return (await requestRecordingPermissionsAsync()).granted;
  const mic = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
  if (await PermissionsAndroid.check(mic)) return true;
  return (await PermissionsAndroid.request(mic)) === PermissionsAndroid.RESULTS.GRANTED;
}

// Android may deliver the permission result before the activity resumes.
async function waitForForeground() {
  if (AppState.currentState === 'active') return true;
  return new Promise<boolean>(resolve => {
    const complete = (ready: boolean) => {
      subscription.remove();
      clearTimeout(timeout);
      resolve(ready);
    };
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') complete(true);
    });
    const timeout = setTimeout(() => complete(false), 2000);
  });
}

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

export function GuestSpeakingPractice({ word, language, onResult, onListening }: {
  word: string; language: string;
  onResult: (correct: boolean, heard: string) => void;
  onListening: (listening: boolean) => void;
}) {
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
  const [showSettings, setShowSettings] = useState(false);
  const [offerPlayback, setOfferPlayback] = useState(false);
  const [offerPack, setOfferPack] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const started = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const finishing = useRef(false);
  const offline = useRef<boolean | undefined>(undefined);
  const finish = useCallback((message: string, abort = false) => {
    if (!speechRecognitionActive.current) return;
    speechRecognitionActive.current = false;
    clearTimeout(timer.current);
    if (abort) ExpoSpeechRecognitionModule.abort();
    void restorePlayback();
    if (!active.current) return;
    setNotice(message);
    setIsRecording(false);
    setBusy(false);
    onListening(false);
  }, [onListening]);
  const waitForResult = () => {
    if (!speechRecognitionActive.current || finishing.current) return;
    finishing.current = true;
    setBusy(true);
    setNotice(t('guestSpeechChecking'));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => finish(t('guestSpeechUnavailable'), true), 5000);
  };
  const stop = () => {
    if (!speechRecognitionActive.current || finishing.current) return;
    waitForResult();
    ExpoSpeechRecognitionModule.stop();
  };

  useSpeechRecognitionEvent('start', () => {
    if (!speechRecognitionActive.current || finishing.current) return;
    setBusy(false);
    setIsRecording(true);
    setNotice(t('guestListening'));
  });
  useSpeechRecognitionEvent('speechend', waitForResult);
  useSpeechRecognitionEvent('result', event => {
    if (!speechRecognitionActive.current || !active.current) return;
    if (!event.isFinal) {
      const partial = event.results[0]?.transcript.trim();
      if (partial && !finishing.current) setNotice(partial);
      return;
    }
    const result = spokenVerdict(event, word);
    if (!result) return;
    finish('');
    onResult(result.correct, result.heard);
  });
  const recognitionFailed = (error: string) => {
    if (!speechRecognitionActive.current) return;
    const elapsed = Date.now() - started.current;
    // Android can emit nomatch before error. Retry a failed local engine with the system default.
    if (offline.current) offline.current = false;
    if (!['not-allowed', 'service-not-allowed'].includes(error)) setOfferPlayback(true);
    if (error === 'not-allowed' || error === 'service-not-allowed') setShowSettings(true);
    const key = speechErrorKey(error, elapsed);
    if (Platform.OS === 'android' && Number(Platform.Version) >= 33 &&
        ['guestSpeechUnavailable', 'guestSpeechLanguage', 'guestSpeechNetwork'].includes(key) &&
        ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) setOfferPack(true);
    finish(key === 'guestCouldNotHear' && speechLanguage(language) === 'en-US'
      ? t('guestSpeechPhraseHint', { word }) : t(key));
  };
  useSpeechRecognitionEvent('error', event => recognitionFailed(event.error));
  useSpeechRecognitionEvent('nomatch', () => recognitionFailed('no-speech'));
  useSpeechRecognitionEvent('end', () => recognitionFailed('no-speech'));

  useEffect(() => {
    active.current = true;
    const stopAndDiscard = () => {
      if (!recording.current) return;
      recording.current = false;
      void recorder.stop().then(() => discardRecording(recorder.uri)).catch(() => undefined).finally(restorePlayback);
    };
    const subscription = AppState.addEventListener('change', status => {
      if (status === 'active') return;
      finish('', true);
      stopAndDiscard();
      onListening(false);
      setIsRecording(false);
    });
    return () => {
      active.current = false;
      subscription.remove();
      clearTimeout(timer.current);
      if (speechRecognitionActive.current) ExpoSpeechRecognitionModule.abort();
      speechRecognitionActive.current = false;
      stopAndDiscard();
      discardRecording(currentClip.current);
      currentClip.current = null;
    };
  }, [recorder, onListening, finish]);

  async function installSpeechPack() {
    setDownloading(true);
    setNotice(t('guestSpeechDownloading'));
    try {
      const result = await ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale: speechLanguage(language) });
      if (!active.current) return;
      offline.current = result.status === 'download_success' ? true : undefined;
      setOfferPack(result.status === 'download_canceled');
      setNotice(offline.current ? t('guestSpeechReady') : t('guestSpeechLanguage'));
    } catch {
      if (active.current) setNotice(t('guestSpeechLanguage'));
    } finally {
      if (active.current) setDownloading(false);
    }
  }

  async function toggleRecording(playbackOnly = false) {
    if (pending.current) return;
    if (speechRecognitionActive.current) {
      stop();
      return;
    }
    pending.current = true;
    setBusy(true);
    setNotice('');
    setShowSettings(false);
    setOfferPack(false);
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
        onListening(false);
        setNotice(t('guestSpeechPlaybackOnly'));
      } else {
        setNotice(t('guestSpeechPreparing'));
        const granted = await requestMicrophone();
        if (!active.current) return;
        if (!granted) {
          setShowSettings(true);
          setNotice(t('guestMicrophoneOff'));
          return;
        }
        if (Platform.OS === 'ios') {
          const permission = await ExpoSpeechRecognitionModule.requestSpeechRecognizerPermissionsAsync();
          if (!active.current) return;
          if (!permission.granted) {
            setShowSettings(true);
            setNotice(t('guestSpeechPermissionOff'));
            return;
          }
        }
        const ready = await waitForForeground();
        if (!active.current) return;
        if (!ready) { setNotice(t('guestRecordingUnavailable')); return; }
        onListening(true);
        await educationReadAloud.stop();
        if (!active.current || AppState.currentState !== 'active') return;
        if (!playbackOnly && ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
          const lang = speechLanguage(language);
          if (playback.playing) player.pause();
          if (offline.current === undefined && Platform.OS === 'android' && Number(Platform.Version) >= 33
              && ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) {
            const installed = await Promise.race([
              ExpoSpeechRecognitionModule.getSupportedLocales({}).then(value => value.installedLocales).catch(() => []),
              new Promise<string[]>(resolve => setTimeout(() => resolve([]), 900)),
            ]);
            offline.current = installed.some(value => value.toLowerCase().replace('_', '-') === lang.toLowerCase());
          }
          if (!active.current || AppState.currentState !== 'active') {
            if (active.current) { onListening(false); setNotice(''); }
            return;
          }
          speechRecognitionActive.current = true;
          finishing.current = false;
          started.current = Date.now();
          timer.current = setTimeout(stop, 9000);
          ExpoSpeechRecognitionModule.start({
            lang, interimResults: Platform.OS === 'android', continuous: false, maxAlternatives: 1,
            requiresOnDeviceRecognition: offline.current === true,
            androidIntentOptions: {
              EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 2400,
              EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 1800,
            },
            iosTaskHint: 'confirmation',
          });
          return;
        }
        if (playback.playing) player.pause();
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (!active.current || AppState.currentState !== 'active') {
          await recorder.stop().catch(() => undefined);
          discardRecording(recorder.uri);
          await restorePlayback();
          return;
        }
        onListening(true);
        setNotice(t('guestSpeechPlaybackOnly'));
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
        clearTimeout(timer.current);
        onListening(false);
        setOfferPlayback(true);
        setNotice(t('guestRecordingUnavailable'));
      }
      await restorePlayback();
    } finally {
      pending.current = false;
      if (active.current && !speechRecognitionActive.current) setBusy(false);
    }
  }
  return <View style={styles.group}>
    <Pressable accessibilityRole="button" accessibilityLabel={isRecording ? t('guestStopRecording') : t('guestStartSpeaking')}
      accessibilityState={{ busy, disabled: busy || downloading }} disabled={busy || downloading} onPress={() => void toggleRecording()}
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
    {offerPlayback && !isRecording && !busy && !downloading && <Pressable accessibilityRole="button" style={styles.replay}
      onPress={() => void toggleRecording(true)}>
      <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{t('guestRecordOnly')}</Text>
    </Pressable>}
    {offerPack && !downloading && <Pressable accessibilityRole="button" style={styles.replay}
      onPress={() => void installSpeechPack()}>
      <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{t('guestInstallPack', { locale: speechLanguage(language) })}</Text>
    </Pressable>}
    {showSettings && Platform.OS !== 'web' ? <Pressable accessibilityRole="button" style={styles.replay}
      onPress={() => void Linking.openSettings().catch(() => setNotice(t('guestMicrophoneOff')))}>
      <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{t('guestSpeechSettings')}</Text>
    </Pressable> : null}
    {notice ? <Text accessibilityRole="alert" style={styles.note}>{notice}</Text> : <Text style={styles.note}>
      {isRecording ? t('guestListeningHint') : t('guestSpeakHint')}
    </Text>}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  group: { gap: appSpacing.sm, alignItems: 'center' },
  mic: { width: 70, height: 70, borderRadius: appRadii.pill, backgroundColor: theme.violetDeep, alignItems: 'center', justifyContent: 'center' },
  recording: { backgroundColor: theme.berryDeep },
  replay: { minHeight: 44, borderRadius: appRadii.largeControl, backgroundColor: theme.mintTint, flexDirection: 'row', gap: appSpacing.smTight, alignItems: 'center', paddingHorizontal: appSpacing.comfortable },
  note: { ...appTextStyles.figmaBody, color: theme.inkSoft, textAlign: 'center' },
}));
