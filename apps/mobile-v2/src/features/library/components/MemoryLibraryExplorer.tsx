import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import AnimatedPressable from '@/components/AnimatedPressable';
import type { DueMemoryReview } from '@/features/practice-attempts';
import type { MemorySet, MemoryTechniqueKey } from '@/features/memory-sets';
import type { MemoryFolder } from '../types/memoryFolder.types';
import { MemoryFolderCard } from './MemoryFolderCard';
import { MemoryLibraryItemCard } from './MemoryLibraryItemCard';
import { View, StyleSheet } from 'react-native';
import type { TranslationFunction } from '@/core/i18n/useTranslation';

export type LibraryFilter = 'all' | MemoryTechniqueKey | 'archived';
export type LibraryViewMode = 'card' | 'list';

export const libraryFilters: { key: LibraryFilter }[] = [
  { key: 'all' },
  { key: 'palace' },
  { key: 'number-peg' },
  { key: 'archived' },
];

type MemoryLibraryExplorerProps = {
  folders: MemoryFolder[];
  memorySets: MemorySet[];
  filter: LibraryFilter;
  viewMode: LibraryViewMode;
  reviewByMemorySetId: Map<string, DueMemoryReview>;
  palaceSceneById: Map<string, { imageUrl: string; imageSource?: number }>;
  t: TranslationFunction<'library'>;
  onCreateFolder: () => void;
  onOpenFolder: (folderId: string) => void;
  onFolderLongPress: (folder: MemoryFolder) => void;
  onOpenMemorySet: (memorySet: MemorySet) => void;
  onMemorySetActions: (memorySet: MemorySet) => void;
};

export function MemoryLibraryExplorer({
  folders,
  memorySets,
  filter,
  viewMode,
  reviewByMemorySetId,
  palaceSceneById,
  t,
  onCreateFolder,
  onOpenFolder,
  onFolderLongPress,
  onOpenMemorySet,
  onMemorySetActions,
}: MemoryLibraryExplorerProps) {
  const { styles } = useStyles();
  const showFolders = filter === 'all' && folders.length > 0;

  return (
    <View style={styles.librarySections}>
      {showFolders ? (
        <View style={styles.librarySection}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionTitleGroup}>
              <Text style={styles.sectionTitle}>{t('folders')}</Text>
              <View style={styles.sectionCount}><Text style={styles.sectionCountText}>{folders.length}</Text></View>
            </View>
            <AnimatedPressable accessibilityRole="button" onPress={onCreateFolder} style={styles.newFolderAction}>
              <Text style={styles.filterText}>＋ {t('newFolder')}</Text>
            </AnimatedPressable>
          </View>
          <View style={viewMode === 'card' ? styles.cardGrid : [styles.cardList, styles.listCardList]}>
            {folders.map(folder => (
              <View key={folder.id} style={viewMode === 'card' ? styles.cardGridCell : undefined}>
                <MemoryFolderCard
                  folder={folder}
                  variant={viewMode}
                  onOpen={() => onOpenFolder(folder.id)}
                  onLongPress={() => onFolderLongPress(folder)}
                />
              </View>
            ))}
          </View>
        </View>
      ) : null}
      {memorySets.length ? (
        <View style={styles.librarySection}>
          <View style={styles.sectionHeading}>
            <View style={styles.sectionTitleGroup}>
              <Text style={styles.sectionTitle}>{filter === 'archived' ? t('archived') : t('myMemories')}</Text>
              <View style={styles.sectionCount}><Text style={styles.sectionCountText}>{memorySets.length}</Text></View>
            </View>
          </View>
          {viewMode === 'card' ? (
            <View style={styles.cardGrid}>
              {memorySets.map(memorySet => (
                <View key={`memory-cell-${memorySet.id}`} style={styles.cardGridCell}>
                  {renderMemorySetCard(memorySet)}
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.cardList, styles.listCardList]}>
              {memorySets.map(renderMemorySetCard)}
            </View>
          )}
        </View>
      ) : null}
    </View>
  );

  function renderMemorySetCard(memorySet: MemorySet) {
    const scene = getPalaceScene(memorySet, palaceSceneById);
    return (
      <MemoryLibraryItemCard
        key={memorySet.id}
        memorySet={memorySet}
        reviewAt={reviewByMemorySetId.get(memorySet.id)?.dueAt}
        onOpen={() => onOpenMemorySet(memorySet)}
        onActions={() => onMemorySetActions(memorySet)}
        layout={viewMode === 'card' ? 'grid' : 'row'}
        coverImageUrl={scene?.imageUrl}
        coverImageSource={scene?.imageSource}
      />
    );
  }
}

function getPalaceScene(
  memorySet: MemorySet,
  sceneById: Map<string, { imageUrl: string; imageSource?: number }>,
) {
  const sceneId = memorySet.techniquePlan?.palaceSceneId;
  return sceneId ? sceneById.get(sceneId) : undefined;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  librarySections: { gap: appSpacing.xlPlus },
  librarySection: { gap: appSpacing.mdTight },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', minHeight: 28 },
  sectionTitleGroup: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.sm },
  sectionTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize },
  sectionCount: { alignItems: 'center', backgroundColor: theme.violetTint, borderRadius: appRadii.pill, minWidth: 24, paddingHorizontal: appSpacing.smTight, paddingVertical: appSpacing.microPlus },
  sectionCountText: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  newFolderAction: { minHeight: 44, paddingHorizontal: appSpacing.sm, justifyContent: 'center' },
  filterText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  cardList: { gap: appSpacing.compact },
  listCardList: { gap: appSpacing.smPlus },
  cardGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: appSpacing.md },
  cardGridCell: { width: '48.5%' },
}));
