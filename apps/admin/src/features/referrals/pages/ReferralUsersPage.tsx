import {useAdminLanguage} from '../../../i18n/adminLanguage';
import { PortalSectionNav } from "../../../components/PortalSectionNav";
import { FilterOutlined, ReloadOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, Space, Tag } from 'antd';
import { useMemo, useState, useRef } from 'react';
import { PortalPageContainer } from '../../../components/PortalPageContainer';
import type { ReferralRecordView, ReferralUserView } from '../../../types/referral';
import { useAdminReferralsApi } from '../hooks/useAdminReferralsApi';

function formatDateTime(value?: string | null) {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function ReferralUsersPage() {
  const zh=useAdminLanguage().language==='zh-Hans';
  const records=useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const { listReferralUsers, listReferralRecords } = useAdminReferralsApi();
  const [selectedReferrer, setSelectedReferrer] = useState<ReferralUserView | null>(null);

  const selectedTag = useMemo(() => {
    if (!selectedReferrer) return null;
    return `${selectedReferrer.displayName} (${selectedReferrer.referralCode})`;
  }, [selectedReferrer]);

  return (
    <PortalPageContainer title={zh ? '邀请记录' : 'Referral activity'} description={zh ? '选择邀请人查看兑换明细和已发放的奖励。' : 'Explore referrers, redeemed invitations and the rewards they earned.'} eyebrow={zh ? '邀请计划' : 'Referral program'} navigation={<PortalSectionNav />}>
      <Space direction='vertical' size={16} style={{ width: '100%' }}>
        <Card className='portal-table-card' title={zh ? '邀请人' : 'Referrers'}>
          <ProTable<ReferralUserView>
        scroll={{ x: 960 }}
            rowKey='userId'
            search={{ labelWidth: 'auto' }}
            options={false}
            pagination={{ pageSize: 20 }}
            request={async (params) => {
              const search = String(params.search || '');
              const pageNumber = params.current || 1;
              const pageSize = params.pageSize || 20;
              const page = await queryClient.fetchQuery({
                queryKey: ['admin-referrals', 'users', pageNumber, pageSize, search],
                queryFn: () => listReferralUsers(pageNumber, pageSize, search),
              });
              return {
                data: page.data,
                success: page.success,
                total: page.pagination.totalCount,
              };
            }}
            columns={[
              {title:zh?'搜索':'Search',dataIndex:'search',hideInTable:true,fieldProps:{placeholder:zh?'姓名、邮箱或邀请码':'Name, email or code'}},
              { title: zh ? '姓名' : 'Name', dataIndex: 'displayName', search: false },
              { title: zh ? '邮箱' : 'Email', dataIndex: 'email', search: false },
              { title: zh ? '邀请码' : 'Referral Code', dataIndex: 'referralCode', search: false, width: 150 },
              { title: zh ? '成功邀请' : 'Referrals', dataIndex: 'successfulReferrals', width: 96, search: false },
              { title: zh ? 'AI 积分' : 'AI credits', dataIndex: 'totalAiCreditsAwarded', width: 100, search: false },
              { title: zh ? '会员天数' : 'Premium Days', dataIndex: 'totalPremiumDaysAwarded', width: 120, search: false },
              {
                title: zh ? '最近邀请' : 'Last Referral',
                dataIndex: 'lastReferralAt',
                width: 170,
                search: false,
                render: (_, row) => formatDateTime(row.lastReferralAt),
              },
              {
                title: zh ? '操作' : 'Actions',
                width: 130,
                search: false,
                render: (_, row) => (
                  <Button
                    icon={<FilterOutlined />}
                    onClick={() => {setSelectedReferrer(row); records.current?.scrollIntoView({block:'start'});}}
                    type={selectedReferrer?.userId === row.userId ? 'primary' : 'default'}
                  >
                    {zh ? '查看记录' : 'View Records'}
                  </Button>
                ),
              },
            ]}
          />
        </Card>

        <div ref={records} style={{scrollMarginTop:72}}/>
        <Card
          className='portal-table-card'
          title={zh ? '兑换明细' : 'Referral records'}
          extra={
            <Space>
              {selectedTag ? <Tag color='cyan'>{selectedTag}</Tag> : <Tag>{zh ? '所有邀请人' : 'All Referrers'}</Tag>}
              <Button
                icon={<ReloadOutlined />}
                onClick={() => setSelectedReferrer(null)}
                disabled={!selectedReferrer}
              >
                {zh ? '清除筛选' : 'Clear Filter'}
              </Button>
            </Space>
          }
        >
          <ProTable<ReferralRecordView>
        scroll={{ x: 960 }}
            rowKey='id'
            search={{ labelWidth: 'auto' }}
            options={false}
            key={selectedReferrer?.userId ?? 'all-referrers'}
            pagination={{ pageSize: 20 }}
            request={async (params) => {
              const search = String(
                params.search || ''
              );
              const pageNumber = params.current || 1;
              const pageSize = params.pageSize || 20;
              const referrerUserId = selectedReferrer?.userId;
              const page = await queryClient.fetchQuery({
                queryKey: ['admin-referrals', 'records', pageNumber, pageSize, search, referrerUserId ?? 'all'],
                queryFn: () => listReferralRecords(pageNumber, pageSize, search, referrerUserId),
              });
              return {
                data: page.data,
                success: page.success,
                total: page.pagination.totalCount,
              };
            }}
            columns={[
              {title:zh?'搜索':'Search',dataIndex:'search',hideInTable:true,fieldProps:{placeholder:zh?'姓名或邀请码':'Name or code'}},
              { title: zh ? '邀请码' : 'Code', dataIndex: 'referralCode', search: false, width: 130 },
              { title: zh ? '邀请人' : 'Referrer', dataIndex: 'referrerDisplayName', search: false },
              { title: zh ? '受邀人' : 'Referee', dataIndex: 'refereeDisplayName', search: false },
              { title: zh ? '邀请人积分' : 'Inviter AI credits', dataIndex: 'inviterRewardAiCredits', width: 90, search: false },
              { title: zh ? '邀请人会员天数' : 'Inviter Premium', dataIndex: 'inviterRewardPremiumDays', width: 120, search: false },
              { title: zh ? '受邀人积分' : 'Invitee AI credits', dataIndex: 'inviteeRewardAiCredits', width: 90, search: false },
              { title: zh ? '受邀人会员天数' : 'Invitee Premium', dataIndex: 'inviteeRewardPremiumDays', width: 120, search: false },
              {
                title: zh ? '兑换时间' : 'Redeemed At',
                dataIndex: 'redeemedAt',
                width: 170,
                search: false,
                render: (_, row) => formatDateTime(row.redeemedAt),
              },
            ]}
          />
        </Card>
      </Space>
    </PortalPageContainer>
  );
}
