import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import CustomBottomSheetModal from '@/components/CustomBottomSheetModal';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoryActionRow } from './MemoryActionRow';
import type { MemorySet } from '@/features/memory-sets';
import { typography } from '@/theme/typography';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { Archive, ArchiveRestore, Copy, Layers, Globe2, LockKeyhole, Trash2 } from '@/core/icons';
import { forwardRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type MemoryActionsSheetProps = {
  memorySet?: MemorySet;
  isBusy?: boolean;
  onDismiss: () => void;
  onDuplicate?: (memorySet: MemorySet) => void;
  onToggleArchived?: (memorySet: MemorySet) => void;
  onDelete?: (memorySet: MemorySet) => void;
  onRequestVisibility?: (memorySet: MemorySet) => void;
  onMove?: (memorySet: MemorySet) => void;
};

export const MemoryActionsSheet = forwardRef<BottomSheetModal, MemoryActionsSheetProps>(
  ({ memorySet, isBusy = false, onDismiss, onDuplicate, onToggleArchived, onDelete, onRequestVisibility, onMove }, ref) => {
  const { styles, theme } = useStyles();
    const { t } = useTranslation('library');
    const insets = useSafeAreaInsets();
    const isArchived = memorySet?.status === 'archived';

    return (
      <CustomBottomSheetModal
        ref={ref}
        enableDynamicSizing
        onDismiss={onDismiss}
        backgroundStyle={styles.sheetBackground}>
        <BottomSheetView
          style={[styles.content, { paddingBottom: Math.max(insets.bottom, 18) }]}>
          <Text numberOfLines={1} style={styles.title}>{memorySet?.title ?? ''}</Text>
          <Text style={styles.description}>{t('actionsDescription')}</Text>

          <View style={styles.actions}>
            {onDuplicate ? <MemoryActionRow
              label={t('duplicate')}
              icon={<Copy size={appIconSizes.xlarge} color={theme.violetDeep} />}
              iconBackground={theme.violetTint}
              disabled={!memorySet || isBusy}
              onPress={() => memorySet && onDuplicate(memorySet)}
            /> : null}
            {onRequestVisibility ? <MemoryActionRow
              label={memorySet?.visibility === 'public' ? t('makePrivate') : t('makePublic')}
              icon={memorySet?.visibility === 'public' ? <LockKeyhole size={appIconSizes.xlarge} color={theme.inkSoft} /> : <Globe2 size={appIconSizes.xlarge} color={theme.grass} />}
              iconBackground={memorySet?.visibility === 'public' ? theme.canvas : theme.mintTint}
              disabled={!memorySet || isBusy}
              onPress={() => memorySet && onRequestVisibility(memorySet)}
            /> : null}
            {onToggleArchived ? <MemoryActionRow
              label={isArchived ? t('restore') : t('archive')}
              icon={isArchived
                ? <ArchiveRestore size={appIconSizes.xlarge} color={theme.grass} />
                : <Archive size={appIconSizes.xlarge} color={theme.inkSoft} />}
              iconBackground={isArchived ? theme.mintTint : theme.canvas}
              disabled={!memorySet || isBusy}
              onPress={() => memorySet && onToggleArchived(memorySet)}
            /> : null}
            {onMove ? <MemoryActionRow
              label={t('moveToFolder')}
              icon={<Layers size={appIconSizes.xlarge} color={theme.violetDeep} />}
              iconBackground={theme.violetTint}
              disabled={!memorySet || isBusy}
              onPress={() => memorySet && onMove(memorySet)}
            /> : null}
            {onDelete ? <MemoryActionRow
              label={t('delete')}
              icon={<Trash2 size={appIconSizes.xlarge} color={theme.berryDeep} />}
              iconBackground={theme.berryTint}
              destructive
              disabled={!memorySet || isBusy}
              onPress={() => memorySet && onDelete(memorySet)}
            /> : null}
          </View>

          {isBusy ? (
            <View style={styles.busyRow}>
              <ActivityIndicator size="small" color={theme.violetDeep} />
              <Text style={styles.busyText}>{t('updatingMemory')}</Text>
            </View>
          ) : null}
        </BottomSheetView>
      </CustomBottomSheetModal>
    );
  },
);

MemoryActionsSheet.displayName = 'MemoryActionsSheet';

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  sheetBackground: { backgroundColor: theme.paper, borderRadius: appRadii.r30 },
  content: { paddingHorizontal: appSpacing.xl, paddingTop: appSpacing.md },
  title: {
    color: theme.ink,
    fontFamily: typography.displayExtraBold,
    fontSize: appTextStyles.screenTitle.fontSize,
  },
  description: {
    color: theme.inkSoft,
    fontSize: appTextStyles.small.fontSize,
    lineHeight: appTextStyles.small.lineHeight,
    marginTop: appSpacing.fine,
  },
  actions: {
    backgroundColor: theme.canvas,
    borderColor: theme.line,
    borderRadius: appRadii.card,
    borderWidth: 1.5,
    gap: appSpacing.microPlus,
    marginTop: appSpacing.lgPlus,
    overflow: 'hidden',
    padding: appSpacing.xs,
  },
  busyRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: appSpacing.sm,
    justifyContent: 'center',
    minHeight: 36,
    paddingTop: appSpacing.compact,
  },
  busyText: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize },
}));
