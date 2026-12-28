import { createContext, forwardRef, useContext } from 'react';
import { Platform, StyleSheet, Text as NativeText, type TextProps } from 'react-native';
import { cssInterop, useColorScheme } from 'nativewind';
import { appFontWeights, appTextStyles, isAppFontFamily } from '@/theme/designSystem';
import { memopalThemes } from '@/theme/memopalTheme';

const TextAncestor = createContext(false);

/** Default body face and ink; nested text keeps its parent's formatting. */
export const AppText = forwardRef<NativeText, TextProps>(function AppText({ style, ...props }, ref) {
  const nested = useContext(TextAncestor);
  const { colorScheme } = useColorScheme();
  const theme = memopalThemes[colorScheme ?? 'light'];
  const resolved = StyleSheet.flatten(style);
  const family = resolved?.fontFamily;
  const weight = family && isAppFontFamily(family) ? appFontWeights[family] : undefined;
  return <TextAncestor.Provider value={true}>
    <NativeText ref={ref} {...props} style={[
      !nested && { fontFamily: appTextStyles.figmaBody.fontFamily, fontSize: appTextStyles.figmaBody.fontSize, lineHeight: resolved?.fontSize == null ? appTextStyles.figmaBody.lineHeight : undefined, color: theme.ink },
      weight && (Platform.OS === 'web' || (weight !== '800' && weight !== '900')) && { fontWeight: weight },
      style,
    ]} />
  </TextAncestor.Provider>;
});

cssInterop(AppText, { className: 'style' });
