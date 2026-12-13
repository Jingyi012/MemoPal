import type { RefObject } from 'react';
import { StyleSheet } from 'react-native';
import { appRadii, appSpacing } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { AppTextInput, type AppTextInputRef } from './AppTextInput';

/** The same typed-answer control for course games and memory review. */
export function MemoWordAnswerInput({ value, onChange, onSubmit, onFocus, label, placeholder, disabled, inputRef, maxLength, returnKeyType }: {
  value: string; onChange: (value: string) => void; onSubmit: () => void; onFocus?: () => void;
  label: string; placeholder?: string; disabled?: boolean; inputRef?: RefObject<AppTextInputRef | null>;
  maxLength?: number; returnKeyType?: 'done' | 'next';
}) {
  const { styles } = useStyles();
  return <AppTextInput ref={inputRef} accessibilityLabel={label} placeholder={placeholder} value={value} onChangeText={onChange}
    editable={!disabled} onFocus={onFocus} autoCapitalize="none" autoCorrect={false} maxLength={maxLength}
    returnKeyType={returnKeyType ?? 'done'} submitBehavior="submit" onSubmitEditing={onSubmit} style={styles.input} />;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  input: { minHeight: 54, borderWidth: 1, borderColor: theme.line, borderRadius: appRadii.control,
    backgroundColor: theme.paper, paddingHorizontal: appSpacing.md, color: theme.ink },
}));
