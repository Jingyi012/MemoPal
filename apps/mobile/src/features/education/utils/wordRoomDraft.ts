export type WordRoomDraft = {
  revision: string;
  placements: Record<string, string>;
  associations: Record<string, string>;
  clientCreateId?: string;
  requestFingerprint?: string;
};

/** Persist the create identity before the request so an interrupted save can be retried safely. */
export async function saveWithRecoverableWordRoomIdentity<T>(draft: WordRoomDraft & { clientCreateId: string; requestFingerprint: string },
  store: { write: (value: WordRoomDraft) => Promise<void> }, isCurrent: () => boolean, submit: () => Promise<T>): Promise<T | undefined> {
  await store.write(draft);
  if (!isCurrent()) return undefined;
  return submit();
}

export function parseWordRoomDraft(raw: string | null): WordRoomDraft | null {
  try {
    const value: unknown = JSON.parse(raw ?? 'null');
    if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
    const draft = value as Record<string, unknown>;
    if (typeof draft.revision !== 'string' || draft.revision.length > 120000 ||
      !draft.placements || typeof draft.placements !== 'object' || Array.isArray(draft.placements) ||
      !draft.associations || typeof draft.associations !== 'object' || Array.isArray(draft.associations) ||
      (draft.clientCreateId !== undefined && (typeof draft.clientCreateId !== 'string' || !draft.clientCreateId || draft.clientCreateId.length > 120 || typeof draft.requestFingerprint !== 'string' || !/^[a-f\d]{64}$/i.test(draft.requestFingerprint))) ||
      (draft.clientCreateId === undefined && draft.requestFingerprint !== undefined)) return null;
    const placements = draft.placements as Record<string, unknown>;
    const associations = draft.associations as Record<string, unknown>;
    const keys = Object.keys(placements);
    if (!keys.length || keys.length > 50 || Object.keys(associations).length !== keys.length ||
      keys.some(key => typeof placements[key] !== 'string' || !placements[key] || typeof associations[key] !== 'string' || !associations[key])) return null;
    if (new Set(Object.values(placements)).size !== keys.length) return null;
    return { revision: draft.revision, placements: placements as Record<string, string>, associations: associations as Record<string, string>, clientCreateId: draft.clientCreateId as string | undefined, requestFingerprint: draft.requestFingerprint as string | undefined };
  } catch { return null; }
}
