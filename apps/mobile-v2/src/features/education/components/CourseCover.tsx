import { MemoVocabularyArt } from './MemoVocabularyArt';
import { wordPictureKey } from '../utils/wordPicture';
import { PreviewImage } from '@/components/ui/PreviewImage';
import { Momo } from '@/components/ui/Momo';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { defaultCover } from '../utils/courseCover';

export function CourseCover({ title, path, size = 68, wide = false, fallback }: { fallback?: ReactNode; title: string; path?: string | null; size?: number; wide?: boolean }) {
  const image = path || defaultCover(title);
  const firstWord = title.includes(' · ') ? title.split(' · ')[0].trim() : '';
  const illustration = firstWord && wordPictureKey(firstWord) ? <MemoVocabularyArt word={firstWord} size={size * 0.9} /> : null;
  const photo = !image.startsWith('/assets/journey/words/');
  const radius = Math.round(size * 0.23);
  return <View accessible={false} style={{ width: wide ? '100%' : size, height: size, borderRadius: radius, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFCF' }}>
    {illustration && !path ? illustration :
      <PreviewImage fallback={fallback ?? illustration ?? <Momo mood="curious" size={size} />} key={image} accessible={false} imageUrl={image}
      style={{ width: photo ? '100%' : size * 0.9, height: photo ? size : size * 0.9 }}
      contentFit={photo ? 'cover' : 'contain'} />}
  </View>;
}
