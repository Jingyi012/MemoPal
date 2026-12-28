import { PreviewImage } from '@/components/ui/PreviewImage';
import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import type { MemoPalTheme } from '@/theme/memopalTheme';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, DoorOpen, LockKeyhole } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { PalaceScene } from '../types/palaceScene.types';

export type MemoRoomGalleryTone = 'warm' | 'sky' | 'peach' | 'green' | 'gold';

export function MemoRoomCard({
  scene,
  name,
  detail,
  locked,
  selected,
  disabled = false,
  compact,
  horizontal,
  gallery,
  galleryTone = 'warm',
  imageAttempt = 0,
  onImageFailure,
  onImageLoad,
  onPress,
}: {
  scene: PalaceScene;
  name: string;
  detail: string;
  locked?: boolean;
  selected?: boolean;
  disabled?: boolean;
  compact?: boolean;
  horizontal?: boolean;
  gallery?: boolean;
  galleryTone?: MemoRoomGalleryTone;
  imageAttempt?: number;
  onImageFailure?: (attempt: number) => void;
  onImageLoad?: (attempt: number) => void;
  onPress: () => void;
}) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('palace');
  const [failedSource, setFailedSource] = useState<string>();
  const sourceKey = `${scene.id}:${scene.imageSource ?? ''}:${scene.imageUrl ?? ''}`;
  const attemptKey = `${sourceKey}:${imageAttempt}`;
  const hasImage = scene.imageSource != null || !!scene.imageUrl?.trim();
  const imageMessage = !hasImage ? t('roomImageMissing') : failedSource === attemptKey ? t('roomImageUnavailable') : undefined;
  const { width, fontScale } = useWindowDimensions();
  const singleColumn = !horizontal && width / fontScale < 340;
  const galleryColors = getGalleryColors(galleryTone, theme);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ ...(selected === undefined ? {} : { selected }), disabled }}
      aria-pressed={selected}
      disabled={disabled}
      style={[
        styles.card,
        compact && styles.compact,
        horizontal && styles.horizontal,
        gallery && styles.gallery,
        singleColumn && styles.singleColumn,
        gallery && locked && styles.galleryLocked,
        selected && styles.selected,
      ]}
      onPress={onPress}>
      <View
        style={[
          styles.art,
          { backgroundColor: scene.isTemplate ? theme.mintTint : theme.skyTint },
          compact && styles.compactArt,
          horizontal && styles.horizontalArt,
          gallery && styles.galleryArt,
        ]}>
        {gallery ? <LinearGradient
          colors={galleryColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          pointerEvents="none"
          style={StyleSheet.absoluteFillObject}
        /> : null}
        {!hasImage || failedSource === attemptKey ? <DoorOpen size={appIconSizes.xxlarge} color={theme.violetDeep} /> : null}
        {hasImage ? <PreviewImage
          key={attemptKey}
          imageSource={scene.imageSource}
          imageUrl={scene.imageUrl}
          style={StyleSheet.absoluteFillObject}
          accessible={false}
          onError={() => { setFailedSource(attemptKey); onImageFailure?.(imageAttempt); }}
          onLoad={() => { setFailedSource(current => current === attemptKey ? undefined : current); onImageLoad?.(imageAttempt); }}
        /> : null}
      </View>
      <View style={horizontal ? styles.horizontalCopy : styles.description}>
        <View style={styles.titleRow}>
          <Text style={[gallery ? styles.galleryLabel : styles.label, styles.flex]}>{name}</Text>
          {locked || selected ? <View style={[styles.badge, !locked && styles.checked]}>
            {locked ? <LockKeyhole size={appIconSizes.medium} color={theme.inkSoft} />
              : <Check size={appIconSizes.medium} color={theme.onAccent} />}
          </View> : null}
        </View>
        <Text style={gallery ? styles.galleryCaption : styles.caption}>{detail}</Text>
        {imageMessage && !onImageFailure ? <Text style={styles.caption}>{imageMessage}</Text> : null}
      </View>
    </Pressable>
  );
}

export const memoRoomGrid = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: appSpacing.compact, rowGap: appSpacing.md },
});

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  label: { ...appTextStyles.menuTitle, color: theme.ink },
  caption: { ...appTextStyles.menuSubtitle, color: theme.inkSoft },
  card: {
    width: '47%',
    minHeight: 145,
    backgroundColor: theme.paper,
    borderWidth: 2,
    borderColor: 'transparent',
    ...appShadows.panel,
    borderRadius: appRadii.r22,
    padding: appSpacing.smPlus,
    gap: appSpacing.fine,
  },
  compact: { minHeight: 0, padding: appSpacing.sm, gap: appSpacing.sm },
  gallery: { minHeight: 0, borderRadius: appRadii.r21 },
  singleColumn: { width: '100%' },
  galleryLocked: { opacity: 0.58 },
  horizontal: { width: '100%', minHeight: 98, flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdTight },
  horizontalArt: { width: '34%', maxWidth: 112, aspectRatio: 1.36 },
  horizontalCopy: { flex: 1, gap: appSpacing.microPlus },
  selected: { borderColor: theme.violet },
  art: {
    aspectRatio: 1.65,
    borderRadius: appRadii.r15,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryArt: { height: 105, aspectRatio: undefined, borderRadius: appRadii.largeControl },
  galleryLabel: { ...appTextStyles.figmaLabel, color: theme.ink, marginHorizontal: appSpacing.xs, marginTop: appSpacing.micro },
  galleryCaption: { ...appTextStyles.caption, color: theme.inkSoft, marginHorizontal: appSpacing.xs, marginBottom: appSpacing.xs },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: appSpacing.xs, minHeight: 22 },
  flex: { flexShrink: 1 },
  description: { gap: appSpacing.microPlus, paddingHorizontal: appSpacing.xs },
  badge: { width: 20, height: 20, borderRadius: appRadii.pill, backgroundColor: theme.canvas, alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: theme.violetDeep },
  compactArt: { width: '100%', aspectRatio: 1.65, backgroundColor: theme.roomArtTint },
}));

function getGalleryColors(tone: MemoRoomGalleryTone, theme: MemoPalTheme): [string, string] {
  switch (tone) {
    case 'sky': return [theme.skyTint, theme.skyLine];
    case 'peach': return [theme.peachTint, theme.peachLine];
    case 'green': return [theme.successSurface, theme.successTint];
    case 'gold': return [theme.sunTint, theme.goldStatTint];
    default: return [theme.roomArtTint, theme.sunTint];
  }
}
