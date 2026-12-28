import { Redirect, useLocalSearchParams } from 'expo-router';

/** Keep old links usable while routing their memories into the course experience. */
export default function LegacyMemoryRedirect() {
  const { memorySetId } = useLocalSearchParams<{ memorySetId?: string | string[] }>();
  const id = Array.isArray(memorySetId) ? memorySetId[0] : memorySetId;
  return id ? <Redirect href={{ pathname: '/education/memory/[memorySetId]', params: { memorySetId: id } }} /> : <Redirect href="/(tabs)/memory" />;
}
