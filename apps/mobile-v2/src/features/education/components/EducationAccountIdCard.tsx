import { AppText as Text } from '@/components/ui/AppText';
import {appSpacing, appRadii, appTextStyles} from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { MemoButton } from '@/components/ui/MemoPage';
import { useEducationCopy } from '@/features/education/i18n';
import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

type CopyState = 'copied' | 'error' | null;

export function EducationAccountIdCard({ accountId }: Readonly<{ accountId: string }>) {
  const copy = useEducationCopy();
  const { styles } = useStyles();
  const [copyState, setCopyState] = useState<CopyState>(null);

  const copyAccountId = async () => {
    try {
      await Clipboard.setStringAsync(accountId);
      setCopyState('copied');
    } catch {
      setCopyState('error');
    }
  };

  return <View style={styles.card}>
    <View style={styles.content}>
      <Text accessibilityRole="header" style={styles.title}>{copy.accountIdTitle}</Text>
      <Text style={styles.accountId} selectable>{accountId}</Text>
      <Text style={styles.description}>{copy.accountIdDescription}</Text>
      {copyState === 'error' ? <Text accessibilityRole="alert" style={styles.error}>{copy.accountIdCopyError}</Text> : null}
    </View>
    <MemoButton secondary onPress={() => void copyAccountId()} label={copyState === 'copied' ? copy.accountIdCopied : copy.copyAccountId} />
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  card: { backgroundColor: theme.mintTint, borderRadius: appRadii.card, gap: appSpacing.compact, padding: appSpacing.comfortable },
  content: { gap: appSpacing.fine },
  title: { color: theme.link, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  accountId: { color: theme.ink, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
  description: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
  error: { color: theme.berryDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
}));
