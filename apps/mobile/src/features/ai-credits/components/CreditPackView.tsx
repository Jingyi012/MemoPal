import { useAndroidOffers } from '@/features/subscription/components/StripeCheckoutButton';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { MemoStatus } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ShopPage, type ShopTab, type OfferSelection } from '@/features/subscription/components/ShopPage';
import { ShopHero, ShopOffer } from '@/features/subscription/components/ShopOffer';
import { useStoreCheckout } from '../hooks/useStoreCheckout';
import { useWalletScreen } from '../hooks/useAiCredits';

export function CreditPackView({ selection, select, setTab }: OfferSelection & { setTab: (tab: ShopTab) => void }) {
  const { t, language } = useTranslation('subscription');
  const { t: wallet } = useTranslation('numberPeg');
  const { balance, refreshing, onRefresh } = useWalletScreen();
  const data = balance.data;
  const config = data?.purchaseConfig;
  const online = useOnline();
  const enabled = online && !!data?.purchasesEnabled && !balance.isError;
  const locale = language === 'zh' ? 'zh-CN' : 'en-US';
  const choices = config?.packs.map(pack => ({
    key: pack.key,
    title: pack.credits.toLocaleString(locale) + ' ' + wallet('aiPurchasePackUnit'),
    price: formatPrice(pack.price, config.currencyCode, config.currencySymbol, language),
    badge: language === 'zh' ? pack.badgeZh || pack.badge : pack.badge,
    note: language === 'zh' ? pack.labelZh || pack.label : pack.label,
  })) ?? [];
  const selected = choices.find(item => item.key === selection) ?? choices[0];
  const channelOffers = useAndroidOffers(enabled);
  const store = useStoreCheckout(enabled && !channelOffers.stripe && !channelOffers.loading, choices.map(pack => pack.key), false);

  return <ShopPage selected="packs" setTab={setTab} refreshing={refreshing} onRefresh={onRefresh}>
    <QueryNotice sources={[balance]} />
    {data && <>
      <ShopHero eyebrow={wallet('walletPacks')} title={t('packTitle')} body={t('packBody')} />
      {selected ? <ShopOffer channelOffers={channelOffers} choices={choices} selected={selected.key} select={select} store={store}
        enabled={enabled} heading={t('packChoice')} hint={t('balance', { count: data.available.toLocaleString(locale) })}
        action={t('packAction')} unavailable={data.purchasesEnabled ? t('storeOff') : wallet('aiPurchaseNotLiveTitle')} />
        : <MemoStatus message={t('noPacks')} />}
    </>}
  </ShopPage>;
}

function formatPrice(value: number, currencyCode = 'USD', symbol = '$', language: string) {
  try {
    return new Intl.NumberFormat(language === 'zh' ? 'zh-CN' : 'en-US', { style: 'currency', currency: currencyCode }).format(
      value
    );
  } catch {
    return `${symbol}${value.toFixed(2)}`;
  }
}
