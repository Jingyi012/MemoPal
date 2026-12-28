import { resolveSpeechLocale as speechLanguage } from '../../../../../../shared/learning/speechRules.ts';

/** Match complete recognized words, not a target embedded in a different word. */
export function matchesSpokenWord(transcript: string, target: string): boolean {
  const tokens = (value: string) => value.normalize('NFKC').toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const heard = tokens(transcript);
  const expected = tokens(target);
  const cjkTarget = expected.join('');
  if (cjkTarget && /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]+$/u.test(cjkTarget)) {
    return heard.join('') === cjkTarget;
  }
  if (!expected.length || expected.length > heard.length) return false;
  return heard.some((_, start) => expected.every((token, offset) => heard[start + offset] === token));
}

export { speechLanguage };

// Examples are prompts only. Never substitute them for the recognition result.
export function speakingExample(target: string, language: string) {
  const word = target.trim();
  if (!/^(en\b|english)/i.test(language) || !/^[a-z]+(?:['’-][a-z]+)*$/i.test(word)) return undefined;
  if (/^(rhythm|beat|wind|heat|breeze)$/i.test(word)) return `I can feel the ${word}.`;
  if (/^(apples|oranges|milk|tea|coffee|music)$/i.test(word)) return `I like ${word}.`;
  // Avoid a second occurrence of the target in the sentence frame.
  return matchesSpokenWord('The word is', word) ? `Please say ${word}.` : `The word is ${word}.`;
}

type RecognitionCandidate = { transcript: string; confidence?: number };

// Practice only. Require an exact word, even when two transcriptions are close.
export function spokenVerdict(event: { isFinal: boolean; results: readonly RecognitionCandidate[] }, target: string, acceptCloseAlternative = true) {
  const [first, second] = event.results;
  if (!event.isFinal || !first?.transcript.trim()) return undefined;
  if (matchesSpokenWord(first.transcript, target)) return { correct: true, heard: first.transcript.trim() };
  const best = first.confidence ?? -1;
  const alternative = second?.confidence ?? -1;
  const nearTie = best <= 1 && alternative >= 0.7 && alternative <= best && best - alternative <= 0.1;
  const correct = acceptCloseAlternative && nearTie && matchesSpokenWord(second.transcript, target);
  return { correct, heard: (correct ? second : first).transcript.trim() };
}

// Android can list an assistant as a recognition service even when none is selected.
export function androidSpeechSetup(selected: string, services: readonly string[], onDevice: boolean) {
  if (onDevice || (selected && services.includes(selected))) return null;
  return services.includes('com.google.android.tts') ? 'choose' : 'install';
}

// The Expo module adds word metadata on Android 14+. Some engines return an
// empty transcript with it enabled. Only request plain text for word checks.
export function androidWordOptions(api: number, preferOffline: boolean) {
  return {
    ...(preferOffline && { EXTRA_PREFER_OFFLINE: true }),
    ...(api >= 34 && {
      EXTRA_REQUEST_WORD_CONFIDENCE: false,
      EXTRA_REQUEST_WORD_TIMING: false,
    }),
  };
}

// Some Google engines return empty results instead of reporting a missing language pack.
export function speechPackAction(service: string, onDevice: boolean, errorKey: string, emptyAttempts: number) {
  const repeatedMiss = errorKey === 'guestCouldNotHear' && emptyAttempts >= 2;
  if (!repeatedMiss && !['guestSpeechUnavailable', 'guestSpeechLanguage', 'guestSpeechNetwork'].includes(errorKey))
    return null;
  if (onDevice) return 'native';
  return service === 'com.google.android.tts' ? 'google' : null;
}

export function speechErrorKey(error: string, elapsed: number, android = false) {
  switch (error) {
    case 'not-allowed': return 'guestMicrophoneOff';
    case 'service-not-allowed': return android ? 'guestRecognizerPermission' : 'guestMicrophoneOff';
    case 'network': return 'guestSpeechNetwork';
    case 'language-not-supported': return 'guestSpeechLanguage';
    case 'audio-capture':
    case 'busy':
    case 'interrupted': return 'guestSpeechBusy';
    case 'no-speech':
    case 'speech-timeout': return elapsed < 900 ? 'guestSpeechUnavailable' : 'guestCouldNotHear';
    default: return 'guestSpeechUnavailable';
  }
}

// Some imported cards put the translation in the same field as the phrase.
export function spokenPrompt(label: string, language: string): string {
  const text = label.trim();
  const locale = speechLanguage(language);
  if (locale !== 'en-US' && locale !== 'ms-MY') return text;
  const prefix = text.split(/\p{Script=Han}/u, 1)[0].replace(/[\s(（【]+$/u, '');
  return /\p{Script=Latin}/u.test(prefix) ? prefix : text;
}

export function promptLocale(label: string, code?: string | null): string {
  if (/^\s*\p{Script=Han}/u.test(label)) return speechLanguage(code?.toLowerCase().startsWith('zh') ? code : 'zh') ?? 'zh-CN';
  return code ? (/^(en|ms|zh)$/i.test(code) ? speechLanguage(code) ?? code : code) : 'en-US';
}
