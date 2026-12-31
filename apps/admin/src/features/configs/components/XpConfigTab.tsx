import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { Alert, Button, Card, Skeleton, Col, Form, InputNumber, Row, Space, Statistic, Typography } from 'antd';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { XP_CONFIGS_DEFAULT, XP_CONFIGS_SCHEMA, LEVEL_CONFIGS_DEFAULT } from '../../../schemas/systemSettings';

const rewardLabels: Record<string, [string, string]> = {
  memoryLearnedXp: ['首次回想', '首次完成一组记忆的回想时发放一次。'],
  perfectRecallBonus: ['全对奖励', '首次回想或到期复习中，无提示且全部一次答对时额外发放。'],
  dueReviewXp: ['到期复习', '按计划完成到期复习后获得。'],
  extraPracticeXp: ['提前练习', '在到期前主动复习获得。'],
  extraPracticeDailyLimit: ['每日提前练习奖励次数', '每组记忆每天最多可获得几次提前练习奖励。'],
};
export function XpConfigTab() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const rewards = useConfigEditor({ configKey: 'xp.configs', defaultValue: { ...XP_CONFIGS_DEFAULT } });
  const levels = useConfigEditor({ configKey: 'level.configs', defaultValue: { ...LEVEL_CONFIGS_DEFAULT } });
  if (rewards.isInitialLoad) return <Skeleton active />;
  if (rewards.loadError)
    return (
      <Alert
        type="error"
        showIcon
        message={rewards.loadError}
        action={<Button onClick={() => void rewards.refreshConfig()}>{zh ? '重试' : 'Retry'}</Button>}
      />
    );
  return <RewardEditor key={JSON.stringify(rewards.config)} rewards={rewards} levels={levels} />;
}

type Editor = ReturnType<typeof useConfigEditor>;

// The Ant form instance owns its initial values. Replace it when saved settings arrive.
function RewardEditor({ rewards, levels }: { rewards: Editor; levels: Editor }) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const [form] = Form.useForm();
  const draft = Form.useWatch([], form);
  const settings = { ...XP_CONFIGS_DEFAULT, ...rewards.config, ...draft };
  const first = Number(settings.memoryLearnedXp);
  const due = Number(settings.dueReviewXp);
  const bonus = Number(settings.perfectRecallBonus);
  const target = Number(levels.config.xpPerLevel);
  return (
    <Row gutter={[20, 20]}>
      <Col xs={24} lg={15}>
        <Card title={zh ? '回想经验值' : 'XP per completed recall'} loading={rewards.isLoading && !draft}>
          {rewards.error && <Alert type="error" showIcon message={rewards.error} />}
          <Form
            form={form}
            layout="vertical"
            initialValues={{ ...XP_CONFIGS_DEFAULT, ...rewards.config }}
            onFinish={(values) => void rewards.saveConfig(values).catch(() => undefined)}
          >
            {Object.entries(XP_CONFIGS_SCHEMA.properties).map(([key, field]) => (
              <Form.Item
                key={key}
                name={key}
                label={zh ? (rewardLabels[key]?.[0] ?? field.title) : field.title}
                extra={zh ? (rewardLabels[key]?.[1] ?? field.description) : field.description}
                rules={[{ required: true, type: 'integer', min: field.minimum, max: field.maximum }]}
              >
                <InputNumber min={field.minimum} max={field.maximum} precision={0} style={{ width: '100%' }} />
              </Form.Item>
            ))}
            <Space wrap>
              <Button type="primary" loading={rewards.isLoading} htmlType="submit">
                {zh ? '保存奖励' : 'Save rewards'}
              </Button>
              <Button onClick={() => form.setFieldsValue({ ...XP_CONFIGS_DEFAULT, perfectRecallBonus: 5 })}>
                {zh ? '试用推荐值' : 'Try balanced values'}
              </Button>
              <Button onClick={() => form.resetFields()}>{zh ? '放弃修改' : 'Discard edits'}</Button>
            </Space>
          </Form>
        </Card>
      </Col>
      <Col xs={24} lg={9}>
        <Card title={zh ? '奖励预览' : 'Reward preview'}>
          <Space direction="vertical" size="large">
            {levels.error && (
              <Alert
                type="warning"
                showIcon
                message={zh ? '等级目标加载失败' : 'Level target unavailable'}
                action={<Button onClick={() => void levels.refreshConfig()}>{zh ? '重试' : 'Retry'}</Button>}
              />
            )}
            <Statistic
              title={zh ? '首次回想全对' : 'Perfect first recall'}
              value={first ? first + bonus : 0}
              suffix="XP"
            />
            <Statistic
              title={zh ? '到期复习全对' : 'Perfect scheduled review'}
              value={due ? due + bonus : 0}
              suffix="XP"
            />
            <Statistic
              title={zh ? '每组提前练习每日上限（UTC）' : 'Early practice limit per set per UTC day'}
              value={settings.extraPracticeDailyLimit * settings.extraPracticeXp}
              suffix="XP"
            />
            {!levels.error && !levels.isLoading && first > 0 && (
              <Alert
                showIcon
                type="info"
                message={
                  zh
                    ? '每升一级需学习 ' + Math.ceil(target / first) + ' 组新记忆'
                    : Math.ceil(target / first) + ' new sets per level'
                }
                description={
                  zh
                    ? '从零开始，不计额外奖励，每级需要 ' + target + ' XP。'
                    : 'Starting at 0 XP with no bonuses. Current target is ' + target + ' XP.'
                }
              />
            )}
            <Typography.Text type="secondary">
              {zh
                ? '新设置仅对之后的回想生效。基础奖励设为 0 时，全对奖励也会停用。'
                : 'Only future recalls use saved values. A zero base reward also disables its bonus.'}
            </Typography.Text>
          </Space>
        </Card>
      </Col>
    </Row>
  );
}
