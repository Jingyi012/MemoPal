import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { Button, Form, Image, message } from 'antd';
import { useState } from 'react';
import { adminMediaApi } from '../../../api/adminMediaApi';
import { ImageUploadField } from '../../../components/media/ImageUploadField';
import { ProFormDigit, ProFormSelect, ProFormText } from '@ant-design/pro-components';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import type { MilestoneDefinitionDto } from '../../../types/config';
import { DefinitionCrudTab } from '../components/DefinitionCrudTab';
import { useAdminConfigsApi } from '../hooks/useAdminConfigsApi';

function BadgeArtwork({
  value,
  onChange,
  onBusy,
}: {
  value?: string;
  onChange?: (value: string) => void;
  onBusy: (busy: boolean) => void;
}) {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const [busy, setBusy] = useState(false);
  return (
    <>
      <ImageUploadField
        category="achievement"
        uploadLabel={zh ? '上传徽章' : 'Upload badge'}
        value={value}
        onChange={onChange}
        onUploadingChange={(next) => {
          setBusy(next);
          onBusy(next);
        }}
        onUploadError={() => void message.error(zh ? '徽章上传失败，请换一张图片重试。' : 'Could not upload the badge. Try another image.')}
      />
      {value && (
        <Button type="link" disabled={busy} onClick={() => onChange?.('')}>
          {zh ? '恢复自动配图' : 'Use automatic artwork'}
        </Button>
      )}
    </>
  );
}

export default function MilestoneDefinitionsPage() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const conditions = [
    { label: zh ? '玩家等级' : 'Player level', value: 'level' },
    { label: zh ? '完成练习次数' : 'Practice sessions completed', value: 'lessons_completed' },
    { label: zh ? '练习过的不同记忆条目' : 'Different memory items practised', value: 'words_learned' },
    { label: zh ? '当前连续学习天数' : 'Current streak (days)', value: 'streak_days' },
    { label: zh ? '最长连续学习天数' : 'Best streak (days)', value: 'longest_streak' },
    { label: zh ? '累计经验值' : 'Total XP earned', value: 'xp_earned' },
  ];
  const [uploading, setUploading] = useState(false);
  const {
    listMilestoneDefinitions,
    createMilestoneDefinition,
    updateMilestoneDefinition,
    deleteMilestoneDefinition,
  } = useAdminConfigsApi();

  return (
    <PortalPageContainer
      title={zh ? '成就' : 'Achievements'}
      description={
        zh
          ? '配置成就徽章、解锁条件和奖励。'
          : 'Define the achievements that celebrate meaningful learning progress.'
      }
      eyebrow={zh ? '成长与奖励' : 'Progress & rewards'}
    >
      <DefinitionCrudTab<MilestoneDefinitionDto>
        zh={zh}
        catalog="achievements"
        title={zh ? '成就' : 'Achievement'}
        submitDisabled={uploading}
        list={listMilestoneDefinitions}
        create={createMilestoneDefinition}
        update={updateMilestoneDefinition}
        remove={deleteMilestoneDefinition}
        columns={[
          {
            title: zh ? '徽章' : 'Badge',
            dataIndex: 'imagePath',
            search: false,
            width: 98,
            render: (_, row) =>
              row.imagePath ? (
                <Image
                  alt={row.title}
                  width={52}
                  height={52}
                  style={{ objectFit: 'contain' }}
                  src={adminMediaApi.resolveMediaUrl(row.imagePath)}
                />
              ) : (
                zh ? '自动配图' : 'Automatic'
              ),
          },
          { title: zh ? '标识' : 'Key', dataIndex: 'key' },
          { title: zh ? '标题' : 'Title', dataIndex: 'title' },
          {
            title: zh ? '解锁条件' : 'Condition Type',
            dataIndex: 'conditionType',
            render: (_, row) =>
              conditions.find((item) => item.value === row.conditionType)?.label ?? row.conditionType,
          },
          { title: zh ? '目标值' : 'Condition Value', dataIndex: 'conditionValue' },
        ]}
        form={
          <>
            <ProFormText
              name="key"
              label={zh ? '标识' : 'Key'}
              rules={[{ required: true }]}
              fieldProps={{
                placeholder: zh
                  ? '唯一标识，例如 lessons_completed_10'
                  : 'Enter unique key (e.g., lessons_completed_10)',
              }}
            />
            <ProFormText
              name="title"
              label={zh ? '标题' : 'Title'}
              rules={[{ required: true }]}
              fieldProps={{ placeholder: zh ? '输入成就名称' : 'Enter milestone title' }}
            />
            <ProFormText
              name="description"
              label={zh ? '说明' : 'Description'}
              fieldProps={{ placeholder: zh ? '输入成就说明（选填）' : 'Enter milestone description (optional)' }}
            />
            <Form.Item
              name="imagePath"
              label={zh ? '徽章图片' : 'Badge artwork'}
              extra={
                zh
                  ? '建议使用透明背景方形图片。留空时按解锁条件自动配图。'
                  : 'Use a square image with a transparent background, or leave blank for artwork based on the unlock condition.'
              }
            >
              <BadgeArtwork onBusy={setUploading} />
            </Form.Item>
            <ProFormSelect
              name="conditionType"
              label={zh ? '解锁条件' : 'Unlock when'}
              placeholder={zh ? '选择解锁条件' : 'Select condition type'}
              rules={[{ required: true }]}
              options={conditions}
            />
            <ProFormDigit
              name="conditionValue"
              label={zh ? '目标值' : 'Target'}
              rules={[{ required: true }]}
              min={1}
              fieldProps={{ placeholder: zh ? '输入目标值' : 'Enter target value' }}
            />
          </>
        }
      />
    </PortalPageContainer>
  );
}
