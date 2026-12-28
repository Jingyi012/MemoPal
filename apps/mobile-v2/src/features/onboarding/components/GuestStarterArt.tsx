import { WordPicture } from '@/features/education/components/WordPicture';
import { CourseCover } from '@/features/education/components/CourseCover';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoVocabularyArt, vocabularyArtwork } from '@/features/education/components/MemoVocabularyArt';
import {appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { guestStarterWordImages } from '../assets/starterImages';
import type { Word } from '../types/guestStarter.types';

export function GuestWordArt({ word, language, size, fallback, showFallback = true }: {
  word: Word; language: string; size: number; showFallback?: boolean; fallback?: ReactNode;
}) {
  const { theme } = useStyles();
  const [imageFailed, setImageFailed] = useState(false);
  if (word.image?.startsWith('/content/course-cover/')) return <CourseCover path={word.image} title={word.name} size={size} />;
  return <WordPicture name={word.name} id={word.id} size={size}>
    <LegacyArt {...{word,language,size,fallback,showFallback,theme,imageFailed,setImageFailed}} />
  </WordPicture>;
}

function LegacyArt({ word, language, size, fallback, showFallback, theme, imageFailed, setImageFailed }: {
  word: Word; language: string; size: number; fallback?: ReactNode; showFallback:boolean;
  theme:ReturnType<typeof useStyles>['theme']; imageFailed:boolean; setImageFailed:(failed:boolean)=>void;
}) {
  const art = vocabularyArtwork(word.id, language) ? word.id : word.name;
  if (vocabularyArtwork(art, language)) return <MemoVocabularyArt word={art} language={language} size={size} />;
  const image = word.image ? guestStarterWordImages[word.image] : undefined;
  if (image && !imageFailed) {
    return <Image source={image} resizeMode="contain" style={{ width: size, height: size * 0.875 }} onError={() => setImageFailed(true)} accessible={false} />;
  }
  if (fallback) return fallback;
  return showFallback ? <View style={[styles.fallback, { maxWidth: size }]}>
    <Text style={[appTextStyles.figmaLabel, { color: theme.ink }]}>{word.name}</Text>
  </View> : null;
}

const styles = StyleSheet.create({
  fallback: { padding: appSpacing.sm, alignItems: 'center' },
});

const useStyles = createThemedStyles(theme => ({ theme }));
