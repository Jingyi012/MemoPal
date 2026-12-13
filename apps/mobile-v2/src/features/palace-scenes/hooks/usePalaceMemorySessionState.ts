import { useCallback, useEffect, useRef, useState } from 'react';
import * as Crypto from 'expo-crypto';
import type { MemorySet } from '@/features/memory-sets';
import type { PracticeAttemptInput, PracticeResponseInput } from '@/features/practice-attempts';
import { countFirstAttemptRecalls } from '@/features/practice-attempts/utils/countFirstAttemptRecalls';
import { clearPalaceSession, readPalaceSession, writePalaceSession } from '../services/palaceSessionRecovery';
import { resolvePalaceSessionRestore, type PalaceMemorySessionMode } from '../utils/resolvePalaceSessionRestore';
import { getPalaceQuestionHintCount } from '../utils/palaceRecallQueue';
import { isPalaceSessionReadyForRoute } from '../utils/palaceSessionConcurrency';

type PalaceSessionFeedback = 'correct' | 'wrong' | null;

type UsePalaceMemorySessionStateOptions = {
  memorySet?: MemorySet;
  sessionHydrationKey: string | null;
  sessionScope?: string;
  restart: boolean;
  startInRecall: boolean;
  browseOnly: boolean;
  hasSavedAttempt: boolean;
  resetAttempt: () => void;
};

