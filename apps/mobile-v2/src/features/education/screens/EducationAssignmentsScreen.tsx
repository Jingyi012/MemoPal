import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { MemoTabs } from '@/components/ui/MemoTabs';
import { MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { UsersRound } from '@/core/icons/lucide';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { EducationGuardianRequests } from '../components/EducationGuardianRequests';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import AnimatedPressable from '@/components/AnimatedPressable';
import { LinearGradient } from 'expo-linear-gradient';
import { LearningButton } from '../components/LearningUi';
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
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Switch, View } from 'react-native';

export default function EducationAssignmentsScreen() {
  const { assignmentId, attemptId, practiceType, connections } = useLocalSearchParams<{ assignmentId?: string; attemptId?: string; practiceType?: string; connections?: string }>();
  const router = useRouter();
  const navigation = useNavigation();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const copy = useEducationCopy();
  const { styles, theme } = useStyles();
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
    if (!user?.id || getEducationAssignmentStatus(selectedAssignment) !== 'open') return;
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

  const retryRestore = () => {
    if (attemptId) void attemptQuery.refetch();
    else void assignmentsQuery.refetch();
  };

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
          <View style={styles.state}>
            <ActivityIndicator color={theme.violetDeep} />
            <Text style={styles.body}>{copy.loading}</Text>
          </View>
        ) : assignmentsQuery.isLoading ? (
          <View style={styles.state}>
            <ActivityIndicator color={theme.violetDeep} />
            <Text style={styles.body}>{copy.loading}</Text>
          </View>
        ) : assignmentsQuery.isError ? (
          renderNotice({ title: copy.loadErrorTitle, body: copy.loadErrorBody, action: copy.retry, onAction: retryRestore })
        ) : !assignment ? (
          renderNotice({ title: copy.notFoundTitle, body: copy.notFoundBody })
        ) : attemptId && attemptQuery.isLoading ? (
          <View style={styles.state}>
            <ActivityIndicator color={theme.violetDeep} />
            <Text style={styles.body}>{copy.loading}</Text>
          </View>
        ) : attemptId && attemptQuery.isError ? (
          renderNotice({ title: copy.attemptLoadError, body: copy.loadErrorBody, action: copy.attemptLoadRetry, onAction: retryRestore })
        ) : attemptId && attemptQuery.data ? (
          <EducationAssignmentPlayer attempt={attemptQuery.data} classroomAssignment={assignment.scope === 'classroom'} initialPracticeType={practiceType} onAttemptUpdated={updateAttempt} onSketchWorkChange={handleSketchWorkChange} />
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
        <EducationClassroomLearningList
          memberships={classroomInvitations.memberships.data ?? []}
          isLoading={classroomInvitations.memberships.isLoading}
          isError={classroomInvitations.memberships.isError}
          onRetry={() => { void classroomInvitations.memberships.refetch(); }}
        />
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

  function renderNotice({ title, body, action, onAction }: { title: string; body: string; action?: string; onAction?: () => void }) {
    return (
      <View style={styles.notice}>
        <Text accessibilityRole="header" style={styles.noticeTitle}>{title}</Text>
        <Text style={styles.body}>{body}</Text>
        {action && onAction ? (
          <AnimatedPressable accessibilityRole="button" onPress={onAction} style={styles.action}>
            <Text style={styles.actionText}>{action}</Text>
          </AnimatedPressable>
        ) : null}
      </View>
    );
  }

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
      <View style={styles.detailCard}>
        <LinearGradient colors={theme.hero as [string, string]} start={[0, 0]} end={[1, 1]} style={{ padding: appSpacing.xl, borderRadius: appRadii.card, gap: appSpacing.md, marginBottom: appSpacing.sm }}>
          <Text style={[styles.body, { color: theme.heroInk }]}>{selectedAssignment.courseTitle ?? copy.title}</Text>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.heroInk }]}>{selectedAssignment.title}</Text>
          <Text style={[styles.status, styles[availability]]}>{statusLabel}</Text>
        </LinearGradient>
        <Text style={styles.body}>{copy.opensAt}: {formatDate(selectedAssignment.opensAt)}</Text>
        <Text style={styles.body}>{copy.dueAt}: {formatDate(selectedAssignment.dueAt)}</Text>
        <Text style={styles.body}>
          {selectedAssignment.timeLimitMinutes == null ? copy.noTimeLimit : copy.timeLimit(selectedAssignment.timeLimitMinutes)}
        </Text>
        {selectedAssignment.scope === 'classroom' && selectedAssignment.studentLeaderboardEnabled && !selectedAssignment.resultsPublishedAt ? (
          <View style={styles.preference}>
            <View style={styles.preferenceCopy}>
              <Text style={styles.preferenceTitle}>{copy.includeInClassLeaderboard}</Text>
              <Text style={styles.body}>{copy.classLeaderboardPrivacy}</Text>
            </View>
            <Switch
              accessibilityLabel={copy.includeInClassLeaderboard}
              value={selectedAssignment.includeInStudentLeaderboard}
              disabled={leaderboardPreference.isPending}
              onValueChange={(include) => leaderboardPreference.mutate({ id: selectedAssignment.id, include })}
            />
          </View>
        ) : null}
        {leaderboardPreference.isError ? <Text accessibilityRole="alert" style={styles.error}>{copy.loadErrorBody}</Text> : null}
        {selectedAssignment.scope === 'family' && isOpen ? <EducationFamilyStudyPreparation
          key={`${user?.id}:${selectedAssignment.id}`} assignmentId={selectedAssignment.id}
          disabled={isStarting || checkingSavedAttempt} /> : null}
        {isOpen ? (
          <LearningButton label={startLabel} disabled={isStarting} loading={isStarting} onPress={onStart} />
        ) : (
          <Text style={styles.body}>{copy.notOpen}</Text>
        )}
        {hasStartError ? <Text accessibilityRole="alert" style={styles.error}>{copy.startError}</Text> : null}
      </View>
    );
  }
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { backgroundColor: theme.canvas, flex: 1 },
  detailCard: { backgroundColor: theme.paper, borderColor: theme.line, borderRadius: appRadii.hero, borderWidth: 2, borderBottomWidth: 6, gap: appSpacing.comfortable, padding: appSpacing.lg },
  preference: { alignItems: 'center', borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1, flexDirection: 'row', gap: appSpacing.compact, justifyContent: 'space-between', padding: appSpacing.md },
  preferenceCopy: { flex: 1, gap: appSpacing.microPlus },
  preferenceTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  title: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize, lineHeight: appTextStyles.screenTitle.lineHeight },
  status: { alignSelf: 'flex-start', borderRadius: appRadii.pill, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, overflow: 'hidden', paddingHorizontal: appSpacing.smPlus, paddingVertical: appSpacing.xs },
  upcoming: { backgroundColor: theme.skyTint, color: theme.link },
  open: { backgroundColor: theme.mintTint, color: theme.successText },
  pastDue: { backgroundColor: theme.peachTint, color: theme.berryDeep },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaLabel.fontSize, lineHeight: appTextStyles.figmaLabel.lineHeight },
  state: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.compact, minHeight: 60 },
  notice: { backgroundColor: theme.peachTint, borderColor: theme.peachLine, borderRadius: appRadii.control, borderWidth: 1.5, gap: appSpacing.fine, padding: appSpacing.lgTight },
  noticeTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaBody.fontSize },
  action: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: theme.violetDeep, borderRadius: appRadii.control, justifyContent: 'center', marginTop: appSpacing.sm, minHeight: 48, paddingHorizontal: appSpacing.lg },
  actionText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  error: { color: theme.berryDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  disabledAction: { opacity: 0.55 },
}));
