import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { SaveOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { App, Button, Card, Form, Input, InputNumber, Space, Typography } from 'antd';
import { useEffect } from 'react';
import { adminSystemSettingsApi } from '../../../api/adminSystemSettingsApi';

const SETTING_KEY = 'companion.bond_stages';
type Stage = {
  key: string;
  points: number;
  titleEn: string;
  titleZh: string;
  messageEn: string;
  messageZh: string;
};

export function CompanionBondStagesCard() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const [form] = Form.useForm<{ stages: Stage[] }>();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const setting = useQuery({
    queryKey: ['admin-system-settings', SETTING_KEY],
    queryFn: async () => {
      const saved = await adminSystemSettingsApi.getByKey(SETTING_KEY);
      const stages: unknown = JSON.parse(saved?.value ?? 'null');
      if (
        !Array.isArray(stages) ||
        stages.some((stage) => !stage || typeof stage.key !== 'string' || !Number.isInteger(stage.points))
      ) {
        throw new Error('Invalid companion stages');
      }
      return stages as Stage[];
    },
    refetchOnWindowFocus: false,
  });
  useEffect(() => {
    if (setting.data) form.setFieldsValue({ stages: setting.data });
  }, [form, setting.data]);

  const save = useMutation({
    mutationFn: (stages: Stage[]) =>
      adminSystemSettingsApi.upsert({
        key: SETTING_KEY,
        value: JSON.stringify(stages),
        description: 'Companion bond progression milestones, localized labels, and point thresholds.',
      }),
    onSuccess: () => {
      message.success(zh ? '亲密度成长已保存' : 'Companion progression saved.');
      void queryClient.invalidateQueries({ queryKey: ['admin-system-settings', SETTING_KEY] });
    },
    onError: () => message.error(zh ? '无法保存亲密度设置' : 'Could not save companion progression.'),
  });

  return (
    <Card
      title={zh ? '亲密度成长' : 'Bond progression'}
      extra={
        <Typography.Text type="secondary">
          {zh ? '从 0 分开始，共 2 至 10 个阶段' : 'Starts at 0 points · 2–10 stages'}
        </Typography.Text>
      }
      style={{ marginBottom: 18 }}
    >
      <Typography.Paragraph type="secondary">
        {zh
          ? '分数须逐级递增。请保留已发布的阶段标识，以免影响已有记忆。'
          : 'Set increasing point thresholds. Keep stage keys stable to preserve existing memories.'}
      </Typography.Paragraph>
      {setting.isLoading ? (
        <Typography.Text type="secondary">{zh ? '正在加载成长设置…' : 'Loading progression…'}</Typography.Text>
      ) : null}
      {setting.isError ? (
        <Space>
          <Typography.Text type="danger">
            {zh ? '无法读取阶段设置，请检查配置格式和连接。' : 'Could not load saved stages.'}
          </Typography.Text>
          <Button size="small" onClick={() => void setting.refetch()}>
            {zh ? '重试' : 'Retry'}
          </Button>
        </Space>
      ) : null}
      {!setting.isLoading && !setting.isError ? (
        <Form form={form} layout="vertical" onFinish={(values) => save.mutate(values.stages)}>
          <Form.List
            name="stages"
            rules={[
              {
                validator: async (_, stages: Stage[] = []) => {
                  if (stages.length < 2 || stages.length > 10)
                    throw new Error(zh ? '请设置 2 至 10 个阶段。' : 'Add between 2 and 10 stages.');
                  if (stages[0]?.points !== 0)
                    throw new Error(zh ? '第一阶段必须从 0 分开始。' : 'The first stage must start at 0 points.');
                  const normalizedKeys = stages.map((stage) => stage.key?.trim().toLowerCase());
                  if (normalizedKeys.some((key) => !key) || new Set(normalizedKeys).size !== stages.length)
                    throw new Error(zh ? '请为每个阶段填写唯一标识。' : 'Every stage needs a unique stable key.');
                  if (
                    stages.some(
                      (stage, index) =>
                        !stage.titleEn?.trim() ||
                        !stage.titleZh?.trim() ||
                        (index > 0 &&
                          (stage.points <= stages[index - 1].points ||
                            !stage.messageEn?.trim() ||
                            !stage.messageZh?.trim())),
                    )
                  )
                    throw new Error(
                      zh
                        ? '请填写中英文名称和升级寄语，确保分数逐级递增。'
                        : 'Fill every name and milestone message, and use increasing point values.',
                    );
                },
              },
            ]}
          >
            {(fields, { add, remove, move }, { errors }) => (
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                {fields.map((field, index) => (
                  <Card
                    key={field.key}
                    size="small"
                    title={zh ? `阶段 ${index + 1}` : `Stage ${index + 1}`}
                    extra={
                      index > 0 ? (
                        <Button type="link" onClick={() => move(index, index - 1)}>
                          {zh ? '上移' : 'Move up'}
                        </Button>
                      ) : null
                    }
                  >
                    <Space align="start" wrap style={{ width: '100%' }}>
                      <Form.Item
                        {...field}
                        name={[field.name, 'key']}
                        label={zh ? '阶段标识' : 'Stable key'}
                        rules={[{ required: true }]}
                      >
                        <Input placeholder="familiar" maxLength={40} />
                      </Form.Item>
                      <Form.Item
                        {...field}
                        name={[field.name, 'points']}
                        label={zh ? '所需分数' : 'Points required'}
                        rules={[{ required: true }]}
                      >
                        <InputNumber min={0} precision={0} />
                      </Form.Item>
                      <Form.Item
                        {...field}
                        name={[field.name, 'titleEn']}
                        label={zh ? '英文名称' : 'English name'}
                        rules={[{ required: true }]}
                      >
                        <Input maxLength={80} />
                      </Form.Item>
                      <Form.Item
                        {...field}
                        name={[field.name, 'titleZh']}
                        label={zh ? '中文名称' : 'Chinese name'}
                        rules={[{ required: true }]}
                      >
                        <Input maxLength={80} />
                      </Form.Item>
                      {index > 0 ? (
                        <>
                          <Form.Item
                            {...field}
                            name={[field.name, 'messageEn']}
                            label={zh ? '英文升级寄语' : 'Milestone message (EN)'}
                            rules={[{ required: true }]}
                          >
                            <Input maxLength={160} />
                          </Form.Item>
                          <Form.Item
                            {...field}
                            name={[field.name, 'messageZh']}
                            label={zh ? '中文升级寄语' : 'Milestone message (ZH)'}
                            rules={[{ required: true }]}
                          >
                            <Input maxLength={160} />
                          </Form.Item>
                        </>
                      ) : null}
                      {index > 0 ? (
                        <Button danger type="link" onClick={() => remove(field.name)}>
                          {zh ? '移除' : 'Remove'}
                        </Button>
                      ) : null}
                    </Space>
                  </Card>
                ))}
                <Form.ErrorList errors={errors} />
                <Space>
                  <Button
                    onClick={() =>
                      add({ key: '', points: 1, titleEn: '', titleZh: '', messageEn: '', messageZh: '' })
                    }
                    disabled={fields.length >= 10}
                  >
                    {zh ? '添加阶段' : 'Add stage'}
                  </Button>
                  <Button type="primary" icon={<SaveOutlined />} htmlType="submit" loading={save.isPending}>
                    {zh ? '保存成长设置' : 'Save progression'}
                  </Button>
                </Space>
              </Space>
            )}
          </Form.List>
        </Form>
      ) : null}
    </Card>
  );
}
