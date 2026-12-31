import { useSearchParams } from 'react-router-dom';
import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { ProForm, ProFormDigit, ProFormSwitch, ProFormText, ProFormTextArea } from '@ant-design/pro-components';
import { Image, Tabs, Tag } from 'antd';
import { DefinitionCrudTab } from '../components/DefinitionCrudTab';
import { ImageUploadField } from '../../../components/media/ImageUploadField';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { useAdminAvatarsApi } from '../hooks/useAdminAvatarsApi';
import { useAdminMediaApi } from '../../../hooks/useAdminMediaApi';
import type { AvatarDefinitionDto } from '../../../types/avatar';
import { CompanionBondStagesCard } from '../components/CompanionBondStagesCard';
import { CompanionDialogueCard } from '../components/CompanionDialogueCard';
import { validateCompanionArtwork } from '../utils/validateCompanionArtwork';

export default function AvatarDefinitionsPage() {
  const [params, setParams] = useSearchParams();
  const zh = useAdminLanguage().language === 'zh-Hans';
  const api = useAdminAvatarsApi();
  const { resolveMediaPath } = useAdminMediaApi();
  const catalog = (
    <DefinitionCrudTab<AvatarDefinitionDto>
      zh={zh}
      catalog="companions"
      title={zh ? '学习伙伴' : 'Companion'}
      list={api.list}
      create={api.create}
      update={api.update}
      remove={api.remove}
      columns={[
        {
          title: zh ? '学习伙伴' : 'Companion',
          dataIndex: 'imageUrl',
          width: 230,
          render: (_, row) => (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {row.imageUrl ? (
                <Image
                  src={resolveMediaPath(row.imageUrl)}
                  width={48}
                  height={48}
                  preview={false}
                  style={{ objectFit: 'contain' }}
                />
              ) : null}
              <div>
                <strong>{row.titleEn}</strong>
                <div style={{ color: '#888', fontSize: 12 }}>{row.titleZh}</div>
              </div>
            </div>
          ),
        },
        { title: zh ? '标识' : 'Key', dataIndex: 'key', copyable: true, width: 170 },
        {
          title: zh ? '全身图' : 'Full-body art',
          dataIndex: 'companionCharacterImageUrl',
          width: 125,
          render: (_, row) =>
            row.companionCharacterImageUrl ? (
              <Image
                src={resolveMediaPath(row.companionCharacterImageUrl)}
                width={42}
                height={42}
                preview={false}
                style={{ objectFit: 'contain' }}
              />
            ) : (
              <Tag>{zh ? '缺少图片' : 'Missing'}</Tag>
            ),
        },
        {
          title: zh ? '解锁' : 'Unlock',
          dataIndex: 'requiredLevel',
          render: (_, row) => <Tag color={row.requiredLevel <= 1 ? 'green' : 'gold'}>Lv. {row.requiredLevel}</Tag>,
        },
        {
          title: zh ? '状态' : 'Status',
          dataIndex: 'isActive',
          valueType: 'switch',
          render: (_, row) => (
            <Tag color={row.isActive ? 'green' : 'default'}>
              {row.isActive ? (zh ? '已启用' : 'Live') : zh ? '已隐藏' : 'Hidden'}
            </Tag>
          ),
        },
      ]}
      form={
        <>
          <ProFormText
            name="key"
            label={zh ? '标识' : 'Key'}
            rules={[{ required: true }]}
            fieldProps={{ placeholder: 'memory-fox' }}
          />
          <ProFormText name="titleEn" label={zh ? '英文名称' : 'English name'} rules={[{ required: true }]} />
          <ProFormText name="titleZh" label={zh ? '中文名称' : 'Chinese name'} rules={[{ required: true }]} />
          <ProFormTextArea name="descriptionEn" label={zh ? '英文说明' : 'English description'} />
          <ProFormTextArea name="descriptionZh" label={zh ? '中文说明' : 'Chinese description'} />
          <ProFormDigit
            name="requiredLevel"
            label={zh ? '解锁等级' : 'Unlock level'}
            min={1}
            rules={[{ required: true }]}
          />
          <ProFormDigit name="sortOrder" label={zh ? '排序' : 'Sort order'} min={0} />
          <ProFormSwitch name="isActive" label={zh ? '已启用' : 'Active'} initialValue />
          <ProForm.Item
            name="imageUrl"
            label={zh ? '头像图片' : 'Portrait image (server-hosted)'}
            rules={[{ required: true, message: zh ? '请上传头像。' : 'Upload a portrait image.' }]}
          >
            <ImageUploadField category="avatar" />
          </ProForm.Item>
          <ProForm.Item
            name="companionCharacterImageUrl"
            label={zh ? '角色全身图' : 'Full-body character image'}
            extra={
              zh
                ? '上传 1254 × 1254 的透明 PNG，确保装扮对齐。留空时显示头像。'
                : 'Upload a transparent 1254 × 1254 PNG to align wearable layers. Leave blank to use the portrait.'
            }
          >
            <ImageUploadField
              category="companion-character"
              validateFile={validateCompanionArtwork}
              compress={false}
            />
          </ProForm.Item>
        </>
      }
    />
  );
  return (
    <PortalPageContainer
      title={zh ? '学习伙伴' : 'Companions'}
      description={
        zh
          ? '配置伙伴形象、解锁等级、亲密度与对话。'
          : 'Manage companion artwork, unlock levels, relationship progression, and in-game dialogue.'
      }
      eyebrow={zh ? '权限与个性化' : 'Access & personalization'}
    >
      <Tabs
        activeKey={['progression', 'dialogue'].find((key) => key === params.get('tab')) ?? 'companions'}
        onChange={(tab) => setParams({ tab }, { replace: true })}
        items={[
          { key: 'companions', label: zh ? '学习伙伴' : 'Companions', children: catalog },
          {
            key: 'progression',
            label: zh ? '亲密度成长' : 'Relationship progression',
            children: <CompanionBondStagesCard />,
          },
          {
            key: 'dialogue',
            label: zh ? '互动与对话' : 'Interactions & dialogue',
            children: <CompanionDialogueCard />,
          },
        ]}
      />
    </PortalPageContainer>
  );
}
