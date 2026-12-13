import type { MemorySet } from '@/features/memory-sets';
import { AppImage } from '@/components/AppImage';
import { LearningLibraryCardSurface } from '@/features/education/components/LearningLibraryCard';
import { useTranslation } from '@/core/i18n/useTranslation';

export function MemoryLibraryItemCard({ memorySet, reviewAt, onOpen, onActions, layout, coverImageUrl, coverImageSource }: {
  memorySet: MemorySet; reviewAt?: string; onOpen: () => void; onActions: () => void;
  layout: 'row' | 'grid'; coverImageUrl?: string; coverImageSource?: number;
}) {
  const { t, language } = useTranslation('library'); const palace = memorySet.techniqueKey === 'palace';
  const draft = memorySet.status === 'draft'; const archived = memorySet.status === 'archived';
  const validDate = reviewAt && Number.isFinite(Date.parse(reviewAt));
  const due = !!validDate && Date.parse(reviewAt!) <= Date.now();
  const reviewDate = validDate ? new Date(reviewAt!).toLocaleDateString(language === 'zh' ? 'zh-CN' : 'en-MY') : undefined;
  const status = archived ? t('statusArchived') : draft ? t('memoryCardFinishSetup') : due ? t('memoryCardReviewDue')
    : reviewDate ? t('memoryCardReviewDate', { date: reviewDate }) : t('memoryCardReady');
  return <LearningLibraryCardSurface grid={layout === 'grid'} title={memorySet.title}
    source={`${t(palace ? 'techniquePalace' : 'techniqueNumberPeg')} · ${t(memorySet.visibility === 'public' ? 'statusPublic' : 'statusPrivate')}`}
    metadata={`${memorySet.items.length} ${t(memorySet.items.length === 1 ? 'item' : 'items')}`} mark={palace ? t('palaces') : t('numberPeg')}
    status={status} draft={draft} complete={!draft && !archived && !due} action={archived ? t('memoryCardViewContent') : draft ? t('memoryCardContinueSetup') : t('memoryCardOpenPractice')}
    onPress={onOpen} onRemove={onActions} removeLabel={`${t('memoryCardMoreActions')} · ${memorySet.title}`} menuIcon="ellipsis-horizontal" coverIcon={palace ? 'business-outline' : 'keypad-outline'}
    coverArtwork={palace && (coverImageUrl || coverImageSource) ? <AppImage imageUrl={coverImageUrl} imageSource={coverImageSource} style={{ width: '100%', height: '100%' }} /> : undefined} />;
}
