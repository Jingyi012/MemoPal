import { useEffect, useRef, useState } from 'react';

// Only explicit start/review links bypass the map. Refetching progress or
// returning from a lesson must never reopen the lesson on this screen.
export function useCourseLaunch(key: string | null, ready: boolean, launch: () => void) {
  const [opened, setOpened] = useState<string | null>(null);
  const consumed = useRef<string | null>(null);
  useEffect(() => {
    if (!key || !ready || consumed.current === key) return;
    consumed.current = key;
    setOpened(key);
    launch();
  }, [key, ready, launch]);
  return key !== null && opened !== key;
}
