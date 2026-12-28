import { MemoMenuRow } from '@/components/ui/MemoPage';
import { BookOpen } from '@/core/icons/lucide';
import type { EducationClassroomCourse } from '../types/educationRelationship.types';
import { useEducationCopy } from '../i18n';
import { CourseCover } from './CourseCover';

export function EducationClassroomCourseCard({ course, onOpen }: { course: EducationClassroomCourse; onOpen: () => void }) {
  const copy = useEducationCopy();
  return <MemoMenuRow icon={BookOpen} leading={<CourseCover title={course.title} size={52} />}
    title={course.title} subtitle={course.guidedPracticeEnabled ? copy.classroomLearningOpen : copy.classroomLearningNotOpen}
    disabled={!course.guidedPracticeEnabled} onPress={onOpen} />;
}
