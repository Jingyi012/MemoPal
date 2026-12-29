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
import { useSpeechRules } from '../api/speech';
import { androidSpeechSetup, androidWordOptions, speechLanguage, speechErrorKey, speechPackAction, spokenVerdict } from '../utils/spokenWord';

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

// One automatic request per language per session. Manual retries remain available.
const requestedLanguages = new Set<string>();
const sameLocale = (a: string, b: string) => a.replace('_', '-').toLowerCase() === b.toLowerCase();

export function GuestSpeakingPractice({ word, language, onMatch, onListening, onNoMatch }: {
  word: string; language: string;
  onMatch: (heard: string) => void;
  onListening: (listening: boolean) => void;
  onNoMatch: () => void;
}) {
  const { theme, styles } = useStyles();
  const { t, language: uiLanguage } = useTranslation('onboarding');
  const rules = useSpeechRules();
  const locale = speechLanguage(language);
  const enabled = !!locale && rules.languages.includes(locale);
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
  const [setup, setSetup] = useState<'install' | 'choose' | 'permission' | null>(null);
  const [offerPack, setOfferPack] = useState<ReturnType<typeof speechPackAction>>(null);
  const emptyAttempts = useRef(0);
  const service = useRef('');
  const retryDefault = useRef(false);
  const [offerPlayback, setOfferPlayback] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const started = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const finishing = useRef(false);
  const offline = useRef<boolean | undefined>(undefined);
  const [retryPhrase, setRetryPhrase] = useState(false);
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
    const result = spokenVerdict(event, word, rules.acceptCloseAlternative);
    if (!result) return;
    emptyAttempts.current = 0;
    finish(result.correct ? '' : t('guestHeardTryAgain', { heard: result.heard }));
    if (result.correct) onMatch(result.heard);
    else { setRetryPhrase(true); onNoMatch(); }
  });
  const recognitionFailed = (error: string) => {
    if (!speechRecognitionActive.current) return;
    const elapsed = Date.now() - started.current;
    // Android can emit nomatch before error. Retry a failed local engine with the system default.
    if (error === 'no-speech' || error === 'speech-timeout') setRetryPhrase(true);
    if (!['not-allowed', 'service-not-allowed'].includes(error)) setOfferPlayback(true);
    if (offline.current && (elapsed < 900 || error === 'language-not-supported')) offline.current = false;
    const key = speechErrorKey(error, elapsed, Platform.OS === 'android');
    if (key === 'guestMicrophoneOff') setShowSettings(true);
    if (key === 'guestRecognizerPermission') setSetup('permission');
    if (Platform.OS === 'android') {
      if (key === 'guestSpeechLanguage' || key === 'guestSpeechUnavailable') retryDefault.current = true;
      emptyAttempts.current = key === 'guestCouldNotHear' ? emptyAttempts.current + 1 : 0;
      const onDevice = Number(Platform.Version) >= 33 && ExpoSpeechRecognitionModule.supportsOnDeviceRecognition();
      setOfferPack(speechPackAction(service.current, onDevice, key, emptyAttempts.current));
    }
    // A service failure is not a learner mistake.
    if (key === 'guestSpeechLanguage' && locale && Platform.OS === 'android' &&
        !requestedLanguages.has(locale) && Number(Platform.Version) >= 33 &&
        ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) {
      finish('');
      requestedLanguages.add(locale);
      void installSpeechPack(true);
      return;
    }
    finish(t(key));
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

  useEffect(() => {
    if (!enabled || !locale || Platform.OS !== 'android' || Number(Platform.Version) < 33 ||
        !ExpoSpeechRecognitionModule.supportsOnDeviceRecognition()) return;
    let disposed = false;
    void ExpoSpeechRecognitionModule.getSupportedLocales({}).then(({ locales, installedLocales }) => {
      if (disposed || !active.current || pending.current || speechRecognitionActive.current ||
          recording.current || AppState.currentState !== 'active') return;
      if (installedLocales.some(code => sameLocale(code, locale))) {
        offline.current = true;
        return;
      }
      if (!locales.some(code => sameLocale(code, locale)) || requestedLanguages.has(locale)) return;
      requestedLanguages.add(locale);
      void installSpeechPack(true);
    }).catch(() => undefined);
    return () => { disposed = true; };
    // The probe runs once per language, never when the download UI changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, locale]);

  async function installSpeechPack(automatic = false) {
    if (!enabled || !locale) return;
    retryDefault.current = false;
    setDownloading(true);
    setNotice(t('guestSpeechDownloading'));
    try {
      if (!automatic && offerPack === 'google') {
        await Linking.sendIntent('com.google.recognition.action.DOWNLOAD_LANGUAGE', [
          { key: 'android.speech.extra.LANGUAGE', value: locale },
        ]);
        if (active.current) setNotice(t('guestSpeechPackRetry'));
        return;
      }
      const result = await Promise.race([
        ExpoSpeechRecognitionModule.androidTriggerOfflineModelDownload({ locale }),
        new Promise<{ status: 'opened_dialog' }>(resolve => setTimeout(() => resolve({ status: 'opened_dialog' }), 15000)),
      ]);
      if (!active.current) return;
      offline.current = result.status === 'download_success' ? true : undefined;
      setOfferPack(result.status === 'download_canceled' ? 'native' : null);
      setNotice(offline.current ? t('guestSpeechReady') : t('guestSpeechPackRetry'));
    } catch {
      if (active.current) { setOfferPack('native'); setNotice(t('guestSpeechLanguage')); }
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
    setSetup(null);
    setOfferPack(null);
    setOfferPlayback(false);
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
        if (!playbackOnly && enabled && Platform.OS === 'ios') {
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
        // Unmount the prompt so its delayed autoplay cannot start over the microphone.
        onListening(true);
        await educationReadAloud.stop();
        if (!active.current || AppState.currentState !== 'active') return;
        if (!playbackOnly && enabled && locale && ExpoSpeechRecognitionModule.isRecognitionAvailable()) {
          const lang = locale;
          player.pause();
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
          if (Platform.OS === 'android') {
            service.current = ExpoSpeechRecognitionModule.getDefaultRecognitionService().packageName;
            const action = androidSpeechSetup(
              service.current,
              ExpoSpeechRecognitionModule.getSpeechRecognitionServices(),
              offline.current === true,
            );
            if (action) {
              setSetup(action);
              setNotice(t('guestNoRecognizer'));
              return;
            }
          }
          speechRecognitionActive.current = true;
          finishing.current = false;
          started.current = Date.now();
          timer.current = setTimeout(stop, 9000);
          // Google can provide offline packs through the default service even
          // on phones without a dedicated Android on-device recognizer.
          const preferOffline = offline.current === true && !retryDefault.current;
          ExpoSpeechRecognitionModule.start({
            lang, interimResults: Platform.OS === 'android', continuous: false,
            maxAlternatives: Platform.OS === 'android' ? 5 : 1,
            requiresOnDeviceRecognition: preferOffline,
            androidIntentOptions: {
              ...androidWordOptions(Number(Platform.Version), preferOffline),
              EXTRA_LANGUAGE_MODEL: !retryPhrase && !word.trim().includes(' ') ? 'web_search' : 'free_form',
            },
            iosTaskHint: 'confirmation',
          });
          return;
        }
        if (!playbackOnly && enabled && Platform.OS === 'android') setSetup('install');
        player.pause();
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
        await recorder.prepareToRecordAsync();
        if (!active.current || AppState.currentState !== 'active') {
          await recorder.stop().catch(() => undefined);
          discardRecording(recorder.uri);
          await restorePlayback();
          return;
        }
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
      if (active.current && !speechRecognitionActive.current) {
        setBusy(false);
        if (!recording.current) onListening(false);
      }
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
      <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{uiLanguage === 'zh' ? '录下自己的声音，听一听' : 'Practise with your own voice'}</Text>
    </Pressable>}
    {enabled && locale && offerPack && !downloading && <Pressable accessibilityRole="button" style={styles.replay}
      onPress={() => void installSpeechPack()}>
      <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{uiLanguage === 'zh' ? '设置语音练习' : 'Set up speaking practice'}</Text>
    </Pressable>}
    {setup && !isRecording && <Pressable accessibilityRole="button" style={styles.replay}
      onPress={() => {
        const open = setup === 'install'
          ? Linking.openURL('https://play.google.com/store/apps/details?id=com.google.android.tts')
          : Linking.sendIntent(setup === 'permission' ? 'android.settings.MANAGE_APPLICATIONS_SETTINGS' : 'android.settings.VOICE_INPUT_SETTINGS');
        void open.catch(() => setNotice(t('guestSpeechUnavailable')));
      }}>
      <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>
        {t(setup === 'install' ? 'guestInstallRecognizer' : setup === 'permission' ? 'guestManageApps' : 'guestChooseRecognizer')}
      </Text>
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
