import CompanionClosetScreen from './CompanionClosetScreen';
import { QueryNotice, useOnline } from '@/components/ui/QueryNotice';
import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import { ConfirmModal } from '@/components/ConfirmModal';
import { MemoryAvatar } from '@/components/MemoryAvatar';
import { CompanionPortraitArtwork } from '../components/CompanionPortraitArtwork';
import LoadingView from '@/components/LoadingView';
import { CommonHeader } from '@/components/CommonHeader';
import { getApprovedCompanionLayerSource, isApprovedCompanionLayer, isCompanionCompatible, CompanionCharacterArtwork } from '../components/CompanionCharacterArtwork';
import { CompanionPresetsRail } from '../components/CompanionPresetsRail';
import { Check, LockKeyhole, RefreshCcw, Sparkles, X } from '@/core/icons';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useAppearance } from '@/features/appearance/hooks/useAppearance';
import type { AppearanceDefinition, AppearanceItemType } from '@/features/appearance/types/appearance';
import { useCompanion, useSaveCompanionLook } from '@/features/profile/hooks/useCompanion';
import type { CompanionLook } from '@/features/profile/api/companion.api';
import { useCurrentUser } from '@/features/profile/hooks/useCurrentUser';
import { useAvatars } from '@/features/avatars/hooks/useAvatars';
import { resolveMediaUrl } from '@/utils/mediaUrl';
import { useLevelByXp } from '@/features/gamification/shared/hooks/useLevelConfigs';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { useRouter } from 'expo-router';
import { useNavigation, usePreventRemove, type NavigationAction } from '@react-navigation/native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useMemoReducedMotion } from '@/contexts/UserStateContext';

const CATEGORIES: { type: AppearanceItemType; key: 'wardrobeHeadwear' | 'wardrobeBodywear' | 'wardrobeBackwear' | 'wardrobeHandItem'; slot: keyof CompanionLook }[] = [
  { type: 'headwear', key: 'wardrobeHeadwear', slot: 'headwearId' },
  { type: 'bodywear', key: 'wardrobeBodywear', slot: 'bodywearId' },
  { type: 'backwear', key: 'wardrobeBackwear', slot: 'backwearId' },
  { type: 'handItem', key: 'wardrobeHandItem', slot: 'handItemId' },
];
const OUTFITS_CATEGORY = { type: 'outfits' as const, key: 'wardrobeOutfits' as const };
type WardrobeCategory = typeof OUTFITS_CATEGORY | (typeof CATEGORIES)[number];

export function CompanionStudioRouteScreen() {
  const companion = useCompanion();
  const account = useCurrentUser().query;
  const { avatars, query: portraits } = useAvatars();
  const catalog = useAppearance().query;
  const missing = [account.data ? companion : account, portraits, catalog].filter(source => source.data === undefined);
  const { t } = useTranslation('companion');
  const router = useRouter();
  const { styles } = useStyles();
  if (missing.length) return <View style={styles.safe}>
    <CommonHeader title={t('companionClosetTitle')} backAction={() => router.back()} />
    <View style={styles.content}><QueryNotice sources={missing} error={t('wardrobeLoadingError')} /></View>
  </View>;
  // Portrait-only companions use frames and decor instead of full-body layers.
  const avatar = avatars.find(item => item.id === companion.data?.avatarId);
  if (!avatar?.companionCharacterImageUrl) return <CompanionClosetScreen />;
  return <CompanionStudioScreen />;
}

