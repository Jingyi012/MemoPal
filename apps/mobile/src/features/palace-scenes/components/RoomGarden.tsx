import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { AppText as Text } from '@/components/ui/AppText';
import { Momo } from '@/components/ui/Momo';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoActionSheet } from '@/components/ui/MemoActionSheet';
import { MemoButton } from '@/components/ui/MemoPage';
import { ChevronRight } from '@/core/icons/lucide';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import type { MemoryItemReviewProgress } from '@/features/practice-attempts/types/practiceAttempt.types';
import { gardenPreview, plantStage, type roomGrowth } from '../utils/roomGrowth';

export function WordPlant({ item, size = 30 }: { item: MemoryItemReviewProgress; size?: number }) {
  const stage = plantStage(item);
  const bloom = stage === 'flower';
  const bud = stage === 'bud';
  return <Svg width={size} height={size} viewBox="0 0 48 48" accessible={false}>
    <Ellipse cx={24} cy={43} rx={16} ry={4} fill="#BCCB7B" />
    <Path d="M24 42 Q21 31 25 16" stroke="#247B5E" strokeWidth={4} fill="none" />
    <Path d="M24 38 Q7 37 5 22 Q21 21 24 38" fill="#58BE7B" stroke="#247B5E" strokeWidth={2} />
    <Path d="M24 32 Q26 19 42 20 Q39 34 24 32" fill="#95D55D" stroke="#247B5E" strokeWidth={2} />
    {bloom ? <>
      {[0, 72, 144, 216, 288].map(angle => <Ellipse key={angle} cx={25} cy={7} rx={6} ry={6}
        transform={'rotate(' + angle + ' 25 14)'} fill="#FF9EB2" stroke="#AD4462" strokeWidth={1.4} />)}
      <Circle cx={25} cy={14} r={6} fill="#FFE071" />
    </> : bud ? <>
      <Path d="M24 21 Q11 14 25 3 Q38 15 24 21" fill="#FFBC61" stroke="#B66131" strokeWidth={2} />
      {item.remainingRecalls <= 2 && <Path d="M25 21 Q12 22 12 8 Q23 10 25 21" fill="#FF9EB2" stroke="#AD4462" strokeWidth={1.6} />}
      {item.remainingRecalls === 1 && <Path d="M25 21 Q38 22 38 8 Q27 10 25 21" fill="#FF9EB2" stroke="#AD4462" strokeWidth={1.6} />}
    </>
      : <Path d="M24 23 Q13 18 18 9 Q29 13 24 23" fill="#86CC58" stroke="#247B5E" strokeWidth={2} />}
  </Svg>;
}

const useStyles = createThemedStyles(() => ({}));

