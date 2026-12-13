import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import CustomBottomSheetModal from '@/components/CustomBottomSheetModal';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { useTranslation } from '@/core/i18n/useTranslation';
import { MemoryActionRow } from './MemoryActionRow';
import type { MemoryFolder } from '../types/memoryFolder.types';
import { typography } from '@/theme/typography';
import { BottomSheetModal, BottomSheetView } from '@gorhom/bottom-sheet';
import { Pencil, Trash2 } from '@/core/icons';
import { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type Props = {
  collection?: MemoryFolder;
  onRename: (collection: MemoryFolder) => void;
  onDelete: (collection: MemoryFolder) => void;
  onDismiss: () => void;
};

export const MemoryFolderActionsSheet = forwardRef<BottomSheetModal, Props>(
  ({ collection, onRename, onDelete, onDismiss }, ref) => {
    const { styles, theme } = useStyles();
    const { t } = useTranslation('library');
    const insets = useSafeAreaInsets();

    return <CustomBottomSheetModal ref={ref} enableDynamicSizing onDismiss={onDismiss} backgroundStyle={styles.sheetBackground}>
      <BottomSheetView style={[styles.content, { paddingBottom: Math.max(insets.bottom, 18) }]}>
        <Text numberOfLines={1} style={styles.title}>{collection?.name ?? ''}</Text>
        <Text style={styles.description}>{t('collectionActionsDescription')}</Text>
        <View style={styles.actions}>
          <MemoryActionRow label={t('editCollection')} icon={<Pencil size={appIconSizes.xlarge} color={theme.violetDeep} />} iconBackground={theme.violetTint}
            disabled={!collection} onPress={() => collection && onRename(collection)} />
          <MemoryActionRow label={t('deleteFolder')} icon={<Trash2 size={appIconSizes.xlarge} color={theme.berryDeep} />} iconBackground={theme.berryTint}
            destructive disabled={!collection} onPress={() => collection && onDelete(collection)} />
        </View>
      </BottomSheetView>
    </CustomBottomSheetModal>;
  },
);

MemoryFolderActionsSheet.displayName = 'MemoryFolderActionsSheet';

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  sheetBackground: { backgroundColor: theme.paper, borderRadius: appRadii.r30 },
  content: { paddingHorizontal: appSpacing.xl, paddingTop: appSpacing.md },
  title: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize },
  description: { color: theme.inkSoft, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight, marginTop: appSpacing.fine },
  actions: { backgroundColor: theme.canvas, borderColor: theme.line, borderRadius: appRadii.card, borderWidth: 1.5, gap: appSpacing.microPlus, marginTop: appSpacing.lgPlus, overflow: 'hidden', padding: appSpacing.xs },
}));