function CompanionStudioScreen() {
  const { styles, theme } = useStyles();
  const router = useRouter();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { language, t } = useTranslation('companion');
  const chinese = language === 'zh';
  const { user } = useCurrentUser();
  const companion = useCompanion();
  const { items, isLoading: itemsLoading } = useAppearance();
  const { avatars } = useAvatars();
  const { width } = useWindowDimensions();
  const online = useOnline();
  const saveLook = useSaveCompanionLook();
  const levelInfo = useLevelByXp(user?.totalXp ?? 0, user?.level).levelInfo;
  const level = Math.max(1, levelInfo?.currentLevel ?? user?.level ?? 1);
  const selectedAvatar = avatars.find((item) => item.id === companion.data?.avatarId);
  const isFullBodyCompanion = Boolean(selectedAvatar?.companionCharacterImageUrl);
  const companionKey = selectedAvatar?.key;
  const companionTitle = selectedAvatar ? (chinese ? selectedAvatar.titleZh : selectedAvatar.titleEn) : t('companionName');
  const stageSize = Math.min(232, Math.max(176, width - 176));
  const savedLook = companion.data?.look;
  const [draft, setDraft] = useState<CompanionLook | null>(null);
  const [category, setCategory] = useState<WardrobeCategory>(OUTFITS_CATEGORY);
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const pendingNavigationAction = useRef<NavigationAction | null>(null);
  const reduceMotion = useMemoReducedMotion();
  const idleMotion = useSharedValue(0);
  const fittingMotion = useSharedValue(0);
  const figureStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: -3 * idleMotion.value },
      { scale: 1 + 0.035 * fittingMotion.value },
      { rotate: `${-2 * fittingMotion.value}deg` },
    ],
  }));

  useEffect(() => {
    if (reduceMotion) return undefined;
    idleMotion.value = withRepeat(withSequence(
      withTiming(1, { duration: 1450 }),
      withTiming(0, { duration: 1450 }),
    ), -1, false);
    return () => cancelAnimation(idleMotion);
  }, [idleMotion, reduceMotion]);

  const celebrateTryOn = () => {
    if (reduceMotion) return;
    fittingMotion.value = withSequence(
      withTiming(1, { duration: 150 }),
      withTiming(0, { duration: 300 }),
    );
  };

  useEffect(() => {
    if (savedLook) setDraft(savedLook);
  }, [savedLook]);

  const visibleCategories = useMemo(() => [OUTFITS_CATEGORY, ...CATEGORIES.filter((candidate) =>
    items.some((item) => item.isActive && item.itemType === candidate.type &&
      isCompanionCompatible(item, companionKey)) || Boolean(draft?.[candidate.slot])
  )], [items, companionKey, draft]);

  useEffect(() => {
    if (visibleCategories.length && !visibleCategories.some((candidate) => candidate.type === category.type)) {
      setCategory(visibleCategories[0]);
      setFocusedItemId(null);
    }
  }, [category.type, visibleCategories]);

  const compatibleItems = useMemo(() => items.filter((item) =>
    category.type !== 'outfits' && item.isActive && item.itemType === category.type &&
    isCompanionCompatible(item, companionKey)
  ), [items, category.type, companionKey]);
  const currentItemId = category.type === 'outfits' ? null : draft?.[category.slot] ?? null;
  const focusedItem = compatibleItems.find((item) => item.id === focusedItemId) ?? compatibleItems.find((item) => item.id === currentItemId);
  const isDirty = Boolean(draft && savedLook && CATEGORIES.some(({ slot }) => draft[slot] !== savedLook[slot]));
  const hasUnavailableLayer = (look: CompanionLook | null | undefined) => Boolean(look && CATEGORIES.some(({ type, slot }) => {
    const itemId = look[slot];
    if (!itemId) return false;
    const item = items.find((candidate) => candidate.id === itemId);
    return !item || !item.isActive || item.itemType !== type || !isApprovedCompanionLayer(item, companionKey) || item.requiredLevel > level;
  }));
  const hasUnavailableSavedLayer = hasUnavailableLayer(savedLook);
  const hasUnavailableDraft = hasUnavailableLayer(draft);

  const toggleItem = (item: AppearanceDefinition) => {
    if (category.type === 'outfits') return;
    if (item.requiredLevel > level || !isApprovedCompanionLayer(item, companionKey)) {
      setFocusedItemId(item.id);
      return;
    }
    if (!draft) return;
    setDraft({ ...draft, [category.slot]: currentItemId === item.id ? null : item.id });
    setFocusedItemId(item.id);
    celebrateTryOn();
  };

  const randomize = () => {
    if (!draft) return;
    const slotsWithOptions = CATEGORIES.map(({ type, slot }) => ({
      slot,
      options: [null, ...items.filter((item) => item.isActive && item.itemType === type && item.requiredLevel <= level &&
        isApprovedCompanionLayer(item, companionKey)).map((item) => item.id)],
    }));
    const sample = () => {
      const next = { ...draft };
      for (const { slot, options } of slotsWithOptions) {
        next[slot] = options[Math.floor(Math.random() * options.length)];
      }
      return next;
    };
    let next = sample();
    for (let attempt = 0; attempt < 5 && CATEGORIES.every(({ slot }) => next[slot] === draft[slot]); attempt += 1) {
      next = sample();
    }
    setDraft(next);
    setFocusedItemId(null);
    celebrateTryOn();
  };

  const save = async () => {
    if (!draft || !companion.data?.avatarId || !isDirty || !online || hasUnavailableDraft || saveLook.isPending) return;
    try {
      await saveLook.mutateAsync({ avatarId: companion.data.avatarId, ...draft });
    } catch { /* The error is presented inline; preserve the unsaved preview. */ }
  };

  const confirmDiscard = useCallback(({ data }: { data: { action: NavigationAction } }) => {
    pendingNavigationAction.current = data.action;
    setDiscardModalVisible(true);
  }, []);
  usePreventRemove(Boolean(isDirty), confirmDiscard);

  if (companion.isLoading || itemsLoading || !draft) return <View style={styles.safe}><CommonHeader title={t('companionClosetTitle')} backAction={() => router.back()} /><LoadingView /></View>;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <CommonHeader title={t('companionClosetTitle')} backAction={() => router.back()} showAiCredits={false} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroGlow} />
          <View style={styles.heroCopy}><View style={styles.studioBadge}><Sparkles size={appIconSizes.tinyPlus} color={theme.onAccent} /><Text style={styles.badgeText}>{t('wardrobeStudioEyebrow')}</Text></View><Text style={styles.heroTitle}>{t('wardrobeStudioTitle')}</Text><Text style={styles.heroSub}>{t('companionLevel', { name: companionTitle, level })}</Text></View>
          <View style={styles.stage} accessibilityLabel={t('wardrobePreviewAccessibility', { name: companionTitle })}>
            <View style={styles.stageDisc} />
            <Animated.View style={figureStyle}>
              {isFullBodyCompanion
                ? <CompanionCharacterArtwork look={draft} items={items} companionKey={companionKey} characterImageUrl={selectedAvatar?.companionCharacterImageUrl} size={stageSize} accessibilityLabel={t('wardrobeFullBodyPreviewAccessibility', { name: companionTitle })} />
                : selectedAvatar?.imageUrl
                  ? <CompanionPortraitArtwork imageUrl={selectedAvatar.imageUrl} size={206} accessibilityLabel={t('wardrobePreviewAccessibility', { name: companionTitle })} />
                  : <MemoryAvatar avatar={selectedAvatar} size={206} level={level} showLevelBadge={false} />}
            </Animated.View>
            <View style={styles.stageSparkleOne}><Sparkles color={theme.sun} size={appIconSizes.mediumPlus} /></View><View style={styles.stageSparkleTwo}><Sparkles color={theme.onAccent} size={appIconSizes.tiny} /></View>
          </View>
          <View style={styles.previewCaption}><View style={styles.liveDot} /><Text style={styles.captionText}>{t('wardrobeLivePreview')}</Text></View>
          {hasUnavailableSavedLayer ? <View style={styles.previewNotice} accessibilityRole="text"><LockKeyhole size={appIconSizes.tinyPlus} color={theme.onAccent} /><Text style={styles.previewNoticeText}>{t('wardrobeUnavailableSavedLook')}</Text></View> : null}
          {focusedItem ? <View style={styles.heroItemInfo}>
            <View style={styles.heroItemIcon}><LayerPreview item={focusedItem} companionKey={companionKey} size={38} /></View>
            <View style={styles.heroItemCopy}>
              <Text style={styles.heroItemTitle} numberOfLines={1}>{nameFor(focusedItem, language)}</Text>
              <Text style={styles.heroItemDescription} numberOfLines={2}>{language === 'zh' ? focusedItem.descriptionZh : focusedItem.descriptionEn}</Text>
            </View>
            <View style={[styles.heroItemStatus, focusedItem.requiredLevel <= level && isApprovedCompanionLayer(focusedItem, companionKey) ? styles.heroItemStatusReady : styles.heroItemStatusLocked]}>
              <Text style={styles.heroItemStatusText}>{focusedItem.requiredLevel > level ? t('wardrobeLevelShort', { level: focusedItem.requiredLevel }) : !isApprovedCompanionLayer(focusedItem, companionKey) ? t('wardrobePreviewPending') : t('wardrobeUnlocked')}</Text>
            </View>
          </View> : null}
          <View style={styles.heroActions}>
            <AnimatedPressable accessibilityLabel={t('wardrobeRandomize')} onPress={randomize} style={styles.randomButton}><Sparkles size={appIconSizes.medium} color={theme.violetDeep} /><Text style={styles.randomButtonText}>{t('wardrobeRandomize')}</Text></AnimatedPressable>
            <AnimatedPressable accessibilityLabel={t('wardrobeRevert')} onPress={() => { if (savedLook) setDraft(savedLook); setFocusedItemId(null); }} disabled={!isDirty} style={[styles.revertButton, !isDirty && styles.disabled]}><RefreshCcw size={appIconSizes.smallPlus} color={theme.onAccent} /><Text style={styles.heroActionText}>{t('wardrobeRevert')}</Text></AnimatedPressable>
          </View>
        </View>

        <ScrollView horizontal accessibilityRole="tablist" contentContainerStyle={styles.categoryRail} showsHorizontalScrollIndicator={false}>
          {visibleCategories.map((item) => (
            <AnimatedPressable key={item.type} accessibilityRole="tab" accessibilityState={{ selected: category.type === item.type }} onPress={() => { setCategory(item); setFocusedItemId(null); }} style={[styles.categoryTab, category.type === item.type && styles.categoryTabActive]}>
              <Text style={[styles.categoryTabText, category.type === item.type && styles.categoryTabTextActive]}>{t(item.key)}</Text>
            </AnimatedPressable>
          ))}
        </ScrollView>

        {category.type === 'outfits' ? (isFullBodyCompanion && companion.data?.avatarId ? <CompanionPresetsRail
          avatarId={companion.data.avatarId}
          companionKey={companionKey ?? ''}
          characterImageUrl={selectedAvatar?.companionCharacterImageUrl}
          draft={draft}
          savedLook={savedLook ?? draft}
          isDirty={isDirty}
          items={items}
          level={level}
          canSave={!hasUnavailableDraft}
          onPreview={setDraft}
          onEquipped={setDraft}
        /> : <View style={styles.noItems}><Text style={styles.noItemsTitle}>{t('wardrobeUnavailable')}</Text></View>) : <>
        {visibleCategories.length < CATEGORIES.length + 1 ? <View style={styles.comingSoon}><Sparkles size={appIconSizes.small} color={theme.violetDeep} /><Text style={styles.comingSoonText}>{t('wardrobeMoreComing')}</Text></View> : null}

        <View style={styles.catalogHead}><Text style={styles.sectionTitle}>{t(category.key)}</Text><Text style={styles.catalogCount}>{compatibleItems.length + 1} {t('wardrobeOptions')}</Text></View>
        <ScrollView horizontal contentContainerStyle={styles.itemRail} showsHorizontalScrollIndicator={false}>
          <AnimatedPressable accessibilityRole="button" accessibilityLabel={t('wardrobeClearSlot')} accessibilityState={{ selected: currentItemId === null }} onPress={() => { if (draft) setDraft({ ...draft, [category.slot]: null }); setFocusedItemId(null); }} style={[styles.itemCard, currentItemId === null && styles.itemCardSelected]}>
            <View style={styles.clearPreview}><X size={25} color={theme.inkMuted} /></View><Text style={styles.itemName}>{t('wardrobeNothing')}</Text><Text style={styles.itemMeta}>{currentItemId === null ? t('wardrobeSelected') : t('wardrobeClearSlotHint')}</Text>{currentItemId === null ? <View style={styles.checkBadge}><Check size={appIconSizes.tinyPlus} color={theme.onAccent} /></View> : null}
          </AnimatedPressable>
          {compatibleItems.map((item) => {
            const locked = item.requiredLevel > level || !isApprovedCompanionLayer(item, companionKey);
            const lockReason = item.requiredLevel > level
              ? t('wardrobeUnlockLevel', { level: item.requiredLevel })
              : !isApprovedCompanionLayer(item, companionKey) ? t('wardrobePreviewPending') : null;
            const selected = item.id === currentItemId;
              return <AnimatedPressable key={item.id} accessibilityRole="button" accessibilityLabel={`${nameFor(item, language)}${locked ? `, ${lockReason}` : ''}`} accessibilityState={{ selected, disabled: locked }} onPress={() => toggleItem(item)} style={[styles.itemCard, selected && styles.itemCardSelected, locked && styles.itemCardLocked]}>
              <View style={[styles.itemPreview, selected && styles.itemPreviewSelected]}><LayerPreview item={item} companionKey={companionKey} size={83} /></View><Text numberOfLines={2} style={styles.itemName}>{nameFor(item, language)}</Text><Text style={[styles.itemMeta, !locked && styles.itemMetaReady]}>{locked ? lockReason : selected ? t('wardrobeWearing') : t('wardrobeUnlocked')}</Text>{locked ? <View style={styles.lockBadge}><LockKeyhole size={appIconSizes.tinyPlus} color={theme.inkSoft} /></View> : selected ? <View style={styles.checkBadge}><Check size={appIconSizes.tinyPlus} color={theme.onAccent} /></View> : null}
            </AnimatedPressable>;
          })}
          {!compatibleItems.length ? <View style={styles.noItems}><Text style={styles.noItemsTitle}>{t('wardrobeMoreItemsComing')}</Text><Text style={styles.noItemsText}>{t('wardrobeNoItemsInSlot')}</Text></View> : null}
        </ScrollView>

        </>}

        {online && saveLook.isError ? <View accessibilityRole="alert" style={styles.errorCard}><Text style={styles.errorText}>{t('wardrobeSaveFailed')}</Text><AnimatedPressable onPress={() => { void save(); }} style={styles.retryButton}><Text style={styles.retryText}>{t('wardrobeRetrySave')}</Text></AnimatedPressable></View> : null}
      </ScrollView>
      <ConfirmModal
        visible={discardModalVisible}
        icon={<RefreshCcw size={27} color={theme.berryDeep} />}
        title={t('wardrobeDiscardTitle')}
        description={t('wardrobeDiscardBody')}
        confirmText={t('wardrobeDiscard')}
        cancelText={t('wardrobeKeepEditing')}
        destructive
        onCancel={() => { pendingNavigationAction.current = null; setDiscardModalVisible(false); }}
        onConfirm={() => {
          const action = pendingNavigationAction.current;
          pendingNavigationAction.current = null;
          setDiscardModalVisible(false);
          if (action) navigation.dispatch(action);
        }}
      />
      {isDirty || saveLook.isPending ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}><AnimatedPressable accessibilityRole="button" accessibilityState={{ disabled: !online || hasUnavailableDraft || saveLook.isPending }} disabled={!online || hasUnavailableDraft || saveLook.isPending} onPress={() => { void save(); }} style={[styles.saveButton, (!online || hasUnavailableDraft || saveLook.isPending) && styles.disabled]}>{saveLook.isPending ? <ActivityIndicator color={theme.onAccent} /> : <Check size={appIconSizes.largePlus} color={theme.onAccent} />}<Text style={styles.saveText}>{saveLook.isPending ? t('wardrobeApplying') : t('wardrobeWearLook')}</Text></AnimatedPressable></View> : null}
    </SafeAreaView>
  );
}

