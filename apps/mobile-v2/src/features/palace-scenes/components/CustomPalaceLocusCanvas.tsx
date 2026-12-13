import { AppImage } from '@/components/AppImage';
import { AppText as Text } from '@/components/ui/AppText';
import { DraggablePalaceLocusMarker } from '@/features/palace-scenes/components/DraggablePalaceLocusMarker';
import type { PalaceLocusInput } from '@/features/palace-scenes/types/palaceScene.types';
import {appRadii, appArtworkSizes, appSpacing, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import type { RefObject } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { Pressable, StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

type CustomPalaceLocusCanvasProps = {
  imageUri: string;
  loci: PalaceLocusInput[];
  selectedIndex: number | null;
  canvasRef: RefObject<View | null>;
  scrollGesture: ReturnType<typeof Gesture.Native>;
  onLayout: (width: number, height: number) => void;
  onPlaceLocus: (event: GestureResponderEvent) => void;
  onSelectLocus: (index: number) => void;
  onDragStart: (index: number) => void;
  onDrag: (index: number, pageX: number, pageY: number) => void;
  onDragEnd: (index: number) => void;
  locusLabel: (name: string, index: number) => string;
  emptyLabel: string;
};

export function CustomPalaceLocusCanvas({
  imageUri,
  loci,
  selectedIndex,
  canvasRef,
  scrollGesture,
  onLayout,
  onPlaceLocus,
  onSelectLocus,
  onDragStart,
  onDrag,
  onDragEnd,
  locusLabel,
  emptyLabel,
}: CustomPalaceLocusCanvasProps) {
  const { styles } = useStyles();

  const handleLayout = (event: LayoutChangeEvent) => {
    onLayout(event.nativeEvent.layout.width, event.nativeEvent.layout.height);
  };

  return (
    <View ref={canvasRef} onLayout={handleLayout} style={styles.canvas}>
      {imageUri ? (
        <Pressable onPress={onPlaceLocus} style={StyleSheet.absoluteFillObject}>
          <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
            <AppImage source={{ uri: imageUri }} style={StyleSheet.absoluteFillObject} />
          </View>
        </Pressable>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>🗺️</Text>
          <Text style={styles.emptyText}>{emptyLabel}</Text>
        </View>
      )}
      {loci.map((locus, index) => (
        <DraggablePalaceLocusMarker
          key={locus.id ?? index}
          index={index}
          selected={selectedIndex === index}
          label={locusLabel(locus.name, index)}
          onSelect={() => onSelectLocus(index)}
          onDragStart={onDragStart}
          onDrag={onDrag}
          onDragEnd={onDragEnd}
          scrollGesture={scrollGesture}
          xPercent={locus.xPercent}
          yPercent={locus.yPercent}
        />
      ))}
    </View>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  canvas: {
    aspectRatio: 4 / 3,
    marginTop: appSpacing.fine,
    borderRadius: appRadii.r21,
    borderWidth: 2,
    borderColor: theme.line,
    overflow: 'hidden',
    backgroundColor: theme.mintTint,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: appSpacing.sm },
  emptyText: {
    color: theme.violetDeep,
    fontFamily: typography.bodyExtraBold,
    fontSize: appTextStyles.figmaCaption.fontSize,
  },
  emptyEmoji: { fontSize: appArtworkSizes.small },
}));
