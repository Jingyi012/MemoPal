import { StopOutlined, EditOutlined, UndoOutlined } from '@ant-design/icons';
import type { ProColumns } from '@ant-design/pro-components';
import { Button, Popconfirm, Space, Tag, Tooltip } from 'antd';
import type { ManagedUserDto } from '../../../types/user';

export function buildUserColumns(
  onEdit: (row: ManagedUserDto) => void,
  onDelete: (id: string) => void,
  onRestore: (id: string) => void,
  currentUserId?: string,
  zh = false,
): ProColumns<ManagedUserDto>[] {
  return [
    {
      title: zh ? '搜索账号' : 'Search users',
      dataIndex: 'search',
      hideInTable: true,
      fieldProps: { placeholder: zh ? '姓名或邮箱' : 'Name or email' },
    },
    { title: zh ? '显示名称' : 'Display Name', dataIndex: 'displayName', width: 140, search: false },
    { title: zh ? '邮箱' : 'Email', dataIndex: 'email', width: 260, search: false, copyable: true },
    {
      title: zh ? '角色' : 'Role',
      dataIndex: 'role',
      width: 80,
      search: false,
      render: (_, row) => (
        <Tag color={row.role === 'Admin' ? 'gold' : 'blue'}>
          {zh ? (row.role === 'Admin' ? '管理员' : '用户') : row.role}
        </Tag>
      ),
    },
    { title: zh ? '等级' : 'Level', dataIndex: 'level', search: false, width: 70 },
    { title: 'XP', dataIndex: 'totalXp', search: false, width: 70 },
    {
      title: zh ? '状态' : 'Status',
      dataIndex: 'isDeleted',
      width: 122,
      valueType: 'select',
      search: false,
      render: (_, row) => (
        <Tag color={row.isDeleted ? 'default' : 'green'}>
          {row.isDeleted ? (zh ? '已停用' : 'Deactivated') : zh ? '已启用' : 'Active'}
        </Tag>
      ),
    },
    {
      title: zh ? '操作' : 'Actions',
      fixed: 'right',
      width: 125,
      valueType: 'option',
      render: (_, row) =>
        row.isDeleted ? (
          <Button size="small" icon={<UndoOutlined />} onClick={() => onRestore(row.id)}>
            {zh ? '恢复' : 'Restore'}
          </Button>
        ) : (
          <Space>
            <Tooltip title={zh ? '编辑用户' : 'Edit user'}>
              <Button
                size="small"
                aria-label={`Edit ${row.displayName}`}
                icon={<EditOutlined />}
                onClick={() => onEdit(row)}
              />
            </Tooltip>
            <Tooltip
              title={
                row.id === currentUserId
                  ? zh
                    ? '不能停用自己的账号。'
                    : 'You cannot deactivate your own account.'
                  : zh
                    ? '停用账号'
                    : 'Deactivate user'
              }
            >
              <span>
                <Popconfirm
                  title={zh ? '确认停用这个账号？' : 'Deactivate this user?'}
                  description={zh ? '之后可恢复账号。' : 'The account can be restored later.'}
                  disabled={row.id === currentUserId}
                  onConfirm={() => onDelete(row.id)}
                >
                  <Button
                    size="small"
                    danger
                    disabled={row.id === currentUserId}
                    aria-label={`Deactivate ${row.displayName}`}
                    icon={<StopOutlined />}
                  />
                </Popconfirm>
              </span>
            </Tooltip>
          </Space>
        ),
    },
  ];
}
