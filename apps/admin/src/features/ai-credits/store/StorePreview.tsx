import { Card, Space, Tag, Typography } from 'antd';
import type { Catalog } from './catalog';

export function StorePreview({ data, premium, zh, tab }: {
  data: Catalog; premium: boolean; zh: boolean; tab: string;
}) {
  const local = (en?: string, cn?: string) => (zh && cn) || en;
  const enabled = premium ? data.subscribeButton?.enabled : data.purchasesEnabled;
  const products = (premium ? data.plans ?? [] : data.purchasePacks ?? [])
    .filter(row => row?.isActive).sort((a, b) => a.sortOrder - b.sortOrder);
  return <Card size="small" title={zh ? '移动端预览' : 'Mobile preview'} extra={
    <Tag color={enabled ? 'green' : 'default'}>{enabled ? (zh ? '已开放' : 'Enabled') : (zh ? '购买关闭' : 'Checkout off')}</Tag>
  }>
    <Space direction="vertical" style={{ width: '100%', maxHeight: '47vh', overflowY: 'auto', overflowWrap: 'anywhere' }}>
      <Typography.Title level={5}>{premium
        ? local(data.hero?.title, data.hero?.titleZh) : (zh ? '积分永久有效' : 'Credits never expire')}</Typography.Title>
      {premium && <Typography.Text>{zh ? '每月积分' : 'Credits per month'} · {data.monthlyAiCredits}</Typography.Text>}
      {tab === 'plans' && products.map((row, index) => <Card size="small" key={index}>
        {'credits' in row ? <>
          <strong>{row.credits} · {local(row.label, row.labelZh)}</strong>
          <div>{data.currencySymbol}{row.price} {data.currencyCode} {local(row.badge, row.badgeZh)}</div>
        </> : <>
          <strong>{local(row.name, row.nameZh)} · {row.price}{local(row.label, row.labelZh)}</strong>
          <div>{local(row.savings ?? '', row.savingsZh)} {local(row.subtext, row.subtextZh)}</div>
          <Tag color={row.trialDays ? 'gold' : undefined}>{row.trialDays
            ? zh ? `${row.trialDays} 天 · 待商店确认` : `${row.trialDays} days · store check required`
            : zh ? '无试用' : 'Trial off'}</Tag>
        </>}
      </Card>)}
      {tab === 'features' && data.features?.filter(item => item?.isActive).sort((a,b) => a.sortOrder - b.sortOrder).map((item,i) =>
        <div key={i}><strong>{local(item.title, item.titleZh)}</strong><div>{local(item.description, item.descriptionZh)}</div></div>)}
      {tab === 'copy' && <>{local(data.hero?.subtitle, data.hero?.subtitleZh)}
        <Tag>{local(data.subscribeButton?.label, data.subscribeButton?.labelZh)}</Tag>
        <div>{local(data.footer?.finePrint, data.footer?.finePrintZh)}</div></>}
      {tab === 'terms' && data.terms?.sections.map((item,i) =>
        <div key={i}><strong>{local(item.title, item.titleZh)}</strong><div>{local(item.body, item.bodyZh)}</div></div>)}
    </Space>
  </Card>;
}
