import { useAdminLanguage } from '../../../i18n/adminLanguage';
import { App } from "antd";
import { useMutation } from "@tanstack/react-query";
import { educationCourseReportsApi } from "../../../api/educationCourseReportsApi";
import { extractApiErrorMessage } from "../../../lib/errorMessage";

export function useEducationCourseReports() {
  const zh = useAdminLanguage().language === 'zh-Hans';
  const { message } = App.useApp();
  const onError = (error: unknown) => message.error(extractApiErrorMessage(error, (zh ? '操作失败，请重试。' : 'Could not complete the request.')));
  const hide = useMutation({
    mutationFn: ({ courseId, reason }: { courseId: string; reason: string }) => educationCourseReportsApi.hide(courseId, reason),
    onSuccess: () => message.success((zh ? '课程已下架。' : 'Course hidden from public learning.')),
    onError,
    meta: { suppressGlobalErrorToast: true },
    retry: false,
  });
  const restore = useMutation({
    mutationFn: educationCourseReportsApi.restore,
    onSuccess: () => message.success((zh ? '课程已恢复公开。' : 'Course restored to public learning.')),
    onError,
    meta: { suppressGlobalErrorToast: true },
    retry: false,
  });
  const setReportStatus = useMutation({
    mutationFn: ({ reportId, status, note }: { reportId: string; status: "resolved" | "dismissed"; note: string }) =>
      educationCourseReportsApi.setReportStatus(reportId, status, note),
    onSuccess: () => message.success((zh ? '举报处理结果已保存。' : 'Report decision saved.')),
    onError,
    meta: { suppressGlobalErrorToast: true },
    retry: false,
  });
  return { hide, restore, setReportStatus };
}
