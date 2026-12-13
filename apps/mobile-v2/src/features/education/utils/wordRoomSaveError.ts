export class RoomPlacementChangedError extends Error {}

/** Describe expected failures without exposing response bodies or private content. */
export function wordRoomSaveError(error: unknown, zh: boolean) {
  if (error instanceof RoomPlacementChangedError)
    return zh ? '房间摆放已更改，请重新打开这节课后再回想。' : 'The room layout has changed. Reopen the lesson to review it.';
  const failure = error as { code?: string; response?: { status?: number } } | null;
  if (failure?.code === 'ERR_NETWORK' || failure?.code === 'ECONNABORTED' || failure?.code === 'ETIMEDOUT')
    return zh ? '无法连接服务。已放置的词语仍在，请检查网络后重试。' : 'Could not reach the service. Your placements are still here; check your connection and retry.';
  if (failure?.response?.status === 404)
    return zh ? '房间或文件夹已不可用。请刷新后重试，或选择其他房间。' : 'The room or folder is no longer available. Refresh and retry, or choose another room.';
  if (failure?.response?.status === 403)
    return zh ? '当前账号无法保存此记忆。' : 'This account cannot save this memory.';
  if (failure?.response?.status === 400 || failure?.response?.status === 409)
    return zh ? '房间或词表可能已更改。请刷新后检查，再试一次。' : 'The room or word list may have changed. Refresh, check it, and retry.';
  return zh ? '无法保存记忆，已放置的词语仍在，请重试。' : 'Could not save your memory. Your placements are still here; please retry.';
}
