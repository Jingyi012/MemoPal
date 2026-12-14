import { QueryNotice } from '@/components/ui/QueryNotice';
import { ConfirmModal } from '@/components/ConfirmModal';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoMenuRow, MemoPage } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useRouter } from 'expo-router';
import { LogOut, UserRound } from '@/core/icons/lucide';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MemoProfileAvatar, profilePhoto } from '../components/MemoProfileAvatar';
import { useCurrentUser } from '../hooks/useCurrentUser';

export default function MemoAccountScreen() {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const { user: sessionUser, isLoading: authLoading, logout } = useAuth();
  const account = useCurrentUser();
  const { t } = useTranslation('profile');
  const [confirmSignOut, setConfirmSignOut] = useState(false);

  if (authLoading) return null;
  if (!sessionUser) return <Redirect href="/login" />;

  const user = account.user?.id === sessionUser.id ? account.user : sessionUser;
  const back = () => router.canGoBack() ? router.back() : router.replace('/profile-settings');

  return <MemoPage title={t('accountTitle')} eyebrow={t('accountEyebrow')} onBack={back}>
    <QueryNotice sources={[account.query]} loading={t('accountLoading')} />
    <>
      <View style={styles.identity}>
        <MemoProfileAvatar name={user.displayName} photo={profilePhoto(user)} />
        <View style={styles.copy}>
          <Text style={styles.name}>{user.displayName}</Text>
          <Text style={styles.email}>{user.email}</Text>
          <Text style={styles.mode}>{t(user.accountMode === 'RestrictedLearner' ? 'accountManagedLearner' : 'accountStandard')}</Text>
        </View>
      </View>
      {user.accountMode !== 'RestrictedLearner' ? <MemoMenuRow
        title={t('accountEditProfile')}
        subtitle={t('accountEditProfileBody')}
        icon={UserRound}
        onPress={() => router.push('/edit-profile')}
      /> : null}
      <MemoMenuRow
        title={t('signOut')}
        subtitle={t('accountSignOutBody')}
        icon={LogOut}
        tone={theme.berryTint}
        onPress={() => setConfirmSignOut(true)}
      />
    </>
    <ConfirmModal
      visible={confirmSignOut}
      destructive
      title={t('signOutTitle')}
      description={t('signOutDescription')}
      confirmText={t('signOutTitle')}
      cancelText={t('cancel')}
      onCancel={() => setConfirmSignOut(false)}
      onConfirm={() => { setConfirmSignOut(false); void logout(); }}
    />
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  identity: { borderColor: theme.line, borderWidth: 1, minHeight: 110, flexDirection: 'row', alignItems: 'center', gap: appSpacing.comfortable, backgroundColor: theme.mintTint, borderRadius: appRadii.r21, padding: appSpacing.lg },
  copy: { flex: 1, gap: appSpacing.xs },
  name: { ...appTextStyles.sectionTitle, color: theme.ink },
  email: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  mode: { ...appTextStyles.figmaCaption, color: theme.inkMuted },
}));
