import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { fetchRoomCue } from '../api/palaceAssociation.api';

type Placement = { word: string; place: string; fallback: string; apply?: (text: string) => void };

// Only one placement can be active. Cancel on screen/account change and never delay a
// review of saved associations. Keep the final story visible long enough to read.
export function useRoomCue() {
  const { user } = useAuth();
  const { language } = useTranslation('onboarding');
  const [story, setStory] = useState<string>();
  const current = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancel = () => {
    current.current?.abort();
    current.current = null;
    clearTimeout(timer.current);
  };
  useEffect(() => { setStory(undefined); return cancel; }, [user?.id, language]);
  const show = async ({ word, place, fallback, apply }: Placement) => {
    if (current.current) return;
    const controller = new AbortController();
    current.current = controller;
    let cue = fallback;
    if (apply && user?.id && user.accountMode !== 'RestrictedLearner') {
      setStory(language === 'zh' ? 'Momo 正在想一个故事…' : 'Momo is imagining a story…');
      try {
        const generated = await fetchRoomCue(word, place, language, controller.signal);
        if (controller.signal.aborted) return;
        if (generated) { cue = generated; apply(generated); }
      } catch { /* A local cue keeps placement available offline. */ }
    }
    if (controller.signal.aborted) return;
    setStory(cue);
    timer.current = setTimeout(() => {
      current.current = null;
      setStory(undefined);
    }, Math.min(6500, Math.max(2100, cue.length * (language === 'zh' ? 125 : 58))));
  };
  return { story, show, active: () => current.current !== null };
}
