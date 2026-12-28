import { View } from 'react-native';
import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appShadows, appSpacing, appTextStyles } from '@/theme/designSystem';
import { useLearningCopy, useLearningStyles } from './LearningUi';
import { MemoVocabularyArt, vocabularyArtwork } from './MemoVocabularyArt';
import { CourseCover } from './CourseCover';

type Word = { text: string; imagePath?: string | null };
const examples = ['banana', 'fox', 'rocket'].map(text => ({ text }));

export function CourseWordStrip({ words, language, title }: { words: readonly Word[]; language: string; title?: string }) {
  const { zh } = useLearningCopy();
  const { theme } = useLearningStyles();
  const count = words.length;
  const illustrated = words.length > 50 ? [] : words.filter(word => word.imagePath || vocabularyArtwork(word.text, language));
  const shown: readonly Word[] = count ? illustrated.slice(0, 3) : examples;
  const headline = count ? (zh ? `${count} 个词` : `${count} ${count === 1 ? 'word' : 'words'}`) : (zh ? '今天学什么？' : 'What will you learn?');
  const detail = count > 50 ? (zh ? '每门课程最多 50 个词' : 'Up to 50 words per course') : count ? (zh ? `${illustrated.length} 个已有配图` : `${illustrated.length} illustrated`) : (zh ? '输入词语，自动配图' : 'Type words to find pictures');
  return <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.mintTint,
    padding: appSpacing.lg, gap: appSpacing.sm, borderRadius: appRadii.card }}>
    <View style={{ flex: 1, gap: appSpacing.xs }}>
      <Text numberOfLines={2} style={[appTextStyles.figmaHeading, { color: theme.ink }]}>{title || headline}</Text>
      <Text style={[appTextStyles.figmaBody, { color: theme.violetDeep }]}>{title && count ? headline + ' · ' : ''}{detail}</Text>
    </View>
    {shown.map((word, index) => <View key={index} style={{ ...appShadows.insetCard, backgroundColor: theme.paper,
      width: 50, height: 58, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control,
      marginLeft: index ? -16 : 0, transform: [{ rotate: ['-9deg', '0deg', '9deg'][index] }] }}>
      {word.imagePath ? <CourseCover title={word.text} path={word.imagePath} size={42} /> :
        <MemoVocabularyArt word={word.text} language={count ? language : 'en'} size={42} />}
    </View>)}
  </View>;
}
