/** Order draft writes and removals for each account/course/room without blocking other drafts. */
export function createWordRoomWriteQueue() {
  const pendingByKey = new Map<string, Promise<void>>();
  return {
    enqueue(key: string, action: () => Promise<void>) {
      const pending = (pendingByKey.get(key) ?? Promise.resolve()).catch(() => {}).then(action);
      pendingByKey.set(key, pending);
      void pending.finally(() => { if (pendingByKey.get(key) === pending) pendingByKey.delete(key); }).catch(() => {});
      return pending;
    },
    async wait(key: string) {
      await (pendingByKey.get(key) ?? Promise.resolve()).catch(() => {});
    },
  };
}
