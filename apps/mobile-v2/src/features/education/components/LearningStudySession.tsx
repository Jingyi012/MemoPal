import AnimatedPressable from '@/components/AnimatedPressable';
import { AppText as Text } from '@/components/ui/AppText';
import { CompanionActor } from '@/features/profile/companion/CompanionActor';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import Ionicons from '@/core/icons/ionicons';
import { ScrollView, View } from 'react-native';
import { LearningStudyContentCard, isWordStudyCard } from './LearningStudyContentCard';
import { LearningStudyIllustration } from './LearningStudyIllustration';
import { LearningStudyNavigator } from './LearningStudyNavigator';
import { LearningArrival, LearningButton, LearningProgress, useLearningCopy, useLearningStyles } from './LearningUi';
import type { EducationPublicCourseDetail } from '../types/educationPractice.types';

type StudyObjective = EducationPublicCourseDetail['objectives'][number];
export type LearningReadingPosition = { position: number; finished: boolean };

/** Local page position is reading navigation, never a server mastery or score update. */
export function LearningStudySession({ objective, onFinish, onMemory, practiceTitle, practiceQuestionCount, finishLabel, alternateFinish, reading, onReadingChange }: {
  objective: StudyObjective;
  onFinish: () => void;
  onMemory: (id: string) => void;
  practiceTitle?: string;
  practiceQuestionCount?: number;
  finishLabel?: string;
  alternateFinish?: { label: string; onPress: () => void };
  reading: LearningReadingPosition;
  onReadingChange: (reading: LearningReadingPosition) => void;
}) {
  const { styles, theme } = useLearningStyles();
  const copy = useLearningCopy();
  const { user } = useCurrentUser();
  const { position, finished } = reading;
  const items = [...objective.studyItems].sort((left, right) => left.position - right.position);
  const index = Math.min(position, Math.max(0, items.length - 1));
  const item = items[index];
  const lastItem = index === items.length - 1;
  const memory = objective.recommendedMemorySet;
  const summary = finished || !item;
  const wordCard = !!item && isWordStudyCard(item);
  const cardsOnly = practiceQuestionCount === 0;

  const summaryHeading = items.length ? copy.studyComplete : copy.studyPracticeAhead;
  const summaryNextStep = getSummaryNextStep(copy, cardsOnly, practiceQuestionCount);
  const summaryTitle = getSummaryTitle(copy, cardsOnly, item !== undefined);
  const summaryBody = getSummaryBody(copy, cardsOnly, item !== undefined);
  const practiceLabels = getPracticeLabels(copy, practiceQuestionCount);
  const primaryLabel = getPrimaryActionLabel({
    summary,
    lastItem,
    cardsOnly,
    finishLabel,
    hasPracticeTitle: !!practiceTitle,
    copy,
  });

  const advance = () => {
    if (summary) {
      onFinish();
      return;
    }
    onReadingChange({ position: lastItem ? index : index + 1, finished: lastItem });
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        key={summary ? 'summary' : item.id}
        contentContainerStyle={[styles.content, { paddingTop: appSpacing.xs, gap: appSpacing.lgPlus, flexGrow: 1 }]}
      >
        {summary ? (
          <View style={{ gap: appSpacing.sm }}>
            <View style={{ flexDirection: 'row', gap: appSpacing.tight }}>
              {[...items.map(entry => entry.id), ...(cardsOnly ? [] : ['practice'])].map((key, step) => (
                <View
                  key={key}
                  style={{
                    flex: 1,
                    height: 8,
                    borderRadius: appRadii.pill,
                    backgroundColor: step < items.length ? theme.violetDeep : theme.line,
                  }}
                />
              ))}
            </View>
            <View style={[styles.row, { justifyContent: 'space-between', flexWrap: 'wrap' }]}>
              <Text style={[styles.small, { color: theme.violetDeep }]}>{summaryHeading}</Text>
              <Text style={styles.small}>{summaryNextStep}</Text>
            </View>
          </View>
        ) : (
          <View style={{ gap: appSpacing.compact }}>
            <View style={[styles.row, { justifyContent: 'space-between', gap: appSpacing.compact }]}>
              <Text numberOfLines={2} style={[styles.heading, { flex: 1, fontSize: appTextStyles.cardTitle.fontSize }]}>
                {objective.title}
              </Text>
              <View style={{ borderRadius: appRadii.control, backgroundColor: theme.violetTint, paddingHorizontal: appSpacing.compact, paddingVertical: appSpacing.tight }}>
                <Text style={[styles.small, { color: theme.violetDeep }]}>{`${index + 1} / ${items.length}`}</Text>
              </View>
            </View>
            <LearningProgress value={index + 1} total={items.length} />
          </View>
        )}

        {summary ? (
          <LearningArrival style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: appSpacing.lg, paddingVertical: appSpacing.xxlPlus }}>
            <View style={{ alignItems: 'center', width: '100%', maxWidth: 320 }}>
              <View style={{ alignSelf: 'flex-end', maxWidth: '85%', borderWidth: 1.5, borderColor: theme.line, backgroundColor: theme.paper, borderRadius: appRadii.control, borderBottomLeftRadius: appRadii.r4, paddingHorizontal: appSpacing.comfortable, paddingVertical: appSpacing.smPlus }}>
                <Text style={[styles.small, { color: theme.violetDeep }]}>{copy.studyTakeYourTime}</Text>
              </View>
              <CompanionActor stage={user?.level ?? 1} size={160} cue={{ action: 'think', sequence: 0 }} />
            </View>
            <Text accessibilityRole="header" style={[styles.title, { textAlign: 'center' }]}>
              {summaryTitle}
            </Text>
            <Text style={[styles.body, { textAlign: 'center' }]}>{summaryBody}</Text>
            {practiceTitle ? (
              <View style={[styles.row, { flexWrap: 'wrap', justifyContent: 'center', gap: appSpacing.sm }]}>
                {practiceLabels.map(label => (
                  <View key={label} style={{ paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.fine, borderRadius: appRadii.pill, backgroundColor: theme.violetTint }}>
                    <Text style={[styles.small, { color: theme.violetDeep }]}>{label}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </LearningArrival>
        ) : (
          <LearningArrival style={{ gap: appSpacing.comfortable, flexGrow: 1 }}>
            <LearningStudyContentCard key={`content-${item.id}`} item={item} />
            <LearningStudyIllustration key={`illustration-${item.id}`} code={item.illustrationCode} label={item.primary} />
            {wordCard ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, paddingHorizontal: appSpacing.xs }}>
                <CompanionActor stage={user?.level ?? 1} size={68} cue={{ action: 'think', sequence: 0 }} />
                <View style={{ flex: 1, gap: appSpacing.microPlus }}>
                  <Text style={styles.small}>{copy.studyMomoTip}</Text>
                  <Text style={[styles.small, { color: theme.violetDeep }]}>{copy.studyReadAloudHint}</Text>
                </View>
              </View>
            ) : null}
          </LearningArrival>
        )}

        {!summary && items.length > 1 ? (
          <LearningStudyNavigator
            items={items}
            index={index}
            onSelect={nextPosition => onReadingChange({ position: nextPosition, finished: false })}
          />
        ) : null}
        {summary && memory ? (
          <AnimatedPressable
            accessibilityRole="button"
            onPress={() => onMemory(memory.id)}
            style={[styles.card, { flexDirection: 'row', alignItems: 'center', gap: appSpacing.md }]}
          >
            <Ionicons name="sparkles-outline" size={26} color={theme.violetDeep} />
            <View style={{ flex: 1, gap: appSpacing.fine }}>
              <Text style={styles.heading}>{copy.studyMemoryOptional}</Text>
              <Text style={styles.body}>{memory.title}</Text>
              <Text style={styles.small}>{copy.studyTryLater}</Text>
            </View>
            <Ionicons name="chevron-forward" size={appIconSizes.xlarge} color={theme.violetDeep} />
          </AnimatedPressable>
        ) : null}
      </ScrollView>

      <View style={[styles.dock, { flexDirection: summary ? 'column' : 'row', alignItems: 'stretch', gap: appSpacing.md }]}>
        {summary && alternateFinish ? (
          <LearningButton secondary label={alternateFinish.label} onPress={alternateFinish.onPress} />
        ) : null}
        {summary && items.length ? (
          <LearningButton secondary label={copy.studyReviewCards} onPress={() => onReadingChange({ position: 0, finished: false })} />
        ) : null}
        {!summary && index > 0 ? (
          <View style={{ flex: 1, minWidth: 0 }}>
            <LearningButton secondary label={copy.studyPreviousIdea} onPress={() => onReadingChange({ position: index - 1, finished: false })} />
          </View>
        ) : null}
        <View style={{ flex: summary ? undefined : 1, minWidth: 0 }}>
          <LearningButton label={primaryLabel} onPress={advance} />
        </View>
      </View>
    </View>
  );
}

