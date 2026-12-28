import { CourseCover } from './CourseCover';
import { appIconSizes } from '@/theme/designSystem';
import { AppText as Text } from '@/components/ui/AppText';
import { useState } from 'react';
import { AppBottomSheet } from '@/components/AppBottomSheet';
import { View } from 'react-native';
import type { ReactNode } from 'react';
import Ionicons from '@/core/icons/ionicons';
import AnimatedPressable from '@/components/AnimatedPressable';
import type { StudyLibraryItem } from '../utils/educationStudyLibrary';
import { useEducationGuidedCourseProgress } from '../hooks/useEducationPracticeItems';
import { useEducationCopy } from '../i18n';
import { useLearningActivity } from '../hooks/useLearningActivity';
import { LearningProgress, learningThemeFor, useLearningCopy } from './LearningUi';
import { LearningIconButton } from './LearningIconButton';
import { usePersonalLibraryStyles } from './personalStudyLibraryStyles';

type CardProps = { item: StudyLibraryItem; grid: boolean; onPress: () => void; onRemove: () => void; onStart?: () => void };
type ContentProps = Omit<CardProps, 'item' | 'onRemove'> & {
  onRemove?: () => void; onLongPress?: () => void; accessibilityLabel?: string; accessibilityHint?: string; description?: string;
  title: string; source: string; metadata: string; mark: string; draft?: boolean;
  status?: string; complete?: boolean; action: string; removeLabel: string;
  progress?: { solved: number; total: number };
  coverArtwork?: ReactNode; menuIcon?: 'trash-outline' | 'ellipsis-horizontal'; coverIcon?: 'book-outline' | 'business-outline' | 'keypad-outline';
};

export function LearningLibraryCard(props: CardProps) {
  const copy = useEducationCopy();
  const { zh } = useLearningCopy();
  const activity = useLearningActivity();
  if (props.item.source === 'saved') return <SavedLibraryCard {...props} item={props.item} />;
  const course = props.item.course;
  const draft = !course.readyToLearn;
  const started = activity.data?.some(item => item.source === 'personal' && item.courseId === course.id);
  const language = course.languageCode?.startsWith('zh') ? (zh ? '中文' : 'Chinese')
    : course.languageCode?.startsWith('en') ? 'English' : course.languageCode === 'ms' ? 'Bahasa Melayu' : course.languageCode;
  const mark = course.languageCode?.startsWith('zh') ? '字' : course.languageCode?.startsWith('en') ? 'Aa' : course.languageCode === 'ms' ? 'BM' : '＋';
  return <LearningLibraryCardSurface {...props} title={course.title}
    coverArtwork={<CourseCover title={course.title} path={course.coverImagePath} wide size={props.grid ? 96 : 76} />}
    source={copy.learningLibraryCreatedSource}
    metadata={`${copy.learningLibraryCardCount(course.studyItemCount)}${language ? ` · ${language}` : ''}`} mark={mark} draft={draft}
    status={draft ? copy.learningLibraryDraft : copy.learningLibraryReady} complete={!draft}
    action={draft ? copy.personalCourseContinueEditing : started ? copy.personalCourseContinueLearning : copy.personalCourseStartLearning}
    removeLabel={copy.learningLibraryDeleteCourse(course.title)} />;
}

function SavedLibraryCard(props: CardProps & { item: Extract<StudyLibraryItem, { source: 'saved' }> }) {
  const ui = useLearningCopy(); const { theme } = usePersonalLibraryStyles();
  const copy = useEducationCopy();
  const course = props.item.course; const progress = useEducationGuidedCourseProgress(course.id);
  const lessons = progress.data?.lessons;
  const completed = !!lessons?.length && lessons.every(lesson => lesson.isComplete);
  const started = lessons?.some(lesson => lesson.isStarted);
  const subject = learningThemeFor(course.title, theme, course.subjectCode);
  const status = progress.isLoading ? copy.learningLibraryLoadingProgress : progress.isError ? copy.learningLibraryProgressUnavailable
    : completed ? ui.done : started ? ui.underway : ui.notStarted;
  return <LearningLibraryCardSurface {...props} title={course.title}
    coverArtwork={<CourseCover title={course.title} path={course.coverImagePath} wide size={props.grid ? 96 : 76} />}
    source={copy.learningLibrarySavedSource(course.authorDisplayName)}
    metadata={`${copy.learningLibraryQuestionCount(course.questionCount)} · ${copy.learningLibraryPracticeCount(course.assessmentCount)}`}
    mark={subject.key === 'other' ? copy.learningLibraryOtherSubject : ui[subject.key]} status={status} complete={completed}
    progress={progress.isSuccess ? { solved: lessons?.reduce((n, lesson) => n + lesson.questionsSolved, 0) ?? 0, total: lessons?.reduce((n, lesson) => n + lesson.questionCount, 0) ?? course.questionCount } : undefined}
    action={completed ? copy.learningLibraryRepeat : started ? copy.personalCourseContinueLearning : copy.learningLibraryExplore}
    removeLabel={copy.learningLibraryRemoveSaved(course.title)} />;
}

