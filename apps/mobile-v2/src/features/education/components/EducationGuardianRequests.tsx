import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createLearningStyles as createThemedStyles, learningTypography as typography } from '@/features/education/theme/learningTheme';
import { MemoButton } from '@/components/ui/MemoPage';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useEducationCopy } from '@/features/education/i18n';
import type { EducationGuardianLink } from '@/features/education/types/educationRelationship.types';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

type EducationGuardianRequestsProps = Readonly<{
  links: readonly EducationGuardianLink[];
  userId: string;
  isLoading: boolean;
  isError: boolean;
  confirmingId?: string;
  confirmError: boolean;
  decliningId?: string;
  declineError: boolean;
  onConfirm: (linkId: string) => void;
  onDecline: (linkId: string) => void;
  onRetry: () => void;
}>;

export function EducationGuardianRequests({
  links,
  userId,
  isLoading,
  isError,
  confirmingId,
  confirmError,
  decliningId,
  declineError,
  onConfirm,
  onDecline,
  onRetry,
}: EducationGuardianRequestsProps) {
  const copy = useEducationCopy();
  const { styles, theme } = useStyles();
  const [removal, setRemoval] = useState<{ id: string; title: string; body: string; action: string }>();
  const pending = links.filter((link) => link.status !== 'revoked' && (!link.studentConfirmed || !link.adminVerified));
  const active = links.filter((link) => link.status === 'active');

  if (!isLoading && !isError && pending.length === 0 && active.length === 0) return null;

  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.heading}>{copy.guardianRequests}</Text>
    {isLoading ? <View style={styles.loading}><ActivityIndicator color={theme.violetDeep} /><Text style={styles.body}>{copy.loading}</Text></View> : null}
    {isError ? <View style={styles.notice}>
      <Text accessibilityRole="alert" style={styles.body}>{copy.guardianRequestsError}</Text>
      <MemoButton label={copy.retry} onPress={onRetry} />
    </View> : null}
    {pending.map((link) => {
      const isStudent = link.studentUserId === userId;
      const needsStudentConsent = !link.studentConfirmed;
      const isConfirming = confirmingId === link.id;
      const isDeclining = decliningId === link.id;
      const requestDate = new Intl.DateTimeFormat(copy.locale, { dateStyle: 'medium' }).format(new Date(link.createdAt));
      return <View key={link.id} style={styles.card}>
        <Text style={styles.name}>{isStudent ? copy.guardianRequestFrom(link.guardianDisplayName ?? copy.unknownGuardian)
          : copy.guardianRequestFor(link.studentDisplayName ?? copy.unknownStudent)}</Text>
        <Text style={styles.body}>{copy.guardianRequestCreated(requestDate)}</Text>
        <Text style={styles.status}>
          {needsStudentConsent
            ? isStudent ? copy.guardianConsentNeeded : copy.guardianAwaitingStudent
            : copy.guardianAwaitingAdmin}
        </Text>
        <View style={styles.actions}>
          {isStudent && needsStudentConsent ? <MemoButton label={isConfirming ? copy.confirmingGuardian : copy.confirmGuardian} disabled={Boolean(confirmingId || decliningId)}
            onPress={() => onConfirm(link.id)} /> : null}
          <MemoButton secondary label={isDeclining ? copy.decliningGuardian : isStudent ? copy.declineGuardianRequest : copy.cancelGuardianRequest} disabled={Boolean(confirmingId || decliningId)}
            onPress={() => setRemoval({ id: link.id, title: isStudent ? copy.declineGuardianTitle : copy.cancelGuardianTitle,
              body: isStudent ? copy.declineGuardianBody : copy.cancelGuardianBody,
              action: isStudent ? copy.declineGuardianRequest : copy.cancelGuardianRequest })} />
        </View>
      </View>;
    })}
    {active.length ? <>
      <Text accessibilityRole="header" style={styles.subheading}>{copy.activeGuardianLinks}</Text>
      {active.map((link) => {
        const isStudent = link.studentUserId === userId;
        const name = isStudent
          ? link.guardianDisplayName ?? copy.unknownGuardian
          : link.studentDisplayName ?? copy.unknownStudent;
        const isRevoking = decliningId === link.id;
        const isProcessing = Boolean(confirmingId || decliningId);
        return <View key={link.id} style={styles.card}>
          <Text style={styles.body}>{copy.guardianLinkWith(name)}</Text>
          <MemoButton secondary label={isRevoking ? copy.revokingGuardian : copy.revokeActiveGuardian} disabled={isProcessing}
            onPress={() => setRemoval({ id: link.id, title: copy.revokeActiveGuardianTitle,
              body: copy.revokeActiveGuardianBody, action: copy.revokeActiveGuardian })} />
        </View>;
      })}
    </> : null}
    {confirmError ? <Text accessibilityRole="alert" style={styles.error}>{copy.confirmGuardianError}</Text> : null}
    {declineError ? <Text accessibilityRole="alert" style={styles.error}>
      {links.some((link) => link.id === decliningId && link.status === 'active') ? copy.revokeGuardianError : copy.declineGuardianError}
    </Text> : null}
    <ConfirmModal visible={!!removal} title={removal?.title} description={removal?.body} confirmText={removal?.action}
      cancelText={copy.cancel} destructive onCancel={() => setRemoval(undefined)} onConfirm={() => {
        if (removal) onDecline(removal.id);
        setRemoval(undefined);
      }} />
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  section: { gap: appSpacing.smPlus },
  heading: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.cardTitle.fontSize },
  subheading: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize, marginTop: appSpacing.fine },
  card: { backgroundColor: theme.paper, borderColor: theme.skyLine, borderRadius: appRadii.control, borderWidth: 1.5, gap: appSpacing.fine, padding: appSpacing.comfortable },
  body: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  name: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  loading: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.smPlus, minHeight: 42 },
  status: { color: theme.ink, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
  notice: { backgroundColor: theme.peachTint, borderColor: theme.peachLine, borderRadius: appRadii.control, borderWidth: 1, gap: appSpacing.smTight, padding: appSpacing.md },
  actions: { gap: appSpacing.sm },
  error: { color: theme.berryDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight },
}));
