export type Spot = { id: string; name: string; x: number; y: number; story: string };
export type Room = { id: string; name: string; imageUrl: string; aspectRatio: number; spots: Spot[]; palaceSceneId: string };
export type Word = { id: string; name: string; meaning: string; image?: string; languageCode?: string | null };
export type Activity = { kind: 'listen' | 'speak' | 'spell' | 'write' | 'picture' | 'meaning'; wordId: string; options?: string[]; letters?: string[] };

export type GuestStarterCatalog = {
  rules: { recallQuestions: number };
  rooms: Room[];
  courses: {
    id: string;
    subjectId: string;
    difficultyId: string;
    language: string;
    units: { lessons: { id: string; title: string; roomId: string; words: Word[]; activities: Activity[] }[] }[];
  }[];
};
