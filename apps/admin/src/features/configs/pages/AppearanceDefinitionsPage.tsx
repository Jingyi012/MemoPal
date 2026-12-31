import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { Image } from 'antd';
import { DefinitionCrudTab } from '../components/DefinitionCrudTab';
import { AppearanceDefinitionForm } from '../components/AppearanceDefinitionForm';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { useAdminAppearanceApi } from '../hooks/useAdminAppearanceApi';
import { useAdminMediaApi } from '../../../hooks/useAdminMediaApi';
import type { AppearanceDefinitionDto, AppearanceDefinitionUpsertRequest } from '../../../types/appearance';

export default function AppearanceDefinitionsPage() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const api = useAdminAppearanceApi();
  const { resolveMediaPath } = useAdminMediaApi();
  const normalizePayload = (payload: AppearanceDefinitionUpsertRequest): AppearanceDefinitionUpsertRequest => ({
    ...payload,
    offsetXPercent: Math.round(Number(payload.offsetXPercent) || 0),
    offsetYPercent: Math.round(Number(payload.offsetYPercent) || 0),
    scalePercent: Math.round(Number(payload.scalePercent) || 100),
    layerOrder: Math.round(Number(payload.layerOrder) || 0),
    assetKey: payload.assetKey?.trim() || payload.key.trim(),
  });
  return (
    <PortalPageContainer
      title={zh ? '外观' : 'Appearance'}
      description={
        zh
          ? '管理头像框、装饰及适用伙伴。'
          : 'Configure profile frames and companion wardrobe items, including companion compatibility and outfit sets.'
      }
      eyebrow={zh ? '权限与个性化' : 'Access & personalization'}
    >
      <DefinitionCrudTab<AppearanceDefinitionDto>
        zh={zh}
        catalog="appearance"
        title={zh ? '外观物品' : 'Appearance item'}
        modalWidth={1120}
        list={api.list}
        create={(payload) => api.create(normalizePayload(payload))}
        update={(id, payload) => api.update(id, normalizePayload(payload))}
        remove={api.remove}
        columns={[
          {
            title: zh ? '预览' : 'Preview',
            dataIndex: 'imageUrl',
            width: 100,
            render: (_, row) =>
              row.imageUrl ? (
                <Image
                  src={resolveMediaPath(row.imageUrl)}
                  width={52}
                  height={52}
                  preview={false}
                  style={{ objectFit: 'contain' }}
                />
              ) : (
                <span>{row.assetKey}</span>
              ),
          },
          { title: zh ? '标识' : 'Key', dataIndex: 'key' },
          { title: zh ? '类型' : 'Type', dataIndex: 'itemType' },
          {
            title: zh ? '学习伙伴' : 'Companions',
            dataIndex: 'companionAvatarKeys',
            ellipsis: true,
            render: (_, row) => row.companionAvatarKeys?.join(', ') || '—',
          },
          { title: zh ? '套装' : 'Set', dataIndex: 'setKey', ellipsis: true },
          { title: zh ? '套装故事' : 'Set story', dataIndex: 'setTitleEn', ellipsis: true },
          { title: zh ? '英文名称' : 'English name', dataIndex: 'titleEn' },
          { title: zh ? '中文名称' : 'Chinese name', dataIndex: 'titleZh' },
          { title: zh ? '解锁等级' : 'Unlock level', dataIndex: 'requiredLevel' },
          { title: zh ? '已启用' : 'Active', dataIndex: 'isActive', valueType: 'switch' },
        ]}
        form={<AppearanceDefinitionForm />}
      />
    </PortalPageContainer>
  );
}
