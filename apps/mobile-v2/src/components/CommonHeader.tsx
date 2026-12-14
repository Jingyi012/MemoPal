import { AppText as Text } from '@/components/ui/AppText';
import {appRadii, appLayout, appSpacing, appTextStyles} from '@/theme/designSystem';
import { LucideIcon } from '@/core/icons';
import React, { ReactNode } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, HeaderIconButton } from './ui/HeaderIconButton';
import HomeButton from './HomeButton';
import { NotificationBell } from './NotificationBell';
import { memopalThemes } from '@/theme/memopalTheme';
import { useColorScheme } from 'nativewind';
import { useRouter } from 'expo-router';
import { AiCreditCoinButton } from '@/features/ai-credits/components/AiCreditBalanceLink';

interface Actions {
  icon?: LucideIcon;
  onPress?: () => void;
  component?: ReactNode;
  accessibilityLabel?: string;
}

interface HeaderProps {
  title: string;
  titleAccessory?: ReactNode;
  description?: ReactNode;
  actions?: Actions[];
  additionalContent?: ReactNode;
  /** Optional override for the back button slot */
  leftComponent?: ReactNode;
  /** Disable back button entirely */
  hideBackButton?: boolean;
  /** Keep the back button visible while an operation runs, but make it inactive. */
  backDisabled?: boolean;
  backAction?: () => void;
  backAccessibilityLabel?: string;
  showNotification?: boolean;
  showHomeButton?: boolean;
  /** Opt in only where credits support the current action; the wallet is in Me. */
  showAiCredits?: boolean;
  /** Use a shorter header for focused practice sessions. */
  compact?: boolean;
  /** Let the parent screen's background show through the header. */
  backgroundMode?: 'solid' | 'transparent';
  variant?: 'standard' | 'hero';
}

export const CommonHeader: React.FC<HeaderProps> = ({
  title,
  titleAccessory,
  description = '',
  actions = [],
  additionalContent,
  leftComponent,
  hideBackButton = false,
  backDisabled = false,
  backAction,
  backAccessibilityLabel,
  showNotification = false,
  showHomeButton = false,
  showAiCredits = false,
  compact = false,
  backgroundMode = 'solid',
  variant = 'standard',
}) => {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const activeTheme = memopalThemes[colorScheme ?? 'light'];
  const backButton = hideBackButton ? null : leftComponent ?? (
    <BackButton
      accessibilityLabel={backAccessibilityLabel}
      disabled={backDisabled}
      onPress={backAction ?? (() => router.back())}
    />
  );
  const titleBlock = (
    <View style={[styles.titleBlock, variant === 'hero' && styles.heroTitleBlock]}>
      {variant === 'hero' && !!description && (
        <Text style={[styles.heroEyebrow, { color: activeTheme.violetDeep }]} numberOfLines={1}>
          {description}
        </Text>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs }}>
        <Text
          accessibilityRole="header"
          style={[
            variant === 'hero'
              ? [appTextStyles.title, { flex: 1 }]
              : [styles.title, hideBackButton ? appTextStyles.pageTitle : appTextStyles.screenTitle, compact && appTextStyles.compactTitle],
            { color: activeTheme.ink },
          ]}
          numberOfLines={variant === 'hero' ? 2 : 1}>
          {title}
        </Text>
        {titleAccessory}
      </View>
      {variant !== 'hero' && !!description && (
        <Text
          style={[
            styles.description,
            compact && styles.compactDescription,
            { color: activeTheme.inkSoft },
          ]}
          numberOfLines={compact ? 1 : 2}>
          {description}
        </Text>
      )}
    </View>
  );
  const actionItems = (
    <View style={[styles.actions, variant === 'hero' && styles.heroActions]}>
      {actions.map((action, index) => {
        if (action.component) return <View key={index}>{action.component}</View>;
        if (!action.icon) return null;
        const Icon = action.icon;
        return (
          <HeaderIconButton
            icon={Icon}
            accessibilityLabel={action.accessibilityLabel ?? title}
            key={index}
            onPress={action.onPress}
          />
        );
      })}
      {showNotification && <NotificationBell />}
      {showHomeButton && <HomeButton />}
      {showAiCredits && <AiCreditCoinButton />}
    </View>
  );

  if (variant === 'hero') {
    return (
      <LinearGradient
        colors={[activeTheme.pageHeaderGradientStart, activeTheme.pageHeaderGradientEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.heroHeader, { paddingTop: Math.max(28, insets.top) }]}>
        {backButton}
        {titleBlock}
        {actionItems}
      </LinearGradient>
    );
  }

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: backgroundMode === 'transparent' ? 'transparent' : activeTheme.canvas,
          borderBottomColor: activeTheme.line,
        },
      ]}>
      <View
        style={[
          styles.headerInner,
          compact && styles.compactHeaderInner,
          { paddingTop: insets.top + (compact ? 4 : 8) },
        ]}>
        <View style={[styles.row, compact && styles.compactRow]}>
          {backButton}
          {titleBlock}
          {actionItems}
        </View>

        {/* Additional Content */}
        {additionalContent && <View style={styles.additionalContent}>{additionalContent}</View>}
      </View>
    </View>
  );
};

const styles = {
  header: {
    borderBottomWidth: 0,
  },
  headerInner: {
    paddingHorizontal: appLayout.pagePadding,
    paddingBottom: appSpacing.md,
  },
  compactHeaderInner: {
    paddingHorizontal: appLayout.pagePadding,
    paddingBottom: appSpacing.sm,
  },
  heroHeader: {
    minHeight: 126,
    paddingHorizontal: appLayout.pageGutter,
    paddingBottom: 19,
    borderBottomLeftRadius: appRadii.r28,
    borderBottomRightRadius: appRadii.r28,
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: appSpacing.comfortable,
  },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: appSpacing.compact,
    minHeight: appLayout.touchTarget,
  },
  compactRow: {
    gap: appSpacing.sm,
    minHeight: appLayout.touchTarget,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
  },
  heroTitleBlock: { minWidth: 0, flex: 1, paddingTop: appSpacing.microPlus },
  heroEyebrow: { ...appTextStyles.eyebrow, marginBottom: appSpacing.microPlus },
  title: {
    ...appTextStyles.pageTitle,
    flexShrink: 1,
    letterSpacing: -0.2,
  },
  compactTitle: { letterSpacing: -0.1 },
  description: {
    ...appTextStyles.figmaLabel,
    marginTop: appSpacing.micro,
  },
  compactDescription: {
    ...appTextStyles.figmaLabel,
    marginTop: 0,
  },
  actions: {
    flexDirection: 'row' as const,
    gap: appSpacing.xs,
  },
  heroActions: { gap: appSpacing.xs },
  additionalContent: {
    marginTop: appSpacing.compact,
  },
};
