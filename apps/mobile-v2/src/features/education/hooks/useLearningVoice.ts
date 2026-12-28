import { useIsFocused } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useUserState } from '@/contexts/UserStateContext';
import { educationReadAloud } from '../services/educationReadAloud.service';
import type { ReadingVoiceState } from '../utils/educationReadAloud';

export function useLearningVoice(text: string, language: string, prompt: boolean, requiredPrompt = false) {
  const focused = useIsFocused();
  const { userState } = useUserState();
  const automatic = prompt && (requiredPrompt || userState.preferences.autoPlayWords);
  const [state, setState] = useState<ReadingVoiceState>('idle');
  const cancel = useRef<(() => void) | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const playing = state === 'loading' || state === 'speaking';

  useEffect(() => {
    setState('idle');
    if (!focused) return;
    const stop = () => {
      clearTimeout(timer.current);
      cancel.current?.();
      cancel.current = undefined;
    };
    let waiting = automatic;
    const schedule = () => {
      if (!waiting) return;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        waiting = false;
        cancel.current = educationReadAloud.play(text, language, setState);
      }, 200);
    };
    const subscription = AppState.addEventListener('change', value => {
      if (value === 'active') schedule();
      else { stop(); setState('idle'); }
    });
    if (AppState.currentState === 'active') schedule();
    return () => { subscription.remove(); stop(); };
  }, [automatic, focused, language, text]);

  const play = () => {
    clearTimeout(timer.current);
    cancel.current?.();
    cancel.current = undefined;
    if (playing) setState('idle');
    else if (focused) cancel.current = educationReadAloud.play(text, language, setState);
  };
  return { state, playing, focused, play };
}
