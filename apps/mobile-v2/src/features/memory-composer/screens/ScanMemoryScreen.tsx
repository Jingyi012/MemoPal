import { CommonHeader } from '@/components/CommonHeader';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { usePreventRemove } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';
import { appSpacing } from '@/theme/designSystem';
import { MAX_OCR_ITEMS } from '../utils/ocr';
import { consumeOcrDraft, saveOcrDraft, type OcrDraft } from '../utils/ocrDraftStore';
import { firstParam } from '../utils/composerParams';
import { mergeScannedDraftItems } from '../utils/mergeScannedDraftItems';
import { useMemoryPhotoScan } from '../hooks/useMemoryPhotoScan';
import { ChoosePhotoState, ProcessingState, ReviewState } from '../components/ScanMemoryStateViews';

export default function ScanMemoryScreen() {
  const styles = screenStyles;
  const router = useRouter();
  const params = useLocalSearchParams<{ auto?: string; courseLanguage?: string; sourceDraftId?: string | string[]; destination?: string | string[]; roomId?: string | string[]; memoryFolderId?: string | string[] }>();
  const { t, language } = useTranslation('memoryComposer');
  const destination = firstParam(params.destination);
  const wordListDestination = destination !== 'study';
  const scan = useMemoryPhotoScan();
  const {
    phase, setPhase, imageUri, items, quickEditText, setQuickEditText, reviewMode,
    message, setMessage, isReordering, setIsReordering, runOcr, choosePhoto,
    updateItem, removeItem, addItem, moveItem, changeReviewMode, getReviewedItems,
  } = scan;
  const [sourceDraft, setSourceDraft] = useState<OcrDraft | null>(null);
  const consumedSourceId = useRef<string | undefined>(undefined);
  const [exitRoute, setExitRoute] = useState<`/education/${'word-list-import' | 'create-course'}${'' | `?${string}`}` | null>(null);
  usePreventRemove(!exitRoute, () => handleBack());
  useEffect(() => {
    if (!exitRoute) return;
    if (wordListDestination) router.dismissTo(exitRoute);
    else router.replace(exitRoute);
  }, [exitRoute, wordListDestination, router]);

  useEffect(() => {
    const id = firstParam(params.sourceDraftId);
    if (consumedSourceId.current === id) return;
    consumedSourceId.current = id;
    setSourceDraft(consumeOcrDraft(id));
  }, [params.sourceDraftId]);

  const useItems = () => {
    const cleanedItems = getReviewedItems();
    if (!cleanedItems.length) {
      setMessage(t('scanNoItems'));
      return;
    }
    const existingItems = sourceDraft?.items ?? [];
    const mergedItems = mergeScannedDraftItems(existingItems, cleanedItems);
    if (wordListDestination && mergedItems.length > 50) {
      setMessage(language === 'zh' ? '一个词表最多包含 50 条，请先移除多余内容；其余内容可创建另一个词表。' : 'A word list can contain up to 50 entries. Remove the extras and create another list for them.');
      return;
    }
    if (mergedItems.length > MAX_OCR_ITEMS) {
      setMessage(t('maxItemsMessage'));
      return;
    }
    const draftId = saveOcrDraft(mergedItems, {
      title: sourceDraft?.title,
      goalType: sourceDraft?.goalType,
      languageCode: sourceDraft?.languageCode ?? params.courseLanguage, groupSize: sourceDraft?.groupSize, studyEditor: sourceDraft?.studyEditor,
    });
    const target = wordListDestination ? '/education/word-list-import' : '/education/create-course';
    const roomId = firstParam(params.roomId);
    const folderId = firstParam(params.memoryFolderId);
    const route = `${target}?ocrDraftId=${encodeURIComponent(draftId)}${wordListDestination && params.auto === '0' ? '&auto=0' : ''}${wordListDestination && roomId ? `&roomId=${encodeURIComponent(roomId)}` : ''}${wordListDestination && folderId ? `&memoryFolderId=${encodeURIComponent(folderId)}` : ''}` as const;
    setExitRoute(route);
  };

  const handleBack = () => {
    if (phase === 'review') {
      setPhase('choose');
      return;
    }

    if (wordListDestination) {
      const roomId = firstParam(params.roomId);
      const folderId = firstParam(params.memoryFolderId);
      const search = new URLSearchParams();
      if (roomId) search.set('roomId', roomId);
      if (folderId) search.set('memoryFolderId', folderId);
      setExitRoute(search.size ? `/education/word-list-import?${search}` : '/education/word-list-import');
      return;
    }

    const draftId = saveOcrDraft(sourceDraft?.items ?? [], {
      title: sourceDraft?.title, languageCode: sourceDraft?.languageCode, groupSize: sourceDraft?.groupSize, studyEditor: sourceDraft?.studyEditor,
    });
    setExitRoute(`/education/create-course?ocrDraftId=${encodeURIComponent(draftId)}`);
  };

  return (
    <KeyboardAvoidingView
      style={styles.page}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <CommonHeader
        showAiCredits={false}
        title={phase === 'choose' ? t('scanStudyTitle') : phase === 'processing' ? t('scanProcessingTitle') : t('scanReviewTitle')}
        backAction={handleBack}
      />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        scrollEnabled={!isReordering}
        showsVerticalScrollIndicator={false}>
        {phase === 'choose' ? (
          <ChoosePhotoState
            imageUri={imageUri}
            message={message}
            onCamera={() => void choosePhoto('camera')}
            onLibrary={() => void choosePhoto('library')}
            onRetry={() => imageUri && void runOcr(imageUri)}
            t={t}
            description={wordListDestination ? t('scanWordListCardDescription')
              : t('scanStudyCardDescription')}
          />
        ) : phase === 'processing' ? (
          <ProcessingState imageUri={imageUri} t={t} />
        ) : (
          <ReviewState
            imageUri={imageUri}
            items={items}
            quickEditText={quickEditText}
            reviewMode={reviewMode}
            message={message}
            onChange={updateItem}
            onRemove={removeItem}
            onMove={moveItem}
            onDragStateChange={setIsReordering}
            onAdd={addItem}
            onQuickEditChange={setQuickEditText}
            onReviewModeChange={changeReviewMode}
            onUse={useItems}
            onRetake={() => void choosePhoto('camera')}
            retakeLabel={wordListDestination ? (language === 'zh' ? '重新拍摄（替换全部）' : 'Retake (replace all pages)') : undefined}
            onAddPhoto={wordListDestination ? () => void choosePhoto('camera', true) : undefined}
            addPhotoLabel={wordListDestination ? (language === 'zh' ? '扫描下一页' : 'Scan another page') : undefined}
            t={t}
          />
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}


const screenStyles = StyleSheet.create({
  page: { flex: 1, backgroundColor: 'transparent' },
  content: { padding: appSpacing.lg, paddingBottom: appSpacing.spaciousPlus },
});
