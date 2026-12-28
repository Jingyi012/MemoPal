import { WordPicture, useWordPictures } from './WordPicture';
import { spokenPrompt, promptLocale } from '@/features/onboarding/utils/spokenWord';
import { useLearningCopy } from './LearningUi';
import { CourseCover } from './CourseCover';
import { BackButton } from '@/components/ui/HeaderIconButton';
import { AppButton } from '@/components/ui/AppButton';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow } from '@/components/ui/MemoPage';
import { Momo } from '@/components/ui/Momo';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appRadii, appSpacing, appLayout, appTextStyles} from '@/theme/designSystem';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, BookOpen, DoorOpen } from '@/core/icons/lucide';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { EducationPublicCourseDetail } from '../types/educationPractice.types';
import { LearningReadAloud } from './LearningReadAloud';
import type { LearningReadingPosition } from './LearningStudySession';
import { LearningStudyIllustration } from './LearningStudyIllustration';
import { useEducationCopy } from '../i18n';
import { MemoVocabularyArt, vocabularyArtwork } from './MemoVocabularyArt';

export function MemoLessonDiscovery({ objective, reading, onReadingChange, finishLabel, starterLesson = false, onFinish, onClose, onMemory, alternateAction }: {
  objective: EducationPublicCourseDetail['objectives'][number];
  reading: LearningReadingPosition;
  onReadingChange: (next: LearningReadingPosition) => void;
  finishLabel?: string;
  starterLesson?: boolean;
  onFinish: () => void;
  onClose: () => void;
  onMemory?: (id: string) => void;
  alternateAction?: { label: string; onPress: () => void };
}) {
  const { styles: appearance } = useStyles();
  const { styles, theme } = appearance;
  const copy = useEducationCopy();
  const { zh } = useLearningCopy();
  const { height, width } = useWindowDimensions();
  const items = [...objective.studyItems].sort((a, b) => a.position - b.position);
  const index = Math.min(Math.max(0, reading.position), items.length - 1);
  const item = items[index];
  const voice = item && promptLocale(item.primary, item.languageCode);
  const summary = (!starterLesson && reading.finished) || !item;
  const lastCard = index === items.length - 1;
  const memory = objective.recommendedMemorySet;
  const position = summary ? items.length : index + 1;
  const progress = starterLesson ? copy.learningDiscoveryProgress(position, items.length) : `${position}/${items.length}`;
  const next = () => {
    if (summary) onFinish();
    else if (lastCard) {
      onReadingChange({ position: index, finished: true });
      if (starterLesson) onFinish();
    } else onReadingChange({ position: index + 1, finished: false });
  };
  const practiceLabel = finishLabel ?? copy.learningDiscoveryStartPractice;
  const actionLabel = summary || (lastCard && starterLesson) ? practiceLabel
    : lastCard ? copy.learningDiscoveryContinuePractice
      : item.kind === 'LanguageItem' || item.kind === 'VocabularyPair' ? copy.learningDiscoveryNextWord : copy.learningDiscoveryNextIdea;
  const languageCard = item && (item.kind === 'LanguageItem' || item.kind === 'VocabularyPair');
  const findPicture = useWordPictures();
  const picture = item && findPicture(item.primary, item.id);
  const hasArt = item?.imagePath || picture || (picture !== null && item && vocabularyArtwork(item.primary, item.languageCode));
  return <View style={styles.page}>
    <View style={styles.top}>
      <BackButton accessibilityLabel={copy.learningDiscoveryCloseCards} onPress={onClose} />
      <View style={styles.progress} accessibilityRole="progressbar" accessibilityLabel={copy.learningDiscoveryProgressLabel} accessibilityValue={{ text: progress }}>
        <View style={[styles.fill, { width: `${items.length ? position / items.length * 100 : 0}%` }]} />
      </View>
      <Text style={styles.progressLabel}>{progress}</Text>
      {index > 0 || reading.finished ? <AppButton variant="tertiary" size="compact" label={zh ? '重新开始' : 'Start again'}
        onPress={() => onReadingChange({ position: 0, finished: false })} /> : null}
    </View>
    <ScrollView key={summary ? 'summary' : item.id} contentContainerStyle={styles.content}>
      {summary ? <>
        <View style={styles.summary}>
          <Momo size={130} mood="excited" />
          <Text accessibilityRole="header" style={styles.heading}>{copy.learningDiscoveryReady}</Text>
          <Text style={styles.body}>{objective.title}</Text>
        </View>
        {items.length ? <MemoMenuRow icon={BookOpen} title={copy.learningStudyReviewCards} onPress={() => onReadingChange({ position: 0, finished: false })} /> : null}
        {alternateAction ? <MemoMenuRow icon={DoorOpen} title={alternateAction.label} onPress={alternateAction.onPress} /> : null}
      </> : <>
        <Text style={styles.kicker}>{item.kind === 'LanguageItem' || item.kind === 'VocabularyPair' ? copy.learningDiscoveryWord : copy.learningDiscoveryIdea}</Text>
        <View style={[styles.card, starterLesson && styles.starterCard]}>
          {hasArt || (languageCard && !item.illustrationCode) ? <LinearGradient colors={[theme.welcomeGradientEnd, theme.heroHalo]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={[styles.art, !hasArt && { minHeight: Math.min(315, Math.max(180, height * 0.36)) }, starterLesson && !!hasArt && { minHeight: Math.min(373, Math.max(270, Math.round(height * 0.45))) }]}>
            <View pointerEvents="none" style={[styles.orbit, styles.outerOrbit]} />
            <View pointerEvents="none" style={[styles.orbit, styles.innerOrbit]} />
            {item.imagePath ? <CourseCover path={item.imagePath} title={item.primary} size={Math.min(220, width - 100)} /> : hasArt ? <WordPicture name={item.primary} id={item.id} size={Math.min(240,width-100)}><MemoVocabularyArt word={item.primary} language={item.languageCode} size={starterLesson ? Math.min(250, width - appLayout.pageGutter * 2 - 36) : 220} /></WordPicture> : <Momo size={124} mood={index % 2 ? 'excited' : 'curious'} />}
          </LinearGradient> : null}
          {item.illustrationCode ? <LearningStudyIllustration code={item.illustrationCode} label={item.primary} /> : null}
          <View style={styles.words}>
            <View style={styles.wordCopy}>
              <Text accessibilityRole="header" style={[styles.wordTitle, starterLesson && styles.starterWord]}>{item.primary}</Text>
              {item.phonetic ? <Text style={styles.body}>{item.phonetic}</Text> : null}
              {item.secondary && item.secondary !== item.primary ? <Text style={styles.body}>{item.secondary}</Text> : null}
            </View>
            {voice && (languageCard || item.languageCode) ? <LearningReadAloud key={item.id} autoPlay requiredPrompt text={spokenPrompt(item.primary, voice)} language={voice} memo={starterLesson} /> : null}
          </View>
          {item.extra && item.extra !== item.primary && item.extra !== item.secondary ? <Text style={styles.body}>{item.extra}</Text> : null}
        </View>
        {starterLesson && languageCard && item.languageCode ? <Text style={styles.exploreHint}>
          {copy.learningUiExploreWords}
        </Text> : null}
      </>}
      {(summary || (lastCard && starterLesson)) && memory && onMemory ? <MemoMenuRow icon={DoorOpen} title={memory.title}
        subtitle={copy.learningDiscoveryMemoryPractice} onPress={() => onMemory(memory.id)} /> : null}
    </ScrollView>
    <View style={styles.actions}>
      {!summary && index > 0 ? <AppButton variant="secondary" icon={ArrowLeft} accessibilityLabel={copy.learningDiscoveryPreviousCard}
        onPress={() => onReadingChange({ position: index - 1, finished: false })} /> : null}
      <View style={styles.primary}><MemoButton label={actionLabel} onPress={next} /></View>
    </View>
  </View>;
}

const useStyles = createThemedStyles(theme => ({
  theme,
  styles: StyleSheet.create({
    page: { flex: 1, backgroundColor: theme.sand },
    top: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, marginHorizontal: appLayout.pageGutter, paddingVertical: appSpacing.sm },
    progress: { flex: 1, height: 10, borderRadius: appRadii.small, backgroundColor: theme.line, overflow: 'hidden' },
    fill: { height: '100%', backgroundColor: theme.violet },
    progressLabel: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
    content: { padding: appLayout.pageGutter, gap: appSpacing.comfortable },
    kicker: { ...appTextStyles.eyebrow, color: theme.violetDeep, textAlign: 'center' },
    heading: { ...appTextStyles.figmaHeading, color: theme.ink, textAlign: 'center' },
    body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
    wordTitle: { ...appTextStyles.title, color: theme.ink },
    card: { padding: appSpacing.md, gap: appSpacing.md, borderRadius: appRadii.r26, backgroundColor: theme.paper },
    starterCard: { paddingTop: appSpacing.lg, paddingHorizontal: appSpacing.lgPlus, paddingBottom: appSpacing.xl, borderRadius: appRadii.r30, boxShadow: '0px 12px 36px rgba(38,60,69,0.09)' },
    starterWord: { textTransform: 'uppercase' },
    art: { overflow: 'hidden', minHeight: 340, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.r21 },
    orbit: { position: 'absolute', aspectRatio: 1, borderRadius: appRadii.pill, borderWidth: 1, borderColor: theme.mintLine },
    outerOrbit: { width: '90%', maxWidth: 280 },
    innerOrbit: { width: '65%', maxWidth: 200 },
    words: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm },
    wordCopy: { flex: 1, gap: appSpacing.xs },
    primary: { flex: 1 },
    actions: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: appLayout.pageGutter, paddingVertical: appSpacing.md, gap: appSpacing.compact },
    exploreHint: { ...appTextStyles.figmaCaption, color: theme.inkMuted, textAlign: 'center', marginTop: appSpacing.xs },
    summary: { alignItems: 'center', gap: appSpacing.sm, padding: appSpacing.xl },
  }),
}));
