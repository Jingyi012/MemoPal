import { EditOutlined } from '@ant-design/icons';
import {
  ModalForm,
  ProFormDateTimePicker,
  ProFormSelect,
  ProFormSwitch,
  ProFormDependency,
  ProTable,
} from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { useMutation } from '@tanstack/react-query';
import { useQueryClient } from '@tanstack/react-query';
import { App, Button } from 'antd';
import { useRef, useState } from 'react';
import { useSubscriptionsApi } from '../hooks/useSubscriptionsApi';
import type { UserSubscriptionView, UpdateSubscriptionRequest } from '../../../types/subscription';

export default function SubscriptionsPage({ zh }: { zh: boolean }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const { listSubscriptions, updateSubscription } = useSubscriptionsApi();
  const actionRef = useRef<ActionType | null>(null);
  const [editing, setEditing] = useState<UserSubscriptionView | null>(null);

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateSubscriptionRequest }) =>
      updateSubscription(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
      message.success(zh ? '订阅已更新' : 'Subscription updated');
      setEditing(null);
      actionRef.current?.reload();
    },
  });

  const statuses = {
    active: { text: zh ? '有效' : 'Active', status: 'Success' },
    canceled: { text: zh ? '已取消续订' : 'Canceled', status: 'Default' },
    expired: { text: zh ? '已到期' : 'Expired', status: 'Default' },
    past_due: { text: zh ? '逾期' : 'Past due', status: 'Error' },
    trialing: { text: zh ? '试用' : 'Trial', status: 'Processing' },
    inactive: { text: zh ? '未激活' : 'Inactive', status: 'Default' },
    suspended: { text: zh ? '已暂停' : 'Suspended', status: 'Warning' },
  };

  const columns: ProColumns<UserSubscriptionView>[] = [
    {
      title: zh ? '用户' : 'User',
      dataIndex: 'userEmail',
      render: (_, row) =>
        row.userDisplayName ? `${row.userDisplayName} (${row.userEmail})` : row.userEmail || row.userId,
    },
    { title: zh ? '套餐' : 'Plan', dataIndex: 'planId', search: false },
    {
      title: zh ? '渠道' : 'Provider',
      dataIndex: 'provider',
      search: false,
      render: (_, row) => (row.provider === 'manual' ? (zh ? '手动管理' : 'Manual') : row.provider),
    },
    {
      title: zh ? '状态' : 'Status',
      dataIndex: 'status',
      valueType: 'select',
      valueEnum: statuses,
    },
    { title: zh ? '到期时间' : 'Expires', dataIndex: 'expiresAt', search: false, valueType: 'dateTime' },
    {
      title: zh ? '自动续订' : 'Auto renew',
      dataIndex: 'autoRenew',
      search: false,
      render: (_, row) => (row.autoRenew ? (zh ? '开启' : 'On') : zh ? '关闭' : 'Off'),
    },
    {
      title: zh ? '操作' : 'Actions',
      valueType: 'option',
      render: (_, row) => [
        <Button
          key="edit"
          aria-label={zh ? '编辑订阅' : 'Edit subscription'}
          size="small"
          icon={<EditOutlined />}
          onClick={() => setEditing(row)}
        />,
      ],
    },
  ];

  return (
    <>
      <ProTable<UserSubscriptionView>
        scroll={{ x: 800 }}
        rowKey="id"
        actionRef={actionRef}
        columns={columns}
        headerTitle={zh ? '会员订阅' : 'Memberships'}
        search={{ labelWidth: 'auto' }}
        request={async (params) => {
          const pageNumber = params.current || 1;
          const pageSize = params.pageSize || 20;
          const search = String(params.userEmail || '');
          const status = String(params.status || '');
          const data = await queryClient.fetchQuery({
            queryKey: ['admin-subscriptions', 'list', pageNumber, pageSize, search, status],
            queryFn: () => listSubscriptions(pageNumber, pageSize, search, status),
          });
          return {
            data: data.data,
            success: data.success,
            total: data.pagination.totalCount,
          };
        }}
      />

      <ModalForm
        dateFormatter={false}
        key={editing?.id ?? 'edit-subscription'}
        title={
          <>
            {zh ? '更新订阅' : 'Update subscription'} · {editing?.userDisplayName || editing?.userEmail} ·{' '}
            {editing?.planId}
          </>
        }
        open={!!editing}
        modalProps={{ destroyOnClose: true }}
        initialValues={editing ? { ...editing } : undefined}
        onOpenChange={(open) => !open && setEditing(null)}
        onFinish={async (values) => {
          if (!editing) return false;
          await updateMutation.mutateAsync({
            id: editing.id,
            payload: values.status === 'canceled' ? { ...values, autoRenew: false } : values,
          });
          return true;
        }}
      >
        <p>
          {zh
            ? '此处仅更新 MemoPal 权益记录。扣款与续订须在原支付渠道管理。'
            : 'This updates the MemoPal record only. Manage billing and renewal with the payment provider.'}
        </p>
        <ProFormSelect
          name="status"
          label={zh ? '状态' : 'Status'}
          placeholder={zh ? '选择订阅状态' : 'Select subscription status'}
          allowClear={false}
          options={Object.entries(statuses).map(([value, option]) => ({ value, label: option.text }))}
        />
        <ProFormDateTimePicker
          name="expiresAt"
          label={zh ? '到期时间' : 'Expires At'}
          fieldProps={{ allowClear: false, placeholder: zh ? '选择到期时间' : 'Select expiration date/time' }}
        />
        <ProFormDateTimePicker
          name="lastVerifiedAt"
          label={zh ? '最近验证时间' : 'Last Verified At'}
          fieldProps={{
            allowClear: false,
            placeholder: zh ? '选择验证时间' : 'Select last verification date/time',
          }}
        />
        <ProFormDependency name={['status']}>
          {({ status }) =>
            status === 'canceled' ? (
              <p>
                {zh
                  ? '自动续订将关闭，已支付的权益保留至到期日。'
                  : 'Auto-renewal will be off. Paid access continues until expiry.'}
              </p>
            ) : (
              <ProFormSwitch name="autoRenew" label={zh ? '记录为自动续订' : 'Record as auto-renewing'} />
            )
          }
        </ProFormDependency>
      </ModalForm>
    </>
  );
}
