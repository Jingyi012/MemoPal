import { reportReason } from '../../../i18n/reportReason';
import {useAdminLanguage} from '../../../i18n/adminLanguage';
import { EyeInvisibleOutlined, EyeOutlined, FileSearchOutlined, StarFilled, StarOutlined } from "@ant-design/icons";
import { ProTable, type ActionType } from "@ant-design/pro-components";
import type { ProColumns } from "@ant-design/pro-components";
import { useQueryClient } from "@tanstack/react-query";
import { Button, Descriptions, Drawer, Empty, Input, List, Modal, Select, Space, Tag, Typography } from "antd";
import {Grid} from "antd";
import { useMemo, useRef, useState } from "react";
import { adminCommunityMemorySetsApi } from "../../../api/adminCommunityMemorySetsApi";
import { PortalPageContainer } from "../../../components/PortalPageContainer";
import type {
  CommunityMemorySetView,
  CommunityMemorySetStatus,
} from "../../../types/communityMemorySet";
import {
  adminCommunityMemorySetsQueryKey,
  useAdminCommunityMemorySets,
} from "../hooks/useAdminCommunityMemorySets";

function formatDateTime(value: string | null | undefined) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function techniqueLabel(key: string, zh: boolean) {
  if (key === 'palace') return zh ? '记忆宫殿' : 'Memory palace';
  if (key === 'number-peg') return zh ? '数字挂钩' : 'Number peg';
  return key;
}

