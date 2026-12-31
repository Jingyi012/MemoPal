import {systemSections} from '../../../navigation/settingsSections';
import {useAdminLanguage} from '../../../i18n/adminLanguage';
import AiConfigTab from "../../configs/components/AiConfigTab";
import { ModalForm, ProFormText, ProTable } from "@ant-design/pro-components";
import type { ActionType, ProColumns } from "@ant-design/pro-components";
import { useMutation } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { App, Button, Grid, Tabs } from "antd";
import { useRef, useState } from "react";
import { adminPaths } from "../../../navigation/adminPaths";
import { Navigate, useSearchParams } from "react-router-dom";
import { PortalPageContainer } from "../../../components/PortalPageContainer";
import type {
  SystemSettingDto,
  UpsertSystemSettingRequest,
} from "../../../types/systemSetting";
import AuthLoginMethodsConfigTab from "../../configs/components/AuthLoginMethodsConfigTab";
import HelpFaqConfigTab from "../../configs/components/HelpFaqConfigTab";
import PrivacyPolicyConfigTab from "../../configs/components/PrivacyPolicyConfigTab";
import { useAdminSystemSettingsApi } from "../hooks/useAdminSystemSettingsApi";

type SystemSettingsSection = keyof ReturnType<typeof systemSections>;
const SYSTEM_SETTINGS_SECTIONS = Object.keys(systemSections(false)) as SystemSettingsSection[];

export default function SystemSettingsPage() {
  const zh = useAdminLanguage().language==='zh-Hans';
  const labels = systemSections(zh);
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const queryClient = useQueryClient();
  const { listSystemSettings, upsertSystemSetting } = useAdminSystemSettingsApi();
  const actionRef = useRef<ActionType | null>(null);
  const [open, setOpen] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedSection = searchParams.get("section");
  const activeSection = SYSTEM_SETTINGS_SECTIONS.includes(
    requestedSection as SystemSettingsSection,
  )
    ? (requestedSection as SystemSettingsSection)
    : SYSTEM_SETTINGS_SECTIONS[0];

  const handleSectionChange = (section: string) => {
    if (!SYSTEM_SETTINGS_SECTIONS.includes(section as SystemSettingsSection)) {
      return;
    }

    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("section", section);
    setSearchParams(nextParams, { replace: true });
  };

  const upsertMutation = useMutation({
    mutationFn: upsertSystemSetting,
    onSuccess: async (_, values) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-system-settings"] }),
        queryClient.invalidateQueries({ queryKey: ["config-editor", "system-setting", values.key.trim()] }),
      ]);
      message.success(zh?'设置已保存':'Setting saved');
      setOpen(false);
      actionRef.current?.reload();
    },
  });

  if (requestedSection === 'premium-subscription') return <Navigate replace to={adminPaths.aiCredits + '?tab=premium'} />;
  if (requestedSection === 'feature-limits') return <Navigate replace to={adminPaths.configLimits} />;
  if (requestedSection === 'referral-program') return <Navigate replace to={adminPaths.referralConfig} />;
  if (requestedSection === 'number-peg-definitions') return <Navigate replace to={adminPaths.configPractice} />;

  const columns: ProColumns<SystemSettingDto>[] = [
    { title: zh?"设置键":"Key", dataIndex: "key" },
    { title: zh?"设置值":"Value", dataIndex: "value", search:false, render: (_, record) => record.key.startsWith("ai.") ? (zh?'请到 AI 服务中管理' : 'Manage in AI Configuration') : record.value },
    { title: zh?"说明":"Description", dataIndex: "description", search:false },
    { title: zh?"更新时间":"Updated", dataIndex: "updatedAt", search:false, valueType: "dateTime" },
  ];

  return (
    <PortalPageContainer title={zh?'系统设置':'System settings'} description={zh?'管理 AI 服务、登录方式和面向用户的帮助与隐私内容。':'Configure AI services, sign-in, help and privacy information.'} eyebrow={zh?'平台管理':'Administration'}>
      <Tabs
        activeKey={activeSection}
        onChange={handleSectionChange}
        className="portal-settings-tabs"
        tabPosition={screens.lg ? "left" : "top"}
        tabBarStyle={{
          backgroundColor: "white",
          borderRadius: 12,
        }}
        items={[
          { key: "ai", label: labels["ai"], children: <AiConfigTab /> },
          {
            key: "auth-login-methods",
            label: labels["auth-login-methods"],
            children: <AuthLoginMethodsConfigTab />,
          },
          {
            key: "help-faq",
            label: labels["help-faq"],
            children: <HelpFaqConfigTab />,
          },
          {
            key: "privacy-policy",
            label: labels["privacy-policy"],
            children: <PrivacyPolicyConfigTab />,
          },
          {
            key: "advanced",
            label: labels["advanced"],
            children: (
              <>
                <ProTable<SystemSettingDto>
                  scroll={{ x: 960 }}
                  rowKey="id"
                  actionRef={actionRef}
                  columns={columns}
                  toolBarRender={() => [
                    <Button
                      key="add"
                      type="primary"
                      onClick={() => setOpen(true)}
                    >
                      {zh?'添加或更新':'Add / Update'}
                    </Button>,
                  ]}
                  request={async (params) => {
                    const pageNumber = params.current || 1;
                    const pageSize = params.pageSize || 20;
                    const key = String(params.key || "");
                    const data = await queryClient.fetchQuery({
                      queryKey: [
                        "admin-system-settings",
                        "list",
                        pageNumber,
                        pageSize,
                        key,
                      ],
                      queryFn: () => listSystemSettings(pageNumber, pageSize, key),
                    });
                    return {
                      data: data.data,
                      success: data.success,
                      total: data.pagination.totalCount,
                    };
                  }}
                />

                <ModalForm<UpsertSystemSettingRequest>
                  title={zh?'添加或更新设置':'Add or update setting'}
                  open={open}
                  modalProps={{ destroyOnClose: true }}
                  onOpenChange={setOpen}
                  onFinish={async (values) => {
                    await upsertMutation.mutateAsync(values);
                    return true;
                  }}
                >
                  <ProFormText
                    name="key"
                    label={zh?"设置键":"Key"}
                    rules={[{ required: true }]}
                    fieldProps={{
                      placeholder:
                        (zh?'输入设置键' : 'Enter setting key (e.g., feature.limits)'),
                    }}
                  />
                  <ProFormText
                    name="value"
                    label={zh?"设置值":"Value"}
                    rules={[{ required: true }]}
                    fieldProps={{ placeholder: (zh?'输入设置值' : 'Enter setting value') }}
                  />
                  <ProFormText
                    name="description"
                    label={zh?"说明":"Description"}
                    fieldProps={{
                      placeholder: (zh?'输入设置说明（选填）' : 'Enter setting description (optional)'),
                    }}
                  />
                </ModalForm>
              </>
            ),
          },
        ]}
      />
    </PortalPageContainer>
  );
}
