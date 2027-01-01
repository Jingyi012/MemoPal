import { useState } from 'react';
import { Alert, Card, Segmented, Space, Typography } from 'antd';
import ConfigEditorForm from '../../../components/ConfigEditorForm';
import { localizedSettingsSchema } from '../utils/localizedSettingsSchema';
import { normalizeTextSettings } from '../utils/normalizeTextSettings';

type Settings = Record<string, unknown>;
type Props = {
  config: Settings;
  properties: Settings;
  zh: boolean;
  loading: boolean;
  error: string | null;
  onSave: (values: Settings) => Promise<void>;
};

export function TextProviderForm({ config, properties, zh, loading, error, onSave }: Props) {
  const saved = normalizeTextSettings(config);
  const [provider, setProvider] = useState(String(saved.provider));
  // Keep edits local to a provider. Never copy a credential to a different endpoint.
  const [drafts, setDrafts] = useState<Record<string, Settings>>({});
  const changed = provider !== saved.provider;
  const template = provider === 'template';
  const openRouter = provider === 'openrouter';
  const options = [
    { value: 'template', label: zh ? '内置模板' : 'Built-in templates',
      help: zh ? '使用内置内容，无需配置模型或密钥。' : 'Uses built-in content without an external model or API key.' },
    { value: 'gemini', label: 'Gemini',
      help: zh ? '填写模型名称、以 /v1beta 结尾的基础地址和 Gemini 密钥。' : 'Enter a model, a base URL ending in /v1beta and a Gemini key.' },
    { value: 'ollama', label: 'Ollama',
      help: zh ? '填写模型名称及完整的 /api/chat 地址。本地服务可不填密钥。' : 'Enter the model and full /api/chat URL. Local servers can omit the key.' },
    { value: 'openrouter', label: 'OpenRouter',
      help: zh ? '模型使用 provider/model 格式。地址为 https://openrouter.ai/api/v1/chat/completions。' : 'Use a provider/model ID and https://openrouter.ai/api/v1/chat/completions.' },
  ];

  const keys = template ? [] : [
    'model', 'endpoint', 'apiKey', 'batchSize', 'maxConcurrentRequests', 'timeoutSeconds',
    ...(openRouter ? ['maxOutputTokens', 'reasoningEnabled'] : []),
  ];
  const initial: Settings = changed ? { ...saved, model: '', apiKey: '', endpoint: '' } : saved;
  const values = drafts[provider] ?? Object.fromEntries(keys.map(key => [key, initial[key]]));
  const schema = {
    type: 'object',
    additionalProperties: false,
    properties: Object.fromEntries(keys.map(key => {
      const field = properties[key] as Settings;
      if (key === 'apiKey' && provider !== 'ollama') {
        return [key, { ...field, title: zh ? 'API 密钥' : 'API key', pattern: '\\S' }];
      }
      return [key, ['model', 'endpoint'].includes(key) ? { ...field, pattern: '\\S' } : field];
    })),
    ...(template ? {} : { required: ['model', 'endpoint', ...(provider === 'ollama' ? [] : ['apiKey'])] }),
  };

  return (
    <Card title={zh ? '服务提供方' : 'Provider'}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        <Segmented
          aria-label={zh ? '服务提供方' : 'Provider'}
          options={options.map(({ value, label }) => ({ value, label }))}
          value={provider}
          disabled={loading}
          onChange={setProvider}
          style={{ maxWidth: '100%', overflowX: 'auto' }}
        />
        <Typography.Text type="secondary">{options.find(option => option.value === provider)?.help}</Typography.Text>
        {changed && (
          <Alert type="warning" showIcon message={zh
            ? '保存后将替换当前服务的连接配置。切换回原服务可取消本次选择。'
            : 'Saving replaces the current connection. Switch back to cancel this selection.'} />
        )}
        {error && <Alert type="error" message={error} />}
        {(!template || changed) && (
          <ConfigEditorForm
            key={provider}
            loading={loading}
            formData={values}
            schema={zh ? localizedSettingsSchema(schema) : schema}
            uiSchema={{ apiKey: { 'ui:widget': 'password' } }}
            onChange={next => setDrafts(previous => ({ ...previous, [provider]: next }))}
            onSubmit={next => onSave({ ...initial, ...next, apiKey: next.apiKey ?? '', provider })}
          />
        )}
      </Space>
    </Card>
  );
}
