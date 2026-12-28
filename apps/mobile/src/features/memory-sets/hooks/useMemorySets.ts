import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { archiveLocalPreviewMemorySet, setLocalPreviewMemorySetVisibility, createLocalPreviewMemorySet, deleteLocalPreviewMemorySet, duplicateLocalPreviewMemorySet, getLocalPreviewMemorySet, getLocalPreviewMemorySets, updateLocalPreviewMemorySet } from '@/core/dev/localPreviewData';
import { useLocalPreviewAccount } from '@/core/dev/useLocalPreviewAccount';
import { memorySetApi, type PalaceRoomSummary } from '../api/memorySet.api';
import { COMMUNITY_MEMORY_SET_KEYS, MEMORY_SET_KEYS } from '../queryKeys';
import { PRACTICE_KEYS } from '@/features/practice-attempts/queryKeys';
import type {
  MemorySet,
  MemorySetUpsertRequest,
  MemoryTechniqueKey,
} from '../types/memorySet.types';

export function useMemorySets(techniqueKey?: MemoryTechniqueKey) {
  const isLocalPreviewEnabled = useLocalPreviewAccount();
  return useQuery({
    queryKey: MEMORY_SET_KEYS.list(techniqueKey),
    queryFn: async () => {
      let memorySets: MemorySet[];
      try {
        memorySets = await memorySetApi.getAll();
      } catch (error) {
        if (!isLocalPreviewEnabled) throw error;
        memorySets = getLocalPreviewMemorySets();
      }
      return techniqueKey
        ? memorySets.filter((memorySet) => memorySet.techniqueKey === techniqueKey)
        : memorySets;
    },
    staleTime: 1000 * 60 * 2,
    networkMode: 'online',
  });
}

export function usePalaceRoomSummaries(includeDrafts = true) {
  const isLocalPreviewEnabled = useLocalPreviewAccount();
  return useQuery({
    queryKey: [...MEMORY_SET_KEYS.lists(), 'palace-room-summaries', { includeDrafts }] as const,
    queryFn: async () => {
      try { return await memorySetApi.getPalaceRoomSummaries(includeDrafts); }
      catch (error) {
        if (!isLocalPreviewEnabled) throw error;
        const grouped = new Map<string, PalaceRoomSummary>();
        for (const memory of getLocalPreviewMemorySets()) {
          const sceneId = memory.techniquePlan?.palaceSceneId;
          if (!sceneId || memory.techniqueKey !== 'palace' || memory.status === 'archived' || (!includeDrafts && memory.status === 'draft')) continue;
          const current = grouped.get(sceneId);
          if (!current) grouped.set(sceneId, { sceneId, memoryCount: 1, wordCount: memory.items.length,
            latestMemoryId: memory.id, latestTitle: memory.title, latestUpdatedAt: memory.updatedAt });
          else {
            current.memoryCount++; current.wordCount += memory.items.length;
            if (memory.updatedAt > current.latestUpdatedAt || (memory.updatedAt === current.latestUpdatedAt && memory.id > current.latestMemoryId)) {
              current.latestMemoryId = memory.id; current.latestTitle = memory.title; current.latestUpdatedAt = memory.updatedAt;
            }
          }
        }
        return [...grouped.values()];
      }
    },
    staleTime: 1000 * 60 * 2,
    networkMode: 'online',
  });
}

export function useInfiniteMemorySets(filters?: { folderId?: string; unfiled?: boolean; sceneId?: string; excludeArchived?: boolean }) {
  const isLocalPreviewEnabled = useLocalPreviewAccount();
  return useInfiniteQuery({
    queryKey: [...MEMORY_SET_KEYS.lists(), 'paged', filters ?? {}],
    enabled: filters?.sceneId !== '',
    initialPageParam: 1,
    queryFn: async ({ pageParam }) => {
      try {
        return await memorySetApi.getPage(pageParam, 20, filters);
      } catch (error) {
        if (!isLocalPreviewEnabled) throw error;
        const all = getLocalPreviewMemorySets().filter((memorySet) => (!filters?.excludeArchived || memorySet.status !== 'archived') && (!filters?.sceneId || memorySet.techniquePlan?.palaceSceneId === filters.sceneId) && (filters?.folderId
          ? memorySet.memoryFolderId === filters.folderId
          : filters?.unfiled
            ? !memorySet.memoryFolderId
            : true));
        const start = (pageParam - 1) * 20;
        return { items: all.slice(start, start + 20), pageNumber: pageParam, pageSize: 20, totalCount: all.length };
      }
    },
    getNextPageParam: (lastPage) => lastPage.pageNumber * lastPage.pageSize < lastPage.totalCount ? lastPage.pageNumber + 1 : undefined,
    staleTime: 1000 * 60 * 2,
    networkMode: 'online',
  });
}

