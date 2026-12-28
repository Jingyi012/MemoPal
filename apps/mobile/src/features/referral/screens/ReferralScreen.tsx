import { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoPage } from '@/components/ui/MemoPage';
import { MemoShortcut, MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { Gift, Ticket } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useAuth } from '@/contexts/AuthProvider';
import { NotificationType } from '@/enums/notificationType';
import { useNotificationMutations, useNotifications } from '@/features/notifications/hooks/useNotifications';
import type { Notification } from '@/features/notifications/types/notification';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appTextStyles } from '@/theme/designSystem';
import { referralApi } from '../api/referral';
import { InviteCard } from '../components/InviteCard';
import { RedeemSheet } from '../components/RedeemSheet';
import { MilestoneRow } from '../components/MilestoneRow';
import { ReferralList } from '../components/ReferralList';
import { rewardText } from '../utils/rewards';

export default function ReferralScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { t, language } = useTranslation('referral');
  const { theme } = useStyles();
  const [sheet, setSheet] = useState<'redeem' | 'rules' | null>(null);
  const close = () => setSheet(null);
  const { data: notifications = [] } = useNotifications();
  const { markAsRead } = useNotificationMutations();
  const { user } = useAuth();
  const online = useOnline();
  const referral = useQuery({
    queryKey: ['referral', user?.id],
    queryFn: () => referralApi.getMySummary(),
    enabled: !!user,
    networkMode: 'online',
  });
  const { data: summary, refetch: loadSummary } = referral;
  const [visible, setVisible] = useState(10);
  const [rewardNotice, setRewardNotice] = useState<Notification | null>(null);
  const [lastShownRewardNoticeId, setLastShownRewardNoticeId] = useState<string | null>(null);

  useEffect(() => {
    const latestUnreadReferralNotice = notifications.find(
      (item) =>
        !item.isRead &&
        (item.type === NotificationType.REFERRAL ||
          (item.referenceType ?? '').toLowerCase() === NotificationType.REFERRAL)
    );

    if (sheet || !latestUnreadReferralNotice) {
      return;
    }

    if (latestUnreadReferralNotice.id === lastShownRewardNoticeId) {
      return;
    }

    setRewardNotice(latestUnreadReferralNotice);
    setLastShownRewardNoticeId(latestUnreadReferralNotice.id);
    void queryClient.invalidateQueries({ queryKey: ['ai-credits'] });
    void loadSummary();
  }, [sheet, lastShownRewardNoticeId, loadSummary, notifications, queryClient]);

  const onRefresh = useCallback(() => {
    void loadSummary();
  }, [loadSummary]);

  const closeRewardPopup = useCallback(async () => {
    const notificationId = rewardNotice?.id;
    if (notificationId && !rewardNotice?.isRead) {
      try {
        await markAsRead.mutateAsync(notificationId);
      } catch {
        // keep this non-blocking; popup should still be dismissible
      }
    }

    setRewardNotice(null);
  }, [markAsRead, rewardNotice]);

  const milestones = useMemo(
    () =>
      [...(summary?.milestones ?? [])]
        .filter((item) => item.isActive)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [summary?.milestones]
  );

  const config = summary?.config;
  const zh = language === 'zh';
  const earned = summary && rewardText(summary.totalAiCreditsEarned, summary.totalPremiumDaysEarned, zh);
  return <MemoPage title={t('title')} onBack={() => router.back()}
    paging={summary && visible < summary.referrals.length
      ? { cursor: visible, next: () => setVisible(value => value + 10) } : undefined}
    refreshControl={<RefreshControl refreshing={referral.isRefetching} enabled={online} onRefresh={onRefresh} />}>
    <QueryNotice sources={[referral]} />
    {summary && config && <>
      {config.isEnabled ? <>
        <InviteCard summary={summary} />
        <MemoShortcutGroup>
          {!summary.hasRedeemedCode && <MemoShortcut icon={Ticket} tone={theme.mintTint}
            title={t('enter')} onPress={() => setSheet('redeem')} />}
          <MemoShortcut icon={Gift} tone={theme.sunTint} title={t('rules')} onPress={() => setSheet('rules')} />
        </MemoShortcutGroup>
        {sheet === 'redeem' && <RedeemSheet summary={summary} close={close} />}
        {sheet === 'rules' && <MemoActionSheet title={t('rules')} onClose={close}>
          <Text>{t(config.requireCompletedRecall ? 'recall' : 'simple')}</Text>
          {config.requireCompletedRecall && <Text>{t('recallRule')}</Text>}
          <Text>{t('hint')}</Text>
          {config.monthlyInviterLimit > 0 && <Text>{t('monthly', { count: config.monthlyInviterLimit })}</Text>}
          {config.maxSuccessfulReferralsPerUser > 0 && <Text>{t('limit', { count: config.maxSuccessfulReferralsPerUser })}</Text>}
        </MemoActionSheet>}
      </> : <Text>{t('paused')}</Text>}
      {summary.hasRedeemedCode && <Text>{t('invitedBy', { name: summary.referredByDisplayName || t('another') })}</Text>}
      {(!!earned || summary.successfulReferrals > 0) && <MemoShortcutGroup>
        <View className="p-4 gap-2">
          <Text style={appTextStyles.figmaLabel}>{t('joined')} · {summary.successfulReferrals}</Text>
          {!!earned && <Text>{t('earned')} · {earned}</Text>}
        </View>
      </MemoShortcutGroup>}
      {milestones.length > 0 && <View>
        <Text style={appTextStyles.figmaHeading}>{t('milestones')}</Text>
        <MemoShortcutGroup>
          {milestones.map((milestone) => {
            const fallbackReward = rewardText(milestone.rewardAiCredits, milestone.rewardPremiumDays, zh);
            return (
              <MilestoneRow
                key={milestone.key}
                title={milestone.title === 'First Invite' ? t('first') : milestone.title === 'Community Starter' ? t('starter')
                  : milestone.title === 'Memory Ambassador' ? t('ambassador') : milestone.title === 'Master Connector' ? t('master') : milestone.title}
                refs={milestone.referralsRequired}
                rewardLabel={milestone.isAwarded && (milestone.rewardXp ?? 0) > 0
                  ? rewardText(0, milestone.rewardPremiumDays, zh, milestone.rewardXp)
                  : fallbackReward || milestone.rewardLabel || ''}
                current={summary.successfulReferrals}
                isAwarded={milestone.isAwarded}
              />
            );
          })}
        </MemoShortcutGroup>
      </View>}
      <ReferralList referrals={summary.referrals.slice(0, visible)} zh={zh} />
    </>}
    {rewardNotice && <MemoActionSheet title={rewardNotice.title || t('reward')} onClose={closeRewardPopup}>
      <Text>{rewardNotice.body}</Text>
      <MemoButton label={t('gotIt')} onPress={closeRewardPopup} />
    </MemoActionSheet>}
  </MemoPage>;
}

const useStyles = createThemedStyles(() => ({}));
