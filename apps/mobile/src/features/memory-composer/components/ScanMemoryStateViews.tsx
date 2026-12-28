import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import { AppButton } from '@/components/ui/AppButton';
import AnimatedPressable from '@/components/AnimatedPressable';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { MemoVocabularyArt } from '@/features/education/components/MemoVocabularyArt';
import { Camera, Check, Images, Plus, RefreshCcw } from '@/core/icons';
import { Image } from 'expo-image';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { MAX_OCR_ITEMS, parseOcrReviewText } from '../utils/ocr';
import { translations } from '@/core/i18n/i18n';
import { DraggableMemoryItemRow, MemoryItemReorderProvider } from '../components/DraggableMemoryItemRow';
import { ScanPhotoPreview } from '../components/ScanPhotoPreview';
import { ComposerMessageCard } from './ComposerMessageCard';
import type { EditableOcrItem } from '../hooks/useMemoryPhotoScan';

type Translation = (key: keyof typeof translations.en.memoryComposer) => string;

export function ChoosePhotoState({
  imageUri,
  message,
  onCamera,
  onLibrary,
  onRetry,
  t,
  description,
}: {
  imageUri: string | null;
  message: string | null;
  onCamera: () => void;
  onLibrary: () => void;
  onRetry: () => void;
  t: Translation;
  description?: string;
}) {
  const { styles, theme } = useScanMemoryStyles();
  return (
    <>
      <View style={styles.heroCard}>
        <View style={{ flexDirection: 'row', gap: appSpacing.md }}>
          {['apple', 'book', 'sun'].map(word => <MemoVocabularyArt key={word} word={word} size={66} />)}
        </View>
        <Text style={styles.heroTitle}>{t('scanCardTitle')}</Text>
        <Text style={styles.heroBody}>{description ?? t('scanCardBody')}</Text>
      </View>

      {imageUri ? (
        <View style={styles.previewCard}>
          <Image
            source={{ uri: imageUri }}
            contentFit="contain"
            style={styles.previewImage}
          />
          <View style={styles.previewActions}>
            <Text style={styles.previewLabel}>{t('scanTryAgain')}</Text>
            <AnimatedPressable onPress={onRetry} style={styles.smallAction}>
              <RefreshCcw size={appIconSizes.smallPlus} color={theme.inkSoft} />
              <Text style={styles.smallActionText}>{t('scanRetry')}</Text>
            </AnimatedPressable>
          </View>
        </View>
      ) : null}

      {message ? <ComposerMessageCard message={message} /> : null}

      <AppButton fullWidth icon={Camera} label={t('scanTakePhoto')} onPress={onCamera} size="large" style={styles.primaryButton} />
      <AppButton fullWidth icon={Images} label={t('scanChoosePhoto')} onPress={onLibrary} size="large" style={styles.secondaryButton} variant="secondary" />
      <Text style={styles.privacyNote}>{t('scanPrivacy')}</Text>
    </>
  );
}

export function ProcessingState({ imageUri, t }: { imageUri: string | null; t: Translation }) {
  const { styles, theme } = useScanMemoryStyles();
  return (
    <View style={styles.processingCard}>
      {imageUri ? (
        <Image source={{ uri: imageUri }} contentFit="contain" style={styles.processingImage} />
      ) : null}
      <View style={styles.processingSpinner}>
        <ActivityIndicator size="large" color={theme.violetDeep} />
      </View>
      <Text style={styles.processingTitle}>{t('scanProcessingTitle')}</Text>
      <Text style={styles.processingBody}>{t('scanProcessingBody')}</Text>
    </View>
  );
}