export function RoomGarden({ growth, selected, hidden, onToggle, answer }: {
  growth: ReturnType<typeof roomGrowth>; selected: string; hidden: boolean; onToggle: () => void;
  answer: string;
}) {
  const { language } = useTranslation('palace');
  const { theme } = useStyles();
  const [hint, setHint] = useState(false);
  const [details, setDetails] = useState(false);
  const zh = language === 'zh';
  const item = growth.byId.get(selected);
  if (!item) return null;
  const items = Array.from(growth.byId.values());
  const stage = plantStage(item);
  const ready = stage === 'flower';
  const chars = Array.from(answer.trim());
  const clue = chars.length > 1 ? (zh ? '开头是 ' : 'Starts with ') + chars[0] + '…'
    : zh ? '只有一个字' : 'Just one character';
  const garden = zh ? '记忆花园' : 'Memory garden';
  const message = item.needsRelearning ? (zh ? '先独立回想一次，帮它重新生长。' : 'Recall it without a hint to help it grow again.')
    : ready ? (item.isDue ? (zh ? '该给花浇水啦！' : 'Time to water this flower!') : zh ? '你让这个词开花了！' : 'You grew a flower!')
    : item.remainingRecalls === 1 ? (zh ? '再按时答对一次就开花了！' : 'One more scheduled recall to bloom!')
    : zh ? '再按时答对 ' + item.remainingRecalls + ' 次就开花了' : item.remainingRecalls + ' scheduled recalls to bloom';
  const title = hidden ? (hint ? clue : zh ? '这里藏着哪个词？' : 'Which word goes here?') : garden;
  const preview = gardenPreview(items);
  const complete = preview.title === 'fullBloom';
  const badge = complete ? (zh ? '满园花开' : 'Full bloom')
    : preview.title === 'firstBloom' ? (zh ? '初绽' : 'First bloom') : preview.title === 'gardener' ? (zh ? '含苞待放' : 'Budding gardener') : (zh ? '播种者' : 'Seed planter');
  return <>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: appSpacing.xs,
      paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.xs, borderRadius: appRadii.control,
      backgroundColor: complete && !hidden ? theme.sunTint : theme.mintTint }}>
      <Pressable accessibilityRole="button" onPress={() => hidden ? setHint(!hint) : setDetails(true)}
        style={{ minHeight: 48, flexGrow: 1, flexBasis: '55%', flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs }}>
        <Momo size={42} mood={hidden ? (hint ? 'encourage' : 'curious') : complete ? 'excited' : 'hello'} />
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite">
          <Text style={[appTextStyles.figmaLabel, { color: theme.ink }]}>{title}</Text>
          {hidden && <Text style={[appTextStyles.figmaCaption, { color: theme.violetDeep }]}>
            {hint ? (zh ? '收起提示' : 'Hide hint') : (zh ? '问问 Momo' : 'Momo’s hint')}
          </Text>}
        </View>
        {!hidden && <ChevronRight size={appIconSizes.large} color={theme.violetDeep} />}
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onToggle} style={{ minHeight: 44, justifyContent: 'center',
        paddingHorizontal: appSpacing.sm, borderRadius: appRadii.pill, backgroundColor: theme.paper, flexGrow: 1, flexBasis: '35%' }}>
        <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep, textAlign: 'center' }]}>
          {hidden ? (zh ? '揭晓' : 'Reveal') : (zh ? '藏起词语' : 'Hide words')}
        </Text>
      </Pressable>
    </View>
    {details && <MemoActionSheet title={garden} onClose={() => setDetails(false)}>
      <View style={{ backgroundColor: theme.sunTint, borderRadius: appRadii.card, padding: appSpacing.md,
        flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm }}>
        <Momo size={82} mood={complete ? 'excited' : 'hello'} />
        <View style={{ flex: 1 }}>
          <Text style={[appTextStyles.figmaCaption, { color: theme.violetDeep }]}>{zh ? '本组花园称号' : 'YOUR GARDEN TITLE'}</Text>
          <Text style={[appTextStyles.figmaHeading, { color: theme.ink }]}>{badge}</Text>
        </View>
      </View>
      <Text style={[appTextStyles.figmaBody, { color: theme.inkSoft }]}>{zh
        ? '每个词都是一株植物。按计划独立答对，幼苗就会长出花苞，最终开花。'
        : 'Each word grows from a sprout to a bud, then a flower. Recall it on schedule without hints to help it grow.'}</Text>
      <GardenStrip preview={preview} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.md }}>
        <WordPlant item={item} size={52} />
        <View style={{ flex: 1 }}>
          <Text style={[appTextStyles.figmaHeading, { color: theme.ink }]}>{answer}</Text>
          <Text style={[appTextStyles.figmaBody, { color: theme.inkSoft }]}>{message}</Text>
        </View>
      </View>
      <MemoButton label={zh ? '和 Momo 玩藏词' : 'Hide words with Momo'} onPress={() => { setDetails(false); onToggle(); }} />
    </MemoActionSheet>}
  </>;
}

export function GardenStrip({ preview }: { preview: ReturnType<typeof gardenPreview> }) {
  const { theme } = useStyles();
  const { language } = useTranslation('palace');
  const zh = language === 'zh';
  const { groups } = preview;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: appSpacing.sm }}>
    {groups.map(({ stage, count, item }) => {
      const name = stage === 'flower' ? (zh ? '已开花' : 'In bloom') : stage === 'bud'
        ? (zh ? '成长中' : 'Growing') : (zh ? '刚种下' : 'Planted');
      return <View key={stage} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs }}>
        <WordPlant item={item} />
        <Text style={[appTextStyles.figmaLabel, { color: theme.violetDeep }]}>{name} · {count}</Text>
      </View>;
    })}
  </View>;
}
