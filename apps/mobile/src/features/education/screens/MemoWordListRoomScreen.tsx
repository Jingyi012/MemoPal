import { QueryNotice } from '@/components/ui/QueryNotice';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { MemoPalaceAccess } from '@/features/palace-scenes/components/MemoPalaceAccess';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { MemoWordRoomPicker } from '../components/MemoWordRoomPicker';
import { useLearningActivity } from '../hooks/useLearningActivity';
import { usePersonalStudyCourse } from '../hooks/usePersonalStudy';
import { useLearningCopy } from '../components/LearningUi';
import { useIsFocused, usePreventRemove } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';

export default function MemoWordListRoomScreen() {
  const { courseId, unitId } = useLocalSearchParams<{ courseId?: string; unitId?: string }>();
  const { user } = useAuth();
  return <MemoPalaceAccess><WordListRoom key={`${user?.id}:${courseId}:${unitId}`} /></MemoPalaceAccess>;
}

function WordListRoom() {
  const { courseId = '', unitId = '', roomId, skippedWriting } = useLocalSearchParams<{ skippedWriting?: string; courseId?: string; unitId?: string; roomId?: string }>();
  const router = useRouter();
  const { zh } = useLearningCopy();
  const { user } = useAuth();
  const accountId = useRef(user?.id);
  accountId.current = user?.id;
  const mounted = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const savingRef = useRef(false);
  const openingRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [failedRoom, setFailedRoom] = useState<{ id: string; name: string }>();
  const [roomToOpen, setRoomToOpen] = useState<{ id: string; owner: string }>();
  const focused = useIsFocused();
  useEffect(() => { setFailedRoom(undefined); }, [roomId]);
  usePreventRemove(saving, () => {});
  useEffect(() => {
    if (!roomToOpen || saving || !focused || accountId.current !== roomToOpen.owner) return;
    setRoomToOpen(undefined);
    router.replace({ pathname: '/education/word-list-palace', params: { courseId, unitId, skippedWriting, sceneId: roomToOpen.id } });
  }, [roomToOpen, saving, focused, router, courseId, unitId, skippedWriting]);
  const course = usePersonalStudyCourse(courseId, !!unitId);
  const activity = useLearningActivity();
  const unit = course.data?.readyToLearn ? course.data.units.find(item => item.id === unitId) : undefined;
  const back = () => { if (!savingRef.current) { if (router.canGoBack()) router.back(); else router.replace('/education/word-lists'); } };
  const openRoom = (id: string) => {
    if (savingRef.current || openingRef.current) return;
    openingRef.current = true;
    router.replace({ pathname: '/education/word-list-palace', params: { courseId, unitId, skippedWriting, sceneId: id } });
  };
  const chooseRoom = async (room: { id: string; name: string }) => {
    if (savingRef.current || !user?.id || !unit) return;
    const owner = user.id;
    savingRef.current = true;
    setSaving(true);
    setFailedRoom(undefined);
    try {
      await activity.touchAsync({ source: 'personal', courseId, sectionId: unit.id, roomId: room.id });
      if (mounted.current && accountId.current === owner) setRoomToOpen({ id: room.id, owner });
    } catch {
      if (mounted.current && accountId.current === owner) setFailedRoom(room);
    } finally {
      savingRef.current = false;
      if (mounted.current) setSaving(false);
    }
  };
  return <MemoPage title={zh ? '选择记忆房间' : 'Choose a Memory Room'} eyebrow={zh ? '你的词语' : 'YOUR WORDS'} onBack={back}>
    <QueryNotice sources={[course]} loading={zh ? '加载词表中…' : 'Loading your word list…'} />
    {!course.data ? null : !unit?.studyItems.length ? <MemoStatus message={zh ? '无法加载此词表。' : 'This word list could not be loaded.'} retry={() => void course.refetch()} /> :
        <><MemoWordRoomPicker count={unit.studyItems.length} saving={saving} initialRoomId={roomId} allowSkip={false}
          onSelectionChange={() => setFailedRoom(undefined)}
          onCreateRoom={() => router.push({ pathname: '/palaces/create-room', params: { fromWordListRoom: '1', courseId, unitId } })}
          onSave={room => { if (room) void chooseRoom(room); }} />
          {failedRoom ? <>
            <MemoStatus message={zh ? '无法在此设备记住房间。可以重试，或只在这次放置词语时使用它。' : 'This device could not remember the room. Retry, or use it just for this placement.'} />
            <MemoButton secondary disabled={saving} label={zh ? '仅这次继续' : 'Continue Just This Once'} onPress={() => openRoom(failedRoom.id)} />
          </> : null}</>}
  </MemoPage>;
}
