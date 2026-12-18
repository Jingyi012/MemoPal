import { QueryNotice } from '@/components/ui/QueryNotice';
import { Momo } from '@/components/ui/Momo';
import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { educationRelationshipApi } from '@/features/education/api/educationRelationship.api';
import { useEducationCopy } from '@/features/education/i18n';
import { useAuth } from '@/contexts/AuthProvider';
import type { EducationClassroomMembership } from '@/features/education/types/educationRelationship.types';
import { createEducationClassroomCoursesQueryKey, getActiveStudentClassroomsForUser } from '@/features/education/utils/educationClassroomLearning';
import { useQueries, useQueryClient } from '@tanstack/react-query';
import { Href, useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Ionicons from '@/core/icons/ionicons';
import { EducationClassroomCourseCard } from './EducationClassroomCourseCard';

type Props = Readonly<{ memberships: readonly EducationClassroomMembership[]; onRetry: () => void }>;

export function EducationClassroomLearningList({ memberships, onRetry }: Props) {
  const copy = useEducationCopy();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const { styles, theme } = useStyles();
  const classrooms = getActiveStudentClassroomsForUser(memberships, user?.id);
  const refreshMembershipsRef = useRef(onRetry);
  refreshMembershipsRef.current = onRetry;
  useFocusEffect(useCallback(() => {
    refreshMembershipsRef.current();
    void queryClient.invalidateQueries({ queryKey: ['education', 'guided-learning', user?.id ?? 'anonymous', 'classroom-courses'] });
  }, [queryClient, user?.id]));
  const results = useQueries({ queries: classrooms.map(classroom => ({
    queryKey: createEducationClassroomCoursesQueryKey(user?.id ?? 'anonymous', classroom.classroomId),
    queryFn: () => educationRelationshipApi.getClassroomCourses(classroom.classroomId),
    staleTime: 30_000,
    retry: false,
  })) });

  return <View style={styles.section}>
    <View style={styles.inline}><Ionicons name="school-outline" size={appIconSizes.display} color={theme.violetDeep} /><Text accessibilityRole="header" style={[styles.sectionTitle, { flex: 1 }]}>{copy.classroomLearning}</Text></View>
    {classrooms.length === 0 ? <View style={styles.empty}>
          <Momo size={84} />
          <Text style={styles.sectionTitle}>{copy.locale.startsWith('zh') ? '还没有加入班级' : 'No classes yet'}</Text>
          <Text style={[styles.body, { textAlign: 'center' }]}>{copy.classroomLearningNoMemberships}</Text>
        </View>
          : classrooms.map((classroom, index) => {
            const courses = results[index];
            return <View key={classroom.classroomId} style={styles.classroom}>
              <Text style={styles.classroomTitle}>{classroom.classroomName ?? copy.classroomNameUnavailable}</Text>
              <QueryNotice sources={[courses]} error={copy.classroomLearningLoadError} />
              {!courses.isSuccess ? null : courses.data?.length === 0 ? <Text style={styles.body}>{copy.classroomLearningNoCourses}</Text>
                    : courses.data?.map(course => <EducationClassroomCourseCard key={course.courseId} course={course} onOpen={() => router.push(
                      `/education/classrooms/${encodeURIComponent(classroom.classroomId)}/courses/${encodeURIComponent(course.courseId)}` as Href)} />)}
              {index < classrooms.length - 1 ? <View style={styles.divider} /> : null}
            </View>;
          })}
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  section: { gap: appSpacing.lg, paddingVertical: appSpacing.sm },
  empty: { backgroundColor: theme.paper, borderRadius: appRadii.card, alignItems: 'center', gap: appSpacing.md, padding: appSpacing.xl },
  sectionTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize },
  classroom: { gap: appSpacing.comfortable },
  classroomTitle: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  inline: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.sm },
  divider: { backgroundColor: theme.line, height: 1, marginVertical: appSpacing.micro },
}));
