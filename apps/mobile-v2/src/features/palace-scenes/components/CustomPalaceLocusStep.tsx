import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput, type AppTextInputRef } from '@/components/ui/AppTextInput';
import { MemoButton } from '@/components/ui/MemoPage';
import AnimatedPressable from '@/components/AnimatedPressable';
import { CustomPalaceLocusCanvas } from '@/features/palace-scenes/components/CustomPalaceLocusCanvas';
import type { PalaceLocusInput } from '@/features/palace-scenes/types/palaceScene.types';
import { appIconSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { Trash2, Plus } from '@/core/icons/lucide';
import type { RefObject } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import { StyleSheet, View, type GestureResponderEvent } from 'react-native';

type CustomPalaceLocusStepProps = {
  imageUri: string;
  loci: PalaceLocusInput[];
  maxLoci: number;
  selectedIndex: number | null;
  canvasRef: RefObject<View | null>;
  scrollGesture: ReturnType<typeof Gesture.Native>;
  locusInputRefs: RefObject<(AppTextInputRef | null)[]>;
  canvasModeLabel: string;
  headingLabel: string;
  headingHint: string;
  backLabel: string;
  addLocusLabel: string;
  tapSpotLabel: string;
  spotNameLabel: string;
  removeLocusLabel: (index: number) => string;
  locusAccessibilityLabel: (name: string, index: number) => string;
  emptyCanvasLabel: string;
  locusName: (index: number) => string;
  onBack: () => void;
  onAddLocus: () => void;
  onPlaceLocus: (event: GestureResponderEvent) => void;
  onCanvasLayout: (width: number, height: number) => void;
  onSelectLocus: (index: number) => void;
  onDragStart: (index: number) => void;
  onDrag: (index: number, pageX: number, pageY: number) => void;
  onDragEnd: (index: number) => void;
  onLocusNameChange: (index: number, value: string) => void;
  onLocusFocus: (index: number, input: AppTextInputRef | null) => void;
  onLocusBlur: () => void;
  onRemoveLocus: (index: number) => void;
};

export function CustomPalaceLocusStep({
  imageUri, loci, maxLoci, selectedIndex, canvasRef, scrollGesture, locusInputRefs,
  canvasModeLabel, headingLabel, headingHint, backLabel, addLocusLabel, tapSpotLabel, spotNameLabel, removeLocusLabel,
  locusAccessibilityLabel, emptyCanvasLabel, locusName, onBack, onAddLocus, onPlaceLocus,
  onCanvasLayout, onSelectLocus, onDragStart, onDrag, onDragEnd,
  onLocusNameChange, onLocusFocus, onLocusBlur, onRemoveLocus,
}: CustomPalaceLocusStepProps) {
  const { styles, theme } = useStyles();
  return <View style={styles.panel}>
    <View style={styles.heading}>
      <View style={styles.flex}>
        <Text accessibilityRole="header" style={styles.panelTitle}>{headingLabel}</Text>
        <Text style={styles.helper}>{headingHint}</Text>
      </View>
      <Text style={styles.counter}>{loci.length}/{maxLoci}</Text>
    </View>
    <CustomPalaceLocusCanvas
      imageUri={imageUri}
      loci={loci}
      selectedIndex={selectedIndex}
      canvasRef={canvasRef}
      scrollGesture={scrollGesture}
      onLayout={onCanvasLayout}
      onPlaceLocus={onPlaceLocus}
      onSelectLocus={onSelectLocus}
      onDragStart={onDragStart}
      onDrag={onDrag}
      onDragEnd={onDragEnd}
      locusLabel={locusAccessibilityLabel}
      emptyLabel={emptyCanvasLabel}
    />
    <AnimatedPressable accessibilityRole="button" onPress={onAddLocus} style={styles.addButton}>
      <Plus size={appIconSizes.mediumPlus} color={theme.violetDeep} />
      <Text style={styles.addLabel}>{selectedIndex === loci.length ? tapSpotLabel : addLocusLabel}</Text>
    </AnimatedPressable>
    <Text style={styles.canvasMode}>{canvasModeLabel}</Text>
    <View style={styles.locusList}>
      {loci.map((locus, index) => <View key={locus.id ?? index} style={[styles.locusRow, selectedIndex === index && styles.locusRowActive]}>
        <View style={styles.locusNumber}>
          <Text style={styles.locusNumberText}>{index + 1}</Text>
        </View>
        <TextInput
          accessibilityLabel={`${spotNameLabel} ${index + 1}`}
          ref={input => { locusInputRefs.current[index] = input; }}
          value={locusName(index)}
          onChangeText={value => onLocusNameChange(index, value)}
          onFocus={() => onLocusFocus(index, locusInputRefs.current[index])}
          onBlur={onLocusBlur}
          placeholder={spotNameLabel}
          placeholderTextColor={theme.inkSoft}
          selectionColor={theme.violetDeep}
          cursorColor={theme.violetDeep}
          style={styles.locusInput}
        />
        <AnimatedPressable accessibilityRole="button" accessibilityLabel={removeLocusLabel(index)} onPress={() => onRemoveLocus(index)} style={styles.deleteButton}>
          <Trash2 size={appIconSizes.mediumPlus} color={theme.berryDeep} />
        </AnimatedPressable>
      </View>)}
    </View>
    <View style={styles.back}><MemoButton secondary label={backLabel} onPress={onBack} /></View>
  </View>;
}

const useStyles = createThemedStyles(theme => StyleSheet.create({
  panel: { marginTop: appSpacing.xs },
  flex: { flex: 1 },
  heading: { flexDirection: 'row', alignItems: 'flex-end', marginTop: appSpacing.fine },
  panelTitle: { color: theme.ink, ...appTextStyles.sectionTitle, marginTop: appSpacing.md, marginBottom: appSpacing.sm },
  helper: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
  counter: { color: theme.violetDeep, backgroundColor: theme.mintTint, borderRadius: appRadii.pill, paddingHorizontal: appSpacing.smPlus, paddingVertical: appSpacing.fine, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  addButton: { width: '100%', minHeight: 44, borderRadius: appRadii.control, borderWidth: 1.5, borderColor: theme.line, backgroundColor: theme.mintTint, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: appSpacing.smTight, marginTop: appSpacing.smPlus },
  addLabel: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  canvasMode: { color: theme.violetDeep, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, textAlign: 'center', marginTop: appSpacing.smTight },
  locusList: { marginTop: appSpacing.sm, gap: appSpacing.smTight },
  locusRow: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: appSpacing.sm, borderRadius: appRadii.control, borderWidth: 1.5, borderColor: theme.line, backgroundColor: theme.paper, paddingHorizontal: appSpacing.smPlus },
  locusRowActive: { borderColor: theme.violetDeep, backgroundColor: theme.mintTint },
  locusNumber: { width: 27, height: 27, borderRadius: appRadii.control, backgroundColor: theme.sunTint, alignItems: 'center', justifyContent: 'center' },
  locusNumberText: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  locusInput: { flex: 1, minHeight: 42, color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  deleteButton: { width: 44, height: 44, borderRadius: appRadii.r11, alignItems: 'center', justifyContent: 'center' },
  back: { marginTop: appSpacing.compact },
}));
