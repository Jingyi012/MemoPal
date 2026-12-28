import { useState } from 'react';
import { Segmented, Tabs } from 'antd';
import { Link, useSearchParams } from 'react-router-dom';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { adminPaths } from '../../../navigation/adminPaths';
import { StoreEditor } from '../store/StoreEditor';
import { CreditSettings } from '../../configs/components/AiConfigTab';
import { MemberWallet } from '../components/MemberWallet';
import { RewardSettings } from '../components/RewardSettings';
import { WebCheckoutControl } from '../store/WebCheckoutControl';

export default function AiCreditsPage() {
  const [params, setParams] = useSearchParams();
  const zh = params.get('lang') === 'zh';
  const [dirty, setDirty] = useState(false);
  const items = [
    { key: 'rewards', label: zh ? '积分奖励' : 'Earn credits', children: <RewardSettings /> },
    { key: 'costs', label: zh ? 'AI 消耗' : 'AI costs', children: <CreditSettings /> },
    { key: 'packs', label: zh ? '积分包' : 'Credit packs', children: <StoreEditor premium={false} zh={zh} onDirty={setDirty} /> },
    { key: 'premium', label: zh ? 'Premium 订阅' : 'Premium plans', children: <StoreEditor premium zh={zh} onDirty={setDirty} /> },
    { key: 'wallet', label: zh ? '会员钱包' : 'Member wallets', children: <MemberWallet /> },
  ];
  const current = items.find(item => item.key === params.get('tab')) ?? items[0];
  return <PortalPageContainer title={zh ? '积分与订阅' : 'Monetization'} eyebrow="AI credits & Premium"
    description={zh ? '配置积分奖励、消耗、商品与会员权益。' : 'Manage credits, store products and membership benefits.'}
    actions={<Link to={adminPaths.subscriptions}>{zh ? '订阅记录 →' : 'View subscriptions →'}</Link>}>
    <div style={{ marginBottom: 16 }}><WebCheckoutControl zh={zh} /></div>
    <Tabs activeKey={current.key} onChange={tab => {
      if (dirty && !window.confirm(zh ? '放弃未保存的更改？' : 'Discard unsaved changes?')) return;
      setDirty(false);
      setParams({ tab, lang: zh ? 'zh' : 'en' });
    }} items={items} destroyOnHidden tabBarExtraContent={
      <Segmented value={zh ? '中文' : 'English'} options={['English', '中文']}
        onChange={lang => setParams({ tab: current.key, lang: lang === '中文' ? 'zh' : 'en' })} />
    } />
  </PortalPageContainer>;
}
