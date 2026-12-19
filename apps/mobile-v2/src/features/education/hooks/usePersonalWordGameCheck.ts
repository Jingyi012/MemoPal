import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '@/contexts/AuthProvider';
import { useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { educationPracticeApi } from '../api/educationPractice.api';
import { EDUCATION_PRACTICE_KEYS } from './useEducationPracticeItems';
import { checkPersonalWordAnswer, parsePendingPersonalWordCheck } from '../utils/personalWordCheck';
import { personalStudyKeys } from '../api/personalStudy.api';

export function usePersonalWordGameCheck(courseId: string, assessmentId: string | null, deferToRoomRecall: boolean) {
  const { user } = useAuth();
  const account = user?.id ?? '';
  const currentAccount = useRef(account);
  currentAccount.current = account;
  const identity = `${account}:${courseId}:${assessmentId ?? ''}`;
  const currentIdentity = useRef(identity);
  currentIdentity.current = identity;
  const mounted = useRef(false);
  const inFlight = useRef(false);
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const storageKey = `memopal:personal-word-check:${[account, courseId, assessmentId ?? ''].map(encodeURIComponent).join(':')}`;
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, [courseId, assessmentId, account]);
  const check = async (questionId: string, objectiveId: string, prompt: string, text: string) => {
    if (!account || !assessmentId || inFlight.current) throw new Error('Learning session unavailable');
    inFlight.current = true;
    setBusy(true);
    const key = storageKey;
    const isCurrent = () => mounted.current && currentAccount.current === account && currentIdentity.current === identity;
    try {
      const result = await checkPersonalWordAnswer({ courseId, assessmentId, questionId, objectiveId, prompt, text }, {
        read: async () => parsePendingPersonalWordCheck(await AsyncStorage.getItem(key)),
        write: pending => AsyncStorage.setItem(key, JSON.stringify(pending)),
        clear: () => AsyncStorage.removeItem(key),
        start: () => educationPracticeApi.startOrResumeGuidedSession(courseId, assessmentId),
        refresh: id => educationPracticeApi.getGuidedSession(id),
        send: pending => educationPracticeApi.checkGuidedAnswer(pending.sessionId, pending.questionId, {
          requestId: pending.requestId, expectedVersion: pending.expectedVersion, deferToRoomRecall, answer: { type: 'text', textValue: pending.text },
        }),
        createId: () => Crypto.randomUUID(), isCurrent,
      });
      void client.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.guidedCourseProgress(account, courseId) });
      void client.invalidateQueries({ queryKey: EDUCATION_PRACTICE_KEYS.guidedHomeProgress(account) });
      return result.isCorrect;
    } finally {
      inFlight.current = false;
      if (isCurrent()) setBusy(false);
    }
  };
  const discardPending = async () => {
    if (!account || !assessmentId || inFlight.current || currentIdentity.current !== identity) throw new Error('Learning session unavailable');
    await AsyncStorage.removeItem(storageKey);
    if (!mounted.current || currentIdentity.current !== identity) throw new Error('Learning session changed');
    await client.invalidateQueries({ queryKey: personalStudyKeys.course(account, courseId) });
  };
  return { check, busy, discardPending };
}
