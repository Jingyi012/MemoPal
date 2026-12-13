import { queryClient } from '@/utils/queryClient';
import { isLocalPreviewEnabled } from '@/core/dev/localPreviewMode';
import { getAccessToken } from '@/features/auth/services/user.service';
import { practiceAttemptApi } from '@/features/practice-attempts/api/practiceAttempt.api';
import { PushNotificationService } from './pushNotificationService';

export const InAppNotificationSync = {
  async syncAllUpcoming(shouldSchedule = true, language?: string | null) {
    await queryClient.invalidateQueries({ queryKey: ['practice-attempts'] });
    if (isLocalPreviewEnabled) {
      try { if (!await getAccessToken()) return; } catch { return; }
    }

    if (!shouldSchedule) {
      await PushNotificationService.cancelAllReviewNotifications();
      return;
    }

    const granted = await PushNotificationService.requestPermissions({ prompt: false, language });
    if (!granted) return;

    const [due, upcoming] = await Promise.all([
      practiceAttemptApi.getDueReviews(),
      practiceAttemptApi.getUpcomingReviews(30),
    ]);
    await PushNotificationService.syncReviewNotifications([...due, ...upcoming], language);
  },

  async refreshInAppInbox() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      queryClient.invalidateQueries({ queryKey: ['practice-attempts'] }),
    ]);
  },
};
