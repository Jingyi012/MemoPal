import { courseProgressPercent } from '../utils/courseLessonProgress';
import { starterRoomName } from '@/features/palace-scenes/utils/roomAssociation';
import { lessonSkills } from './LessonSkills';
import { CourseLessonRow } from './CourseLessonRow';
import { CourseMemories } from './MemoImportedMemory';
import { CourseCover } from './CourseCover';
import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow, MemoStatus } from '@/components/ui/MemoPage';
import type { Activity, Room } from '@/features/onboarding/types/guestStarter.types';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { MemoHero } from '@/components/ui/MemoHero';
import { BookOpen, Check, CircleHelp, DoorOpen, Gamepad2 } from '@/core/icons/lucide';
import { StyleSheet, View } from 'react-native';
import type { EducationGuidedCourseProgress, EducationGuidedLessonProgress, EducationPublicCourseDetail } from '../types/educationPractice.types';
import { courseAudienceLabels } from '../utils/educationCourseAudience';
import { mapCourseAssessments } from '../utils/educationCourseUnits';
import { useLearningCopy, useLearningStyles } from './LearningUi';
import { useEducationCopy } from '../i18n';
import { MemoVocabularyArt, vocabularyArtwork } from './MemoVocabularyArt';
import { MemoCourseSummary } from './MemoCourseSummary';
import { MemoCourseMap } from './MemoCourseMap';

type Course = EducationPublicCourseDetail;
type Assessment = Course['assessments'][number];
type LessonStarterPractice = {
  activities: readonly Activity[];
  starterRoom?: { room: Room };
};

export function MemoCourseOverview({ course, progress, recommendedId, readingLessonId, opening, expandedUnit, onToggleUnit, onLesson, onMemory }: {
  course: Course;
  progress?: EducationGuidedCourseProgress;
  recommendedId?: string;
  expandedUnit?: string;
  readingLessonId?: string;
  opening: boolean;
  onToggleUnit: (id: string) => void;
  onLesson: (id: string) => void;
  onMemory: (id: string) => void;
}) {
  const { zh } = useLearningCopy();
  const copy = useEducationCopy();
  const { theme: palette } = useLearningStyles();
  const { units, unassigned: otherLessons, byAssessment } = mapCourseAssessments(course, progress?.lessons ?? []);
  const count = course.objectives.reduce((total, objective) => total + objective.studyItems.length, 0);
  const audience = courseAudienceLabels(course, zh).join(' · ');
  const courseDescription = course.description?.trim();
  const renderAssessment = ({ id, title }: Assessment, number?: number, embedded = false) => <CourseLessonRow embedded={embedded} number={number} key={id} title={title}
    words={byAssessment.get(id)?.objectives.flatMap(({ objectiveId }) =>
      course.objectives.find(objective => objective.id === objectiveId)?.studyItems ?? [])}
    started={id === readingLessonId || byAssessment.get(id)?.isStarted} complete={!!byAssessment.get(id)?.isComplete} disabled={!progress || opening} onPress={() => onLesson(id)} />;
  return <>
    <MemoCourseSummary title={course.title} coverImagePath={course.coverImagePath} eyebrow={audience.toUpperCase()} description={courseDescription} stats={[
      { label: units.length === 1 ? copy.courseUnitStat : copy.courseUnitsStat, value: units.length },
      { label: count === 1 ? copy.courseStudyCardStat : copy.courseStudyCardsStat, value: count },
      { label: copy.courseProgressStat, value: courseProgressPercent(course.assessments.map(item => item.id), progress?.lessons) },
    ]} />
    <MemoCourseMap expandedUnit={expandedUnit} onToggleUnit={units.length === 1 ? undefined : onToggleUnit} units={units.map(unit => {
      const complete = unit.assessments.length > 0 && unit.assessments.every(({ id }) => byAssessment.get(id)?.isComplete);
      const cards = unit.objectives.reduce((total, objective) => total + objective.studyItems.length, 0);
      return { id: unit.id, title: unit.title, complete,
        nextStep: unit.assessments.findIndex(item => item.id === recommendedId && !byAssessment.get(item.id)?.isComplete) + 1 || undefined,
        steps: unit.assessments.map(({ id }) => !!byAssessment.get(id)?.isComplete), words: unit.objectives.flatMap(item => item.studyItems), summary: copy.courseUnitSummary(complete, unit.assessments.length, cards), content: <>
        {unit.assessments.map((item, i) => renderAssessment(item, i + 1, true))}
        <CourseMemories embedded sources={course.memorySources?.filter(source => unit.objectives.some(objective => objective.id === source.objectiveId))} />
        {unit.objectives.map(({ id, recommendedMemorySet: memory }) => memory && !course.memorySources?.some(source => source.objectiveId === id) ? <MemoMenuRow embedded key={id} title={memory.title} subtitle={copy.courseMemoryPractice} icon={DoorOpen} tone={palette.skyTint} onPress={() => onMemory(memory.id)} /> : null)}
        {!unit.assessments.length ? unit.objectives.flatMap(objective => objective.studyItems.map(item => <View key={`${objective.id}:${item.id}`} style={[styles.item, { backgroundColor: palette.paper }]}><Text style={[appTextStyles.figmaLabel, { color: palette.ink }]}>{item.primary}</Text>{item.secondary ? <Text style={[appTextStyles.figmaBody, { color: palette.inkSoft }]}>{item.secondary}</Text> : null}</View>)) : null}
      </> };
    })} />
    {otherLessons.map((item, i) => renderAssessment(item, otherLessons.length > 1 ? i + 1 : undefined))}
    <CourseMemories sources={course.memorySources?.filter(source => !units.some(unit => unit.objectives.some(objective => objective.id === source.objectiveId)))} />
    {!units.length && !otherLessons.length ? <MemoStatus message={copy.courseNoPublishedLessons} /> : null}
  </>;
}