export function ReviewState({
  imageUri,
  items,
  quickEditText,
  reviewMode,
  message,
  onChange,
  onRemove,
  onMove,
  onDragStateChange,
  onAdd,
  onQuickEditChange,
  onReviewModeChange,
  onUse,
  onRetake,
  retakeLabel,
  onAddPhoto,
  addPhotoLabel,
  t,
}: {
  imageUri: string | null;
  items: EditableOcrItem[];
  quickEditText: string;
  reviewMode: 'quick' | 'items';
  message: string | null;
  onChange: (index: number, value: string) => void;
  onRemove: (index: number) => void;
  onMove: (from: number, to: number) => void;
  onDragStateChange: (dragging: boolean) => void;
  onAdd: () => void;
  onQuickEditChange: (value: string) => void;
  onReviewModeChange: (mode: 'quick' | 'items') => void;
  onUse: () => void;
  onRetake: () => void;
  retakeLabel?: string;
  onAddPhoto?: () => void;
  addPhotoLabel?: string;
  t: Translation;
}) {
  const { styles, theme } = useScanMemoryStyles();
  const visibleItemCount = reviewMode === 'quick'
    ? parseOcrReviewText(quickEditText).length
    : items.length;

  return (
    <>
      {imageUri ? (
        <ScanPhotoPreview
          imageUri={imageUri}
          openLabel={t('scanOpenPhoto')}
          closeLabel={t('scanClosePhoto')}
        />
      ) : null}
      <View style={styles.reviewIntro}>
        <View style={styles.reviewIcon}>
          <Check size={appIconSizes.xlargePlus} color={theme.grass} strokeWidth={3} />
        </View>
        <View style={styles.reviewCopy}>
          <Text style={styles.reviewTitle}>{t('scanReviewHeading')}</Text>
          <Text style={styles.reviewBody}>{reviewMode === 'quick' ? t('scanQuickEditHint') : t('scanReviewHint')}</Text>
        </View>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>
            {t('scanReviewCount').replace('{count}', String(visibleItemCount)).replace('{max}', String(onAddPhoto ? 50 : MAX_OCR_ITEMS))}
          </Text>
        </View>
      </View>

      {message ? <ComposerMessageCard message={message} /> : null}

      <View style={styles.reviewModeSwitch} accessibilityRole="tablist">
        <AnimatedPressable
          accessibilityRole="tab"
          accessibilityState={{ selected: reviewMode === 'quick' }}
          onPress={() => onReviewModeChange('quick')}
          style={[styles.reviewModeButton, reviewMode === 'quick' && styles.reviewModeButtonSelected]}>
          <Text style={[styles.reviewModeText, reviewMode === 'quick' && styles.reviewModeTextSelected]}>{t('scanQuickEdit')}</Text>
        </AnimatedPressable>
        <AnimatedPressable
          accessibilityRole="tab"
          accessibilityState={{ selected: reviewMode === 'items' }}
          onPress={() => onReviewModeChange('items')}
          style={[styles.reviewModeButton, reviewMode === 'items' && styles.reviewModeButtonSelected]}>
          <Text style={[styles.reviewModeText, reviewMode === 'items' && styles.reviewModeTextSelected]}>{t('scanItemEdit')}</Text>
        </AnimatedPressable>
      </View>

      {reviewMode === 'quick' ? (
        <View style={styles.quickEditCard}>
          <TextInput
            accessibilityLabel={t('scanQuickEdit')}
            value={quickEditText}
            onChangeText={onQuickEditChange}
            multiline
            maxLength={MAX_OCR_ITEMS * 501}
            placeholder={t('scanQuickEditPlaceholder')}
            placeholderTextColor={theme.inkSoft}
            selectionColor={theme.violetDeep}
            cursorColor={theme.violetDeep}
            textAlignVertical="top"
            style={styles.quickEditInput}
          />
        </View>
      ) : (
        <>
          <MemoryItemReorderProvider>
            <View style={styles.itemList}>
              {items.map((item, index) => (
                <DraggableMemoryItemRow
                  key={item.id}
                  item={item}
                  index={index}
                  itemCount={items.length}
                  placeholder={t('scanItemPlaceholder')}
                  removeLabel={t('removeAccessibility')}
                  reorderLabel={t('scanReorderItem')}
                  reorderHint={t('scanReorderHint')}
                  onChange={(value) => onChange(index, value)}
                  onRemove={() => onRemove(index)}
                  onMove={onMove}
                  onDragStateChange={onDragStateChange}
                />
              ))}
              {!items.length ? <Text style={styles.emptyItems}>{t('scanNoText')}</Text> : null}
            </View>
          </MemoryItemReorderProvider>
          <AnimatedPressable onPress={onAdd} style={styles.addItemButton}>
            <Plus size={appIconSizes.mediumPlus} color={theme.berryDeep} />
            <Text style={styles.addItemText}>{t('scanAddItem')}</Text>
          </AnimatedPressable>
        </>
      )}
      <AppButton fullWidth icon={Check} label={t('scanUseItems')} onPress={onUse} size="large" style={styles.primaryButton} />
      {onAddPhoto && addPhotoLabel ? <AppButton fullWidth icon={Plus} label={addPhotoLabel} onPress={onAddPhoto} size="large" style={styles.secondaryButton} variant="secondary" /> : null}
      <AppButton fullWidth icon={RefreshCcw} label={retakeLabel ?? t('scanRetake')} onPress={onRetake} size="large" style={styles.secondaryButton} variant="secondary" />
    </>
  );
}

