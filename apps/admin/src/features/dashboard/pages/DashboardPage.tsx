import {
  AlertOutlined,
  CrownOutlined,
  FileTextOutlined,
  TeamOutlined,
  ReadOutlined,
  RightOutlined,
  SlidersOutlined,
  ReloadOutlined,
  CreditCardOutlined,
} from '@ant-design/icons';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Card, Skeleton } from 'antd';
import { Link } from 'react-router-dom';
import { adminDashboardApi } from '../../../api/adminDashboardApi';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import { adminPaths } from '../../../navigation/adminPaths';
import { useAdminLanguage } from '../../../i18n/adminLanguage';

export default function DashboardPage() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const dashboard = useQuery({ queryKey: ['admin-dashboard'], queryFn: adminDashboardApi.get });
  const data = dashboard.data;
  const stats = data
    ? [
        {
          title: zh ? '用户总数' : 'Users',
          value: data.totalUsers,
          path: adminPaths.users,
          icon: TeamOutlined,
          detail: zh ? '近 7 天新增 ' + data.newUsersLast7Days : '+' + data.newUsersLast7Days + ' in 7 days',
        },
        {
          title: zh ? '有效 Premium 会员' : 'Premium users',
          value: data.activePremiumUsers,
          path: adminPaths.aiCredits + '?tab=subscriptions',
          icon: CrownOutlined,
        },
        {
          title: zh ? '待处理记忆集举报' : 'Reported sets awaiting action',
          value: data.reportedCommunityMemorySets,
          path: adminPaths.communityMemorySets,
          icon: AlertOutlined,
          attention: true,
        },
        {
          title: zh ? '逾期订阅' : 'Past-due subscriptions',
          value: data.pastDueSubscriptions,
          path: adminPaths.aiCredits + '?tab=subscriptions',
          icon: CreditCardOutlined,
          attention: true,
        },
      ]
    : [];
  const actions = [
    {
      path: adminPaths.educationCourses,
      title: zh ? '管理课程' : 'Manage courses',
      detail: zh ? '编辑单元、词表和练习' : 'Edit lessons, words and practice',
      icon: ReadOutlined,
    },
    {
      path: adminPaths.education,
      title: zh ? '学习设置' : 'Open learning setup',
      detail: zh ? '调整练习节奏、升级和奖励' : 'Practice rules, levels and rewards',
      icon: SlidersOutlined,
    },
    {
      path: adminPaths.palaceScenes,
      title: zh ? '记忆房间' : 'Memory rooms',
      detail: zh ? '房间草稿' : 'Draft memory rooms',
      icon: FileTextOutlined,
      count: data?.draftPalaceScenes,
    },
    {
      path: adminPaths.aiCredits + '?tab=premium',
      title: zh ? 'Premium 方案' : 'Premium plans',
      detail: zh ? '查看订阅价格和权益' : 'Review prices and benefits',
      icon: CrownOutlined,
    },
  ];
  return (
    <PortalPageContainer
      title={zh ? '运营概览' : 'Operations overview'}
      eyebrow="MemoPal"
      actions={
        <Button icon={<ReloadOutlined />} loading={dashboard.isFetching} onClick={() => void dashboard.refetch()}>
          {zh ? '刷新' : 'Refresh'}
        </Button>
      }
    >
      {dashboard.isError && (
        <Alert
          type="error"
          showIcon
          message={
            zh ? '运营数据加载失败，请刷新重试。' : 'Could not load the operations overview. Refresh to retry.'
          }
        />
      )}
      {!data && dashboard.isLoading && (
        <Card>
          <Skeleton active />
        </Card>
      )}
      <div className="ops-stats">
        {stats.map(({ path, title, value, icon: Icon, detail, attention }) => (
          <Link key={title} to={path} className={attention && value ? 'attention' : ''}>
            <div>
              <Icon aria-hidden />
              {title}
            </div>
            <strong>{value.toLocaleString()}</strong>
            {detail && <small>{detail}</small>}
            <RightOutlined aria-hidden />
          </Link>
        ))}
      </div>
      <h3 className="ops-title">{zh ? '常用操作' : 'Quick actions'}</h3>
      <div className="ops-actions">
        {actions.map(({ path, title, detail, icon: Icon, count }) => (
          <Link key={path} to={path}>
            <Icon aria-hidden />
            <div>
              <strong>{title}</strong>
              <span>{detail}</span>
            </div>
            {count !== undefined && <b>{count}</b>}
            <RightOutlined aria-hidden />
          </Link>
        ))}
      </div>
    </PortalPageContainer>
  );
}
