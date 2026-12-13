import Svg, { Circle, Path } from 'react-native-svg';

export function MemoAchievementBadge({ earned, size = 88 }: { earned: boolean; size?: number }) {
  return <Svg viewBox="0 0 120 130" width={size} height={size * 130 / 120} accessible={false} aria-hidden>
    <Path d="M34 91l-9 32 35-13 35 13-9-32" fill={earned ? '#E8A93F' : '#AEB9B7'} />
    <Circle cx={60} cy={58} r={48} fill={earned ? '#F4C95D' : '#D7DFDD'} stroke="#FFFFFF" strokeWidth={7} />
    <Path d="M60 27l9 18 20 3-15 14 4 20-18-10-18 10 4-20-15-14 20-3z" fill="#FFFFFF" />
    {earned ? <Path d="M52 62l6 6 13-14" stroke="#15998F" strokeWidth={5} fill="none" strokeLinecap="round" />
      : <Path d="M54 57h12v10H54z M56 57v-4a4 4 0 0 1 8 0v4" stroke="#526863" strokeWidth={3} fill="none" strokeLinejoin="round" />}
  </Svg>;
}
