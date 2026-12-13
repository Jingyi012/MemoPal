import { App, Button, Card, Image, Space, Typography } from 'antd';
import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ImageUploadField } from '../../../components/media/ImageUploadField';
import { adminMediaApi } from '../../../api/adminMediaApi';
import { educationAuthoringApi } from '../../../api/educationAuthoringApi';
import { educationAuthoringKeys } from '../hooks/useEducationAuthoring';
import { useEducationText } from '../i18n/useEducationText';
import type { EducationCourseDto } from '../../../types/educationAuthoring';

const scenes = ['garden', 'classroom', 'memory-room', 'bedroom', 'castle', 'kitchen', 'office'];
const presets = [...scenes, 'book', 'sun', 'cat', 'apple', 'flower', 'star', 'dog', 'door', 'water', 'chair'];

const pathFor = (name: string) => `/assets/journey/${scenes.includes(name) ? '' : 'words/'}${name}.webp`;

export function CourseCoverField({ value, onChange, onBusy, disabled }: {
  value?: string; onChange?: (path?: string) => void; onBusy: (busy: boolean) => void; disabled?: boolean;
}) {
  const zh = useEducationText().language === 'zh-Hans';
  const { message } = App.useApp();
  const [uploading, setUploading] = useState(false);
  const error = () => message.error(zh ? '封面上传失败，请重试。' : 'Could not upload the cover. Try again.');
  return <Space direction="vertical" size="small">
    <Space wrap>
      <Button disabled={uploading || disabled} type={!value ? 'primary' : 'default'} onClick={() => onChange?.()}>{zh ? '自动' : 'Auto'}</Button>
      {presets.map((name, index) => {
        const path = pathFor(name);
        return <Button key={name} aria-pressed={value === path} aria-label={zh ? '封面 ' + (index + 1) : 'Cover ' + name}
          disabled={uploading || disabled} type={value === path ? 'primary' : 'default'} style={{ height: 50, padding: 4 }}
          onClick={() => onChange?.(path)}><img alt="" src={adminMediaApi.resolveMediaUrl(path)} width={40} height={40} style={{ height: 40, width: 40, objectFit: scenes.includes(name) ? 'cover' : 'contain', borderRadius: 6 }} /></Button>;
      })}
    </Space>
    <Typography.Text type="secondary">{zh ? '封面图片可通过链接访问，请勿上传私密照片。' : 'Anyone with the image link can view it. Avoid private photos.'}</Typography.Text>
    <ImageUploadField category="course-cover" uploadLabel={zh ? '上传封面' : 'Upload cover'} disabled={disabled}
      value={value?.startsWith('/content/') ? value : undefined}
      onUploadingChange={busy => { setUploading(busy); onBusy(busy); }} onUploadError={error}
      onChange={url => {
        const path = url.match(/\/content\/course-cover\/[a-z0-9]{1,10}_[a-f0-9]{16}\.(?:jpg|jpeg|png|webp)$/)?.[0];
        if (path) onChange?.(path); else error();
      }} />
  </Space>;
}

export function CourseCoverSettings({ course, userId }: { course: EducationCourseDto; userId: string }) {
  const [path, setPath] = useState(course.coverImagePath ?? undefined);
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const { message } = App.useApp();
  const zh = useEducationText().language === 'zh-Hans';
  const save = useMutation({
    mutationFn: () => educationAuthoringApi.updateCourseCover(course.id, path ?? null),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: educationAuthoringKeys.courses(userId) });
      message.success(zh ? '封面已保存' : 'Cover saved');
    },
    onError: () => message.error(zh ? '封面保存失败' : 'Could not save cover'),
  });
  return <Card title={zh ? '课程封面' : 'Course cover'} extra={<Button type="primary" loading={save.isPending}
    disabled={busy || path === (course.coverImagePath ?? undefined)} onClick={() => save.mutate()}>{zh ? '保存封面' : 'Save cover'}</Button>}>
    <CourseCoverField value={path} onBusy={setBusy} onChange={setPath} disabled={save.isPending} />
  </Card>;
}

export function CourseThumbnail({ course }: { course: Pick<EducationCourseDto, 'title' | 'coverImagePath'> }) {
  const name = presets.find(item => course.title.toLowerCase().split(/[^a-z]+/).includes(item));
  const hash = Array.from(course.title).reduce((total, letter) => (total * 31 + letter.charCodeAt(0)) >>> 0, 0);
  const defaults: Record<string, string> = { 'At the Café': 'kitchen', 'Everyday English': 'memory-room', 'Chinese Essentials': 'classroom',
    'English Around Town': 'castle', 'English in Context': 'office', 'Bahasa Basics': 'garden' };
  const path = course.coverImagePath ?? pathFor((Object.hasOwn(defaults, course.title) ? defaults[course.title] : undefined) ?? name ?? scenes[hash % scenes.length]);
  return <Image preview={false} alt="" width={48} height={48} src={adminMediaApi.resolveMediaUrl(path)}
    style={{ borderRadius: 12, background: '#e6f6f1', objectFit: path.startsWith('/assets/journey/words/') ? 'contain' : 'cover' }} />;
}
