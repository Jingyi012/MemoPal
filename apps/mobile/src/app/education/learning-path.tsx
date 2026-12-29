import { Redirect, useLocalSearchParams } from 'expo-router';

// Keep previously shared links working after consolidating the course maps.
export default function LegacyLearningPath() {
  const { courseId } = useLocalSearchParams<{ courseId?: string }>();
  return <Redirect href={courseId
    ? { pathname: '/community/education/[courseId]', params: { courseId } }
    : '/education/word-lists'} />;
}
