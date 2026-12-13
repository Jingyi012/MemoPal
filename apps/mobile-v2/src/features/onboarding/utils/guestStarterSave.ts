import type { MemorySet, MemorySetUpsertRequest } from '@/features/memory-sets/types/memorySet.types';
import type { PalaceScene } from '@/features/palace-scenes/types/palaceScene.types';
import type { PracticeAttemptInput } from '@/features/practice-attempts/types/practiceAttempt.types';
import type { GuestStarter } from './guestStarter';

export const GUEST_LESSON_SAVE_KEY = ['guest-lesson-save'] as const;
export const GUEST_LESSON_SAVE_PATH = '/guest-lesson-save';

export type GuestStarterSave = {
  starter: GuestStarter;
  placements: Readonly<Record<string, string>>;
  clientCreateId: string;
  recall?: GuestRecallResult & { clientAttemptId: string };
};

export type GuestRecallResult = {
  startedAt: string;
  durationMs: number;
  responses: { wordId: string; isCorrect: boolean; responseMs: number }[];
};

export function buildGuestMemoryRequest(draft: GuestStarterSave, scene: PalaceScene): MemorySetUpsertRequest {
  const { starter: { lesson, room }, placements, clientCreateId } = draft;
  if (scene.id !== room.palaceSceneId) throw new Error('The starter room could not be verified. Try saving again.');
  const usedLoci = new Set<string>();
  const palaceBindings = lesson.words.map((word, index) => {
    const spot = room.spots.find(candidate => candidate.id === placements[word.id]);
    const matches = spot ? scene.loci.filter(locus => locus.name === spot.name
      && Math.abs(locus.xPercent - spot.x * 100) <= 0.0051
      && Math.abs(locus.yPercent - spot.y * 100) <= 0.0051) : [];
    if (!spot || matches.length !== 1 || usedLoci.has(matches[0].id)) {
      throw new Error('The starter room does not match this lesson. Try again after the app and server have been updated.');
    }
    usedLoci.add(matches[0].id);
    return { itemPosition: index + 1, locusId: matches[0].id, associationText: spot.story.replaceAll('{word}', word.name), isCustomScene: false };
  });
  return {
    clientCreateId,
    title: lesson.title,
    goalType: 'custom',
    techniqueKey: 'palace',
    status: 'ready',
    visibility: 'private',
    items: lesson.words.map((word, index) => ({ position: index + 1, prompt: word.meaning, answer: word.name })),
    techniquePlan: { schemaVersion: 1, palaceSceneId: scene.id, palaceBindings, pegBindings: [] },
  };
}

export function guestCourseLanguage(locale: string) {
  switch (locale.split('-')[0]) {
    case 'zh': return 'zh-Hans';
    case 'ms': return 'ms';
    case 'en': return 'en';
    default: throw new Error('Unsupported trial language.');
  }
}

export async function saveGuestStarterDraft(
  draft: GuestStarterSave,
  scene: PalaceScene,
  createMemorySet: (request: MemorySetUpsertRequest) => Promise<MemorySet>,
  createPracticeAttempt: (request: PracticeAttemptInput) => Promise<unknown>,
): Promise<MemorySet> {
  const memorySet = await createMemorySet(buildGuestMemoryRequest(draft, scene));
  await createPracticeAttempt(buildGuestPracticeAttempt(draft, memorySet));
  return memorySet;
}

export function buildGuestPracticeAttempt(draft: {
  starter: { recallCount: number; lesson: Pick<GuestStarter['lesson'], 'words'> };
  recall?: GuestStarterSave['recall'];
}, memorySet: Pick<MemorySet, 'id' | 'items'>): PracticeAttemptInput {
  const recall = draft.recall;
  if (!recall || recall.responses.length !== draft.starter.recallCount) {
    throw new Error('The starter recall is incomplete. Finish the memory check and try again.');
  }

  const wordIds = new Set<string>();
  const responses = recall.responses.map(response => {
    if (wordIds.has(response.wordId)) throw new Error('The starter recall contains a duplicate answer.');
    wordIds.add(response.wordId);
    const wordIndex = draft.starter.lesson.words.findIndex(word => word.id === response.wordId);
    const memoryItem = memorySet.items.find(item => item.position === wordIndex + 1);
    if (wordIndex < 0 || !memoryItem) throw new Error('The saved memory does not match this starter lesson.');
    return {
      memoryItemId: memoryItem.id,
      isCorrect: response.isCorrect,
      attemptCount: 1,
      responseMs: Math.max(0, Math.trunc(response.responseMs)),
      hintCount: 0,
    };
  });

  return {
    clientAttemptId: recall.clientAttemptId,
    memorySetId: memorySet.id,
    mode: 'recall',
    startedAt: recall.startedAt,
    durationMs: Math.max(0, Math.trunc(recall.durationMs)),
    responses,
  };
}
