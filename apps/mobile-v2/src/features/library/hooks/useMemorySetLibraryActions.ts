import { useUserState } from '@/contexts/UserStateContext';
import { getNumberPegErrorMessage } from '@/features/number-peg/utils/numberPegErrors';
import { useMemorySetMutations, type MemorySet } from '@/features/memory-sets';
import { InAppNotificationSync } from '@/features/notifications/services/inAppNotificationSync';
import { useTranslation } from '@/core/i18n/useTranslation';
import Toast from 'react-native-toast-message';

type ActionCallbacks = {
  onSuccess?: () => void;
  onError?: () => void;
};

type MemorySetVisibility = Extract<MemorySet['visibility'], 'private' | 'public'>;

export function useMemorySetLibraryActions() {
  const { t } = useTranslation('library');
  const { userState } = useUserState();
  const mutations = useMemorySetMutations();

  const duplicate = (memorySet: MemorySet, onSettled?: () => void) => {
    mutations.duplicateMemorySet.mutate(memorySet.id, {
      onSuccess: (copy) => {
        Toast.show({ type: 'success', text1: `“${copy.title}” ${t('readyInLibrary')}` });
      },
      onError: (error) => {
        Toast.show({
          type: 'error',
          text1: t('duplicateError'),
          text2: getNumberPegErrorMessage(error, t('duplicateError')),
        });
      },
      onSettled,
    });
  };

  const toggleArchived = (memorySet: MemorySet, onSettled?: () => void) => {
    const isArchived = memorySet.status === 'archived';
    mutations.setMemorySetArchived.mutate(
      { memorySetId: memorySet.id, isArchived: !isArchived },
      {
        onSuccess: () => {
          Toast.show({ type: 'success', text1: isArchived ? t('memoryRestored') : t('memoryArchived') });
        },
        onError: (error) => {
          Toast.show({
            type: 'error',
            text1: t('updateError'),
            text2: getNumberPegErrorMessage(error, t('updateError')),
          });
        },
        onSettled,
      },
    );
  };

  const remove = (memorySet: MemorySet, callbacks: ActionCallbacks = {}) => {
    mutations.deleteMemorySet.mutate(memorySet.id, {
      onSuccess: () => {
        Toast.show({ type: 'success', text1: t('memoryDeleted') });
        void InAppNotificationSync.syncAllUpcoming(
          userState.notifications.reviewReminders,
          userState.preferences.language,
        );
        callbacks.onSuccess?.();
      },
      onError: (error) => {
        Toast.show({
          type: 'error',
          text1: t('deleteError'),
          text2: getNumberPegErrorMessage(error, t('deleteError')),
        });
        callbacks.onError?.();
      },
    });
  };

  const changeVisibility = (
    memorySet: MemorySet,
    visibility: MemorySetVisibility,
    confirmPrivateAssets: boolean,
    callbacks: ActionCallbacks = {},
  ) => {
    mutations.setMemorySetVisibility.mutate(
      { memorySetId: memorySet.id, visibility, confirmPrivateAssets },
      {
        onSuccess: () => {
          Toast.show({
            type: 'success',
            text1: visibility === 'public' ? t('memoryPublished') : t('memoryPrivate'),
          });
          callbacks.onSuccess?.();
        },
        onError: (error) => {
          Toast.show({
            type: 'error',
            text1: t('visibilityError'),
            text2: getNumberPegErrorMessage(error, t('visibilityError')),
          });
          callbacks.onError?.();
        },
      },
    );
  };

  return { mutations, duplicate, toggleArchived, remove, changeVisibility };
}
