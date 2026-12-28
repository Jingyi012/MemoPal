import { useQuery } from '@tanstack/react-query';
import { adminSystemSettingsApi } from '../../../api/adminSystemSettingsApi';
import { Alert, App, Button, Card, Skeleton, Space, Switch, Tag, Typography } from 'antd';
import { useConfigEditor } from '../../../hooks/useConfigEditor';

export function WebCheckoutControl({ zh }: { zh: boolean }) {
  const editor = useConfigEditor({ configKey: 'billing.web_checkout', defaultValue: { enabled: false } });
  const { message } = App.useApp();
  const shop = useQuery({ queryKey: ['admin-system-settings', 'web-shop'], queryFn: adminSystemSettingsApi.webShop });
  const status = shop.data;
  const title = zh ? 'Stripe 网页购买' : 'Stripe web checkout';
  const enabled = editor.config.enabled === true;

  if (editor.isInitialLoad) return <Card size="small"><Skeleton active paragraph={{ rows: 1 }} /></Card>;
  if (editor.loadError) return <Alert type="error" showIcon message={editor.loadError}
    action={<Button onClick={() => void editor.refreshConfig()}>{zh ? '重试' : 'Retry'}</Button>} />;

  const toggle = async (next: boolean) => {
    try {
      await editor.saveConfig({ enabled: next });
      message.success(zh ? '网页结账设置已保存。' : 'Web checkout setting saved.');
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
            {status.shopUrl && <Typography.Link href={status.shopUrl} target="_blank" rel="noopener noreferrer">
              {zh ? '查看商店' : 'View shop'}</Typography.Link>}
          </Space>
          {!status.configured && <Alert type="warning" showIcon message={zh
            ? '服务器尚未配置 Stripe 密钥、Webhook 签名密钥和商店域名。'
            : 'Configure the Stripe key, webhook signing secret and shop origin on the server.'} />}
          {!status.offers.length ? <Alert type="info" message={zh
            ? '在积分包或 Premium 订阅中开启购买、上架商品并保存网页价格。'
            : 'Enable purchases, publish a pack or plan and save a web price.'} /> :
            <Space wrap>{status.offers.map(item => {
              const period = item.interval === 'year' ? (zh ? '/年' : '/yr') : (zh ? '/月' : '/mo');
              return <Tag key={item.sku}>{(zh && item.titleZh) || item.title} · RM {(item.amount / 100).toFixed(2)}
                {item.interval ? period : ' · ' + item.credits + (zh ? ' 积分' : ' credits')}</Tag>;
            })}</Space>}
        </>}
      <Typography.Text type="secondary">{zh ? '仅显示已保存的商品。关闭后已有订阅仍会续费，退款和账单继续同步。'
        : 'Saved offers only. Pausing sales keeps existing renewals, refunds and billing active.'}</Typography.Text>
      {editor.error && <Alert showIcon type="error" message={editor.error} />}
    </Space>
  </Card>;
}
