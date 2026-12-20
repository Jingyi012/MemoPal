import { QueryNotice } from '@/components/ui/QueryNotice';
import { XpProgressCard } from '@/features/gamification/shared/components/XpProgressCard';
import { useGamificationRules } from '@/features/gamification/shared/hooks/useGamificationRules';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { ProfileHeading } from '../components/ProfilePanels';
import { useState } from 'react';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoShortcutGroup, MemoShortcut } from '@/components/ui/MemoShortcut';
import { MemoPage } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useMilestones } from '@/features/gamification/shared/hooks/useMilestones';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { MemoHero } from '@/components/ui/MemoHero';
import { useRouter } from 'expo-router';
import { Sparkles, Bell, Gift, ClipboardList, Settings, SlidersHorizontal, UsersRound, UserRound } from '@/core/icons/lucide';
import { StyleSheet, View } from 'react-native';
import { MemoProfileAvatar, profilePhoto } from '../components/MemoProfileAvatar';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useTranslation } from '@/core/i18n/useTranslation';

export default function MemoProfileScreen() {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('profile');
  const { t: wallet } = useTranslation('numberPeg');
  const { t: home } = useTranslation('home');
  const [showGroup, setShowGroup] = useState(false);
  const router = useRouter();
  const { user: sessionUser } = useAuth();
  const account = useCurrentUser();
  const user = account.user?.id === sessionUser?.id ? account.user ?? sessionUser : sessionUser;
  const level = useGamificationRules(user?.totalXp ?? 0);
  const { milestones, query: badges } = useMilestones();
  const badgeCount = milestones.filter((milestone) => Boolean(milestone.achievedAt)).length;

  return <MemoPage title={t('overviewTitle')} eyebrow={t('overviewEyebrow')}
    actions={<View style={{ flexDirection: 'row', gap: appSpacing.xs }}>
      <HeaderIconButton icon={Bell} accessibilityLabel={t('remindersInbox')} onPress={() => router.push('/notifications')} />
      <HeaderIconButton icon={Settings} accessibilityLabel={t('overviewSettings')} onPress={() => router.push('/profile-settings')} /></View>}>
    <QueryNotice sources={[account.query, level.query, badges]} loading={t('overviewLoading')} />
    {user ? <>
      <MemoHero colors={[theme.heroHalo, theme.sunTint]} style={styles.card}>
        <MemoProfileAvatar name={user.displayName} photo={profilePhoto(user)} />
        <View style={styles.copy}>
          <Text style={styles.name}>{user.displayName}</Text>
          <Text style={styles.level}>{t('overviewLevel', { level: level.progress?.currentLevel ?? user.level })}</Text>
          {badges.data && <Text style={styles.progress}>{t(badgeCount === 1 ? 'badgeOne' : 'badgeMany', { count: badgeCount })}</Text>}
        </View>
      </MemoHero>
      <XpProgressCard xp={user.totalXp} model={level} />
      <ProfileHeading en="My learning" zh="我的学习" />
      <MemoShortcutGroup>
        {user.accountMode !== 'RestrictedLearner' ? <MemoShortcut icon={UserRound} tone={theme.mintTint} title={t('overviewEditProfile')}
          subtitle={t('overviewEditProfileBody')} onPress={() => router.push('/edit-profile')} /> : null}
        <MemoShortcut icon={SlidersHorizontal} title={t('overviewLearningPreferences')} subtitle={t('overviewLearningPreferencesBody')} tone={theme.sunTint} onPress={() => router.push('/learning-preferences')} />
        <MemoShortcut icon={Bell} title={t('overviewNotifications')} subtitle={t('overviewNotificationsBody')} tone={theme.skyTint} onPress={() => router.push('/reminder-settings')} />
      </MemoShortcutGroup>
      {user.accountMode !== 'RestrictedLearner' && <MemoShortcutGroup>
        <MemoShortcut icon={Sparkles} title={wallet('aiCreditsTitle')} subtitle={wallet('walletEarn')}
          tone={theme.violetTint} onPress={() => router.push('/ai-credits')} />
      </MemoShortcutGroup>}
      <ProfileHeading en="Learn together" zh="一起学习" />
      <MemoShortcutGroup>
        {user.accountMode !== 'RestrictedLearner' && <MemoShortcut icon={Gift} title={t('settingsInvite')}
          tone={theme.berryTint} onPress={() => router.push('/referral')} />}
        {user.accountMode !== 'RestrictedLearner' ? <MemoShortcut icon={UsersRound} title={t('overviewGroup')}
          expanded={showGroup} tone={theme.peachTint} onPress={() => setShowGroup(open => !open)} /> : null}
        {user.accountMode === 'RestrictedLearner' || showGroup ? <MemoShortcut icon={ClipboardList} tone={theme.skyTint} title={home('dashboardAssignments')} subtitle={home('dashboardAssignmentDescription')} onPress={() => router.push('/education/assignments')} /> : null}
        {showGroup && user.accountMode !== 'RestrictedLearner' ? <MemoShortcut icon={UsersRound} title={t('overviewFamilyProfiles')} subtitle={t('overviewFamilyProfilesBody')} tone={theme.peachTint} onPress={() => router.push('/education/family-reports')} /> : null}
      </MemoShortcutGroup>
    </> : null}
  </MemoPage>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  card: { minHeight: 116, padding: appSpacing.lgTight, flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdPlus },
  name: { ...appTextStyles.sectionTitle, color: theme.ink },
  level: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  progress: { ...appTextStyles.captionStrong, color: theme.inkSoft, alignSelf: 'flex-start', backgroundColor: theme.paper, borderRadius: appRadii.small, paddingHorizontal: appSpacing.smTight, paddingVertical: appSpacing.xs },
  copy: { flex: 1, gap: appSpacing.xs },
}));
