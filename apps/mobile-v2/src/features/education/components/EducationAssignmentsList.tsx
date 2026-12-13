import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import type { MyEducationAssignment } from '@/features/education/types/educationAssignment.types';
import { useEducationCopy } from '@/features/education/i18n';
import { StyleSheet, View } from 'react-native';
import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@/core/icons/ionicons';
import { LearningSkeleton } from './LearningUi';
import { getEducationAssignmentStatus } from '../utils/educationAssignmentStatus';
import { Momo } from '@/components/ui/Momo';
import AnimatedPressable from '@/components/AnimatedPressable';
import { groupEducationAssignmentsByCourse } from '../utils/groupEducationAssignmentsByCourse';
import { EducationCourseAssignmentGroup } from './EducationCourseAssignmentGroup';

type EducationAssignmentsListProps = Readonly<{
  assignments: readonly MyEducationAssignment[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onOpen: (assignment: MyEducationAssignment) => void;
  workspace?: boolean;
}>;

export function EducationAssignmentsList({
  assignments,
  isLoading,
  isError,
  onRetry,
  onOpen,
  workspace = false,
}: EducationAssignmentsListProps) {
  const copy = useEducationCopy();
  const { styles, theme } = useStyles();
  const [filter, setFilter] = useState<'all' | 'open' | 'upcoming' | 'pastDue'>('all');
  const visible = workspace && filter !== 'all' ? assignments.filter(item => getEducationAssignmentStatus(item) === filter) : assignments;
  const courses = groupEducationAssignmentsByCourse(visible);
  const openCount = assignments.filter(item => getEducationAssignmentStatus(item) === 'open').length;

  // The Home screen is shared by all players, not just classroom learners.
  // Keep the task workspace contextual: show it when there is work, while
  // preserving loading and error states so assigned learners can recover.
  if (!workspace && !isLoading && !isError && assignments.length === 0) return null;

  return (
    <View style={styles.section}>
      {workspace && (isLoading || isError || assignments.length > 0) ? <LinearGradient colors={theme.hero as [string, string]} start={[0, 0]} end={[1, 1]} style={styles.hero}>
        <View style={{ flexDirection: 'row', gap: appSpacing.md, alignItems: 'center' }}>
          <View style={styles.heroIcon}><Ionicons name="rocket-outline" size={30} color={theme.heroInk} /></View>
          <View style={{ flex: 1, gap: appSpacing.tight }}>
            <Text accessibilityRole="header" style={styles.heroTitle}>{copy.assignmentWorkspaceTitle}</Text>
            <Text style={styles.heroBody}>{isLoading || isError ? copy.assignmentWorkspaceLoading : openCount ? copy.assignmentWorkspaceOpenCount(openCount) : copy.assignmentWorkspaceNoOpen}</Text>
          </View>
        </View>
      </LinearGradient> : !workspace ? <Text accessibilityRole="header" style={styles.heading}>{copy.title}</Text> : null}
      {isLoading ? (
        <LearningSkeleton />
      ) : isError ? (
        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>{copy.loadErrorTitle}</Text>
          <Text style={styles.noticeBody}>{copy.loadErrorBody}</Text>
          <AnimatedPressable accessibilityRole="button" onPress={onRetry} style={styles.retry}>
            <Text style={styles.retryText}>{copy.retry}</Text>
            <Ionicons name="arrow-forward" size={appIconSizes.large} color={theme.onAccent} />
          </AnimatedPressable>
        </View>
      ) : (
        <View style={styles.courses}>
          {workspace && assignments.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm }}>
            {(['all', 'open', 'upcoming', 'pastDue'] as const).map(key => <AnimatedPressable key={key} accessibilityRole="button" accessibilityState={{ selected: filter === key }} onPress={() => setFilter(key)}
              style={[styles.chip, { backgroundColor: filter === key ? theme.violetDeep : theme.paper, borderColor: filter === key ? theme.primaryShadow : theme.line }]}>
              <Text style={[styles.chipText, { color: filter === key ? theme.onAccent : theme.inkSoft }]}>{key === 'all' ? copy.learningUiAll : copy[key]} · {key === 'all' ? assignments.length : assignments.filter(item => getEducationAssignmentStatus(item) === key).length}</Text>
            </AnimatedPressable>)}
          </View> : null}
          {visible.length === 0 ? <View style={styles.empty}>
            <View style={styles.emptyIcon}><Momo size={90} /></View>
            <Text style={styles.heading}>{assignments.length ? copy.assignmentWorkspaceNoFilterResults : copy.assignmentWorkspaceEmptyTitle}</Text>
            <Text style={styles.stateText}>{assignments.length ? copy.assignmentWorkspaceTryFilter : copy.assignmentWorkspaceEmptyBody}</Text>
            {assignments.length ? <AnimatedPressable accessibilityRole="button" onPress={() => setFilter('all')} style={styles.chip}><Text style={[styles.chipText, { color: theme.violetDeep }]}>{copy.assignmentWorkspaceShowAll}</Text></AnimatedPressable> : null}
          </View> : null}
          {courses.map(course => (
            <EducationCourseAssignmentGroup key={course.courseId ?? course.assignments[0]?.id} courseTitle={course.courseTitle}
              assignments={course.assignments} onOpen={onOpen} />
          ))}
        </View>
      )}
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  section: { gap: appSpacing.smPlus },
  hero: { borderRadius: appRadii.hero, padding: appSpacing.xl, marginBottom: appSpacing.compact, borderColor: theme.primaryShadow },
  heroIcon: { width: 52, height: 52, borderRadius: appRadii.card, backgroundColor: theme.heroOverlay, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { color: theme.heroInk, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.prompt.fontSize, lineHeight: appTextStyles.prompt.lineHeight },
  heroBody: { color: theme.heroInk, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  chip: { borderRadius: appRadii.control, borderWidth: 1, borderColor: theme.line, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.compact, minHeight: 44, justifyContent: 'center' },
  chipText: { fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
  empty: { alignItems: 'center', gap: appSpacing.md, padding: appSpacing.xxl, borderRadius: appRadii.hero, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.paper },
  emptyIcon: { padding: appSpacing.lgPlus, borderRadius: appRadii.hero, backgroundColor: theme.violetTint },
  heading: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.cardTitle.fontSize },
  courses: { gap: appSpacing.lg },
  state: { alignItems: 'center', backgroundColor: theme.paper, borderRadius: appRadii.control, flexDirection: 'row', gap: appSpacing.compact, minHeight: 62, paddingHorizontal: appSpacing.lgTight },
  stateText: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize },
  notice: { backgroundColor: theme.peachTint, borderColor: theme.peachLine, borderRadius: appRadii.control, borderWidth: 1.5, padding: appSpacing.comfortable },
  noticeTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  noticeBody: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight, marginTop: appSpacing.microPlus },
  retry: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: theme.violetDeep, borderRadius: appRadii.control, flexDirection: 'row', gap: appSpacing.smTight, justifyContent: 'center', marginTop: appSpacing.compact, minHeight: 44, paddingHorizontal: appSpacing.mdPlus },
  retryText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
}));
