import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  App,
  Button,
  Card,
  Empty,
  Select,
  Space,
  Statistic,
  Table,
  Typography,
} from "antd";
import {
  ModalForm,
  ProFormDigit,
  ProFormText,
} from "@ant-design/pro-components";
import { adminUsersApi } from "../../../api/adminUsersApi";
import { useAdminAiCredits } from "../hooks/useAdminAiCredits";

export function MemberWallet({ zh }: { zh: boolean }) {
  const [userId, setUserId] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [page, setPage] = useState(1);
  const { balance, history, grant } = useAdminAiCredits(userId, page);
  const users = useQuery({
    queryKey: ["admin-ai-credit-user-search", userSearch],
    queryFn: () => adminUsersApi.list(1, 20, userSearch.trim(), false),
    enabled: userSearch.trim().length >= 2,
    staleTime: 30_000,
  });
  const { message } = App.useApp();
  const selectedUser = users.data?.data.find((user) => user.id === userId);
  return (
      <Space direction="vertical" style={{ width: "100%" }} size="middle">
        <Card
          title={zh ? "选择用户" : "Select a user"}
        >
          <Typography.Text type="secondary">
            {zh ? "通过邮箱或用户名搜索，选择要管理的账号。" : "Search by email or username, then choose the account whose wallet you want to manage."}
          </Typography.Text>
          <Select
            showSearch
            allowClear
            style={{ width: "100%", marginTop: 12 }}
            size="large"
            placeholder={zh ? "输入至少两个字符搜索" : "Type at least 2 characters to search"}
            filterOption={false}
            onSearch={setUserSearch}
            onChange={(value) => {
              setUserId(value ?? "");
              setPage(1);
            }}
            notFoundContent={
              userSearch.trim().length < 2 ? (
                zh ? "请继续输入" : "Keep typing to search"
              ) : users.isFetching ? (
                zh ? "搜索中…" : "Searching…"
              ) : (
                <Empty
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                  description={zh ? "找不到符合条件的用户" : "No matching users"}
                />
              )
            }
            options={(users.data?.data ?? []).map((user) => ({
              value: user.id,
              label: `${user.displayName} · ${user.email}`,
            }))}
          />
        </Card>
        <Alert
          type="info"
          showIcon
          message={zh ? "手动发放会留下审计记录。付费订阅和充值需要通过支付验证，此处不能模拟购买。" : "Manual credit grants are audited. Paid subscriptions and top-ups require verified billing integration; this form does not simulate a purchase."}
        />
        {(balance.isError || history.isError) && (
          <Alert
            type="error"
            showIcon
            message={zh ? "无法加载钱包" : "Could not load wallet"}
            action={
              <Button
                onClick={() => {
                  void balance.refetch();
                  void history.refetch();
                }}
              >
                {zh ? "重试" : "Retry"}
              </Button>
            }
          />
        )}
        {!userId && (
          <div className="portal-empty-wallet">
            <Empty description={zh ? "选择用户以查看余额和积分记录" : "Select a user to view their balance and credit history"} />
          </div>
        )}
        {userId && (
          <Card
            loading={balance.isLoading}
            title={
              selectedUser
                ? zh ? selectedUser.displayName + " 的钱包" : `${selectedUser.displayName}'s wallet`
                : zh ? "用户钱包" : "Selected user wallet"
            }
            extra={
              <Typography.Text type="secondary">
                {selectedUser?.email}
              </Typography.Text>
            }
          >
            <Space size="large" wrap align="start">
              <Statistic
                title={zh ? "可用积分" : "Available"}
                value={balance.data?.available ?? 0}
              />
              <Statistic
                title={zh ? "订阅积分" : "Subscription"}
                value={balance.data?.subscription ?? 0}
              />
              <Statistic
                title={zh ? "购买及其他" : "Purchased / other"}
                value={(balance.data?.purchased ?? 0) + (balance.data?.rewards ?? 0)}
              />
              <ModalForm<{ reference: string; amount: number }>
                title={zh ? "发放积分给 " + (selectedUser?.displayName ?? "所选用户") : `Grant credits to ${selectedUser?.displayName ?? "selected user"}`}
                trigger={<Button type="primary">{zh ? "发放积分" : "Grant credits"}</Button>}
                modalProps={{ destroyOnHidden: true }}
                initialValues={{ reference: crypto.randomUUID() }}
                onFinish={async (values) => {
                  try {
                    await grant.mutateAsync({ ...values, expiresAt: null });
                    void message.success(zh ? "已发放积分" : "Credits granted");
                    return true;
                  } catch {
                    void message.error(
                      zh ? "发放失败，重试时请沿用原审计编号。" : "Grant failed. Keep the same reference when retrying.",
                    );
                    return false;
                  }
                }}
              >
                <ProFormText
                  name="reference"
                  label={zh ? "唯一审计编号" : "Unique audit reference"}
                  rules={[{ required: true }, { max: 180 }]}
                />
                <ProFormDigit
                  name="amount"
                  label={zh ? "积分数（永久有效）" : "Credits (no expiry)"}
                  min={1}
                  max={1000000}
                  fieldProps={{ precision: 0 }}
                  rules={[{ required: true }]}
                />
              </ModalForm>
            </Space>
          </Card>
        )}
        {userId && (
          <Table
            scroll={{ x: 640 }}
            rowKey="id"
            loading={history.isLoading}
            dataSource={history.data ?? []}
            pagination={false}
            locale={{ emptyText: zh ? "该用户暂无积分记录" : "No credit history for this user" }}
            columns={[
              { title: zh ? "事件" : "Event", dataIndex: "kind" },
              { title: zh ? "积分变动" : "Credit change", dataIndex: "amount" },
              {
                title: zh ? "时间（UTC）" : "Time (UTC)",
                dataIndex: "createdAt",
                render: (value: string) => new Date(value).toISOString(),
              },
            ]}
          />
        )}
        {userId && history.data?.length ? (
          <Space>
            <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
              {zh ? "上一页" : "Previous"}
            </Button>
            <span>{zh ? "页码" : "Page"} {page}</span>
            <Button
              disabled={history.data.length !== 50}
              onClick={() => setPage(page + 1)}
            >
              {zh ? "下一页" : "Next"}
            </Button>
          </Space>
        ) : null}
      </Space>

  );
}
