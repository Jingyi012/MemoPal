import { Alert, App, Button, Card, Col, Form, InputNumber, Row, Skeleton, Space, Switch, Typography } from 'antd';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { adminSystemSettingsApi } from '../../../api/adminSystemSettingsApi';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { adminPaths } from '../../../navigation/adminPaths';

const groups = [
  { title: 'Getting started', fields: [
    ['welcome', 'Welcome gift'], ['onboarding', 'Finish onboarding'], ['firstCourse', 'Complete one course'],
  ] },
  { title: 'Learning milestones', fields: [
    ['firstRecall', 'First room recall'], ['firstReview', 'First due review'], ['achievement', 'Each badge'],
    ['sevenDays', 'Every 7-day streak'], ['thirtyDays', 'Every 30-day streak'],
  ] },
  { title: 'Expiry in days', fields: [
    ['rewardDays', 'Learning rewards'], ['subscriptionDays', 'Monthly Premium credits'],
  ] },
] as const;

type RewardSettingsForm = { enabled: boolean } & Record<typeof groups[number]['fields'][number][0], number>;

export function RewardSettings() {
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
    action={<Button onClick={() => void editor.refreshConfig()}>Retry</Button>} />;
  return <Form layout="vertical" form={form} initialValues={editor.config} requiredMark={false}
    disabled={editor.isLoading} onFinish={async values => {
      try {
        await editor.saveConfig(values);
        void message.success('Credit rewards saved');
      } catch { /* The editor displays the error without losing the draft. */ }
    }}>
    <Row gutter={[20, 16]}>
      <Col xs={24} xl={16}>
        <Card title="Learning rewards" extra={<Form.Item noStyle name="enabled" valuePropName="checked">
          <Switch aria-label="Learning rewards" /></Form.Item>}>
          <Typography.Paragraph type="secondary">
            Set a reward to 0 to turn it off. Changes affect future grants. Existing balances keep their expiry dates.
          </Typography.Paragraph>
          {groups.map(group => <section key={group.title}>
            <Typography.Title level={5}>{group.title}</Typography.Title>
            <Row gutter={14}>{group.fields.map(([key, label]) => {
              const days = key === 'rewardDays' || key === 'subscriptionDays';
              const min = days ? 1 : 0;
              const max = days ? 365 : 10000;
              return <Col key={key} xs={24} sm={12} md={8}>
                <Form.Item name={key} label={label} rules={[{ required: true, type: 'integer', min, max }]}>
                  <InputNumber style={{ width: '100%' }} min={min} max={max} />
                </Form.Item>
              </Col>;
            })}</Row>
          </section>)}
          {editor.error && <Alert showIcon type="error" message={editor.error} />}
          <Space wrap>
            <Button htmlType="submit" type="primary" loading={editor.isLoading}
              disabled={Object.entries(editor.config).every(([key, value]) => current[key as keyof RewardSettingsForm] === value)}>
              Save rewards
            </Button>
            <Button onClick={() => form.setFieldsValue(editor.config)}>Discard edits</Button>
            <Button type="link" loading={defaults.isFetching} onClick={async () => {
              const result = await defaults.refetch();
              if (result.isError) return void message.error('Could not load reward defaults');
              form.setFieldsValue(result.data ?? {});
            }}>Use defaults</Button>
          </Space>
        </Card>
      </Col>
      <Col xs={24} xl={8}>
        <Card style={{ background: 'linear-gradient(145deg,#def5ef,#fff6d9)', marginBottom: 16 }}>
          <Typography.Text strong>Welcome + onboarding</Typography.Text>
          <Typography.Title level={2} style={{ color: '#056b60', margin: '8px 0' }}>
            {current.enabled ? (current.welcome ?? 0) + (current.onboarding ?? 0) : 0} credits
          </Typography.Title>
          Once per learner. Purchased credits never expire. Monthly Premium grants stay active independently.
        </Card>
        <Card title="Related settings">
          <Space direction="vertical">
            <Link to={adminPaths.referralConfig}>Invitation rewards →</Link>
            <Link to={adminPaths.configLeaderboards}>Leaderboard prizes →</Link>
            <Link to={adminPaths.configLimits}>Premium feature access →</Link>
          </Space>
        </Card>
      </Col>
    </Row>
  </Form>;
}
