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

export function speechLanguage(language: string): string {
  const value = language.toLowerCase();
  if (value.startsWith('zh') || value.includes('chinese')) return value.includes('hant') || value === 'zh-tw' ? 'zh-TW' : 'zh-CN';
  if (value.startsWith('ms') || value.includes('malay')) return 'ms-MY';
  return 'en-US';
}

// Partial hypotheses and empty results never count as a spoken answer.
export function spokenVerdict(event: { isFinal: boolean; results: readonly { transcript: string }[] }, target: string) {
  const heard = event.results[0]?.transcript.trim();
  if (!event.isFinal || !heard) return undefined;
  return { heard, correct: matchesSpokenWord(heard, target) };
}

export function speechErrorKey(error: string, elapsed: number) {
  switch (error) {
    case 'not-allowed':
    case 'service-not-allowed': return 'guestMicrophoneOff';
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
  if (/^\s*\p{Script=Han}/u.test(label)) return speechLanguage(code?.toLowerCase().startsWith('zh') ? code : 'zh');
  return code ? (/^(en|ms|zh)$/i.test(code) ? speechLanguage(code) : code) : 'en-US';
}
