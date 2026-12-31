import { useState } from 'react';
import { billingGroups } from '../../../navigation/settingsSections';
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
  const groups = billingGroups(zh);
  const panels = {
    rewards: <RewardSettings zh={zh} />,
    costs: <CreditSettings zh={zh} />,
    packs: <StoreEditor premium={false} zh={zh} onDirty={setDirty} onCheckout={() => navigate('checkout')} />,
    premium: <StoreEditor premium zh={zh} onDirty={setDirty} onCheckout={() => navigate('checkout')} />,
    checkout: <WebCheckoutControl zh={zh} navigate={navigate} />,
    subscriptions: <SubscriptionsPage zh={zh} />,
    wallet: <MemberWallet zh={zh} />,
  };
  const current =
    groups.flatMap((group) => [...group.items]).find((item) => item.key === params.get('tab')) ??
    groups[0].items[0];
  return (
    <PortalPageContainer
      title={zh ? '积分与订阅' : 'Monetization'}
      eyebrow={zh ? 'AI 积分与 Premium' : 'AI credits & Premium'}
      description={
        zh ? '配置积分奖励、消耗、商品与会员权益。' : 'Manage credits, store products and membership benefits.'
      }
    >
      <nav className="billing-nav" aria-label={zh ? '积分与订阅' : 'Monetization'}>
        {groups.map((group) => (
          <div key={group.name}>
            <strong>{group.name}</strong>
            <div>
              {group.items.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-current={current.key === item.key ? 'page' : undefined}
                  onClick={() => navigate(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <section key={current.key} aria-label={current.label}>
        {panels[current.key]}
      </section>
    </PortalPageContainer>
  );
}
