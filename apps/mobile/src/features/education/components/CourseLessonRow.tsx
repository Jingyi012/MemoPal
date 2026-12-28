import { CourseArtwork, type ArtworkWord } from './CourseArtwork';
import { MemoMenuRow } from '@/components/ui/MemoPage';
import { BookOpen, Check } from '@/core/icons/lucide';
import { useEducationCopy } from '../i18n';

type Props = { embedded?: boolean; words?: readonly ArtworkWord[]; actionLabel?: string; number?: number; title: string; complete: boolean; started?: boolean; disabled?: boolean; onPress: () => void };

export function CourseLessonRow({ embedded, words, actionLabel, number, title, complete, started, disabled, onPress }: Props) {
  const copy = useEducationCopy();
  const action = actionLabel ?? (complete ? copy.courseReplayAction : started ? copy.personalCourseContinueLearning : copy.personalCourseStartLearning);
  const label = number ? copy.draftLessonNumber(number) : '';
  return <MemoMenuRow embedded={embedded} leading={<CourseArtwork title={title} words={words} lesson index={(number ?? 1) - 1} complete={complete} />}
      title={title || label || action} subtitle={title && number && title !== label ? label + ' · ' + action : title || label ? action : undefined}
      icon={complete ? Check : BookOpen} disabled={disabled} onPress={onPress} />;
}
