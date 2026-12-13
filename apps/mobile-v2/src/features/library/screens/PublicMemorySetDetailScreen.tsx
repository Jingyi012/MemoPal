import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import {appIconSizes, appArtworkSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { ActionMenuSheet } from '@/components/ActionMenuSheet';
import { ScreenActionDock } from '@/components/ScreenActionDock';
import { HeaderIconButton } from '@/components/ui/HeaderIconButton';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { AppButton } from '@/components/ui/AppButton';
import AnimatedPressable from '@/components/AnimatedPressable';
import { CommonHeader } from '@/components/CommonHeader';
import LoadingView from '@/components/LoadingView';
import { ConfirmModal } from '@/components/ConfirmModal';
import { useTranslation, type TranslationFunction, type TranslationKey } from '@/core/i18n/useTranslation';
import { useCommunityMemorySet, useCopyCommunityMemorySet, useReportCommunityMemorySet, useSetCommunityMemorySetHelpful, useSetCommunityMemorySetBookmark } from '@/features/memory-sets';
import type { CommunityMemorySetDetail } from '@/features/memory-sets';
import { memopalThemes } from '@/theme/memopalTheme';
import { typography } from '@/theme/typography';
import { getNumberPegErrorMessage } from '@/features/number-peg/utils/numberPegErrors';
import { AppImage } from '@/components/AppImage';
import { Href, useRouter } from 'expo-router';
import * as Linking from 'expo-linking';
import { MoreHorizontal, Bookmark, Copy, Flag, RefreshCcw, Share2, Star } from '@/core/icons';
import { useState } from 'react';
import Toast from 'react-native-toast-message';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useColorScheme } from 'nativewind';
import { useNetworkStatus } from '@/core/hooks/useNetworkStatus';

