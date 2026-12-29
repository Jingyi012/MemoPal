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
  ['multiLessonPremiumOnly', 'Multiple lessons per course'],
  ['wordPhotosPremiumOnly', 'Photos for individual words'],
  ['customCoverPremiumOnly', 'Uploaded course covers'],
] as const;

const limits = [
  ['customPalaces', 'Custom rooms'],
  ['customLocationsPerPalace', 'Landmarks per room'],
] as const;

function PremiumRoomLimit({ value, onChange }: { value?: number; onChange?: (n: number) => void }) {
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
        Unlimited rooms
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

export default function FeatureLimitsTab() {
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
        action={<Button onClick={() => void editor.refreshConfig()}>Retry</Button>}
      />
    );

  async function save(values: Record<string, unknown>) {
    try {
      // Keep stored limits for older clients without presenting them as current course restrictions.
      await editor.saveConfig({ ...editor.config, ...values });
      void toast.success('Access and limits saved');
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
            <Card title="Personal courses">
              <Typography.Paragraph type="secondary">
                Applies when saving a course. Existing lessons and reviews stay accessible.
              </Typography.Paragraph>
              {access.map(([name, label]) => (
                <Form.Item
                  key={name}
                  name={name}
                  label={label}
                  getValueProps={(value) => ({ value: value ? 'premium' : 'all' })}
                  normalize={(value) => value === 'premium'}
                >
                  <Segmented
                    options={[
                      { value: 'all', label: 'Everyone' },
                      { value: 'premium', label: 'Premium only' },
                    ]}
                  />
                </Form.Item>
              ))}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="Memory rooms">
              <Typography.Paragraph type="secondary">
                Set room and landmark limits separately. Zero rooms blocks new rooms. Existing rooms stay available.
              </Typography.Paragraph>
              {limits.map(([name, label]) => (
                <div key={name}>
                  <Typography.Text strong>{label}</Typography.Text>
                  <Row gutter={12}>
                    {(['free', 'premium'] as const).map((tier) => (
                      <Col span={12} key={tier}>
                        <Form.Item
                          name={[name, tier]}
                          label={tier === 'free' ? 'Free' : 'Premium'}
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
                            <PremiumRoomLimit />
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
            Save access and limits
          </Button>
          <Button htmlType="reset">Discard edits</Button>
        </Space>
      </Form>
    </>
  );
}
