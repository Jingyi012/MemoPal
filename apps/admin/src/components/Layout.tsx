import './workspace.css';
import { WorkspaceSearch } from './WorkspaceSearch';
import {
  ApartmentOutlined,
  BarChartOutlined,
  CrownOutlined,
  DashboardOutlined,
  ThunderboltOutlined,
  EyeOutlined,
  GlobalOutlined,
  LogoutOutlined,
  ReadOutlined,
  SettingOutlined,
  ShareAltOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { ProLayout } from '@ant-design/pro-components';
import { Button, Dropdown, Flex, Popover, Typography } from 'antd';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { portalMenu, type AdminMenuItem } from '../navigation/adminMenu';
import { adminPaths } from '../navigation/adminPaths';
import { useQuery } from '@tanstack/react-query';
import { educationRelationshipsApi } from '../api/educationRelationshipsApi';
import { educationKeys } from '../features/education/hooks/useEducationRelationships';
import { isVerifiedGuardian } from '../features/education/utils/educationWorkspaceCapabilities';
import { LearningNav } from './LearningNav';
import { learningSection } from '../navigation/learningSetup';
import { useEducationText } from '../features/education/i18n/useEducationText';

type LayoutMenuItem = Omit<AdminMenuItem, 'icon' | 'routes'> & {
  icon?: ReactNode;
  routes?: LayoutMenuItem[];
};

const menuIcons = {
  dashboard: <DashboardOutlined />,
  users: <TeamOutlined />,
  learning: <ReadOutlined />,
  referral: <ShareAltOutlined />,
  moderation: <EyeOutlined />,
  classes: <ApartmentOutlined />,
  reports: <BarChartOutlined />,
  subscriptions: <CrownOutlined />,
  credits: <ThunderboltOutlined />,
  generic: <SettingOutlined />,
};

function mapMenuWithIcons(items: AdminMenuItem[]): LayoutMenuItem[] {
  return items.map(item => ({
    ...item,
    icon: item.icon && menuIcons[item.icon],
    routes: item.routes && mapMenuWithIcons(item.routes),
  }));
}

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const { t, language, setLanguage } = useEducationText();
  const location = useLocation();
  const navigate = useNavigate();
  const userId = user?.id ?? '';
  const links = useQuery({
    queryKey: educationKeys.guardianLinks(userId),
    queryFn: educationRelationshipsApi.listGuardianLinks,
    enabled: !!userId,
  });
  const guardian = isVerifiedGuardian(userId, links.data ?? []);
  const menuItems = portalMenu(isAdmin, guardian, language === 'zh-Hans');
  const section = isAdmin ? learningSection(location.pathname) : undefined;
  const profileContent = <div className="education-profile-popover">
    {user?.email && <>
      <Typography.Text type="secondary">{t('signedInAs')}</Typography.Text>
      <Typography.Text className="education-profile-email">{user.email}</Typography.Text>
    </>}
    <Button block icon={<LogoutOutlined />} onClick={() => {
      logout();
      navigate(adminPaths.login);
    }}>{t('logout')}</Button>
  </div>;

  return (
    <Flex style={{ height: '100vh', width: '100%' }}>
      <ProLayout
        title="MemoPal"
        logo={false}
        fixSiderbar
        style={{ width: '100%' }}
        contentWidth="Fluid"
        siderWidth={248}
        location={{ pathname: section ? adminPaths.education : location.pathname }}
        menu={{ defaultOpenAll: !isAdmin }}
        contentStyle={{ padding: '24px clamp(14px, 3vw, 32px) 36px', width: '100%', maxWidth: '100%' }}
        token={{
          bgLayout: '#f4f7f5',
          pageContainer: {
            colorBgPageContainer: '#f4f7f5',
            colorBgPageContainerFixed: '#f4f7f5',
          },
          sider: {
            colorMenuBackground: '#ffffff',
            colorBgCollapsedButton: '#ffffff',
          },
          header: {
            colorBgHeader: '#ffffff',
            colorHeaderTitle: '#193c38',
          },
        }}
        route={{ routes: mapMenuWithIcons(menuItems) }}
        menuItemRender={(item, dom) => item.path ? <Link to={item.path} aria-label={item.name} title={item.name}>{dom}</Link> : dom}
        actionsRender={() => [
          ...(isAdmin ? [<WorkspaceSearch key="find" guardian={guardian} zh={language==='zh-Hans'}/>] : []),
          <Dropdown key="language" trigger={['click']} placement="topLeft" menu={{
            selectable: true, selectedKeys: [language],
            items: [{ key: 'zh-Hans', label: t('zhHans') }, { key: 'en', label: t('english') }],
            onClick: ({ key }) => setLanguage(key === 'zh-Hans' ? 'zh-Hans' : 'en'),
          }}>
            <Button type="text" className="education-profile-trigger" aria-label={t('language')} icon={<GlobalOutlined />}>
              <span className="education-profile-username">{language === 'zh-Hans' ? t('zhHans') : t('english')}</span>
            </Button>
          </Dropdown>,
          <Popover key="profile" trigger="click" placement="rightBottom" title={t('profile')} content={profileContent}>
            <Button className="education-profile-trigger" type="text" aria-label={t('profile')} icon={<UserOutlined />}>
              <span className="education-profile-username">{user?.displayName?.trim() || t('profile')}</span>
            </Button>
          </Popover>,
        ]}
      >
        {section && <LearningNav section={section} />}
        <Outlet />
      </ProLayout>
    </Flex>
  );
}
