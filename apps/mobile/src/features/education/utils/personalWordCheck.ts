import type { EducationGuidedCheckResult, EducationGuidedLearningSession } from '../types/educationPractice.types';

export type PendingPersonalWordCheck = {
  sessionId: string; questionId: string; requestId: string; expectedVersion: number; text: string;
};

export class PersonalWordAnswerRejected extends Error {
  readonly code = 'answer-rejected';
  constructor() { super('Answer was rejected'); }
}
export class PersonalWordContentChanged extends Error {
  readonly code = 'learning-content-changed';
  constructor(message = 'Learning session changed') { super(message); }
}
export class PersonalWordPendingUnreadable extends Error {
  readonly code = 'pending-answer-unreadable';
  constructor() { super('Saved answer unavailable'); }
}

export function parsePendingPersonalWordCheck(raw: string | null): PendingPersonalWordCheck | null {
  if (raw === null) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
    const pending = value as Partial<PendingPersonalWordCheck>;
    if (typeof pending.sessionId !== 'string' || !pending.sessionId || typeof pending.questionId !== 'string' || !pending.questionId ||
        typeof pending.requestId !== 'string' || !pending.requestId || pending.requestId.length > 100 ||
        !Number.isInteger(pending.expectedVersion) || pending.expectedVersion! < 1 || typeof pending.text !== 'string') throw new Error();
    return pending as PendingPersonalWordCheck;
  } catch { throw new PersonalWordPendingUnreadable(); }
}

/** Persist a check before sending it, and replay an uncertain result before accepting another answer. */
export async function checkPersonalWordAnswer(input: { courseId: string; assessmentId: string; questionId: string; text: string; objectiveId?: string; prompt?: string }, deps: {
  read: () => Promise<PendingPersonalWordCheck | null>;
  write: (pending: PendingPersonalWordCheck) => Promise<void>;
  clear: () => Promise<void>;
  start: () => Promise<EducationGuidedLearningSession>;
  refresh: (sessionId: string) => Promise<EducationGuidedLearningSession>;
  send: (pending: PendingPersonalWordCheck) => Promise<EducationGuidedCheckResult>;
  createId: () => string;
  isCurrent: () => boolean;
}): Promise<EducationGuidedCheckResult> {
  const ensureCurrent = () => { if (!deps.isCurrent()) throw new Error('Learning session changed'); };
  let session: EducationGuidedLearningSession;
  try { session = await deps.start(); }
  catch (error) {
    if ((error as { response?: { status?: number } })?.response?.status === 404) throw new PersonalWordContentChanged();
    throw error;
  }
  ensureCurrent();
  if (session.courseId !== input.courseId || session.assessmentId !== input.assessmentId ||
      !session.questions.some(item => item.question.id === input.questionId && item.question.type === 'fill-blank' && item.question.fillMode === 'text' &&
        (input.objectiveId === undefined || item.question.objectiveId === input.objectiveId) && (input.prompt === undefined || item.question.prompt === input.prompt))) {
    throw new PersonalWordContentChanged('Learning question changed');
  }
  let version = session.version;
  async function sendPending(pending: PendingPersonalWordCheck) {
    if (pending.sessionId !== session.sessionId || !session.questions.some(item => item.question.id === pending.questionId &&
      item.question.type === 'fill-blank' && item.question.fillMode === 'text')) throw new PersonalWordContentChanged();
    ensureCurrent();
    let result: EducationGuidedCheckResult;
    try {
      try { result = await deps.send(pending); }
      catch (error) {
        if ((error as { response?: { status?: number } })?.response?.status !== 409) throw error;
        const latest = await deps.refresh(session.sessionId);
        ensureCurrent();
        if (latest.courseId !== input.courseId || latest.assessmentId !== input.assessmentId) throw new PersonalWordContentChanged();
        result = await deps.send({ ...pending, expectedVersion: latest.version });
      }
    } catch (error) {
      if ((error as { response?: { status?: number } })?.response?.status !== 400) throw error;
      ensureCurrent();
      await deps.clear();
      ensureCurrent();
      throw new PersonalWordAnswerRejected();
    }
    ensureCurrent();
    await deps.clear();
    ensureCurrent();
    version = result.sessionVersion;
    return result;
  }
  const pending = await deps.read();
  ensureCurrent();
  if (pending) {
    const result = await sendPending(pending);
    if (pending.questionId === input.questionId && pending.text === input.text) return result;
  }
  const next = { sessionId: session.sessionId, questionId: input.questionId, requestId: deps.createId(), expectedVersion: version, text: input.text };
  await deps.write(next);
  ensureCurrent();
  return sendPending(next);
}
