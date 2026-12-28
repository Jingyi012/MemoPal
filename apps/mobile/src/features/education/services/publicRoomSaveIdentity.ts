import AsyncStorage from '@react-native-async-storage/async-storage';
import { parseClientCreateIdentity, type ClientCreateIdentity } from '@/features/memory-sets/utils/clientCreateIdentity';

export function publicRoomSaveIdentity(userId: string, courseId: string, assessmentId: string) {
  const key = `memopal:public-room-save:${[userId, courseId, assessmentId].map(encodeURIComponent).join(':')}`;
  return {
    async read() {
      const raw = await AsyncStorage.getItem(key);
      const identity = parseClientCreateIdentity(raw);
      if (raw !== null && !identity) throw new Error('Could not recover the room save. Please try again.');
      return identity;
    },
    async write(identity: ClientCreateIdentity) { await AsyncStorage.setItem(key, JSON.stringify(identity)); },
  };
}
