import { MemoVocabularyArt } from './MemoVocabularyArt';
import { wordPictureKey } from '../utils/wordPicture';
import { AppImage } from '@/components/AppImage';
import { Momo } from '@/components/ui/Momo';
import { useState } from 'react';
import { View } from 'react-native';
import { defaultCover } from '../utils/courseCover';

export function CourseCover({ title, path, size = 68, wide = false }: { title: string; path?: string | null; size?: number; wide?: boolean }) {
  const image = path || defaultCover(title);
  const [failed, setFailed] = useState('');
  const firstWord = !path && title.includes(' · ') ? title.split(' · ')[0].trim() : '';
  const illustrated = firstWord && wordPictureKey(firstWord);
  const photo = !image.startsWith('/assets/journey/words/');
  const radius = Math.round(size * 0.23);
  return <View accessible={false} style={{ width: wide ? '100%' : size, height: size, borderRadius: radius, overflow: 'hidden',
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFFCF' }}>
    {illustrated ? <MemoVocabularyArt word={firstWord} size={size * 0.9} /> :
      failed === image ? <Momo mood="curious" size={size} /> : <AppImage key={image} accessible={false} imageUrl={image}
      style={{ width: photo ? '100%' : size * 0.9, height: photo ? size : size * 0.9 }}
      contentFit={photo ? 'cover' : 'contain'} onError={() => setFailed(image)} />}
  </View>;
}
