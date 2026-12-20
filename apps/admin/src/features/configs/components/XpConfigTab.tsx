import { Alert, Button, Card, Skeleton, Col, Form, InputNumber, Row, Space, Statistic, Typography } from "antd";
import { useConfigEditor } from "../../../hooks/useConfigEditor";
import { XP_CONFIGS_DEFAULT, XP_CONFIGS_SCHEMA, LEVEL_CONFIGS_DEFAULT } from "../../../schemas/systemSettings";

export function XpConfigTab() {
  const rewards = useConfigEditor({ configKey: "xp.configs", defaultValue: { ...XP_CONFIGS_DEFAULT } });
  const levels = useConfigEditor({ configKey: "level.configs", defaultValue: { ...LEVEL_CONFIGS_DEFAULT } });
  if (rewards.isInitialLoad) return <Skeleton active />;
  if (rewards.loadError) return <Alert type="error" showIcon message={rewards.loadError}
    action={<Button onClick={() => void rewards.refreshConfig()}>Retry</Button>} />;
  return <RewardEditor key={JSON.stringify(rewards.config)} rewards={rewards} levels={levels} />;
}

type Editor = ReturnType<typeof useConfigEditor>;

// The Ant form instance owns its initial values. Replace it when saved settings arrive.
function RewardEditor({ rewards, levels }: { rewards: Editor; levels: Editor }) {
  const [form] = Form.useForm();
  const draft = Form.useWatch([], form);
  const settings = { ...XP_CONFIGS_DEFAULT, ...rewards.config, ...draft };
  const first = Number(settings.memoryLearnedXp);
  const due = Number(settings.dueReviewXp);
  const bonus = Number(settings.perfectRecallBonus);
  const target = Number(levels.config.xpPerLevel);
  return <Row gutter={[20, 20]}>
    <Col xs={24} lg={15}>
      <Card title="XP per completed recall" loading={rewards.isLoading && !draft}>
        {rewards.error && <Alert type="error" showIcon message={rewards.error} />}
        <Form form={form} layout="vertical"
          initialValues={{ ...XP_CONFIGS_DEFAULT, ...rewards.config }}
          onFinish={values => void rewards.saveConfig(values).catch(() => undefined)}>
          {Object.entries(XP_CONFIGS_SCHEMA.properties).map(([key, field]) =>
            <Form.Item key={key} name={key} label={field.title} extra={field.description}
              rules={[{ required: true, type: "integer", min: field.minimum, max: field.maximum }]}>
              <InputNumber min={field.minimum} max={field.maximum} precision={0} style={{ width: "100%" }} />
            </Form.Item>)}
          <Space wrap>
            <Button type="primary" loading={rewards.isLoading} htmlType="submit">Save rewards</Button>
            <Button onClick={() => form.setFieldsValue({ ...XP_CONFIGS_DEFAULT, perfectRecallBonus: 5 })}>Try balanced values</Button>
            <Button onClick={() => form.resetFields()}>Discard edits</Button>
          </Space>
        </Form>
      </Card>
    </Col>
    <Col xs={24} lg={9}>
      <Card title="Reward preview">
        <Space direction="vertical" size="large">
          {levels.error && <Alert type="warning" showIcon message="Level target unavailable"
            action={<Button onClick={() => void levels.refreshConfig()}>Retry</Button>} />}
          <Statistic title="Perfect first recall" value={first ? first + bonus : 0} suffix="XP" />
          <Statistic title="Perfect scheduled review" value={due ? due + bonus : 0} suffix="XP" />
          <Statistic title="Early practice limit per set per UTC day" value={settings.extraPracticeDailyLimit * settings.extraPracticeXp} suffix="XP" />
          {!levels.error && !levels.isLoading && first > 0 && <Alert showIcon type="info"
            message={Math.ceil(target / first) + " new sets per level"}
            description={"Starting at 0 XP with no bonuses. Current target is " + target + " XP."} />}
          <Typography.Text type="secondary">Only future recalls use saved values. A zero base reward also disables its bonus.</Typography.Text>
        </Space>
      </Card>
    </Col>
  </Row>;
}
