import type { PalaceLocusInput } from '@/features/palace-scenes/types/palaceScene.types';
import { Gesture } from 'react-native-gesture-handler';
import { useMemo, useRef, useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';

type CanvasSize = { width: number; height: number };
type CanvasBounds = { x: number; y: number; width: number; height: number };

type Options = {
  imageUri: string;
  maxLoci: number;
  defaultSpotName: (index: number) => string;
  maxLociMessage: (count: number) => string;
  photoRequiredMessage: string;
};

export function useCustomPalaceLocusEditor({
  imageUri,
  maxLoci,
  defaultSpotName,
  maxLociMessage,
  photoRequiredMessage,
}: Options) {
  const [loci, setLoci] = useState<PalaceLocusInput[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [canvasSize, setCanvasSize] = useState<CanvasSize>({ width: 1, height: 1 });
  const [markerTouchActive, setMarkerTouchActive] = useState(false);
  const canvasRef = useRef<View>(null);
  const dragMovedRef = useRef(false);
  const canvasBoundsRef = useRef<CanvasBounds | null>(null);
  const scrollGesture = useMemo(() => Gesture.Native(), []);

  const placeLocus = (event: GestureResponderEvent): string | null | undefined => {
    if (!imageUri) return photoRequiredMessage;

    const pointer = event.nativeEvent as GestureResponderEvent['nativeEvent'] & {
      offsetX?: number;
      offsetY?: number;
    };
    const x = pointer.locationX ?? pointer.offsetX;
    const y = pointer.locationY ?? pointer.offsetY;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !canvasSize.width || !canvasSize.height) {
      return undefined;
    }

    const xPercent = Math.max(0, Math.min(100, (x / canvasSize.width) * 100));
    const yPercent = Math.max(0, Math.min(100, (y / canvasSize.height) * 100));
    if (selectedIndex === loci.length) {
      if (loci.length >= maxLoci) return maxLociMessage(maxLoci);

      const nextIndex = loci.length;
      setLoci((current) => [...current, {
        position: nextIndex + 1,
        name: defaultSpotName(nextIndex + 1),
        xPercent,
        yPercent,
        radiusPercent: 7,
      }]);
      setSelectedIndex(nextIndex);
      return null;
    }

    if (selectedIndex === null || !loci[selectedIndex]) return undefined;
    setLoci((current) => current.map((locus, index) =>
      index === selectedIndex ? { ...locus, xPercent, yPercent } : locus
    ));
    return null;
  };

  const addLocus = (): string | null => {
    if (loci.length >= maxLoci) return maxLociMessage(maxLoci);
    if (!imageUri) return photoRequiredMessage;
    setSelectedIndex(loci.length);
    return null;
  };

  const removeLocus = (index: number) => {
    setLoci((current) => current
      .filter((_, locusIndex) => locusIndex !== index)
      .map((locus, locusIndex) => ({ ...locus, position: locusIndex + 1 }))
    );
    setSelectedIndex((current) => {
      if (current === null || current === index) return null;
      return current > index ? current - 1 : current;
    });
  };

  const localizedSpotName = (spotName: string, index: number) => {
    const number = String(index + 1);
    return spotName === `Spot ${number}` || spotName === `位置 ${number}`
      ? defaultSpotName(index + 1)
      : spotName;
  };

  const startLocusDrag = (index: number) => {
    dragMovedRef.current = false;
    setSelectedIndex(index);
    setMarkerTouchActive(true);
    canvasRef.current?.measureInWindow((x, y, width, height) => {
      canvasBoundsRef.current = { x, y, width, height };
    });
  };

  const moveLocusDrag = (index: number, pageX: number, pageY: number) => {
    const bounds = canvasBoundsRef.current;
    if (!bounds?.width || !bounds.height) return;
    dragMovedRef.current = true;
    const xPercent = Math.max(0, Math.min(100, ((pageX - bounds.x) / bounds.width) * 100));
    const yPercent = Math.max(0, Math.min(100, ((pageY - bounds.y) / bounds.height) * 100));
    setLoci((current) => current.map((locus, locusIndex) =>
      locusIndex === index ? { ...locus, xPercent, yPercent } : locus
    ));
  };

  const endLocusDrag = (index: number) => {
    if (!dragMovedRef.current) setSelectedIndex(index);
    canvasBoundsRef.current = null;
    setMarkerTouchActive(false);
  };

  return {
    loci,
    setLoci,
    selectedIndex,
    setSelectedIndex,
    canvasSize,
    setCanvasSize,
    markerTouchActive,
    canvasRef,
    scrollGesture,
    placeLocus,
    addLocus,
    removeLocus,
    localizedSpotName,
    startLocusDrag,
    moveLocusDrag,
    endLocusDrag,
  };
}
