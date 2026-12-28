import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';

export function useRecallKeyboardLayout(enabled: boolean, layoutRevision: string) {
  const scrollRef = useRef<ScrollView | null>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [keyboardOverlay, setKeyboardOverlay] = useState(0);

  const scrollInputIntoView = useCallback(() => {
    const scrollView = scrollRef.current;
    if (scrollView) requestAnimationFrame(() => scrollView.scrollToEnd({ animated: true }));
  }, []);

  const queueInputScroll = useCallback(() => {
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(() => {
      scrollTimer.current = null;
      scrollInputIntoView();
    }, 80);
  }, [scrollInputIntoView]);

  const syncKeyboardLayout = useCallback((screenY: number, height: number) => {
    setKeyboardInset(height);
    const scrollView = scrollRef.current;
    if (!scrollView) return;
    requestAnimationFrame(() => {
      (scrollView as unknown as View).measureInWindow(
        (_x: number, y: number, _width: number, viewHeight: number) => {
          setKeyboardOverlay(Math.max(0, y + viewHeight - screenY));
        }
      );
    });
  }, []);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (event) => {
      syncKeyboardLayout(event.endCoordinates.screenY, event.endCoordinates.height);
      queueInputScroll();
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardInset(0);
      setKeyboardOverlay(0);
    });
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
      if (scrollTimer.current) clearTimeout(scrollTimer.current);
    };
  }, [queueInputScroll, syncKeyboardLayout]);

  useEffect(() => {
    if (enabled && keyboardInset > 0) queueInputScroll();
  }, [enabled, keyboardInset, keyboardOverlay, layoutRevision, queueInputScroll]);

  return {
    recallScrollRef: scrollRef,
    recallKeyboardInset: keyboardInset,
    recallKeyboardOverlay: keyboardOverlay,
    queueRecallInputScroll: queueInputScroll,
  };
}
