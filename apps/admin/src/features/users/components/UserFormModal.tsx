import {useAdminLanguage} from '../../../i18n/adminLanguage';
import { ModalForm, ProFormDigit, ProFormSelect, ProFormText } from '@ant-design/pro-components';
import type { Key } from 'react';
import type { ManagedUserDto, ManagedUserUpsertRequest } from '../../../types/user';

type Props = {
  title: string;
  open: boolean;
  formKey?: Key;
  initialValues?: ManagedUserDto | Record<string, unknown>;
  requirePassword?: boolean;
  roleDisabled?: boolean;
  onOpenChange: (open: boolean) => void;
  onFinish: (values: ManagedUserUpsertRequest) => Promise<boolean>;
};

export function UserFormModal({
  title,
  open,
  formKey,
  initialValues,
  requirePassword = false,
  roleDisabled = false,
  onOpenChange,
  onFinish,
}: Props) {
  const zh=useAdminLanguage().language==='zh-Hans';
  return (
    <ModalForm<ManagedUserUpsertRequest>
      key={formKey}
      title={title}
      open={open}
      modalProps={{ destroyOnClose: true }}
      initialValues={initialValues}
      onOpenChange={onOpenChange}
      onFinish={onFinish}
    >
      <ProFormText
        name="displayName"
        label={zh ? '显示名称' : 'Display Name'}
        rules={[{ required: true }]}
        fieldProps={{ placeholder: zh ? '输入显示名称' : 'Enter display name' }}
      />
      <ProFormText
        name="email"
        label={zh ? '邮箱' : 'Email'}
        rules={[{ required: true }]}
        fieldProps={{ placeholder: zh ? '输入邮箱地址' : 'Enter email address' }}
      />
      <ProFormText.Password
        name="password"
        label={requirePassword ? (zh ? '密码' : 'Password') : (zh ? '密码（选填）' : 'Password (optional)')}
        rules={requirePassword ? [{ required: true }] : undefined}
        fieldProps={{ placeholder: requirePassword ? (zh ? '输入密码' : 'Enter password') : (zh ? '留空则保留原密码' : 'Enter password (optional)') }}
      />
      <ProFormSelect
        name="role"
        label={zh ? '角色' : 'Role'}
        placeholder={zh ? '选择角色' : 'Select role'}
        disabled={roleDisabled}
        extra={roleDisabled ? (zh ? '不能更改自己的管理员角色。' : 'You cannot change your own administrator role.') : undefined}
        initialValue="User"
        options={[
          { label: zh?'用户':'User', value: 'User' },
          { label: zh?'管理员':'Admin', value: 'Admin' },
        ]}
      />
      <ProFormDigit
        name="level"
        label={zh ? '等级' : 'Level'}
        initialValue={1}
        min={1}
        fieldProps={{ placeholder: zh ? '输入当前等级' : 'Enter current level' }}
      />
      <ProFormDigit
        name="totalXp"
        label={zh ? '累计经验值' : 'Total XP'}
        initialValue={0}
        min={0}
        fieldProps={{ placeholder: zh ? '输入累计经验值' : 'Enter total XP' }}
      />
    </ModalForm>
  );
}