export function PublicMemorySetDetailScreen({ memorySetId }: { memorySetId: string }) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('library');
  const { t: memoryDetailsT } = useTranslation('memoryDetails');
  const { colorScheme } = useColorScheme();
  const activeTheme = memopalThemes[colorScheme ?? 'light'];
  const router = useRouter();
  const { isOffline, canShowRequestErrors } = useNetworkStatus();
  const query = useCommunityMemorySet(memorySetId);
  const copyMutation = useCopyCommunityMemorySet();
  const reportMutation = useReportCommunityMemorySet();
  const helpfulMutation = useSetCommunityMemorySetHelpful();
  const bookmarkMutation = useSetCommunityMemorySetBookmark();
  const [confirmCopy, setConfirmCopy] = useState(false);
  const [confirmReport, setConfirmReport] = useState(false);
  const [reportReason, setReportReason] = useState('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [sharing, setSharing] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  if (!isOffline && query.isLoading) return <LoadingView description={t('discoverLoading')} />;
  if (!query.data) return <View style={styles.page}><CommonHeader title={canShowRequestErrors ? t('discoverUnavailable') : t('discoverEyebrow')} backAction={() => router.back()} />{canShowRequestErrors ? <View style={styles.error}><Text style={styles.emptyEmoji}>🫧</Text><Text style={styles.emptyTitle}>{t('discoverUnavailable')}</Text><Text style={styles.emptyBody}>{t('connectionRetry')}</Text><AppButton icon={RefreshCcw} label={t('retry')} onPress={() => void query.refetch()} size="compact" style={styles.retry} variant="secondary" /></View> : null}</View>;

  const memorySet = query.data;
  const isAuthor = memorySet.existingCopyId === memorySet.id;
  const copy = () => {
    setConfirmCopy(false);
    copyMutation.mutate(memorySet.id, {
      onSuccess: (result) => {
        Toast.show({ type: 'success', text1: result.alreadyCopied ? t('alreadyInLibrary') : t('copiedToLibrary') });
        router.replace(`/memory-details/${result.memorySet.id}` as Href);
      },
      onError: (error) => Toast.show({ type: 'error', text1: t('copyError'), text2: getNumberPegErrorMessage(error, t('copyError')) }),
    });
  };
  const toggleBookmark = () => bookmarkMutation.mutate({ memorySetId: memorySet.id, isBookmarked: !memorySet.isBookmarked }, {
    onSuccess: () => Toast.show({ type: 'success', text1: t(memorySet.isBookmarked ? 'communityBookmarkRemoved' : 'communityBookmarked') }),
    onError: () => Toast.show({ type: 'error', text1: t('communityBookmarkError') }),
  });
  const shareMemorySet = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const url = Linking.createURL(`community/memory-sets/${encodeURIComponent(memorySet.id)}`);
      await Share.share({ message: `${memorySet.title}\n${url}`, title: t('shareCommunityMemoryTitle') });
    } catch {
      Toast.show({ type: 'error', text1: t('shareCommunityMemoryError') });
    } finally {
      setSharing(false);
    }
  };

  return <View style={styles.page}>
    <CommonHeader showAiCredits={false} title={t('details')} backAction={() => router.back()} actions={[
      { component: <HeaderIconButton icon={Bookmark} accessibilityLabel={t(memorySet.isBookmarked ? 'communityBookmarkRemoveAction' : 'communityBookmarkAction')} onPress={toggleBookmark} selected={memorySet.isBookmarked} disabled={bookmarkMutation.isPending} /> },
      { component: <HeaderIconButton icon={MoreHorizontal} accessibilityLabel={t('openActions')} onPress={() => setMenuOpen(true)} /> },
    ]} />
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <HeroCard memorySet={memorySet} t={t} />
      <View style={styles.ownerCard}>
        <View style={styles.avatar}>{memorySet.author.avatarUrl ? <AppImage imageUrl={memorySet.author.avatarUrl} style={styles.avatarImage} /> : <Text style={styles.avatarText}>{memorySet.author.displayName.slice(0, 1).toUpperCase()}</Text>}</View>
        <View style={styles.ownerCopy}><Text style={styles.ownerLabel}>{t('createdBy')}</Text><Text style={styles.ownerName}>{memorySet.author.displayName}</Text></View>
        <Text style={styles.publicLabel}>{t('publicBadge')}</Text>
      </View>
      <View style={styles.stats}><Stat label={t('items')} value={String(memorySet.itemCount)} /><Stat label={t('copies')} value={String(memorySet.copyCount)} /><Stat label={t('helpfulCount')} value={String(memorySet.helpfulCount)} /><Stat label={t('goalLabel')} value={goalLabel(memorySet.goalType, t)} /></View>
      {memorySet.description ? <Text style={styles.description}>{memorySet.description}</Text> : null}
      {!isAuthor ? <AnimatedPressable
        accessibilityRole="button"
        accessibilityState={{ selected: memorySet.isHelpful, disabled: helpfulMutation.isPending }}
        disabled={helpfulMutation.isPending}
        onPress={() => helpfulMutation.mutate({ memorySetId: memorySet.id, isHelpful: !memorySet.isHelpful }, {
          onError: () => Toast.show({ type: 'error', text1: t('helpfulReactionError') }),
        })}
        style={[styles.helpfulButton, memorySet.isHelpful && styles.helpfulButtonSelected]}>
        <Star size={appIconSizes.mediumPlus} color={memorySet.isHelpful ? theme.violetDeep : theme.inkSoft} fill={memorySet.isHelpful ? theme.violet : 'none'} />
        <Text style={[styles.helpfulText, memorySet.isHelpful && styles.helpfulTextSelected]}>{t(memorySet.isHelpful ? 'removeHelpful' : 'markHelpful')}</Text>
      </AnimatedPressable> : null}
      <Text style={[styles.sectionTitle, { color: activeTheme.ink }]}>{t('previewItems')}</Text>
      <View style={styles.items}>{memorySet.items.map((item) => <View key={item.id} style={styles.itemRow}><View style={styles.itemNumber}><Text style={styles.itemNumberText}>{item.position}</Text></View><View style={styles.itemCopy}><Text style={styles.itemPrompt}>{localizeItemPrompt(item.prompt, item.position, memoryDetailsT)}</Text><Text numberOfLines={2} style={styles.itemAnswer}>{item.answer}</Text></View></View>)}</View>
    </ScrollView>
    <ScreenActionDock><AppButton disabled={copyMutation.isPending} fullWidth icon={Copy} label={copyMutation.isPending ? t('copying') : memorySet.existingCopyId ? t('openOwnCopy') : t('copyToLibrary')} loading={copyMutation.isPending} onPress={() => memorySet.existingCopyId ? router.push(`/memory-details/${memorySet.existingCopyId}` as Href) : setConfirmCopy(true)} size="large" /></ScreenActionDock>
    <ActionMenuSheet visible={menuOpen} title={memorySet.title} onClose={() => setMenuOpen(false)} actions={[
      { label: t('shareCommunityMemory'), icon: Share2, disabled: sharing, onPress: () => void shareMemorySet() },
      ...(!isAuthor ? [{ label: t('reportMemory'), icon: Flag, onPress: () => setConfirmReport(true) }] : []),
    ]} />
    <ConfirmModal visible={confirmCopy} icon={<Copy size={27} color={theme.violetDeep} />} title={t('copyTitle')} subject={memorySet.title} description={t('copyDescription')} confirmText={t('copyToLibrary')} cancelText={t('cancel')} isLoading={copyMutation.isPending} onConfirm={copy} onCancel={() => setConfirmCopy(false)} />
    <ConfirmModal visible={confirmReport} icon={<Flag size={27} color={theme.berryDeep} />} title={t('reportTitle')} subject={memorySet.title} description={t('reportDescription')} confirmText={t('reportConfirm')} cancelText={t('cancel')} isLoading={reportMutation.isPending} onConfirm={() => { reportMutation.mutate({ memorySetId: memorySet.id, reason: reportReason, details: reportDetails.trim() || undefined }, { onSuccess: () => { setConfirmReport(false); setReportDetails(''); Toast.show({ type: 'success', text1: t('reportThanks') }); }, onError: () => Toast.show({ type: 'error', text1: t('reportError') }) }); }} onCancel={() => setConfirmReport(false)}>
      <View style={styles.reportReasons}>
        {(['inappropriate', 'spam', 'personal-info', 'copyright', 'other'] as const).map((reason) => (
          <AnimatedPressable key={reason} accessibilityRole="radio" accessibilityState={{ checked: reportReason === reason }} onPress={() => setReportReason(reason)} style={[styles.reportReason, reportReason === reason && styles.reportReasonSelected]}>
            <Text style={[styles.reportReasonText, reportReason === reason && styles.reportReasonTextSelected]}>{t(`reportReason_${reason}`)}</Text>
          </AnimatedPressable>
        ))}
        <TextInput
          accessibilityLabel={t('reportDetailsLabel')}
          value={reportDetails}
          onChangeText={(value) => setReportDetails(value.slice(0, 500))}
          placeholder={t('reportDetailsPlaceholder')}
          placeholderTextColor={theme.inkSoft}
          multiline
          maxLength={500}
          style={styles.reportDetailsInput}
        />
      </View>
    </ConfirmModal>
  </View>;
}

