import { Alert, Button, Card, Col, Form, InputNumber, Row, Space, Switch, Typography } from 'antd';
import {
  defaultPracticeRules,
  isPracticeRules,
  type PracticeRules,
} from '../../../../../../shared/learning/practiceRules';
import { PracticePreview } from './PracticePreview';

type Props = {
  initial: PracticeRules;
  saving: boolean;
  error: string | null;
  onSave: (rules: PracticeRules) => Promise<void>;
};

const practiceSections = [
  {
    title: 'Prompts per lesson',
    fields: [
      { name: 'listeningLimit', label: 'Listening prompts', min: 1, max: 10 },
      { name: 'speakingLimit', label: 'Speaking prompts', min: 1, max: 10 },
    ],
  },
  {
    title: 'Choices per question',
    fields: [
      { name: 'listeningChoices', label: 'Listening choices', min: 2, max: 4 },
      { name: 'matchingChoices', label: 'Picture, meaning & room choices', min: 2, max: 4 },
    ],
  },
  {
    title: 'Spelling & dictation',
    fields: [
      { name: 'initialSpellingWords', label: 'Spelling warm-up', min: 1, max: 2 },
      { name: 'dictationsBetweenTiles', label: 'Dictations between tile puzzles', min: 1, max: 4 },
    ],
  },
] as const;

export function PracticeRulesForm({ initial, saving, error, onSave }: Props) {
  const [form] = Form.useForm<PracticeRules>();
  const draft = Form.useWatch([], form) ?? initial;
  const changed = Object.keys(initial).some(
    (key) => draft[key as keyof PracticeRules] !== initial[key as keyof PracticeRules],
  );

  async function save(values: PracticeRules) {
    if (!isPracticeRules(values)) return;
    try {
      await onSave(values);
    } catch {
      // The editor exposes the API error inline and keeps unsaved input.
    }
  }

  return (
    <Row gutter={[20, 20]}>
      <Col xs={24} xl={14}>
        <Card
          title="Practice per lesson"
          extra={changed && <Typography.Text type="warning">Unsaved changes</Typography.Text>}
        >
          <Form
            form={form}
            layout="vertical"
            initialValues={initial}
            onFinish={save}
            disabled={saving}
            requiredMark={false}
          >
            <Typography.Paragraph type="secondary">
              Room recall shares its choice limit with picture and meaning questions. Short lessons use only the words available.
            </Typography.Paragraph>
            {practiceSections.map(({ title, fields }) => (
              <section key={title}>
                <Typography.Title level={5}>{title}</Typography.Title>
                <Row gutter={16}>
                  {fields.map(({ name, label, min, max }) => (
                    <Col key={name} xs={24} sm={12}>
                      <Form.Item
                        label={label}
                        name={name}
                        extra={`Range ${min}–${max}`}
                        rules={[
                          {
                            required: true,
                            type: 'integer',
                            min,
                            max,
                            message: `Choose a whole number from ${min} to ${max}.`,
                          },
                        ]}
                      >
                        <InputNumber min={min} max={max} style={{ width: '100%' }} />
                      </Form.Item>
                    </Col>
                  ))}
                </Row>
              </section>
            ))}
            <Space size="large" wrap>
              <Form.Item label="Picture match" name="includePicture" valuePropName="checked">
                <Switch />
              </Form.Item>
              <Form.Item label="Meaning match" name="includeMeaning" valuePropName="checked">
                <Switch />
              </Form.Item>
            </Space>
            {error && <Alert type="error" showIcon message={error} />}
            <Space wrap>
              <Button
                type="primary"
                htmlType="submit"
                loading={saving}
                disabled={saving || !changed || !isPracticeRules(draft)}
              >
                Save practice
              </Button>
              <Button onClick={() => form.resetFields()} disabled={!changed || saving}>
                Discard edits
              </Button>
              <Button type="link" onClick={() => form.setFieldsValue(defaultPracticeRules)}>
                Use defaults
              </Button>
            </Space>
          </Form>
        </Card>
      </Col>
      <Col xs={24} xl={10}>
        {isPracticeRules(draft) ? (
          <PracticePreview rules={draft} />
        ) : (
          <Alert type="warning" message="Enter valid limits to preview this lesson." />
        )}
      </Col>
    </Row>
  );
}
