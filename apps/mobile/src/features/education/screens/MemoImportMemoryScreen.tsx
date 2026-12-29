import { MemoLoading } from '@/components/ui/MemoLoading';
import LoadingView from '@/components/LoadingView';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as Input } from '@/components/ui/AppTextInput';
import { MemoButton, MemoPage, MemoStatus } from '@/components/ui/MemoPage';
import { useAuth } from '@/contexts/AuthProvider';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useInfiniteMemorySets, useMemorySet, useMemorySetMutations } from '@/features/memory-sets/hooks/useMemorySets';
import { MEMORY_SET_KEYS } from '@/features/memory-sets/queryKeys';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { appSpacing, appTextStyles } from '@/theme/designSystem';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { importMemoryCourse, personalStudyKeys } from '../api/personalStudy.api';
import { repairMemoryRequest } from '../utils/repairMemoryRequest';

export default function MemoImportMemoryScreen() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;
  if (user.accountMode === 'RestrictedLearner') return <Redirect href="/education/assignments" />;
  return <ImportMemory userId={user.id} />;
}

function ImportMemory({ userId }: { userId: string }) {
  const { user } = useAuth();
  const activeUserId = useRef(user?.id);
  activeUserId.current = user?.id;
  useEffect(() => { activeUserId.current = userId; return () => { activeUserId.current = undefined; }; }, [userId]);
  const { language } = useTranslation('wordLists');
  const zh = language === 'zh';
  const { styles } = useStyles();
  const router = useRouter();
  const { memorySetId } = useLocalSearchParams<{ memorySetId?: string }>();
  const client = useQueryClient();
  const connected = useOnline();
  const memories = useInfiniteMemorySets();
  const requestedMemory = useMemorySet(memorySetId ?? '');
  const { updateMemorySet } = useMemorySetMutations();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [newWords, setNewWords] = useState('');
  const [repairInvalid, setRepairInvalid] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchLanguage, setBatchLanguage] = useState(false);
  const [batchResult, setBatchResult] = useState<{ imported: number; failed: number } | null>(null);
  const selected = requestedMemory.data ?? null;
  const missing = selected?.items.filter(item => !item.answer?.trim()) ?? [];
  const needsRepair = !!selected && (!selected.items.length || missing.length > 0);
  const importCourse = useMutation({ mutationFn: (code: string) => importMemoryCourse(selected!.id, code), retry: false,
    onSuccess: async result => {
      await client.invalidateQueries({ queryKey: personalStudyKeys.list(userId) });
      await client.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() });
      if (selected) await client.invalidateQueries({ queryKey: MEMORY_SET_KEYS.detail(selected.id) });
      router.replace({ pathname: '/education/my-courses/[courseId]', params: { courseId: result.courseId, ...(memorySetId ? { start: '1' } : {}) } });
    } });
  const batch = useMutation({ retry: false, mutationFn: async (code: string) => {
    const completed: string[] = [];
    const failed: string[] = [];
    for (const id of selectedIds) {
      if (activeUserId.current !== userId) break;
      try { await importMemoryCourse(id, code); completed.push(id); } catch { failed.push(id); }
    }
    return { completed, failed };
  }, onSuccess: async result => {
    if (activeUserId.current !== userId) return;
    await Promise.all([client.invalidateQueries({ queryKey: personalStudyKeys.list(userId) }), client.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() }),
      ...result.completed.map(id => client.invalidateQueries({ queryKey: MEMORY_SET_KEYS.detail(id) }))]);
    setSelectedIds(result.failed); setBatchResult({ imported: result.completed.length, failed: result.failed.length }); setBatchLanguage(false);
  } });
  const back = () => {
    if (batch.isPending || updateMemorySet.isPending) return;
    if (batchLanguage) { setBatchLanguage(false); return; }
    if (router.canGoBack()) router.back(); else router.replace('/education/word-lists');
  };
  return <MemoPage title={zh ? '导入原有记忆' : 'Import existing memories'} eyebrow={zh ? '我的词表' : 'MY WORD LISTS'} onBack={back}
    paging={!memorySetId && connected && memories.hasNextPage && !memories.isFetching && !memories.isError
      ? { cursor: memories.data?.pages.length ?? 0, next: () => void memories.fetchNextPage() } : undefined}>
    {memorySetId && !selected ? <QueryNotice sources={[requestedMemory]} /> : selected ? <>
      <Text accessibilityRole="header" style={styles.heading}>{selected.title}</Text>
      {needsRepair ? <>
        <Text style={styles.body}>{zh ? '补充缺失的词语后即可加入课程。原有房间、关联和复习记录会保留。' : 'Add the missing words to use this memory in a course. Your room, associations and review records are kept.'}</Text>
        {selected.items.length ? missing.map(item => <View key={item.id} style={styles.list}>
          <Text style={styles.body}>{item.prompt || (zh ? `内容 ${item.position}` : `Item ${item.position}`)}</Text>
          <Input value={answers[item.id] ?? ''} onChangeText={value => { setRepairInvalid(false); setAnswers(current => ({ ...current, [item.id]: value })); }}
            accessibilityLabel={zh ? `内容 ${item.position} 的词语` : `Word for item ${item.position}`} style={styles.input} />
        </View>) : <Input multiline value={newWords} onChangeText={value => { setRepairInvalid(false); setNewWords(value); }}
          accessibilityLabel={zh ? '词语，每行一个' : 'Words, one per line'} placeholder={zh ? '每行输入一个词语' : 'Enter one word per line'} style={[styles.input, styles.multiline]} />}
        {repairInvalid ? <MemoStatus message={zh ? '请填写所有词语（每条最多 500 字符，共最多 100 条），并检查记忆中的房间关联。' : 'Fill in every word (up to 500 characters each and 100 total) and check the saved room associations.'} /> : null}
        {updateMemorySet.isError ? <MemoStatus message={zh ? '无法保存，请重新打开记忆后重试。' : 'Could not save. Reopen the memory and try again.'} /> : null}
        <MemoButton label={zh ? '保存并继续' : 'Save and continue'} disabled={!connected || updateMemorySet.isPending} onPress={() => {
          const request = repairMemoryRequest(selected, answers, newWords);
          if (!request) { setRepairInvalid(true); return; }
          updateMemorySet.mutate({ memorySetId: selected.id, request });
        }} />
      </> : <>
      <Text style={styles.body}>{zh ? '选择内容的语言，以便课程播放正确的发音。原有房间和复习记录会保留。' : 'Choose the content language so the course can use the right pronunciation. Your original room and review records are kept.'}</Text>
      {([['en', 'English'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'], ['ms', 'Bahasa Melayu']] as const).map(([code, label]) =>
        <MemoButton key={code} secondary label={label} disabled={!connected || importCourse.isPending} onPress={() => importCourse.mutate(code)} />)}
      {importCourse.isPending ? <MemoStatus loading message={zh ? '正在导入…' : 'Importing…'} /> : null}
      {importCourse.isError ? <MemoStatus message={zh ? '无法导入，请检查内容后重试。' : 'Could not import this memory. Check its content and try again.'} /> : null}
      </>}
    </> : <>
      <Text style={styles.body}>{zh ? '将原有记忆加入课程，继续使用听说读写学习。' : 'Bring an existing memory into a course for listening, speaking, reading and writing.'}</Text>
      {batchResult ? <MemoStatus message={zh ? `已导入 ${batchResult.imported} 条${batchResult.failed ? `，${batchResult.failed} 条未能导入，请重试。` : '。'}` : `Imported ${batchResult.imported}${batchResult.failed ? `; ${batchResult.failed} could not be imported. Try again.` : '.'}`} /> : null}
      {batchLanguage ? <>
        <Text style={styles.body}>{zh ? `为选中的 ${selectedIds.length} 条记忆选择相同的内容语言。` : `Choose the shared content language for ${selectedIds.length} selected memories.`}</Text>
        {([['en', 'English'], ['zh-Hans', '简体中文'], ['zh-Hant', '繁體中文'], ['ms', 'Bahasa Melayu']] as const).map(([code, label]) =>
          <MemoButton key={code} secondary label={label} disabled={!connected || batch.isPending} onPress={() => batch.mutate(code)} />)}
        {batch.isPending ? <MemoStatus loading message={zh ? '正在导入…' : 'Importing…'} /> : null}
      </> : <>
      <QueryNotice sources={[memories]} />
      {memories.data &&
        <View style={styles.list}>{memories.data.pages.flatMap(page => page.items).filter(memory => !memory.courseLink).map(memory => {
          const incomplete = !memory.items.length || memory.items.some(item => !item.answer?.trim());
          if (incomplete) return <Pressable key={memory.id} accessibilityRole="button" style={styles.selectRow}
            onPress={() => router.push({ pathname: '/education/import-memory', params: { memorySetId: memory.id } })}>
            <View style={styles.copy}><Text style={styles.heading}>{memory.title}</Text><Text style={styles.body}>{zh ? '补充内容后加入课程' : 'Complete this memory to add it to a course'}</Text></View>
          </Pressable>;
          const checked = selectedIds.includes(memory.id);
          return <Pressable key={memory.id} accessibilityRole="checkbox" accessibilityState={{ checked }} style={styles.selectRow}
            onPress={() => { setBatchResult(null); setSelectedIds(current => checked ? current.filter(id => id !== memory.id) : [...current, memory.id]); }}>
            <Text style={styles.heading}>{checked ? '☑' : '☐'}</Text><View style={styles.copy}><Text style={styles.heading}>{memory.title}</Text>
              <Text style={styles.body}>{zh ? `${memory.items.length} 条内容` : `${memory.items.length} items`}</Text></View>
          </Pressable>;
        })}</View>}
      {memories.isFetchingNextPage && <MemoLoading compact message={zh ? '正在加载…' : 'Loading…'} />}
      {memories.isSuccess && !memories.hasNextPage && !memories.data.pages.some(page => page.items.some(memory => !memory.courseLink)) ?
        <MemoStatus message={zh ? '没有需要导入的记忆。' : 'No memories are waiting to be imported.'} /> : null}
      {selectedIds.length ? <MemoButton label={zh ? `为 ${selectedIds.length} 条记忆选择语言` : `Choose language for ${selectedIds.length}`} onPress={() => setBatchLanguage(true)} /> : null}
      </>}
    </>}
  </MemoPage>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  heading: { ...appTextStyles.figmaHeading, color: theme.ink },
  body: { ...appTextStyles.figmaBody, color: theme.inkSoft },
  list: { gap: appSpacing.compact },
  selectRow: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: appSpacing.md, padding: appSpacing.md, backgroundColor: theme.paper },
  copy: { flex: 1 },
  input: { minHeight: 54, padding: appSpacing.md, backgroundColor: theme.paper, color: theme.ink },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
}));
