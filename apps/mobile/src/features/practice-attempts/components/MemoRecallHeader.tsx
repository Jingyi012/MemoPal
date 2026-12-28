import { BackButton, HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { AppText as Text } from '@/components/ui/AppText';
import { useTranslation } from '@/core/i18n/useTranslation';
import {appIconSizes, appRadii, appSpacing, appLayout, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useColorScheme } from 'nativewind';
import { useIsFocused } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { CircleHelp } from '@/core/icons/lucide';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function MemoRecallHeader({ current, total, daily, onBack, help }: {
  current?: number; total: number; daily: boolean; onBack: () => void;
  help?: { label: string; onPress: () => void };
}) {
  const { styles, theme } = useStyles();
  const { colorScheme } = useColorScheme();
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const { language } = useTranslation('palace');
  const zh = language === 'zh';
  return <View style={[styles.top, { paddingTop: Math.max(top, 22) }]}>
    {focused ? <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} /> : null}
    <BackButton accessibilityLabel={zh ? '返回' : 'Back'} onPress={onBack} />
    {current === undefined ? null : <>
      <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: current }}>
        <View style={[styles.fill, { width: `${total ? (current / total) * 100 : 0}%` }]} />
      </View>
      <Text style={styles.caption}>{current} / {total}</Text>
      {daily ? <Text style={styles.badge}>{zh ? '复习' : 'Review'}</Text> : null}
      {help ? <HeaderIconButton appearance="hero" accessibilityLabel={help.label} onPress={help.onPress}>
        <CircleHelp size={appIconSizes.xxlarge} color={theme.ink} />
      </HeaderIconButton> : null}
    </>}
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdTight, paddingHorizontal: appLayout.pageGutter, paddingBottom: appSpacing.smTight },
  track: { flex: 1, height: 10, borderRadius: appRadii.small, backgroundColor: theme.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.violet },
  caption: { color: theme.inkSoft, ...appTextStyles.figmaCaption },
  badge: { ...appTextStyles.figmaCaption, color: theme.goldText, backgroundColor: theme.goldStatTint, borderRadius: appRadii.r9, paddingVertical: appSpacing.fine, paddingHorizontal: appSpacing.sm },
}));
