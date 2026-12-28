import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseWordRoomDraft, type WordRoomDraft } from '../utils/wordRoomDraft';
import { createWordRoomWriteQueue } from '../utils/wordRoomWriteQueue';

const queue = createWordRoomWriteQueue();
const keyFor = (userId: string, courseId: string, unitId: string, sceneId: string) =>
  `memopal:word-room-draft:${[userId, courseId, unitId, sceneId].map(encodeURIComponent).join(':')}`;

export function wordRoomDraftStore(userId: string, courseId: string, unitId: string, sceneId: string) {
  const key = keyFor(userId, courseId, unitId, sceneId);
  return {
    async read() {
      await queue.wait(key);
      return parseWordRoomDraft(await AsyncStorage.getItem(key));
    },
    write: (draft: WordRoomDraft) => queue.enqueue(key, () => AsyncStorage.setItem(key, JSON.stringify(draft))),
    clear: () => queue.enqueue(key, () => AsyncStorage.removeItem(key)),
  };
}
