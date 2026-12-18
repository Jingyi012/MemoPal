import { appSpacing, appRadii, appIconSizes } from '@/theme/designSystem';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { BookOpen, Crown, Flame, LockKeyhole, Sparkles, Star, Trophy, Zap } from '@/core/icons/lucide';
import { PreviewImage } from '@/components/ui/PreviewImage';
import type { Milestone } from '../../shared/types/milestone';

const designs = {
  first: [Star, '#087E74', '#67DBBD', '#E7FFF3'],
  level: [Crown, '#995117', '#FFC557', '#FFF5C8'],
  lessons_completed: [Trophy, '#3756A3', '#85BEFF', '#EBF7FF'],
  words_learned: [BookOpen, '#277746', '#92D36C', '#F3FFDA'],
  streak_days: [Flame, '#B94331', '#FF9076', '#FFF1D5'],
  longest_streak: [Sparkles, '#73469E', '#CA9DFA', '#FBEEFF'],
  xp: [Zap, '#26508B', '#60C8ED', '#DEFAFF'],
} as const;

export function MemoAchievementBadge({ earned, size = 88, milestone }: {
  earned: boolean; size?: number; milestone?: Pick<Milestone, 'key' | 'conditionType' | 'imagePath'>;
}) {
  const type = milestone?.conditionType;
  const kind = !type || milestone?.key === 'first_recall' ? 'first'
    : type === 'total_xp' || type === 'xp_earned' ? 'xp' : type;
  const [Icon, ink, color, light] = designs[kind] ?? designs.first;
  const shape = kind === 'level' || kind === 'lessons_completed'
    ? 'M50 6 L89 20 V49 Q89 74 50 93 Q11 74 11 49 V20 Z'
    : kind === 'words_learned' || kind === 'xp'
      ? 'M50 5 L89 27 V71 L50 93 L11 71 V27 Z'
      : 'M50 6 A43 43 0 1 1 49.9 6Z';
  const medal = <>
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Path d={shape} transform="translate(0 4)" fill={ink} />
      <Path d={shape} fill={color} stroke={ink} strokeWidth={2} />
      <Circle cx={50} cy={48} r={32} fill={light} stroke="white" strokeWidth={3} />
      <Path d="M15 22l3 7 7 3-7 3-3 7-3-7-7-3 7-3z M82 6l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" fill="#FFDF75" stroke={ink} strokeWidth={1.4} />
    </Svg>
    <View style={{ position: 'absolute', top: size * 0.28 }}>
      <Icon color={ink} fill={color} size={size * 0.4} strokeWidth={2} />
    </View>
  </>;
  return <View accessible={false} style={{ width: size, height: size, alignItems: 'center' }}>
    <View style={{ alignItems: 'center', opacity: earned ? 1 : 0.58 }}>
      {milestone?.imagePath ? <PreviewImage key={milestone.imagePath} imageUrl={milestone.imagePath} style={{ width: size, height: size }}
        contentFit="contain" accessible={false} fallback={medal} /> : medal}
    </View>
    {!earned && <View style={{ position: 'absolute', bottom: 0, right: 0, padding: appSpacing.tight, borderRadius: appRadii.largeControl, backgroundColor: '#28444B', borderWidth: 2, borderColor: '#FFFFFF' }}>
      <LockKeyhole color="white" size={appIconSizes.small} />
    </View>}
  </View>;
}
