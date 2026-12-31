import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { ModalForm, ProTable } from '@ant-design/pro-components';
import type { ActionType, ProColumns } from '@ant-design/pro-components';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Popconfirm } from 'antd';
import { useRef, useState, type ReactNode } from 'react';
import { useConfigCrudMutations } from '../hooks/useConfigCrudMutations';

type Props<T extends { id: string }> = {
  title: string;
  zh: boolean;
  catalog: 'achievements' | 'appearance' | 'companions';
  list: (page: number, size: number, search: string) => Promise<any>;
  create: (v: any) => Promise<any>;
  update: (id: string, v: any) => Promise<any>;
  remove: (id: string) => Promise<void>;
  columns: ProColumns<T>[];
  form: ReactNode;
  modalWidth?: number;
  submitDisabled?: boolean;
};

export function DefinitionCrudTab<T extends { id: string }>(props: Props<T>) {
  const { zh, title } = props;
  const queryClient = useQueryClient();
  const actionRef = useRef<ActionType | null>(null);
  const [editing, setEditing] = useState<T | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const refresh = () => actionRef.current?.reload();

  const { createMutation, updateMutation, deleteMutation } = useConfigCrudMutations({
    create: props.create,
    update: ({ id, payload }: any) => props.update(id, payload),
    remove: props.remove,
    onDone: refresh,
  });

  return (
    <>
      <ProTable<T>
        scroll={{ x: 800 }}
        headerTitle={zh ? title + '列表' : title + ' catalog'}
        rowKey="id"
        actionRef={actionRef}
        columns={[
          {
            title: '#',
            valueType: 'index',
            width: 60,
            render: (_, __, index) => {
              // Get current page and page size from the table's internal state
              const currentPage = actionRef.current?.pageInfo?.current || 1;
              const pageSize = actionRef.current?.pageInfo?.pageSize || 20;

              // Calculate global index: (current_page - 1) * page_size + (current_row_index + 1)
              return (currentPage - 1) * pageSize + (index + 1);
            },
          },
          {
            title: zh ? '搜索' : 'Search',
            dataIndex: 'search',
            hideInTable: true,
            fieldProps: { placeholder: zh ? '输入名称或标识' : 'Name or key' },
          },
          ...props.columns.map((column) => ({ ...column, search: false as const })),
          {
            title: zh ? '操作' : 'Actions',
            fixed: 'right',
            width: 115,
            valueType: 'option',
            render: (_, row: any) => [
              <Button
                key="e"
                aria-label={zh ? '编辑' + title : 'Edit ' + title}
                size="small"
                icon={<EditOutlined />}
                onClick={() => setEditing(row)}
              />,
              <Popconfirm
                key="d"
                title={zh ? '确认删除此' + title + '？' : 'Delete this ' + title + '?'}
                okButtonProps={{ danger: true }}
                onConfirm={() => deleteMutation.mutate(row.id)}
              >
                <Button
                  aria-label={zh ? '删除' + title : 'Delete ' + title}
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                />
              </Popconfirm>,
            ],
          },
        ]}
        pagination={{ showSizeChanger: true }}
        request={async (params) => {
          const pageNumber = params.current || 1;
          const pageSize = params.pageSize || 20;
          const search = String(params.search || '');
          const res = await queryClient.fetchQuery({
            queryKey: ['admin-configs', 'definition-crud', props.catalog, pageNumber, pageSize, search],
            queryFn: () => props.list(pageNumber, pageSize, search),
          });
          return {
            data: res.data,
            success: res.success,
            total: res.pagination.totalCount,
          };
        }}
        toolBarRender={() => [
          <Button key="add" type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
            {zh ? '新增' + title : 'New ' + title}
          </Button>,
        ]}
      />

      <ModalForm
        submitter={{ submitButtonProps: { disabled: props.submitDisabled } }}
        width={props.modalWidth ?? 720}
        title={zh ? '新建' + title : 'Create ' + title}
        open={createOpen}
        onOpenChange={setCreateOpen}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (v) => {
          if (props.submitDisabled) return false;
          await createMutation.mutateAsync(v);
          setCreateOpen(false);
          return true;
        }}
      >
        {props.form}
      </ModalForm>

      <ModalForm
        submitter={{ submitButtonProps: { disabled: props.submitDisabled } }}
        width={props.modalWidth ?? 720}
        key={editing?.id ?? 'edit-form'}
        title={zh ? '编辑' + title : 'Edit ' + title}
        open={!!editing}
        initialValues={editing ? { ...editing } : undefined}
        modalProps={{ destroyOnClose: true }}
        onOpenChange={(o) => !o && setEditing(null)}
        onFinish={async (v) => {
          if (!editing || props.submitDisabled) return false;
          await updateMutation.mutateAsync({
            id: editing.id,
            payload: v,
          } as any);
          setEditing(null);
          return true;
        }}
      >
        {props.form}
      </ModalForm>
    </>
  );
}
