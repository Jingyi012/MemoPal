import { useActiveDraft } from '../hooks/useActiveDraft';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { MemoTabs } from '@/components/ui/MemoTabs';
import { MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { UsersRound } from '@/core/icons/lucide';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { EducationGuardianRequests } from '../components/EducationGuardianRequests';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { MemoCourseSummary } from '../components/MemoCourseSummary';
import { AppButton } from '@/components/ui/AppButton';
import { getPendingEducationInvitations } from '../utils/classroomInvitations';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useAuth } from '@/contexts/AuthProvider';
import { EducationAssignmentsList } from '@/features/education/components/EducationAssignmentsList';
import { EducationClassroomInvitations } from '@/features/education/components/EducationClassroomInvitations';
import { EducationClassroomLearningList } from '@/features/education/components/EducationClassroomLearningList';
import { EducationAccountIdCard } from '@/features/education/components/EducationAccountIdCard';
import { EducationAssignmentPlayer } from '@/features/education/components/EducationAssignmentPlayer';
import { EducationFamilyStudyPreparation } from '../components/EducationFamilyStudyPreparation';
import { educationAttemptApi } from '@/features/education/api/educationAttempt.api';
import { educationAssignmentApi } from '@/features/education/api/educationAssignment.api';
import { useEducationCopy } from '@/features/education/i18n';
import { useEducationAssessmentAttempt, EDUCATION_ATTEMPT_KEYS } from '@/features/education/hooks/useEducationAssessmentAttempt';
import { useMyEducationAssignments } from '@/features/education/hooks/useMyEducationAssignments';
import { useEducationGuardianRequests, useEducationClassroomInvitations } from '@/features/education/hooks/useEducationClassroomInvitations';
import { educationAttemptSession } from '@/features/education/services/educationAttemptSession.service';
import type { EducationAssessmentAttempt } from '@/features/education/types/question.types';
import type { MyEducationAssignment } from '@/features/education/types/educationAssignment.types';
import { getEducationAssignmentStatus } from '@/features/education/utils/educationAssignmentStatus';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Href, useLocalSearchParams, useRouter } from 'expo-router';
import { useNavigation, usePreventRemove, type NavigationAction } from '@react-navigation/native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Switch, View } from 'react-native';

