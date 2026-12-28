import type { PersonalWordCursor, SavePersonalWordCursor } from '../api/personalStudy.api';

export type PersonalWordPosition = Omit<SavePersonalWordCursor, 'expectedVersion'>;
export type PersonalWordSyncStatus = 'idle' | 'saving' | 'error' | 'conflict';

/** Serialize writes, retaining an uncertain request exactly until its result is known. */
export function createPersonalWordCursorWriter(initialVersion: number,
  save: (input: SavePersonalWordCursor) => Promise<PersonalWordCursor>,
  onStatus: (status: PersonalWordSyncStatus) => void) {
  let version = initialVersion;
  let pending: SavePersonalWordCursor | undefined;
  let latest: PersonalWordPosition | undefined;
  let running = false;
  let stopped = false;
  let blocked: 'error' | 'conflict' | undefined;

  async function drain() {
    if (running || stopped || blocked) return;
    running = true;
    try {
      while (!stopped && (pending || latest)) {
        if (!pending && latest) { pending = { ...latest, expectedVersion: version }; latest = undefined; }
        const request = pending!;
        onStatus('saving');
        try {
          const result = await save(request);
          if (stopped) return;
          version = result.version;
          pending = undefined;
        } catch (error) {
          if (stopped) return;
          blocked = (error as { response?: { status?: number } })?.response?.status === 409 ? 'conflict' : 'error';
          onStatus(blocked);
          return;
        }
      }
      if (!stopped) onStatus('idle');
    } finally { running = false; }
  }
  return {
    update(position: PersonalWordPosition) { if (!stopped) { latest = { ...position }; void drain(); } },
    retry() { if (blocked === 'error' && !stopped) { blocked = undefined; void drain(); } },
    dispose() { stopped = true; latest = undefined; },
  };
}
