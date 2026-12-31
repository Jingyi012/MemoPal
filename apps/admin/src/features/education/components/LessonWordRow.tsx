import { ArrowDownOutlined, ArrowUpOutlined, DeleteOutlined, MoreOutlined } from '@ant-design/icons';
import { App, Button, Dropdown, Space, Tag, Typography } from 'antd';
import type { EducationStudyItemAuthorDto } from '../../../types/educationAuthoring';
import { useEducationText } from '../i18n/useEducationText';

type Props = {
  item: EducationStudyItemAuthorDto;
  index: number;
  total: number;
  sorting: boolean;
  move: (direction: -1 | 1) => void;
  edit: () => void;
  publish: () => void;
  retract: () => void;
  remove: () => Promise<unknown>;
};

export function LessonWordRow({ item, index, total, sorting, move, edit, publish, retract, remove }: Props) {
  const { t, language } = useEducationText();
  const { modal } = App.useApp();
  const zh = language === 'zh-Hans';
  const published = item.status === 'Published';
  const options = [
    {
      key: 'up',
      label: t('moveUp'),
      icon: <ArrowUpOutlined />,
      disabled: sorting || index === 0,
      onClick: () => move(-1),
    },
    {
      key: 'down',
      label: t('moveDown'),
      icon: <ArrowDownOutlined />,
      disabled: sorting || index === total - 1,
      onClick: () => move(1),
    },
    {
      key: 'delete',
      disabled: published,
      danger: true,
      label: t('delete'),
      icon: <DeleteOutlined />,
      onClick: () => {
        modal.confirm({
          title: t('deleteConfirm'),
          okText: t('delete'),
          cancelText: t('cancel'),
          okButtonProps: { danger: true },
          onOk: remove,
        });
      },
    },
  ];
  return (
    <div
      style={{
        display: 'flex',
        gap: 12,
        flexWrap: 'wrap',
        alignItems: 'center',
        borderTop: '1px solid #e7eeed',
        paddingBlock: 12,
      }}
    >
      <div style={{ flex: '1 1 210px', minWidth: 0, overflowWrap: 'anywhere' }}>
        <Space wrap>
          <strong>{item.primary}</strong>
          <Tag color={published ? 'green' : 'gold'}>{t(published ? 'published' : 'draft')}</Tag>
        </Space>
        {item.secondary && <div>{item.secondary}</div>}
        <Typography.Text type="secondary">
          {[item.phonetic, item.extra].filter(Boolean).join(' · ')}
        </Typography.Text>
      </div>
      <Space>
        {published ? (
          <Button onClick={retract}>{t('retractItem')}</Button>
        ) : (
          <>
            <Button onClick={edit}>{t('edit')}</Button>
            <Button onClick={publish} type="primary" ghost>
              {t('publishItem')}
            </Button>
          </>
        )}
        <Dropdown trigger={['click']} menu={{ items: options }}>
          <Button
            type="text"
            aria-label={(zh ? '词条操作 · ' : 'Word actions · ') + item.primary}
            icon={<MoreOutlined />}
          />
        </Dropdown>
      </Space>
    </div>
  );
}
