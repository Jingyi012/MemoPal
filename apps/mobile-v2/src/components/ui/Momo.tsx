import { Image } from 'react-native';
import { momoPortraitForLevel, momoReactionForLevel } from '@/features/avatars/momoPortraits';

export function Momo({ size, mood = 'happy', level = 1 }: {
  size: number;
  mood?: 'happy' | 'curious' | 'excited';
  level?: number;
}) {
  const source = mood === 'happy'
    ? momoPortraitForLevel(level)
    : momoReactionForLevel(level, mood === 'curious' ? 'think' : 'celebrate');
  return <Image source={source} resizeMode="contain" style={{ width: size, height: size }} accessible={false} />;
}
