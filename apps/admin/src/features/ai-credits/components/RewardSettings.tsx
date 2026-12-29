import { Alert, App, Button, Card, Col, Form, InputNumber, Row, Skeleton, Space, Switch, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminSystemSettingsApi } from '../../../api/adminSystemSettingsApi';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { adminPaths } from '../../../navigation/adminPaths';

const groups = [
  { title: 'Getting started', titleZh: '新手奖励', fields: [
    ['welcome', 'Welcome gift', '欢迎礼'], ['onboarding', 'Finish onboarding', '完成新手体验'], ['firstCourse', 'Complete one course', '完成首门课程'],
  ] },
  { title: 'Learning milestones', titleZh: '学习里程碑', fields: [
    ['firstRecall', 'First room recall', '首次房间回想'], ['firstReview', 'First due review', '首次到期复习'], ['achievement', 'Each badge', '每枚徽章'],
    ['sevenDays', 'Every 7-day streak', '每连续学习 7 天'], ['thirtyDays', 'Every 30-day streak', '每连续学习 30 天'],
  ] },
  { title: 'Expiry in days', titleZh: '有效期（天）', fields: [
    ['rewardDays', 'Learning rewards', '学习奖励'], ['subscriptionDays', 'Monthly Premium credits', 'Premium 每月积分'],
  ] },
] as const;

type RewardSettingsForm = { enabled: boolean } & Record<typeof groups[number]['fields'][number][0], number>;

export function RewardSettings({ zh }: { zh: boolean }) {
  const { message } = App.useApp();
  const editor = useConfigEditor({ configKey: 'ai.rewards' });
  const defaults = useQuery({
    queryKey: ['system-setting-default', 'ai.rewards'],
    queryFn: () => adminSystemSettingsApi.getDefault('ai.rewards'),
    enabled: false,
  });
  const [form] = Form.useForm<RewardSettingsForm>();
  const current = Form.useWatch([], form) ?? editor.config as RewardSettingsForm;
  if (editor.isInitialLoad) return <Skeleton active />;
  if (editor.loadError) return <Alert type="error" showIcon message={editor.loadError}
    action={<Button onClick={() => void editor.refreshConfig()}>{zh ? '重试' : 'Retry'}</Button>} />;
  return <Form layout="vertical" form={form} initialValues={editor.config} requiredMark={false}
    disabled={editor.isLoading} onFinish={async values => {
      try {
        await editor.saveConfig(values);
        void message.success(zh ? '积分奖励已保存' : 'Credit rewards saved');
      } catch { /* The editor displays the error without losing the draft. */ }
    }}>
    <Row gutter={[20, 16]}>
      <Col xs={24} xl={16}>
        <Card title={zh ? '学习奖励' : 'Learning rewards'} extra={<Form.Item noStyle name="enabled" valuePropName="checked">
          <Switch aria-label={zh ? '学习奖励' : 'Learning rewards'} /></Form.Item>}>
          <Typography.Paragraph type="secondary">
            {zh ? '设为 0 可关闭对应奖励。更改仅影响今后发放的积分，已有积分的有效期不变。' : 'Set a reward to 0 to turn it off. Changes affect future grants. Existing balances keep their expiry dates.'}
          </Typography.Paragraph>
          {groups.map(group => <section key={zh ? group.titleZh : group.title}>
            <Typography.Title level={5}>{zh ? group.titleZh : group.title}</Typography.Title>
            <Row gutter={14}>{group.fields.map(([key, label, labelZh]) => {
              const days = key === 'rewardDays' || key === 'subscriptionDays';
              const min = days ? 1 : 0;
              const max = days ? 365 : 10000;
              return <Col key={key} xs={24} sm={12} md={8}>
                <Form.Item name={key} label={zh ? labelZh : label} rules={[{ required: true, type: 'integer', min, max }]}>
                  <InputNumber style={{ width: '100%' }} min={min} max={max} />
                </Form.Item>
              </Col>;
            })}</Row>
          </section>)}
          {editor.error && <Alert showIcon type="error" message={editor.error} />}
          <Space wrap>
            <Button htmlType="submit" type="primary" loading={editor.isLoading}
              disabled={Object.entries(editor.config).every(([key, value]) => current[key as keyof RewardSettingsForm] === value)}>
              {zh ? '保存奖励' : 'Save rewards'}
            </Button>
            <Button onClick={() => form.setFieldsValue(editor.config)}>{zh ? '放弃修改' : 'Discard edits'}</Button>
            <Button type="link" loading={defaults.isFetching} onClick={async () => {
              const result = await defaults.refetch();
              if (result.isError) return void message.error(zh ? '无法加载默认奖励' : 'Could not load reward defaults');
              form.setFieldsValue(result.data ?? {});
            }}>{zh ? '使用默认值' : 'Use defaults'}</Button>
          </Space>
        </Card>
      </Col>
      <Col xs={24} xl={8}>
        <Card style={{ background: 'linear-gradient(145deg,#def5ef,#fff6d9)', marginBottom: 16 }}>
          <Typography.Text strong>{zh ? '欢迎礼与新手体验' : 'Welcome + onboarding'}</Typography.Text>
          <Typography.Title level={2} style={{ color: '#056b60', margin: '8px 0' }}>
            {current.enabled ? (current.welcome ?? 0) + (current.onboarding ?? 0) : 0} {zh ? '积分' : 'credits'}
          </Typography.Title>
          {zh ? '每人限领一次。购买的积分永久有效，Premium 每月积分独立发放。' : 'Once per learner. Purchased credits never expire. Monthly Premium grants stay active independently.'}
        </Card>
        <Card title={zh ? '相关设置' : 'Related settings'}>
          <Space direction="vertical">
            <Link to={adminPaths.referralConfig}>{zh ? '邀请奖励 →' : 'Invitation rewards →'}</Link>
            <Link to={adminPaths.configLeaderboards}>{zh ? '排行榜奖励 →' : 'Leaderboard prizes →'}</Link>
            <Link to={adminPaths.configLimits}>{zh ? 'Premium 功能权限 →' : 'Premium feature access →'}</Link>
          </Space>
        </Card>
      </Col>
    </Row>
  </Form>;
}
