import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ChevronRight, Crown } from '@/core/icons/lucide';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { momoPortraitForLevel } from '@/features/avatars/momoPortraits';
import { GuestResultConfetti } from '@/features/onboarding/components/GuestResultConfetti';
import { useLearningStyles } from './LearningUi';

export function MomoLevelUp({ before, after }: { before: number; after: number }) {
  const [taps, setTaps] = useState(0);
  const reduced = useMemoReducedMotion();
  const { theme } = useLearningStyles();
  const zh = useTranslation('onboarding').language === 'zh';
  const changed = momoPortraitForLevel(before) !== momoPortraitForLevel(after);
  const action = zh ? '和 Momo 击掌' : 'High five Momo';
  return <Pressable accessibilityRole="button" accessibilityLabel={action}
    onPress={() => setTaps(value => value + 1)} style={{ alignItems: 'center', gap: appSpacing.sm }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.md }}>
      {changed && <>
        <View style={{ alignItems: 'center' }}>
          <Momo level={before} mood="happy" size={82} />
          <Text style={[appTextStyles.figmaCaption, { color: theme.inkSoft }]}>{zh ? '等级 ' : 'Lv. '}{before}</Text>
        </View>
        <ChevronRight color={theme.violetDeep} size={appIconSizes.display} />
      </>}
      <Animated.View key={taps} entering={reduced ? undefined : ZoomIn.duration(430)}
        style={{ backgroundColor: theme.sunTint, alignItems: 'center', borderRadius: appRadii.pill, padding: appSpacing.xs }}>
        <Momo level={after} mood={taps % 2 ? 'hello' : 'excited'} size={150} />
        <View style={{ position: 'absolute', top: 0, right: 4, padding: appSpacing.sm, backgroundColor: theme.sun, borderRadius: appRadii.pill }}>
          <Crown size={appIconSizes.display} color={theme.ink} />
        </View>
        <View style={{ position: 'absolute', bottom: 0, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.xs,
          backgroundColor: theme.violetDeep, borderRadius: appRadii.pill }}>
          <Text style={[appTextStyles.figmaLabel, { color: theme.onAccent }]}>{zh ? '等级 ' : 'Lv. '}{after}</Text>
        </View>
      </Animated.View>
    </View>
    <Text accessibilityLiveRegion="polite" style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>
      {!taps ? action : taps % 2 ? (zh ? '击掌成功！' : 'High five!') : (zh ? '我们一起做到了！' : 'We did it together!')}
    </Text>
    <GuestResultConfetti key={taps} />
  </Pressable>;
}
