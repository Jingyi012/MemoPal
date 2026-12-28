import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';
import { isFavoriteWord, type VocabularyWord } from '../utils/memoVocabulary';

// These identifiers are a device preference scoped to the signed-in account.
export function useVocabularyFavorites(userId: string) {
  const key = `memopal:vocabulary-favorites:${userId}`;
  const [ids, setIds] = useState<Set<string>>();
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reload, setReload] = useState(0);
  const writing = useRef(false);

  useEffect(() => {
    let active = true;
    void AsyncStorage.getItem(key).then(raw => {
      if (!active) return;
      const saved: unknown = raw === null ? [] : JSON.parse(raw);
      if (!Array.isArray(saved) || saved.some(item => typeof item !== 'string')) throw new Error('Invalid favorites preference.');
      setIds(new Set(saved));
      setError(false);
    }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [key, reload]);

  async function toggle(word: VocabularyWord) {
    if (!ids || writing.current) return;
    const next = new Set(ids);
    if (isFavoriteWord(word, next)) word.aliases.forEach(id => next.delete(id));
    else next.add(word.id);
    writing.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(key, JSON.stringify([...next]));
      setIds(next);
      setError(false);
    } catch {
      setError(true);
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }

  return { ids, error, saving, toggle, retry: () => setReload(value => value + 1) };
}
