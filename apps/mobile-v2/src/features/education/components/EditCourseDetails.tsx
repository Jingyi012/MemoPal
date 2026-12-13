import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { MemoButton, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { personalStudyKeys, renamePersonalCourse, updateCourseCover, type PersonalStudyCourse } from '../api/personalStudy.api';
import { EDUCATION_PRACTICE_KEYS } from '../hooks/useEducationPracticeItems';
import { useEducationCopy } from '../i18n';
import { CourseCover } from './CourseCover';
import { CourseCoverPicker } from './CourseCoverPicker';
import { useLearningStyles } from './LearningUi';

type Props = { course: PersonalStudyCourse; mode: 'name' | 'cover'; onClose: () => void };

export function EditCourseDetails({ course, mode, onClose }: Props) {
  const { user } = useAuth();
  const client = useQueryClient();
  const copy = useEducationCopy();
  const zh = copy.locale.startsWith('zh');
  const { theme } = useLearningStyles();
  const [title, setTitle] = useState(course.title);
  const [path, setPath] = useState(course.coverImagePath ?? undefined);
  const [uploading, setUploading] = useState(false);
  const name = mode === 'name';
  const changed = name ? !!title.trim() && title.trim() !== course.title : (course.coverImagePath ?? undefined) !== path;
  const save = useMutation({
    mutationFn: () => name ? renamePersonalCourse(course.id, title) : updateCourseCover(course.id, path ?? null),
    onSuccess: async () => {
      const id = user?.id ?? '';
      await Promise.all([personalStudyKeys.list(id), personalStudyKeys.course(id, course.id),
        EDUCATION_PRACTICE_KEYS.guidedCourseProgress(id, course.id), EDUCATION_PRACTICE_KEYS.guidedHomeProgress(id)]
        .map(queryKey => client.invalidateQueries({ queryKey })));
      onClose();
    },
  });
  const busy = uploading || save.isPending;
  return <MemoActionSheet title={name ? copy.courseRenameAction : copy.courseCoverAction} busy={busy} onClose={onClose}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, padding: appSpacing.md,
      backgroundColor: theme.mintTint, borderRadius: appRadii.card }}>
      <CourseCover title={title} path={path} size={62} />
      <AppText numberOfLines={2} style={[appTextStyles.sectionTitle, { color: theme.ink, flex: 1 }]}>
        {title.trim() || copy.draftBasicsName}
      </AppText>
    </View>
    {name ? <AppTextInput accessibilityLabel={copy.draftBasicsName} value={title} editable={!busy}
      onChangeText={setTitle} maxLength={200} selectTextOnFocus placeholder={copy.draftBasicsName}
      style={[appTextStyles.figmaLabel, { padding: appSpacing.md, borderRadius: appRadii.control,
        borderWidth: 1, borderColor: theme.line, color: theme.ink }]} />
      : <CourseCoverPicker hideHeading value={path} title={title} onChange={setPath} onBusy={setUploading} disabled={save.isPending} />}
    {save.isError ? <MemoStatus message={zh ? '保存失败，请重试。' : 'Could not save. Please try again.'} /> : null}
    <MemoButton label={zh ? '保存修改' : 'Save changes'} onPress={() => save.mutate()} disabled={busy || !changed} />
  </MemoActionSheet>;
}
