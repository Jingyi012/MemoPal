import type { MemorySet } from '../../memory-sets/types/memorySet.types.ts';
import { restoreRecallQueue } from '../../practice-attempts/utils/recallRound.ts';
import type { PalaceSessionSnapshot } from '../services/palaceSessionRecovery';

export type PalaceMemorySessionMode = 'walk' | 'list' | 'recall';

type RestoredPalaceSession = {
  mode: PalaceMemorySessionMode;
  activeIndex: number;
  recallOrder: string[];
  feedback: 'correct' | 'wrong' | null;
  clientAttemptId: string;
  startedAt: string;
  startedAtMs: number;
  questionStartedAtMs: number;
  responses: PalaceSessionSnapshot['responses'];
};

export type PalaceSessionRestore =
  | { kind: 'fresh'; mode: PalaceMemorySessionMode; recallOrder: string[] }
  | { kind: 'restored'; session: RestoredPalaceSession };

export function resolvePalaceSessionRestore(
  memorySet: MemorySet,
  snapshot: PalaceSessionSnapshot | null,
  { startInRecall }: { startInRecall: boolean },
): PalaceSessionRestore {
  const fresh = (mode: PalaceMemorySessionMode = startInRecall ? 'recall' : 'walk'): PalaceSessionRestore => ({
    kind: 'fresh',
    mode,
    recallOrder: [],
  });

  if (!snapshot || snapshot.memorySetVersion !== memorySet.version) return fresh();

  const recallOrder = restoreRecallQueue(memorySet.items, snapshot.recallOrder);
  const itemCount = snapshot.mode === 'recall' ? recallOrder.length : memorySet.items.length;
  if (snapshot.activeIndex >= itemCount) return fresh();
  if (startInRecall && snapshot.mode !== 'recall') return fresh('recall');

  return {
    kind: 'restored',
    session: {
      mode: snapshot.mode === 'browse' ? 'walk' : snapshot.mode,
      activeIndex: snapshot.activeIndex,
      recallOrder,
      feedback: snapshot.feedback ?? null,
      clientAttemptId: snapshot.clientAttemptId,
      startedAt: snapshot.startedAt,
      startedAtMs: snapshot.startedAtMs,
      questionStartedAtMs: snapshot.questionStartedAtMs,
      responses: snapshot.responses,
    },
  };
}
