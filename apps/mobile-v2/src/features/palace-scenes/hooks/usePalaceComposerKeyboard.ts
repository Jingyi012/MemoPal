import type { AppTextInputRef } from '@/components/ui/AppTextInput';
import { useRef } from 'react';
import { usePalaceKeyboardFocus } from './usePalaceKeyboardFocus';

export function usePalaceComposerKeyboard() {
  const { scrollRef, scrollOffsetRef, keyboardInset, handleInputFocus } = usePalaceKeyboardFocus();
  const titleInputRef = useRef<AppTextInputRef>(null);
  const newItemInputRef = useRef<AppTextInputRef>(null);
  return { scrollRef, titleInputRef, newItemInputRef, scrollOffsetRef, keyboardInset, handleInputFocus };
}
