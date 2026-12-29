import { ConfirmModal } from '@/components/ConfirmModal';
import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { BackHandler } from 'react-native';
import { useEducationCopy } from '../i18n';

export function useLessonExit(onExit: () => void, busy: boolean, interceptBack = true) {
  const copy = useEducationCopy();
  const [visible, setVisible] = useState(false);
  // Only actions in this visit count. Restored positions and autoplay are passive.
  const interacted = useRef(false);
  const markProgress = useCallback(() => { interacted.current = true; }, []);
  const reset = useCallback(() => { interacted.current = false; setVisible(false); }, []);
  const request = useCallback(() => {
    if (busy) return;
    if (interacted.current) setVisible(true);
    else onExit();
  }, [busy, onExit]);
  useFocusEffect(useCallback(() => {
    if (!interceptBack) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { request(); return true; });
    return () => subscription.remove();
  }, [interceptBack, request]));
  const dialog = visible ? <ConfirmModal visible title={copy.lessonExitTitle} description={copy.lessonExitBody}
    confirmText={copy.lessonExitLeave} cancelText={copy.lessonExitStay} destructive
    onConfirm={() => { setVisible(false); if (!busy) onExit(); }} onCancel={() => setVisible(false)} /> : null;
  return { request, dialog, markProgress, reset };
}
