import { AppText as Text } from '@/components/ui/AppText';
import { MemoButton, MemoMenuRow, MemoStatus } from '@/components/ui/MemoPage';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoRoomCard } from '@/features/palace-scenes/components/MemoRoomCard';
import { usePalaceScenes } from '@/features/palace-scenes/hooks/usePalaceScenes';
import type { PalaceScene } from '@/features/palace-scenes/types/palaceScene.types';
import { getAvailablePalaceScenes, sceneFitsPalaceItems } from '@/features/palace-scenes/utils/palaceCapacity';
import { getPalaceSceneName } from '@/features/palace-scenes/utils/palaceLocalization';
import { roomQualifier } from '@/features/palace-scenes/utils/roomQualifier';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useRouter } from 'expo-router';
import { Check, Plus } from '@/core/icons/lucide';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { selectedWordRoom } from '../utils/wordRoomPlacement';

export function MemoWordRoomPicker({ count, saving, initialRoomId, memoryFolderId, onCreateRoom, onSelectionChange, allowSkip = true, onSave }: {
  count: number;
  saving: boolean;
  initialRoomId?: string;
  memoryFolderId?: string;
  onCreateRoom?: () => void;
  onSelectionChange?: () => void;
  allowSkip?: boolean;
  onSave: (room?: { id: string; name: string }) => void;
}) {
  const { theme, styles } = useStyles();
  const router = useRouter();
  const scenes = usePalaceScenes();
  const profile = useCurrentUser();
  const { language, t } = useTranslation('palace');
  const zh = language === 'zh';
  const [selection, setSelection] = useState(initialRoomId);
  useEffect(() => { if (initialRoomId) setSelection(initialRoomId); }, [initialRoomId]);
  const [showAll, setShowAll] = useState(false);
  const [imageAttempt, setImageAttempt] = useState(0);
  const imageAttemptRef = useRef(0);
  const [failedImages, setFailedImages] = useState<Set<string>>(() => new Set());
  const available = profile.user ? getAvailablePalaceScenes(scenes.data ?? [], !!profile.user.isPremium, profile.user.level)
    .filter(scene => (scene.isTemplate ? scene.status === 'published' : scene.status !== 'archived') && sceneFitsPalaceItems(scene, count)) : [];
  const rooms = [...available.filter(scene => !scene.isTemplate), ...available.filter(scene => scene.isTemplate)];
  const selected = selectedWordRoom(rooms, selection);
  const previewRooms = selected && !rooms.slice(0, 2).includes(selected) ? [selected, rooms[0]] : rooms.slice(0, 2);
  const visible = showAll ? rooms : previewRooms;
  const roomName = (scene: PalaceScene) => getPalaceSceneName(scene, language);
  const loading = scenes.isLoading || profile.isLoading;
  return <>
    {loading ? <MemoStatus loading message={zh ? '正在加载记忆房间…' : 'Loading memory rooms…'} /> : scenes.isError ?
      <MemoStatus message={zh ? '无法加载记忆房间。' : 'Memory rooms could not load.'} retry={() => void scenes.refetch()} /> : !profile.user ?
        <MemoStatus message={zh ? '无法加载你的账号信息。' : 'Your account information could not be loaded.'} retry={() => void profile.refetch()} /> : !rooms.length ?
        <MemoStatus message={zh ? `请选择或创建至少有 ${count} 个地标的房间。` : `Choose or create a room with at least ${count} landmarks.`} /> : selection && !selected ?
          <MemoStatus message={zh ? '之前选择的房间不可用或地标不足，请选择其他房间。' : 'The selected room is unavailable or has too few landmarks. Choose another room.'} /> : null}
    {visible.map(scene => {
      const qualifier = roomQualifier(scene, (scenes.data ?? []).filter(item => item.isTemplate ? item.status === 'published' : item.status !== 'archived'), language);
      const places = zh ? `${scene.loci.length} 个地标${selected?.id === scene.id ? ' · 已选择' : ''}` : `${scene.loci.length} landmarks${selected?.id === scene.id ? ' · Selected' : ''}`;
      return <MemoRoomCard key={scene.id} scene={scene} name={roomName(scene)} horizontal
        detail={`${t(qualifier.key, { number: qualifier.number ?? 0 })} · ${places}`}
        imageAttempt={imageAttempt}
        onImageFailure={attempt => { if (attempt === imageAttemptRef.current) setFailedImages(current => new Set(current).add(scene.id)); }}
        onImageLoad={attempt => { if (attempt === imageAttemptRef.current) setFailedImages(current => {
          if (!current.has(scene.id)) return current;
          const next = new Set(current); next.delete(scene.id); return next;
        }); }}
        selected={selected?.id === scene.id} disabled={saving} onPress={() => { if (!saving) { setSelection(scene.id); onSelectionChange?.(); } }} />;
    })}
    {visible.some(scene => failedImages.has(scene.id) && (scene.imageSource != null || !!scene.imageUrl?.trim())) ? <MemoStatus
      message={t('roomImageUnavailable')} retry={() => { imageAttemptRef.current++; setFailedImages(new Set()); setImageAttempt(imageAttemptRef.current); }} /> : null}
    {rooms.length > 2 ? <MemoButton secondary disabled={saving} label={showAll ? (zh ? '收起房间' : 'Show Fewer Rooms') : (zh ? '查看更多房间' : 'Show More Rooms')} onPress={() => setShowAll(!showAll)} /> : null}
    <MemoMenuRow icon={Plus} disabled={saving} title={zh ? '创建新房间' : 'Create a New Room'} subtitle={zh ? '从可用模板中选择' : 'Choose from available templates'} onPress={() => {
      if (!saving) {
        if (onCreateRoom) onCreateRoom();
        else router.push({ pathname: '/palaces/create-room', params: { fromWordList: '1', ...(memoryFolderId ? { memoryFolderId } : {}) } });
      }
    }} />
    {selected ? <View style={styles.note}>
      <Check color={theme.violetDeep} size={appIconSizes.xlarge} />
      <Text style={styles.noteText}>{zh ? `本课需要 ${count} 个地标。房间中的现有记忆会保留。` : `This lesson uses ${count} ${count === 1 ? 'landmark' : 'landmarks'}. Your existing memories stay in this room.`}</Text>
    </View> : null}
    <MemoButton label={saving ? (zh ? '保存中…' : 'Saving…') : (zh ? '继续' : 'Continue')} disabled={saving || loading || !selected} onPress={() => {
      if (selected) onSave({ id: selected.id, name: roomName(selected) });
    }} />
    {allowSkip ? <MemoButton secondary disabled={saving} label={zh ? '暂不选择房间' : 'Save Without a Room'} onPress={() => onSave()} /> : null}
  </>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  note: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smPlus, padding: appSpacing.mdPlus, borderRadius: appRadii.largeControl, backgroundColor: theme.mintTint },
  noteText: { ...appTextStyles.bodyStrong, color: theme.ink, flex: 1 },
}));
