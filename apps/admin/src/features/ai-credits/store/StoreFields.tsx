import { Button, Col, Collapse, Form, Input, InputNumber, Popconfirm, Row, Select, Space, Switch, Tag, Typography } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import type { Catalog, Collection } from './catalog';

type Path = (string | number)[];
function Pair({ path, field, label, optional, multiline, max = 120 }: {
  path: Path; field: string; label: string; optional?: boolean; multiline?: boolean; max?: number;
}) {
  return <Row gutter={12}>
    {['', 'Zh'].map(suffix => <Col key={suffix} xs={24} md={12}>
      <Form.Item label={label + (suffix ? ' · 中文' : ' · EN')} name={[...path, field + suffix]}
        rules={!suffix && !optional ? [{ required: true, whitespace: true }] : []}>
        {multiline ? <Input.TextArea autoSize={{ minRows: 2, maxRows: 7 }} maxLength={4000} /> : <Input maxLength={max} />}
      </Form.Item>
    </Col>)}
  </Row>;
}

export function PageCopy({ zh }: { zh: boolean }) {
  return <>
    <Pair path={['hero']} field="title" label={zh ? '主标题' : 'Headline'} />
    <Pair path={['hero']} field="subtitle" label={zh ? '权益简介' : 'Introduction'} optional />
    <Pair path={['sections']} field="includedTitle" label={zh ? '权益标题' : 'Benefits heading'} />
    <Pair path={['subscribeButton']} field="label" label={zh ? '订阅按钮' : 'Subscribe button'} />
    <Pair path={['footer']} field="finePrint" label={zh ? '续费说明' : 'Renewal notice'} multiline />
  </>;
}

function WebPrice({ name, zh }: { name: number; zh: boolean }) {
  return <Form.Item name={[name, 'webCheckoutPriceMyrSen']} label={zh ? 'Stripe 网页价格' : 'Stripe web price'}
    getValueProps={(sen?: number) => ({ value: sen == null ? null : sen / 100 })}
    normalize={(rm: number | null) => rm == null ? null : Math.round(rm * 100)}
    extra={zh ? '留空即可从网页商店隐藏。' : 'Leave blank to hide from the web shop.'}>
    <InputNumber prefix="RM" min={2} max={999999.99} precision={2} style={{ width: '100%' }} />
  </Form.Item>;
}

function ProductFields({ name, type, zh }: { name: number; type: Collection; zh: boolean }) {
  const path = [name];
  if (type === 'terms') return <>
    <Pair path={path} field="title" label={zh ? '条款标题' : 'Heading'} />
    <Pair path={path} field="body" label={zh ? '正文' : 'Body'} multiline />
  </>;
  return <>
    <Row gutter={12}>
      <Col flex="auto"><Form.Item label={type === 'features' ? (zh ? '权益 ID' : 'Benefit ID') : (zh ? '商店商品 ID' : 'Store product ID')}
        name={[name, 'key']} rules={[{ required: true, pattern: /^\S+$/ }]}><Input maxLength={64} /></Form.Item></Col>
      <Col><Form.Item label={zh ? '排序' : 'Order'} name={[name, 'sortOrder']} rules={[{ required: true }]}>
        <InputNumber min={0} max={1000} precision={0} /></Form.Item></Col>
      <Col><Form.Item label={zh ? '上架' : 'Visible'} name={[name, 'isActive']} valuePropName="checked"><Switch /></Form.Item></Col>
    </Row>
    {type === 'features' && <>
      <Pair path={path} field="title" label={zh ? '权益名称' : 'Benefit'} />
      <Pair path={path} field="description" label={zh ? '说明' : 'Description'} multiline />
    </>}
    {type === 'purchasePacks' && <>
      <Row gutter={12}>
        <Col span={12}><Form.Item label={zh ? '积分数量' : 'Credits'} name={[name, 'credits']} rules={[{ required: true }]}>
          <InputNumber min={1} max={1000000} precision={0} style={{ width: '100%' }} /></Form.Item></Col>
        <Col span={12}><Form.Item label={zh ? '展示价格' : 'Display price'} name={[name, 'price']} rules={[{ required: true }]}>
          <InputNumber min={0.01} max={1000000} precision={2} style={{ width: '100%' }} /></Form.Item></Col>
      </Row>
      <WebPrice name={name} zh={zh} />
      <Pair path={path} field="label" max={80} label={zh ? '名称' : 'Name'} />
      <Pair path={path} field="badge" max={40} label={zh ? '标签' : 'Badge'} optional />
    </>}
    {type === 'plans' && <>
      <Row gutter={12}>
        <Col span={10}><Form.Item label={zh ? '展示价格（含币种）' : 'Price with currency'} name={[name, 'price']} rules={[{ required: true }]}>
          <Input placeholder="RM 14.90" /></Form.Item></Col>
        <Col span={8}><Form.Item label={zh ? '试用天数（0 关闭）' : 'Trial days (0 off)'} name={[name, 'trialDays']} rules={[{ required: true }]}>
          <InputNumber min={0} max={365} precision={0} /></Form.Item></Col>
        <Col span={6}><Form.Item label={zh ? '推荐' : 'Best value'} name={[name, 'isBestValue']} valuePropName="checked"><Switch /></Form.Item></Col>
      </Row>
      <Form.Item name={[name, 'webInterval']} label={zh ? '网页扣款周期' : 'Web billing period'}>
        <Select placeholder={zh ? '选择周期' : 'Choose period'} options={[
          { value: 'month', label: zh ? '月付' : 'Monthly' },
          { value: 'year', label: zh ? '年付' : 'Yearly' },
        ]} />
      </Form.Item>
      <WebPrice name={name} zh={zh} />
      <Row gutter={12}>
        <Col span={12}><Form.Item name={[name, 'androidBasePlanId']} label={zh ? 'Google 基础方案 ID' : 'Google base plan ID'}><Input /></Form.Item></Col>
        <Col span={12}><Form.Item name={[name, 'androidOfferId']} label={zh ? 'Google 优惠 ID' : 'Google offer ID'}><Input /></Form.Item></Col>
      </Row>
      <Pair path={path} field="name" label={zh ? '方案名称' : 'Plan'} />
      <Pair path={path} field="label" label={zh ? '周期（如 /月）' : 'Period (e.g. /mo)'} />
      <Pair path={path} field="savings" label={zh ? '优惠标签' : 'Savings'} optional />
      <Pair path={path} field="subtext" label={zh ? '补充说明' : 'Note'} optional />
    </>}
  </>;
}

