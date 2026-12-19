import { createContext, useContext, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthProvider';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { Image } from 'react-native';
import { momoPortraitForLevel, momoReactionForLevel } from '@/features/avatars/momoPortraits';

const MomoLevel = createContext(1);

export function MomoLevelProvider({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const { user: current } = useCurrentUser(!!user && !isLoading);
  const level = user && current?.id === user.id ? current.level : user?.level;
  return <MomoLevel.Provider value={level ?? 1}>{children}</MomoLevel.Provider>;
}

export function useMomoLevel() {
  return useContext(MomoLevel);
}

export function Momo({ size, mood = 'happy', level: earnedLevel }: {
  size: number;
  level?: number;
  mood?: 'happy' | 'curious' | 'excited' | 'correct' | 'encourage' | 'hello';
}) {
  const currentLevel = useMomoLevel();
  const level = earnedLevel ?? currentLevel;
  const source = mood === 'happy'
    ? momoPortraitForLevel(level)
    : momoReactionForLevel(level, mood === 'curious' ? 'think' : mood === 'excited' ? 'celebrate' : mood);
  return <Image source={source} resizeMode="contain" style={{ width: size, height: size }} accessible={false} />;
}