export function MemoLessonPreview({ course, assessment, lesson, starterPractice, integratedGames = false, ready, pending, onStart, onMemory }: {
  course: Course;
  assessment: Assessment;
  lesson?: EducationGuidedLessonProgress;
  starterPractice?: LessonStarterPractice;
  integratedGames?: boolean;
  ready: boolean;
  pending: boolean;
  onStart: () => void;
  onMemory: (id: string) => void;
}) {
  const copy = useEducationCopy();
  const objectives = course.objectives.filter(({ id }) => lesson?.objectives.some(({ objectiveId }) => objectiveId === id));
  const cards = objectives.flatMap((objective) => objective.studyItems.map((item) => ({ ...item, key: `${objective.id}:${item.id}` })));
  const memory = objectives.find((objective) => objective.recommendedMemorySet)?.recommendedMemorySet;
  const roomName = starterPractice?.starterRoom ? starterRoomName(starterPractice.starterRoom.room, copy.locale === 'zh-CN' ? 'zh' : 'en') : undefined;
  const title = starterPractice ? copy.lessonUsefulWords(cards.length)
    : cards.length ? copy.lessonDiscoverPractice : copy.lessonGetReady;
  let description: string = copy.lessonWorkAtPace;
  if (lesson?.isComplete) description = copy.lessonRepeatComplete;
  else if (lesson?.isStarted) description = copy.lessonResumePractice;
  else if (integratedGames) description = copy.lessonWordJourney;
  else if (roomName) description = copy.lessonExploreRoom;
  else if (starterPractice) description = copy.lessonExploreAndQuestions;
  else if (cards.length) description = copy.lessonExploreCards;
  return <MemoLessonPreviewContent courseTitle={course.title} coverImagePath={course.coverImagePath} cards={cards} title={title} description={description} activities={starterPractice?.activities}
    roomName={roomName} integratedGames={integratedGames} questionCount={assessment.questionCount}
    started={!!lesson?.isStarted} complete={!!lesson?.isComplete} solved={lesson?.questionsSolved ?? 0}
    memory={memory} ready={ready} pending={pending} onStart={onStart} onMemory={onMemory} />;
}