function LayerPreview({ item, companionKey, size = 54 }: { item: AppearanceDefinition; companionKey?: string | null; size?: number }) {
  const asset = getApprovedCompanionLayerSource(item, companionKey);
  if (typeof asset === 'string') return <Image source={{ uri: resolveMediaUrl(asset) }} style={[stylesForUnavailable.layer, stylesForUnavailable.transparent, { width: size, height: size }]} resizeMode="contain" accessible={false} />;
  return asset ? <Image source={asset} style={[stylesForUnavailable.layer, stylesForUnavailable.transparent, { width: size, height: size }]} resizeMode="contain" accessible={false} /> : <View style={stylesForUnavailable.previewPlaceholder}><LockKeyhole size={appIconSizes.xxlarge} color="#77758A" /></View>;
}

const stylesForUnavailable = StyleSheet.create({ layer: { position: 'absolute', top: 0, left: 0 }, previewPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center' }, transparent: { backgroundColor: 'transparent' } });

function nameFor(item: AppearanceDefinition, language: string) { return language === 'zh' ? item.titleZh : item.titleEn; }

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.canvas }, content: { paddingHorizontal: appSpacing.lg, paddingBottom: appSpacing.xxl },
  comingSoon: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, marginTop: -7, marginBottom: appSpacing.lgTight, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.sm, borderRadius: appRadii.control, backgroundColor: theme.violetTint }, comingSoonText: { flex: 1, color: theme.violetDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
  hero: { borderRadius: appRadii.r27, overflow: 'hidden', backgroundColor: theme.violetDeep, paddingHorizontal: appSpacing.lg, paddingTop: appSpacing.lgTight, paddingBottom: appSpacing.mdPlus, alignItems: 'center' }, heroGlow: { position: 'absolute', width: 280, height: 280, borderRadius: appRadii.pill, backgroundColor: theme.sky, opacity: 0.32, top: 72 }, heroCopy: { alignSelf: 'stretch', zIndex: 3 }, studioBadge: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: appSpacing.tight, borderRadius: appRadii.card, backgroundColor: 'rgba(255,255,255,0.17)', paddingHorizontal: appSpacing.compact, paddingVertical: appSpacing.tight }, badgeText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, letterSpacing: 0.7, fontSize: appTextStyles.figmaCaption.fontSize }, heroTitle: { color: theme.onAccent, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize, marginTop: appSpacing.sm }, heroSub: { color: theme.onAccent, opacity: 0.78, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.microPlus },
  stage: { width: '100%', height: 226, alignItems: 'center', justifyContent: 'center', marginTop: 0 }, stageDisc: { position: 'absolute', width: 192, height: 192, borderRadius: appRadii.pill, backgroundColor: 'rgba(255,255,255,0.12)', bottom: 7 }, stageSparkleOne: { position: 'absolute', top: 28, right: 28 }, stageSparkleTwo: { position: 'absolute', left: 24, top: 90 }, previewCaption: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight, paddingHorizontal: appSpacing.md, paddingVertical: appSpacing.smTight, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: appRadii.card }, previewNotice: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight, marginTop: appSpacing.tight, paddingHorizontal: appSpacing.smPlus, paddingVertical: appSpacing.tight, borderRadius: appRadii.r11, backgroundColor: 'rgba(255,255,255,0.12)' }, previewNoticeText: { flex: 1, color: theme.onAccent, fontFamily: typography.body, fontSize: appTextStyles.figmaCaption.fontSize }, heroItemInfo: { width: '100%', minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: appSpacing.smPlus, marginTop: appSpacing.sm, paddingHorizontal: appSpacing.smPlus, paddingVertical: appSpacing.smTight, borderRadius: appRadii.control, backgroundColor: theme.paper }, heroItemIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: appRadii.control, backgroundColor: theme.violetTint }, heroItemCopy: { flex: 1, minWidth: 0 }, heroItemTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, heroItemDescription: { color: theme.inkSoft, fontFamily: typography.body, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.micro }, heroItemStatus: { maxWidth: 85, borderRadius: appRadii.compact, paddingHorizontal: appSpacing.smTight, paddingVertical: appSpacing.fine }, heroItemStatusReady: { backgroundColor: theme.mintTint }, heroItemStatusLocked: { backgroundColor: theme.sunTint }, heroItemStatusText: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, liveDot: { width: 7, height: 7, borderRadius: appRadii.r4, backgroundColor: theme.mintTint }, captionText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, letterSpacing: 0.7 }, heroActions: { flexDirection: 'row', gap: appSpacing.smPlus, marginTop: appSpacing.smPlus }, randomButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight, borderRadius: appRadii.control, backgroundColor: theme.paper, paddingHorizontal: appSpacing.lgTight }, randomButtonText: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, revertButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: appSpacing.smTight, borderRadius: appRadii.control, backgroundColor: 'rgba(255,255,255,0.19)', paddingHorizontal: appSpacing.lgTight }, heroActionText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  categoryRail: { gap: appSpacing.sm, paddingVertical: appSpacing.lg }, categoryTab: { minHeight: 44, minWidth: 88, justifyContent: 'center', alignItems: 'center', borderRadius: appRadii.control, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.paper, paddingHorizontal: appSpacing.comfortable }, categoryTabActive: { backgroundColor: theme.violetDeep, borderColor: theme.violetDeep }, categoryTabText: { color: theme.inkSoft, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.tabLabel.fontSize }, categoryTabTextActive: { color: theme.onAccent }, catalogHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: appSpacing.compact }, sectionTitle: { color: theme.ink, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.sectionTitle.fontSize }, catalogCount: { color: theme.inkMuted, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize }, itemRail: { gap: appSpacing.compact, paddingBottom: appSpacing.micro }, itemCard: { width: 112, minHeight: 155, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.r19, borderWidth: 1.5, borderColor: theme.line, backgroundColor: theme.paper, padding: appSpacing.smPlus, position: 'relative' }, itemCardSelected: { borderColor: theme.violetDeep, backgroundColor: theme.violetTint }, itemCardLocked: { opacity: 0.68 }, itemPreview: { width: 83, height: 83, borderRadius: appRadii.card, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.canvas }, itemPreviewSelected: { backgroundColor: theme.violetTint }, clearPreview: { width: 83, height: 83, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.card, borderWidth: 1, borderStyle: 'dashed', borderColor: theme.line, backgroundColor: theme.canvas }, itemName: { maxWidth: '100%', color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.smTight }, itemMeta: { color: theme.inkMuted, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.microPlus }, itemMetaReady: { color: theme.grass }, checkBadge: { position: 'absolute', top: 6, right: 6, width: 23, height: 23, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control, backgroundColor: theme.violetDeep }, lockBadge: { position: 'absolute', top: 6, right: 6, width: 23, height: 23, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control, backgroundColor: theme.line }, noItems: { minHeight: 135, width: 220, justifyContent: 'center', padding: appSpacing.lgTight, borderRadius: appRadii.card, backgroundColor: theme.paper }, noItemsTitle: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, noItemsText: { color: theme.inkSoft, fontFamily: typography.body, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.tight },
  errorCard: { marginTop: appSpacing.mdTight, padding: appSpacing.md, borderRadius: appRadii.control, backgroundColor: theme.berryTint }, errorText: { color: theme.berryDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize }, retryButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', marginTop: appSpacing.smTight, paddingHorizontal: appSpacing.comfortable, borderRadius: appRadii.control, backgroundColor: theme.berryDeep }, retryText: { color: theme.onAccent, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize }, footer: { borderTopWidth: 1, borderColor: theme.line, backgroundColor: theme.canvas, paddingHorizontal: appSpacing.lg, paddingTop: appSpacing.smPlus }, saveButton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: appSpacing.sm, borderRadius: appRadii.control, backgroundColor: theme.violetDeep }, saveText: { color: theme.onAccent, fontFamily: typography.displayExtraBold, fontSize: appTextStyles.figmaLabel.fontSize }, disabled: { opacity: 0.45 },
}));
