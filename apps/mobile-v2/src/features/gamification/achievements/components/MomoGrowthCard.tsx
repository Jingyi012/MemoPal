import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoHero } from '@/components/ui/MemoHero';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { ChevronDown, ChevronUp, LockKeyhole } from '@/core/icons/lucide';
import { momoPortraitForLevel } from '@/features/avatars/momoPortraits';
import { GuestResultConfetti } from '@/features/onboarding/components/GuestResultConfetti';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useLearningStyles } from '@/features/education/components/LearningUi';
import { useGamificationRules } from '../../shared/hooks/useGamificationRules';

export function MomoGrowthCard({ level, xp }: { level: number; xp: number }) {
  const { theme } = useLearningStyles();
  const zh = useTranslation('home').language === 'zh';
  const { progress } = useGamificationRules(xp);
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(level);
  const [taps, setTaps] = useState(0);
  const shown = open ? Math.min(picked, level) : level;
  const Arrow = open ? ChevronUp : ChevronDown;
  const label = (value: number) => (zh ? '等级 ' : 'Lv. ') + value;
  const forms = Array.from({ length: Math.min(10, level + 1) }, (_, index) => index + 1);
  const evolves = momoPortraitForLevel(level) !== momoPortraitForLevel(level + 1);
  return <MemoHero colors={[theme.mintTint, theme.skyTint]} style={{ padding: appSpacing.lg, gap: appSpacing.md }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
      onPress={() => { setPicked(level); setOpen(!open); setTaps(0); }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.md }}>
      <Momo level={shown} mood={open ? 'hello' : 'excited'} size={84} />
      <View style={{ flex: 1, gap: appSpacing.xs }}>
        <Text style={[appTextStyles.eyebrow, { color: theme.violetDeep }]}>{zh ? 'Momo 成长图鉴' : 'Momo collection'}</Text>
        <Text style={[appTextStyles.figmaHeading, { color: theme.ink }]}>{label(shown)}{!open && ' · ' + xp + ' XP'}</Text>
        {shown !== level ? <Text style={[appTextStyles.figmaCaption, { color: theme.inkSoft }]}>
          {zh ? '当前等级 ' + level : 'Current level ' + level}
        </Text> : progress && progress.currentLevel === level && <>
          <View style={{ height: 7, borderRadius: appRadii.pill, backgroundColor: theme.paper, overflow: 'hidden' }}>
            <View style={{ height: 7, backgroundColor: theme.violetDeep, width: (progress.progress + '%') as `${number}%` }} />
          </View>
          <Text style={[appTextStyles.figmaCaption, { color: theme.inkSoft }]}>{zh
            ? '再得 ' + progress.remaining + ' XP ' + (evolves ? '解锁新形态' : '升级')
            : progress.remaining + ' XP to ' + (evolves ? 'a new look' : 'level up')}</Text>
        </>}
      </View>
      <Arrow color={theme.violetDeep} size={appIconSizes.large} />
    </Pressable>
    {open && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm }}>
      {forms.map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={label(value)}
        disabled={value > level} accessibilityState={{ selected: value === shown, disabled: value > level }}
        onPress={() => { setPicked(value); setTaps(n => n + 1); }}
        style={{ width: 58, paddingVertical: appSpacing.xs, alignItems: 'center', backgroundColor: theme.paper,
          borderRadius: appRadii.control, borderWidth: 2, borderColor: value === shown ? theme.violetDeep : 'transparent' }}>
        {value > level ? <View style={{ height: 42, justifyContent: 'center' }}><LockKeyhole size={appIconSizes.large} color={theme.inkSoft} /></View>
          : <Momo level={value} size={42} mood="happy" />}
        <Text style={[appTextStyles.figmaCaption, { color: theme.ink }]}>{value}</Text>
      </Pressable>)}
      {!!taps && <GuestResultConfetti key={taps} />}
    </View>}
  </MemoHero>;
}
