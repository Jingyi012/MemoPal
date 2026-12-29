import { useState } from 'react';
import { Alert, Button, Modal, Select, Space, Typography, Upload } from 'antd';
import { DownloadOutlined, FileExcelOutlined, UploadOutlined } from '@ant-design/icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { educationAuthoringApi as api } from '../../../api/educationAuthoringApi';
import { blank, workbook } from './courseBook';
import { inspectBatch } from './courseBatch';
import { useAuth } from '../../../auth/AuthContext';
import { educationAuthoringKeys } from '../hooks/useEducationAuthoring';
import type { CourseWorkbookInput, WorkbookPreview } from '../../../types/educationAuthoring';
import { exportCourse, isPilotHost, readPilot, save, type Plan } from './courseWorkbookFiles';
import { workbookError } from './workbookErrors';

type Props = { onCreated: (id: string) => Promise<void>; zh: boolean };

export function CourseWorkbook({ onCreated, zh }: Props) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selection, setSelection] = useState<string>();
  const [batch, setBatch] = useState<{ books: CourseWorkbookInput[]; preview: WorkbookPreview }>();
  const { user } = useAuth();
  const client = useQueryClient();
  const queryKey = educationAuthoringKeys.courses(user?.id ?? '');
  const [summary, setSummary] = useState('');
  const courses = useQuery({
    queryKey,
    queryFn: () => api.listCourses(),
    enabled: open && !!user,
  });
  const selected = courses.data?.find((course) => course.id === selection);
  const append = !!batch?.preview.targets[0];
  const title = zh ? '课程工作簿' : 'Course workbook';

  function reset() {
    setBatch(undefined);
    setSummary('');
    setError('');
  }

  async function run(task: () => Promise<void>) {
    setError('');
    setBusy(true);
    try {
      await task();
    } catch (cause) {
      setError(workbookError(cause, zh));
    } finally {
      setBusy(false);
    }
  }

  async function preview(read: () => Promise<Plan[]>) {
    reset();
    const plans = await read();
    const books = plans.map(({ input, subjectCode, learningStage }) => ({
      title: input.title,
      languageCode: input.languageCode,
      units: input.units,
      subjectCode,
      learningStage,
    }));
    const preview = await api.previewWorkbooks(books);
    setBatch({ books, preview });
  }

  async function submit() {
    if (!batch || batch.preview.missingPictures.length) return;
    const books = batch.books.map((book, index) => ({
      ...book,
      destinationId: batch.preview.targets[index]?.courseId,
    }));
    const results = await api.importWorkbooks(books, append);
    const created = results.filter((result) => !result.alreadyExists);
    setBatch(undefined);
    const skipped = results.length - created.length;
    setSummary(
      zh
        ? `已导入 ${created.length} 份，已存在 ${skipped} 份。`
        : `Imported ${created.length} · Already present ${skipped}`,
    );
    if (created.length === 1 && results.length === 1) {
      setOpen(false);
      await onCreated(created[0].courseId);
    } else {
      await client.invalidateQueries({ queryKey });
    }
  }

  return (
    <>
      <Button
        icon={<FileExcelOutlined />}
        onClick={() => {
          reset();
          setOpen(true);
        }}
      >
        {title}
      </Button>
      <Modal
        title={title}
        open={open}
        footer={null}
        closable={!busy}
        onCancel={() => {
          if (!busy) setOpen(false);
        }}
      >
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Typography.Text>
            {zh
              ? '每批最多 12 份 Excel，可打包为 ZIP。每份最多 50 个词。追加单元请用「原课程名 · 2 · 单元名」。'
              : 'Choose up to 12 Excel files or a ZIP, with up to 50 words each. For another unit use Original course · 2 · Unit title.'}
          </Typography.Text>
          <Space wrap>
            <Upload
              accept=".xlsx,.zip"
              multiple
              disabled={busy}
              showUploadList={false}
              beforeUpload={(file, files) => {
                if (file === files[0]) void run(() => preview(() => inspectBatch(files)));
                return false;
              }}
            >
              <Button disabled={busy} icon={<UploadOutlined />}>
                {zh ? '选择工作簿' : 'Choose workbooks'}
              </Button>
            </Upload>
            <Button
              icon={<DownloadOutlined />}
              onClick={() => save(workbook(blank()), 'MemoPal-template.xlsx')}
            >
              {zh ? '下载模板' : 'Excel template'}
            </Button>
            {isPilotHost() && (
              <Button disabled={busy} onClick={() => void run(() => preview(readPilot))}>
                {zh ? '预览 UAT 三年级第二单元' : 'Preview Year 3 Unit 2 from UAT'}
              </Button>
            )}
          </Space>
          {busy && (
            <Typography.Text role="status">{zh ? '正在处理，请稍候…' : 'Processing…'}</Typography.Text>
          )}
          {error && <Alert type="error" message={error} />}
          {summary && <Alert type="success" message={summary} />}
          {batch && (
            <>
              <div style={{ maxHeight: 320, overflow: 'auto' }}>
                {batch.books.map((input, i) => (
                  <details key={input.title} open={batch.books.length === 1}>
                    <summary style={{ cursor: 'pointer' }}>
                      {input.title} ·{' '}
                      {zh
                        ? `${input.units.length} 节课 · ${input.units.reduce((n, unit) => n + unit.entries.length, 0)} 个词`
                        : `${input.units.length} lessons · ${input.units.reduce((n, unit) => n + unit.entries.length, 0)} words`}
                    </summary>
                    {batch.preview.targets[i] && append && (
                      <p>
                        {zh ? '追加到' : 'Append to'} {batch.preview.targets[i]?.title}
                      </p>
                    )}
                    {input.units.map((lesson, index) => (
                      <p key={index}>
                        {lesson.title} · {lesson.entries.map((e) => e.text).join(', ')}
                      </p>
                    ))}
                  </details>
                ))}
              </div>
              {batch.preview.missingPictures.length > 0 ? (
                <Alert
                  type="warning"
                  message={
                    zh
                      ? '请先将缺失的图片添加到图库，再重新选择文件。'
                      : 'Add the missing pictures to the library, then select the files again.'
                  }
                  description={batch.preview.missingPictures.join(', ')}
                />
              ) : (
                <>
                  {append && (
                    <Alert
                      type="warning"
                      message={
                        zh
                          ? '将向原公开课程发布新课节。请确认资料不含机密内容。'
                          : 'New lessons will be published in the original public courses. Confirm the material is not confidential.'
                      }
                    />
                  )}
                  <Button loading={busy} type="primary" onClick={() => void run(submit)}>
                    {append
                      ? zh
                        ? '确认并发布追加单元'
                        : 'Confirm and publish units'
                      : zh
                        ? '创建私人草稿'
                        : 'Create private drafts'}
                  </Button>
                </>
              )}
            </>
          )}
          <Typography.Text strong>{zh ? '导出课程' : 'Export a course'}</Typography.Text>
          {courses.isError && (
            <Alert
              type="error"
              message={zh ? '无法加载课程' : 'Could not load courses'}
              action={<Button onClick={() => void courses.refetch()}>{zh ? '重试' : 'Retry'}</Button>}
            />
          )}
          <Select
            placeholder={zh ? '选择课程' : 'Select course'}
            style={{ width: '100%' }}
            loading={courses.isFetching}
            value={selection}
            onChange={setSelection}
            options={courses.data?.map((c) => ({ value: c.id, label: c.title }))}
          />
          <Space wrap>
            {[false, true].map((zip) => (
              <Button
                key={String(zip)}
                disabled={busy || !selected}
                onClick={() => {
                  if (selected) void run(() => exportCourse(selected, zip));
                }}
              >
                {zip ? (zh ? 'Excel 和图片 ZIP' : 'Excel + images ZIP') : zh ? '仅 Excel' : 'Excel only'}
              </Button>
            ))}
          </Space>
        </Space>
      </Modal>
    </>
  );
}
