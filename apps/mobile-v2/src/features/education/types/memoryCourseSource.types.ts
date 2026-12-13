export type MemoryCourseSource = {
  memorySetId: string;
  objectiveId: string;
  techniqueKey: string;
  palaceSceneId: string | null;
  reviews: readonly { studyItemId: string; memoryItemId: string; dueAt: string; reviewCount: number;
    intervalDays: number; lastResultCorrect: boolean }[];
};