type LearningCopy = ReturnType<typeof useLearningCopy>;

function getSummaryNextStep(copy: LearningCopy, cardsOnly: boolean, questionCount?: number) {
  if (cardsOnly) return copy.studyReviewAnytime;
  if (questionCount !== undefined) return copy.studyPracticeCount(questionCount);
  return copy.studyNextPractice;
}

function getSummaryTitle(copy: LearningCopy, cardsOnly: boolean, hasItem: boolean) {
  if (cardsOnly) return copy.studySetComplete;
  if (hasItem) return copy.studyYourTurn;
  return copy.studyContentPreparing;
}

function getSummaryBody(copy: LearningCopy, cardsOnly: boolean, hasItem: boolean) {
  if (cardsOnly) return copy.studyComeBackAnytime;
  if (hasItem) return copy.studyRecallPrompt;
  return copy.studyReturnPath;
}

function getPracticeLabels(copy: LearningCopy, questionCount?: number) {
  if (questionCount === undefined) return [copy.studySelfPractice];
  return [
    copy.studyQuestionChip(questionCount),
    copy.studyDurationChip(Math.ceil(questionCount * 0.75)),
    copy.studySelfPractice,
  ];
}

function getPrimaryActionLabel({ summary, lastItem, cardsOnly, finishLabel, hasPracticeTitle, copy }: {
  summary: boolean;
  lastItem: boolean;
  cardsOnly: boolean;
  finishLabel?: string;
  hasPracticeTitle: boolean;
  copy: LearningCopy;
}) {
  if (summary) {
    if (finishLabel) return finishLabel;
    return hasPracticeTitle ? copy.studyStartPractice : copy.studyBackToPath;
  }
  if (!lastItem) return copy.studyNextIdea;
  return cardsOnly ? copy.studyFinishReading : copy.studyReadyToTry;
}