export default function CommunityMemorySetsPage() {
  const zh=useAdminLanguage().language==='zh-Hans';
  const screens = Grid.useBreakpoint();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<CommunityMemorySetStatus | undefined>();
  const [selected, setSelected] = useState<CommunityMemorySetView | null>(null);
  const [hideTarget, setHideTarget] = useState<CommunityMemorySetView | null>(null);
  const [hideReason, setHideReason] = useState("");
  const actionRef = useRef<ActionType | null>(null);
  const { hideMutation, restoreMutation, featuredMutation } = useAdminCommunityMemorySets(() => actionRef.current?.reload());

  const columns = useMemo<ProColumns<CommunityMemorySetView>[]>(
    () => [
      {
        title: zh ? '记忆集' : 'Memory set',
        dataIndex: "title",
        width: 240,
        render: (_, row) => (
          <Space direction="vertical" size={0}>
            <Typography.Text strong>{row.title}</Typography.Text>
            <Typography.Text type="secondary" ellipsis={{ tooltip: row.description ?? undefined }}>
              {row.description || (zh ? '暂无简介' : 'No description')}
            </Typography.Text>
          </Space>
        ),
      },
      {
        title: zh ? '作者' : 'Author',
        dataIndex: "author",
        width: 160,
        search: false,
        render: (_, row) => row.author.displayName || (zh ? '未知作者' : 'Unknown author'),
      },
      { title: zh ? '记忆方法' : 'Technique', dataIndex: "techniqueKey", render: (_, row) => techniqueLabel(row.techniqueKey, zh), search: false, width: 120 },
      { title: zh ? '条目' : 'Items', dataIndex: "itemCount", search: false, width: 76 },
      { title: zh ? '复制次数' : 'Copies', dataIndex: "copyCount", search: false, width: 76 },
      { title: zh ? '已推荐' : 'Featured', dataIndex: "featuredAt", search: false, width: 100,
        render: (_, row) => row.featuredAt ? <Tag color="gold">{zh ? '已推荐' : 'Featured'}</Tag> : <Tag>{zh ? '未推荐' : 'Not featured'}</Tag> },
      {
        title: zh ? '举报' : 'Reports',
        dataIndex: "reportCount",
        search: false,
        width: 92,
        render: (value, row) => (
          <Tag color={row.reportCount > 0 ? "orange" : "default"}>{value}</Tag>
        ),
      },
      {
        title: zh ? '发布时间' : 'Published',
        dataIndex: "publishedAt",
        search: false,
        width: 170,
        render: (_, row) => formatDateTime(row.publishedAt),
      },
      {
        title: zh ? '状态' : 'Status',
        dataIndex: "communityStatus",
        search: false,
        width: 105,
        render: (_, row) => (
          <Tag color={row.communityStatus === "hidden" ? "red" : "green"}>
            {row.communityStatus === "hidden" ? (zh ? '已隐藏' : 'Hidden') : (zh ? '可见' : 'Visible')}
          </Tag>
        ),
      },
      {
        title: zh ? '操作' : 'Actions',
        key: "actions",
        search: false,
        fixed: screens.lg ? "right" : undefined,
        width: 300,
        render: (_, row) =>
          <Space>
            <Button size="small" icon={<FileSearchOutlined />} onClick={() => setSelected(row)}>
              {zh ? '查看' : 'Review'}
            </Button>
            <Button size="small" disabled={row.communityStatus !== "visible"} icon={row.featuredAt ? <StarFilled /> : <StarOutlined />}
              loading={featuredMutation.isPending && featuredMutation.variables?.id === row.id}
              onClick={() => featuredMutation.mutate({ id: row.id, featured: !row.featuredAt })}>
              {row.featuredAt ? (zh ? '取消推荐' : 'Unfeature') : (zh ? '推荐' : 'Feature')}
            </Button>
            {row.communityStatus === "hidden" ? (
            <Button
              size="small"
              icon={<EyeOutlined />}
              loading={restoreMutation.isPending && restoreMutation.variables === row.id}
              onClick={() => restoreMutation.mutate(row.id)}
            >
              {zh ? '恢复' : 'Restore'}
            </Button>
            ) : (
              <Button size="small" danger icon={<EyeInvisibleOutlined />}
                loading={hideMutation.isPending && hideMutation.variables?.id === row.id}
                onClick={() => { setHideTarget(row); setHideReason(""); }}>
                {zh ? '隐藏' : 'Hide'}
              </Button>
            )}
          </Space>,
      },
    ],
    [screens.lg, featuredMutation, hideMutation, restoreMutation, zh],
  );

  return (
    <PortalPageContainer title={zh ? '社区审核' : 'Community moderation'} description={zh ? '查看举报详情，管理记忆集的展示与推荐。' : 'Review shared memory sets and reports, and manage their visibility.'} eyebrow={zh ? '内容安全' : 'Community'}>
      <ProTable<CommunityMemorySetView>
        actionRef={actionRef}
        scroll={{ x: 1260 }}
        rowKey="id"
        params={{ status }}
        headerTitle={zh ? '社区记忆集' : 'Community Memory Sets'}
        columns={columns}
        search={{ labelWidth: "auto" }}
        options={false}
        pagination={{ pageSize: 20, showSizeChanger: true }}
        toolBarRender={() => [
          <Select
            key="status"
            allowClear
            placeholder={zh ? '全部状态' : 'All statuses'}
            value={status}
            onChange={setStatus}
            options={[
              { label: zh ? '可见' : 'Visible', value: "visible" },
              { label: zh ? '已隐藏' : 'Hidden', value: "hidden" },
            ]}
            style={{ width: 150 }}
          />,
        ]}
        request={async (params) => {
          const search = String(params.title || "");
          const pageNumber = Number(params.current || 1);
          const pageSize = Number(params.pageSize || 20);
          const page = await queryClient.fetchQuery({
            queryKey: [...adminCommunityMemorySetsQueryKey, pageNumber, pageSize, search, status],
            queryFn: () => adminCommunityMemorySetsApi.list({ pageNumber, pageSize, search, status }),
          });
          return { data: page.data, success: page.success, total: page.pagination.totalCount };
        }}
      />

      <Drawer
        title={selected ? selected.title : (zh?"审核记忆集":"Review memory set")}
        width={560}
        open={!!selected}
        onClose={() => setSelected(null)}
        extra={selected?.communityStatus === "visible" ? (
          <Button danger icon={<EyeInvisibleOutlined />} onClick={() => {
            setHideTarget(selected);
            setHideReason("");
          }}>{zh ? '隐藏内容' : 'Hide content'}</Button>
        ) : undefined}
      >
        {selected ? (
          <Space direction="vertical" size="large" style={{ width: "100%" }}>
            <Typography.Paragraph>{selected.description || (zh ? '暂无简介' : 'No description provided.')}</Typography.Paragraph>
            <Descriptions column={1} bordered size="small" items={[
              { key: "author", label: zh ? '作者' : 'Author', children: selected.author.displayName },
              { key: "technique", label: zh ? '记忆方法' : 'Technique', children: techniqueLabel(selected.techniqueKey, zh) },
              { key: "published", label: zh ? '发布时间' : 'Published', children: formatDateTime(selected.publishedAt) },
              { key: "status", label: zh ? '状态' : 'Status', children: selected.communityStatus === "hidden" ? (zh ? "已隐藏" : "Hidden") : (zh ? "可见" : "Visible") },
              ...(selected.hiddenReason ? [{ key: "hiddenReason", label: zh ? '隐藏原因' : 'Hidden reason', children: selected.hiddenReason }] : []),
            ]} />
            <div>
              <Typography.Title level={5}>{zh?"举报":"Reports"} ({selected.reports.length})</Typography.Title>
              {selected.reports.length ? (
                <List dataSource={selected.reports} renderItem={(report) => (
                  <List.Item>
                    <List.Item.Meta title={<Space><Tag color="orange">{reportReason(report.reason, zh)}</Tag><Typography.Text type="secondary">{formatDateTime(report.createdAt)}</Typography.Text></Space>}
                      description={report.details || (zh ? '没有补充说明。' : 'No additional details.')} />
                  </List.Item>
                )} />
              ) : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={zh ? '暂无举报' : 'No reports'} />}
            </div>
          </Space>
        ) : null}
      </Drawer>

      <Modal
        title={zh ? '隐藏社区记忆集' : 'Hide community memory set'}
        open={!!hideTarget}
        okText={zh ? '隐藏内容' : 'Hide content'}
        okButtonProps={{ danger: true, disabled: !hideReason.trim(), loading: hideMutation.isPending }}
        onCancel={() => setHideTarget(null)}
        onOk={async () => {
          if (!hideTarget || !hideReason.trim()) return;
          await hideMutation.mutateAsync({ id: hideTarget.id, reason: hideReason.trim() });
          setHideTarget(null);
          setSelected(null);
        }}
      >
        <Typography.Paragraph type="secondary">
          {zh ? '该内容将从社区下架。请填写原因以便后续核查。' : 'This removes the content from the community library. Record a reason for the moderation history.'}
        </Typography.Paragraph>
        <Input.TextArea rows={4} maxLength={500} showCount value={hideReason}
          placeholder={zh ? '填写隐藏原因' : 'Reason for hiding this content'} onChange={(event) => setHideReason(event.target.value)} />
      </Modal>
    </PortalPageContainer>
  );
}
