import { useEffect, useRef, useState } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';

export type ScrollPage = { cursor: string | number; next: () => void };

// A short or filtered list can reach the end before the first scroll gesture.
export function useScrollPaging(page?: ScrollPage) {
  const [height, setHeight] = useState(0);
  const [content, setContent] = useState(0);
  const [nearEnd, setNearEnd] = useState(false);
  const offset = useRef(0);
  const requested = useRef<ScrollPage['cursor'] | undefined>(undefined);
  useEffect(() => {
    if (!height || !content || content - height - offset.current > 160) {
      requested.current = undefined;
      return;
    }
    if (!page) {
      requested.current = undefined;
      return;
    }
    if (requested.current === page.cursor) return;
    requested.current = page.cursor;
    page.next();
  }, [content, height, nearEnd, page]);

  return {
    onLayout: (e: { nativeEvent: { layout: { height: number } } }) => setHeight(e.nativeEvent.layout.height),
    onContentSizeChange: (_width: number, h: number) => setContent(h),
    scrollEventThrottle: 100,
    onScroll: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      offset.current = Math.max(0, nativeEvent.contentOffset.y);
      setNearEnd(nativeEvent.contentSize.height - nativeEvent.layoutMeasurement.height - offset.current <= 160);
    },
  };
}
