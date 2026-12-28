import type { RoomPractice } from '../../onboarding/utils/guestStarter';
import type { GuestRecallResult } from '../../onboarding/utils/guestStarterSave';
import type { Word } from '../../onboarding/types/guestStarter.types';
import { displayStarterRoom } from '../../palace-scenes/utils/roomAssociation.ts';

export type RecallPlace = { word: Word; language: string; place: string; missed: boolean };

export function recallPlaces(starter: RoomPractice, placements: Readonly<Record<string, string>>,
  recall: GuestRecallResult, language: string): RecallPlace[] {
  const room = displayStarterRoom(starter.room, language);
  const missed = new Set(recall.responses.filter(item => !item.isCorrect).map(item => item.wordId));
  return starter.lesson.words.flatMap(word => {
    const spot = room.spots.find(item => item.id === placements[word.id]);
    return spot ? [{ word, place: spot.name, language: word.languageCode ?? starter.course.language, missed: missed.has(word.id) }] : [];
  });
}
