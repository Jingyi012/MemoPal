import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useUserState } from '@/contexts/UserStateContext';
import { useTranslation } from '@/core/i18n/useTranslation';
import { LearningDailyGoal } from '@/features/education/components/LearningDailyGoal';
import { LearningPreferencesCard } from '@/features/education/components/LearningPreferencesCard';
import type { UserState } from '@/features/onboarding/types/userState';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { MemoPreferenceSwitch } from '../components/MemoPreferenceSwitch';

type AccessibilityPreferences = Pick<UserState['preferences'], 'soundEnabled' | 'reduceMotion'>;

export default function MemoLearningPreferencesScreen() {
  const { styles } = useStyles();
  const { user, isLoading } = useAuth();
  const { userState, updatePreferences } = useUserState();
  const router = useRouter();
  const { t } = useTranslation('profile');
  const [draft, setDraft] = useState<Partial<AccessibilityPreferences>>({});
  const [status, setStatus] = useState<'saving' | 'saved' | 'error'>();
  const savingRef = useRef(false);
  if (isLoading) return null;
  if (!user) return <Redirect href="/login" />;
  const saving = status === 'saving';
  const edit = (value: Partial<AccessibilityPreferences>) => { setDraft(current => ({ ...current, ...value })); setStatus(undefined); };
  return <MemoPage title={t('learningPreferencesTitle')} eyebrow={t('learningPreferencesEyebrow')}
    onBack={() => saving ? undefined : router.canGoBack() ? router.back() : router.replace('/profile-settings')}>
    {user.accountMode !== 'RestrictedLearner' ? <>
      <LearningPreferencesCard userId={user.id} />
      <View style={styles.goal}><LearningDailyGoal /></View>
    </> : null}
    <Text accessibilityRole="header" style={styles.caption}>{t('settingsAccessibility')}</Text>
    <MemoPreferenceSwitch label={t('feedbackSounds')} detail={t('feedbackSoundsDetail')}
      value={draft.soundEnabled ?? userState.preferences.soundEnabled} disabled={saving} onChange={soundEnabled => edit({ soundEnabled })} />
    <MemoPreferenceSwitch label={t('reduceMotion')} detail={t('reduceMotionDetail')}
      value={draft.reduceMotion ?? userState.preferences.reduceMotion} disabled={saving} onChange={reduceMotion => edit({ reduceMotion })} />
    <Text style={[appTextStyles.figmaCaption, styles.caption]}>{t('textSizeDeviceNote')}</Text>
    {status === 'error' ? <MemoStatus message={t('preferencesSaveError')} /> : null}
    {status === 'saved' ? <MemoStatus message={t('preferencesSaved')} /> : null}
    {Object.keys(draft).length ? <MemoButton label={saving ? t('saving') : t('savePreferences')}
      disabled={saving} onPress={() => {
        if (savingRef.current) return;
        savingRef.current = true;
        const previous = { soundEnabled: userState.preferences.soundEnabled, reduceMotion: userState.preferences.reduceMotion };
        setStatus('saving');
        void updatePreferences(draft).then(() => { setDraft({}); setStatus('saved'); }).catch(async () => {
          await updatePreferences(previous).catch(() => undefined);
          setStatus('error');
        }).finally(() => { savingRef.current = false; });
      }} /> : null}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  goal: { padding: appSpacing.comfortable, borderRadius: appRadii.button, backgroundColor: theme.paper },
  caption: { color: theme.inkSoft },
}));
