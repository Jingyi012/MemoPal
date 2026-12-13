import { HapticTab } from '@/components/ui/haptic-tab';
import { AppText } from '@/components/ui/AppText';
import { WebTabBar } from '@/components/WebTabBar';
import { useAuth } from '@/contexts/AuthProvider';
import { isLocalPreviewEnabled } from '@/core/dev/localPreviewMode';
import LoadingView from '@/components/LoadingView';
import { useTranslation } from '@/core/i18n/useTranslation';
import {appIconSizes, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useColorScheme } from 'nativewind';
import { memopalThemes } from '@/theme/memopalTheme';
import { Redirect, Tabs } from 'expo-router';
import { ChartNoAxesColumnIncreasing, DoorOpen, House, RotateCw, UserRound, type LucideIcon } from '@/core/icons/lucide';
import { Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const { language } = useTranslation('navigation');
  const { isAuthenticated, isLoading, user } = useAuth();
  const { colorScheme } = useColorScheme();
  const theme = memopalThemes[colorScheme ?? 'light'];

  if (isLoading) return <LoadingView />;

  if (!isAuthenticated && !isLocalPreviewEnabled) {
    return <Redirect href="/login" />;
  }
  const zh = language === 'zh';
  const fitTabLabels = Platform.OS !== 'web' && width / fontScale < 280;

  return (
    <Tabs
      tabBar={Platform.OS === 'web' ? (props) => <WebTabBar {...props} /> : undefined}
      screenOptions={{
        tabBarActiveTintColor: theme.violetDeep,
        tabBarInactiveTintColor: theme.inkMuted,
        headerShown: false,
        tabBarLabelStyle: appTextStyles.figmaTab,
        tabBarLabel: fitTabLabels ? ({ children, color }) => (
          <AppText numberOfLines={1} maxFontSizeMultiplier={Math.max(1, width / 320)}
            style={[appTextStyles.figmaTab, styles.fittedLabel, { color }]}>{children}</AppText>
        ) : undefined,
        tabBarItemStyle: { paddingTop: appSpacing.tight, paddingBottom: appSpacing.microPlus },
        tabBarButton: HapticTab,
        tabBarStyle: {
          height: 62 + insets.bottom,
          backgroundColor: theme.paper,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.line,
        },
        sceneStyle: {
          backgroundColor: theme.canvas,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: zh ? '学习' : 'Learn',
          tabBarIcon: tabIcon(House),
        }}
      />
      <Tabs.Screen name="learn" options={{ href: null }} />
      <Tabs.Screen name="practice" options={{ href: null }} />
      <Tabs.Screen name="library" options={{ href: null }} />
      <Tabs.Screen name="community" options={{ href: null }} />
      <Tabs.Screen name="memory" options={{ href: user?.accountMode === 'RestrictedLearner' ? null : undefined, title: zh ? '记忆' : 'Memory', tabBarIcon: tabIcon(DoorOpen) }} />
      <Tabs.Screen name="review" options={{ href: user?.accountMode === 'RestrictedLearner' ? null : undefined, title: zh ? '复习' : 'Review', tabBarIcon: tabIcon(RotateCw) }} />
      <Tabs.Screen name="achievements" options={{ title: zh ? '进度' : 'Progress', tabBarIcon: tabIcon(ChartNoAxesColumnIncreasing) }} />
      <Tabs.Screen
        name="profile"
        options={{
          title: zh ? '我的' : 'Profile',
          tabBarIcon: tabIcon(UserRound),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  fittedLabel: { width: '100%', textAlign: 'center' },
});

function tabIcon(Icon: LucideIcon) {
  return function MemoTabIcon({ color }: { color: string }) {
    return <Icon color={color} size={appIconSizes.xxlarge} />;
  };
}
