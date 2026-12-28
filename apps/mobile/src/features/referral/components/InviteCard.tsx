import { useEffect, useState } from 'react';
import { Linking, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as ExpoLinking from 'expo-linking';
import Toast from 'react-native-toast-message';
import { AppButton } from '@/components/ui/AppButton';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoHero } from '@/components/ui/MemoHero';
import { Momo } from '@/components/ui/Momo';
import { Check, Copy, MessageCircle, Share2 } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import type { ReferralSummary } from '../types/referral';
import { rewardText } from '../utils/rewards';

export function InviteCard({ summary }: { summary: ReferralSummary }) {
  const { t, language } = useTranslation('referral');
  const { styles, theme } = useStyles();
  const { config, referralCode: code } = summary;
  const [copied, setCopied] = useState(false);
  const { fontScale } = useWindowDimensions();
  const [actionWidth, setActionWidth] = useState(0);
  const stacked = actionWidth < 320 * Math.max(1, fontScale);
  const zh = language === 'zh';
  const CopyIcon = copied ? Check : Copy;
  const mine = rewardText(config.inviterRewardAiCredits, config.inviterRewardPremiumDays, zh);
  const theirs = rewardText(config.inviteeRewardAiCredits, config.inviteeRewardPremiumDays, zh);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      if (await Clipboard.setStringAsync(code)) return setCopied(true);
    } catch { /* Show the same feedback if clipboard access fails. */ }
    Toast.show({ type: 'error', text1: t('copyFail') });
  }
  const handleShare = async (platform: 'whatsapp' | 'native') => {


    const referralUrl = ExpoLinking.createURL('register', { queryParams: { referralCode: code } });
    const message = t('shareText', { code: code, url: referralUrl });
    if (platform === 'whatsapp') {
      const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
      Linking.openURL(url).catch(() =>
        Toast.show({
          type: 'error',
          text1: t('shareFail'),
          text2: t('whatsappFail'),
        })
      );
      return;
    }

    try {
      await Share.share({
        message,
        title: t('shareTitle'),
      });
    } catch {
      Toast.show({
        type: 'error',
        text1: t('shareFail'),
        text2: t('shareOptionsFail'),
      });
    }
  };


  return <MemoHero colors={[theme.mintTint, theme.sunTint]} style={styles.hero}>
    <View style={styles.row}>
      <View style={styles.details}>
        <Text style={styles.title}>{t('together')}</Text>
        {!!mine && <Text style={styles.reward}>{t('you', { reward: mine })}</Text>}
        {!!theirs && <Text style={styles.body}>{t('friend', { reward: theirs })}</Text>}
      </View>
      <Momo mood="happy" size={88} />
    </View>
    <Text style={styles.body}>{t(config.requireCompletedRecall ? 'recall' : 'simple')}</Text>
    <View style={[styles.row, styles.ticket]}>
      <View style={styles.details}>
        <Text style={styles.caption}>{t('code')}</Text>
        <Text style={styles.code} numberOfLines={1} adjustsFontSizeToFit>{code}</Text>
      </View>
      <AppButton leadingContent={<CopyIcon color={theme.violetDeep} size={appIconSizes.large} />} variant="tertiary" label={t(copied ? 'copied' : 'copy')} onPress={copy} />
    </View>
    <View onLayout={event => setActionWidth(event.nativeEvent.layout.width)}
      style={[styles.actions, !stacked && styles.inline]}>
      <AppButton leadingContent={<Share2 size={appIconSizes.large} color={theme.onAccent} />} label={t('share')} size="large" style={!stacked && styles.share} onPress={() => handleShare('native')} />
      <AppButton leadingContent={<MessageCircle size={appIconSizes.large} color={theme.violetDeep} />} variant="secondary" size="large" style={!stacked && styles.share} label="WhatsApp" onPress={() => handleShare('whatsapp')} />
    </View>
  </MemoHero>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  hero: { padding: appSpacing.lg, gap: appSpacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, flexWrap: 'wrap' },
  details: { flex: 1, minWidth: 128, gap: appSpacing.xs },
  title: { ...appTextStyles.figmaHeading, color: theme.ink },
  reward: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  body: { ...appTextStyles.figmaBody, color: theme.ink },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  ticket: { backgroundColor: theme.paper, borderRadius: appRadii.control, padding: appSpacing.md },
  code: { ...appTextStyles.figmaHeading, letterSpacing: 2, color: theme.ink },
  actions: { gap: appSpacing.sm },
  inline: { flexDirection: 'row' },
  share: { flex: 1, paddingHorizontal: appSpacing.sm },
}));
