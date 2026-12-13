import { AppText as Text } from '@/components/ui/AppText';
import { AppImage } from '@/components/AppImage';
import { List } from '@/core/icons';
import { getPalaceLocusName } from '@/features/palace-scenes/utils/palaceLocalization';
import { createThemedStyles } from '@/theme/createThemedStyles';
import {appIconSizes, appRadii, appShadows, appSpacing, appTextStyles} from '@/theme/designSystem';
import { typography } from '@/theme/typography';
import { useTranslation } from '@/core/i18n/useTranslation';
import type { MemoryItem, PalaceBinding } from '@/features/memory-sets/types/memorySet.types';
import type { PalaceLocus, PalaceScene } from '@/features/palace-scenes/types/palaceScene.types';
import AnimatedPressable from '@/components/AnimatedPressable';
import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';

type PalaceSessionPlacement = {
  item: MemoryItem;
  binding?: PalaceBinding;
  locus?: PalaceLocus;
};

export function PalaceSessionMap({
  scene,
  placements,
  activeIndex,
  mode,
  onSelectLocus,
  onOpenDirectory,
}: {
  scene: PalaceScene;
  placements: PalaceSessionPlacement[];
  activeIndex: number;
  mode: 'walk' | 'list' | 'recall';
  onSelectLocus: (index: number) => void;
  onOpenDirectory: () => void;
}) {
  const { styles, theme } = useStyles();
  const { language, t } = useTranslation('palace');
  const routePoints = useMemo(() => placements
    .flatMap(({ locus }) => locus ? [`${locus.xPercent},${locus.yPercent}`] : [])
    .join(' '), [placements]);
  const progressPercent = placements.length
    ? Math.min(100, ((activeIndex + 1) / placements.length) * 100)
    : 0;
  const progressLabel = t('walkProgress')
    .replace('{current}', String(activeIndex + 1))
    .replace('{total}', String(placements.length));

  return (
    <View style={styles.mapStage}>
      <View style={styles.mapToolbar}>
        <View
          accessibilityLabel={progressLabel}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: placements.length, now: activeIndex + 1 }}
          style={styles.routeProgress}>
          <Text numberOfLines={1} style={styles.routeProgressText}>{progressLabel}</Text>
          <View style={styles.routeProgressTrack}>
            <View style={[styles.routeProgressFill, { width: `${progressPercent}%` }]} />
          </View>
        </View>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={t('openDirectory')}
          onPress={onOpenDirectory}
          style={styles.mapDirectoryButton}>
          <List size={appIconSizes.large} color={theme.violetDeep} />
        </AnimatedPressable>
      </View>
      <View style={styles.canvas}>
        <AppImage
          imageUrl={scene.imageUrl}
          imageSource={scene.imageSource}
          style={StyleSheet.absoluteFillObject}
        />
        <View pointerEvents="none" style={styles.floor} />
        <View pointerEvents="none" accessibilityElementsHidden style={StyleSheet.absoluteFillObject}>
          <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
            <Polyline points={routePoints} fill="none" stroke="#FFC43F" strokeDasharray="2.2 2.4" strokeLinecap="round" strokeLinejoin="round" strokeWidth={0.8} />
          </Svg>
        </View>
        {placements.map((placement, index) => placement.locus ? (
          <Pressable
            accessibilityRole="button"
            key={placement.item.id}
            accessibilityLabel={t('locusAccessibility')
              .replace('{number}', String(index + 1))
              .replace('{name}', getPalaceLocusName(placement.locus, language))}
            accessibilityState={{ selected: index === activeIndex, disabled: mode !== 'walk' }}
            disabled={mode !== 'walk'}
            onPress={() => onSelectLocus(index)}
            style={[styles.markerHit, { left: `${placement.locus.xPercent}%`, top: `${placement.locus.yPercent}%` }]}>
            <View style={[
              styles.marker,
              index < activeIndex && styles.visitedMarker,
              index === activeIndex && styles.activeMarker,
            ]}>
              <Text style={[
                styles.markerText,
                index === activeIndex && styles.activeMarkerText,
                index < activeIndex && styles.visitedMarkerText,
              ]}>{index < activeIndex ? '✓' : index + 1}</Text>
            </View>
          </Pressable>
        ) : null)}
      </View>
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  mapStage: { paddingHorizontal: appSpacing.lg, paddingTop: appSpacing.micro, paddingBottom: appSpacing.sm },
  mapToolbar: { alignItems: 'center', flexDirection: 'row', gap: appSpacing.sm, marginBottom: appSpacing.sm },
  canvas: {
    aspectRatio: 4 / 3,
    borderRadius: appRadii.card,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: theme.violetLine,
    backgroundColor: theme.sand,
  },
  floor: {
    position: 'absolute', top: 14, right: 14, bottom: 14, left: 14,
    borderWidth: 2, borderStyle: 'dashed', borderColor: theme.sunLine, borderRadius: appRadii.control,
  },
  markerHit: {
    position: 'absolute', width: 44, height: 44, marginLeft: -22, marginTop: -22,
    alignItems: 'center', justifyContent: 'center',
  },
  marker: {
    width: 34, height: 34, borderRadius: appRadii.control, backgroundColor: theme.violet,
    borderWidth: 2.5, borderColor: 'white', alignItems: 'center', justifyContent: 'center',
    ...appShadows.mapMarker,
  },
  visitedMarker: { backgroundColor: theme.mintTint, borderColor: theme.mintLine },
  activeMarker: {
    backgroundColor: theme.violetDeep, borderWidth: 3, transform: [{ scale: 1.2 }],
    boxShadow: '0px 0px 0px 5px rgba(255, 255, 255, 0.58), 0px 4px 10px rgba(43, 42, 61, 0.24)',
  },
  markerText: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  activeMarkerText: { color: theme.onAccent },
  visitedMarkerText: { color: theme.successText },
  routeProgress: {
    alignItems: 'center', backgroundColor: theme.paper, borderColor: theme.violetLine,
    borderRadius: appRadii.control, borderWidth: 1.5, flex: 1, flexDirection: 'row', gap: appSpacing.compact,
    height: 44, paddingHorizontal: appSpacing.md,
  },
  routeProgressText: {
    color: theme.violetDeep, fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaCaption.fontSize, flexShrink: 0,
  },
  routeProgressTrack: { flex: 1, height: 5, borderRadius: appRadii.pill, overflow: 'hidden', backgroundColor: theme.violetTint },
  routeProgressFill: { height: '100%', borderRadius: appRadii.pill, backgroundColor: theme.sun },
  mapDirectoryButton: {
    width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.control,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.9)', backgroundColor: 'rgba(255,255,255,0.94)',
  },
}));
