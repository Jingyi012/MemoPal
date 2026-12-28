import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput, type AppTextInputRef } from '@/components/ui/AppTextInput';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppButton } from '@/components/ui/AppButton';
import { useTranslation } from '@/core/i18n/useTranslation';
import {appIconSizes, appSpacing, appRadii, appTextStyles} from '@/theme/designSystem';
import { createThemedStyles } from '@/theme/createThemedStyles';
import { typography } from '@/theme/typography';
import { Plus, Trash2 } from '@/core/icons';
import { useState, type RefObject } from 'react';
import { StyleSheet, View } from 'react-native';

type PalaceComposerItemEditorProps = {
  items: string[];
  maxItems: number;
  visible: boolean;
  locusLabels: string[];
  inputRef: RefObject<AppTextInputRef | null>;
  onInputFocus: (input: AppTextInputRef | null) => void;
  onAddItem: (value: string) => boolean;
  onRemoveItem: (index: number) => void;
};

export function PalaceComposerItemEditor({
  items,
  maxItems,
  visible,
  locusLabels,
  inputRef,
  onInputFocus,
  onAddItem,
  onRemoveItem,
}: PalaceComposerItemEditorProps) {
  const { styles, theme } = useStyles();
  const { t } = useTranslation('palace');
  const [draftItem, setDraftItem] = useState('');

  const addItem = () => {
    const value = draftItem.trim();
    if (value && onAddItem(value)) setDraftItem('');
  };

  return <View style={!visible ? styles.hidden : undefined}>
    <View style={styles.labelRow}>
      <Text style={styles.label}>{t('addItems')}</Text>
      <Text style={styles.counter}>{items.length}/{maxItems}</Text>
    </View>
    <View style={styles.addRow}>
      <AppTextInput
        ref={inputRef}
        value={draftItem}
        onChangeText={setDraftItem}
        onFocus={() => onInputFocus(inputRef.current)}
        onSubmitEditing={addItem}
        returnKeyType="done"
        placeholder={t('itemPlaceholder')}
        placeholderTextColor={theme.inkSoft}
        selectionColor={theme.violetDeep}
        cursorColor={theme.violetDeep}
        style={styles.input}
      />
      <AppButton accessibilityLabel={t('addItemAccessibility')} icon={Plus} onPress={addItem} size="regular" style={styles.addButton} variant="primary" />
    </View>
    {items.map((item, index) => (
      <View key={`${item}-${index}`} style={styles.itemRow}>
        <View style={styles.itemNumber}><Text style={styles.itemNumberText}>{index + 1}</Text></View>
        <View style={styles.itemCopy}>
          <Text style={styles.itemText}>{item}</Text>
          <Text style={styles.locusText}>{locusLabels[index] ?? t('chooseSceneAssignLocus')}</Text>
        </View>
        <AnimatedPressable
          accessibilityRole="button"
          accessibilityLabel={`${t('removeAccessibility')} ${item}`}
          onPress={() => onRemoveItem(index)}
          style={styles.deleteButton}>
          <Trash2 size={appIconSizes.mediumPlus} color={theme.inkSoft} />
        </AnimatedPressable>
      </View>
    ))}
  </View>;
}

const useStyles = createThemedStyles((theme) => StyleSheet.create({
  hidden: { display: 'none' },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize, marginTop: appSpacing.lgPlus, marginBottom: appSpacing.sm },
  counter: { color: theme.violetDeep, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize, marginTop: appSpacing.lgPlus },
  addRow: { flexDirection: 'row', gap: appSpacing.smPlus },
  input: { flex: 1, minHeight: 50, borderRadius: appRadii.control, borderWidth: 2, borderColor: theme.line, backgroundColor: theme.paper, paddingHorizontal: appSpacing.comfortable, color: theme.ink, fontFamily: typography.bodySemibold, fontSize: appTextStyles.figmaLabel.fontSize },
  addButton: { width: 50, height: 50, borderRadius: appRadii.control },
  itemRow: { minHeight: 62, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: theme.line },
  itemNumber: { width: 29, height: 29, borderRadius: appRadii.control, backgroundColor: theme.violet, alignItems: 'center', justifyContent: 'center' },
  itemNumberText: { color: theme.onSun, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.figmaCaption.fontSize },
  itemCopy: { flex: 1 },
  itemText: { color: theme.ink, fontFamily: typography.bodyExtraBold, fontSize: appTextStyles.small.fontSize, marginLeft: 11 },
  locusText: { color: theme.inkSoft, fontFamily: typography.bodyBold, fontSize: appTextStyles.figmaCaption.fontSize, marginLeft: 11, marginTop: appSpacing.micro },
  deleteButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
}));
