import { AppText as Text } from '@/components/ui/AppText';
import { appRadii, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useMemo, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

type Props = {
  index: number;
  label: string;
  selected: boolean;
  xPercent: number;
  yPercent: number;
  onSelect: () => void;
  onDragStart: (index: number) => void;
  onDrag: (index: number, pageX: number, pageY: number) => void;
  onDragEnd: (index: number) => void;
  scrollGesture: ReturnType<typeof Gesture.Native>;
};

export function DraggablePalaceLocusMarker({
  index,
  label,
  selected,
  xPercent,
  yPercent,
  onSelect,
  onDragStart,
  onDrag,
  onDragEnd,
  scrollGesture,
}: Props) {
  const { styles } = useStyles();
  const callbacks = useRef({ onDragStart, onDrag, onDragEnd });
  callbacks.current = { onDragStart, onDrag, onDragEnd };
  const dragGesture = useMemo(() => Gesture.Pan()
    .minDistance(1)
    .blocksExternalGesture(scrollGesture)
    .runOnJS(true)
    .onBegin(() => callbacks.current.onDragStart(index))
    .onUpdate((event) => callbacks.current.onDrag(index, event.absoluteX, event.absoluteY))
    .onFinalize(() => callbacks.current.onDragEnd(index)), [index, scrollGesture]);

  return (
    <GestureDetector gesture={dragGesture}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected }}
        onPress={onSelect}
        style={[styles.marker, { left: `${xPercent}%`, top: `${yPercent}%` }]}>
        <View style={[styles.markerDisc, selected && styles.markerActive]}>
          <Text style={[styles.markerText, selected && styles.markerActiveText]}>{index + 1}</Text>
        </View>
      </Pressable>
    </GestureDetector>
  );
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  marker: {
    position: 'absolute',
    width: 44,
    height: 44,
    marginLeft: -22,
    marginTop: -22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markerDisc: {
    width: 34,
    height: 34,
    borderRadius: appRadii.control,
    borderWidth: 3,
    borderColor: 'white',
    backgroundColor: theme.sun,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 2px 4px rgba(36, 31, 56, 0.25)',
  },
  markerActive: { backgroundColor: theme.violet, borderWidth: 4, transform: [{ scale: 1.12 }] },
  markerText: { color: theme.onSun, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  markerActiveText: { color: theme.onPrimary },
}));
