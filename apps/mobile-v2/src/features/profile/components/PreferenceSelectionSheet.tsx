import { AppText as Text } from '@/components/ui/AppText';
import { appArtworkSizes, appRadii, appSpacing, appTextStyles } from '@/theme/designSystem';
import AnimatedPressable from '@/components/AnimatedPressable';
import CustomBottomSheetModal from '@/components/CustomBottomSheetModal';
import { memopalThemes } from '@/theme/memopalTheme';
import { typography } from '@/theme/typography';
import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { useColorScheme } from 'nativewind';
import { forwardRef } from 'react';
import { StyleSheet, View } from 'react-native';

export type PreferenceSelectionOption = {
  key: string;
  emoji: string;
  title: string;
  description: string;
  tint: string;
};

type PreferenceSelectionSheetProps = {
  title: string;
  description: string;
  currentValue: string;
  options: PreferenceSelectionOption[];
  onSelect: (value: string) => void | Promise<void>;
};

/** Shared appearance for short settings pickers such as language and theme. */
export const PreferenceSelectionSheet = forwardRef<BottomSheetModal, PreferenceSelectionSheetProps>(
  ({ title, description, currentValue, options, onSelect }, ref) => (
    <PreferenceSheetContent
      ref={ref}
      title={title}
      description={description}
      currentValue={currentValue}
      options={options}
      onSelect={onSelect}
    />
  )
);

const PreferenceSheetContent = forwardRef<BottomSheetModal, PreferenceSelectionSheetProps>(
  ({ title, description, currentValue, options, onSelect }, ref) => {
    const { colorScheme } = useColorScheme();
    const activeTheme = memopalThemes[colorScheme ?? 'light'];

    return <CustomBottomSheetModal ref={ref} snapPoints={['58%']} enableDynamicSizing={false}>
      <BottomSheetScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.title, { color: activeTheme.ink }]}>{title}</Text>
        <Text style={[styles.description, { color: activeTheme.inkSoft }]}>{description}</Text>

        <View style={styles.options}>
          {options.map((option) => {
            const selected = currentValue === option.key;
            return (
              <AnimatedPressable
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                key={option.key}
                onPress={() => void onSelect(option.key)}
                style={[styles.option, { borderColor: activeTheme.line, backgroundColor: activeTheme.paper }, selected && { borderColor: activeTheme.violet, backgroundColor: activeTheme.violetTint }]}>
                <View
                  style={[
                    styles.icon,
                    { backgroundColor: selected ? activeTheme.paper : option.tint },
                  ]}>
                  <Text style={styles.emoji}>{option.emoji}</Text>
                </View>
                <View style={styles.copy}>
                  <Text style={[styles.optionTitle, { color: activeTheme.ink }]}>{option.title}</Text>
                  <Text style={[styles.optionBody, { color: activeTheme.inkSoft }]}>{option.description}</Text>
                </View>
                <View style={[styles.radio, { borderColor: activeTheme.line }, selected && { borderColor: activeTheme.violetDeep, backgroundColor: activeTheme.violetDeep }]}>
                  {selected ? <Text style={[styles.check, { color: activeTheme.paper }]}>✓</Text> : null}
                </View>
              </AnimatedPressable>
            );
          })}
        </View>
      </BottomSheetScrollView>
    </CustomBottomSheetModal>;
  }
);

PreferenceSheetContent.displayName = 'PreferenceSheetContent';

PreferenceSelectionSheet.displayName = 'PreferenceSelectionSheet';

const styles = StyleSheet.create({
  content: { paddingHorizontal: appSpacing.xl, paddingTop: appSpacing.sm, paddingBottom: appSpacing.xxlPlus },
  title: { fontFamily: typography.displayExtraBold, fontSize: appTextStyles.screenTitle.fontSize },
  description: { fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.xs },
  options: { gap: appSpacing.compact, marginTop: appSpacing.lgMedium },
  option: { minHeight: 72, borderRadius: appRadii.card, borderWidth: 2, padding: appSpacing.md, flexDirection: 'row', alignItems: 'center', gap: appSpacing.mdTight },
  icon: { width: 44, height: 44, borderRadius: appRadii.control, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: appArtworkSizes.small },
  copy: { flex: 1, minWidth: 0 },
  optionTitle: { fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize },
  optionBody: { fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight, marginTop: appSpacing.micro },
  radio: { width: 23, height: 23, borderRadius: appRadii.control, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  check: { fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, lineHeight: appTextStyles.figmaCaption.lineHeight },
});
