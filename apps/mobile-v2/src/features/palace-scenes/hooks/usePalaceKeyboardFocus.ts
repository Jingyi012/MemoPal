import type { AppTextInputRef } from '@/components/ui/AppTextInput';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Keyboard, type ScrollView } from 'react-native';

export function usePalaceKeyboardFocus() {
  const scrollRef = useRef<ScrollView>(null);
  const scrollOffsetRef = useRef(0);
  const focusedInputRef = useRef<AppTextInputRef | null>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [keyboardInset, setKeyboardInset] = useState(0);

  const keepFocusedInputVisible = useCallback(() => {
    if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = setTimeout(() => {
      const input = focusedInputRef.current;
      const scrollView = scrollRef.current;
      if (!input || !scrollView) return;

      scrollView.getNativeScrollRef()?.measureInWindow((_scrollX, scrollY, _scrollWidth, scrollHeight) => {
        input.measureInWindow((_inputX, inputY, _inputWidth, inputHeight) => {
          const keyboardTop = Keyboard.metrics()?.screenY ?? scrollY + scrollHeight;
          const visibleBottom = Math.min(scrollY + scrollHeight, keyboardTop) - 16;
          const overlap = inputY + inputHeight - visibleBottom;
          if (overlap > 0) scrollView.scrollTo({ y: scrollOffsetRef.current + overlap, animated: true });
        });
      });
    }, 80);
  }, []);

  const handleInputFocus = useCallback((input: AppTextInputRef | null) => {
    focusedInputRef.current = input;
    keepFocusedInputVisible();
  }, [keepFocusedInputVisible]);

  useEffect(() => {
    const showSubscription = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardInset(event.endCoordinates.height);
      keepFocusedInputVisible();
    });
    const hideSubscription = Keyboard.addListener('keyboardDidHide', () => setKeyboardInset(0));

    return () => {
      showSubscription.remove();
      hideSubscription.remove();
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, [keepFocusedInputVisible]);

  return { scrollRef, scrollOffsetRef, keyboardInset, handleInputFocus };
}