export function MemoLessonPreviewContent({ actionLabel, courseTitle, coverImagePath, cards, title, description, activities, roomName, integratedGames, questionCount, started, complete, solved, memory, ready, pending, onStart, onMemory, note }: {
  actionLabel?: string; courseTitle: string; coverImagePath?: string | null;
  cards: readonly { key: string; imagePath?: string | null; primary: string; languageCode: string | null }[];
  title: string; description: string; activities?: readonly Activity[]; roomName?: string; integratedGames: boolean;
  questionCount: number; started: boolean; complete: boolean; solved: number;
  memory?: { id: string; title: string } | null; ready: boolean; pending: boolean; note?: string;
  onStart: () => void; onMemory?: (id: string) => void;
}) {
  const { zh } = useLearningCopy();
  const copy = useEducationCopy();
  const { theme: palette } = useLearningStyles();
  return <>
    <MemoHero colors={palette.coursePreviewGradient} style={styles.preview}>
      {!cards.slice(0, 5).some(item => item.imagePath || vocabularyArtwork(item.primary, item.languageCode)) ?
        <CourseCover title={courseTitle} path={coverImagePath} size={108} /> : null}
      {cards.length ? <View style={styles.previewWords}>{cards.slice(0, 5).map((item) => {
        const illustrated = Boolean(item.imagePath || vocabularyArtwork(item.primary, item.languageCode));
        return <View style={illustrated ? styles.illustratedWord : styles.word} key={item.key} accessible={illustrated}
          accessibilityRole={illustrated ? 'image' : undefined} accessibilityLabel={illustrated ? item.primary : undefined}>
          {item.imagePath ? <CourseCover title={item.primary} path={item.imagePath} size={74} /> : illustrated ? <MemoVocabularyArt word={item.primary} language={item.languageCode} size={74} />
            : <Text numberOfLines={2} style={[styles.previewWord, { backgroundColor: palette.paper, color: palette.ink }]}>{item.primary}</Text>}
        </View>;
      })}</View> : <BookOpen color={palette.violetDeep} size={54} />}
    </MemoHero>
    <View style={styles.previewCopy}>
      <Text accessibilityRole="header" style={[styles.previewTitle, { color: palette.ink }]}>{title}</Text>
      <Text style={[styles.previewDescription, { color: palette.inkSoft }]}>{description}</Text>
    </View>
    <View style={[styles.details, { backgroundColor: palette.paper }]}>
      {activities?.length ? <View style={styles.detail}>
        <Gamepad2 size={appIconSizes.xlargePlus} color={palette.violetDeep} />
        <Text style={[styles.detailText, { color: palette.ink }]}>{lessonSkills(activities, zh, !!cards.length)}</Text>
      </View> : cards.length ? <View style={styles.detail}>
        <BookOpen size={appIconSizes.xlargePlus} color={palette.violetDeep} />
        <Text style={[styles.detailText, { color: palette.ink }]}>{copy.lessonStudyCards(cards.length)}</Text>
      </View> : null}
      {!integratedGames ? <View style={styles.detail}>
        <CircleHelp size={appIconSizes.xlargePlus} color={palette.violetDeep} />
        <Text style={[styles.detailText, { color: palette.ink }]}>{copy.lessonQuestions(questionCount)}</Text>
      </View> : null}
      {roomName ? <View style={styles.detail}>
        <DoorOpen size={appIconSizes.xlargePlus} color={palette.violetDeep} />
        <Text style={[styles.detailText, { color: palette.ink }]}>{roomName}</Text>
      </View> : null}
      {started && solved > 0 ? <View style={styles.detail}>
        <Check size={appIconSizes.xlargePlus} color={palette.violetDeep} />
        <Text style={[styles.detailText, { color: palette.ink }]}>{copy.lessonSolvedQuestions(solved)}</Text>
      </View> : null}
    </View>
    {note ? <Text style={[styles.previewDescription, { color: palette.inkSoft }]}>{note}</Text> : null}
    {memory && onMemory ? <MemoMenuRow icon={DoorOpen} tone={palette.skyTint} title={memory.title} subtitle={copy.lessonMemoryPractice} onPress={() => onMemory(memory.id)} /> : null}
    <View style={styles.previewAction}>
      <MemoButton disabled={!ready || pending} label={pending ? copy.lessonOpening : actionLabel ?? (complete ? copy.lessonPracticeAgain : started ? copy.lessonResume : copy.lessonStart)} onPress={onStart} />
    </View>
  </>;
}

const styles = StyleSheet.create({
  item: { padding: appSpacing.md, gap: appSpacing.xs, borderRadius: appRadii.largeControl },
  preview: { gap: appSpacing.md, minHeight: 190, padding: appSpacing.xl, alignItems: 'center', justifyContent: 'center' },
  previewWords: { width: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', rowGap: appSpacing.tight },
  illustratedWord: { marginHorizontal: -6 },
  word: { minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: appSpacing.fine, maxWidth: '48%' },
  previewWord: { ...appTextStyles.figmaLabel, textAlign: 'center', paddingHorizontal: appSpacing.compact, paddingVertical: appSpacing.sm, borderRadius: appRadii.filterChip },
  previewCopy: { gap: appSpacing.smTight, marginVertical: appSpacing.xs },
  previewTitle: { ...appTextStyles.lessonTitle },
  previewDescription: { ...appTextStyles.figmaBody, textAlign: 'center' },
  details: { padding: appSpacing.lgTight, gap: appSpacing.sm, borderRadius: appRadii.card },
  detail: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.compact },
  detailText: { ...appTextStyles.labelStrong, fontFamily: appTextStyles.figmaTab.fontFamily, flex: 1 },
  previewAction: { marginTop: appSpacing.sm },
});
