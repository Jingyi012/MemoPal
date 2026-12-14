import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow } from '@/components/ui/MemoPage';
import { RotateCcw } from '@/core/icons/lucide';
import { LessonComplete } from './LessonComplete';
import { LearningResultHero } from './LearningResultHero';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useEducationCopy } from '../i18n';
import type { EducationGuidedLearningSession, GuidedStarterRoomResult } from '../types/educationPractice.types';
import { createEducationGuidedPlaylist, guidedSummaryCourseTarget } from '../utils/educationGuidedLearningFlow';
import { LearningButton, useLearningCopy, useLearningStyles } from './LearningUi';
import { useRouter } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = Readonly<{
  session: EducationGuidedLearningSession;
  classroomId?: string;
  personalCourse?: boolean;
  starterRoomResult?: GuidedStarterRoomResult;
  onExit: () => void;
  integrated?: boolean;
  onComplete?: () => void;
  onPractice: (ids: readonly string[]) => void;
  disabled: boolean;
  loading: boolean;
  onRetry: () => void;
}>;
export function EducationGuidedLearningSummary({ session, classroomId, personalCourse, starterRoomResult, onExit, onPractice, disabled, loading, onRetry, integrated, onComplete }: Props) {
  const copy = useEducationCopy(); const ui = useLearningCopy(); const { styles: s, theme } = useLearningStyles();
  const isPersonal = personalCourse || session.isPersonalCourse;
  const target = guidedSummaryCourseTarget(session.courseId, classroomId, !!isPersonal);
  const profile = useCurrentUser(); const router = useRouter(); const insets = useSafeAreaInsets();
  const savedRoom = starterRoomResult?.savedRoom;
  const wordLesson = !classroomId && !isPersonal && session.assessmentId.startsWith('public-word-');
  const repeatLesson = () => {
    if (wordLesson) {
      router.replace({ pathname: '/community/education/[courseId]', params: {
        courseId: session.courseId, lesson: session.assessmentId, resume: '1',
      } });
      return;
    }
    onPractice(session.questions.map(item => item.question.id));
  };
  const firstTry = session.questions.filter(item => item.progress.firstTryCorrect === true).length;
  const solved = session.questions.filter(item => item.progress.solved).length;
  const missed = session.questions.filter(item => item.progress.missed);
  const missedIds = missed.map(item => item.question.id);
  const titles = [...new Set(missed.map(item => item.question.objectiveTitle).filter(Boolean))];
  const unanswered = session.questions.filter(item => item.progress.attemptCount === 0).map(item => item.question.id);
  const continueIds = createEducationGuidedPlaylist(unanswered, session.nextQuestionId);
  const stars = session.isComplete ? Math.max(1, Math.round(firstTry / Math.max(1, session.questions.length) * 3)) : 0;
  if (session.isComplete && !classroomId) {
    const stats = starterRoomResult ? [
      { value: starterRoomResult.wordCount, label: copy.learningSummaryWords },
      { value: `${starterRoomResult.recallCorrect}/${starterRoomResult.recallCount}`, label: copy.learningSummaryRecall },
    ] : [
      { value: `${solved}/${session.questions.length}`, label: integrated ? copy.learningSummarySolvedOverall : copy.learningSummarySolved },
      { value: `${firstTry}/${session.questions.length}`, label: integrated ? copy.learningSummaryFirstTryOverall : copy.learningSummaryFirstTry },
    ];
    return <LessonComplete title={session.assessmentTitle} eyebrow={copy.learningSummaryComplete} onBack={onExit}
      message={starterRoomResult && !savedRoom ? (ui.zh ? '本次没有保存房间。' : 'This room wasn’t saved.')
        : disabled ? undefined : copy.learningSummaryProgressSaved}
      reward={savedRoom?.reward} stats={integrated || savedRoom?.reward ? stats : [...stats, { value: profile.user?.totalXp ?? '—', label: copy.learningSummaryTotalXp }]}
      places={starterRoomResult?.places} room={disabled ? undefined : savedRoom}
      replay={disabled ? undefined : repeatLesson}
      share={!integrated && !disabled ? { kind: 'lesson', solved, total: session.questions.length } : undefined}
      footer={disabled ? <MemoButton disabled={loading} label={loading ? copy.practiceChecking : copy.retry} onPress={onRetry} /> :
        <MemoButton label={integrated ? copy.practiceContinue : copy.learningSummaryNextLesson}
          onPress={integrated ? (onComplete ?? onExit) : () => router.dismissTo({ pathname: target.nextPath, params: { courseId: session.courseId } })} />}>
      {titles.length ? <View style={s.memoryCard}>
        <Text style={s.heading}>{ui.reinforce}</Text>
        {titles.map(title => <Text key={title} style={s.body}>{title}</Text>)}
      </View> : null}
      {!disabled && !wordLesson && missedIds.length ? <MemoMenuRow icon={RotateCcw} title={copy.guidedLessonRetryMissed} onPress={() => onPractice(missedIds)} /> : null}
    </LessonComplete>;
  }
  return <View style={s.page}>
    <ScrollView contentContainerStyle={[s.content, { paddingTop: insets.top + 16 }]}>
      <LearningResultHero title={session.isComplete ? ui.celebrate : copy.guidedLessonIncomplete} subtitle={`${session.courseTitle} · ${session.assessmentTitle}`} stars={stars} />
      <View style={s.resultStats}>
        <View style={s.resultStat}><Text style={s.resultNumber}>{solved}/{session.questions.length}</Text><Text style={s.resultLabel}>{copy.learningSummarySolved}</Text></View>
        {!integrated ? <View style={s.resultStat}><Text style={s.resultNumber}>{profile.user?.totalXp ?? '—'}</Text><Text style={s.resultLabel}>{copy.learningSummaryTotalXp}</Text></View> : null}
        <View style={s.resultStat}><Text style={s.resultNumber}>{titles.length}</Text><Text style={s.resultLabel}>{ui.reinforce}</Text></View>
      </View>
      <Text style={[s.small, { textAlign: 'center' }]}>{ui.firstTry}: {firstTry}/{session.questions.length}</Text>
      {titles.length ? <View style={[s.memoryCard, { backgroundColor: theme.berryTint, borderColor: theme.berryLine }]}><Text style={s.heading}>{ui.reinforce}</Text>{titles.map(title => <Text key={title} style={s.body}>• {title}</Text>)}</View> : null}
      {session.isComplete && missedIds.length ? <LearningButton secondary label={copy.guidedLessonRetryMissed} disabled={disabled} onPress={() => onPractice(missedIds)} /> : null}
      {session.isComplete ? <LearningButton secondary label={copy.guidedLessonRetryAll} disabled={disabled} onPress={() => onPractice(session.questions.map(item => item.question.id))} /> : null}
    </ScrollView>
    <View style={[s.dock, { paddingBottom: Math.max(16, insets.bottom) }]}>
      {disabled ? <LearningButton disabled={loading} label={loading ? copy.practiceChecking : copy.retry} loading={loading} onPress={onRetry} />
        : !session.isComplete && continueIds.length ? <LearningButton label={ui.continue} onPress={() => onPractice(continueIds)} />
          : <LearningButton label={copy.publicPracticeReturn} onPress={onExit} />}
    </View>
  </View>;
}
