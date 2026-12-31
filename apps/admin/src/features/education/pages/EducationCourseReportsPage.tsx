import { useSearchParams } from 'react-router-dom';
import { reportReason } from '../../../i18n/reportReason';
import {useAdminLanguage} from '../../../i18n/adminLanguage';
import { EyeInvisibleOutlined, EyeOutlined, FileSearchOutlined } from "@ant-design/icons";
import { ProTable } from "@ant-design/pro-components";
import type { ActionType, ProColumns } from "@ant-design/pro-components";
import { Button, Descriptions, Drawer, Empty, Input, List, Modal, Select, Space, Tag, Typography } from "antd";
import { useMemo, useRef, useState } from "react";
import { PortalPageContainer } from "../../../components/PortalPageContainer";
import { educationCourseReportsApi } from "../../../api/educationCourseReportsApi";
import type { EducationCourseReportQueueItem, EducationCourseReportStatus } from "../../../types/educationCourseReports";
import { useEducationCourseReports } from "../hooks/useEducationCourseReports";

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function EducationCourseReportsPage() {
  const zh=useAdminLanguage().language==='zh-Hans';
  const { hide, restore, setReportStatus } = useEducationCourseReports();
  const actionRef = useRef<ActionType | undefined>(undefined);
  const [selected, setSelected] = useState<EducationCourseReportQueueItem | null>(null);
  const [hideTarget, setHideTarget] = useState<EducationCourseReportQueueItem | null>(null);
  const [reason, setReason] = useState("");
  const [params, setParams] = useSearchParams();
  const filter = params.get('status');
  const status: EducationCourseReportStatus | "all" = filter === 'resolved' || filter === 'dismissed' || filter === 'all' ? filter : 'pending';
  const [decisionTarget, setDecisionTarget] = useState<{ reportId: string; status: "resolved" | "dismissed" } | null>(null);
  const [decisionNote, setDecisionNote] = useState("");
  const columns = useMemo<ProColumns<EducationCourseReportQueueItem>[]>(() => [
    { title: zh ? '课程' : 'Learning resource', dataIndex: "title", render: (_, row) => <Typography.Text strong>{row.title}</Typography.Text> },
    { title: zh ? '作者' : 'Author', dataIndex: "authorDisplayName", search: false },
    { title: zh ? '举报' : 'Reports', dataIndex: "reportCount", search: false, width: 100, render: (value) => <Tag color="orange">{value}</Tag> },
    { title: zh ? '可见范围' : 'Visibility', dataIndex: "isModerationHidden", search: false, width: 120, render: (_, row) => row.isModerationHidden ? <Tag color="red">{zh ? '已隐藏' : 'Hidden'}</Tag> : <Tag color={row.isPublic ? "green" : "default"}>{row.isPublic ? (zh ? '已公开' : 'Public') : (zh ? '未公开' : 'Unpublished')}</Tag> },
    { title: zh ? '最近举报' : 'Latest report', dataIndex: "reports", search: false, render: (_, row) => formatDate(row.reports[0]?.createdAt) },
    { title: zh ? '操作' : 'Actions', key: "actions", search: false, width: 210, render: (_, row) => <Space>
      <Button size="small" icon={<FileSearchOutlined />} onClick={() => setSelected(row)}>{zh ? '查看' : 'Review'}</Button>
      {row.isModerationHidden
        ? <Button size="small" icon={<EyeOutlined />} loading={restore.isPending && restore.variables === row.courseId} onClick={() => restore.mutate(row.courseId, { onSuccess: () => void actionRef.current?.reload() })}>{zh ? '恢复' : 'Restore'}</Button>
        : <Button size="small" danger icon={<EyeInvisibleOutlined />} onClick={() => { setHideTarget(row); setReason(""); }}>{zh ? '隐藏' : 'Hide'}</Button>}
    </Space> },
  ], [restore, zh]);

  return <PortalPageContainer title={zh ? '公开课程举报' : 'Public learning reports'} description={zh ? '查看学习者反馈，处理举报或调整课程可见范围。' : 'Review learner reports and remove or restore public courses.'} eyebrow={zh ? '内容安全' : 'Education moderation'}>
    <ProTable<EducationCourseReportQueueItem>
      scroll={{x:920}} key={status} actionRef={actionRef} rowKey="courseId" columns={columns} search={false} options={false} pagination={{ pageSize: 20 }}
      request={async params => {
        const page = await educationCourseReportsApi.list(Number(params.current || 1), Number(params.pageSize || 20), status);
        return { data: page.data, success: page.success, total: page.pagination.totalCount };
      }}
      locale={{ emptyText: <Empty description={zh ? '暂无课程举报' : 'No course reports'} /> }}
      toolBarRender={() => [
        <Select key="status" aria-label={zh ? "举报状态" : "Report status"} value={status} onChange={value => setParams({status:value}, {replace:true})} style={{ width: 150 }} options={[
          { label: zh ? '待处理' : 'Pending', value: "pending" }, { label: zh ? '已处理' : 'Resolved', value: "resolved" },
          { label: zh ? '已驳回' : 'Dismissed', value: "dismissed" }, { label: zh ? '全部举报' : 'All reports', value: "all" },
        ]} />,
        <Button key="refresh" onClick={() => void actionRef.current?.reload()}>{zh ? '刷新' : 'Refresh'}</Button>,
      ]}
    />
    <Drawer title={selected ? selected.title : (zh?"审核课程":"Review course")} width={560} open={!!selected} onClose={() => setSelected(null)}>
      {selected ? <Space direction="vertical" size="large" style={{ width: "100%" }}>
        <Descriptions bordered size="small" column={1} items={[
          { key: "author", label: zh ? '作者' : 'Author', children: selected.authorDisplayName },
          { key: "visibility", label: zh ? '可见范围' : 'Visibility', children: selected.isModerationHidden ? (zh ? '审核下架' : 'Hidden by moderation') : selected.isPublic ? (zh ? '已公开' : 'Public') : (zh ? '未公开' : 'Unpublished') },
          ...(selected.moderationHiddenReason ? [{ key: "reason", label: zh ? '审核原因' : 'Moderation reason', children: selected.moderationHiddenReason }] : []),
        ]} />
        <div><Typography.Title level={5}>{zh?"举报":"Reports"} ({selected.reports.length})</Typography.Title>
          {selected.reports.length ? <List dataSource={selected.reports} renderItem={report => <List.Item actions={report.status === "pending" ? [
            <Button key="resolve" size="small" onClick={() => { setDecisionTarget({ reportId: report.id, status: "resolved" }); setDecisionNote(""); }}>{zh ? '处理' : 'Resolve'}</Button>,
            <Button key="dismiss" size="small" danger onClick={() => { setDecisionTarget({ reportId: report.id, status: "dismissed" }); setDecisionNote(""); }}>{zh ? '驳回' : 'Dismiss'}</Button>,
          ] : undefined}><List.Item.Meta
            title={<Space><Tag color="orange">{reportReason(report.reason, zh)}</Tag><Tag color={report.status === "pending" ? "gold" : report.status === "resolved" ? "green" : "default"}>{zh?({pending:'待处理',resolved:'已处理',dismissed:'已驳回'}[report.status]??report.status):report.status}</Tag><Typography.Text type="secondary">{formatDate(report.createdAt)}</Typography.Text></Space>}
            description={<Space direction="vertical"><span>{report.details || (zh ? '没有补充说明。' : 'No additional details.')}</span>{report.resolutionNote ? <Typography.Text type="secondary">{zh?"处理说明":"Decision"} · {report.resolutionNote} · {formatDate(report.resolvedAtUtc)}</Typography.Text> : null}</Space>} />
          </List.Item>} /> : <Empty description={zh ? '暂无举报' : 'No reports'} />}</div>
      </Space> : null}
    </Drawer>
    <Modal title={zh ? '下架公开课程' : 'Hide public learning resource'} open={!!hideTarget} okText={zh ? '下架课程' : 'Hide course'} okButtonProps={{ danger: true, disabled: !reason.trim(), loading: hide.isPending }}
      onCancel={() => setHideTarget(null)} onOk={async () => { if (!hideTarget || !reason.trim()) return; await hide.mutateAsync({ courseId: hideTarget.courseId, reason: reason.trim() }); setHideTarget(null); setSelected(null); await actionRef.current?.reload(); }}>
      <Typography.Paragraph type="secondary">{zh ? '课程和练习将立即下架，请填写原因。' : 'The course and its public practice will be hidden immediately. Record a reason for the moderation history.'}</Typography.Paragraph>
      <Input.TextArea rows={4} maxLength={500} showCount value={reason} onChange={event => setReason(event.target.value)} placeholder={zh ? '填写下架原因' : 'Reason for hiding this course'} />
    </Modal>
    <Modal title={decisionTarget?.status === "resolved" ? (zh ? '处理举报' : 'Resolve report') : (zh ? '驳回举报' : 'Dismiss report')} open={!!decisionTarget}
      okText={decisionTarget?.status === "resolved" ? (zh ? '标记为已处理' : 'Mark resolved') : (zh ? '驳回举报' : 'Dismiss report')}
      okButtonProps={{ disabled: !decisionNote.trim(), loading: setReportStatus.isPending }}
      onCancel={() => setDecisionTarget(null)} onOk={async () => {
        if (!decisionTarget || !decisionNote.trim()) return;
        await setReportStatus.mutateAsync({ ...decisionTarget, note: decisionNote.trim() });
        setDecisionTarget(null);
        setSelected(null);
        await actionRef.current?.reload();
      }}>
      <Typography.Paragraph type="secondary">{zh ? '请填写内部处理说明。处理后可通过状态筛选查看记录。' : 'Add a short internal note. The report will remain available in the resolved or dismissed filter.'}</Typography.Paragraph>
      <Input.TextArea rows={4} maxLength={500} showCount value={decisionNote} onChange={event => setDecisionNote(event.target.value)} placeholder={zh ? '处理说明' : 'Decision note'} />
    </Modal>
  </PortalPageContainer>;
}
