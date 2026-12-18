import { Button, Form, Image, message } from 'antd';
import { useState } from 'react';
import { adminMediaApi } from '../../../api/adminMediaApi';
import { ImageUploadField } from '../../../components/media/ImageUploadField';
import { PortalSectionNav } from "../../../components/PortalSectionNav";
import { ProFormDigit, ProFormSelect, ProFormText } from '@ant-design/pro-components';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import type { MilestoneDefinitionDto } from '../../../types/config';
import { DefinitionCrudTab } from '../components/DefinitionCrudTab';
import { useAdminConfigsApi } from '../hooks/useAdminConfigsApi';

function BadgeArtwork({ value, onChange, onBusy }: {
  value?: string; onChange?: (value: string) => void; onBusy: (busy: boolean) => void;
}) {
  const [busy, setBusy] = useState(false);
  return <>
    <ImageUploadField category="achievement" uploadLabel="Upload badge" value={value} onChange={onChange}
      onUploadingChange={next => { setBusy(next); onBusy(next); }} onUploadError={() => void message.error('Could not upload the badge. Try another image.')} />
    {value && <Button type="link" disabled={busy} onClick={() => onChange?.('')}>Use automatic artwork</Button>}
  </>;
}

export default function MilestoneDefinitionsPage() {
  const [uploading, setUploading] = useState(false);
  const {
    listMilestoneDefinitions,
    createMilestoneDefinition,
    updateMilestoneDefinition,
    deleteMilestoneDefinition,
  } = useAdminConfigsApi();

  return (
    <PortalPageContainer title="Achievements" description="Define the achievements that celebrate meaningful learning progress." eyebrow="Gamification" navigation={<PortalSectionNav section="configs" />}>
      <DefinitionCrudTab<MilestoneDefinitionDto>
        title="Achievement"
        submitDisabled={uploading}
        list={listMilestoneDefinitions}
        create={createMilestoneDefinition}
        update={updateMilestoneDefinition}
        remove={deleteMilestoneDefinition}
        columns={[
          { title: 'Badge', dataIndex: 'imagePath', search: false, width: 98,
            render: (_, row) => row.imagePath ? <Image alt={row.title} width={52} height={52} style={{ objectFit: 'contain' }}
              src={adminMediaApi.resolveMediaUrl(row.imagePath)} /> : 'Automatic' },
          { title: 'Key', dataIndex: 'key' },
          { title: 'Title', dataIndex: 'title' },
          { title: 'Condition Type', dataIndex: 'conditionType' },
          { title: 'Condition Value', dataIndex: 'conditionValue' },
        ]}
        form={
          <>
            <ProFormText
              name='key'
              label='Key'
              rules={[{ required: true }]}
              fieldProps={{ placeholder: 'Enter unique key (e.g., lessons_completed_10)' }}
            />
            <ProFormText
              name='title'
              label='Title'
              rules={[{ required: true }]}
              fieldProps={{ placeholder: 'Enter milestone title' }}
            />
            <ProFormText
              name='description'
              label='Description'
              fieldProps={{ placeholder: 'Enter milestone description (optional)' }}
            />
            <Form.Item name="imagePath" label="Badge artwork" extra="Use a square image with a transparent background, or leave blank for artwork based on the unlock condition.">
              <BadgeArtwork onBusy={setUploading} />
            </Form.Item>
            <ProFormSelect
              name='conditionType'
              label='Unlock when'
              placeholder='Select condition type'
              rules={[{ required: true }]}
              options={[
                { label: 'Player level', value: 'level' },
                { label: 'Practice sessions completed', value: 'lessons_completed' },
                { label: 'Different memory items practised', value: 'words_learned' },
                { label: 'Current streak (days)', value: 'streak_days' },
                { label: 'Best streak (days)', value: 'longest_streak' },
                { label: 'Total XP earned', value: 'xp_earned' },
              ]}
            />
            <ProFormDigit
              name='conditionValue'
              label='Target'
              rules={[{ required: true }]}
              min={1}
              fieldProps={{ placeholder: 'Enter target value' }}
            />
          </>
        }
      />
    </PortalPageContainer>
  );
}
