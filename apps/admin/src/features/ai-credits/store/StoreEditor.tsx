import { useState } from 'react';
import { Alert, App, Button, Card, Col, Form, Input, InputNumber, Row, Skeleton, Space, Switch, Tabs, Typography } from 'antd';
import premiumDefaults from '../../../../../../shared/monetization/premium.json';
import creditDefaults from '../../../../../../shared/monetization/credits.json';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { validateCatalog, type Catalog } from './catalog';
import { PageCopy, StoreFields } from './StoreFields';
import { StorePreview } from './StorePreview';

type Props = { premium: boolean; zh: boolean; onDirty: (dirty: boolean) => void };

export function StoreEditor(props: Props) {
  const editor = useConfigEditor(props.premium
    ? { configKey: 'premium.subscription', defaultValue: premiumDefaults }
    : { configKey: 'ai.credits', defaultValue: creditDefaults });
  if (editor.isInitialLoad) return <Skeleton active />;
  if (editor.loadError) return <Alert type="error" message={editor.loadError}
    action={<Button onClick={() => void editor.refreshConfig()}>{props.zh ? '重试' : 'Retry'}</Button>} />;
  return <Editor {...props} editor={editor} />;
}

function Editor({ premium, zh, onDirty, editor }: Props & { editor: ReturnType<typeof useConfigEditor> }) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Catalog>();
  const [tab, setTab] = useState('plans');
  const [initial] = useState(() => {
    const data: Catalog = structuredClone(editor.config);
    data.plans?.forEach(item => { item.trialDays ??= 0; });
    return data;
  });
  const [draft, setDraft] = useState<Catalog>(initial);
  const warning = validateCatalog(draft, premium, zh);
  const save = async () => {
    if (warning) return;
    const next = form.getFieldsValue(true);
    try {
      await editor.saveConfig({ ...next });
      onDirty(false);
      message.success(zh ? '已保存。移动端刷新后可见。' : 'Saved. Refresh the shop to see changes.');
    } catch { /* The editor exposes the server error below. */ }
  };
  const common = { data: draft, zh };
  return <Form form={form} layout="vertical" name={premium ? 'membership' : 'packs'} initialValues={initial}
    requiredMark={false} disabled={editor.isLoading} onFinish={save}
    onValuesChange={() => { onDirty(true); setDraft({ ...form.getFieldsValue(true) }); }}
    onFinishFailed={({ errorFields }) => {
      const [section] = errorFields[0].name;
      setTab(['terms', 'plans', 'features'].includes(String(section)) ? String(section) : 'copy');
      message.error(zh ? '请检查必填项' : 'Check the required fields');
    }}>
    <Row gutter={[20, 16]}>
      <Col xs={24} lg={16}>
        <Card title={premium ? (zh ? '周期订阅' : 'Recurring subscriptions') : (zh ? '一次性购买' : 'One-time purchases')}>
          <Row gutter={16}>
            <Col><Form.Item name={premium ? ['subscribeButton', 'enabled'] : 'purchasesEnabled'}
              label={zh ? '开放购买' : 'Checkout'} valuePropName="checked"><Switch /></Form.Item></Col>
            {premium ? <Col><Form.Item name="monthlyAiCredits" label={zh ? '每月 AI 积分' : 'Monthly AI credits'} rules={[{ required: true }]}>
              <InputNumber min={0} max={1000000} precision={0} style={{ width: 150 }} /></Form.Item></Col> : <>
              <Col span={8}><Form.Item name="currencyCode" label={zh ? '币种' : 'Currency'} rules={[{ required: true, pattern: /^[A-Z]{3}$/ }]}>
                <Input maxLength={3} /></Form.Item></Col>
              <Col span={7}><Form.Item name="currencySymbol" label={zh ? '货币符号' : 'Symbol'} rules={[{ required: true }]}>
                <Input maxLength={8} /></Form.Item></Col>
            </>}
          </Row>
          {premium ? <Tabs activeKey={tab} onChange={setTab} items={[
            { key: 'plans', label: zh ? '方案与试用' : 'Plans & trials', children: <StoreFields {...common} type="plans" /> },
            { key: 'features', label: zh ? '会员权益' : 'Benefits', children: <StoreFields {...common} type="features" /> },
            { key: 'copy', label: zh ? '页面文案' : 'Page copy', children: <PageCopy zh={zh} /> },
            { key: 'terms', label: zh ? '订阅条款' : 'Terms', children: <StoreFields {...common} type="terms" /> },
          ].map(item => ({ ...item, forceRender: true }))} /> : <StoreFields {...common} type="purchasePacks" />}
        </Card>
      </Col>
      <Col xs={24} lg={8}>
        <Space direction="vertical" style={{ position: 'sticky', top: 80, width: '100%' }} size="middle">
          <Button htmlType="submit" type="primary" block size="large" loading={editor.isLoading} disabled={!!warning}>
            {zh ? '保存全部更改' : 'Save all changes'}</Button>
          {warning && <Alert showIcon type="warning" message={warning} />}
          {editor.error && <Alert type="error" showIcon message={editor.error} />}
          <StorePreview data={draft} premium={premium} zh={zh} tab={tab} />
          <Typography.Text type="secondary">{zh
            ? '中文留空时使用英文。价格为展示值，实际收费和试用资格由商店确认。请在商店后台同步商品 ID 和优惠。'
            : 'Blank Chinese fields use English. Match product IDs and offers in the store. The store determines actual prices and trial eligibility.'}</Typography.Text>
        </Space>
      </Col>
    </Row>
  </Form>;
}
