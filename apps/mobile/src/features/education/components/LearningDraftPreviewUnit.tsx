import { CourseCover } from './CourseCover';
import { MemoVocabularyArt } from './MemoVocabularyArt';
import { AppText as Text } from '@/components/ui/AppText';
import { appSpacing } from '@/theme/designSystem';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import AnimatedPressable from '@/components/AnimatedPressable';
import { LearningIconButton } from './LearningIconButton';
import { useDraftStyles } from './learningDraftStyles';
import { useEducationCopy } from '../i18n';
import type { DraftUnit } from '../utils/educationDraftEditor';

export function LearningDraftPreviewUnit({ position, language, unit, index, count, onEdit, onMove, onDrag }: {
  position: { group: number; lesson: number }; language: string; unit: DraftUnit; index: number; count: number; onEdit: () => void; onMove: (from: number, to: number) => void; onDrag: (active: boolean) => void;
}) {
  const { styles: s, theme } = useDraftStyles();
  const copy = useEducationCopy();
  const filledMeaningCount = unit.words.filter(word => word.meaning?.trim()).length;
  const height = useSharedValue(120);
  const y = useSharedValue(0);
  const active = useSharedValue(false);
  const drag = Gesture.Pan().activateAfterLongPress(300).onStart(() => { active.value = true; runOnJS(onDrag)(true); })
    .onUpdate(event => { y.value = event.translationY; })
    .onEnd(event => { const to = Math.max(0, Math.min(count - 1, index + Math.round(event.translationY / (height.value + 14)))); runOnJS(onMove)(index, to); })
    .onFinalize(() => { y.value = 0; active.value = false; runOnJS(onDrag)(false); });
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], zIndex: active.value ? 10 : 0, opacity: active.value ? .9 : 1 }));
  return <GestureDetector gesture={drag}>
    <Animated.View onLayout={event => { height.value = event.nativeEvent.layout.height; }} style={[s.card, style]}>
      <View style={s.row}>
        <AnimatedPressable accessibilityRole="button" accessibilityLabel={copy.draftPreviewEditUnit} onPress={onEdit} style={{ flex: 1, minWidth: 0, gap: appSpacing.xs, minHeight: 48 }}>
          <Text style={[s.body, { color: theme.violetDeep }]}>{`${copy.draftPreviewUnit(position.group)} · ${copy.draftLessonNumber(position.lesson)} · ${unit.words.length} ${copy.draftPreviewCards}`}</Text>
          <Text numberOfLines={1} style={s.heading}>{unit.title || copy.draftPreviewUnit(position.group)}</Text>
          {unit.words.slice(0, 3).map(word => <View key={word.id} style={s.row}>
            {word.imagePath ? <CourseCover title={word.text} path={word.imagePath} size={34} /> :
              <MemoVocabularyArt word={word.text} language={language} size={34} />}
            <Text numberOfLines={1} style={[s.body, { flexShrink: 1 }]}>{word.text}</Text>
            {word.meaning ? <Text numberOfLines={1} style={[s.small, { flex: 1 }]}>{word.meaning}</Text> : null}
          </View>)}
          {filledMeaningCount < unit.words.length ? <Text style={s.small}>{copy.draftPreviewEntriesWithMeanings(filledMeaningCount, unit.words.length)}</Text> : null}
        </AnimatedPressable>
        <LearningIconButton icon="create-outline" label={copy.draftPreviewEditStudyContent} onPress={onEdit} />
        {count > 1 ? <><LearningIconButton icon="chevron-up" variant="plain" label={copy.draftPreviewMoveUnitUp} disabled={index === 0} onPress={() => onMove(index, index - 1)} />
        <LearningIconButton icon="chevron-down" variant="plain" label={copy.draftPreviewMoveUnitDown} disabled={index === count - 1} onPress={() => onMove(index, index + 1)} /></> : null}
      </View>
    </Animated.View>
  </GestureDetector>;
}
