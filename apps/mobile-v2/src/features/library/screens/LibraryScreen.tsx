import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appArtworkSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { useAuth } from '@/contexts/AuthProvider';
import { SpotlightTarget, usePageTour } from '@/features/onboarding/components/SpotlightTourProvider';
import { createThemedStyles } from '@/theme/createThemedStyles';
import AnimatedPressable from '@/components/AnimatedPressable';
import { CommonHeader } from '@/components/CommonHeader';
import { LearningChoiceMenu } from '@/features/education/components/LearningChoiceMenu';
import { LearningWorkspaceActions } from '@/features/education/components/LearningWorkspaceActions';
import { LearningIconButton } from '@/features/education/components/LearningIconButton';
import { ConfirmModal } from '@/components/ConfirmModal';
import { ModuleNoticeCard } from '@/components/ModuleNoticeCard';
import { AppButton } from '@/components/ui/AppButton';
import LoadingView from '@/components/LoadingView';
import { useInfiniteMemorySets } from '@/features/memory-sets';
import { useMemoryFolderMutations, useMemoryFolders } from '../hooks/useMemoryFolders';
import type { MemoryFolder, MemoryFolderCreateRequest } from '../types/memoryFolder.types';
import type { MemorySet } from '@/features/memory-sets';
import { MemoryLibraryExplorer, libraryFilters, type LibraryFilter, type LibraryViewMode } from '../components/MemoryLibraryExplorer';
import { usePalaceScenes } from '@/features/palace-scenes';
import { useDueMemoryReviews, useUpcomingMemoryReviews } from '@/features/practice-attempts';
import type { DueMemoryReview } from '@/features/practice-attempts';
import { useUserState } from '@/contexts/UserStateContext';
import { typography } from '@/theme/typography';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Href, useRouter } from 'expo-router';
import { Globe2, LockKeyhole, Plus, RefreshCcw, Trash2 } from '@/core/icons';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useNetworkStatus } from '@/core/hooks/useNetworkStatus';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Toast from 'react-native-toast-message';
import { MemoryActionsSheet } from '../components/MemoryActionsSheet';
import { MemoryFolderActionsSheet } from '../components/MemoryFolderActionsSheet';
import { FolderNameModal } from '../components/FolderNameModal';
import { MemoryMoveModal } from '../components/MemoryMoveModal';
import { useMemorySetLibraryActions } from '../hooks/useMemorySetLibraryActions';

type PendingMemoryAction =
  | Readonly<{ kind: 'delete'; memorySet: MemorySet }>
  | Readonly<{ kind: 'visibility'; memorySet: MemorySet }>
  | Readonly<{ kind: 'move'; memorySet: MemorySet }>;

