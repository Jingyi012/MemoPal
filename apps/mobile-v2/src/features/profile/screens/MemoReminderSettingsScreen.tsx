import { ReminderPreview } from '../components/ProfilePanels';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import { MemoButton, MemoMenuRow, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useUserState } from '@/contexts/UserStateContext';
import { useTranslation } from '@/core/i18n/useTranslation';
import { InAppNotificationSync } from '@/features/notifications/services/inAppNotificationSync';
import { PushNotificationService } from '@/features/notifications/services/pushNotificationService';
import type { UserState } from '@/features/onboarding/types/userState';
import {appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Redirect, useRouter } from 'expo-router';
import { Bell, Clock } from '@/core/icons/lucide';
import { useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View } from 'react-native';
import { MemoPreferenceSwitch } from '../components/MemoPreferenceSwitch';
import { ReviewScheduleSheet } from '../components/ReviewScheduleSheet';

type Reminders = UserState['notifications'];
const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export default function MemoReminderSettingsScreen() {
  const { theme, styles } = useStyles();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { userState, updateState } = useUserState();
  const { t } = useTranslation('profile');
  const native = Platform.OS !== 'web';
  const [draft, setDraft] = useState<Partial<Reminders>>({});
  const [draftTime, setDraftTime] = useState<string>();
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [status, setStatus] = useState<'saving' | 'saved' | 'denied' | 'error'>();
  const savingRef = useRef(false);
  const timePicker = useRef<BottomSheetModal>(null);
  const timePickerTrigger = useRef<View>(null);
  if (isLoading) return null;
  if (!user) return <Redirect href="/login" />;
  const previous = userState.notifications;
  const notifications = { ...previous, ...draft };
  const previousTime = userState.preferences.reviewTime;
  const time = draftTime ?? previousTime;
  const saving = status === 'saving';
  const anyChanges = draftTime !== undefined || Object.keys(draft).length > 0;
  const edit = (changes: Partial<Reminders>) => { setStatus(undefined); setDraft(current => ({ ...current, ...changes })); };
  const editTime = (value: string) => { setStatus(undefined); setDraftTime(value); };

  const save = async () => {
    if (savingRef.current || !validTime.test(time)) return;
    savingRef.current = true;
    setStatus('saving');
    const language = userState.preferences.language;
    let applied = false;
    try {
      if (native && ((notifications.reviewReminders && !previous.reviewReminders) ||
          (notifications.dailyLearningReminder && !previous.dailyLearningReminder))) {
        if (!await PushNotificationService.requestPermissions({ language })) { setStatus('denied'); return; }
      }
      if (native) {
        applied = true;
        if (notifications.reviewReminders !== previous.reviewReminders) await InAppNotificationSync.syncAllUpcoming(notifications.reviewReminders, language);
        if (notifications.dailyLearningReminder !== previous.dailyLearningReminder || time !== previousTime) {
          if (notifications.dailyLearningReminder) await PushNotificationService.scheduleDailyLearning(time, language);
          else await PushNotificationService.cancelDailyLearning();
        }
      }
      await updateState(current => ({ notifications, preferences: { ...current.preferences, reviewTime: time } }));
      setDraft({}); setDraftTime(undefined); setStatus('saved');
    } catch {
      if (applied) await Promise.allSettled([
        InAppNotificationSync.syncAllUpcoming(previous.reviewReminders, language),
        previous.dailyLearningReminder ? PushNotificationService.scheduleDailyLearning(previousTime, language) : PushNotificationService.cancelDailyLearning(),
      ]);
      await updateState(current => ({ notifications: previous, preferences: { ...current.preferences, reviewTime: previousTime } })).catch(() => undefined);
      setStatus('error');
    } finally {
      savingRef.current = false;
    }
  };

  const settings = <MemoPage title={t('notifications')} eyebrow={t('remindersEyebrow')}
    onBack={() => savingRef.current ? undefined : router.canGoBack() ? router.back() : router.replace('/(tabs)/profile')}>
    <ReminderPreview level={user.level} title={notifications.dailyLearningReminder && native ? time : t(notifications.reviewReminders ? 'reviewReminders' : 'remindersOff')}
      detail={native ? t('remindersDeviceNote') : t('remindersWebNote')} />
    <MemoPreferenceSwitch label={t('reviewReminders')} detail={t('remindersReviewDetail')}
      value={notifications.reviewReminders} disabled={saving || !native} onChange={reviewReminders => edit({ reviewReminders })} />
    <MemoPreferenceSwitch label={t('remindersDailyLabel')} detail={t('remindersDailyDetail')}
      value={notifications.dailyLearningReminder} disabled={saving || !native} onChange={dailyLearningReminder => edit({ dailyLearningReminder })} />
    {native && notifications.dailyLearningReminder ? <MemoMenuRow ref={timePickerTrigger} icon={Clock} title={t('remindersPreferredTime')} subtitle={time}
      onPress={() => {
        if (savingRef.current || !timePicker.current) return;
        setTimePickerOpen(true);
        timePicker.current.present();
      }} /> : native ? null : <View style={styles.field}>
      <Text style={[appTextStyles.figmaLabel, styles.label]}>{t('remindersPreferredTime')}</Text>
      <AppTextInput accessibilityLabel={t('remindersPreferredTime')} value={time} editable={!saving} placeholder="18:00" maxLength={5}
        onChangeText={editTime} style={styles.input} />
      <Text style={[appTextStyles.figmaCaption, styles.caption]}>{t('remindersTimeFormat')}</Text>
    </View>}
    {status === 'denied' ? <MemoStatus message={t('remindersPermissionDenied')} /> : null}
    {status === 'error' ? <MemoStatus message={t('reminderUpdateFailed')} /> : null}
    {status === 'saved' ? <MemoStatus message={t('remindersSaved')} /> : null}
    {anyChanges ? <MemoButton label={saving ? t('saving') : t('remindersSavePreferences')}
      disabled={saving || !validTime.test(time)} onPress={() => void save()} /> : null}
    <MemoMenuRow icon={Bell} title={t('remindersInbox')} tone={theme.skyTint} onPress={() => { if (!savingRef.current) router.push('/notifications'); }} />
  </MemoPage>;
  return <>
    <View style={styles.page} accessibilityElementsHidden={timePickerOpen}
      importantForAccessibility={timePickerOpen ? 'no-hide-descendants' : 'auto'}>{settings}</View>
    {native ? <ReviewScheduleSheet ref={timePicker} currentTime={time} onDismiss={() => {
      setTimePickerOpen(false);
      requestAnimationFrame(() => {
        if (timePickerTrigger.current) AccessibilityInfo.sendAccessibilityEvent(timePickerTrigger.current, 'focus');
      });
    }}
      onSave={value => { editTime(value); timePicker.current?.dismiss(); }} /> : null}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  page: { flex: 1 },
  label: { color: theme.ink },
  caption: { color: theme.inkSoft },
  field: { padding: appSpacing.comfortable, gap: appSpacing.smTight, backgroundColor: theme.paper, borderRadius: appRadii.button },
  input: { minHeight: 48, paddingHorizontal: appSpacing.md, borderRadius: appRadii.filterChip, borderWidth: 1, borderColor: theme.line, color: theme.ink },
}));
