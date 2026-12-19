import { useIsFocused } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import { QueryNotice } from '@/components/ui/QueryNotice';
import { useMemoryReviewProgress } from '@/features/practice-attempts/hooks/usePracticeAttempts';
import { gardenPreview } from '@/features/palace-scenes/utils/roomGrowth';
import { GardenStrip } from '@/features/palace-scenes/components/RoomGarden';
import { LearningArrival, useLearningStyles } from './LearningUi';

export function GardenResult({ memorySetId }: { memorySetId: string }) {
  const focused = useIsFocused();
  const progress = useMemoryReviewProgress(focused ? memorySetId : '');
  const { theme } = useLearningStyles();
  if (!focused) return null;
  if (progress.isError || progress.isPaused) return <QueryNotice sources={[progress]} requireFresh />;
  // Wait for the post-save schedule instead of briefly showing the previous stage.
  if (!progress.isFetchedAfterMount) return <View style={{ height: 30, justifyContent: 'center' }}>
    <ActivityIndicator color={theme.violetDeep} />
  </View>;
  if (!progress.data?.items.length) return null;
  return <LearningArrival><GardenStrip preview={gardenPreview(progress.data.items)} /></LearningArrival>;
}
