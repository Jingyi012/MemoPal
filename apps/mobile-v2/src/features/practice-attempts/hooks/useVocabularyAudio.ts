import { educationReadAloud } from '@/features/education/services/educationReadAloud.service';
import type { ReadingVoiceState } from '@/features/education/utils/educationReadAloud';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { VocabularyWord } from '../utils/memoVocabulary';

type Playback = { id: string; state: ReadingVoiceState };
type PlayableWord = Pick<VocabularyWord, 'id' | 'word' | 'language' | 'audioUrl'>;

export function useVocabularyAudio() {
  const player = useAudioPlayer();
  const status = useAudioPlayerStatus(player);
  const [playback, setPlayback] = useState<Playback>();
  const current = useRef<{ word: PlayableWord; recording: boolean } | undefined>(undefined);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelSpeech = useRef<(() => void) | undefined>(undefined);

  const release = useCallback(() => {
    clearTimeout(fallbackTimer.current);
    cancelSpeech.current?.();
    cancelSpeech.current = undefined;
    if (current.current?.recording) player.pause();
    current.current = undefined;
  }, [player]);

  useFocusEffect(useCallback(() => {
    setPlayback(undefined);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') return;
      release();
      setPlayback(undefined);
    });
    return () => { subscription.remove(); release(); };
  }, [release]));

  useEffect(() => {
    const active = current.current;
    if (!active?.recording) return;
    if (status.didJustFinish) {
      release();
      setPlayback(undefined);
    } else if (status.playing && status.isLoaded) {
      clearTimeout(fallbackTimer.current);
      setPlayback({ id: active.word.id, state: 'speaking' });
    }
  }, [status.didJustFinish, status.playing, status.isLoaded, release]);

  function toggle(word: PlayableWord) {
    const wasPlaying = current.current?.word.id === word.id;
    release();
    setPlayback(undefined);
    if (wasPlaying) return;
    const active = { word, recording: false };
    current.current = active;
    function speak() {
      if (current.current !== active) return;
      if (active.recording) player.pause();
      active.recording = false;
      const language = word.language || (/\p{Script=Han}/u.test(word.word) ? 'zh-CN' : 'en');
      cancelSpeech.current = educationReadAloud.play(word.word, language, state => {
        if (current.current !== active) return;
        if (state === 'idle' || state === 'error') current.current = undefined;
        setPlayback(state === 'idle' ? undefined : { id: word.id, state });
      });
    }
    const recording = resolveMediaUrl(word.audioUrl);
    if (!recording) { speak(); return; }
    try {
      active.recording = true;
      setPlayback({ id: word.id, state: 'loading' });
      player.replace(recording);
      player.play();
      fallbackTimer.current = setTimeout(speak, 6500);
    } catch {
      speak();
    }
  }

  return { playback, toggle };
}
