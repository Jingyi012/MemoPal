import {
  Alert,
  Button,
  Card,
  Checkbox,
  Col,
  Form,
  InputNumber,
  Row,
  Segmented,
  Skeleton,
  Space,
  Typography,
  message,
} from 'antd';
import { useRef } from 'react';
import { UNLIMITED_ROOMS } from '../../../schemas/systemSettings/featureLimitsSchema';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { FEATURE_LIMITS_DEFAULT } from '../../../schemas/systemSettings';

const access = [
  ['multiLessonPremiumOnly', 'Multiple lessons per course','每门课程多个课节'],
  ['wordPhotosPremiumOnly', 'Photos for individual words','自定义词语图片'],
  ['customCoverPremiumOnly', 'Uploaded course covers','上传课程封面'],
] as const;

const limits = [
  ['customPalaces', 'Custom rooms','自建房间数量'],
  ['customLocationsPerPalace', 'Landmarks per room','每个房间的地标数'],
] as const;

function PremiumRoomLimit({ zh, value, onChange }: { zh:boolean; value?: number; onChange?: (n: number) => void }) {
  const previous = useRef<number>(20);
  const unlimited = value === UNLIMITED_ROOMS;
  return (
    <Space direction="vertical">
      <Checkbox
        checked={unlimited}
        onChange={({ target }) => {
          if (!unlimited && value != null) previous.current = value;
          onChange?.(target.checked ? UNLIMITED_ROOMS : previous.current);
        }}
      >
        {zh?'不限房间数':'Unlimited rooms'}
      </Checkbox>
      {!unlimited && (
        <InputNumber
          aria-label="Premium room limit"
          min={0}
          max={UNLIMITED_ROOMS - 1}
          value={value}
          onChange={(limit) => onChange?.(limit ?? 0)}
        />
      )}
    </Space>
  );
}

export default function FeatureLimitsTab({zh=false}:{zh?:boolean}) {
  const editor = useConfigEditor({
    configKey: 'feature.limits',
    defaultValue: { ...FEATURE_LIMITS_DEFAULT },
  });
  const [toast, context] = message.useMessage();
  if (editor.isInitialLoad) return <Skeleton active />;
  if (editor.loadError)
    return (
      <Alert
        type="error"
        message={editor.loadError}
        showIcon
        action={<Button onClick={() => void editor.refreshConfig()}>{zh?'重试':'Retry'}</Button>}
      />
    );

  async function save(values: Record<string, unknown>) {
    try {
      // Keep stored limits for older clients without presenting them as current course restrictions.
      await editor.saveConfig({ ...editor.config, ...values });
      void toast.success(zh?'已保存权限与额度':'Access and limits saved');
    } catch {
      // The editor displays the API error without discarding the form.
    }
  }

  return (
    <>
      {context}
      <Form
        key={JSON.stringify(editor.config)}
        layout="vertical"
        disabled={editor.isLoading}
        initialValues={{
          ...FEATURE_LIMITS_DEFAULT,
          multiLessonPremiumOnly: false,
          wordPhotosPremiumOnly: false,
          customCoverPremiumOnly: false,
          ...editor.config,
        }}
        onFinish={save}
        requiredMark={false}
      >
        <Row gutter={[20, 20]}>
          <Col xs={24} lg={12}>
            <Card title={zh?'自建课程':'Personal courses'}>
              <Typography.Paragraph type="secondary">
                {zh?'保存课程时检查权限，已有课节和复习仍可使用。':'Applies when saving a course. Existing lessons and reviews stay accessible.'}
              </Typography.Paragraph>
              {access.map(([name, label,cn]) => (
                <Form.Item
                  key={name}
                  name={name}
                  label={zh?cn:label}
                  getValueProps={(value) => ({ value: value ? 'premium' : 'all' })}
                  normalize={(value) => value === 'premium'}
                >
                  <Segmented
                    options={[
                      { value: 'all', label: zh?'所有人':'Everyone' },
                      { value: 'premium', label: zh?'仅会员':'Premium only' },
                    ]}
                  />
                </Form.Item>
              ))}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title={zh?'记忆房间':'Memory rooms'}>
              <Typography.Paragraph type="secondary">
                {zh?'房间数设为 0 将禁止新建，已有房间仍可使用。':'Set room and landmark limits separately. Zero rooms blocks new rooms. Existing rooms stay available.'}
              </Typography.Paragraph>
              {limits.map(([name, label,cn]) => (
                <div key={name}>
                  <Typography.Text strong>{zh?cn:label}</Typography.Text>
                  <Row gutter={12}>
                    {(['free', 'premium'] as const).map((tier) => (
                      <Col span={12} key={tier}>
                        <Form.Item
                          name={[name, tier]}
                          label={tier === 'free' ? (zh?'免费用户':'Free') : 'Premium'}
                          rules={[
                            {
                              required: true,
                              type: 'integer',
                              min: name === 'customPalaces' ? 0 : 1,
                              max: 2147483647,
                              message: name === 'customPalaces' ? 'Enter a non-negative whole number.' : 'Enter at least one landmark.',
                            },
                          ]}
                        >
                          {name === 'customPalaces' && tier === 'premium' ? (
                            <PremiumRoomLimit zh={zh} />
                          ) : (
                            <InputNumber min={name === 'customPalaces' ? 0 : 1} style={{ width: '100%' }} />
                          )}
                        </Form.Item>
                      </Col>
                    ))}
                  </Row>
                </div>
              ))}
            </Card>
          </Col>
        </Row>
        {editor.error && <Alert type="error" showIcon message={editor.error} />}
        <Space style={{ marginTop: 20 }}>
          <Button type="primary" htmlType="submit" loading={editor.isLoading}>
            {zh?'保存权限与额度':'Save access and limits'}
          </Button>
          <Button htmlType="reset">{zh?'放弃修改':'Discard edits'}</Button>
        </Space>
      </Form>
    </>
  );
}