const GOAL_LABEL_KEYS: Record<CommunityMemorySetDetail['goalType'], TranslationKey<'library'>> = {
  facts: 'goalFacts',
  spelling: 'goalSpelling',
  'ordered-list': 'goalOrderedList',
  names: 'goalNames',
  custom: 'goalCustom',
};

function HeroCard({ memorySet, t }: { memorySet: CommunityMemorySetDetail; t: TranslationFunction<'library'> }) {
  const { styles } = useStyles();
  const isPalace = memorySet.techniqueKey === 'palace';
  const hasPalaceImage = isPalace && Boolean(memorySet.coverImageUrl);

  return (
    <View style={[styles.hero, isPalace ? styles.heroPalace : styles.heroPeg]}>
      {hasPalaceImage ? (
        <>
          <View pointerEvents="none" style={styles.heroBackground}>
            <AppImage imageUrl={memorySet.coverImageUrl ?? undefined} />
          </View>
          <View pointerEvents="none" style={styles.heroOverlay} />
        </>
      ) : <Text style={styles.heroEmoji}>{isPalace ? '🏰' : '🕯️'}</Text>}
      <View style={styles.heroContent}>
        <Text style={[styles.heroTechnique, hasPalaceImage && styles.heroTextOnImage]}>
          {isPalace ? t('techniquePalace') : t('techniqueNumberPeg')}
        </Text>
        <Text style={[styles.heroTitle, hasPalaceImage && styles.heroTextOnImage]}>{memorySet.title}</Text>
        <Text style={[styles.heroMeta, hasPalaceImage && styles.heroMetaOnImage]}>{t('publishedByCommunity')}</Text>
      </View>
    </View>
  );
}
function Stat({ label, value }: { label: string; value: string }) {
  const { styles } = useStyles(); return <View style={styles.stat}><Text style={styles.statValue}>{value}</Text><Text style={styles.statLabel}>{label}</Text></View>; }
function goalLabel(goal: CommunityMemorySetDetail['goalType'], t: TranslationFunction<'library'>) {
  return t(GOAL_LABEL_KEYS[goal]);
}

