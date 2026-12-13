import { appSpacing } from '@/theme/designSystem';
import { useEffect, useRef, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { BottomSheetModal, BottomSheetScrollView, BottomSheetView } from '@gorhom/bottom-sheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CustomBottomSheetModal from './CustomBottomSheetModal';

/** Controlled adapter over the app's gesture-aware sheet and independent backdrop. */
export function AppBottomSheet({ visible, onClose, children, height: requestedHeight, scrollable = false }: {
  visible: boolean; onClose: () => void; children: ReactNode; height?: number; scrollable?: boolean;
}) {
  const sheet = useRef<BottomSheetModal>(null);
  const presented = useRef(false);
  const insets = useSafeAreaInsets(); const { height } = useWindowDimensions();
  const snapHeight = Math.min(height * 0.88, requestedHeight ?? height * 0.88);
  const contentStyle = StyleSheet.flatten([styles.content, { paddingBottom: Math.max(16, insets.bottom) }]);
  useEffect(() => {
    if (visible) { presented.current = true; sheet.current?.present(); }
    else if (presented.current) { presented.current = false; sheet.current?.dismiss(); }
  }, [visible]);
  return <CustomBottomSheetModal ref={sheet} enableDynamicSizing={requestedHeight === undefined && !scrollable} snapPoints={requestedHeight !== undefined || scrollable ? [snapHeight] : undefined} maxDynamicContentSize={height * 0.88} topInset={insets.top + 12} onDismiss={() => { if (presented.current) { presented.current = false; onClose(); } }}>
    {scrollable
      ? <BottomSheetScrollView contentContainerStyle={contentStyle} showsVerticalScrollIndicator={false}>{children}</BottomSheetScrollView>
      : <BottomSheetView style={StyleSheet.flatten([contentStyle, requestedHeight !== undefined && { flex: 1 }])}>{children}</BottomSheetView>}
  </CustomBottomSheetModal>;
}
const styles = StyleSheet.create({ content: { paddingHorizontal: appSpacing.xl, paddingTop: appSpacing.sm, gap: appSpacing.md } });
