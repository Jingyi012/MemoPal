import { AppText as Text } from '@/components/ui/AppText';
import { appIconSizes, appRadii, appSpacing, appTextStyles, fontFamilies } from '@/theme/designSystem';
import { NotificationType } from '@/enums/notificationType';
import type { Notification } from '@/features/notifications/types/notification';
import { createThemedStyles } from '@/theme/createThemedStyles';
import type { MemoPalTheme } from '@/theme/memopalTheme';
import { formatDistanceToNow } from 'date-fns';
import { enUS, zhCN } from 'date-fns/locale';
import { BookOpen, Check, ChevronRight, Settings, Star, TrendingUp, Users, Zap } from '@/core/icons';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

type Props = {
  notification: Notification;
  isSelectionMode: boolean;
  isSelected: boolean;
  language: string;
  newLabel: string;
  onPress: () => void;
  onLongPress: () => void;
};

export function NotificationListItem({ notification, isSelectionMode, isSelected, language, newLabel, onPress, onLongPress }: Props) {
  const { theme, styles } = useStyles();
  const config = getTypeConfig(notification.type, theme);
  const Icon = config.icon;

  return <TouchableOpacity activeOpacity={0.7} onLongPress={onLongPress} delayLongPress={220} onPress={onPress}
    style={[styles.card, isSelectionMode && isSelected ? styles.selectedCard : notification.isRead ? styles.readCard : styles.unreadCard]}>
    {isSelectionMode ? <View style={styles.selectionSlot}>
      <View style={[styles.checkbox, isSelected && styles.checkedBox]}>
        {isSelected ? <Check size={appIconSizes.tiny} color={theme.onAccent} /> : null}
      </View>
    </View> : null}
    <View style={[styles.iconCircle, { backgroundColor: config.backgroundColor }]}>
      <Icon size={appIconSizes.xxlarge} color={config.color} />
    </View>
    <View style={styles.copy}>
      <View style={styles.titleRow}>
        <View style={styles.titleGroup}>
          <Text numberOfLines={1} style={[appTextStyles.bodyLarge, styles.title, notification.isRead ? styles.readTitle : styles.unreadTitle]}>
            {notification.title}
          </Text>
          {!isSelectionMode && !notification.isRead ? <View style={styles.newBadge}>
            <Text style={[appTextStyles.figmaCaption, styles.newLabel]}>{newLabel}</Text>
          </View> : null}
        </View>
        <Text style={[appTextStyles.figmaCaption, styles.time]}>
          {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true, locale: language === 'zh' ? zhCN : enUS })}
        </Text>
      </View>
      <Text numberOfLines={2} style={[appTextStyles.body, styles.body]}>{notification.body}</Text>
      {notification.referenceType ? <View style={styles.metadata}>
        <View style={styles.referenceBadge}>
          <Text style={[appTextStyles.figmaCaption, styles.referenceLabel]}>{notification.referenceType}</Text>
        </View>
      </View> : null}
    </View>
    {!isSelectionMode && notification.referenceType ? <ChevronRight size={appIconSizes.large} color={theme.inkMuted} /> : null}
  </TouchableOpacity>;
}

function getTypeConfig(type: NotificationType, theme: MemoPalTheme) {
  switch (type) {
    case NotificationType.XP:
    case NotificationType.MILESTONE:
      return { icon: type === NotificationType.XP ? Zap : Star, color: theme.sunDeep, backgroundColor: theme.sunTint };
    case NotificationType.LEVEL_UP:
      return { icon: TrendingUp, color: theme.violetDeep, backgroundColor: theme.violetTint };
    case NotificationType.REFERRAL:
      return { icon: Users, color: theme.skyDeep, backgroundColor: theme.skyTint };
    case NotificationType.LESSON:
    case NotificationType.LESSON_REVIEW:
      return { icon: BookOpen, color: theme.grass, backgroundColor: theme.mintTint };
    case NotificationType.SYSTEM:
    case NotificationType.PALACE:
    default:
      return { icon: Settings, color: theme.skyDeep, backgroundColor: theme.skyTint };
  }
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  card: { alignItems: 'flex-start', borderRadius: appRadii.largeControl, borderWidth: 2, flexDirection: 'row', gap: appSpacing.lg, marginHorizontal: appSpacing.lg, marginBottom: appSpacing.sm, padding: appSpacing.md },
  readCard: { backgroundColor: theme.paper, borderColor: theme.line },
  unreadCard: { backgroundColor: theme.violetTint, borderColor: theme.violetLine },
  selectedCard: { backgroundColor: theme.berryTint, borderColor: theme.berryLine },
  selectionSlot: { marginTop: appSpacing.xs, width: appIconSizes.xlarge },
  checkbox: { alignItems: 'center', borderColor: theme.line, borderRadius: appRadii.r6, borderWidth: 1, height: appIconSizes.xlarge, justifyContent: 'center', width: appIconSizes.xlarge },
  checkedBox: { backgroundColor: theme.berryDeep, borderColor: theme.berryDeep },
  iconCircle: { alignItems: 'center', borderRadius: appRadii.pill, height: 48, justifyContent: 'center', width: 48 },
  copy: { flex: 1, minWidth: 0 },
  titleRow: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.xs },
  titleGroup: { alignItems: 'center', flex: 1, flexDirection: 'row', gap: appSpacing.xs, minWidth: 0 },
  title: { flex: 1 },
  readTitle: { color: theme.inkSoft, fontFamily: fontFamilies.bodyMedium },
  unreadTitle: { color: theme.ink, fontFamily: fontFamilies.bodyBold },
  newBadge: { backgroundColor: theme.violetTint, borderRadius: appRadii.pill, paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.microTight },
  newLabel: { color: theme.violetDeep, fontFamily: fontFamilies.bodyBold },
  time: { color: theme.inkSoft },
  body: { color: theme.inkSoft, marginTop: appSpacing.xs },
  metadata: { flexDirection: 'row', marginTop: appSpacing.sm },
  referenceBadge: { backgroundColor: theme.peachTint, borderRadius: appRadii.r6, paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.microTight },
  referenceLabel: { color: theme.inkSoft, fontFamily: fontFamilies.bodyBold, textTransform: 'uppercase' },
}));
