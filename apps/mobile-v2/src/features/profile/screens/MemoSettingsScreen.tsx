import { ConfirmModal } from '@/components/ConfirmModal';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useUserState } from '@/contexts/UserStateContext';
import { useSpotlightTour } from '@/features/onboarding/components/SpotlightTourProvider';
import { GUEST_LESSON_SAVE_KEY } from '@/features/onboarding/utils/guestStarterSave';
import type { AppLanguage, AppTheme } from '@/features/onboarding/types/userState';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useQueryClient } from '@tanstack/react-query';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import Constants from 'expo-constants';
import { Redirect, useRouter } from 'expo-router';
import { BookOpen, Compass, Gift, Headphones, LockKeyhole, Moon, RotateCcw, UserRound, Languages } from '@/core/icons/lucide';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { usePrivacyPolicyConfig } from '../hooks/usePrivacyPolicyConfig';
import { LanguageSheet } from '../components/LanguageSheet';
import ThemeSheet from '../components/ThemeSheet';

export default function MemoSettingsScreen() {
  const { theme, styles } = useStyles();
  const router = useRouter();
  const client = useQueryClient();
  const { user, isLoading } = useAuth();
  const { start: startTour } = useSpotlightTour();
  const { t } = useTranslation('profile');
  const { t: languageT } = useTranslation('language');
  const { userState, updatePreferences } = useUserState();
  const [view, setView] = useState<'privacy' | 'about'>();
  const [confirm, setConfirm] = useState(false);
  const [cleared, setCleared] = useState(false);
  const languageRef = useRef<BottomSheetModal>(null);
  const themeRef = useRef<BottomSheetModal>(null);
  const selectedLanguage = (userState.preferences.language as AppLanguage) ?? 'system';
  const selectedTheme = (userState.preferences.theme as AppTheme) ?? 'light';
  const languageLabel = selectedLanguage === 'system'
    ? `${languageT('followSystem')} · ${languageT('english')}/${languageT('chinese')}`
    : selectedLanguage === 'zh' ? languageT('chinese') : languageT('english');
  const themeLabel = selectedTheme === 'dark' ? t('dark') : selectedTheme === 'auto' ? t('systemTheme') : t('light');
  if (isLoading) return null;
  if (!user) return <Redirect href="/login" />;

  return <MemoPage title={view === 'privacy' ? t('settingsPrivacy') : view === 'about' ? t('settingsHelpAbout') : t('settings')}
    onBack={() => view ? setView(undefined) : router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}>
    {view === 'privacy' ? <PrivacyDetails /> : view === 'about' ? <>
      <View style={styles.about}>
        <Momo size={90} mood="happy" />
        <Text style={[appTextStyles.figmaHeading, styles.heading]}>MemoPal</Text>
        <Text style={[appTextStyles.figmaLabel, styles.label]}>{t('aboutTagline')}</Text>
        <Text style={[appTextStyles.figmaBody, styles.body]}>{t('appVersion')} {Constants.expoConfig?.version}</Text>
      </View>
      <Text style={[appTextStyles.figmaBody, styles.body]}>{t('aboutBody')}</Text>
      <View style={styles.features}>
        {[t('aboutFeatureCourse'), t('aboutFeaturePalace'), t('aboutFeatureReview')].map((feature) =>
          <Text key={feature} style={styles.feature}>{feature}</Text>)}
      </View>
      <MemoMenuRow title={t('settingsReplayStarter')} subtitle={t('settingsReplayStarterBody')} icon={RotateCcw} onPress={() => router.push('/guest-lesson?replay=1')} />
      <MemoMenuRow title={t('helpSupport')} icon={Headphones} tone={theme.skyTint} onPress={() => router.push('/support')} />
    </> : <>
      <MemoMenuRow title={t('settingsPrivacy')} subtitle={t('settingsPrivacyBody')} icon={LockKeyhole} onPress={() => setView('privacy')} />
      <MemoMenuRow title={t('settingsAccount')} subtitle={t('settingsAccountBody')} icon={UserRound} tone={theme.skyTint} onPress={() => router.push('/profile-account')} />
      <MemoMenuRow title={t('language')} subtitle={languageLabel} icon={Languages} onPress={() => languageRef.current?.present()} />
      <MemoMenuRow title={t('theme')} subtitle={themeLabel} icon={Moon} tone={theme.skyTint} onPress={() => themeRef.current?.present()} />
      {user.accountMode !== 'RestrictedLearner' ? <MemoMenuRow title={t('settingsInvite')} subtitle={t('settingsInviteBody')} icon={Gift} tone={theme.berryTint} onPress={() => router.push('/referral')} /> : null}
      <MemoMenuRow title={t('settingsAppTour')} subtitle={t('settingsAppTourBody')} icon={Compass} tone={theme.mintTint} onPress={() => startTour()} />
      <MemoMenuRow title={t('settingsHelpAbout')} subtitle="MemoPal" icon={BookOpen} tone={theme.peachTint} onPress={() => setView('about')} />
      {client.getQueryData(GUEST_LESSON_SAVE_KEY) ? <MemoButton secondary label={t('settingsClearGuest')} onPress={() => setConfirm(true)} /> : null}
      {cleared ? <MemoStatus message={t('settingsGuestCleared')} /> : null}
    </>}
    <ConfirmModal visible={confirm} destructive title={t('settingsClearGuestTitle')}
      description={t('settingsClearGuestDescription')}
      confirmText={t('settingsClearGuestConfirm')} cancelText={t('cancel')} onCancel={() => setConfirm(false)}
      onConfirm={() => { client.removeQueries({ queryKey: GUEST_LESSON_SAVE_KEY, exact: true }); setConfirm(false); setCleared(true); }} />
    <LanguageSheet ref={languageRef} currentLanguage={selectedLanguage} onSave={(nextLanguage) => {
      languageRef.current?.dismiss();
      return updatePreferences({ language: nextLanguage });
    }} />
    <ThemeSheet ref={themeRef} currentTheme={selectedTheme} onSave={(nextTheme: AppTheme) => {
      themeRef.current?.dismiss();
      return updatePreferences({ theme: nextTheme });
    }} />
  </MemoPage>;
}

