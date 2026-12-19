import { PreviewImage } from '@/components/ui/PreviewImage';
import { AppText as Text } from '@/components/ui/AppText';
import {appIconSizes, appRadii, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { Check } from '@/core/icons/lucide';
import { useTranslation } from '@/core/i18n/useTranslation';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { PalaceScene } from '../types/palaceScene.types';
import { palaceSceneAspectRatio } from '../utils/palaceCapacity';
import { roomSpotCenter } from '../utils/roomSpotPosition';

export type MemoRoomMarker = {
  id: string;
  name: string;
  xPercent: number;
  yPercent: number;
  filled?: boolean;
  wordNumber?: number;
  artwork?: React.ReactNode;
  plant?: React.ReactNode;
};

export function MemoRoomBoard({
  scene,
  markers,
  active,
  onSelect,
  compact,
  disabled = false,
}: {
  scene: PalaceScene;
  markers: MemoRoomMarker[];
  active?: string;
  onSelect: (id: string) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('palace');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [loadedSource, setLoadedSource] = useState<string>();
  const [failedSource, setFailedSource] = useState<string>();
  const [attempt, setAttempt] = useState(0);
  const sourceKey = `${scene.id}:${scene.imageSource ?? ''}:${scene.imageUrl ?? ''}`;
  const attemptKey = `${sourceKey}:${attempt}`;
  const hasWordNumbers = markers.some(marker => marker.wordNumber != null);
  const hasImage = scene.imageSource != null || !!scene.imageUrl?.trim();
  const imageFailed = failedSource === attemptKey;
  const imageMessage = !hasImage ? t('roomImageMissing') : imageFailed ? t('roomImageUnavailable') : undefined;
  return (
    <View
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout;
        setSize(current => current.width === width && current.height === height ? current : { width, height });
      }}
      style={[
        styles.board,
        compact && styles.compactBoard,
        { aspectRatio: palaceSceneAspectRatio(scene.id) },
      ]}>
      {hasImage ? <PreviewImage
        key={attemptKey}
        imageSource={scene.imageSource}
        imageUrl={scene.imageUrl}
        style={StyleSheet.absoluteFillObject}
        accessible={false}
        onError={() => setFailedSource(attemptKey)}
        onLoad={() => {
          setLoadedSource(attemptKey);
          setFailedSource(current => current === attemptKey ? undefined : current);
        }}
      /> : null}
      {imageMessage ? <View pointerEvents="box-none" style={styles.imageMessage}>
        {imageFailed ? <Pressable accessibilityRole="button" accessibilityLabel={`${imageMessage}. ${t('roomImageRetry')}`}
          style={styles.imageRetry} onPress={() => setAttempt(value => value + 1)}>
          <Text style={styles.imageMessageText}>{imageMessage}</Text><Text style={styles.imageRetryText}>{t('roomImageRetry')}</Text>
        </Pressable> : <Text style={styles.imageMessageText}>{imageMessage}</Text>}
      </View> : null}
      {(!hasImage || imageFailed || loadedSource === attemptKey) && markers.map((marker, index) => (
        <Pressable
          key={marker.id}
          accessibilityLabel={marker.wordNumber ? `${marker.wordNumber}. ${marker.name}` : marker.name}
          accessibilityRole="button"
          accessibilityState={{ selected: marker.id === active, disabled }}
          aria-pressed={active === undefined ? undefined : marker.id === active}
          disabled={disabled}
          style={[
            styles.hit,
            {
              left: size.width ? roomSpotCenter(marker.xPercent / 100, size.width) : `${Math.min(94, Math.max(6, marker.xPercent))}%`,
              top: size.height ? roomSpotCenter(marker.yPercent / 100, size.height) : `${Math.min(92, Math.max(8, marker.yPercent))}%`,
            },
            marker.id === active && styles.foreground,
          ]}
          onPress={() => onSelect(marker.id)}>
          <View
            style={[
              styles.dot,
              marker.filled && styles.filled,
              !!marker.artwork && styles.illustrated,
              marker.id === active && styles.active,
            ]}>
            {marker.artwork ?? (marker.wordNumber ? <Text style={[styles.number, { color: theme.onAccent }]}>{marker.wordNumber}</Text> : marker.filled ? (
              <Check size={appIconSizes.large} color={theme.onAccent} />
            ) : (
              <Text style={styles.number}>{hasWordNumbers ? '·' : index + 1}</Text>
            ))}
          </View>
          {marker.plant && <View pointerEvents="none" style={{ position: 'absolute', right: -3, top: -6 }}>{marker.plant}</View>}
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  board: { width: '100%', borderRadius: appRadii.r23, overflow: 'hidden', backgroundColor: theme.mintTint },
  compactBoard: { borderRadius: appRadii.r22 },
  imageMessage: { position: 'absolute', left: appSpacing.md, right: appSpacing.md, top: '40%', alignItems: 'center', zIndex: 2 },
  imageMessageText: { ...appTextStyles.figmaCaption, color: theme.ink, textAlign: 'center', backgroundColor: theme.paper, padding: appSpacing.tight, borderRadius: appRadii.r9 },
  imageRetry: { minHeight: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.paper, borderRadius: appRadii.r9, paddingHorizontal: appSpacing.sm },
  imageRetryText: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
  hit: {
    position: 'absolute',
    width: 44,
    height: 44,
    marginStart: -22,
    marginTop: -22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foreground: { zIndex: 1 },
  dot: {
    width: 31,
    height: 31,
    borderWidth: 2,
    borderColor: theme.violetDeep,
    borderRadius: appRadii.r17,
    backgroundColor: theme.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  illustrated: { width: 37, height: 37, borderRadius: appRadii.pill, backgroundColor: theme.paper, borderColor: theme.violetDeep },
  filled: { backgroundColor: theme.violetDeep, borderColor: theme.paper },
  active: { borderColor: theme.sun, borderWidth: 3 },
  number: { ...appTextStyles.figmaLabel, color: theme.violetDeep },
}));