export function usePalaceMemorySessionState({
  memorySet,
  sessionHydrationKey,
  sessionScope,
  restart,
  startInRecall,
  browseOnly,
  hasSavedAttempt,
  resetAttempt,
}: UsePalaceMemorySessionStateOptions) {
  const [mode, setMode] = useState<PalaceMemorySessionMode>(startInRecall ? 'recall' : 'walk');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recallOrder, setRecallOrder] = useState<string[]>([]);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<PalaceSessionFeedback>(null);
  const [questionHintCount, setQuestionHintCount] = useState(0);
  const [clientAttemptId, setClientAttemptId] = useState(() => Crypto.randomUUID());
  const [startedAt, setStartedAt] = useState(() => new Date().toISOString());
  const [startedAtMs, setStartedAtMs] = useState(() => Date.now());
  const [questionStartedAtMs, setQuestionStartedAtMs] = useState(() => Date.now());
  const [responses, setResponses] = useState<PracticeResponseInput[]>([]);
  const [lastPayload, setLastPayload] = useState<PracticeAttemptInput | null>(null);
  const [hasRestoredSession, setHasRestoredSession] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [isSessionReady, setIsSessionReady] = useState(false);
  const [recoveryFailed, setRecoveryFailed] = useState(false);
  const checkingAnswerRef = useRef(false);
  const advancingRef = useRef(false);
  const hydratedSessionRef = useRef<string | null>(null);
  const sessionReadyRef = useRef(false);
  const recalledFirstTry = countFirstAttemptRecalls(responses);
  const isReadyForCurrentRoute = isPalaceSessionReadyForRoute(
    sessionHydrationKey,
    hydratedSessionRef.current,
    isSessionReady,
  );

  useEffect(() => {
    checkingAnswerRef.current = false;
    advancingRef.current = false;
    const activeItemId = mode === 'recall'
      ? (recallOrder[activeIndex] ?? memorySet?.items[activeIndex]?.id)
      : memorySet?.items[activeIndex]?.id;
    setQuestionHintCount(getPalaceQuestionHintCount(activeItemId, responses));
  }, [activeIndex, memorySet, mode, recallOrder, responses]);

  useEffect(() => {
    if (!memorySet || !sessionHydrationKey || hydratedSessionRef.current === sessionHydrationKey) return;

    let isCurrentSession = true;
    const sessionKey = sessionHydrationKey;
    sessionReadyRef.current = false;
    checkingAnswerRef.current = false;
    advancingRef.current = false;
    setMode(startInRecall ? 'recall' : 'walk');
    setActiveIndex(0);
    setRecallOrder([]);
    setAnswer('');
    setFeedback(null);
    setQuestionHintCount(0);
    setClientAttemptId(Crypto.randomUUID());
    setStartedAt(new Date().toISOString());
    setStartedAtMs(Date.now());
    setQuestionStartedAtMs(Date.now());
    setResponses([]);
    setLastPayload(null);
    setHasRestoredSession(false);
    setIsFinishing(false);
    setRecoveryFailed(false);
    setIsSessionReady(false);

    void readPalaceSession(memorySet.id, sessionScope).then(async (snapshot) => {
      if (!isCurrentSession) return;
      hydratedSessionRef.current = sessionKey;

      if (restart || browseOnly) {
        // Do not allow the ready-state autosave to race this removal and lose
        // the fresh snapshot it writes for the new session.
        if (snapshot) await clearPalaceSession(memorySet.id, sessionScope);
        if (!isCurrentSession) return;
        setHasRestoredSession(false);
        sessionReadyRef.current = true;
        setIsSessionReady(true);
        return;
      }

      const restore = resolvePalaceSessionRestore(memorySet, snapshot, { startInRecall });
      if (restore.kind === 'fresh') {
        if (snapshot) await clearPalaceSession(memorySet.id, sessionScope);
        if (!isCurrentSession) return;
        setMode(restore.mode);
        setActiveIndex(0);
        setRecallOrder(restore.recallOrder);
        setAnswer('');
        setFeedback(null);
        setClientAttemptId(Crypto.randomUUID());
        setStartedAt(new Date().toISOString());
        setStartedAtMs(Date.now());
        setQuestionStartedAtMs(Date.now());
        setResponses([]);
        setLastPayload(null);
        setHasRestoredSession(false);
        sessionReadyRef.current = true;
        setIsSessionReady(true);
        return;
      }

      const restored = restore.session;
      setMode(restored.mode);
      setActiveIndex(restored.activeIndex);
      setRecallOrder(restored.recallOrder);
      setFeedback(restored.feedback);
      setClientAttemptId(restored.clientAttemptId);
      setStartedAt(restored.startedAt);
      setStartedAtMs(restored.startedAtMs);
      setQuestionStartedAtMs(restored.questionStartedAtMs);
      setResponses(restored.responses);
      setHasRestoredSession(true);
      sessionReadyRef.current = true;
      setIsSessionReady(true);
    }).catch(() => {
      if (isCurrentSession) {
        hydratedSessionRef.current = sessionKey;
        setRecoveryFailed(true);
      }
    });

    return () => { isCurrentSession = false; };
  }, [memorySet, restart, startInRecall, sessionScope, browseOnly, sessionHydrationKey]);

  useEffect(() => {
    if (!hasRestoredSession) return;
    const timer = setTimeout(() => setHasRestoredSession(false), 2400);
    return () => clearTimeout(timer);
  }, [hasRestoredSession]);

  useEffect(() => {
    if (!memorySet || browseOnly || !sessionReadyRef.current || hydratedSessionRef.current !== sessionHydrationKey) return;
    if (activeIndex >= (mode === 'recall' ? (recallOrder.length || memorySet.items.length) : memorySet.items.length)) {
      if (hasSavedAttempt) void clearPalaceSession(memorySet.id, sessionScope);
      return;
    }

    void writePalaceSession({
      memorySetId: memorySet.id,
      memorySetVersion: memorySet.version,
      mode,
      activeIndex,
      recallOrder: recallOrder.length ? recallOrder : memorySet.items.map((item) => item.id),
      feedback,
      score: recalledFirstTry,
      clientAttemptId,
      startedAt,
      startedAtMs,
      questionStartedAtMs,
      responses,
      savedAt: new Date().toISOString(),
    }, sessionScope);
  }, [
    sessionScope, browseOnly, hasSavedAttempt, sessionHydrationKey, activeIndex, recallOrder,
    feedback, clientAttemptId, memorySet, mode, questionStartedAtMs, recalledFirstTry,
    responses, startedAt, startedAtMs,
  ]);

  const startRecall = useCallback(() => {
    if (!memorySet || browseOnly) return;
    checkingAnswerRef.current = false;
    advancingRef.current = false;
    setIsFinishing(false);
    setMode('recall');
    setActiveIndex(0);
    setRecallOrder(memorySet.items.map((item) => item.id));
    setAnswer('');
    setFeedback(null);
    setClientAttemptId(Crypto.randomUUID());
    setStartedAt(new Date().toISOString());
    setStartedAtMs(Date.now());
    setQuestionStartedAtMs(Date.now());
    setResponses([]);
    setLastPayload(null);
    setHasRestoredSession(false);
    resetAttempt();
  }, [memorySet, browseOnly, resetAttempt]);

  return {
    mode, setMode, activeIndex, setActiveIndex, recallOrder, setRecallOrder, answer, setAnswer,
    feedback, setFeedback, questionHintCount, setQuestionHintCount, clientAttemptId, startedAt,
    startedAtMs, questionStartedAtMs, setQuestionStartedAtMs, responses, setResponses,
    recalledFirstTry, checkingAnswerRef, advancingRef, lastPayload, setLastPayload,
    hasRestoredSession, setHasRestoredSession, isFinishing, setIsFinishing,
    isSessionReady: isReadyForCurrentRoute,
    recoveryFailed: hydratedSessionRef.current === sessionHydrationKey && recoveryFailed,
    startRecall,
  };
}
