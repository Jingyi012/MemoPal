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
