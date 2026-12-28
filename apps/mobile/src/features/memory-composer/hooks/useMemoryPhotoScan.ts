import { useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { useTranslation } from '@/core/i18n/useTranslation';
import { reorderItems } from '../utils/reorderItems';
import { extractMemoryItems, MAX_OCR_ITEMS, OcrError, parseOcrReviewText, recognizeMemoryPhoto, type OcrItem } from '../utils/ocr';
import { mergeOcrPages } from '../utils/ocrParsing';

export type EditableOcrItem = OcrItem & { id: string };

type ScanPhase = 'choose' | 'processing' | 'review';

let nextOcrItemId = 0;
const makeEditableItem = (item: OcrItem): EditableOcrItem => ({
  ...item,
  id: `ocr-item-${++nextOcrItemId}`,
});

export function useMemoryPhotoScan() {
  const { t } = useTranslation('memoryComposer');
  const [phase, setPhase] = useState<ScanPhase>('choose');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [items, setItems] = useState<EditableOcrItem[]>([]);
  const [quickEditText, setQuickEditText] = useState('');
  const [reviewMode, setReviewMode] = useState<'quick' | 'items'>('quick');
  const [message, setMessage] = useState<string | null>(null);
  const [isReordering, setIsReordering] = useState(false);

  const runOcr = async (uri: string, append = false, returnToReview = false, previousImageUri?: string | null) => {
    setMessage(null);
    const previous = append ? (reviewMode === 'quick' ? parseOcrReviewText(quickEditText).map((value, index) => {
      const item = items[index];
      return item && item.value === value ? item : makeEditableItem({ value, needsReview: false });
    }) : items.filter(item => item.value.trim())) : [];
    setPhase('processing');
    try {
      const recognizedItems = extractMemoryItems(await recognizeMemoryPhoto(uri));
      const merged = mergeOcrPages(previous, recognizedItems.map(makeEditableItem));
      if (!merged) {
        if (append || returnToReview) setImageUri(previousImageUri ?? null);
        setPhase('review');
        setMessage(t('maxItemsMessage'));
        return;
      }
      setItems(merged);
      setQuickEditText(merged.map((item) => item.value).join('\n'));
      setReviewMode('quick');
      setPhase('review');
      if (!recognizedItems.length) setMessage(t('scanNoText'));
    } catch (error) {
      if (append || returnToReview) setImageUri(previousImageUri ?? null);
      setPhase(append || returnToReview ? 'review' : 'choose');
      if (error instanceof OcrError) {
        setMessage(error.code === 'native-missing'
          ? t('scanNativeUnavailable')
          : error.code === 'unsupported'
            ? t('scanUnsupported')
            : t('scanFailed'));
      } else {
        setMessage(t('scanFailed'));
      }
    }
  };

  const choosePhoto = async (source: 'camera' | 'library', append = false) => {
    setMessage(null);
    try {
      const permission = source === 'camera'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setMessage(t('scanPermission'));
        return;
      }

      const result = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, quality: 0.85 });
      const asset = result.canceled ? null : result.assets?.[0];
      if (!asset?.uri) return;

      setImageUri(asset.uri);
      await runOcr(asset.uri, append, phase === 'review', imageUri);
    } catch {
      setPhase(append || phase === 'review' ? 'review' : 'choose');
      setMessage(t('scanFailed'));
    }
  };

  const updateItem = (index: number, value: string) => {
    setItems((current) => current.map((item, itemIndex) =>
      itemIndex === index ? { ...item, value, needsReview: false } : item));
  };

  const removeItem = (index: number) => {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const addItem = () => {
    if (items.length >= MAX_OCR_ITEMS) {
      setMessage(t('maxItemsMessage'));
      return;
    }
    setItems((current) => [...current, makeEditableItem({ value: '', needsReview: true })]);
    setMessage(null);
  };

  const moveItem = (from: number, to: number) => {
    setItems((current) => reorderItems(current, from, to));
  };

  const changeReviewMode = (mode: 'quick' | 'items') => {
    if (mode === 'items') {
      setItems(parseOcrReviewText(quickEditText).map((value, index) => {
        const previous = items[index];
        return previous
          ? { ...previous, value, needsReview: previous.value === value && previous.needsReview }
          : makeEditableItem({ value, needsReview: false });
      }));
    } else {
      setQuickEditText(items.map((item) => item.value).join('\n'));
    }
    setReviewMode(mode);
  };

  const getReviewedItems = () => reviewMode === 'quick'
    ? parseOcrReviewText(quickEditText)
    : items.map((item) => item.value.trim()).filter(Boolean);

  return {
    phase, setPhase,
    imageUri,
    items,
    quickEditText, setQuickEditText,
    reviewMode,
    message, setMessage,
    isReordering, setIsReordering,
    runOcr,
    choosePhoto,
    updateItem,
    removeItem,
    addItem,
    moveItem,
    changeReviewMode,
    getReviewedItems,
  };
}