export function StoreFields({ type, data, zh }: { type: Collection; data: Catalog; zh: boolean }) {
  const rows = type === 'terms' ? data.terms?.sections : data[type];
  const title = { plans: zh ? '方案' : 'plan', purchasePacks: zh ? '积分包' : 'pack',
    features: zh ? '权益' : 'benefit', terms: zh ? '条款' : 'section' }[type];
  return <>
    {type === 'terms' && <>
      <Pair path={['terms']} field="title" label={zh ? '弹窗标题' : 'Sheet title'} />
      <Pair path={['terms']} field="buttonLabel" label={zh ? '入口文字' : 'Link text'} />
    </>}
    <Form.List name={type === 'terms' ? ['terms', 'sections'] : type}>
      {(fields, { add, remove, move }) => <Space direction="vertical" style={{ width: '100%' }}>
        <Button icon={<PlusOutlined />} disabled={type === 'purchasePacks' && fields.length >= 20}
          onClick={() => add(type === 'terms' ? {} : { sortOrder: fields.length + 1, isActive: false,
            ...(type === 'plans' ? { trialDays: 0, isBestValue: false } : {}) }, 0)}>
          {zh ? '新增' : 'Add '}{title}</Button>
        {fields.map(({ name, key }) => {
          const row = rows?.[name];
          const label = row && ('title' in row ? (zh && row.titleZh) || row.title :
            'credits' in row ? ((zh && row.labelZh) || row.label) : (zh && row.nameZh) || row.name);
          return <Collapse key={key} defaultActiveKey={name === 0 ? ['edit'] : []} items={[{
            key: 'edit', forceRender: true,
            label: <Space><Typography.Text strong>{label || title}</Typography.Text>
              {row && 'isActive' in row && !row.isActive && <Tag>{zh ? '已隐藏' : 'Hidden'}</Tag>}
              {row && 'price' in row && <Tag>{row.price}</Tag>}
            </Space>,
            children: <>
              <ProductFields name={name} type={type} zh={zh} />
              <Space>
                {type === 'terms' && <Button disabled={!name} onClick={() => move(name, name - 1)}>{zh ? '上移' : 'Move up'}</Button>}
                <Popconfirm title={zh ? '从草稿移除？' : 'Remove from draft?'} onConfirm={() => remove(name)}>
                  <Button danger type="text" icon={<DeleteOutlined />}>{zh ? '移除' : 'Remove'}</Button>
                </Popconfirm>
              </Space>
            </>,
          }]} />;
        })}
      </Space>}
    </Form.List>
  </>;
}
