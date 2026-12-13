import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { MemoButton } from '@/components/ui/MemoPage';
import { useEducationCopy } from '@/features/education/i18n';
import type { EducationClassroomMembership } from '@/features/education/types/educationRelationship.types';
import { getPendingEducationInvitations } from '../utils/classroomInvitations';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import Ionicons from '@/core/icons/ionicons';

type EducationClassroomInvitationsProps = Readonly<{
  memberships: readonly EducationClassroomMembership[];
  isLoading: boolean;
  isError: boolean;
  acceptingId?: string;
  acceptError: boolean;
  decliningId?: string;
  declineError: boolean;
  onAccept: (membershipId: string) => void;
  onDecline: (membershipId: string) => void;
  onRetry: () => void;
}>;

export function EducationClassroomInvitations({
  memberships,
  isLoading,
  isError,
  acceptingId,
  acceptError,
  decliningId,
  declineError,
  onAccept,
  onDecline,
  onRetry,
}: EducationClassroomInvitationsProps) {
  const copy = useEducationCopy();
  const { styles, theme } = useStyles();
  const pendingInvitations = getPendingEducationInvitations(memberships);

  if (!isLoading && !isError && pendingInvitations.length === 0) return null;

  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.heading}>{copy.classroomInvitations}</Text>
    {isLoading ? <View style={styles.state}><ActivityIndicator color={theme.violetDeep} /><Text style={styles.body}>{copy.loading}</Text></View> : null}
    {isError ? <View style={styles.notice}>
      <Text accessibilityRole="alert" style={styles.body}>{copy.classroomInvitationsError}</Text>
      <MemoButton label={copy.retry} onPress={onRetry} />
    </View> : null}
    {pendingInvitations.map((invitation) => {
      const isAccepting = acceptingId === invitation.id;
      const isDeclining = decliningId === invitation.id;
      const isProcessing = Boolean(acceptingId || decliningId);
      const expiry = new Intl.DateTimeFormat(copy.locale, { dateStyle: 'medium' }).format(new Date(invitation.expiresAt));
      return <View key={invitation.id} style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.icon}><Ionicons name="mail-open-outline" size={appIconSizes.hero} color={theme.violetDeep} /></View>
          <Text style={styles.className}>{invitation.classroomName ?? copy.classroomNameUnavailable}</Text>
        </View>
        <Text style={styles.body}>{copy.classroomInviteRole(invitation.role)}</Text>
        <Text style={styles.body}>{copy.classroomInviteExpires(expiry)}</Text>
        <View style={styles.actions}>
          <MemoButton label={isAccepting ? copy.acceptingClassroomInvitation : copy.acceptClassroomInvitation} disabled={isProcessing} onPress={() => onAccept(invitation.id)} />
          <MemoButton secondary label={isDeclining ? copy.decliningClassroomInvitation : copy.declineClassroomInvitation} disabled={isProcessing} onPress={() => Alert.alert(copy.declineClassroomTitle, copy.declineClassroomBody, [
            { text: copy.cancel, style: 'cancel' },
            { text: copy.declineClassroomInvitation, style: 'destructive', onPress: () => onDecline(invitation.id) },
          ])} />
        </View>
      </View>;
    })}
    {acceptError ? <Text accessibilityRole="alert" style={styles.error}>{copy.acceptClassroomInvitationError}</Text> : null}
    {declineError ? <Text accessibilityRole="alert" style={styles.error}>{copy.declineClassroomInvitationError}</Text> : null}
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  section: { gap: appSpacing.smPlus },
  heading: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.cardTitle.fontSize },
  card: { backgroundColor: theme.paper, borderColor: theme.violetLine, borderRadius: appRadii.hero, borderWidth: 1, gap: appSpacing.md, padding: appSpacing.lgPlus },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md },
  icon: { padding: appSpacing.md, backgroundColor: theme.violetTint, borderRadius: appRadii.card },
  className: { flex: 1, color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize, lineHeight: appTextStyles.screenTitle.lineHeight },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  state: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.smPlus, minHeight: 45 },
  notice: { backgroundColor: theme.peachTint, borderColor: theme.peachLine, borderRadius: appRadii.control, borderWidth: 1, gap: appSpacing.smTight, padding: appSpacing.md },
  actions: { gap: appSpacing.sm },
  error: { color: theme.berryDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
}));
