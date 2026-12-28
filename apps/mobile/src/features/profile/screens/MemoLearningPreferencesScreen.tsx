import LoadingView from '@/components/LoadingView';
import { Volume2, Sparkles, AudioLines } from '@/core/icons/lucide';
import { ProfileHeading } from '../components/ProfilePanels';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useUserState } from '@/contexts/UserStateContext';
import { useTranslation } from '@/core/i18n/useTranslation';
import { LearningDailyGoal } from '@/features/education/components/LearningDailyGoal';
import { LearningPreferencesCard } from '@/features/education/components/LearningPreferencesCard';
import type { UserState } from '@/features/onboarding/types/userState';
import {appRadii, appSpacing, appTextStyles, appShadows} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MemoPreferenceSwitch } from '../components/MemoPreferenceSwitch';

type AccessibilityPreferences = Pick<UserState['preferences'], 'autoPlayWords' | 'soundEnabled' | 'reduceMotion'>;

export default function MemoLearningPreferencesScreen() {
  const { styles } = useStyles();
  const { user, isLoading } = useAuth();
  const { userState, updatePreferences } = useUserState();
  const router = useRouter();
  const { t } = useTranslation('profile');
  const [status, setStatus] = useState<'saving' | 'error'>();
  const savingRef = useRef(false);
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  const saving = status === 'saving';
  const edit = async (value: Partial<AccessibilityPreferences>) => {
    if (savingRef.current) return;
    savingRef.current = true;
    setStatus('saving');
    const { autoPlayWords, soundEnabled, reduceMotion } = userState.preferences;
    try {
      await updatePreferences(value);
      setStatus(undefined);
    } catch {
      await updatePreferences({ autoPlayWords, soundEnabled, reduceMotion }).catch(() => undefined);
      setStatus('error');
    } finally { savingRef.current = false; }
  };
  return <MemoPage title={t('learningPreferencesTitle')} eyebrow={t('learningPreferencesEyebrow')}
    onBack={() => saving ? undefined : router.canGoBack() ? router.back() : router.replace('/profile-settings')}>
    {user.accountMode !== 'RestrictedLearner' ? <>
      <View style={styles.goal}><LearningDailyGoal /></View>
      <ProfileHeading en="Course suggestions" zh="课程推荐" />
      <LearningPreferencesCard userId={user.id} />
    </> : null}
    <ProfileHeading en="Sound & motion" zh="声音与动效" />
    <View style={styles.group}>
      <MemoPreferenceSwitch icon={AudioLines} label={t('autoPlayWords')} detail={t('autoPlayWordsDetail')}
        value={userState.preferences.autoPlayWords} disabled={saving} onChange={autoPlayWords => void edit({ autoPlayWords })} />
      <MemoPreferenceSwitch icon={Volume2} label={t('feedbackSounds')} detail={t('feedbackSoundsDetail')}
        value={userState.preferences.soundEnabled} disabled={saving} onChange={soundEnabled => void edit({ soundEnabled })} />
      <MemoPreferenceSwitch icon={Sparkles} label={t('reduceMotion')} detail={t('reduceMotionDetail')}
        value={userState.preferences.reduceMotion} disabled={saving} onChange={reduceMotion => void edit({ reduceMotion })} />
    </View>
    <Text style={[appTextStyles.figmaCaption, styles.caption]}>{t('textSizeDeviceNote')}</Text>
    {status === 'error' ? <MemoStatus message={t('preferencesSaveError')} /> : null}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  group: { ...appShadows.panel, backgroundColor: theme.paper, borderRadius: appRadii.card, paddingHorizontal: appSpacing.md },
  goal: { ...appShadows.panel, paddingHorizontal: appSpacing.comfortable, paddingBottom: appSpacing.md, paddingTop: appSpacing.xs, borderRadius: appRadii.button, backgroundColor: theme.paper },
  caption: { color: theme.inkSoft },
}));
