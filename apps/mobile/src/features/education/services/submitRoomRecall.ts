import type { QueryClient } from '@tanstack/react-query';
import { CURRENT_USER_KEYS } from '@/features/profile/hooks/useCurrentUser';
import { PRACTICE_KEYS } from '@/features/practice-attempts/queryKeys';
import { MILESTONE_KEYS } from '@/features/gamification/shared/hooks/useMilestones';
import type { PracticeAttempt } from '@/features/practice-attempts/types/practiceAttempt.types';
import * as Crypto from 'expo-crypto';
import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';
import type { RoomPractice } from '@/features/onboarding/utils/guestStarter';
import { buildGuestPracticeAttempt, type GuestRecallResult } from '@/features/onboarding/utils/guestStarterSave';
import { practiceAttemptApi } from '@/features/practice-attempts/api/practiceAttempt.api';

export async function submitRoomRecall(starter: RoomPractice, recall: GuestRecallResult, memory: Pick<MemorySet, 'id' | 'items'>, lockedBefore: string[]) {
  // Preserve the existing idempotency key across updates and network retries.
  const clientAttemptId = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,
    `public-room-recall:${memory.id}:${recall.startedAt}`);
  const attempt = buildGuestPracticeAttempt({ starter, recall: { ...recall, clientAttemptId } }, memory);
  const [saved] = await practiceAttemptApi.createBatch([attempt]);
  if (!saved) throw new Error('Missing review confirmation');
  return { nextReviewAt: saved.nextReviewAt, reward: recallReward(saved, lockedBefore) };
}

export function recallReward({ xpEarned, totalXp, currentLevel, previousLevel, xpSourceType }: PracticeAttempt, lockedBefore: string[]) {
  return { xpEarned, totalXp, currentLevel, previousLevel, xpSourceType, lockedBefore };
}

export type RecallReward = Awaited<ReturnType<typeof submitRoomRecall>>['reward'];

// The receipt confirms the save. A slow dashboard refresh must not hold up the celebration.
export function refreshRoomRecall(client: QueryClient, memorySetId: string) {
  for (const queryKey of [
    MILESTONE_KEYS.all, CURRENT_USER_KEYS.all, PRACTICE_KEYS.progress(memorySetId),
    PRACTICE_KEYS.history(memorySetId), PRACTICE_KEYS.due(), PRACTICE_KEYS.upcoming(),
    PRACTICE_KEYS.stats(), PRACTICE_KEYS.activity(),
  ]) void client.invalidateQueries({ queryKey });
}
