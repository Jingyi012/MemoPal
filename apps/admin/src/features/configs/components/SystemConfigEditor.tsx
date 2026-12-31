import { Alert, Button, Skeleton, Space, Tabs } from 'antd';
import type { UiSchema } from '@rjsf/utils';
import ConfigEditorForm from '../../../components/ConfigEditorForm';
import AdvancedJsonEditor from '../../../components/AdvancedJsonEditor';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { localizedSettingsSchema } from '../utils/localizedSettingsSchema';

type Props = {
  configKey: string;
  defaults: object;
  schema: Record<string, unknown>;
  uiSchema?: UiSchema;
};

export function SystemConfigEditor({ configKey, defaults, schema, uiSchema }: Props) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const { config, isLoading, isInitialLoad, error, loadError, refreshConfig, saveConfig } = useConfigEditor({
    configKey,
    defaultValue: defaults as Record<string, unknown>,
  });
  if (isInitialLoad) return <Skeleton active />;
  if (loadError)
    return (
      <Alert
        type="error"
        showIcon
        message={loadError}
        action={<Button onClick={() => void refreshConfig()}>{zh ? '重试' : 'Retry'}</Button>}
      />
    );
  const displaySchema = zh ? localizedSettingsSchema(schema) : schema;
  const title = String(displaySchema.title);
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      {error && <Alert type="error" message={error} showIcon />}
      <Tabs
        items={[
          {
            key: 'form',
            label: zh ? '编辑设置' : 'Settings',
            children: (
              <ConfigEditorForm
                title={title}
                schema={displaySchema}
                uiSchema={uiSchema}
                formData={config}
                onSubmit={saveConfig}
                loading={isLoading}
              />
            ),
          },
          {
            key: 'advanced',
            label: zh ? '高级编辑（JSON）' : 'Advanced (JSON)',
            children: (
              <AdvancedJsonEditor
                value={config}
                title={title}
                schema={schema}
                onSubmit={saveConfig}
                loading={isLoading}
              />
            ),
          },
        ]}
      />
    </Space>
  );
}
