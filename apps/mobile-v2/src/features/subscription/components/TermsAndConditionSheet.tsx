import { AppText as Text } from '@/components/ui/AppText';
import { appIconSizes, appRadii, appSpacing, appTextStyles, fontFamilies } from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import CustomBottomSheetModal from '@/components/CustomBottomSheetModal';
import { PremiumSubscriptionConfig } from '@/features/subscription/types/premiumSubscriptionConfig';
import { BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { X } from '@/core/icons';
import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';

type Ref = BottomSheetModal;
type TermsConfig = PremiumSubscriptionConfig['terms'];

interface TermsAndConditionSheetProps {
  terms: TermsConfig;
}

const TermsAndConditionSheet = forwardRef<Ref, TermsAndConditionSheetProps>(({ terms }, ref) => {
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const { styles, theme } = useStyles();

  useImperativeHandle(ref, () => bottomSheetRef.current!, []);
  const handleDismissTerms = () => {
    bottomSheetRef.current?.dismiss();
  };
  return (
    <CustomBottomSheetModal ref={bottomSheetRef} snapPoints={['95%']} enableDynamicSizing={false}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={[styles.title, appTextStyles.pageTitle, { fontFamily: fontFamilies.bodyBold }]}>{terms.title}</Text>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel={terms.closeButtonLabel} onPress={handleDismissTerms} style={styles.dismissButton}>
            <X size={appIconSizes.xlarge} color={theme.inkSoft} />
          </TouchableOpacity>
        </View>

        <BottomSheetScrollView showsVerticalScrollIndicator={false}>
          <View style={styles.sections}>
            {terms.sections.map((section, index) => (
              <TermSection
                key={`${section.title}-${index + 1}`}
                number={String(index + 1)}
                title={section.title}
                body={section.body}
              />
            ))}
          </View>
        </BottomSheetScrollView>

        <TouchableOpacity
          accessibilityRole="button"
          onPress={handleDismissTerms}
          style={styles.closeButton}>
          <Text style={styles.closeButtonText}>{terms.closeButtonLabel}</Text>
        </TouchableOpacity>
      </View>
    </CustomBottomSheetModal>
  );
});

TermsAndConditionSheet.displayName = 'TermsAndConditionSheet';

const useStyles = createThemedStyles(theme => StyleSheet.create({
  container: { flex: 1, paddingHorizontal: appSpacing.xxl, paddingBottom: appSpacing.section, paddingTop: appSpacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: appSpacing.xxl },
  title: { color: theme.ink, flex: 1 },
  dismissButton: { borderRadius: appRadii.pill, backgroundColor: theme.peachTint, padding: appSpacing.sm },
  sections: { gap: appSpacing.xxl, paddingBottom: appSpacing.xxl },
  termRow: { flexDirection: 'row', gap: appSpacing.md },
  numberBadge: { width: 24, height: 24, alignItems: 'center', justifyContent: 'center', borderRadius: appRadii.pill, backgroundColor: theme.sunTint },
  number: { ...appTextStyles.figmaCaption, color: theme.sunDeep, fontFamily: fontFamilies.bodyBold },
  copy: { flex: 1 },
  termTitle: { color: theme.ink, fontFamily: fontFamilies.bodyBold, marginBottom: appSpacing.micro },
  body: { color: theme.inkSoft, ...appTextStyles.figmaLabel },
  closeButton: { alignItems: 'center', justifyContent: 'center', marginTop: appSpacing.lg, borderRadius: appRadii.filterChip, backgroundColor: theme.violetDeep, paddingVertical: appSpacing.lg },
  closeButtonText: { color: theme.paper, textAlign: 'center', fontFamily: fontFamilies.bodyBold },
}));

const TermSection = ({ number, title, body }: { number: string; title: string; body: string }) => {
  const { styles } = useStyles();
  return (
  <View style={styles.termRow}>
    <View style={styles.numberBadge}>
      <Text style={styles.number}>{number}</Text>
    </View>
    <View style={styles.copy}>
      <Text style={styles.termTitle}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
    </View>
  </View>
  );
};

export default TermsAndConditionSheet;
