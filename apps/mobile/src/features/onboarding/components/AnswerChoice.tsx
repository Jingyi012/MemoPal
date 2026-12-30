import { AppText as Text } from '@/components/ui/AppText';
import { Check, X } from '@/core/icons/lucide';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useTranslation } from '@/core/i18n/useTranslation';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Word } from '../types/guestStarter.types';
import { answerTokens } from '../utils/answerTokens';
import { GuestWordArt } from './GuestStarterArt';

export function AnswerChoice({ word, language, label, size, result, disabled, onPress, grid }: {
  word: Word; language: string; label: string; size?: number; result?: boolean; disabled: boolean; onPress: () => void; grid?: boolean;
}) {
  const { theme, styles } = useStyles();
  const { t } = useTranslation('onboarding');
  const Icon = result ? Check : X;
  return <Pressable accessibilityRole="button" accessibilityLabel={result === undefined ? label :
    label + ' · ' + t(result ? 'guestCorrect' : 'guestIncorrect')} disabled={disabled} onPress={onPress}
    android_ripple={{ color: theme.mintTint }} style={[styles.base, grid && styles.grid, result === true && styles.success,
      result === false && styles.retry]}>
    {size ? <GuestWordArt word={word} language={word.languageCode ?? language} size={size} showFallback={false} /> : null}
    <View style={styles.phrase} accessible={false}>
      {answerTokens(label).map((token, index) =>
        <Text key={index} style={styles.label}>{token}</Text>)}
    </View>
    {result !== undefined && <View style={[styles.icon, { backgroundColor: result ? theme.successText : theme.berryDeep }]}>
      <Icon size={appIconSizes.medium} color={theme.paper} />
    </View>}
  </Pressable>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  base: { minHeight: 54, paddingVertical: appSpacing.sm, paddingHorizontal: appSpacing.xl, justifyContent: 'center', alignItems: 'center',
    backgroundColor: theme.paper, borderColor: theme.line, borderWidth: 1, borderBottomWidth: 3, borderRadius: appRadii.largeControl },
  grid: { flexGrow: 1, flexBasis: '45%', minWidth: '44%' },
  success: { backgroundColor: theme.successTint, borderColor: theme.successText },
  retry: { backgroundColor: theme.berryTint, borderColor: theme.berryDeep },
  icon: { position: 'absolute', right: 5, top: 5, alignItems: 'center', justifyContent: 'center', width: 22, height: 22, borderRadius: appRadii.pill },
  phrase: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: appSpacing.fine },
  label: { ...appTextStyles.figmaLabel, maxWidth: '100%', textAlign: 'center', color: theme.ink },
}));