export default function LibraryScreen({ workspaceNavigation, memoryEntry = false }: { workspaceNavigation?: ReactNode; memoryEntry?: boolean } = {}) {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const [replayRequested, setReplayRequested] = useState(false);
  const { user: authUser } = useAuth();
  const { t: tourT } = useTranslation('onboarding');
  const revealTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const createMemory = () => router.push('/education/word-list-import' as Href);
  const { t } = useTranslation('library');
  const { userState, updateState } = useUserState();
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const pagedMemorySets = useInfiniteMemorySets(filter === 'archived' ? undefined : { unfiled: true });
  const foldersQuery = useMemoryFolders();
  const palaceScenes = usePalaceScenes();
  const dueReviews = useDueMemoryReviews();
  const upcomingReviews = useUpcomingMemoryReviews(30);
  const memoryActions = useMemorySetLibraryActions();
  const { duplicateMemorySet, setMemorySetArchived, setMemorySetVisibility, deleteMemorySet, moveMemorySet } = memoryActions.mutations;
  const { createFolder, renameFolder, deleteFolder } = useMemoryFolderMutations();
  const memoryActionsRef = useRef<BottomSheetModal>(null);
  const collectionActionsRef = useRef<BottomSheetModal>(null);
  const replayTour = usePageTour('libraryPage', authUser?.onboardingStatus === 'not-started', true);
  useEffect(() => {
    if (!replayRequested) return;
    setReplayRequested(false);
    replayTour();
  }, [replayRequested, replayTour]);
  const [actionMemorySet, setActionMemorySet] = useState<MemorySet>();
  const [actionCollection, setActionCollection] = useState<MemoryFolder>();
  const [deleteConfirmationMemory, setDeleteConfirmationMemory] = useState<MemorySet>();
  const [visibilityConfirmationMemory, setVisibilityConfirmationMemory] = useState<MemorySet>();
  const [moveMemory, setMoveMemory] = useState<MemorySet>();
  const [folderNameModal, setFolderNameModal] = useState<{ folder?: MemoryFolder } | null>(null);
  const [deleteFolderConfirmation, setDeleteFolderConfirmation] = useState<MemoryFolder>();
  const pendingMemoryActionRef = useRef<PendingMemoryAction | null>(null);
  const pendingMoveMemoryRef = useRef<MemorySet | undefined>(undefined);
  const pendingCollectionActionRef = useRef<(() => void) | undefined>(undefined);
  const viewMode: LibraryViewMode = userState.ui.libraryViewMode ?? 'card';
  const { isOffline, canShowRequestErrors } = useNetworkStatus();

  useEffect(() => {
    if (actionMemorySet) memoryActionsRef.current?.present();
  }, [actionMemorySet]);

  useEffect(() => {
    if (actionCollection) collectionActionsRef.current?.present();
  }, [actionCollection]);

  const visibleSets = useMemo(() => {
    const items = pagedMemorySets.data?.pages.flatMap((page) => page.items) ?? [];
    return items
      .filter((memorySet) => {
        if (filter === 'archived') return memorySet.status === 'archived';
        if (memorySet.status === 'archived') return false;
        return filter === 'all' || memorySet.techniqueKey === filter;
      })
      .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
  }, [filter, pagedMemorySets.data]);

  const folders = foldersQuery.data ?? [];
  const showFolders = filter === 'all';
  const hasExplorerEntries = (showFolders && folders.length > 0) || visibleSets.length > 0;
  const explorerHasError = canShowRequestErrors && (foldersQuery.isError || pagedMemorySets.isError);
  const explorerIsLoading = !hasExplorerEntries && !isOffline &&
    (foldersQuery.isLoading || pagedMemorySets.isLoading);
  const showCreateFab = filter !== 'archived' && (hasExplorerEntries || explorerIsLoading || explorerHasError || isOffline);
  const palaceSceneById = useMemo(
    () => new Map((palaceScenes.data ?? []).map((scene) => [scene.id, scene])),
    [palaceScenes.data],
  );
  const reviewByMemorySetId = useMemo(() => {
    const nextReviewBySet = new Map<string, DueMemoryReview>();
    [...(dueReviews.data ?? []), ...(upcomingReviews.data ?? [])].forEach((review) => {
      const current = nextReviewBySet.get(review.memorySetId);
      if (!current || Date.parse(review.dueAt) < Date.parse(current.dueAt)) {
        nextReviewBySet.set(review.memorySetId, review);
      }
    });
    return nextReviewBySet;
  }, [dueReviews.data, upcomingReviews.data]);

  const showActions = (memorySet: MemorySet) => {
    setActionMemorySet(memorySet);
  };

  const changeViewMode = (mode: LibraryViewMode) => {
    if (mode === viewMode) return;
    void updateState({ ui: { ...userState.ui, libraryViewMode: mode } });
  };

  const requestDeleteMemory = (memorySet: MemorySet) => {
    pendingMemoryActionRef.current = { kind: 'delete', memorySet };
    memoryActionsRef.current?.dismiss();
  };

  const handleMemoryActionsDismiss = () => {
    setActionMemorySet(undefined);
    const pendingAction = pendingMemoryActionRef.current;
    pendingMemoryActionRef.current = null;
    if (!pendingAction) return;
    if (pendingAction.kind === 'delete') setDeleteConfirmationMemory(pendingAction.memorySet);
    else if (pendingAction.kind === 'visibility') setVisibilityConfirmationMemory(pendingAction.memorySet);
    else setMoveMemory(pendingAction.memorySet);
  };

  const duplicateSelectedMemory = (memorySet: MemorySet) => {
    memoryActions.duplicate(memorySet, () => memoryActionsRef.current?.dismiss());
  };

  const toggleSelectedMemoryArchived = (memorySet: MemorySet) => {
    memoryActions.toggleArchived(memorySet, () => memoryActionsRef.current?.dismiss());
  };

  const deleteSelectedMemory = () => {
    if (!deleteConfirmationMemory) return;
    memoryActions.remove(deleteConfirmationMemory, {
      onSuccess: () => {
        setDeleteConfirmationMemory(undefined);
      },
      onError: () => {
        setDeleteConfirmationMemory(undefined);
      },
    });
  };

  const requestVisibilityChange = (memorySet: MemorySet) => {
    pendingMemoryActionRef.current = { kind: 'visibility', memorySet };
    memoryActionsRef.current?.dismiss();
  };

  const createOrRenameFolder = (collection: MemoryFolderCreateRequest) => {
    const current = folderNameModal?.folder;
    const onSuccess = (created?: MemoryFolder) => {
      setFolderNameModal(null);
      const pendingMemory = pendingMoveMemoryRef.current;
      pendingMoveMemoryRef.current = undefined;
      if (!current && created && pendingMemory) {
        moveMemorySet.mutate({ memorySetId: pendingMemory.id, folderId: created.id }, { onSuccess: () => Toast.show({ type: 'success', text1: t('memoryMoved') }), onError: () => Toast.show({ type: 'error', text1: t('moveError') }) });
      } else Toast.show({ type: 'success', text1: current ? t('folderRenamed') : t('folderCreated') });
    };
    const onError = () => Toast.show({ type: 'error', text1: t('folderError') });
    if (current) renameFolder.mutate({ folderId: current.id, request: collection }, { onSuccess, onError });
    else createFolder.mutate(collection, { onSuccess, onError });
  };

  const showCollectionActions = (collection: MemoryFolder) => {
    setActionCollection(collection);
  };

  const runCollectionActionAfterDismiss = (action: () => void) => {
    pendingCollectionActionRef.current = action;
    collectionActionsRef.current?.dismiss();
    setTimeout(() => {
      const pending = pendingCollectionActionRef.current;
      if (!pending) return;
      pendingCollectionActionRef.current = undefined;
      setActionCollection(undefined);
      pending();
    }, 260);
  };

  const handleCollectionActionsDismiss = () => {
    setActionCollection(undefined);
    const action = pendingCollectionActionRef.current;
    pendingCollectionActionRef.current = undefined;
    action?.();
  };

  const deleteSelectedFolder = () => {
    const folder = deleteFolderConfirmation;
    if (!folder) return;
    deleteFolder.mutate(folder.id, { onSuccess: () => { setDeleteFolderConfirmation(undefined); Toast.show({ type: 'success', text1: t('folderDeleted') }); }, onError: () => { setDeleteFolderConfirmation(undefined); Toast.show({ type: 'error', text1: t('folderError') }); } });
  };

  const requestMoveMemory = (memorySet: MemorySet) => {
    pendingMemoryActionRef.current = { kind: 'move', memorySet };
    memoryActionsRef.current?.dismiss();
  };

  const confirmVisibilityChange = (confirmPrivateAssets = false) => {
    if (!visibilityConfirmationMemory) return;
    const memorySet = visibilityConfirmationMemory;
    const visibility = memorySet.visibility === 'public' ? 'private' : 'public';
    memoryActions.changeVisibility(memorySet, visibility, confirmPrivateAssets, {
      onSuccess: () => {
        setVisibilityConfirmationMemory(undefined);
      },
      onError: () => {
        setVisibilityConfirmationMemory(undefined);
      },
    });
  };

  const visibilityIncludesPrivateAssets = visibilityConfirmationMemory
    ? hasPrivateAssets(visibilityConfirmationMemory, palaceSceneById)
    : false;

  return (
    <View style={styles.page}>
      <CommonHeader
        title={workspaceNavigation ? t('workspaceTitle') : t('title')}
        description={workspaceNavigation || memoryEntry ? undefined : t('description')}
        showAiCredits={false}
        actions={[{ component: <LearningWorkspaceActions /> }]}
        additionalContent={workspaceNavigation}
        hideBackButton
      />

      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={pagedMemorySets.isRefetching || foldersQuery.isRefetching || dueReviews.isRefetching || upcomingReviews.isRefetching}
            onRefresh={() => { void Promise.allSettled([pagedMemorySets.refetch(), foldersQuery.refetch(), palaceScenes.refetch(), dueReviews.refetch(), upcomingReviews.refetch()]); }}
          />
        }>
        <SpotlightTarget id="libraryFilter" onReveal={revealTop}>
          <View style={styles.viewToolbar}>
            <LearningChoiceMenu value={filter} onChange={value => setFilter(value as LibraryFilter)} title={t('filterMemoryPractice')} options={libraryFilters.map(item => ({ value: item.key,
              label: item.key === 'all' ? t('all') : item.key === 'palace' ? t('palaces') : item.key === 'number-peg' ? t('numberPeg') : t('archived') }))} />
            <View style={{ flex: 1 }} />
            <LearningIconButton variant="plain" icon={viewMode === 'card' ? 'list-outline' : 'grid-outline'} label={viewMode === 'card' ? t('listView') : t('cardView')} onPress={() => changeViewMode(viewMode === 'card' ? 'list' : 'card')} />
          </View>
        </SpotlightTarget>

        {!folders.length && filter !== 'archived' ? <AnimatedPressable accessibilityRole="button" onPress={() => setFolderNameModal({})} style={{ minHeight: 44, justifyContent: 'center' }}><Text style={styles.filterText}>＋ {t('newFolder')}</Text></AnimatedPressable> : null}
        {explorerHasError ? (
          <View style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>{t('unavailable')}</Text>
            <Text style={styles.noticeBody}>{t('connectionRetry')}</Text>
            <AppButton
              label={t('retry')}
              size="compact"
              icon={RefreshCcw}
              onPress={() => { void Promise.allSettled([foldersQuery.refetch(), pagedMemorySets.refetch()]); }}
              style={styles.retryButton}
            />
          </View>
        ) : null}

        {explorerIsLoading ? (
          <View style={styles.loadingFrame}>
            <LoadingView description={t('loading')} />
          </View>
        ) : hasExplorerEntries ? (
          <MemoryLibraryExplorer
            folders={folders}
            memorySets={visibleSets}
            filter={filter}
            viewMode={viewMode}
            reviewByMemorySetId={reviewByMemorySetId}
            palaceSceneById={palaceSceneById}
            t={t}
            onCreateFolder={() => setFolderNameModal({})}
            onOpenFolder={folderId => router.push(`/memory-folders/${folderId}` as Href)}
            onFolderLongPress={showCollectionActions}
            onOpenMemorySet={memorySet => openSet(router, memorySet)}
            onMemorySetActions={showActions}
          />
        ) : !isOffline && !explorerHasError && filter === 'all' ? (
          <SpotlightTarget id="libraryStarter" onReveal={revealTop} onActivate={createMemory}>
            <ModuleNoticeCard
              icon={<Text style={styles.emptyIconEmoji}>✨</Text>}
              title={t('createWordList')}
              body={t('wordListMemoryHint')}
              actionLabel={t('tapToStart')}
              actionIcon={<Plus size={appIconSizes.smallPlus} color={theme.onAccent} />}
              onAction={createMemory}
            />
          </SpotlightTarget>
        ) : !isOffline && !explorerHasError ? (
          <View style={styles.noticeCard}>
            <Text style={styles.emptyEmoji}>{filter === 'palace' ? '🏡' : filter === 'number-peg' ? '🦢' : '📦'}</Text>
            <Text style={styles.noticeTitle}>{filter === 'archived' ? t('archiveEmpty') : t('collectionEmpty')}</Text>
            <Text style={styles.noticeBody}>{filter === 'archived' ? t('archiveBody') : filter === 'number-peg' ? t('emptyBody') : t('wordListMemoryHint')}</Text>
            {filter !== 'archived' && filter !== 'number-peg' ? <AppButton label={t('createWordList')} icon={Plus} onPress={createMemory} style={styles.emptyButton} /> : null}
          </View>
        ) : null}
        {!isOffline && pagedMemorySets.hasNextPage && !pagedMemorySets.isFetchingNextPage ? (
          <AppButton
            label={t('loadMore')}
            variant="secondary"
            size="compact"
            onPress={() => void pagedMemorySets.fetchNextPage()}
            style={styles.loadMoreButton}
          />
        ) : pagedMemorySets.isFetchingNextPage ? <Text style={styles.loadMoreText}>{t('loading')}</Text> : null}
        <AnimatedPressable accessibilityRole="button" onPress={() => setReplayRequested(true)} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'center' }}><Text style={styles.noticeBody}>{tourT('guideEntry')}</Text></AnimatedPressable>
      </ScrollView>
      {!workspaceNavigation && !memoryEntry && showCreateFab ? (
        <View style={[styles.createFabAnchor, { bottom: Math.max(16, insets.bottom + 10) }]}>
          <SpotlightTarget id="libraryStarter" onReveal={revealTop} onActivate={createMemory}>
            <AppButton
              accessibilityLabel={t('createWordList')}
              accessibilityHint={t('wordListMemoryHint')}
              variant="primary"
              icon={Plus}
              onPress={createMemory}
              style={styles.createFab}
            />
          </SpotlightTarget>
        </View>
      ) : null}

      <MemoryActionsSheet
        ref={memoryActionsRef}
        memorySet={actionMemorySet}
        isBusy={duplicateMemorySet.isPending || setMemorySetArchived.isPending || setMemorySetVisibility.isPending || deleteMemorySet.isPending}
        onDismiss={handleMemoryActionsDismiss}
        onDuplicate={duplicateSelectedMemory}
        onToggleArchived={toggleSelectedMemoryArchived}
        onDelete={requestDeleteMemory}
        onRequestVisibility={requestVisibilityChange}
        onMove={requestMoveMemory}
      />
      <ConfirmModal
        visible={Boolean(visibilityConfirmationMemory)}
        icon={visibilityConfirmationMemory?.visibility === 'public' ? <LockKeyhole size={appIconSizes.hero} color={theme.inkSoft} /> : <Globe2 size={appIconSizes.hero} color={theme.grass} />}
        title={visibilityConfirmationMemory?.visibility === 'public' ? t('makePrivateTitle') : t('makePublicTitle')}
        subject={visibilityConfirmationMemory?.title}
        description={visibilityConfirmationMemory?.visibility === 'public'
          ? t('makePrivateDescription')
          : visibilityIncludesPrivateAssets
            ? t('privateAssetsDescription')
            : t('makePublicDescription')}
        confirmText={visibilityConfirmationMemory?.visibility === 'public'
          ? t('makePrivate')
          : visibilityIncludesPrivateAssets
            ? t('publishWithAssets')
            : t('makePublic')}
        cancelText={visibilityIncludesPrivateAssets ? t('keepPrivate') : t('cancel')}
        alternativeText={visibilityIncludesPrivateAssets ? t('reviewBeforePublishing') : undefined}
        isLoading={setMemorySetVisibility.isPending}
        onConfirm={() => confirmVisibilityChange(visibilityIncludesPrivateAssets)}
        onCancel={() => setVisibilityConfirmationMemory(undefined)}
        onAlternative={visibilityIncludesPrivateAssets && visibilityConfirmationMemory
          ? () => {
              const memorySetId = visibilityConfirmationMemory.id;
              setVisibilityConfirmationMemory(undefined);
              router.push(`/memory-details/${memorySetId}` as Href);
            }
          : undefined}
      />
      <ConfirmModal
        visible={Boolean(deleteConfirmationMemory)}
        icon={<Trash2 size={appIconSizes.hero} color={theme.berryDeep} />}
        title={t('deleteTitle')}
        subject={deleteConfirmationMemory?.title}
        description={t('deleteDescription')}
        confirmText={t('delete')}
        cancelText={t('keepMemory')}
        destructive
        isLoading={deleteMemorySet.isPending}
        onConfirm={deleteSelectedMemory}
        onCancel={() => setDeleteConfirmationMemory(undefined)}
      />
      <MemoryFolderActionsSheet
        ref={collectionActionsRef}
        collection={actionCollection}
        onDismiss={handleCollectionActionsDismiss}
        onRename={(collection) => runCollectionActionAfterDismiss(() => setFolderNameModal({ folder: collection }))}
        onDelete={(collection) => runCollectionActionAfterDismiss(() => setDeleteFolderConfirmation(collection))}
      />
      <ConfirmModal
        visible={Boolean(deleteFolderConfirmation)}
        icon={<Trash2 size={appIconSizes.hero} color={theme.berryDeep} />}
        title={t('deleteFolderTitle')}
        subject={deleteFolderConfirmation?.name}
        description={t('deleteFolderDescription')}
        confirmText={t('deleteFolder')}
        cancelText={t('cancel')}
        destructive
        isLoading={deleteFolder.isPending}
        onConfirm={deleteSelectedFolder}
        onCancel={() => setDeleteFolderConfirmation(undefined)}
      />
      <FolderNameModal visible={Boolean(folderNameModal)} initialName={folderNameModal?.folder?.name} initialEmoji={folderNameModal?.folder?.emoji} initialDescription={folderNameModal?.folder?.description} isLoading={createFolder.isPending || renameFolder.isPending} onCancel={() => { pendingMoveMemoryRef.current = undefined; setFolderNameModal(null); }} onSubmit={createOrRenameFolder} />
      <MemoryMoveModal
        memorySet={moveMemory}
        folders={folders}
        isLoading={moveMemorySet.isPending}
        onCancel={() => setMoveMemory(undefined)}
        onCreateFolder={() => {
          pendingMoveMemoryRef.current = moveMemory;
          setMoveMemory(undefined);
          setFolderNameModal({});
        }}
        onSelect={(folderId) => {
          const memorySet = moveMemory;
          if (!memorySet) return;
          setMoveMemory(undefined);
          moveMemorySet.mutate({ memorySetId: memorySet.id, folderId }, { onSuccess: () => Toast.show({ type: 'success', text1: t('memoryMoved') }), onError: () => Toast.show({ type: 'error', text1: t('moveError') }) });
        }}
      />
    </View>
  );
}

