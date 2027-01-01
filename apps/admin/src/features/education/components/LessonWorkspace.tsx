import { BookOutlined, PictureOutlined, SettingOutlined } from '@ant-design/icons';
import { Card, Tabs } from 'antd';
import type { ReactNode } from 'react';
import { useEducationText } from '../i18n/useEducationText';

interface LessonWorkspaceProps {
  count: number;
  actions: ReactNode;
  children: ReactNode;
  pictures: ReactNode;
  settings: ReactNode;
}

export function LessonWorkspace({ count, actions, children, pictures, settings }: LessonWorkspaceProps) {
  const zh = useEducationText().language === 'zh-Hans';
  return (
    <Card className="lesson-workspace">
      <Tabs
        items={[
          {
            key: 'words',
            icon: <BookOutlined />,
            label: zh ? '词表' : 'Word list',
            children: (
              <>
                <div className="lesson-word-tools">
                  <strong>{zh ? `${count} 个词` : `${count} ${count === 1 ? 'word' : 'words'}`}</strong>
                  {actions}
                </div>
                {children}
              </>
            ),
          },
          {
            key: 'pictures',
            icon: <PictureOutlined />,
            label: zh ? '词语图片' : 'Word images',
            children: pictures,
          },
          {
            key: 'settings',
            icon: <SettingOutlined />,
            label: zh ? '课节设置' : 'Lesson settings',
            children: settings,
          },
        ]}
      />
    </Card>
  );
}