export default function EducationAssignmentsScreen() {
  const { assignmentId, attemptId, practiceType, connections } = useLocalSearchParams<{ assignmentId?: string; attemptId?: string; practiceType?: string; connections?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const copy = useEducationCopy();
  const { styles } = useStyles();
  const connected = useOnline();
  const assignmentsQuery = useMyEducationAssignments();
  const classroomInvitations = useEducationClassroomInvitations();
  const guardians = useEducationGuardianRequests();
  const attemptQuery = useEducationAssessmentAttempt(attemptId);
  const startAttempt = useMutation({ mutationFn: educationAttemptApi.start, retry: false });
  const leaderboardPreference = useMutation({
    mutationFn: ({ id, include }: { id: string; include: boolean }) => educationAssignmentApi.updateLeaderboardPreference(id, include),
    onSuccess: () => { void assignmentsQuery.refetch(); },
  });
  const [checkingSavedAttempt, setCheckingSavedAttempt] = useState(Boolean(assignmentId && !attemptId));
  const [startError, setStartError] = useState(false);
  const [tab, setTab] = useState<'work' | 'classes' | 'links'>(connections === '1' ? 'links' : 'work');
  const zh = copy.locale.startsWith('zh');
  const [hasUnsavedSketch, setHasUnsavedSketch] = useState(false);
  const [isSketchProcessing, setIsSketchProcessing] = useState(false);
  const [discardSketchVisible, setDiscardSketchVisible] = useState(false);
  const pendingNavigationAction = useRef<NavigationAction | null>(null);
  const allowSketchExitRef = useRef(false);
  const assignments = assignmentsQuery.data ?? [];
  const pendingInvitations = getPendingEducationInvitations(classroomInvitations.memberships.data ?? []).length + (guardians.guardianLinks.data ?? []).filter(link => link.status !== 'revoked' && (!link.studentConfirmed || !link.adminVerified)).length;
  const detailAssignmentId = assignmentId ?? attemptQuery.data?.assignmentId;
  const assignment = assignments.find((item) => item.id === detailAssignmentId);
  const activeDraft = useActiveDraft(
    JSON.stringify([user?.id, detailAssignmentId, attemptId]),
    !!assignment && assignmentsQuery.isSuccess && attemptQuery.isSuccess && attemptQuery.isFetchedAfterMount,
    assignmentsQuery.error, attemptQuery.error,
  );
  const keepPlayer = activeDraft && !!assignment && !!attemptQuery.data;
  const handleSketchWorkChange = useCallback((hasWork: boolean, processing: boolean) => {
    setHasUnsavedSketch(hasWork);
    setIsSketchProcessing(processing);
  }, []);
  const confirmSketchDiscard = useCallback(({ data }: { data: { action: NavigationAction } }) => {
    pendingNavigationAction.current = data.action;
    setDiscardSketchVisible(true);
  }, []);
  usePreventRemove((hasUnsavedSketch || isSketchProcessing) && !allowSketchExitRef.current, confirmSketchDiscard);

  useEffect(() => {
    const action = pendingNavigationAction.current;
    if (!action || hasUnsavedSketch || isSketchProcessing) return;
    pendingNavigationAction.current = null;
    allowSketchExitRef.current = true;
    setDiscardSketchVisible(false);
    navigation.dispatch(action);
  }, [hasUnsavedSketch, isSketchProcessing, navigation]);

  useEffect(() => {
    if (!assignmentId || attemptId || !user?.id) {
      setCheckingSavedAttempt(false);
      return;
    }
    let cancelled = false;
    setCheckingSavedAttempt(true);
    void educationAttemptSession.getAttemptId(user.id, assignmentId).then((savedAttemptId) => {
      if (cancelled) return;
      if (savedAttemptId) router.setParams({ attemptId: savedAttemptId });
      else setCheckingSavedAttempt(false);
    }).catch(() => {
      if (!cancelled) setCheckingSavedAttempt(false);
    });
    return () => { cancelled = true; };
  }, [assignmentId, attemptId, router, user?.id]);

  const updateAttempt = useCallback((attempt: EducationAssessmentAttempt) => {
    if (!user?.id) return;
    queryClient.setQueryData(EDUCATION_ATTEMPT_KEYS.detail(user.id, attempt.id), attempt);
  }, [queryClient, user?.id]);

  const handleStart = async (selectedAssignment: MyEducationAssignment) => {
    if (!connected || !user?.id || getEducationAssignmentStatus(selectedAssignment) !== 'open') return;
    setStartError(false);
    try {
      const attempt = await startAttempt.mutateAsync(selectedAssignment.id);
      await educationAttemptSession.saveAttemptId(user.id, selectedAssignment.id, attempt.id);
      updateAttempt(attempt);
      router.setParams({ attemptId: attempt.id });
      setCheckingSavedAttempt(false);
    } catch {
      setStartError(true);
    }
  };

  const openAssignment = (selectedAssignment: MyEducationAssignment) => router.push({
    pathname: '/education/assignments',
    params: { assignmentId: selectedAssignment.id },
  } as Href);

  return (
    <KeyboardAvoidingView style={styles.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <MemoPage title={detailAssignmentId ? copy.title : (zh ? '我的作业' : 'My assignments')}
        eyebrow={zh ? '班级与家庭' : 'Class & family'} onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}>
        {!detailAssignmentId ? <MemoTabs selected={tab} onChange={setTab} labels={{
          work: zh ? '作业' : 'Tasks', classes: zh ? '班级' : 'Classes',
          links: (zh ? '邀请与账户' : 'Invites & ID') + (pendingInvitations ? ` · ${pendingInvitations}` : ''),
        }} /> : null}
        {!detailAssignmentId && !connected ? <MemoStatus message={zh ? '联网后可查看最新作业和班级邀请。' : 'Connect to check assignments and class invitations.'} /> : null}
        {!detailAssignmentId && connected && tab === 'links' ? <>
        <EducationClassroomInvitations
          memberships={classroomInvitations.memberships.data ?? []}
          isLoading={classroomInvitations.memberships.isLoading}
          isError={classroomInvitations.memberships.isError}
          acceptingId={classroomInvitations.accept.isPending ? classroomInvitations.accept.variables : undefined}
          acceptError={classroomInvitations.accept.isError}
          decliningId={classroomInvitations.decline.isPending ? classroomInvitations.decline.variables : undefined}
          declineError={classroomInvitations.decline.isError}
          onAccept={(membershipId) => classroomInvitations.accept.mutate(membershipId)}
          onDecline={(membershipId) => classroomInvitations.decline.mutate(membershipId)}
          onRetry={() => { void classroomInvitations.memberships.refetch(); }}
        />
        <EducationGuardianRequests links={guardians.guardianLinks.data ?? []} userId={user?.id ?? ''} isLoading={guardians.guardianLinks.isLoading} isError={guardians.guardianLinks.isError}
          confirmingId={guardians.confirm.isPending ? guardians.confirm.variables : undefined} confirmError={guardians.confirm.isError}
          decliningId={guardians.decline.isPending ? guardians.decline.variables : undefined} declineError={guardians.decline.isError}
          onConfirm={id => guardians.confirm.mutate(id)} onDecline={id => guardians.decline.mutate(id)} onRetry={() => { void guardians.guardianLinks.refetch(); }} />
        {user?.id ? <EducationAccountIdCard accountId={user.id} /> : null}
        </> : null}
        {!detailAssignmentId && tab !== 'links' && pendingInvitations > 0 ?
          <MemoMenuRow icon={UsersRound} title={copy.connectionsTitle}
            subtitle={copy.pendingConnections(pendingInvitations)}
            onPress={() => setTab('links')} /> : null}
        {!detailAssignmentId ? connected && tab === 'work' ? (
          <>
            <QueryNotice sources={[assignmentsQuery]} loading={copy.loading} error={copy.loadErrorBody} />
            {assignmentsQuery.data && <EducationAssignmentsList
              assignments={assignments}
              onOpen={openAssignment}
            />}
          </>
        ) : null : checkingSavedAttempt ? (
          <MemoStatus loading message={copy.loading} />
        ) : (!connected && !attemptQuery.data) || (!assignmentsQuery.isSuccess && !keepPlayer) ? (
          <QueryNotice requireFresh sources={[assignmentsQuery]} error={copy.loadErrorBody} />
        ) : !assignment ? (
          <MemoStatus message={copy.notFoundBody} />
        ) : attemptId && !attemptQuery.isSuccess && !keepPlayer ? (
          <QueryNotice requireFresh sources={[attemptQuery]} error={copy.attemptLoadError} />
        ) : attemptId && attemptQuery.data ? (
          <>
            <QueryNotice sources={[assignmentsQuery, attemptQuery]} />
            <EducationAssignmentPlayer key={attemptId} timed={assignment.timeLimitMinutes != null} attempt={attemptQuery.data} classroomAssignment={assignment.scope === 'classroom'} initialPracticeType={practiceType} onAttemptUpdated={updateAttempt} onSketchWorkChange={handleSketchWorkChange} />
          </>
        ) : (
          renderAssignmentStartCard({
            assignment,
            startLabel: startAttempt.isPending ? copy.starting : copy.start,
            statusLabel: copy[getEducationAssignmentStatus(assignment)],
            isOpen: getEducationAssignmentStatus(assignment) === 'open',
            isStarting: startAttempt.isPending,
            startError,
            onStart: () => { void handleStart(assignment); },
          })
        )}
        {!detailAssignmentId && connected && tab === 'classes' ? <View style={{ gap: appSpacing.comfortable }}>
        <QueryNotice sources={[classroomInvitations.memberships]} error={copy.classroomLearningLoadError} />
        {classroomInvitations.memberships.isSuccess && <EducationClassroomLearningList
          memberships={classroomInvitations.memberships.data}
          onRetry={() => { void classroomInvitations.memberships.refetch(); }}
        />}
        </View> : null}
      </MemoPage>
      <ConfirmModal visible={discardSketchVisible}
        title={isSketchProcessing ? copy.handwritingWaitTitle : copy.handwritingLeaveTitle}
        description={isSketchProcessing ? copy.handwritingWaitBody : copy.handwritingLeaveBody}
        confirmText={copy.handwritingLeaveConfirm} cancelText={copy.cancel} destructive isLoading={isSketchProcessing}
        onCancel={() => { pendingNavigationAction.current = null; setDiscardSketchVisible(false); }}
        onConfirm={() => {
          const action = pendingNavigationAction.current;
          pendingNavigationAction.current = null;
          setDiscardSketchVisible(false);
          if (!action || isSketchProcessing) return;
          allowSketchExitRef.current = true;
          navigation.dispatch(action);
        }} />
    </KeyboardAvoidingView>
  );

  function renderAssignmentStartCard({
    assignment: selectedAssignment,
    startLabel,
    statusLabel,
    isOpen,
    isStarting,
    startError: hasStartError,
    onStart,
  }: {
    assignment: MyEducationAssignment;
    startLabel: string;
    statusLabel: string;
    isOpen: boolean;
    isStarting: boolean;
    startError: boolean;
    onStart: () => void;
  }) {
    const locale = copy.locale;
    const dateOptions: Intl.DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };
    const formatDate = (date: string) => new Intl.DateTimeFormat(locale, dateOptions).format(new Date(date));
    const availability = getEducationAssignmentStatus(selectedAssignment);
    return (
      <>
        <MemoCourseSummary title={selectedAssignment.title} eyebrow={selectedAssignment.courseTitle ?? copy.title} />
        <View style={styles.detailCard}>
        <Text style={[styles.status, styles[availability]]}>{statusLabel}</Text>
        <Text style={styles.body}>{copy.opensAt}: {formatDate(selectedAssignment.opensAt)}</Text>
        <Text style={styles.body}>{copy.dueAt}: {formatDate(selectedAssignment.dueAt)}</Text>
        <Text style={styles.body}>
          {selectedAssignment.timeLimitMinutes == null ? copy.noTimeLimit : copy.timeLimit(selectedAssignment.timeLimitMinutes)}
        </Text>
        </View>
        {selectedAssignment.scope === 'classroom' && selectedAssignment.studentLeaderboardEnabled && !selectedAssignment.resultsPublishedAt ? (
          <View style={styles.preference}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>{copy.includeInClassLeaderboard}</Text>
              <Text style={styles.body}>{copy.classLeaderboardPrivacy}</Text>
            </View>
            <Switch
              accessibilityLabel={copy.includeInClassLeaderboard}
              value={selectedAssignment.includeInStudentLeaderboard}
              disabled={!connected || leaderboardPreference.isPending}
              onValueChange={(include) => leaderboardPreference.mutate({ id: selectedAssignment.id, include })}
            />
          </View>
        ) : null}
        {leaderboardPreference.isError ? <Text accessibilityRole="alert" style={styles.error}>{copy.loadErrorBody}</Text> : null}
        {selectedAssignment.scope === 'family' && isOpen ? <EducationFamilyStudyPreparation
          key={`${user?.id}:${selectedAssignment.id}`} assignmentId={selectedAssignment.id}
          disabled={isStarting || checkingSavedAttempt} /> : null}
        {isOpen ? (
          <AppButton fullWidth size="large" label={startLabel} disabled={!connected || isStarting} loading={isStarting} onPress={onStart} />
        ) : (
          <Text style={styles.body}>{copy.notOpen}</Text>
        )}
        {hasStartError ? <Text accessibilityRole="alert" style={styles.error}>{copy.startError}</Text> : null}
      </>
    );
  }
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { backgroundColor: theme.canvas, flex: 1 },
  detailCard: { backgroundColor: theme.paper, borderColor: theme.line, borderRadius: appRadii.hero, borderWidth: 1, gap: appSpacing.comfortable, padding: appSpacing.lg },
  preference: { alignItems: 'center', borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1, flexDirection: 'row', gap: appSpacing.compact, justifyContent: 'space-between', padding: appSpacing.md },
  preferenceCopy: { flex: 1, gap: appSpacing.microPlus },
  preferenceTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  status: { alignSelf: 'flex-start', borderRadius: appRadii.pill, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, overflow: 'hidden', paddingHorizontal: appSpacing.smPlus, paddingVertical: appSpacing.xs },
  upcoming: { backgroundColor: theme.skyTint, color: theme.link },
  open: { backgroundColor: theme.mintTint, color: theme.successText },
  pastDue: { backgroundColor: theme.peachTint, color: theme.berryDeep },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
  error: { color: theme.berryDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  disabledAction: { opacity: 0.55 },
}));
