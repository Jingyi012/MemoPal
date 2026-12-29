import { useScrollPaging, type ScrollPage } from './useScrollPaging';
import type { ReactNode, RefObject, ComponentProps } from 'react';
import { RefreshCw, ChevronRight, type LucideIcon } from '@/core/icons/lucide';
import { Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnimatedPressable from '@/components/AnimatedPressable';
import { CommonHeader } from '@/components/CommonHeader';
import {appIconSizes, appLayout, appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { MemoLoading } from './MemoLoading';
import { Momo } from './Momo';
import { AppButton } from './AppButton';
import { AppText as Text } from './AppText';
import { useTranslation } from '@/core/i18n/useTranslation';

export function MemoPage({
  title,
  eyebrow,
  onBack,
  actions,
  footer,
  paging,
  refreshControl,
  headerVariant = 'hero',
  children,
}: {
  title: string;
  eyebrow?: string;
  onBack?: () => void;
  actions?: ReactNode;
  footer?: ReactNode;
  paging?: ScrollPage;
  refreshControl?: ComponentProps<typeof ScrollView>['refreshControl'];
  headerVariant?: 'standard' | 'hero';
  children: ReactNode;
}) {
  const { styles } = useStyles();
  const insets = useSafeAreaInsets();
  const scroll = useScrollPaging(paging);

  return (
    <View style={styles.page}>
      <ScrollView
        {...(paging ? scroll : {})}
        style={styles.scroll}
        refreshControl={refreshControl}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <CommonHeader
          title={title}
          description={eyebrow}
          backAction={onBack}
          hideBackButton={!onBack}
          actions={actions ? [{ component: actions }] : []}
          variant={headerVariant}
        />
        <View style={styles.content}>{children}</View>
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: insets.bottom }]}>{footer}</View> : null}
    </View>
  );
}

export function MemoMenuRow({
  title,
  subtitle,
  icon: Icon,
  leading,
  iconColor,
  tone,
  onPress,
  embedded = false,
  expanded,
  disabled = false,
  ref,
}: {
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  leading?: React.ReactNode;
  iconColor?: string;
  tone?: string;
  onPress: () => void;
  embedded?: boolean;
  expanded?: boolean;
  disabled?: boolean;
  ref?: RefObject<View | null>;
}) {
  const { styles, theme } = useStyles();

  return (
    <AnimatedPressable
      ref={ref}
      onPress={onPress}
      disabled={disabled}
      accessibilityState={{ ...(expanded === undefined ? {} : { expanded }), disabled }}
      style={[styles.menu, embedded && styles.embedded]}>
      {leading ?? <View style={[styles.symbol, { backgroundColor: tone ?? theme.mintTint }]}>
        <Icon size={appIconSizes.xxlarge} color={iconColor ?? theme.violetDeep} />
      </View>}
      <View style={styles.menuCopy}>
        <Text style={styles.label}>{title}</Text>
        {subtitle ? <Text style={styles.caption}>{subtitle}</Text> : null}
      </View>
      {!disabled && <ChevronRight size={appIconSizes.xlarge} color={theme.inkSoft} style={expanded ? styles.expandedChevron : undefined} />}
    </AnimatedPressable>
  );
}

