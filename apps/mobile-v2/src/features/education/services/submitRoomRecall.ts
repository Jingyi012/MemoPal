import * as Crypto from 'expo-crypto';
import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';
import type { RoomPractice } from '@/features/onboarding/utils/guestStarter';
import { buildGuestPracticeAttempt, type GuestRecallResult } from '@/features/onboarding/utils/guestStarterSave';
import { practiceAttemptApi } from '@/features/practice-attempts/api/practiceAttempt.api';

export async function submitRoomRecall(starter: RoomPractice, recall: GuestRecallResult, memory: Pick<MemorySet, 'id' | 'items'>) {
  // Preserve the existing idempotency key across updates and network retries.
  const clientAttemptId = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,
    `public-room-recall:${memory.id}:${recall.startedAt}`);
  const attempt = buildGuestPracticeAttempt({ starter, recall: { ...recall, clientAttemptId } }, memory);
  const [saved] = await practiceAttemptApi.createBatch([attempt]);
  if (!saved) throw new Error('Missing review confirmation');
  const { nextReviewAt, xpEarned, currentLevel, previousLevel, xpSourceType } = saved;
  return { nextReviewAt, reward: { xpEarned, currentLevel, previousLevel, xpSourceType } };
}

export type RecallReward = Awaited<ReturnType<typeof submitRoomRecall>>['reward'];
