import type { Auditable } from '@/core/types/general';

export type PracticeResponseInput = {
  memoryItemId: string;
  isCorrect: boolean;
  attemptCount: number;
  responseMs: number;
  hintCount?: number;
};

export type PracticeAttemptInput = {
  clientAttemptId: string;
  memorySetId: string;
  mode: 'recall' | 'rehearsal';
  startedAt: string;
  durationMs: number;
  responses: PracticeResponseInput[];
};

export type PracticeResponse = Auditable & PracticeResponseInput & { id: string };

export type PracticeAttempt = Auditable & {
  id: string;
  clientAttemptId: string;
  memorySetId: string;
  techniqueKey: 'palace' | 'number-peg';
  mode: 'recall' | 'rehearsal';
  startedAt: string;
  completedAt: string;
  durationMs: number;
  correctCount: number;
  firstAttemptCorrectCount: number;
  totalCount: number;
  nextReviewAt?: string | null;
  xpEarned: number;
  xpSourceType?: 'memory_learned' | 'due_review_completed' | 'extra_practice_completed' | null;
  totalXp: number;
  previousLevel: number;
  currentLevel: number;
  responses: PracticeResponse[];
};

export type DueMemoryReview = Auditable & {
  id: string;
  memorySetId: string;
  courseId?: string | null;
  courseIsPublic?: boolean;
  objectiveId?: string | null;
  assessmentId?: string | null;
  memorySetTitle: string;
  techniqueKey: 'palace' | 'number-peg';
  palaceSceneId?: string | null;
  memorySetStatus?: 'draft' | 'ready' | 'active' | 'archived' | null;
  memoryItemId: string;
  itemPosition: number;
  prompt: string;
  dueAt: string;
  intervalDays: number;
  reviewCount: number;
  lastResultCorrect: boolean;
};

export type PracticeActivityDay = {
  date: string;
  sessions: number;
};

export type PracticeActivityKind = 'lesson' | 'practice' | 'review';
export type PracticeActivity = { completedAt: string; durationMs: number | null; kind?: PracticeActivityKind };

export type PracticeStats = {
  sessionsCompleted: number;
  wordsLearned: number;
  firstAttemptRecallPercent: number;
  weeklyActivity: PracticeActivityDay[];
};

export type MemoryItemReviewProgress = {
  memoryItemId: string;
  recallSessionsCompleted: number;
  completedStages: number;
  remainingRecalls: number;
  needsRelearning: boolean;
  dueAt: string | null;
  isDue: boolean;
};

export type MemoryReviewProgress = {
  memorySetId: string;
  recallSessionsCompleted: number;
  reviewSessionsCompleted: number;
  stageIntervalsDays: number[];
  longTermItemCount: number;
  minimumRemainingRecalls: number | null;
  nextReviewAt: string | null;
  items: MemoryItemReviewProgress[];
};
