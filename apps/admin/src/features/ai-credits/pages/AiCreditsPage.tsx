import { useState } from 'react';
import { Button, Flex } from 'antd';
import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { useSearchParams } from 'react-router-dom';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import SubscriptionsPage from '../../subscriptions/pages/SubscriptionsPage';
import { StoreEditor } from '../store/StoreEditor';
import { CreditSettings } from '../../configs/components/AiConfigTab';
import { MemberWallet } from '../components/MemberWallet';
import { RewardSettings } from '../components/RewardSettings';
import { WebCheckoutControl } from '../store/WebCheckoutControl';

export default function AiCreditsPage() {
  const [params, setParams] = useSearchParams();
  const zh = useAdminLanguage().language === 'zh-Hans';
  const [dirty, setDirty] = useState(false);
  const navigate = (tab: string) => {
    if (tab === current.key) return;
    if (dirty && !window.confirm(zh ? '放弃未保存的更改？' : 'Discard unsaved changes?')) return;
    setDirty(false);
    setParams({ tab });
  };
  const items = [
    { key: 'rewards', label: zh ? '积分奖励' : 'Earn credits', children: <RewardSettings zh={zh} /> },
    { key: 'costs', label: zh ? 'AI 消耗' : 'AI costs', children: <CreditSettings zh={zh} /> },
    { key: 'packs', label: zh ? '积分包' : 'Credit packs', children: <StoreEditor premium={false} zh={zh} onDirty={setDirty} onCheckout={() => navigate('checkout')} /> },
    { key: 'premium', label: zh ? 'Premium 订阅' : 'Premium plans', children: <StoreEditor premium zh={zh} onDirty={setDirty} onCheckout={() => navigate('checkout')} /> },
    { key: 'checkout', label: zh ? '付款方式' : 'Payment methods', children: <WebCheckoutControl zh={zh} navigate={navigate} /> },
    { key: 'subscriptions', label: zh ? '订阅记录' : 'Subscriptions', children: <SubscriptionsPage zh={zh} /> },
    { key: 'wallet', label: zh ? '会员钱包' : 'Member wallets', children: <MemberWallet zh={zh} /> },
  ];
  const current = items.find(item => item.key === params.get('tab')) ?? items[0];
  return <PortalPageContainer title={zh ? '积分与订阅' : 'Monetization'} eyebrow={zh ? 'AI 积分与 Premium' : 'AI credits & Premium'}
    description={zh ? '配置积分奖励、消耗、商品与会员权益。' : 'Manage credits, store products and membership benefits.'}>
    <nav aria-label={zh ? '积分与订阅' : 'Monetization'}>
      <Flex wrap gap={8} style={{ marginBottom: 20 }}>
        {items.map(item => <Button key={item.key} type={current === item ? 'primary' : 'default'}
          aria-current={current === item ? 'page' : undefined} onClick={() => navigate(item.key)}>
          {item.label}
        </Button>)}
      </Flex>
    </nav>
    <section key={current.key} aria-label={current.label}>{current.children}</section>
  </PortalPageContainer>;
}
