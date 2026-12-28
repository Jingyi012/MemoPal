import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing} from '@/theme/designSystem';
import { View } from 'react-native';
import AnimatedPressable from '@/components/AnimatedPressable';
import Ionicons from '@/core/icons/ionicons';
import { LearningCoursePath } from './LearningCoursePath';
import { useEducationCopy } from '../i18n';
import { useLearningStyles, useLearningTheme } from './LearningUi';
import { getCrossObjectiveLessons, groupCourseObjectives } from '../utils/educationCourseUnits';
import type { EducationGuidedCourseProgress, EducationPublicCourseDetail } from '../types/educationPractice.types';

export function LearningCourseUnits({ course, progress, onMemory, onPractice, onStudy, currentObjectiveId, locallyStartedObjectiveId, compactUnits = false }: {
  course: Pick<EducationPublicCourseDetail, 'units' | 'objectives'>;
  progress?: EducationGuidedCourseProgress;
  onMemory: (id: string) => void;
  onPractice: (assessmentId: string, studiedObjectiveId?: string) => void;
  onStudy?: (objectiveId: string) => void;
  compactUnits?: boolean;
  currentObjectiveId?: string;
  locallyStartedObjectiveId?: string;
}) {
  const { styles: s, theme: palette } = useLearningStyles();
  const theme = useLearningTheme();
  const copy = useEducationCopy();
  const groups = groupCourseObjectives(course);
  const sharedLessons = getCrossObjectiveLessons(progress?.lessons ?? [], course.objectives.map(item => item.id));
  return <View style={{ gap: appSpacing.lgPlus }}>
    <Text accessibilityRole="header" style={s.heading}>{copy.learningUiPath}</Text>
    {groups.map((group, index) => <View key={group.id} style={{ gap: appSpacing.comfortable }}>
      {compactUnits ? <View style={[s.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
        <Text style={[s.small, { color: palette.violetDeep }]}>{copy.courseUnitLabel(index + 1)}</Text>
        <Text style={s.small}>{copy.courseUnitCardCount(group.objectives.reduce((count, item) => count + item.studyItems.length, 0))}</Text>
      </View> : group.title ? <View style={{ backgroundColor: palette.paper, borderWidth: 1, borderColor: palette.line, padding: appSpacing.lgPlus, borderRadius: appRadii.card, gap: appSpacing.tight }}>
        <Text style={[s.small, { color: theme.dark }]}>{copy.courseUnitLabel(index + 1)}</Text>
        <Text accessibilityRole="header" style={[s.heading, { color: theme.dark }]}>{group.title}</Text>
        <Text style={[s.small, { color: theme.dark }]}>{copy.courseUnitStudyPointCount(group.objectives.length)}</Text>
      </View> : groups.length > 1 ? <Text accessibilityRole="header" style={s.heading}>{copy.courseUnitFallback}</Text> : null}
      <LearningCoursePath objectives={group.objectives} progress={progress} onMemory={onMemory} onPractice={onPractice} onStudy={onStudy} currentObjectiveId={currentObjectiveId} locallyStartedObjectiveId={locallyStartedObjectiveId} showItemPreview={compactUnits} sharedAssessmentIds={sharedLessons.map(lesson => lesson.assessmentId)} showHeading={false} />
    </View>)}
    {sharedLessons.length ? <View style={{ gap: appSpacing.md }}>
      <Text accessibilityRole="header" style={s.heading}>{copy.courseCombinedPractice}</Text>
      <Text style={s.body}>{copy.courseCombinedPracticeBody}</Text>
      {sharedLessons.map(lesson => <AnimatedPressable key={lesson.assessmentId} accessibilityRole="button" onPress={() => onPractice(lesson.assessmentId)} style={[s.card, { gap: appSpacing.compact }]}>
        <View style={s.row}><Ionicons name={lesson.isComplete ? 'checkmark-circle-outline' : 'trophy-outline'} size={26} color={palette.violetDeep} /><Text style={[s.heading, { flex: 1 }]}>{lesson.assessmentTitle}</Text><Ionicons name="chevron-forward" size={appIconSizes.xlarge} color={palette.violetDeep} /></View>
        <Text style={s.body}>{lesson.objectives.map(item => item.objectiveTitle).join(' · ')}</Text>
        <Text style={s.small}>{copy.learningPathSolved(lesson.questionsSolved, lesson.questionCount)}</Text>
      </AnimatedPressable>)}
    </View> : null}
  </View>;
}
