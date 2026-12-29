import { useAuth } from '@/contexts/AuthProvider';
import { useConfirmingPayment } from '@/features/subscription/hooks/useCheckoutSync';
import { useState } from 'react';
import { RefreshControl } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Coins, Crown, Gift, History } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoPage } from '@/components/ui/MemoPage';
import { MemoShortcut, MemoShortcutGroup } from '@/components/ui/MemoShortcut';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useWalletScreen } from '../hooks/useAiCredits';
import { CreditGoals } from '../components/CreditGoals';
import { CreditBalanceHero, CreditDetails } from '../components/CreditBalanceHero';

export default function AiCreditsScreen() {
  const { t, language } = useTranslation('numberPeg');
  const { user } = useAuth();
  const confirming = useConfirmingPayment(user?.id);
  const router = useRouter();
  const online = useOnline();
  const { theme } = useStyles();
  const { balance, refreshing, onRefresh } = useWalletScreen();
  const data = balance.data;
  const [sheet, setSheet] = useState<'details' | 'earn' | null>(null);
  const close = () => setSheet(null);
  const monthly = data?.monthlyCredits?.toLocaleString(language === 'zh' ? 'zh-CN' : 'en-MY');

  return <MemoPage title={t('aiCreditsTitle')} onBack={() => router.back()}
    refreshControl={<RefreshControl enabled={online} refreshing={refreshing} onRefresh={onRefresh} />}>
    <QueryNotice sources={[balance]} />
    {data && <>
      <CreditBalanceHero confirming={confirming} balance={data} onDetails={() => setSheet('details')} />
      <MemoShortcutGroup>
        <MemoShortcut icon={Gift} title={t('walletEarn')} tone={theme.mintTint}
          onPress={() => setSheet('earn')} />
        <MemoShortcut icon={Coins} title={t('walletPacks')} tone={theme.sunTint}
          subtitle={data.purchasesEnabled ? undefined : t('aiCreditsUnavailableNote')}
          onPress={() => router.push('/buy-ai-credits')} />
        <MemoShortcut icon={Crown} title={data.premiumActive ? 'Premium' : t('walletExplore')}
          subtitle={data.monthlyCredits ? monthly + ' ' + t('walletMonthly') : undefined}
          tone={theme.peachTint} onPress={() => router.push('/premium')} />
      </MemoShortcutGroup>
      {sheet && <MemoActionSheet title={t(sheet === 'details' ? 'walletDetails' : 'walletEarn')} onClose={close}>
        {sheet === 'details' ? <CreditDetails balance={data} /> :
          <CreditGoals goals={data.goals ?? []} onClose={close} />}
      </MemoActionSheet>}
    </>}
    <MemoShortcutGroup>
      <MemoShortcut icon={History} title={t('walletActivity')} tone={theme.skyTint}
        onPress={() => router.push('/ai-credit-activity' as Href)} />
    </MemoShortcutGroup>
  </MemoPage>;
}

const useStyles = createThemedStyles(() => ({}));