export const useScanMemoryStyles = createThemedStyles((theme) => StyleSheet.create({
  heroCard: {
    alignItems: 'center', borderRadius: appRadii.card, backgroundColor: theme.mintTint, padding: appSpacing.lgPlus,
  },
  heroTitle: {
    color: theme.ink,
    fontFamily: typography.displayExtraBold,
    fontSize: appTextStyles.screenTitle.fontSize,
    marginTop: appSpacing.md,
  },
  heroBody: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.small.fontSize,
    lineHeight: appTextStyles.small.lineHeight,
    marginTop: appSpacing.fine,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: appSpacing.sm,
    borderRadius: appRadii.control,
    backgroundColor: theme.sunTint,
    marginTop: appSpacing.lgTight,
    padding: appSpacing.mdTight,
  },
  tipEmoji: { fontSize: appTextStyles.cardTitle.fontSize },
  tipText: {
    flex: 1,
    color: theme.inkSoft,
    fontFamily: typography.bodyBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
  },
  previewCard: {
    borderRadius: appRadii.card,
    borderWidth: 2,
    borderColor: theme.line,
    backgroundColor: theme.paper,
    marginTop: appSpacing.mdPlus,
    overflow: 'hidden',
  },
  previewImage: { width: '100%', height: 170 },
  previewActions: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: appSpacing.mdPlus,
  },
  previewLabel: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize },
  smallAction: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: appSpacing.fine,
    paddingHorizontal: appSpacing.smTight,
  },
  smallActionText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  primaryButton: { marginTop: appSpacing.lg },
  secondaryButton: { marginTop: appSpacing.mdPlus },
  privacyNote: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    textAlign: 'center',
    marginTop: appSpacing.comfortable,
    paddingHorizontal: appSpacing.md,
  },
  processingCard: {
    borderRadius: appRadii.card,
    borderWidth: 2,
    borderColor: theme.line,
    backgroundColor: theme.paper,
    overflow: 'hidden',
    paddingBottom: appSpacing.xlPlus,
  },
  processingImage: { width: '100%', height: 265, opacity: 0.78 },
  processingSpinner: { alignItems: 'center', justifyContent: 'center', marginTop: -25 },
  processingTitle: {
    color: theme.ink,
    fontFamily: typography.displayExtraBold,
    fontSize: appTextStyles.sectionTitle.fontSize,
    textAlign: 'center',
    marginTop: appSpacing.comfortable,
  },
  processingBody: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    textAlign: 'center',
    marginTop: appSpacing.fine,
    paddingHorizontal: appSpacing.xlPlus,
  },
  reviewIntro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: appSpacing.mdTight,
    borderRadius: appRadii.card,
    borderWidth: 2,
    borderColor: theme.successLine,
    backgroundColor: theme.successSurface,
    marginTop: appSpacing.comfortable,
    padding: appSpacing.mdPlus,
  },
  reviewIcon: {
    width: 39,
    height: 39,
    borderRadius: appRadii.control,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.successTint,
  },
  reviewCopy: { flex: 1 },
  reviewTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize },
  reviewBody: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    lineHeight: appTextStyles.figmaCaption.lineHeight,
    marginTop: appSpacing.micro,
  },
  countBadge: {
    borderRadius: appRadii.pill,
    backgroundColor: theme.successTint,
    paddingHorizontal: appSpacing.sm,
    paddingVertical: appSpacing.fine,
  },
  countBadgeText: { color: theme.successText, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  reviewModeSwitch: { flexDirection: 'row', gap: appSpacing.tight, borderRadius: appRadii.control, backgroundColor: theme.violetTint, padding: appSpacing.xs, marginTop: appSpacing.mdPlus },
  reviewModeButton: { minHeight: 40, flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.r11, paddingHorizontal: appSpacing.sm },
  reviewModeButtonSelected: { backgroundColor: theme.paper, boxShadow: '0px 2px 5px rgba(43, 42, 61, 0.1)' },
  reviewModeText: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize },
  reviewModeTextSelected: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold },
  quickEditCard: { borderRadius: appRadii.control, borderWidth: 1.5, borderColor: theme.line, backgroundColor: theme.paper, padding: appSpacing.md, marginTop: appSpacing.compact },
  quickEditCaption: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, marginBottom: appSpacing.tight },
  quickEditInput: { minHeight: 210, maxHeight: 360, color: theme.ink, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaBody.fontSize, lineHeight: appTextStyles.figmaBody.lineHeight, padding: appSpacing.compact, borderRadius: appRadii.control, borderWidth: 1.5, borderColor: theme.line, backgroundColor: theme.canvas },
  quickEditCount: { alignSelf: 'flex-end', color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.tight },
  itemList: { gap: appSpacing.sm, marginTop: appSpacing.mdPlus },
  emptyItems: {
    color: theme.inkSoft,
    fontFamily: typography.bodySemibold,
    fontSize: appTextStyles.figmaCaption.fontSize,
    textAlign: 'center',
    paddingVertical: appSpacing.xl,
  },
  addItemButton: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: appSpacing.tight,
    borderRadius: appRadii.control,
    borderWidth: 1.5,
    borderColor: theme.berryLine,
    backgroundColor: theme.berryTint,
    marginTop: appSpacing.md,
  },
  addItemText: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
}));

