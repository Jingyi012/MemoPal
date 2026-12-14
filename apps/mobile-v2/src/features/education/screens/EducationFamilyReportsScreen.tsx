import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { Momo } from '@/components/ui/Momo';
import LoadingView from '@/components/LoadingView';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { isAxiosError } from 'axios';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { BarChart3, LockKeyhole } from '@/core/icons/lucide';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EducationGuardianRequests } from '../components/EducationGuardianRequests';
import { MemoFamilyChildRow, MemoFamilyProgressLayout } from '../components/MemoFamilyProgressLayout';
import { useEducationGuardianRequests } from '../hooks/useEducationClassroomInvitations';
import { useEducationFamilyChildren, useEducationFamilyReport } from '../hooks/useEducationFamilyReports';
import { useEducationCopy } from '../i18n';

export default function EducationFamilyReportsScreen({ view = 'profiles' }: { view?: 'profiles' | 'dashboard' | 'child' } = {}) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  return view === 'profiles' ? <FamilyProfiles key={user.id} userId={user.id} /> : <FamilyProgress key={user.id} dashboard={view === 'dashboard'} />;
}

function FamilyProfiles({ userId }: { userId: string }) {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const copy = useEducationCopy();
  const connected = useOnline();
  const children = useEducationFamilyChildren();
  const { create, decline, guardianLinks } = useEducationGuardianRequests();
  const [adding, setAdding] = useState(false);
  const [studentId, setStudentId] = useState('');
  const zh = copy.locale.startsWith('zh');
  const targetId = studentId.trim();
  const guardianUnavailable = guardianLinks.isError || guardianLinks.isPaused;
  const pending = (guardianLinks.data ?? []).filter(link => link.guardianUserId === userId && link.status === 'pending');
  const requestError = isAxiosError(create.error) && create.error.response?.status === 409 ? copy.familyRequestExists : copy.familySendError;

  return <MemoPage eyebrow={copy.familyProfilesEyebrow} title={copy.familyProfilesTitle}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}>
    {!connected ? <MemoStatus message={zh ? '联网后可查看家庭档案和邀请。' : 'Connect to view family profiles and invitations.'} /> :
      <QueryNotice sources={[children, guardianLinks]} loading={copy.familyReportLoading} error={copy.familyLoadError} />}
    {connected && !adding && children.isFetchedAfterMount && !children.isError && children.data?.length ? <MemoMenuRow icon={BarChart3} title={copy.familyParentDashboard}
      subtitle={copy.familyReportsDescription} tone={theme.sunTint} onPress={() => router.push('/education/parent-dashboard')} /> : null}
    {!connected || children.isError || !children.isFetchedAfterMount ? null : children.data?.length ? children.data.map(child => <MemoFamilyChildRow key={child.studentUserId} child={child}
        onPress={() => router.push({ pathname: '/education/family-reports/[studentId]', params: { studentId: child.studentUserId } })} />)
      : adding || pending.length ? null : <View style={styles.guide}>
        <View style={styles.intro}>
          <View style={styles.flex}>
            <Text style={styles.heading}>{zh ? '一起看学习进度' : 'Follow their progress'}</Text>
            <Text style={styles.body}>{zh ? '查看孩子的作业、完成情况和已发布成绩。' : 'See assignments, completion and published results.'}</Text>
          </View>
          <Momo size={76} />
        </View>
        {(zh ? ['请孩子分享 MemoPal 账号 ID', '发送关联申请，等待孩子确认', '管理员核验后即可查看报告'] :
          ['Ask the learner for their MemoPal ID', 'Send a request for the learner to confirm', 'View reports after admin verification']).map((label, index) =>
          <View key={label} style={styles.intro}><View style={styles.number}><Text style={styles.label}>{index + 1}</Text></View>
            <Text style={[styles.body, styles.flex]}>{label}</Text></View>)}
      </View>}
    {adding ? <View style={styles.form}>
      <Text style={styles.heading}>{copy.familyAddChild}</Text>
      <Text style={styles.label}>{copy.familyLearnerId}</Text>
      <AppTextInput accessibilityLabel={copy.familyLearnerId} autoCapitalize="none" autoCorrect={false} maxLength={128}
        value={studentId} onChangeText={setStudentId} editable={!create.isPending} style={styles.input} />
      <Text style={styles.body}>{copy.familyLinkInstructions}</Text>
      {create.isError ? <MemoStatus message={requestError} /> : null}
      <MemoButton label={create.isPending ? copy.familySendingRequest : copy.familySendRequest} disabled={!connected || !targetId || targetId === userId || create.isPending}
        onPress={() => create.mutate(targetId, { onSuccess: () => { setStudentId(''); setAdding(false); } })} />
      <MemoButton label={copy.cancel} secondary disabled={create.isPending} onPress={() => { create.reset(); setAdding(false); }} />
    </View> : <>
      <MemoButton disabled={!connected} label={copy.familyAddChild} onPress={() => { create.reset(); setAdding(true); }} />
      {create.isSuccess ? <MemoStatus message={copy.familyRequestSent} /> : null}
    </>}
    {connected && !guardianUnavailable && guardianLinks.isFetchedAfterMount && <EducationGuardianRequests links={guardianLinks.isFetchedAfterMount && !guardianUnavailable ? pending : []} userId={userId}
      isLoading={!guardianLinks.isFetchedAfterMount && !guardianUnavailable} isError={guardianUnavailable}
      confirmingId={undefined} confirmError={false} onConfirm={() => undefined} decliningId={decline.isPending ? decline.variables : undefined}
      declineError={decline.isError} onDecline={id => decline.mutate(id)} onRetry={() => void guardianLinks.refetch()} />}
    {adding || children.data?.length ? <View style={styles.privacy}><LockKeyhole size={appIconSizes.xlarge} color={theme.violetDeep} />
      <Text style={[styles.body, styles.flex]}>{copy.familyProfilesPrivacy}</Text></View> : null}
  </MemoPage>;
}

