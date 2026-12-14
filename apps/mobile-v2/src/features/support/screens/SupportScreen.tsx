import { QueryNotice } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import { appArtworkSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { AppButton } from '@/components/ui/AppButton';
import { CommonHeader } from '@/components/CommonHeader';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { useHelpFaqConfig } from '@/features/support/hooks/useHelpFaqConfig';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Toast from 'react-native-toast-message';
import { useTranslation } from '@/core/i18n/useTranslation';

export default function Support() {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const { t } = useTranslation('support');
  const { config, query } = useHelpFaqConfig();
  const [subject, setSubject] = useState(() => t('defaultSubject'));
  const [message, setMessage] = useState('');
  const supportEmail = config.support.email;
  const supportEnabled = !!query.data && config.support.showEmailSupport;
  const supportButtonTitle = config.support.emailButtonTitle || t('contactSupport');

  const handleSend = async () => {
    if (!supportEnabled) {
      Toast.show({
        type: 'info',
        text1: t('emailUnavailable'),
        text2: t('emailDisabledBody'),
      });
      return;
    }

    if (!message.trim()) {
      Toast.show({
        type: 'error',
        text1: t('messageRequired'),
        text2: t('messageRequiredBody'),
      });
      return;
    }

    const mailto = `mailto:${supportEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    const canOpen = await Linking.canOpenURL(mailto);

    if (!canOpen) {
      Toast.show({
        type: 'error',
        text1: t('noEmailApp'),
        text2: `${t('emailManually')} ${supportEmail}.`,
      });
      return;
    }

    await Linking.openURL(mailto);
  };

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <CommonHeader variant="hero" title={t('title')} showAiCredits={false} backAction={() => router.back()} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <QueryNotice sources={[query]} />
        <View style={styles.hero}>
          <View style={styles.heroIcon}>
            <Text style={styles.heroEmoji}>💬</Text>
          </View>
          <Text style={styles.heroTitle}>{t('stillNeedHelp')}</Text>
          {query.data && <Text style={styles.heroBody}>
            {supportEnabled ? `${t('needHelp')} ${supportEmail}.` : t('emailDisabled')}
          </Text>}
        </View>

        <TextInput
          accessibilityLabel={t('subject')}
          value={subject}
          onChangeText={setSubject}
          placeholder={t('subject')}
          placeholderTextColor={theme.inkSoft}
          style={styles.input}
        />

        <TextInput
          accessibilityLabel={t('describeIssue')}
          value={message}
          onChangeText={setMessage}
          placeholder={t('describeIssue')}
          multiline
          numberOfLines={6}
          textAlignVertical="top"
          placeholderTextColor={theme.inkSoft}
          style={[styles.input, styles.messageInput]}
        />

        <AppButton disabled={!supportEnabled} fullWidth label={supportButtonTitle} onPress={handleSend} size="large" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    page: { backgroundColor: theme.canvas, flex: 1 },
    content: { gap: appSpacing.lg, padding: appSpacing.lg, paddingBottom: appSpacing.section },
    hero: {
      alignItems: 'center',
      backgroundColor: theme.paper,
      borderColor: theme.line,
      borderRadius: appRadii.hero,
      borderWidth: 1,
      padding: appSpacing.xl,
    },
    heroIcon: {
      alignItems: 'center',
      backgroundColor: theme.paper,
      borderRadius: appRadii.card,
      height: 64,
      justifyContent: 'center',
      width: 64,
    },
    heroEmoji: { fontSize: appArtworkSizes.medium },
    heroTitle: {
      color: theme.ink,
      fontFamily: typography.displayExtraBold,
      fontSize: appTextStyles.screenTitle.fontSize,
      marginTop: appSpacing.compact,
    },
    heroBody: {
      color: theme.inkSoft,
      fontFamily: typography.bodySemibold,
      fontSize: appTextStyles.figmaCaption.fontSize,
      lineHeight: appTextStyles.figmaCaption.lineHeight,
      marginTop: appSpacing.fine,
      textAlign: 'center',
    },
    input: {
      backgroundColor: theme.paper,
      borderColor: theme.line,
      borderRadius: appRadii.control,
      borderWidth: 1.5,
      color: theme.ink,
      fontFamily: typography.bodySemibold,
      fontSize: appTextStyles.figmaLabel.fontSize,
      minHeight: 52,
      paddingHorizontal: appSpacing.comfortable,
    },
    messageInput: { minHeight: 140, paddingBottom: appSpacing.md, paddingTop: appSpacing.md, textAlignVertical: 'top' },
  })
);
