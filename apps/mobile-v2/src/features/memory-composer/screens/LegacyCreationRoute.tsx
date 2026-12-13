import { Redirect, useLocalSearchParams } from 'expo-router';
import MemoWordImportScreen from '@/features/education/screens/MemoWordImportScreen';
import { courseImportDestination } from '../utils/composerParams';

export default function LegacyCreationRoute() {
  const destination = courseImportDestination(useLocalSearchParams());
  if (destination.memorySetId) {
    return <Redirect href={{ pathname: '/education/import-memory', params: { memorySetId: destination.memorySetId } }} />;
  }
  return <MemoWordImportScreen initialWords={destination.initialWords} initialTitle={destination.initialTitle}
    initialRoom={destination.initialRoom} />;
}
