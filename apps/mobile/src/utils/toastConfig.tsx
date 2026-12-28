import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { AlertCircle, CheckCircle2, Info, type LucideIcon } from '@/core/icons';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { typography } from '@/theme/typography';
import { ToastConfig } from 'react-native-toast-message';
import { useColorScheme } from 'nativewind';
import { memopalThemes, type MemoPalTheme } from '@/theme/memopalTheme';

type ToastVariant = 'success' | 'error' | 'info';

type VariantStyle = {
  Icon: LucideIcon;
  iconColor: string;
  iconBackground: string;
  borderColor: string;
  accentColor: string;
  titleColor: string;
  messageColor: string;
};

function getVariantStyle(variant: ToastVariant, theme: MemoPalTheme): VariantStyle {
  if (variant === 'success') {
    return {
      Icon: CheckCircle2,
      iconColor: theme.successText,
      iconBackground: theme.mintTint,
      borderColor: theme.mintLine,
      accentColor: theme.grass,
      titleColor: theme.ink,
      messageColor: theme.inkSoft,
    };
  }

  if (variant === 'error') {
    return {
      Icon: AlertCircle,
      iconColor: theme.berryDeep,
      iconBackground: theme.berryTint,
      borderColor: theme.berryLine,
      accentColor: theme.berryDeep,
      titleColor: theme.ink,
      messageColor: theme.inkSoft,
    };
  }

  return {
    Icon: Info,
    iconColor: theme.link,
    iconBackground: theme.skyTint,
    borderColor: theme.skyLine,
    accentColor: theme.sky,
    titleColor: theme.ink,
    messageColor: theme.inkSoft,
  };
}

function ToastCard({
  variant,
  text1,
  text2,
}: {
  variant: ToastVariant;
  text1?: string;
  text2?: string;
}) {
  const { colorScheme } = useColorScheme();
  const palette = memopalThemes[colorScheme ?? 'light'];
  const variantStyle = getVariantStyle(variant, palette);
  const Icon = variantStyle.Icon;

  return (
    <View style={[styles.container, { backgroundColor: palette.paper, borderColor: variantStyle.borderColor }]}>
      <View style={[styles.accent, { backgroundColor: variantStyle.accentColor }]} />
      <View style={[styles.iconChip, { backgroundColor: variantStyle.iconBackground }]}>
        <Icon size={appIconSizes.xlarge} color={variantStyle.iconColor} />
      </View>

      <View style={styles.textWrap}>
        <Text numberOfLines={2} style={[styles.title, { color: variantStyle.titleColor }]}>
          {text1 ?? (variant === 'error' ? 'Something went wrong' : 'Update')}
        </Text>
        {text2 ? (
          <Text numberOfLines={3} style={[styles.message, { color: variantStyle.messageColor }]}>
            {text2}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export const toastConfig: ToastConfig = {
  success: ({ text1, text2 }) => <ToastCard variant="success" text1={text1} text2={text2} />,
  error: ({ text1, text2 }) => <ToastCard variant="error" text1={text1} text2={text2} />,
  info: ({ text1, text2 }) => <ToastCard variant="info" text1={text1} text2={text2} />,
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'center',
    width: '92%',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: appRadii.card,
    borderWidth: 1,
    paddingVertical: appSpacing.md,
    paddingHorizontal: appSpacing.md,
    boxShadow: '0px 4px 12px rgba(15, 23, 42, 0.12)',
  },
  accent: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: appRadii.pill,
    marginRight: 10,
  },
  iconChip: {
    width: 34,
    height: 34,
    borderRadius: appRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    fontFamily: typography.bodyBold,
    fontSize: appTextStyles.figmaBody.fontSize,
    lineHeight: appTextStyles.figmaBody.lineHeight,
  },
  message: {
    fontFamily: typography.bodySemibold,
    marginTop: appSpacing.micro,
    fontSize: appTextStyles.small.fontSize,
    lineHeight: appTextStyles.small.lineHeight,
  },
});
