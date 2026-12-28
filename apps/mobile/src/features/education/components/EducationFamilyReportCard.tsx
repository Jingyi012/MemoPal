import { AppText as Text } from '@/components/ui/AppText';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import type { EducationFamilyAssignmentProgress } from '@/features/education/api/educationFamilyReport.api';
import { useEducationCopy } from '@/features/education/i18n';
import { StyleSheet, View } from 'react-native';
import { EducationResponseTypeSummary } from './EducationResponseTypeSummary';

export function EducationFamilyReportCard({ assignment }: { assignment: EducationFamilyAssignmentProgress }) {
  const { styles, theme } = useStyles();
  const copy = useEducationCopy();
  const locale = copy.locale;
  const dueAt = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(assignment.dueAt));
  const status = assignment.status === 'in-progress' ? copy.familyInProgressStatus
    : assignment.status === 'submitted' ? copy.familySubmittedStatus
      : copy.familyNotStartedStatus;

  return (
    <View style={styles.card}>
      <View style={styles.heading}>
        <Text style={[styles.status, { backgroundColor: assignment.status === 'submitted' ? theme.mintTint : assignment.status === 'in-progress' ? theme.sunTint : theme.skyTint, color: theme.ink }]}>{status}</Text>
        <Text accessibilityRole="header" style={styles.title}>{assignment.title}</Text>
      </View>
      <Text style={styles.meta}>{copy.familyDue}: {dueAt}</Text>
      {assignment.resultPublished && assignment.score !== null && assignment.maxScore !== null ? (
        <>
          <Text style={styles.score}>{copy.publishedScore(assignment.score, assignment.maxScore)}</Text>
          <EducationResponseTypeSummary
            selectedResponse={assignment.selectedResponsePerformance}
            openResponse={assignment.openResponsePerformance}
          />
        </>
      ) : assignment.status === 'submitted' ? (
        <Text style={styles.meta}>{copy.familySubmittedPending}</Text>
      ) : null}
    </View>
  );
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  card: { backgroundColor: theme.paper, borderColor: theme.line, borderRadius: appRadii.button, borderWidth: 1, gap: appSpacing.sm, padding: appSpacing.mdPlus },
  heading: { alignItems: 'flex-start', gap: appSpacing.fine },
  title: { ...appTextStyles.figmaLabel, color: theme.ink },
  status: { ...appTextStyles.figmaCaption, color: theme.ink, backgroundColor: theme.skyTint, borderRadius: appRadii.compact, paddingVertical: appSpacing.xs, paddingHorizontal: appSpacing.sm, overflow: 'hidden' },
  meta: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  score: { ...appTextStyles.figmaLabel, color: theme.ink, backgroundColor: theme.mintTint, padding: appSpacing.compact, borderRadius: appRadii.filterChip, overflow: 'hidden' },
}));
