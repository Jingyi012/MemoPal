import { AppButton } from '@/components/ui/AppButton';
import { AppImage } from '@/components/AppImage';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput } from '@/components/ui/AppTextInput';
import AnimatedPressable from '@/components/AnimatedPressable';
import { ChevronRight, ChevronUp, RefreshCcw, Search } from '@/core/icons';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { PalaceScene } from '@/features/palace-scenes/types/palaceScene.types';
import { sceneFitsPalaceItems } from '@/features/palace-scenes/utils/palaceCapacity';
import {appIconSizes, appArtworkSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { StyleSheet, View } from 'react-native';

type PalaceComposerScenePickerProps = {
  availableSceneCount: number;
  visibleScenes: PalaceScene[];
  selectedSceneId: string;
  requiredSceneId?: string | null;
  itemCount: number;
  isLoading: boolean;
  showAllScenes: boolean;
  canExpand: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  onToggleAll: () => void;
  onSelectScene: (scene: PalaceScene) => void;
  onRefresh: () => void;
  capacityHint: (scene: PalaceScene) => string;
};

export function PalaceComposerScenePicker({
  availableSceneCount,
  visibleScenes,
  selectedSceneId,
  requiredSceneId,
  itemCount,
  isLoading,
  showAllScenes,
  canExpand,
  search,
  onSearchChange,
  onToggleAll,
  onSelectScene,
  onRefresh,
  capacityHint,
}: PalaceComposerScenePickerProps) {
  const { t } = useTranslation('palace');
  const { styles, theme } = useStyles();

  return (
    <>
      <View style={styles.headingRow}>
        <View style={styles.headingCopy}>
          <Text style={styles.label}>{t('chooseScene')}</Text>
          {availableSceneCount > 0 ? (
            <Text style={styles.sceneCount}>{availableSceneCount} {t('sceneCount')}</Text>
          ) : null}
        </View>
        {canExpand ? (
          <AnimatedPressable
            accessibilityRole="button"
            accessibilityLabel={showAllScenes ? t('hideScenes') : t('seeAllScenes')}
            onPress={onToggleAll}
            style={styles.toggleButton}>
            <Text style={styles.toggleText}>{showAllScenes ? t('hideScenes') : t('seeAllScenes')}</Text>
            {showAllScenes ? (
              <ChevronUp size={appIconSizes.smallPlus} color={theme.violetDeep} />
            ) : (
              <ChevronRight size={appIconSizes.smallPlus} color={theme.violetDeep} />
            )}
          </AnimatedPressable>
        ) : null}
      </View>

      {isLoading ? (
        <Text style={styles.helper}>{t('loadingScenes')}</Text>
      ) : availableSceneCount === 0 ? (
        <View style={styles.emptyScenes}>
          <Text style={styles.emptyIcon}>🖼️</Text>
          <Text style={styles.helper}>{t('noPublishedScenes')}</Text>
          <AppButton
            icon={RefreshCcw}
            label={t('refresh')}
            onPress={onRefresh}
            size="compact"
            style={styles.refreshButton}
            variant="secondary"
          />
        </View>
      ) : (
        <>
          {showAllScenes && canExpand ? (
            <View style={styles.searchWrap}>
              <Search size={appIconSizes.mediumPlus} color={theme.inkSoft} />
              <AppTextInput
                accessibilityLabel={t('searchScenes')}
                onChangeText={onSearchChange}
                placeholder={t('searchScenes')}
                placeholderTextColor={theme.inkSoft}
                selectionColor={theme.violetDeep}
                cursorColor={theme.violetDeep}
                style={styles.searchInput}
                value={search}
              />
            </View>
          ) : null}

          {visibleScenes.length > 0 ? (
            <View style={styles.sceneGrid}>
              {visibleScenes.map((scene) => {
                const fits = sceneFitsPalaceItems(scene, itemCount);
                const active = scene.id === selectedSceneId && fits;
                const lockedByLesson = requiredSceneId !== undefined && scene.id !== requiredSceneId;
                const disabled = !fits || lockedByLesson;
                return (
                  <AnimatedPressable
                    key={scene.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, disabled }}
                    disabled={disabled}
                    onPress={() => onSelectScene(scene)}
                    containerStyle={styles.sceneGridItem}
                    style={[
                      styles.sceneOption,
                      active && styles.sceneOptionActive,
                      !fits && styles.sceneOptionLimited,
                    ]}>
                    <AppImage
                      imageUrl={scene.imageUrl}
                      imageSource={scene.imageSource}
                      style={styles.sceneThumb}
                    />
                    <Text numberOfLines={1} style={styles.sceneName}>{scene.name}</Text>
                    <Text style={styles.sceneMeta}>
                      {scene.loci.length} {t('loci')}
                      {scene.isPremium ? ` · ${t('premium')}` : ''}
                      {!fits ? ` · ${capacityHint(scene)}` : ''}
                    </Text>
                  </AnimatedPressable>
                );
              })}
            </View>
          ) : (
            <Text style={styles.noMatchingScenes}>{t('noMatchingScenes')}</Text>
          )}
        </>
      )}
    </>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  headingRow: { alignItems: 'flex-end', flexDirection: 'row', justifyContent: 'space-between' },
  headingCopy: { flex: 1 },
  label: {
    color: theme.ink,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.small.fontSize,
    marginTop: appSpacing.lgPlus,
    marginBottom: appSpacing.micro,
  },
  sceneCount: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    marginBottom: appSpacing.smPlus,
  },
  toggleButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: appSpacing.microTight,
    borderRadius: appRadii.pill,
    backgroundColor: theme.violetTint,
    marginBottom: appSpacing.sm,
    paddingLeft: 11,
    paddingRight: 7,
  },
  toggleText: {
    color: theme.violetDeep,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
  },
  searchWrap: {
    alignItems: 'center',
    backgroundColor: theme.paper,
    borderColor: theme.line,
    borderRadius: appRadii.control,
    borderWidth: 1.5,
    flexDirection: 'row',
    gap: appSpacing.sm,
    marginBottom: appSpacing.compact,
    paddingHorizontal: appSpacing.md,
  },
  searchInput: {
    color: theme.ink,
    flex: 1,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.small.fontSize,
    minHeight: 44,
  },
  sceneGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  sceneGridItem: { marginBottom: appSpacing.compact, width: '48.5%' },
  noMatchingScenes: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    paddingVertical: appSpacing.lg,
    textAlign: 'center',
  },
  sceneOption: {
    width: '100%',
    borderRadius: appRadii.control,
    borderWidth: 1.5,
    borderColor: theme.line,
    backgroundColor: theme.paper,
    padding: appSpacing.smTight,
    minHeight: 145,
  },
  sceneOptionActive: { borderColor: theme.violetDeep, borderWidth: 2, backgroundColor: theme.violetTint },
  sceneOptionLimited: { opacity: 0.72 },
  sceneThumb: { height: 84, borderRadius: appRadii.r11 },
  sceneName: {
    color: theme.ink,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    marginTop: appSpacing.smTight,
  },
  sceneMeta: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    marginTop: appSpacing.micro,
  },
  emptyScenes: {
    borderWidth: 2,
    borderColor: theme.line,
    borderRadius: appRadii.card,
    backgroundColor: theme.paper,
    padding: appSpacing.lgPlus,
    alignItems: 'center',
  },
  emptyIcon: { fontSize: appArtworkSizes.small },
  helper: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    textAlign: 'center',
  },
  refreshButton: { alignSelf: 'center', marginTop: appSpacing.compact },
}));
