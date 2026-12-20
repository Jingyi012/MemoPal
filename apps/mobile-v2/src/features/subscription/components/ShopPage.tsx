import type { ReactNode } from 'react';
import { RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { MemoPage } from '@/components/ui/MemoPage';
import { MemoTabs } from '@/components/ui/MemoTabs';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useOnline } from '@/components/ui/QueryNotice';

export type ShopTab = 'packs' | 'premium';
export type OfferSelection = { selection: string | null; select: (sku: string) => void };

export function ShopPage({ selected, setTab, refreshing, onRefresh, children }: {
  selected: ShopTab; setTab: (tab: ShopTab) => void; refreshing: boolean; onRefresh: () => void; children: ReactNode;
}) {
  const { t } = useTranslation('subscription');
  const { t: wallet } = useTranslation('numberPeg');
  const online = useOnline();
  const router = useRouter();
  return <MemoPage title={t('shop')} onBack={() => router.back()}
    refreshControl={<RefreshControl enabled={online} refreshing={refreshing} onRefresh={onRefresh} />}>
    <MemoTabs<ShopTab> labels={{ packs: wallet('walletPacks'), premium: 'Premium' }} selected={selected}
      subtitles={{ packs: t('once'), premium: t('recurring') }} onChange={setTab} />
    {children}
  </MemoPage>;
}
