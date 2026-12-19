import { View } from 'react-native';
import { Check } from '@/core/icons/lucide';
import { appIconSizes, appRadii, appSpacing } from '@/theme/designSystem';
import { CourseCover } from './CourseCover';
import { MemoVocabularyArt, vocabularyArtwork } from './MemoVocabularyArt';
import { useLearningStyles } from './LearningUi';
import { coverPath } from '../utils/courseCover';

export type ArtworkWord = { primary: string; imagePath?: string | null; languageCode?: string | null };

const scenes = ['garden', 'kitchen', 'classroom', 'castle', 'office', 'bedroom', 'memory-room'] as const;

export function CourseArtwork({ title, words = [], index, complete, lesson = false }: {
  title: string; words?: readonly ArtworkWord[]; index: number; complete?: boolean; lesson?: boolean;
}) {
  const { theme } = useLearningStyles();
  const size = lesson ? 48 : 58;
  const photo = words.find(word => word.imagePath);
  const illustrated = words.filter(word => vocabularyArtwork(word.primary, word.languageCode));
  const word = illustrated[(lesson ? index + 1 : index) % Math.max(1, illustrated.length)];
  const tone = [theme.mintTint, theme.goldStatTint, theme.skyTint, theme.peachTint][index % 4];
  return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center',
    borderRadius: appRadii.r15, backgroundColor: tone }}>
    {!photo && word ? <MemoVocabularyArt word={word.primary} language={word.languageCode} size={size} />
      : <CourseCover title={title} path={photo?.imagePath ?? (lesson ? coverPath(scenes[index % scenes.length]) : undefined)} size={size} />}
    {complete && <View style={{ position: 'absolute', bottom: -3, right: -3, padding: appSpacing.xs,
      borderRadius: appRadii.filterChip, backgroundColor: theme.violetDeep, borderWidth: 2, borderColor: theme.paper }}>
      <Check size={appIconSizes.tinyPlus} color={theme.onAccent} />
    </View>}
  </View>;
}
