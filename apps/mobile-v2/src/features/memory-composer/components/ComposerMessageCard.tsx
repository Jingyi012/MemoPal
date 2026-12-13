import { AppText } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { StyleSheet, View } from 'react-native';

export function ComposerMessageCard({ message }: { message: string }) {
  const { styles } = useStyles();

  return (
    <View style={styles.card}>
      <AppText style={styles.message}>{message}</AppText>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  card: {
    marginTop: appSpacing.mdPlus,
    borderRadius: appRadii.control,
    borderWidth: 1.5,
    borderColor: theme.berryLine,
    backgroundColor: theme.berryTint,
    padding: appSpacing.mdTight,
  },
  message: {
    color: theme.berryDeep,
    fontFamily: typography.bodyBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    textAlign: 'center',
  },
}));