export function useMemorySet(memorySetId: string) {
  const isLocalPreviewEnabled = useLocalPreviewAccount();
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: MEMORY_SET_KEYS.detail(memorySetId),
    enabled: Boolean(memorySetId),
    queryFn: async () => {
      // Preview memory sets are intentionally client-only and do not exist in
      // the API database. Resolve those IDs before making a request so a
      // normal preview tap does not produce an expected backend 404 (and does
      // not trip a debugger configured to break on thrown exceptions).
      if (isLocalPreviewEnabled) {
        const previewMemorySet = getLocalPreviewMemorySet(memorySetId);
        if (previewMemorySet) return previewMemorySet;
      }

      try {
        return await memorySetApi.getById(memorySetId);
      } catch (error) {
        const previewMemorySet = isLocalPreviewEnabled
          ? getLocalPreviewMemorySet(memorySetId)
          : undefined;
        if (previewMemorySet) return previewMemorySet;
        throw error;
      }
    },
    placeholderData: () => {
      const lists = queryClient.getQueriesData<MemorySet[]>({
        queryKey: MEMORY_SET_KEYS.lists(),
      });
      return lists.flatMap(([, memorySets]) => memorySets ?? []).find((item) => item.id === memorySetId);
    },
    networkMode: 'online',
  });
}

export function useMemorySetMutations() {
  const isLocalPreviewEnabled = useLocalPreviewAccount();
  const queryClient = useQueryClient();

  const cacheMemorySet = (memorySet: MemorySet) => {
    queryClient.setQueryData(MEMORY_SET_KEYS.detail(memorySet.id), memorySet);
    void queryClient.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() });
    void queryClient.invalidateQueries({ queryKey: COMMUNITY_MEMORY_SET_KEYS.all });
    void queryClient.invalidateQueries({ queryKey: PRACTICE_KEYS.progress(memorySet.id) });
  };

  const createMemorySet = useMutation({
    mutationFn: (request: MemorySetUpsertRequest) =>
      isLocalPreviewEnabled ? Promise.resolve(createLocalPreviewMemorySet(request)) : memorySetApi.create(request),
    // Callers may retry manually only when they reuse a stable clientCreateId.
    retry: false,
    onSuccess: (created) => {
      queryClient.setQueryData(MEMORY_SET_KEYS.detail(created.id), created);
      queryClient.setQueryData<MemorySet[]>(MEMORY_SET_KEYS.list(created.techniqueKey), (current = []) => [
        created,
        ...current.filter((item) => item.id !== created.id),
      ]);
      void queryClient.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() });
      void queryClient.invalidateQueries({ queryKey: COMMUNITY_MEMORY_SET_KEYS.all });
    },
  });

  const updateMemorySet = useMutation({
    mutationFn: ({ memorySetId, request }: { memorySetId: string; request: MemorySetUpsertRequest }) =>
      isLocalPreviewEnabled
        ? Promise.resolve(updateLocalPreviewMemorySet(memorySetId, request))
        : memorySetApi.update(memorySetId, request),
    retry: false,
    onSuccess: cacheMemorySet,
  });

  const duplicateMemorySet = useMutation({
    mutationFn: (memorySetId: string) =>
      isLocalPreviewEnabled
        ? Promise.resolve(duplicateLocalPreviewMemorySet(memorySetId))
        : memorySetApi.duplicate(memorySetId),
    retry: false,
    onSuccess: cacheMemorySet,
  });

  const setMemorySetArchived = useMutation({
    mutationFn: ({ memorySetId, isArchived }: { memorySetId: string; isArchived: boolean }) =>
      isLocalPreviewEnabled
        ? Promise.resolve(archiveLocalPreviewMemorySet(memorySetId, isArchived))
        : memorySetApi.setArchived(memorySetId, isArchived),
    retry: false,
    onSuccess: cacheMemorySet,
  });

  const setMemorySetVisibility = useMutation({
    mutationFn: ({ memorySetId, visibility, confirmPrivateAssets = false }: {
      memorySetId: string;
      visibility: 'private' | 'public';
      confirmPrivateAssets?: boolean;
    }) =>
      isLocalPreviewEnabled
        ? Promise.resolve(setLocalPreviewMemorySetVisibility(memorySetId, visibility))
        : memorySetApi.setVisibility(memorySetId, visibility, confirmPrivateAssets),
    retry: false,
    onSuccess: cacheMemorySet,
  });

  const deleteMemorySet = useMutation({
    mutationFn: (memorySetId: string) => {
      if (isLocalPreviewEnabled) {
        deleteLocalPreviewMemorySet(memorySetId);
        return Promise.resolve();
      }
      return memorySetApi.delete(memorySetId);
    },
    retry: false,
    onSuccess: (_, memorySetId) => {
      queryClient.removeQueries({ queryKey: MEMORY_SET_KEYS.detail(memorySetId) });
      void queryClient.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() });
      void queryClient.invalidateQueries({ queryKey: ['practice-attempts'] });
    },
  });

  const moveMemorySet = useMutation({
    mutationFn: ({ memorySetId, folderId }: { memorySetId: string; folderId: string | null }) => memorySetApi.moveToFolder(memorySetId, folderId),
    retry: false,
    onSuccess: (memorySet) => {
      queryClient.setQueryData(MEMORY_SET_KEYS.detail(memorySet.id), memorySet);
      void queryClient.invalidateQueries({ queryKey: MEMORY_SET_KEYS.lists() });
      void queryClient.invalidateQueries({ queryKey: ['memory-folders'] });
    },
  });

  return {
    createMemorySet,
    updateMemorySet,
    duplicateMemorySet,
    setMemorySetArchived,
    setMemorySetVisibility,
    deleteMemorySet,
    moveMemorySet,
  };
}