export function LearningLibraryCardSurface({ grid, title, source, metadata, mark, draft, status, complete, progress, action, removeLabel, onPress, onRemove, onStart, onLongPress, accessibilityLabel, accessibilityHint, description, coverArtwork, menuIcon = 'trash-outline', coverIcon = 'book-outline' }: ContentProps) {
  const { styles: s, theme } = usePersonalLibraryStyles();
  const [menuOpen, setMenuOpen] = useState(false);
  const copy = useEducationCopy();
  const openActions = () => menuIcon === 'ellipsis-horizontal' ? onRemove?.() : setMenuOpen(true);
  const statusColor = complete ? theme.successText : draft ? theme.violetDeep : theme.inkSoft;
  return <View style={s.libraryCardContainer}>
    <AnimatedPressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} accessibilityHint={accessibilityHint ?? (onRemove ? copy.learningLibraryManageHint : undefined)} delayLongPress={400} onLongPress={onLongPress ?? (onRemove ? openActions : undefined)} onPress={onPress} style={[s.card, s.libraryCard, grid && s.gridCard]}>
      <View style={[s.cardMain, s.libraryMain, grid ? s.gridMain : s.listMain]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.cover, draft && s.coverDraft, grid && s.gridCover, !!coverArtwork && { padding: 0, overflow: 'hidden', backgroundColor: theme.paper, width: grid ? '100%' : 76 }]}>
          {coverArtwork ?? <><Ionicons name={draft ? 'create-outline' : coverIcon} size={23} color={draft || grid ? theme.violetDeep : theme.onAccent} />
          <Text numberOfLines={1} style={[s.coverLanguage, (draft || grid) && s.coverDraftLanguage]}>{mark}</Text></>}
        </View>
        <View style={[s.libraryCopy, grid && s.gridCopy]}>
          <Text numberOfLines={3} style={[s.title, grid && s.gridTitle]}>{title}</Text>
          {description ? <Text numberOfLines={3} style={s.small}>{description}</Text> : null}
          {source ? <Text numberOfLines={2} style={[s.small, grid && s.gridSource]}>{source}</Text> : null}
          <Text style={[s.small, grid && s.gridMetadata]}>{metadata}</Text>
        </View>
      </View>
      {status || progress ? <View style={[s.cardFooter, grid && s.gridFooter]}>
        <View style={s.libraryProgress}>
          {status ? <View style={[s.status, !complete && s.draftStatus, s.libraryStatus]}>
            <Ionicons name={draft ? 'pencil-outline' : complete ? 'checkmark-circle-outline' : 'ellipse-outline'} size={appIconSizes.tinyPlus} color={statusColor} />
            <Text style={[s.statusText, { color: statusColor, flexShrink: 1 }]}>{status}</Text>
          </View> : null}
          {progress ? <View style={s.libraryProgress}><Text style={s.small}>{progress.solved}/{progress.total}</Text><LearningProgress value={progress.solved} total={progress.total} height={6} /></View> : null}
        </View>

      </View> : null}
    </AnimatedPressable>
    {onRemove ? <View style={s.libraryRemove}><LearningIconButton variant="plain" icon="ellipsis-horizontal" label={copy.learningLibraryManageTitle(title)} onPress={openActions} /></View> : null}
    <AppBottomSheet visible={menuOpen} onClose={() => setMenuOpen(false)}>
      <Text style={s.title}>{title}</Text>
      {onStart ? <AnimatedPressable accessibilityRole="button" onPress={() => { setMenuOpen(false); onStart(); }} style={[s.row, { minHeight: 48 }]}><Ionicons name={draft ? 'create-outline' : 'play-outline'} size={appIconSizes.xlargePlus} color={theme.violetDeep} /><Text style={s.action}>{action}</Text></AnimatedPressable> : null}
      <AnimatedPressable accessibilityRole="button" onPress={() => { setMenuOpen(false); onRemove?.(); }} style={[s.row, { minHeight: 48 }]}><Ionicons name="trash-outline" size={appIconSizes.xlargePlus} color={theme.berryDeep} /><Text style={[s.small, { color: theme.berryDeep }]}>{removeLabel}</Text></AnimatedPressable>
    </AppBottomSheet>
  </View>;
}
