import { useMutation, useQuery } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { estimateStudyCourseGeneration, generateStudyCourseDraft, recoverStudyCourseGeneration, type EducationCourseAiInput, type StudyCourseGenerationResult } from '../api/educationCourseDraft.api';
import { clearEducationCourseGenerationRecovery, getEducationCourseGenerationRecovery, saveEducationCourseGenerationRecovery, type EducationCourseGenerationRecovery } from '../services/educationCourseGenerationRecovery.service';

const source = 'word-import';

export function useWordListGeneration(userId: string, input: EducationCourseAiInput | null) {
  const [recovery, setRecovery] = useState<EducationCourseGenerationRecovery | null>(null);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const [recoveryError, setRecoveryError] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [working, setWorking] = useState(false);
  const [requestError, setRequestError] = useState(false);
  const [result, setResult] = useState<{ input: EducationCourseAiInput; value: StudyCourseGenerationResult } | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    let active = true;
    getEducationCourseGenerationRecovery(userId, source).then(value => { if (active) setRecovery(value); })
      .catch(() => { if (active) setRecoveryError(true); })
      .finally(() => { if (active) setRecoveryReady(true); });
    return () => { active = false; };
  }, [userId]);
  const estimate = useQuery({ queryKey: ['word-import-generation-estimate', userId, input],
    queryFn: () => estimateStudyCourseGeneration(input!), enabled: !!input && !recovery });
  const mutation = useMutation({ retry: false, mutationFn: async (pending: EducationCourseGenerationRecovery) => {
    const value = await generateStudyCourseDraft(pending.requestId, pending.maxCredits, pending.input);
    return { input: pending.input, value };
  }, onSuccess: value => { if (value.value.output) setResult(value); } });
  const begin = async () => {
    if (lock.current || recovery || !input || !estimate.data?.available || recoveryError) return;
    lock.current = true;
    setWorking(true);
    setRequestError(false);
    try {
      const pending = { requestId: `course-${Crypto.randomUUID()}`, input, createdAt: Date.now(), maxCredits: estimate.data.maxCredits };
      await saveEducationCourseGenerationRecovery(userId, pending, source);
      setRecovery(pending);
      await mutation.mutateAsync(pending);
    } catch (error) {
      setRequestError(true);
      throw error;
    } finally { lock.current = false; setWorking(false); }
  };
  const recover = async () => {
    if (!recovery || lock.current) return;
    lock.current = true;
    setRecovering(true); setWorking(true); setRequestError(false);
    try {
      const value = await recoverStudyCourseGeneration(recovery.requestId);
      if (value.output) setResult({ input: recovery.input, value });
      else setRequestError(true);
    } catch (error) { setRequestError(true); throw error; }
    finally { lock.current = false; setRecovering(false); setWorking(false); }
  };
  const clear = async () => {
    await clearEducationCourseGenerationRecovery(userId, source);
    setRecovery(null);
    setResult(null);
  };
  const retry = async () => {
    if (!recovery || lock.current) return;
    lock.current = true;
    setWorking(true);
    setRequestError(false);
    try { await mutation.mutateAsync(recovery); } catch (error) { setRequestError(true); throw error; } finally { lock.current = false; setWorking(false); }
  };
  return { defer: () => { setRecovery(null); setResult(null); setRequestError(false); }, estimate, begin, recover, retry, clear, recovery, recoveryReady, recoveryError, recovering, working, requestError, result, mutation };
}
