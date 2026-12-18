import { useEffect, useState } from 'react';
import { canRetainDraft } from '@/core/network/queryNotice';

export function useActiveDraft(identity: string, ready: boolean, ...errors: unknown[]) {
  const [opened, setOpened] = useState<string>();
  const retain = canRetainDraft(opened === identity, errors);
  useEffect(() => {
    if (ready) setOpened(identity);
    else if (!retain) setOpened(undefined);
  }, [identity, ready, retain]);
  return retain;
}