function PrivacyDetails() {
  const { styles } = useStyles();
  const { t } = useTranslation('profile');
  const { config, isLoading, isError, refetch } = usePrivacyPolicyConfig();
  return <>
    <MemoStatus message={t('settingsPrivacyNoticeGuest')} />
    <MemoStatus message={t('settingsPrivacyNoticeSpeech')} />
    {isLoading ? <MemoStatus loading message={t('settingsPrivacyLoading')} /> : <>
      {isError ? <MemoStatus message={t('settingsPrivacyError')} retry={() => void refetch()} /> : null}
      <Text accessibilityRole="header" style={[appTextStyles.figmaHeading, styles.heading]}>{config.title}</Text>
      {config.sections.map((section, index) => <View key={index} style={styles.policy}>
        <Text style={[appTextStyles.figmaLabel, styles.label]}>{section.heading}</Text><Text style={[appTextStyles.figmaBody, styles.body]}>{section.body}</Text>
      </View>)}
    </>}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  heading: { color: theme.ink },
  label: { color: theme.ink },
  body: { color: theme.inkSoft },
  about: { alignItems: 'center', gap: appSpacing.sm, backgroundColor: theme.mintTint, borderRadius: appRadii.r22, padding: appSpacing.lg },
  features: { gap: appSpacing.compact, backgroundColor: theme.paper, borderRadius: appRadii.largeControl, padding: appSpacing.comfortable },
  feature: { ...appTextStyles.figmaBody, color: theme.ink },
  policy: { gap: appSpacing.tight, backgroundColor: theme.paper, borderRadius: appRadii.largeControl, padding: appSpacing.comfortable },
}));
