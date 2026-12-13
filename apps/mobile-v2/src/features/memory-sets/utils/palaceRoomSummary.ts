import type { PalaceRoomSummary } from '../api/memorySet.api';

export function latestPalaceRoomSummary(summaries: readonly PalaceRoomSummary[] | undefined): PalaceRoomSummary | undefined {
  return summaries?.reduce<PalaceRoomSummary | undefined>((latest, room) =>
    !latest || room.latestUpdatedAt > latest.latestUpdatedAt ||
      (room.latestUpdatedAt === latest.latestUpdatedAt && room.latestMemoryId > latest.latestMemoryId) ? room : latest, undefined);
}
