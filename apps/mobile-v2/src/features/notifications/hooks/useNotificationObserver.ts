import { InAppNotificationSync } from '@/features/notifications/services/inAppNotificationSync';
import { PushNotificationService } from '@/features/notifications/services/pushNotificationService';
import * as Notifications from 'expo-notifications';
import { router, useRootNavigationState } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useUserState } from '@/contexts/UserStateContext';

export const useNotificationObserver = (enabled: boolean = true) => {
  const { userState } = useUserState();
  const navigationKey = useRootNavigationState()?.key;
  const handledResponse = useRef<string | null>(null);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;

    const initializeNotifications = async () => {
      try {
        // 1. Ensure permissions
        const granted = await PushNotificationService.requestPermissions({
          prompt: false,
          language: userState.preferences.language,
        });

        if (granted && userState.notifications.reviewReminders) {
          // 2. Sync hardware (Ensures future Push Notifications are set in the OS)
          await InAppNotificationSync.syncAllUpcoming(true, userState.preferences.language);
        } else if (granted) {
          await InAppNotificationSync.syncAllUpcoming(false);
        }

        if (granted && userState.notifications.dailyLearningReminder) {
          await PushNotificationService.scheduleDailyLearning(
            userState.preferences.reviewTime,
            userState.preferences.language,
          );
        } else {
          await PushNotificationService.cancelDailyLearning();
        }

        // Refresh the in-app inbox regardless of OS push permission. Push is
        // optional; review state inside MemoPal remains available either way.
        await InAppNotificationSync.refreshInAppInbox();
      } catch (error) {
        console.warn('Notification observer initialization skipped:', error);
      }
    };

    void initializeNotifications();

    // Foreground listener: Fires when a notification arrives while app is OPEN
    const notificationListener = Notifications.addNotificationReceivedListener(() => {
      void InAppNotificationSync.refreshInAppInbox();
    });

    return () => notificationListener.remove();
  }, [
    enabled,
    userState.notifications.dailyLearningReminder,
    userState.notifications.reviewReminders,
    userState.preferences.language,
    userState.preferences.reviewTime,
  ]);

  useEffect(() => {
    if (!enabled || !navigationKey || Platform.OS === 'web') return;

    const openNotification = ({ notification, actionIdentifier }: Notifications.NotificationResponse) => {
      if (actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
      const key = `${notification.request.identifier}:${notification.date}`;
      if (handledResponse.current === key) return;
      handledResponse.current = key;
      Notifications.clearLastNotificationResponse();

      const { memorySetId, url } = notification.request.content.data;
      if (url === '/(tabs)/review' || (typeof memorySetId === 'string' && memorySetId.length > 0 &&
          url === `/memory-review/${memorySetId}?scope=due`)) {
        router.navigate('/(tabs)/review');
      } else if (url === '/(tabs)') {
        router.push('/(tabs)');
      }
    };

    const listener = Notifications.addNotificationResponseReceivedListener(openNotification);
    // Android and iOS may deliver the tap before JavaScript has mounted the app.
    const initialResponse = Notifications.getLastNotificationResponse();
    if (initialResponse) openNotification(initialResponse);
    return () => listener.remove();
  }, [enabled, navigationKey]);
};
