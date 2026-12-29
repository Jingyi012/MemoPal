import type { Catalog } from './catalog';
import { useQuery } from '@tanstack/react-query';
import { adminSystemSettingsApi } from '../../../api/adminSystemSettingsApi';
import { Alert, App, Button, Card, Radio, Skeleton, Space, Switch, Tag, Typography } from 'antd';
import { useConfigEditor } from '../../../hooks/useConfigEditor';

export function WebCheckoutControl({ zh, navigate }: { zh: boolean; navigate: (tab: string) => void }) {
  const editor = useConfigEditor({ configKey: 'billing.web_checkout', defaultValue: { enabled: false } });
  const { message } = App.useApp();
  const shop = useQuery({ queryKey: ['admin-system-settings', 'web-shop'], queryFn: adminSystemSettingsApi.webShop });
  const status = shop.data;
  const title = zh ? 'Stripe 网页购买' : 'Stripe web checkout';
  const enabled = editor.config.enabled === true;

  if (editor.isInitialLoad) return <Card size="small"><Skeleton active paragraph={{ rows: 1 }} /></Card>;
  if (editor.loadError) return <Alert type="error" showIcon message={editor.loadError}
    action={<Button onClick={() => void editor.refreshConfig()}>{zh ? '重试' : 'Retry'}</Button>} />;

  const provider = editor.config.androidProvider === 'stripe' ? 'stripe' : 'googlePlay';
  const toggle = async (next: boolean, androidProvider = provider) => {
    try {
      await editor.saveConfig({ enabled: next, androidProvider });
      message.success(zh ? '付款设置已保存。' : 'Payment settings saved.');
    } catch {
      // The editor keeps its server error inline so the last saved switch value remains visible.
    }
  };

  const available = status?.configured && status.offers.length > 0 && !shop.isError;
  return <Card size="small" title={title} extra={
    <Switch aria-label={title} checked={enabled} loading={editor.isLoading}
      checkedChildren={zh ? '开启' : 'On'} unCheckedChildren={zh ? '关闭' : 'Off'}
      disabled={!enabled && !available} onChange={next => void toggle(next)} />
  }>
    <Space direction="vertical" style={{ width: '100%' }}>
      {shop.isPending ? <Skeleton active paragraph={{ rows: 1 }} /> : shop.isError ?
        <Alert type="error" message={zh ? '无法获取商店状态' : 'Could not load shop status'}
          action={<Button onClick={() => void shop.refetch()}>{zh ? '重试' : 'Retry'}</Button>} /> :
        status && <>
          <Space wrap>
            <Tag color={status.liveMode ? 'gold' : 'blue'}>{status.liveMode ? (zh ? '正式收款' : 'Live') : (zh ? '沙盒' : 'Sandbox')}</Tag>
            <Typography.Text strong>{enabled && available ? (zh ? '接受新订单' : 'Accepting orders') :
              (zh ? '暂停新订单' : 'New orders paused')}</Typography.Text>
            {enabled && available && status.shopUrl && <Typography.Link href={status.shopUrl} target="_blank" rel="noopener noreferrer">
              {zh ? '查看商店' : 'View shop'}</Typography.Link>}
          </Space>
          {!status.configured && <Alert type="warning" showIcon message={zh
            ? '服务器尚未配置 Stripe 密钥、Webhook 签名密钥和商店域名。'
            : 'Configure the Stripe key, webhook signing secret and shop origin on the server.'} />}
          <CatalogStep zh={zh} premium={false} count={status.offers.filter(item => !item.interval).length} navigate={navigate} />
          <CatalogStep zh={zh} premium count={status.offers.filter(item => item.interval).length} navigate={navigate} />
          {!status.offers.length ? <Alert type="warning" showIcon message={zh
            ? '还没有可售商品。先配置并保存一个积分包或订阅方案，即可开启网页购买。'
            : 'No web products yet. Save a sellable pack or plan to unlock checkout.'} /> :
            <Space wrap>{status.offers.map(item => {
              const period = item.interval === 'year' ? (zh ? '/年' : '/yr') : (zh ? '/月' : '/mo');
              return <Tag key={item.sku}>{(zh && item.titleZh) || item.title} · RM {(item.amount / 100).toFixed(2)}
                {item.interval ? period : ' · ' + item.credits + (zh ? ' 积分' : ' credits')}</Tag>;
            })}</Space>}
        </>}
      {available && <Alert showIcon type={enabled ? 'success' : 'info'} message={enabled
        ? (zh ? '打开商店，用学员账号登录并选择商品。' : 'Open the shop and sign in with a learner account to select a product.')
        : (zh ? '商品已就绪。打开右上角开关即可接受新订单。' : 'Products ready. Turn on checkout above to accept orders.')} />}
      <Typography.Text strong>{zh ? 'Android 付款方式' : 'Android checkout'}</Typography.Text>
      <Radio.Group value={provider} disabled={editor.isLoading}
        onChange={event => void toggle(enabled, event.target.value)}>
        <Radio.Button value="googlePlay">Google Play</Radio.Button>
        <Radio.Button value="stripe" disabled={!enabled || !available}>Stripe</Radio.Button>
      </Radio.Group>
      <Typography.Text type="secondary">{zh
        ? '适用于开发版和独立安装包。选择 Stripe 需开启网页购买并设置商品价格。切换仅影响新订单，原订阅仍由原渠道管理。'
        : 'For development and direct APKs. Stripe requires web checkout and priced offers. Existing subscriptions stay with their original provider.'}</Typography.Text>
      {editor.error && <Alert showIcon type="error" message={editor.error} />}
    </Space>
  </Card>;
}

function CatalogStep({ premium, count, zh, navigate }: {
  premium: boolean; count: number; zh: boolean; navigate: (tab: string) => void;
}) {
  const catalog = useConfigEditor({ configKey: premium ? 'premium.subscription' : 'ai.credits' });
  const data: Catalog = catalog.config;
  const enabled = premium ? data.subscribeButton?.enabled : data.purchasesEnabled;
  const active = (premium ? data.plans : data.purchasePacks)?.some(item => item.isActive);
  const title = premium ? (zh ? '订阅方案' : 'Premium plans') : (zh ? '积分包' : 'Credit packs');
  const hint = () => {
    if (count) return zh ? `已上架 ${count} 项` : `${count} available`;
    if (catalog.loadError) return zh ? '无法读取配置' : 'Could not load settings';
    if (!enabled) return zh ? '先允许移动端和网页购买' : 'Allow purchases on mobile and web';
    if (!active) return zh ? '请先上架商品' : 'Publish a product';
    return premium
      ? (zh ? '保存网页价格（最低 RM 2）和扣款周期' : 'Save a web price (min RM 2) and billing period')
      : (zh ? '保存网页价格（最低 RM 2）' : 'Save a web price (min RM 2)');
  };
  return <Card size="small">
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
      <Typography.Text strong style={{ minWidth: 130 }}>{title}</Typography.Text>
      <div style={{ flex: 1, minWidth: 180 }}>
        {catalog.isInitialLoad ? <Skeleton.Input size="small" active /> :
          <Typography.Text type={count ? 'success' : 'secondary'}>{hint()}</Typography.Text>}
      </div>
      <Button onClick={() => navigate(premium ? 'premium' : 'packs')}>{zh ? '配置' : 'Configure'}</Button>
    </div>
  </Card>;
}
