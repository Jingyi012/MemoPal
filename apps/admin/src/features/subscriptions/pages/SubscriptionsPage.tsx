import { EditOutlined } from "@ant-design/icons";
import {
  ModalForm,
  ProFormDateTimePicker,
  ProFormSelect,
  ProFormSwitch,
  ProTable,
} from "@ant-design/pro-components";
import type { ActionType, ProColumns } from "@ant-design/pro-components";
import { useMutation } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { App, Button } from "antd";
import { useRef, useState } from "react";
import { useSubscriptionsApi } from "../hooks/useSubscriptionsApi";
import type { UserSubscriptionView, UpdateSubscriptionRequest } from "../../../types/subscription";

export default function SubscriptionsPage({ zh }: { zh: boolean }) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const { listSubscriptions, updateSubscription } = useSubscriptionsApi();
  const actionRef = useRef<ActionType | null>(null);
  const [editing, setEditing] = useState<UserSubscriptionView | null>(null);

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateSubscriptionRequest }) =>
      updateSubscription(id, payload),
    onSuccess: () => {
      message.success(zh ? "订阅已更新" : "Subscription updated");
      setEditing(null);
      actionRef.current?.reload();
    },
  });

  const columns: ProColumns<UserSubscriptionView>[] = [
    {
      title: zh ? "用户" : "User",
      dataIndex: "userEmail",
      render: (_, row) => row.userDisplayName ? `${row.userDisplayName} (${row.userEmail})` : row.userEmail || row.userId,
    },
    { title: zh ? "套餐" : "Plan", dataIndex: "planId", search: false },
    { title: zh ? "渠道" : "Provider", dataIndex: "provider", search: false },
    {
      title: zh ? "状态" : "Status",
      dataIndex: "status",
      valueType: "select",
      valueEnum: {
        active: { text: zh ? "有效" : "Active", status: "Success" },
        canceled: { text: zh ? "已取消" : "Canceled", status: "Default" },
        past_due: { text: zh ? "逾期" : "Past due", status: "Error" },
        trialing: { text: zh ? "试用" : "Trial", status: "Processing" },
      },
    },
    { title: zh ? "到期时间" : "Expires", dataIndex: "expiresAt", search: false, valueType: "dateTime" },
    { title: zh ? "自动续订" : "Auto renew", dataIndex: "autoRenew", search: false, valueType: "switch" },
    {
      title: zh ? "操作" : "Actions",
      valueType: "option",
      render: (_, row) => [
        <Button
          key="edit"
          aria-label={zh ? "编辑订阅" : "Edit subscription"}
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
        headerTitle={zh ? "会员订阅" : "Memberships"}
        search={{ labelWidth: "auto" }}
        request={async (params) => {
          const pageNumber = params.current || 1;
          const pageSize = params.pageSize || 20;
          const search = String(params.userEmail || "");
          const status = String(params.status || "");
          const data = await queryClient.fetchQuery({
            queryKey: [
              "admin-subscriptions",
              "list",
              pageNumber,
              pageSize,
              search,
              status,
            ],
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
        key={editing?.id ?? "edit-subscription"}
        title={zh ? "更新订阅" : "Update Subscription"}
        open={!!editing}
        modalProps={{ destroyOnClose: true }}
        initialValues={editing ? { ...editing } : undefined}
        onOpenChange={(open) => !open && setEditing(null)}
        onFinish={async (values) => {
          if (!editing) return false;
          await updateMutation.mutateAsync({ id: editing.id, payload: values });
          return true;
        }}
      >
        <ProFormSelect
          name="status"
          label={zh ? "状态" : "Status"}
          placeholder={zh ? "选择订阅状态" : "Select subscription status"}
          options={[
            { label: zh ? "有效" : "active", value: "active" },
            { label: zh ? "已取消" : "canceled", value: "canceled" },
            { label: zh ? "逾期" : "past_due", value: "past_due" },
            { label: zh ? "试用" : "trialing", value: "trialing" },
          ]}
        />
        <ProFormDateTimePicker
          name="expiresAt"
          label={zh ? "到期时间" : "Expires At"}
          fieldProps={{ placeholder: zh ? "选择到期时间" : "Select expiration date/time" }}
        />
        <ProFormDateTimePicker
          name="lastVerifiedAt"
          label={zh ? "最近验证时间" : "Last Verified At"}
          fieldProps={{ placeholder: zh ? "选择验证时间" : "Select last verification date/time" }}
        />
        <ProFormSwitch name="autoRenew" label={zh ? "自动续订" : "Auto Renew"} />
      </ModalForm>
    </>
  );
}
