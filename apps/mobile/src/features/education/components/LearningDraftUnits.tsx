import { appIconSizes, appSpacing } from '@/theme/designSystem';
import { AppText as Text } from '@/components/ui/AppText';
import { AppTextInput as TextInput } from '@/components/ui/AppTextInput';
import { useRef, useState, useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import AnimatedPressable from '@/components/AnimatedPressable';
import { AppButton } from '@/components/ui/AppButton';
import { Pencil } from '@/core/icons/lucide';
import { Plus, ScanText, ClipboardList, Trash2 } from '@/core/icons';
import { CourseCover } from './CourseCover';
import { MemoVocabularyArt, vocabularyArtwork } from './MemoVocabularyArt';
import { useEducationCopy } from '../i18n';
import { useDraftStyles } from './learningDraftStyles';
import { draftPositions, type DraftImportMode, type DraftUnit, type DraftWord } from '../utils/educationDraftEditor';
import type { EducationCourseContentType } from '../api/educationCourseDraft.api';
import { parseEducationStudyList } from '../utils/educationStudyList';

export function LearningDraftUnits({ language, units, inputs, mode, activeId, contentType = 'LanguageItem', onInput, onAdd, onScan, onRename, onWord, onNew, onNewLesson, onRemove, onSelect }: {
  language: string; units: DraftUnit[]; inputs: Record<string, string>; mode: DraftImportMode; activeId: string; contentType?: EducationCourseContentType;
  onInput: (id: string, value: string) => void; onAdd: (id: string) => void; onScan: (id: string) => void;
  onRename: (id: string, value: string) => void; onWord: (word: DraftWord, unitId: string) => void;
  onNew: () => void; onNewLesson: () => void; onRemove: (id: string) => void;
  onSelect: (id: string) => void;
}) {
  const { styles: s, theme } = useDraftStyles();
  const copy = useEducationCopy();
  const [bulkId, setBulkId] = useState<string | null>(mode !== 'manual' ? activeId : null);
  const tabs = useRef<ScrollView>(null);
  const positions = draftPositions(units);
  const selected = Math.max(0, units.findIndex(unit => unit.id === activeId));
  useEffect(() => {
    setBulkId(mode === 'manual' ? null : activeId);
    const frame = requestAnimationFrame(() => tabs.current?.scrollTo({ x: Math.max(0, selected - 1) * 100, animated: true }));
    return () => cancelAnimationFrame(frame);
  }, [activeId, mode, selected]);
  const primaryLabel = contentType === 'ConceptUnderstanding' ? copy.draftUnitsConcept : contentType === 'VerbatimText' ? copy.draftUnitsSentence : copy.draftUnitsWord;
  const meaningLabel = contentType === 'ConceptUnderstanding' ? copy.draftUnitsConceptMeaning : contentType === 'VerbatimText' ? copy.draftUnitsSentenceMeaning : copy.draftUnitsWordMeaning;
  return <>
    <View style={s.row}>
      <ScrollView horizontal ref={tabs} style={{ flex: 1 }} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {units.map((unit, index) => <AnimatedPressable key={unit.id} accessibilityRole="tab"
          accessibilityState={{ selected: index === selected }} onPress={() => onSelect(unit.id)}
          style={[s.chip, { width: 94, marginRight: appSpacing.tight }, index === selected && s.selectedChip]}>
          <Text numberOfLines={1} style={[s.chipText, index === selected && s.selectedText]}>{positions[index].group}.{positions[index].lesson}  {unit.title || copy.draftPreviewUnit(positions[index].group)}</Text>
        </AnimatedPressable>)}
      </ScrollView>
    </View>
    <View style={s.row}>
      <AppButton label={copy.draftUnitsAddLesson} icon={Plus} size="compact" onPress={onNewLesson} />
      <AppButton variant="secondary" label={copy.draftUnitsAddUnit} icon={Plus} size="compact" onPress={onNew} />
    </View>
    {units.map((unit, index) => index !== selected ? null : <View key={unit.id} style={s.card}>
      <View style={s.row}>
        <Text style={s.badge}>{positions[index].group}.{positions[index].lesson}</Text>
        <TextInput accessibilityLabel={copy.draftUnitsUnitName(index + 1)} value={unit.title}
          onChangeText={value => onRename(unit.id, value)} maxLength={200} placeholder={copy.draftUnitsUnitPlaceholder}
          placeholderTextColor={theme.inkSoft} selectionColor={theme.violetDeep} style={[s.heading, { flex: 1, minWidth: 0, minHeight: 44 }]} />
        <Text style={s.badge}>{copy.draftUnitsEntryCount(unit.words.length)}</Text>
        {units.length > 1 ? <AppButton icon={Trash2} variant="tertiary" size="compact" accessibilityLabel={copy.draftUnitsDelete} onPress={() => onRemove(unit.id)} /> : null}
      </View>
      <View style={[s.row, { alignItems: 'flex-start' }]}>
        <TextInput accessibilityLabel={copy.draftUnitsPrimaryLabel(index + 1, primaryLabel)} value={inputs[unit.id] ?? ''}
          onChangeText={value => onInput(unit.id, value)} multiline={bulkId === unit.id} maxLength={52000}
          onSubmitEditing={bulkId === unit.id ? undefined : () => onAdd(unit.id)} returnKeyType="done"
          placeholder={bulkId === unit.id ? copy.draftUnitsBulkPlaceholder(contentType) : copy.draftUnitsSinglePlaceholder(contentType, primaryLabel)}
          placeholderTextColor={theme.inkSoft} selectionColor={theme.violetDeep}
          style={[s.input, { flex: 1, minWidth: 0 }, bulkId === unit.id && { minHeight: 110, textAlignVertical: 'top' }]} />
        {bulkId !== unit.id ? <AppButton icon={Plus} accessibilityLabel={copy.draftUnitsAddEnteredWords} size="compact" disabled={!inputs[unit.id]?.trim()} onPress={() => onAdd(unit.id)} /> : null}
      </View>
      {inputs[unit.id]?.trim() ? <View style={s.note}>
        <Text style={s.chipText}>{copy.draftUnitsCheckBeforeAdd}</Text>
        {parseEducationStudyList(inputs[unit.id]).slice(0, 50).map((entry, position) => <View key={position} style={s.row}>
          {vocabularyArtwork(entry.text, language) ? <MemoVocabularyArt word={entry.text} language={language} size={40} /> : null}
          <Text style={[s.body, { flex: 1 }]}>{entry.text}</Text>
          <Text style={[s.small, { flex: 1 }]}>{entry.meaning || copy.draftUnitsMissingMeaning(meaningLabel)}</Text>
        </View>)}
        {bulkId === unit.id ? <AppButton label={copy.draftUnitsConfirmAdd} size="compact" onPress={() => onAdd(unit.id)} /> : null}
      </View> : null}
      <View style={[s.row, { justifyContent: 'flex-end' }]}>
        <AppButton label={copy.draftUnitsPasteList} icon={ClipboardList} variant="tertiary" size="compact" onPress={() => setBulkId(bulkId === unit.id ? null : unit.id)} />
        <AppButton icon={ScanText} accessibilityLabel={copy.draftUnitsScan} variant="secondary" size="compact" onPress={() => onScan(unit.id)} />
      </View>
      {unit.words.length ? <View>
        {unit.words.map(word => <AnimatedPressable key={word.id} accessibilityRole="button"
          accessibilityLabel={copy.draftUnitsEditOrMove(word.text)} accessibilityValue={{ text: word.meaning || copy.draftUnitsAddMeaning(meaningLabel) }}
          onPress={() => onWord(word, unit.id)} style={s.wordRow}>
          {word.imagePath ? <CourseCover title={word.text} path={word.imagePath} size={42} /> : <MemoVocabularyArt word={word.text} language={language} size={42} />}
          <View style={{ flex: 1 }}>
            <Text numberOfLines={2} style={s.body}>{word.text}</Text>
            <Text numberOfLines={2} style={s.small}>{word.meaning?.trim() || copy.draftUnitsAddMeaning(meaningLabel)}</Text>
          </View>
          <Pencil size={appIconSizes.large} color={theme.violetDeep} />
        </AnimatedPressable>)}
      </View> : null}
    </View>)}
  </>;
}
