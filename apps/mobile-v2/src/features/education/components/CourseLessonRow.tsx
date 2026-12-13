import { MemoMenuRow } from '@/components/ui/MemoPage';
import { AppButton } from '@/components/ui/AppButton';
import { BookOpen, Check, RotateCcw } from '@/core/icons/lucide';
import { useEducationCopy } from '../i18n';

import { useLearningStyles } from './LearningUi';

type Props = { number?: number; title: string; complete: boolean; started?: boolean; disabled?: boolean; onPress: () => void };

export function CourseLessonRow({ number, title, complete, started, disabled, onPress }: Props) {
  const { theme } = useLearningStyles();
  const copy = useEducationCopy();
  const action = complete ? copy.courseReplayAction : started ? copy.personalCourseContinueLearning : copy.personalCourseStartLearning;
  if (number) {
    const label = copy.draftLessonNumber(number);
    return <MemoMenuRow title={title || label} subtitle={title && title !== label ? `${label} · ${action}` : action}
      icon={complete ? Check : BookOpen} tone={complete ? theme.mintTint : theme.violetDeep}
      iconColor={complete ? theme.violetDeep : theme.onAccent} disabled={disabled} onPress={onPress} />;
  }
  return <AppButton fullWidth size="large" variant="primary" icon={complete ? RotateCcw : BookOpen}
    label={title ? `${action} · ${title}` : action} disabled={disabled} onPress={onPress} />;
}
