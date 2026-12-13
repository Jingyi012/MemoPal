import { AppImage } from '@/components/AppImage';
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
  const copy = (
    <>
      <Text style={gallery ? styles.galleryLabel : styles.label}>{name}</Text>
      <Text style={gallery ? styles.galleryCaption : styles.caption}>{detail}</Text>
      {imageMessage ? <Text style={gallery ? styles.galleryCaption : styles.caption}>{imageMessage}</Text> : null}
    </>
  );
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
        {compact && locked ? (
          <LockKeyhole size={25} color={theme.ink} />
        ) : gallery ? (
          <View>
            {locked ? <LockKeyhole size={32} color={theme.violetDeep} /> : <DoorOpen size={32} color={theme.violetDeep} />}
          </View>
        ) : (
          <DoorOpen size={27} color={theme.violetDeep} />
        )}
        {hasImage ? <AppImage
          key={attemptKey}
          imageSource={scene.imageSource}
          imageUrl={scene.imageUrl}
          style={StyleSheet.absoluteFillObject}
          placeholder={null}
          accessible={false}
          onError={() => { setFailedSource(attemptKey); onImageFailure?.(imageAttempt); }}
          onLoad={() => { setFailedSource(current => current === attemptKey ? undefined : current); onImageLoad?.(imageAttempt); }}
        /> : null}
        {(locked || selected) ? (
          <View style={styles.badge}>
            {locked ? (
              <LockKeyhole size={appIconSizes.medium} color={theme.ink} />
            ) : (
              <Check size={appIconSizes.large} color={theme.violetDeep} />
            )}
          </View>
        ) : null}
      </View>
      {horizontal ? <View style={styles.horizontalCopy}>{copy}</View> : copy}
    </Pressable>
  );
}

export const memoRoomGrid = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: appSpacing.compact, rowGap: appSpacing.md },
});

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  label: { ...appTextStyles.figmaLabel, color: theme.ink },
  caption: { ...appTextStyles.figmaCaption, color: theme.inkSoft },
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
  compact: { minHeight: 125, alignItems: 'center', justifyContent: 'center' },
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
  badge: {
    position: 'absolute',
    right: 5,
    top: 5,
    width: 28,
    height: 28,
    borderRadius: appRadii.control,
    backgroundColor: theme.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactArt: { width: 52, aspectRatio: 1, backgroundColor: theme.roomArtTint },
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
