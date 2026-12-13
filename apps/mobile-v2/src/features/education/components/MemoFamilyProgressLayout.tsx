import { useState } from 'react';
import { MemoTabs } from '@/components/ui/MemoTabs';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoStat, MemoStatus } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { LinearGradient } from 'expo-linear-gradient';
import { ChevronRight } from '@/core/icons/lucide';
import { Pressable, StyleSheet, View } from 'react-native';
import type { EducationFamilyChild, EducationFamilyReport } from '../api/educationFamilyReport.api';
import { useEducationCopy } from '../i18n';
import { EducationFamilyReportCard } from './EducationFamilyReportCard';

export function MemoFamilyChildRow({ child, onPress, compact, selected, overview }: {
  child: Pick<EducationFamilyChild, 'studentName'>;
  onPress: () => void;
  compact?: boolean;
  selected?: boolean;
  overview?: boolean;
}) {
  const { theme, styles } = useStyles();
  const copy = useEducationCopy();
  return <Pressable accessibilityRole="button" accessibilityState={compact ? { selected } : undefined}
    accessibilityLabel={compact ? child.studentName : copy.familyViewChild(child.studentName)} onPress={onPress}
    style={[styles.child, compact && styles.compact, selected && styles.selected, overview && styles.overview]}>
    {overview ? <LinearGradient colors={[theme.mintTint, theme.sunTint]} start={[0, 0]} end={[1, 1]} style={StyleSheet.absoluteFill} /> : null}
    {compact ? null : <Avatar name={child.studentName} />}
    <View style={styles.copy}>
      <Text style={[appTextStyles.labelStrong, { color: theme.ink }]}>{child.studentName}</Text>
      {compact ? null : <Text style={[appTextStyles.figmaCaption, { color: theme.inkSoft }]}>{copy.familyVerifiedLearner}</Text>}
    </View>
    {compact ? null : <ChevronRight size={appIconSizes.xlarge} color={theme.inkSoft} />}
  </Pressable>;
}

export function MemoFamilyProgressLayout({ dashboard, report, onOpen }: {
  dashboard: boolean;
  report: EducationFamilyReport;
  onOpen: () => void;
}) {
  const { theme, styles } = useStyles();
  const copy = useEducationCopy();
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all');
  const visible = report.assignments.filter(item => filter === 'all' || (filter === 'done') === (item.status === 'submitted'));
  const zh = copy.locale.startsWith('zh');
  if (dashboard) {
    const nextStep = report.inProgressCount > 0 ? copy.familyNextInProgress
      : report.notStartedCount > 0 ? copy.familyNextNotStarted
        : report.publishedResultCount > 0 ? copy.familyNextPublished
          : report.submittedCount > 0 ? copy.familyNextSubmitted : copy.familyNextEmpty;
    return <>
      <MemoFamilyChildRow child={report} onPress={onOpen} overview />
      <View style={styles.stats}>
        <MemoStat value={report.assignmentCount} label={copy.familyAssignmentsLabel} />
        <MemoStat value={report.inProgressCount} label={copy.familyInProgressStatus} tone={theme.sunTint} />
      </View>
      <View style={styles.stats}>
        <MemoStat value={report.submittedCount} label={copy.familySubmittedStatus} tone={theme.skyTint} />
        <MemoStat value={report.publishedResultCount} label={copy.familyResultsLabel} tone={theme.peachTint} />
      </View>
      <View style={styles.insight}>
        <Momo size={59} />
        <View style={styles.copy}><Text style={styles.nextTitle}>{copy.familyNextStep}</Text><Text style={styles.body}>{nextStep}</Text></View>
      </View>
      <MemoButton label={copy.familyViewChild(report.studentName)} onPress={onOpen} />
    </>;
  }
  return <>
    <LinearGradient colors={[theme.mintTint, theme.sunTint]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <View style={styles.copy}>
        <Text style={styles.eyebrow}>{copy.familyVerifiedLearner}</Text>
        <Text style={styles.heading}>{report.studentName}</Text>
        <Text style={styles.body}>{copy.familyAssignmentCount(report.assignmentCount)}</Text>
      </View>
      <Avatar name={report.studentName} large />
    </LinearGradient>
    <View style={styles.stats}>
      <MemoStat value={report.notStartedCount} label={copy.familyNotStartedStatus} />
      <MemoStat value={report.inProgressCount} label={copy.familyInProgressStatus} tone={theme.sunTint} />
      <MemoStat value={report.submittedCount} label={copy.familySubmittedStatus} tone={theme.skyTint} />
    </View>
    <Text accessibilityRole="header" style={styles.heading}>{copy.familyAssignmentsLabel}</Text>
    {report.assignments.length ? <MemoTabs selected={filter} onChange={setFilter} labels={{
      all: zh ? '全部' : 'All', open: zh ? '待完成' : 'To do', done: copy.familySubmittedStatus,
    }} /> : null}
    {visible.length ? visible.map(assignment => <EducationFamilyReportCard key={assignment.assignmentId} assignment={assignment} />)
      : <MemoStatus message={report.assignments.length ? copy.assignmentWorkspaceNoFilterResults : copy.familyNoAssignments} />}
    <Text style={styles.caption}>{copy.familyChildPrivacy}</Text>
  </>;
}

function Avatar({ name, large }: { name: string; large?: boolean }) {
  const { styles } = useStyles();
  return <View style={[styles.avatar, large && styles.avatarLarge]} accessible={false}>
    <Text style={[large ? appTextStyles.display : appTextStyles.sectionTitle, styles.avatarInk]}>{Array.from(name.trim())[0]?.toLocaleUpperCase()}</Text>
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  child: { padding: appSpacing.md, gap: appSpacing.md, minHeight: 84, borderRadius: appRadii.card, backgroundColor: theme.paper, flexDirection: 'row', alignItems: 'center' },
  compact: { minHeight: 44, borderRadius: appRadii.r15, borderWidth: 1, borderColor: theme.line },
  overview: { minHeight: 92, overflow: 'hidden' },
  selected: { backgroundColor: theme.mintTint, borderColor: theme.violetDeep },
  copy: { flex: 1, gap: appSpacing.xs },
  avatar: { width: 55, height: 55, borderRadius: appRadii.button, backgroundColor: theme.violetDeep, alignItems: 'center', justifyContent: 'center' },
  avatarLarge: { width: 69, height: 69, borderRadius: appRadii.hero },
  avatarInk: { color: theme.onAccent },
  stats: { flexDirection: 'row', gap: appSpacing.sm },
  insight: { padding: appSpacing.md, gap: appSpacing.compact, borderRadius: appRadii.button, backgroundColor: theme.sunTint, flexDirection: 'row', alignItems: 'center' },
  hero: { padding: appSpacing.lgMedium, minHeight: 150, gap: appSpacing.md, borderRadius: appRadii.r22, flexDirection: 'row', alignItems: 'center' },
  nextTitle: { ...appTextStyles.labelStrong, color: theme.ink },
  heading: { ...appTextStyles.sectionTitle, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
  eyebrow: { ...appTextStyles.eyebrow, color: theme.violetDeep },
}));