function FamilyProgress({ dashboard }: { dashboard: boolean }) {
  const { styles } = useStyles();
  const router = useRouter();
  const copy = useEducationCopy();
  const { studentId } = useLocalSearchParams<{ studentId?: string }>();
  const connected = useOnline();
  const children = useEducationFamilyChildren();
  const [selectedId, setSelectedId] = useState(studentId);
  const child = connected && children.isFetchedAfterMount && !children.isError
    ? dashboard ? children.data?.find(item => item.studentUserId === selectedId) ?? children.data?.[0]
      : children.data?.find(item => item.studentUserId === studentId)
    : undefined;

  const report = useEducationFamilyReport(child?.studentUserId);
  const currentReport = report.isFetchedAfterMount && !report.isPaused && report.isSuccess && report.data.studentUserId === child?.studentUserId
    ? report.data : undefined;
  const title = dashboard ? copy.familyParentDashboard : currentReport ? copy.familyChildProgress(currentReport.studentName) : copy.familyReportTitle;
  return <MemoPage eyebrow={dashboard ? copy.familyOverviewEyebrow : copy.familyChildEyebrow} title={title}
    onBack={() => router.canGoBack() ? router.back() : router.replace('/education/family-reports')}>
    {!connected ? <MemoStatus message={copy.locale.startsWith('zh') ? '联网后可查看家庭报告。' : 'Connect to view family reports.'} />
      : children.isError || children.isPaused ? <QueryNotice sources={[children]} error={copy.familyLoadError} />
      : !children.isFetchedAfterMount ? <MemoStatus loading message={copy.familyReportLoading} />
      : !child ? <MemoStatus message={dashboard ? copy.familyNoChildren : copy.familyReportUnavailable} />
      : <>
        {dashboard && (children.data?.length ?? 0) > 1 ? <View style={styles.switcher}>
          {children.data?.map(item => <MemoFamilyChildRow key={item.studentUserId} child={item} compact
            selected={item.studentUserId === child.studentUserId} onPress={() => setSelectedId(item.studentUserId)} />)}
        </View> : null}
        {report.isError || report.isPaused ? <MemoStatus message={copy.familyReportUnavailable} retry={() => void report.refetch()} />
          : !currentReport ? <MemoStatus loading message={copy.familyReportLoading} />
          : <MemoFamilyProgressLayout key={currentReport.studentUserId} dashboard={dashboard} report={currentReport}
            onOpen={() => router.push({ pathname: '/education/family-reports/[studentId]', params: { studentId: child.studentUserId } })} />}
      </>}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  flex: { flex: 1 },
  guide: { backgroundColor: theme.paper, padding: appSpacing.lg, gap: appSpacing.md, borderRadius: appRadii.hero },
  intro: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md },
  heading: { ...appTextStyles.sectionTitle, color: theme.ink, marginBottom: appSpacing.sm },
  number: { width: 34, height: 34, borderRadius: appRadii.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.mintTint },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdTight, borderRadius: appRadii.button, backgroundColor: theme.skyTint, padding: appSpacing.comfortable },
  form: { gap: appSpacing.smPlus, padding: appSpacing.comfortable, backgroundColor: theme.paper, borderRadius: appRadii.button },
  input: { minHeight: 46, borderRadius: appRadii.r13, borderWidth: 1, borderColor: theme.line, paddingHorizontal: appSpacing.compact, color: theme.ink },
  switcher: { flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
}));