function localizeItemPrompt(prompt: string, position: number, t: TranslationFunction<'memoryDetails'>) {
  const normalizedPrompt = prompt.trim().toLowerCase();
  if (normalizedPrompt.startsWith('recall locus')) return `${t('recallLocus')} ${position}`;
  if (normalizedPrompt.startsWith('spell item')) return `${t('spellItem')} ${position}`;
  if (normalizedPrompt.startsWith('recall item')) return `${t('recallItem')} ${position}`;
  return prompt;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  page: { backgroundColor: 'transparent', flex: 1 }, content: { padding: appSpacing.lg, paddingBottom: appSpacing.xxl },
  hero: { alignItems: 'center', borderRadius: appRadii.hero, borderWidth: 1.5, justifyContent: 'center', minHeight: 200, overflow: 'hidden', padding: appSpacing.xlPlus }, heroPalace: { backgroundColor: theme.violetTint, borderColor: theme.violetLine }, heroPeg: { backgroundColor: theme.berryTint, borderColor: theme.berryLine }, heroEmoji: { fontSize: appArtworkSizes.large }, heroBackground: { ...StyleSheet.absoluteFillObject, borderRadius: appRadii.card, overflow: 'hidden' }, heroOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(24, 20, 38, 0.52)', borderRadius: appRadii.card }, heroContent: { alignItems: 'center', width: '100%' }, heroTechnique: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 1, marginTop: appSpacing.smPlus }, heroTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.stat.fontSize, marginTop: appSpacing.fine, textAlign: 'center' }, heroMeta: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.smTight }, heroTextOnImage: { color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.35)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 4 }, heroMetaOnImage: { color: 'rgba(255,255,255,0.86)' },
  ownerCard: { alignItems: 'center', flexDirection: 'row', marginTop: appSpacing.lg, paddingVertical: appSpacing.sm }, avatar: { alignItems: 'center', backgroundColor: theme.sun, borderRadius: appRadii.r21, height: 42, justifyContent: 'center', overflow: 'hidden', width: 42 }, avatarImage: { height: 42, width: 42 }, avatarText: { color: theme.onSun, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize }, ownerCopy: { flex: 1, marginLeft: 10 }, ownerLabel: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, textTransform: 'uppercase' }, ownerName: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaLabel.fontSize, marginTop: appSpacing.micro }, publicLabel: { backgroundColor: theme.mintTint, borderRadius: appRadii.pill, color: theme.successText, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, paddingHorizontal: appSpacing.sm, paddingVertical: appSpacing.xs },
  stats: { flexDirection: 'row', justifyContent: 'space-around', marginTop: appSpacing.compact, paddingVertical: appSpacing.md }, stat: { alignItems: 'center', flex: 1 }, statValue: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize }, statLabel: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.micro }, description: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize, lineHeight: appTextStyles.small.lineHeight, marginTop: appSpacing.lg }, sectionTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize, marginBottom: appSpacing.compact, marginTop: 23 }, items: { backgroundColor: theme.paper, borderColor: theme.line, borderRadius: appRadii.card, borderWidth: 1.5, paddingHorizontal: appSpacing.mdPlus }, itemRow: { alignItems: 'center', borderBottomColor: theme.line, borderBottomWidth: 1, flexDirection: 'row', minHeight: 66 }, itemNumber: { alignItems: 'center', backgroundColor: theme.sun, borderRadius: appRadii.control, height: 30, justifyContent: 'center', width: 30 }, itemNumberText: { color: theme.onSun, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, itemCopy: { flex: 1, marginLeft: 11 }, itemPrompt: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, itemAnswer: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize, marginTop: appSpacing.microPlus },
  helpfulButton: { alignItems: 'center', alignSelf: 'flex-start', backgroundColor: theme.paper, borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1.5, flexDirection: 'row', gap: appSpacing.smTight, justifyContent: 'center', marginTop: appSpacing.comfortable, minHeight: 46, paddingHorizontal: appSpacing.comfortable }, helpfulButtonSelected: { backgroundColor: theme.violetTint, borderColor: theme.violetLine }, helpfulText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, helpfulTextSelected: { color: theme.violetDeep },
  reportReasons: { alignSelf: 'stretch', gap: appSpacing.smTight, marginTop: appSpacing.comfortable }, reportReason: { alignItems: 'center', alignSelf: 'stretch', backgroundColor: theme.canvas, borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1, minHeight: 40, justifyContent: 'center', paddingHorizontal: appSpacing.compact }, reportReasonSelected: { backgroundColor: theme.berryTint, borderColor: theme.berryLine }, reportReasonText: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize }, reportReasonTextSelected: { color: theme.berryDeep, fontFamily: typography.bodyExtraBold }, reportDetailsInput: { backgroundColor: theme.canvas, borderColor: theme.line, borderRadius: appRadii.control, borderWidth: 1, color: theme.ink, fontSize: appTextStyles.small.fontSize, minHeight: 74, padding: appSpacing.compact, textAlignVertical: 'top' },
  reportButton: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.tight, justifyContent: 'center', marginTop: appSpacing.lgMedium, minHeight: 44 }, reportText: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize }, error: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: appSpacing.xxl }, emptyEmoji: { fontSize: appArtworkSizes.medium }, emptyTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize, marginTop: appSpacing.mdTight }, emptyBody: { color: theme.inkSoft, fontFamily: typography.bodySemibold, fontSize: appTextStyles.small.fontSize, marginTop: appSpacing.fine }, retry: { alignSelf: 'center', marginTop: appSpacing.lgTight },
}));
