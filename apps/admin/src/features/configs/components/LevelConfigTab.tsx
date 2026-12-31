import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { Alert, Button, Skeleton, Space, Tabs } from 'antd';
import AdvancedJsonEditor from '../../../components/AdvancedJsonEditor';
import ConfigEditorForm from '../../../components/ConfigEditorForm';
import { useConfigEditor } from '../../../hooks/useConfigEditor';
import { LEVEL_CONFIGS_DEFAULT, LEVEL_CONFIGS_SCHEMA } from '../../../schemas/systemSettings';

export function LevelConfigTab() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const { xpPerLevel, levelTitles } = LEVEL_CONFIGS_SCHEMA.properties;
  const { level, titleEn, titleZh } = levelTitles.items.properties;
  const schema = zh
    ? {
        ...LEVEL_CONFIGS_SCHEMA,
        title: '等级设置',
        properties: {
          xpPerLevel: { ...xpPerLevel, title: '每级所需经验值', description: '每一级使用相同的经验门槛。' },
          levelTitles: {
            ...levelTitles,
            title: '等级称号',
            description: '达到起始等级后生效，直到解锁下一个称号。',
            items: {
              ...levelTitles.items,
              properties: {
                level: { ...level, title: '起始等级' },
                titleEn: { ...titleEn, title: '英文称号' },
                titleZh: { ...titleZh, title: '中文称号' },
              },
            },
          },
        },
      }
    : LEVEL_CONFIGS_SCHEMA;
  const { config, isLoading, error, saveConfig, loadError, isInitialLoad, refreshConfig } = useConfigEditor({
    configKey: 'level.configs',
    defaultValue: LEVEL_CONFIGS_DEFAULT as unknown as Record<string, unknown>,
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

  const handleSubmit = async (data: Record<string, unknown>) => {
    await saveConfig(data);
  };

  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      {error && <Alert type="error" message="Error" description={error} showIcon closable />}

      <Alert
        type="info"
        message={zh ? '等级设置' : 'Level Progress'}
        description={
          zh
            ? '修改经验门槛后，现有用户等级会重新计算，已获得的经验值保持不变。伙伴解锁条件请前往学习伙伴设置。'
            : 'Saving a new XP target recalculates levels for existing learners. Their earned XP stays unchanged. Manage companion unlock levels in Companions.'
        }
        showIcon
        style={{ marginBottom: 16 }}
      />

      <Tabs
        items={[
          {
            key: 'form',
            label: zh ? '等级与称号' : 'Form Editor',
            children: (
              <ConfigEditorForm
                schema={schema}
                formData={config}
                onSubmit={handleSubmit}
                title={zh ? '等级设置' : 'Level Progress'}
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
                schema={schema}
                onSubmit={handleSubmit}
                title={zh ? '高级等级设置' : 'Advanced Level Progress'}
                loading={isLoading}
              />
            ),
          },
        ]}
      />
    </Space>
  );
}
