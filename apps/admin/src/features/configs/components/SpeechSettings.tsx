import { Alert, Button, Card, Form, Select, Skeleton, Switch, message } from 'antd';
import { defaultSpeechRules, speechLocales, type SpeechRules } from '../../../../../../shared/learning/speechRules';
import { useConfigEditor } from '../../../hooks/useConfigEditor';

export function SpeechSettings({ zh }: { zh: boolean }) {
  const editor = useConfigEditor({ configKey: 'learning.speech', defaultValue: defaultSpeechRules });
  const [toast, context] = message.useMessage();
  if (editor.isInitialLoad) return <Skeleton active />;
  if (editor.loadError) return <Alert type="error" message={editor.loadError}
    action={<Button onClick={() => void editor.refreshConfig()}>{zh ? '重试' : 'Retry'}</Button>} />;
  return <>
    {context}
    <SpeechForm key={JSON.stringify(editor.config)} zh={zh} initial={editor.config} saving={editor.isLoading}
      onSave={async values => {
        try {
          await editor.saveConfig(values);
          void toast.success(zh ? '跟读设置已保存' : 'Speaking settings saved');
        } catch { /* The editor keeps the draft and shows the API error below. */ }
      }} />
    {editor.error && <Alert type="error" message={editor.error} />}
  </>;
}

export function SpeechForm({ zh, initial, saving, onSave }: {
  zh: boolean; initial: Record<string, unknown>; saving: boolean; onSave: (rules: SpeechRules) => Promise<void>;
}) {
  return <Card title={zh ? '设备跟读' : 'Device recognition'} style={{ maxWidth: 720 }}>
    <Form<SpeechRules> layout="vertical" initialValues={initial} disabled={saving} onFinish={onSave} requiredMark={false}>
      <Form.Item name="languages" label={zh ? '自动识别语言' : 'Languages for automatic checks'}
        extra={zh ? '识别能力取决于设备。其他语言仍可录音回听。' : 'Support varies by device. Other languages still allow playback.'}
        rules={[{ required: true, type: 'array', min: 1 }]}>
        <Select mode="multiple" maxTagCount={6} optionFilterProp="label"
          options={Object.entries(speechLocales).map(([value, label]) => ({ value, label }))} />
      </Form.Item>
      <Form.Item name="acceptCloseAlternative" valuePropName="checked"
        label={zh ? '接受高可信度的第二候选' : 'Accept close alternatives'}
        extra={zh ? '仍须完整匹配目标词，关闭后只检查首选结果。' : 'Requires an exact word match. Turn off to check only the top result.'}>
        <Switch />
      </Form.Item>
      <Button type="primary" htmlType="submit" loading={saving}>{zh ? '保存跟读设置' : 'Save speaking settings'}</Button>
    </Form>
  </Card>;
}
