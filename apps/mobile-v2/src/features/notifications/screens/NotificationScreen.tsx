import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import {appTextStyles, fontFamilies} from '@/theme/designSystem';
import { CommonHeader } from '@/components/CommonHeader';
import { useTranslation } from '@/core/i18n/useTranslation';
import { NotificationListItem } from '@/features/notifications/components/NotificationListItem';
import { NotificationType } from '@/enums/notificationType';
import { createThemedStyles } from '@/theme/createThemedStyles';
import type { MemoPalTheme } from '@/theme/memopalTheme';
import type { Notification } from '@/features/notifications/types/notification';
import { useNotificationMutations, useNotifications } from '@/features/notifications/hooks/useNotifications';
import { useRouter, type Href } from 'expo-router';
import { Bell, CheckCheck } from '@/core/icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import Toast from 'react-native-toast-message';

type NotificationListRow =
  | {
      type: 'header';
      id: string;
      title: string;
      count: number;
    }
  | {
      type: 'item';
      id: string;
      notification: Notification;
    };

const NotificationScreen = () => {
  const { theme, styles } = useStyles();
  const router = useRouter();
  const { language, t } = useTranslation('notifications');
  const inbox = useNotifications();
  const connected = useOnline();
  const { data: notifications, refetch, isRefetching } = inbox;
  const { markAsRead, dismiss, restore, markAllAsRead } = useNotificationMutations();
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedNotificationIds, setSelectedNotificationIds] = useState<string[]>([]);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isUndoing, setIsUndoing] = useState(false);
  const [undoPayload, setUndoPayload] = useState<{ ids: string[]; count: number } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeNotifications = useMemo(
    () => notifications?.filter((notification) => !notification.isDismissed) ?? [],
    [notifications]
  );

  const unreadCount = useMemo(
    () => activeNotifications.filter((notification) => !notification.isRead).length,
    [activeNotifications]
  );

  const unreadNotifications = useMemo(
    () => activeNotifications.filter((notification) => !notification.isRead),
    [activeNotifications]
  );

  const readNotifications = useMemo(
    () => activeNotifications.filter((notification) => notification.isRead),
    [activeNotifications]
  );

  const allSelectableIds = useMemo(
    () => activeNotifications.map((notification) => notification.id),
    [activeNotifications]
  );

  const listRows = useMemo<NotificationListRow[]>(() => {
    if (isSelectionMode) {
      return activeNotifications.map((notification) => ({
        type: 'item',
        id: notification.id,
        notification,
      }));
    }

    const rows: NotificationListRow[] = [];

    if (unreadNotifications.length > 0) {
      rows.push({
        type: 'header',
        id: 'header-unread',
        title: t('unread'),
        count: unreadNotifications.length,
      });
      rows.push(
        ...unreadNotifications.map((notification) => ({
          type: 'item' as const,
          id: notification.id,
          notification,
        }))
      );
    }

    if (readNotifications.length > 0) {
      rows.push({
        type: 'header',
        id: 'header-earlier',
        title: unreadNotifications.length > 0 ? t('earlier') : t('recent'),
        count: readNotifications.length,
      });
      rows.push(
        ...readNotifications.map((notification) => ({
          type: 'item' as const,
          id: notification.id,
          notification,
        }))
      );
    }

    return rows;
  }, [activeNotifications, isSelectionMode, readNotifications, unreadNotifications, t]);

  const selectedCount = selectedNotificationIds.length;
  const isAllSelected = allSelectableIds.length > 0 && selectedCount === allSelectableIds.length;

  useEffect(() => {
    setSelectedNotificationIds(previous => {
      const remaining = previous.filter(id => allSelectableIds.includes(id));
      return remaining.length === previous.length ? previous : remaining;
    });
  }, [allSelectableIds]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
      }
    };
  }, []);

  const clearSelectionMode = () => {
    setIsSelectionMode(false);
    setSelectedNotificationIds([]);
  };

  const toggleSelection = (notificationId: string) => {
    setSelectedNotificationIds((previous) =>
      previous.includes(notificationId)
        ? previous.filter((id) => id !== notificationId)
        : [...previous, notificationId]
    );
  };

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedNotificationIds([]);
      return;
    }
    setSelectedNotificationIds(allSelectableIds);
  };

  const handleNotificationLongPress = (notification: Notification) => {
    if (!isSelectionMode) {
      setIsSelectionMode(true);
      setSelectedNotificationIds([notification.id]);
      return;
    }
    toggleSelection(notification.id);
  };

  const handleNotificationPress = async (notification: Notification) => {
    if (isSelectionMode) {
      toggleSelection(notification.id);
      return;
    }

    if (connected && !notification.isRead) {
      await markAsRead.mutateAsync(notification.id);
    }

    if (notification.referenceType && notification.referenceId) {
      const route = buildNavigationRoute(notification.referenceType, notification.referenceId);
      if (route) router.push(route as Href);
    }
  };

  const beginUndoWindow = (ids: string[]) => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }

    if (ids.length === 0) {
      setUndoPayload(null);
      return;
    }

    setUndoPayload({ ids, count: ids.length });
    undoTimerRef.current = setTimeout(() => {
      setUndoPayload(null);
      undoTimerRef.current = null;
    }, 5000);
  };

  const handleRemoveSelected = async () => {
    if (selectedCount === 0 || isRemoving) return;

    const targetIds = [...selectedNotificationIds];
    setIsRemoving(true);
    try {
      const results = await Promise.allSettled(
        targetIds.map((notificationId) => dismiss.mutateAsync(notificationId))
      );

      const successIds = results
        .map((result, index) => ({ result, id: targetIds[index] }))
        .filter((entry) => entry.result.status === 'fulfilled')
        .map((entry) => entry.id);

      const failedIds = results
        .map((result, index) => ({ result, id: targetIds[index] }))
        .filter((entry) => entry.result.status === 'rejected')
        .map((entry) => entry.id);

      beginUndoWindow(successIds);

      if (failedIds.length > 0) {
        setIsSelectionMode(true);
        setSelectedNotificationIds(failedIds);
        Toast.show({
          type: 'error',
          text1: t('partialRemoveFailedTitle'),
          text2: t('partialRemoveFailedBody', { count: failedIds.length }),
        });
      } else {
        clearSelectionMode();
      }
    } catch {
      Toast.show({
        type: 'error',
        text1: t('removeFailedTitle'),
        text2: t('removeFailedBody'),
      });
    } finally {
      setIsRemoving(false);
    }
  };

  const handleUndoRemove = async () => {
    if (!undoPayload || isUndoing) return;

    const targetIds = [...undoPayload.ids];
    setIsUndoing(true);
    try {
      const results = await Promise.allSettled(
        targetIds.map((notificationId) => restore.mutateAsync(notificationId))
      );
      const failedCount = results.filter((result) => result.status === 'rejected').length;

      if (failedCount > 0) {
        Toast.show({
          type: 'error',
          text1: t('undoIncompleteTitle'),
          text2: t('undoIncompleteBody', { count: failedCount }),
        });
      }
    } finally {
      setUndoPayload(null);
      if (undoTimerRef.current) {
        clearTimeout(undoTimerRef.current);
        undoTimerRef.current = null;
      }
      setIsUndoing(false);
    }
  };

  const handleMarkAllRead = () => {
    if (unreadCount === 0 || isSelectionMode) return;
    markAllAsRead.mutateAsync();
  };

  const handleBackAction = () => {
    if (isSelectionMode) {
      clearSelectionMode();
      return;
    }
    router.back();
  };

  const buildNavigationRoute = (
    referenceType: NotificationType | string,
    referenceId: string
  ): string | null => {
    switch (referenceType) {
      case NotificationType.LESSON:
      case NotificationType.LESSON_REVIEW:
        return `/lessons/${referenceId}`;

      case NotificationType.MILESTONE:
        return `/(tabs)/achievements`;

      case NotificationType.PALACE:
        return '/(tabs)/memory';

      case NotificationType.REFERRAL:
        return '/referral';

      default:
        return null;
    }
  };

  const renderItem = ({ item }: { item: NotificationListRow }) => {
    if (item.type === 'header') {
      return (
        <View className="px-4 pb-2 pt-3">
          <Text className="uppercase tracking-wide text-ink-soft" style={[appTextStyles.figmaCaption, { fontFamily: fontFamilies.bodySemibold }]}>
            {item.title} ({item.count})
          </Text>
        </View>
      );
    }

    const notification = item.notification;
    return <NotificationListItem notification={notification} isSelectionMode={isSelectionMode}
      isSelected={selectedNotificationIds.includes(notification.id)} language={language} newLabel={t('newLabel')}
      onLongPress={() => handleNotificationLongPress(notification)} onPress={() => void handleNotificationPress(notification)} />;
  };



  return (
    <View className="flex-1 bg-surface">
      <CommonHeader
        variant="hero"
        title={t('title')}
        description={
          isSelectionMode
            ? selectedCount > 0
              ? t('selectedCount', { count: selectedCount })
              : t('selectionHint')
            : unreadCount > 0
              ? t('unreadCount', { count: unreadCount })
              : undefined
        }
        backAction={handleBackAction}
        actions={
          isSelectionMode || !connected || !unreadCount
            ? []
            : [
                {
                  icon: CheckCheck,
                  accessibilityLabel: t('markAll'),
                  onPress: handleMarkAllRead,
                },
              ]
        }
      />

      {isSelectionMode && (
        <View className="mb-2 border-b-2 border-line bg-surface px-4 py-3">
          <View className="flex-row items-center justify-between">
            <TouchableOpacity onPress={clearSelectionMode} activeOpacity={0.7}>
              <Text className="text-ink-soft" style={{ fontFamily: fontFamilies.bodySemibold }}>{t('cancel')}</Text>
            </TouchableOpacity>
            <Text className="text-ink-soft" style={[appTextStyles.figmaLabel, { fontFamily: fontFamilies.bodySemibold }]}>{t('selectedCount', { count: selectedCount })}</Text>
            <TouchableOpacity onPress={toggleSelectAll} activeOpacity={0.7}>
              <Text className="text-primary" style={{ fontFamily: fontFamilies.bodySemibold }}>
                {isAllSelected ? t('unselectAll') : t('selectAll')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <FlatList
        data={listRows}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        onRefresh={refetch}
        refreshing={isRefetching}
        contentContainerStyle={{ paddingBottom: isSelectionMode ? 132 : undoPayload ? 110 : 40 }}
        ListHeaderComponent={<QueryNotice inset sources={[inbox]} />}
        ListEmptyComponent={!inbox.isSuccess ? null :
          <View className="mt-32 items-center justify-center p-6">
            <View className="h-20 w-20 items-center justify-center rounded-full bg-tint-sky">
              <Bell size={40} color={theme.skyDeep} />
            </View>
            <Text className="mt-4 text-ink" style={[appTextStyles.figmaHeading, { fontFamily: fontFamilies.bodyBold }]}>{t('noNotifications')}</Text>
            <Text className="mt-2 text-center text-ink-soft">
              {t('emptyBody')}
            </Text>
          </View>
        }
      />

      {isSelectionMode && (
        <View className="border-t-2 border-line bg-surface px-4 pb-5 pt-3">
          <TouchableOpacity
            activeOpacity={0.8}
            disabled={!connected || selectedCount === 0 || isRemoving}
            onPress={() => void handleRemoveSelected()}
            className="flex-row items-center justify-center rounded-xl py-3"
            style={selectedCount === 0 || isRemoving ? styles.removeDisabled : styles.removeEnabled}>
            {isRemoving ? (
              <ActivityIndicator size="small" color={theme.onAccent} />
            ) : (
              <Text style={[appTextStyles.figmaBody, { fontFamily: fontFamilies.bodySemibold, color: selectedCount === 0 ? theme.inkSoft : theme.onAccent }]}>
                {selectedCount > 0 ? t('removeCount', { count: selectedCount }) : t('selectToRemove')}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {!isSelectionMode && undoPayload && (
        <View className="absolute bottom-5 left-4 right-4 rounded-2xl px-4 py-3" style={styles.undoBanner}>
          <View className="flex-row items-center justify-between">
            <Text className="flex-1 text-white" style={[appTextStyles.figmaLabel, { fontFamily: fontFamilies.bodySemibold }]}>
              {t(undoPayload.count === 1 ? 'removedCountOne' : 'removedCountMany', { count: undoPayload.count })}
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              disabled={isUndoing}
              onPress={() => void handleUndoRemove()}
              className="ml-3 rounded-lg bg-surface/20 px-3 py-1">
              {isUndoing ? (
              <ActivityIndicator size="small" color={theme.onAccent} />
              ) : (
                <Text className="text-white" style={{ fontFamily: fontFamilies.bodySemibold }}>{t('undo')}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

export default NotificationScreen;

const useStyles = createThemedStyles((theme: MemoPalTheme) => StyleSheet.create({
  removeDisabled: { backgroundColor: theme.disabled },
  removeEnabled: { backgroundColor: theme.berryDeep },
  undoBanner: { backgroundColor: theme.night },
}));
