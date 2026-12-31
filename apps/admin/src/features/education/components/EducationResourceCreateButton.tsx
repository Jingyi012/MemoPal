import {useEducationText} from '../i18n/useEducationText';
import { Button, Form, Input, Modal, Select } from 'antd';
import { useState } from 'react';

export function EducationResourceCreateButton({ label, noun, loading, onSubmit, secondary, memorySets }: {
  secondary?: boolean; label: string; noun: string; loading: boolean; onSubmit: (title: string, recommendedMemorySetId?: string) => void | Promise<void>;
  memorySets?: readonly { id: string; title: string; techniqueKey: string }[];
}) {
  const zh = useEducationText().language==='zh-Hans';
  const [open, setOpen] = useState(false);
  return <>
    <Button type={secondary?'default':'primary'} onClick={() => setOpen(true)}>{label}</Button>
    <Modal title={label} open={open} onCancel={() => setOpen(false)} footer={null} destroyOnHidden maskClosable={!loading} keyboard={!loading} closable={!loading}>
      <Form layout="vertical" onFinish={async value => {
        try {
          await onSubmit(value.title.trim(), value.recommendedMemorySetId);
          setOpen(false);
        } catch {
          // The mutation reports the error. Allow retry without losing the title.
        }
      }}>
        <Form.Item name="title" label={zh?noun+'名称':noun+' title'} rules={[{ required: true, whitespace:true }, { max: 200 }]}>
          <Input autoFocus maxLength={200} />
        </Form.Item>
        {memorySets && <Form.Item name="recommendedMemorySetId" label="Recommended memory practice (optional)" extra="Only currently public, visible sets are listed. Learners open the set through Community.">
          <Select allowClear placeholder="No recommendation" options={memorySets.map(set => ({ value: set.id, label: `${set.title} · ${set.techniqueKey === 'palace' ? 'Memory Palace' : 'Number Peg'}` }))} />
        </Form.Item>}
        <Button type="primary" htmlType="submit" loading={loading}>{zh?'创建':'Create'}</Button>
      </Form>
    </Modal>
  </>;
}
