import { CourseWorkbook } from './CourseWorkbook';
import { CourseCoverField, CourseThumbnail } from './CourseCoverField';
import { useState } from 'react';
import { Alert, Button, Card, Form, Input, Modal, Select, Space, Typography } from 'antd';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { educationAuthoringApi } from '../../../api/educationAuthoringApi';
import { useAuth } from '../../../auth/AuthContext';
import { adminPaths } from '../../../navigation/adminPaths';
import { extractApiErrorMessage } from '../../../lib/errorMessage';
import { educationAuthoringKeys } from '../hooks/useEducationAuthoring';
import { useEducationText } from '../i18n/useEducationText';
import { parseStudyList } from '../utils/parseStudyList';

export function EducationStudyCourseDraftButton() {
  const { language } = useEducationText();
  const zh = language === 'zh-Hans';
  const { user, isAdmin } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [uploading, setUploading] = useState(false);
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState(false);
  const [form] = Form.useForm<{ title: string; coverImagePath?: string; languageCode: string; text: string; groupSize: number }>();
  const groupSize = Form.useWatch('groupSize', form) ?? 0;
  const text = Form.useWatch('text', form) ?? '';
  const entries = parseStudyList(text);
  const mutation = useMutation({ mutationFn: isAdmin ? educationAuthoringApi.createPlatformCourse : educationAuthoringApi.createStudyCourseDraft, retry: false,
    meta: { suppressGlobalErrorToast: true },
    onSuccess: async result => {
      await client.invalidateQueries({ queryKey: educationAuthoringKeys.courses(user?.id ?? '') });
      setOpen(false); form.resetFields(); setPreview(false);
      navigate(adminPaths.educationCourse(result.courseId));
    },
  });
  const units = groupSize ? Math.ceil(entries.length / groupSize) : 1;
  const meaningCount = entries.filter(entry => entry.meaning).length;
  return <>
    {isAdmin && <CourseWorkbook zh={zh} onCreated={async id=>{await client.invalidateQueries({queryKey:educationAuthoringKeys.courses(user?.id??"")});navigate(adminPaths.educationCourse(id));}}/>}
    <Button type="primary" onClick={() => { mutation.reset(); setOpen(true); }}>{isAdmin ? (zh ? '新建平台课程' : 'New platform course') : (zh ? '新建词汇课程' : 'New word course')}</Button>
    <Modal width={680} title={zh ? '新建听说读写课程' : 'Create a word course'} open={open} footer={null}
      centered styles={{ body: { maxHeight: '78vh', overflowY: 'auto', paddingRight: 8 } }}
      closable={!mutation.isPending} maskClosable={!mutation.isPending} keyboard={!mutation.isPending}
      onCancel={() => { if (!mutation.isPending) setOpen(false); }}>
      <Form form={form} layout="vertical" initialValues={{ languageCode: zh ? 'zh-Hans' : 'en', groupSize: 10 }}
        onFinish={value => { if (uploading || mutation.isPending) return; if (!preview) { setPreview(true); return; } mutation.mutate({ coverImagePath: value.coverImagePath, ensureWordPractice: true, startLearning: true, title: value.title, languageCode: value.languageCode, entries, groupSize: value.groupSize || null }); }}>
        {preview && <Space style={{ marginBottom: 16 }}>
          <CourseThumbnail course={{ title: form.getFieldValue('title'), coverImagePath: form.getFieldValue('coverImagePath') }} />
          <Typography.Text strong>{form.getFieldValue('title')}</Typography.Text>
          <Typography.Text type="secondary">{form.getFieldValue('languageCode')}</Typography.Text>
        </Space>}
        <Form.Item hidden={preview} name="title" label={zh ? '课程名称' : 'Course title'} rules={[{ required: true, whitespace: true }, { max: 200 }]}><Input disabled={mutation.isPending} /></Form.Item>
        <Form.Item hidden={preview} name="coverImagePath" label={zh ? '课程封面' : 'Cover'}>
          <CourseCoverField onBusy={setUploading} disabled={mutation.isPending} />
        </Form.Item>
        <Form.Item hidden={preview} name="languageCode"  label={zh ? '内容语言' : 'Content language'} rules={[{ required: true }]}>
          <Select disabled={mutation.isPending} options={[{ value: 'zh-Hans', label: '简体中文' }, { value: 'zh-Hant', label: '繁體中文' }, { value: 'en', label: 'English' }, { value: 'ms', label: 'Bahasa Melayu' }]} />
        </Form.Item>
        <Form.Item hidden={preview} name="text" label={zh ? '词表 · 每行一个词，可用 Tab 分隔释义' : 'One word per line · Optional meaning after a tab'}
          rules={[{ validator: (_, value: string) => {
            const rows = parseStudyList(value ?? '');
            return rows.length > 0 && rows.length <= 50 && rows.every(row => row.text && row.text.length <= 120 && [...(row.meaning ?? '')].length <= 500)
              && new Set(rows.map(row => row.text.toLocaleLowerCase())).size === rows.length
              ? Promise.resolve() : Promise.reject(new Error(zh ? '请提供 1–50 个不重复的词，每个词最多 120 字，释义最多 500 字。' : 'Use 1–50 unique words; up to 120 characters per word and 500 per meaning.'));
          } }]}>
          <Input.TextArea rows={4} disabled={mutation.isPending} onChange={() => setPreview(false)} placeholder={'school\t学校\npencil\t铅笔\nbook\t书'} />
        </Form.Item>
        <Form.Item name="groupSize" label={zh ? '学习安排' : 'Study arrangement'}>
          <Select disabled={mutation.isPending} onChange={() => setPreview(false)} options={[
            ...Array.from({ length: 10 }, (_, index) => ({ value: index + 1, label: zh ? `每个单元 ${index + 1} 个词条` : index ? `${index + 1} words per unit` : '1 word per unit' })),
          ]} />
        </Form.Item>
        {preview && <Card size="small" style={{ borderRadius: 20, marginBottom: 16 }}>
          <Typography.Title level={5}>{zh ? '生成预览' : 'Draft preview'}</Typography.Title>
          <Typography.Paragraph>{zh ? `${units} 个单元 · ${entries.length} 个词 · ${meaningCount} 条释义` : `${units} ${units === 1 ? 'unit' : 'units'} · ${entries.length} ${entries.length === 1 ? 'word' : 'words'} · ${meaningCount} ${meaningCount === 1 ? 'meaning' : 'meanings'}`}</Typography.Paragraph>
          <div style={{ maxHeight: 220, overflowY: 'auto', overflowWrap: 'anywhere' }}>
            {Array.from({ length: units }, (_, index) => <section key={index}>
              <Typography.Text type="secondary">{zh ? '单元 ' : 'Unit '}{index + 1}</Typography.Text>
              {entries.slice(index * groupSize, (index + 1) * groupSize).map((entry, position) =>
                <p key={position}><strong>{entry.text}</strong>{entry.meaning ? ` — ${entry.meaning}` : ''}</p>)}
            </section>)}
          </div>
        </Card>}
        <Alert type="info" role="note" showIcon style={{ marginBottom: 16 }}
          message={zh ? '读词 → 听音 → 跟读 → 拼写或书写 → 房间回想' : 'Read → Listen → Speak → Spell or write → Room recall'}
          description={isAdmin
            ? (zh ? '所有管理员都能编辑平台草稿。检查课节后，在课程设置中公开。' : 'All administrators can edit this platform draft. Review the lessons before publishing in course settings.')
            : (zh ? '课程默认仅自己可见。检查练习后，可在课程设置中公开。' : 'Your course starts private. Review the exercises before publishing in course settings.')} />
        {mutation.isError && <Alert type="error" role="alert" style={{ marginBottom: 16 }} message={extractApiErrorMessage(mutation.error, zh ? '保存失败，请重试。' : 'Could not save. Please retry.')} />}
        <Space wrap style={{ position: 'sticky', bottom: 0, background: 'var(--ant-color-bg-elevated, white)', paddingBlock: 10, width: '100%', zIndex: 2 }}><Button htmlType="submit" type="primary" disabled={uploading} loading={mutation.isPending}>{preview ? (zh ? '创建课程' : 'Create course') : (zh ? '预览小课' : 'Preview lessons')}</Button>
          {preview && <Button disabled={mutation.isPending} onClick={() => setPreview(false)}>{zh ? '继续修改' : 'Keep editing'}</Button>}</Space>
      </Form>
    </Modal>
  </>;
}
