import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { AppButton } from '@/components/ui/AppButton';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { useOnline } from '@/components/ui/QueryNotice';
import { getApiErrorMessage } from '@/core/api/apiClient';
import { useTranslation } from '@/core/i18n/useTranslation';
import { getSafeReferralCode } from '@/features/auth/utils/safeReferralCode';
import { syncEntitlementToLocal } from '@/features/subscription/services/subscription.service';
import { appTextStyles } from '@/theme/designSystem';
import { referralApi } from '../api/referral';
import type { ReferralSummary } from '../types/referral';
import { rewardText } from '../utils/rewards';

export function RedeemSheet({ summary, close }: { summary: ReferralSummary; close: () => void }) {
  const { t, language } = useTranslation('referral');
  const [input, setInput] = useState('');
  const code = getSafeReferralCode(input);
  const own = code === summary.referralCode;
  const online = useOnline();
  const client = useQueryClient();
  const redeem = useMutation({
    mutationFn: referralApi.redeem,
    onSuccess: result => {
      close();
      void client.invalidateQueries({ queryKey: ['referral'] });
      void client.invalidateQueries({ queryKey: ['ai-credits'] });
      void syncEntitlementToLocal().catch(() => undefined);
      Toast.show({ type: 'success', text1: t('redeemed'),
        text2: rewardText(result.inviteeAwardedAiCredits, result.inviteeAwardedPremiumDays, language === 'zh') });
    },
  });
  const recall = getApiErrorMessage(redeem.error, '').includes('Complete a room recall');
  return <MemoActionSheet title={t('referralCode')} onClose={close} busy={redeem.isPending}>
    <Text>{t('hint')} {summary.config.requireCompletedRecall && t('recallHint')}</Text>
    <AppTextInput accessibilityLabel={t('referralCode')} autoCapitalize="characters" autoCorrect={false}
      placeholder={t('referralCode')} value={input} editable={!redeem.isPending}
      onChangeText={value => { setInput(value.toUpperCase()); redeem.reset(); }}
      className="rounded-xl border-2 border-line bg-surface px-4 py-3 text-ink" style={appTextStyles.bodyLarge} />
    {(own || redeem.isError) && <Text accessibilityRole="alert">{t(own ? 'own' : recall ? 'recallHint' : 'checkCode')}</Text>}
    <AppButton label={t('redeem')} loading={redeem.isPending} disabled={!online || own || !code}
      onPress={() => redeem.mutate(code)} />
  </MemoActionSheet>;
}
