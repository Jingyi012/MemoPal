import { useState } from 'react';
import { useRouter } from 'expo-router';
import { ActionMenuSheet } from '@/components/ActionMenuSheet';
import { ConfirmModal } from '@/components/ConfirmModal';
import { AppText } from '@/components/ui/AppText';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { Copy, Ellipsis, Image, Pencil, Trash2 } from '@/core/icons/lucide';
import { appIconSizes } from '@/theme/designSystem';
import type { PersonalStudyCourse } from '../api/personalStudy.api';
import { useRemoveLearningLibraryItem } from '../hooks/usePersonalStudy';
import { useEducationCopy } from '../i18n';
import { EditCourseDetails } from './EditCourseDetails';
import { useLearningStyles } from './LearningUi';

export function PersonalCourseActions({ course }: { course: PersonalStudyCourse }) {
  const router = useRouter();
  const copy = useEducationCopy();
  const { theme, styles } = useLearningStyles();
  const [panel, setPanel] = useState<'menu' | 'name' | 'cover' | 'delete'>();
  const remove = useRemoveLearningLibraryItem();
  const close = () => setPanel(undefined);

  return <>
    <HeaderIconButton accessibilityLabel={copy.courseOptions} onPress={() => setPanel('menu')}>
      <Ellipsis size={appIconSizes.display} color={theme.ink} />
    </HeaderIconButton>
    <ActionMenuSheet visible={panel === 'menu'} title={course.title} onClose={close} actions={[
      { label: copy.courseRenameAction, icon: Pencil, onPress: () => setPanel('name') },
      { label: copy.courseCoverAction, icon: Image, onPress: () => setPanel('cover') },
      { label: copy.courseAdaptAction, icon: Copy,
        onPress: () => router.push({ pathname: '/education/create-course', params: { draftId: course.id } }) },
      { label: copy.myCoursesDelete, icon: Trash2, destructive: true, onPress: () => { remove.reset(); setPanel('delete'); } },
    ]} />
    {panel === 'name' || panel === 'cover' ? <EditCourseDetails course={course} mode={panel} onClose={close} /> : null}
    <ConfirmModal visible={panel === 'delete'} destructive subject={course.title} isLoading={remove.isPending}
      title={copy.myCoursesDeleteTitle} description={copy.myCoursesDeleteDescription}
      confirmText={copy.myCoursesDelete} cancelText={copy.myCoursesKeep}
      onCancel={() => { if (!remove.isPending) close(); }}
      onConfirm={() => {
        if (!remove.isPending) remove.mutate({ id: course.id, source: 'personal' }, {
          onSuccess: () => router.dismissTo('/education/word-lists'),
        });
      }}>
      {remove.isError ? <AppText accessibilityRole="alert" style={styles.small}>{copy.myCoursesRemoveError}</AppText> : null}
    </ConfirmModal>
  </>;
}
