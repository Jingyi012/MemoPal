import { useState } from 'react';
import { View } from 'react-native';
import { MemoButton, MemoStatus } from '@/components/ui/MemoPage';
import { AppText } from '@/components/ui/AppText';
import { useMemorySetMutations } from '@/features/memory-sets/hooks/useMemorySets';
import type { MemorySet } from '@/features/memory-sets/types/memorySet.types';
import { usePalaceScenes } from '@/features/palace-scenes/hooks/usePalaceScenes';
import { getPalaceLocusName, getPalaceSceneName } from '@/features/palace-scenes/utils/palaceLocalization';
import { appSpacing } from '@/theme/designSystem';
import { replaceRoomLocations } from '../utils/replaceRoomLocations';

export function RoomLocationRepair({ memory, language, reload }: { memory: MemorySet; language: string; reload: () => void }) {
  const zh = language === 'zh';
  const rooms = usePalaceScenes();
  const { updateMemorySet } = useMemorySetMutations();
  const [roomId, setRoomId] = useState('');
  const [selections, setSelections] = useState<Record<string, string>>({});
  const bindings = memory.techniquePlan?.palaceBindings ?? [];
  const room = rooms.data?.find(scene => scene.id === roomId);
  const request = room && replaceRoomLocations(memory, room, selections);
  return <View style={{ gap: appSpacing.sm }}>
    <AppText>{zh ? '选择房间，再为原有联想选择位置。' : 'Choose a room and a location for each saved association.'}</AppText>
    {rooms.isError ? <MemoStatus message={zh ? '无法加载房间。' : 'Could not load rooms.'} retry={() => void rooms.refetch()} /> : null}
    {rooms.data?.filter(scene => scene.loci.length >= bindings.length).map(scene =>
      <MemoButton key={scene.id} secondary={roomId !== scene.id} label={getPalaceSceneName(scene, language)}
        onPress={() => { setRoomId(scene.id); setSelections({}); }} />)}
    {room && bindings.map(binding => {
      const item = memory.items.find(entry => entry.id === binding.memoryItemId);
      if (!item) return <AppText key={binding.id}>{binding.associationText}</AppText>;
      const selected = selections[item.position] ?? (room.id === memory.techniquePlan?.palaceSceneId ? binding.locusId : '');
      return <View key={binding.id} style={{ gap: appSpacing.xs }}>
        <AppText>{item.answer} · {binding.associationText}</AppText>
        {room.loci.map(locus => <MemoButton key={locus.id} secondary={selected !== locus.id}
          label={getPalaceLocusName(locus, language)} onPress={() => setSelections(current => ({ ...current, [item.position]: locus.id }))} />)}
      </View>;
    })}
    {updateMemorySet.isError ? <MemoStatus message={zh ? '保存失败。请重新加载并检查位置。' : 'Could not save. Reload and check the locations.'} retry={reload} /> : null}
    {room ? <MemoButton label={zh ? '保存房间位置' : 'Save room locations'} disabled={!request || updateMemorySet.isPending}
      onPress={() => request && updateMemorySet.mutate({ memorySetId: memory.id, request })} /> : null}
  </View>;
}
