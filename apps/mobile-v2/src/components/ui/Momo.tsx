import { Image } from 'react-native';
import { momoPortraitForLevel, momoReactionForLevel } from '@/features/avatars/momoPortraits';

export function Momo({ size, mood = 'happy' }: {
  size: number;
  mood?: 'happy' | 'curious' | 'excited';
}) {
  const source = mood === 'happy'
    ? momoPortraitForLevel(1)
    : momoReactionForLevel(1, mood === 'curious' ? 'think' : 'celebrate');
  return <Image source={source} resizeMode="contain" style={{ width: size, height: size }} accessible={false} />;
}