function openSet(router: ReturnType<typeof useRouter>, memorySet: MemorySet) {
  router.push(`/memory-details/${memorySet.id}` as Href);
}

function hasPrivateAssets(
  memorySet: MemorySet,
  sceneById: Map<string, { isTemplate?: boolean }>,
) {
  if (memorySet.items.some((item) => Boolean(item.pronunciationAudioUrl))) return true;
  const plan = memorySet.techniquePlan;
  if (!plan) return false;
  if (plan.pegBindings.some((binding) => Boolean(binding.sceneAssetUrl))) return true;
  if (plan.palaceBindings.some((binding) => binding.isCustomScene || Boolean(binding.sceneAssetUrl))) return true;
  if (memorySet.techniqueKey !== 'palace' || !plan.palaceSceneId) return false;
  return sceneById.get(plan.palaceSceneId)?.isTemplate === false;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.canvas },
  content: { paddingHorizontal: appSpacing.lg, paddingTop: appSpacing.xs, paddingBottom: appSpacing.section },
  createFabAnchor: { alignItems: 'center', height: 60, justifyContent: 'center', position: 'absolute', right: 18, width: 60, zIndex: 5 },
  createFab: { alignItems: 'center', borderRadius: appRadii.r30, elevation: 6, height: 60, justifyContent: 'center', shadowColor: theme.ink, shadowOpacity: 0.2, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, width: 60 },
  filterText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  viewToolbar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: appSpacing.lgPlus, marginTop: appSpacing.microTight },
  noticeCard: {
    borderWidth: 2,
    borderColor: theme.line,
    backgroundColor: theme.paper,
    borderRadius: appRadii.card,
    padding: appSpacing.xlPlus,
    alignItems: 'center',
  },
  noticeTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaBody.fontSize, textAlign: 'center' },
  noticeBody: { color: theme.inkSoft, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight, textAlign: 'center', marginTop: appSpacing.fine },
  retryButton: { alignSelf: 'center', marginTop: appSpacing.comfortable },
  emptyIconEmoji: { fontSize: appArtworkSizes.small },
  emptyEmoji: { fontSize: appArtworkSizes.medium, marginBottom: appSpacing.smPlus },
  emptyButton: { alignSelf: 'center', marginTop: appSpacing.lgTight },
  loadMoreButton: { alignSelf: 'center', marginTop: appSpacing.lg },
  loadMoreText: { alignSelf: 'center', color: theme.inkMuted, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.lg },
  loadingFrame: { height: 180, overflow: 'hidden', borderRadius: appRadii.card },
}));
