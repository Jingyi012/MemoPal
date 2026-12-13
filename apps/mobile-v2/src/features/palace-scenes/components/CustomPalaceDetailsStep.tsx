import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import { MemoButton } from '@/components/ui/MemoPage';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from '@/core/i18n/useTranslation';

type CustomPalaceDetailsStepProps = {
  name: string;
  description: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onContinue: () => void;
};

export function CustomPalaceDetailsStep({ name, description, onNameChange, onDescriptionChange, onContinue }: CustomPalaceDetailsStepProps) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('palace');

  return (
    <View style={styles.panel}>
      <Text accessibilityRole="header" style={styles.panelTitle}>{t('namePalace')}</Text>
      <TextInput
        accessibilityLabel={t('namePalace')}
        value={name}
        onChangeText={onNameChange}
        maxLength={200}
        placeholder={t('customNamePlaceholder')}
        placeholderTextColor={theme.inkSoft}
        selectionColor={theme.violetDeep}
        cursorColor={theme.violetDeep}
        style={styles.input}
      />
      <Text style={styles.label}>
        {t('shortDescription')} <Text style={styles.optional}>{t('optional')}</Text>
      </Text>
      <TextInput
        accessibilityLabel={t('shortDescription')}
        value={description}
        onChangeText={onDescriptionChange}
        maxLength={1000}
        multiline
        placeholder={t('familiarPrompt')}
        placeholderTextColor={theme.inkSoft}
        selectionColor={theme.violetDeep}
        cursorColor={theme.violetDeep}
        style={styles.descriptionInput}
      />
      <View style={styles.nextButton}>
        <MemoButton disabled={!name.trim()} label={t('continue')} onPress={onContinue} />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  panel: { marginTop: appSpacing.xs },
  panelTitle: {
    color: theme.ink,
    ...appTextStyles.sectionTitle,
    marginTop: appSpacing.md,
    marginBottom: appSpacing.sm,
  },
  label: {
    color: theme.ink,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.small.fontSize,
    marginTop: appSpacing.lgPlus,
    marginBottom: appSpacing.sm,
  },
  optional: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize },
  input: {
    minHeight: 52,
    borderRadius: appRadii.control,
    borderWidth: 2,
    borderColor: theme.line,
    backgroundColor: theme.paper,
    paddingHorizontal: appSpacing.comfortable,
    color: theme.ink,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaLabel.fontSize,
  },
  descriptionInput: { minHeight: 76, paddingTop: appSpacing.md, textAlignVertical: 'top' },
  nextButton: { marginTop: appSpacing.lg },
}));