export function MemoButton({
  label,
  onPress,
  disabled = false,
  secondary = false,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return <AppButton label={label} onPress={onPress} disabled={disabled} variant={secondary ? 'secondary' : 'primary'} size="large" style={style} />;
}

export function MemoStatus({
  illustrated,
  message,
  loading,
  retry,
}: {
  illustrated?: boolean;
  message: string;
  loading?: boolean;
  retry?: () => void;
}) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('common');

  if (loading) return <MemoLoading message={message} />;
  return (
    <View style={[styles.status, !!retry && { backgroundColor: theme.peachTint, borderColor: theme.peachLine }]} accessibilityLiveRegion="polite">
      {illustrated ? <Momo size={54} mood="curious" /> : null}
      <Text style={[styles.body, { flex: 1 }]}>{message}</Text>
      {retry ? (
        <Pressable accessibilityRole="button" onPress={retry} style={styles.retry}>
          <RefreshCw size={appIconSizes.medium} color={theme.violetDeep} />
          <Text style={[appTextStyles.menuTitle, { color: theme.violetDeep }]}>{t('retry')}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function MemoStat({
  icon: Icon,
  value,
  label,
  tone,
  style,
  variant = 'regular',
}: {
  icon?: LucideIcon;
  value: string | number;
  label: string;
  tone?: string;
  style?: StyleProp<ViewStyle>;
  variant?: 'regular' | 'compact' | 'progress';
}) {
  const { styles, theme } = useStyles();

  return (
    <View style={[styles.stat, variant === 'compact' && styles.statCompact, variant === 'progress' && styles.statProgress, { backgroundColor: tone ?? theme.mintTint }, style]}>
      <View style={styles.statRow}>
        <Text style={[styles.statValue, variant === 'compact' && styles.statValueCompact, variant === 'progress' && styles.statValueProgress]}>{value}</Text>
        {Icon ? <View style={[styles.statIcon, { backgroundColor: theme.paper }]}><Icon color={theme.violetDeep} size={appIconSizes.mediumPlus} /></View> : null}
      </View>
      <Text style={[styles.caption, variant === 'compact' && styles.statLabelCompact, variant === 'progress' && styles.statLabelProgress]}>{label}</Text>
    </View>
  );
}

const useStyles = createThemedStyles((theme) =>
  StyleSheet.create({
    page: { flex: 1, backgroundColor: theme.canvas },
    scroll: { flex: 1 },
    footer: {
      paddingHorizontal: appLayout.pageGutter,
      paddingTop: appSpacing.sm,
      backgroundColor: theme.canvas,
    },
    content: {
      paddingHorizontal: appLayout.pageGutter,
      paddingTop: appSpacing.xl,
      paddingBottom: appSpacing.xxl,
      gap: appSpacing.lg,
    },
    menu: {
      minHeight: 78,
      paddingVertical: appSpacing.compact,
      paddingLeft: appSpacing.compact,
      paddingRight: 13,
      borderRadius: appRadii.card,
      backgroundColor: theme.paper,
      flexDirection: 'row',
      alignItems: 'center',
      gap: appSpacing.md,
      ...appShadows.menu,
    },
    embedded: { boxShadow: 'none', elevation: 0, borderRadius: 0, minHeight: 68, backgroundColor: 'transparent' },
    menuCopy: { flex: 1, gap: appSpacing.xs },
    expandedChevron: { transform: [{ rotate: '90deg' }] },
    symbol: {
      width: 52,
      height: 52,
      borderRadius: appRadii.largeControl,
      alignItems: 'center',
      justifyContent: 'center',
    },
    label: { color: theme.ink, ...appTextStyles.menuTitle },
    caption: { color: theme.inkSoft, ...appTextStyles.menuSubtitle },
    body: { color: theme.inkSoft, ...appTextStyles.figmaBody },
    status: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: appSpacing.sm,
      padding: appSpacing.md,
      borderRadius: appRadii.card,
      backgroundColor: theme.paper,
      borderWidth: 1,
      borderColor: theme.line,
    },
    retry: {
      flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs,
      minHeight: appLayout.touchTarget,
      justifyContent: 'center',
      paddingHorizontal: appSpacing.xs,
    },
    statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: appSpacing.micro },
    statIcon: { width: 27, height: 27, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.pill },
    stat: {
      ...appShadows.insetCard,
      borderWidth: 1,
      borderColor: 'rgba(38,60,69,0.065)',
      flex: 1,
      minHeight: 78,
      padding: appSpacing.md,
      borderRadius: appRadii.control,
      justifyContent: 'center',
      gap: appSpacing.xs,
    },
    statCompact: {
      minHeight: 75,
      padding: appSpacing.sm,
      borderRadius: appRadii.stat,
    },
    statProgress: {
      minHeight: appLayout.statCardHeight,
      padding: appSpacing.comfortable,
      borderRadius: appRadii.stat,
    },
    statValue: { color: theme.ink, ...appTextStyles.stat },
    statValueCompact: { ...appTextStyles.statCompact },
    statValueProgress: { ...appTextStyles.statCardValue },
    statLabelCompact: {
      color: theme.inkSoft,
      ...appTextStyles.statLabel,
      textTransform: 'uppercase',
    },
    statLabelProgress: {
      color: theme.inkSoft,
      ...appTextStyles.statCardLabel,
      textTransform: 'uppercase',
    },
  })
);
